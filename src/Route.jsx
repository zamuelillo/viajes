import { House, Plane } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatKm, roadKm, straightKm } from './distance.js';
import PlaceField from './PlaceField.jsx';
import { countdown, today } from './labels.js';
import { Dialog } from './ui.jsx';

// En avión, línea recta; en coche, carretera, y mientras llega o si falla, una estimación.
function useDistance(home, trip) {
  const [road, setRoad] = useState(null);
  const known = Boolean(home) && trip.lat != null;
  const byCar = trip.transport === 'car';
  useEffect(() => {
    setRoad(null);
    if (!known || !byCar) return;
    const abort = new AbortController();
    roadKm(home, trip, abort.signal).then(setRoad, () => {});
    const timer = setTimeout(() => abort.abort(), 10000);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
    // Los sondeos traen objetos nuevos con los mismos valores: solo cuentan las coordenadas.
  }, [known, byCar, home?.lat, home?.lon, trip.lat, trip.lon]);
  if (!known) return null;
  if (!byCar) return formatKm(straightKm(home, trip));
  // shortcut: la carretera suele ser un 30 % más larga que la línea recta; solo se usa sin respuesta del servidor.
  return road ? formatKm(road) : `unos ${formatKm(straightKm(home, trip) * 1.3)}`;
}

export const Car = () => (
  <svg viewBox="0 0 28 28" fill="currentColor" className="size-8">
    <path fillRule="evenodd" d="M2.2 18.5c-.7 0-1.2-.5-1.2-1.2v-2.6c0-1.3.8-2.3 2-2.6l2.6-.7 2.7-3.5c.8-1 1.9-1.5 3.2-1.5h4.3c1.3 0 2.5.5 3.4 1.4l3.3 3.4 2.3.6c1.4.4 2.2 1.5 2.2 2.9v2.6c0 .7-.5 1.2-1.2 1.2h-.5a3.4 3.4 0 0 0-6.7 0H9.400a3.4 3.4 0 0 0-6.7 0zM8 11.3h4.7V8.2h-1.2c-.8 0-1.4.3-1.9.9zM14.3 11.3h5.5l-1.9-2c-.6-.7-1.3-1.1-2.1-1.1h-1.5z" />
    <circle cx="6.05" cy="19" r="2.35" />
    <circle cx="21.95" cy="19" r="2.35" />
  </svg>
);

// Días que faltan: en grande sobre la foto, a la altura del menú, o en una línea dentro de la señal.
export function Countdown({ trip }) {
  const { days, label } = countdown(trip, today());
  if (days === null) return null;
  if (!trip.photo_at) return <p className="mt-2 text-2xl font-bold tabular-nums">{days} {label}</p>;
  return (
    <p className="-mt-12 mb-14 text-center text-lg font-semibold">
      <span className="block text-[7rem] leading-[0.95] tracking-tighter text-white/90 tabular-nums">{days}</span> {label}
    </p>
  );
}

// De casa al destino: el avión o el coche avanza según se acerca el viaje.
export function Route({ trip, home, onHome }) {
  const km = useDistance(home, trip);
  const { progress } = countdown(trip, today());
  if (!home && !onHome) return null;
  return (
    <div className="mt-2 flex min-h-11 items-center gap-3 text-[0.9375rem] font-semibold">
      {home
        ? <House role="img" aria-label="Casa" size={24} className="shrink-0" />
        : <button type="button" onClick={onHome} className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white/25 px-4 backdrop-blur-lg"><House aria-hidden="true" size={18} />Poner casa</button>}
      <span aria-hidden="true" className="relative h-8 flex-1">
        <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/35" />
        {/* 2rem es lo que ocupa el vehículo: así no se sale por los extremos. */}
        <span className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white" style={{ width: `calc((100% - 2rem) * ${progress})` }} />
        <span className="absolute top-0 grid size-8 place-items-center" style={{ left: `calc((100% - 2rem) * ${progress})` }}>
          {trip.transport === 'car' ? <Car /> : <Plane size={26} strokeWidth={1} className="rotate-45 fill-current" />}
        </span>
      </span>
      {km && <span className="shrink-0 tabular-nums">{km}</span>}
    </div>
  );
}

export function HomeDialog({ home, onSave, onClose }) {
  const [error, setError] = useState(null);
  return (
    <Dialog title="Casa" onClose={onClose}>
      <p className="mb-3 px-3 text-muted">Desde aquí se cuentan los kilómetros. Basta con la ciudad y vale para toda la familia.</p>
      <PlaceField
        label="Ciudad"
        defaultValue={home?.name}
        onChange={(name, place) => {
          if (!place) return;
          setError(null);
          onSave({ name, lat: place.lat, lon: place.lon }).then(onClose, (e) => setError(e.message));
        }}
      />
      {error && <p role="alert" className="mt-3 px-3 font-semibold text-danger">{error}</p>}
      <p className="mt-4 px-3 text-xs text-muted">La ciudad se busca en Wikipedia. En coche, los kilómetros se piden al servidor de rutas de OpenStreetMap.</p>
      <div className="h-40" />
    </Dialog>
  );
}
