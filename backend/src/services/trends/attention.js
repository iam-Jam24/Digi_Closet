const TrendSeries = require('../../models/TrendSeries');
const CATALOG = require('./catalog');

/**
 * Trend attention series from the Wikimedia pageviews API, cached in MongoDB.
 *
 * Wikimedia rate-limits clients heavily, so the server, not each browser,
 * talks to it: one request at a time, honouring Retry-After, and only for
 * months not stored yet. Browsers get the stored series instantly; series
 * that are still being fetched are reported as pending.
 */

const USER_AGENT = process.env.TRENDS_USER_AGENT || 'DigiCloset-TrendsTips/1.0 (trend attention)';
const START = '2016-01';
const EDITIONS = ['en', 'ko', 'ja', 'zh', 'de', 'it', 'fr', 'hi'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Last complete month as YYYY-MM. */
function lastCompleteMonth(now = new Date()) {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  return d.toISOString().slice(0, 7);
}
const monthAfter = (m) => {
  const [y, mo] = m.split('-').map(Number);
  return new Date(Date.UTC(y, mo, 1)).toISOString().slice(0, 7);
};
const lastDay = (m) => {
  const [y, mo] = m.split('-').map(Number);
  return new Date(Date.UTC(y, mo, 0)).toISOString().slice(0, 10).replace(/-/g, '');
};

// ---------- polite, single-file request queue ----------
let chain = Promise.resolve();
function queued(fn) {
  const run = chain.then(fn, fn);
  chain = run.then(() => sleep(120), () => sleep(120));
  return run;
}

async function getJson(url) {
  return queued(async () => {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, 'Api-User-Agent': USER_AGENT } });
      if (res.status === 429 || res.status === 503) {
        const wait = (Number(res.headers.get('retry-after')) || 3) * 1000;
        await sleep(wait + 300 + attempt * 500);
        continue;
      }
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Wikimedia HTTP ${res.status}`);
      return res.json();
    }
    throw new Error('Wikimedia kept rate-limiting; will retry later.');
  });
}

async function localTitles(enTitles, edition) {
  if (edition === 'en') return enTitles;
  const out = [];
  for (const t of enTitles) {
    const json = await getJson(`https://en.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=langlinks&lllang=${edition}&titles=${encodeURIComponent(t)}`);
    const page = json && Object.values(json.query?.pages || {})[0];
    const local = page?.langlinks?.[0]?.['*'];
    if (local && !out.includes(local)) out.push(local);
  }
  return out;
}

async function fetchViews(edition, title, from, to) {
  const article = encodeURIComponent(title.replace(/ /g, '_'));
  const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/${edition}.wikipedia/all-access/user/${article}/monthly/${from.replace('-', '')}01/${lastDay(to)}`;
  const json = await getJson(url);
  return (json?.items || []).map((i) => ({ month: `${i.timestamp.slice(0, 4)}-${i.timestamp.slice(4, 6)}`, views: i.views }));
}

/** Fetch (or extend) one series and store it. */
async function refreshSeries(slug, edition) {
  const titles = CATALOG[slug];
  if (!titles) throw new Error(`Unknown trend ${slug}`);
  const through = lastCompleteMonth();
  const key = `${edition}:${slug}`;
  const existing = await TrendSeries.findOne({ key }).lean();
  if (existing && existing.through === through) return existing;

  // A known-missing article is rechecked monthly; existing series only fetch new months.
  const incremental = existing && !existing.missing && existing.articles.length;
  const articles = incremental ? existing.articles : await localTitles(titles, edition);
  const from = incremental ? monthAfter(existing.through) : START;

  // New months, summed across the trend's titles (current and former names).
  const fresh = new Map();
  const found = [];
  for (const title of articles) {
    const pts = await fetchViews(edition, title, from, through);
    if (pts.length || incremental) found.push(title);
    for (const p of pts) fresh.set(p.month, (fresh.get(p.month) || 0) + p.views);
  }
  // Stored months stay as they are; fetched months are all after them.
  const byMonth = new Map(incremental ? existing.points.map((p) => [p.month, p.views]) : []);
  for (const [month, views] of fresh) byMonth.set(month, views);
  const points = [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, views]) => ({ month, views }));
  const doc = {
    key, slug, edition, through, fetchedAt: new Date(),
    articles: found.length ? found : articles,
    points,
    missing: points.length === 0,
  };
  await TrendSeries.updateOne({ key }, { $set: doc }, { upsert: true });
  return doc;
}

// One fetch per series at a time, however many browsers ask.
const inflight = new Map();
function ensure(slug, edition) {
  const key = `${edition}:${slug}`;
  if (!inflight.has(key)) {
    inflight.set(key, refreshSeries(slug, edition)
      .catch((err) => { console.warn(`Trend series ${key}: ${err.message}`); return null; })
      .finally(() => inflight.delete(key)));
  }
  return inflight.get(key);
}

const publicSeries = (d) => ({
  edition: d.edition, articles: d.articles, points: d.points, missing: d.missing, through: d.through, fetchedAt: d.fetchedAt,
});

/**
 * Stored series for slugs × editions. Anything missing or out of date is
 * fetched in the background and listed in `pending` (stale data is still
 * returned meanwhile).
 */
async function getSeries(slugs, editions) {
  const through = lastCompleteMonth();
  const keys = editions.flatMap((ed) => slugs.map((s) => `${ed}:${s}`));
  const docs = await TrendSeries.find({ key: { $in: keys } }).lean();
  const byKey = new Map(docs.map((d) => [d.key, d]));
  const series = Object.fromEntries(editions.map((ed) => [ed, {}]));
  const pending = [];
  for (const ed of editions) {
    for (const slug of slugs) {
      const doc = byKey.get(`${ed}:${slug}`);
      if (doc) series[ed][slug] = publicSeries(doc);
      if (!doc || doc.through !== through) {
        if (!doc) pending.push(`${ed}:${slug}`);
        ensure(slug, ed);
      }
    }
  }
  return { series, pending, through };
}

/** Make sure every trend's English series is stored and current. */
async function warmAll({ editions = ['en'] } = {}) {
  let fetched = 0;
  let failed = 0;
  for (const ed of editions) {
    for (const slug of Object.keys(CATALOG)) {
      const doc = await ensure(slug, ed);
      if (doc) fetched += 1; else failed += 1;
    }
  }
  return { fetched, failed, through: lastCompleteMonth() };
}

module.exports = { getSeries, warmAll, refreshSeries, lastCompleteMonth, EDITIONS, CATALOG };
