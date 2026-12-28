import { HttpError, date, flag, oneOf, readBody, text, tripWithItems } from '../../_shared.js';

// Histórico
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    `SELECT trips.*, count(trip_items.id) AS total_items, coalesce(sum(trip_items.is_checked), 0) AS checked_items
     FROM trips LEFT JOIN trip_items ON trip_items.trip_id = trips.id
     WHERE trips.status = 'completed'
     GROUP BY trips.id
     ORDER BY trips.start_date DESC, trips.id DESC`,
  ).all();
  return Response.json({ trips: results });
}

// Iniciar viaje
export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  const destination = text(body, 'destination');
  const start = date(body, 'start_date');
  const end = date(body, 'end_date');
  if (end < start) throw new HttpError(400, 'La fecha de fin es anterior a la de inicio');
  const season = oneOf(body, 'season', ['winter', 'summer']);
  const accommodation = oneOf(body, 'accommodation', ['hotel', 'apartment', 'both']);
  const transport = oneOf(body, 'transport', ['car', 'plane']);
  const checkedLuggage = transport === 'plane' ? flag(body, 'checked_luggage') : 0;

  const lodgings = accommodation === 'both' ? ['hotel', 'apartment'] : [accommodation, accommodation];
  const days = (Date.parse(end) - Date.parse(start)) / 86400000 + 1; // incluye el de salida y el de vuelta

  // batch() es una transacción: o se crea el viaje con toda su lista, o nada.
  const [created] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO trips (destination, start_date, end_date, season, accommodation, transport, checked_luggage)
       VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *`,
    ).bind(destination, start, end, season, accommodation, transport, checkedLuggage),
    // last_insert_rowid() cambiaría con cada fila insertada; el viaje activo es único.
    env.DB.prepare(
      `INSERT INTO trip_items (trip_id, master_item_id, name, category, owner, is_liquid_over_100ml, wear_on_plane, notes, quantity)
       SELECT (SELECT id FROM trips WHERE status = 'active'),
              min(id), name, category, owner, is_liquid_over_100ml, wear_on_plane, notes,
              CASE WHEN qty_every_days IS NULL THEN nullif(qty_extra, 0)
                   ELSE min((CAST(? AS INTEGER) + qty_every_days - 1) / qty_every_days + qty_extra, coalesce(qty_max, 999))
              END
       FROM master_items
       WHERE is_active = 1 AND module_value IN ('all', ?, ?, ?, ?)
       GROUP BY name, owner -- lo que coincide en dos módulos (hotel y apartamento) va una sola vez
       ORDER BY min(id)`,
    ).bind(days, season, ...lodgings, transport),
  ]).catch((error) => {
    if (error.message.includes('UNIQUE constraint failed')) throw new HttpError(409, 'Ya hay un viaje activo');
    throw error;
  });
  return Response.json(await tripWithItems(env.DB, created.results[0]), { status: 201 });
}
