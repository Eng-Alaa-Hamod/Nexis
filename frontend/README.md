# Nexis Frontend

React 19 single-page app for [Nexis](../README.md). It handles auth, feed, posts, stories, profiles, chat, and calls. See the [root README](../README.md) for full project setup, architecture, environment variables, and limitations.

## Stack

| Area | Packages |
| --- | --- |
| UI | React 19.3, Vite 8.4, Tailwind CSS 4.3, React Router 7.18, shadcn / Base UI, lucide-react, framer-motion |
| State | Redux Toolkit 2.16, React Redux 9.3, redux-persist 6 |
| Forms and validation | React Hook Form 7.93, Zod 4.6 |
| Network | Axios 1.22, socket.io-client 4.8 |
| Chat and calls | LiveKit components 2.9, LiveKit client 2.26 |
| Other | react-photo-view, date-fns, react-toastify, react-share |

## Scripts

Run these commands from `frontend/`.

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server on `http://localhost:5173`. |
| `npm run build` | Build the production bundle into `dist/`. |
| `npm run preview` | Preview the production build locally. |
| `npm run lint` | Run ESLint. |

## Environment Variables

Copy `.env.example` to `.env`, then set the values.

| Variable | Description |
| --- | --- |
| `VITE_BACK_END_URL` | Base URL of the backend, for example `http://localhost:5000`. Used for REST requests and Socket.IO. The code falls back to `http://localhost:5000` if it is not set. |
| `VITE_SOCKET_URL` | Present in `.env.example`. The current code does not read it; Socket.IO uses `VITE_BACK_END_URL`. |

In development, the backend CORS allow-list accepts only `http://localhost:5173`. Keep the Vite dev server on that port.

## Notes

- The login token is stored in `localStorage` through `redux-persist`. See the root README for the trade-off.
- Chat messages are sent and shown as plaintext in the client. The backend encrypts message content at rest with `AES-256-GCM` before saving it and decrypts it before sending it to authorized room members. See [Known Limitations](../README.md#known-limitations--trade-offs).
