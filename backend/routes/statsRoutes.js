const express = require('express');
const Donation = require('../models/Donation');
const Application = require('../models/Application');
const NGO = require('../models/NGO');
const User = require('../models/User');
const Ticket = require('../models/Ticket');
const { protect, admin } = require('../middleware/authMiddleware');

const router = express.Router();

const groupCount = (Model, field) => Model.aggregate([
  { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  { $sort: { count: -1 } },
]).then((rows) => rows.map((r) => ({ name: r._id || 'Other', count: r.count })));

// Last `n` calendar months (UTC) including empty ones, oldest first.
function lastMonths(n, now = new Date()) {
  return Array.from({ length: n }, (_, i) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (n - 1 - i), 1)));
}

// Totals are aggregated in the database so they are not limited by list pagination.
router.get('/', protect, admin, async (req, res) => {
  const months = lastMonths(6);
  const [totals, byMonth, byCause, byStage, applicationStatus, schemes, ngoFocus, users, openTickets] = await Promise.all([
    Donation.aggregate([{ $group: { _id: null, amount: { $sum: '$amount' }, count: { $sum: 1 } } }]),
    Donation.aggregate([
      { $match: { createdAt: { $gte: months[0] } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, amount: { $sum: '$amount' } } },
    ]),
    Donation.aggregate([{ $group: { _id: '$cause', amount: { $sum: '$amount' } } }, { $sort: { amount: -1 } }]),
    Donation.aggregate([
      { $group: { _id: { $ifNull: [{ $last: '$timeline.stage' }, 'received'] }, amount: { $sum: '$amount' } } },
    ]),
    groupCount(Application, 'status'),
    groupCount(Application, 'scheme'),
    groupCount(NGO, 'focusArea'),
    groupCount(User, 'role'),
    Ticket.countDocuments({ status: { $in: ['open', 'in-progress'] } }),
  ]);

  const monthAmount = new Map(byMonth.map((m) => [m._id, m.amount]));
  const stageAmount = new Map(byStage.map((s) => [s._id, s.amount]));
  res.json({
    totalAmount: totals[0]?.amount || 0,
    donationCount: totals[0]?.count || 0,
    monthly: months.map((d) => ({ month: d.toISOString().slice(0, 7), amount: monthAmount.get(d.toISOString().slice(0, 7)) || 0 })),
    byCause: byCause.map((c) => ({ name: c._id, amount: c.amount })),
    byStage: Donation.STAGES.map((name) => ({ name, amount: stageAmount.get(name) || 0 })),
    applicationStatus,
    schemes,
    ngoFocus,
    users,
    openTickets,
  });
});

module.exports = router;
