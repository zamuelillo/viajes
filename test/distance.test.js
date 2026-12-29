import test from 'node:test';
import assert from 'node:assert/strict';
import { formatKm, roadKm, straightKm } from '../src/distance.js';

test('kilómetros en línea recta', () => {
  const madrid = { lat: 40.417, lon: -3.703 };
  assert.equal(formatKm(straightKm(madrid, { lat: 28.269, lon: -16.606 })), '1.790 km');
  assert.equal(formatKm(straightKm(madrid, madrid)), '0 km');
  assert.equal(formatKm(67.6), '68 km');
});

test('por carretera: guarda el resultado y descarta rutas que no llegan', async (t) => {
  const saved = new Map();
  globalThis.localStorage = { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, String(v)) };
  const fetched = t.mock.method(globalThis, 'fetch', async (url) => Response.json({ routes: [{ distance: url.includes('-16.61') ? 780424 : 649937 }] }));
  const madrid = { lat: 40.42, lon: -3.7 };
  assert.equal(formatKm(await roadKm(madrid, { lat: 36.53, lon: -6.29 })), '650 km');
  assert.equal(formatKm(await roadKm(madrid, { lat: 36.53, lon: -6.29 })), '650 km');
  assert.equal(fetched.mock.callCount(), 1);
  await assert.rejects(roadKm(madrid, { lat: 28.27, lon: -16.61 }));
});
