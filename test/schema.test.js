import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const read = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const open = (...files) => {
  const db = new DatabaseSync(':memory:');
  files.forEach((file) => db.exec(read(file)));
  return db;
};
const masterDdl = (db) =>
  db.prepare("SELECT sql FROM sqlite_master WHERE name = 'master_items'").get().sql;

test('master_items es idéntica en schema.sql y seed.sql', () => {
  assert.equal(masterDdl(open('schema.sql')), masterDdl(open('seed.sql')));
});

test('un solo viaje activo y borrado en cascada de sus ítems', () => {
  const db = open('schema.sql', 'seed.sql');
  const addTrip = () =>
    db.exec(`INSERT INTO trips (destination, start_date, end_date, season, accommodation, transport)
             VALUES ('Asturias', '2027-01-02', '2027-01-05', 'winter', 'apartment', 'car')`);
  addTrip();
  assert.throws(addTrip, /UNIQUE/);

  db.exec(`INSERT INTO trip_items (trip_id, master_item_id, name, category, owner)
           SELECT 1, id, name, category, owner FROM master_items`);
  db.exec("UPDATE trips SET status = 'completed'");
  addTrip();

  db.exec('DELETE FROM master_items WHERE id = 1');
  const item = db.prepare('SELECT name, master_item_id FROM trip_items WHERE id = 1').get();
  assert.ok(item.name);
  assert.equal(item.master_item_id, null);

  db.exec('DELETE FROM trips WHERE id = 1');
  assert.equal(db.prepare('SELECT count(*) AS n FROM trip_items').get().n, 0);
});
