import { useEffect, useMemo, useRef, useState } from 'react';
import { formatMonth, formatViews } from '../data/analysis';

export const SERIES_COLOURS = ['#E6D6B8', '#C98B6B', '#A9A77F', '#C7A2A6', '#8FA6B8', '#D9B26F'];

const PAD = { top: 24, right: 20, bottom: 34, left: 52 };

/**
 * Interactive multi-line chart of monthly attention.
 *  series: [{ slug, name, colour, points: [{ month, views }], annotations }]
 *  scale: 'index' (each line's own peak = 100) | 'views' (raw monthly views)
 *  range: [fromYear, toYear]
 * Hover (or arrow keys when focused) shows every line's value for that month;
 * clicking a line or its legend entry calls onSelect(slug).
 */
export default function TrendChart({ series, scale = 'index', range, onSelect, height = 380, focusSlug, onFocus }) {
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(800);
  const [hoverIdx, setHoverIdx] = useState(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(320, entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Common month axis across all series, clipped to the range.
  const months = useMemo(() => {
    const set = new Set();
    series.forEach((s) => s.points.forEach((p) => set.add(p.month)));
    return [...set].sort().filter((m) => {
      const y = Number(m.slice(0, 4));
      return (!range || (y >= range[0] && y <= range[1]));
    });
  }, [series, range]);

  const lines = useMemo(() => series.map((s) => {
    const byMonth = new Map(s.points.map((p) => [p.month, p.views]));
    const inRange = months.map((m) => byMonth.get(m) ?? null);
    const max = Math.max(...s.points.map((p) => p.views), 0) || 1;
    const values = inRange.map((v) => (v == null ? null : scale === 'index' ? (v / max) * 100 : v));
    return { ...s, raw: inRange, values };
  }), [series, months, scale]);

  const yMax = useMemo(() => {
    if (scale === 'index') return 100;
    const m = Math.max(0, ...lines.flatMap((l) => l.values.filter((v) => v != null)));
    const mag = 10 ** Math.floor(Math.log10(m || 1));
    return Math.ceil((m || 1) / mag) * mag;
  }, [lines, scale]);

  const innerW = width - PAD.left - PAD.right;
  const innerH = height - PAD.top - PAD.bottom;
  const x = (i) => PAD.left + (months.length > 1 ? (i / (months.length - 1)) * innerW : innerW / 2);
  const y = (v) => PAD.top + innerH - (v / yMax) * innerH;

  const pathFor = (values) => {
    let d = '';
    let pen = false;
    values.forEach((v, i) => {
      if (v == null) { pen = false; return; }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };

  const years = [...new Set(months.map((m) => m.slice(0, 4)))];
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * yMax);

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * width;
    const i = Math.round(((px - PAD.left) / innerW) * (months.length - 1));
    setHoverIdx(Math.max(0, Math.min(months.length - 1, i)));
  };

  const onKey = (e) => {
    if (e.key === 'ArrowRight') setHoverIdx((i) => Math.min(months.length - 1, (i ?? -1) + 1));
    if (e.key === 'ArrowLeft') setHoverIdx((i) => Math.max(0, (i ?? months.length) - 1));
    if (e.key === 'Escape') setHoverIdx(null);
  };

  if (!months.length) {
    return <div className="tt-chart tt-chart--empty" ref={wrapRef}><p>No data in this range.</p></div>;
  }

  const hoverMonth = hoverIdx != null ? months[hoverIdx] : null;
  const tipLeft = hoverIdx != null ? (x(hoverIdx) / width) * 100 : 0;

  return (
    <div className="tt-chart" ref={wrapRef}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={height}
        role="img"
        aria-label={`Monthly attention for ${series.map((s) => s.name).join(', ')}, ${years[0]} to ${years[years.length - 1]}. Use left and right arrow keys to read values.`}
        tabIndex={0}
        onMouseMove={onMove}
        onMouseLeave={() => setHoverIdx(null)}
        onKeyDown={onKey}
        className="tt-chart__svg"
      >
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} className="tt-chart__grid" />
            <text x={PAD.left - 10} y={y(t) + 4} textAnchor="end" className="tt-chart__tick">
              {scale === 'index' ? Math.round(t) : formatViews(t)}
            </text>
          </g>
        ))}
        {years.map((yr) => {
          const i = months.indexOf(`${yr}-01`);
          if (i < 0) return null;
          return (
            <g key={yr}>
              <line x1={x(i)} x2={x(i)} y1={PAD.top} y2={PAD.top + innerH} className="tt-chart__grid tt-chart__grid--v" />
              <text x={x(i) + 4} y={height - 12} className="tt-chart__tick">{yr}</text>
            </g>
          );
        })}

        {lines.map((l) => {
          const dim = focusSlug && focusSlug !== l.slug;
          return (
            <g key={l.slug} className={`tt-chart__series ${dim ? 'is-dim' : ''}`}>
              <path d={pathFor(l.values)} stroke={l.colour} className="tt-chart__line" />
              {/* Wide invisible hit area so thin lines are easy to click. */}
              <path
                d={pathFor(l.values)}
                className="tt-chart__hit"
                onClick={() => onSelect?.(l.slug)}
                onMouseEnter={() => onFocus?.(l.slug)}
                onMouseLeave={() => onFocus?.(null)}
              >
                <title>{`${l.name}: open the full story`}</title>
              </path>
              {(l.annotations || []).map((a) => {
                const i = months.indexOf(a.month);
                if (i < 0 || l.values[i] == null) return null;
                return (
                  <g key={a.month} className="tt-chart__note">
                    <circle cx={x(i)} cy={y(l.values[i])} r={5} stroke={l.colour} />
                    <title>{`${formatMonth(a.month)}: ${a.note}`}</title>
                  </g>
                );
              })}
            </g>
          );
        })}

        {hoverIdx != null && (
          <g pointerEvents="none">
            <line x1={x(hoverIdx)} x2={x(hoverIdx)} y1={PAD.top} y2={PAD.top + innerH} className="tt-chart__cursor" />
            {lines.map((l) => (l.values[hoverIdx] == null ? null : (
              <circle key={l.slug} cx={x(hoverIdx)} cy={y(l.values[hoverIdx])} r={4} fill={l.colour} className="tt-chart__dot" />
            )))}
          </g>
        )}
      </svg>

      {hoverMonth && (
        <div className={`tt-chart__tip ${tipLeft > 62 ? 'is-left' : ''}`} style={{ left: `${tipLeft}%` }} role="status">
          <strong>{formatMonth(hoverMonth)}</strong>
          {lines.map((l) => (
            <span key={l.slug} className="tt-chart__tip-row">
              <i style={{ background: l.colour }} />
              {l.name}
              <b>{l.raw[hoverIdx] == null ? 'no data' : `${formatViews(l.raw[hoverIdx])} views${scale === 'index' ? ` · ${Math.round(l.values[hoverIdx])}` : ''}`}</b>
            </span>
          ))}
          {lines.flatMap((l) => (l.annotations || []).filter((a) => a.month === hoverMonth).map((a) => (
            <em key={l.slug + a.month} className="tt-chart__tip-note">{l.name}: {a.note}</em>
          )))}
        </div>
      )}

      <div className="tt-chart__legend">
        {lines.map((l) => (
          <button
            key={l.slug}
            type="button"
            className={`tt-chart__key ${focusSlug === l.slug ? 'is-on' : ''}`}
            onClick={() => onSelect?.(l.slug)}
            onMouseEnter={() => onFocus?.(l.slug)}
            onMouseLeave={() => onFocus?.(null)}
            onFocus={() => onFocus?.(l.slug)}
            onBlur={() => onFocus?.(null)}
          >
            <i style={{ background: l.colour }} />{l.name}
            {l.missing && <small> · no article</small>}
          </button>
        ))}
      </div>
    </div>
  );
}
