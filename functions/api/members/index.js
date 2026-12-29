import { HttpError, memberValues, oneOf, readBody } from '../../_shared.js';

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT key, name, color, is_active FROM members ORDER BY position, rowid').all();
  return Response.json({ members: results });
}

// Con copy_from, empieza con una copia de la lista de esa persona. Si el nombre es de alguien quitado, vuelve con la suya.
export async function onRequestPost({ request, env }) {
  const body = await readBody(request);
  const { name, color, same, members } = await memberValues(env.DB, body);
  if (same) {
    await env.DB.prepare('UPDATE members SET is_active = 1, name = ?, color = ? WHERE key = ?').bind(name, color, same.key).run();
    return Response.json({ key: same.key }, { status: 201 });
  }
  const from = body.copy_from ? oneOf(body, 'copy_from', members.map((m) => m.key)) : null;
  if (from === 'comun') throw new HttpError(400, 'La lista común no se puede copiar a una persona');
  const [created] = await env.DB.batch([
    env.DB.prepare("INSERT INTO members (key, name, color) SELECT 'p' || count(*), ?, ? FROM members RETURNING key").bind(name, color),
    ...(from ? [env.DB.prepare(
      `INSERT INTO master_items (name, category, owner, member, module_type, module_value, is_liquid_over_100ml, wear_on_plane, bag, qty_every_days, qty_extra, qty_max, notes)
       SELECT name, replace(category, ?, ?), 'comun', (SELECT key FROM members ORDER BY rowid DESC LIMIT 1), module_type, module_value,
              is_liquid_over_100ml, wear_on_plane, bag, qty_every_days, qty_extra, qty_max, notes
       FROM master_items WHERE is_active = 1 AND coalesce(member, owner) = ? ORDER BY id`,
    ).bind(members.find((m) => m.key === from).name, name, from)] : []),
  ]);
  return Response.json({ key: created.results[0].key }, { status: 201 });
}
