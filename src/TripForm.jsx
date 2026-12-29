import { useState } from 'react';
import DateRange from './DateRange.jsx';
import { MODULES, formatDays } from './labels.js';
import PlaceField from './PlaceField.jsx';
import { Choice, Form, Switch } from './ui.jsx';

// Datos de un viaje, nuevo o ya creado. onSubmit recibe lo que espera la API.
export default function TripForm({ trip = {}, submitLabel, onSubmit, onDestination }) {
  const [start, setStart] = useState(trip.start_date ?? '');
  const [end, setEnd] = useState(trip.end_date ?? '');
  const [season, setSeason] = useState(trip.season);
  const [accommodation, setAccommodation] = useState(trip.accommodation);
  const [transport, setTransport] = useState(trip.transport);
  const [place, setPlace] = useState(trip.lat == null ? null : trip);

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
      <DateRange
        labels={['Salida', 'Vuelta']}
        start={start}
        end={end}
        onChange={(from, to) => {
          setStart(from);
          setEnd(to);
        }}
      />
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
