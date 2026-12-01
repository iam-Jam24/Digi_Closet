/**
 * Reverse Fashion Search, step 1: read an image and list every fashion piece
 * in it (garments, shoes, bags, accessories), each with the details needed to
 * search for it and the area of the photo it covers.
 *
 * Uses the configured AI provider (aiService). Nothing is invented on
 * failure: provider errors surface as AIError, and a photo with no fashion in
 * it is a 422.
 */

const ai = require('../aiService');
const { AIError } = require('../geminiService');
const { toRegion } = require('../stylistService');

const GROUPS = ['Outerwear', 'Top', 'Bottom', 'Dress', 'Footwear', 'Bag', 'Accessory', 'Jewellery', 'Eyewear', 'Headwear'];
const MAX_ITEMS = 8;

const text = (value, max = 80) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const strings = (value, maxItems = 6, max = 40) => (Array.isArray(value) ? value : [])
  .map((v) => text(v, max)).filter(Boolean).slice(0, maxItems);

const SCHEMA = {
  type: 'object',
  properties: {
    isFashion: { type: 'boolean', description: 'false when no clothing, shoes or accessories are visible' },
    reason: { type: 'string' },
    summary: { type: 'string', description: 'One sentence describing the overall look' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Short shopping name, e.g. "Blazer", "Wide-leg trousers", "Shoulder bag"' },
          group: { type: 'string', enum: GROUPS },
          type: { type: 'string', description: 'Specific type, e.g. "Oversized single-breasted blazer"' },
          colors: { type: 'array', items: { type: 'string' }, description: 'Plain colour names, main colour first' },
          pattern: { type: 'string', description: 'e.g. Solid, Striped, Checked, Floral' },
          fabric: { type: 'string', description: 'How the fabric looks, e.g. "Wool blend", "Denim", "Leather"' },
          fit: { type: 'string', description: 'Fit or silhouette, e.g. "Relaxed", "Slim", "Cropped"' },
          neckline: { type: 'string', description: 'For tops and dresses, e.g. "Crew neck", "V-neck", "Collared"; else empty' },
          sleeves: { type: 'string', description: 'For tops, dresses and outerwear, e.g. "Short sleeves", "Full sleeves"; else empty' },
          style: { type: 'string', description: 'e.g. Minimal, Classic, Streetwear, Formal, Casual, Ethnic' },
          details: { type: 'array', items: { type: 'string' }, description: 'Up to 4 visible details, e.g. "Notch lapel"' },
          searchQuery: { type: 'string', description: 'A 4-8 word shopping query describing this exact piece, not just its type: colour, pattern/print, fit, fabric, neckline or sleeves, type and gender, e.g. "maroon crew neck short sleeve cotton t-shirt women"' },
          gender: { type: 'string', enum: ['women', 'men', 'unisex'] },
          box_2d: { type: 'array', items: { type: 'number' }, description: '[ymin, xmin, ymax, xmax] on a 0-1000 grid' },
          confidence: { type: 'number', description: '0 to 1' },
        },
        required: ['name', 'group', 'searchQuery'],
      },
    },
  },
  required: ['isFashion'],
};

const PROMPT = `List every fashion piece someone could shop for in this image: garments, footwear, bags, belts, jewellery, eyewear and headwear.
Order them by how prominent they are, biggest first, at most ${MAX_ITEMS}. Skip anything you cannot see clearly.
A pair (shoes, earrings, socks) is one piece, with one box around both.
For each piece give its box_2d, plain everyday colour names, and a concise shopping query a person would type into an Indian online store (include colour, key cut/fabric and gender where it matters).
Only describe what is visible. If no fashion piece is visible, set isFashion to false and explain why in reason.`;

function normalizeItem(raw, index) {
  const name = text(raw.name, 40);
  const searchQuery = text(raw.searchQuery, 120);
  if (!name || !searchQuery) return null;
  const group = GROUPS.includes(raw.group) ? raw.group : 'Accessory';
  return {
    id: `item-${index + 1}`,
    name,
    group,
    label: `${name} / ${group}`,
    type: text(raw.type),
    colors: strings(raw.colors, 4, 24),
    pattern: text(raw.pattern, 30),
    fabric: text(raw.fabric, 40),
    fit: text(raw.fit, 40),
    neckline: text(raw.neckline, 30),
    sleeves: text(raw.sleeves, 30),
    style: text(raw.style, 30),
    details: strings(raw.details, 4),
    gender: ['women', 'men', 'unisex'].includes(raw.gender) ? raw.gender : '',
    searchQuery,
    region: toRegion(raw.box_2d),
    confidence: Number.isFinite(raw.confidence) ? Math.max(0, Math.min(1, raw.confidence)) : null,
  };
}

function normalizeDetection(result) {
  if (!result || result.isFashion === false) {
    throw new AIError(text(result?.reason, 200) || 'No clothing or accessories were found in this image.', 422);
  }
  // The same piece listed twice (often each shoe of a pair) is kept once.
  const seen = new Set();
  const items = (Array.isArray(result.items) ? result.items : [])
    .map(normalizeItem)
    .filter((item) => {
      if (!item) return false;
      const key = `${item.group}|${item.name.toLowerCase()}|${(item.colors[0] || '').toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_ITEMS)
    .map((item, i) => ({ ...item, id: `item-${i + 1}` }));
  if (!items.length) {
    throw new AIError('No clothing or accessories could be picked out of this image. Try a clearer photo.', 422);
  }
  return { summary: text(result.summary, 240), items };
}

async function detectItems({ buffer, mimeType }) {
  const result = await ai.generateJSON({
    systemInstruction: 'You are a fashion product analyst for an Indian shopping app. You describe only what is visible.',
    temperature: 0.2,
    images: [ai.imagePart(buffer, mimeType)],
    prompt: PROMPT,
    schema: SCHEMA,
  });
  return normalizeDetection(result);
}

module.exports = { detectItems, normalizeDetection, GROUPS, MAX_ITEMS };
