import initSqlJs from 'sql.js/dist/sql-asm.js';
import schema from '../schema.sql?raw';
import seed from '../seed.sql?raw';
import { onRequest as middleware } from '../functions/api/_middleware.js';
import { createD1 } from './d1.js';

const KEY = 'viajes-demo-db';

// Sin almacenamiento (navegación privada, marco restringido) la prueba funciona hasta recargar.
try {
  localStorage.getItem(KEY);
} catch {
  const memory = new Map();
  Object.defineProperty(window, 'localStorage', {
    value: {
      getItem: (key) => memory.get(key) ?? null,
      setItem: (key, value) => memory.set(key, value),
      removeItem: (key) => memory.delete(key),
    },
  });
}

const SQL = await initSqlJs();
const saved = localStorage.getItem(KEY);
const sqlite = new SQL.Database(saved ? Uint8Array.from(atob(saved), (c) => c.charCodeAt(0)) : undefined);
if (!saved) sqlite.exec(schema + seed);
const env = { DB: createD1(sqlite) };

function save() {
  let binary = '';
  for (const byte of sqlite.export()) binary += String.fromCharCode(byte);
  sqlite.run('PRAGMA foreign_keys = ON'); // export() reabre la BD y lo pierde
  try {
    localStorage.setItem(KEY, btoa(binary));
  } catch (error) {
    console.warn('No se han podido guardar los datos de prueba', error);
  }
}

// Mismas rutas por archivo que Pages Functions; las fijas van antes que las de [id].
const routes = Object.entries(import.meta.glob(['../functions/api/**/*.js', '!**/_middleware.js'], { eager: true }))
  .map(([file, handlers]) => {
    const path = file.replace('../functions', '').replace(/(\/index)?\.js$/, '');
    return { handlers, dynamic: path.includes('[id]'), pattern: new RegExp(`^${path.replace('[id]', '(?<id>[^/]+)')}$`) };
  })
  .sort((a, b) => a.dynamic - b.dynamic);

window.fetch = async (path, init) => {
  const request = new Request(new URL(path, 'https://demo.invalid'), init);
  const { pathname } = new URL(request.url);
  const route = routes.find(({ pattern }) => pattern.test(pathname));
  const method = request.method[0] + request.method.slice(1).toLowerCase();
  const response = await middleware({
    request,
    next: () => route.handlers[`onRequest${method}`]({ request, env, params: pathname.match(route.pattern).groups ?? {} }),
  });
  if (request.method !== 'GET') save();
  return response;
};

document.getElementById('reset').onclick = ({ currentTarget: button }) => {
  if (!button.dataset.sure) {
    button.dataset.sure = '1';
    button.textContent = 'Toca otra vez para borrar todo';
    return;
  }
  localStorage.removeItem(KEY);
  localStorage.removeItem('profile');
  location.reload();
};
