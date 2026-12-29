import { HttpError, bagValue, flag, idParam, oneOf, readBody, requireActiveTrip, withOwner } from '../../../_shared.js';

// Marcar ({ is_checked, checked_by }) o cambiar de maleta en avión ({ bag }).
// Recibe el estado deseado, no "cambia al contrario": dos toques simultáneos no se anulan entre sí.
export async function onRequestPatch({ request, params, env }) {
  const body = await readBody(request);
  const id = idParam(params);
  if (body.is_checked === undefined && !body.bag) throw new HttpError(400, '"is_checked" es obligatorio');
  const bag = bagValue(body);
  const checked = flag(body, 'is_checked');
  const checkedBy = checked ? oneOf(body, 'checked_by', ['papa', 'mama']) : null;

  const find = env.DB.prepare('SELECT * FROM trip_items WHERE id = ?').bind(id);
  const item = await find.first();
  if (!item) throw new HttpError(404, 'Ítem no encontrado');
  await requireActiveTrip(env.DB, item.trip_id);
  if (bag) {
    const moved = await env.DB.prepare('UPDATE trip_items SET bag = ? WHERE id = ? RETURNING *').bind(bag, id).first();
    return Response.json({ item: withOwner(moved) });
  }
  // Si ya estaba marcado, se conserva quién lo marcó primero.
  await env.DB.prepare('UPDATE trip_items SET is_checked = ?1, checked_by = ?2 WHERE id = ?3 AND is_checked <> ?1')
    .bind(checked, checkedBy, id)
    .run();
  return Response.json({ item: withOwner(await find.first()) });
}
