import { tripWithItems } from '../../_shared.js';

export async function onRequestGet({ env }) {
  const trip = await env.DB.prepare("SELECT * FROM trips WHERE status = 'active'").first();
  return Response.json(trip ? await tripWithItems(env.DB, trip) : { trip: null, items: [] });
}
