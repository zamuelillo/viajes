export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const OWNERS = ['comun', 'papa', 'mama', 'nina']; // las que admite la columna owner; las demás van en member
const COLORS = ['blue', 'teal', 'purple', 'yellow', 'red', 'green', 'orange', 'pink'];
const MODULE_TYPES = {
  all: 'base',
  winter: 'season',
  summer: 'season',
  hotel: 'accommodation',
  apartment: 'accommodation',
  car: 'transport',
  plane: 'transport',
};

export async function readBody(request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'El cuerpo debe ser un objeto JSON');
  }
  return body;
}

export function idParam(params) {
  if (!/^[1-9]\d{0,14}$/.test(params.id)) throw new HttpError(400, 'Id no válido');
  return Number(params.id);
}

export function text(body, field, max = 200) {
  const value = typeof body[field] === 'string' ? body[field].trim() : '';
  if (!value || value.length > max) {
    throw new HttpError(400, `"${field}" es obligatorio (máximo ${max} caracteres)`);
  }
  return value;
}

export function optionalText(body, field, max) {
  return body[field] == null || body[field] === '' ? null : text(body, field, max);
}

export function oneOf(body, field, allowed) {
  if (!allowed.includes(body[field])) {
    throw new HttpError(400, `"${field}" debe ser uno de: ${allowed.join(', ')}`);
  }
  return body[field];
}

export function flag(body, field) {
  const value = body[field] ?? false;
  if (![true, false, 0, 1].includes(value)) throw new HttpError(400, `"${field}" debe ser true o false`);
  return Number(value);
}

export function date(body, field) {
  const value = body[field];
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value) : new Date(NaN);
  // Compara de vuelta para rechazar fechas como 2027-02-31.
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw new HttpError(400, `"${field}" debe ser una fecha AAAA-MM-DD`);
  }
  return value;
}

// En el orden de ITEM_COLUMNS.
export const ITEM_COLUMNS = 'name, category, owner, member, is_liquid_over_100ml, wear_on_plane, notes, bag';
export async function itemValues(db, body) {
  const owner = body.owner ?? 'comun';
  if (!OWNERS.includes(owner)) {
    const known = typeof owner === 'string' && await db.prepare('SELECT 1 FROM members WHERE key = ?').bind(owner).first();
    if (!known) throw new HttpError(400, 'Esta persona no existe');
  }
  return [
    text(body, 'name'),
    text(body, 'category', 60),
    ...(OWNERS.includes(owner) ? [owner, null] : ['comun', owner]),
    flag(body, 'is_liquid_over_100ml'),
    flag(body, 'wear_on_plane'),
    optionalText(body, 'notes', 500),
    bagValue(body),
  ];
}

export const bagValue = (body) => (body.bag ? oneOf(body, 'bag', ['hand', 'checked']) : null);

// Hacia el cliente, owner es siempre la persona, esté en la columna que esté.
export const withOwner = ({ member, ...item }) => ({ ...item, owner: member ?? item.owner });

// same: alguien quitado que se llamaba igual. key: a quién se está cambiando.
export async function memberValues(db, body, key) {
  const name = text(body, 'name', 30);
  const color = oneOf(body, 'color', COLORS);
  const { results: members } = await db.prepare('SELECT key, name, is_active FROM members').all();
  const same = members.find((m) => m.key !== key && m.name.toLowerCase() === name.toLowerCase());
  if (same?.is_active) throw new HttpError(409, `Ya hay una maleta que se llama ${same.name}`);
  return { name, color, same, members };
}

export function wholeNumber(body, field, min) {
  const value = body[field] ?? '';
  if (value === '') return null;
  if (!/^\d{1,3}$/.test(value) || Number(value) < min) {
    throw new HttpError(400, `"${field}" debe ser un número entero entre ${min} y 999`);
  }
  return Number(value);
}

// En el orden de las columnas qty_every_days, qty_extra, qty_max.
export function quantityValues(body) {
  return [wholeNumber(body, 'qty_every_days', 1), wholeNumber(body, 'qty_extra', 0) ?? 0, wholeNumber(body, 'qty_max', 1)];
}

// En el orden de las columnas module_type, module_value.
export function moduleValues(body) {
  const value = oneOf(body, 'module_value', Object.keys(MODULE_TYPES));
  return [MODULE_TYPES[value], value];
}

// Coordenadas { lat, lon }; sin ellas, null, salvo que sean obligatorias.
export function place(body, required = false) {
  const { lat = null, lon = null } = body;
  if (lat === null && lon === null && !required) return null;
  const inRange = (value, max) => typeof value === 'number' && Math.abs(value) <= max;
  if (!inRange(lat, 90) || !inRange(lon, 180)) throw new HttpError(400, 'Coordenadas no válidas');
  return { lat, lon };
}

// columns: en el orden destination, start_date, end_date, season, accommodation, transport, checked_luggage.
// choice: parámetros de SELECTION.
export function tripValues(body) {
  const destination = text(body, 'destination');
  const start = date(body, 'start_date');
  const end = date(body, 'end_date');
  if (end < start) throw new HttpError(400, 'La fecha de vuelta es anterior a la de salida');
  const season = oneOf(body, 'season', ['winter', 'summer']);
  const accommodation = oneOf(body, 'accommodation', ['hotel', 'apartment', 'both']);
  const transport = oneOf(body, 'transport', ['car', 'plane']);
  const checkedLuggage = transport === 'plane' ? flag(body, 'checked_luggage') : 0;
  const lodgings = accommodation === 'both' ? ['hotel', 'apartment'] : [accommodation, accommodation];
  const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1; // incluye el de salida y el de vuelta
  return {
    columns: [destination, start, end, season, accommodation, transport, checkedLuggage],
    choice: [days, season, ...lodgings, transport],
    place: place(body),
  };
}

// En el orden de las columnas name, kind, check_in, check_out, place, address, reference, phone, notes.
export function stayValues(body, trip) {
  const checkIn = date(body, 'check_in');
  const checkOut = date(body, 'check_out');
  if (checkOut <= checkIn) throw new HttpError(400, 'La salida debe ser al menos un día después de la entrada');
  if (checkIn < trip.start_date || checkOut > trip.end_date) throw new HttpError(400, 'Las fechas se salen de las del viaje');
  return [
    text(body, 'name'),
    oneOf(body, 'kind', ['hotel', 'apartment']),
    checkIn,
    checkOut,
    optionalText(body, 'place', 200),
    optionalText(body, 'address', 300),
    optionalText(body, 'reference', 100),
    optionalText(body, 'phone', 40),
    optionalText(body, 'notes', 1000),
  ];
}

export const SHOWN_OWNER = 'coalesce(member, owner) NOT IN (SELECT key FROM members WHERE is_active = 0)';

// Ítems de la plantilla que tocan en un viaje, con su cantidad.
export const SELECTION = `
  SELECT min(id) AS id, ${ITEM_COLUMNS},
         CASE WHEN qty_every_days IS NULL THEN nullif(qty_extra, 0)
              ELSE min((CAST(? AS INTEGER) + qty_every_days - 1) / qty_every_days + qty_extra, coalesce(qty_max, 999))
         END AS quantity
  FROM master_items
  WHERE is_active = 1 AND module_value IN ('all', ?, ?, ?, ?) AND ${SHOWN_OWNER}
  GROUP BY name, owner, member -- lo que coincide en dos módulos (hotel y apartamento) va una sola vez
  ORDER BY min(id)`;

export async function requireActiveTrip(db, id) {
  const trip = await db.prepare('SELECT status, start_date, end_date FROM trips WHERE id = ?').bind(id).first();
  if (!trip) throw new HttpError(404, 'Viaje no encontrado');
  if (trip.status !== 'active') throw new HttpError(409, 'El viaje ya está archivado');
  return trip;
}

// Lo que conviene llevar encima en el avión, si nadie ha dicho otra cosa. Las categorías son texto libre.
const HAND = /\bmano\b|document|electr|botiqu|equipaje/i;
const usualBag = (item, trip) =>
  (!item.is_liquid_over_100ml && (HAND.test(item.category) || (item.wear_on_plane && trip.season === 'winter')) ? 'hand' : 'checked');

export async function tripWithItems(db, trip) {
  const { results } = await db
    .prepare('SELECT * FROM trip_items WHERE trip_id = ? ORDER BY coalesce(master_item_id, 1000000000 + id), id')
    .bind(trip.id)
    .all();
  const extras = await db
    .prepare(
      `SELECT lat, lon, updated_at AS photo_at, credit AS photo_credit, source_url AS photo_source
       FROM trips LEFT JOIN trip_places ON trip_places.trip_id = trips.id LEFT JOIN trip_photos ON trip_photos.trip_id = trips.id
       WHERE trips.id = ?`,
    )
    .bind(trip.id)
    .first();
  const home = await db.prepare('SELECT name, lat, lon FROM home').first();
  const { results: stays } = await db.prepare('SELECT * FROM stays WHERE trip_id = ? ORDER BY check_in, id').bind(trip.id).all();
  const plane = trip.transport === 'plane';
  return {
    trip: { ...trip, ...extras },
    home,
    stays,
    items: results.map((item) => {
      // Solo se separa en mano y facturada si se vuela facturando.
      const bag = plane && trip.checked_luggage ? item.bag ?? usualBag(item, trip) : null;
      return {
        ...withOwner(item),
        bag,
        warn_liquid: plane && bag !== 'checked' && item.is_liquid_over_100ml === 1,
        warn_wear: plane && trip.season === 'winter' && item.wear_on_plane === 1,
      };
    }),
  };
}
