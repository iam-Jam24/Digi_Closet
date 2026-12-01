import { useEffect, useRef } from 'react';

/**
 * Interactive fashion photo: a magnifying lens follows the pointer, a scan
 * line sweeps the photo (faster while `busy`), the card tilts towards the
 * pointer, and labels mark the pieces in it. Used in the Reverse Fashion
 * Search hero and on its Finds overview card (`variant="card"`).
 *
 * The three.js scene is loaded on demand (rfsShowcaseScene.js). Until then,
 * without WebGL, or with reduced motion, the plain photo shows.
 */

// Pieces in the hero photo, positioned as fractions of the image.
const HOTSPOTS = [
  { label: 'Striped polo top', x: 0.44, y: 0.4, side: 'left' },
  { label: 'Cross pendant', x: 0.5, y: 0.25, side: 'right' },
  { label: 'Round glasses', x: 0.79, y: 0.09, side: 'left' },
  { label: 'Shoulder bag', x: 0.86, y: 0.8, side: 'left' },
  { label: 'Suede trainers', x: 0.3, y: 0.85, side: 'right' },
];

export default function RfsShowcase({ src, busy = false, variant = 'hero' }) {
  const cardRef = useRef(null);
  const hostRef = useRef(null);
  const busyRef = useRef(busy);

  useEffect(() => { busyRef.current = busy; }, [busy]);

  useEffect(() => {
    const host = hostRef.current;
    const card = cardRef.current;
    if (!host || !card) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let cleanup = null;
    let cancelled = false;
    import('./rfsShowcaseScene').then(({ default: startShowcaseScene }) => {
      if (cancelled) return;
      cleanup = startShowcaseScene({ host, card, src, busyRef, liveClass: 'rfs-showcase--live' });
    }).catch(() => { /* the plain photo stays */ });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [src]);

  return (
    <figure className={`rfs-showcase rfs-showcase--${variant}`} ref={cardRef} aria-hidden="true">
      {variant === 'card' && <div className="rfs-showcase__backdrop" style={{ backgroundImage: `url(${src})` }} />}
      <div className="rfs-showcase__frame">
        <img className="rfs-showcase__photo" src={src} alt="" />
        <div className="rfs-showcase__scene" ref={hostRef} />
        {HOTSPOTS.map((spot, i) => (
          <span
            key={spot.label}
            className={`rfs-hotspot rfs-hotspot--${spot.side}`}
            style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%`, '--i': i }}
          >
            <span className="rfs-hotspot__dot" />
            <span className="rfs-hotspot__label">{spot.label}</span>
          </span>
        ))}
      </div>
      {variant === 'hero' && (
        <figcaption className="rfs-showcase__caption">Move over the photo · every piece, found</figcaption>
      )}
    </figure>
  );
}
