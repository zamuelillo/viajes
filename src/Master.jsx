import { Search } from 'lucide-react';
import { useState } from 'react';
import { api } from './api.js';
import { MODULES, OWNERS, formatQuantity } from './labels.js';
import { AddButton, ConfirmDialog, Dialog, Form, ItemFields, ModuleSelect, Switch, TopBar } from './ui.jsx';
import { useLoad } from './useLoad.js';

const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

function NumberRow({ label, ...props }) {
  return (
    <label className="row">
      {label}
      <input type="number" inputMode="numeric" max={999} placeholder="No" className="row-field" {...props} />
    </label>
  );
}

function EditItem({ item, categories, onSaved, onClose }) {
  const [removing, setRemoving] = useState(false);
  if (removing) {
    return (
      <ConfirmDialog
        key="remove"
        title="Quitar de la plantilla"
        question={`¿Quitar "${item.name}"? Los viajes ya creados no cambian.`}
        confirmLabel="Quitar"
        onConfirm={() => api('DELETE', `/master-items/${item.id}`).then(onSaved)}
        onClose={onClose}
      />
    );
  }
  return (
    <Dialog title={item.id ? 'Editar' : 'Añadir a la plantilla'} submitLabel="Guardar" onClose={onClose}>
      <Form
        onSubmit={async (fields) => {
          await api(item.id ? 'PUT' : 'POST', item.id ? `/master-items/${item.id}` : '/master-items', {
            ...fields,
            is_liquid_over_100ml: 'is_liquid_over_100ml' in fields,
            wear_on_plane: 'wear_on_plane' in fields,
          });
          onSaved();
        }}
      >
        <ItemFields item={item} categories={categories}>
          <ModuleSelect defaultValue={item.module_value} />
          <label className="row">
            Nota
            <input name="notes" maxLength={500} defaultValue={item.notes ?? ''} placeholder="Ninguna" autoComplete="off" className="row-field" />
          </label>
        </ItemFields>
        <div className="group-card">
          <NumberRow label="Uno cada (días)" name="qty_every_days" min={1} defaultValue={item.qty_every_days ?? ''} />
          <NumberRow label="Cantidad fija o de más" name="qty_extra" min={0} defaultValue={item.qty_extra || ''} />
          <NumberRow label="Máximo" name="qty_max" min={1} defaultValue={item.qty_max ?? ''} />
        </div>
        <div className="group-card">
          <Switch name="is_liquid_over_100ml" defaultChecked={item.is_liquid_over_100ml === 1} label="Líquido de más de 100 ml" />
          <Switch name="wear_on_plane" defaultChecked={item.wear_on_plane === 1} label="Puesto en avión en invierno" />
        </div>
      </Form>
      {item.id && <button type="button" onClick={() => setRemoving(true)} className="btn mt-4 w-full bg-card text-danger">Quitar de la plantilla</button>}
    </Dialog>
  );
}

export default function Master({ me }) {
  const { data, error, reload } = useLoad('/master-items');
  const [module, setModule] = useState('all');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null);
  const items = data?.items ?? [];
  const search = plain(query.trim());
  // La búsqueda mira en toda la plantilla, no solo en el filtro elegido.
  const shown = items.filter((item) => (search ? plain(`${item.name} ${item.category}`).includes(search) : item.module_value === module));
  return (
    <>
      <TopBar right={me} />
      <h1 className="title px-1">Plantilla</h1>
      <p className="mb-3 px-1 text-muted">De aquí sale la lista de cada viaje nuevo.</p>
      {error && <p role="alert" className="mb-3 px-1 font-semibold text-danger">{error}</p>}
      <label className="relative block">
        <Search aria-hidden="true" size={20} className="absolute top-4 left-4 text-muted" />
        <input
          type="search"
          aria-label="Buscar en la plantilla"
          placeholder={`Buscar en ${items.length} cosas`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="field pl-11"
        />
      </label>
      {!search && (
        <div role="group" aria-label="Qué viajes" className="-mx-4 mt-1 flex gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
          {Object.entries(MODULES).map(([value, text]) => (
            <button
              key={value}
              type="button"
              aria-pressed={module === value}
              onClick={() => setModule(value)}
              className={`min-h-11 shrink-0 rounded-full px-4 text-[0.9375rem] font-semibold ${module === value ? 'bg-sign text-white' : 'bg-card'}`}
            >
              {value === 'all' ? 'Siempre' : text}
            </button>
          ))}
        </div>
      )}
      {data && shown.length === 0 && <p className="mt-6 px-1">{search ? `No hay nada con "${query.trim()}".` : 'Aquí todavía no hay nada.'}</p>}
      {[...new Set(shown.map((item) => item.category))].map((category) => {
        const group = shown.filter((item) => item.category === category);
        return (
          <section key={category} className="mt-5">
            <h2 className="heading">{category}<span className="ml-auto text-[0.9375rem] font-normal text-muted">{group.length}</span></h2>
            <ul className="group-card">
              {group.map((item) => {
                const owner = item.owner !== 'comun' && !category.includes(OWNERS[item.owner]) && OWNERS[item.owner];
                const details = [owner, search && item.module_value !== 'all' && MODULES[item.module_value], item.notes].filter(Boolean).join('. ');
                return (
                  <li key={item.id}>
                    <button type="button" onClick={() => setEditing(item)} className="row">
                      <span className="min-w-0 flex-1 leading-snug wrap-anywhere">
                        {item.name}
                        {details && <span className="block text-sm text-muted">{details}</span>}
                      </span>
                      <span className="max-w-[45%] text-right text-[0.9375rem] leading-snug text-muted">{formatQuantity(item)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
      <AddButton label="Añadir a la plantilla" onClick={() => setEditing({ module_value: module })} />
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
