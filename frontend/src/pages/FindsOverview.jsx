import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import '../styles/finds.css';

const FEATURES = [
  {
    to: '/finds/location',
    kicker: 'Near you',
    title: 'Location Finds',
    text: 'Fashion stores, boutiques and markets around you or any place you type, on a map with routes.',
    cta: 'Explore nearby',
    image: '/images/location-finds/hero.jpg',
  },
  {
    to: '/finds/clothes',
    kicker: 'In your words',
    title: 'Clothes Finder',
    text: 'Describe the piece, with colour, style, size or budget, and search real stores for it.',
    cta: 'Describe a piece',
    image: '/images/editorial/white-shirts-rail.jpg',
  },
  {
    to: '/finds/reverse-search',
    kicker: 'From a photo',
    title: 'Reverse Fashion Search',
    text: 'Upload an outfit you saw online, in a film or on the street, and find similar pieces to buy.',
    cta: 'Upload an image',
    image: '/images/editorial/editorial-duo-sunglasses.jpg',
    isNew: true,
  },
];

export default function FindsOverview() {
  return (
    <div className="finds animate-fade-in">
      <PageHeader
        eyebrow="Finds"
        title="Find it, wherever it is."
        subtitle="Three ways to track down what you want to wear: by place, by description, or from a photo."
        image="/images/editorial/studio-street-black.jpg"
      />

      <section className="finds-grid" aria-label="Finds features">
        {FEATURES.map(({ to, kicker, title, text, cta, image, isNew }, i) => (
          <Link key={to} to={to} className="finds-card">
            <div className="finds-card__image img-zoom">
              <img src={image} alt="" loading="lazy" />
              {isNew && <span className="finds-card__new">New</span>}
            </div>
            <div className="finds-card__meta">
              <span className="finds-card__number">{String(i + 1).padStart(2, '0')}</span>
              <span className="finds-card__kicker">{kicker}</span>
            </div>
            <h2 className="finds-card__title">{title}</h2>
            <p className="finds-card__text">{text}</p>
            <span className="finds-card__cta">{cta} <ArrowUpRight size={14} strokeWidth={1.5} /></span>
          </Link>
        ))}
      </section>

      <section className="finds-band">
        <div>
          <span className="eyebrow">Seen it somewhere?</span>
          <h2 className="finds-band__title">Start with a photo. <em>Leave with a find.</em></h2>
        </div>
        <div className="finds-band__body">
          <p>Reverse Fashion Search reads the garment in your image, its colours, fabric and shape, and looks for pieces like it.</p>
          <Link to="/finds/reverse-search" className="btn btn--outline btn--md">
            Try Reverse Fashion Search <ArrowRight size={14} />
          </Link>
        </div>
      </section>
    </div>
  );
}
