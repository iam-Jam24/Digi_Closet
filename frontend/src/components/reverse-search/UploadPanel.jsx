import { useEffect, useRef, useState } from 'react';
import { CloudUpload, Link2, Loader2, Upload, X } from 'lucide-react';
import { ACCEPT_ATTR, FORMAT_LABEL } from '../../constants/reverseSearch';
import { formatBytes } from '../../utils/reverseSearch';

/**
 * The image input: preview of the current image (with remove), and a drop
 * zone that takes a dropped file, a picked file, a pasted image (Ctrl+V) or a
 * pasted image link. A new image replaces the current one.
 */
export default function UploadPanel({ image, error, importing, onSelect, onImportUrl, onRemove, onClearError }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [url, setUrl] = useState('');

  // Paste anywhere on the page: an image file, or text that looks like a link.
  useEffect(() => {
    const onPaste = (e) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const file = [...(e.clipboardData?.files || [])].find((f) => f.type.startsWith('image/'));
      if (file) { e.preventDefault(); onSelect(file); return; }
      const text = e.clipboardData?.getData('text')?.trim();
      if (text && /^https?:\/\/\S+$/i.test(text)) { e.preventDefault(); onImportUrl(text); }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [onSelect, onImportUrl]);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) { onSelect(file); return; }
    const link = e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain');
    if (link) onImportUrl(link.split('\n')[0].trim());
  };

  const submitUrl = async (e) => {
    e.preventDefault();
    if (await onImportUrl(url)) { setUrl(''); setUrlOpen(false); }
  };

  return (
    <section className="rfs-upload" aria-label="Your image">
      {image && (
        <figure className="rfs-upload__preview">
          <img src={image.url} alt="Your uploaded look" width={image.width} height={image.height} />
          <button type="button" className="rfs-upload__remove" onClick={onRemove} aria-label="Remove image">
            <X size={14} />
          </button>
          <figcaption>
            <span className="rfs-upload__name" title={image.name}>{image.name}</span>
            <span>{image.width}×{image.height} · {formatBytes(image.size)}</span>
          </figcaption>
        </figure>
      )}

      <div
        className={`rfs-dropzone ${dragging ? 'is-dragging' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }}
        onDrop={onDrop}
      >
        <CloudUpload size={28} aria-hidden="true" />
        <h2 className="rfs-dropzone__title">{image ? 'Drop another image to replace it' : 'Drop your fashion image here'}</h2>
        <p className="rfs-dropzone__hint">or upload, paste a link, or drag &amp; drop</p>

        <div className="rfs-dropzone__actions">
          <button type="button" className="btn btn--primary btn--sm" onClick={() => inputRef.current?.click()} disabled={importing}>
            <Upload size={14} /> Upload Image
          </button>
          <button
            type="button"
            className="btn btn--outline btn--sm"
            aria-expanded={urlOpen}
            onClick={() => { setUrlOpen((v) => !v); onClearError(); }}
            disabled={importing}
          >
            <Link2 size={14} /> Paste Image URL
          </button>
        </div>

        {urlOpen && (
          <form className="rfs-url" onSubmit={submitUrl}>
            <label className="rfs-sr-only" htmlFor="rfs-url-input">Image link</label>
            <input
              id="rfs-url-input"
              className="input"
              type="url"
              inputMode="url"
              placeholder="https://…/photo.jpg"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={importing}
              autoFocus
            />
            <button type="submit" className="btn btn--primary btn--sm" disabled={importing || !url.trim()}>
              {importing ? <><Loader2 size={14} className="animate-spin" /> Fetching…</> : 'Use link'}
            </button>
          </form>
        )}
        {importing && !urlOpen && <p className="rfs-dropzone__hint"><Loader2 size={13} className="animate-spin" /> Fetching the linked image…</p>}

        <p className="rfs-dropzone__formats">{FORMAT_LABEL}</p>
        {error && <p className="rfs-upload__error" role="alert">{error}</p>}

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT_ATTR}
          className="rfs-sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => { onSelect(e.target.files?.[0]); e.target.value = ''; }}
        />
      </div>
    </section>
  );
}
