import { HttpError, idParam, moduleValues, readBody } from '../../../_shared.js';

// Promover a plantilla maestra (viaje activo o archivado)
export async function onRequestPost({ request, params, env }) {
  const module = moduleValues(await readBody(request));
  const id = idParam(params);
  const [, linked] = await env.DB.batch([
    env.DB.prepare(
      `INSERT INTO master_items (name, category, owner, is_liquid_over_100ml, wear_on_plane, notes, qty_extra, module_type, module_value)
       SELECT name, category, owner, is_liquid_over_100ml, wear_on_plane, notes, coalesce(quantity, 0), ?, ?
       FROM trip_items WHERE id = ? AND master_item_id IS NULL`,
    ).bind(...module, id),
    env.DB.prepare(
      'UPDATE trip_items SET master_item_id = last_insert_rowid() WHERE id = ? AND master_item_id IS NULL RETURNING *',
    ).bind(id),
  ]);
  if (linked.results.length) return Response.json({ item: linked.results[0] }, { status: 201 });
  const exists = await env.DB.prepare('SELECT 1 FROM trip_items WHERE id = ?').bind(id).first();
  throw exists ? new HttpError(409, 'El ítem ya está en la plantilla') : new HttpError(404, 'Ítem no encontrado');
}
