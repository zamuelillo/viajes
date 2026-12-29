import test from 'node:test';
import assert from 'node:assert/strict';
import { searchPlaces, toPhotos } from '../src/photos.js';

const page = (title, info = {}) => ({
  title: `File:${title}.jpg`,
  imageinfo: [{
    width: 4000, height: 2500, mime: 'image/jpeg',
    thumburl: `https://thumb.wikimedia.org/${title}/1280px-${title}.jpg`,
    descriptionurl: `https://commons.wikimedia.org/wiki/File:${title}.jpg`,
    extmetadata: { Artist: { value: 'Ana' }, LicenseShortName: { value: 'CC BY-SA 4.0' } },
    ...info,
  }],
});

test('descarta fotos que no valen de fondo y pone antes las que nombran el sitio', () => {
  const photos = toPhotos([
    page('Cueva'),
    page('Vertical', { width: 2000, height: 3000 }),
    page('Mapa', { mime: 'image/png' }),
    page('Sin licencia', { extmetadata: {} }),
    page('Vista de Cadiz'),
  ], { name: 'Cádiz' }, (html) => html);
  assert.deepEqual(photos.map((p) => p.name), ['Vista de Cadiz', 'Cueva']);
  assert.equal(photos[0].credit, 'Ana, CC BY-SA 4.0');
  assert.match(photos[0].thumb, /\/500px-/);
});

test('reintenta si Wikimedia está ocupada y solo devuelve lugares', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const answers = [
    { error: { code: 'cirrussearch-too-busy-error' } },
    { query: { pages: [
      { index: 2, title: 'Cadillac', pageprops: { wikibase_item: 'Q1' } },
      { index: 1, title: 'Cádiz', pageprops: { wikibase_item: 'Q15682' }, coordinates: [{ lat: 36.5, lon: -6.3 }] },
    ] } },
  ];
  t.mock.method(globalThis, 'fetch', async () => Response.json(answers.shift()));
  const search = searchPlaces('Cádi');
  await new Promise((resolve) => setImmediate(resolve));
  t.mock.timers.tick(2000);
  assert.deepEqual((await search).map((p) => p.name), ['Cádiz']);
});
