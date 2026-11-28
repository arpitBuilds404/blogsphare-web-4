const r = require('express').Router();
const { Comment, Post, Notification } = require('../models');
const { auth, optionalAuth, wrap } = require('../middleware/auth');
const { notify } = require('../utils');

const shape = (c, uid) => ({ ...c, likes: undefined, likeCount: c.likes.length, liked: !!uid && c.likes.some((l) => String(l) === String(uid)) });

// Flat list (oldest first); the client nests it by `parent`
r.get('/posts/:id/comments', optionalAuth, wrap(async (req, res) => {
  const cs = await Comment.find({ post: req.params.id }).sort('createdAt').populate('author', 'username').lean();
  res.json(cs.map((c) => shape(c, req.user?.id)));
}));

r.post('/posts/:id/comments', auth, wrap(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || post.status !== 'published') return res.status(404).json({ error: 'Post not found' });
  let parent = null;
  if (req.body.parent) {
    parent = await Comment.findOne({ _id: req.body.parent, post: post.id });
    if (!parent) return res.status(400).json({ error: 'The comment you replied to no longer exists' });
  }
  const c = await Comment.create({ post: post.id, author: req.user.id, parent: parent?.id, text: req.body.text });
  await notify(req, { user: post.author, type: 'comment', post: post.id, comment: c.id });
  if (parent && !parent.author.equals(post.author)) await notify(req, { user: parent.author, type: 'comment', post: post.id, comment: c.id });
  res.status(201).json(c);
}));

r.post('/comments/:id/like', auth, wrap(async (req, res) => {
  const c = await Comment.findById(req.params.id);
  if (!c) return res.status(404).json({ error: 'Comment not found' });
  const i = c.likes.findIndex((u) => u.equals(req.user.id));
  if (i > -1) c.likes.splice(i, 1);
  else { c.likes.push(req.user.id); await notify(req, { user: c.author, type: 'like', post: c.post, comment: c.id }); }
  await c.save();
  res.json({ likeCount: c.likes.length, liked: i < 0 });
}));

// Deleting a comment removes its whole reply tree
r.delete('/comments/:id', auth, wrap(async (req, res) => {
  const c = await Comment.findById(req.params.id);
  if (!c) return res.status(404).json({ error: 'Comment not found' });
  if (!c.author.equals(req.user.id) && req.user.role !== 'admin') return res.status(403).json({ error: 'This is not your comment' });
  let ids = [c.id], frontier = [c.id];
  while (frontier.length) {
    const kids = await Comment.find({ parent: { $in: frontier } }).distinct('_id');
    ids.push(...kids); frontier = kids;
  }
  await Promise.all([Comment.deleteMany({ _id: { $in: ids } }), Notification.deleteMany({ comment: { $in: ids } })]);
  res.json({ ok: true });
}));

module.exports = r;
