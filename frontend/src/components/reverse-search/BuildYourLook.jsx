import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, AlertCircle, Layers, MapPin, Trash2 } from 'lucide-react';
import { BUDGET } from '../../constants/reverseSearch';
import { formatPrice } from '../../utils/shopping';

/**
 * One listing per selected piece, the outfit total against a budget, and a
 * way out to nearby stores. The picks follow the match type until the user
 * swaps one; the bin removes that piece from the search.
 */
export default function BuildYourLook({ items, look, productsByItem, total, budget, onBudget, onChoose, onRemove }) {
  const left = budget - total;
  const itemById = Object.fromEntries(items.map((i) => [i.id, i]));

  return (
    <aside className="rfs-panel rfs-look" aria-labelledby="rfs-look-title">
      <header className="rfs-panel__head rfs-look__head">
        <Layers size={18} aria-hidden="true" />
        <div>
          <h2 id="rfs-look-title">Build Your Look</h2>
          <p>Recreate, customise and shop the outfit.</p>
        </div>
      </header>

      {look.length === 0 ? (
        <p className="rfs-empty-note">Your outfit is put together here from the finds for each piece.</p>
      ) : (
        <ul className="rfs-look__list">
          {look.map(({ itemId, product }) => {
            const item = itemById[itemId];
            return (
              <li key={itemId} className="rfs-look__row">
                {product.imageUrl ? <img src={product.imageUrl} alt="" referrerPolicy="no-referrer" /> : <span className="rfs-look__noimg" />}
                <div className="rfs-look__main">
                  <span className="rfs-look__name">{item?.name}</span>
                  <label className="rfs-sr-only" htmlFor={`rfs-look-${itemId}`}>Listing for {item?.name}</label>
                  <select
                    id={`rfs-look-${itemId}`}
                    className="select rfs-look__select"
                    value={product.id}
                    onChange={(e) => onChoose(itemId, e.target.value)}
                  >
                    {(productsByItem[itemId] || []).filter((p) => Number.isFinite(p.price)).map((p) => (
                      <option key={p.id} value={p.id}>{p.title.slice(0, 48)} · {formatPrice(p.price)}</option>
                    ))}
                  </select>
                </div>
                <span className="rfs-look__price">{formatPrice(product.price)}</span>
                <button type="button" className="rfs-icon-btn" onClick={() => onRemove(itemId)} aria-label={`Remove ${item?.name} from the look`}>
                  <Trash2 size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="rfs-look__budget">
        <label htmlFor="rfs-budget">Set your outfit budget</label>
        <output htmlFor="rfs-budget">{formatPrice(budget)}</output>
        <input
          id="rfs-budget"
          type="range"
          min={BUDGET.min}
          max={BUDGET.max}
          step={BUDGET.step}
          value={budget}
          onChange={(e) => onBudget(Number(e.target.value))}
        />
      </div>

      <div className="rfs-look__total">
        <span>Total</span>
        <strong>{formatPrice(total)}</strong>
      </div>

      {look.length > 0 && (
        left >= 0 ? (
          <p className="rfs-look__verdict is-ok"><CheckCircle2 size={15} /> Within your budget ({formatPrice(left)} left)</p>
        ) : (
          <p className="rfs-look__verdict is-over"><AlertCircle size={15} /> Over budget by {formatPrice(-left)}</p>
        )
      )}

      <Link to="/finds/location" className="btn btn--primary rfs-look__near">
        <MapPin size={15} /> Find this near me <ArrowRight size={15} />
      </Link>
    </aside>
  );
}
