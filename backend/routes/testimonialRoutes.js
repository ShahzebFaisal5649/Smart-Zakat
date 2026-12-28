const express = require('express');
const router = express.Router();
const Testimonial = require('../models/Testimonial');
const { protect, admin } = require('../middleware/authMiddleware');

// @desc    Submit a testimonial
// @route   POST /api/testimonials
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { message, rating } = req.body;

    const score = Number(rating ?? 5);
    if (!String(message || '').trim() || String(message).length > 600 || !Number.isInteger(score) || score < 1 || score > 5) {
      return res.status(400).json({ message: 'A message (up to 600 characters) and a rating from 1 to 5 are required.' });
    }

    const testimonial = await Testimonial.create({
      name: req.user.name,
      message,
      rating,
      submittedBy: req.user._id
    });

    res.status(201).json(testimonial);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get approved testimonials
// @route   GET /api/testimonials
// @access  Public
router.get('/', async (req, res) => {
  try {
    const testimonials = await Testimonial.find({ isApproved: true }).select('name message rating createdAt').sort({ createdAt: -1 });
    res.json(testimonials);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get all testimonials (admin)
// @route   GET /api/testimonials/admin
// @access  Private/Admin
router.get('/admin', protect, admin, async (req, res) => {
  try {
    const testimonials = await Testimonial.find().populate('submittedBy', 'name email').sort({ createdAt: -1 });
    res.json(testimonials);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Approve testimonial
// @route   PUT /api/testimonials/:id/approve
// @access  Private/Admin
router.put('/:id/approve', protect, admin, async (req, res) => {
  try {
    const testimonial = await Testimonial.findByIdAndUpdate(
      req.params.id,
      { isApproved: true },
      { returnDocument: 'after' }
    );

    if (!testimonial) {
      return res.status(404).json({ message: 'Testimonial not found' });
    }

    res.json(testimonial);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Delete testimonial
// @route   DELETE /api/testimonials/:id
// @access  Private/Admin
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const testimonial = await Testimonial.findById(req.params.id);
    if (!testimonial) {
      return res.status(404).json({ message: 'Testimonial not found' });
    }

    await testimonial.deleteOne();
    res.json({ message: 'Testimonial deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;