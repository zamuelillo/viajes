import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { api } from './api.js';
import { History, PastTrip } from './History.jsx';
import { OWNERS } from './labels.js';
import Master from './Master.jsx';
import StartTrip from './StartTrip.jsx';
import Trip from './Trip.jsx';
import { createTripStore } from './tripStore.js';

const store = createTripStore(api);
const POLL_MS = 10000;
const TABS = { viaje: 'Viaje', historico: 'Histórico', plantilla: 'Plantilla' };

const onHash = (listener) => {
  addEventListener('hashchange', listener);
  return () => removeEventListener('hashchange', listener);
};

function ChooseProfile({ onChoose }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-3 p-5">
      <h1 className="text-4xl font-extrabold tracking-tight">¿Quién hace la maleta?</h1>
      <p className="mb-4 text-muted">Se verá quién ha metido cada cosa. Puedes cambiarlo cuando quieras.</p>
      <button type="button" className="btn min-h-20 bg-papa text-2xl text-white" onClick={() => onChoose('papa')}>Soy Papá</button>
      <button type="button" className="btn min-h-20 bg-mama text-2xl text-white" onClick={() => onChoose('mama')}>Soy Mamá</button>
    </main>
  );
}

function OpenTrip({ data, id, profile, notify }) {
  if (data.trip?.status === 'completed') return <PastTrip id={data.trip.id} notify={notify} />;
  if (data.trip) return <Trip key={data.trip.id} data={data} store={store} profile={profile} notify={notify} />;
  if (!id) return <StartTrip />;
  return <p className="text-lg">Este viaje ya no existe. <a href="#historico" className="font-bold text-sign">Ver los demás viajes</a></p>;
}

export default function App() {
  const [profile, setProfile] = useState(() => localStorage.getItem('profile'));
  const [toast, setToast] = useState(null);
  const { data, offline } = useSyncExternalStore(store.subscribe, store.getState);
  const [tab, id] = useSyncExternalStore(onHash, () => location.hash).slice(1).split('-');
  const current = tab in TABS || tab === 'nuevo' ? tab : 'viaje';
  const tripId = current === 'viaje' ? id : undefined;

  useEffect(() => {
    const poll = () => document.visibilityState === 'visible' && store.refresh();
    store.open(tripId);
    const timer = setInterval(poll, POLL_MS);
    document.addEventListener('visibilitychange', poll);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', poll);
    };
  }, [tripId]);

  useEffect(() => {
    scrollTo(0, 0);
  }, [tab, id]);

  const notify = useCallback((message) => setToast({ message }), []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const chooseProfile = (value) => {
    localStorage.setItem('profile', value);
    setProfile(value);
  };
  if (profile !== 'papa' && profile !== 'mama') return <ChooseProfile onChoose={chooseProfile} />;

  return (
    <>
      <main className="mx-auto max-w-xl px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-40">
        <div className="mb-1 flex min-h-11 items-center justify-between gap-3">
          <p role="status" className="text-sm font-bold text-danger">{offline && 'Sin conexión: puede haber cambios que no ves.'}</p>
          <button
            type="button"
            className="min-h-11 shrink-0 font-bold text-sign"
            aria-label={`Soy ${OWNERS[profile]}. Cambiar de perfil`}
            onClick={() => chooseProfile(profile === 'papa' ? 'mama' : 'papa')}
          >
            Soy {OWNERS[profile]}
          </button>
        </div>
        {current === 'viaje' && (
          data
            ? <OpenTrip data={data} id={tripId} profile={profile} notify={notify} />
            : <p className="text-lg text-muted">{offline ? 'No se ha podido cargar el viaje. Se reintenta solo cada 10 segundos.' : 'Cargando el viaje…'}</p>
        )}
        {current === 'nuevo' && <StartTrip />}
        {current === 'historico' && (id ? <PastTrip key={id} id={id} notify={notify} /> : <History />)}
        {current === 'plantilla' && <Master />}
      </main>

      <p
        role="status"
        className={toast ? 'pointer-events-none fixed inset-x-4 bottom-[calc(8.5rem+env(safe-area-inset-bottom))] mx-auto max-w-lg rounded-lg bg-ink px-4 py-3 font-semibold text-white' : 'sr-only'}
      >
        {toast?.message}
      </p>

      <nav aria-label="Secciones" className="fixed inset-x-0 bottom-0 border-t-2 border-line bg-white pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-xl grid-cols-3">
          {Object.entries(TABS).map(([key, label]) => (
            <li key={key}>
              <a
                href={`#${key}`}
                aria-current={current === key ? 'page' : undefined}
                className="flex min-h-15 items-center justify-center border-t-4 border-transparent font-bold text-muted aria-[current=page]:border-sign aria-[current=page]:text-sign"
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
