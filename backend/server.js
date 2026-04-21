require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

// Connect to Database
connectDB();

const app = express();

// ─── CORS ────────────────────────────────────────────────────────────────────
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:5173',
  'http://localhost:3000',
  'https://smart-zakat-sys.vercel.app',
  'https://smart-zakat-sys-git-main-shahzeb-faisals-projects.vercel.app',
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    // Allow any Vercel preview deployments for this project
    if (allowedOrigins.includes(origin) || /\.vercel\.app$/.test(origin))
      return callback(null, true);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true
}));

// ─── Stripe Webhook (raw body MUST come before express.json) ────────────────
app.use('/api/donations/webhook', express.raw({ type: 'application/json' }));

// ─── Body Parsers ────────────────────────────────────────────────────────────
app.use(express.json());

// ─── Rate Limiters ───────────────────────────────────────────────────────────
// General API limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests, please try again later.' }
});

// Strict limiter for auth routes (prevent brute force)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { message: 'Too many login attempts, please try again in 15 minutes.' }
});

// Chatbot limiter (Gemini free tier quota protection)
const chatbotLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  message: { message: 'Chatbot rate limit reached. Please wait a moment.' }
});

app.use('/api/', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/register/admin', authLimiter);
app.use('/api/chatbot', chatbotLimiter);

// ─── Static Uploads ──────────────────────────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ─── Health Check ────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'ZakatFlow API is running', version: '1.0.0' });
});

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth',         require('./routes/authRoutes'));
app.use('/api/donations',    require('./routes/donationRoutes'));
app.use('/api/applications', require('./routes/applicationRoutes'));
app.use('/api/nisab',        require('./routes/nisabRoutes'));
app.use('/api/ngos',         require('./routes/ngoRoutes'));
app.use('/api/chatbot',      require('./routes/chatbotRoutes'));
app.use('/api/media',        require('./routes/mediaRoutes'));
app.use('/api/tickets',      require('./routes/ticketRoutes'));
app.use('/api/testimonials', require('./routes/testimonialRoutes'));

// ─── Global Error Handler ────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

// Local dev: start HTTP server. Vercel imports this file as a module instead.
if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  });
}

module.exports = app;
