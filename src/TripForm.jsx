import { ChevronLeft, ChevronRight, MapPin, Pencil } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MODULES, dateFormat, formatDays, monthDays } from './labels.js';
import { plain, searchPlaces } from './photos.js';
import { Choice, Form, Switch } from './ui.jsx';

const monthFormat = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dayFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'full', timeZone: 'UTC' });
const today = () => new Date().toLocaleDateString('sv'); // AAAA-MM-DD en hora local

function addMonths(month, count) {
  const date = new Date(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + count);
  return date.toISOString().slice(0, 7);
}

function Calendar({ start, end, min, onPick }) {
  const [month, setMonth] = useState((min || start || today()).slice(0, 7));
  const { offset, days } = monthDays(month);
  return (
    <div className="px-3 pb-3">
      <div className="flex items-center justify-between pl-2 font-semibold">
        <span aria-live="polite" className="first-letter:uppercase">{monthFormat.format(new Date(month))}</span>
        <span className="flex text-tint">
          <button type="button" aria-label="Mes anterior" onClick={() => setMonth(addMonths(month, -1))} className="grid size-11 place-items-center"><ChevronLeft aria-hidden="true" /></button>
          <button type="button" aria-label="Mes siguiente" onClick={() => setMonth(addMonths(month, 1))} className="grid size-11 place-items-center"><ChevronRight aria-hidden="true" /></button>
        </span>
      </div>
      <div className="grid grid-cols-7 text-center">
        {[...'LMXJVSD'].map((day) => <span key={day} aria-hidden="true" className="text-xs font-semibold text-muted">{day}</span>)}
        {days.map((day, i) => {
          const edge = day === start || day === end;
          return (
            <button
              key={day}
              type="button"
              disabled={day < min}
              aria-pressed={edge}
              aria-label={dayFormat.format(new Date(day))}
              onClick={() => onPick(day)}
              style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
              className={`h-10 tabular-nums disabled:text-muted disabled:opacity-50 ${edge ? 'bg-sign font-bold text-white disabled:text-white disabled:opacity-100' : start && day > start && day < end ? 'bg-sign/15 dark:bg-sign/50' : ''} ${day === start ? 'rounded-l-full' : ''} ${day === end || (edge && !end) ? 'rounded-r-full' : ''}`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Destino con sugerencias. onChange(texto, sitio): sitio es null mientras no se elige uno o no se escribe su nombre exacto.
function DestinationField({ onChange }) {
  const [text, setText] = useState('');
  const [places, setPlaces] = useState([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setPlaces([]);
    if (!open || text.trim().length < 2) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      // Sin sugerencias se puede seguir escribiendo el destino a mano.
      const found = await searchPlaces(text, abort.signal).catch(() => []);
      if (abort.signal.aborted) return;
      setPlaces(found.slice(0, 4));
    }, 400);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [text, open]);

  const leave = () => {
    const exact = places.find((place) => plain(place.name) === plain(text));
    if (exact) onChange(text, exact);
    setOpen(false);
  };
  const choose = (name, place) => {
    document.activeElement.blur(); // cierra el teclado
    setText(name);
    setOpen(false);
    onChange(name, place);
  };
  return (
    <div className="space-y-2">
      <input
        name="destination"
        aria-label="Destino"
        placeholder="Destino"
        required
        maxLength={200}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
          onChange(event.target.value, null);
        }}
        onBlur={leave}
        autoComplete="off"
        className="field"
      />
      {places.length > 0 && (
        // Sin preventDefault, el campo perdería el foco y la lista se cerraría antes del toque.
        <ul aria-label="Sitios" className="group-card" onMouseDown={(event) => event.preventDefault()}>
          {places.map((place) => (
            <li key={place.item} className="[--inset:3.25rem]">
              <button type="button" className="row" onClick={() => choose(place.name, place)}>
                <MapPin aria-hidden="true" size={22} className="shrink-0 text-tint" />
                <span className="min-w-0 leading-snug">{place.name}<span className="line-clamp-1 text-sm text-muted">{place.description}</span></span>
              </button>
            </li>
          ))}
          <li className="[--inset:3.25rem]">
            <button type="button" className="row" onClick={() => choose(text.trim(), null)}>
              <Pencil aria-hidden="true" size={20} className="mx-px shrink-0 text-tint" />
              <span className="min-w-0 leading-snug wrap-anywhere">Usar "{text.trim()}"<span className="block text-sm text-muted">Sin foto</span></span>
            </button>
          </li>
        </ul>
      )}
    </div>
  );
}

// Datos de un viaje, nuevo o ya creado. onSubmit recibe lo que espera la API.
export default function TripForm({ trip = {}, submitLabel, onSubmit, onDestination }) {
  const [start, setStart] = useState(trip.start_date ?? '');
  const [end, setEnd] = useState(trip.end_date ?? '');
  const [picking, setPicking] = useState(trip.id ? null : 'start');
  const [season, setSeason] = useState(trip.season);
  const [accommodation, setAccommodation] = useState(trip.accommodation);
  const [transport, setTransport] = useState(trip.transport);

  const pick = (day) => {
    if (picking === 'start') {
      setStart(day);
      if (end && end < day) setEnd('');
      setPicking('end');
    } else {
      setEnd(day);
      setPicking(null);
    }
  };
  const dateRow = ({ field, label, value }) => (
    <button
      type="button"
      className="row justify-between"
      aria-expanded={picking === field}
      disabled={field === 'end' && !start}
      onClick={() => setPicking(picking === field ? null : field)}
    >
      {label}
      <span className={`rounded-full bg-fill px-3 py-1.5 ${picking === field ? 'font-semibold text-tint' : ''}`}>
        {value ? dateFormat.format(new Date(value)) : 'Elegir'}
      </span>
    </button>
  );

  return (
    <Form
      submitLabel={submitLabel}
      onSubmit={(fields) => {
        if (!start || !end) throw new Error('Elige el día de salida y el de vuelta');
        return onSubmit({ ...fields, start_date: start, end_date: end, checked_luggage: 'checked_luggage' in fields });
      }}
    >
      {onDestination
        ? <DestinationField onChange={onDestination} />
        : <input name="destination" aria-label="Destino" placeholder="Destino" required maxLength={200} defaultValue={trip.destination} autoComplete="off" className="field" />}
      <div className="group-card">
        {dateRow({ field: 'start', label: 'Salida', value: start })}
        {dateRow({ field: 'end', label: 'Vuelta', value: end })}
        {picking && <Calendar key={picking} start={start} end={end} min={picking === 'end' ? start : ''} onPick={pick} />}
      </div>
      {start && end && <p className="px-4 text-[0.9375rem] text-muted">Viaje de {formatDays(start, end)}</p>}
      <Choice legend="Temporada" name="season" options={{ winter: MODULES.winter, summer: MODULES.summer }} value={season} onChange={setSeason} />
      <Choice legend="Alojamiento" name="accommodation" options={{ hotel: MODULES.hotel, apartment: MODULES.apartment, both: 'Los dos' }} value={accommodation} onChange={setAccommodation} />
      <Choice legend="Transporte" name="transport" options={{ car: MODULES.car, plane: MODULES.plane }} value={transport} onChange={setTransport} />
      {transport === 'plane' && (
        <div className="group-card"><Switch name="checked_luggage" label="Facturamos maleta" defaultChecked={trip.checked_luggage === 1} /></div>
      )}
    </Form>
  );
}
