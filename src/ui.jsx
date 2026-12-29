import { Check as Tick, ChevronLeft, ChevronRight, Ellipsis, Plus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BAGS, MODULES, formatDates, ownerOptions, tripModules } from './labels.js';

// Una sola hoja abierta a la vez: su botón de confirmar envía este formulario.
const SHEET_FORM = 'sheet-form';

export function Brand() {
  return (
    <p className="flex items-center gap-3.5 font-road text-2xl font-extrabold text-tint">
      <img src="/icon.svg" alt="" className="size-14 rounded-[0.8rem]" />
      Trotamaletas
    </p>
  );
}

// Lista plegable por su título. Cada móvil recuerda las que ha plegado (id). Con forceOpen no se puede plegar.
export function Fold({ id, title, count, icon, forceOpen, children }) {
  const key = `fold:${id}`;
  const [folded, setFolded] = useState(() => localStorage.getItem(key) !== null);
  const open = forceOpen || !folded;
  const toggle = () => {
    if (folded) localStorage.removeItem(key);
    else localStorage.setItem(key, '1');
    setFolded(!folded);
  };
  return (
    <section className="mt-4">
      <h2 className="text-xl font-bold">
        <button type="button" aria-expanded={open} disabled={forceOpen} onClick={toggle} className="flex min-h-11 w-full items-center gap-2 px-3 text-left">
          {icon}
          <span className="min-w-0 wrap-anywhere">{title}</span>
          <span className="ml-auto shrink-0 text-[0.9375rem] font-normal text-muted tabular-nums">{count}</span>
          {!forceOpen && <ChevronRight aria-hidden="true" size={20} className={`shrink-0 text-tint transition-transform ${open ? 'rotate-90' : ''}`} />}
        </button>
      </h2>
      {open && <div className="mt-1">{children}</div>}
    </section>
  );
}

// Barra de botones de cristal que se queda arriba mientras el contenido pasa por debajo.
export function TopBar({ left, right }) {
  return (
    <div className="pointer-events-none sticky top-[max(0.5rem,env(safe-area-inset-top))] z-10 mb-2 flex min-h-11 items-center justify-between gap-3">
      {left ?? <span />}
      {right}
    </div>
  );
}

// Vuelve con el historial si se venía de ahí, para recuperar la posición; si no, es un enlace normal.
let previous = null;
addEventListener('hashchange', (event) => {
  previous = new URL(event.oldURL).hash || '#viaje';
});
export function BackLink({ href, label }) {
  const back = (event) => {
    if (previous !== href) return;
    event.preventDefault();
    history.back();
  };
  return <a href={href} onClick={back} aria-label={label} className="glass glass-btn"><ChevronLeft aria-hidden="true" /></a>;
}

// actions: [{ label, icon, onClick, danger }]
export function Menu({ actions }) {
  return (
    <>
      <button type="button" popoverTarget="menu" aria-label="Más opciones" className="glass glass-btn"><Ellipsis aria-hidden="true" /></button>
      <div
        id="menu"
        popover="auto"
        className="glass pointer-events-auto inset-auto top-[calc(max(0.5rem,env(safe-area-inset-top))+3.25rem)] right-[max(1rem,calc(50%-16rem))] w-72 rounded-[2rem] py-2 text-ink [--glass:color-mix(in_srgb,var(--color-card)_82%,transparent)]"
      >
        <ul>
          {actions.map(({ label, icon: Icon, onClick, danger }) => (
            <li key={label} className="[--inset:3.25rem]">
              <button type="button" popoverTarget="menu" popoverTargetAction="hide" onClick={onClick} className={`row ${danger ? 'text-danger' : ''}`}>
                <Icon aria-hidden="true" size={21} />
                {label}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export function AddButton({ label, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="fixed right-[max(1rem,calc(50%-16rem))] bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 grid size-16 place-items-center rounded-full bg-nina text-black shadow-lg"
    >
      <Plus aria-hidden="true" size={28} />
    </button>
  );
}

// Hoja inferior. Con submitLabel, el botón de arriba a la derecha envía el Form que contiene.
export function Dialog({ title, submitLabel, onClose, children }) {
  const ref = useRef(null);
  const start = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  const drag = (event) => {
    if (start.current !== null) ref.current.style.translate = `0 ${Math.max(0, event.clientY - start.current)}px`;
  };
  const drop = (event) => {
    const distance = event.clientY - start.current;
    start.current = null;
    ref.current.style.transition = '';
    ref.current.style.translate = '';
    if (event.type === 'pointerup' && distance > 90) onClose();
  };
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className="sheet mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-[2.25rem] bg-ground px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-ink sm:mb-auto sm:rounded-[2.25rem]"
    >
      <div
        aria-hidden="true"
        className="-mx-4 flex h-6 touch-none justify-center pt-2"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          start.current = event.clientY;
          ref.current.style.transition = 'none';
        }}
        onPointerMove={drag}
        onPointerUp={drop}
        onPointerCancel={drop}
      >
        <span className="h-[5px] w-9 rounded-full bg-line" />
      </div>
      <div className="mb-4 grid grid-cols-[2.75rem_1fr_2.75rem] items-center gap-2">
        <button type="button" onClick={onClose} aria-label="Cerrar" className="glass glass-btn"><X aria-hidden="true" size={22} /></button>
        <h2 className="text-center font-bold">{title}</h2>
        {submitLabel && (
          <button form={SHEET_FORM} aria-label={submitLabel} className="grid size-11 place-items-center rounded-full bg-sign text-white">
            <Tick aria-hidden="true" size={22} strokeWidth={3} />
          </button>
        )}
      </div>
      {children}
    </dialog>
  );
}

// Formulario que bloquea el doble envío y muestra el error. onSubmit recibe los campos.
// Sin submitLabel, lo envía el botón de la cabecera de su Dialog.
export function Form({ onSubmit, submitLabel, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit(Object.fromEntries(new FormData(event.currentTarget)));
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  }
  return (
    <form id={submitLabel ? undefined : SHEET_FORM} onSubmit={submit} className="space-y-4">
      {children}
      {error && <p role="alert" className="px-4 font-semibold text-danger">{error}</p>}
      {submitLabel && <button disabled={busy} className="btn-primary w-full">{submitLabel}</button>}
    </form>
  );
}

// Pregunta antes de una acción que no se puede deshacer.
export function ConfirmDialog({ title, question, confirmLabel, onConfirm, onClose }) {
  const [error, setError] = useState(null);
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="mb-5 text-center">{question}</p>
      {error && <p role="alert" className="mb-3 text-center font-semibold text-danger">{error}</p>}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onClose} className="btn-plain">Cancelar</button>
        <button type="button" onClick={() => onConfirm().catch((e) => setError(e.message))} className="btn bg-[#c4001a] text-white">{confirmLabel}</button>
      </div>
    </Dialog>
  );
}

export function Choice({ legend, name, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className="segments">
        {Object.entries(options).map(([key, label]) => (
          <label key={key} className="segment">
            <input
              type="radio"
              name={name}
              value={key}
              required
              checked={value === key}
              onChange={() => onChange(key)}
              className="sr-only"
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Switch({ label, ...props }) {
  return (
    <label className="row justify-between">
      {label}
      <input type="checkbox" role="switch" className="switch" {...props} />
    </label>
  );
}

export function SelectRow({ label, options, ...props }) {
  return (
    <label className="row">
      {label}
      <select className="row-field appearance-none" {...props}>
        {Object.entries(options).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
      <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-muted" />
    </label>
  );
}

export const ModuleSelect = ({ defaultValue = 'all' }) => <SelectRow label="Hace falta en" name="module_value" options={MODULES} defaultValue={defaultValue} />;

// Sin elegir, lo decide el servidor según lo que sea (usualBag).
export const BagSelect = ({ defaultValue }) => <SelectRow label="Si se factura, va" name="bag" options={{ '': 'Automático', ...BAGS }} defaultValue={defaultValue ?? ''} />;

// Nombre, responsable y sección; children son más filas para la misma tarjeta que la sección.
export function ItemFields({ item = {}, categories, children }) {
  const [owner, setOwner] = useState(item.owner ?? 'comun');
  const owners = ownerOptions(item.owner);
  const many = Object.keys(owners).length > 4; // no caben en una fila de botones
  return (
    <>
      <input name="name" aria-label="Qué hay que llevar" placeholder="Qué hay que llevar" required maxLength={200} defaultValue={item.name} autoComplete="off" className="field" />
      {!many && <Choice legend="De quién es" name="owner" options={owners} value={owner} onChange={setOwner} />}
      <div className="group-card">
        {many && <SelectRow label="De quién es" name="owner" options={owners} defaultValue={owner} />}
        <label className="row">
          Sección
          <input name="category" required maxLength={60} defaultValue={item.category} placeholder="Elige o escribe" list="categories" autoComplete="off" className="row-field" />
          <datalist id="categories">
            {categories.map((category) => <option key={category} value={category} />)}
          </datalist>
        </label>
        {children}
      </div>
    </>
  );
}

export function NotesField({ trip }) {
  return (
    <textarea
      name="retrospective_notes"
      aria-label="¿Qué faltó o sobró?"
      placeholder="¿Qué faltó o sobró?"
      rows={4}
      maxLength={5000}
      defaultValue={trip.retrospective_notes ?? ''}
      className="field py-3"
    />
  );
}

export function TripSummary({ trip, as: Title = 'h1', children }) {
  return (
    <>
      <Title className="title leading-tight">{trip.destination}</Title>
      <p className="mt-1 font-semibold">{formatDates(trip)}</p>
      <p className="text-[0.9375rem]">{tripModules(trip).join(', ')}</p>
      {children}
    </>
  );
}

// El destino, como señal de autopista.
export function TripSign({ trip, as, children }) {
  return (
    <div className="rounded-[1.75rem] bg-sign p-1.5 text-white shadow-lg [&_.title]:font-road [&_.title]:font-extrabold">
      <div className="rounded-[1.4rem] border-2 border-white px-4 pt-3.5 pb-3">
        <TripSummary trip={trip} as={as}>{children}</TripSummary>
      </div>
    </div>
  );
}

