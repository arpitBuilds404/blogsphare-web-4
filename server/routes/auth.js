const r = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { auth, wrap } = require('../middleware/auth');

const out = (u) => ({ id: u.id, username: u.username, email: u.email, role: u.role, bio: u.bio });
const sign = (u) => jwt.sign({ id: u.id }, process.env.JWT_SECRET, { expiresIn: '7d' });

r.post('/register', wrap(async (req, res) => {
  const { username, email, password, role } = req.body;
  if (!password || password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
  const isAdmin = process.env.ADMIN_EMAIL && String(email).toLowerCase() === process.env.ADMIN_EMAIL.toLowerCase();
  const u = await User.create({
    username, email,
    password: await bcrypt.hash(password, 10),
    role: isAdmin ? 'admin' : role === 'author' ? 'author' : 'reader',
  });
  res.status(201).json({ token: sign(u), user: out(u) });
}));

r.post('/login', wrap(async (req, res) => {
  const u = await User.findOne({ email: String(req.body.email || '').toLowerCase() });
  if (!u || !(await bcrypt.compare(req.body.password || '', u.password)))
    return res.status(401).json({ error: 'Wrong email or password' });
  res.json({ token: sign(u), user: out(u) });
}));

r.get('/me', auth, (req, res) => res.json({ user: out(req.user) }));
module.exports = r;
