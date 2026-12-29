import { CalendarDays, ListChecks, Luggage, Settings as Gear } from 'lucide-react';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { api } from './api.js';
import { PastTrip, Trips } from './History.jsx';
import { OWNERS, setMembers, tone } from './labels.js';
import Master from './Master.jsx';
import Settings from './Settings.jsx';
import StartTrip from './StartTrip.jsx';
import Trip from './Trip.jsx';
import { createTripStore } from './tripStore.js';
import { BackLink, Brand, TopBar } from './ui.jsx';

const store = createTripStore(api);
const POLL_MS = 10000;
const TABS = {
  viaje: { label: 'Viaje', icon: Luggage },
  viajes: { label: 'Viajes', icon: CalendarDays },
  plantilla: { label: 'Plantilla', icon: ListChecks },
  ajustes: { label: 'Ajustes', icon: Gear },
};

const onHash = (listener) => {
  addEventListener('hashchange', listener);
  return () => removeEventListener('hashchange', listener);
};

function ChooseProfile({ onChoose }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-3 p-5">
      <div className="mb-6"><Brand /></div>
      <h1 className="title">¿Quién hace la maleta?</h1>
      <p className="mb-4 text-muted">Se verá quién ha metido cada cosa. Puedes cambiarlo en Ajustes.</p>
      <button type="button" className="btn tone-tile min-h-20 text-2xl" style={tone('papa')} onClick={() => onChoose('papa')}>Soy {OWNERS.papa}</button>
      <button type="button" className="btn tone-tile min-h-20 text-2xl" style={tone('mama')} onClick={() => onChoose('mama')}>Soy {OWNERS.mama}</button>
    </main>
  );
}

export default function App() {
  const [profile, setProfile] = useState(() => localStorage.getItem('profile'));
  const [toast, setToast] = useState(null);
  const [, repaint] = useState(null);
  const { data, offline } = useSyncExternalStore(store.subscribe, store.getState);
  // #pantalla-id/responsable/sección/mano o facturada
  const hash = useSyncExternalStore(onHash, () => location.hash);
  const [route, owner, category, bag] = hash.slice(1).split('/').map(decodeURIComponent);
  const [screen, id] = route.split('-');
  const current = screen in TABS || screen === 'nuevo' ? screen : 'viaje';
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

  const loadMembers = useCallback(async () => {
    const { members } = await api('GET', '/members');
    setMembers(members);
    localStorage.setItem('members', JSON.stringify(members));
    repaint(members);
  }, []);
  // También al volver a la app, por si el otro móvil ha cambiado algo. Sin respuesta, se quedan las que ya había.
  useEffect(() => {
    const load = () => document.visibilityState === 'visible' && loadMembers().catch(() => {});
    load();
    document.addEventListener('visibilitychange', load);
    return () => document.removeEventListener('visibilitychange', load);
  }, [loadMembers]);
  // El otro móvil acaba de añadir a alguien.
  const unknown = data?.items.some((item) => !(item.owner in OWNERS));
  useEffect(() => {
    if (unknown) loadMembers().catch(() => {});
  }, [unknown, loadMembers]);

  useEffect(() => {
    scrollTo(0, history.state?.y ?? 0);
  }, [hash]);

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

  const status = toast?.message ?? (offline && 'Sin conexión: puede haber cambios que no ves.');

  let view;
  if (current === 'nuevo') view = <StartTrip left={<BackLink href="#viajes" label="Volver a Viajes" />} notify={notify} />;
  else if (current === 'viajes') view = id ? <PastTrip key={id} id={id} notify={notify} /> : <Trips />;
  else if (current === 'plantilla') view = <Master />;
  else if (current === 'ajustes') view = <Settings store={store} profile={profile} onProfile={chooseProfile} onMembers={loadMembers} />;
  else if (!data) view = <><TopBar /><p className="px-1 text-muted">{offline ? 'No se ha podido cargar el viaje. Se reintenta solo cada 10 segundos.' : 'Cargando el viaje…'}</p></>;
  else if (data.trip?.status === 'completed') view = <PastTrip id={data.trip.id} notify={notify} />;
  else if (data.trip) {
    view = (
      <Trip
        key={data.trip.id}
        data={data}
        store={store}
        profile={profile}
        notify={notify}
        route={`#${route || 'viaje'}`}
        section={category === undefined ? null : { owner, category, bag }}
      />
    );
  } else if (!id) view = <StartTrip notify={notify} />;
  else view = <><TopBar /><p className="px-1">Este viaje ya no existe. <a href="#viajes" className="font-semibold text-tint">Ver los demás viajes</a></p></>;

  return (
    <>
      <main className="mx-auto max-w-[34rem] px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-36">{view}</main>

      <p
        role="status"
        className={status ? 'glass pointer-events-none fixed inset-x-4 bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.75rem)] z-20 mx-auto max-w-lg rounded-3xl px-5 py-3 text-center font-semibold' : 'sr-only'}
      >
        {status}
      </p>

      {current !== 'nuevo' && (
        <nav aria-label="Pantallas" className="pointer-events-none fixed inset-x-4 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-10 mx-auto max-w-lg pr-18">
          <ul className="glass pointer-events-auto grid h-16 grid-cols-4 rounded-full p-1">
            {Object.entries(TABS).map(([key, { label, icon: Icon }]) => (
              <li key={key}>
                <a
                  href={`#${key}`}
                  aria-current={current === key ? 'page' : undefined}
                  className="flex h-full flex-col items-center justify-center rounded-full text-xs font-semibold aria-[current=page]:bg-tint/15 aria-[current=page]:text-tint"
                >
                  <Icon aria-hidden="true" size={23} />
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
