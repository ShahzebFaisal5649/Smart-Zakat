const express = require('express');
const NGO = require('../models/NGO');
const { protect, admin } = require('../middleware/authMiddleware');
const { sendMail } = require('../utils/mailer');
const { escapeHtml } = require('../utils/html');

const router = express.Router();
const FIELDS = ['name', 'registrationNumber', 'email', 'phone', 'address', 'focusArea', 'description', 'requiredAmount'];

router.post('/', async (req, res) => {
  const data = Object.fromEntries(FIELDS.map((k) => [k, req.body?.[k]]));
  if (FIELDS.some((k) => typeof data[k] === 'object' && data[k] !== null)) {
    return res.status(400).json({ message: 'Each field must be plain text or a number.' });
  }
  if (await NGO.exists({ registrationNumber: String(data.registrationNumber || '') })) {
    return res.status(400).json({ message: 'An NGO with this registration number already exists.' });
  }
  res.status(201).json(await NGO.create(data));
});

router.get('/', protect, admin, async (req, res) => {
  res.json(await NGO.find().sort({ createdAt: -1 }));
});

router.put('/:id', protect, admin, async (req, res) => {
  const ngo = await NGO.findById(req.params.id);
  if (!ngo) return res.status(404).json({ message: 'NGO not found' });

  const { status, adminComment } = req.body;
  if (status) ngo.status = status;
  if (adminComment !== undefined) ngo.adminComment = String(adminComment);
  const updated = await ngo.save();

  if (status === 'approved' || status === 'rejected') {
    const reason = status === 'rejected' && updated.adminComment
      ? `<p><strong>Reason:</strong> ${escapeHtml(updated.adminComment)}</p>` : '';
    sendMail({
      to: updated.email,
      subject: `Smart Zakat NGO registration ${status}`,
      html: `<p>Dear ${escapeHtml(updated.name)},</p>
        <p>Your NGO registration has been <strong>${status}</strong>.</p>${reason}`,
    });
  }
  res.json(updated);
});

module.exports = router;
