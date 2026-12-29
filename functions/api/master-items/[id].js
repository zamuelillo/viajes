import { HttpError, idParam, itemValues, moduleValues, quantityValues, readBody, withOwner } from '../../_shared.js';

// Sustituye el ítem completo: hay que enviar todos los campos.
export async function onRequestPut({ request, params, env }) {
  const body = await readBody(request);
  const item = await env.DB.prepare(
    `UPDATE master_items
     SET name = ?, category = ?, owner = ?, member = ?, is_liquid_over_100ml = ?, wear_on_plane = ?, notes = ?, bag = ?,
         module_type = ?, module_value = ?, qty_every_days = ?, qty_extra = ?, qty_max = ?
     WHERE id = ? AND is_active = 1 RETURNING *`,
  ).bind(...await itemValues(env.DB, body), ...moduleValues(body), ...quantityValues(body), idParam(params)).first();
  if (!item) throw new HttpError(404, 'Ítem no encontrado');
  return Response.json({ item: withOwner(item) });
}

// Borrado lógico: deja de aparecer y de copiarse a viajes nuevos, pero se puede recuperar en la BD.
export async function onRequestDelete({ params, env }) {
  const item = await env.DB.prepare('UPDATE master_items SET is_active = 0 WHERE id = ? AND is_active = 1 RETURNING id')
    .bind(idParam(params))
    .first();
  if (!item) throw new HttpError(404, 'Ítem no encontrado');
  return new Response(null, { status: 204 });
}
