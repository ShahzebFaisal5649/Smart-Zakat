const jwt = require('jsonwebtoken');
const User = require('../models/User');

const bearer = (req) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  return scheme === 'Bearer' ? token : null;
};

async function userFromToken(token) {
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    return await User.findById(id).select('-password');
  } catch {
    return null;
  }
}

const protect = async (req, res, next) => {
  const token = bearer(req);
  if (!token) return res.status(401).json({ message: 'Please log in to continue.' });
  req.user = await userFromToken(token);
  if (!req.user) return res.status(401).json({ message: 'Your session has expired. Please log in again.' });
  next();
};

// Attaches req.user when a valid token is sent, but lets guests through.
const optionalAuth = async (req, res, next) => {
  const token = bearer(req);
  if (token) req.user = await userFromToken(token);
  next();
};

const admin = (req, res, next) => {
  if (req.user?.role === 'admin') return next();
  res.status(403).json({ message: 'Not authorized as an admin' });
};

module.exports = { protect, optionalAuth, admin };
