const express = require('express');
const crypto = require('crypto');
const Donation = require('../models/Donation');
const User = require('../models/User');
const { protect, optionalAuth, admin } = require('../middleware/authMiddleware');
const { frontendUrl, demoPaymentsEnabled } = require('../utils/config');
const { writeReceipt } = require('../utils/receipt');
const { sendMail } = require('../utils/mailer');
const { escapeHtml } = require('../utils/html');

const router = express.Router();
const { STAGES } = Donation;
const MIN_AMOUNT = 100;
const MAX_AMOUNT = 100_000_000;

let stripeClient;
const stripe = () => {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  stripeClient ||= require('stripe')(process.env.STRIPE_SECRET_KEY);
  return stripeClient;
};

const receiptEmail = (to, name, donation) => sendMail({
  to,
  subject: 'Smart Zakat donation receipt',
  html: `<p>Dear ${escapeHtml(name || 'Donor')},</p>
    <p>JazakAllah Khair. We received your donation of <strong>PKR ${Number(donation.amount).toLocaleString('en-US')}</strong>
    for ${escapeHtml(donation.cause)}.</p><p>Reference: ${escapeHtml(donation.transactionId)}</p>`,
});

function validateInput(body) {
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount < MIN_AMOUNT || amount > MAX_AMOUNT) {
    return { error: `Donation amount must be between PKR ${MIN_AMOUNT} and ${MAX_AMOUNT.toLocaleString('en-US')}.` };
  }
  if (typeof body.cause !== 'string' || !body.cause.trim()) return { error: 'A donation cause is required.' };
  return {
    amount: Math.round(amount * 100) / 100,
    cause: body.cause.trim().slice(0, 100),
    sourceOfIncome: String(body.sourceOfIncome || '').slice(0, 100),
    isAnonymous: Boolean(body.isAnonymous),
  };
}

router.get('/config', (req, res) => {
  res.json({ mode: stripe() ? 'stripe' : demoPaymentsEnabled() ? 'demo' : 'disabled' });
});

// The donor is taken from the login token, never from the request body.
router.post('/create-checkout-session', optionalAuth, async (req, res) => {
  const input = validateInput(req.body);
  if (input.error) return res.status(400).json({ message: input.error });
  const donorName = req.user?.name || '';

  if (demoPaymentsEnabled()) {
    const donation = await Donation.create({
      ...input, donor: req.user?._id || null, donorName,
      status: 'completed', transactionId: `DEMO-${crypto.randomUUID()}`,
    });
    return res.json({ url: `${frontendUrl()}/donation/success?session_id=${donation.transactionId}`, demo: true });
  }

  if (!stripe()) return res.status(503).json({ message: 'Online payments are not configured on this server.' });

  try {
    const session = await stripe().checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'pkr',
          product_data: { name: `Zakat donation: ${input.cause}` },
          unit_amount: Math.round(input.amount * 100),
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${frontendUrl()}/donation/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl()}/donation`,
      metadata: {
        cause: input.cause,
        sourceOfIncome: input.sourceOfIncome,
        donorId: req.user ? String(req.user._id) : '',
        donorName,
        isAnonymous: String(input.isAnonymous),
      },
    });
    res.json({ url: session.url });
  } catch (err) {
    console.error('Stripe error:', err.message);
    res.status(502).json({ message: 'Failed to create checkout session.' });
  }
});

// Only signed Stripe events are accepted.
router.post('/webhook', async (req, res) => {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe() || !secret) return res.status(503).json({ message: 'Webhook is not configured.' });

  let event;
  try {
    event = stripe().webhooks.constructEvent(req.body, req.headers['stripe-signature'], secret);
  } catch (err) {
    console.error('Webhook signature error:', err.message);
    return res.status(400).json({ message: 'Invalid signature.' });
  }

  const session = event.data.object;
  if (event.type === 'checkout.session.completed' && session.payment_status === 'paid'
      && !(await Donation.exists({ transactionId: session.id }))) {
    const meta = session.metadata || {};
    const donation = await Donation.create({
      donor: meta.donorId || null,
      donorName: meta.donorName || '',
      isAnonymous: meta.isAnonymous === 'true',
      amount: session.amount_total / 100,
      cause: meta.cause,
      sourceOfIncome: meta.sourceOfIncome,
      transactionId: session.id,
      status: 'completed',
    });
    const user = meta.donorId ? await User.findById(meta.donorId).select('email name') : null;
    await receiptEmail(user?.email || session.customer_details?.email, user?.name, donation);
  }

  res.json({ received: true });
});

// The session id is an unguessable capability, so guests can see their own result.
// Only non personal fields are returned. `recorded` is false until the webhook lands.
router.get('/by-session/:sessionId', async (req, res) => {
  const donation = await Donation.findOne({ transactionId: req.params.sessionId });
  if (donation) {
    const { amount, cause, transactionId, createdAt, isAnonymous } = donation;
    return res.json({ amount, cause, transactionId, createdAt, isAnonymous, status: 'paid', recorded: true });
  }
  if (!stripe() || !req.params.sessionId.startsWith('cs_')) {
    return res.status(404).json({ message: 'Donation not found.' });
  }
  try {
    const session = await stripe().checkout.sessions.retrieve(req.params.sessionId);
    res.json({
      amount: session.amount_total / 100,
      cause: session.metadata?.cause || '',
      transactionId: session.id,
      createdAt: new Date(session.created * 1000),
      status: session.payment_status,
      recorded: false,
    });
  } catch {
    res.status(404).json({ message: 'Donation not found.' });
  }
});

const sendReceipt = async (donation, res) => {
  const donor = donation.donor ? await User.findById(donation.donor).select('name') : null;
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="smart-zakat-receipt-${String(donation._id).slice(-8)}.pdf"`);
  writeReceipt(donation, donor?.name || donation.donorName, res);
};

router.get('/by-session/:sessionId/receipt', async (req, res) => {
  const donation = await Donation.findOne({ transactionId: req.params.sessionId });
  if (!donation) return res.status(404).json({ message: 'Receipt is not ready yet.' });
  await sendReceipt(donation, res);
});

router.get('/my', protect, async (req, res) => {
  res.json(await Donation.find({ donor: req.user._id }).sort({ createdAt: -1 }));
});

router.get('/:id/receipt', protect, async (req, res) => {
  const donation = await Donation.findById(req.params.id);
  const owns = donation?.donor && String(donation.donor) === String(req.user._id);
  if (!donation || (!owns && req.user.role !== 'admin')) {
    return res.status(404).json({ message: 'Donation not found.' });
  }
  await sendReceipt(donation, res);
});

// Admin moves a donation forward: received -> allocated -> distributed.
router.post('/:id/timeline', protect, admin, async (req, res) => {
  const donation = await Donation.findById(req.params.id);
  if (!donation) return res.status(404).json({ message: 'Donation not found.' });

  // Records created before timelines existed start at "received".
  if (donation.timeline.length === 0) donation.timeline.push({ stage: 'received', at: donation.createdAt });
  const current = donation.timeline[donation.timeline.length - 1].stage;
  const next = STAGES[STAGES.indexOf(current) + 1];
  const { stage, note } = req.body;
  if (!next || stage !== next) {
    return res.status(400).json({ message: next ? `The next stage is "${next}".` : 'This donation is already distributed.' });
  }
  donation.timeline.push({ stage, note: String(note || '').trim().slice(0, 300) });
  await donation.save();
  res.json(donation);
});

// Manual (offline) donations can only be recorded by the admin.
router.post('/', protect, admin, async (req, res) => {
  const input = validateInput(req.body);
  if (input.error) return res.status(400).json({ message: input.error });
  const donation = await Donation.create({
    ...input,
    donorName: String(req.body.donorName || '').slice(0, 100),
    status: 'completed',
    transactionId: `MANUAL-${crypto.randomUUID()}`,
  });
  res.status(201).json(donation);
});

router.get('/', protect, admin, async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 500);
  const [donations, total] = await Promise.all([
    Donation.find().populate('donor', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Donation.countDocuments(),
  ]);
  const resolved = donations.map((d) => ({
    ...d.toObject(),
    displayName: d.isAnonymous ? 'Anonymous' : d.donor?.name || d.donorName || 'Guest',
    // An anonymous gift must not expose the donor, even to the dashboard.
    donor: d.isAnonymous ? null : d.donor,
    donorName: d.isAnonymous ? '' : d.donorName,
  }));
  res.json({ donations: resolved, total, page, pages: Math.ceil(total / limit) });
});

module.exports = router;
