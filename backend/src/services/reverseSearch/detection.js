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
  required: ['isFashion', 'items'],
};

const PROMPT = `List every fashion piece someone could shop for in this image: garments, footwear, bags, belts, jewellery, eyewear and headwear.
Order them by how prominent they are, biggest first, at most ${MAX_ITEMS}. Skip anything you cannot see clearly.
A pair (shoes, earrings, socks) is one piece, with one box around both.
For each piece give its box_2d, plain everyday colour names, and a concise shopping query a person would type into an Indian online store (include colour, key cut/fabric and gender where it matters).
Only describe what is visible. If no fashion piece is visible, set isFashion to false and explain why in reason.`;

// Stricter wording for the one retry after an answer with no usable pieces.
const RETRY_PROMPT = `${PROMPT}
Reply with JSON only, shaped exactly like this example (one entry per piece, all keys spelled as shown):
{"isFashion":true,"summary":"...","items":[{"name":"Striped shirt","group":"Top","type":"Striped cotton shirt","colors":["blue","white"],"pattern":"Striped","fabric":"Cotton","fit":"Relaxed","neckline":"Collared","sleeves":"Full sleeves","style":"Casual","details":["Chest pocket"],"searchQuery":"blue white striped cotton shirt women","gender":"women","box_2d":[100,200,600,800],"confidence":0.9}]}
"group" must be one of: ${GROUPS.join(', ')}.`;

/*
 * Providers don't all hold to the schema (Groq's is best effort), so the
 * answer is read leniently: other spellings of a field, a missing name or
 * search query rebuilt from the piece's own details, the list under another
 * key. Only what the model reported is used; nothing is made up.
 */

// Look a field up under any of `keys`, ignoring case, "_" and "-".
const squash = (key) => String(key).toLowerCase().replace(/[_\s-]/g, '');
function field(raw, keys) {
  if (!raw || typeof raw !== 'object') return undefined;
  const wanted = keys.map(squash);
  for (const want of wanted) {
    const hit = Object.keys(raw).find((k) => squash(k) === want);
    if (hit !== undefined && raw[hit] !== undefined && raw[hit] !== null && raw[hit] !== '') return raw[hit];
  }
  return undefined;
}

const textField = (raw, keys, max) => text(typeof field(raw, keys) === 'number' ? String(field(raw, keys)) : field(raw, keys), max);

// A list given as an array or as "red, white and blue".
function listField(raw, keys, maxItems, max) {
  const value = field(raw, keys);
  if (Array.isArray(value)) return strings(value, maxItems, max);
  if (typeof value === 'string') return strings(value.split(/,|\/|;|\band\b|&/i), maxItems, max);
  return [];
}

const GROUP_WORDS = [
  ['Eyewear', /sunglass|eyeglass|glasses|spectacle|eyewear|goggle/],
  ['Headwear', /\bhat\b|\bcap\b|beanie|beret|headband|bandana|turban|headwear|hair ?clip|scrunchie/],
  ['Jewellery', /jewel|necklace|pendant|chain|earring|ring\b|bracelet|bangle|anklet|brooch|choker|stud|hoop/],
  ['Bag', /\bbag\b|handbag|tote|clutch|backpack|purse|satchel|wallet|pouch|sling/],
  ['Footwear', /shoe|sneaker|trainer|boot|heel|sandal|loafer|slipper|flat|mule|pump|oxford|derby|footwear|sock|chappal|jutti/],
  ['Dress', /dress|gown|jumpsuit|romper|saree|sari|lehenga|anarkali|playsuit/],
  ['Outerwear', /jacket|coat|blazer|cardigan|hoodie|parka|shrug|gilet|vest|waistcoat|poncho|windcheater|outerwear/],
  ['Bottom', /jean|trouser|pant|skirt|short|legging|jogger|chino|cargo|palazzo|culotte|salwar|dhoti|bottom/],
  ['Top', /shirt|tee|t-shirt|top|blouse|polo|sweater|jumper|pullover|tank|camisole|cami|kurta|kurti|tunic|crop|bodysuit|sweatshirt|corset/],
];

function groupOf(raw, name, type) {
  const given = textField(raw, ['group', 'category', 'kind', 'section'], 40);
  const exact = GROUPS.find((g) => g.toLowerCase() === given.toLowerCase());
  if (exact) return exact;
  if (/^jewelry$/i.test(given)) return 'Jewellery';
  const words = `${given} ${name} ${type}`.toLowerCase();
  return GROUP_WORDS.find(([, re]) => re.test(words))?.[0] || 'Accessory';
}

function genderOf(raw) {
  const g = textField(raw, ['gender', 'sex', 'for'], 20).toLowerCase();
  if (/^(women|woman|female|womens|women's|ladies|girl)/.test(g)) return 'women';
  if (/^(men|man|male|mens|men's|boy)/.test(g)) return 'men';
  if (/unisex|any|both/.test(g)) return 'unisex';
  return '';
}

function confidenceOf(raw) {
  const value = Number(field(raw, ['confidence', 'score', 'certainty']));
  if (!Number.isFinite(value)) return null;
  return Math.max(0, Math.min(1, value > 1 ? value / 100 : value));
}

function boxOf(raw) {
  const box = field(raw, ['box_2d', 'box2d', 'box', 'bbox', 'boundingBox', 'bounding_box']);
  return Array.isArray(box) ? box.map(Number) : undefined;
}

// A shopping query from the piece's own reported details.
function buildQuery({ colors, pattern, fabric, name, type, gender }) {
  const words = [
    colors[0],
    pattern && !/^(solid|plain|none)$/i.test(pattern) ? pattern : '',
    fabric && !name.toLowerCase().includes(fabric.toLowerCase()) ? fabric : '',
    name || type,
    gender && gender !== 'unisex' ? gender : '',
  ];
  return words.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

function normalizeItem(raw, index) {
  if (typeof raw === 'string') raw = { name: raw };
  if (!raw || typeof raw !== 'object') return null;
  const type = textField(raw, ['type', 'subtype', 'description', 'specificType'], 80);
  const name = textField(raw, ['name', 'item', 'itemName', 'title', 'label', 'product', 'productName', 'garment', 'piece'], 40)
    || text(type, 40)
    || textField(raw, ['category'], 40);
  if (!name) return null;
  const group = groupOf(raw, name, type);
  const colors = listField(raw, ['colors', 'colours', 'color', 'colour', 'mainColor'], 4, 24);
  const pattern = textField(raw, ['pattern', 'print'], 30);
  const fabric = textField(raw, ['fabric', 'material'], 40);
  const gender = genderOf(raw);
  const searchQuery = textField(raw, ['searchQuery', 'query', 'search', 'searchTerm', 'shoppingQuery', 'searchText', 'keywords'], 120)
    || buildQuery({ colors, pattern, fabric, name, type, gender });
  return {
    id: `item-${index + 1}`,
    name,
    group,
    label: `${name} / ${group}`,
    type,
    colors,
    pattern,
    fabric,
    fit: textField(raw, ['fit', 'silhouette'], 40),
    neckline: textField(raw, ['neckline', 'neck', 'collar'], 30),
    sleeves: textField(raw, ['sleeves', 'sleeve', 'sleeveLength'], 30),
    style: textField(raw, ['style', 'aesthetic'], 30),
    details: listField(raw, ['details', 'features', 'detail'], 4, 40),
    gender,
    searchQuery,
    region: toRegion(boxOf(raw)),
    confidence: confidenceOf(raw),
  };
}

const ITEM_LIST_KEYS = ['items', 'pieces', 'products', 'fashionItems', 'detectedItems', 'garments', 'clothing', 'objects', 'outfit', 'results'];

// The answer object itself, even when wrapped ({ "answer": { ... } }).
function unwrap(result) {
  let value = result;
  for (let depth = 0; depth < 3; depth += 1) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) break;
    if (field(value, ITEM_LIST_KEYS) !== undefined || field(value, ['isFashion']) !== undefined) break;
    const inner = Object.values(value).filter((v) => v && typeof v === 'object');
    if (inner.length !== 1) break;
    [value] = inner;
  }
  return value;
}

function itemListOf(result) {
  if (Array.isArray(result)) return result;
  const list = field(result, ITEM_LIST_KEYS);
  if (Array.isArray(list)) return list;
  // Any list of objects under some other key.
  return Object.values(result || {}).find((v) => Array.isArray(v) && v.some((x) => x && typeof x === 'object')) || [];
}

const saidNoFashion = (result) => {
  const flag = field(result, ['isFashion', 'is_fashion', 'fashion']);
  return flag === false || flag === 'false';
};

function normalizeDetection(answer) {
  const result = unwrap(answer);
  const list = itemListOf(result);
  if (!result || (saidNoFashion(result) && !list.length)) {
    throw new AIError(textField(result, ['reason', 'explanation'], 200) || 'No clothing or accessories were found in this image.', 422, { detail: 'notFashion' });
  }
  // The same piece listed twice (often each shoe of a pair) is kept once.
  const seen = new Set();
  const items = list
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
    throw new AIError('No clothing or accessories could be picked out of this image. Try a clearer photo.', 422, { detail: 'noItems' });
  }
  return { summary: textField(result, ['summary', 'description'], 240), items };
}

const SYSTEM = 'You are a fashion product analyst for an Indian shopping app. You describe only what is visible. You always answer with JSON.';

const ask = (image, prompt) => ai.generateJSON({
  systemInstruction: SYSTEM,
  temperature: 0.2,
  images: [image],
  prompt,
  schema: SCHEMA,
});

const brief = (value) => {
  const json = JSON.stringify(value);
  return json && json.length > 600 ? `${json.slice(0, 600)}…` : json;
};

/**
 * Asks once; when the answer has no usable pieces (and the model didn't say
 * the photo has no fashion in it), asks once more with the exact JSON shape
 * spelled out, since some vision models drift from the schema.
 */
async function detectItems({ buffer, mimeType }) {
  const image = ai.imagePart(buffer, mimeType);
  let result;
  try {
    result = await ask(image, PROMPT);
    return normalizeDetection(result);
  } catch (err) {
    const unusable = err instanceof AIError && err.detail === 'noItems';
    // A garbled answer (malformed JSON) is worth one more try too.
    const unreadable = err instanceof AIError && /malformed JSON/i.test(err.detail || '');
    if (!unusable && !unreadable) throw err;
    console.warn(`Reverse search: no usable pieces in the AI answer, retrying. Answer: ${brief(result) || '(unreadable)'}`);
  }
  const retry = await ask(image, RETRY_PROMPT);
  try {
    return normalizeDetection(retry);
  } catch (err) {
    if (err instanceof AIError && err.detail === 'noItems') {
      console.warn(`Reverse search: retry also had no usable pieces. Answer: ${brief(retry)}`);
    }
    throw err;
  }
}

module.exports = { detectItems, normalizeDetection, GROUPS, MAX_ITEMS };
