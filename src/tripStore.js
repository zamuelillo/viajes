// Viaje abierto con marcado optimista. Un sondeo nunca pisa un cambio local que aún se está guardando.
export function createTripStore(api) {
  let state = { data: null, offline: false };
  let server = null; // última respuesta del servidor, para deshacer si falla un guardado
  let path = '/trips/active';
  let pending = 0;
  let latest = 0;
  let queue = Promise.resolve();
  const listeners = new Set();

  const set = (patch) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };

  async function refresh() {
    const request = ++latest;
    try {
      const data = await api('GET', path);
      if (request !== latest || pending) return;
      server = data;
      set({ data, offline: false });
    } catch (error) {
      if (request !== latest) return;
      // 404: el otro móvil ha borrado este viaje.
      set(error.status === 404 ? { data: { trip: null, items: [] }, offline: false } : { offline: true });
    }
  }

  // Sin id, el viaje en curso o el más próximo.
  function open(id) {
    path = `/trips/${id ?? 'active'}`;
    // El mismo viaje, con o sin id en la ruta, no hace falta volver a cargarlo.
    if (!id || String(state.data?.trip?.id) !== String(id)) {
      server = null;
      set({ data: null });
    }
    return refresh();
  }

  // En cola: dos toques seguidos en el mismo ítem llegan al servidor en orden.
  function mutate(method, path, body) {
    pending++;
    const result = queue.then(() => api(method, path, body));
    queue = result
      .catch(() => set({ data: server }))
      .then(() => {
        pending--;
        if (!pending) return refresh();
      });
    return result;
  }

  function toggle(id, checked, profile) {
    const change = { is_checked: Number(checked), checked_by: checked ? profile : null };
    set({
      data: { ...state.data, items: state.data.items.map((i) => (i.id === id ? { ...i, ...change } : i)) },
    });
    return mutate('PATCH', `/trip-items/${id}`, { is_checked: checked, checked_by: change.checked_by });
  }

  return {
    refresh,
    open,
    mutate,
    toggle,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
