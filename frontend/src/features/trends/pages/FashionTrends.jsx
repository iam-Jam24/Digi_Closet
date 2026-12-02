import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, LineChart, Columns2, Search, Globe2, Newspaper, History } from 'lucide-react';
import useReveal from '../../../hooks/useReveal';
import { CATEGORIES, COLOUR_RECORD, TRENDS, trendBySlug } from '../content/trends';
import { EDITIONS, EDITION_NOTES, LOCATIONS } from '../content/locations';
import { useAttention } from '../data/hooks';
import { analyse, formatViews, yearly } from '../data/analysis';
import { useLiveImages, useLiveImagesBatch, useNews, formatRefreshed } from '../data/live';
import LivePhoto from '../components/LivePhoto';
import TrendChart, { SERIES_COLOURS } from '../components/TrendChart';
import TrendDossier from '../components/TrendDossier';
import NewsGrid from '../components/NewsGrid';
import { Chips, DataNote, Marquee, Sparkline, StatusBadge, Skeleton } from '../components/ui';


const FIRST_YEAR = 2016;
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: THIS_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);

// Publications the live feed reads (connected in the backend phase).
const PUBLICATIONS = ['Vogue', 'British Vogue', 'Vogue India', 'Vogue Korea', 'Vogue Japan', 'Vogue Italia', 'Vogue Germany', 'Vogue France',
  'WWD', 'WWD Japan', 'The Guardian', 'Harper\'s Bazaar', 'Elle', 'Fashionista', 'Hypebeast', 'Highsnobiety',
  'Dazed', 'Allure', 'Who What Wear', 'The Hindu', 'Hindustan Times', 'The Indian Express', 'South China Morning Post', 'The Korea Herald'];

const NEWS_TOPICS = [
  { value: 'all', label: 'Everything' }, { value: 'runway', label: 'Runway & fashion weeks' }, { value: 'street-style', label: 'Street style' },
  { value: 'beauty', label: 'Beauty' }, { value: 'footwear', label: 'Footwear' }, { value: 'accessories', label: 'Accessories' }, { value: 'industry', label: 'Industry' },
];

export default function FashionTrends() {
  const pageRef = useRef(null);
  useReveal(pageRef);
  const [params, setParams] = useSearchParams();
  const openSlug = params.get('trend');
  const openTrend = openSlug ? trendBySlug(openSlug) : null;
  const openDossier = useCallback((slug) => setParams((p) => { p.set('trend', slug); return p; }, { replace: false }), [setParams]);
  const closeDossier = useCallback(() => setParams((p) => { p.delete('trend'); return p; }), [setParams]);

  // ----- Decade explorer state -----
  const [category, setCategory] = useState('aesthetics');
  const inCategory = useMemo(() => TRENDS.filter((t) => t.category === category), [category]);
  const [picked, setPicked] = useState(() => TRENDS.filter((t) => t.category === 'aesthetics').slice(0, 4).map((t) => t.slug));
  const [view, setView] = useState('lines');
  const [scale, setScale] = useState('index');
  const [range, setRange] = useState([FIRST_YEAR, THIS_YEAR]);
  const [edition, setEdition] = useState('en');
  const [focus, setFocus] = useState(null);
  const [yearA, setYearA] = useState(2019);
  const [yearB, setYearB] = useState(THIS_YEAR - 1);

  const chooseCategory = (slug) => {
    setCategory(slug);
    setPicked(TRENDS.filter((t) => t.category === slug).slice(0, 4).map((t) => t.slug));
  };

  const pickedTrends = useMemo(() => picked.map(trendBySlug).filter(Boolean), [picked]);
  const attention = useAttention(pickedTrends, edition);

  const series = pickedTrends.map((t, i) => ({
    slug: t.slug, name: t.name, colour: SERIES_COLOURS[i % SERIES_COLOURS.length],
    points: attention.data[t.slug]?.points || [], missing: attention.data[t.slug]?.missing,
    annotations: edition === 'en' ? t.annotations : [],
  }));

  // ----- Movers across the whole catalogue (English edition) -----
  const all = useAttention(TRENDS.filter((t) => t.category !== 'colours'), 'en');
  const movers = useMemo(() => TRENDS
    .map((t) => ({ trend: t, r: all.data[t.slug], a: all.data[t.slug] ? analyse(all.data[t.slug].points) : null }))
    .filter((m) => m.a?.momentum != null), [all.data]);
  const rising = [...movers].filter((m) => m.a.momentum > 1).sort((p, q) => q.a.momentum - p.a.momentum).slice(0, 6);
  const cooling = [...movers].filter((m) => m.a.momentum < 1).sort((p, q) => p.a.momentum - q.a.momentum).slice(0, 6);
  const loadedCount = Object.keys(all.data).length;
  const trackedCount = TRENDS.filter((t) => t.category !== 'colours').length;

  // ----- Live photos and news (backend: publisher feeds, refreshed daily) -----
  const hero = useLiveImages('topic', 'runway', 6);
  const moverSlugs = all.loading ? [] : [...rising.slice(0, 3), ...cooling.slice(0, 3)].map((m) => m.trend.slug);
  const moverImgs = useLiveImagesBatch('trend', moverSlugs, 2);
  const risingImgs = rising.slice(0, 3).flatMap((m) => moverImgs.map[m.trend.slug] || []);
  const coolingImgs = cooling.slice(0, 3).flatMap((m) => moverImgs.map[m.trend.slug] || []);
  const cardTrends = pickedTrends;
  const cardImgs = useLiveImagesBatch('trend', cardTrends.map((t) => t.slug), 1);

  const [topic, setTopic] = useState('all');
  const [query, setQuery] = useState('');
  const [q, setQ] = useState('');
  useEffect(() => { const t = setTimeout(() => setQ(query.trim()), 350); return () => clearTimeout(t); }, [query]);
  const news = useNews({ topic, q, limit: 13 });

  // ----- Around the world -----
  const [country, setCountry] = useState('south-korea');
  const [city, setCity] = useState('seoul');
  const countryObj = LOCATIONS.find((c) => c.slug === country);
  const localTrends = useMemo(() => TRENDS.filter((t) => ['aesthetics', 'clothing', 'footwear', 'streetwear', 'beauty', 'heritage'].includes(t.category)), []);
  const local = useAttention(localTrends, countryObj.edition);
  const localMovers = localTrends
    .map((t) => ({ trend: t, r: local.data[t.slug], a: local.data[t.slug] && !local.data[t.slug].missing ? analyse(local.data[t.slug].points) : null }))
    .filter((m) => m.a?.momentum != null)
    .sort((p, q) => q.a.momentum - p.a.momentum)
    .slice(0, 5);
  const cityNews = useNews({ place: city, limit: 4 });
  const cityImgs = useLiveImages('place', city, 6);
  const cityName = countryObj.cities.find((c) => c.slug === city)?.name;

  return (
    <div className="ft" ref={pageRef}>
      {/* ---------- Hero ---------- */}
      <header className="ft-hero">
        <LivePhoto className="ft-hero__img" images={hero.images} loading={hero.loading} label="Runway" position="center 22%" eager base="/images/editorial/studio-street-black.jpg" />
        <div className="ft-hero__shade" />
        <div className="ft-hero__content">
          <span className="tt-pill">Built on real attention data</span>
          <h1 className="ft-hero__title">The Decade<br /><em>in Fashion</em></h1>
          <p className="ft-hero__lede">
            Ten years of how the world looked up aesthetics, silhouettes, shoes and labels, month by month,
            with the story behind every rise, fall and comeback.
          </p>
        </div>
      </header>

      {/* ---------- Index card (overlaps the hero) ---------- */}
      <section className="ft-index reveal" aria-label="In this edition">
        <h2 className="ft-index__title">Reading fashion&rsquo;s past<br />and present, <em>together.</em></h2>
        <div className="ft-index__cols">
          {[
            { href: '#decade', icon: History, title: 'The Decade', text: 'Interactive monthly attention for 50 trends since 2016. Compare years, markets and categories.', cta: 'Explore the graphs' },
            { href: '#now', icon: Newspaper, title: 'Right Now', text: 'What is rising and cooling this season, and the latest from fashion publications.', cta: 'See what is moving' },
            { href: '#world', icon: Globe2, title: 'Around the World', text: 'Seoul to Milan: how attention differs by language market, city by city.', cta: 'Pick a city' },
          ].map(({ href, icon: Icon, title, text, cta }) => (
            <a key={href} href={href} className="ft-index__col">
              <Icon size={22} strokeWidth={1.2} />
              <h3>{title}</h3>
              <p>{text}</p>
              <span className="tt-link">{cta} <ArrowRight size={13} /></span>
            </a>
          ))}
        </div>
      </section>

      {/* ---------- The Decade ---------- */}
      <section id="decade" className="ft-decade">
        <div className="ft-decade__intro reveal">
          <p className="tt-label">01 · The Decade</p>
          <h2 className="tt-h2">How attention moved,<br /><em>month by month.</em></h2>
          <p>
            Each line is the number of people reading a trend&rsquo;s Wikipedia article each month since January 2016.
            Hover to read exact values, click a line for its full story. Dots mark documented events.
          </p>
          <DataNote>
            Measures <b>attention</b> (article pageviews, Wikimedia REST API), not sales, search volume or social engagement.
            Index view scales each line to its own peak = 100 so small and large topics can be compared by shape.
          </DataNote>
        </div>

        <div className="ft-controls reveal">
          <div className="ft-controls__row">
            <span className="tt-label">Category</span>
            <Chips label="Category" options={CATEGORIES.map((c) => ({ value: c.slug, label: c.label }))} value={category} onChange={chooseCategory} />
          </div>

          {category !== 'colours' && (
            <>
              <div className="ft-controls__row">
                <span className="tt-label">Trends <small>(up to 6)</small></span>
                <Chips
                  multi
                  label="Trends"
                  options={inCategory.map((t) => ({ value: t.slug, label: t.name }))}
                  value={picked}
                  onChange={(v) => setPicked(v.slice(-6))}
                />
              </div>
              <div className="ft-controls__bar">
                <div className="tt-toggle" role="group" aria-label="View">
                  <button type="button" className={view === 'lines' ? 'is-on' : ''} onClick={() => setView('lines')}><LineChart size={14} /> Lines</button>
                  <button type="button" className={view === 'years' ? 'is-on' : ''} onClick={() => setView('years')}><Columns2 size={14} /> Compare years</button>
                </div>
                {view === 'lines' && (
                  <>
                    <div className="tt-toggle" role="group" aria-label="Scale">
                      <button type="button" className={scale === 'index' ? 'is-on' : ''} onClick={() => setScale('index')}>Index</button>
                      <button type="button" className={scale === 'views' ? 'is-on' : ''} onClick={() => setScale('views')}>Monthly views</button>
                    </div>
                    <label className="tt-inline-select">From
                      <select value={range[0]} onChange={(e) => setRange([Number(e.target.value), Math.max(Number(e.target.value), range[1])])}>
                        {YEARS.map((y) => <option key={y}>{y}</option>)}
                      </select>
                    </label>
                    <label className="tt-inline-select">to
                      <select value={range[1]} onChange={(e) => setRange([Math.min(range[0], Number(e.target.value)), Number(e.target.value)])}>
                        {YEARS.map((y) => <option key={y}>{y}</option>)}
                      </select>
                    </label>
                  </>
                )}
                {view === 'years' && (
                  <>
                    <label className="tt-inline-select">Year A
                      <select value={yearA} onChange={(e) => setYearA(Number(e.target.value))}>{YEARS.map((y) => <option key={y}>{y}</option>)}</select>
                    </label>
                    <label className="tt-inline-select">Year B
                      <select value={yearB} onChange={(e) => setYearB(Number(e.target.value))}>{YEARS.map((y) => <option key={y}>{y}</option>)}</select>
                    </label>
                  </>
                )}
                <label className="tt-inline-select">Market
                  <select value={edition} onChange={(e) => setEdition(e.target.value)}>
                    {['en', 'ko', 'ja', 'zh', 'de', 'it', 'fr'].map((ed) => <option key={ed} value={ed}>{EDITIONS[ed].market}</option>)}
                  </select>
                </label>
              </div>
              {edition !== 'en' && <DataNote>{EDITIONS[edition].label}: {EDITION_NOTES[edition]} Trends without an article in this language show no line.</DataNote>}
            </>
          )}
        </div>

        <div className="ft-stage reveal">
          {category === 'colours' ? (
            <ColourRecord />
          ) : attention.error ? (
            <p className="tt-error">{attention.error}</p>
          ) : attention.loading && !Object.keys(attention.data).length ? (
            <Skeleton height={420} />
          ) : view === 'years' ? (
            <YearCompare series={series} yearA={yearA} yearB={yearB} onSelect={openDossier} />
          ) : (
            <TrendChart series={series} scale={scale} range={range} onSelect={openDossier} focusSlug={focus} onFocus={setFocus} />
          )}
        </div>

        {category !== 'colours' && (
          <div className="ft-cards reveal">
            {cardTrends.map((t) => {
              const r = attention.data[t.slug];
              const a = r ? analyse(r.points) : null;
              const img = cardImgs.map[t.slug]?.[0];
              return (
                <button key={t.slug} type="button" className="ft-card" onClick={() => openDossier(t.slug)}>
                  <LivePhoto className="ft-card__img" images={cardImgs.map[t.slug] || []} loading={cardImgs.loading} label={t.name} credit={false} rotate={0} />
                  {img && <span className="ft-card__credit">Photo: {img.origin === 'commons' ? 'Wikimedia Commons · ' : ''}{img.credit}</span>}
                  <span className="ft-card__top"><span className="tt-label">{t.emerged}</span>{a && <StatusBadge status={a.status} compact />}</span>
                  <span className="ft-card__name">{t.name}</span>
                  <span className="ft-card__text">{t.summary}</span>
                  <span className="tt-link">Full story <ArrowUpRight size={13} /></span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* ---------- Publications marquee ---------- */}
      <Marquee className="ft-marquee" items={PUBLICATIONS} separator="✦" speed={70} />

      {/* ---------- Right now: rising & cooling ---------- */}
      <section id="now" className="ft-now">
        <div className="ft-split reveal">
          <LivePhoto className="ft-split__image ft-split__image--right-curve" images={risingImgs} loading={all.loading || moverImgs.loading} label={rising[0]?.trend.name || 'Rising'} base="/images/editorial/studio-cream-suit-seated.jpg" />
          <div className="ft-split__text">
            <p className="tt-label">02 · Right now</p>
            <h2 className="tt-h2">Rising this season.</h2>
            <p>Trends whose attention over the last three complete months is highest compared with the same months a year earlier, so seasonal swings cancel out.</p>
            <MoverList items={rising} onOpen={openDossier} loading={all.loading && rising.length < 3} />
          </div>
        </div>
        <div className="ft-split ft-split--reverse reveal">
          <LivePhoto className="ft-split__image ft-split__image--left-curve" images={coolingImgs} loading={all.loading || moverImgs.loading} label={cooling[0]?.trend.name || 'Cooling'} base="/images/editorial/leather-jacket-model.jpg" />
          <div className="ft-split__text">
            <p className="tt-label">Losing momentum</p>
            <h2 className="tt-h2">Cooling off.</h2>
            <p>The steepest year-on-year falls. Cooling is not the end: several trends here have returned before.</p>
            <MoverList items={cooling} onOpen={openDossier} loading={all.loading && cooling.length < 3} />
          </div>
        </div>
        <p className="tt-fineprint ft-now__progress">
          {all.loading ? `Reading live data… ${loadedCount} of ${trackedCount} trends` : `Based on ${movers.length} trends with two or more years of data.`}
        </p>

        <div className="ft-news reveal">
          <div className="ft-news__head">
            <div>
              <p className="tt-label">From the publications</p>
              <h2 className="tt-h2">The latest, <em>daily.</em></h2>
              <p className="tt-fineprint">{formatRefreshed(news.refreshedAt)} · from {PUBLICATIONS.length} publications&rsquo; own feeds</p>
            </div>
            <div className="ft-news__tools">
              <label className="tt-search">
                <Search size={14} />
                <input type="search" placeholder="Search headlines" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search headlines" />
              </label>
            </div>
          </div>
          <Chips label="Topic" options={NEWS_TOPICS} value={topic} onChange={setTopic} />
          {news.error ? <p className="tt-error">{news.error}</p> : <NewsGrid items={news.items} loading={news.loading} emptyText="No headlines match. Try another topic or search." />}
        </div>
      </section>

      {/* ---------- Around the world ---------- */}
      <section id="world" className="ft-world">
        <div className="ft-world__head reveal">
          <p className="tt-label">03 · Around the world</p>
          <h2 className="tt-h2">Same decade,<br /><em>different cities.</em></h2>
        </div>
        <div className="ft-world__tabs reveal" role="tablist" aria-label="Country">
          {LOCATIONS.map((c) => (
            <button
              key={c.slug}
              role="tab"
              aria-selected={country === c.slug}
              className={`ft-world__tab ${country === c.slug ? 'is-on' : ''}`}
              onClick={() => { setCountry(c.slug); setCity(c.cities[0].slug); }}
            >
              {c.name}
            </button>
          ))}
        </div>
        <div className="ft-world__body reveal">
          <div className="ft-world__col">
            <div className="ft-world__cities">
              {countryObj.cities.map((c) => (
                <button key={c.slug} type="button" className={`tt-chip ${city === c.slug ? 'is-on' : ''}`} onClick={() => setCity(c.slug)}>{c.name}</button>
              ))}
            </div>
            <h3 className="ft-world__city">{cityName}</h3>
            <p className="tt-label">Rising in {EDITIONS[countryObj.edition].label}</p>
            {local.loading && !localMovers.length ? <Skeleton height={180} /> : localMovers.length ? (
              <ol className="ft-world__movers">
                {localMovers.map((m) => (
                  <li key={m.trend.slug}>
                    <button type="button" onClick={() => openDossier(m.trend.slug)}>
                      <span>{m.trend.name}</span>
                      <Sparkline points={m.r.points.slice(-36)} width={90} height={24} />
                      <b>{m.a.momentum >= 1 ? '+' : ''}{Math.round((m.a.momentum - 1) * 100)}%</b>
                    </button>
                  </li>
                ))}
              </ol>
            ) : <p className="tt-empty">Not enough tracked articles in this language to rank.</p>}
            <DataNote>{EDITION_NOTES[countryObj.edition]} City-level attention data does not exist in this source, so cities share their country&rsquo;s language market.</DataNote>
            <Link to={`/trends/standards/${country}`} className="tt-btn tt-btn--outline">Fashion culture in {countryObj.name} <ArrowRight size={14} /></Link>
          </div>
          <div className="ft-world__col">
            <LivePhoto className="ft-world__photo" images={cityImgs.images} loading={cityImgs.loading} label={cityName} />
            <p className="tt-label">Latest from {cityName}</p>
            <NewsGrid items={cityNews.items} loading={cityNews.loading} variant="list" emptyText={`No recent articles mention ${cityName} in tracked publications.`} />
          </div>
        </div>
      </section>

      {openTrend && <TrendDossier trend={openTrend} onClose={closeDossier} />}
    </div>
  );
}

function MoverList({ items, onOpen, loading }) {
  if (loading) return <Skeleton height={240} />;
  return (
    <ol className="ft-movers">
      {items.map(({ trend, r, a }, i) => (
        <li key={trend.slug}>
          <button type="button" onClick={() => onOpen(trend.slug)}>
            <span className="ft-movers__n">{String(i + 1).padStart(2, '0')}</span>
            <span className="ft-movers__name">{trend.name}<small>{trend.summary}</small></span>
            <Sparkline points={r.points.slice(-36)} width={110} height={30} />
            <span className={`ft-movers__pct ${a.momentum >= 1 ? 'is-up' : 'is-down'}`}>{a.momentum >= 1 ? '+' : ''}{Math.round((a.momentum - 1) * 100)}%</span>
          </button>
        </li>
      ))}
    </ol>
  );
}

function YearCompare({ series, yearA, yearB, onSelect }) {
  const rows = series.map((s) => {
    const ys = yearly(s.points);
    const a = ys.find((y) => y.year === yearA);
    const b = ys.find((y) => y.year === yearB);
    return { ...s, a, b };
  });
  const max = Math.max(1, ...rows.flatMap((r) => [r.a?.views || 0, r.b?.views || 0]));
  return (
    <div className="ft-years">
      <div className="ft-years__legend"><span><i className="is-a" />{yearA}</span><span><i className="is-b" />{yearB}</span></div>
      {rows.map((r) => {
        const change = r.a?.views && r.b?.views ? Math.round((r.b.views / r.a.views - 1) * 100) : null;
        return (
          <button key={r.slug} type="button" className="ft-years__row" onClick={() => onSelect(r.slug)}>
            <span className="ft-years__name">{r.name}</span>
            <span className="ft-years__bars">
              <span className="ft-years__bar is-a" style={{ width: `${((r.a?.views || 0) / max) * 100}%` }}>
                {r.a ? `${formatViews(r.a.views)}/mo${r.a.months < 12 ? ` (${r.a.months} mo)` : ''}` : 'no data'}
              </span>
              <span className="ft-years__bar is-b" style={{ width: `${((r.b?.views || 0) / max) * 100}%` }}>
                {r.b ? `${formatViews(r.b.views)}/mo${r.b.months < 12 ? ` (${r.b.months} mo)` : ''}` : 'no data'}
              </span>
            </span>
            <span className={`ft-years__change ${change > 0 ? 'is-up' : change < 0 ? 'is-down' : ''}`}>{change == null ? '—' : `${change > 0 ? '+' : ''}${change}%`}</span>
          </button>
        );
      })}
      <DataNote>Average monthly views in each year. Partial years show how many months they include.</DataNote>
    </div>
  );
}

function ColourRecord() {
  return (
    <div className="ft-colours">
      <DataNote>{COLOUR_RECORD.note}</DataNote>
      <ol className="ft-colours__list">
        {COLOUR_RECORD.years.map((c) => (
          <li key={c.year}>
            <span className="ft-colours__swatch">{c.hex.map((h) => <i key={h} style={{ background: h }} />)}</span>
            <b>{c.year}</b>
            <span>{c.name}</span>
          </li>
        ))}
      </ol>
      <a className="tt-link" href={COLOUR_RECORD.source.url} target="_blank" rel="noreferrer">{COLOUR_RECORD.source.title} — {COLOUR_RECORD.source.publisher} <ArrowUpRight size={12} /></a>
    </div>
  );
}
