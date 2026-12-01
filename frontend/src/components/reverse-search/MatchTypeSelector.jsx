import { Crosshair, Sparkles, Tag } from 'lucide-react';
import { MATCH_TYPES } from '../../constants/reverseSearch';

const ICONS = { closest: Crosshair, budget: Tag, smart: Sparkles };

/** Closest Match / Budget Look / Smart Mix: how listings are ranked and the look is picked. */
export default function MatchTypeSelector({ value, onChange }) {
  return (
    <div className="rfs-matchtype">
      <span className="rfs-matchtype__label" id="rfs-matchtype-label">Match Type</span>
      <div role="radiogroup" aria-labelledby="rfs-matchtype-label" className="rfs-matchtype__options">
        {MATCH_TYPES.map(({ id, label }) => {
          const Icon = ICONS[id];
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={value === id}
              className={`rfs-pill ${value === id ? 'is-active' : ''}`}
              onClick={() => onChange(id)}
            >
              <Icon size={14} /> {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
