import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { MODULES, dateFormat, formatDays, monthDays, today } from './labels.js';
import PlaceField from './PlaceField.jsx';
import { Choice, Form, Switch } from './ui.jsx';

const monthFormat = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dayFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'full', timeZone: 'UTC' });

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

// Datos de un viaje, nuevo o ya creado. onSubmit recibe lo que espera la API.
export default function TripForm({ trip = {}, submitLabel, onSubmit, onDestination }) {
  const [start, setStart] = useState(trip.start_date ?? '');
  const [end, setEnd] = useState(trip.end_date ?? '');
  const [picking, setPicking] = useState(trip.id ? null : 'start');
  const [season, setSeason] = useState(trip.season);
  const [accommodation, setAccommodation] = useState(trip.accommodation);
  const [transport, setTransport] = useState(trip.transport);
  const [place, setPlace] = useState(trip.lat == null ? null : trip);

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
        return onSubmit({ ...fields, start_date: start, end_date: end, lat: place?.lat, lon: place?.lon, checked_luggage: 'checked_luggage' in fields });
      }}
    >
      <PlaceField
        label="Destino"
        name="destination"
        defaultValue={trip.destination}
        picked={place !== null}
        freeText
        onChange={(text, chosen) => {
          setPlace(chosen);
          onDestination?.(text, chosen);
        }}
      />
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
