export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const OWNERS = ['comun', 'papa', 'mama', 'nina'];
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

// En el orden de las columnas name, category, owner, is_liquid_over_100ml, wear_on_plane, notes.
export function itemValues(body) {
  return [
    text(body, 'name'),
    text(body, 'category', 60),
    oneOf({ owner: body.owner ?? 'comun' }, 'owner', OWNERS),
    flag(body, 'is_liquid_over_100ml'),
    flag(body, 'wear_on_plane'),
    optionalText(body, 'notes', 500),
  ];
}

function wholeNumber(body, field, min) {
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

export async function requireActiveTrip(db, id) {
  const trip = await db.prepare('SELECT status FROM trips WHERE id = ?').bind(id).first();
  if (!trip) throw new HttpError(404, 'Viaje no encontrado');
  if (trip.status !== 'active') throw new HttpError(409, 'El viaje ya está archivado');
}

export async function tripWithItems(db, trip) {
  const { results } = await db
    .prepare('SELECT * FROM trip_items WHERE trip_id = ? ORDER BY id')
    .bind(trip.id)
    .all();
  const plane = trip.transport === 'plane';
  return {
    trip,
    items: results.map((item) => ({
      ...item,
      warn_liquid: plane && !trip.checked_luggage && item.is_liquid_over_100ml === 1,
      warn_wear: plane && trip.season === 'winter' && item.wear_on_plane === 1,
    })),
  };
}
