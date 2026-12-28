// Starts the API against a throwaway in-memory MongoDB filled with made-up data.
// Nothing is stored on disk and no payment or email provider is contacted.
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const crypto = require('crypto');

const DEMO = { admin: 'admin@example.com', donor: 'donor@example.com', password: 'DemoPass123' };

async function main() {
  const mongo = await MongoMemoryServer.create();
  Object.assign(process.env, {
    MONGO_URI: mongo.getUri('smart-zakat-demo'),
    JWT_SECRET: crypto.randomBytes(32).toString('hex'),
    ADMIN_SECRET: 'demo-admin-secret',
    DEMO_PAYMENTS: 'true',
    FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
    NODE_ENV: 'development',
  });
  // Make sure no real service is reached from a demo run.
  for (const key of ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'EMAIL_USER', 'EMAIL_PASS',
    'GEMINI_API_KEY', 'GROQ_API_KEY', 'GOLD_API_KEY', 'METAL_API_KEY']) delete process.env[key];

  await mongoose.connect(process.env.MONGO_URI);
  await seed();

  const port = Number(process.env.PORT) || 5000;
  require('../app')().listen(port, () => {
    console.log(`Demo API on http://localhost:${port}`);
    console.log(`Admin: ${DEMO.admin}  Donor: ${DEMO.donor}  Password: ${DEMO.password}`);
  });
}

async function seed() {
  const User = require('../models/User');
  const Donation = require('../models/Donation');
  const Application = require('../models/Application');
  const NGO = require('../models/NGO');
  const Ticket = require('../models/Ticket');
  const Testimonial = require('../models/Testimonial');
  const { getCoords } = require('../utils/districtCoords');

  await User.create({ name: 'Demo Admin', email: DEMO.admin, password: DEMO.password, role: 'admin' });
  const donor = await User.create({ name: 'Ayesha Demo', email: DEMO.donor, password: DEMO.password });

  const now = new Date();
  const monthsAgo = (n, day) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - n, day, 9));
    return d > now ? new Date(now - 3600_000) : d;
  };
  const rows = [
    [5, 6, 18000, 'Education Endowment', 3], [4, 11, 26000, 'Health Compassion', 3],
    [4, 20, 9000, 'General Pool', 3], [3, 3, 42000, 'Emergency Relief', 3],
    [2, 9, 31000, 'Education Endowment', 3], [2, 24, 15000, 'Orphan Welfare', 3],
    [1, 8, 55000, 'Health Compassion', 2], [1, 19, 22000, 'Clean Water Initiative', 2],
    [0, 2, 38000, 'Education Endowment', 1],
  ];
  const notes = ['', 'Assigned to a verified request', 'Delivered to the family'];
  for (const [ago, day, amount, cause, stages] of rows) {
    const createdAt = monthsAgo(ago, day);
    await Donation.create({
      donor: donor._id, donorName: donor.name, amount, cause, status: 'completed',
      sourceOfIncome: 'Salary', createdAt, transactionId: `DEMO-${crypto.randomUUID()}`,
      timeline: Donation.STAGES.slice(0, stages).map((stage, i) => ({
        stage, note: notes[i], at: new Date(Math.min(+createdAt + i * 4 * 86400_000, +now)),
      })),
    });
  }

  const applicants = [
    ['Sample Applicant One', 'Lahore', 'Knowledge Endowment (Education)', 45000, 'approved'],
    ['Sample Applicant Two', 'Karachi', 'Health Compassion (Medical)', 80000, 'approved'],
    ['Sample Applicant Three', 'Peshawar', 'Sustenance Support (Guzara)', 30000, 'approved'],
    ['Sample Applicant Four', 'Quetta', 'Economic Spark (Business)', 60000, 'approved'],
    ['Sample Applicant Five', 'Multan', 'Health Compassion (Medical)', 52000, 'pending'],
    ['Sample Applicant Six', 'Faisalabad', 'Sustenance Support (Guzara)', 25000, 'pending'],
    ['Sample Applicant Seven', 'Sukkur', 'Knowledge Endowment (Education)', 20000, 'rejected'],
  ];
  for (const [i, [name, district, scheme, amountNeeded, status]] of applicants.entries()) {
    await Application.create({
      name, district, scheme, amountNeeded, status,
      cnic: `00000-000000${i}-0`, email: `applicant${i + 1}@example.com`,
      address: 'Sample address', phone: '0300-0000000', ...getCoords(district),
    });
  }

  const ngos = [
    ['Sample Learning Trust', 'Education', 'approved'], ['Sample Health Network', 'Health', 'approved'],
    ['Sample Relief Society', 'Disaster Relief', 'pending'], ['Sample Care Homes', 'Orphan Welfare', 'approved'],
  ];
  for (const [i, [name, focusArea, status]] of ngos.entries()) {
    await NGO.create({
      name, focusArea, status, registrationNumber: `DEMO-${i + 1}`, email: `ngo${i + 1}@example.com`,
      phone: '0300-0000000', address: 'Sample address', description: 'Made-up organisation for the demo.',
      requiredAmount: 200000 + i * 50000,
    });
  }

  await Ticket.create({
    subject: 'Receipt question', description: 'Where do I find my receipt?', category: 'donation',
    submittedBy: donor._id,
  });
  await Testimonial.create({
    name: 'Sample Donor', message: 'Made-up feedback: the calculator made my Zakat easy to work out.',
    rating: 5, isApproved: true,
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
