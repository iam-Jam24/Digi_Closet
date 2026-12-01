import { Link } from 'react-router-dom';

/** Use the light logo on dark or photo backgrounds. */
export default function Wordmark({ to = '/', tone = 'dark', variant = 'image', className = '' }) {
  return (
    <Link to={to} className={`wordmark wordmark--${tone} wordmark--${variant} ${className}`} aria-label="DigiCloset home">
      {variant === 'text'
        ? <>DIGI<span>CLOSET</span></>
        : <img src="/images/digicloset-logo.webp" alt="" width="452" height="237" />}
    </Link>
  );
}
