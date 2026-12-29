import test from 'node:test';
import assert from 'node:assert/strict';
import { countdown, formatStay, groupTrips, itinerary, monthDays, sectionName, tripSections } from '../src/labels.js';

test('agrupa los viajes en curso, futuros y pasados', () => {
  const trip = (id, start_date, end_date, status = 'active') => ({ id, start_date, end_date, status });
  const groups = groupTrips(
    [
      trip(1, '2027-08-01', '2027-08-05'),
      trip(2, '2027-07-11', '2027-07-12'),
      trip(3, '2027-07-10', '2027-07-15'),
      trip(4, '2027-07-05', '2027-07-10'),
      trip(5, '2027-07-05', '2027-07-20', 'completed'),
      trip(6, '2027-07-01', '2027-07-09'),
    ],
    '2027-07-10',
  );
  const ids = Object.fromEntries(Object.entries(groups).map(([name, trips]) => [name, trips.map((t) => t.id)]));
  assert.deepEqual(ids, { current: [3, 4], future: [2, 1], past: [5, 6] });
});

test('calendario con la semana en lunes y febrero bisiesto', () => {
  assert.equal(monthDays('2027-04').offset, 3); // jueves
  assert.equal(monthDays('2027-08').offset, 6); // domingo
  assert.deepEqual([monthDays('2028-02').days.length, monthDays('2028-02').days.at(-1)], [29, '2028-02-29']);
});

test('secciones por responsable y categoría', () => {
  const items = [
    { owner: 'papa', category: 'Ropa Papá', name: 'a' },
    { owner: 'mama', category: 'Hotel', name: 'b' },
    { owner: 'papa', category: 'Hotel', name: 'c' },
    { owner: 'papa', category: 'Ropa Papá', name: 'd' },
  ];
  const sections = tripSections(items);
  assert.deepEqual(sections.map((s) => `${s.owner} ${sectionName(s)} ${s.items.length}`), ['papa Ropa 2', 'mama Hotel 1', 'papa Hotel 1']);
});

test('cuenta atrás antes, durante y después del viaje', () => {
  const trip = { start_date: '2027-06-26', end_date: '2027-07-02', created_at: '2026-12-28 10:00:00', status: 'active' };
  assert.deepEqual(countdown(trip, '2026-12-28'), { days: 180, label: 'días para la aventura', progress: 0 });
  assert.deepEqual(countdown(trip, '2027-03-28'), { days: 90, label: 'días para la aventura', progress: 0.5 });
  assert.equal(countdown(trip, '2027-06-25').label, 'día para la aventura');
  assert.deepEqual(countdown(trip, '2027-06-28'), { days: 3, label: 'de 7 días de aventura', progress: 1 });
  assert.equal(countdown(trip, '2027-07-03').days, null);
  // Creado en UTC cuando aquí ya es el día siguiente, o el día antes de salir.
  assert.equal(countdown({ ...trip, created_at: '2027-06-25 23:00:00' }, '2027-06-24').progress, 0);
});

test('itinerario: huecos, orden y alojamientos fuera de fechas', () => {
  const trip = { start_date: '2027-06-26', end_date: '2027-07-02' };
  let id = 0;
  const stay = (check_in, check_out) => ({ id: ++id, check_in, check_out });
  const show = (stays, dates = trip) =>
    itinerary(dates, stays).map((row) => `${row.type}${row.outside ? '!' : ''} ${row.day.slice(5)}${row.type === 'gap' ? `>${row.check_out.slice(5)}` : ''}`);

  assert.deepEqual(show([]), ['out 06-26', 'gap 06-26>07-02', 'back 07-02']);
  assert.deepEqual(show([stay('2027-06-30', '2027-07-02'), stay('2027-06-26', '2027-06-29')]),
    ['out 06-26', 'stay 06-26', 'gap 06-29>06-30', 'stay 06-30', 'back 07-02']);
  // Dos a la vez, uno dentro del otro: no hay hueco.
  assert.deepEqual(show([stay('2027-06-26', '2027-07-02'), stay('2027-06-27', '2027-06-28')]),
    ['out 06-26', 'stay 06-26', 'stay 06-27', 'back 07-02']);
  // El viaje ha cambiado de fechas: lo de antes, a medias y después sigue estando.
  assert.deepEqual(show([stay('2027-06-20', '2027-06-22'), stay('2027-07-01', '2027-07-04'), stay('2027-07-05', '2027-07-06')]),
    ['stay! 06-20', 'out 06-26', 'gap 06-26>07-01', 'stay! 07-01', 'back 07-02', 'stay! 07-05']);
  assert.deepEqual(show([], { start_date: '2027-06-26', end_date: '2027-06-26' }), ['out 06-26', 'back 06-26']);
  assert.match(formatStay(stay('2027-06-30', '2027-07-01')), /30 jun.*1 jul, 1 noche$/);
});
