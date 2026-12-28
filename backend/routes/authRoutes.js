const express  = require('express');
const router   = express.Router();
const jwt      = require('jsonwebtoken');
const User     = require('../models/User');
const { protect, admin } = require('../middleware/authMiddleware');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

// ─── @route POST /api/auth/register ──────────────────────────────────────────
// Public — donors and NGOs only. Admin role is BLOCKED here.
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, phone, location } = req.body;

    if (![name, email, password].every((v) => typeof v === 'string' && v.trim()))
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    if (password.length < 6)
      return res.status(400).json({ message: 'Password must be at least 6 characters.' });

    // ❌ Block admin self-registration via public route
    if (role === 'admin')
      return res.status(403).json({ message: 'Admin accounts cannot be created through this route.' });

    const allowedRoles = ['donor', 'ngo'];
    const assignedRole = allowedRoles.includes(role) ? role : 'donor';

    const userExists = await User.findOne({ email: email.toLowerCase().trim() });
    if (userExists) return res.status(400).json({ message: 'An account with this email already exists.' });

    const user = await User.create({
      name:     name.trim(),
      email:    email.toLowerCase().trim(),
      password,
      role:     assignedRole,
      phone:    phone    || '',
      location: location || '',
    });

    res.status(201).json({
      _id: user._id, name: user.name, email: user.email,
      role: user.role, phone: user.phone, location: user.location,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error('Register error:', error.message);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

// ─── @route POST /api/auth/register/admin ────────────────────────────────────
// Protected — requires ADMIN_SECRET env var. Only ONE admin allowed in the system.
router.post('/register/admin', async (req, res) => {
  try {
    const { name, email, password, adminSecret } = req.body;

    // 1. Verify secret key
    const secret = process.env.ADMIN_SECRET;
    if (!secret || adminSecret !== secret)
      return res.status(403).json({ message: 'Invalid or missing admin secret key.' });

    // 2. Enforce single-admin policy
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin)
      return res.status(409).json({ message: 'An admin account already exists. Only one admin is allowed.' });

    // 3. Validate fields
    if (!name || !email || !password)
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    if (password.length < 8)
      return res.status(400).json({ message: 'Admin password must be at least 8 characters.' });

    const userExists = await User.findOne({ email: email.toLowerCase().trim() });
    if (userExists) return res.status(400).json({ message: 'This email is already registered.' });

    const user = await User.create({
      name:     name.trim(),
      email:    email.toLowerCase().trim(),
      password,
      role:     'admin',
      phone:    '',
      location: '',
    });

    res.status(201).json({
      _id: user._id, name: user.name, email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error('Admin register error:', error.message);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

// ─── @route POST /api/auth/login ─────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password)
      return res.status(400).json({ message: 'Email and password are required.' });

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (user && (await user.comparePassword(password))) {
      res.json({
        _id: user._id, name: user.name, email: user.email,
        role: user.role, phone: user.phone, location: user.location,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password.' });
    }
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

// ─── @route GET /api/auth/profile ────────────────────────────────────────────
router.get('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found.' });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

// ─── @route PUT /api/auth/profile ────────────────────────────────────────────
router.put('/profile', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const { name, phone, location, currentPassword, newPassword } = req.body;
    if (name)     user.name     = name.trim();
    if (phone)    user.phone    = phone.trim();
    if (location) user.location = location.trim();

    if (newPassword) {
      if (!currentPassword)
        return res.status(400).json({ message: 'Current password is required.' });
      const match = await user.comparePassword(currentPassword);
      if (!match) return res.status(400).json({ message: 'Current password is incorrect.' });
      if (newPassword.length < 6)
        return res.status(400).json({ message: 'New password must be at least 6 characters.' });
      user.password = newPassword;
    }

    const updated = await user.save();
    res.json({
      _id: updated._id, name: updated.name, email: updated.email,
      role: updated.role, phone: updated.phone, location: updated.location,
    });
  } catch (error) {
    console.error('Profile update error:', error.message);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

// ─── @route DELETE /api/auth/admin ───────────────────────────────────────────
// Deletes the existing admin account so a new one can be registered.
// Requires ADMIN_SECRET — no login needed (useful when locked out).
router.delete('/admin', async (req, res) => {
  try {
    const { adminSecret } = req.body;
    const secret = process.env.ADMIN_SECRET;
    if (!secret || adminSecret !== secret)
      return res.status(403).json({ message: 'Invalid or missing admin secret key.' });

    const deleted = await User.findOneAndDelete({ role: 'admin' });
    if (!deleted)
      return res.status(404).json({ message: 'No admin account found.' });

    res.json({ message: `Admin account (${deleted.email}) has been deleted. You can now register a new admin.` });
  } catch (error) {
    console.error('Delete admin error:', error.message);
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

// ─── @route GET /api/auth/admin/exists ───────────────────────────────────────
// Public — tells the setup page whether an admin already exists (no sensitive data)
router.get('/admin/exists', async (req, res) => {
  try {
    const exists = await User.exists({ role: 'admin' });
    res.json({ exists: !!exists });
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

// ─── @route GET /api/auth/users (Admin only) ─────────────────────────────────
// Returns user counts broken down by role — used by Analytics
router.get('/users', protect, admin, async (req, res) => {
  try {
    const [total, donors, ngos, admins] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'donor' }),
      User.countDocuments({ role: 'ngo' }),
      User.countDocuments({ role: 'admin' }),
    ]);
    res.json({ total, donors, ngos, admins });
  } catch (error) {
    res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

module.exports = router;
