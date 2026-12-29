import { BedDouble, Building2, ChevronRight, Copy, Navigation, Phone, Plane } from 'lucide-react';
import { useState } from 'react';
import DateRange from './DateRange.jsx';
import { MODULES, formatNights, formatStay, itinerary, today } from './labels.js';
import { Car } from './Route.jsx';
import { AddButton, Choice, ConfirmDialog, Dialog, Form } from './ui.jsx';

const weekday = new Intl.DateTimeFormat('es-ES', { weekday: 'short', timeZone: 'UTC' });
const longDate = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });

const DOTS = {
  out: 'border-2 border-muted bg-ground',
  back: 'border-2 border-muted bg-ground',
  gap: 'bg-nina',
  stay: 'border-3 border-ground bg-sign ring-2 ring-sign dark:bg-tint dark:ring-tint',
};

function Move({ trip, back }) {
  return (
    <p className="flex min-h-11 items-center gap-2.5 font-semibold">
      <span aria-hidden="true" className="grid w-7 shrink-0 place-items-center text-tint">
        {trip.transport === 'car' ? <Car /> : <Plane size={22} strokeWidth={1} className="rotate-45 fill-current" />}
      </span>
      <span className="min-w-0 wrap-anywhere">{back ? 'Vuelta a casa' : `Ida a ${trip.destination}`}</span>
    </p>
  );
}

function Stay({ stay, outside, tonight, onOpen }) {
  const Icon = stay.kind === 'hotel' ? BedDouble : Building2;
  return (
    <button type="button" onClick={onOpen} className={`flex w-full items-center gap-3 rounded-3xl bg-card px-4 py-3.5 text-left ${tonight ? 'ring-2 ring-tint' : ''}`}>
      <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-xl bg-sign text-white"><Icon size={22} /></span>
      <span className="min-w-0 flex-1 leading-snug">
        {tonight && <span className="block text-sm font-semibold text-tint">Esta noche</span>}
        <span className="block font-semibold wrap-anywhere">{stay.name}</span>
        <span className="block text-[0.9375rem] text-muted wrap-anywhere">{stay.place && <>{stay.place}<br /></>}{formatStay(stay)}</span>
        {outside && <span className="mt-1 inline-block rounded-lg bg-nina/30 px-2 py-0.5 text-sm font-semibold">Fuera de las fechas del viaje</span>}
      </span>
      <ChevronRight aria-hidden="true" size={18} className="shrink-0 text-muted" />
    </button>
  );
}

function StayForm({ trip, stay, store, onClose }) {
  const [kind, setKind] = useState(stay.kind ?? (trip.accommodation === 'both' ? undefined : trip.accommodation));
  const [dates, setDates] = useState([stay.check_in ?? '', stay.check_out ?? '']);
  const [checkIn, checkOut] = dates;
  const field = (name, label, props) => (
    <label className="row">
      {label}
      <input name={name} defaultValue={stay[name] ?? ''} placeholder="Opcional" autoComplete="off" className="row-field" {...props} />
    </label>
  );
  return (
    <Dialog title={stay.id ? 'Cambiar alojamiento' : 'Añadir alojamiento'} submitLabel="Guardar" onClose={onClose}>
      <Form
        onSubmit={async (fields) => {
          if (!checkIn || !checkOut) throw new Error('Elige el día de entrada y el de salida');
          const body = { ...fields, check_in: checkIn, check_out: checkOut };
          await (stay.id ? store.mutate('PUT', `/stays/${stay.id}`, body) : store.mutate('POST', `/trips/${trip.id}/stays`, body));
          onClose();
        }}
      >
        <input name="name" aria-label="Nombre del alojamiento" placeholder="Nombre del alojamiento" required maxLength={200} defaultValue={stay.name} autoComplete="off" className="field" />
        <Choice legend="Tipo" name="kind" options={{ hotel: MODULES.hotel, apartment: MODULES.apartment }} value={kind} onChange={setKind} />
        <DateRange labels={['Entrada', 'Salida']} start={checkIn} end={checkOut} min={trip.start_date} max={trip.end_date} minDays={1} onChange={(...value) => setDates(value)} />
        <div className="group-card">
          {field('place', 'Sitio', { maxLength: 200 })}
          {field('address', 'Dirección', { maxLength: 300 })}
          {field('phone', 'Teléfono', { maxLength: 40, type: 'tel' })}
          {field('reference', 'Localizador', { maxLength: 100, autoCapitalize: 'characters', autoCorrect: 'off', spellCheck: false })}
        </div>
        <textarea name="notes" aria-label="Nota" placeholder="Nota: hora de entrada, desayuno, aparcamiento…" rows={3} maxLength={1000} defaultValue={stay.notes ?? ''} className="field py-3" />
      </Form>
    </Dialog>
  );
}

function StayDetail({ stay, onEdit, onDelete, onClose }) {
  const [copied, setCopied] = useState(null);
  const phone = stay.phone?.replace(/[^\d+]/g, '');
  const target = [stay.address ?? (stay.place && stay.name), stay.place].filter(Boolean).join(', ');
  const action = 'flex min-h-18 flex-1 flex-col items-center justify-center gap-1 rounded-3xl bg-card px-1 text-sm font-semibold text-tint';
  const rows = [
    ['Entrada', longDate.format(new Date(stay.check_in))],
    ['Salida', longDate.format(new Date(stay.check_out))],
    ['Noches', formatNights(stay).split(' ')[0]],
    ['Dirección', stay.address],
    ['Teléfono', stay.phone],
    ['Localizador', stay.reference],
  ].filter(([, value]) => value);
  const copy = () => navigator.clipboard.writeText(stay.reference).then(() => setCopied('Copiado'), () => setCopied('No se pudo copiar'));
  return (
    <Dialog title={MODULES[stay.kind]} onClose={onClose}>
      <div className="space-y-4">
        <div className="text-center">
          <p className="text-2xl font-bold tracking-tight wrap-anywhere">{stay.name}</p>
          {stay.place && <p className="text-muted">{stay.place}</p>}
        </div>
        <div className="flex gap-2.5 empty:hidden">
          {target && <a href={`https://maps.apple.com/?daddr=${encodeURIComponent(target)}`} target="_blank" rel="noreferrer" className={action}><Navigation aria-hidden="true" />Cómo llegar</a>}
          {phone && <a href={`tel:${phone}`} className={action}><Phone aria-hidden="true" />Llamar</a>}
          {stay.reference && <button type="button" onClick={copy} className={action}><Copy aria-hidden="true" /><span aria-live="polite">{copied ?? 'Localizador'}</span></button>}
        </div>
        <dl className="group-card">
          {rows.map(([label, value]) => (
            <div key={label} className="row justify-between"><dt>{label}</dt><dd className="min-w-0 text-right text-muted wrap-anywhere">{value}</dd></div>
          ))}
        </dl>
        {stay.notes && <p className="group-card px-4 py-3 whitespace-pre-line wrap-anywhere">{stay.notes}</p>}
        {onEdit && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={onDelete} className="btn-plain text-danger">Borrar</button>
            <button type="button" onClick={onEdit} className="btn-primary">Editar</button>
          </div>
        )}
      </div>
    </Dialog>
  );
}

// Sin store (viaje archivado), solo se consulta.
export default function Itinerary({ trip, stays, store }) {
  const [dialog, setDialog] = useState(null); // { type: 'view' | 'form' | 'delete', stay }
  const close = () => setDialog(null);
  const now = today();
  const rows = itinerary(trip, stays).filter((row) => store || row.type !== 'gap');
  const gap = rows.find((row) => row.type === 'gap');
  const add = ({ check_in, check_out } = {}) => setDialog({ type: 'form', stay: { check_in, check_out } });
  // Con los datos del último sondeo, por si el otro móvil lo ha cambiado o borrado.
  const viewed = dialog?.type === 'view' && stays.find((stay) => stay.id === dialog.stay.id);
  const hasNights = trip.end_date > trip.start_date;
  return (
    <>
      <ol className="mt-5">
        {rows.map(({ type, day, stay, outside, ...nights }, i) => (
          <li key={stay?.id ?? `${type}${day}`} className="grid grid-cols-[2.25rem_1rem_minmax(0,1fr)] gap-x-2.5">
            <time dateTime={day} className="pt-2 text-center leading-tight">
              <span className="block text-xs font-semibold text-muted">{weekday.format(new Date(day))}</span>
              <span className="block text-xl font-bold tabular-nums">{Number(day.slice(8))}</span>
            </time>
            <span aria-hidden="true" className="relative">
              <span className={`absolute left-1/2 w-0.5 -translate-x-1/2 bg-line ${i === 0 ? 'top-5' : 'top-0'} ${i === rows.length - 1 ? 'h-5' : 'bottom-0'}`} />
              <span className={`absolute top-3.5 left-1/2 size-3.5 -translate-x-1/2 rounded-full ${DOTS[type]}`} />
            </span>
            <div className="min-w-0 pb-3.5">
              {(type === 'out' || type === 'back') && <Move trip={trip} back={type === 'back'} />}
              {type === 'gap' && (
                <div className="flex items-center justify-between gap-2 rounded-3xl border-[1.5px] border-dashed border-[#c79500] py-1.5 pr-1.5 pl-4 text-[0.9375rem] font-semibold">
                  {formatNights(nights)} sin alojamiento
                  <button type="button" onClick={() => add(nights)} className="min-h-11 rounded-full bg-fill px-4 text-tint">Añadir</button>
                </div>
              )}
              {type === 'stay' && (
                <Stay
                  stay={stay}
                  outside={outside && Boolean(store)}
                  tonight={Boolean(store) && now >= stay.check_in && now < stay.check_out}
                  onOpen={() => setDialog({ type: 'view', stay })}
                />
              )}
            </div>
          </li>
        ))}
      </ol>
      {!hasNights && store && <p className="px-1 text-muted">Es un viaje de un solo día: no hace falta alojamiento.</p>}

      {store && hasNights && <AddButton label="Añadir alojamiento" onClick={() => add(gap)} />}
      {viewed && (
        <StayDetail
          stay={viewed}
          onEdit={store && (() => setDialog({ type: 'form', stay: viewed }))}
          onDelete={() => setDialog({ type: 'delete', stay: viewed })}
          onClose={close}
        />
      )}
      {dialog?.type === 'form' && <StayForm trip={trip} stay={dialog.stay} store={store} onClose={close} />}
      {dialog?.type === 'delete' && (
        <ConfirmDialog
          title="Borrar alojamiento"
          question={`¿Borrar ${dialog.stay.name} del itinerario? No se puede recuperar.`}
          confirmLabel="Borrar"
          onConfirm={() => store.mutate('DELETE', `/stays/${dialog.stay.id}`).then(close)}
          onClose={close}
        />
      )}
    </>
  );
}
