import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '../components/Toast';
import {
  BUDGET, DEFAULT_SELECTED_GROUPS, EMPTY_FILTERS, MAX_SELECTED_ITEMS,
} from '../constants/reverseSearch';
import {
  analyzeImage, getErrorMessage, importImageFromUrl, isCancel, saveProduct, searchProducts,
} from '../services/reverseSearch';
import {
  applyFilters, checkFile, getFacets, pickLook, readDimensions, sortProducts,
} from '../utils/reverseSearch';

const IDLE = { status: 'idle', data: null, error: null };

function defaultSelection(items) {
  const clothes = items.filter((i) => DEFAULT_SELECTED_GROUPS.includes(i.group)).map((i) => i.id);
  return (clothes.length ? clothes : items.slice(0, 1).map((i) => i.id)).slice(0, MAX_SELECTED_ITEMS);
}

/**
 * Reverse Fashion Search, end to end:
 * image (upload / drop / paste / link) → detect pieces → search the ticked
 * pieces → rank by match type → filter and sort → Build Your Look.
 */
export default function useReverseSearch() {
  const { showToast } = useToast();

  // ---- image
  const [image, setImage] = useState(null);
  const [imageError, setImageError] = useState('');
  const [importing, setImporting] = useState(false);
  const imageToken = useRef(0);
  const importAbort = useRef(null);

  // ---- detection
  const [analysis, setAnalysis] = useState(IDLE);
  const analyzeAbort = useRef(null);

  // ---- pieces and products
  const [selectedIds, setSelectedIds] = useState([]);
  const [byItem, setByItem] = useState({});
  const [loadingIds, setLoadingIds] = useState([]);
  const [search, setSearch] = useState({ configured: null, provider: null, error: null });
  const requested = useRef(new Set());
  const searchAborts = useRef(new Set());

  // ---- matches view
  const [matchType, setMatchType] = useState('closest');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sort, setSort] = useState('best');
  const [budget, setBudget] = useState(BUDGET.initial);
  const [overrides, setOverrides] = useState({});
  const [savedIds, setSavedIds] = useState(() => new Set());
  const [savingId, setSavingId] = useState(null);

  const resetResults = useCallback(() => {
    analyzeAbort.current?.abort();
    searchAborts.current.forEach((c) => c.abort());
    searchAborts.current.clear();
    requested.current = new Set();
    setAnalysis(IDLE);
    setSelectedIds([]);
    setByItem({});
    setLoadingIds([]);
    setSearch({ configured: null, provider: null, error: null });
    setFilters(EMPTY_FILTERS);
    setOverrides({});
  }, []);

  const runAnalysis = useCallback(async (file) => {
    analyzeAbort.current?.abort();
    const controller = new AbortController();
    analyzeAbort.current = controller;
    setAnalysis({ status: 'loading', data: null, error: null });
    try {
      const data = await analyzeImage(file, { signal: controller.signal });
      setAnalysis({ status: 'done', data, error: null });
      setSelectedIds(defaultSelection(data.items));
    } catch (err) {
      if (isCancel(err)) return;
      setAnalysis({ status: 'error', data: null, error: getErrorMessage(err, 'The image could not be analysed.') });
    }
  }, []);

  /** Validates a file, shows it and starts detection. */
  const selectFile = useCallback(async (file) => {
    if (!file) return;
    const problem = checkFile(file);
    if (problem) { setImageError(problem); return; }

    const token = ++imageToken.current;
    const url = URL.createObjectURL(file);
    try {
      const { width, height } = await readDimensions(url);
      if (token !== imageToken.current) { URL.revokeObjectURL(url); return; }
      setImageError('');
      resetResults();
      setImage((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return { file, url, name: file.name, size: file.size, width, height };
      });
      runAnalysis(file);
    } catch (err) {
      URL.revokeObjectURL(url);
      if (token === imageToken.current) setImageError(err.message);
    }
  }, [resetResults, runAnalysis]);

  const importFromUrl = useCallback(async (value) => {
    const url = String(value || '').trim();
    if (!/^https?:\/\//i.test(url)) { setImageError('Paste a full image link that starts with http:// or https://.'); return false; }
    importAbort.current?.abort();
    const controller = new AbortController();
    importAbort.current = controller;
    setImporting(true);
    setImageError('');
    try {
      const file = await importImageFromUrl(url, { signal: controller.signal });
      await selectFile(file);
      return true;
    } catch (err) {
      if (!isCancel(err)) setImageError(err.message);
      return false;
    } finally {
      if (importAbort.current === controller) setImporting(false);
    }
  }, [selectFile]);

  const removeImage = useCallback(() => {
    imageToken.current += 1;
    importAbort.current?.abort();
    resetResults();
    setImageError('');
    setImage((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
  }, [resetResults]);

  const retryAnalysis = useCallback(() => { if (image) runAnalysis(image.file); }, [image, runAnalysis]);

  // Revoke the last preview on unmount and stop anything in flight.
  const imageRef = useRef(image);
  useEffect(() => { imageRef.current = image; }, [image]);
  useEffect(() => () => {
    if (imageRef.current) URL.revokeObjectURL(imageRef.current.url);
    analyzeAbort.current?.abort();
    importAbort.current?.abort();
    searchAborts.current.forEach((c) => c.abort());
  }, []);

  // ---- product search: fetch ticked pieces that haven't been searched yet.
  const items = useMemo(() => analysis.data?.items || [], [analysis.data]);

  const fetchProducts = useCallback(async (ids) => {
    const toSearch = items.filter((i) => ids.includes(i.id));
    if (!toSearch.length) return;
    toSearch.forEach((i) => requested.current.add(i.id));
    setLoadingIds((prev) => [...new Set([...prev, ...ids])]);
    const controller = new AbortController();
    searchAborts.current.add(controller);
    try {
      const data = await searchProducts(toSearch, { signal: controller.signal });
      setSearch({ configured: data.configured, provider: data.provider, error: null });
      setByItem((prev) => ({ ...prev, ...Object.fromEntries(data.groups.map((g) => [g.itemId, g])) }));
    } catch (err) {
      if (isCancel(err)) return;
      toSearch.forEach((i) => requested.current.delete(i.id));
      setSearch((prev) => ({ ...prev, error: getErrorMessage(err, 'The product search failed.') }));
    } finally {
      searchAborts.current.delete(controller);
      setLoadingIds((prev) => prev.filter((id) => !ids.includes(id)));
    }
  }, [items]);

  useEffect(() => {
    const missing = selectedIds.filter((id) => !requested.current.has(id));
    if (missing.length) fetchProducts(missing);
  }, [selectedIds, fetchProducts]);

  const retrySearch = useCallback(() => {
    setSearch((prev) => ({ ...prev, error: null }));
    fetchProducts(selectedIds.filter((id) => !byItem[id] || byItem[id].error));
  }, [fetchProducts, selectedIds, byItem]);

  /** Searches one piece again, even if it already has results. */
  const retryItem = useCallback((id) => {
    requested.current.delete(id);
    setSearch((prev) => ({ ...prev, error: null }));
    fetchProducts([id]);
  }, [fetchProducts]);

  // ---- selection
  const toggleItem = useCallback((id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_SELECTED_ITEMS) {
        showToast(`You can search for up to ${MAX_SELECTED_ITEMS} pieces at a time.`, 'info');
        return prev;
      }
      return [...prev, id];
    });
  }, [showToast]);

  const setAllSelected = useCallback((on) => {
    if (!on) { setSelectedIds([]); return; }
    if (items.length > MAX_SELECTED_ITEMS) showToast(`The first ${MAX_SELECTED_ITEMS} pieces are selected; that is the most per search.`, 'info');
    setSelectedIds(items.slice(0, MAX_SELECTED_ITEMS).map((i) => i.id));
  }, [items, showToast]);

  // ---- derived matches
  const selectedItems = useMemo(() => items.filter((i) => selectedIds.includes(i.id)), [items, selectedIds]);

  // Similar Finds shows one piece at a time, so categories never mix. The
  // chosen piece falls back to the first ticked one.
  const [activeChoice, setActiveChoice] = useState(null);
  const activeItemId = selectedIds.includes(activeChoice) ? activeChoice : (selectedIds[0] ?? null);
  const showItem = useCallback((id) => { setActiveChoice(id); setFilters(EMPTY_FILTERS); }, []);

  const allProducts = useMemo(() => byItem[activeItemId]?.products || [], [byItem, activeItemId]);

  const facets = useMemo(() => getFacets(allProducts), [allProducts]);
  const visibleProducts = useMemo(
    () => sortProducts(applyFilters(allProducts, filters), sort, matchType),
    [allProducts, filters, sort, matchType],
  );

  const productsByItem = useMemo(
    () => Object.fromEntries(selectedIds.map((id) => [id, byItem[id]?.products || []])),
    [selectedIds, byItem],
  );
  const look = useMemo(
    () => pickLook({ itemIds: selectedIds, productsByItem, matchType, budget, overrides }),
    [selectedIds, productsByItem, matchType, budget, overrides],
  );
  const lookTotal = look.reduce((sum, { product }) => sum + product.price, 0);

  const chooseForLook = useCallback((itemId, productId) => {
    setOverrides((prev) => ({ ...prev, [itemId]: productId }));
  }, []);

  // A new match type re-picks the whole look.
  const changeMatchType = useCallback((type) => { setMatchType(type); setOverrides({}); }, []);

  const save = useCallback(async (product) => {
    setSavingId(product.id);
    try {
      await saveProduct(product);
      setSavedIds((prev) => new Set(prev).add(product.id));
      showToast('Saved to your products.', 'success');
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not save this find.'), 'error');
    } finally {
      setSavingId(null);
    }
  }, [showToast]);

  return {
    // image
    image, imageError, importing, selectFile, importFromUrl, removeImage, clearImageError: () => setImageError(''),
    // detection
    analysis, items, retryAnalysis,
    // selection
    selectedIds, selectedItems, toggleItem, setAllSelected,
    // products
    byItem, loadingIds, search, retrySearch, retryItem, allProducts, visibleProducts, facets,
    activeItemId, showItem,
    // controls
    matchType, changeMatchType, filters, setFilters, sort, setSort,
    // look
    budget, setBudget, look, lookTotal, chooseForLook, productsByItem,
    // saving
    savedIds, savingId, save,
  };
}
