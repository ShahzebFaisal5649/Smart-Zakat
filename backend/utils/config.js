const DEFAULT_ORIGINS = [
  'http://localhost:5173',
  'https://smart-zakat-sys.vercel.app',
];

// FRONTEND_URL may be a comma separated list; the first entry is used for redirects.
const frontendUrls = () =>
  (process.env.FRONTEND_URL || '').split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);

const frontendUrl = () => frontendUrls()[0] || DEFAULT_ORIGINS[0];
const allowedOrigins = () => [...new Set([...frontendUrls(), ...DEFAULT_ORIGINS])];

// Demo payments record a donation without charging anyone. They are only
// available when explicitly enabled, no Stripe key exists and this is not production.
const demoPaymentsEnabled = () =>
  process.env.DEMO_PAYMENTS === 'true' &&
  !process.env.STRIPE_SECRET_KEY &&
  process.env.NODE_ENV !== 'production';

module.exports = { frontendUrl, allowedOrigins, demoPaymentsEnabled };
