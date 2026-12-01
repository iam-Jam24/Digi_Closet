import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight, Globe2, Layers, Percent, ScanSearch, Search, ShieldCheck, ShoppingBag,
} from 'lucide-react';
import useReverseSearch from '../hooks/useReverseSearch';
import { EMPTY_FILTERS, RESULT_TABS } from '../constants/reverseSearch';
import UploadPanel from '../components/reverse-search/UploadPanel';
import DetectedItems from '../components/reverse-search/DetectedItems';
import MatchTypeSelector from '../components/reverse-search/MatchTypeSelector';
import SimilarFinds from '../components/reverse-search/SimilarFinds';
import BuildYourLook from '../components/reverse-search/BuildYourLook';
import RfsShowcase from '../components/reverse-search/RfsShowcase';
import '../styles/finds.css';

const HERO_PHOTO = '/images/reverse-search/hero.jpg';

// When it helps, written as moments rather than questions.
const HERO_MOMENTS = [
  'The jacket from last night’s film, found in a few clicks.',
  'A look saved from Instagram or Pinterest, broken into pieces you can buy.',
  'Street style spotted on the way home, matched with similar finds.',
  'An outfit you love, rebuilt within your budget.',
];

const STEPS = [
  {
    icon: ScanSearch,
    title: 'Every piece is picked out.',
    text: 'Tops, bottoms, shoes, bags and jewellery are spotted one by one, each with its colour, fabric, fit and details.',
  },
  {
    icon: Search,
    title: 'Each piece is matched on its own.',
    text: 'Shops across the web are searched for every piece, and each find shows how closely it matches what you uploaded.',
  },
  {
    icon: Layers,
    title: 'Your look comes together.',
    text: 'Pick a find for each piece and watch the outfit total add up against the budget you set.',
  },
];

const REASONS = [
  { icon: Globe2, title: 'The whole web, not a handful of stores', text: 'Big marketplaces, brand sites and small boutiques, all in one search.' },
  { icon: Percent, title: 'Match scores you can trust', text: 'Each score is the share of detected details a listing confirms. Nothing is made up.' },
  { icon: ArrowUpRight, title: 'Straight to the shop', text: 'View Product opens the item on the shop’s own page, ready to buy.' },
  { icon: ShieldCheck, title: 'Your photo stays yours', text: 'It is only used to find the pieces in it, and never saved by Digi Closet.' },
];

/**
 * Reverse Fashion Search, laid out like Location Finds: a blurred photo
 * wallpaper behind a hero with the interactive three.js photo, then a sheet
 * that scrolls over it with the search, the matches and how it all works.
 */
export default function ReverseFashionSearch() {
  const rs = useReverseSearch();
  const [tab, setTab] = useState(RESULT_TABS[0].id);
  const lookIds = useMemo(() => new Set(rs.look.map(({ product }) => product.id)), [rs.look]);
  const busy = rs.importing || rs.analysis.status === 'loading' || rs.loadingIds.length > 0;

  // Before detection finishes, Similar Finds explains what comes next.
  let waiting = null;
  if (!rs.image) waiting = 'Upload an image or paste a link to see similar finds here.';
  else if (rs.analysis.status === 'loading') waiting = 'Finding the pieces in your image…';
  else if (rs.analysis.status !== 'done') waiting = 'Similar finds appear once the pieces in your image are detected.';

  return (
    <div className="rfs-page animate-fade-in">
      <div className="rfs-wallpaper" aria-hidden="true">
        <div className="rfs-wallpaper__photo" style={{ backgroundImage: `url(${HERO_PHOTO})` }} />
        <div className="rfs-wallpaper__veil" />
      </div>

      <header className="rfs-hero">
        <div className="rfs-hero__copy">
          <span className="rfs-hero__eyebrow">
            <Link to="/finds">Finds</Link> · Reverse Fashion Search
          </span>
          <h1 className="rfs-hero__title">Seen it. <em>Find it.</em></h1>
          <p className="rfs-hero__text">
            Upload a look you love and find every piece in it, from shops across the web.
          </p>
          <ul className="rfs-hero__moments" aria-label="When Reverse Fashion Search helps">
            {HERO_MOMENTS.map((moment, i) => (
              <li key={moment} style={{ '--i': i }}>{moment}</li>
            ))}
          </ul>
          <p className="rfs-hero__tagline">Your inspiration, made shoppable.</p>
        </div>
        <RfsShowcase src={HERO_PHOTO} busy={busy} />
      </header>

      <div className="rfs-sheet">
        <section className="rfs-block" aria-labelledby="rfs-start-title">
          <div className="rfs-block__head">
            <div>
              <span className="eyebrow">Start here</span>
              <h2 className="rfs-block__title" id="rfs-start-title">Start with one photo.</h2>
              <p className="rfs-block__text">
                A screenshot, a saved post, a film still or a picture you took yourself. Upload it, drop it here or paste a link.
              </p>
            </div>
          </div>
          <UploadPanel
            image={rs.image}
            error={rs.imageError}
            importing={rs.importing}
            onSelect={rs.selectFile}
            onImportUrl={rs.importFromUrl}
            onRemove={rs.removeImage}
            onClearError={rs.clearImageError}
          />
          <p className="rfs-privacy">
            <ShieldCheck size={13} aria-hidden="true" />
            Your photo is only used to find the pieces in it. It is read by the AI and never saved by Digi Closet.
          </p>
        </section>

        <section className="rfs-block" aria-labelledby="rfs-matches-title">
          <div className="rfs-block__head">
            <div>
              <span className="eyebrow">Matches</span>
              <h2 className="rfs-block__title" id="rfs-matches-title">Every piece, matched.</h2>
              <p className="rfs-block__text">
                Tick the pieces you want, compare what shops have, and build the look within your budget.
              </p>
            </div>
          </div>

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
        </section>

        <section className="rfs-block" aria-labelledby="rfs-how-title">
          <span className="eyebrow">How it works</span>
          <h2 className="rfs-block__title" id="rfs-how-title">From one photo to a full look.</h2>
          <ol className="rfs-steps">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <li key={title} className="rfs-step" style={{ '--i': i }}>
                <span className="rfs-step__num">{String(i + 1).padStart(2, '0')}</span>
                <Icon size={22} className="rfs-step__icon" aria-hidden="true" />
                <h3 className="rfs-step__title">{title}</h3>
                <p className="rfs-step__text">{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="rfs-block" aria-labelledby="rfs-why-title">
          <span className="eyebrow">Why it helps</span>
          <h2 className="rfs-block__title" id="rfs-why-title">Built to find the real thing.</h2>
          <ul className="rfs-reasons">
            {REASONS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rfs-reason">
                <Icon size={18} className="rfs-reason__icon" aria-hidden="true" />
                <h3 className="rfs-reason__title">{title}</h3>
                <p className="rfs-reason__text">{text}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
