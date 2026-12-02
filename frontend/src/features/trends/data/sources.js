/**
 * Data the browser reads directly (both services send CORS headers):
 *  - Wikipedia page summaries: a trend's lead image and short extract.
 *  - Open-Meteo: current conditions and the past year's daily weather.
 * Trend attention history comes from the backend instead (see hooks.js),
 * which stores Wikimedia pageviews so browsers never hit its rate limits.
 *
 * Requests are queued, retried after a 429 using Retry-After, and cached
 * in localStorage.
 */

const CACHE_VERSION = 'v1';

// ---------- request queue ----------
const queue = [];
let active = 0;
const MAX_ACTIVE = 2;

function pump() {
  while (active < MAX_ACTIVE && queue.length) {
    const job = queue.shift();
    active += 1;
    job().finally(() => { active -= 1; pump(); });
  }
}

function enqueue(fn) {
  return new Promise((resolve, reject) => {
    queue.push(() => fn().then(resolve, reject));
    pump();
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchJson(url, { retries = 4 } = {}) {
  return enqueue(async () => {
    for (let attempt = 0; ; attempt += 1) {
      const res = await fetch(url, { headers: { 'Api-User-Agent': 'DigiCloset-TrendsTips/1.0' } });
      if (res.status === 429 && attempt < retries) {
        const wait = (Number(res.headers.get('retry-after')) || 3) * 1000;
        await sleep(wait + 250);
        continue;
      }
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      return res.json();
    }
  });
}

// ---------- cache ----------
function cacheGet(key, maxAgeMs) {
  try {
    const raw = localStorage.getItem(`tt:${CACHE_VERSION}:${key}`);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (maxAgeMs && Date.now() - entry.savedAt > maxAgeMs) return null;
    return entry.value;
  } catch {
    return null;
  }
}

function cacheSet(key, value) {
  try {
    localStorage.setItem(`tt:${CACHE_VERSION}:${key}`, JSON.stringify({ savedAt: Date.now(), value }));
  } catch { /* storage full or disabled: skip caching */ }
}

export const wikipediaUrl = (edition, title) => `https://${edition}.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;

/** Lead image and short extract for an English Wikipedia article. */
export async function getSummary(title) {
  const key = `sum:${title}`;
  const cached = cacheGet(key, 7 * 24 * 3600 * 1000);
  if (cached) return cached;
  const json = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`);
  const value = json ? {
    image: json.originalimage?.source || json.thumbnail?.source || null,
    thumb: json.thumbnail?.source || null,
    extract: json.extract || '',
    url: json.content_urls?.desktop?.page || wikipediaUrl('en', title),
  } : null;
  if (value) cacheSet(key, value);
  return value;
}

// ---------- Open-Meteo ----------

/** Current conditions plus today's UV index for a place. */
export async function getConditions({ lat, lon }) {
  const key = `wx:${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cached = cacheGet(key, 30 * 60 * 1000);
  if (cached) return cached;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}`
    + '&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m'
    + '&daily=uv_index_max,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather is unavailable right now.');
  const json = await res.json();
  const value = {
    temperature: json.current?.temperature_2m,
    feelsLike: json.current?.apparent_temperature,
    humidity: json.current?.relative_humidity_2m,
    precipitation: json.current?.precipitation,
    wind: json.current?.wind_speed_10m,
    weatherCode: json.current?.weather_code,
    uvMax: json.daily?.uv_index_max?.[0],
    high: json.daily?.temperature_2m_max?.[0],
    low: json.daily?.temperature_2m_min?.[0],
    rainChance: json.daily?.precipitation_probability_max?.[0],
    time: json.current?.time,
    timezone: json.timezone,
    fetchedAt: new Date().toISOString(),
    source: { title: 'Open-Meteo forecast API', url: 'https://open-meteo.com/' },
  };
  cacheSet(key, value);
  return value;
}

/**
 * The last twelve complete months of observed weather, aggregated by month:
 * [{ month: 'YYYY-MM', temp, high, low, rain, humidity }].
 */
export async function getClimate({ lat, lon }) {
  const endDate = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 0));
  const startDate = new Date(Date.UTC(endDate.getUTCFullYear() - 1, endDate.getUTCMonth() + 1, 1));
  const iso = (d) => d.toISOString().slice(0, 10);
  const key = `clim:${lat.toFixed(2)},${lon.toFixed(2)}:${iso(endDate)}`;
  const cached = cacheGet(key);
  if (cached) return cached;
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${iso(startDate)}&end_date=${iso(endDate)}`
    + '&daily=temperature_2m_mean,temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean&timezone=auto';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Climate data is unavailable right now.');
  const json = await res.json();
  const d = json.daily || {};
  const months = new Map();
  (d.time || []).forEach((day, i) => {
    const month = day.slice(0, 7);
    const m = months.get(month) || { month, temps: [], highs: [], lows: [], rain: 0, hums: [] };
    if (d.temperature_2m_mean[i] != null) m.temps.push(d.temperature_2m_mean[i]);
    if (d.temperature_2m_max[i] != null) m.highs.push(d.temperature_2m_max[i]);
    if (d.temperature_2m_min[i] != null) m.lows.push(d.temperature_2m_min[i]);
    if (d.precipitation_sum[i] != null) m.rain += d.precipitation_sum[i];
    if (d.relative_humidity_2m_mean?.[i] != null) m.hums.push(d.relative_humidity_2m_mean[i]);
    months.set(month, m);
  });
  const avg = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null);
  const value = {
    months: [...months.values()].map((m) => ({
      month: m.month, temp: avg(m.temps), high: avg(m.highs), low: avg(m.lows), rain: m.rain, humidity: avg(m.hums),
    })),
    period: { start: iso(startDate), end: iso(endDate) },
    source: { title: 'Open-Meteo historical weather API (ERA5 reanalysis)', url: 'https://open-meteo.com/en/docs/historical-weather-api' },
    fetchedAt: new Date().toISOString(),
  };
  cacheSet(key, value);
  return value;
}
