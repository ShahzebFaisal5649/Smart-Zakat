const express = require('express');
const router = express.Router();
const Ticket = require('../models/Ticket');
const { protect, admin } = require('../middleware/authMiddleware');

// @desc    Create a support ticket
// @route   POST /api/tickets
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const { subject, description, category, priority } = req.body;

    if (!String(subject || '').trim() || !String(description || '').trim()) {
      return res.status(400).json({ message: 'Subject and description are required.' });
    }

    const ticket = await Ticket.create({
      subject,
      description,
      category,
      priority,
      submittedBy: req.user._id
    });

    res.status(201).json(ticket);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get user's tickets
// @route   GET /api/tickets/my
// @access  Private
router.get('/my', protect, async (req, res) => {
  try {
    const tickets = await Ticket.find({ submittedBy: req.user._id }).sort({ createdAt: -1 });
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get all tickets (admin)
// @route   GET /api/tickets
// @access  Private/Admin
router.get('/', protect, admin, async (req, res) => {
  try {
    const tickets = await Ticket.find().populate('submittedBy', 'name email').sort({ createdAt: -1 });
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update ticket status
// @route   PUT /api/tickets/:id
// @access  Private/Admin
router.put('/:id', protect, admin, async (req, res) => {
  try {
    const { status, priority, assignedTo } = req.body;

    const changes = Object.fromEntries(
      Object.entries({ status, priority, assignedTo }).filter(([, v]) => v !== undefined)
    );
    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      changes,
      { returnDocument: 'after', runValidators: true }
    );

    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    res.json(ticket);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Add response to ticket
// @route   POST /api/tickets/:id/response
// @access  Private/Admin
router.post('/:id/response', protect, admin, async (req, res) => {
  try {
    const { message } = req.body;
    if (!String(message || '').trim()) return res.status(400).json({ message: 'A response message is required.' });

    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    ticket.responses.push({
      message,
      respondedBy: req.user._id
    });

    await ticket.save();
    res.json(ticket);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;