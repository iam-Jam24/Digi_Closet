const { detectItems } = require('../services/reverseSearch/detection');
const { downloadImage, sniffImageType } = require('../services/reverseSearch/imageImport');
const {
  findMatches, sanitizeItems, resolveStoreLink, MAX_ITEMS_PER_SEARCH,
} = require('../services/reverseSearch/matching');

// POST /api/finds/reverse-search/import — fetch a pasted image link on the
// server (browsers can't read most other sites' images) and hand the bytes
// back, so a linked image goes through the same flow as an upload.
const importImage = async (req, res, next) => {
  try {
    const image = await downloadImage(req.body?.url);
    res.set('Content-Type', image.mimeType);
    res.set('X-File-Name', encodeURIComponent(image.fileName));
    res.set('Cache-Control', 'no-store');
    res.send(image.buffer);
  } catch (error) {
    next(error);
  }
};

// POST /api/finds/reverse-search/analyze — multipart field "image". The image
// is read in memory and never stored.
const analyzeImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please add an image to search with.' });
    }
    const mimeType = sniffImageType(req.file.buffer);
    if (!mimeType) {
      return res.status(415).json({ success: false, message: 'That file is not a readable JPG, PNG or WEBP image.' });
    }
    const analysis = await detectItems({ buffer: req.file.buffer, mimeType });
    res.json({ success: true, data: { analysis } });
  } catch (error) {
    next(error);
  }
};

// POST /api/finds/reverse-search/products — { items: [detected piece, ...] }
const searchProducts = async (req, res, next) => {
  try {
    const items = sanitizeItems(req.body?.items);
    if (!items.length) {
      return res.status(400).json({ success: false, message: 'Choose at least one detected piece to search for.' });
    }
    if (Array.isArray(req.body.items) && req.body.items.length > MAX_ITEMS_PER_SEARCH) {
      return res.status(400).json({ success: false, message: `Search for up to ${MAX_ITEMS_PER_SEARCH} pieces at a time.` });
    }
    const result = await findMatches(items);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

// POST /api/finds/reverse-search/store-link — { token, store }: the shop's own
// product page for a listing, looked up when the user opens it.
const storeLink = async (req, res, next) => {
  try {
    const token = String(req.body?.token || '');
    if (!/^[A-Za-z0-9_=-]{20,4000}$/.test(token)) {
      return res.status(400).json({ success: false, message: 'This product link is not valid.' });
    }
    const result = await resolveStoreLink(token, String(req.body?.store || '').slice(0, 80));
    if (!result) {
      return res.status(404).json({ success: false, message: 'No store page was found for this product.' });
    }
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

module.exports = { importImage, analyzeImage, searchProducts, storeLink };
