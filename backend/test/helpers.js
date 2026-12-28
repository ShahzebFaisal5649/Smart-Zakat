const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const request = require('supertest');
const createApp = require('../app');
const User = require('../models/User');

async function startTestApp() {
  Object.assign(process.env, { JWT_SECRET: 'test-secret', ADMIN_SECRET: 'test-admin-secret' });
  for (const key of ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'EMAIL_USER', 'EMAIL_PASS',
    'GEMINI_API_KEY', 'GROQ_API_KEY', 'GOLD_API_KEY', 'METAL_API_KEY', 'FRONTEND_URL',
    'DEMO_PAYMENTS', 'NODE_ENV']) delete process.env[key];

  const mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await mongoose.syncIndexes();
  const api = request(createApp({ rateLimits: false }));

  const login = async (email, role = 'donor') => {
    const user = await User.create({ name: email.split('@')[0], email, password: 'secret123', role });
    const res = await api.post('/api/auth/login').send({ email, password: 'secret123' });
    return { user, auth: { Authorization: `Bearer ${res.body.token}` } };
  };
  const stop = async () => {
    await mongoose.disconnect();
    await mongo.stop();
  };
  return { api, login, stop };
}

module.exports = { startTestApp };
