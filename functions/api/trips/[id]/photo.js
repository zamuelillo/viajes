import { HttpError, idParam, text } from '../../../_shared.js';

const MAX_BYTES = 1_500_000; // D1 admite 2 MB por fila

export async function onRequestGet({ params, env }) {
  const photo = await env.DB.prepare('SELECT image FROM trip_photos WHERE trip_id = ?').bind(idParam(params)).first();
  if (!photo) throw new HttpError(404, 'Este viaje no tiene foto');
  return new Response(new Uint8Array(photo.image), {
    headers: {
      'Content-Type': 'image/jpeg',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=31536000, immutable', // la URL cambia con cada foto
    },
  });
}

export async function onRequestPut({ request, params, env }) {
  const id = idParam(params);
  const form = await request.formData().catch(() => null);
  const file = form?.get('image');
  if (!file || typeof file === 'string' || file.size > MAX_BYTES) throw new HttpError(400, 'La foto falta o es demasiado grande');
  const image = new Uint8Array(await file.arrayBuffer());
  const [a, b, c] = image;
  if (a !== 0xff || b !== 0xd8 || c !== 0xff) throw new HttpError(400, 'La foto debe ser JPEG');
  const fields = Object.fromEntries(form);
  const credit = text(fields, 'credit', 300);
  const source = text(fields, 'source_url', 1000);
  if (!source.startsWith('https://commons.wikimedia.org/')) throw new HttpError(400, 'La foto debe venir de Wikimedia Commons');

  const saved = await env.DB.prepare(
    `INSERT INTO trip_photos (trip_id, image, credit, source_url, updated_at)
     SELECT id, ?, ?, ?, ? FROM trips WHERE id = ?
     ON CONFLICT (trip_id) DO UPDATE SET
       image = excluded.image, credit = excluded.credit, source_url = excluded.source_url, updated_at = excluded.updated_at
     RETURNING trip_id`,
  ).bind(image, credit, source, Date.now(), id).first();
  if (!saved) throw new HttpError(404, 'Viaje no encontrado');
  return new Response(null, { status: 204 });
}

export async function onRequestDelete({ params, env }) {
  await env.DB.prepare('DELETE FROM trip_photos WHERE trip_id = ?').bind(idParam(params)).run();
  return new Response(null, { status: 204 });
}
