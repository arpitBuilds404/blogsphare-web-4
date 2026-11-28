const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env'), override: true });
if (process.env.DNS_SERVERS) require('dns').setServers(process.env.DNS_SERVERS.split(','));
const http = require('http');
const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

for (const k of ['MONGO_URI', 'JWT_SECRET']) {
  if (!process.env[k]) { console.error(`Missing ${k}. Copy server/.env.example to server/.env and fill it in.`); process.exit(1); }
}

const app = express();
const server = http.createServer(app);
const origins = [
  ...(process.env.CLIENT_URL || 'http://localhost:5173').split(','),
  'https://blogsphare-web-4-6t9a.vercel.app',
].map((s) => s.trim().replace(/\/$/, '')).filter((s, i, a) => s && a.indexOf(s) === i);
const io = new Server(server, { cors: { origin: origins } });

// Each logged-in user joins a private room; notifications are emitted to it
io.use((socket, next) => {
  try { socket.userId = jwt.verify(socket.handshake.auth.token, process.env.JWT_SECRET).id; next(); }
  catch { next(new Error('unauthorized')); }
});
io.on('connection', (socket) => socket.join('u:' + socket.userId));
app.set('io', io);

app.use(express.json());
app.use((req, res, next) => {
  const o = req.headers.origin;
  if (o && origins.includes(o)) {
    res.setHeader('Access-Control-Allow-Origin', o);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/posts', require('./routes/posts'));
app.use('/api', require('./routes/comments'));
app.use('/api/users', require('./routes/users'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/admin', require('./routes/admin'));

// Production: serve the built React app from the same server
const dist = path.join(__dirname, '../client/dist');
app.use(express.static(dist));
app.get(/^\/(?!api|socket\.io).*/, (req, res) => res.sendFile(path.join(dist, 'index.html'), (e) => e && res.status(404).send('Client not built yet. Run: npm run build')));

app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ error: `That ${Object.keys(err.keyPattern)[0]} is already taken` });
  if (err.name === 'ValidationError') return res.status(400).json({ error: Object.values(err.errors).map((e) => e.message).join(', ') });
  if (err.name === 'CastError') return res.status(404).json({ error: 'Not found' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => server.listen(process.env.PORT || 5000, () => console.log('BlogSphere API on :' + (process.env.PORT || 5000))))
  .catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
