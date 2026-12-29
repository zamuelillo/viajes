import { ChevronRight, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { api } from './api.js';
import Itinerary from './Itinerary.jsx';
import { OWNERS, formatDates, formatDays, groupTrips, today } from './labels.js';
import { PhotoCredit, TripHeader, photoUrl } from './Photo.jsx';
import { Route } from './Route.jsx';
import { AddButton, BackLink, ConfirmDialog, Dialog, Form, Menu, ModuleSelect, NotesField, TopBar, TripSign } from './ui.jsx';
import { useLoad } from './useLoad.js';

// Con foto, una postal; sin ella, la señal.
function TripCard({ trip, children }) {
  if (!trip.photo_at) return <TripSign trip={trip} as="h3">{children}</TripSign>;
  return (
    <div className="relative flex min-h-44 flex-col justify-end overflow-hidden rounded-[1.75rem] bg-sign px-4 pt-20 pb-3.5 text-white shadow-lg">
      <img src={photoUrl(trip)} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/35 to-transparent" />
      <div className="relative">
        <h3 className="title leading-tight">{trip.destination}</h3>
        <p className="font-semibold">{formatDates(trip)}</p>
        {children}
      </div>
    </div>
  );
}

function TripList({ title, trips }) {
  if (!trips.length) return null;
  return (
    <section className="mt-6">
      <h2 className="heading">{title}</h2>
      <ul className="space-y-3">
        {trips.map((trip) => (
          <li key={trip.id}>
            <a href={`#${trip.status === 'completed' ? 'viajes' : 'viaje'}-${trip.id}`} className="block rounded-[1.75rem]">
              <TripCard trip={trip}>
                <p className="mt-2 flex flex-wrap justify-between gap-x-4 text-[0.9375rem] font-semibold tabular-nums">
                  <span>{trip.checked_items} de {trip.total_items} en la maleta</span>
                  {title === 'Futuros' && <span>En {formatDays(today(), trip.start_date, 0)}</span>}
                </p>
                {trip.retrospective_notes && <p className="mt-1 line-clamp-2 text-[0.9375rem]">{trip.retrospective_notes}</p>}
                {title === 'Pasados' && trip.status === 'active' && <p className="mt-1 text-[0.9375rem]">Sin archivar: ábrelo para anotar qué faltó o sobró</p>}
              </TripCard>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Trips({ me }) {
  const { data, error } = useLoad('/trips');
  const groups = groupTrips(data?.trips ?? [], today());
  return (
    <>
      <TopBar right={me} />
      <h1 className="title px-1">Viajes</h1>
      {error && <p role="alert" className="mt-4 px-1 font-semibold text-danger">{error}</p>}
      {data?.trips.length === 0 && (
        <>
          <p className="my-4 px-1">Todavía no hay viajes. Puedes preparar varios con antelación.</p>
          <a href="#nuevo" className="btn-primary flex items-center justify-center">Iniciar viaje</a>
        </>
      )}
      <TripList title="En curso" trips={groups.current} />
      <TripList title="Futuros" trips={groups.future} />
      <TripList title="Pasados" trips={groups.past} />
      <AddButton label="Iniciar viaje" onClick={() => { location.hash = 'nuevo'; }} />
    </>
  );
}

export function PastTrip({ id, notify }) {
  const { data, error, reload } = useLoad(`/trips/${id}`);
  const [promoting, setPromoting] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const added = data?.items.filter((item) => item.added_manually) ?? [];
  return (
    <>
      <TopBar
        left={<BackLink href="#viajes" label="Volver a Viajes" />}
        right={data && <Menu actions={[{ label: 'Borrar viaje', icon: Trash2, onClick: () => setDeleting(true), danger: true }]} />}
      />
      {error && <p role="alert" className="px-1 font-semibold text-danger">{error}</p>}
      {data && (
        <>
          <TripHeader trip={data.trip}><Route trip={data.trip} home={data.home} /></TripHeader>
          <h2 className="heading mt-6">¿Qué faltó o sobró?</h2>
          <Form
            submitLabel="Guardar nota"
            onSubmit={async (fields) => {
              await api('PATCH', `/trips/${id}`, fields);
              notify('Nota guardada');
            }}
          >
            <NotesField trip={data.trip} />
          </Form>
          {data.stays.length > 0 && <><h2 className="heading mt-6">Itinerario</h2><Itinerary trip={data.trip} stays={data.stays} /></>}
          <h2 className="heading mt-6">Añadido sobre la marcha</h2>
          {added.length === 0 && <p className="px-3 text-muted">En este viaje no añadisteis nada a mano.</p>}
          <ul className="group-card">
            {added.map((item) => (
              <li key={item.id}>
                <div className="row">
                  <span className="min-w-0 flex-1 leading-snug wrap-anywhere">{item.name}<span className="block text-sm text-muted">{OWNERS[item.owner]}</span></span>
                  {item.master_item_id
                    ? <span className="text-[0.9375rem] text-muted">Ya en la plantilla</span>
                    : <button type="button" className="min-h-11 rounded-full bg-fill px-4 text-[0.9375rem] font-semibold text-tint" onClick={() => setPromoting(item)}>A la plantilla</button>}
                </div>
              </li>
            ))}
          </ul>
          <details className="group-card group mt-6">
            <summary className="row cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              <span className="flex-1">Ver la lista del viaje</span>
              <span className="text-muted tabular-nums">{data.items.length}</span>
              <ChevronRight aria-hidden="true" size={18} className="text-muted group-open:rotate-90" />
            </summary>
            <ul className="border-t border-line">
              {data.items.map((item) => (
                <li key={item.id}>
                  <div className="row">
                    <span className="min-w-0 flex-1 leading-snug wrap-anywhere">
                      {item.name}
                      <span className="block text-sm text-muted">{item.category}{item.is_checked ? '' : '. No se metió'}</span>
                    </span>
                    {item.quantity && <span className="text-muted tabular-nums">{item.quantity}</span>}
                  </div>
                </li>
              ))}
            </ul>
          </details>
          {data.trip.photo_at && <PhotoCredit credit={data.trip.photo_credit} href={data.trip.photo_source} />}
        </>
      )}
      {promoting && (
        <Dialog title="Pasar a la plantilla" submitLabel="Pasar a la plantilla" onClose={() => setPromoting(null)}>
          <Form
            onSubmit={async (fields) => {
              await api('POST', `/trip-items/${promoting.id}/promote`, fields);
              setPromoting(null);
              reload();
            }}
          >
            <p className="px-4 text-xl font-semibold">{promoting.name}</p>
            <div className="group-card"><ModuleSelect /></div>
          </Form>
        </Dialog>
      )}
      {deleting && (
        <ConfirmDialog
          title="Borrar viaje"
          question={`¿Borrar el viaje a ${data.trip.destination}, su lista, su itinerario y su nota? No se puede recuperar.`}
          confirmLabel="Borrar"
          onConfirm={() => api('DELETE', `/trips/${id}`).then(() => { location.hash = 'viajes'; })}
          onClose={() => setDeleting(false)}
        />
      )}
    </>
  );
}
