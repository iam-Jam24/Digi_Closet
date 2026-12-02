const TrendArticle = require('../../models/TrendArticle');
const TrendsCache = require('../../models/TrendsCache');
const { TRENDS, PLACE_COMMONS, TOPICS } = require('./keywords');

// City -> country, so a city with no coverage of its own can show its country's.
const CITY_COUNTRY = {
  mumbai: 'india', delhi: 'india', bengaluru: 'india', hyderabad: 'india', seoul: 'south-korea', tokyo: 'japan', osaka: 'japan',
  shanghai: 'china', beijing: 'china', 'new-york': 'united-states', 'los-angeles': 'united-states', chicago: 'united-states',
  london: 'united-kingdom', berlin: 'germany', munich: 'germany', milan: 'italy', paris: 'france',
};

/**
 * Live photos for a trend, place or topic.
 *
 * 1. Publisher photos: images from the newest archived articles that mention
 *    it (refreshed with the feeds, so they change daily). Each links to its
 *    article.
 * 2. Fallback: openly licensed Wikimedia Commons photos whose file titles
 *    match the trend, chosen afresh each day and cached until tomorrow.
 * Never invents or substitutes unrelated pictures: if neither source has a
 * match, the list is empty and the page says so.
 */

const USER_AGENT = process.env.TRENDS_USER_AGENT || 'DigiCloset-TrendsTips/1.0 (image lookup)';
const ARTICLE_WINDOW_DAYS = 120;
const today = () => new Date().toISOString().slice(0, 10);

const stripHtml = (s = '') => s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

// Small deterministic shuffle so the daily pick changes each day.
function seededShuffle(arr, seed) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Shopping round-ups show product cut-outs rather than a look being worn.
const SHOPPING = /\bdeals?\b|\bgift(s| guide| ideas)\b|\bsales?\b|\bshop (the|our|these)\b|\bto buy\b|\bdiscount|\bcoupon|\bcyber monday\b|\bblack friday\b|\bprime day\b/i;
// Runway and street-style stories show people wearing clothes: rank them first.
const LOOK_TOPICS = ['runway', 'street-style'];

async function publisherImages(field, slug, limit) {
  const since = new Date(Date.now() - ARTICLE_WINDOW_DAYS * 864e5);
  const docs = await TrendArticle.find({ [field]: slug, imageUrl: { $ne: null }, publishedAt: { $gte: since } })
    .sort({ publishedAt: -1 })
    .limit(limit * 8)
    .lean();
  const ranked = docs
    .filter((d) => !SHOPPING.test(d.title))
    .map((d, i) => ({ d, score: (d.topics || []).some((t) => LOOK_TOPICS.includes(t)) ? 1 : 0, i }))
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((x) => x.d);
  const seen = new Set();
  const out = [];
  for (const d of ranked) {
    const key = d.imageUrl.split('?')[0];
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      url: d.imageUrl, alt: d.title, title: d.title, link: d.url,
      credit: d.sourceName, publishedAt: d.publishedAt, origin: 'publisher',
    });
    if (out.length >= limit) break;
  }
  return out;
}

async function commonsSearch(query, must) {
  const url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=40'
    + `&gsrsearch=${encodeURIComponent(`${query} filetype:bitmap`)}&prop=imageinfo&iiprop=url|size|extmetadata&iiurlwidth=1280`;
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) throw new Error(`Commons HTTP ${res.status}`);
  const json = await res.json();
  return Object.values(json.query?.pages || {})
    .filter((p) => must.test(p.title))
    .map((p) => {
      const info = p.imageinfo?.[0];
      const meta = info?.extmetadata || {};
      return info && info.width >= 700 ? {
        url: info.thumburl || info.url,
        alt: stripHtml(meta.ImageDescription?.value || p.title.replace(/^File:/, '').replace(/\.\w+$/, '')).slice(0, 160),
        title: p.title.replace(/^File:/, '').replace(/\.\w+$/, ''),
        link: info.descriptionurl,
        credit: `${stripHtml(meta.Artist?.value || 'Unknown')} · ${meta.LicenseShortName?.value || 'Wikimedia Commons'}`,
        publishedAt: meta.DateTimeOriginal?.value ? stripHtml(meta.DateTimeOriginal.value) : null,
        origin: 'commons',
      } : null;
    })
    .filter(Boolean);
}

async function commonsImages(kind, slug, limit) {
  const spec = kind === 'trend'
    ? (TRENDS[slug]?.commons?.length ? { q: TRENDS[slug].commons, must: TRENDS[slug].commonsMust } : null)
    : PLACE_COMMONS[slug];
  if (!spec?.must) return [];
  // The plain name is tried last, still subject to the title filter.
  const queries = [...spec.q, ...(kind === 'trend' ? [slug.replace(/-/g, ' ')] : [])];
  const key = `commons:${kind}:${slug}:${today()}`;
  const cached = await TrendsCache.findOne({ key }).lean();
  if (cached) return cached.value.slice(0, limit);

  let found = [];
  for (const q of queries) {
    try {
      found = found.concat(await commonsSearch(q, spec.must));
    } catch { /* try the next query */ }
    if (found.length >= 12) break;
  }
  const unique = [...new Map(found.map((f) => [f.url, f])).values()];
  const picked = seededShuffle(unique, `${slug}:${today()}`).slice(0, 8);
  await TrendsCache.updateOne(
    { key },
    // An empty result is retried after a few hours rather than kept all day.
    { $set: { value: picked, expiresAt: new Date(Date.now() + (picked.length ? 26 : 3) * 3600 * 1000) } },
    { upsert: true },
  );
  return picked.slice(0, limit);
}

/**
 * kind: 'trend' | 'place' | 'topic'
 * Returns { images, counts: { publisher, commons } }.
 */
async function getImages(kind, slug, { limit = 6, fallback = true } = {}) {
  const field = kind === 'trend' ? 'trends' : kind === 'place' ? 'places' : 'topics';
  if (kind === 'trend' && !TRENDS[slug]) return null;
  if (kind === 'topic' && !TOPICS[slug] && slug !== 'all') return null;

  const pub = slug === 'all'
    ? await publisherImagesAll(limit)
    : await publisherImages(field, slug, limit);
  let commons = [];
  if (fallback && kind !== 'topic' && pub.length < Math.min(4, limit)) {
    commons = await commonsImages(kind, slug, limit - pub.length).catch(() => []);
  }
  let parent = [];
  const country = kind === 'place' ? CITY_COUNTRY[slug] : null;
  if (country && pub.length + commons.length < Math.min(3, limit)) {
    const name = country.replace(/-/g, ' ').replace(/\w/g, (c) => c.toUpperCase());
    parent = (await publisherImages('places', country, limit - pub.length - commons.length))
      .map((img) => ({ ...img, credit: `${img.credit} · ${name} coverage` }));
  }
  return { images: [...pub, ...commons, ...parent], counts: { publisher: pub.length, commons: commons.length, country: parent.length } };
}

async function publisherImagesAll(limit) {
  const docs = await TrendArticle.find({ imageUrl: { $ne: null } }).sort({ publishedAt: -1 }).limit(limit * 2).lean();
  return docs.slice(0, limit).map((d) => ({
    url: d.imageUrl, alt: d.title, title: d.title, link: d.url, credit: d.sourceName, publishedAt: d.publishedAt, origin: 'publisher',
  }));
}

/** Warm today's Commons fallbacks for everything with few publisher photos. */
async function warmFallbacks({ places = Object.keys(PLACE_COMMONS) } = {}) {
  let warmed = 0;
  const jobs = [
    ...Object.keys(TRENDS).map((slug) => ['trend', slug]),
    ...places.map((slug) => ['place', slug]),
  ];
  for (const [kind, slug] of jobs) {
    try {
      const r = await getImages(kind, slug, { limit: 6 });
      if (r?.counts.commons) warmed += 1;
    } catch { /* keep going */ }
    await new Promise((r) => setTimeout(r, 400));
  }
  return { warmed, checked: jobs.length };
}

module.exports = { getImages, warmFallbacks, seededShuffle };
