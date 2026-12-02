require('./helpers');
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const CATALOG = require('../src/services/trends/catalog');
const { TRENDS: MATCHERS } = require('../src/services/trends/keywords');
const { lastCompleteMonth } = require('../src/services/trends/attention');

const FRONTEND_TRENDS = path.join(__dirname, '..', '..', 'frontend', 'src', 'features', 'trends', 'content', 'trends.js');

test('backend trend catalogue matches the frontend content', async () => {
  const { TRENDS } = await import(pathToFileURL(FRONTEND_TRENDS).href);
  const fromFrontend = Object.fromEntries(TRENDS.map((t) => [t.slug, t.titles]));
  assert.deepEqual(CATALOG, fromFrontend);
});

test('every trend has an article matcher', () => {
  for (const slug of Object.keys(CATALOG)) {
    assert.ok(MATCHERS[slug]?.match instanceof RegExp, `missing matcher for ${slug}`);
  }
});

test('last complete month is the month before the current one', () => {
  assert.equal(lastCompleteMonth(new Date('2026-12-02T10:00:00Z')), '2026-11');
  assert.equal(lastCompleteMonth(new Date('2027-01-01T00:00:00Z')), '2026-12');
});
