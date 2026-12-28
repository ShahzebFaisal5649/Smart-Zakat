import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="footer-root">
      <div className="container">
        <div className="footer-grid">

          {/* Brand */}
          <div className="footer-brand">
            <div style={{ display:'flex', alignItems:'center', gap:'.65rem', marginBottom:'1rem' }}>
              <div>
                <h3 style={{ margin:0, color:'#fff', fontSize:'1.25rem' }}>Smart Zakat</h3>
                <span style={{ fontSize:'.65rem', color:'rgba(255,255,255,.45)', textTransform:'uppercase', letterSpacing:'1.5px' }}>Management System</span>
              </div>
            </div>
            <p>A Final Year Project for calculating Zakat, donating to causes and following each donation until it is distributed.</p>
            <div style={{ display:'flex', flexDirection:'column', gap:'.5rem', marginTop:'1.25rem' }}>
              <span style={{ display:'flex', alignItems:'center', gap:'.5rem', fontSize:'.82rem', color:'rgba(255,255,255,.5)' }}>
                <MapPin size={13}/> Lahore, Punjab, Pakistan
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul>
              {[
                { label:'Home',      path:'/' },
                { label:'About Us',  path:'/about' },
                { label:'Programs',  path:'/programs' },
                { label:'Info Desk', path:'/info-desk' },
                { label:'Testimonials', path:'/testimonials' },
              ].map(l => (
                <li key={l.path}><Link to={l.path}>{l.label}</Link></li>
              ))}
            </ul>
          </div>

          {/* Services */}
          <div className="footer-col">
            <h4>Services</h4>
            <ul>
              {[
                { label:'Zakat Calculator', path:'/calculator' },
                { label:'Make Donation',    path:'/donation' },
                { label:'My Donations',     path:'/my-donations' },
                { label:'Apply for Aid',    path:'/application' },
                { label:'AI Assistant',     path:'/chatbot' },
                { label:'NGO Portal',       path:'/ngo-register' },
              ].map(l => (
                <li key={l.path}><Link to={l.path}>{l.label}</Link></li>
              ))}
            </ul>
          </div>

          {/* Help */}
          <div className="footer-col">
            <h4>Help & Info</h4>
            <ul>
              {[
                { label:'Appeal Map',    path:'/map' },
                { label:'Support',       path:'/support' },
                { label:'My Applications', path:'/my-applications' },
              ].map(l => (
                <li key={l.path}><Link to={l.path}>{l.label}</Link></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© {year} Smart Zakat</span>
          <span>A Final Year Project, not a registered charity.</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
