import { MapPin, Pencil } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { plain, searchPlaces } from './photos.js';

// Campo con sugerencias de sitios. onChange(texto, sitio): sitio es null mientras no se elige uno.
// Con picked (ya hay un sitio elegido), no se sugiere nada hasta que se cambia el texto.
// freeText deja usar lo escrito aunque no sea un sitio conocido; si es el nombre exacto de uno, cuenta como elegido al salir.
export default function PlaceField({ label, name, defaultValue = '', picked, freeText, onChange }) {
  const [text, setText] = useState(defaultValue);
  const [places, setPlaces] = useState([]);
  const [open, setOpen] = useState(false);
  const latest = useRef(text);
  latest.current = text;

  useEffect(() => {
    setPlaces([]);
    if (!open || text.trim().length < 2) return;
    const abort = new AbortController();
    const timer = setTimeout(async () => {
      // Sin sugerencias se puede seguir escribiendo a mano.
      const found = await searchPlaces(text, abort.signal).catch(() => []);
      if (abort.signal.aborted) return;
      setPlaces(found.slice(0, 4));
    }, 400);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [text, open]);

  const leave = () => {
    setOpen(false);
    if (!open || !freeText || !text.trim()) return;
    const pickExact = (found) => {
      const exact = found.find((place) => plain(place.name) === plain(text));
      if (exact && latest.current === text) onChange(text, exact);
    };
    // Si se sale antes de que lleguen las sugerencias, se buscan igualmente.
    if (places.length) pickExact(places);
    else searchPlaces(text).then(pickExact, () => {});
  };
  const choose = (name, place) => {
    document.activeElement.blur(); // cierra el teclado
    setText(name);
    setOpen(false);
    onChange(name, place);
  };
  return (
    <div className="space-y-2">
      <input
        name={name}
        aria-label={label}
        placeholder={label}
        required
        maxLength={200}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
          onChange(event.target.value, null);
        }}
        onFocus={() => picked || setOpen(true)}
        onBlur={leave}
        autoComplete="off"
        className="field"
      />
      {places.length > 0 && (
        // Sin preventDefault, el campo perdería el foco y la lista se cerraría antes del toque.
        <ul aria-label="Sitios" className="group-card" onMouseDown={(event) => event.preventDefault()}>
          {places.map((place) => (
            <li key={place.item} className="[--inset:3.25rem]">
              <button type="button" className="row" onClick={() => choose(place.name, place)}>
                <MapPin aria-hidden="true" size={22} className="shrink-0 text-tint" />
                <span className="min-w-0 leading-snug">{place.name}<span className="line-clamp-1 text-sm text-muted">{place.description}</span></span>
              </button>
            </li>
          ))}
          {freeText && (
            <li className="[--inset:3.25rem]">
              <button type="button" className="row" onClick={() => choose(text.trim(), null)}>
                <Pencil aria-hidden="true" size={20} className="mx-px shrink-0 text-tint" />
                <span className="min-w-0 leading-snug wrap-anywhere">Usar "{text.trim()}"<span className="block text-sm text-muted">Sin foto ni kilómetros</span></span>
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
