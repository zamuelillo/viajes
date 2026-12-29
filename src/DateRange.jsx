import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { addDays, dateFormat, monthDays, today } from './labels.js';

const monthFormat = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dayFormat = new Intl.DateTimeFormat('es-ES', { dateStyle: 'full', timeZone: 'UTC' });

function addMonths(month, count) {
  const date = new Date(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + count);
  return date.toISOString().slice(0, 7);
}

function Calendar({ start, end, min, max, onPick }) {
  const [month, setMonth] = useState(((start && start >= min ? start : min) || today()).slice(0, 7));
  const { offset, days } = monthDays(month);
  return (
    <div className="px-3 pb-3">
      <div className="flex items-center justify-between pl-2 font-semibold">
        <span aria-live="polite" className="first-letter:uppercase">{monthFormat.format(new Date(month))}</span>
        <span className="flex text-tint">
          <button type="button" aria-label="Mes anterior" onClick={() => setMonth(addMonths(month, -1))} className="grid size-11 place-items-center"><ChevronLeft aria-hidden="true" /></button>
          <button type="button" aria-label="Mes siguiente" onClick={() => setMonth(addMonths(month, 1))} className="grid size-11 place-items-center"><ChevronRight aria-hidden="true" /></button>
        </span>
      </div>
      <div className="grid grid-cols-7 text-center">
        {[...'LMXJVSD'].map((day) => <span key={day} aria-hidden="true" className="text-xs font-semibold text-muted">{day}</span>)}
        {days.map((day, i) => {
          const edge = day === start || day === end;
          return (
            <button
              key={day}
              type="button"
              disabled={day < min || day > max}
              aria-pressed={edge}
              aria-label={dayFormat.format(new Date(day))}
              onClick={() => onPick(day)}
              style={i === 0 ? { gridColumnStart: offset + 1 } : undefined}
              className={`h-10 tabular-nums disabled:text-muted disabled:opacity-50 ${edge ? 'bg-sign font-bold text-white disabled:text-white disabled:opacity-100' : start && day > start && day < end ? 'bg-sign/15 dark:bg-sign/50' : ''} ${day === start ? 'rounded-l-full' : ''} ${day === end || (edge && !end) ? 'rounded-r-full' : ''}`}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Dos fechas con su calendario. minDays: cuántos días después de la primera puede ser, como pronto, la segunda.
export default function DateRange({ labels, start, end, min = '', max = '9999', minDays = 0, onChange }) {
  const [picking, setPicking] = useState(start ? null : 'start');
  const pick = (day) => {
    if (picking === 'start') {
      onChange(day, end && end < addDays(day, minDays) ? '' : end);
      setPicking('end');
    } else {
      onChange(start, day);
      setPicking(null);
    }
  };
  const row = (field, label, value) => (
    <button
      type="button"
      className="row justify-between"
      aria-expanded={picking === field}
      disabled={field === 'end' && !start}
      onClick={() => setPicking(picking === field ? null : field)}
    >
      {label}
      <span className={`rounded-full bg-fill px-3 py-1.5 ${picking === field ? 'font-semibold text-tint' : ''}`}>
        {value ? dateFormat.format(new Date(value)) : 'Elegir'}
      </span>
    </button>
  );
  return (
    <div className="group-card">
      {row('start', labels[0], start)}
      {row('end', labels[1], end)}
      {picking === 'start' && <Calendar key="start" start={start} end={end} min={min} max={minDays ? addDays(max, -minDays) : max} onPick={pick} />}
      {picking === 'end' && <Calendar key="end" start={start} end={end} min={addDays(start, minDays)} max={max} onPick={pick} />}
    </div>
  );
}
