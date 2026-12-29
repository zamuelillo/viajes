import { CalendarDays, CircleUserRound, ListChecks, Luggage, Settings as Gear } from 'lucide-react';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { api } from './api.js';
import { PastTrip, Trips } from './History.jsx';
import { OWNERS } from './labels.js';
import Master from './Master.jsx';
import Settings from './Settings.jsx';
import StartTrip from './StartTrip.jsx';
import Trip from './Trip.jsx';
import { createTripStore } from './tripStore.js';
import { BackLink, TopBar } from './ui.jsx';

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
      <p className="mb-4 font-road text-2xl font-extrabold text-tint">Trotamaletas</p>
      <h1 className="title">¿Quién hace la maleta?</h1>
      <p className="mb-4 text-muted">Se verá quién ha metido cada cosa. Puedes cambiarlo cuando quieras.</p>
      <button type="button" className="btn min-h-20 bg-papa text-2xl text-white" onClick={() => onChoose('papa')}>Soy Papá</button>
      <button type="button" className="btn min-h-20 bg-mama text-2xl text-white" onClick={() => onChoose('mama')}>Soy Mamá</button>
    </main>
  );
}

export default function App() {
  const [profile, setProfile] = useState(() => localStorage.getItem('profile'));
  const [toast, setToast] = useState(null);
  const { data, offline } = useSyncExternalStore(store.subscribe, store.getState);
  // #pantalla-id/responsable/sección
  const hash = useSyncExternalStore(onHash, () => location.hash);
  const [route, owner, category] = hash.slice(1).split('/').map(decodeURIComponent);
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

  const me = (
    <button
      type="button"
      className="glass glass-btn px-4"
      aria-label={`Soy ${OWNERS[profile]}. Cambiar de perfil`}
      onClick={() => chooseProfile(profile === 'papa' ? 'mama' : 'papa')}
    >
      <CircleUserRound aria-hidden="true" size={21} />
      {OWNERS[profile]}
    </button>
  );
  const status = toast?.message ?? (offline && 'Sin conexión: puede haber cambios que no ves.');

  let view;
  if (current === 'nuevo') view = <StartTrip left={<BackLink href="#viajes" label="Volver a Viajes" />} notify={notify} />;
  else if (current === 'viajes') view = id ? <PastTrip key={id} id={id} notify={notify} /> : <Trips me={me} />;
  else if (current === 'plantilla') view = <Master me={me} />;
  else if (current === 'ajustes') view = <Settings store={store} profile={profile} onProfile={chooseProfile} />;
  else if (!data) view = <><TopBar left={me} /><p className="px-1 text-muted">{offline ? 'No se ha podido cargar el viaje. Se reintenta solo cada 10 segundos.' : 'Cargando el viaje…'}</p></>;
  else if (data.trip?.status === 'completed') view = <PastTrip id={data.trip.id} notify={notify} />;
  else if (data.trip) {
    view = (
      <Trip
        key={data.trip.id}
        data={data}
        store={store}
        profile={profile}
        notify={notify}
        me={me}
        route={`#${route || 'viaje'}`}
        section={category === undefined ? null : { owner, category }}
      />
    );
  } else if (!id) view = <StartTrip left={me} notify={notify} />;
  else view = <><TopBar left={me} /><p className="px-1">Este viaje ya no existe. <a href="#viajes" className="font-semibold text-tint">Ver los demás viajes</a></p></>;

  // En las pantallas principales, donde arriba queda sitio entre los botones.
  const onTrip = current === 'viaje' && category === undefined && data?.trip?.status === 'active';
  const named = onTrip || current === 'plantilla' || current === 'ajustes' || (current === 'viajes' && !id);

  return (
    <>
      {named && (
        <p className={`pointer-events-none absolute inset-x-0 top-[max(0.5rem,env(safe-area-inset-top))] z-1 mx-auto h-11 max-w-[34rem] items-center px-5 font-road text-lg font-extrabold ${onTrip ? 'hidden justify-center min-[23rem]:flex' : 'flex'} ${onTrip && data.trip.photo_at ? 'text-white [text-shadow:0_1px_8px_rgb(0_0_0/0.6)]' : 'text-tint'}`}>
          Trotamaletas
        </p>
      )}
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
