/**
 * Turns a monthly attention series into readable signals. Everything here is
 * derived from the real series; nothing is estimated or filled in. Labels say
 * "attention", never "popularity" or "sales", because pageviews measure
 * how many people looked a topic up, not how many wear it.
 */

const mean = (arr) => (arr.length ? arr.reduce((s, x) => s + x, 0) / arr.length : 0);
const median = (arr) => {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

export const STATUS_LABELS = {
  rising: 'Rising',
  returning: 'Returning',
  established: 'Established',
  steady: 'Steady',
  cooling: 'Cooling',
  new: 'Too new to call',
  none: 'No data',
};

export const STATUS_HELP = {
  rising: 'Attention over the last three months is at least 25% higher than the same months a year earlier.',
  returning: 'Attention fell to under half its earlier peak, and is now climbing again.',
  established: 'Attention has stayed within 25% of last year for a series longer than five years.',
  steady: 'Attention is within 25% of the same months last year.',
  cooling: 'Attention over the last three months is at least 25% lower than the same months a year earlier.',
  new: 'There is less than two years of data, so the year-on-year comparison is not possible yet.',
  none: 'No Wikipedia article exists for this trend in this edition.',
};

/** Rolling mean over `window` points (centred on the end of the window). */
export function rolling(points, window = 12) {
  return points.map((p, i) => {
    const slice = points.slice(Math.max(0, i - window + 1), i + 1).map((x) => x.views);
    return { month: p.month, views: mean(slice) };
  });
}

/**
 * Year-on-year momentum, status, peak and spike shape of a series.
 * Returns null fields when the series is too short to judge.
 */
export function analyse(points) {
  if (!points?.length) return { status: 'none', momentum: null, peak: null, spiky: false };
  const views = points.map((p) => p.views);
  const peakIdx = views.indexOf(Math.max(...views));
  const peak = points[peakIdx];
  const latest = points[points.length - 1];

  if (points.length < 24) {
    return { status: 'new', momentum: null, peak, latest, spiky: false, months: points.length };
  }

  const last3 = mean(views.slice(-3));
  const prev3 = mean(views.slice(-15, -12));
  const momentum = prev3 > 0 ? last3 / prev3 : null;

  const smooth = rolling(points, 12).slice(11).map((p) => p.views);
  const smoothPeakIdx = smooth.indexOf(Math.max(...smooth));
  const afterPeak = smooth.slice(smoothPeakIdx);
  const trough = Math.min(...afterPeak);
  const troughIdx = smoothPeakIdx + afterPeak.indexOf(trough);
  const fellAway = trough <= smooth[smoothPeakIdx] * 0.5;
  const recovering = troughIdx < smooth.length - 6 && smooth[smooth.length - 1] >= trough * 1.3;

  // A spike: the peak month is far above the typical month.
  const spiky = peak.views > median(views) * 4;

  let status = 'steady';
  if (momentum != null && momentum >= 1.25) status = fellAway && recovering ? 'returning' : 'rising';
  else if (momentum != null && momentum <= 0.75) status = 'cooling';
  else if (fellAway && recovering && momentum >= 1.1) status = 'returning';
  else if (points.length >= 60) status = 'established';

  return {
    status, momentum, peak, latest, spiky, months: points.length,
    shareOfPeak: peak.views ? last3 / peak.views : null,
  };
}

/** A plain-language read on whether interest looks sustained or short-lived. */
export function durabilityNote(a) {
  if (!a || a.status === 'none') return 'There is no data to judge this.';
  if (a.status === 'new') return `Only ${a.months} months of data so far: too early to tell whether this lasts.`;
  const pct = a.momentum != null ? Math.round((a.momentum - 1) * 100) : null;
  const yoy = pct == null ? '' : `${pct >= 0 ? '+' : ''}${pct}% year on year. `;
  if (a.spiky && a.shareOfPeak < 0.3) return `${yoy}Attention has been dominated by short spikes, and sits at ${Math.round(a.shareOfPeak * 100)}% of its peak: more burst than lasting growth.`;
  if (a.status === 'rising') return `${yoy}The rise compares the same months a year apart, so it is not just seasonal. Watch whether it holds over the next two quarters.`;
  if (a.status === 'returning') return `${yoy}After falling well below its peak, attention is climbing again: a revival in progress.`;
  if (a.status === 'cooling') return `${yoy}Interest is fading compared with last year.`;
  if (a.status === 'established') return `${yoy}Interest is stable over a long period: this behaves like a staple, not a fad.`;
  return `${yoy}Interest is broadly flat compared with last year.`;
}

/** Scale a series so its own peak is 100. */
export function indexed(points) {
  const max = Math.max(...points.map((p) => p.views), 0);
  return points.map((p) => ({ ...p, index: max ? (p.views / max) * 100 : 0 }));
}

/** Average monthly views per calendar year: [{ year, views, months }]. */
export function yearly(points) {
  const by = new Map();
  for (const p of points) {
    const y = Number(p.month.slice(0, 4));
    const e = by.get(y) || { year: y, total: 0, months: 0 };
    e.total += p.views;
    e.months += 1;
    by.set(y, e);
  }
  return [...by.values()].map((e) => ({ year: e.year, views: e.total / e.months, months: e.months }));
}

/** Which calendar months carry the most attention on average (seasonality). */
export function seasonality(points) {
  const sums = Array.from({ length: 12 }, () => []);
  for (const p of points) sums[Number(p.month.slice(5, 7)) - 1].push(p.views);
  const avgs = sums.map(mean);
  const overall = mean(avgs.filter(Boolean));
  return avgs.map((v, i) => ({ month: i + 1, ratio: overall ? v / overall : 0 }));
}

export const formatViews = (n) => {
  if (n == null) return '—';
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e4) return `${Math.round(n / 1e3)}k`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}k`;
  return String(Math.round(n));
};

export const formatMonth = (month) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' });
};
