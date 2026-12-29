import test from 'node:test';
import assert from 'node:assert/strict';
import { groupTrips } from '../src/labels.js';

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
