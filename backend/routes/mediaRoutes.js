const express = require('express');
const router  = express.Router();
const path    = require('path');
const fs      = require('fs');
const multer  = require('multer');
const Media   = require('../models/Media');
const { protect, admin } = require('../middleware/authMiddleware');

// ─── Multer: validated media upload ─────────────────────────────────────────
const ALLOWED_MIME = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'video/mp4', 'video/webm', 'video/ogg'
];
const MAX_SIZE_MB = 50;

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/media/';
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
    cb(new Error('Only image (JPEG/PNG/WEBP/GIF) and video (MP4/WEBM/OGG) files are allowed.'));
  }
});

// ─── @desc  Upload impact media ──────────────────────────────────────────────
// ─── @route POST /api/media ──────────────────────────────────────────────────
router.post('/', protect, admin, upload.single('media'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'A media file is required.' });

    const { title, description, relatedApplication } = req.body;
    if (!title) return res.status(400).json({ message: 'Title is required.' });

    // Derive type from MIME
    const type = req.file.mimetype.startsWith('video/') ? 'video' : 'image';

    const media = await Media.create({
      title,
      description:         description || '',
      type,
      url:                 `/uploads/media/${req.file.filename}`,
      uploadedBy:          req.user._id,
      relatedApplication:  relatedApplication || null
    });

    const populated = await media.populate('uploadedBy', 'name');
    res.status(201).json(populated);
  } catch (error) {
    console.error('Media upload error:', error.message);
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: `File too large. Maximum size is ${MAX_SIZE_MB}MB.` });
    }
    res.status(500).json({ message: error.message });
  }
});

// ─── @desc  Get all media ─────────────────────────────────────────────────────
// ─── @route GET /api/media ────────────────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const media = await Media.find()
      .populate('uploadedBy', 'name')
      .populate('relatedApplication', 'name district')
      .sort({ createdAt: -1 });
    res.json(media);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// ─── @desc  Delete media ──────────────────────────────────────────────────────
// ─── @route DELETE /api/media/:id ────────────────────────────────────────────
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const media = await Media.findById(req.params.id);
    if (!media) return res.status(404).json({ message: 'Media not found.' });

    // Remove file from disk
    const filePath = path.join(__dirname, '..', media.url);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await media.deleteOne();
    res.json({ message: 'Media deleted successfully.' });
  } catch (error) {
    console.error('Media delete error:', error.message);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
