import { ArrowUpRight } from 'lucide-react';
import { placeBySlug } from '../content/locations';

const FALLBACK_IMG = '/images/editorial/studio-street-black.jpg';

/**
 * Magazine-style grid of articles. Real articles link out to the publisher
 * and show source and date; placeholder entries (frontend phase) are
 * labelled and inert. Articles without a usable photo show the editorial photo.
 */
export default function NewsGrid({ items, loading, emptyText = 'No recent coverage from tracked publications.', variant = 'magazine' }) {
  if (loading) {
    return <div className={`tt-news tt-news--${variant}`}>{Array.from({ length: 4 }, (_, i) => <div key={i} className="tt-news__card tt-skeleton" />)}</div>;
  }
  if (!items?.length) return <p className="tt-empty">{emptyText}</p>;

  return (
    <div className={`tt-news tt-news--${variant}`}>
      {items.map((item, i) => {
        const Tag = item.url ? 'a' : 'div';
        const linkProps = item.url ? { href: item.url, target: '_blank', rel: 'noreferrer noopener' } : {};
        return (
          <Tag key={item.id} className={`tt-news__card ${i === 0 ? 'is-lead' : ''} ${item.placeholder ? 'is-placeholder' : ''}`} {...linkProps}>
            <div className="tt-news__image">
              <img
                src={item.imageUrl || FALLBACK_IMG}
                alt=""
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={(e) => { if (!e.currentTarget.src.endsWith(FALLBACK_IMG)) e.currentTarget.src = FALLBACK_IMG; }}
              />
              {item.placeholder && <span className="tt-news__flag">Layout preview</span>}
            </div>
            <div className="tt-news__meta">
              <span>{item.sourceName}</span>
              {item.publishedAt && <time dateTime={item.publishedAt}>{new Date(item.publishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</time>}
              {item.places?.length > 0 && <span className="tt-news__place">{item.places.filter((p) => placeBySlug(p)).slice(0, 2).map((p) => placeBySlug(p).name).join(' · ')}</span>}
            </div>
            <h4 className="tt-news__title">{item.title}{item.url && <ArrowUpRight size={14} strokeWidth={1.5} />}</h4>
            {item.summary && <p className="tt-news__summary">{item.summary}</p>}
          </Tag>
        );
      })}
    </div>
  );
}
