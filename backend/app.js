// Builds the Express app without connecting to a database or listening, so tests can import it.
const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');
const { allowedOrigins } = require('./utils/config');

function createApp({ rateLimits = true } = {}) {
  const app = express();
  const origins = allowedOrigins();
  // Hosts such as Render and Vercel sit behind one proxy. Without this every visitor
  // shares the proxy's address, and one busy visitor rate limits all of them.
  app.set('trust proxy', 1);

  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || origins.includes(origin)) return callback(null, true);
      const err = new Error('Not allowed by CORS');
      err.status = 403;
      callback(err);
    },
  }));

  // Stripe signs the raw body, so this must run before express.json().
  app.use('/api/donations/webhook', express.raw({ type: 'application/json' }));
  app.use(express.json({ limit: '100kb' }));

  if (rateLimits) {
    const limiter = (windowMs, max, message) =>
      rateLimit({ windowMs, max, standardHeaders: true, legacyHeaders: false, message: { message } });
    app.use('/api/', limiter(15 * 60 * 1000, 600, 'Too many requests, please try again later.'));
    const authLimiter = limiter(15 * 60 * 1000, 20, 'Too many attempts, please try again in 15 minutes.');
    app.use(['/api/auth/login', '/api/auth/register', '/api/auth/admin'], authLimiter);
    app.use('/api/chatbot', limiter(60 * 1000, 10, 'Chatbot rate limit reached. Please wait a moment.'));
  }

  // Only the admin-published media gallery is public. Applicant documents are
  // served through an authenticated route in applicationRoutes.
  app.use('/uploads/media', express.static(path.join(__dirname, 'uploads', 'media')));

  app.get('/', (req, res) => res.json({ status: 'ok', message: 'Smart Zakat API is running' }));

  app.use('/api/auth', require('./routes/authRoutes'));
  app.use('/api/donations', require('./routes/donationRoutes'));
  app.use('/api/applications', require('./routes/applicationRoutes'));
  app.use('/api/nisab', require('./routes/nisabRoutes'));
  app.use('/api/ngos', require('./routes/ngoRoutes'));
  app.use('/api/chatbot', require('./routes/chatbotRoutes'));
  app.use('/api/media', require('./routes/mediaRoutes'));
  app.use('/api/tickets', require('./routes/ticketRoutes'));
  app.use('/api/testimonials', require('./routes/testimonialRoutes'));
  app.use('/api/stats', require('./routes/statsRoutes'));

  app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));

  app.use((err, req, res, next) => {
    let status = err.status || 500;
    if (err.name === 'MulterError' || err.name === 'ValidationError') status = 400;
    if (err.name === 'CastError') status = 400;
    if (status >= 500) console.error('Unhandled error:', err.message);
    // Cast errors name the database model and field, which visitors do not need.
    const message = err.name === 'CastError' ? 'Invalid id or value.' : err.message;
    res.status(status).json({ message: status >= 500 ? 'Internal server error' : message });
  });

  return app;
}

module.exports = createApp;
