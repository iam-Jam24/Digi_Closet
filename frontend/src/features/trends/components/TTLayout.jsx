import { useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import '../../../styles/trends.css';

const SUBNAV = [
  { to: '/trends', label: 'Index', end: true },
  { to: '/trends/fashion', label: 'Fashion Trends' },
  { to: '/trends/standards', label: 'Fashion Standard Analytics' },
  { to: '/trends/tips', label: 'Tips' },
];

/**
 * Shell for every Trends & Tips page. The `.tt` root scopes the dark
 * editorial theme to this feature; the rest of the site keeps its palette.
 */
export default function TTLayout() {
  const { pathname } = useLocation();
  const section = pathname.split('/')[2] || 'index';

  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);

  return (
    <div className={`tt tt--${section}`}>
      <nav className="tt-subnav" aria-label="Trends & Tips">
        <span className="tt-subnav__mark">Trends &amp; Tips</span>
        <div className="tt-subnav__links">
          {SUBNAV.map(({ to, label, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `tt-subnav__link ${isActive ? 'is-active' : ''}`}>
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
      <Outlet />
    </div>
  );
}
