const express    = require('express');
const router     = express.Router();
const Donation   = require('../models/Donation');
const User       = require('../models/User');
const { protect, admin } = require('../middleware/authMiddleware');
const stripe     = require('stripe')(process.env.STRIPE_SECRET_KEY);
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});

// ─── Helper: send donation receipt email ─────────────────────────────────────
async function sendReceiptEmail(toEmail, toName, donation) {
  if (!toEmail) return;
  try {
    await transporter.sendMail({
      from:    `"Smart Zakat" <${process.env.EMAIL_USER}>`,
      to:      toEmail,
      subject: 'Smart Zakat – Donation Receipt',
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;border:1px solid #e2e8f0;border-radius:8px;">
          <h2 style="color:#0B3D2E;text-align:center;">JazakAllah Khair!</h2>
          <p>Dear <strong>${toName || 'Donor'}</strong>,</p>
          <p>Your Zakat donation has been successfully processed.</p>
          <table style="width:100%;border-collapse:collapse;margin:20px 0;">
            <tr style="background:#f8fafc;"><td style="padding:10px;font-weight:bold;">Amount</td><td style="padding:10px;">PKR ${Number(donation.amount).toLocaleString()}</td></tr>
            <tr><td style="padding:10px;font-weight:bold;">Cause</td><td style="padding:10px;">${donation.cause}</td></tr>
            <tr style="background:#f8fafc;"><td style="padding:10px;font-weight:bold;">Transaction ID</td><td style="padding:10px;font-family:monospace;">${donation.transactionId}</td></tr>
            <tr><td style="padding:10px;font-weight:bold;">Date</td><td style="padding:10px;">${new Date(donation.createdAt || Date.now()).toLocaleDateString('en-PK')}</td></tr>
          </table>
          <p style="color:#64748b;font-size:0.9rem;">May Allah accept your charitable deed. — Smart Zakat Team</p>
        </div>`
    });
  } catch (err) {
    console.error('Receipt email error:', err.message);
  }
}

// ─── POST /api/donations/create-checkout-session ──────────────────────────────
router.post('/create-checkout-session', async (req, res) => {
  try {
    const { amount, cause, sourceOfIncome, donorId, isAnonymous } = req.body;

    if (!amount || isNaN(amount) || Number(amount) <= 0)
      return res.status(400).json({ message: 'A valid donation amount is required.' });
    if (!cause)
      return res.status(400).json({ message: 'A donation cause is required.' });

    // Resolve donor name from DB if donorId provided
    let donorName = '';
    if (donorId) {
      const user = await User.findById(donorId).select('name email');
      if (user) donorName = user.name;
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'pkr',
          product_data: {
            name:        `Zakat Donation – ${cause}`,
            description: `Supporting ${cause} through Smart Zakat`,
          },
          unit_amount: Math.round(Number(amount) * 100),
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${process.env.FRONTEND_URL}/donation/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:  `${process.env.FRONTEND_URL}/donation`,
      metadata: {
        cause,
        sourceOfIncome: sourceOfIncome || '',
        donorId:        donorId        || '',
        donorName:      donorName      || '',
        isAnonymous:    isAnonymous ? 'true' : 'false',
      }
    });

    res.json({ url: session.url });
  } catch (error) {
    console.error('Stripe Error:', error.message);
    res.status(500).json({ message: 'Failed to create checkout session.' });
  }
});

// ─── POST /api/donations/webhook ──────────────────────────────────────────────
// NOTE: Raw body applied before express.json() in server.js
router.post('/webhook', async (req, res) => {
  const sig            = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
  let event;

  try {
    if (endpointSecret && endpointSecret.startsWith('whsec_')) {
      event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
    } else {
      event = JSON.parse(req.body.toString());
    }
  } catch (err) {
    console.error('Webhook signature error:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;

    // Prevent duplicate records
    const exists = await Donation.findOne({ transactionId: session.id });
    if (exists) return res.json({ received: true });

    const meta        = session.metadata || {};
    const isAnon      = meta.isAnonymous === 'true';
    const donorName   = meta.donorName   || '';
    const donorId     = meta.donorId     || null;

    const donation = await Donation.create({
      donor:          (donorId && donorId !== '') ? donorId : null,
      donorName,
      isAnonymous:    isAnon,
      amount:         session.amount_total / 100,
      cause:          meta.cause,
      sourceOfIncome: meta.sourceOfIncome,
      transactionId:  session.id,
      status:         'completed',
    });

    // Send receipt email
    if (donorId && !isAnon) {
      const user = await User.findById(donorId).select('email name');
      if (user) await sendReceiptEmail(user.email, user.name, donation);
    } else if (session.customer_details?.email) {
      await sendReceiptEmail(
        session.customer_details.email,
        session.customer_details.name || donorName,
        donation
      );
    }
  }

  res.json({ received: true });
});

// ─── GET /api/donations/by-session/:sessionId ─────────────────────────────────
router.get('/by-session/:sessionId', async (req, res) => {
  try {
    const donation = await Donation.findOne({ transactionId: req.params.sessionId })
      .populate('donor', 'name email');

    if (!donation) {
      const session = await stripe.checkout.sessions.retrieve(req.params.sessionId);
      return res.json({
        amount:        session.amount_total / 100,
        cause:         session.metadata?.cause || 'N/A',
        transactionId: session.id,
        status:        session.payment_status,
        createdAt:     new Date(session.created * 1000),
        isAnonymous:   session.metadata?.isAnonymous === 'true',
        donorName:     session.metadata?.donorName   || '',
      });
    }

    res.json(donation);
  } catch (error) {
    console.error('by-session error:', error.message);
    res.status(500).json({ message: error.message });
  }
});

// ─── GET /api/donations/my ────────────────────────────────────────────────────
router.get('/my', protect, async (req, res) => {
  try {
    const donations = await Donation.find({ donor: req.user._id }).sort({ createdAt: -1 });
    res.json(donations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── POST /api/donations (manual fallback) ────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { donorId, donorName, isAnonymous, amount, cause, sourceOfIncome, transactionId } = req.body;
    if (!amount || isNaN(amount)) return res.status(400).json({ message: 'Valid amount required.' });
    if (!cause)                   return res.status(400).json({ message: 'Cause required.' });

    const donation = await Donation.create({
      donor:          (donorId && donorId !== '') ? donorId : null,
      donorName:      donorName    || '',
      isAnonymous:    isAnonymous  || false,
      amount:         Number(amount),
      cause,
      sourceOfIncome: sourceOfIncome || '',
      transactionId:  transactionId  || `MANUAL-${Date.now()}`,
    });

    res.status(201).json(donation);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── GET /api/donations (Admin) ───────────────────────────────────────────────
router.get('/', protect, admin, async (req, res) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 100;
    const skip  = (page - 1) * limit;

    const [donations, total] = await Promise.all([
      Donation.find()
        .populate('donor', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Donation.countDocuments()
    ]);

    // Resolve display name: populated donor name > stored donorName > 'Anonymous'
    const resolved = donations.map(d => {
      const obj        = d.toObject();
      obj.displayName  = d.isAnonymous
        ? 'Anonymous'
        : (d.donor?.name || d.donorName || 'Anonymous');
      return obj;
    });

    res.json({ donations: resolved, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
