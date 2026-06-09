# AGENTS.md

Guidance for cloud agents working in this repository.

## Project overview

Arooesh CatchMe is a realtime GPS multiplayer game. The stack is Node.js, Express, Socket.IO, and a static web client (Capacitor mobile support is planned per README).

## Cursor Cloud specific instructions

### Services

| Service | Port | Command | Required |
|---------|------|---------|----------|
| CatchMe dev server (API + Socket.IO + static web) | 3000 | `npm run dev` or `npm start` | Yes |

There is no separate database, Docker Compose stack, or frontend build step for local development.

### Common commands

See `package.json` scripts and the Development section in `README.md`:

- `npm install` — install dependencies
- `npm run dev` — start server with `--watch` (preferred for development)
- `npm start` — start server without watch
- `npm run lint` — syntax-check `server/index.js` and `public/app.js`
- `npm test` — Node.js smoke tests
- `node scripts/hello-world.mjs` — headless check of session auth + Socket.IO GPS updates

### Environment variables

Copy `.env.example` to `.env` if you need non-default values:

- `PORT` (default `3000`)
- `SESSION_SECRET` (required in production; a dev default is used locally)

### Gotchas

- Socket.IO shares the Express session cookie. Call `/api/me` (or load the web UI, which does this) before expecting an authenticated socket connection.
- Browser GPS requires location permission; use `scripts/hello-world.mjs` for a headless realtime smoke test in cloud VMs.
- `npm run dev` uses `node --watch`; if you change dependencies, restart the dev server manually.
