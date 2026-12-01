import { useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import RegionThumb from './RegionThumb';

/** The pieces found in the image; ticked ones are searched for. */
export default function DetectedItems({ image, analysis, items, selectedIds, loadingIds, onToggle, onSelectAll, onRetry }) {
  const allRef = useRef(null);
  const allSelected = items.length > 0 && items.every((i) => selectedIds.includes(i.id));
  const someSelected = selectedIds.length > 0 && !allSelected;

  useEffect(() => {
    if (allRef.current) allRef.current.indeterminate = someSelected;
  }, [someSelected]);

  return (
    <aside className="rfs-panel rfs-detected" aria-labelledby="rfs-detected-title">
      <header className="rfs-panel__head">
        <h2 id="rfs-detected-title">Detected Items</h2>
        <p>{analysis.data?.summary || 'From your image'}</p>
      </header>

      {!image && (
        <p className="rfs-empty-note">Upload an image or paste a link — the clothes and accessories in it will be listed here.</p>
      )}

      {analysis.status === 'loading' && (
        <p className="rfs-status" role="status"><Loader2 size={14} className="animate-spin" /> Reading the pieces in your image…</p>
      )}

      {analysis.status === 'error' && (
        <div className="rfs-status rfs-status--error" role="alert">
          <p>{analysis.error}</p>
          <button type="button" className="btn btn--outline btn--sm" onClick={onRetry}>Try again</button>
        </div>
      )}

      {analysis.status === 'done' && (
        <>
          <ul className="rfs-detected__list">
            {items.map((item) => {
              const checked = selectedIds.includes(item.id);
              return (
                <li key={item.id}>
                  <label className={`rfs-detected__item ${checked ? 'is-checked' : ''}`}>
                    <RegionThumb src={image.url} region={item.region} imageWidth={image.width} imageHeight={image.height} alt="" />
                    <span className="rfs-detected__text">
                      <span className="rfs-detected__label">{item.label}</span>
                      {item.colors.length > 0 && <span className="rfs-detected__meta">{item.colors.join(', ')}</span>}
                    </span>
                    {loadingIds.includes(item.id) && <Loader2 size={13} className="animate-spin" aria-label="Searching" />}
                    <input type="checkbox" checked={checked} onChange={() => onToggle(item.id)} />
                  </label>
                </li>
              );
            })}
          </ul>
          <label className="rfs-detected__all">
            <input ref={allRef} type="checkbox" checked={allSelected} onChange={(e) => onSelectAll(e.target.checked)} />
            Select All
          </label>
        </>
      )}
    </aside>
  );
}
