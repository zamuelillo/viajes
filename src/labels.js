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

export function formatDates(trip) {
  const [start, end] = [new Date(trip.start_date), new Date(trip.end_date)];
  const days = (end - start) / 86400000 + 1;
  return `${dateFormat.formatRange(start, end)} (${days} ${days === 1 ? 'día' : 'días'})`;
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
