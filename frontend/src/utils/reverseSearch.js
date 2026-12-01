// Pure helpers for Reverse Fashion Search: file checks, ranking, filters and
// the Build Your Look picks. No React and no network here.

import {
  ACCEPTED_EXTENSIONS, ACCEPTED_TYPES, FILTERS, GOOD_MATCH, MATCH_LEVELS, MAX_FILE_MB, MIN_DIMENSION, PRICE_RANGES,
} from '../constants/reverseSearch';

// ---------------------------------------------------------------- files

export function checkFile(file) {
  if (!file) return 'No file was selected.';
  const ext = file.name?.split('.').pop()?.toLowerCase();
  const typeOk = ACCEPTED_TYPES.includes(file.type) || (!file.type && ACCEPTED_EXTENSIONS.includes(ext));
  if (!typeOk) return 'Please choose a JPG, PNG or WEBP image.';
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `This image is ${formatBytes(file.size)}. The maximum is ${MAX_FILE_MB}MB.`;
  if (file.size === 0) return 'This file is empty.';
  return null;
}

/** Decodes the image to read its size; rejects files that aren't images. */
export function readDimensions(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth < MIN_DIMENSION || img.naturalHeight < MIN_DIMENSION) {
        reject(new Error(`This image is only ${img.naturalWidth}×${img.naturalHeight}px. Use one at least ${MIN_DIMENSION}px on each side.`));
      } else {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      }
    };
    img.onerror = () => reject(new Error('This file could not be read as an image.'));
    img.src = url;
  });
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const matchPercent = (match) => (match == null ? null : Math.round(match * 100));
export const matchLevel = (percent) => (percent == null ? null : MATCH_LEVELS.find((l) => percent >= l.min).label);

/** Only real web addresses become links. */
export const isProductUrl = (value) => {
  try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
};

// ---------------------------------------------------------------- ranking

// A listing without a price sorts after every priced one.
const priceOf = (p) => (Number.isFinite(p.price) ? p.price : Infinity);
const byMatch = (a, b) => (b.match ?? 0) - (a.match ?? 0) || priceOf(a) - priceOf(b);
const byPrice = (a, b) => priceOf(a) - priceOf(b) || (b.match ?? 0) - (a.match ?? 0);
const isGood = (p) => (p.match ?? 0) >= GOOD_MATCH;

// Match and price, balanced: each listing's match minus a share of how
// expensive it is relative to the most expensive one shown.
function smartScore(products) {
  const top = Math.max(1, ...products.map((p) => p.price ?? 0));
  return (p) => (p.match ?? 0) - 0.35 * ((p.price ?? top) / top);
}

/** "Best Match" order for the chosen match type. */
export function rankProducts(products, matchType) {
  const list = [...products];
  if (matchType === 'budget') {
    return [...list.filter(isGood).sort(byPrice), ...list.filter((p) => !isGood(p)).sort(byPrice)];
  }
  if (matchType === 'smart') {
    const score = smartScore(list);
    return list.sort((a, b) => score(b) - score(a));
  }
  return list.sort(byMatch);
}

export function sortProducts(products, sort, matchType) {
  if (sort === 'price-asc') return [...products].sort(byPrice);
  if (sort === 'price-desc') return [...products].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
  if (sort === 'match') return [...products].sort(byMatch);
  return rankProducts(products, matchType);
}

// ---------------------------------------------------------------- filters

const valuesOf = (product, key) => {
  const value = product[key];
  if (Array.isArray(value)) return value;
  return value == null || value === '' ? [] : [value];
};

/** Options per filter, from the products themselves. Empty = not reported. */
export function getFacets(products) {
  const facets = {};
  for (const { id, key } of FILTERS) {
    if (id === 'price') {
      facets.price = PRICE_RANGES
        .map((r) => ({ value: r.id, label: r.label, count: products.filter((p) => p.price >= r.min && p.price <= r.max).length }))
        .filter((o) => o.count > 0);
      continue;
    }
    const counts = new Map();
    products.forEach((p) => valuesOf(p, key).forEach((v) => counts.set(v, (counts.get(v) || 0) + 1)));
    facets[id] = [...counts].map(([value, count]) => ({ value, label: value, count }))
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }
  return facets;
}

export function applyFilters(products, filters) {
  return products.filter((product) => FILTERS.every(({ id, key }) => {
    const chosen = filters[id];
    if (!chosen?.length) return true;
    if (id === 'price') {
      return chosen.some((rangeId) => {
        const r = PRICE_RANGES.find((x) => x.id === rangeId);
        return r && product.price >= r.min && product.price <= r.max;
      });
    }
    const values = valuesOf(product, key);
    return chosen.some((v) => values.includes(v));
  }));
}

export const countActiveFilters = (filters) => Object.values(filters).reduce((n, list) => n + list.length, 0);

// ---------------------------------------------------------------- look

/**
 * One listing per selected piece for Build Your Look.
 * closest: the best match. budget: the cheapest good match.
 * smart: start from the cheapest good match of each piece, then spend what is
 * left of the budget on the upgrades that raise the match the most per rupee.
 * `overrides` (itemId → productId) are the user's own picks and always win.
 */
export function pickLook({ itemIds, productsByItem: allByItem, matchType, budget, overrides = {} }) {
  // A look needs a total, so only listings with a price can be picked.
  const productsByItem = Object.fromEntries(Object.entries(allByItem)
    .map(([id, list]) => [id, list.filter((p) => Number.isFinite(p.price))]));
  const picks = {};
  const free = [];
  for (const itemId of itemIds) {
    const options = productsByItem[itemId] || [];
    const chosen = overrides[itemId] && options.find((p) => p.id === overrides[itemId]);
    if (chosen) picks[itemId] = chosen;
    else if (options.length) free.push(itemId);
  }

  for (const itemId of free) {
    const options = productsByItem[itemId];
    if (matchType === 'closest') picks[itemId] = [...options].sort(byMatch)[0];
    else picks[itemId] = rankProducts(options, 'budget')[0];
  }

  if (matchType === 'smart') {
    const total = () => Object.values(picks).reduce((sum, p) => sum + p.price, 0);
    for (;;) {
      const room = budget - total();
      let best = null;
      for (const itemId of free) {
        const current = picks[itemId];
        for (const option of productsByItem[itemId]) {
          const gain = (option.match ?? 0) - (current.match ?? 0);
          const extra = option.price - current.price;
          if (gain <= 0 || extra > room) continue;
          const value = gain / Math.max(extra, 1);
          if (!best || value > best.value) best = { itemId, option, value };
        }
      }
      if (!best) break;
      picks[best.itemId] = best.option;
    }
  }

  return itemIds.filter((id) => picks[id]).map((itemId) => ({ itemId, product: picks[itemId] }));
}
