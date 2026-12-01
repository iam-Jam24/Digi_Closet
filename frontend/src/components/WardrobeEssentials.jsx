import { Link } from 'react-router-dom';
import { ArrowRight, Check, Search } from 'lucide-react';

function Essential({ essential }) {
  const { name, suggestion, reason, query, owned, ownedItem } = essential;

  return (
    <li className={`essential${owned ? ' essential--owned' : ''}`}>
      <span className="essential__status" aria-hidden="true">{owned && <Check size={14} />}</span>
      <div className="essential__text">
        <p className="essential__name">{name}</p>
        {owned ? (
          <p className="essential__note">{ownedItem ? `You have ${ownedItem}` : 'In your wardrobe'}</p>
        ) : (
          <>
            <p className="essential__suggestion">{suggestion}</p>
            <p className="essential__note">{reason}</p>
            <Link
              to={`/finds/clothes?q=${encodeURIComponent(query)}`}
              className="essential__find"
              aria-label={`Find one (${name.toLowerCase()})`}
            >
              <Search size={13} aria-hidden="true" /> Find one
            </Link>
          </>
        )}
      </div>
    </li>
  );
}

export default function WardrobeEssentials({ essentials }) {
  const { groups, missingCount } = essentials;
  const title = missingCount
    ? `${missingCount} ${missingCount === 1 ? 'basic' : 'basics'} to consider.`
    : 'Your basics are covered.';

  return (
    <section className="section essentials" aria-labelledby="wardrobe-basics-title">
      <header className="essentials__head">
        <span className="eyebrow">Gap analysis</span>
        <h2 className="essentials__title" id="wardrobe-basics-title">{title}</h2>
        <p className="essentials__description">Based on the pieces you’ve saved in your wardrobe.</p>
      </header>
      <div className="essentials__groups">
        {groups.map(({ name, entries }) => (
          <div className="essentials__group" key={name}>
            <h3 className="essentials__group-title">{name}</h3>
            <ul className="essentials__list">
              {entries.map((entry) => <Essential key={entry.name} essential={entry} />)}
            </ul>
          </div>
        ))}
      </div>
      {missingCount > 0 && (
        <Link to="/shopping/budget" className="link-arrow">
          Open Budget Planner <ArrowRight size={14} aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}
