import { useState } from 'react';
import { api } from './api.js';
import { formatDates, tripModules } from './labels.js';
import { Dialog, Field, Form, ModuleSelect, TripSign } from './ui.jsx';
import { useLoad } from './useLoad.js';

export function History() {
  const { data, error } = useLoad('/trips');
  return (
    <>
      <h1 className="mb-6 text-4xl font-extrabold tracking-tight">Histórico</h1>
      {error && <p role="alert" className="font-bold text-danger">{error}</p>}
      {data?.trips.length === 0 && <p className="text-lg">Aquí aparecerán los viajes que archivéis, con lo que faltó o sobró.</p>}
      <ul className="space-y-2">
        {data?.trips.map((trip) => (
          <li key={trip.id}>
            <a href={`#historico/${trip.id}`} className="block rounded-lg bg-white px-4 py-3">
              <span className="block text-xl font-extrabold wrap-anywhere">{trip.destination}</span>
              <span className="block">{formatDates(trip)}</span>
              <span className="block text-sm text-muted">{tripModules(trip).join(', ')}. {trip.checked_items} de {trip.total_items} en la maleta.</span>
              {trip.retrospective_notes && <span className="mt-1 line-clamp-2 block text-sm">{trip.retrospective_notes}</span>}
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}

export function PastTrip({ id, notify }) {
  const { data, error, reload } = useLoad(`/trips/${id}`);
  const [promoting, setPromoting] = useState(null);
  const added = data?.items.filter((item) => item.added_manually) ?? [];
  return (
    <>
      <a href="#historico" className="mb-2 inline-flex min-h-11 items-center font-bold text-sign">Volver al histórico</a>
      {error && <p role="alert" className="font-bold text-danger">{error}</p>}
      {data && (
        <>
          <TripSign trip={data.trip} />
          <div className="mt-6">
            <Form
              submitLabel="Guardar nota"
              onSubmit={async (fields) => {
                await api('PATCH', `/trips/${id}`, fields);
                notify('Nota guardada');
              }}
            >
              <Field label="¿Qué faltó o sobró?">
                <textarea name="retrospective_notes" rows={4} maxLength={5000} defaultValue={data.trip.retrospective_notes ?? ''} className="field py-2" />
              </Field>
            </Form>
          </div>
          <h2 className="mt-8 mb-2 text-xl font-extrabold">Añadido sobre la marcha</h2>
          {added.length === 0 && <p className="text-muted">En este viaje no añadisteis nada a mano.</p>}
          <ul className="rounded-lg bg-white">
            {added.map((item) => (
              <li key={item.id} className="border-t border-line px-4 py-3 first:border-t-0">
                <p className="font-semibold wrap-anywhere">{item.name}</p>
                {item.master_item_id
                  ? <p className="text-sm text-muted">Ya está en la plantilla maestra</p>
                  : <button type="button" className="min-h-11 font-bold text-sign" onClick={() => setPromoting(item)}>Promover a plantilla maestra</button>}
              </li>
            ))}
          </ul>
        </>
      )}
      {promoting && (
        <Dialog title="Promover a plantilla" onClose={() => setPromoting(null)}>
          <Form
            submitLabel="Promover a plantilla maestra"
            onSubmit={async (fields) => {
              await api('POST', `/trip-items/${promoting.id}/promote`, fields);
              setPromoting(null);
              reload();
            }}
          >
            <p className="text-lg font-semibold">{promoting.name}</p>
            <ModuleSelect label="En qué viajes hace falta" />
          </Form>
        </Dialog>
      )}
    </>
  );
}
