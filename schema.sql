-- Esquema D1 (SQLite). Re-ejecutable: no borra datos.

-- 1. Plantilla maestra. Contrato fijado por seed.sql: no renombrar nada.
CREATE TABLE IF NOT EXISTS master_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    owner TEXT NOT NULL DEFAULT 'comun' CHECK (owner IN ('comun', 'papa', 'mama', 'nina')),
    module_type TEXT NOT NULL CHECK (module_type IN ('base', 'season', 'accommodation', 'transport')),
    module_value TEXT NOT NULL CHECK (module_value IN ('all', 'winter', 'summer', 'hotel', 'apartment', 'car', 'plane')),
    is_liquid_over_100ml INTEGER NOT NULL DEFAULT 0, -- 1 = se oculta o avisa si avion + sin facturar
    wear_on_plane INTEGER NOT NULL DEFAULT 0,        -- 1 = aviso "llevar puesto" en avion + invierno
    -- Cantidad = una cada qty_every_days días + qty_extra, con tope qty_max. Sin qty_every_days, cantidad fija qty_extra (0 = sin cantidad).
    qty_every_days INTEGER CHECK (qty_every_days > 0),
    qty_extra INTEGER NOT NULL DEFAULT 0,
    qty_max INTEGER,
    notes TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    member TEXT, -- members.key de las personas añadidas después; NULL = la de owner
    bag TEXT CHECK (bag IN ('hand', 'checked')) -- en avión facturando: de mano o facturada; NULL = según lo que sea
);

-- 2. Viajes. 'active' = sin archivar; si es futuro o está en curso lo dicen las fechas.
CREATE TABLE IF NOT EXISTS trips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    destination TEXT NOT NULL,
    start_date TEXT NOT NULL, -- YYYY-MM-DD
    end_date TEXT NOT NULL,   -- YYYY-MM-DD
    season TEXT NOT NULL CHECK (season IN ('winter', 'summer')),
    accommodation TEXT NOT NULL CHECK (accommodation IN ('hotel', 'apartment', 'both')),
    transport TEXT NOT NULL CHECK (transport IN ('car', 'plane')),
    checked_luggage INTEGER NOT NULL DEFAULT 0 CHECK (checked_luggage IN (0, 1)), -- solo relevante en avión
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
    retrospective_notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CHECK (end_date >= start_date)
);

-- Las primeras BD solo admitían un viaje activo; ahora se pueden planear varios.
DROP INDEX IF EXISTS idx_trips_single_active;

-- 3. Checklist de cada viaje: copia de master_items, para que editar la plantilla no altere viajes ya creados.
CREATE TABLE IF NOT EXISTS trip_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id INTEGER NOT NULL REFERENCES trips (id) ON DELETE CASCADE,
    master_item_id INTEGER REFERENCES master_items (id) ON DELETE SET NULL, -- NULL = no está en la plantilla
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    owner TEXT NOT NULL DEFAULT 'comun' CHECK (owner IN ('comun', 'papa', 'mama', 'nina')),
    is_liquid_over_100ml INTEGER NOT NULL DEFAULT 0,
    wear_on_plane INTEGER NOT NULL DEFAULT 0,
    quantity INTEGER, -- calculada con los días del viaje; NULL = sin cantidad
    notes TEXT,
    is_checked INTEGER NOT NULL DEFAULT 0 CHECK (is_checked IN (0, 1)),
    checked_by TEXT CHECK (checked_by IN ('papa', 'mama')),
    added_manually INTEGER NOT NULL DEFAULT 0 CHECK (added_manually IN (0, 1)),
    member TEXT, -- members.key de las personas añadidas después; NULL = la de owner
    bag TEXT CHECK (bag IN ('hand', 'checked')) -- en avión facturando: de mano o facturada; NULL = según lo que sea
);

CREATE INDEX IF NOT EXISTS idx_trip_items_trip ON trip_items (trip_id);

-- 4. Foto del destino (JPEG de 1280 px de ancho). Aparte de trips para no cargarla con cada consulta.
CREATE TABLE IF NOT EXISTS trip_photos (
    trip_id INTEGER PRIMARY KEY REFERENCES trips (id) ON DELETE CASCADE,
    image BLOB NOT NULL,
    credit TEXT NOT NULL,     -- autor y licencia, tal y como se muestran
    source_url TEXT NOT NULL, -- página de la foto en Wikimedia Commons
    updated_at INTEGER NOT NULL -- en ms; va en la URL de la foto para que el móvil pueda guardarla
);

-- 5. Dónde está el destino, si se eligió de las sugerencias. Sirve para contar los kilómetros.
CREATE TABLE IF NOT EXISTS trip_places (
    trip_id INTEGER PRIMARY KEY REFERENCES trips (id) ON DELETE CASCADE,
    lat REAL NOT NULL,
    lon REAL NOT NULL
);

-- 6. Casa de la familia: una sola, y basta con la ciudad.
CREATE TABLE IF NOT EXISTS home (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL,
    lat REAL NOT NULL,
    lon REAL NOT NULL
);

-- 7. Alojamientos del itinerario, con los días de entrada y de salida. No influyen en la lista de la maleta.
CREATE TABLE IF NOT EXISTS stays (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id INTEGER NOT NULL REFERENCES trips (id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    kind TEXT NOT NULL CHECK (kind IN ('hotel', 'apartment')),
    check_in TEXT NOT NULL,
    check_out TEXT NOT NULL CHECK (check_out > check_in),
    place TEXT,
    address TEXT,
    reference TEXT, -- localizador de la reserva
    phone TEXT,
    notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_stays_trip ON stays (trip_id);

-- 8. Personas de la familia, cada una con su maleta; 'comun' es la de todos. Las claves no cambian aunque cambie el nombre.
-- Los nombres propios viven aquí y no en el código, que es público.
CREATE TABLE IF NOT EXISTS members (
    key TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 100,
    is_active INTEGER NOT NULL DEFAULT 1 -- 0 = quitada: su lista se conserva, pero no sale
);

INSERT OR IGNORE INTO members (key, name, color, position) VALUES
('comun', 'Común', 'blue', 1), ('papa', 'Papá', 'teal', 2), ('mama', 'Mamá', 'purple', 3), ('nina', 'Niña', 'yellow', 4);
