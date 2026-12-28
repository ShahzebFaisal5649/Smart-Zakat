const express = require('express');
const fs = require('fs');
const path = require('path');
const Application = require('../models/Application');
const { protect, admin } = require('../middleware/authMiddleware');
const { getCoords } = require('../utils/districtCoords');
const { createUpload, uploadRoot } = require('../utils/upload');
const { sendMail } = require('../utils/mailer');
const { escapeHtml } = require('../utils/html');

const router = express.Router();
const upload = createUpload({
  folder: 'applications',
  mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  maxMb: 5,
});
const fields = upload.fields([{ name: 'cnicProof', maxCount: 1 }, { name: 'supportingDocs', maxCount: 5 }]);
const REQUIRED = ['name', 'cnic', 'email', 'address', 'district', 'phone', 'scheme'];

const uploadedFiles = (req) => Object.values(req.files || {}).flat();
const discard = (req) => uploadedFiles(req).forEach((f) => fs.rm(f.path, { force: true }, () => {}));

// Public map data: area and need only, never names or personal stories.
router.get('/public', async (req, res) => {
  const applications = await Application.find({ status: 'approved' })
    .select('district scheme amountNeeded lat lng')
    .sort({ createdAt: -1 });
  res.json(applications
    .map((app) => {
      const obj = app.toObject();
      const coords = obj.lat && obj.lng ? null : getCoords(obj.district);
      return coords ? { ...obj, ...coords } : obj;
    })
    .filter((a) => a.lat && a.lng));
});

router.get('/my', protect, async (req, res) => {
  res.json(await Application.find({ applicant: req.user._id }).sort({ createdAt: -1 }));
});

router.post('/', protect, fields, async (req, res) => {
  const data = Object.fromEntries(REQUIRED.map((k) => [k, String(req.body[k] || '').trim()]));
  const problem = REQUIRED.some((k) => !data[k]) ? 'All required fields must be provided.'
    : !/^\d{5}-\d{7}-\d$/.test(data.cnic) ? 'CNIC must be in the format 12345-1234567-1.'
      : null;
  if (problem) {
    discard(req);
    return res.status(400).json({ message: problem });
  }

  const stored = (file) => `applications/${file.filename}`;
  const coords = getCoords(data.district);
  const application = await Application.create({
    ...data,
    applicant: req.user._id,
    description: String(req.body.description || '').slice(0, 2000),
    amountNeeded: Math.max(Number(req.body.amountNeeded) || 0, 0),
    lat: coords?.lat ?? null,
    lng: coords?.lng ?? null,
    cnicProof: req.files?.cnicProof ? stored(req.files.cnicProof[0]) : '',
    supportingDocs: (req.files?.supportingDocs || []).map(stored),
  });
  res.status(201).json(application);
});

// Identity documents are only readable by the applicant or the admin.
router.get('/:id/documents/:name', protect, async (req, res) => {
  const application = await Application.findById(req.params.id);
  const allowed = application
    && (req.user.role === 'admin' || String(application.applicant) === String(req.user._id));
  const stored = allowed && [application.cnicProof, ...application.supportingDocs]
    .find((p) => p && path.basename(p) === req.params.name);
  const file = stored && path.join(uploadRoot, 'applications', path.basename(stored));
  if (!file || !fs.existsSync(file)) return res.status(404).json({ message: 'Document not found.' });
  res.sendFile(file);
});

router.get('/', protect, admin, async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 100, 1), 500);
  const [applications, total] = await Promise.all([
    Application.find().populate('applicant', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Application.countDocuments(),
  ]);
  res.json({ applications, total, page, pages: Math.ceil(total / limit) });
});

router.put('/:id', protect, admin, async (req, res) => {
  const application = await Application.findById(req.params.id);
  if (!application) return res.status(404).json({ message: 'Application not found' });

  const { status, adminComment } = req.body;
  if (status) application.status = status;
  if (adminComment !== undefined) application.adminComment = String(adminComment);
  const updated = await application.save();

  if (status === 'approved' || status === 'rejected') {
    const reason = status === 'rejected' && updated.adminComment
      ? `<p><strong>Reason:</strong> ${escapeHtml(updated.adminComment)}</p>` : '';
    sendMail({
      to: updated.email,
      subject: `Smart Zakat application ${status}`,
      html: `<p>Dear ${escapeHtml(updated.name)},</p>
        <p>Your application for ${escapeHtml(updated.scheme)} has been <strong>${status}</strong>.</p>${reason}`,
    });
  }
  res.json(updated);
});

module.exports = router;
