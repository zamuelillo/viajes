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

const dateFormat = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const formatDates = (trip) => dateFormat.formatRange(new Date(trip.start_date), new Date(trip.end_date));

export const tripModules = (trip) => [
  MODULES[trip.season],
  MODULES[trip.accommodation],
  trip.transport === 'plane' ? `Avión ${trip.checked_luggage ? 'facturando' : 'sin facturar'}` : MODULES.car,
];
