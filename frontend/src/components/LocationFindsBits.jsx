import { useEffect, useState } from 'react';
import { FashionArt } from './LocationFindsArt';
import { ART_ACCENT } from '../utils/locationFindsArt';
import { CATEGORY_BY_ID } from '../constants/locationFinds';

// Small playful pieces used only by the Location Finds page.

const ORBIT = [
  { name: 'dress', color: CATEGORY_BY_ID.womens.color },
  { name: 'shirt', color: CATEGORY_BY_ID.formal.color },
  { name: 'cap', color: CATEGORY_BY_ID.streetwear.color },
  { name: 'kurta', color: CATEGORY_BY_ID.ethnic.color },
  { name: 'sneaker', color: CATEGORY_BY_ID.casual.color },
  { name: 'ring', color: CATEGORY_BY_ID.bridal.color },
];

/**
 * Radar with a pin in the middle; `active` adds the sweep and blips.
 *
 * The pin drops in and settles with a little squash, then floats above its
 * shadow and now and then turns to catch the light. Hovering makes it hop;
 * clicking spins it, sends out a gold ripple and puffs the orbiting pieces
 * outward. While searching it hops in time with the sweep.
 */
export function LocationRadar({ active = false, size = 'md' }) {
  const [hops, setHops] = useState(0);
  const [clicks, setClicks] = useState(0);
  const [popping, setPopping] = useState(false);
  useEffect(() => {
    if (!clicks) return undefined;
    const timer = setTimeout(() => setPopping(false), 900);
    return () => clearTimeout(timer);
  }, [clicks]);

  const classes = ['lf-radar', `lf-radar--${size}`, active && 'lf-radar--active', popping && 'lf-radar--pop']
    .filter(Boolean).join(' ');
  return (
    <div
      className={classes}
      aria-hidden="true"
      onPointerEnter={() => setHops((n) => n + 1)}
      onClick={() => { setClicks((n) => n + 1); setPopping(true); }}
    >
      <span className="lf-radar__ring" />
      <span className="lf-radar__ring" />
      <span className="lf-radar__ring" />
      {active && <span className="lf-radar__sweep" />}
      {active && [0, 1, 2, 3].map((i) => <span key={i} className={`lf-radar__blip lf-radar__blip--${i}`} />)}
      {!active && (
        <span className="lf-radar__orbit">
          {ORBIT.map((item, i) => (
            <span key={item.name} className="lf-radar__item" style={{ '--n': i, '--count': ORBIT.length }}>
              <span><FashionArt name={item.name} color={item.color} size={22} /></span>
            </span>
          ))}
        </span>
      )}
      {popping && <span key={clicks} className="lf-radar__burst" />}
      <span className="lf-radar__shadow" />
      <span className="lf-radar__pinwrap">
        <span key={`${hops}-${clicks}`} className={`lf-radar__hop ${hops || clicks ? 'lf-radar__hop--go' : ''}`}>
          <FashionArt name="pin" color={ART_ACCENT} size={size === 'lg' ? 52 : 44} className="lf-radar__pin" />
          <span className="lf-radar__sparkle lf-radar__sparkle--a" />
          <span className="lf-radar__sparkle lf-radar__sparkle--b" />
        </span>
      </span>
    </div>
  );
}

/** Rotates through short status messages while something is loading. */
export function CyclingText({ messages, interval = 1800 }) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => Math.min(i + 1, messages.length - 1)), interval);
    return () => clearInterval(timer);
  }, [messages, interval]);
  return <span key={index} className="lf-cycling">{messages[index]}</span>;
}

/** Counts up from 0 to `value` once, quickly. */
export function CountUp({ value, duration = 700 }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let frame;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setShown(Math.round(value * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);
  return <span className="lf-countup">{shown}</span>;
}

/** An empty hanger, gently swinging. */
export function SwingingHanger() {
  return (
    <svg className="lf-hanger" viewBox="0 0 120 80" width="120" height="80" aria-hidden="true">
      <g className="lf-hanger__body">
        <path d="M60 8 a7 7 0 1 1 7 7 c0 4 -7 5 -7 11" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M60 26 L12 60 Q8 64 14 64 L106 64 Q112 64 108 60 Z" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      </g>
    </svg>
  );
}
