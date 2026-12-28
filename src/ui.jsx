import { useEffect, useRef, useState } from 'react';
import { LABELS, MODULES, OWNERS, formatDates, tripModules } from './labels.js';

export function Dialog({ title, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className="mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-ground p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink sm:mb-auto sm:rounded-2xl"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-2xl font-extrabold">{title}</h2>
        <button type="button" onClick={onClose} className="min-h-11 px-2 font-bold text-sign">
          Cerrar
        </button>
      </div>
      {children}
    </dialog>
  );
}

// Formulario que bloquea el doble envío y muestra el error junto al botón. onSubmit recibe los campos.
export function Form({ onSubmit, submitLabel, children }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  async function submit(event) {
    event.preventDefault();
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
    <form onSubmit={submit} className="space-y-5">
      {children}
      {error && <p role="alert" className="font-bold text-danger">{error}</p>}
      <button disabled={busy} className="btn-primary w-full">{submitLabel}</button>
    </form>
  );
}

// Acción irreversible: el primer toque pregunta y el segundo la ejecuta.
export function ConfirmButton({ label, question, confirmLabel, onConfirm, className = '' }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" onClick={() => setAsking(true)} className={`btn w-full text-danger ${className}`}>{label}</button>;
  return (
    <div role="group" aria-label={label} className={className}>
      <p role="alert" className="mb-2 font-bold">{question}</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" autoFocus onClick={() => setAsking(false)} className="btn-plain">Cancelar</button>
        <button type="button" onClick={onConfirm} className="btn bg-danger text-white">{confirmLabel}</button>
      </div>
    </div>
  );
}

export function Field({ label, children }) {
  return (
    <label className="block font-bold">
      {label}
      {children}
    </label>
  );
}

export function Choice({ legend, name, options, value, onChange }) {
  return (
    <fieldset>
      <legend className="mb-1 font-bold">{legend}</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="flex min-h-14 items-center gap-3 rounded-lg border-2 border-line bg-white px-4 text-lg last:odd:col-span-2 font-bold has-checked:border-sign has-checked:bg-sign has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2"
          >
            <input
              type="radio"
              name={name}
              value={option}
              required
              checked={value === undefined ? undefined : value === option}
              onChange={onChange && (() => onChange(option))}
              className="size-5 shrink-0 accent-white outline-none"
            />
            {LABELS[option]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Check({ label, ...props }) {
  return (
    <label className="flex min-h-11 items-center gap-3 font-bold">
      <input type="checkbox" className="size-6 shrink-0 accent-sign" {...props} />
      {label}
    </label>
  );
}

export function ModuleSelect({ label, defaultValue = 'all' }) {
  return (
    <Field label={label}>
      <select name="module_value" defaultValue={defaultValue} className="field">
        {Object.entries(MODULES).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </Field>
  );
}

export function ItemFields({ item = {}, categories }) {
  return (
    <>
      <Field label="Qué hay que llevar">
        <input name="name" required maxLength={200} defaultValue={item.name} autoComplete="off" className="field" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Categoría">
          <input name="category" required maxLength={60} defaultValue={item.category} list="categories" autoComplete="off" className="field" />
          <datalist id="categories">
            {categories.map((category) => <option key={category} value={category} />)}
          </datalist>
        </Field>
        <Field label="De quién es">
          <select name="owner" defaultValue={item.owner ?? 'comun'} className="field">
            {Object.entries(OWNERS).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
          </select>
        </Field>
      </div>
    </>
  );
}

// El destino, como señal de autopista.
export function TripSign({ trip, children }) {
  return (
    <div className="rounded-xl bg-sign p-1.5 text-white">
      <div className="rounded-lg border-2 border-white px-4 pt-3 pb-2.5">
        <h1 className="text-4xl leading-tight font-extrabold tracking-tight wrap-anywhere">{trip.destination}</h1>
        <p className="mt-1 text-lg font-semibold">{formatDates(trip)}</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {tripModules(trip).map((module) => (
            <li key={module} className="rounded bg-white px-2 pt-1 pb-0.5 text-sm font-bold text-sign">{module}</li>
          ))}
        </ul>
        {children}
      </div>
    </div>
  );
}
