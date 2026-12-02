import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../../services/api';
import { getClimate, getConditions, getSummary } from './sources';

const POLL_MS = 2500;
const MAX_POLLS = 48; // about two minutes for a cold start

/**
 * Attention series from the DigiCloset backend, which stores Wikimedia data
 * so browsers never hit Wikimedia's rate limits. Series the server is still
 * fetching come back as `pending`; this polls until they arrive.
 * Returns { data: { [edition]: { [slug]: series } }, loading, error, pending }.
 */
function useServerSeries(slugs, editions) {
  const [state, setState] = useState({ data: {}, loading: true, error: null, pending: 0 });
  const key = `${slugs.join(',')}|${editions.join(',')}`;

  useEffect(() => {
    if (!slugs.length) { setState({ data: {}, loading: false, error: null, pending: 0 }); return undefined; }
    let cancelled = false;
    let timer = null;
    let polls = 0;
    setState((s) => ({ ...s, loading: true, error: null }));

    const load = () => api.get('/trends/attention', { params: { slugs: slugs.join(','), editions: editions.join(',') } })
      .then(({ data }) => {
        if (cancelled) return;
        const pending = data.pending?.length || 0;
        setState({ data: data.series || {}, loading: pending > 0, error: null, pending });
        polls += 1;
        if (pending && polls < MAX_POLLS) timer = setTimeout(load, POLL_MS);
        else if (pending) setState((st) => ({ ...st, loading: false, error: 'Some trend data is still being collected. Refresh the page in a few minutes.' }));
      })
      .catch((err) => {
        if (cancelled) return;
        setState((st) => ({ ...st, loading: false, error: getErrorMessage(err, 'Trend data is unavailable right now.') }));
      });
    load();
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return state;
}

/** Attention series for several trends in one edition: { data: { [slug]: series }, loading, error }. */
export function useAttention(trends, edition = 'en') {
  const s = useServerSeries(trends.map((t) => t.slug), [edition]);
  return { data: s.data[edition] || {}, loading: s.loading, error: s.error, pending: s.pending };
}

/** One trend across several editions: { data: { [edition]: series }, loading }. */
export function useEditions(trend, editions) {
  const s = useServerSeries(trend ? [trend.slug] : [], editions);
  const data = Object.fromEntries(editions.filter((ed) => s.data[ed]?.[trend?.slug]).map((ed) => [ed, s.data[ed][trend.slug]]));
  return { data, loading: s.loading, error: s.error };
}

function useAsync(fn, deps) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    let cancelled = false;
    setState({ data: null, loading: true, error: null });
    fn()
      .then((data) => { if (!cancelled) setState({ data, loading: false, error: null }); })
      .catch((err) => { if (!cancelled) setState({ data: null, loading: false, error: err.message || 'Unavailable' }); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

export const useSummary = (title) => useAsync(() => (title ? getSummary(title) : Promise.resolve(null)), [title]);
export const useConditions = (place) => useAsync(() => getConditions(place), [place?.lat, place?.lon]);
export const useClimate = (place) => useAsync(() => getClimate(place), [place?.lat, place?.lon]);

/** A value persisted in localStorage (used for the chosen tips location). */
export function useStoredState(key, initial) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  }, [key, value]);
  return [value, setValue];
}
