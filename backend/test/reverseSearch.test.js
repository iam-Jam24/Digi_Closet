const { test } = require('node:test');
const assert = require('node:assert/strict');
require('./helpers');

const { normalizeDetection } = require('../src/services/reverseSearch/detection');
const { isPrivateAddress, parseImageUrl, sniffImageType } = require('../src/services/reverseSearch/imageImport');
const { scoreListing, toProduct, sanitizeItems } = require('../src/services/reverseSearch/matching');

const blazer = {
  id: 'item-1', name: 'Blazer', group: 'Outerwear', type: 'Oversized single-breasted blazer',
  colors: ['Brown'], pattern: 'Solid', fabric: 'Wool blend', fit: 'Oversized', style: 'Minimal',
  details: ['Notch lapel'], searchQuery: 'brown oversized wool blazer women',
};

// --- detection -----------------------------------------------------------

test('detection keeps valid pieces, numbers them and crops their boxes', () => {
  const { items, summary } = normalizeDetection({
    isFashion: true,
    summary: 'Tailored neutrals.',
    items: [
      { name: 'Blazer', group: 'Outerwear', searchQuery: 'brown blazer', box_2d: [100, 200, 600, 800], colors: ['Brown'] },
      { name: '', group: 'Top', searchQuery: 'white tee' },
      { name: 'Bag', group: 'Not-a-group', searchQuery: 'brown shoulder bag' },
    ],
  });
  assert.equal(summary, 'Tailored neutrals.');
  assert.deepEqual(items.map((i) => [i.id, i.label]), [['item-1', 'Blazer / Outerwear'], ['item-2', 'Bag / Bag']]);
  assert.deepEqual(items[0].region, { x: 0.2, y: 0.1, width: 0.6, height: 0.5 });
  assert.equal(items[1].region, null);
});

test('detection keeps a piece listed twice only once', () => {
  const { items } = normalizeDetection({
    isFashion: true,
    items: [
      { name: 'Ankle boots', group: 'Footwear', colors: ['Brown'], searchQuery: 'brown ankle boots' },
      { name: 'ankle boots', group: 'Footwear', colors: ['brown'], searchQuery: 'brown ankle boots' },
      { name: 'Ankle boots', group: 'Footwear', colors: ['Black'], searchQuery: 'black ankle boots' },
    ],
  });
  assert.deepEqual(items.map((i) => `${i.id} ${i.colors[0]}`), ['item-1 Brown', 'item-2 Black']);
});

test('detection refuses images without fashion', () => {
  assert.throws(() => normalizeDetection({ isFashion: false, reason: 'This is a landscape.' }), /landscape/);
  assert.throws(() => normalizeDetection({ isFashion: true, items: [] }), (err) => err.statusCode === 422);
});

test('detection reads answers that drift from the schema', () => {
  // Other field spellings, a wrapper object, a colour string and no search query.
  const { items, summary } = normalizeDetection({
    answer: {
      is_fashion: 'true',
      Summary: 'Casual denim look.',
      pieces: [
        { item_name: 'Denim jacket', category: 'jacket', colour: 'light blue, white', material: 'Denim', gender: 'Female', bbox: [0, 0, 500, 500], confidence: 90 },
        { title: 'Sneakers', search_query: 'white chunky sneakers women' },
        'Gold hoop earrings',
      ],
    },
  });
  assert.equal(summary, 'Casual denim look.');
  assert.deepEqual(items.map((i) => i.label), ['Denim jacket / Outerwear', 'Sneakers / Footwear', 'Gold hoop earrings / Jewellery']);
  assert.deepEqual(items[0].colors, ['light blue', 'white']);
  assert.equal(items[0].gender, 'women');
  assert.equal(items[0].confidence, 0.9);
  assert.equal(items[0].searchQuery, 'light blue Denim jacket women');
  assert.deepEqual(items[0].region, { x: 0, y: 0, width: 0.5, height: 0.5 });
  assert.equal(items[1].searchQuery, 'white chunky sneakers women');
  assert.equal(items[2].searchQuery, 'Gold hoop earrings');
});

test('detection reads a bare list of pieces', () => {
  const { items } = normalizeDetection([{ name: 'Kurta', colors: ['Maroon'] }]);
  assert.deepEqual(items.map((i) => [i.label, i.searchQuery]), [['Kurta / Top', 'Maroon Kurta']]);
});

test('detection asks again when the first answer has no usable pieces', async () => {
  const ai = require('../src/services/aiService');
  const { detectItems } = require('../src/services/reverseSearch/detection');
  const original = { generateJSON: ai.generateJSON, imagePart: ai.imagePart };
  const prompts = [];
  const answers = [
    { isFashion: true, items: [{ foo: 'bar' }] },
    { isFashion: true, items: [{ name: 'Shirt', group: 'Top', searchQuery: 'white shirt' }] },
  ];
  ai.imagePart = () => ({});
  ai.generateJSON = async ({ prompt }) => { prompts.push(prompt); return answers.shift(); };
  const warn = console.warn;
  console.warn = () => {};
  try {
    const { items } = await detectItems({ buffer: Buffer.from(''), mimeType: 'image/jpeg' });
    assert.deepEqual(items.map((i) => i.label), ['Shirt / Top']);
    assert.equal(prompts.length, 2);
    assert.match(prompts[1], /shaped exactly like this example/);
  } finally {
    Object.assign(ai, original);
    console.warn = warn;
  }
});

test('detection does not ask again when the photo has no fashion in it', async () => {
  const ai = require('../src/services/aiService');
  const { detectItems } = require('../src/services/reverseSearch/detection');
  const original = { generateJSON: ai.generateJSON, imagePart: ai.imagePart };
  let calls = 0;
  ai.imagePart = () => ({});
  ai.generateJSON = async () => { calls += 1; return { isFashion: false, reason: 'A city map.' }; };
  try {
    await assert.rejects(detectItems({ buffer: Buffer.from(''), mimeType: 'image/jpeg' }), /city map/);
    assert.equal(calls, 1);
  } finally {
    Object.assign(ai, original);
  }
});

// --- matching ------------------------------------------------------------

test('a listing naming more detected details scores higher', () => {
  const close = scoreListing(blazer, { title: 'Women Brown Oversized Wool Blend Blazer with Notch Lapel' });
  const loose = scoreListing(blazer, { title: 'Women Black Cotton Jacket' });
  assert.ok(close > 0.8, `close ${close}`);
  assert.ok(loose < 0.2, `loose ${loose}`);
  assert.ok(close <= 1 && loose >= 0);
});

test('products report only what the listing says', () => {
  const product = toProduct(blazer, {
    id: 'p1', title: 'Brown Classic Blazer', price: 2999, merchant: 'Myntra', link: 'https://www.myntra.com/x',
  });
  assert.equal(product.brand, null);
  assert.equal(product.availability, null);
  assert.equal(product.store, 'Myntra');
  assert.deepEqual(product.colors, ['Brown']);
  assert.deepEqual(product.styles, ['Classic']);
  assert.equal(product.itemId, 'item-1');
  assert.equal(product.category, 'Outerwear');
});

test('sanitizeItems drops unknown ids and short queries and caps fields', () => {
  const items = sanitizeItems([
    blazer,
    { id: 'evil', searchQuery: 'anything goes here' },
    { id: 'item-2', searchQuery: 'ab' },
    { id: 'item-3', name: 'x'.repeat(200), searchQuery: 'white tee', group: 'Top', extra: 'dropped' },
  ]);
  assert.deepEqual(items.map((i) => i.id), ['item-1', 'item-3']);
  assert.equal(items[1].name.length, 40);
  assert.equal(items[1].extra, undefined);
});

// --- image import guard ----------------------------------------------------

test('private and loopback addresses are refused', () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '172.20.0.1', '192.168.1.10', '169.254.169.254', '0.0.0.0', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1']) {
    assert.equal(isPrivateAddress(ip), true, ip);
  }
  for (const ip of ['8.8.8.8', '142.250.183.14', '2606:4700::1111']) {
    assert.equal(isPrivateAddress(ip), false, ip);
  }
});

test('image links must be public http(s) on default ports', () => {
  assert.equal(parseImageUrl('https://example.com/a.jpg').hostname, 'example.com');
  assert.throws(() => parseImageUrl('file:///etc/passwd'), /http/);
  assert.throws(() => parseImageUrl('ftp://example.com/a.jpg'), /http/);
  assert.throws(() => parseImageUrl('http://127.0.0.1/a.jpg'), /private/);
  assert.throws(() => parseImageUrl('http://[::1]/a.jpg'), /private/);
  assert.throws(() => parseImageUrl('https://user:pw@example.com/a.jpg'), /password/);
  assert.throws(() => parseImageUrl('https://example.com:8080/a.jpg'), /port/);
  assert.throws(() => parseImageUrl('not a url'), /full image link/);
});

test('image type comes from the bytes', () => {
  const pad = Buffer.alloc(8);
  assert.equal(sniffImageType(Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), pad])), 'image/jpeg');
  assert.equal(sniffImageType(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), pad])), 'image/png');
  assert.equal(sniffImageType(Buffer.from('RIFF\0\0\0\0WEBPVP8 ')), 'image/webp');
  assert.equal(sniffImageType(Buffer.from('<html>not an image</html>')), null);
});
