// Kilómetros en línea recta entre dos puntos { lat, lon }.
export function straightKm(a, b) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

// Por carretera, con el servidor de rutas de OpenStreetMap. Cada par de sitios se pregunta una sola vez por móvil.
export async function roadKm(a, b, signal) {
  const point = ({ lat, lon }) => `${lon.toFixed(2)},${lat.toFixed(2)}`; // unos 1 km: ni hace falta más ni se da más
  const route = `${point(a)};${point(b)}`;
  const saved = localStorage.getItem(`km:${route}`);
  if (saved) return Number(saved);
  const res = await fetch(`https://routing.openstreetmap.de/routed-car/route/v1/driving/${route}?overview=false`, { signal });
  const data = await res.json();
  const km = data.routes?.[0]?.distance / 1000;
  // Si no hay carretera hasta allí (una isla), da la ruta al punto más cercano: sale más corta que la línea recta.
  if (!(km > straightKm(a, b) * 0.95)) throw new Error('Sin ruta por carretera');
  localStorage.setItem(`km:${route}`, km);
  return km;
}

const number = new Intl.NumberFormat('es-ES', { useGrouping: 'always', maximumFractionDigits: 0 });
export const formatKm = (km) => `${number.format(km > 100 ? Math.round(km / 10) * 10 : km)} km`;
