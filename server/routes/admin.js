const r = require('express').Router();
const { User } = require('../models');
const { auth, role, wrap } = require('../middleware/auth');

r.use(auth, role('admin'));
r.get('/users', wrap(async (req, res) => res.json(await User.find().select('-password').sort('-createdAt'))));
r.patch('/users/:id', wrap(async (req, res) => {
  if (!['reader', 'author', 'admin'].includes(req.body.role)) return res.status(400).json({ error: 'Invalid role' });
  res.json(await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true }).select('-password'));
}));
module.exports = r;
