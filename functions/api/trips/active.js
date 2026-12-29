import { tripWithItems } from '../../_shared.js';

// El viaje en curso o, si no hay, el más próximo.
export async function onRequestGet({ env }) {
  const trip = await env.DB.prepare(
    `SELECT * FROM trips WHERE status = 'active'
     ORDER BY end_date < date('now'), start_date, id LIMIT 1`,
  ).first();
  return Response.json(trip ? await tripWithItems(env.DB, trip) : { trip: null, items: [] });
}
