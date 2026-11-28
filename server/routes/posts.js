const r = require('express').Router();
const { Post, Comment, Follow, Notification } = require('../models');
const { auth, optionalAuth, role, wrap } = require('../middleware/auth');
const { shape, notify } = require('../utils');

const PAGE = 10;
const tags = (t) => [...new Set((Array.isArray(t) ? t : String(t || '').split(',')).map((x) => x.trim().toLowerCase()).filter(Boolean))].slice(0, 8);
const authorOf = (q) => q.populate('author', 'username');

// Own post (or admin) guard
const own = async (req, res) => {
  const p = await Post.findById(req.params.id);
  if (!p) { res.status(404).json({ error: 'Post not found' }); return null; }
  if (!p.author.equals(req.user.id) && req.user.role !== 'admin') { res.status(403).json({ error: 'This is not your post' }); return null; }
  return p;
};

// Public list: latest, by tag, or full-text search ranked by relevance
r.get('/', optionalAuth, wrap(async (req, res) => {
  const { q, tag, page = 1 } = req.query;
  const f = { status: 'published' };
  if (tag) f.tags = String(tag).toLowerCase();
  let query;
  if (q) { f.$text = { $search: q }; query = Post.find(f, { score: { $meta: 'textScore' } }).sort({ score: { $meta: 'textScore' } }); }
  else query = Post.find(f).sort('-createdAt');
  const posts = await authorOf(query.skip((page - 1) * PAGE).limit(PAGE));
  res.json(posts.map((p) => shape(p, req.user?.id)));
}));

// Personalised feed: published posts from authors I follow
r.get('/feed', auth, wrap(async (req, res) => {
  const ids = await Follow.find({ follower: req.user.id }).distinct('following');
  const page = Number(req.query.page) || 1;
  const posts = await authorOf(Post.find({ author: { $in: ids }, status: 'published' }).sort('-createdAt').skip((page - 1) * PAGE).limit(PAGE));
  res.json(posts.map((p) => shape(p, req.user.id)));
}));

// My posts, drafts included
r.get('/mine', auth, wrap(async (req, res) => {
  const posts = await authorOf(Post.find({ author: req.user.id }).sort('-updatedAt'));
  res.json(posts.map((p) => shape(p, req.user.id)));
}));

r.get('/:id', optionalAuth, wrap(async (req, res) => {
  const p = await authorOf(Post.findById(req.params.id));
  const canSee = p && (p.status === 'published' || (req.user && (p.author._id.equals(req.user.id) || req.user.role === 'admin')));
  if (!canSee) return res.status(404).json({ error: 'Post not found' });
  res.json(shape(p, req.user?.id, true));
}));

r.post('/', auth, role('author', 'admin'), wrap(async (req, res) => {
  const { title, content, status } = req.body;
  const p = await Post.create({ author: req.user.id, title, content, status: status === 'published' ? 'published' : 'draft', tags: tags(req.body.tags) });
  res.status(201).json(p);
}));

r.put('/:id', auth, wrap(async (req, res) => {
  const p = await own(req, res); if (!p) return;
  const { title, content, status } = req.body;
  Object.assign(p, { title, content, status: status === 'published' ? 'published' : 'draft', tags: tags(req.body.tags) });
  await p.save();
  res.json(p);
}));

r.delete('/:id', auth, wrap(async (req, res) => {
  const p = await own(req, res); if (!p) return;
  await Promise.all([p.deleteOne(), Comment.deleteMany({ post: p.id }), Notification.deleteMany({ post: p.id })]);
  res.json({ ok: true });
}));

r.post('/:id/like', auth, wrap(async (req, res) => {
  const p = await Post.findById(req.params.id);
  if (!p || p.status !== 'published') return res.status(404).json({ error: 'Post not found' });
  const i = p.likes.findIndex((u) => u.equals(req.user.id));
  if (i > -1) p.likes.splice(i, 1);
  else { p.likes.push(req.user.id); await notify(req, { user: p.author, type: 'like', post: p.id }); }
  await p.save();
  res.json({ likeCount: p.likes.length, liked: i < 0 });
}));

module.exports = r;
