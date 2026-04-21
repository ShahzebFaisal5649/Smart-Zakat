import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import AboutUs from './pages/AboutUs';
import Programs from './pages/Programs';
import InfoDesk from './pages/InfoDesk';
import Donation from './pages/Donation';
import Application from './pages/Application';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import Calculator from './pages/Calculator';
import NGORegister from './pages/NGORegister';
import MyApplications from './pages/MyApplications';
import Analytics from './pages/Analytics';
import Chatbot from './pages/Chatbot';
import Map from './pages/Map';
import DonationSuccess from './pages/DonationSuccess';
import Support from './pages/Support';
import Testimonials from './pages/Testimonials';
import AdminSetup from './pages/AdminSetup';

function App() {
  return (
    <Router>
      <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', width: '100%' }}>
        <Navbar />
        <main style={{ flex: 1, width: '100%', paddingTop: '80px' }}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<AboutUs />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/info-desk" element={<InfoDesk />} />
            <Route path="/donation" element={<Donation />} />
            <Route path="/application" element={<Application />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/calculator" element={<Calculator />} />
            <Route path="/ngo-register" element={<NGORegister />} />
            <Route path="/my-applications" element={<MyApplications />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/chatbot" element={<Chatbot />} />
            <Route path="/map" element={<Map />} />
            <Route path="/testimonials" element={<Testimonials />} />
            <Route path="/donation/success" element={<DonationSuccess />} />
            <Route path="/support" element={<Support />} />
            <Route path="/admin/setup" element={<AdminSetup />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}

export default App;
