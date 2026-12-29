import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useSession } from '../lib/session';

export const Mark = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
    <rect width="24" height="24" rx="5" fill="#0f3d2e" />
    {[15.5, 11.5, 7.5].map((y, i) => <ellipse key={y} cx="12" cy={y} rx="6.4" ry="2.5" fill={i === 2 ? '#e0b24a' : '#f4efe2'} />)}
  </svg>
);

const LINKS = [['/calculator', 'Calculator'], ['/appeals', 'Appeals'], ['/organisations', 'Organisations'], ['/programs', 'Causes'], ['/learn', 'Guides'], ['/updates', 'Updates']];

export default function PublicLayout() {
  const { user } = useSession();
  const { pathname } = useLocation();
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === pathname;
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="topbar">
        <div className="container topbar-in">
          <Link to="/" className="brand"><Mark /> Smart Zakat</Link>
          <nav className={open ? 'open' : ''} aria-label="Main">
            {LINKS.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
            {!user && <NavLink to="/signin" className="only-small">Sign in</NavLink>}
          </nav>
          <div className="topbar-actions">
            {user
              ? <Link to="/app" className="btn">My account</Link>
              : <Link to="/signin" className="btn quiet hide-small">Sign in</Link>}
            <Link to="/give" className="btn primary">Pledge</Link>
            <button type="button" className="icon-btn menu-btn" aria-label="Menu" aria-expanded={open} onClick={() => setOpenOn(open ? null : pathname)}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>
      <main id="main" key={pathname} className="page-in"><Outlet /></main>
      <footer className="footer">
        <div className="container footer-call">
          <h2>Work out what is due, then follow it through.</h2>
          <div className="page-actions"><Link to="/calculator" className="btn gold large">Open the calculator</Link><Link to="/pledge" className="btn ghost large">Check a pledge</Link></div>
        </div>
        <div className="container footer-in">
          <div>
            <Link to="/" className="brand"><Mark /> Smart Zakat</Link>
            <p>Smart Zakat records pledges and requests for help. It does not take payments and is not a registered charity. Please confirm religious questions with a qualified scholar.</p>
          </div>
          <nav aria-label="Give"><strong>Give</strong><Link to="/calculator">Zakat calculator</Link><Link to="/give">Make a pledge</Link><Link to="/pledge">Check a pledge</Link></nav>
          <nav aria-label="Get help"><strong>Get help</strong><Link to="/app/requests/new">Apply for assistance</Link><Link to="/app/organisation">List an organisation</Link><Link to="/assistant">Ask a question</Link></nav>
          <nav aria-label="About"><strong>About</strong><Link to="/about">About this site</Link><Link to="/stories">Feedback</Link><Link to="/app/support">Support</Link></nav>
        </div>
      </footer>
    </>
  );
}
