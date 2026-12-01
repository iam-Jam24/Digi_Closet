import { useState } from 'react';
import { ExternalLink, Heart, ImageOff, Loader2 } from 'lucide-react';
import { formatPrice } from '../../utils/shopping';
import { isProductUrl, matchLevel, matchPercent } from '../../utils/reverseSearch';
import { resolveStoreLink } from '../../services/reverseSearch';

const MATCH_HELP = 'How many of the detected details (type, colour, pattern, fabric, fit, neckline, sleeves, style) this listing confirms';

/**
 * One find: the product image with its match score over it, then the price
 * and the link to the listing. Fields the source didn't report are left out
 * rather than filled in.
 */
export default function ProductCard({ product, saved, saving, inLook, onSave }) {
  const [imageState, setImageState] = useState(product.imageUrl ? 'loading' : 'missing');
  const percent = matchPercent(product.match);
  const hasLink = isProductUrl(product.link);
  const retailer = product.store;
  const showImage = imageState === 'loading' || imageState === 'loaded';
  const [opening, setOpening] = useState(false);
  const resolvable = product.linkKind === 'resolvable' && Boolean(product.offerToken);

  // For "resolvable" listings the shop's own page is looked up on click. The
  // tab is opened first (so popup blockers allow it) and pointed at the shop
  // once the lookup answers; if it fails, it shows Google's product page.
  const openListing = async (event) => {
    if (!resolvable) return;
    event.preventDefault();
    const tab = window.open('', '_blank');
    if (tab) {
      tab.opener = null;
      tab.document.title = `Opening ${retailer || 'store'}…`;
      tab.document.body.textContent = `Opening ${retailer || 'the store'}…`;
    }
    setOpening(true);
    let target = product.link;
    try {
      const resolved = await resolveStoreLink(product.offerToken, retailer);
      if (isProductUrl(resolved?.link)) target = resolved.link;
    } catch { /* fall back to Google's product page */ }
    setOpening(false);
    if (tab && !tab.closed) tab.location.replace(target);
    else window.open(target, '_blank', 'noopener,noreferrer');
  };

  return (
    <article className={`rfs-card ${inLook ? 'is-in-look' : ''}`}>
      <div className={`rfs-card__media is-${imageState}`}>
        {showImage && (
          <img
            src={product.imageUrl}
            alt={product.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onLoad={() => setImageState('loaded')}
            onError={() => setImageState('error')}
          />
        )}
        {!showImage && <span className="rfs-card__noimg"><ImageOff size={20} /> <span>Image not available</span></span>}

        {percent != null && (
          <span className="rfs-card__match" title={MATCH_HELP}>
            <strong>{percent}%</strong> Match
            <small>{matchLevel(percent)}</small>
          </span>
        )}
        <button
          type="button"
          className={`rfs-card__save ${saved ? 'is-saved' : ''}`}
          onClick={() => onSave(product)}
          disabled={saved || saving || !hasLink}
          aria-label={saved ? 'Saved' : `Save ${product.title}`}
          title={saved ? 'Saved' : 'Save'}
        >
          <Heart size={14} fill={saved ? 'currentColor' : 'none'} />
        </button>
        {inLook && <span className="rfs-card__inlook">In your look</span>}
      </div>

      <div className="rfs-card__body">
        <p className="rfs-card__price">
          {Number.isFinite(product.price) ? (product.priceText || formatPrice(product.price)) : <span className="rfs-card__noprice">Price not listed</span>}
          {product.oldPrice && <s>{product.oldPriceText || formatPrice(product.oldPrice)}</s>}
          {product.discountPercent > 0 && <span className="rfs-card__off">{product.discountPercent}% off</span>}
        </p>
        <p className="rfs-card__title" title={product.title}>
          {product.brand && product.brand !== retailer ? `${product.brand} · ` : ''}{product.title}
        </p>
        {hasLink ? (
          <a
            className="rfs-card__link"
            href={product.link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={openListing}
            aria-busy={opening}
            title={product.linkKind === 'google-shopping'
              ? 'Opens the product page on Google Shopping, with links to its sellers'
              : `Opens this product on ${retailer || 'the store'}`}
          >
            {product.linkKind === 'google-shopping'
              ? `View on Google Shopping${retailer ? ` · ${retailer}` : ''}`
              : `View on ${retailer || 'store'}`}
            {opening ? <Loader2 size={12} className="animate-spin" /> : <ExternalLink size={12} />}
          </a>
        ) : (
          <span className="rfs-card__link is-disabled" aria-disabled="true">Link unavailable</span>
        )}
      </div>
    </article>
  );
}
