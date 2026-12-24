import { HttpError, idParam, oneOf, readBody, tripWithItems } from '../../../_shared.js';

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

// Borra también su lista (ON DELETE CASCADE)
export async function onRequestDelete({ params, env }) {
  const trip = await env.DB.prepare('DELETE FROM trips WHERE id = ? RETURNING id').bind(idParam(params)).first();
  if (!trip) throw new HttpError(404, 'Viaje no encontrado');
  return new Response(null, { status: 204 });
}
