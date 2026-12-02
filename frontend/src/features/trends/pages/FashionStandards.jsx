import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, GitCompareArrows, X } from 'lucide-react';
import useReveal from '../../../hooks/useReveal';
import { STANDARDS } from '../content/standards';
import { PLACES, REGIONS } from '../content/locations';
import { useLiveImages } from '../data/live';
import LivePhoto from '../components/LivePhoto';

const PROFILED = STANDARDS.filter((s) => !s.region).map((s) => {
  const place = PLACES.find((p) => p.slug === s.slug);
  return { ...s, name: place.name, lat: place.lat, lon: place.lon, region: place.region, kind: place.kind };
});

const PRESETS = [
  ['india', 'south-korea'], ['japan', 'china'], ['new-york', 'london'], ['italy', 'germany'], ['asia', 'west'],
];
const nameOf = (slug) => PROFILED.find((p) => p.slug === slug)?.name || (slug === 'asia' ? 'Asia' : slug === 'west' ? 'Western markets' : slug);

export default function FashionStandards() {
  const pageRef = useRef(null);
  useReveal(pageRef);
  const navigate = useNavigate();
  const hostRef = useRef(null);
  const sceneRef = useRef(null);
  const labelRefs = useRef({});
  const [active, setActive] = useState('south-korea');
  const [hover, setHover] = useState(null);
  const [compare, setCompare] = useState([]);
  const [compareMode, setCompareMode] = useState(false);
  const [webgl, setWebgl] = useState(true);

  const select = (slug) => {
    if (compareMode) {
      setCompare((c) => (c.includes(slug) ? c.filter((x) => x !== slug) : [...c, slug].slice(-4)));
    } else {
      setActive(slug);
    }
    sceneRef.current?.focus(slug);
  };

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setWebgl(false); return undefined; }
    let cancelled = false;
    import('../three/globeScene').then(({ default: start }) => {
      if (cancelled) return;
      const handle = start({ host, places: PROFILED, labels: labelRefs.current, onSelect: (s) => selectRef.current(s), onHover: setHover });
      if (!handle) { setWebgl(false); return; }
      sceneRef.current = handle;
      handle.focus('south-korea');
    }).catch(() => setWebgl(false));
    return () => { cancelled = true; sceneRef.current?.dispose(); sceneRef.current = null; };
  }, []);

  // Keep the latest select() for clicks coming from the scene.
  const selectRef = useRef(select);
  useEffect(() => { selectRef.current = select; });

  useEffect(() => { sceneRef.current?.setSelection(compareMode ? compare : [active]); }, [compare, compareMode, active]);

  const current = PROFILED.find((p) => p.slug === active);
  const activeImgs = useLiveImages('place', active, 5);

  return (
    <div className="fs" ref={pageRef}>
      <section className="fs-hero">
        <div className="fs-hero__type" aria-hidden="true">
          <span>FASHION</span><span>STANDARDS</span>
        </div>
        <div className="fs-globe" ref={hostRef}>
          {!webgl && <p className="fs-globe__fallback">The interactive globe needs WebGL. Every place is listed below.</p>}
          <div className="fs-globe__labels">
            {PROFILED.map((p) => (
              <button
                key={p.slug}
                type="button"
                ref={(el) => { labelRefs.current[p.slug] = el; }}
                className={`fs-label ${active === p.slug && !compareMode ? 'is-active' : ''} ${compare.includes(p.slug) && compareMode ? 'is-picked' : ''} ${hover === p.slug ? 'is-hover' : ''} ${p.kind === 'city' ? 'is-city' : ''}`}
                onClick={() => select(p.slug)}
                tabIndex={webgl ? 0 : -1}
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>

        <aside className="fs-panel" aria-live="polite">
          <div className="fs-panel__modes">
            <button type="button" className={!compareMode ? 'is-on' : ''} onClick={() => setCompareMode(false)}>Explore</button>
            <button type="button" className={compareMode ? 'is-on' : ''} onClick={() => setCompareMode(true)}><GitCompareArrows size={14} /> Compare</button>
          </div>
          {!compareMode && current && (
            <div className="fs-panel__body" key={current.slug}>
              <LivePhoto className="fs-panel__photo" images={activeImgs.images} loading={activeImgs.loading} label={current.name} base={current.image} />
              <p className="tt-label">{current.kicker}</p>
              <h1 className="fs-panel__name">{current.name}</h1>
              <p className="fs-panel__headline">{current.headline}</p>
              <p className="fs-panel__intro">{current.intro}</p>
              <Link to={`/trends/standards/${current.slug}`} className="tt-btn tt-btn--cream">Enter {current.name} <ArrowRight size={14} /></Link>
            </div>
          )}
          {compareMode && (
            <div className="fs-panel__body">
              <p className="tt-label">Pick two to four places on the globe or below</p>
              <div className="fs-picked">
                {compare.length ? compare.map((s) => (
                  <button key={s} type="button" className="tt-chip is-on" onClick={() => setCompare((c) => c.filter((x) => x !== s))}>{nameOf(s)} <X size={12} /></button>
                )) : <p className="tt-empty">Nothing picked yet.</p>}
              </div>
              <button
                type="button"
                className="tt-btn tt-btn--cream"
                disabled={compare.length < 2}
                onClick={() => navigate(`/trends/standards/compare?places=${compare.join(',')}`)}
              >
                Compare {compare.length >= 2 ? compare.map(nameOf).join(' · ') : ''} <ArrowRight size={14} />
              </button>
              <p className="tt-label fs-panel__presets-label">Or try</p>
              <div className="fs-presets">
                {PRESETS.map((pair) => (
                  <Link key={pair.join()} to={`/trends/standards/compare?places=${pair.join(',')}`} className="tt-pill-link">{pair.map(nameOf).join(' vs ')}</Link>
                ))}
              </div>
            </div>
          )}
          <p className="fs-panel__hint">Drag to spin · click a place</p>
        </aside>
      </section>

      <section className="fs-list">
        {['asia', 'west'].map((region) => (
          <div key={region} className="fs-list__region reveal">
            <p className="tt-label">{REGIONS[region]}</p>
            <ol>
              {PROFILED.filter((p) => p.region === region).map((p, i) => (
                <li key={p.slug}>
                  <Link to={`/trends/standards/${p.slug}`} className="fs-row" onMouseEnter={() => sceneRef.current?.focus(p.slug)}>
                    <span className="fs-row__n">{String(i + 1).padStart(2, '0')}</span>
                    <span className="fs-row__name">{p.name}{p.kind === 'city' && <small>city</small>}</span>
                    <span className="fs-row__headline">{p.headline}</span>
                    <span className="fs-row__img"><img src={p.image} alt="" loading="lazy" /></span>
                    <ArrowRight size={18} strokeWidth={1.2} />
                  </Link>
                </li>
              ))}
            </ol>
            <Link to={`/trends/standards/${region}`} className="tt-link">{REGIONS[region]} overview <ArrowRight size={13} /></Link>
          </div>
        ))}
      </section>
    </div>
  );
}
