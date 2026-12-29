import { ChevronRight, House, Luggage, Plus } from 'lucide-react';
import { useState } from 'react';
import { COLORS, MEMBERS, OWNERS, colorTone, ownerOptions, tone } from './labels.js';
import { HomeDialog } from './Route.jsx';
import { THEMES, getTheme, setTheme } from './theme.js';
import { Brand, Choice, ConfirmDialog, Dialog, Form, SelectRow } from './ui.jsx';
import { useLoad } from './useLoad.js';

const FIXED = ['comun', 'papa', 'mama'];

// member sin key: persona nueva.
function MemberDialog({ member, onSave, onRemove, onClose }) {
  const [color, setColor] = useState(member.color);
  const { comun, ...people } = ownerOptions();
  return (
    <Dialog title={member.key ? `Maleta de ${member.name}` : 'Añadir persona'} submitLabel="Guardar" onClose={onClose}>
      <Form onSubmit={(fields) => onSave({ ...fields, color })}>
        <input name="name" aria-label="Nombre" placeholder="Nombre" required maxLength={30} defaultValue={member.name} autoComplete="off" className="field" />
        <fieldset>
          <legend className="mb-2 px-3 font-semibold">Color</legend>
          <div className="group-card grid grid-cols-8 gap-1 p-3">
            {Object.entries(COLORS).map(([key, { label }]) => (
              <label key={key} style={colorTone(key)} className="tone-tile relative aspect-square w-full max-w-11 justify-self-center rounded-full border-3 border-card has-checked:ring-3 has-checked:ring-tint has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-tint">
                <input type="radio" name="color" value={key} aria-label={label} checked={color === key} onChange={() => setColor(key)} className="sr-only" />
              </label>
            ))}
          </div>
        </fieldset>
        {!member.key && (
          <>
            <div className="group-card"><SelectRow label="Empezar con la lista de" name="copy_from" options={{ '': 'Vacía', ...people }} defaultValue="" /></div>
            <p className="px-3 text-sm text-muted">Con una copia podéis quitar y añadir cosas después en la Plantilla, sin tocar la otra lista.</p>
          </>
        )}
      </Form>
      {onRemove && <button type="button" onClick={onRemove} className="btn mt-4 w-full bg-card text-danger">Quitar de la familia</button>}
    </Dialog>
  );
}

function Family({ store, onMembers }) {
  const [dialog, setDialog] = useState(null); // { member, removing }
  const close = () => setDialog(null);
  const change = async (...request) => {
    await store.mutate(...request);
    await onMembers();
    close();
  };
  const { member, removing } = dialog ?? {};
  const active = MEMBERS.filter((m) => m.is_active);
  const unused = Object.keys(COLORS).find((color) => active.every((m) => m.color !== color)) ?? 'blue';
  return (
    <section className="mt-6">
      <h2 className="heading">Familia y maletas</h2>
      <ul className="group-card">
        {active.map((m) => (
          <li key={m.key} className="[--inset:3.9rem]">
            <button type="button" className="row" onClick={() => setDialog({ member: m })}>
              <span aria-hidden="true" style={tone(m.key)} className="tone-tile grid size-9 shrink-0 place-items-center rounded-xl"><Luggage size={20} /></span>
              <span className="min-w-0 flex-1 wrap-anywhere">{m.name}</span>
              <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-muted" />
            </button>
          </li>
        ))}
        <li className="[--inset:3.9rem]">
          <button type="button" className="row text-tint" onClick={() => setDialog({ member: { color: unused } })}>
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center"><Plus size={22} /></span>
            Añadir persona
          </button>
        </li>
      </ul>
      <p className="mt-2 px-3 text-sm text-muted">En avión, si facturáis, cada maleta se separa en De mano y Facturada.</p>
      {member && !removing && (
        <MemberDialog
          member={member}
          onSave={(values) => (member.key ? change('PUT', `/members/${member.key}`, values) : change('POST', '/members', values))}
          onRemove={member.key && !FIXED.includes(member.key) ? () => setDialog({ member, removing: true }) : undefined}
          onClose={close}
        />
      )}
      {removing && (
        <ConfirmDialog
          title="Quitar de la familia"
          question={`${member.name} deja de salir en la plantilla y en los viajes nuevos. Los viajes ya creados no cambian. Si vuelves a añadir a alguien con ese nombre, recupera su lista.`}
          confirmLabel="Quitar"
          onConfirm={() => change('DELETE', `/members/${member.key}`)}
          onClose={close}
        />
      )}
    </section>
  );
}

export default function Settings({ store, profile, onProfile, onMembers }) {
  const { data, error, reload } = useLoad('/home');
  const [theme, setChosen] = useState(getTheme);
  const [editing, setEditing] = useState(false);
  const note = 'mt-2 px-3 text-sm text-muted';
  return (
    <>
      <h1 className="title px-1">Ajustes</h1>
      <div className="group-card mt-3 p-3.5"><Brand /></div>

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

      <Family store={store} onMembers={onMembers} />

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
