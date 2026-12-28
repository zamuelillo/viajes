import { useState } from 'react';
import { api } from './api.js';
import { MODULES, OWNERS, formatQuantity } from './labels.js';
import { Check, ConfirmButton, Dialog, Field, Form, ItemFields, ModuleSelect } from './ui.jsx';
import { useLoad } from './useLoad.js';

function EditItem({ item, categories, onSaved, onClose }) {
  const [error, setError] = useState(null);
  const remove = async () => {
    try {
      await api('DELETE', `/master-items/${item.id}`);
      onSaved();
    } catch (e) {
      setError(e.message);
    }
  };
  return (
    <Dialog title={item.id ? 'Editar ítem' : 'Añadir a la plantilla'} onClose={onClose}>
      <Form
        submitLabel="Guardar"
        onSubmit={async (fields) => {
          await api(item.id ? 'PUT' : 'POST', item.id ? `/master-items/${item.id}` : '/master-items', {
            ...fields,
            is_liquid_over_100ml: 'is_liquid_over_100ml' in fields,
            wear_on_plane: 'wear_on_plane' in fields,
          });
          onSaved();
        }}
      >
        <ItemFields item={item} categories={categories} />
        <ModuleSelect label="En qué viajes hace falta" defaultValue={item.module_value} />
        <fieldset>
          <legend className="font-bold">Cantidad según los días</legend>
          <p className="text-sm text-muted">Deja vacío el primero si no depende de los días.</p>
          <div className="mt-1 grid grid-cols-3 gap-3">
            <Field label="Cada (días)">
              <input type="number" inputMode="numeric" name="qty_every_days" min={1} max={999} defaultValue={item.qty_every_days ?? ''} className="field" />
            </Field>
            <Field label="De más">
              <input type="number" inputMode="numeric" name="qty_extra" min={0} max={999} defaultValue={item.qty_extra || ''} className="field" />
            </Field>
            <Field label="Máximo">
              <input type="number" inputMode="numeric" name="qty_max" min={1} max={999} defaultValue={item.qty_max ?? ''} className="field" />
            </Field>
          </div>
        </fieldset>
        <Field label="Nota">
          <input name="notes" maxLength={500} defaultValue={item.notes ?? ''} autoComplete="off" className="field" />
        </Field>
        <div>
          <Check name="is_liquid_over_100ml" defaultChecked={item.is_liquid_over_100ml === 1} label="Líquido de más de 100 ml" />
          <Check name="wear_on_plane" defaultChecked={item.wear_on_plane === 1} label="Llevar puesto en avión en invierno" />
        </div>
      </Form>
      {item.id && (
        <ConfirmButton
          className="mt-3"
          label="Quitar de la plantilla"
          question={`¿Quitar "${item.name}" de la plantilla? Los viajes ya creados no cambian.`}
          confirmLabel="Sí, quitar"
          onConfirm={remove}
        />
      )}
      {error && <p role="alert" className="font-bold text-danger">{error}</p>}
    </Dialog>
  );
}

export default function Master() {
  const { data, error, reload } = useLoad('/master-items');
  const [module, setModule] = useState('all');
  const [editing, setEditing] = useState(null);
  const items = data?.items ?? [];
  const shown = items.filter((item) => item.module_value === module);
  return (
    <>
      <h1 className="mb-1 text-4xl font-extrabold tracking-tight">Plantilla maestra</h1>
      <p className="mb-5 text-muted">De aquí sale la lista de cada viaje nuevo.</p>
      {error && <p role="alert" className="font-bold text-danger">{error}</p>}
      <Field label="Qué viajes">
        <select value={module} onChange={(e) => setModule(e.target.value)} className="field">
          {Object.entries(MODULES).map(([value, text]) => (
            <option key={value} value={value}>{text} ({items.filter((item) => item.module_value === value).length})</option>
          ))}
        </select>
      </Field>
      <button type="button" className="btn-primary mt-3 w-full" onClick={() => setEditing({ module_value: module })}>Añadir a la plantilla</button>
      {[...new Set(shown.map((item) => item.category))].map((category) => (
        <section key={category} className="mt-6">
          <h2 className="mb-2 text-xl font-extrabold">{category}</h2>
          <ul className="rounded-lg bg-white">
            {shown.filter((item) => item.category === category).map((item) => (
              <li key={item.id} className="border-t border-line first:border-t-0">
                <button type="button" onClick={() => setEditing(item)} className="min-h-14 w-full px-4 py-3 text-left">
                  <span className="block leading-snug font-semibold wrap-anywhere">{item.name}</span>
                  <span className="block text-sm text-muted">{[OWNERS[item.owner], formatQuantity(item), item.notes].filter(Boolean).join('. ')}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {editing && (
        <EditItem
          item={editing}
          categories={[...new Set(items.map((item) => item.category))]}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
