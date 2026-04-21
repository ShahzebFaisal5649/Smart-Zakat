const express = require('express');
const router = express.Router();
const NGO = require('../models/NGO');
const { protect, admin } = require('../middleware/authMiddleware');
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// @desc    Register a new NGO
// @route   POST /api/ngos
// @access  Public
router.post('/', async (req, res) => {
  try {
    const { name, registrationNumber, email, phone, address, focusArea, description, requiredAmount } = req.body;
    
    const existing = await NGO.findOne({ registrationNumber });
    if (existing) {
      return res.status(400).json({ message: 'An NGO with this registration number already exists.' });
    }

    const ngo = await NGO.create({ name, registrationNumber, email, phone, address, focusArea, description, requiredAmount });
    res.status(201).json(ngo);
  } catch (error) {
    console.error('NGO Registration Error:', error.message);
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get all NGOs
// @route   GET /api/ngos
// @access  Private/Admin
router.get('/', protect, admin, async (req, res) => {
  try {
    const ngos = await NGO.find().sort({ createdAt: -1 });
    res.json(ngos);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update NGO status (Approve/Reject)
// @route   PUT /api/ngos/:id
// @access  Private/Admin
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const ngo = await NGO.findById(req.params.id);

    if (!ngo) return res.status(404).json({ message: 'NGO not found' });

    ngo.status = req.body.status || ngo.status;
    if (req.body.adminComment !== undefined) {
      ngo.adminComment = req.body.adminComment;
    }
    const updatedNGO = await ngo.save();

    // Send email notification
    if (req.body.status === 'approved' || req.body.status === 'rejected') {
      let customMessage = '';
      if (req.body.status === 'rejected' && ngo.adminComment) {
        customMessage = `<div style="background-color:#f8fafc;padding:15px;border-left:4px solid #ef4444;margin:15px 0;">
          <p style="margin:0;color:#334155;"><strong>Reason for Rejection:</strong> ${ngo.adminComment}</p>
        </div>`;
      }

      const mailOptions = {
        from: `"ZakatFlow Admin" <${process.env.EMAIL_USER}>`,
        to: ngo.email,
        subject: `ZakatFlow NGO Registration: ${req.body.status.toUpperCase()}`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;border:1px solid #e2e8f0;border-radius:8px;">
            <h2 style="color:#0f766e;text-align:center;">ZakatFlow NGO Portal</h2>
            <p>Dear <strong>${ngo.name}</strong>,</p>
            <p>Your NGO registration request has been reviewed by our administration team.</p>
            <div style="background-color:${req.body.status === 'approved' ? '#dcfce7' : '#fee2e2'};color:${req.body.status === 'approved' ? '#166534' : '#991b1b'};padding:15px;border-radius:6px;text-align:center;margin:20px 0;">
              <h3 style="margin:0;">Status: ${req.body.status.toUpperCase()}</h3>
            </div>
            <p>${req.body.status === 'approved'
              ? 'Congratulations! Your NGO has been approved on ZakatFlow. You will now be eligible to receive Zakat funds. Our team will contact you shortly.'
              : 'We regret to inform you that your NGO registration could not be approved at this time.'}</p>
            ${customMessage}
            <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
            <p style="font-size:0.8rem;color:#64748b;text-align:center;">This is an automated message from ZakatFlow. Please do not reply.</p>
          </div>
        `
      };

      transporter.sendMail(mailOptions, (err, info) => {
        if (err) console.error('NGO Email Error:', err);
        else console.log('NGO email sent:', info.response);
      });
    }

    res.json(updatedNGO);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
