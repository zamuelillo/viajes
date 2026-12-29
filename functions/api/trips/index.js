import { SELECTION, readBody, tripValues, tripWithItems } from '../../_shared.js';

// Todos los viajes; el cliente los agrupa por fechas.
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    `SELECT trips.*, count(trip_items.id) AS total_items, coalesce(sum(trip_items.is_checked), 0) AS checked_items,
            trip_photos.updated_at AS photo_at
     FROM trips LEFT JOIN trip_items ON trip_items.trip_id = trips.id
     LEFT JOIN trip_photos ON trip_photos.trip_id = trips.id
     GROUP BY trips.id
     ORDER BY trips.start_date DESC, trips.id DESC`,
  ).all();
  return Response.json({ trips: results });
}

// Iniciar viaje
export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  const { columns, choice, place } = tripValues(body);

  // batch() es una transacción: o se crea el viaje con toda su lista, o nada.
  const [created] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO trips (destination, start_date, end_date, season, accommodation, transport, checked_luggage)
       VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *`,
    ).bind(...columns),
    // last_insert_rowid() cambiaría con cada fila insertada; con AUTOINCREMENT, el último viaje tiene el id mayor.
    env.DB.prepare(
      `INSERT INTO trip_items (trip_id, master_item_id, name, category, owner, is_liquid_over_100ml, wear_on_plane, notes, quantity)
       SELECT (SELECT max(id) FROM trips), * FROM (${SELECTION})`,
    ).bind(...choice),
    ...(place ? [env.DB.prepare('INSERT INTO trip_places (trip_id, lat, lon) SELECT max(id), ?, ? FROM trips').bind(place.lat, place.lon)] : []),
  ]);
  return Response.json(await tripWithItems(env.DB, created.results[0]), { status: 201 });
}
