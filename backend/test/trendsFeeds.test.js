require('./helpers');
const test = require('node:test');
const assert = require('node:assert/strict');
const { parseFeed, classify } = require('../src/services/trends/feeds');
const { seededShuffle } = require('../src/services/trends/images');

const RSS = `<?xml version="1.0"?><rss xmlns:media="http://search.yahoo.com/mrss/" version="2.0"><channel><title>T</title><language>en</language>
<item><title><![CDATA[Ballet flats are back on Seoul's streets]]></title><link>https://example.com/a</link>
<pubDate>Tue, 01 Dec 2026 10:00:00 +0000</pubDate><description><![CDATA[<p>Street style from Seoul Fashion Week.</p>]]></description>
<media:thumbnail url="https://img.example.com/a.jpg" width="100" height="100"/><category>Fashion</category></item>
<item><title>The Supreme Court rules on tariffs</title><link>https://example.com/b</link><description>Retail sales news</description>
<enclosure url="https://img.example.com/b.jpg" type="image/jpeg"/></item>
<item><title>No link item</title></item>
</channel></rss>`;

const ATOM = `<?xml version="1.0"?><feed xmlns="http://www.w3.org/2005/Atom"><title>A</title>
<entry><title>Gorpcore meets The Row in Milan</title><link rel="alternate" href="https://example.com/c"/><updated>2026-11-30T08:00:00Z</updated>
<summary type="html">&lt;img src="https://img.example.com/c.jpg"&gt; Runway report</summary></entry></feed>`;

const source = { id: 'test', name: 'Test', market: null };

test('parses RSS items with media thumbnails and enclosures, skipping items without links', () => {
  const items = parseFeed(RSS, source);
  assert.equal(items.length, 2);
  assert.equal(items[0].title, "Ballet flats are back on Seoul's streets");
  assert.equal(items[0].imageUrl, 'https://img.example.com/a.jpg');
  assert.equal(items[0].summary, 'Street style from Seoul Fashion Week.');
  assert.equal(items[0].publishedAt.toISOString(), '2026-12-01T10:00:00.000Z');
  assert.equal(items[1].imageUrl, 'https://img.example.com/b.jpg');
});

test('parses Atom entries and finds images inside HTML summaries', () => {
  const [entry] = parseFeed(ATOM, source);
  assert.equal(entry.url, 'https://example.com/c');
  assert.equal(entry.imageUrl, 'https://img.example.com/c.jpg');
});

test('classifies trends, places and topics without false matches', () => {
  const [a, b] = parseFeed(RSS, source);
  const ca = classify(a, source);
  assert.ok(ca.trends.includes('ballet-flat'));
  assert.ok(ca.places.includes('seoul') && ca.places.includes('south-korea'));
  assert.ok(ca.topics.includes('street-style') && ca.topics.includes('runway'));

  const cb = classify(b, source);
  assert.ok(!cb.trends.includes('supreme'), '"Supreme Court" is not the Supreme brand');

  const [c] = parseFeed(ATOM, source);
  const cc = classify(c, source);
  assert.ok(cc.trends.includes('gorpcore') && cc.trends.includes('the-row'));
  assert.ok(cc.places.includes('milan') && cc.places.includes('italy'));
});

test('"the row" in lower case and words containing "ugg" do not match brands', () => {
  const r = classify({ title: 'Snuggle up: struggles in the row of shops', summary: '' }, source);
  assert.ok(!r.trends.includes('ugg'));
  assert.ok(!r.trends.includes('the-row'));
});

test('a regional edition tags its articles with its market', () => {
  const r = classify({ title: 'Winter coats', summary: '' }, { id: 'vi', name: 'Vogue India', market: 'india' });
  assert.deepEqual(r.places, ['india']);
});

test('daily image rotation is stable within a day and changes between days', () => {
  const list = Array.from({ length: 10 }, (_, i) => i);
  assert.deepEqual(seededShuffle(list, 'x:2026-12-02'), seededShuffle(list, 'x:2026-12-02'));
  assert.notDeepEqual(seededShuffle(list, 'x:2026-12-02'), seededShuffle(list, 'x:2026-12-03'));
});
