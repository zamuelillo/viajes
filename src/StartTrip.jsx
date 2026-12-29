import { useState } from 'react';
import { api } from './api.js';
import { formatDays } from './labels.js';
import { Check, Choice, Field, Form } from './ui.jsx';

export default function StartTrip() {
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [transport, setTransport] = useState(null);
  // La vuelta arranca en el día de salida: ahí se abre su calendario.
  const changeStart = (value) => {
    setStart(value);
    if (end < value) setEnd(value);
  };
  return (
    <>
      <h1 className="mb-1 text-4xl font-extrabold tracking-tight">Iniciar viaje</h1>
      <p className="mb-6 text-muted">La lista se prepara sola según los días, el alojamiento y cómo vais.</p>
      <Form
        submitLabel="Generar lista de viaje"
        onSubmit={async (fields) => {
          const { trip } = await api('POST', '/trips', { ...fields, checked_luggage: 'checked_luggage' in fields });
          location.replace(`#viaje-${trip.id}`);
        }}
      >
        <Field label="Destino">
          <input name="destination" required maxLength={200} placeholder="Asturias" autoComplete="off" className="field" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Salida">
            <input type="date" name="start_date" required value={start} onChange={(e) => changeStart(e.target.value)} className="field" />
          </Field>
          <Field label="Vuelta">
            <input
              type="date"
              name="end_date"
              required
              min={start}
              value={end}
              onChange={(e) => setEnd(e.target.value)}
              // El calendario de iOS ignora min; al salir del campo, y no al teclear, para no romper un año a medias.
              onBlur={() => end && end < start && setEnd(start)}
              className="field"
            />
          </Field>
          {start && end >= start && <p className="col-span-2 -mt-1 font-semibold">Viaje de {formatDays(start, end)}</p>}
        </div>
        <Choice legend="Temporada" name="season" options={['winter', 'summer']} />
        <Choice legend="Alojamiento" name="accommodation" options={['hotel', 'apartment', 'both']} />
        <Choice legend="Transporte" name="transport" options={['car', 'plane']} value={transport} onChange={setTransport} />
        {transport === 'plane' && <Check name="checked_luggage" label="¿Facturáis maleta?" />}
      </Form>
    </>
  );
}
