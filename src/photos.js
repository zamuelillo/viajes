// Fotos del destino en Wikimedia Commons. Se piden desde el móvil: Wikimedia limita por IP, y la de Cloudflare es compartida.
const WIDTH = 1280;
const PARAMS = { action: 'query', format: 'json', formatversion: 2, origin: '*' };
// "Imagen de calidad": revisada por la comunidad de Commons.
const QUALITY = 'haswbstatement:P6731=Q63348069';

export const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();

async function query(host, params, signal) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://${host}/w/api.php?${new URLSearchParams({ ...PARAMS, ...params })}`, { signal }).catch((error) => {
      if (error.name === 'AbortError') throw error;
      return null;
    });
    const data = res?.ok ? await res.json() : null;
    // "Demasiado ocupado" llega con código 200 y un campo error.
    if (data && !data.error) return data.query?.pages?.sort((a, b) => a.index - b.index) ?? [];
    if (attempt === 3) throw new Error('No se han podido buscar fotos ahora. Prueba dentro de un rato.');
    await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    signal?.throwIfAborted();
  }
}

// Artículos de Wikipedia con coordenadas: son lugares.
export async function searchPlaces(text, signal) {
  const pages = await query('es.wikipedia.org', {
    generator: 'prefixsearch', gpssearch: text.trim(), gpslimit: 20, redirects: 1,
    prop: 'description|coordinates|pageprops', ppprop: 'wikibase_item', colimit: 'max',
  }, signal);
  return pages
    .filter((page) => page.coordinates && page.pageprops?.wikibase_item)
    .map((page) => ({
      name: page.title,
      description: page.description,
      item: page.pageprops.wikibase_item,
      lat: page.coordinates[0].lat,
      lon: page.coordinates[0].lon,
    }));
}

const asText = (html) => new DOMParser().parseFromString(html, 'text/html').body.textContent.replace(/\s+/g, ' ').trim();

export function toPhotos(pages, place, toText = asText) {
  const photos = pages.flatMap(({ title, imageinfo: [info] }) => {
    const ratio = info.width / info.height;
    if (info.mime !== 'image/jpeg' || info.width <= WIDTH || ratio < 1.2 || ratio > 3) return [];
    const { Artist: artist, LicenseShortName: license } = info.extmetadata ?? {};
    if (!license) return [];
    const author = toText(artist?.value ?? '').slice(0, 150) || 'Autor desconocido';
    return [{
      name: title.replace(/^File:|\.\w+$/g, ''),
      url: info.thumburl,
      thumb: info.thumburl.replace(`/${WIDTH}px-`, '/500px-'),
      credit: `${author}, ${license.value}`,
      source_url: info.descriptionurl,
    }];
  });
  // Primero las que nombran el sitio: suelen ser vistas suyas y no detalles.
  const named = (photo) => plain(photo.name).includes(plain(place.name));
  return [...photos.filter(named), ...photos.filter((photo) => !named(photo))];
}

export async function searchPhotos(place, signal) {
  const search = async (filter) => toPhotos(await query('commons.wikimedia.org', {
    generator: 'search', gsrnamespace: 6, gsrlimit: 30, gsrsearch: `${filter} ${QUALITY}`,
    prop: 'imageinfo', iiprop: 'url|size|mime|extmetadata', iiurlwidth: WIDTH, iiextmetadatafilter: 'Artist|LicenseShortName',
  }, signal), place);
  // De lo más preciso a lo más amplio: etiquetadas con el sitio, hechas cerca y, para regiones grandes, por su nombre.
  const filters = [`haswbstatement:P180=${place.item}`, `nearcoord:25km,${place.lat},${place.lon}`, `"${place.name.replace(/ \(.*|"/g, '')}"`];
  const photos = new Map();
  for (const filter of filters) {
    for (const photo of await search(filter)) if (!photos.has(photo.url)) photos.set(photo.url, photo);
    if (photos.size >= 4) break;
  }
  return [...photos.values()];
}

// Lo que espera PUT /trips/:id/photo
export async function photoForm({ url, credit, source_url }) {
  const res = await fetch(url).catch(() => null);
  if (!res?.ok) throw new Error('No se ha podido descargar la foto. Prueba con otra.');
  const form = new FormData();
  form.set('image', await res.blob());
  form.set('credit', credit);
  form.set('source_url', source_url);
  return form;
}
