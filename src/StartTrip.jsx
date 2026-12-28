import { useState } from 'react';
import { Check, Choice, Field, Form } from './ui.jsx';

export default function StartTrip({ store }) {
  const [start, setStart] = useState('');
  const [transport, setTransport] = useState(null);
  return (
    <>
      <h1 className="mb-1 text-4xl font-extrabold tracking-tight">Iniciar viaje</h1>
      <p className="mb-6 text-muted">La lista se prepara sola según los días, el alojamiento y cómo vais.</p>
      <Form
        submitLabel="Generar lista de viaje"
        onSubmit={(fields) => store.mutate('POST', '/trips', { ...fields, checked_luggage: 'checked_luggage' in fields })}
      >
        <Field label="Destino">
          <input name="destination" required maxLength={200} placeholder="Asturias" autoComplete="off" className="field" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Salida">
            <input type="date" name="start_date" required value={start} onChange={(e) => setStart(e.target.value)} className="field" />
          </Field>
          <Field label="Vuelta">
            <input type="date" name="end_date" required min={start} className="field" />
          </Field>
        </div>
        <Choice legend="Temporada" name="season" options={['winter', 'summer']} />
        <Choice legend="Alojamiento" name="accommodation" options={['hotel', 'apartment', 'both']} />
        <Choice legend="Transporte" name="transport" options={['car', 'plane']} value={transport} onChange={setTransport} />
        {transport === 'plane' && <Check name="checked_luggage" label="¿Facturáis maleta?" />}
      </Form>
    </>
  );
}
