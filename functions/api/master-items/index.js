import { itemValues, moduleValues, readBody } from '../../_shared.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT * FROM master_items WHERE is_active = 1 ORDER BY id').all();
  return Response.json({ items: results });
}

export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  const item = await env.DB.prepare(
    `INSERT INTO master_items (name, category, owner, is_liquid_over_100ml, wear_on_plane, notes, module_type, module_value)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
  ).bind(...itemValues(body), ...moduleValues(body)).first();
  return Response.json({ item }, { status: 201 });
}
