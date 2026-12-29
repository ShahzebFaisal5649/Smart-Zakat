import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import PublicLayout from './components/PublicLayout';
import { useSession } from './lib/session';
import { Loading } from './components/ui';
import { isStaff } from '../../shared/rules';
import Home from './pages/public/Home';

const named = (load, name) => lazy(() => load().then((m) => ({ default: m[name] })));
const info = () => import('./pages/public/Info');
const lists = () => import('./pages/public/Directory');
const auth = () => import('./pages/public/Auth');
const pledges = () => import('./pages/app/Pledges');
const requests = () => import('./pages/app/Requests');
const support = () => import('./pages/app/Support');
const account = () => import('./pages/app/Account');
const manage = () => import('./pages/app/Manage');

const Calculator = lazy(() => import('./pages/public/Calculator'));
const Give = lazy(() => import('./pages/public/Give'));
const Appeals = lazy(() => import('./pages/public/Appeals'));
const Assistant = lazy(() => import('./pages/public/Assistant'));
const PledgeLookup = named(info, 'PledgeLookup');
const Programs = named(info, 'Programs');
const Learn = named(info, 'Learn');
const About = named(info, 'About');
const NotFound = named(info, 'NotFound');
const Organisations = named(lists, 'Organisations');
const Updates = named(lists, 'Updates');
const Stories = named(lists, 'Stories');
const SignIn = named(auth, 'SignIn');
const Register = named(auth, 'Register');
const Setup = named(auth, 'Setup');
const Reset = named(auth, 'Reset');
const Ledger = lazy(() => import('./pages/app/Ledger'));

const Shell = lazy(() => import('./pages/app/Shell'));
const Overview = lazy(() => import('./pages/app/Overview'));
const Pledges = named(pledges, 'Pledges');
const PledgeDetail = named(pledges, 'PledgeDetail');
const Requests = named(requests, 'Requests');
const NewRequest = named(requests, 'NewRequest');
const RequestDetail = named(requests, 'RequestDetail');
const Tickets = named(support, 'Tickets');
const TicketDetail = named(support, 'TicketDetail');
const Calculations = named(account, 'Calculations');
const Notifications = named(account, 'Notifications');
const Settings = named(account, 'Settings');
const MyOrganisation = named(account, 'MyOrganisation');
const Feedback = named(account, 'Feedback');
const OrganisationReview = named(manage, 'OrganisationReview');
const UpdatesAdmin = named(manage, 'UpdatesAdmin');
const People = named(manage, 'People');
const Analytics = named(manage, 'Analytics');
const Prices = named(manage, 'Prices');

const Guard = ({ need, children }) => {
  const { user } = useSession();
  const location = useLocation();
  if (user === undefined) return <div className="container page-wait"><Loading /></div>;
  if (!user) return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  if ((need === 'staff' && !isStaff(user.role)) || (need === 'admin' && user.role !== 'admin')) return <Navigate to="/app" replace />;
  return children;
};

// Addresses from earlier versions of the site keep working.
const MOVED = [
  ['/donation', '/give'], ['/donation/success', '/give'], ['/my-donations', '/app/pledges'], ['/application', '/app/requests/new'],
  ['/my-applications', '/app/requests'], ['/login', '/signin'], ['/ngo-register', '/app/organisation'], ['/chatbot', '/assistant'],
  ['/map', '/appeals'], ['/support', '/app/support'], ['/testimonials', '/stories'], ['/info-desk', '/learn'],
  ['/admin', '/app'], ['/analytics', '/app/analytics'], ['/admin/setup', '/setup'],
];

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <Suspense fallback={<div className="container page-wait"><Loading /></div>}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/calculator" element={<Calculator />} />
          <Route path="/give" element={<Give />} />
          <Route path="/pledge" element={<PledgeLookup />} />
          <Route path="/pledge/:reference" element={<PledgeLookup />} />
          <Route path="/appeals" element={<Appeals />} />
          <Route path="/organisations" element={<Organisations />} />
          <Route path="/updates" element={<Updates />} />
          <Route path="/stories" element={<Stories />} />
          <Route path="/programs" element={<Programs />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/about" element={<About />} />
          <Route path="/assistant" element={<Assistant />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/register" element={<Register />} />
          <Route path="/setup" element={<Setup />} />
          <Route path="/reset" element={<Reset />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="/app" element={<Guard><Shell /></Guard>}>
          <Route index element={<Overview />} />
          <Route path="pledges" element={<Pledges />} />
          <Route path="pledges/:id" element={<PledgeDetail />} />
          <Route path="requests" element={<Requests />} />
          <Route path="requests/new" element={<NewRequest />} />
          <Route path="requests/:id" element={<RequestDetail />} />
          <Route path="support" element={<Tickets />} />
          <Route path="support/:id" element={<TicketDetail />} />
          <Route path="calculations" element={<Calculations />} />
          <Route path="ledger" element={<Ledger />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="organisation" element={<MyOrganisation />} />
          <Route path="feedback" element={<Feedback />} />
          <Route path="settings" element={<Settings />} />
          <Route path="organisations" element={<Guard need="staff"><OrganisationReview /></Guard>} />
          <Route path="analytics" element={<Guard need="staff"><Analytics /></Guard>} />
          <Route path="updates" element={<Guard need="admin"><UpdatesAdmin /></Guard>} />
          <Route path="people" element={<Guard need="admin"><People /></Guard>} />
          <Route path="prices" element={<Guard need="admin"><Prices /></Guard>} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Route>
        {MOVED.map(([from, to]) => <Route key={from} path={from} element={<Navigate to={to} replace />} />)}
      </Routes>
    </Suspense>
  );
}
