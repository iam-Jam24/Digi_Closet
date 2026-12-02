import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MoveRight } from 'lucide-react';
import useReveal from '../../../hooks/useReveal';
import { TRENDS } from '../content/trends';
import { LOCATIONS } from '../content/locations';
import { useLiveImages } from '../data/live';
import LivePhoto from '../components/LivePhoto';

const CONTENTS = [
  { to: '/trends/fashion#decade', label: 'The decade in graphs', filled: false },
  { to: '/trends/fashion#now', label: 'Rising right now', filled: true },
  { to: '/trends/fashion#world', label: 'City by city', filled: false },
  { to: '/trends/standards', label: 'Globe of standards', filled: true },
  { to: '/trends/standards/compare?places=india,south-korea', label: 'India vs Korea', filled: false },
  { to: '/trends/standards/compare?places=new-york,london', label: 'New York vs London', filled: true },
  { to: '/trends/tips?category=skin', label: 'Skincare', filled: false },
  { to: '/trends/tips?category=food', label: 'Food near you', filled: true },
  { to: '/trends/tips?category=fitness', label: 'Movement', filled: false },
  { to: '/trends/tips?category=hair', label: 'Hair care', filled: true },
];

const FEATURES = [
  {
    to: '/trends/fashion', n: '01', word: 'TRENDS', title: 'Fashion Trends',
    text: `${TRENDS.length} trends tracked month by month since 2016 with real attention data, the stories behind them, and what is rising right now.`,
    image: '/images/editorial/studio-street-black.jpg',
    live: ['topic', 'runway'],
  },
  {
    to: '/trends/standards', n: '02', word: 'STANDARDS', title: 'Fashion Standard Analytics',
    text: `Fashion culture, beauty aesthetics and changing ideals across ${LOCATIONS.length} markets. Spin the globe, open a country, compare two.`,
    image: '/images/trends/tt-portrait.jpg',
    live: ['place', 'asia'],
  },
  {
    to: '/trends/tips', n: '03', word: 'TIPS', title: 'Tips',
    text: 'Skin, hair, makeup, body, health, food and fitness guidance that adapts to where you are and today\'s weather.',
    image: '/images/trends/tips-shoulder.jpg',
  },
];

function SlidePhoto({ feature }) {
  const live = useLiveImages(feature.live[0], feature.live[1], 5);
  return <LivePhoto className="tto-slide__photo" images={live.images} loading={live.loading} label={feature.title} base={feature.image} />;
}

export default function TrendsOverview() {
  const ref = useRef(null);
  useReveal(ref);

  return (
    <div className="tto" ref={ref}>
      {/* Poster: filled letters behind the photo, outlined letters over it. */}
      <header className="tto-poster">
        <div className="tto-poster__bar">
          <span>DigiCloset · Trends &amp; Tips</span>
          <MoveRight size={34} strokeWidth={0.8} aria-hidden="true" />
        </div>
        <div className="tto-poster__stage">
          <h1 className="tto-poster__word tto-poster__word--fill">TRENDS<span>&amp;</span>TIPS</h1>
          <img className="tto-poster__photo" src="/images/trends/tips-hero.jpg" alt="" />
          <p className="tto-poster__word tto-poster__word--outline" aria-hidden="true">TRENDS<span>&amp;</span>TIPS</p>
        </div>
        <div className="tto-poster__bar tto-poster__bar--bottom">
          <span>Fashion · Culture · Care</span>
          <span>Live data, cited sources</span>
        </div>
      </header>

      {/* Table of contents */}
      <section className="tto-contents reveal">
        <div className="tto-contents__left">
          <h2 className="tto-display">TABLE OF<br />CONTENTS</h2>
          <p>
            Three ways into what people wear and why: the decade&rsquo;s trends in real data, how fashion and beauty
            standards differ around the world, and everyday care that fits your city.
          </p>
        </div>
        <nav className="tto-contents__pills" aria-label="Jump to">
          {CONTENTS.map((c) => (
            <Link key={c.label} to={c.to} className={`tto-pill ${c.filled ? 'tto-pill--filled' : ''}`}>{c.label}</Link>
          ))}
        </nav>
      </section>

      {/* One "slide" per feature */}
      {FEATURES.map((f, i) => (
        <section key={f.to} className={`tto-slide reveal ${i % 2 ? 'tto-slide--alt' : ''}`}>
          <div className="tto-slide__bar"><span>{f.n} / 03</span><MoveRight size={28} strokeWidth={0.8} aria-hidden="true" /></div>
          <Link to={f.to} className="tto-slide__frame">
            {f.live ? <SlidePhoto feature={f} /> : <img src={f.image} alt="" loading="lazy" />}
            <span className="tto-slide__word" aria-hidden="true">{f.word}</span>
          </Link>
          <div className="tto-slide__text">
            <h2>{f.title}</h2>
            <p>{f.text}</p>
            <Link to={f.to} className="tt-btn tt-btn--cream">Open {f.title} <ArrowRight size={14} /></Link>
          </div>
        </section>
      ))}

      <footer className="tto-foot reveal">
        <p>
          Every figure on these pages comes from a named public source. Trend attention is Wikipedia pageviews from the
          Wikimedia API; weather and climate come from Open-Meteo; guidance cites health, dermatology and nutrition bodies.
          Where reliable data does not exist, the page says so.
        </p>
      </footer>
    </div>
  );
}
