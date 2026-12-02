const mongoose = require('mongoose');
const TrendsRefresh = require('../../models/TrendsRefresh');
const { ingestAll } = require('./feeds');
const { warmFallbacks } = require('./images');
const { warmAll } = require('./attention');

/**
 * Keeps Trends & Tips data fresh without a separate cron service:
 *  - feeds: publisher articles and their photos, every 6 hours
 *  - images: today's Commons fallback photos, once a day after the feeds
 * Runs shortly after the database connects and then checks every hour.
 * Set TRENDS_REFRESH=off to disable (tests, or when an external cron calls
 * POST /api/trends/refresh instead).
 */

const JOBS = {
  feeds: { everyMs: 6 * 3600 * 1000, run: () => ingestAll() },
  images: { everyMs: 24 * 3600 * 1000, run: () => warmFallbacks() },
  // Stored series only fetch newly completed months, so a daily check is cheap.
  attention: { everyMs: 24 * 3600 * 1000, run: () => warmAll() },
};

let running = false;

async function runJob(name, { force = false } = {}) {
  const job = JOBS[name];
  if (!job) throw new Error(`Unknown job ${name}`);
  if (!force) {
    const last = await TrendsRefresh.findOne({ job: name, ok: true }).sort({ startedAt: -1 }).lean();
    if (last && Date.now() - new Date(last.startedAt).getTime() < job.everyMs) return { skipped: true, last };
  }
  const record = await TrendsRefresh.create({ job: name, startedAt: new Date() });
  try {
    const stats = await job.run();
    record.set({ finishedAt: new Date(), ok: true, stats });
    await record.save();
    return { ok: true, stats };
  } catch (err) {
    record.set({ finishedAt: new Date(), ok: false, error: err.message });
    await record.save();
    return { ok: false, error: err.message };
  }
}

async function tick({ force = false } = {}) {
  if (running) return { busy: true };
  running = true;
  try {
    const feeds = await runJob('feeds', { force });
    const images = await runJob('images', { force });
    await runJob('attention', { force });
    if (feeds.ok || images.ok) console.log('  📰 Trends & Tips refreshed', JSON.stringify({ feeds: feeds.stats ? { articles: feeds.stats.articles, new: feeds.stats.inserted, failed: feeds.stats.failed.length } : feeds, images: images.stats || images }));
    return { feeds, images };
  } finally {
    running = false;
  }
}

async function lastRuns() {
  const out = {};
  for (const name of Object.keys(JOBS)) {
    out[name] = await TrendsRefresh.findOne({ job: name, ok: true }).sort({ startedAt: -1 }).select('startedAt finishedAt stats').lean();
  }
  return out;
}

function start() {
  if ((process.env.TRENDS_REFRESH || '').toLowerCase() === 'off') return;
  const begin = () => {
    setTimeout(() => tick().catch((e) => console.warn('Trends refresh failed:', e.message)), 5000);
    setInterval(() => tick().catch((e) => console.warn('Trends refresh failed:', e.message)), 3600 * 1000).unref();
  };
  if (mongoose.connection.readyState === 1) begin();
  else mongoose.connection.once('open', begin);
}

module.exports = { start, tick, lastRuns, isRunning: () => running };
