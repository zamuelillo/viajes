import { HttpError } from '../_shared.js';

export async function onRequest({ request, next }) {
  let response;
  try {
    // La cookie de Cloudflare Access viaja sola: sin esto, otra web podría escribir en nombre del usuario.
    if (request.method !== 'GET' && request.headers.get('Sec-Fetch-Site') === 'cross-site') {
      throw new HttpError(403, 'Origen no permitido');
    }
    response = await next();
  } catch (error) {
    if (!(error instanceof HttpError)) console.error(error);
    response = Response.json(
      { error: error instanceof HttpError ? error.message : 'Error interno' },
      { status: error.status ?? 500 },
    );
  }
  response = new Response(response.body, response);
  if (!response.headers.has('Cache-Control')) response.headers.set('Cache-Control', 'no-store');
  return response;
}
