export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT owner, name FROM owner_names').all();
  return Response.json({ names: Object.fromEntries(results.map(({ owner, name }) => [owner, name])) });
}
