# Social Media API

A REST API for a social media application, built with Node.js, Express, Prisma, and PostgreSQL. It includes account verification, profiles, posts, stories, comments, follows, blocks, and media uploads.

## Features

- User registration, email verification, and JWT-based authentication
- Public and private profiles, user search, and profile updates
- Image and video posts, likes, and a feed of unseen posts from accepted follows
- Stories that expire after 24 hours
- Comments, replies, and comment likes
- Follow requests for private accounts
- Blocking and access checks for private content
- Media storage with Cloudinary
- Postman collection and environment files under `src/postman/`

## Requirements

- Node.js and npm
- PostgreSQL
- A Cloudinary account for media uploads
- An SMTP account for verification emails

## Getting Started

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create a local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

   Fill in the required values in `.env`. See [Environment Variables](#environment-variables).

3. Generate the Prisma client and apply the existing migrations:

   ```sh
   npx prisma generate
   npx prisma migrate deploy
   ```

4. Start the development server:

   ```sh
   npm run dev
   ```

   The API listens on port `5000` by default. Override this with `PORT` if needed.

## Environment Variables

| Variable | Description |
| --- | --- |
| `NODE_ENV` | Set to `development` locally or `production` when deployed. |
| `CLIENT_URL` | Frontend origin. Required in production; development CORS allows `http://localhost:5173`. |
| `PORT` | HTTP port. Defaults to `5000`. |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma. |
| `JWT_SECRET_KEY` | Secret used to sign authentication tokens. Use a strong, private value. |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret. |
| `EMAIL_HOST` | SMTP server hostname. |
| `EMAIL_PORT` | SMTP server port. |
| `EMAIL_USER` | SMTP username. |
| `EMAIL_PASS` | SMTP password or provider app password. |

Do not commit `.env` or put real credentials in source control. The `.env.example` file is a template only.

## API Overview

All routes are prefixed with `/api`. Protected routes require an `Authorization: Bearer <token>` header.

| Resource | Base path | Examples |
| --- | --- | --- |
| Users | `/api/users` | `POST /register`, `POST /verify-account`, `POST /login`, `GET /search-users`, `PATCH /update-user-data`, `PATCH /update-privacy` |
| Posts | `/api/posts` | `POST /add-post`, `GET /feed`, `GET /get-my-posts`, `GET /get-post/:id`, `POST /toggle-like-post/:id` |
| Comments | `/api/posts` | `GET` or `POST /:postId/comments`, `POST /comments/:id/reply`, `POST /comments/:id/like` |
| Stories | `/api/stories` | `POST /add-story`, `GET /get-stories`, `GET /get-my-stories`, `POST /toggle-like-story/:id` |
| Follows | `/api/users` | `POST` or `DELETE /:userId/follow`, `GET /follow-requests`, `GET /:userId/followers` |
| Blocks | `/api/blocks` | `POST` or `DELETE /:userId/block` |

The route files contain the full endpoint definitions:

- `src/routes/users.route.js`
- `src/routes/posts.route.js`
- `src/routes/comments.route.js`
- `src/routes/stories.route.js`
- `src/routes/follow.route.js`
- `src/routes/block.route.js`

Media endpoints use `multipart/form-data`. Image and video uploads are separate endpoints; use the field names `image` or `video` as appropriate.

## Postman

The Postman assets are in `src/postman/collections/Social Media API/`. The sample environment at `src/postman/environments/Social Media Local.environment.yaml` uses `http://localhost:5000` as its `base_url`. Authenticated requests use a bearer token; the verification request can save the returned token to the environment.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the server with Nodemon. |
| `npm start` | Start the server. |
| `npm run migrate` | Create or apply development database migrations. |

An automated test script is not currently configured in `package.json`.
