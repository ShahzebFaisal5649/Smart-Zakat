import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import DemoBanner from './components/DemoBanner';

// Everything except the landing page is loaded on demand (charts and maps are large).
const AboutUs = lazy(() => import('./pages/AboutUs'));
const Programs = lazy(() => import('./pages/Programs'));
const InfoDesk = lazy(() => import('./pages/InfoDesk'));
const Calculator = lazy(() => import('./pages/Calculator'));
const Donation = lazy(() => import('./pages/Donation'));
const DonationSuccess = lazy(() => import('./pages/DonationSuccess'));
const MyDonations = lazy(() => import('./pages/MyDonations'));
const Application = lazy(() => import('./pages/Application'));
const MyApplications = lazy(() => import('./pages/MyApplications'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const NGORegister = lazy(() => import('./pages/NGORegister'));
const Chatbot = lazy(() => import('./pages/Chatbot'));
const AppealMap = lazy(() => import('./pages/Map'));
const Support = lazy(() => import('./pages/Support'));
const Testimonials = lazy(() => import('./pages/Testimonials'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const Analytics = lazy(() => import('./pages/Analytics'));
const AdminSetup = lazy(() => import('./pages/AdminSetup'));
const NotFound = lazy(() => import('./pages/NotFound'));

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

const signedIn = (page, role) => <ProtectedRoute role={role}>{page}</ProtectedRoute>;

function App() {
  return (
    <Router>
      <ScrollToTop />
      <div className="app-shell">
        <DemoBanner />
        <Navbar />
        <main>
          <Suspense fallback={<p className="page-loading">Loading...</p>}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<AboutUs />} />
              <Route path="/programs" element={<Programs />} />
              <Route path="/info-desk" element={<InfoDesk />} />
              <Route path="/calculator" element={<Calculator />} />
              <Route path="/donation" element={<Donation />} />
              <Route path="/donation/success" element={<DonationSuccess />} />
              <Route path="/my-donations" element={signedIn(<MyDonations />)} />
              <Route path="/application" element={signedIn(<Application />)} />
              <Route path="/my-applications" element={signedIn(<MyApplications />)} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/ngo-register" element={<NGORegister />} />
              <Route path="/chatbot" element={<Chatbot />} />
              <Route path="/map" element={<AppealMap />} />
              <Route path="/support" element={<Support />} />
              <Route path="/testimonials" element={<Testimonials />} />
              <Route path="/admin" element={signedIn(<AdminDashboard />, 'admin')} />
              <Route path="/analytics" element={signedIn(<Analytics />, 'admin')} />
              <Route path="/admin/setup" element={<AdminSetup />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
        <Footer />
      </div>
    </Router>
  );
}

export default App;
