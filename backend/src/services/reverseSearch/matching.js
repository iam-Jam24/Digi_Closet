/**
 * Reverse Fashion Search, step 2: find shop listings for each detected piece
 * and score how closely each listing matches it.
 *
 * Listings come from the shared productSearchService (Google Shopping through
 * SerpApi, the same source as the Clothes Finder). Each piece is searched with
 * a query built from its detected attributes, not just its type, and listings
 * from a different category are dropped.
 *
 * The match score is an attribute match, not pixel similarity: the weighted
 * share of the detected details (type, colour, pattern, fabric, fit, neckline,
 * sleeves, style, visible details) that the listing's own title and
 * description confirm. Nothing is guessed: brand and stock stay null because
 * Google Shopping does not report them.
 */

const productSearchService = require('../productSearchService');
const { GROUPS } = require('./detection');

const MAX_ITEMS_PER_SEARCH = 5;
const RESULTS_PER_ITEM = 24;

// Whole-web shopping searches for a piece, offered beside the store links.
function webSearchLinks(query) {
  const q = encodeURIComponent(query);
  return [
    { platform: 'Google Shopping', url: `https://www.google.com/search?tbm=shop&q=${q}` },
    { platform: 'Bing Shopping', url: `https://www.bing.com/shop?q=${q}` },
  ];
}

const COLOURS = [
  'black', 'white', 'off-white', 'ivory', 'cream', 'beige', 'tan', 'camel', 'brown', 'chocolate', 'khaki',
  'olive', 'green', 'mint', 'teal', 'turquoise', 'blue', 'navy', 'denim', 'grey', 'gray', 'charcoal',
  'silver', 'gold', 'yellow', 'mustard', 'orange', 'rust', 'red', 'maroon', 'burgundy', 'wine',
  'pink', 'blush', 'peach', 'coral', 'purple', 'lavender', 'lilac', 'mauve', 'multicolour', 'multicolor',
];
// Shades that read as the same colour when shopping. A listing in a sibling
// shade gets partial colour credit.
const COLOUR_FAMILIES = [
  ['grey', 'gray', 'charcoal', 'ash', 'slate', 'silver'],
  ['maroon', 'burgundy', 'wine', 'oxblood', 'plum'],
  ['red', 'scarlet', 'crimson', 'cherry'],
  ['brown', 'chocolate', 'coffee', 'mocha', 'tan', 'camel', 'cognac', 'rust'],
  ['beige', 'cream', 'ivory', 'off-white', 'nude', 'sand', 'khaki', 'ecru'],
  ['white', 'off-white', 'ivory', 'cream'],
  ['blue', 'navy', 'denim', 'indigo', 'cobalt', 'sky'],
  ['green', 'olive', 'mint', 'teal', 'sage', 'emerald', 'khaki'],
  ['pink', 'blush', 'rose', 'peach', 'coral', 'fuchsia'],
  ['purple', 'lavender', 'lilac', 'mauve', 'violet', 'plum'],
  ['yellow', 'mustard', 'gold', 'lemon'],
  ['black', 'jet', 'onyx'],
];
const STYLES = ['minimal', 'classic', 'casual', 'formal', 'streetwear', 'sporty', 'ethnic', 'bohemian', 'vintage', 'party', 'smart casual'];
const STOPWORDS = new Set(['and', 'with', 'for', 'the', 'women', 'men', 'womens', 'mens', 'unisex', 'of', 'in', 'solid', 'plain', 'light', 'dark']);

// Words a listing uses for each category; a listing naming none is off-topic.
const GROUP_TERMS = {
  Outerwear: ['blazer', 'jacket', 'coat', 'cardigan', 'shrug', 'hoodie', 'overcoat', 'trench', 'gilet', 'waistcoat', 'sweatshirt', 'parka', 'shacket'],
  Top: ['t-shirt', 'tshirt', 'tee', 'top', 'shirt', 'blouse', 'tank', 'camisole', 'polo', 'sweater', 'pullover', 'kurti', 'tunic', 'bodysuit', 'corset', 'crop'],
  Bottom: ['jeans', 'trousers', 'trouser', 'pants', 'skirt', 'shorts', 'joggers', 'chinos', 'leggings', 'palazzo', 'culottes', 'cargo', 'jeggings'],
  Dress: ['dress', 'gown', 'jumpsuit', 'playsuit', 'saree', 'lehenga', 'kurta', 'romper'],
  Footwear: ['shoes', 'sneakers', 'boots', 'heels', 'sandals', 'loafers', 'flats', 'mules', 'slippers', 'pumps', 'trainers', 'oxfords', 'brogues', 'wedges', 'stilettos'],
  Bag: ['bag', 'handbag', 'tote', 'clutch', 'backpack', 'satchel', 'purse', 'sling', 'hobo', 'baguette'],
  Accessory: ['belt', 'scarf', 'watch', 'stole', 'tie', 'gloves', 'socks', 'muffler', 'brooch'],
  Jewellery: ['necklace', 'chain', 'earrings', 'earring', 'ring', 'bracelet', 'bangle', 'pendant', 'anklet', 'jewellery', 'jewelry', 'studs', 'hoops'],
  Eyewear: ['sunglasses', 'glasses', 'eyewear', 'spectacles', 'frames', 'shades'],
  Headwear: ['cap', 'hat', 'beanie', 'beret', 'bandana', 'headband', 'fedora'],
};
// Different words shops use for the same piece.
const SYNONYMS = {
  't-shirt': ['tee', 'tshirt', 't-shirt'], tee: ['tee', 'tshirt', 't-shirt'], tshirt: ['tee', 'tshirt', 't-shirt'],
  jeans: ['jeans', 'denim'], trousers: ['trousers', 'trouser', 'pants'], pants: ['trousers', 'trouser', 'pants'],
  sneakers: ['sneakers', 'trainers'], handbag: ['handbag', 'bag'], earrings: ['earrings', 'earring', 'studs', 'hoops'],
  sunglasses: ['sunglasses', 'shades'], necklace: ['necklace', 'chain', 'pendant'], sweater: ['sweater', 'pullover', 'jumper'],
};

const words = (value) => String(value || '').toLowerCase().match(/[a-z]+(?:-[a-z]+)?/g) || [];
const keywords = (value) => words(value).filter((w) => w.length > 2 && !STOPWORDS.has(w));
const titleCase = (value) => value.replace(/\b\w/g, (c) => c.toUpperCase());
const singular = (w) => w.replace(/(?<!s)s$/, '');

function haystackOf(listing) {
  const text = `${listing.title || ''} ${listing.description || ''}`;
  const set = new Set();
  for (const w of words(text)) {
    set.add(w); set.add(singular(w));
    for (const part of w.split('-')) { set.add(part); set.add(singular(part)); }
    set.add(w.replace(/-/g, ''));
  }
  return set;
}

const has = (haystack, term) => haystack.has(term) || haystack.has(singular(term));

// Share of a phrase's keywords the listing confirms.
function overlap(phrase, haystack) {
  const terms = keywords(phrase);
  if (!terms.length) return null;
  return terms.filter((t) => has(haystack, t)).length / terms.length;
}

// Exact colour words score fully; a sibling shade scores 0.6.
function colourScore(colour, haystack) {
  const exact = overlap(colour, haystack);
  if (exact === null || exact === 1) return exact;
  const main = keywords(colour).find((w) => COLOUR_FAMILIES.some((f) => f.includes(w)));
  const family = main && COLOUR_FAMILIES.filter((f) => f.includes(main)).flat();
  return family?.some((c) => has(haystack, c)) ? Math.max(exact, 0.6) : exact;
}

const synonymsOf = (w) => SYNONYMS[w] || SYNONYMS[singular(w)] || [w];

// Share of the piece's name/type words the listing confirms, any synonym counting.
function typeScore(item, haystack) {
  const terms = [...new Set(keywords(`${item.name} ${item.type}`))];
  if (!terms.length) return null;
  return terms.filter((w) => synonymsOf(w).some((t) => has(haystack, t))).length / terms.length;
}

/** 'type' when the listing names the same kind of piece, 'group' for the same category, null when off-topic. */
function categoryFit(item, haystack) {
  const ownTerms = keywords(item.name).flatMap(synonymsOf);
  if (ownTerms.some((t) => has(haystack, t))) return 'type';
  if ((GROUP_TERMS[item.group] || []).some((t) => has(haystack, t))) return 'group';
  return null;
}

const WEIGHTS = {
  type: 0.3, colour: 0.25, pattern: 0.08, fabric: 0.08, fit: 0.08, neckline: 0.06, sleeves: 0.05, style: 0.05, details: 0.05,
};

/** 0..1, or null when the item carries nothing to compare. */
function scoreListing(item, listing, haystack = haystackOf(listing)) {
  const pattern = /^solid$/i.test(item.pattern || '') ? '' : item.pattern;
  const parts = {
    type: typeScore(item, haystack),
    colour: item.colors?.length ? colourScore(item.colors[0], haystack) : null,
    pattern: overlap(pattern, haystack),
    fabric: overlap(item.fabric, haystack),
    fit: overlap(item.fit, haystack),
    neckline: overlap(item.neckline, haystack),
    sleeves: overlap(item.sleeves, haystack),
    style: overlap(item.style, haystack),
    details: overlap((item.details || []).join(' '), haystack),
  };
  let total = 0;
  let weight = 0;
  for (const [key, value] of Object.entries(parts)) {
    if (value === null) continue;
    total += WEIGHTS[key] * Math.min(1, value);
    weight += WEIGHTS[key];
  }
  return weight ? Math.round((total / weight) * 100) / 100 : null;
}

/** The detected query, made sure to carry the colour, the piece and the gender. */
function buildQuery(item) {
  const base = item.searchQuery.toLowerCase();
  const parts = [base];
  const colour = item.colors?.[0]?.toLowerCase();
  if (colour && !base.includes(colour)) parts.unshift(colour);
  if (!keywords(item.name).some((w) => base.includes(w))) parts.push(item.name.toLowerCase());
  if (item.gender && item.gender !== 'unisex' && !new RegExp(`\\b${item.gender}\\b`).test(base)) parts.push(item.gender);
  return parts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 120);
}

// Colours and style words the listing names itself.
function namedIn(listingText, vocabulary) {
  const lower = ` ${listingText.toLowerCase().replace(/[^a-z\s-]/g, ' ')} `;
  return vocabulary.filter((term) => lower.includes(` ${term} `)).map(titleCase);
}

const httpUrl = (value) => (typeof value === 'string' && /^https?:\/\//i.test(value) ? value : null);

function toProduct(item, listing, haystack = haystackOf(listing)) {
  const listingText = `${listing.title || ''} ${listing.description || ''}`;
  const colors = [...new Set(namedIn(listingText, COLOURS).map((c) => c.replace('Gray', 'Grey').replace('Multicolor', 'Multicolour')))];
  const direct = httpUrl(listing.merchantLink);
  const price = Number.isFinite(listing.price) ? listing.price : null;
  const oldPrice = Number.isFinite(listing.oldPrice) && price !== null && listing.oldPrice > price ? listing.oldPrice : null;
  return {
    id: String(listing.id),
    itemId: item.id,
    title: listing.title,
    brand: listing.brand || null,
    store: listing.merchant || null,
    price,
    priceText: listing.priceText || null,
    oldPrice,
    discountPercent: oldPrice ? Math.round((1 - price / oldPrice) * 100) : null,
    imageUrl: httpUrl(listing.imageUrl),
    // The retailer's own product page when the source gives it; otherwise the
    // listing's product page on Google Shopping, which links to the sellers.
    link: direct || httpUrl(listing.link),
    // retailer: link is the shop's own page. resolvable: the shop's page is
    // looked up on click (offerToken). google-shopping: Google's page only.
    linkKind: direct ? 'retailer' : (listing.offerToken ? 'resolvable' : 'google-shopping'),
    offerToken: direct ? null : (listing.offerToken || null),
    rating: listing.rating ?? null,
    reviews: listing.reviews ?? null,
    category: item.group,
    colors,
    styles: namedIn(listingText, STYLES),
    availability: listing.availability || null,
    match: scoreListing(item, listing, haystack),
  };
}

const clean = (value, max = 80) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const cleanList = (value, max = 6) => (Array.isArray(value) ? value.map((v) => clean(v, 40)).filter(Boolean).slice(0, max) : []);

/** The client sends back the pieces it got from detection; keep only known fields. */
function sanitizeItems(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_ITEMS_PER_SEARCH).map((item) => ({
    id: clean(item?.id, 20),
    name: clean(item?.name, 40),
    group: GROUPS.includes(item?.group) ? item.group : 'Accessory',
    type: clean(item?.type),
    colors: cleanList(item?.colors, 4),
    pattern: clean(item?.pattern, 30),
    fabric: clean(item?.fabric, 40),
    fit: clean(item?.fit, 40),
    neckline: clean(item?.neckline, 30),
    sleeves: clean(item?.sleeves, 30),
    style: clean(item?.style, 30),
    details: cleanList(item?.details, 4),
    gender: ['women', 'men', 'unisex'].includes(item?.gender) ? item.gender : '',
    searchQuery: clean(item?.searchQuery, 120),
  })).filter((item) => /^item-\d+$/.test(item.id) && item.searchQuery.length >= 3);
}

/** Scored, on-topic products for one piece, best first. */
// A listing made for the other gender ("Men's ..." for a women's piece).
function wrongGender(item, haystack) {
  const forWomen = ['women', 'woman', 'womens', 'ladies', 'girls'].some((w) => haystack.has(w));
  const forMen = ['men', 'man', 'mens', 'boys'].some((w) => haystack.has(w));
  if (item.gender === 'women') return forMen && !forWomen;
  if (item.gender === 'men') return forWomen && !forMen;
  return false;
}

// The same product in another size ("... Beige / L", "... Beige / XL") from
// the same shop counts once.
const SIZE_TAIL = /(\s*[/|,-]\s*)?\b(size\s*)?(xxs|xs|s|m|l|xl|xxl|xxxl|\d{1,2}(x?l)?|free size)\s*$/i;
function variantKey(product) {
  let title = product.title.toLowerCase().trim();
  for (let i = 0; i < 3 && SIZE_TAIL.test(title); i += 1) title = title.replace(SIZE_TAIL, '').trim();
  return `${(product.store || '').toLowerCase()}|${title.replace(/\s*[/|]\s*$/, '')}`;
}

function rankListings(item, listings) {
  const seen = new Set();
  return listings
    .filter((listing) => httpUrl(listing.merchantLink) || httpUrl(listing.link))
    .map((listing) => ({ listing, haystack: haystackOf(listing) }))
    .filter(({ haystack }) => categoryFit(item, haystack) !== null && !wrongGender(item, haystack))
    .map(({ listing, haystack }) => toProduct(item, listing, haystack))
    .sort((a, b) => (b.match ?? 0) - (a.match ?? 0) || (a.price ?? Infinity) - (b.price ?? Infinity))
    .filter((product) => {
      const key = variantKey(product);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

// ---------------------------------------------------------------- store links

const OFFER_TTL_MS = 60 * 60 * 1000;
const OFFER_CACHE_MAX = 500;
const offerCache = new Map();
const storeKey = (name) => String(name || '').toLowerCase().replace(/\.(com|in|co\.in|net)\b/g, '').replace(/[^a-z0-9]/g, '');

/**
 * The shop's own product page for a listing, looked up on click so the free
 * search quota isn't spent on listings nobody opens. Prefers the store shown
 * on the card; otherwise the first store selling the same product.
 */
async function resolveStoreLink(token, storeName) {
  let entry = offerCache.get(token);
  if (!entry || entry.expires < Date.now()) {
    const offers = await productSearchService.offers(token);
    entry = { offers, expires: Date.now() + OFFER_TTL_MS };
    offerCache.set(token, entry);
    if (offerCache.size > OFFER_CACHE_MAX) offerCache.delete(offerCache.keys().next().value);
  }
  const stores = entry.offers?.stores || [];
  const wanted = storeKey(storeName);
  const store = (wanted && stores.find((s) => storeKey(s.name) === wanted || storeKey(s.name).includes(wanted) || wanted.includes(storeKey(s.name))))
    || stores[0];
  if (!store) return null;
  return {
    link: store.link, store: store.name, price: store.price, priceText: store.priceText,
    brand: entry.offers.brand, otherStores: stores.length - 1,
  };
}

/**
 * One search per piece, run together. A piece whose search fails reports its
 * own error; if every search fails, the first error is thrown.
 */
async function findMatches(items) {
  const queries = items.map(buildQuery);
  // anyStore: every shop Google Shopping indexes, not just the five Indian stores.
  const settled = await Promise.allSettled(queries.map((query) => productSearchService.search({ query, limit: RESULTS_PER_ITEM, anyStore: true })));

  if (settled.length && settled.every((s) => s.status === 'rejected')) throw settled[0].reason;

  const groups = settled.map((outcome, i) => {
    const item = items[i];
    if (outcome.status === 'rejected') {
      return { itemId: item.id, query: queries[i], products: [], marketplaceLinks: webSearchLinks(queries[i]), error: outcome.reason?.message || 'Search failed.' };
    }
    return {
      itemId: item.id,
      query: queries[i],
      products: rankListings(item, outcome.value.products),
      marketplaceLinks: [...webSearchLinks(queries[i]), ...outcome.value.marketplaceLinks],
      error: null,
    };
  });

  return {
    configured: productSearchService.isConfigured,
    provider: productSearchService.isConfigured ? productSearchService.provider.name : null,
    groups,
  };
}

module.exports = {
  findMatches, sanitizeItems, scoreListing, toProduct, buildQuery, categoryFit, rankListings, haystackOf, resolveStoreLink,
  MAX_ITEMS_PER_SEARCH,
};
