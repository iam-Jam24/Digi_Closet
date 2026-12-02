const TrendArticle = require('../models/TrendArticle');
const env = require('../config/env');
const { getImages } = require('../services/trends/images');
const { TRENDS, PLACES, TOPICS } = require('../services/trends/keywords');
const scheduler = require('../services/trends/scheduler');
const SOURCES = require('../services/trends/feedSources');
const attention = require('../services/trends/attention');

const badRequest = (res, message) => res.status(400).json({ success: false, message });
const SLUG = /^[a-z0-9-]{1,40}$/;

/** GET /api/trends/images?kind=trend|place|topic&slug=cottagecore[&limit=6] */
const images = async (req, res, next) => {
  try {
    const { kind, slug } = req.query;
    if (!['trend', 'place', 'topic'].includes(kind)) return badRequest(res, 'kind must be trend, place or topic.');
    if (!SLUG.test(slug || '')) return badRequest(res, 'A valid slug is required.');
    const limit = Math.min(12, Math.max(1, Number(req.query.limit) || 6));
    const result = await getImages(kind, slug, { limit });
    if (!result) return res.status(404).json({ success: false, message: 'Unknown trend, place or topic.' });
    const runs = await scheduler.lastRuns();
    res.json({ success: true, ...result, refreshedAt: runs.feeds?.startedAt || null });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/trends/images/batch?kind=trend&slugs=a,b,c[&limit=1]
 * A few photos for many cards at once (publisher photos plus any fallback
 * already cached today).
 */
const imagesBatch = async (req, res, next) => {
  try {
    const { kind } = req.query;
    if (!['trend', 'place'].includes(kind)) return badRequest(res, 'kind must be trend or place.');
    const slugs = String(req.query.slugs || '').split(',').filter((s) => SLUG.test(s)).slice(0, 80);
    const limit = Math.min(4, Math.max(1, Number(req.query.limit) || 1));
    const entries = await Promise.all(slugs.map(async (slug) => {
      const r = await getImages(kind, slug, { limit }).catch(() => null);
      return [slug, r?.images || []];
    }));
    res.json({ success: true, images: Object.fromEntries(entries) });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/trends/news?trend=&place=&topic=&q=&before=ISO&limit=20
 * Archived publisher articles, newest first. `before` pages back through
 * the archive.
 */
const news = async (req, res, next) => {
  try {
    const { trend, place, topic, q, before } = req.query;
    const filter = {};
    if (trend) { if (!TRENDS[trend]) return badRequest(res, 'Unknown trend.'); filter.trends = trend; }
    if (place) { if (!PLACES[place]) return badRequest(res, 'Unknown place.'); filter.places = place; }
    if (topic && topic !== 'all') { if (!TOPICS[topic]) return badRequest(res, 'Unknown topic.'); filter.topics = topic; }
    if (q) {
      const term = String(q).trim().slice(0, 80);
      if (term) filter.title = { $regex: term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }
    if (before) {
      const d = new Date(before);
      if (Number.isNaN(d.getTime())) return badRequest(res, 'before must be a date.');
      filter.publishedAt = { $lt: d };
    }
    const limit = Math.min(40, Math.max(1, Number(req.query.limit) || 20));
    const items = await TrendArticle.find(filter).sort({ publishedAt: -1 }).limit(limit)
      .select('url title summary imageUrl sourceName publishedAt places topics trends').lean();
    const runs = await scheduler.lastRuns();
    res.json({
      success: true,
      items: items.map((a) => ({
        id: String(a._id), url: a.url, title: a.title, summary: a.summary, imageUrl: a.imageUrl,
        sourceName: a.sourceName, publishedAt: a.publishedAt, places: a.places, topics: a.topics, trends: a.trends,
      })),
      next: items.length === limit ? items[items.length - 1].publishedAt : null,
      refreshedAt: runs.feeds?.startedAt || null,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/trends/attention?slugs=a,b&editions=en,ko
 * Stored monthly attention series. Series not stored yet are fetched in the
 * background and listed in `pending`; the client asks again shortly.
 */
const attentionSeries = async (req, res, next) => {
  try {
    const slugs = String(req.query.slugs || '').split(',').filter((s) => attention.CATALOG[s]).slice(0, 80);
    const editions = String(req.query.editions || 'en').split(',').filter((e) => attention.EDITIONS.includes(e)).slice(0, 8);
    if (!slugs.length) return badRequest(res, 'slugs must list known trends.');
    if (!editions.length) return badRequest(res, 'Unknown edition.');
    const result = await attention.getSeries(slugs, editions);
    res.json({ success: true, ...result, source: 'Wikimedia pageviews API (user agents, all access)' });
  } catch (err) {
    next(err);
  }
};

/** GET /api/trends/status: last refresh times, archive size and sources. */
const status = async (req, res, next) => {
  try {
    const [runs, total, withImages] = await Promise.all([
      scheduler.lastRuns(),
      TrendArticle.estimatedDocumentCount(),
      TrendArticle.countDocuments({ imageUrl: { $ne: null } }),
    ]);
    res.json({
      success: true,
      refreshing: scheduler.isRunning(),
      runs,
      archive: { articles: total, withImages },
      sources: [...new Map(SOURCES.map((s) => [s.name, { name: s.name, url: new URL(s.url).origin }])).values()],
    });
  } catch (err) {
    next(err);
  }
};

/** POST /api/trends/refresh: run the refresh now (development only). */
const refresh = async (req, res, next) => {
  try {
    if (env.NODE_ENV === 'production') return res.status(403).json({ success: false, message: 'Refresh runs on its own schedule in production.' });
    const result = await scheduler.tick({ force: true });
    res.json({ success: true, result });
  } catch (err) {
    next(err);
  }
};

module.exports = { images, imagesBatch, news, status, refresh, attentionSeries };
