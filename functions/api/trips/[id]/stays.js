import { idParam, readBody, requireActiveTrip, stayValues } from '../../../_shared.js';

export async function onRequestPost({ request, params, env }) {
  const body = await readBody(request);
  const id = idParam(params);
  const values = stayValues(body, await requireActiveTrip(env.DB, id));
  const stay = await env.DB.prepare(
    `INSERT INTO stays (trip_id, name, kind, check_in, check_out, place, address, reference, phone, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
  ).bind(id, ...values).first();
  return Response.json({ stay }, { status: 201 });
}
