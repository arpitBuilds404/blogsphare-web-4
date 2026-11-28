const r = require('express').Router();
const { User, Post, Follow } = require('../models');
const { auth, optionalAuth, wrap } = require('../middleware/auth');
const { shape } = require('../utils');

r.put('/me', auth, wrap(async (req, res) => {
  req.user.bio = req.body.bio || '';
  await req.user.save();
  res.json({ bio: req.user.bio });
}));

r.get('/:username', optionalAuth, wrap(async (req, res) => {
  const u = await User.findOne({ username: req.params.username.toLowerCase() }).select('-password -email');
  if (!u) return res.status(404).json({ error: 'Author not found' });
  const [followers, following, isF, posts] = await Promise.all([
    Follow.countDocuments({ following: u.id }),
    Follow.countDocuments({ follower: u.id }),
    req.user ? Follow.exists({ follower: req.user.id, following: u.id }) : null,
    Post.find({ author: u.id, status: 'published' }).sort('-createdAt').populate('author', 'username'),
  ]);
  res.json({ user: u, followers, following, isFollowing: !!isF, posts: posts.map((p) => shape(p, req.user?.id)) });
}));

r.post('/:id/follow', auth, wrap(async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'You cannot follow yourself' });
  if (!(await User.exists({ _id: req.params.id }))) return res.status(404).json({ error: 'Author not found' });
  const f = { follower: req.user.id, following: req.params.id };
  const removed = await Follow.findOneAndDelete(f);
  if (!removed) await Follow.create(f);
  res.json({ isFollowing: !removed, followers: await Follow.countDocuments({ following: req.params.id }) });
}));

module.exports = r;
