import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../../services/api';

/**
 * Live Trends & Tips data from the DigiCloset backend: publisher articles
 * (refreshed every few hours) and the photos that go with trends, places
 * and topics (publisher photos first, licensed Commons photos as fallback).
 */

export const fetchImages = (kind, slug, limit = 6) => api.get('/trends/images', { params: { kind, slug, limit } }).then((r) => r.data);
export const fetchImagesBatch = (kind, slugs, limit = 1) => (slugs.length
  ? api.get('/trends/images/batch', { params: { kind, slugs: slugs.join(','), limit } }).then((r) => r.data.images)
  : Promise.resolve({}));
export const fetchNews = (params) => api.get('/trends/news', { params }).then((r) => r.data);
export const fetchStatus = () => api.get('/trends/status').then((r) => r.data);

function useRemote(fn, key) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  useEffect(() => {
    let cancelled = false;
    setState((s) => ({ data: s.data, loading: true, error: null }));
    fn()
      .then((data) => { if (!cancelled) setState({ data, loading: false, error: null }); })
      .catch((err) => { if (!cancelled) setState({ data: null, loading: false, error: getErrorMessage(err, 'Live data is unavailable right now.') }); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}

/** { images, loading, error, refreshedAt } for one trend, place or topic. */
export function useLiveImages(kind, slug, limit = 6) {
  const s = useRemote(() => (slug ? fetchImages(kind, slug, limit) : Promise.resolve(null)), `${kind}:${slug}:${limit}`);
  return { images: s.data?.images || [], refreshedAt: s.data?.refreshedAt, loading: s.loading, error: s.error };
}

/** { [slug]: images[] } for many trends or places at once. */
export function useLiveImagesBatch(kind, slugs, limit = 1) {
  const s = useRemote(() => fetchImagesBatch(kind, slugs, limit), `${kind}:${slugs.join(',')}:${limit}`);
  return { map: s.data || {}, loading: s.loading, error: s.error };
}

/** Archived publisher articles: { items, next, refreshedAt }. */
export function useNews(params) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v != null && v !== '' && v !== 'all'));
  const s = useRemote(() => fetchNews(clean), JSON.stringify(clean));
  return { items: s.data?.items || [], refreshedAt: s.data?.refreshedAt, loading: s.loading, error: s.error };
}

export const formatRefreshed = (iso) => (iso
  ? `Updated ${new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`
  : 'Not refreshed yet');
