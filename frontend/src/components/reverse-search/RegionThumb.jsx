/**
 * Shows one area of an image (a detected piece) without distorting it: a box
 * with the area's own proportions holds the full image, scaled and shifted
 * so only that area shows. Without a region the whole image is shown.
 */
export default function RegionThumb({ src, region, imageWidth, imageHeight, alt = '' }) {
  if (!region || !imageWidth || !imageHeight) {
    return <span className="rfs-thumb"><img src={src} alt={alt} /></span>;
  }
  const ratio = (region.width * imageWidth) / (region.height * imageHeight);
  const style = {
    width: `${100 / region.width}%`,
    height: `${100 / region.height}%`,
    left: `${(-region.x / region.width) * 100}%`,
    top: `${(-region.y / region.height) * 100}%`,
  };
  return (
    <span className="rfs-thumb">
      <span className="rfs-thumb__crop" style={ratio >= 1 ? { width: '100%', aspectRatio: ratio } : { height: '100%', aspectRatio: ratio }}>
        <img src={src} alt={alt} style={style} />
      </span>
    </span>
  );
}
