import { useEffect, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

/**
 * A live photo (or a slow crossfade through several): today's publisher
 * photos for a trend or place, or licensed Commons photos when publishers
 * have none. Every image shows where it is from and links there. Images
 * that fail to load are dropped. With nothing to show, an honest empty
 * panel appears instead of a stand-in picture, unless the page passes its
 * own editorial photo as `base`, which then leads the rotation.
 */
export default function LivePhoto({
  images = [], loading = false, label = '', className = '', rotate = 6500, credit = true, position = 'center 25%', eager = false, base = null,
}) {
  // The page's own editorial photo leads; today's live photos rotate in after it.
  images = base ? [{ url: base, alt: '', origin: 'editorial' }, ...images.filter((i) => i.url !== base)] : images;
  const [failed, setFailed] = useState(() => new Set());
  const [index, setIndex] = useState(0);
  const usable = images.filter((img) => !failed.has(img.url));

  useEffect(() => {
    if (usable.length < 2 || !rotate) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const t = setInterval(() => setIndex((i) => (i + 1) % usable.length), rotate);
    return () => clearInterval(t);
  }, [usable.length, rotate]);

  const current = usable.length ? usable[index % usable.length] : null;

  if (loading && !usable.length && !base) return <div className={`tt-live tt-live--loading tt-skeleton ${className}`} aria-hidden="true" />;

  if (!current) {
    return (
      <div className={`tt-live tt-live--empty ${className}`} role="img" aria-label={`No current photo of ${label}`}>
        <span className="tt-live__word">{label}</span>
        <span className="tt-live__note">No current photo in today&rsquo;s sources</span>
      </div>
    );
  }

  return (
    <figure className={`tt-live ${className}`}>
      {usable.map((img, i) => (
        <img
          key={img.url}
          src={img.url}
          alt={img.alt || label}
          className={i === index % usable.length ? 'is-on' : ''}
          style={{ objectPosition: position }}
          loading={eager || i === 0 ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={() => setFailed((f) => new Set(f).add(img.url))}
        />
      ))}
      {credit && current.origin !== 'editorial' && (
        <figcaption className="tt-live__credit">
          <a href={current.link} target="_blank" rel="noreferrer noopener" title={current.title}>
            {current.origin === 'commons' ? 'Wikimedia Commons · ' : ''}{current.credit}
            {current.publishedAt && current.origin === 'publisher' && ` · ${new Date(current.publishedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`}
            <ArrowUpRight size={11} />
          </a>
          {usable.length > 1 && <span className="tt-live__dots" aria-hidden="true">{usable.map((img, i) => <i key={img.url} className={i === index % usable.length ? 'is-on' : ''} />)}</span>}
        </figcaption>
      )}
    </figure>
  );
}
