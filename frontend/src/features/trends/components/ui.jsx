import { ArrowUpRight, Info } from 'lucide-react';
import { STATUS_HELP, STATUS_LABELS } from '../data/analysis';
import { LOCATIONS } from '../content/locations';

export function SourceList({ sources = [], title = 'Sources', reviewed }) {
  if (!sources.length) return null;
  return (
    <div className="tt-sources">
      <p className="tt-label">{title}{reviewed && <span className="tt-sources__date"> · reviewed {reviewed}</span>}</p>
      <ul>
        {sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noreferrer noopener">
              {s.title}{s.publisher && !s.title.includes(s.publisher) ? ` — ${s.publisher}` : ''}
              <ArrowUpRight size={12} strokeWidth={1.5} aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function StatusBadge({ status, compact = false }) {
  if (!status) return null;
  return (
    <span className={`tt-status tt-status--${status}`} title={STATUS_HELP[status]}>
      <span className="tt-status__dot" aria-hidden="true" />
      {STATUS_LABELS[status]}
      {!compact && <span className="sr-only">: {STATUS_HELP[status]}</span>}
    </span>
  );
}

/** Tiny inline line chart. `points` are { views }. */
export function Sparkline({ points = [], width = 120, height = 32, className = '' }) {
  if (points.length < 2) return <svg className={`tt-spark ${className}`} width={width} height={height} aria-hidden="true" />;
  const max = Math.max(...points.map((p) => p.views)) || 1;
  const step = width / (points.length - 1);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${(i * step).toFixed(1)},${(height - 2 - (p.views / max) * (height - 4)).toFixed(1)}`).join('');
  return (
    <svg className={`tt-spark ${className}`} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={`${d}L${width},${height}L0,${height}Z`} className="tt-spark__fill" />
      <path d={d} className="tt-spark__line" />
    </svg>
  );
}

/** A small "what this measures" note shown beside data. */
export function DataNote({ children }) {
  return (
    <p className="tt-datanote">
      <Info size={13} strokeWidth={1.5} aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function Marquee({ items, separator = '●', speed = 40, className = '' }) {
  const row = items.map((item, i) => (
    <span key={i} className="tt-marquee__item">{item}<span className="tt-marquee__sep" aria-hidden="true">{separator}</span></span>
  ));
  return (
    <div className={`tt-marquee ${className}`} style={{ '--speed': `${speed}s` }} aria-label={items.join(', ')}>
      <div className="tt-marquee__track" aria-hidden="true">{row}{row}</div>
    </div>
  );
}

/** Grouped country / city picker. Value is a place slug. */
export function PlaceSelect({ value, onChange, label = 'Location', includeCountries = true, id }) {
  return (
    <label className="tt-select">
      <span className="tt-label">{label}</span>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        {LOCATIONS.map((c) => (
          <optgroup key={c.slug} label={c.name}>
            {includeCountries && <option value={c.slug}>{c.name} (country)</option>}
            {c.cities.map((city) => <option key={city.slug} value={city.slug}>{city.name}</option>)}
          </optgroup>
        ))}
      </select>
    </label>
  );
}

export function Chips({ options, value, onChange, multi = false, label }) {
  const isOn = (v) => (multi ? value.includes(v) : value === v);
  const toggle = (v) => {
    if (!multi) return onChange(v);
    return onChange(value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  };
  return (
    <div className="tt-chips" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={`tt-chip ${isOn(o.value) ? 'is-on' : ''}`}
          aria-pressed={isOn(o.value)}
          onClick={() => toggle(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Skeleton({ height = 200, className = '' }) {
  return <div className={`tt-skeleton ${className}`} style={{ height }} aria-hidden="true" />;
}

export function ImageCredit({ credit }) {
  if (!credit) return null;
  return <span className="tt-credit">Photo: {credit}</span>;
}
