import { ITEM_COLUMNS, SHOWN_OWNER, itemValues, moduleValues, quantityValues, readBody, withOwner } from '../../_shared.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(`SELECT * FROM master_items WHERE is_active = 1 AND ${SHOWN_OWNER} ORDER BY id`).all();
  return Response.json({ items: results.map(withOwner) });
}

export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  const item = await env.DB.prepare(
    `INSERT INTO master_items (${ITEM_COLUMNS}, module_type, module_value, qty_every_days, qty_extra, qty_max)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
  ).bind(...await itemValues(env.DB, body), ...moduleValues(body), ...quantityValues(body)).first();
  return Response.json({ item: withOwner(item) }, { status: 201 });
}
