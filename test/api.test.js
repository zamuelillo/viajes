// Levanta `wrangler pages dev` con una D1 temporal: no toca la BD local de desarrollo.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const cwd = new URL('..', import.meta.url).pathname;
const wrangler = join(cwd, 'node_modules/wrangler/bin/wrangler.js');
const state = mkdtempSync(join(tmpdir(), 'viajes-'));
const env = { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' };
let server;
let base;

async function api(method, path, body, headers) {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, headers: res.headers, ...(res.status === 204 ? {} : await res.json()) };
}

const trip = {
  destination: 'Asturias',
  start_date: '2027-01-02',
  end_date: '2027-01-05',
  season: 'winter',
  accommodation: 'apartment',
  transport: 'plane',
  checked_luggage: false,
};

before(async () => {
  for (const file of ['schema.sql', 'seed.sql']) {
    execFileSync(process.execPath, [wrangler, 'd1', 'execute', 'viajes-db', '--local', '--persist-to', state, `--file=${file}`], { cwd, env });
  }
  const port = await new Promise((resolve) => {
    const probe = createServer().listen(0, () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
  base = `http://127.0.0.1:${port}`;
  server = spawn(process.execPath, [wrangler, 'pages', 'dev', 'public', '--ip', '127.0.0.1', '--port', String(port), '--persist-to', state], { cwd, env, stdio: 'ignore' });
  for (let i = 0; i < 120; i++) {
    if (await fetch(`${base}/api/trips/active`).then((r) => r.ok, () => false)) return;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('wrangler pages dev no arrancó');
});

after(async () => {
  if (server) {
    server.kill();
    await new Promise((resolve) => (server.exitCode !== null || server.signalCode ? resolve() : server.once('exit', resolve)));
  }
  rmSync(state, { recursive: true, force: true });
});

test('ciclo completo de un viaje', async () => {
  assert.equal((await api('GET', '/trips/active')).trip, null);

  // Dos viajes creados a la vez: cada uno con su lista
  const both = await Promise.all([api('POST', '/trips', trip), api('POST', '/trips', trip)]);
  for (const created of both) assert.ok(created.items.length && created.items.every((i) => i.trip_id === created.trip.id));
  await api('DELETE', `/trips/${both[1].trip.id}`);

  const active = await api('GET', '/trips/active');
  const id = active.trip.id;
  assert.equal(active.headers.get('cache-control'), 'no-store');
  const master0 = (await api('GET', '/master-items')).items;
  const expected = master0.filter((i) => ['all', 'winter', 'apartment', 'plane'].includes(i.module_value));
  assert.deepEqual(active.items.map((i) => i.name), expected.map((i) => i.name));
  assert.ok(active.items.every((i) => i.trip_id === id));
  assert.equal(active.items.filter((i) => i.warn_liquid).length, expected.filter((i) => i.is_liquid_over_100ml).length);
  assert.equal(active.items.filter((i) => i.warn_wear).length, 6);

  // Marcar es idempotente y conserva a quien marcó primero
  const item = active.items[0].id;
  await api('PATCH', `/trip-items/${item}`, { is_checked: true, checked_by: 'mama' });
  const again = await api('PATCH', `/trip-items/${item}`, { is_checked: true, checked_by: 'papa' });
  assert.deepEqual([again.item.is_checked, again.item.checked_by], [1, 'mama']);
  const off = await api('PATCH', `/trip-items/${item}`, { is_checked: false });
  assert.deepEqual([off.item.is_checked, off.item.checked_by], [0, null]);

  await api('PATCH', `/trip-items/${item}`, { is_checked: true, checked_by: 'papa' });
  assert.equal((await api('POST', `/trips/${id}/reset`)).status, 204);
  assert.ok((await api('GET', '/trips/active')).items.every((i) => !i.is_checked && !i.checked_by));

  // Ítems sobre la marcha, con y sin plantilla
  const extra = { name: 'Trineo', category: 'Extras', owner: 'nina' };
  const saved = await api('POST', `/trips/${id}/items`, { ...extra, save_to_master: true, module_value: 'winter' });
  const master = (await api('GET', '/master-items')).items.find((i) => i.id === saved.item.master_item_id);
  assert.deepEqual([master.name, master.module_type, master.module_value], ['Trineo', 'season', 'winter']);
  const loose = await api('POST', `/trips/${id}/items`, { ...extra, name: 'Cometa', quantity: 2 });
  assert.deepEqual([loose.item.master_item_id, loose.item.added_manually], [null, 1]);

  // Archivar, y promover desde el histórico una sola vez
  const archived = await api('PATCH', `/trips/${id}`, { status: 'completed', retrospective_notes: 'Sobró ropa' });
  assert.equal(archived.trip.status, 'completed');
  assert.equal((await api('PATCH', `/trip-items/${item}`, { is_checked: true, checked_by: 'papa' })).status, 409);
  assert.equal((await api('POST', `/trips/${id}/items`, extra)).status, 409);
  assert.equal((await api('POST', `/trips/${id}/reset`)).status, 409);
  const promotions = await Promise.all([1, 2].map(() => api('POST', `/trip-items/${loose.item.id}/promote`, { module_value: 'summer' })));
  assert.deepEqual(promotions.map((r) => r.status).sort(), [201, 409]);
  assert.deepEqual((await api('GET', '/master-items')).items.filter((i) => i.name === 'Cometa').map((i) => i.qty_extra), [2]);

  await api('PATCH', `/trips/${id}`, { retrospective_notes: '' });
  const [past] = (await api('GET', '/trips')).trips;
  assert.deepEqual([past.id, past.status, past.retrospective_notes, past.total_items], [id, 'completed', '', expected.length + 2]);

  assert.equal((await api('DELETE', `/trips/${id}`)).status, 204);
  assert.equal((await api('GET', `/trips/${id}`)).status, 404);
});

test('cambiar los datos rehace la lista sin perder lo marcado ni lo añadido', async () => {
  const car = { ...trip, transport: 'car', accommodation: 'both' };
  const { trip: { id }, items } = await api('POST', '/trips', trip);
  const find = (list, name) => list.find((i) => i.name === name);
  const pillow = find(items, 'Cojín de viaje').id; // solo avión
  const socks = find(items, 'Calzoncillos').id;
  for (const item of [pillow, socks]) await api('PATCH', `/trip-items/${item}`, { is_checked: true, checked_by: 'mama' });
  await api('POST', `/trips/${id}/items`, { name: 'Trípode', category: 'Extras' });

  const edited = await api('PUT', `/trips/${id}`, { ...car, end_date: '2027-01-07' });
  assert.deepEqual([edited.trip.transport, edited.trip.end_date], ['car', '2027-01-07']);
  const kept = find(edited.items, 'Calzoncillos');
  assert.deepEqual([kept.id, kept.is_checked, kept.checked_by, kept.quantity], [socks, 1, 'mama', 7]);
  assert.ok(edited.items.some((i) => i.id === pillow), 'lo ya metido se queda');
  assert.ok(!find(edited.items, 'Tarjetas de embarque descargadas offline'));

  const fresh = await api('POST', '/trips', { ...car, end_date: '2027-01-07' });
  const names = (list) => list.map((i) => `${i.name}|${i.owner}|${i.quantity}`);
  const extra = ['Trípode|comun|null', `Cojín de viaje|${items.find((i) => i.id === pillow).owner}|null`];
  assert.deepEqual(names(edited.items).filter((n) => !extra.includes(n)), names(fresh.items));

  await api('PATCH', `/trips/${id}`, { status: 'completed' });
  assert.equal((await api('PUT', `/trips/${id}`, car)).status, 409);
  await api('DELETE', `/trips/${id}`);
  await api('DELETE', `/trips/${fresh.trip.id}`);
});

test('alojamientos del itinerario', async () => {
  const { trip: { id } } = await api('POST', '/trips', trip);
  const stay = { name: 'Hotel del Puerto', kind: 'hotel', check_in: '2027-01-02', check_out: '2027-01-04', phone: '', reference: 'AB12' };
  for (const bad of [{ name: '' }, { kind: 'camping' }, { check_out: '2027-01-02' }, { check_in: '2027-01-01' }, { check_out: '2027-01-06' }]) {
    assert.equal((await api('POST', `/trips/${id}/stays`, { ...stay, ...bad })).status, 400, JSON.stringify(bad));
  }
  assert.equal((await api('POST', '/trips/99999/stays', stay)).status, 404);
  const created = await api('POST', `/trips/${id}/stays`, stay);
  assert.deepEqual([created.status, created.stay.phone, created.stay.reference], [201, null, 'AB12']);
  const path = `/stays/${created.stay.id}`;
  assert.equal((await api('PUT', path, { ...stay, name: 'Otro', check_out: '2027-01-05' })).stay.name, 'Otro');

  // Acortar el viaje no borra el alojamiento, pero al editarlo ya hay que ajustar sus fechas.
  const shorter = await api('PUT', `/trips/${id}`, { ...trip, end_date: '2027-01-03' });
  assert.equal(shorter.stays[0].check_out, '2027-01-05');
  assert.equal((await api('PUT', path, stay)).status, 400);

  const second = await api('POST', `/trips/${id}/stays`, { ...stay, check_out: '2027-01-03' });
  assert.equal((await api('DELETE', `/stays/${second.stay.id}`)).status, 204);
  assert.equal((await api('DELETE', `/stays/${second.stay.id}`)).status, 404);

  await api('PATCH', `/trips/${id}`, { status: 'completed' });
  assert.equal((await api('PUT', path, stay)).status, 409);
  assert.equal((await api('DELETE', path)).status, 409);
  assert.equal((await api('GET', `/trips/${id}`)).stays.length, 1);
  await api('DELETE', `/trips/${id}`);
  assert.equal((await api('PUT', path, stay)).status, 404);
});

test('personas: renombrar, añadir con copia, quitar y recuperar', async () => {
  const members = async () => (await api('GET', '/members')).members;
  const master = async () => (await api('GET', '/master-items')).items;
  assert.deepEqual((await members()).map((m) => m.key), ['comun', 'papa', 'mama', 'nina']);
  const { trip: { id } } = await api('POST', '/trips', trip);
  const before = await master();

  assert.equal((await api('PUT', '/members/nina', { name: 'Luz', color: 'pink' })).status, 204);
  const renamed = await master();
  assert.equal(renamed.length, before.length);
  assert.ok(renamed.some((i) => i.category === 'Ropa Luz') && !renamed.some((i) => i.category.includes('Niña')));
  assert.ok(renamed.some((i) => i.name === 'DNIs / Pasaportes (Papá, Mamá y Luz)'));
  assert.ok((await api('GET', `/trips/${id}`)).items.some((i) => i.category === 'Ropa Luz'));
  // De vuelta, "Luz de noche" sigue siendo una luz, y un nombre con caracteres especiales no rompe nada.
  await api('PUT', '/members/nina', { name: 'A$& (b)', color: 'pink' });
  await api('PUT', '/members/nina', { name: 'Niña', color: 'yellow' });
  assert.deepEqual(await master(), before);

  for (const [bad, status] of [[{ name: 'papá', color: 'red' }, 409], [{ name: '', color: 'red' }, 400], [{ name: 'X', color: 'gris' }, 400], [{ name: 'X', color: 'red', copy_from: 'comun' }, 400]]) {
    assert.equal((await api('POST', '/members', bad)).status, status, JSON.stringify(bad));
  }
  assert.equal((await api('PUT', '/members/nadie', { name: 'X', color: 'red' })).status, 404);

  const { key } = await api('POST', '/members', { name: 'Abuela', color: 'red', copy_from: 'mama' });
  const own = (list) => list.filter((i) => i.owner === key);
  const copied = own(await master());
  assert.equal(copied.length, before.filter((i) => i.owner === 'mama').length);
  assert.ok(copied.some((i) => i.category === 'Ropa Abuela'));
  assert.equal((await api('PUT', `/master-items/${copied[0].id}`, { ...copied[0], name: 'Bastón' })).item.owner, key);
  // Un viaje ya creado la incorpora al guardar sus datos, sin repetir nada al volver a guardar.
  const updated = await api('PUT', `/trips/${id}`, trip);
  assert.ok(own(updated.items).some((i) => i.name === 'Bastón'));
  assert.equal((await api('PUT', `/trips/${id}`, trip)).items.length, updated.items.length);
  assert.equal((await api('POST', `/trips/${id}/items`, { name: 'Gafas', category: 'Extras', owner: key })).item.owner, key);

  assert.equal((await api('DELETE', '/members/papa')).status, 400);
  assert.equal((await api('DELETE', `/members/${key}`)).status, 204);
  assert.equal(own(await master()).length, 0);
  assert.ok(own((await api('GET', `/trips/${id}`)).items).length > 0, 'en el viaje ya hecho se queda');
  const without = await api('POST', '/trips', trip);
  assert.equal(own(without.items).length, 0);
  assert.equal((await api('PUT', '/members/nina', { name: 'abuela', color: 'red' })).status, 409);
  assert.equal((await api('POST', '/members', { name: 'Abuela', color: 'green' })).key, key);
  assert.equal(own(await master()).length, copied.length);
  await api('DELETE', `/members/${key}`);
  for (const t of [id, without.trip.id]) await api('DELETE', `/trips/${t}`);
});

test('de mano o facturada, solo en avión facturando', async () => {
  const { trip: { id }, items } = await api('POST', '/trips', { ...trip, checked_luggage: true });
  const find = (list, name) => list.find((i) => i.name === name);
  assert.ok(items.filter((i) => i.category === 'Documentación').every((i) => i.bag === 'hand'));
  assert.ok(items.filter((i) => i.category === 'Ropa Papá' && !i.wear_on_plane).every((i) => i.bag === 'checked'));
  assert.ok(items.every((i) => ['hand', 'checked'].includes(i.bag)));
  assert.ok(items.filter((i) => i.is_liquid_over_100ml).every((i) => i.bag === 'checked' && !i.warn_liquid));
  const liquid = items.find((i) => i.is_liquid_over_100ml);
  assert.equal((await api('PATCH', `/trip-items/${liquid.id}`, { bag: 'cabina' })).status, 400);
  await api('PATCH', `/trip-items/${liquid.id}`, { bag: 'hand' });
  const moved = await api('PUT', `/trips/${id}`, { ...trip, checked_luggage: true });
  assert.deepEqual([find(moved.items, liquid.name).bag, find(moved.items, liquid.name).warn_liquid], ['hand', true]);
  assert.ok((await api('PUT', `/trips/${id}`, trip)).items.every((i) => i.bag === null));
  await api('DELETE', `/trips/${id}`);
});

test('casa y posición del destino', async () => {
  assert.equal((await api('PUT', '/home', { name: 'Madrid' })).status, 400);
  assert.equal((await api('PUT', '/home', { name: 'Madrid', lat: 95, lon: 0 })).status, 400);
  await api('PUT', '/home', { name: 'Soria', lat: 41.76, lon: -2.46 });
  await api('PUT', '/home', { name: 'Madrid', lat: 40.42, lon: -3.7 });
  assert.equal((await api('POST', '/trips', { ...trip, lat: '43', lon: -5 })).status, 400);

  assert.equal((await api('GET', '/home')).home.name, 'Madrid');
  const created = await api('POST', '/trips', { ...trip, lat: 43.36, lon: 0 });
  assert.deepEqual([created.home, created.trip.lat, created.trip.lon], [{ name: 'Madrid', lat: 40.42, lon: -3.7 }, 43.36, 0]);
  const moved = await api('PUT', `/trips/${created.trip.id}`, { ...trip, lat: 36.53, lon: -6.29 });
  assert.equal(moved.trip.lat, 36.53);
  assert.equal((await api('PUT', `/trips/${created.trip.id}`, trip)).trip.lat, null);
  assert.equal((await api('GET', `/trips/${created.trip.id}`)).trip.id, created.trip.id);
  await api('DELETE', `/trips/${created.trip.id}`);
});

test('foto del destino: se guarda, se cambia y se borra con el viaje', async () => {
  const { trip: { id } } = await api('POST', '/trips', trip);
  const send = async (bytes, source_url = 'https://commons.wikimedia.org/wiki/File:X.jpg', to = id) => {
    const form = new FormData();
    form.set('image', new Blob([new Uint8Array(bytes)]));
    form.set('credit', 'Alguien, CC BY-SA 4.0');
    form.set('source_url', source_url);
    return (await fetch(`${base}/api/trips/${to}/photo`, { method: 'PUT', body: form })).status;
  };
  const jpeg = [0xff, 0xd8, 0xff, 0, 200];
  assert.equal(await send(jpeg), 204);
  assert.equal(await send([...jpeg, 7]), 204);
  assert.equal(await send([60, 115, 118]), 400);
  assert.equal(await send(jpeg, 'javascript:alert(1)'), 400);
  assert.equal(await send([...jpeg, ...new Array(1_500_000).fill(1)]), 400);
  assert.equal(await send(jpeg, undefined, 9999), 404);

  const { trip: saved } = await api('GET', `/trips/${id}`);
  assert.equal(saved.photo_credit, 'Alguien, CC BY-SA 4.0');
  assert.equal((await api('GET', '/trips')).trips.find((t) => t.id === id).photo_at, saved.photo_at);
  const image = await fetch(`${base}/api/trips/${id}/photo`);
  assert.deepEqual([...new Uint8Array(await image.arrayBuffer())], [...jpeg, 7]);
  assert.deepEqual([image.headers.get('content-type'), image.headers.get('cache-control')], ['image/jpeg', 'private, max-age=31536000, immutable']);

  await api('DELETE', `/trips/${id}/photo`);
  assert.equal((await api('GET', `/trips/${id}/photo`)).status, 404);
  assert.equal(await send(jpeg), 204);
  await api('DELETE', `/trips/${id}`);
  assert.equal((await api('GET', `/trips/${id}/photo`)).status, 404);
});

test('sin elegir viaje se abre el que está en curso o el más próximo', async () => {
  const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);
  const ids = {};
  for (const [name, start, end] of [['lejano', 40, 45], ['pasado', -9, -5], ['próximo', 10, 12], ['en curso', -1, 1]]) {
    ids[name] = (await api('POST', '/trips', { ...trip, destination: name, start_date: day(start), end_date: day(end) })).trip.id;
  }
  for (const name of ['en curso', 'próximo', 'lejano', 'pasado']) {
    assert.equal((await api('GET', '/trips/active')).trip.destination, name);
    await api('DELETE', `/trips/${ids[name]}`);
  }
});

test('sin avisos de avión si se factura o se va en coche', async () => {
  const flying = await api('POST', '/trips', { ...trip, checked_luggage: true });
  assert.equal(flying.items.filter((i) => i.warn_liquid).length, 0);
  assert.equal(flying.items.filter((i) => i.warn_wear).length, 6);
  await api('DELETE', `/trips/${flying.trip.id}`);

  const driving = await api('POST', '/trips', { ...trip, transport: 'car', checked_luggage: true });
  assert.equal(driving.trip.checked_luggage, 0);
  assert.ok(driving.items.every((i) => !i.warn_liquid && !i.warn_wear));
  await api('DELETE', `/trips/${driving.trip.id}`);
});

test('cantidades según los días, con tope', async () => {
  const quantities = async (end_date) => {
    const { trip: { id }, items } = await api('POST', '/trips', { ...trip, end_date });
    await api('DELETE', `/trips/${id}`);
    const of = (name, owner) => items.find((i) => i.name === name && i.owner === owner).quantity;
    return [of('Calzoncillos', 'papa'), of('Jerséis o forros polares', 'mama'), of('Pares de guantes', 'nina'), of('Termómetro', 'comun')];
  };
  assert.deepEqual(await quantities('2027-01-02'), [2, 2, 2, null]); // 1 día
  assert.deepEqual(await quantities('2027-01-05'), [5, 2, 2, null]); // 4 días
  assert.deepEqual(await quantities('2027-01-20'), [8, 3, 2, null]); // 19 días: manda el tope
});

test('hotel y apartamento en el mismo viaje, sin repetidos', async () => {
  const names = {};
  for (const accommodation of ['hotel', 'apartment', 'both']) {
    const created = await api('POST', '/trips', { ...trip, accommodation });
    names[accommodation] = created.items.map((i) => `${i.name}|${i.owner}`);
    await api('DELETE', `/trips/${created.trip.id}`);
  }
  assert.equal(new Set(names.both).size, names.both.length);
  assert.deepEqual(new Set(names.both), new Set([...names.hotel, ...names.apartment]));
});

test('edición de la plantilla', async () => {
  const fields = { name: 'Prismáticos', category: 'Extras', module_value: 'all' };
  const { item } = await api('POST', '/master-items', fields);
  assert.deepEqual([item.owner, item.module_type], ['comun', 'base']);
  const edited = await api('PUT', `/master-items/${item.id}`, { ...fields, module_value: 'car', notes: 'En la guantera', qty_every_days: '2', qty_extra: '', qty_max: '4' });
  assert.deepEqual([edited.item.qty_every_days, edited.item.qty_extra, edited.item.qty_max], [2, 0, 4]);
  assert.deepEqual([edited.item.module_type, edited.item.notes], ['transport', 'En la guantera']);
  assert.equal((await api('DELETE', `/master-items/${item.id}`)).status, 204);
  assert.ok(!(await api('GET', '/master-items')).items.some((i) => i.id === item.id));
  assert.equal((await api('PUT', `/master-items/${item.id}`, fields)).status, 404);
});

test('rechaza entradas no válidas', async () => {
  const cases = [
    ['POST', '/trips', { ...trip, destination: ' ' }],
    ['POST', '/trips', { ...trip, start_date: '2027-02-31' }],
    ['POST', '/trips', { ...trip, end_date: '2027-01-01' }],
    ['POST', '/trips', { ...trip, season: 'spring' }],
    ['POST', '/trips', []],
    ['POST', '/master-items', { name: 'x', category: 'y', owner: 'abuela', module_value: 'all' }],
    ['POST', '/master-items', { name: 'x', category: 'y', module_value: 'all', qty_every_days: 0 }],
    ['PATCH', '/trips/1', {}],
    ['PATCH', '/trip-items/1', {}],
    ['PATCH', '/trip-items/abc', { is_checked: false }],
  ];
  for (const [method, path, body] of cases) {
    const res = await api(method, path, body);
    assert.equal(res.status, 400, `${method} ${path} ${JSON.stringify(body)}`);
    assert.ok(res.error);
  }
  assert.equal((await api('PATCH', '/trip-items/99999', { is_checked: false })).status, 404);
  assert.equal((await api('POST', '/trips', trip, { 'Sec-Fetch-Site': 'cross-site' })).status, 403);
  assert.equal((await api('GET', '/trips/active')).trip, null);
});
