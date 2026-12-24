-- ============================================================================
-- SEED INICIAL PARA CLOUDFLARE D1 (SQLite) - APP DE VIAJES FAMILIARES
-- Estructura modular: Base + Temporada + Alojamiento + Transporte (con filtros)
-- ============================================================================

-- Nota: Si ya tienes un schema.sql creado, verifica que los nombres de columnas
-- coincidan antes de ejecutar: wrangler d1 execute <DB_NAME> --file=./seed.sql

CREATE TABLE IF NOT EXISTS master_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    owner TEXT NOT NULL DEFAULT 'comun' CHECK (owner IN ('comun', 'papa', 'mama', 'nina')),
    module_type TEXT NOT NULL CHECK (module_type IN ('base', 'season', 'accommodation', 'transport')),
    module_value TEXT NOT NULL CHECK (module_value IN ('all', 'winter', 'summer', 'hotel', 'apartment', 'car', 'plane')),
    is_liquid_over_100ml INTEGER NOT NULL DEFAULT 0, -- 1 = se oculta o avisa si avion + sin facturar
    wear_on_plane INTEGER NOT NULL DEFAULT 0,        -- 1 = aviso "llevar puesto" en avion + invierno
    notes TEXT,
    is_active INTEGER NOT NULL DEFAULT 1
);

-- Limpieza opcional para re-ejecuciones limpias en desarrollo (descomentar si hace falta)
-- DELETE FROM master_items;

-- ============================================================================
-- MÓDULO 0: BASE COMÚN (Va en todos los viajes)
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, notes) VALUES
-- Documentación y dinero
('DNIs / Pasaportes (Papá, Mamá y Niña)', 'Documentación', 'comun', 'base', 'all', 0, 0, 'Revisar fecha de caducidad'),
('Tarjetas sanitarias / Tarjeta Sanitaria Europea', 'Documentación', 'comun', 'base', 'all', 0, 0, 'TSE obligatoria fuera de España'),
('Carnet de conducir', 'Documentación', 'comun', 'base', 'all', 0, 0, NULL),
('Reservas y pólizas descargadas offline', 'Documentación', 'comun', 'base', 'all', 0, 0, 'PDF en el móvil sin depender de cobertura'),

-- Botiquín mínimo
('Antitérmico infantil (Ibuprofeno / Paracetamol) + jeringuilla', 'Botiquín', 'nina', 'base', 'all', 0, 0, 'En avión: envase original y a mano en equipaje de mano'),
('Analgésico adultos', 'Botiquín', 'comun', 'base', 'all', 0, 0, NULL),
('Termómetro', 'Botiquín', 'comun', 'base', 'all', 0, 0, NULL),
('Tiritas y desinfectante', 'Botiquín', 'comun', 'base', 'all', 0, 0, NULL),
('Suero fisiológico en monodosis', 'Botiquín', 'nina', 'base', 'all', 0, 0, NULL),
('Medicación habitual (si aplica)', 'Botiquín', 'comun', 'base', 'all', 0, 0, NULL),

-- Higiene base
('Cepillos y pasta de dientes (adultos)', 'Higiene', 'comun', 'base', 'all', 0, 0, NULL),
('Cepillo y pasta de dientes infantil', 'Higiene', 'nina', 'base', 'all', 0, 0, NULL),
('Cepillo de pelo y gomas', 'Higiene', 'comun', 'base', 'all', 0, 0, NULL),
('Crema hidratante', 'Higiene', 'comun', 'base', 'all', 1, 0, 'Formato <100 ml si no se factura'),
('Cortauñas pequeño', 'Higiene', 'comun', 'base', 'all', 0, 0, NULL),

-- Electrónica
('Cargadores de móvil + cable extra', 'Electrónica', 'comun', 'base', 'all', 0, 0, NULL),
('Batería externa (Power Bank)', 'Electrónica', 'comun', 'base', 'all', 0, 0, 'En avión siempre en equipaje de mano'),
('Adaptador de enchufe (si es extranjero)', 'Electrónica', 'comun', 'base', 'all', 0, 0, NULL),

-- Kit niña 4 años (en mochila de mano)
('1 muda completa de emergencia', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, 'Siempre accesible durante el trayecto'),
('Botella de agua reutilizable', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, 'Vacía antes del control de seguridad en avión'),
('Snacks secos para el trayecto', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, NULL),
('Objeto de apego para dormir', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, 'Crítico: no olvidar a la vuelta'),
('Entretenimiento compacto (cuaderno, colores, pegatinas)', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, NULL),
('Tablet con contenido descargado + auriculares infantiles', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, 'Verificar descargas offline antes de salir'),

-- Logística base
('Bolsas para ropa sucia', 'Logística', 'comun', 'base', 'all', 0, 0, NULL),
('Bolsa plegable de tela', 'Logística', 'comun', 'base', 'all', 0, 0, NULL);

-- ============================================================================
-- MÓDULO 1A: TEMPORADA - INVIERNO
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, notes) VALUES
('Capas base / camisetas térmicas y jerséis (Papá)', 'Ropa Adultos', 'papa', 'season', 'winter', 0, 0, NULL),
('Capas base / camisetas térmicas y jerséis (Mamá)', 'Ropa Adultos', 'mama', 'season', 'winter', 0, 0, NULL),
('Abrigo impermeable / cortavientos (Papá)', 'Ropa Adultos', 'papa', 'season', 'winter', 0, 1, 'En avión: llevar puesto en el embarque'),
('Abrigo impermeable / cortavientos (Mamá)', 'Ropa Adultos', 'mama', 'season', 'winter', 0, 1, 'En avión: llevar puesto en el embarque'),
('Calzado cerrado cómodo + repuesto por lluvia (Adultos)', 'Ropa Adultos', 'comun', 'season', 'winter', 0, 1, 'Llevar puesto el más voluminoso en avión'),
('Gorro, guantes y bufanda (Adultos)', 'Ropa Adultos', 'comun', 'season', 'winter', 0, 0, NULL),

('Chaqueta impermeable niña', 'Ropa Niña', 'nina', 'season', 'winter', 0, 1, 'En avión: llevar puesta'),
('Camisetas térmicas y jerséis niña', 'Ropa Niña', 'nina', 'season', 'winter', 0, 0, NULL),
('Calcetines gordos (extra) niña', 'Ropa Niña', 'nina', 'season', 'winter', 0, 0, NULL),
('Gorro y guantes niña', 'Ropa Niña', 'nina', 'season', 'winter', 0, 0, NULL),
('Calzado resistente al agua + zapatillas de repuesto niña', 'Ropa Niña', 'nina', 'season', 'winter', 0, 1, NULL),

('Crema labial y crema de manos', 'Protección y Extras', 'comun', 'season', 'winter', 0, 0, NULL),
('Paraguas plegable o chubasqueros', 'Protección y Extras', 'comun', 'season', 'winter', 0, 0, NULL);

-- ============================================================================
-- MÓDULO 1B: TEMPORADA - VERANO
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, notes) VALUES
('Ropa ligera y 2 bañadores (Papá)', 'Ropa Adultos', 'papa', 'season', 'summer', 0, 0, NULL),
('Ropa ligera y 2 bañadores (Mamá)', 'Ropa Adultos', 'mama', 'season', 'summer', 0, 0, NULL),
('Chanclas y calzado cómodo para caminar (Adultos)', 'Ropa Adultos', 'comun', 'season', 'summer', 0, 0, NULL),
('Prenda fina de manga larga (noches / aire acondicionado)', 'Ropa Adultos', 'comun', 'season', 'summer', 0, 0, NULL),

('2-3 bañadores / camiseta UV niña', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, NULL),
('Gorra o sombrero niña', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, NULL),
('Escarpines o cangrejeras niña', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, NULL),
('Pijama fino y chaqueta ligera niña', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, NULL),

('Crema solar FPS 50+ (facial y corporal)', 'Protección y Extras', 'comun', 'season', 'summer', 1, 0, 'Comprar en destino si vais en avión sin facturar'),
('Aftersun', 'Protección y Extras', 'comun', 'season', 'summer', 1, 0, 'Comprar en destino si vais en avión sin facturar'),
('Gafas de sol (adultos y niña)', 'Protección y Extras', 'comun', 'season', 'summer', 0, 0, NULL),
('Repelente de mosquitos', 'Protección y Extras', 'comun', 'season', 'summer', 1, 0, 'Formato <100 ml o comprar en destino'),
('Toallas de microfibra', 'Protección y Extras', 'comun', 'season', 'summer', 0, 0, NULL);

-- ============================================================================
-- MÓDULO 2A: ALOJAMIENTO - HOTEL
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, notes) VALUES
('Champú específico (solo si no se usa el del hotel)', 'Baño y Limpieza', 'comun', 'accommodation', 'hotel', 1, 0, 'Bote <100 ml si avión sin facturar'),
('Detergente a mano en tubo pequeño (manchas urgentes)', 'Logística', 'comun', 'accommodation', 'hotel', 0, 0, 'Suele ser <100 ml, válido en cabina'),
('Enchufe múltiple / ladrón USB', 'Logística', 'comun', 'accommodation', 'hotel', 0, 0, 'Imprescindible en habitaciones con pocos enchufes');

-- ============================================================================
-- MÓDULO 2B: ALOJAMIENTO - APARTAMENTO (Kit primeras 12h)
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, notes) VALUES
('Gel y champú propios', 'Baño y Limpieza', 'comun', 'accommodation', 'apartment', 1, 0, 'Comprar en destino si avión sin facturar'),
('1 estropajo nuevo + 1 bayeta', 'Baño y Limpieza', 'comun', 'accommodation', 'apartment', 0, 0, NULL),
('2-3 pastillas de lavavajillas', 'Baño y Limpieza', 'comun', 'accommodation', 'apartment', 0, 0, 'Sólidas: válidas en cabina si hace falta'),
('2 bolsas de basura', 'Baño y Limpieza', 'comun', 'accommodation', 'apartment', 0, 0, NULL),
('Detergente en cápsulas (si hay lavadora)', 'Baño y Limpieza', 'comun', 'accommodation', 'apartment', 0, 0, NULL),
('Kit desayuno primer día (si llegáis tarde)', 'Cocina y Comida', 'comun', 'accommodation', 'apartment', 1, 0, 'Solo coche; en avión comprar al llegar'),
('Tuppers pequeños / bolsas zip para excursiones', 'Cocina y Comida', 'comun', 'accommodation', 'apartment', 0, 0, NULL),
('Pinzas pequeñas / cuerda fina para tender', 'Logística', 'comun', 'accommodation', 'apartment', 0, 0, NULL),
('1 rollo de papel de cocina', 'Logística', 'comun', 'accommodation', 'apartment', 0, 0, 'Solo si vais en coche');

-- ============================================================================
-- MÓDULO 3A: TRANSPORTE - COCHE
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, notes) VALUES
('Silla SRI instalada y revisada', 'Transporte', 'nina', 'transport', 'car', 0, 0, NULL),
('Parasol de ventanilla + manta ligera', 'Transporte', 'nina', 'transport', 'car', 0, 0, NULL),
('Bolsa para mareos a mano en habitáculo', 'Transporte', 'nina', 'transport', 'car', 0, 0, NULL),
('Papeles del coche + teléfono asistencia en carretera', 'Documentación', 'comun', 'transport', 'car', 0, 0, NULL),
('Nevera portátil pequeña (agua fría y fruta)', 'Transporte', 'comun', 'transport', 'car', 0, 0, NULL),
('Toallitas húmedas y papel de cocina en guantera', 'Transporte', 'comun', 'transport', 'car', 0, 0, NULL);

-- ============================================================================
-- MÓDULO 3B: TRANSPORTE - AVIÓN
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, notes) VALUES
('Tarjetas de embarque descargadas offline', 'Documentación', 'comun', 'transport', 'plane', 0, 0, NULL),
('Bolsa transparente 1 L para líquidos (<100 ml)', 'Transporte', 'comun', 'transport', 'plane', 0, 0, 'Obligatorio si no facturáis'),
('Snacks masticables para despegue/aterrizaje (oídos)', 'Transporte', 'nina', 'transport', 'plane', 0, 0, NULL),
('Etiquetas identificativas en todas las maletas', 'Transporte', 'comun', 'transport', 'plane', 0, 0, NULL),
('AirTags / localizadores dentro de maletas', 'Transporte', 'comun', 'transport', 'plane', 0, 0, 'Especialmente si facturáis');
