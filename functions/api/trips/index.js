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
  const accommodation = oneOf(body, 'accommodation', ['hotel', 'apartment']);
  const transport = oneOf(body, 'transport', ['car', 'plane']);
  const checkedLuggage = transport === 'plane' ? flag(body, 'checked_luggage') : 0;

  // batch() es una transacción: o se crea el viaje con toda su lista, o nada.
  const [created] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO trips (destination, start_date, end_date, season, accommodation, transport, checked_luggage)
       VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *`,
    ).bind(destination, start, end, season, accommodation, transport, checkedLuggage),
    // last_insert_rowid() cambiaría con cada fila insertada; el viaje activo es único.
    env.DB.prepare(
      `INSERT INTO trip_items (trip_id, master_item_id, name, category, owner, is_liquid_over_100ml, wear_on_plane, notes)
       SELECT (SELECT id FROM trips WHERE status = 'active'),
              id, name, category, owner, is_liquid_over_100ml, wear_on_plane, notes
       FROM master_items
       WHERE is_active = 1 AND module_value IN ('all', ?, ?, ?)
       ORDER BY id`,
    ).bind(season, accommodation, transport),
  ]).catch((error) => {
    if (error.message.includes('UNIQUE constraint failed')) throw new HttpError(409, 'Ya hay un viaje activo');
    throw error;
  });
  return Response.json(await tripWithItems(env.DB, created.results[0]), { status: 201 });
}
