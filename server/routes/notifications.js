const r = require('express').Router();
const { Notification } = require('../models');
const { auth, wrap } = require('../middleware/auth');

r.use(auth);
r.get('/', wrap(async (req, res) => {
  res.json(await Notification.find({ user: req.user.id }).sort('-createdAt').limit(30)
    .populate('actor', 'username').populate('post', 'title'));
}));
r.post('/read', wrap(async (req, res) => {
  await Notification.updateMany({ user: req.user.id, read: false }, { read: true });
  res.json({ ok: true });
}));
module.exports = r;
