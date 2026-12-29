import { HttpError, idParam, readBody, requireActiveTrip, stayValues } from '../../_shared.js';

// Viaje del alojamiento; los de un viaje archivado ya no se tocan.
async function activeTripOf(db, id) {
  const stay = await db.prepare('SELECT trip_id FROM stays WHERE id = ?').bind(id).first();
  if (!stay) throw new HttpError(404, 'Este alojamiento ya no existe');
  return requireActiveTrip(db, stay.trip_id);
}

export async function onRequestPut({ request, params, env }) {
  const body = await readBody(request);
  const id = idParam(params);
  const values = stayValues(body, await activeTripOf(env.DB, id));
  const stay = await env.DB.prepare(
    `UPDATE stays SET name = ?, kind = ?, check_in = ?, check_out = ?, place = ?, address = ?, reference = ?, phone = ?, notes = ?
     WHERE id = ? RETURNING *`,
  ).bind(...values, id).first();
  return Response.json({ stay });
}

export async function onRequestDelete({ params, env }) {
  const id = idParam(params);
  await activeTripOf(env.DB, id);
  await env.DB.prepare('DELETE FROM stays WHERE id = ?').bind(id).run();
  return new Response(null, { status: 204 });
}
