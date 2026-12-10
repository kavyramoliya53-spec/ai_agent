import { useCallback, useEffect, useState } from 'react';

export function useFetch(loader) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const reload = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      setState({ data: await loader(), error: '', loading: false });
    } catch (error) {
      setState({ data: null, error: error.message, loading: false });
    }
  }, [loader]);
  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
}
