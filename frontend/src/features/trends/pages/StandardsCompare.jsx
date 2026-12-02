import { useMemo, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus, X } from 'lucide-react';
import useReveal from '../../../hooks/useReveal';
import { COMPARE_DIMENSIONS, STANDARDS, standardBySlug } from '../content/standards';
import { placeBySlug } from '../content/locations';
import { getClimate } from '../data/sources';
import { useEffect, useState } from 'react';
import ClimateChart from '../components/ClimateChart';
import { DataNote, Skeleton, SourceList } from '../components/ui';

const COLOURS = ['#E6D6B8', '#C98B6B', '#A9A77F', '#8FA6B8'];
const label = (slug) => (slug === 'asia' ? 'Asia' : slug === 'west' ? 'Western markets' : placeBySlug(slug)?.name || slug);

export default function StandardsCompare() {
  const ref = useRef(null);
  useReveal(ref);
  const [params, setParams] = useSearchParams();
  const slugs = (params.get('places') || 'india,south-korea').split(',').filter((s) => standardBySlug(s)).slice(0, 4);
  const profiles = slugs.map(standardBySlug);
  const setSlugs = (next) => setParams({ places: next.join(',') });

  // Climate for real places (regions have none).
  const [climate, setClimate] = useState({ loading: true, series: [] });
  const key = slugs.join(',');
  useEffect(() => {
    let cancelled = false;
    setClimate({ loading: true, series: [] });
    const real = slugs.map((s, i) => ({ s, i, place: placeBySlug(s) })).filter((x) => x.place);
    Promise.all(real.map(({ s, i, place }) => {
      const p = place.kind === 'country' ? place.cities[0] : place;
      return getClimate(p).then((c) => ({ name: `${label(s)}${place.kind === 'country' ? ` (${p.name})` : ''}`, colour: COLOURS[i], months: c.months })).catch(() => null);
    })).then((series) => { if (!cancelled) setClimate({ loading: false, series: series.filter(Boolean) }); });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const available = useMemo(() => STANDARDS.filter((s) => !slugs.includes(s.slug)), [slugs]);

  return (
    <div className="fsc" ref={ref}>
      <header className="fsc-head">
        <Link to="/trends/standards" className="fsl-back fsl-back--static"><ArrowLeft size={14} /> Globe</Link>
        <h1 className="fsc-title">
          {slugs.map((s, i) => (
            <span key={s}>
              {i > 0 && <em> vs </em>}
              <span style={{ color: COLOURS[i] }}>{label(s)}</span>
            </span>
          ))}
        </h1>
        <div className="fsc-pickers">
          {slugs.map((s) => (
            <button key={s} type="button" className="tt-chip is-on" onClick={() => slugs.length > 2 && setSlugs(slugs.filter((x) => x !== s))} disabled={slugs.length <= 2} aria-label={`Remove ${label(s)}`}>
              {label(s)} {slugs.length > 2 && <X size={12} />}
            </button>
          ))}
          {slugs.length < 4 && (
            <label className="tt-inline-select fsc-add">
              <Plus size={14} />
              <select value="" onChange={(e) => e.target.value && setSlugs([...slugs, e.target.value])} aria-label="Add a place">
                <option value="">Add a place</option>
                {available.map((s) => <option key={s.slug} value={s.slug}>{label(s.slug)}</option>)}
              </select>
            </label>
          )}
        </div>
        <DataNote>Each line summarises broad patterns described in the cited sources. Countries contain many cities, generations and subcultures: open each place for the detail behind its summary.</DataNote>
      </header>

      <section className="fsc-table" style={{ '--cols': slugs.length }}>
        <div className="fsc-row fsc-row--head">
          <span />
          {profiles.map((p, i) => (
            <Link key={p.slug} to={`/trends/standards/${p.slug}`} className="fsc-colhead">
              <img src={p.image} alt="" loading="lazy" />
              <span style={{ color: COLOURS[i] }}>{label(p.slug)}</span>
            </Link>
          ))}
        </div>
        {COMPARE_DIMENSIONS.map((d) => (
          <div key={d.key} className="fsc-row reveal">
            <span className="fsc-row__label">{d.label}</span>
            {profiles.map((p) => <p key={p.slug}>{p.compare[d.key]}</p>)}
          </div>
        ))}
      </section>

      <section className="fsc-climate reveal">
        <h2 className="tt-h2">Climate, side by side</h2>
        {climate.loading ? <Skeleton height={260} /> : climate.series.length ? <ClimateChart series={climate.series} /> : <p className="tt-empty">Climate comparison applies to countries and cities, not regional overviews.</p>}
        <DataNote>Observed monthly mean temperature and rainfall over the last twelve complete months (Open-Meteo, ERA5 reanalysis). Countries use their first listed city.</DataNote>
      </section>

      <section className="fsc-evo reveal">
        <h2 className="tt-h2">Evolution</h2>
        <div className="fsc-evo__cols" style={{ '--cols': slugs.length }}>
          {profiles.map((p, i) => (
            <ol key={p.slug} className="fsl-timeline fsl-timeline--compact">
              <li className="fsc-evo__head" style={{ color: COLOURS[i] }}>{label(p.slug)}</li>
              {p.evolution.length ? p.evolution.map((e) => <li key={e.era}><span className="fsl-timeline__era">{e.era}</span><p>{e.text}</p></li>) : <li><p>See the country pages for each history.</p></li>}
            </ol>
          ))}
        </div>
      </section>

      <footer className="fsl-foot">
        <SourceList sources={profiles.flatMap((p) => p.sources).filter((s, i, a) => a.findIndex((x) => x.url === s.url) === i)} reviewed="2 Dec 2026" />
      </footer>
    </div>
  );
}
