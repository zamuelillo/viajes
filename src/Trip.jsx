import {
  Archive, Baby, Backpack, BedDouble, Building2, CalendarDays, Car, Check, Droplets, Eye, EyeOff, FileText, House, Image, Minus,
  Moon, Package, Pill, Plane, Plug, Plus, RotateCcw, Shirt, SprayCan, Trash2, Utensils,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { OWNERS, countdown, sectionName, today, tripSections } from './labels.js';
import Itinerary from './Itinerary.jsx';
import { Backdrop, PhotoCredit, PhotoPicker, TripHeader, photoUrl } from './Photo.jsx';
import { photoForm } from './photos.js';
import { Countdown, HomeDialog, Route } from './Route.jsx';
import TripForm from './TripForm.jsx';
import { AddButton, BackLink, Choice, ConfirmDialog, Dialog, Form, ItemFields, Menu, ModuleSelect, NotesField, Switch, TopBar } from './ui.jsx';

const OWNER_TEXT = {
  comun: 'text-comun dark:text-[#7db4ff]',
  papa: 'text-papa dark:text-[#3cc2ae]',
  mama: 'text-mama dark:text-[#b794f0]',
  nina: 'text-nina',
};
const OWNER_TILE = { comun: 'bg-comun text-white', papa: 'bg-papa text-white', mama: 'bg-mama text-white', nina: 'bg-nina text-black' };

// Las categorías son texto libre: icono por palabra, y una caja para las demás.
const ICONS = [
  [/ropa/i, Shirt], [/neceser|higiene/i, Droplets], [/botiqu/i, Pill], [/electr/i, Plug], [/document/i, FileText],
  [/dormir/i, Moon], [/kit/i, Baby], [/\bmano\b|equipaje/i, Backpack], [/limpieza/i, SprayCan], [/cocina|comida/i, Utensils],
  [/coche/i, Car], [/hotel/i, BedDouble], [/apartamento/i, Building2],
];
const iconFor = (category) => ICONS.find(([pattern]) => pattern.test(category))?.[1] ?? Package;

const count = (items) => items.filter((item) => item.is_checked).length;

// La maleta de cada persona, que se llena.
function Suitcase({ value }) {
  return (
    <span aria-hidden="true" className="flex w-9 shrink-0 flex-col items-center">
      <span className="h-1.5 w-3.5 rounded-t border-2 border-b-0 border-current" />
      <span className="flex h-6 w-full items-end overflow-hidden rounded-md border-[2.5px] border-current">
        <span className="w-full bg-current transition-[height] duration-300" style={{ height: `${value * 100}%` }} />
      </span>
    </span>
  );
}

function Ring({ value, owner }) {
  if (value === 1) return <span className={`grid size-7 place-items-center rounded-full ${OWNER_TILE[owner]}`}><Check aria-hidden="true" size={17} strokeWidth={3} /></span>;
  return (
    <svg aria-hidden="true" viewBox="0 0 30 30" className={`size-7 ${OWNER_TEXT[owner]}`} fill="none" stroke="currentColor" strokeWidth="4">
      <circle cx="15" cy="15" r="12.5" opacity="0.2" />
      {value > 0 && <circle cx="15" cy="15" r="12.5" pathLength="100" strokeDasharray={`${value * 100} 100`} strokeLinecap="round" transform="rotate(-90 15 15)" />}
    </svg>
  );
}

function Item({ item, onToggle }) {
  const done = item.is_checked === 1;
  const detail = done ? item.checked_by && `Lo metió ${OWNERS[item.checked_by]}` : item.notes;
  return (
    <li className="[--inset:3.5rem]">
      <label className="row">
        <input type="checkbox" checked={done} onChange={() => onToggle(item)} className="peer sr-only" />
        <span aria-hidden="true" className={`grid size-7 shrink-0 place-items-center rounded-full ${done ? OWNER_TILE[item.owner] : 'border-[1.5px] border-muted'}`}>
          {done && <Check size={17} strokeWidth={3} />}
        </span>
        <span className="min-w-0 flex-1 leading-snug">
          <span className={`block wrap-anywhere ${done ? 'text-muted' : ''}`}>{item.name}</span>
          {detail && <span className="block text-sm text-muted">{detail}</span>}
          {(item.warn_liquid || item.warn_wear) && (
            <span className="mt-1 flex flex-wrap gap-1.5 text-sm font-semibold">
              {item.warn_wear && <span className="rounded-lg bg-nina/30 px-2 py-0.5">Llevar puesto</span>}
              {item.warn_liquid && <span className="rounded-lg bg-[#c4001a] px-2 py-0.5 text-white">Líquido: menos de 100 ml</span>}
            </span>
          )}
        </span>
        {item.quantity && <span className="text-muted tabular-nums"><span className="sr-only">Cantidad: </span>{item.quantity}</span>}
      </label>
    </li>
  );
}

// Lo recién marcado baja a "En la maleta" tras una pausa: así la lista no se mueve bajo el dedo.
function useSettled(items) {
  const [settled, setSettled] = useState(items);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(items), 900);
    return () => clearTimeout(timer);
  }, [items]);
  const packed = new Set(settled.filter((item) => item.is_checked).map((item) => item.id));
  return (item) => packed.has(item.id);
}

function Section({ owner, category, items, hideDone, onToggleHide, onToggle }) {
  const isPacked = useSettled(items);
  const pending = items.filter((item) => !isPacked(item));
  const packed = items.filter(isPacked);
  const list = (group) => <ul className="group-card">{group.map((item) => <Item key={item.id} item={item} onToggle={onToggle} />)}</ul>;
  const name = sectionName({ owner, category });
  return (
    <>
      <h1 className="title px-1">{owner === 'comun' ? name : `${name} de ${OWNERS[owner]}`}</h1>
      <p className="mb-4 px-1 text-muted tabular-nums">{count(items)} de {items.length} en la maleta</p>
      {pending.length > 0 ? list(pending) : <p className="px-1 font-semibold">{items.length ? 'Todo en la maleta.' : 'En esta sección ya no hay nada.'}</p>}
      {packed.length > 0 && (
        <section className="mt-6">
          <div className="flex items-start justify-between">
            <h2 className="heading">En la maleta</h2>
            <button type="button" onClick={onToggleHide} aria-expanded={!hideDone} className="-mt-2 min-h-11 px-3 text-tint">{hideDone ? `Mostrar ${packed.length}` : 'Ocultar'}</button>
          </div>
          {!hideDone && list(packed)}
        </section>
      )}
    </>
  );
}

function Packing({ trip, items, route, hideDone }) {
  const sections = tripSections(items);
  const flying = trip.transport === 'plane';
  const tips = [
    flying && !trip.checked_luggage && 'Sin facturar: líquidos en botes de menos de 100 ml, en una bolsa de 1 L.',
    flying && trip.season === 'winter' && 'Abrigos y calzado grueso, puestos en el embarque.',
  ].filter(Boolean);
  return (
    <>
      {tips.length > 0 && (
        <div className="group-card mt-3">
          <div className="row">
            <Plane aria-hidden="true" className="shrink-0 text-tint" />
            <ul className="space-y-1 text-[0.9375rem] leading-snug font-semibold">{tips.map((tip) => <li key={tip}>{tip}</li>)}</ul>
          </div>
        </div>
      )}
      {Object.keys(OWNERS).map((owner) => {
        const own = items.filter((item) => item.owner === owner);
        const shown = sections.filter((section) => section.owner === owner && !(hideDone && count(section.items) === section.items.length));
        return own.length > 0 && (
          <section key={owner} className="mt-6">
            <h2 className="heading">
              <span className={OWNER_TEXT[owner]}><Suitcase value={count(own) / own.length} /></span>
              {OWNERS[owner]}
              <span className="ml-auto text-[0.9375rem] font-normal text-muted tabular-nums">{count(own)} de {own.length}</span>
            </h2>
            {shown.length === 0 && <p className="px-3 text-muted">Todo en la maleta.</p>}
            <ul className="group-card">
              {shown.map((section) => {
                const Icon = iconFor(section.category);
                const left = section.items.length - count(section.items);
                return (
                  <li key={section.category} className="[--inset:3.9rem]">
                    <a
                      href={`${route}/${owner}/${encodeURIComponent(section.category)}`}
                      onClick={() => history.replaceState({ y: scrollY }, '')}
                      className="row"
                    >
                      <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-xl ${OWNER_TILE[owner]}`}><Icon size={20} /></span>
                      <span className={`min-w-0 flex-1 leading-snug wrap-anywhere ${left ? '' : 'text-muted'}`}>{sectionName(section)}</span>
                      <span className="shrink-0 text-[0.9375rem] text-muted tabular-nums">{left ? `${left} por meter` : 'Listo'}</span>
                      <Ring owner={owner} value={1 - left / section.items.length} />
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </>
  );
}

// children: las pestañas y lo que se ve en la elegida.
function Cover({ trip, items, home, onHome, children }) {
  return (
    <>
      <TripHeader trip={trip} top={countdown(trip, today()).days !== null && <Countdown trip={trip} />}>
        <Route trip={trip} home={home} onHome={onHome} />
        <progress
          value={count(items)}
          max={items.length || 1}
          aria-label="Progreso total"
          className="mt-2 block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-white/30 [&::-moz-progress-bar]:bg-nina [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:bg-nina"
        />
        <p className="mt-1.5 text-sm font-semibold tabular-nums">{count(items)} de {items.length} en la maleta</p>
      </TripHeader>
      <div className="mt-4">{children}</div>
      {trip.photo_at && <PhotoCredit credit={trip.photo_credit} href={trip.photo_source} />}
    </>
  );
}

function AddItem({ trip, store, categories, defaults, onClose }) {
  const [quantity, setQuantity] = useState(1);
  const [toMaster, setToMaster] = useState(false);
  const step = 'grid h-9 w-11 place-items-center disabled:opacity-40';
  return (
    <Dialog title={`Añadir a ${trip.destination}`} submitLabel="Añadir" onClose={onClose}>
      <Form
        onSubmit={async (fields) => {
          await store.mutate('POST', `/trips/${trip.id}/items`, { ...fields, quantity: quantity > 1 ? quantity : null, save_to_master: toMaster });
          onClose();
        }}
      >
        <ItemFields item={defaults} categories={categories}>
          <div role="group" aria-label="Cantidad" className="row justify-between">
            Cantidad
            <span className="flex items-center rounded-full bg-fill">
              <button type="button" aria-label="Uno menos" disabled={quantity === 1} onClick={() => setQuantity(quantity - 1)} className={step}><Minus aria-hidden="true" size={18} /></button>
              <span role="status" className="min-w-5 text-center font-semibold tabular-nums">{quantity}</span>
              <button type="button" aria-label="Uno más" disabled={quantity === 99} onClick={() => setQuantity(quantity + 1)} className={step}><Plus aria-hidden="true" size={18} /></button>
            </span>
          </div>
        </ItemFields>
        <div className="group-card">
          <Switch label="Guardar en la plantilla" checked={toMaster} onChange={(e) => setToMaster(e.target.checked)} />
          {toMaster && <ModuleSelect />}
        </div>
      </Form>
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
          location.hash = 'viajes';
        }}
      >
        <NotesField trip={trip} />
        <p className="px-4 text-[0.9375rem] text-muted">El viaje pasa a Pasados y su lista ya no se puede marcar. La nota sí podrás cambiarla.</p>
      </Form>
    </Dialog>
  );
}

function EditTrip({ trip, store, onClose }) {
  return (
    <Dialog title="Cambiar el viaje" submitLabel="Guardar" onClose={onClose}>
      <p className="mb-4 px-4 text-[0.9375rem] text-muted">La lista se ajusta a los datos nuevos. Lo que ya está en la maleta y lo añadido a mano se queda.</p>
      <TripForm
        trip={trip}
        onSubmit={async (values) => {
          await store.mutate('PUT', `/trips/${trip.id}`, values);
          onClose();
        }}
      />
    </Dialog>
  );
}

export default function Trip({ data: { trip, items, home, stays }, store, profile, notify, me, route, section }) {
  const [hideDone, setHideDone] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [tab, setTab] = useState('packing');
  const planning = tab === 'itinerary' && !section;
  const close = () => setDialog(null);
  const toggleHide = () => setHideDone(!hideDone);

  return (
    <>
      {section && trip.photo_at && <Backdrop src={photoUrl(trip)} />}
      <TopBar
        left={section ? <BackLink href={route} label={`Volver a ${trip.destination}`} /> : me}
        right={(
          <Menu
            actions={[
              { label: hideDone ? 'Mostrar completados' : 'Ocultar completados', icon: hideDone ? Eye : EyeOff, onClick: toggleHide },
              { label: 'Cambiar fechas o datos', icon: CalendarDays, onClick: () => setDialog('edit') },
              { label: trip.photo_at ? 'Cambiar foto' : 'Poner foto', icon: Image, onClick: () => setDialog('photo') },
              { label: home ? 'Cambiar casa' : 'Poner casa', icon: House, onClick: () => setDialog('home') },
              { label: 'Desmarcar todo', icon: RotateCcw, onClick: () => setDialog('reset') },
              { label: 'Finalizar y archivar', icon: Archive, onClick: () => setDialog('archive') },
              { label: 'Borrar viaje', icon: Trash2, onClick: () => setDialog('delete'), danger: true },
            ]}
          />
        )}
      />
      {section
        ? (
          <Section
            key={`${section.owner}/${section.category}`}
            {...section}
            items={items.filter((item) => item.owner === section.owner && item.category === section.category)}
            hideDone={hideDone}
            onToggleHide={toggleHide}
            onToggle={(item) => store.toggle(item.id, !item.is_checked, profile).catch((e) => notify(e.message))}
          />
        )
        : (
          <Cover trip={trip} items={items} home={home} onHome={() => setDialog('home')}>
            <Choice legend="Qué ver" name="tab" options={{ packing: 'Maleta', itinerary: 'Itinerario' }} value={tab} onChange={setTab} />
            {planning
              ? <Itinerary trip={trip} stays={stays} store={store} />
              : <Packing trip={trip} items={items} route={route} hideDone={hideDone} />}
          </Cover>
        )}

      {!planning && <AddButton label="Añadir a este viaje" onClick={() => setDialog('add')} />}

      {dialog === 'add' && (
        <AddItem trip={trip} store={store} categories={[...new Set(items.map((item) => item.category))]} defaults={section ?? undefined} onClose={close} />
      )}
      {dialog === 'edit' && <EditTrip trip={trip} store={store} onClose={close} />}
      {dialog === 'home' && <HomeDialog home={home} onSave={(value) => store.mutate('PUT', '/home', value)} onClose={close} />}
      {dialog === 'photo' && (
        <PhotoPicker
          destination={trip.destination}
          hasPhoto={Boolean(trip.photo_at)}
          onPick={async (photo) => {
            if (photo) await store.mutate('PUT', `/trips/${trip.id}/photo`, await photoForm(photo));
            else await store.mutate('DELETE', `/trips/${trip.id}/photo`);
          }}
          onClose={close}
        />
      )}
      {dialog === 'archive' && <ArchiveTrip trip={trip} store={store} onClose={close} />}
      {dialog === 'reset' && (
        <ConfirmDialog
          title="Desmarcar todo"
          question="La maleta vuelve a estar vacía. La lista y los datos del viaje se quedan como están."
          confirmLabel="Desmarcar"
          onConfirm={() => store.mutate('POST', `/trips/${trip.id}/reset`).then(close)}
          onClose={close}
        />
      )}
      {dialog === 'delete' && (
        <ConfirmDialog
          title="Borrar viaje"
          question={`¿Borrar el viaje a ${trip.destination}, su lista y su itinerario? No se puede recuperar.`}
          confirmLabel="Borrar"
          onConfirm={() => store.mutate('DELETE', `/trips/${trip.id}`).then(() => { location.hash = 'viajes'; })}
          onClose={close}
        />
      )}
    </>
  );
}
