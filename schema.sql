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
    is_active INTEGER NOT NULL DEFAULT 1
);

-- 2. Viajes: el activo y el histórico.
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

-- Un solo viaje activo, aunque Papá y Mamá pulsen "Iniciar viaje" a la vez.
CREATE UNIQUE INDEX IF NOT EXISTS idx_trips_single_active ON trips (status) WHERE status = 'active';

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
    added_manually INTEGER NOT NULL DEFAULT 0 CHECK (added_manually IN (0, 1))
);

CREATE INDEX IF NOT EXISTS idx_trip_items_trip ON trip_items (trip_id);
