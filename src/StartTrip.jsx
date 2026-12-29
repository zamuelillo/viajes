import { Image } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from './api.js';
import { Backdrop, PhotoCredit, PhotoPicker } from './Photo.jsx';
import { photoForm, searchPhotos } from './photos.js';
import TripForm from './TripForm.jsx';
import { TopBar } from './ui.jsx';

export default function StartTrip({ left, notify }) {
  const [destination, setDestination] = useState('');
  const [place, setPlace] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [picking, setPicking] = useState(false);
  const [message, setMessage] = useState(null);

  // Al elegir un sitio aparece su foto; se puede cambiar.
  useEffect(() => {
    setPhoto(null);
    setMessage(null);
    if (!place) return;
    const abort = new AbortController();
    searchPhotos(place, abort.signal).then(
      ([first]) => (first ? setPhoto(first) : setMessage('No hay fotos de este sitio. Puedes buscar otra con el botón de arriba.')),
      (e) => abort.signal.aborted || setMessage(e.message),
    );
    return () => abort.abort();
  }, [place]);

  return (
    <>
      <TopBar
        left={left}
        right={<button type="button" onClick={() => setPicking(true)} className="glass glass-btn px-4"><Image aria-hidden="true" size={20} />{photo ? 'Cambiar foto' : 'Elegir foto'}</button>}
      />
      {photo && <Backdrop src={photo.url} shade />}
      {photo
        ? <h1 className="title flex min-h-52 items-end pb-4 pl-1 text-5xl text-white [text-shadow:0_1px_14px_rgb(0_0_0/0.8)]">{destination || 'Iniciar viaje'}</h1>
        : (
          <>
            <h1 className="title mb-1 px-1">¿A dónde vais?</h1>
            <p className="mb-5 px-1 text-muted">La lista se prepara sola según los días, el alojamiento y cómo vais.</p>
          </>
        )}
      {message && <p role="status" className="mb-3 px-1 text-[0.9375rem] text-muted">{message}</p>}
      <TripForm
        submitLabel="Generar lista"
        onDestination={(text, chosen) => {
          setDestination(text);
          setPlace(chosen);
        }}
        onSubmit={async (values) => {
          const { trip } = await api('POST', '/trips', values);
          // El viaje ya existe: sin foto también vale.
          if (photo) await photoForm(photo).then((form) => api('PUT', `/trips/${trip.id}/photo`, form)).catch(() => notify('El viaje está creado, pero la foto no se ha guardado. Ponla desde el menú de arriba.'));
          location.replace(`#viaje-${trip.id}`);
        }}
      />
      {photo && <PhotoCredit credit={photo.credit} href={photo.source_url} />}
      {picking && <PhotoPicker destination={destination} hasPhoto={photo !== null} onPick={(chosen) => { setPhoto(chosen); setMessage(null); }} onClose={() => setPicking(false)} />}
    </>
  );
}
