import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen, Info, LayoutGrid, Heart, FileText,
  LogIn, UserPlus, User, LogOut, LayoutDashboard,
  Calculator, Building2, ChevronDown, Menu, X,
  Globe, MessageSquare, HeadphonesIcon, MapPin, Receipt
} from 'lucide-react';
import logo from '../assets/logo.png';

const Navbar = () => {
  const location  = useLocation();
  const navigate  = useNavigate();
  const user      = (() => { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } })();
  const [scrolled,     setScrolled]     = useState(false);
  const [mobileOpen,   setMobileOpen]   = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const servicesRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (servicesRef.current && !servicesRef.current.contains(e.target)) setServicesOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // ✅ Removed the useEffect that called setState synchronously on route change.
  // Menus are now closed via onClick handlers on the links themselves.

  const closeMenus = () => { setMobileOpen(false); setServicesOpen(false); };

  const handleLogout = () => { localStorage.removeItem('user'); closeMenus(); navigate('/'); };
  const isActive = (p) => location.pathname === p;
  const isServiceActive = ['/calculator','/donation','/application','/chatbot','/map','/support','/ngo-register','/testimonials','/my-donations'].includes(location.pathname);

  const mainLinks = [
    { name: 'Home',      path: '/',          icon: null },
    { name: 'About',     path: '/about',     icon: <Info size={15}/> },
    { name: 'Programs',  path: '/programs',  icon: <BookOpen size={15}/> },
    { name: 'Info Desk', path: '/info-desk', icon: <LayoutGrid size={15}/> },
  ];

  const serviceLinks = [
    { name: 'Zakat Calculator', path: '/calculator',   icon: <Calculator size={15}/>,     desc: 'Calculate your Zakat obligation' },
    { name: 'Make a Donation',  path: '/donation',     icon: <Heart size={15}/>,          desc: 'Donate to the Zakat pool' },
    { name: 'My Donations',     path: '/my-donations', icon: <Receipt size={15}/>,        desc: 'Timeline and PDF receipts' },
    { name: 'Apply for Aid',    path: '/application',  icon: <FileText size={15}/>,       desc: 'Submit a Zakat application' },
    { name: 'AI Assistant',     path: '/chatbot',      icon: <MessageSquare size={15}/>,  desc: 'Ask Fiqh & Zakat questions' },
    { name: 'Appeal Map',       path: '/map',          icon: <MapPin size={15}/>,         desc: 'View approved appeals on map' },
    { name: 'NGO Portal',       path: '/ngo-register', icon: <Building2 size={15}/>,      desc: 'Register your organization' },
    { name: 'Support',          path: '/support',      icon: <HeadphonesIcon size={15}/>, desc: 'Submit a support ticket' },
    { name: 'Testimonials',     path: '/testimonials', icon: <Globe size={15}/>,          desc: 'Read community feedback' },
  ];

  return (
    <>
      <nav className={`navbar-wrapper${scrolled ? ' scrolled' : ''}`}>
        <div className="navbar-container">

          {/* Brand */}
          <Link to="/" className="navbar-brand" onClick={closeMenus}>
            <img src={logo} alt="Smart Zakat" style={{ width: 42, height: 42, objectFit: 'contain', borderRadius: 8 }} />
            <div>
              <span className="brand-name">Smart Zakat</span>
              <span className="brand-sub">Management System</span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="navbar-menu">
            <div className="nav-links">
              {mainLinks.map(link => (
                <Link key={link.path} to={link.path}
                  className={`nav-link${isActive(link.path) ? ' active' : ''}`}>
                  {link.icon && link.icon}
                  {link.name}
                </Link>
              ))}

              {/* Services dropdown */}
              <div ref={servicesRef} className="services-dropdown">
                <button
                  className={`nav-link services-trigger${isServiceActive ? ' active' : ''}`}
                  onClick={() => setServicesOpen(p => !p)}
                  style={{ border:'none', cursor:'pointer' }}
                >
                  <LayoutGrid size={15}/>
                  Services
                  <ChevronDown size={13} style={{ transition:'transform .2s', transform: servicesOpen ? 'rotate(180deg)' : 'none' }}/>
                </button>

                {servicesOpen && (
                  <div className="services-menu">
                    <div className="services-grid">
                      {serviceLinks.map(s => (
                        <Link key={s.path} to={s.path}
                          className={`service-item${isActive(s.path) ? ' active' : ''}`}
                          onClick={() => setServicesOpen(false)}>
                          <div className="service-icon-wrapper">{s.icon}</div>
                          <div>
                            <div className="service-title">{s.name}</div>
                            <div className="service-subtitle">{s.desc}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {user?.role === 'admin' && (
                <Link to="/admin" className={`nav-link${isActive('/admin') ? ' active' : ''}`}>
                  <LayoutDashboard size={15}/> Admin
                </Link>
              )}
            </div>

            {/* Auth */}
            <div className="nav-auth">
              {user ? (
                <>
                  <Link to="/my-applications" className="nav-user">
                    <User size={14}/> {user.name?.split(' ')[0]}
                  </Link>
                  <button onClick={handleLogout} className="nav-logout" title="Logout">
                    <LogOut size={15}/>
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="btn btn-sm" style={{ color:'rgba(255,255,255,.85)', border:'1px solid rgba(255,255,255,.25)', background:'transparent', fontWeight:500 }}>
                    <LogIn size={13}/> Login
                  </Link>
                  <Link to="/register" className="btn btn-sm btn-gold">
                    <UserPlus size={13}/> Register
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Mobile toggle */}
          <button className="mobile-toggle" aria-label="Menu" aria-expanded={mobileOpen} onClick={() => setMobileOpen(p => !p)}>
            {mobileOpen ? <X size={20}/> : <Menu size={20}/>}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="mobile-menu">
            <div className="mobile-links">
              {mainLinks.map(l => (
                <Link key={l.path} to={l.path}
                  onClick={closeMenus}
                  className={`mobile-link${isActive(l.path) ? ' active' : ''}`}>
                  {l.icon || <Globe size={15}/>} {l.name}
                </Link>
              ))}
            </div>
            <div className="mobile-divider"/>
            <div className="mobile-section-title">Services</div>
            <div className="mobile-services">
              {serviceLinks.map(s => (
                <Link key={s.path} to={s.path}
                  onClick={closeMenus}
                  className={`mobile-link${isActive(s.path) ? ' active' : ''}`}>
                  {s.icon}
                  <div>
                    <div className="mobile-link-name">{s.name}</div>
                    <div className="mobile-link-desc">{s.desc}</div>
                  </div>
                </Link>
              ))}
            </div>
            {user && (
              <>
                <div className="mobile-divider"/>
                <div className="mobile-user">
                  {user.role === 'admin' && (
                    <Link to="/admin" onClick={closeMenus} className="mobile-link">
                      <LayoutDashboard size={15}/> Admin Dashboard
                    </Link>
                  )}
                  <Link to="/my-applications" onClick={closeMenus} className="mobile-link">
                    <User size={15}/> {user.name}
                  </Link>
                  <button onClick={handleLogout} className="mobile-logout"><LogOut size={15}/> Logout</button>
                </div>
              </>
            )}
            {!user && (
              <>
                <div className="mobile-divider"/>
                <div style={{ display:'flex', gap:'.5rem' }}>
                  <Link to="/login"    onClick={closeMenus} className="btn btn-outline" style={{ flex:1, border:'1px solid rgba(255,255,255,.3)', color:'rgba(255,255,255,.85)', background:'transparent' }}>Login</Link>
                  <Link to="/register" onClick={closeMenus} className="btn btn-gold"    style={{ flex:1 }}>Register</Link>
                </div>
              </>
            )}
          </div>
        )}
      </nav>
    </>
  );
};

export default Navbar;