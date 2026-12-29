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
    -- Cantidad = una cada qty_every_days días + qty_extra, con tope qty_max. Sin qty_every_days, cantidad fija qty_extra (0 = sin cantidad).
    qty_every_days INTEGER CHECK (qty_every_days > 0),
    qty_extra INTEGER NOT NULL DEFAULT 0,
    qty_max INTEGER,
    notes TEXT,
    is_active INTEGER NOT NULL DEFAULT 1,
    member TEXT, -- members.key de las personas añadidas después; NULL = la de owner
    bag TEXT CHECK (bag IN ('hand', 'checked')) -- en avión facturando: de mano o facturada; NULL = según lo que sea
);

-- Ejecutar una sola vez por base de datos: repetirlo duplica los ítems.

-- ============================================================================
-- MÓDULO 0: BASE COMÚN (Va en todos los viajes)
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, qty_every_days, qty_extra, qty_max, notes) VALUES
-- Documentación
('DNIs / Pasaportes (Papá, Mamá y Niña)', 'Documentación', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, 'Revisar fecha de caducidad'),
('Tarjetas sanitarias / Tarjeta Sanitaria Europea', 'Documentación', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, 'TSE obligatoria fuera de España'),
('Carnet de conducir', 'Documentación', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Tarjetas bancarias y algo de efectivo', 'Documentación', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, 'Repartidas entre los dos, por si se pierde una cartera'),
('Reservas y pólizas descargadas offline', 'Documentación', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, 'PDF en el móvil sin depender de cobertura'),
('Seguro de viaje y teléfono de asistencia', 'Documentación', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Copia del libro de familia', 'Documentación', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, 'Útil si la niña viaja con uno solo de los dos'),
('Llaves de casa', 'Documentación', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
-- Botiquín
('Antitérmico infantil (Ibuprofeno / Paracetamol) + jeringuilla', 'Botiquín', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, 'En avión: envase original y a mano en equipaje de mano'),
('Analgésico adultos', 'Botiquín', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Medicación habitual (si aplica)', 'Botiquín', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, 'Para todos los días y 2 más; en avión, en cabina y con receta'),
('Antihistamínico (si lo usáis)', 'Botiquín', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Suero oral en sobres', 'Botiquín', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, 'Para vómitos o diarrea'),
('Termómetro', 'Botiquín', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Tiritas y desinfectante', 'Botiquín', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Gasas y esparadrapo', 'Botiquín', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Crema para golpes y picaduras', 'Botiquín', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Suero fisiológico en monodosis', 'Botiquín', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Pinzas pequeñas', 'Botiquín', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, 'Para astillas y garrapatas'),
-- Higiene
('Cepillos y pasta de dientes (adultos)', 'Higiene', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Hilo dental', 'Higiene', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Crema hidratante', 'Higiene', 'comun', 'base', 'all', 1, 0, NULL, 0, NULL, 'Formato <100 ml si no se factura'),
('Cortauñas pequeño', 'Higiene', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Toallitas húmedas', 'Higiene', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Pañuelos de papel', 'Higiene', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Gel hidroalcohólico', 'Higiene', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, 'Bote pequeño, a mano'),
('Bastoncillos', 'Higiene', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
-- Neceser Papá
('Desodorante', 'Neceser Papá', 'papa', 'base', 'all', 0, 0, NULL, 0, NULL, 'En barra pasa el control sin problema'),
('Maquinilla y recambios', 'Neceser Papá', 'papa', 'base', 'all', 0, 0, NULL, 0, NULL, 'En cabina, solo de cartucho o desechable'),
('Espuma o gel de afeitar', 'Neceser Papá', 'papa', 'base', 'all', 1, 0, NULL, 0, NULL, 'Bote de menos de 100 ml si no facturáis'),
('Peine y producto de pelo', 'Neceser Papá', 'papa', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Colonia', 'Neceser Papá', 'papa', 'base', 'all', 1, 0, NULL, 0, NULL, 'Bote de menos de 100 ml si no facturáis'),
('Gafas graduadas o lentillas y líquido (si usa)', 'Neceser Papá', 'papa', 'base', 'all', 1, 0, NULL, 0, NULL, 'Bote de menos de 100 ml si no facturáis'),
-- Neceser Mamá
('Desodorante', 'Neceser Mamá', 'mama', 'base', 'all', 0, 0, NULL, 0, NULL, 'En barra pasa el control sin problema'),
('Limpiador y crema facial', 'Neceser Mamá', 'mama', 'base', 'all', 1, 0, NULL, 0, NULL, 'Bote de menos de 100 ml si no facturáis'),
('Maquillaje y desmaquillante', 'Neceser Mamá', 'mama', 'base', 'all', 1, 0, NULL, 0, NULL, 'Bote de menos de 100 ml si no facturáis'),
('Cepillo de pelo, gomas y horquillas', 'Neceser Mamá', 'mama', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Mascarilla o acondicionador', 'Neceser Mamá', 'mama', 'base', 'all', 1, 0, NULL, 0, NULL, 'Bote de menos de 100 ml si no facturáis'),
('Productos para la regla', 'Neceser Mamá', 'mama', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Cuchilla o depiladora', 'Neceser Mamá', 'mama', 'base', 'all', 0, 0, NULL, 0, NULL, 'En cabina, solo de cartucho o desechable'),
('Colonia', 'Neceser Mamá', 'mama', 'base', 'all', 1, 0, NULL, 0, NULL, 'Bote de menos de 100 ml si no facturáis'),
('Gafas graduadas o lentillas y líquido (si usa)', 'Neceser Mamá', 'mama', 'base', 'all', 1, 0, NULL, 0, NULL, 'Bote de menos de 100 ml si no facturáis'),
('Secador o plancha (si el alojamiento no tiene)', 'Neceser Mamá', 'mama', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
-- Neceser Niña
('Cepillo y pasta de dientes infantil', 'Neceser Niña', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Gel y champú infantil', 'Neceser Niña', 'nina', 'base', 'all', 1, 0, NULL, 0, NULL, 'Bote de menos de 100 ml si no facturáis'),
('Crema corporal infantil', 'Neceser Niña', 'nina', 'base', 'all', 1, 0, NULL, 0, NULL, 'Bote de menos de 100 ml si no facturáis'),
('Cepillo de pelo, desenredante y gomas', 'Neceser Niña', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Esponja', 'Neceser Niña', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
-- Ropa Papá
('Calzoncillos', 'Ropa Papá', 'papa', 'base', 'all', 0, 0, 1, 1, 8, 'En viajes de más de una semana, contad con lavar'),
('Pares de calcetines', 'Ropa Papá', 'papa', 'base', 'all', 0, 0, 1, 1, 8, 'En viajes de más de una semana, contad con lavar'),
('Pijama', 'Ropa Papá', 'papa', 'base', 'all', 0, 0, 5, 0, 2, NULL),
('Cinturón', 'Ropa Papá', 'papa', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Conjunto arreglado para salir', 'Ropa Papá', 'papa', 'base', 'all', 0, 0, 7, 0, 2, NULL),
('Ropa cómoda para el trayecto', 'Ropa Papá', 'papa', 'base', 'all', 0, 0, NULL, 0, NULL, 'Es la que lleváis puesta'),
-- Ropa Mamá
('Bragas', 'Ropa Mamá', 'mama', 'base', 'all', 0, 0, 1, 1, 8, 'En viajes de más de una semana, contad con lavar'),
('Sujetadores', 'Ropa Mamá', 'mama', 'base', 'all', 0, 0, 3, 1, 4, NULL),
('Pares de calcetines', 'Ropa Mamá', 'mama', 'base', 'all', 0, 0, 1, 1, 8, 'En viajes de más de una semana, contad con lavar'),
('Pijama', 'Ropa Mamá', 'mama', 'base', 'all', 0, 0, 5, 0, 2, NULL),
('Conjunto arreglado para salir', 'Ropa Mamá', 'mama', 'base', 'all', 0, 0, 7, 0, 2, NULL),
('Ropa cómoda para el trayecto', 'Ropa Mamá', 'mama', 'base', 'all', 0, 0, NULL, 0, NULL, 'Es la que lleváis puesta'),
('Bolso pequeño para diario', 'Ropa Mamá', 'mama', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
-- Ropa Niña
('Braguitas', 'Ropa Niña', 'nina', 'base', 'all', 0, 0, 1, 2, 10, 'Van de más por si hay escapes'),
('Pares de calcetines', 'Ropa Niña', 'nina', 'base', 'all', 0, 0, 1, 2, 10, NULL),
('Pijamas (según temporada)', 'Ropa Niña', 'nina', 'base', 'all', 0, 0, 3, 1, 4, NULL),
('Conjunto arreglado para salir', 'Ropa Niña', 'nina', 'base', 'all', 0, 0, 7, 0, 2, NULL),
('Ropa cómoda para el trayecto', 'Ropa Niña', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, 'Es la que lleva puesta'),
-- Kit Niña (Mano)
('Muda completa de emergencia', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, 'Siempre accesible durante el trayecto'),
('Botella de agua reutilizable', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, 'Vacía antes del control de seguridad en avión'),
('Snacks secos para el trayecto', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Objeto de apego para dormir', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, 'Crítico: no olvidar a la vuelta'),
('Entretenimiento compacto (cuaderno, colores, pegatinas)', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Cuentos para dormir', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, 4, 0, 3, NULL),
('Tablet con contenido descargado + auriculares infantiles', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, 'Verificar descargas offline antes de salir'),
('Pulsera o tarjeta con vuestro teléfono', 'Kit Niña (Mano)', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, 'Por si se pierde'),
-- Dormir y paseo Niña
('Luz de noche', 'Dormir y paseo Niña', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Protector de colchón (por si hay escapes)', 'Dormir y paseo Niña', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Silla de paseo ligera (si vais a caminar mucho)', 'Dormir y paseo Niña', 'nina', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
-- Electrónica
('Cargadores de móvil + cable extra', 'Electrónica', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Batería externa (Power Bank)', 'Electrónica', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, 'En avión siempre en equipaje de mano'),
('Enchufe múltiple / ladrón USB', 'Electrónica', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, 'Imprescindible en habitaciones con pocos enchufes'),
('Adaptador de enchufe (si es extranjero)', 'Electrónica', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Auriculares y cargador del reloj', 'Electrónica', 'papa', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Auriculares y cargador del reloj', 'Electrónica', 'mama', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
-- Logística
('Mochila para el día a día', 'Logística', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Botellas de agua reutilizables (adultos)', 'Logística', 'comun', 'base', 'all', 0, 0, NULL, 2, NULL, NULL),
('Bolsas para ropa sucia', 'Logística', 'comun', 'base', 'all', 0, 0, 5, 1, 4, NULL),
('Bolsa plegable de tela', 'Logística', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Bolsas zip de varios tamaños', 'Logística', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL),
('Tapones para los oídos y antifaz', 'Logística', 'comun', 'base', 'all', 0, 0, NULL, 0, NULL, NULL);

-- ============================================================================
-- MÓDULO 1A: TEMPORADA - INVIERNO
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, qty_every_days, qty_extra, qty_max, notes) VALUES
-- Ropa Papá
('Camisetas térmicas', 'Ropa Papá', 'papa', 'season', 'winter', 0, 0, 3, 0, 3, NULL),
('Camisetas de manga larga', 'Ropa Papá', 'papa', 'season', 'winter', 0, 0, 2, 1, 5, NULL),
('Jerséis o forros polares', 'Ropa Papá', 'papa', 'season', 'winter', 0, 0, 4, 1, 3, NULL),
('Pantalones largos', 'Ropa Papá', 'papa', 'season', 'winter', 0, 0, 3, 1, 4, 'Cuenta los que llevas puestos'),
('Abrigo impermeable / cortavientos', 'Ropa Papá', 'papa', 'season', 'winter', 0, 1, NULL, 0, NULL, 'En avión: llevar puesto en el embarque'),
('Calzado cerrado cómodo', 'Ropa Papá', 'papa', 'season', 'winter', 0, 1, NULL, 0, NULL, 'Llevar puesto el más voluminoso en avión'),
('Calzado de repuesto por lluvia', 'Ropa Papá', 'papa', 'season', 'winter', 0, 0, NULL, 0, NULL, NULL),
('Pares de calcetines gordos', 'Ropa Papá', 'papa', 'season', 'winter', 0, 0, 3, 1, 4, NULL),
('Gorro, guantes y bufanda', 'Ropa Papá', 'papa', 'season', 'winter', 0, 0, NULL, 0, NULL, NULL),
-- Ropa Mamá
('Camisetas térmicas', 'Ropa Mamá', 'mama', 'season', 'winter', 0, 0, 3, 0, 3, NULL),
('Camisetas de manga larga', 'Ropa Mamá', 'mama', 'season', 'winter', 0, 0, 2, 1, 5, NULL),
('Jerséis o forros polares', 'Ropa Mamá', 'mama', 'season', 'winter', 0, 0, 4, 1, 3, NULL),
('Pantalones largos', 'Ropa Mamá', 'mama', 'season', 'winter', 0, 0, 3, 1, 4, 'Cuenta los que llevas puestos'),
('Abrigo impermeable / cortavientos', 'Ropa Mamá', 'mama', 'season', 'winter', 0, 1, NULL, 0, NULL, 'En avión: llevar puesto en el embarque'),
('Calzado cerrado cómodo', 'Ropa Mamá', 'mama', 'season', 'winter', 0, 1, NULL, 0, NULL, 'Llevar puesto el más voluminoso en avión'),
('Calzado de repuesto por lluvia', 'Ropa Mamá', 'mama', 'season', 'winter', 0, 0, NULL, 0, NULL, NULL),
('Pares de calcetines gordos', 'Ropa Mamá', 'mama', 'season', 'winter', 0, 0, 3, 1, 4, NULL),
('Gorro, guantes y bufanda', 'Ropa Mamá', 'mama', 'season', 'winter', 0, 0, NULL, 0, NULL, NULL),
('Medias o leotardos', 'Ropa Mamá', 'mama', 'season', 'winter', 0, 0, 4, 0, 3, NULL),
-- Ropa Niña
('Camisetas térmicas', 'Ropa Niña', 'nina', 'season', 'winter', 0, 0, 3, 1, 4, NULL),
('Camisetas de manga larga', 'Ropa Niña', 'nina', 'season', 'winter', 0, 0, 2, 1, 6, NULL),
('Jerséis o forros polares', 'Ropa Niña', 'nina', 'season', 'winter', 0, 0, 2, 1, 5, NULL),
('Pantalones largos', 'Ropa Niña', 'nina', 'season', 'winter', 0, 0, 2, 1, 6, 'Mejor alguno impermeable'),
('Leotardos', 'Ropa Niña', 'nina', 'season', 'winter', 0, 0, 3, 0, 3, NULL),
('Chaqueta impermeable', 'Ropa Niña', 'nina', 'season', 'winter', 0, 1, NULL, 0, NULL, 'En avión: llevar puesta'),
('Pares de calcetines gordos', 'Ropa Niña', 'nina', 'season', 'winter', 0, 0, 3, 1, 4, NULL),
('Gorro y cuello o bufanda', 'Ropa Niña', 'nina', 'season', 'winter', 0, 0, NULL, 0, NULL, NULL),
('Pares de guantes', 'Ropa Niña', 'nina', 'season', 'winter', 0, 0, NULL, 2, NULL, 'Uno de repuesto: se mojan o se pierden'),
('Calzado resistente al agua', 'Ropa Niña', 'nina', 'season', 'winter', 0, 1, NULL, 0, NULL, NULL),
('Zapatillas de repuesto', 'Ropa Niña', 'nina', 'season', 'winter', 0, 0, NULL, 0, NULL, NULL),
-- Protección y Extras
('Crema labial y crema de manos', 'Protección y Extras', 'comun', 'season', 'winter', 0, 0, NULL, 0, NULL, NULL),
('Crema solar facial (nieve o días de sol)', 'Protección y Extras', 'comun', 'season', 'winter', 1, 0, NULL, 0, NULL, 'Bote de menos de 100 ml si no facturáis'),
('Paraguas plegable o chubasqueros', 'Protección y Extras', 'comun', 'season', 'winter', 0, 0, NULL, 0, NULL, NULL),
('Termo pequeño', 'Protección y Extras', 'comun', 'season', 'winter', 0, 0, NULL, 0, NULL, NULL);

-- ============================================================================
-- MÓDULO 1B: TEMPORADA - VERANO
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, qty_every_days, qty_extra, qty_max, notes) VALUES
-- Ropa Papá
('Camisetas', 'Ropa Papá', 'papa', 'season', 'summer', 0, 0, 1, 1, 8, 'En viajes de más de una semana, contad con lavar'),
('Pantalones cortos', 'Ropa Papá', 'papa', 'season', 'summer', 0, 0, 3, 1, 4, NULL),
('Pantalón largo ligero', 'Ropa Papá', 'papa', 'season', 'summer', 0, 0, 7, 0, 2, NULL),
('Camisas o polos', 'Ropa Papá', 'papa', 'season', 'summer', 0, 0, 4, 0, 3, NULL),
('Bañadores', 'Ropa Papá', 'papa', 'season', 'summer', 0, 0, 5, 1, 3, NULL),
('Prenda fina de manga larga', 'Ropa Papá', 'papa', 'season', 'summer', 0, 0, NULL, 0, NULL, 'Para la noche y el aire acondicionado'),
('Calzado cómodo para caminar', 'Ropa Papá', 'papa', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Chanclas', 'Ropa Papá', 'papa', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Gorra o sombrero', 'Ropa Papá', 'papa', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Gafas de sol', 'Ropa Papá', 'papa', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
-- Ropa Mamá
('Camisetas y tops', 'Ropa Mamá', 'mama', 'season', 'summer', 0, 0, 1, 1, 8, 'En viajes de más de una semana, contad con lavar'),
('Pantalones cortos o faldas', 'Ropa Mamá', 'mama', 'season', 'summer', 0, 0, 3, 1, 4, NULL),
('Pantalón largo ligero', 'Ropa Mamá', 'mama', 'season', 'summer', 0, 0, 7, 0, 2, NULL),
('Vestidos', 'Ropa Mamá', 'mama', 'season', 'summer', 0, 0, 4, 0, 3, NULL),
('Bañadores o bikinis', 'Ropa Mamá', 'mama', 'season', 'summer', 0, 0, 5, 1, 3, NULL),
('Pareo o vestido de playa', 'Ropa Mamá', 'mama', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Prenda fina de manga larga', 'Ropa Mamá', 'mama', 'season', 'summer', 0, 0, NULL, 0, NULL, 'Para la noche y el aire acondicionado'),
('Calzado cómodo para caminar', 'Ropa Mamá', 'mama', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Sandalias', 'Ropa Mamá', 'mama', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Chanclas', 'Ropa Mamá', 'mama', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Gorra o sombrero', 'Ropa Mamá', 'mama', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Gafas de sol', 'Ropa Mamá', 'mama', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
-- Ropa Niña
('Camisetas', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, 1, 2, 10, 'En viajes de más de una semana, contad con lavar'),
('Pantalones cortos o faldas', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, 2, 1, 6, NULL),
('Vestidos', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, 4, 0, 3, NULL),
('Bañadores', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, 4, 1, 3, NULL),
('Camiseta de protección UV', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Chaqueta ligera', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Zapatillas para caminar', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Sandalias', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Escarpines o cangrejeras', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Gorra o sombrero', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Gafas de sol', 'Ropa Niña', 'nina', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
-- Protección y Extras
('Crema solar FPS 50+ (facial y corporal)', 'Protección y Extras', 'comun', 'season', 'summer', 1, 0, NULL, 0, NULL, 'Comprar en destino si vais en avión sin facturar'),
('Aftersun', 'Protección y Extras', 'comun', 'season', 'summer', 1, 0, NULL, 0, NULL, 'Comprar en destino si vais en avión sin facturar'),
('Repelente de mosquitos', 'Protección y Extras', 'comun', 'season', 'summer', 1, 0, NULL, 0, NULL, 'Formato <100 ml o comprar en destino'),
('Toallas de microfibra', 'Protección y Extras', 'comun', 'season', 'summer', 0, 0, NULL, 3, NULL, NULL),
('Bolsa de playa y bolsa para lo mojado', 'Protección y Extras', 'comun', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Manguitos o chaleco de flotación', 'Protección y Extras', 'nina', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL),
('Juguetes de playa', 'Protección y Extras', 'nina', 'season', 'summer', 0, 0, NULL, 0, NULL, NULL);

-- ============================================================================
-- MÓDULO 2A: ALOJAMIENTO - HOTEL
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, qty_every_days, qty_extra, qty_max, notes) VALUES
-- Hotel
('Gel y champú propios', 'Hotel', 'comun', 'accommodation', 'hotel', 1, 0, NULL, 0, NULL, 'Solo si no usáis los del hotel'),
('Detergente a mano en tubo pequeño (manchas urgentes)', 'Hotel', 'comun', 'accommodation', 'hotel', 0, 0, NULL, 0, NULL, 'Suele ser <100 ml, válido en cabina'),
('Zapatillas de estar por casa', 'Hotel', 'papa', 'accommodation', 'hotel', 0, 0, NULL, 0, NULL, NULL),
('Zapatillas de estar por casa', 'Hotel', 'mama', 'accommodation', 'hotel', 0, 0, NULL, 0, NULL, NULL),
('Zapatillas de estar por casa', 'Hotel', 'nina', 'accommodation', 'hotel', 0, 0, NULL, 0, NULL, NULL),
('Vaso y cubiertos infantiles', 'Hotel', 'nina', 'accommodation', 'hotel', 0, 0, NULL, 0, NULL, NULL),
('Cama supletoria o barrera pedida al hotel', 'Hotel', 'nina', 'accommodation', 'hotel', 0, 0, NULL, 0, NULL, 'Llamar antes de salir'),
('Gorros de piscina (si hay piscina o spa)', 'Hotel', 'comun', 'accommodation', 'hotel', 0, 0, NULL, 3, NULL, NULL);

-- ============================================================================
-- MÓDULO 2B: ALOJAMIENTO - APARTAMENTO (Kit primeras 12h)
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, qty_every_days, qty_extra, qty_max, notes) VALUES
-- Apartamento
('Teléfono del anfitrión e instrucciones de entrada', 'Apartamento', 'comun', 'accommodation', 'apartment', 0, 0, NULL, 0, NULL, 'Descargadas, por si no hay cobertura'),
('Toallas y sábanas (si no están incluidas)', 'Apartamento', 'comun', 'accommodation', 'apartment', 0, 0, NULL, 0, NULL, 'Confirmarlo con el anfitrión'),
('Zapatillas de estar por casa', 'Apartamento', 'papa', 'accommodation', 'apartment', 0, 0, NULL, 0, NULL, NULL),
('Zapatillas de estar por casa', 'Apartamento', 'mama', 'accommodation', 'apartment', 0, 0, NULL, 0, NULL, NULL),
('Zapatillas de estar por casa', 'Apartamento', 'nina', 'accommodation', 'apartment', 0, 0, NULL, 0, NULL, NULL),
-- Baño y Limpieza
('Gel y champú propios', 'Baño y Limpieza', 'comun', 'accommodation', 'apartment', 1, 0, NULL, 0, NULL, 'Comprar en destino si avión sin facturar'),
('Jabón de manos', 'Baño y Limpieza', 'comun', 'accommodation', 'apartment', 1, 0, NULL, 0, NULL, 'Comprar en destino si avión sin facturar'),
('Rollos de papel higiénico', 'Baño y Limpieza', 'comun', 'accommodation', 'apartment', 0, 0, NULL, 2, NULL, 'Para la primera noche'),
('Estropajo nuevo y bayeta', 'Baño y Limpieza', 'comun', 'accommodation', 'apartment', 0, 0, NULL, 0, NULL, NULL),
('Pastillas de lavavajillas', 'Baño y Limpieza', 'comun', 'accommodation', 'apartment', 0, 0, 1, 1, 10, 'Sólidas: válidas en cabina si hace falta'),
('Bolsas de basura', 'Baño y Limpieza', 'comun', 'accommodation', 'apartment', 0, 0, 1, 1, 10, NULL),
('Cápsulas de detergente (si hay lavadora)', 'Baño y Limpieza', 'comun', 'accommodation', 'apartment', 0, 0, 3, 0, 6, NULL),
-- Cocina y Comida
('Kit desayuno primer día (si llegáis tarde)', 'Cocina y Comida', 'comun', 'accommodation', 'apartment', 1, 0, NULL, 0, NULL, 'Solo coche; en avión comprar al llegar'),
('Aceite, sal, café y azúcar', 'Cocina y Comida', 'comun', 'accommodation', 'apartment', 1, 0, NULL, 0, NULL, 'En avión comprar al llegar'),
('Tuppers pequeños para excursiones', 'Cocina y Comida', 'comun', 'accommodation', 'apartment', 0, 0, NULL, 0, NULL, NULL),
('Paño de cocina', 'Cocina y Comida', 'comun', 'accommodation', 'apartment', 0, 0, NULL, 0, NULL, NULL),
('Rollo de papel de cocina', 'Cocina y Comida', 'comun', 'accommodation', 'apartment', 0, 0, NULL, 0, NULL, 'Solo si vais en coche'),
('Vaso y cubiertos infantiles', 'Cocina y Comida', 'nina', 'accommodation', 'apartment', 0, 0, NULL, 0, NULL, NULL),
-- Logística
('Pinzas pequeñas / cuerda fina para tender', 'Logística', 'comun', 'accommodation', 'apartment', 0, 0, NULL, 0, NULL, NULL);

-- ============================================================================
-- MÓDULO 3A: TRANSPORTE - COCHE
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, qty_every_days, qty_extra, qty_max, notes) VALUES
-- Documentación
('Papeles del coche + teléfono asistencia en carretera', 'Documentación', 'comun', 'transport', 'car', 0, 0, NULL, 0, NULL, NULL),
('Tarjeta o dispositivo de peajes y app de aparcamiento', 'Documentación', 'comun', 'transport', 'car', 0, 0, NULL, 0, NULL, NULL),
-- Coche
('Silla SRI instalada y revisada', 'Coche', 'nina', 'transport', 'car', 0, 0, NULL, 0, NULL, NULL),
('Parasol de ventanilla + manta ligera', 'Coche', 'nina', 'transport', 'car', 0, 0, NULL, 0, NULL, NULL),
('Bolsas para mareos a mano en habitáculo', 'Coche', 'nina', 'transport', 'car', 0, 0, NULL, 0, NULL, NULL),
('Música y cuentos descargados', 'Coche', 'nina', 'transport', 'car', 0, 0, NULL, 0, NULL, NULL),
('Baliza V16 conectada y chalecos reflectantes', 'Coche', 'comun', 'transport', 'car', 0, 0, NULL, 0, NULL, 'Obligatorios en España'),
('Rueda de repuesto o kit antipinchazos', 'Coche', 'comun', 'transport', 'car', 0, 0, NULL, 0, NULL, NULL),
('Presión de ruedas, aceite y limpiaparabrisas revisados', 'Coche', 'comun', 'transport', 'car', 0, 0, NULL, 0, NULL, NULL),
('Soporte y cargador de móvil para el coche', 'Coche', 'comun', 'transport', 'car', 0, 0, NULL, 0, NULL, NULL),
('Nevera portátil pequeña (agua fría y fruta)', 'Coche', 'comun', 'transport', 'car', 0, 0, NULL, 0, NULL, NULL),
('Toallitas húmedas y papel de cocina en guantera', 'Coche', 'comun', 'transport', 'car', 0, 0, NULL, 0, NULL, NULL),
('Bolsa para la basura del trayecto', 'Coche', 'comun', 'transport', 'car', 0, 0, NULL, 0, NULL, NULL),
('Cadenas y rasqueta (si vais a la nieve)', 'Coche', 'comun', 'transport', 'car', 0, 0, NULL, 0, NULL, NULL);

-- ============================================================================
-- MÓDULO 3B: TRANSPORTE - AVIÓN
-- ============================================================================
INSERT INTO master_items (name, category, owner, module_type, module_value, is_liquid_over_100ml, wear_on_plane, qty_every_days, qty_extra, qty_max, notes) VALUES
-- Documentación
('Tarjetas de embarque descargadas offline', 'Documentación', 'comun', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Asientos juntos confirmados', 'Documentación', 'comun', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Medidas y peso del equipaje según la aerolínea', 'Documentación', 'comun', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Traslado o aparcamiento del aeropuerto reservado', 'Documentación', 'comun', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
-- Mano Papá
('Muda completa en el equipaje de mano', 'Mano Papá', 'papa', 'transport', 'plane', 0, 0, NULL, 0, NULL, 'Por si se pierde o se retrasa la maleta'),
('Chaqueta fina o pañuelo grande para la cabina', 'Mano Papá', 'papa', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Cojín de viaje', 'Mano Papá', 'papa', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Libro o lector electrónico', 'Mano Papá', 'papa', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Medias de compresión (vuelos de más de 4 horas)', 'Mano Papá', 'papa', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Botella vacía para rellenar tras el control', 'Mano Papá', 'papa', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Bolsillos y líquidos preparados para el control', 'Mano Papá', 'papa', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
-- Mano Mamá
('Muda completa en el equipaje de mano', 'Mano Mamá', 'mama', 'transport', 'plane', 0, 0, NULL, 0, NULL, 'Por si se pierde o se retrasa la maleta'),
('Chaqueta fina o pañuelo grande para la cabina', 'Mano Mamá', 'mama', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Cojín de viaje', 'Mano Mamá', 'mama', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Libro o lector electrónico', 'Mano Mamá', 'mama', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Medias de compresión (vuelos de más de 4 horas)', 'Mano Mamá', 'mama', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Botella vacía para rellenar tras el control', 'Mano Mamá', 'mama', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Bolsillos y líquidos preparados para el control', 'Mano Mamá', 'mama', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
-- Mano Niña
('Snacks masticables para despegue/aterrizaje (oídos)', 'Mano Niña', 'nina', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Chaqueta y calcetines para la cabina', 'Mano Niña', 'nina', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Cojín o manta pequeña', 'Mano Niña', 'nina', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Juguete sorpresa para el vuelo', 'Mano Niña', 'nina', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Silla de coche o elevador para el destino', 'Mano Niña', 'nina', 'transport', 'plane', 0, 0, NULL, 0, NULL, 'Preguntar en el taxi o el alquiler antes de llevarla'),
-- Equipaje
('Bolsas transparentes de 1 L para líquidos (<100 ml)', 'Equipaje', 'comun', 'transport', 'plane', 0, 0, NULL, 3, NULL, 'Una por persona; obligatorias si no facturáis'),
('Toallitas y pañuelos a mano', 'Equipaje', 'comun', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Bolígrafo', 'Equipaje', 'comun', 'transport', 'plane', 0, 0, NULL, 0, NULL, 'Para formularios'),
('Etiquetas identificativas en todas las maletas', 'Equipaje', 'comun', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('AirTags / localizadores dentro de maletas', 'Equipaje', 'comun', 'transport', 'plane', 0, 0, NULL, 0, NULL, 'Especialmente si facturáis'),
('Candados TSA (si facturáis)', 'Equipaje', 'comun', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL),
('Báscula de equipaje', 'Equipaje', 'comun', 'transport', 'plane', 0, 0, NULL, 0, NULL, NULL);
