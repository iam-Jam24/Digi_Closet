const { XMLParser } = require('fast-xml-parser');
const SOURCES = require('./feedSources');
const { TRENDS, PLACES, TOPICS } = require('./keywords');

const USER_AGENT = process.env.TRENDS_USER_AGENT || 'DigiCloset-TrendsTips/1.0 (feed reader)';
const FETCH_TIMEOUT_MS = 20000;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  cdataPropName: false,
  processEntities: true,
  htmlEntities: true,
});

const asArray = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const text = (v) => {
  if (v == null) return '';
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  if (Array.isArray(v)) return v.map(text).join(' ');
  if (typeof v === 'object') return text(v['#text'] ?? '');
  return '';
};
const stripHtml = (s) => s.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

function firstImage(item) {
  const candidates = [
    ...asArray(item['media:thumbnail']).map((m) => m?.['@_url']),
    ...asArray(item['media:content']).flatMap((m) => [m?.['@_url'], ...asArray(m?.['media:thumbnail']).map((t) => t?.['@_url'])]),
    ...asArray(item['media:group']).flatMap((g) => asArray(g?.['media:content']).map((m) => m?.['@_url'])),
    ...asArray(item.enclosure).filter((e) => !e?.['@_type'] || /^image\//.test(e['@_type'])).map((e) => e?.['@_url']),
  ].filter(Boolean);
  if (candidates.length) return candidates[0];
  const html = text(item['content:encoded']) || text(item.description) || text(item.content) || text(item.summary);
  const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return m ? m[1] : null;
}

function linkOf(item) {
  if (typeof item.link === 'string') return item.link.trim();
  const links = asArray(item.link);
  const alt = links.find((l) => l?.['@_rel'] === 'alternate') || links[0];
  return (alt?.['@_href'] || text(alt) || text(item.guid)).trim();
}

/** Parse RSS 2.0 or Atom XML into plain items. */
function parseFeed(xml, source) {
  const doc = parser.parse(xml);
  const channel = doc?.rss?.channel || doc?.['rdf:RDF'] || doc?.feed;
  if (!channel) return [];
  const language = text(channel.language || doc?.feed?.['@_xml:lang'] || '');
  const items = asArray(channel.item || channel.entry || doc?.['rdf:RDF']?.item);
  return items.map((item) => {
    const url = linkOf(item);
    const title = stripHtml(text(item.title));
    const fullSummary = stripHtml(text(item.description) || text(item.summary) || '');
    const summary = fullSummary.slice(0, 400);
    const dateRaw = text(item.pubDate || item.published || item.updated || item['dc:date']);
    const publishedAt = dateRaw ? new Date(dateRaw) : null;
    const categories = asArray(item.category).map((c) => text(c) || c?.['@_term'] || '').join(' ');
    const keywords = text(item['media:keywords']);
    let imageUrl = firstImage(item);
    if (imageUrl && imageUrl.startsWith('//')) imageUrl = `https:${imageUrl}`;
    if (imageUrl && !/^https?:\/\//.test(imageUrl)) imageUrl = null;
    return {
      url, title, summary, imageUrl, language,
      publishedAt: publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : null,
      sourceId: source.id, sourceName: source.name,
      // Match on the whole feed summary, not only the stored excerpt.
      _haystack: `${title} ${fullSummary} ${categories} ${keywords}`,
    };
  }).filter((a) => a.url && /^https?:\/\//.test(a.url) && a.title);
}

/** Which trends, places and topics an article mentions. */
function classify(article, source) {
  const hay = article._haystack || `${article.title} ${article.summary}`;
  const trends = Object.entries(TRENDS).filter(([, t]) => t.match.test(hay)).map(([slug]) => slug);
  const places = new Set(Object.entries(PLACES).filter(([, p]) => p.match.test(hay)).map(([slug]) => slug));
  if (source?.market) places.add(source.market);
  const topics = Object.entries(TOPICS).filter(([, re]) => re.test(hay)).map(([t]) => t);
  if (source?.beauty && !topics.includes('beauty')) topics.push('beauty');
  return { trends, places: [...places], topics };
}

async function fetchFeed(source) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(source.url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.5' },
      signal: controller.signal,
      redirect: 'follow',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const xml = await res.text();
    return parseFeed(xml, source).map((a) => ({ ...a, ...classify(a, source) }));
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetch every feed and upsert its articles. New articles keep their first-seen
 * time; returning ones update lastSeenAt. Returns per-source stats.
 */
async function ingestAll({ TrendArticle, sources = SOURCES } = {}) {
  const Model = TrendArticle || require('../../models/TrendArticle');
  const stats = { sources: 0, failed: [], articles: 0, inserted: 0 };
  const now = new Date();
  await Promise.all(sources.map(async (source) => {
    try {
      const articles = await fetchFeed(source);
      stats.sources += 1;
      stats.articles += articles.length;
      if (!articles.length) return;
      const ops = articles.map(({ _haystack, ...a }) => ({
        updateOne: {
          filter: { url: a.url },
          update: {
            $set: {
              title: a.title, summary: a.summary, imageUrl: a.imageUrl, sourceId: a.sourceId, sourceName: a.sourceName,
              language: a.language, trends: a.trends, places: a.places, topics: a.topics, lastSeenAt: now,
              ...(a.publishedAt ? { publishedAt: a.publishedAt } : {}),
            },
            $setOnInsert: { firstSeenAt: now, ...(a.publishedAt ? {} : { publishedAt: now }) },
          },
          upsert: true,
        },
      }));
      const result = await Model.bulkWrite(ops, { ordered: false });
      stats.inserted += result.upsertedCount || 0;
    } catch (err) {
      stats.failed.push({ source: source.id, error: err.message });
    }
  }));
  return stats;
}

module.exports = { parseFeed, classify, fetchFeed, ingestAll, SOURCES };
