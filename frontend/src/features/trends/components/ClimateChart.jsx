import { useState } from 'react';

const W = 640;
const H = 260;
const PAD = { top: 18, right: 40, bottom: 30, left: 40 };
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Observed monthly climate for one or more places: temperature lines and
 * rainfall bars, aligned by calendar month (Jan–Dec) so places compare.
 * series: [{ name, colour, months: [{ month: 'YYYY-MM', temp, rain }] }]
 */
export default function ClimateChart({ series }) {
  const [hover, setHover] = useState(null);
  const byCal = series.map((s) => {
    const arr = Array(12).fill(null);
    s.months.forEach((m) => { arr[Number(m.month.slice(5, 7)) - 1] = m; });
    return { ...s, cal: arr };
  });
  const temps = byCal.flatMap((s) => s.cal.map((m) => m?.temp)).filter((v) => v != null);
  const rains = byCal.flatMap((s) => s.cal.map((m) => m?.rain)).filter((v) => v != null);
  const tMin = Math.floor(Math.min(0, ...temps) / 5) * 5;
  const tMax = Math.ceil(Math.max(...temps, 10) / 5) * 5;
  const rMax = Math.max(50, ...rains);
  const iw = W - PAD.left - PAD.right;
  const ih = H - PAD.top - PAD.bottom;
  const x = (i) => PAD.left + (i + 0.5) * (iw / 12);
  const yT = (t) => PAD.top + ih - ((t - tMin) / (tMax - tMin)) * ih;
  const bw = (iw / 12 / Math.max(1, series.length)) * 0.55;

  return (
    <div className="tt-climate">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Monthly temperature and rainfall for ${series.map((s) => s.name).join(' and ')}`} onMouseLeave={() => setHover(null)}>
        {[tMin, (tMin + tMax) / 2, tMax].map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={yT(t)} y2={yT(t)} className="tt-chart__grid" />
            <text x={PAD.left - 8} y={yT(t) + 4} textAnchor="end" className="tt-chart__tick">{Math.round(t)}°</text>
          </g>
        ))}
        <text x={W - PAD.right + 6} y={PAD.top + 8} className="tt-chart__tick">{Math.round(rMax)}mm</text>
        {MONTH.map((m, i) => (
          <g key={m} onMouseEnter={() => setHover(i)}>
            <rect x={PAD.left + i * (iw / 12)} y={PAD.top} width={iw / 12} height={ih} fill="transparent" />
            <text x={x(i)} y={H - 10} textAnchor="middle" className="tt-chart__tick">{m}</text>
          </g>
        ))}
        {byCal.map((s, si) => s.cal.map((m, i) => (m?.rain == null ? null : (
          <rect
            key={`${s.name}-${i}`}
            x={x(i) - (bw * series.length) / 2 + si * bw}
            y={PAD.top + ih - (m.rain / rMax) * ih}
            width={bw - 1}
            height={(m.rain / rMax) * ih}
            fill={s.colour}
            opacity={0.22}
            pointerEvents="none"
          />
        ))))}
        {byCal.map((s) => (
          <path
            key={s.name}
            d={s.cal.map((m, i) => (m?.temp == null ? '' : `${i && s.cal[i - 1]?.temp != null ? 'L' : 'M'}${x(i)},${yT(m.temp)}`)).join('')}
            stroke={s.colour}
            className="tt-chart__line"
            pointerEvents="none"
          />
        ))}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + ih} className="tt-chart__cursor" />}
      </svg>
      <div className="tt-climate__read">
        {hover == null ? <span>Hover a month</span> : byCal.map((s) => (
          <span key={s.name}><i style={{ background: s.colour }} />{s.name} · {MONTH[hover]}: {s.cal[hover]?.temp != null ? `${s.cal[hover].temp.toFixed(1)}°C` : '—'}, {s.cal[hover]?.rain != null ? `${Math.round(s.cal[hover].rain)} mm` : '—'}</span>
        ))}
      </div>
    </div>
  );
}
