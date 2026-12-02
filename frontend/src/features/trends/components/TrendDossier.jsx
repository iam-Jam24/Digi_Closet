import { useEffect, useRef } from 'react';
import { X, ArrowUpRight } from 'lucide-react';
import { analyse, durabilityNote, formatMonth, formatViews, seasonality } from '../data/analysis';
import { useEditions, useSummary } from '../data/hooks';
import { wikipediaUrl } from '../data/sources';
import { EDITIONS, EDITION_NOTES } from '../content/locations';
import { CATEGORIES } from '../content/trends';
import { DataNote, SourceList, Sparkline, StatusBadge, Skeleton } from './ui';
import LivePhoto from './LivePhoto';
import NewsGrid from './NewsGrid';
import { useLiveImages, useNews, formatRefreshed } from '../data/live';

const COMPARE_EDITIONS = ['en', 'ko', 'ja', 'zh', 'de', 'it', 'fr'];
const MONTHS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

/** Full-screen story for one trend: background, real attention data, sources. */
export default function TrendDossier({ trend, onClose }) {
  const panelRef = useRef(null);
  const summary = useSummary(trend?.titles[0]);
  const editions = useEditions(trend, COMPARE_EDITIONS);
  const live = useLiveImages('trend', trend?.slug, 8);
  const coverage = useNews({ trend: trend?.slug, limit: 6 });

  useEffect(() => {
    if (!trend) return undefined;
    const prev = document.activeElement;
    panelRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [trend, onClose]);

  if (!trend) return null;

  // Today's photos of the look first; the Wikipedia lead image only as a last resort.
  const photos = [
    ...live.images,
    ...(summary.data?.image ? [{ url: summary.data.image, alt: `${trend.name}, Wikipedia`, credit: 'Wikipedia / Wikimedia Commons', link: summary.data.url, origin: 'wikipedia' }] : []),
  ];

  const en = editions.data.en;
  const a = en ? analyse(en.points) : null;
  const season = en?.points?.length >= 24 ? seasonality(en.points) : null;
  const strongest = season ? season.reduce((m, s) => (s.ratio > m.ratio ? s : m)) : null;
  const category = CATEGORIES.find((c) => c.slug === trend.category)?.label;

  // Where attention is growing fastest, comparing editions with real data.
  const ranked = COMPARE_EDITIONS
    .map((ed) => ({ ed, r: editions.data[ed], a: editions.data[ed] ? analyse(editions.data[ed].points) : null }))
    .filter((x) => x.r && !x.r.missing && x.a?.momentum != null)
    .sort((p, q) => q.a.momentum - p.a.momentum);

  const dataSources = [
    ...trend.sources,
    ...(en?.articles || []).map((t) => ({ title: `Monthly pageviews for “${t}” — Wikimedia REST API`, url: `https://pageviews.wmcloud.org/?project=en.wikipedia.org&platform=all-access&agent=user&range=all-time&pages=${encodeURIComponent(t.replace(/ /g, '_'))}` })),
  ];

  return (
    <div className="tt-dossier" role="dialog" aria-modal="true" aria-labelledby="tt-dossier-title">
      <div className="tt-dossier__backdrop" onClick={onClose} />
      <article className="tt-dossier__panel" ref={panelRef} tabIndex={-1}>
        <button type="button" className="tt-dossier__close" onClick={onClose} aria-label="Close"><X size={20} strokeWidth={1.4} /></button>

        <header className="tt-dossier__hero">
          <LivePhoto className="tt-dossier__image" images={photos} loading={live.loading && summary.loading} label={trend.name} eager />
          <div className="tt-dossier__intro">
            <p className="tt-label">{category} · emerged {trend.emerged}</p>
            <h2 id="tt-dossier-title" className="tt-dossier__title">{trend.name}</h2>
            <p className="tt-dossier__summary">{trend.summary}</p>
            <div className="tt-dossier__status">
              {a ? <StatusBadge status={a.status} /> : <Skeleton height={26} className="tt-skeleton--pill" />}
              {a?.peak && <span>Peak attention {formatMonth(a.peak.month)} · {formatViews(a.peak.views)} views</span>}
            </div>
          </div>
        </header>

        <div className="tt-dossier__body">
          <section className="tt-dossier__story">
            <h3>Background</h3>
            <p>{trend.background}</p>
            <h3>What made it popular</h3>
            <ul className="tt-list">{trend.influences.map((i) => <li key={i}>{i}</li>)}</ul>
            <h3>How people style it</h3>
            <p>{trend.styling}</p>
            <h3>What sets it apart</h3>
            <p>{trend.different}</p>
          </section>

          <aside className="tt-dossier__data">
            <h3>Growing, or just a moment?</h3>
            {a ? <p className="tt-dossier__verdict">{durabilityNote(a)}</p> : <Skeleton height={60} />}
            {en?.points?.length > 0 && (
              <div className="tt-dossier__spark">
                <Sparkline points={en.points} width={320} height={70} />
                <span>{formatMonth(en.points[0].month)} – {formatMonth(en.points.at(-1).month)}</span>
              </div>
            )}
            {strongest && (
              <div className="tt-season" aria-label="Average attention by calendar month">
                {season.map((s) => (
                  <span key={s.month} style={{ '--h': Math.min(1.6, s.ratio) / 1.6 }} className={s === strongest ? 'is-peak' : ''} title={`${Math.round(s.ratio * 100)}% of the monthly average`}>
                    <i />{MONTHS[s.month - 1]}
                  </span>
                ))}
              </div>
            )}
            {trend.annotations?.length > 0 && (
              <ul className="tt-annotations">
                {trend.annotations.map((n) => <li key={n.month}><b>{formatMonth(n.month)}</b> {n.note}</li>)}
              </ul>
            )}
            <DataNote>
              Monthly views of the English Wikipedia article{en?.articles?.length > 1 ? 's (current and former titles summed)' : ''}: a measure of how many people looked this up, not of sales or how many people wear it.
            </DataNote>
          </aside>
        </div>

        {live.images.length > 1 && (
          <section className="tt-dossier__gallery" aria-label={`Current photos of ${trend.name}`}>
            {live.images.slice(0, 8).map((img) => (
              <a key={img.url} href={img.link} target="_blank" rel="noreferrer noopener" className="tt-dossier__thumb" title={img.title}>
                <img src={img.url} alt={img.alt || trend.name} loading="lazy" referrerPolicy="no-referrer" onError={(e) => { e.currentTarget.parentElement.style.display = 'none'; }} />
                <span>{img.origin === 'commons' ? 'Commons · ' : ''}{img.credit}</span>
              </a>
            ))}
          </section>
        )}

        <section className="tt-dossier__coverage">
          <div className="tt-dossier__world-head">
            <h3>Latest coverage</h3>
            <p className="tt-fineprint">{formatRefreshed(coverage.refreshedAt)} · articles from fashion publications that mention {trend.name}</p>
          </div>
          <NewsGrid items={coverage.items} loading={coverage.loading} variant="list" emptyText={`No tracked publication has mentioned ${trend.name} in the archive yet.`} />
        </section>

        <section className="tt-dossier__world">
          <div className="tt-dossier__world-head">
            <h3>Attention by language market</h3>
            {ranked[0] && <p>Fastest year-on-year growth: <b>{EDITIONS[ranked[0].ed].market}</b> ({Math.round((ranked[0].a.momentum - 1) * 100)}%).</p>}
          </div>
          <div className="tt-editions">
            {COMPARE_EDITIONS.map((ed) => {
              const r = editions.data[ed];
              const ea = r && !r.missing ? analyse(r.points) : null;
              return (
                <div key={ed} className={`tt-edition ${r?.missing ? 'is-missing' : ''}`}>
                  <p className="tt-edition__name">{EDITIONS[ed].market}</p>
                  {!r ? <Skeleton height={44} /> : r.missing ? (
                    <p className="tt-edition__none">No article in {EDITIONS[ed].label}</p>
                  ) : (
                    <>
                      <Sparkline points={r.points} width={150} height={40} />
                      <div className="tt-edition__meta">
                        <StatusBadge status={ea.status} compact />
                        <a href={wikipediaUrl(ed, r.articles[0])} target="_blank" rel="noreferrer" title={EDITION_NOTES[ed]}>
                          {r.articles[0]} <ArrowUpRight size={11} />
                        </a>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <DataNote>Each small chart is scaled to its own peak. Languages are not countries: {EDITION_NOTES.zh} {EDITION_NOTES.en}</DataNote>
        </section>

        <footer className="tt-dossier__foot">
          <SourceList sources={dataSources} reviewed="2 Dec 2026" />
          {en?.fetchedAt && <p className="tt-fineprint">Data through {formatMonth(en.points.at(-1)?.month || '2016-01')} · fetched {new Date(en.fetchedAt).toLocaleString()}</p>}
        </footer>
      </article>
    </div>
  );
}
