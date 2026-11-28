# BlogSphere

Social blogging platform: posts with drafts and tags, follow system and personalised feed, nested comments, likes, text search, and live notifications.
Stack: Express, Mongoose, JWT, bcryptjs, dotenv, Socket.IO / React, React Router, Context API, Fetch, socket.io-client (Vite).

## Run locally (Windows, Mac, Linux)
1. Install Node 18+. Create a free MongoDB Atlas cluster (Network Access: allow 0.0.0.0/0).
2. `copy server\.env.example server\.env` (Mac/Linux: `cp`) and fill in `MONGO_URI`, `JWT_SECRET`, `ADMIN_EMAIL`.
3. From this folder:
   ```
   npm run setup
   npm run dev
   ```
4. Open http://localhost:5173. Register with `ADMIN_EMAIL` to become Admin; register another account as Author to publish.

Troubleshooting: `querySrv ECONNREFUSED` means your network blocks Atlas DNS. Uncomment `DNS_SERVERS` in `server/.env`, or use Atlas's Legacy (`mongodb://`) connection string.

## Deploy on Render
1. Push this folder to GitHub (the root of the repo must contain `package.json` and `render.yaml`).
2. Render: New > Blueprint (or Web Service with Build `npm run build`, Start `npm start`).
3. Set `MONGO_URI` and `ADMIN_EMAIL` (`JWT_SECRET` is generated for you). Do not set `DNS_SERVERS`.
4. Atlas > Network Access must allow 0.0.0.0/0. Open the Render URL.

## Roles
Reader: read, like, comment, follow. Author: also write posts. Admin: also delete any post/comment and change roles.
