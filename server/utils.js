const { Notification } = require('./models');

// Post -> JSON with excerpt, like count and "liked by me"
exports.shape = (p, uid, full) => {
  const o = p.toObject();
  return {
    ...o,
    content: full ? o.content : o.content.slice(0, 220),
    likes: undefined,
    score: undefined,
    likeCount: o.likes.length,
    liked: !!uid && o.likes.some((l) => String(l) === String(uid)),
  };
};

// Save a notification and push it live to the recipient's socket room
exports.notify = async (req, { user, type, post, comment }) => {
  if (String(user) === String(req.user.id)) return;
  let n = await Notification.create({ user, actor: req.user.id, type, post, comment });
  n = await n.populate([{ path: 'actor', select: 'username' }, { path: 'post', select: 'title' }]);
  req.app.get('io').to('u:' + user).emit('notification', n);
};
