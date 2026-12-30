# Nexis

Nexis is a full-stack social media application built on the PERN stack: PostgreSQL, Express 5, React 19, and Node.js, with Prisma ORM, Zod, Socket.IO, JWT auth, LiveKit, and Cloudinary. It includes a public feed, posts, stories, comments, follows, blocks, encrypted real-time chat, real-time notifications, unread badges, an installable PWA, and audio/video calls.

## Features

- **Accounts and auth**: registration with avatar upload, 6-digit email OTP verification, login with a 1-week JWT, resend verification with a 60-second cooldown, failed-attempt lockout, private profiles.
- **Profiles and social graph**: username, bio, avatar and cover updates, user search, follow/unfollow, follow requests for private accounts, followers/following lists, block/unblock.
- **Posts**: image and video posts, multiple media per post, likes, comments, replies, comment likes, post search by title, and a feed of unseen posts from accepted follows.
- **Stories**: image and video stories that expire after 24 hours, with likes and views.
- **Chat**: direct and group rooms, public rooms, invites and member roles, image/video messages, replies, message likes, read and delivery state, typing state, ephemeral messages, and online presence over Socket.IO. Messages are encrypted at rest with AES-256-GCM and per-room keys derived from `CHAT_MASTER_KEY` (server-managed encryption, not end-to-end).
- **Notifications**: in-app alerts for post likes, comments and replies, story likes, follow requests, and accepted follow requests. Notifications are saved in PostgreSQL and pushed in real time over Socket.IO to a bell popover with an unread badge, mark-read, and mark-all-read actions. Self-actions and duplicate notifications are skipped.
- **Unread message badges**: unread counts for chat rooms on the desktop sidebar, mobile bottom navigation, and mobile More menu. The badge hides at zero and shows `99+` above 99.
- **PWA**: installable app with a web manifest, auto-updating service worker via `vite-plugin-pwa` and Workbox, and NetworkFirst caching for GET `/api` requests. It has placeholder icons and no offline message queue or IndexedDB.
- **Calls**: LiveKit room tokens for audio and video calls from chat.
- **Media**: Cloudinary uploads with MIME checks and size limits (5 MB for images, 50 MB for videos), plus Cloudinary cleanup when stories and ephemeral messages expire.
- **API safeguards**: Zod request validation, JWT middleware, Helmet, CORS allow-list, rate limiting, bcrypt password hashing, and room ownership/admin checks.

## Architecture

```text
React 19 SPA (Vite, Redux Toolkit, React Router)
   |  REST (Axios)                     |  WebSocket (socket.io-client)
   v                                   v
Express 5 API  +  Socket.IO server  (Node.js, shared HTTP server)
   |             |            |
   v             v            v
PostgreSQL    Cloudinary    LiveKit (calls)
(Prisma 7)    (media)       SMTP via Nodemailer (OTP email)
```

- **Frontend**: a Vite single-page app and installable PWA. Redux Toolkit holds app state, wrapped with `redux-persist` for the `user` slice. Axios calls the REST API, and Socket.IO handles real-time chat, presence, and notifications. Lazy-loaded routes keep the initial bundle smaller.
- **Backend**: Express 5 mounts resource routers under `/api`. Zod validates bodies, queries, and params. Prisma is the only database access layer. Socket.IO uses the same HTTP server and checks the JWT during the handshake.
- **Background work**: the server runs story and ephemeral chat message cleanup every 15 minutes in-process. Expired media is removed from Cloudinary and the database record is deleted or cleared.
- **Integrations**: Cloudinary stores media, Nodemailer sends OTP email over SMTP, and LiveKit issues call tokens.

## Tech Stack

| Area | Technology | Version |
| --- | --- | --- |
| Frontend UI | React, React DOM | 19.3 |
| Frontend build | Vite | 8.4 |
| Routing | React Router | 7.18 |
| State | Redux Toolkit, React Redux, redux-persist | 2.16, 9.3, 6 |
| Styling | Tailwind CSS, shadcn / Base UI | 4.3 |
| Forms and validation | React Hook Form, Zod | 7.93, 4.6 |
| Network | Axios, socket.io-client | 1.22, 4.8 |
| PWA | vite-plugin-pwa, Workbox | 2.0 |
| Calls (client) | LiveKit components, LiveKit client | 2.9, 2.26 |
| Runtime | Node.js | `^20.19` or `>=22.12` |
| Backend framework | Express | 5.3 |
| ORM and database | Prisma, PostgreSQL | 7.10 |
| Validation | Zod | 4.6 |
| Real-time | Socket.IO | 4.8 |
| Auth | jsonwebtoken, bcrypt | 9.0, 6.0 |
| Uploads | Multer, multer-storage-cloudinary, Cloudinary | 2.5, 4.0, 2.7 |
| Calls (server) | livekit-server-sdk | 2.21 |
| Email | Nodemailer | 10.6 |
| Security | Helmet, express-rate-limit | 8.3, 8.7 |

Node.js `^20.19` or `>=22.12` is required by Vite 8 and Prisma 7. Node.js 22 LTS is a good default.

## Quick Start

You need Node.js and npm, a running PostgreSQL database, and accounts for the features you want to use:

- Cloudinary for media uploads.
- An SMTP account for OTP email.
- LiveKit for audio/video calls.

### 1. Backend

```sh
cd backend
cp .env.example .env
npm install
npx prisma migrate deploy
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

- Fill in the values in `backend/.env` before you run the migrations.
- `npm install` runs `prisma generate` through the `postinstall` script.
- `npx prisma migrate deploy` applies the existing migrations in `prisma/migrations/`. For local schema changes, use `npm run migrate`.
- The API starts on `http://localhost:5000` by default. Check `http://localhost:5000/health`.

The backend has an `.npmrc` file with `legacy-peer-deps=true`. This lets npm install `multer-storage-cloudinary@4` next to `cloudinary@2.7.0`. See [Known Limitations](#known-limitations--trade-offs).

### 2. Frontend

Open a second terminal:

```sh
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. In development, the backend CORS allow-list accepts only this origin.

To test the production PWA build locally, run `npm run build` and then `npm run preview` in `frontend/`. Service workers and install prompts need HTTPS in production; browsers allow them on `localhost`.

### Production notes

- Set `NODE_ENV=production` and a valid `CLIENT_URL` on the backend. The server refuses to start in production if `CLIENT_URL` is missing or invalid. Both CORS and Socket.IO use this origin. If `NODE_ENV` is unset, no browser origin is allowed.
- Set `VITE_BACK_END_URL` to your public HTTPS backend URL before building the frontend. REST slices fall back to `http://localhost:5000` when it is missing, while Socket.IO has no fallback and uses the frontend origin.
- Run `npx prisma migrate deploy` during deploy. Do not run `prisma migrate dev` in production.
- Build the frontend with `npm run build`. Vite embeds `VITE_*` values at build time, so rebuild after you change them.
- The PWA icon files are `frontend/public/pwa-192x192.png` and `frontend/public/pwa-512x512.png`. They are dark-navy placeholders and can be replaced with final artwork at the same sizes.
- `app.set("trust proxy", 1)` is already configured in `app.js`. Deploy behind one reverse proxy, or adjust this value if your topology differs.

## Environment Variables

Do not commit `.env`. The tracked `.env.example` files are templates only.

### Backend (`backend/.env`)

```dotenv
NODE_ENV=development
CLIENT_URL=http://localhost:5173
PORT=5000

DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE?schema=public

JWT_SECRET_KEY=replace-with-a-long-random-secret
CHAT_MASTER_KEY=replace-with-32-byte-base64-or-hex-key

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

EMAIL_HOST=
EMAIL_PORT=587
EMAIL_USER=
EMAIL_PASS=

LIVEKIT_URL=wss://your-livekit-host
LIVEKIT_API_KEY=
LIVEKIT_API_SECRET=
```

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | Yes | `development` or `production`. Controls the CORS allow-list. |
| `CLIENT_URL` | In production | Frontend origin, for example `https://nexis.example.com`. Required and validated when `NODE_ENV=production`. Development allows only `http://localhost:5173`. |
| `PORT` | No | HTTP port. Defaults to `5000`. |
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Prisma. |
| `JWT_SECRET_KEY` | Yes | Secret for signing JWTs. Use a strong, private value. |
| `CLOUDINARY_CLOUD_NAME` | For media | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | For media | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | For media | Cloudinary API secret. |
| `EMAIL_HOST` | For OTP email | SMTP host. |
| `EMAIL_PORT` | For OTP email | SMTP port. Port `465` uses secure TLS; other ports use STARTTLS. |
| `EMAIL_USER` | For OTP email | SMTP username and sender address. |
| `EMAIL_PASS` | For OTP email | SMTP password or provider app password. |
| `LIVEKIT_URL` | For calls | LiveKit websocket URL. |
| `LIVEKIT_API_KEY` | For calls | LiveKit API key. |
| `LIVEKIT_API_SECRET` | For calls | LiveKit API secret. |
| `CHAT_MASTER_KEY` | For chat encryption | 32-byte secret encoded in base64 or hex. Used to derive per-room keys for chat message encryption at rest. Generate it with `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`. If it is missing or invalid, the server logs a warning and stores chat messages as plaintext. |

### Frontend (`frontend/.env`)

```dotenv
VITE_BACK_END_URL=http://localhost:5000
```

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_BACK_END_URL` | Yes for deployment | Backend base URL, for example `https://api.nexis.example.com`. Used for REST and Socket.IO. REST slices fall back to `http://localhost:5000`; Socket.IO does not. |
| `VITE_SOCKET_URL` | No | Present in `.env.example`, but the current code does not read it. Socket.IO uses `VITE_BACK_END_URL`. |

## API and Postman

All REST routes are under `/api`. Protected routes need `Authorization: Bearer <token>`. The health check is `GET /health`. See [`backend/README.md`](backend/README.md) for an endpoint overview and route file list.

The Postman assets are in [`backend/src/postman/`](backend/src/postman/):

- Collection: [`backend/src/postman/collections/Social Media API/`](backend/src/postman/collections/Social%20Media%20API/)
- Environment: `backend/src/postman/environments/Social Media Local.environment.yaml` (uses `http://localhost:5000` as `base_url`)

Import the collection and the environment, set your `email` and `password`, and run the requests. The collection covers users, posts, comments, stories, follows, and blocks. Chat and call endpoints are defined in the route files but are not included in the collection.

## Project Structure

```text
.
├── backend/
│   ├── prisma/              # Prisma schema, migrations
│   ├── src/
│   │   ├── controllers/     # Route handlers
│   │   ├── middleware/      # Auth, validation, rate limits, upload, errors
│   │   ├── routes/          # Express routers
│   │   ├── schema/          # Zod schemas
│   │   ├── socket/          # Socket.IO handlers
│   │   ├── utils/           # Email, media, JWT, cleanup helpers
│   │   ├── app.js           # Express app
│   │   └── server.js        # HTTP + Socket.IO startup, cleanup timer
│   ├── src/postman/         # Postman collection and environment
│   └── README.md            # Backend API notes
└── frontend/
    ├── public/              # Favicon and PWA icons
    ├── src/
    │   ├── components/      # UI, notifications, and chat components
    │   ├── hooks/           # Socket and notification hooks
    │   ├── pages/           # Route pages
    │   ├── store/           # Redux Toolkit slices
    │   └── utils/           # Socket and helpers
    └── README.md            # Frontend notes
```

## Available Scripts

### Backend (`backend/`)

| Command | Description |
| --- | --- |
| `npm run dev` | Start the API with Nodemon. |
| `npm start` | Start the API with Node.js. |
| `npm run migrate` | Run `prisma migrate dev` for local schema changes. |

### Frontend (`frontend/`)

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server on `http://localhost:5173`. |
| `npm run build` | Build production assets into `dist/`. |
| `npm run preview` | Preview the production build locally. |
| `npm run lint` | Run ESLint. |

## AI-Assisted Work

AI was directed to implement chat message encryption, password reset, real-time notifications, unread message badges, and the PWA setup. The goal was to build general knowledge in steering AI for fast execution and clear understanding.

## Known Limitations / Trade-offs

- **Token storage**: `redux-persist` saves the `user` slice, including the JWT, in `localStorage`. The token is valid for 1 week and there is no refresh token. JavaScript can read it, so an XSS bug can expose it. An httpOnly cookie with refresh rotation is a safer production choice.
- **Single-instance in-memory state**: rate limits (express-rate-limit default store), online presence and socket maps, and the 60-second resend-verification cooldown live in process memory. They reset on restart and do not share state between instances. Running more than one backend instance needs a shared store (for example Redis) or sticky sessions. No Redis is used now.
- **In-process cleanup**: expired stories and ephemeral messages are cleaned every 15 minutes with no distributed lock. Deletion can lag behind the expiry time by up to 15 minutes. Ephemeral cleanup also processes at most 50 messages per run.
- **Chat encryption at rest and E2EE status**: Chat messages use server-side encryption at rest (`AES-256-GCM` with per-room keys derived via `HMAC-SHA256` from `CHAT_MASTER_KEY`). This protects message contents if the database alone is leaked, while remaining server-managed (not zero-knowledge E2EE). The frontend sends and displays plaintext message content, and it has no client-side encryption or key setup.
- **PWA caching and offline limits**: the service worker caches GET `/api` responses with NetworkFirst. It does not provide offline writes, IndexedDB, or a message queue. Authenticated API responses can remain in browser cache after logout until the cache is cleared. The PWA icons are simple placeholders.
- **Postman coverage**: the collection covers the social endpoints only. Chat and calls are not included.
- **Peer dependency workaround**: `multer-storage-cloudinary@4.0.0` declares a peer dependency of `cloudinary@^1.21.0`, while the project uses `cloudinary@2.7.0` and the v2 import API. The upload code works with the installed versions and is unchanged. `backend/.npmrc` sets `legacy-peer-deps=true` so npm install and CI can install both packages without a peer error.
- **No automated tests**: the repository has no test script, test framework, or CI workflow. The `backend/tests/` folder is empty.

See [`frontend/README.md`](frontend/README.md) and [`backend/README.md`](backend/README.md) for more notes on each package.
