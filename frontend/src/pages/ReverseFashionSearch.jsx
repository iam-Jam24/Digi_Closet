import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ShoppingBag } from 'lucide-react';
import useReverseSearch from '../hooks/useReverseSearch';
import { EMPTY_FILTERS, RESULT_TABS } from '../constants/reverseSearch';
import UploadPanel from '../components/reverse-search/UploadPanel';
import DetectedItems from '../components/reverse-search/DetectedItems';
import MatchTypeSelector from '../components/reverse-search/MatchTypeSelector';
import SimilarFinds from '../components/reverse-search/SimilarFinds';
import BuildYourLook from '../components/reverse-search/BuildYourLook';
import '../styles/finds.css';

/**
 * Reverse Fashion Search: upload a look, pick the detected pieces, compare
 * matching listings and assemble the outfit within a budget.
 * Layout: header · upload · tabs · [Detected Items | Matches | Build Your Look]
 */
export default function ReverseFashionSearch() {
  const rs = useReverseSearch();
  const [tab, setTab] = useState(RESULT_TABS[0].id);
  const lookIds = useMemo(() => new Set(rs.look.map(({ product }) => product.id)), [rs.look]);
  // Before detection finishes, Similar Finds explains what comes next.
  let waiting = null;
  if (!rs.image) waiting = 'Upload an image or paste a link to see similar finds here.';
  else if (rs.analysis.status === 'loading') waiting = 'Finding the pieces in your image…';
  else if (rs.analysis.status !== 'done') waiting = 'Similar finds appear once the pieces in your image are detected.';

  return (
    <div className="rfs animate-fade-in">
      <nav className="rfs-crumbs" aria-label="Breadcrumb">
        <Link to="/finds">Finds</Link>
        <ChevronRight size={13} aria-hidden="true" />
        <span aria-current="page">Reverse Fashion Search</span>
      </nav>

      <header className="rfs-header">
        <h1 className="rfs-header__title">Reverse Fashion Search</h1>
        <p className="rfs-header__tagline">Seen it. Find it.</p>
        <p className="rfs-header__lead">Turn your fashion inspiration into something you can actually shop.</p>
      </header>

      <UploadPanel
        image={rs.image}
        error={rs.imageError}
        importing={rs.importing}
        onSelect={rs.selectFile}
        onImportUrl={rs.importFromUrl}
        onRemove={rs.removeImage}
        onClearError={rs.clearImageError}
      />

      <>
          <div className="rfs-tabs" role="tablist" aria-label="Results">
            {RESULT_TABS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`rfs-tab-${id}`}
                aria-selected={tab === id}
                aria-controls={`rfs-tabpanel-${id}`}
                className={`rfs-tab ${tab === id ? 'is-active' : ''}`}
                onClick={() => setTab(id)}
              >
                <ShoppingBag size={15} /> {label}
              </button>
            ))}
          </div>

          {tab === 'matches' && (
            <div className="rfs-matches" role="tabpanel" id="rfs-tabpanel-matches" aria-labelledby="rfs-tab-matches">
              <DetectedItems
                image={rs.image}
                analysis={rs.analysis}
                items={rs.items}
                selectedIds={rs.selectedIds}
                loadingIds={rs.loadingIds}
                onToggle={rs.toggleItem}
                onSelectAll={rs.setAllSelected}
                onRetry={rs.retryAnalysis}
              />

              <div className="rfs-matches__main">
                <MatchTypeSelector value={rs.matchType} onChange={rs.changeMatchType} />
                <SimilarFinds
                    waiting={waiting}
                    selectedItems={rs.selectedItems}
                    activeItemId={rs.activeItemId}
                    onShowItem={rs.showItem}
                    byItem={rs.byItem}
                    loadingIds={rs.loadingIds}
                    search={rs.search}
                    products={rs.visibleProducts}
                    totalCount={rs.allProducts.length}
                    sort={rs.sort}
                    onSort={rs.setSort}
                    lookIds={lookIds}
                    savedIds={rs.savedIds}
                    savingId={rs.savingId}
                    onSave={rs.save}
                    onRetryItem={rs.retryItem}
                    onClearFilters={() => rs.setFilters(EMPTY_FILTERS)}
                  />
              </div>

              <BuildYourLook
                items={rs.items}
                look={rs.look}
                productsByItem={rs.productsByItem}
                total={rs.lookTotal}
                budget={rs.budget}
                onBudget={rs.setBudget}
                onChoose={rs.chooseForLook}
                onRemove={rs.toggleItem}
              />
            </div>
          )}
      </>
    </div>
  );
}
