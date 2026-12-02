import { useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Thermometer, Droplets, CloudRain } from 'lucide-react';
import useReveal from '../../../hooks/useReveal';
import { COMPARE_DIMENSIONS, SECTIONS, standardBySlug } from '../content/standards';
import { EDITIONS, EDITION_NOTES, placeBySlug } from '../content/locations';
import { TRENDS } from '../content/trends';
import { useAttention, useClimate } from '../data/hooks';
import { analyse } from '../data/analysis';
import { useLiveImages, useNews, formatRefreshed } from '../data/live';
import LivePhoto from '../components/LivePhoto';
import ClimateChart from '../components/ClimateChart';
import NewsGrid from '../components/NewsGrid';
import { DataNote, Skeleton, SourceList, Sparkline } from '../components/ui';

const HERITAGE_AND_STYLE = TRENDS.filter((t) => ['aesthetics', 'clothing', 'footwear', 'beauty', 'heritage', 'streetwear'].includes(t.category));

export default function StandardsLocation() {
  const { slug } = useParams();
  const profile = standardBySlug(slug);
  const pageRef = useRef(null);
  useReveal(pageRef);
  const place = placeBySlug(slug);
  const climatePlace = place?.kind === 'country' ? place.cities[0] : place;
  const climate = useClimate(climatePlace || { lat: 0, lon: 0 });
  const edition = place?.edition || 'en';
  const attention = useAttention(profile?.region ? [] : HERITAGE_AND_STYLE, edition);
  const [section, setSection] = useState('culture');
  const live = useLiveImages('place', slug, 10);
  const news = useNews({ place: slug, limit: 8 });

  if (!profile) return <Navigate to="/trends/standards" replace />;

  const name = profile.region ? (slug === 'asia' ? 'Asia' : 'Western markets') : place.name;
  const parent = profile.parent ? standardBySlug(profile.parent) : null;
  const movers = HERITAGE_AND_STYLE
    .map((t) => ({ t, r: attention.data[t.slug] }))
    .filter((x) => x.r && !x.r.missing)
    .map((x) => ({ ...x, a: analyse(x.r.points) }))
    .filter((x) => x.a.momentum != null)
    .sort((p, q) => q.a.momentum - p.a.momentum)
    .slice(0, 6);
  const sectionList = SECTIONS.filter((s) => profile.sections[s.key]?.length);

  return (
    <div className="fsl" ref={pageRef}>
      <header className="fsl-hero">
        <LivePhoto className="fsl-hero__img" images={live.images.slice(0, 5)} loading={live.loading} label={name} eager base={profile.image} />
        <div className="fsl-hero__shade" />
        <Link to="/trends/standards" className="fsl-back"><ArrowLeft size={14} /> All places</Link>
        <div className="fsl-hero__text">
          <p className="tt-label">{profile.kicker}</p>
          <h1 className="fsl-hero__name">{name}</h1>
          <p className="fsl-hero__headline">{profile.headline}</p>
        </div>
      </header>

      {!profile.region && (
        <div className="fsl-stats">
          {climate.loading ? <Skeleton height={56} /> : climate.data ? (() => {
            const temps = climate.data.months.map((m) => m.temp).filter((v) => v != null);
            const rain = climate.data.months.reduce((s, m) => s + (m.rain || 0), 0);
            const hum = climate.data.months.map((m) => m.humidity).filter((v) => v != null);
            return (
              <>
                <span><Thermometer size={16} strokeWidth={1.3} /><b>{Math.round(Math.min(...temps))}° – {Math.round(Math.max(...temps))}°C</b> monthly mean range</span>
                <span><CloudRain size={16} strokeWidth={1.3} /><b>{Math.round(rain)} mm</b> rain in the last 12 months</span>
                <span><Droplets size={16} strokeWidth={1.3} /><b>{Math.round(hum.reduce((a, b) => a + b, 0) / hum.length)}%</b> average humidity</span>
                <span className="fsl-stats__src">{climatePlace.name} · observed {climate.data.period.start} to {climate.data.period.end} · Open-Meteo</span>
              </>
            );
          })() : <span>Climate data unavailable right now.</span>}
        </div>
      )}

      <section className="fsl-intro reveal">
        <p className="fsl-intro__lede">{profile.intro}</p>
        {parent && <p className="tt-fineprint">This city sits within <Link to={`/trends/standards/${parent.slug}`} className="tt-link">{placeBySlug(parent.slug).name}</Link>; read both for the full picture.</p>}
      </section>

      {sectionList.length > 0 && (
        <section className="fsl-sections">
          <nav className="fsl-tabs" aria-label="Topics">
            {sectionList.map((s, i) => (
              <button key={s.key} type="button" className={section === s.key ? 'is-on' : ''} onClick={() => setSection(s.key)}>
                <span>{String(i + 1).padStart(2, '0')}</span>{s.label}
              </button>
            ))}
          </nav>
          <div className="fsl-points" key={section}>
            {profile.sections[section].map((pt, i) => (
              <article key={pt.h} className="fsl-point" style={{ '--i': i }}>
                <h3>{pt.h}</h3>
                <p>{pt.p}</p>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="fsl-glance reveal">
        <h2 className="tt-h2">At a glance</h2>
        <dl className="fsl-glance__grid">
          {COMPARE_DIMENSIONS.map((d) => (
            <div key={d.key}><dt>{d.label}</dt><dd>{profile.compare[d.key]}</dd></div>
          ))}
        </dl>
        <Link to={`/trends/standards/compare?places=${slug},${slug === 'india' ? 'south-korea' : 'india'}`} className="tt-btn tt-btn--outline">Compare {name} with another place <ArrowRight size={14} /></Link>
      </section>

      {profile.evolution.length > 0 && (
        <section className="fsl-evolution reveal">
          <h2 className="tt-h2">How it changed</h2>
          <ol className="fsl-timeline">
            {profile.evolution.map((e) => (
              <li key={e.era}><span className="fsl-timeline__era">{e.era}</span><p>{e.text}</p></li>
            ))}
          </ol>
        </section>
      )}

      {!profile.region && (
        <section className="fsl-data reveal">
          <div>
            <h2 className="tt-h2">Climate shapes the wardrobe</h2>
            {climate.data ? <ClimateChart series={[{ name: climatePlace.name, months: climate.data.months, colour: '#E6D6B8' }]} /> : climate.loading ? <Skeleton height={260} /> : <p className="tt-empty">Unavailable.</p>}
            <DataNote>Observed monthly mean temperature (line) and rainfall (bars) for {climatePlace.name} over the last twelve complete months, from Open-Meteo&rsquo;s ERA5-based historical weather API.</DataNote>
          </div>
          <div>
            <h2 className="tt-h2">Rising in {EDITIONS[edition].label}</h2>
            {attention.loading && !movers.length ? <Skeleton height={260} /> : movers.length ? (
              <ol className="ft-world__movers">
                {movers.map(({ t, r, a }) => (
                  <li key={t.slug}>
                    <Link to={`/trends/fashion?trend=${t.slug}`}>
                      <span>{t.name}</span>
                      <Sparkline points={r.points.slice(-36)} width={90} height={24} />
                      <b>{a.momentum >= 1 ? '+' : ''}{Math.round((a.momentum - 1) * 100)}%</b>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : <p className="tt-empty">Not enough tracked articles in this language to rank.</p>}
            <DataNote>Year-on-year change in Wikipedia attention for tracked trends. {EDITION_NOTES[edition]}</DataNote>
          </div>
        </section>
      )}

      {live.images.length > 5 && (
        <section className="fsl-gallery reveal" aria-label={`Current fashion photos from ${name}`}>
          <h2 className="tt-h2">Seen this week</h2>
          <div className="fsl-gallery__strip">
            {live.images.slice(5).map((img) => (
              <a key={img.url} href={img.link} target="_blank" rel="noreferrer noopener" className="tt-dossier__thumb" title={img.title}>
                <img src={img.url} alt={img.alt || name} loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }} />
                <span>{img.origin === 'commons' ? 'Commons · ' : ''}{img.credit}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      <section className="fsl-news reveal">
        <h2 className="tt-h2">Latest from {name}</h2>
        <p className="tt-fineprint">{formatRefreshed(news.refreshedAt)} · articles that mention {name}, or from its own editions</p>
        {news.error ? <p className="tt-error">{news.error}</p> : <NewsGrid items={news.items} loading={news.loading} emptyText={`No recent articles mention ${name} in tracked publications.`} />}
      </section>

      <footer className="fsl-foot">
        <SourceList sources={profile.sources} reviewed="2 Dec 2026" />
      </footer>
    </div>
  );
}
