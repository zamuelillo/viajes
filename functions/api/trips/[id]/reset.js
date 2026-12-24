import { idParam, requireActiveTrip } from '../../../_shared.js';

export async function onRequestPost({ params, env }) {
  const id = idParam(params);
  await requireActiveTrip(env.DB, id);
  await env.DB.prepare('UPDATE trip_items SET is_checked = 0, checked_by = NULL WHERE trip_id = ?').bind(id).run();
  return new Response(null, { status: 204 });
}
