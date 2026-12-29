import { Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, BookOpen, Bell, Calculator, FileText, HandCoins, Home, LifeBuoy, Menu, MessageSquare, Newspaper, Scale, Search, Settings, ShieldCheck, Users, Building2, LogOut, X } from 'lucide-react';
import { useSession } from '../../lib/session';
import { useLoad } from '../../lib/hooks';
import { api } from '../../lib/api';
import { Mark } from '../../components/PublicLayout';
import { Loading } from '../../components/ui';
import { isStaff, ROLES } from '../../../../shared/rules';
import { initials } from '../../lib/format';

const links = (user) => {
  const staff = isStaff(user.role);
  return [
    ['', [
      ['/app', 'Overview', Home],
      ['/app/pledges', staff ? 'All pledges' : 'My pledges', HandCoins],
      ['/app/requests', staff ? 'Requests' : 'Requests for help', FileText],
      ['/app/support', staff ? 'Support desk' : 'Support', LifeBuoy],
    ]],
    staff && ['Manage', [
      ['/app/organisations', 'Organisations', Building2],
      ['/app/feedback', 'Feedback', MessageSquare],
      ['/app/analytics', 'Analytics', BarChart3],
      user.role === 'admin' && ['/app/updates', 'Updates', Newspaper],
      user.role === 'admin' && ['/app/people', 'People', Users],
      user.role === 'admin' && ['/app/prices', 'Metal prices', Scale],
    ].filter(Boolean)],
    ['You', [
      ['/app/ledger', 'Zakat ledger', BookOpen],
      ['/app/calculations', 'Saved calculations', Calculator],
      !staff && ['/app/organisation', 'My organisation', Building2],
      !staff && ['/app/feedback', 'Feedback', MessageSquare],
      ['/app/notifications', 'Notifications', Bell],
      ['/app/settings', 'Settings', Settings],
    ].filter(Boolean)],
  ].filter(Boolean);
};

function Palette({ user, close }) {
  const navigate = useNavigate();
  const [term, setTerm] = useState('');
  const [found, setFound] = useState([]);
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (term.trim().length < 2) return undefined;
    const timer = setTimeout(() => api(`/search?q=${encodeURIComponent(term)}`).then((r) => setFound(r.results)).catch(() => setFound([])), 200);
    return () => clearTimeout(timer);
  }, [term]);
  const pages = [
    ...links(user).flatMap(([, items]) => items.map(([to, label]) => ({ group: 'Go to', label, to }))),
    { group: 'Go to', label: 'New request for help', to: '/app/requests/new' },
    { group: 'Go to', label: 'Make a pledge', to: '/give' },
    { group: 'Go to', label: 'Zakat calculator', to: '/calculator' },
  ].filter((p) => p.label.toLowerCase().includes(term.toLowerCase()));
  const items = [...(term.trim().length >= 2 ? found : []), ...pages];
  const go = (item) => { if (item) { close(); navigate(item.to); } };
  const keys = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(a + 1, items.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(a - 1, 0)); }
    if (e.key === 'Enter') go(items[at]);
  };
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search">
        <input autoFocus aria-label="Search pages and records" placeholder="Search pages, pledges, requests, tickets" value={term} onChange={(e) => { setTerm(e.target.value); setAt(0); }} onKeyDown={keys} />
        <ul>
          {items.length === 0 && <li className="muted">Nothing found.</li>}
          {items.map((item, i) => (
            <li key={`${item.group}${item.to}${item.label}`}>
              <button type="button" className={i === at ? 'on' : ''} onClick={() => go(item)} onMouseEnter={() => setAt(i)}>
                <small>{item.group}</small><span>{item.label}</span><em>{item.hint}</em>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function Shell() {
  const { user, signOut } = useSession();
  const { pathname } = useLocation();
  const [menuOn, setMenuOn] = useState(null);
  const [searching, setSearching] = useState(false);
  const note = useLoad('/notifications');
  const menu = menuOn === pathname;
  const reload = note.reload;
  useEffect(() => { reload(); }, [pathname, reload]);
  useEffect(() => {
    const key = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearching((s) => !s); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const unread = note.data?.unread || 0;

  return (
    <div className="shell">
      <aside className={menu ? 'open' : ''}>
        <Link to="/" className="brand"><Mark /> Smart Zakat</Link>
        <nav aria-label="Account">
          {links(user).map(([title, items]) => (
            <div key={title || 'main'}>
              {title && <h2>{title}</h2>}
              {items.map(([to, label, Icon]) => (
                <NavLink key={to} to={to} end={to === '/app'}><Icon size={17} /> {label}
                  {to === '/app/notifications' && unread > 0 && <b>{unread}</b>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="who">
          <span className="avatar">{initials(user.name)}</span>
          <span className="who-name"><strong>{user.name}</strong>{user.role !== 'donor' && <small><ShieldCheck size={12} /> {ROLES[user.role]}</small>}</span>
          <button type="button" className="icon-btn" aria-label="Sign out" title="Sign out" onClick={signOut}><LogOut size={18} /></button>
        </div>
      </aside>
      {menu && <div className="scrim" onClick={() => setMenuOn(null)} />}
      <div className="shell-main">
        <div className="shell-top">
          <button type="button" className="icon-btn menu-btn" aria-label="Menu" aria-expanded={menu} onClick={() => setMenuOn(menu ? null : pathname)}>{menu ? <X size={20} /> : <Menu size={20} />}</button>
          <button type="button" className="search-btn" onClick={() => setSearching(true)}><Search size={16} /> <span>Search</span><kbd>Ctrl K</kbd></button>
          <Link to="/give" className="btn primary">Pledge</Link>
          <Link to="/app/notifications" className="icon-btn bell" aria-label={`Notifications, ${unread} unread`}><Bell size={18} />{unread > 0 && <b>{unread}</b>}</Link>
        </div>
        <main id="main" key={pathname} className="page-in">
          <Suspense fallback={<Loading />}><Outlet context={{ reloadNotes: reload }} /></Suspense>
        </main>
      </div>
      <nav className="tabbar" aria-label="Quick">
        {[['/app', 'Overview', Home], ['/app/pledges', 'Pledges', HandCoins], ['/app/requests', 'Requests', FileText], ['/app/support', 'Support', LifeBuoy]].map(([to, label, Icon]) => (
          <NavLink key={to} to={to} end={to === '/app'}><Icon size={19} />{label}</NavLink>
        ))}
        <button type="button" onClick={() => setMenuOn(menu ? null : pathname)}><Menu size={19} />More</button>
      </nav>
      {searching && <Palette user={user} close={() => setSearching(false)} />}
    </div>
  );
}
