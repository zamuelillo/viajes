import { flag, idParam, itemValues, moduleValues, readBody, requireActiveTrip, wholeNumber } from '../../../_shared.js';

// Añadir ítem sobre la marcha; con save_to_master también entra en la plantilla (requiere module_value).
export async function onRequestPost({ request, params, env }) {
  const body = await readBody(request);
  const id = idParam(params);
  const item = itemValues(body);
  const saveToMaster = flag(body, 'save_to_master');
  const quantity = wholeNumber(body, 'quantity', 1);
  const module = saveToMaster ? moduleValues(body) : null;
  await requireActiveTrip(env.DB, id);

  const statements = [];
  if (saveToMaster) {
    statements.push(
      env.DB.prepare(
        `INSERT INTO master_items (name, category, owner, is_liquid_over_100ml, wear_on_plane, notes, module_type, module_value, qty_extra)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(...item, ...module, quantity ?? 0),
    );
  }
  statements.push(
    env.DB.prepare(
      `INSERT INTO trip_items (trip_id, name, category, owner, is_liquid_over_100ml, wear_on_plane, notes, quantity, added_manually, master_item_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ${saveToMaster ? 'last_insert_rowid()' : 'NULL'}) RETURNING *`,
    ).bind(id, ...item, quantity),
  );
  const results = await env.DB.batch(statements);
  return Response.json({ item: results.at(-1).results[0] }, { status: 201 });
}
