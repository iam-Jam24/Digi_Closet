const { test, afterEach } = require('node:test');
const assert = require('node:assert/strict');

// A key turns the SerpApi provider on; fetch is stubbed, nothing leaves the machine.
process.env.PRODUCT_SEARCH_API_KEY = 'test-key';
process.env.PRODUCT_SEARCH_PROVIDER = 'serpapi';
require('./helpers');

const {
  findMatches, buildQuery, categoryFit, haystackOf, scoreListing, toProduct,
} = require('../src/services/reverseSearch/matching');

const maroonTee = {
  id: 'item-1', name: 'T-shirt', group: 'Top', type: 'Crew neck t-shirt', colors: ['Maroon'], pattern: 'Solid',
  fabric: 'Cotton', fit: 'Regular', neckline: 'Crew neck', sleeves: 'Short sleeves', style: 'Casual', details: [],
  gender: 'women', searchQuery: 'maroon crew neck cotton t-shirt',
};

// Google Shopping result shape, as SerpApi returns it.
const serp = (over) => ({
  product_id: over.title, source: 'Myntra', price: `₹${over.extracted_price}`,
  product_link: `https://www.google.com/shopping/product/${encodeURIComponent(over.title)}`, thumbnail: 'https://img.test/a.jpg', ...over,
});

const realFetch = global.fetch;
afterEach(() => { global.fetch = realFetch; });

test('queries carry colour, piece and gender', () => {
  assert.equal(buildQuery(maroonTee), 'maroon crew neck cotton t-shirt women');
  assert.equal(buildQuery({ ...maroonTee, searchQuery: 'crew neck cotton tee' }), 'maroon crew neck cotton tee t-shirt women');
});

test('listings from another category are off-topic', () => {
  assert.equal(categoryFit(maroonTee, haystackOf({ title: 'Maroon Cotton Tee' })), 'type');
  assert.equal(categoryFit(maroonTee, haystackOf({ title: 'Maroon Polo Shirt' })), 'group');
  assert.equal(categoryFit(maroonTee, haystackOf({ title: 'Maroon Wide Leg Jeans' })), null);
});

test('a near-identical listing scores high, a loose one low, a sibling shade in between', () => {
  const exact = scoreListing(maroonTee, { title: 'Women Maroon Crew Neck Short Sleeves Regular Fit Casual Cotton T-shirt' });
  const shade = scoreListing(maroonTee, { title: 'Women Burgundy Crew Neck Cotton T-shirt' });
  const loose = scoreListing(maroonTee, { title: 'Women Yellow Printed Oversized Top' });
  assert.ok(exact >= 0.95, `exact ${exact}`);
  assert.ok(shade > loose && shade < exact, `shade ${shade}`);
  assert.ok(loose < 0.3, `loose ${loose}`);
});

test('discount only when the source reports a higher original price; retailer link preferred', () => {
  const item = maroonTee;
  const p = toProduct(item, {
    id: 'x', title: 'Maroon tee', price: 799, oldPrice: 1299, merchant: 'AJIO',
    merchantLink: 'https://www.ajio.com/p/123', link: 'https://www.google.com/shopping/product/1',
  });
  assert.equal(p.discountPercent, 38);
  assert.equal(p.link, 'https://www.ajio.com/p/123');
  assert.equal(p.linkKind, 'retailer');
  const q = toProduct(item, { id: 'y', title: 'Maroon tee', price: 799, oldPrice: 500, link: 'https://www.google.com/shopping/product/2' });
  assert.equal(q.oldPrice, null);
  assert.equal(q.linkKind, 'google-shopping');
});

test('findMatches: real provider path, per-piece results, off-topic dropped, best first', async () => {
  const queries = [];
  global.fetch = async (url) => {
    queries.push(new URL(url).searchParams.get('q'));
    return {
      ok: true,
      json: async () => ({
        shopping_results: [
          serp({ title: 'Women Yellow Printed Top', extracted_price: 499 }),
          serp({ title: 'Women Maroon Crew Neck Cotton T-shirt', extracted_price: 699, extracted_old_price: 999, old_price: '₹999', link: 'https://www.myntra.com/tshirts/1' }),
          serp({ title: 'Maroon Wide Leg Jeans', extracted_price: 1499 }),
          serp({ title: 'Maroon Tee from a small boutique', extracted_price: 300, source: 'RandomShop' }),
        ],
      }),
    };
  };

  const result = await findMatches([maroonTee]);
  assert.equal(result.configured, true);
  assert.equal(result.provider, 'Google Shopping (SerpApi)');
  assert.match(queries[0], /^maroon crew neck cotton t-shirt women/);

  const [group] = result.groups;
  assert.equal(group.itemId, 'item-1');
  // Every shop Google Shopping indexes is kept; the jeans (another category) are not.
  assert.deepEqual(group.products.map((p) => p.title), ['Women Maroon Crew Neck Cotton T-shirt', 'Maroon Tee from a small boutique', 'Women Yellow Printed Top']);
  assert.equal(group.products[1].store, 'RandomShop');
  // No store names are forced into the query.
  assert.doesNotMatch(queries[0], /myntra|ajio|flipkart/);
  assert.equal(group.marketplaceLinks[0].platform, 'Google Shopping');
  const [best] = group.products;
  assert.equal(best.link, 'https://www.myntra.com/tshirts/1');
  assert.equal(best.store, 'Myntra');
  assert.equal(best.oldPrice, 999);
  assert.equal(best.discountPercent, 30);
  assert.equal(best.imageUrl, 'https://img.test/a.jpg');
  assert.equal(best.availability, null);
  assert.ok(best.match > group.products[1].match);
});

test('findMatches: one failing piece reports its own error', async () => {
  global.fetch = async (url) => {
    if (/t-shirt/.test(new URL(url).searchParams.get('q'))) {
      return { ok: false, status: 500, statusText: 'boom', json: async () => ({ error: 'boom' }) };
    }
    return { ok: true, json: async () => ({ shopping_results: [serp({ title: 'Brown Wool Blazer', extracted_price: 2999 })] }) };
  };
  const blazer = { ...maroonTee, id: 'item-2', name: 'Blazer', group: 'Outerwear', type: 'Blazer', colors: ['Brown'], searchQuery: 'brown wool blazer' };
  const { groups } = await findMatches([maroonTee, blazer]);
  assert.match(groups[0].error, /boom/);
  assert.equal(groups[0].products.length, 0);
  assert.equal(groups[1].error, null);
  assert.deepEqual(groups[1].products.map((p) => p.title), ['Brown Wool Blazer']);
});

test('the Clothes Finder path still keeps only its five stores', async () => {
  const productSearchService = require('../src/services/productSearchService');
  global.fetch = async () => ({
    ok: true,
    json: async () => ({ shopping_results: [
      serp({ title: 'Black Tee', extracted_price: 499 }),
      serp({ title: 'Black Tee boutique', extracted_price: 399, source: 'RandomShop' }),
    ] }),
  });
  const { products } = await productSearchService.search({ query: 'black tee' });
  assert.deepEqual(products.map((p) => p.merchant), ['Myntra']);
});

test('wrong-gender listings and size variants are dropped', () => {
  const { rankListings } = require('../src/services/reverseSearch/matching');
  const listing = (title, merchant = 'Myntra') => ({ id: title, title, price: 999, merchant, link: 'https://www.google.com/x' });
  const titles = rankListings(maroonTee, [
    listing("Men's Maroon Crew Neck T-shirt"),
    listing("Women's Maroon Crew Neck T-shirt / S"),
    listing("Women's Maroon Crew Neck T-shirt / XL"),
    listing("Women's Maroon Crew Neck T-shirt / XL", 'AJIO'),
    listing('Maroon Crew Neck Cotton T-shirt'),
  ]).map((p) => `${p.store}: ${p.title}`);
  assert.equal(titles.some((t) => t.includes("Men's")), false);
  assert.equal(titles.filter((t) => t.startsWith('Myntra: Women')).length, 1);
  assert.equal(titles.filter((t) => t.startsWith('AJIO')).length, 1);
  assert.equal(titles.length, 3);
});

test('store links resolve to the shop on the card, once per product', async () => {
  const { resolveStoreLink, toProduct } = require('../src/services/reverseSearch/matching');
  const p = toProduct(maroonTee, { id: 'z', title: 'Maroon tee', price: 799, merchant: 'AJIO', link: 'https://www.google.com/x', offerToken: 'tok' });
  assert.equal(p.linkKind, 'resolvable');
  assert.equal(p.offerToken, 'tok');

  let calls = 0;
  global.fetch = async (url) => {
    calls += 1;
    assert.equal(new URL(url).searchParams.get('engine'), 'google_immersive_product');
    return {
      ok: true,
      json: async () => ({ product_results: { brand: 'DNMX', stores: [
        { name: 'Flipkart', link: 'https://www.flipkart.com/p/1', extracted_price: 899, price: '₹899' },
        { name: 'AJIO.com', link: 'https://www.ajio.com/p/2', extracted_price: 799, price: '₹799' },
        { name: 'Bad', link: 'javascript:alert(1)' },
      ] } }),
    };
  };
  const token = `token-${Date.now()}-abcdefghijklmnop`;
  const a = await resolveStoreLink(token, 'AJIO');
  assert.deepEqual([a.link, a.store, a.brand, a.otherStores], ['https://www.ajio.com/p/2', 'AJIO.com', 'DNMX', 1]);
  const b = await resolveStoreLink(token, 'Somewhere else');
  assert.equal(b.link, 'https://www.flipkart.com/p/1');
  assert.equal(calls, 1);
});
