/**
 * Reverse Fashion Search API client.
 *
 *   POST /api/finds/reverse-search/import    { url }            → image bytes
 *   POST /api/finds/reverse-search/analyze   multipart "image"  → { analysis }
 *   POST /api/finds/reverse-search/products  { items }          → { configured, provider, groups }
 *
 * analysis: { summary, items: [DetectedItem] }
 *   DetectedItem: { id, name, group, label, type, colors[], pattern, fabric, fit,
 *                   style, details[], gender, searchQuery, region|null, confidence|null }
 *   region: { x, y, width, height } as fractions of the image
 *
 * groups: [{ itemId, query, products: [Product], marketplaceLinks[], error|null }]
 *   Product: { id, itemId, title, brand|null, store, price, priceText, imageUrl, link,
 *              rating, reviews, category, colors[], styles[], availability|null, match|null }
 */

import api, { getErrorMessage } from './api';

const BASE = '/finds/reverse-search';

// Blob responses carry their JSON error as a Blob; read it back out.
async function blobErrorMessage(err, fallback) {
  const data = err?.response?.data;
  if (data instanceof Blob) {
    try {
      const parsed = JSON.parse(await data.text());
      if (parsed?.message) return parsed.message;
    } catch { /* not JSON */ }
  }
  return getErrorMessage(err, fallback);
}

export async function importImageFromUrl(url, { signal } = {}) {
  try {
    const res = await api.post(`${BASE}/import`, { url }, { responseType: 'blob', signal });
    const encoded = res.headers['x-file-name'];
    const name = encoded ? decodeURIComponent(encoded) : 'linked-image';
    return new File([res.data], name, { type: res.data.type });
  } catch (err) {
    if (err?.name === 'CanceledError') throw err;
    throw new Error(await blobErrorMessage(err, 'That image link could not be opened.'));
  }
}

// Large photos are scaled down before upload: the AI reads a 1600px image just
// as well, uploads are faster, and some vision providers reject images over
// about 4MB. Boxes come back as fractions, so they still fit the original.
const UPLOAD_MAX_BYTES = 1.5 * 1024 * 1024;
const UPLOAD_MAX_SIDE = 1600;

async function shrinkForUpload(file) {
  if (file.size <= UPLOAD_MAX_BYTES || typeof createImageBitmap !== 'function') return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, UPLOAD_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; // transparent PNGs get a white background, not black
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close?.();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return file; // the original still goes up
  }
}

export async function analyzeImage(file, { signal } = {}) {
  const form = new FormData();
  form.append('image', await shrinkForUpload(file));
  const res = await api.post(`${BASE}/analyze`, form, { signal });
  return res.data.data.analysis;
}

export async function searchProducts(items, { signal } = {}) {
  const res = await api.post(`${BASE}/products`, { items }, { signal });
  return res.data.data;
}

// Resolved store pages, so opening the same product twice costs one lookup.
const storeLinkCache = new Map();

/** The shop's own product page for a listing ({ link, store, price, ... }). */
export async function resolveStoreLink(token, store) {
  const key = `${token}|${store || ''}`;
  if (!storeLinkCache.has(key)) {
    const request = api.post(`${BASE}/store-link`, { token, store }).then((res) => res.data.data);
    storeLinkCache.set(key, request);
    request.catch(() => storeLinkCache.delete(key));
  }
  return storeLinkCache.get(key);
}

export async function saveProduct(product) {
  await api.post('/products/saved', {
    id: product.id,
    title: product.title,
    price: product.price,
    merchant: product.brand || product.store,
    imageUrl: product.imageUrl,
    link: product.link,
  });
}

export const isCancel = (err) => err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED';
export { getErrorMessage };
