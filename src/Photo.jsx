import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { searchPhotos, searchPlaces } from './photos.js';
import { Dialog, TripSign, TripSummary } from './ui.jsx';

export const photoUrl = (trip) => trip.photo_at && `/api/trips/${trip.id}/photo?v=${trip.photo_at}`;

// Cabecera con la foto de fondo: llega hasta el borde de arriba y se funde con la pantalla por debajo del texto.
export function PhotoHeader({ src, className = '', children }) {
  return (
    <header className={`relative flex flex-col justify-end px-1 text-white [text-shadow:0_1px_10px_rgb(0_0_0/0.6)] ${className}`}>
      <div aria-hidden="true" className="absolute top-[calc(-3.25rem-max(0.5rem,env(safe-area-inset-top)))] -bottom-16 left-1/2 -z-10 w-screen -translate-x-1/2 [mask-image:linear-gradient(to_top,transparent,#000_5rem)]">
        <img src={src} alt="" crossOrigin="anonymous" className="size-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-b from-black/30 via-black/10 via-30% to-black/75 to-75%" />
      </div>
      {children}
    </header>
  );
}

// El destino de un viaje: sobre su foto o, si no tiene, en una señal de autopista.
// top va sobre la foto, encima del nombre.
export function TripHeader({ trip, top, children }) {
  if (!trip.photo_at) return <TripSign trip={trip}>{top}{children}</TripSign>;
  return (
    <PhotoHeader src={photoUrl(trip)} className={`mb-16 has-[+.group-card]:mb-5 ${top ? 'pt-2' : 'pt-44'}`}>
      {top}
      <TripSummary trip={trip}>{children}</TripSummary>
    </PhotoHeader>
  );
}

// Foto atenuada en lo alto de una sección, con texto normal encima.
export function Backdrop({ src }) {
  return (
    <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-64 overflow-hidden [mask-image:linear-gradient(#000_50%,transparent)]">
      <img src={src} alt="" crossOrigin="anonymous" className="size-full object-cover" />
      <div className="absolute inset-0 bg-ground/70" />
    </div>
  );
}

export function PhotoCredit({ credit, href }) {
  return (
    <p className="mt-6 px-3 text-xs text-muted">
      Foto: <a href={href} target="_blank" rel="noreferrer" className="underline">{credit}, Wikimedia Commons</a>
    </p>
  );
}

// onPick recibe la foto elegida, o null para quitarla.
export function PhotoPicker({ destination, hasPhoto, onPick, onClose }) {
  const [text, setText] = useState(destination);
  const [search, setSearch] = useState(destination);
  const [found, setFound] = useState(null); // { place, photos }
  const [saving, setSaving] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setFound(null);
    setError(null);
    if (!search.trim()) return;
    const abort = new AbortController();
    (async () => {
      const [place] = await searchPlaces(search, abort.signal);
      setFound({ place, photos: place ? await searchPhotos(place, abort.signal) : [] });
    })().catch((e) => abort.signal.aborted || setError(e.message));
    return () => abort.abort();
  }, [search]);

  const pick = async (photo) => {
    if (saving) return;
    setSaving(photo?.url ?? 'none');
    setError(null);
    try {
      await onPick(photo);
      onClose();
    } catch (e) {
      setError(e.message);
      setSaving(null);
    }
  };

  let status = null;
  if (saving) status = 'Guardando la foto…';
  else if (!search.trim()) status = 'Escribe un sitio para ver sus fotos.';
  else if (!found) status = error ? null : 'Buscando fotos…';
  else if (!found.photos.length) status = `No hay fotos de "${search.trim()}". Prueba con una ciudad o un sitio cercano.`;

  return (
    <Dialog title="Foto del destino" onClose={onClose}>
      <form
        className="relative mb-3"
        onSubmit={(event) => {
          event.preventDefault();
          setSearch(text);
        }}
      >
        <Search aria-hidden="true" size={20} className="absolute top-4 left-4 text-muted" />
        <input type="search" enterKeyHint="search" aria-label="Sitio" placeholder="Ciudad o sitio" value={text} onChange={(e) => setText(e.target.value)} className="field pl-11" />
      </form>
      <p role="status" className={status ? 'mb-3 px-3 text-muted' : 'sr-only'}>{status}</p>
      {error && <p role="alert" className="mb-3 px-3 font-semibold text-danger">{error}</p>}
      <ul className="grid min-h-40 grid-cols-2 content-start gap-2">
        {found?.photos.map((photo) => (
          <li key={photo.url}>
            <button type="button" onClick={() => pick(photo)} aria-label={photo.name} className={`block aspect-4/3 w-full overflow-hidden rounded-2xl bg-fill ${saving && saving !== photo.url ? 'opacity-40' : ''}`}>
              <img src={photo.thumb} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
      {hasPhoto && <button type="button" onClick={() => pick(null)} className="btn mt-4 w-full bg-card text-danger">Quitar la foto</button>}
      <p className="mt-4 px-3 text-xs text-muted">Fotos de Wikimedia Commons, que recibe el nombre del sitio que buscas.</p>
    </Dialog>
  );
}
