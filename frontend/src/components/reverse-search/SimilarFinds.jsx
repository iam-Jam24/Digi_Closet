import { AlertCircle, ExternalLink, Loader2, PlugZap, RotateCcw, SearchX } from 'lucide-react';
import { SORT_OPTIONS } from '../../constants/reverseSearch';
import ProductCard from './ProductCard';

const SKELETONS = Array.from({ length: 8 }, (_, i) => i);

function StoreLinks({ links }) {
  if (!links?.length) return null;
  return (
    <span className="rfs-storelinks__links">
      {links.map((l) => (
        <a key={l.platform} href={l.url} target="_blank" rel="noopener noreferrer">{l.platform} <ExternalLink size={11} /></a>
      ))}
    </span>
  );
}

/**
 * Listings for one detected piece at a time (switch pieces with the tabs),
 * and every state around them: searching, source unavailable, search error,
 * no matches, everything filtered out, results.
 */
export default function SimilarFinds({
  waiting, selectedItems, activeItemId, onShowItem, byItem, loadingIds, search, products, totalCount, sort, onSort,
  lookIds, savedIds, savingId, onSave, onRetryItem, onClearFilters,
}) {
  const active = selectedItems.find((i) => i.id === activeItemId);
  const group = active ? byItem[active.id] : null;
  const loading = active && loadingIds.includes(active.id);
  const unavailable = search.configured === false;

  let body;
  if (waiting) {
    body = <p className="rfs-empty-note">{waiting}</p>;
  } else if (!active) {
    body = <p className="rfs-state">Tick a detected item to see products that look like it.</p>;
  } else if (loading) {
    body = (
      <>
        <p className="rfs-state" role="status"><Loader2 size={14} className="animate-spin" /> Searching online stores for your {active.name.toLowerCase()}…</p>
        <div className="rfs-grid" aria-hidden="true">{SKELETONS.map((i) => <div key={i} className="rfs-card rfs-card--skeleton" />)}</div>
      </>
    );
  } else if (!group && search.error) {
    body = (
      <div className="rfs-state rfs-state--error" role="alert">
        <AlertCircle size={18} />
        <p>{search.error}</p>
        <button type="button" className="btn btn--outline btn--sm" onClick={() => onRetryItem(active.id)}><RotateCcw size={13} /> Try again</button>
      </div>
    );
  } else if (group?.error) {
    body = (
      <div className="rfs-state rfs-state--error" role="alert">
        <AlertCircle size={18} />
        <p>The search for this {active.name.toLowerCase()} failed: {group.error}</p>
        <button type="button" className="btn btn--outline btn--sm" onClick={() => onRetryItem(active.id)}><RotateCcw size={13} /> Try again</button>
      </div>
    );
  } else if (unavailable) {
    body = (
      <div className="rfs-state rfs-state--note">
        <PlugZap size={18} />
        <p><strong>Live listings aren&apos;t connected yet.</strong> Matching products can&apos;t be fetched, so none are shown rather than made up. Search the web for this piece:</p>
        <StoreLinks links={group?.marketplaceLinks} />
        {import.meta.env.DEV && (
          <p className="rfs-state__dev">Developer note: set PRODUCT_SEARCH_API_KEY (SerpApi) in backend/.env and restart the API to turn on live listings.</p>
        )}
      </div>
    );
  } else if (group && totalCount === 0) {
    body = (
      <div className="rfs-state">
        <SearchX size={18} />
        <p>No listings close to this {active.name.toLowerCase()} were found in the supported stores.</p>
        <button type="button" className="btn btn--outline btn--sm" onClick={() => onRetryItem(active.id)}><RotateCcw size={13} /> Search again</button>
        <StoreLinks links={group.marketplaceLinks} />
      </div>
    );
  } else if (totalCount > 0 && products.length === 0) {
    body = (
      <div className="rfs-state">
        <SearchX size={18} />
        <p>None of the {totalCount} listings match these filters.</p>
        <button type="button" className="btn btn--outline btn--sm" onClick={onClearFilters}>Clear filters</button>
      </div>
    );
  } else if (products.length > 0) {
    body = (
      <div className="rfs-grid">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            inLook={lookIds.has(product.id)}
            saved={savedIds.has(product.id)}
            saving={savingId === product.id}
            onSave={onSave}
          />
        ))}
      </div>
    );
  }

  return (
    <section className="rfs-finds" aria-labelledby="rfs-finds-title">
      <header className="rfs-finds__head">
        <h2 id="rfs-finds-title">
          Similar Finds {totalCount > 0 && <span className="rfs-finds__count">({products.length === totalCount ? totalCount : `${products.length} of ${totalCount}`} results)</span>}
        </h2>
        <label className="rfs-finds__sort">
          <span>Sort by:</span>
          <select className="select" value={sort} onChange={(e) => onSort(e.target.value)} disabled={!totalCount}>
            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </label>
      </header>

      {selectedItems.length > 1 && (
        <div className="rfs-itemtabs" role="tablist" aria-label="Detected item">
          {selectedItems.map((item) => {
            const count = byItem[item.id]?.products?.length;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={item.id === activeItemId}
                className={`rfs-itemtab ${item.id === activeItemId ? 'is-active' : ''}`}
                onClick={() => onShowItem(item.id)}
              >
                {item.name}
                {loadingIds.includes(item.id) ? <Loader2 size={12} className="animate-spin" /> : count != null && !unavailable && <span>{count}</span>}
              </button>
            );
          })}
        </div>
      )}

      {active && group && !group.error && (
        <p className="rfs-finds__source">
          Searched for “{group.query}”{search.provider ? ` · listings from ${search.provider}` : ''}
        </p>
      )}

      {body}
    </section>
  );
}
