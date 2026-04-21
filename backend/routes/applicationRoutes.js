const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const Application = require('../models/Application');
const { protect, admin } = require('../middleware/authMiddleware');
const { getCoords }      = require('../utils/districtCoords');
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});

// ─── Multer: validated file upload ───────────────────────────────────────────
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_SIZE_MB  = 5;

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_SIZE_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME.includes(file.mimetype)) return cb(null, true);
    cb(new Error('Only JPEG, PNG, WEBP and PDF files are allowed for CNIC proof.'));
  }
});

// ─── @desc  Get approved applications (public, for map) ──────────────────────
// ─── @route GET /api/applications/public ─────────────────────────────────────
router.get('/public', async (req, res) => {
  try {
    const applications = await Application.find({ status: 'approved' })
      .select('name district scheme description amountNeeded lat lng status')
      .sort({ createdAt: -1 });

    // Auto-inject coordinates for apps that don't have them stored yet
    const withCoords = applications.map(app => {
      const obj = app.toObject();
      if (!obj.lat || !obj.lng) {
        const coords = getCoords(obj.district);
        if (coords) { obj.lat = coords.lat; obj.lng = coords.lng; }
      }
      return obj;
    });

    // Return only those with valid coordinates
    const mappable = withCoords.filter(a => a.lat && a.lng);
    res.json(mappable);
  } catch (error) {
    console.error('Public applications error:', error.message);
    res.status(500).json({ message: error.message });
  }
});

// ─── @desc  Get current user's applications ───────────────────────────────────
// ─── @route GET /api/applications/my ─────────────────────────────────────────
router.get('/my', protect, async (req, res) => {
  try {
    const applications = await Application.find({ email: req.user.email }).sort({ createdAt: -1 });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── @desc  Submit a Zakat application ───────────────────────────────────────
// ─── @route POST /api/applications ───────────────────────────────────────────
router.post('/', upload.single('cnicProof'), async (req, res) => {
  try {
    const { applicantId, name, cnic, email, address, district, phone, scheme, description, amountNeeded } = req.body;

    // Basic validation
    if (!name || !cnic || !email || !address || !district || !phone || !scheme) {
      return res.status(400).json({ message: 'All required fields must be provided.' });
    }
    if (!/^\d{5}-\d{7}-\d{1}$/.test(cnic)) {
      return res.status(400).json({ message: 'CNIC must be in format 12345-1234567-1' });
    }

    const cnicProof = req.file ? `/uploads/${req.file.filename}` : '';

    // Auto-lookup coordinates from district name
    const coords = getCoords(district);

    const application = await Application.create({
      applicant:    (applicantId && applicantId !== '') ? applicantId : null,
      name, cnic, email, address, district, phone, scheme,
      description:  description || '',
      amountNeeded: Number(amountNeeded) || 0,
      lat:          coords ? coords.lat : null,
      lng:          coords ? coords.lng : null,
      cnicProof
    });

    res.status(201).json(application);
  } catch (error) {
    console.error('Application Error:', error.message);
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: `File too large. Maximum size is ${MAX_SIZE_MB}MB.` });
    }
    res.status(500).json({ message: error.message });
  }
});

// ─── @desc  Get all applications (Admin) ─────────────────────────────────────
// ─── @route GET /api/applications ────────────────────────────────────────────
router.get('/', protect, admin, async (req, res) => {
  try {
    const page  = parseInt(req.query.page)  || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip  = (page - 1) * limit;

    const [applications, total] = await Promise.all([
      Application.find().populate('applicant', 'name email').sort({ createdAt: -1 }).skip(skip).limit(limit),
      Application.countDocuments()
    ]);

    res.json({ applications, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── @desc  Update application status ────────────────────────────────────────
// ─── @route PUT /api/applications/:id ────────────────────────────────────────
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const application = await Application.findById(req.params.id);
    if (!application) return res.status(404).json({ message: 'Application not found' });

    application.status = req.body.status || application.status;
    if (req.body.adminComment !== undefined) application.adminComment = req.body.adminComment;

    const updated = await application.save();

    // Send email notification
    if (req.body.status === 'approved' || req.body.status === 'rejected') {
      const isApproved = req.body.status === 'approved';
      const customMsg  = (!isApproved && application.adminComment)
        ? `<div style="background:#f8fafc;padding:15px;border-left:4px solid #ef4444;margin:15px 0;">
            <p style="margin:0;color:#334155;"><strong>Rejection Reason:</strong> ${application.adminComment}</p>
           </div>`
        : '';

      transporter.sendMail({
        from:    `"ZakatFlow Admin" <${process.env.EMAIL_USER}>`,
        to:      application.email,
        subject: `ZakatFlow Application Status: ${req.body.status.toUpperCase()}`,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;border:1px solid #e2e8f0;border-radius:8px;">
            <h2 style="color:#0f766e;text-align:center;">ZakatFlow Notification</h2>
            <p>Dear <strong>${application.name}</strong>,</p>
            <p>Your application for <strong>${application.scheme}</strong> has been reviewed.</p>
            <div style="background:${isApproved ? '#dcfce7' : '#fee2e2'};color:${isApproved ? '#166534' : '#991b1b'};padding:15px;border-radius:6px;text-align:center;margin:20px 0;">
              <h3 style="margin:0;">Status: ${req.body.status.toUpperCase()}</h3>
            </div>
            <p>${isApproved
              ? 'Congratulations! Your application has been approved. Our team will contact you shortly regarding disbursement.'
              : 'We regret to inform you that your application could not be approved at this time.'}</p>
            ${customMsg}
            <hr style="border:none;border-top:1px solid #e2e8f0;margin:20px 0;" />
            <p style="font-size:0.8rem;color:#64748b;text-align:center;">Automated message from ZakatFlow. Please do not reply.</p>
          </div>`
      }, (err) => { if (err) console.error('Email error:', err.message); });
    }

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
