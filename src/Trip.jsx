import { useState } from 'react';
import { OWNERS } from './labels.js';
import { Check, ConfirmButton, Dialog, Field, Form, ItemFields, ModuleSelect, TripSign } from './ui.jsx';

const OWNER_COLORS = { comun: 'text-comun', papa: 'text-papa', mama: 'text-mama', nina: 'text-nina' };
const count = (items) => items.filter((item) => item.is_checked).length;

// Cada responsable es una maleta que se llena; al tocarla, filtra.
function Suitcase({ owner, items, selected, dimmed, onClick }) {
  const done = count(items);
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex flex-col items-center rounded-xl border-2 px-1 pt-2 pb-1.5 ${selected ? 'border-ink bg-white' : 'border-transparent'} ${dimmed ? 'opacity-60' : ''}`}
    >
      <span aria-hidden="true" className={`flex w-14 flex-col items-center ${OWNER_COLORS[owner]}`}>
        <span className="h-2 w-6 rounded-t border-3 border-b-0 border-current" />
        <span className="flex h-10 w-full items-end overflow-hidden rounded-lg border-3 border-current bg-white">
          <span
            className="w-full bg-current transition-[height] duration-300"
            style={{ height: `${items.length ? (done / items.length) * 100 : 0}%` }}
          />
        </span>
      </span>
      <span className="mt-1.5 font-bold">{OWNERS[owner]}</span>
      <span className="text-sm text-muted tabular-nums">{done} de {items.length}</span>
    </button>
  );
}

function Item({ item, onToggle }) {
  const done = item.is_checked === 1;
  const details = [item.owner !== 'comun' && OWNERS[item.owner], item.notes].filter(Boolean).join('. ');
  return (
    <li className="border-t border-line first:border-t-0">
      <label className="flex min-h-14 items-start gap-3 px-3 py-3 has-focus-visible:outline-3 has-focus-visible:-outline-offset-3">
        <input
          type="checkbox"
          checked={done}
          onChange={() => onToggle(item)}
          className="mt-0.5 size-7 shrink-0 accent-sign outline-none"
        />
        <span className="min-w-0 flex-1">
          <span className={`block leading-snug font-semibold wrap-anywhere ${done ? 'text-muted line-through' : ''}`}>{item.name}</span>
          {!done && details && <span className="mt-0.5 block text-sm leading-snug text-muted">{details}</span>}
          {(item.warn_liquid || item.warn_wear) && (
            <span className="mt-1.5 flex flex-wrap gap-1.5 text-sm font-bold">
              {item.warn_wear && <span className="rounded bg-nina px-2 pt-0.5">Llevar puesto</span>}
              {item.warn_liquid && <span className="rounded bg-danger px-2 pt-0.5 text-white">Líquido: menos de 100 ml</span>}
            </span>
          )}
          {done && item.checked_by && <span className="block text-sm text-muted">Lo metió {OWNERS[item.checked_by]}</span>}
        </span>
        {item.quantity && <span className={`text-xl leading-snug font-extrabold tabular-nums ${done ? 'text-muted' : 'text-sign'}`}>×{item.quantity}</span>}
      </label>
    </li>
  );
}

function AddItem({ trip, store, categories, defaults, onClose }) {
  const [toMaster, setToMaster] = useState(false);
  return (
    <Dialog title="Añadir a este viaje" onClose={onClose}>
      <Form
        submitLabel="Añadir"
        onSubmit={async (fields) => {
          await store.mutate('POST', `/trips/${trip.id}/items`, { ...fields, save_to_master: toMaster });
          onClose();
        }}
      >
        <ItemFields item={defaults} categories={categories} />
        <Check label="Guardar también en la plantilla maestra" checked={toMaster} onChange={(e) => setToMaster(e.target.checked)} />
        {toMaster && <ModuleSelect label="En qué viajes hace falta" />}
      </Form>
    </Dialog>
  );
}

function RestartTrip({ trip, store, onArchive, onClose }) {
  const [error, setError] = useState(null);
  const run = async (method, path, next) => {
    try {
      await store.mutate(method, path);
      onClose();
      if (next) location.hash = next;
    } catch (e) {
      setError(e.message);
    }
  };
  return (
    <Dialog title="Reiniciar viaje" onClose={onClose}>
      <div className="space-y-5">
        <div>
          <button type="button" className="btn-primary w-full" onClick={() => run('POST', `/trips/${trip.id}/reset`)}>Desmarcar todo</button>
          <p className="mt-1 text-sm text-muted">La lista y el destino se quedan como están.</p>
        </div>
        <div>
          <button type="button" className="btn-plain w-full" onClick={onArchive}>Archivar viaje</button>
          <p className="mt-1 text-sm text-muted">Este viaje pasa al histórico.</p>
        </div>
        <div>
          <ConfirmButton
            label="Borrar viaje"
            question={`¿Borrar el viaje a ${trip.destination} y su lista? No se puede recuperar.`}
            confirmLabel="Sí, borrar"
            onConfirm={() => run('DELETE', `/trips/${trip.id}`, 'historico')}
          />
          <p className="mt-1 text-sm text-muted">No queda en el histórico.</p>
        </div>
        {error && <p role="alert" className="font-bold text-danger">{error}</p>}
      </div>
    </Dialog>
  );
}

function ArchiveTrip({ trip, store, onClose }) {
  return (
    <Dialog title="Finalizar y archivar" onClose={onClose}>
      <Form
        submitLabel="Archivar viaje"
        onSubmit={async (fields) => {
          await store.mutate('PATCH', `/trips/${trip.id}`, { ...fields, status: 'completed' });
          location.hash = 'historico';
        }}
      >
        <Field label="¿Qué faltó o sobró?">
          <textarea name="retrospective_notes" rows={4} maxLength={5000} defaultValue={trip.retrospective_notes ?? ''} className="field py-2" />
        </Field>
        <p className="text-sm text-muted">Podrás cambiar la nota después en el histórico.</p>
      </Form>
    </Dialog>
  );
}

export default function Trip({ data: { trip, items }, store, profile, notify }) {
  const [owner, setOwner] = useState(null);
  const [category, setCategory] = useState('');
  const [hideDone, setHideDone] = useState(false);
  const [dialog, setDialog] = useState(null);
  const close = () => setDialog(null);

  const categories = [...new Set(items.map((item) => item.category))];
  const visible = items.filter(
    (item) => (!owner || item.owner === owner) && (!category || item.category === category) && !(hideDone && item.is_checked),
  );
  const flying = trip.transport === 'plane';

  return (
    <>
      <TripSign trip={trip}>
        <p className="mt-3 text-sm font-semibold tabular-nums">{count(items)} de {items.length} en la maleta</p>
        <progress
          value={count(items)}
          max={items.length || 1}
          aria-label="Progreso total"
          className="mt-1 block h-2.5 w-full appearance-none overflow-hidden rounded-full bg-white/30 [&::-moz-progress-bar]:bg-nina [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-nina"
        />
      </TripSign>

      <div role="group" aria-label="Filtrar por responsable" className="mt-4 grid grid-cols-4 gap-1">
        {Object.keys(OWNERS).map((key) => (
          <Suitcase
            key={key}
            owner={key}
            items={items.filter((item) => item.owner === key)}
            selected={owner === key}
            dimmed={owner !== null && owner !== key}
            onClick={() => setOwner(owner === key ? null : key)}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <select aria-label="Categoría" value={category} onChange={(e) => setCategory(e.target.value)} className="field mt-0 w-auto min-w-0 flex-[1_1_8.5rem]">
          <option value="">Categorías</option>
          {categories.map((name) => <option key={name}>{name}</option>)}
        </select>
        <Check label="Ocultar completados" checked={hideDone} onChange={(e) => setHideDone(e.target.checked)} />
      </div>

      {flying && (!trip.checked_luggage || trip.season === 'winter') && (
        <ul className="mt-4 space-y-1 border-l-4 border-nina pl-3 font-semibold">
          {!trip.checked_luggage && <li>Revisad los líquidos: botes de menos de 100 ml, en una bolsa de 1 L.</li>}
          {trip.season === 'winter' && <li>Llevad abrigos y calzado grueso puestos en el embarque.</li>}
        </ul>
      )}

      {categories.map((name) => {
        const group = visible.filter((item) => item.category === name);
        return group.length > 0 && (
          <section key={name} className="mt-6">
            <h2 className="mb-2 text-xl font-extrabold">{name}</h2>
            <ul className="rounded-lg bg-white">
              {group.map((item) => (
                <Item
                  key={item.id}
                  item={item}
                  onToggle={() => store.toggle(item.id, !item.is_checked, profile).catch((e) => notify(e.message))}
                />
              ))}
            </ul>
          </section>
        );
      })}
      {visible.length === 0 && (
        <p className="mt-8 text-center text-lg font-semibold">
          {hideDone ? 'Todo en la maleta. No queda nada pendiente aquí.' : 'No hay nada con estos filtros.'}
        </p>
      )}

      <div className="mt-10 space-y-3">
        <button type="button" className="btn-plain w-full" onClick={() => setDialog('archive')}>Finalizar y archivar viaje</button>
        <button type="button" className="btn-plain w-full" onClick={() => setDialog('restart')}>Reiniciar viaje</button>
      </div>

      <button
        type="button"
        onClick={() => setDialog('add')}
        className="btn fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] bg-nina px-5 text-lg shadow-lg sm:right-[calc(50%-17rem)]"
      >
        Añadir ítem
      </button>

      {dialog === 'add' && (
        <AddItem trip={trip} store={store} categories={categories} defaults={{ owner: owner ?? 'comun', category }} onClose={close} />
      )}
      {dialog === 'restart' && <RestartTrip trip={trip} store={store} onArchive={() => setDialog('archive')} onClose={close} />}
      {dialog === 'archive' && <ArchiveTrip trip={trip} store={store} onClose={close} />}
    </>
  );
}
