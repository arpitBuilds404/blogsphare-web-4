const m = require('mongoose');
const { Schema } = m;
const ref = (name, extra = {}) => ({ type: Schema.Types.ObjectId, ref: name, ...extra });

const User = m.model('User', new Schema({
  username: { type: String, required: true, unique: true, trim: true, lowercase: true, minlength: 3, maxlength: 24, match: [/^[a-z0-9_]+$/i, 'Username can use letters, numbers and underscores only'] },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['reader', 'author', 'admin'], default: 'reader' },
  bio: { type: String, default: '', maxlength: 300 },
}, { timestamps: true }));

const postSchema = new Schema({
  author: ref('User', { required: true, index: true }),
  title: { type: String, required: true, trim: true, maxlength: 150 },
  content: { type: String, required: true },
  tags: [String],
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  likes: [ref('User')],
}, { timestamps: true });
postSchema.index({ title: 'text', content: 'text' }, { weights: { title: 5, content: 1 } });
const Post = m.model('Post', postSchema);

const Comment = m.model('Comment', new Schema({
  post: ref('Post', { required: true, index: true }),
  author: ref('User', { required: true }),
  parent: ref('Comment', { default: null }),
  text: { type: String, required: true, trim: true, maxlength: 1000 },
  likes: [ref('User')],
}, { timestamps: true }));

const followSchema = new Schema({
  follower: ref('User', { required: true }),
  following: ref('User', { required: true }),
}, { timestamps: true });
followSchema.index({ follower: 1, following: 1 }, { unique: true });
const Follow = m.model('Follow', followSchema);

const Notification = m.model('Notification', new Schema({
  user: ref('User', { required: true, index: true }),
  actor: ref('User', { required: true }),
  type: { type: String, enum: ['like', 'comment'], required: true },
  post: ref('Post'),
  comment: ref('Comment'),
  read: { type: Boolean, default: false },
}, { timestamps: true }));

module.exports = { User, Post, Comment, Follow, Notification };
