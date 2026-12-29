import test from 'node:test';
import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { createTripStore } from '../src/tripStore.js';

const trip = (is_checked) => ({ trip: { id: 1 }, items: [{ id: 7, is_checked, checked_by: null }] });

// API falsa: cada llamada queda en espera hasta que el test la resuelve.
function setup() {
  const calls = [];
  const store = createTripStore((method, path, body) =>
    new Promise((resolve, reject) => calls.push({ method, body, resolve, reject })));
  return { calls, store, checked: () => store.getState().data.items[0].is_checked };
}

async function loaded() {
  const s = setup();
  s.store.refresh();
  s.calls[0].resolve(trip(0));
  await tick();
  return s;
}

test('un sondeo antiguo no pisa un cambio que se está guardando', async () => {
  const { calls, store, checked } = await loaded();
  store.refresh();
  store.toggle(7, true, 'papa');
  await tick();
  calls[1].resolve(trip(0));
  await tick();
  assert.equal(checked(), 1);
  calls[2].resolve({});
  await tick();
  assert.equal(calls[3].method, 'GET');
  calls[3].resolve(trip(1));
  await tick();
  assert.equal(checked(), 1);
});

test('los toques seguidos se envían en orden', async () => {
  const { calls, store } = await loaded();
  store.toggle(7, true, 'papa');
  store.toggle(7, false, 'papa');
  await tick();
  assert.equal(calls.length, 2);
  calls[1].resolve({});
  await tick();
  assert.deepEqual(calls.slice(1).map((c) => c.body.is_checked), [true, false]);
});

test('si falla el guardado, vuelve al estado del servidor aunque no haya red', async () => {
  const { calls, store, checked } = await loaded();
  const saving = store.toggle(7, true, 'papa');
  assert.equal(checked(), 1);
  await tick();
  calls[1].reject(new Error('sin red'));
  await assert.rejects(saving, /sin red/);
  await tick();
  calls[2].reject(new Error('sin red'));
  await tick();
  assert.equal(checked(), 0);
  assert.equal(store.getState().offline, true);
});

test('al cambiar de viaje se descarta la respuesta del anterior', async () => {
  const { calls, store, checked } = await loaded();
  store.refresh();
  store.open(2);
  calls[2].resolve(trip(1));
  calls[1].resolve(trip(0));
  await tick();
  assert.equal(checked(), 1);
});
