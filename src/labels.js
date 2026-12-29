export const OWNERS = { comun: 'Común', papa: 'Papá', mama: 'Mamá', nina: 'Niña' };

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

const dateFormat = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

// Incluye el día de salida y el de vuelta.
export function formatDays(start, end) {
  const days = (new Date(end) - new Date(start)) / 86400000 + 1;
  return `${days} ${days === 1 ? 'día' : 'días'}`;
}

export const formatDates = ({ start_date: start, end_date: end }) =>
  `${dateFormat.formatRange(new Date(start), new Date(end))} (${formatDays(start, end)})`;

export function groupTrips(trips, today) {
  const groups = { current: [], future: [], past: [] };
  for (const trip of trips) {
    if (trip.status === 'completed' || trip.end_date < today) groups.past.push(trip);
    else groups[trip.start_date > today ? 'future' : 'current'].push(trip);
  }
  groups.future.reverse(); // la API los da del más lejano al más próximo
  return groups;
}

export function formatQuantity({ qty_every_days: every, qty_extra: extra, qty_max: max }) {
  if (!every) return extra ? `Cantidad: ${extra}` : null;
  return [every === 1 ? '1 al día' : `1 cada ${every} días`, extra > 0 && `${extra} de más`, max && `máximo ${max}`].filter(Boolean).join(', ');
}

export const tripModules = (trip) => [
  MODULES[trip.season],
  LABELS[trip.accommodation],
  trip.transport === 'plane' ? `Avión ${trip.checked_luggage ? 'facturando' : 'sin facturar'}` : MODULES.car,
];
