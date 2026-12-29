export async function api(method, path, body) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    // También ocurre si caduca la sesión de Cloudflare Access: al recargar vuelve a pedir acceso.
    throw new Error('No hay conexión. Comprueba la red o recarga la página.');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    throw Object.assign(new Error(data?.error ?? 'El servidor no responde bien. Recarga la página.'), { status: res.status });
  }
  return data;
}
