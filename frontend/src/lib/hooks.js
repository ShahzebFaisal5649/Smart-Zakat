import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import { useToast } from './session';

export function useLoad(path) {
  const [state, setState] = useState({ path: null, data: null, error: null });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!path) return undefined;
    let live = true;
    api(path)
      .then((data) => live && setState({ path, data, error: null }))
      .catch((error) => live && setState({ path, data: null, error }));
    return () => { live = false; };
  }, [path, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  // Results for an earlier path are never shown under the new one.
  const current = state.path === path;
  return { data: current ? state.data : null, error: current ? state.error : null, reload };
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Runs a form or button action once at a time and reports failures.
export function useAction() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (fn, done) => {
    setBusy(true);
    setError('');
    try {
      const out = await fn();
      if (done) toast(done);
      return out ?? true;
    } catch (e) {
      setError(e.message);
      toast(e.message, 'bad');
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run };
}

