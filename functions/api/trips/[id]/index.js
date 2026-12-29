import { HttpError, SELECTION, idParam, oneOf, readBody, requireActiveTrip, tripValues, tripWithItems } from '../../../_shared.js';

export async function onRequestGet({ params, env }) {
  const trip = await env.DB.prepare('SELECT * FROM trips WHERE id = ?').bind(idParam(params)).first();
  if (!trip) throw new HttpError(404, 'Viaje no encontrado');
  return Response.json(await tripWithItems(env.DB, trip));
}

// Archivar ({ status: 'completed' }) y/o editar la retrospectiva. Lo que no se envía no cambia.
export async function onRequestPatch({ request, params, env }) {
  const body = await readBody(request);
  const status = body.status === undefined ? null : oneOf(body, 'status', ['completed']);
  const notes = body.retrospective_notes ?? null;
  if (notes !== null && (typeof notes !== 'string' || notes.length > 5000)) {
    throw new HttpError(400, '"retrospective_notes" debe ser texto (máximo 5000 caracteres)');
  }
  if (status === null && notes === null) throw new HttpError(400, 'No hay nada que actualizar');
  const trip = await env.DB.prepare(
    `UPDATE trips SET status = coalesce(?, status), retrospective_notes = coalesce(?, retrospective_notes)
     WHERE id = ? RETURNING *`,
  ).bind(status, notes, idParam(params)).first();
  if (!trip) throw new HttpError(404, 'Viaje no encontrado');
  return Response.json({ trip });
}

// Cambiar los datos de un viaje: rehace su lista sin tocar lo ya marcado ni lo añadido a mano.
export async function onRequestPut({ request, params, env }) {
  const { columns, choice, place } = tripValues(await readBody(request));
  const id = idParam(params);
  await requireActiveTrip(env.DB, id);
  const same = '(i.master_item_id = s.id OR (i.name = s.name AND i.owner = s.owner))';
  const [updated] = await env.DB.batch([
    env.DB.prepare(
      `UPDATE trips SET destination = ?, start_date = ?, end_date = ?, season = ?, accommodation = ?, transport = ?, checked_luggage = ?
       WHERE id = ? RETURNING *`,
    ).bind(...columns, id),
    env.DB.prepare(
      `UPDATE trip_items AS i SET quantity = s.quantity, master_item_id = s.id FROM (${SELECTION}) AS s
       WHERE ${same} AND i.trip_id = ? AND i.added_manually = 0`,
    ).bind(...choice, id),
    env.DB.prepare(
      `DELETE FROM trip_items AS i
       WHERE NOT EXISTS (SELECT 1 FROM (${SELECTION}) AS s WHERE ${same})
         AND i.trip_id = ? AND i.added_manually = 0 AND i.is_checked = 0`,
    ).bind(...choice, id),
    env.DB.prepare(
      `INSERT INTO trip_items (master_item_id, name, category, owner, is_liquid_over_100ml, wear_on_plane, notes, quantity, trip_id)
       SELECT s.*, ? FROM (${SELECTION}) AS s
       WHERE NOT EXISTS (SELECT 1 FROM trip_items AS i WHERE i.trip_id = ? AND ${same})`,
    ).bind(id, ...choice, id),
    env.DB.prepare('DELETE FROM trip_places WHERE trip_id = ?').bind(id),
    ...(place ? [env.DB.prepare('INSERT INTO trip_places (trip_id, lat, lon) VALUES (?, ?, ?)').bind(id, place.lat, place.lon)] : []),
  ]);
  return Response.json(await tripWithItems(env.DB, updated.results[0]));
}

// Borra también su lista (ON DELETE CASCADE)
export async function onRequestDelete({ params, env }) {
  const trip = await env.DB.prepare('DELETE FROM trips WHERE id = ? RETURNING id').bind(idParam(params)).first();
  if (!trip) throw new HttpError(404, 'Viaje no encontrado');
  return new Response(null, { status: 204 });
}
