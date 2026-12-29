import { HttpError, memberValues, readBody } from '../../_shared.js';

// El nombre también sale en los textos guardados ("Ropa Papá"). En los nombres de las cosas solo se cambia en lo común,
// donde se refiere a la persona: en lo propio, "Luz de noche" no es alguien que se llama Luz.
async function renameTexts(db, table, before, after) {
  const { results } = await db
    .prepare(`SELECT id, name, category, notes, coalesce(member, owner) AS owner FROM ${table} WHERE instr(name || category || coalesce(notes, ''), ?)`)
    .bind(before)
    .all();
  const word = new RegExp(`(?<![\\p{L}\\p{N}])${before.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'gu');
  const change = (text) => text && text.replace(word, () => after);
  const rows = results.map(({ id, name, category, notes, owner }) =>
    (owner === 'comun' ? { id, name: change(name), category: change(category), notes: change(notes) } : { id, name, category: change(category), notes }));
  return db.prepare(
    `UPDATE ${table} SET name = json_extract(j.value, '$.name'), category = json_extract(j.value, '$.category'), notes = json_extract(j.value, '$.notes')
     FROM json_each(?) AS j WHERE ${table}.id = json_extract(j.value, '$.id')`,
  ).bind(JSON.stringify(rows));
}

export async function onRequestPut({ request, params, env }) {
  const { name, color, same, members } = await memberValues(env.DB, await readBody(request), params.id);
  if (same) throw new HttpError(409, 'Ese nombre es de alguien que quitasteis. Añádelo de nuevo o elige otro');
  const old = members.find((m) => m.key === params.id);
  if (!old) throw new HttpError(404, 'Esta persona ya no existe');
  await env.DB.batch([
    env.DB.prepare('UPDATE members SET name = ?, color = ? WHERE key = ?').bind(name, color, params.id),
    ...(name === old.name ? [] : [
      await renameTexts(env.DB, 'master_items', old.name, name),
      await renameTexts(env.DB, 'trip_items', old.name, name),
    ]),
  ]);
  return new Response(null, { status: 204 });
}

// No borra nada: su lista deja de salir en la plantilla y en los viajes nuevos, y vuelve si se añade otra vez.
export async function onRequestDelete({ params, env }) {
  if (['comun', 'papa', 'mama'].includes(params.id)) throw new HttpError(400, 'Esta maleta no se puede quitar');
  const member = await env.DB.prepare('UPDATE members SET is_active = 0 WHERE key = ? RETURNING key').bind(params.id).first();
  if (!member) throw new HttpError(404, 'Esta persona ya no existe');
  return new Response(null, { status: 204 });
}
