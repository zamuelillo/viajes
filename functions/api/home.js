import { place, readBody, text } from '../_shared.js';

export async function onRequestGet({ env }) {
  return Response.json({ home: await env.DB.prepare('SELECT name, lat, lon FROM home').first() });
}

export async function onRequestPut({ request, env }) {
  const body = await readBody(request);
  const name = text(body, 'name');
  const { lat, lon } = place(body, true);
  await env.DB.prepare(
    `INSERT INTO home (id, name, lat, lon) VALUES (1, ?, ?, ?)
     ON CONFLICT (id) DO UPDATE SET name = excluded.name, lat = excluded.lat, lon = excluded.lon`,
  ).bind(name, lat, lon).run();
  return new Response(null, { status: 204 });
}
