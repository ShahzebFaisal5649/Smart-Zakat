import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Heart } from 'lucide-react';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="footer-root">
      <div className="container">
        <div className="footer-grid">

          {/* Brand */}
          <div className="footer-brand">
            <div style={{ display:'flex', alignItems:'center', gap:'.65rem', marginBottom:'1rem' }}>
              <div style={{
                width:40, height:40, background:'rgba(201,162,39,.15)',
                border:'1.5px solid rgba(201,162,39,.3)', borderRadius:10,
                display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:'1.1rem', fontWeight:800, color:'#D4A827', fontFamily:'Poppins,sans-serif'
              }}>Z</div>
              <div>
                <h3 style={{ margin:0, color:'#fff', fontSize:'1.25rem' }}>Smart Zakat</h3>
                <span style={{ fontSize:'.65rem', color:'rgba(255,255,255,.45)', textTransform:'uppercase', letterSpacing:'1.5px' }}>Management System</span>
              </div>
            </div>
            <p>Empowering the Muslim Ummah through transparent, AI-driven Zakat management — ensuring your obligation reaches those who truly need it.</p>
            <div style={{ display:'flex', flexDirection:'column', gap:'.5rem', marginTop:'1.25rem' }}>
              <span style={{ display:'flex', alignItems:'center', gap:'.5rem', fontSize:'.82rem', color:'rgba(255,255,255,.5)' }}>
                <Mail size={13}/> muhammadzarghamkhan313@gmail.com
              </span>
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
          <span>© {year} Smart Zakat. All rights reserved.</span>
          <span style={{ display:'flex', alignItems:'center', gap:'.35rem' }}>
            Built with <Heart size={12} style={{ color:'#D4A827' }}/> for the Ummah
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
