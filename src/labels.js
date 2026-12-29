// Personas con maleta. Se rellenan con las de la BD (/api/members); OWNERS es { clave: nombre } de todas, también las quitadas.
export const MEMBERS = [];
export const OWNERS = {};

export function setMembers(list) {
  MEMBERS.splice(0, MEMBERS.length, ...list);
  for (const key in OWNERS) delete OWNERS[key];
  for (const { key, name } of list) OWNERS[key] = name;
}
// Las últimas que se vieron, para tenerlas ya al abrir la app.
setMembers(JSON.parse(globalThis.localStorage?.getItem('members') ?? 'null') ?? [
  { key: 'comun', name: 'Común', color: 'blue', is_active: 1 },
  { key: 'papa', name: 'Papá', color: 'teal', is_active: 1 },
  { key: 'mama', name: 'Mamá', color: 'purple', is_active: 1 },
  { key: 'nina', name: 'Niña', color: 'yellow', is_active: 1 },
]);

// Para elegir de quién es algo; quien lo tiene ahora sale aunque se haya quitado.
export const ownerOptions = (current) =>
  Object.fromEntries(MEMBERS.filter((m) => m.is_active || m.key === current).map((m) => [m.key, m.name]));

export const COLORS = {
  blue: { label: 'Azul', value: '#0b4ea2' },
  teal: { label: 'Turquesa', value: '#0f7c6e' },
  green: { label: 'Verde', value: '#3a7d22' },
  yellow: { label: 'Amarillo', value: '#f2b705' },
  orange: { label: 'Naranja', value: '#b8500a' },
  red: { label: 'Rojo', value: '#c4362b' },
  pink: { label: 'Rosa', value: '#c2417f' },
  purple: { label: 'Morado', value: '#7a4fb5' },
};

// style para las clases tone-text y tone-tile.
export const colorTone = (color) => ({ '--tone': COLORS[color].value, '--tone-ink': color === 'yellow' ? '#000' : '#fff' });
export const tone = (owner) => colorTone(MEMBERS.find((m) => m.key === owner)?.color ?? 'blue');

export const BAGS = { hand: 'De mano', checked: 'Facturada' };

export const MODULES = {
  all: 'Todos los viajes',
  winter: 'Invierno',
  summer: 'Verano',
  hotel: 'Hotel',
  apartment: 'Apartamento',
  car: 'Coche',
  plane: 'Avión',
};

export const LABELS = { ...MODULES, both: 'Hotel y apartamento' };

export const dateFormat = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

// Incluye el día de salida y el de vuelta; con extra = 0, los que faltan hasta end.
export function formatDays(start, end, extra = 1) {
  const days = (new Date(end) - new Date(start)) / 86400000 + extra;
  return `${days} ${days === 1 ? 'día' : 'días'}`;
}

export const formatDates = ({ start_date: start, end_date: end }) =>
  `${dateFormat.formatRange(new Date(start), new Date(end))} (${formatDays(start, end)})`;

export const today = () => new Date().toLocaleDateString('sv'); // AAAA-MM-DD en hora local

export const addDays = (day, count) => new Date(Date.parse(day) + count * 86400000).toISOString().slice(0, 10);

export function formatNights({ check_in: from, check_out: to }) {
  const nights = (Date.parse(to) - Date.parse(from)) / 86400000;
  return `${nights} ${nights === 1 ? 'noche' : 'noches'}`;
}

const shortDate = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });
export const formatStay = (stay) => `${shortDate.formatRange(new Date(stay.check_in), new Date(stay.check_out))}, ${formatNights(stay)}`;

// Ida, alojamientos, noches sin cubrir y vuelta, por orden. Lo que queda fuera de las fechas del viaje va con outside.
export function itinerary({ start_date: start, end_date: end }, stays) {
  const rows = [{ type: 'out', day: start }];
  let covered = start; // hasta qué día hay dónde dormir
  const gap = (to) => to > covered && rows.push({ type: 'gap', day: covered, check_in: covered, check_out: to });
  for (const stay of [...stays].sort((a, b) => a.check_in.localeCompare(b.check_in) || a.id - b.id)) {
    gap(stay.check_in < end ? stay.check_in : end);
    rows.push({ type: 'stay', day: stay.check_in, stay, outside: stay.check_in < start || stay.check_out > end });
    if (stay.check_out > covered) covered = stay.check_out < end ? stay.check_out : end;
  }
  gap(end);
  rows.push({ type: 'back', day: end });
  const order = { out: 0, gap: 1, stay: 1, back: 2 };
  return rows.sort((a, b) => a.day.localeCompare(b.day) || order[a.type] - order[b.type]);
}

// Cuenta atrás: días que faltan o por qué día va el viaje (null si ha terminado), y avance de 0 a 1 desde que se creó hasta la salida.
export function countdown({ start_date: start, end_date: end, created_at: created, status }, now) {
  const between = (a, b) => (Date.parse(b) - Date.parse(a)) / 86400000;
  if (status === 'completed' || now > end) return { days: null, progress: 1 };
  if (now >= start) return { days: between(start, now) + 1, label: `de ${formatDays(start, end)} de aventura`, progress: 1 };
  const left = between(now, start);
  const wait = between(created.slice(0, 10), start);
  return {
    days: left,
    label: left === 1 ? 'día para la aventura' : 'días para la aventura',
    progress: Math.min(1, Math.max(0, 1 - left / wait)),
  };
}

export function groupTrips(trips, today) {
  const groups = { current: [], future: [], past: [] };
  for (const trip of trips) {
    if (trip.status === 'completed' || trip.end_date < today) groups.past.push(trip);
    else groups[trip.start_date > today ? 'future' : 'current'].push(trip);
  }
  groups.future.reverse(); // la API los da del más lejano al más próximo
  return groups;
}

// Días de un mes 'AAAA-MM' y huecos antes del día 1, con la semana empezando en lunes.
export function monthDays(month) {
  const first = new Date(month);
  const count = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return {
    offset: (first.getUTCDay() + 6) % 7,
    days: Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`),
  };
}

// Agrupa los ítems de un viaje por responsable y categoría, en el orden en que llegan.
export function tripSections(items) {
  const sections = new Map();
  for (const item of items) {
    const key = `${item.owner}/${item.category}`;
    if (!sections.has(key)) sections.set(key, { owner: item.owner, category: item.category, items: [] });
    sections.get(key).items.push(item);
  }
  return [...sections.values()];
}

// Bajo el nombre de cada persona, "Ropa Papá" se lee mejor como "Ropa".
export const sectionName = ({ owner, category }) => category.replace(` ${OWNERS[owner]}`, '');

export function formatQuantity({ qty_every_days: every, qty_extra: extra, qty_max: max }) {
  if (!every) return extra ? String(extra) : null;
  return [every === 1 ? '1 al día' : `1 cada ${every} días`, extra > 0 && `${extra} de más`, max && `máximo ${max}`].filter(Boolean).join(', ');
}

export const tripModules = (trip) => [
  MODULES[trip.season],
  LABELS[trip.accommodation],
  trip.transport === 'plane' ? `Avión ${trip.checked_luggage ? 'facturando' : 'sin facturar'}` : MODULES.car,
];
