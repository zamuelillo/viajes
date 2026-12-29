import { ChevronRight, House } from 'lucide-react';
import { useState } from 'react';
import { OWNERS } from './labels.js';
import { HomeDialog } from './Route.jsx';
import { THEMES, getTheme, setTheme } from './theme.js';
import { Choice } from './ui.jsx';
import { useLoad } from './useLoad.js';

export default function Settings({ store, profile, onProfile }) {
  const { data, error, reload } = useLoad('/home');
  const [theme, setChosen] = useState(getTheme);
  const [editing, setEditing] = useState(false);
  const note = 'mt-2 px-3 text-sm text-muted';
  return (
    <>
      <h1 className="title px-1">Ajustes</h1>
      <p className="group-card mt-3 flex items-center gap-3.5 p-3.5 font-road text-2xl font-extrabold text-tint">
        <img src="/icon.svg" alt="" className="size-14 rounded-[0.8rem]" />
        Trotamaletas
      </p>

      <section className="mt-6">
        <h2 className="heading">Aspecto</h2>
        <Choice
          legend="Aspecto"
          name="theme"
          options={THEMES}
          value={theme}
          onChange={(value) => {
            setTheme(value);
            setChosen(value);
          }}
        />
        <p className={note}>Solo en este móvil. Con Sistema, cambia a la vez que el móvil.</p>
      </section>

      <section className="mt-6">
        <h2 className="heading">Quién usa este móvil</h2>
        <Choice legend="Quién usa este móvil" name="profile" options={{ papa: OWNERS.papa, mama: OWNERS.mama }} value={profile} onChange={onProfile} />
        <p className={note}>Se apunta en cada cosa que metes en la maleta.</p>
      </section>

      <section className="mt-6">
        <h2 className="heading">Casa</h2>
        <div className="group-card">
          <button type="button" className="row" disabled={!data} onClick={() => setEditing(true)}>
            <House aria-hidden="true" size={22} className="shrink-0 text-tint" />
            <span className="flex-1">Ciudad</span>
            <span className="min-w-0 truncate text-muted">{data && (data.home?.name ?? 'Elegir')}</span>
            <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-muted" />
          </button>
        </div>
        {error && <p role="alert" className="mt-2 px-3 font-semibold text-danger">{error}</p>}
        <p className={note}>Para contar los kilómetros. Vale para toda la familia, y en los viajes solo sale el icono.</p>
      </section>

      {editing && <HomeDialog home={data.home} onSave={(value) => store.mutate('PUT', '/home', value).then(reload)} onClose={() => setEditing(false)} />}
    </>
  );
}
