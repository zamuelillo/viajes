import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

export function useLoad(path) {
  const [state, setState] = useState({ data: null, error: null });
  const reload = useCallback(
    () => api('GET', path).then((data) => setState({ data, error: null }), (e) => setState((s) => ({ ...s, error: e.message }))),
    [path],
  );
  useEffect(() => {
    reload();
  }, [reload]);
  return { ...state, reload };
}
