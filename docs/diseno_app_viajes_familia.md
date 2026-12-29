# Especificación de Diseño: App Familiar de Listas de Viaje

Documento de arquitectura y requisitos funcionales para implementar una aplicación web progresiva (PWA) de gestión de equipaje familiar (Papá, Mamá y niña de 4 años), alojada en el ecosistema de **Cloudflare** y pensada para ser construida con **Claude**.

---

## 1. Visión General y Objetivos

El objetivo es sustituir las listas estáticas por un sistema **modular, sincronizado y evolutivo** entre Papá y Mamá:
* **Sincronización compartida:** Ambos acceden al mismo viaje activo desde sus móviles y ven en tiempo real (o al recargar) qué ha metido ya el otro en la maleta.
* **Generación dinámica:** Al iniciar un viaje, la app construye la lista exacta combinando módulos y aplicando reglas de recorte según el transporte.
* **Mejora continua:** Un histórico de viajes permite anotar qué faltó o qué sobró en cada escapada para refinar la plantilla maestra.

---

## 2. Arquitectura Técnica (Cloudflare Stack)

Para mantener el coste en **$0 (Free Tier)** y simplificar el despliegue con Claude:

* **Frontend:** React + Vite + Tailwind CSS (Mobile-First, diseño tipo app nativa / PWA instalable en iOS y Android).
* **Alojamiento y Backend:** **Cloudflare Pages** con **Pages Functions** (API REST en `/api/*`).
* **Base de Datos:** **Cloudflare D1** (SQLite serverless). Ideal para guardar las plantillas maestras, los viajes y el histórico con consultas simples.
* **Autenticación (Papá y Mamá):**
  * Opción recomendada (simple y segura): **Cloudflare Access (Zero Trust)** restringido a los 2 emails (Papá y Mamá), o bien un **PIN familiar compartido** guardado en `localStorage` + validado por header en la API (suficiente para datos no sensibles).
  * Selector de perfil rápido en la UI ("Soy Papá" / "Soy Mamá") para registrar quién marcó cada ítem.

---

## 3. Modelo de Datos (Cloudflare D1 / SQLite)

```sql
-- 1. Plantilla maestra de ítems (editable para ir refinando las listas)
CREATE TABLE master_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,           -- Ej: 'Documentación', 'Botiquín', 'Ropa Niña', 'Cocina'
    module_type TEXT NOT NULL,        -- 'base', 'season', 'accommodation', 'transport'
    module_value TEXT NOT NULL,       -- 'all', 'winter', 'summer', 'hotel', 'apartment', 'car', 'plane'
    is_liquid BOOLEAN DEFAULT 0,      -- Para aplicar regla de recorte en avión sin facturar
    default_owner TEXT DEFAULT 'Ambos'-- 'Papá', 'Mamá', 'Niña', 'Ambos'
);

-- 2. Registro de viajes (activo e histórico)
CREATE TABLE trips (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    destination TEXT NOT NULL,
    start_date TEXT NOT NULL,         -- YYYY-MM-DD
    end_date TEXT NOT NULL,           -- YYYY-MM-DD
    season TEXT NOT NULL,             -- 'winter' | 'summer'
    accommodation TEXT NOT NULL,      -- 'hotel' | 'apartment'
    transport TEXT NOT NULL,          -- 'car' | 'plane'
    checked_luggage BOOLEAN DEFAULT 0,-- Solo relevante si transport = 'plane'
    status TEXT NOT NULL,             -- 'active' | 'completed'
    retrospective_notes TEXT,         -- Qué faltó / qué sobró para futuros viajes
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 3. Checklist específico de cada viaje (snapshot generado al iniciar)
CREATE TABLE trip_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    trip_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    owner TEXT DEFAULT 'Ambos',
    is_checked BOOLEAN DEFAULT 0,
    checked_by TEXT,                  -- 'Papá' | 'Mamá'
    added_manually BOOLEAN DEFAULT 0, -- Si se añadió sobre la marcha en este viaje
    FOREIGN KEY (trip_id) REFERENCES trips(id) ON DELETE CASCADE
);
```

---

## 4. Lógica de Módulos y Reglas de Generación

Al crear un viaje, el backend consulta `master_items` y genera `trip_items` siguiendo estas reglas:

1. **Módulo 0 (Base Común):** Se incluyen siempre todos los ítems con `module_type = 'base'`.
2. **Módulo 1 (Temporada):** Se añaden los ítems de `winter` o `summer`.
3. **Módulo 2 (Alojamiento):** Se añaden los ítems de `hotel` o `apartment`.
4. **Módulo 3 (Transporte):** Se añaden los ítems de `car` o `plane`.
5. **Reglas automáticas de recorte (Filtro Inteligente):**
   * **Si `transport = 'plane'` y `checked_luggage = false`:**
     * Excluir automáticamente los ítems de `apartment` marcados como `is_liquid = 1` (gel, lavavajillas, detergente) y mostrar un aviso: *"Líquidos de apartamento omitidos para comprar en destino"*.
     * Añadir recordatorio automático en categoría Documentación/Logística: *"Revisar líquidos < 100ml en bolsa 1L"*.
   * **Si `transport = 'plane'` y `season = 'winter'`:**
     * Añadir aviso: *"Llevar abrigos y calzado grueso puestos en el embarque"*.

---

## 5. Flujos Principales y Pantallas (UI/UX)

### A. Pantalla Principal: Viaje Activo
* **Cabecera:** Destino, fechas, etiquetas de los módulos activos (ej. `Invierno` · `Apartamento` · `Coche`) y barra de progreso global (`24 / 45 ítems`).
* **Cuenta atrás y ruta:** Días que faltan (*"días para la aventura"*) y una línea de casa al destino con un avión o un coche que avanza, y los kilómetros: en avión en línea recta y en coche por carretera (servidor de rutas de OpenStreetMap).
* **Casa:** Una para toda la familia (`home`); basta con la ciudad. En el viaje sale como un icono, sin su nombre; se cambia en Ajustes.
* **De mano y facturada:** En avión facturando, cada maleta se separa en dos. Por defecto van de mano documentos, botiquín, electrónica y lo de las secciones "Mano"; se cambia con un toque en el viaje o, para todos, en la plantilla (`bag`).
* **Itinerario:** Segunda pestaña del viaje, con la ida, los alojamientos (`stays`), las noches sin cubrir y la vuelta. No influye en la maleta. Si cambian las fechas del viaje, los alojamientos que quedan fuera se marcan, no se borran.
* **Secciones:** Los ítems se agrupan por responsable (con su maleta, que se llena) y categoría. Al tocar una sección se abre su lista. Las listas se pliegan por su título en todas las pantallas, y cada móvil recuerda cómo las dejó.
* **Checklist interactivo:** Tocar un ítem lo marca/desmarca al instante (optimistic UI) indicando quién lo marcó. Lo marcado baja a *"En la maleta"*.
* **Botón `+`:** Añade algo puntual a este viaje, con cantidad y la opción *"Guardar en la plantilla"*.
* **Menú `···`:**
  * **`Ocultar completados`**.
  * **`Cambiar fechas o datos`**: Rehace la lista y las cantidades. Lo ya marcado y lo añadido a mano se queda.
  * **`Desmarcar todo`**: Mantiene el destino y la lista, pero pone todos los checks a `0`.
  * **`Finalizar y archivar`**: Pide una nota rápida de retrospectiva (*"¿Qué faltó o sobró?"*) y pasa el viaje a Pasados.
  * **`Borrar viaje`**: Lo elimina con su lista, tras confirmar.

### B. Modal / Formulario: "Iniciar Viaje"
Al pulsar **Iniciar viaje**, solicita:
1. **Destino** (texto libre, ej. *"Asturias"*, con sugerencias). Al elegir un sitio aparece su foto de Wikimedia Commons, que se puede cambiar; se guarda una copia en D1 (`trip_photos`) con su autor y licencia.
2. **Fechas** (fecha inicio y fecha fin).
3. **Temporada:** Selector visual (`Invierno` / `Verano`).
4. **Alojamiento:** Selector visual (`Hotel` / `Apartamento`).
5. **Transporte:** Selector visual (`Coche` / `Avión`).
   * *Condicional:* Si elige `Avión`, aparece un switch: *"¿Facturamos maleta?"*.
6. Botón **"Generar lista de viaje"**.

### C. Pantalla: Viajes
* Viajes en curso, futuros y pasados, con destino, fechas y módulos usados. El botón `+` inicia uno nuevo.
* Al abrir un viaje pasado se puede ver:
  * Qué ítems se añadieron manualmente en ese viaje (señal de que quizá deban pasar a la plantilla maestra).
  * Las **notas de retrospectiva** (editable en cualquier momento).
  * Botón **"Promover a plantilla maestra"** junto a ítems añadidos manualmente.

### D. Pantalla: Editor de Plantillas Maestras
* Permite a Papá y Mamá añadir, editar o borrar ítems de los 4 módulos (Base, Invierno/Verano, Hotel/Apartamento, Coche/Avión) para que cada viaje futuro sea más preciso.

### E. Pantalla: Ajustes
* **Aspecto:** `Claro`, `Oscuro` o `Sistema`, solo en ese móvil.
* **Quién usa este móvil:** Papá o Mamá.
* **Familia y maletas:** Una maleta por persona (`members`), con nombre y color; se pueden añadir personas, copiando si se quiere la lista de otra, y quitarlas sin perder su lista. Los nombres propios viven en la BD, no en el código, que es público.
* **Casa:** Ciudad desde la que se cuentan los kilómetros, común a los dos.

---

## 6. Requisitos de Sincronización y Uso Móvil

* **Sincronización:** Polling ligero cada 10-15 segundos mientras la app está abierta (o botón de refresco / `visibilitychange` al volver a la pestaña) para que si Papá marca algo en el dormitorio, Mamá lo vea en el salón sin recargar manualmente.
* **Diseño Mobile-First:** Botones grandes (mínimo `44px` de alto) para marcar con una mano mientras se hace la maleta.
* **Seed inicial:** Incluir un script `seed.sql` precargado con los 4 módulos definidos (Base Común, Invierno/Verano, Hotel/Apartamento, Coche/Avión) para que la app sea usable desde el minuto uno.

---

## 7. Guía de Prompts para Implementar con Claude

Puedes dividir la construcción con Claude en 3 pasos:
1. **Paso 1 (Base de datos y API):** *"Crea el proyecto con Vite + React + Tailwind y Cloudflare Pages Functions + D1 usando el esquema SQL y las reglas de módulos de este diseño. Incluye el archivo `seed.sql` con todos los ítems iniciales."*
2. **Paso 2 (Frontend Viaje Activo e Inicio/Reinicio):** *"Implementa la pantalla de Viaje Activo, el modal de Iniciar Viaje, el botón de Reiniciar Viaje (con sus dos opciones) y la sincronización entre Papá y Mamá."*
3. **Paso 3 (Histórico y Refinamiento):** *"Añade la pestaña de Histórico de viajes con notas de retrospectiva y el editor de Plantillas Maestras para ir refinando las listas."*