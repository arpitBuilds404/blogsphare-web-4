const jwt = require('jsonwebtoken');
const { User } = require('../models');

const load = async (req) => {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return null;
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    return await User.findById(id).select('-password'); // fresh role on every request
  } catch { return null; }
};

exports.wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);
exports.optionalAuth = async (req, res, next) => { req.user = await load(req); next(); };
exports.auth = async (req, res, next) => {
  req.user = await load(req);
  req.user ? next() : res.status(401).json({ error: 'Please log in to continue' });
};
exports.role = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'You do not have permission to do that' });
