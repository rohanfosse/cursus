<!-- Generated: 2026-12-10 | Cursus v2.363.2 | Token estimate: ~260 -->

# Cursus — Architecture Overview

## Project Type
**Electron + Express + Vue 3 + SQLite** — Monolithic desktop app with embedded Express server + deployable web version

## Entry Points
- **Electron**: `src/main/index.ts` — Window creation, IPC handling, auto-updater
- **Server**: `server/index.js` — Express + Socket.io, rate limiting, JWT auth, health check
- **Frontend**: `src/renderer/src/main.ts` — Vue 3 + Pinia, Socket.io client, offline cache
- **Web SPA**: `vite.web.config.ts` — Web build target (same frontend, different server origin)

## Key Architecture Decisions

| Decision | Rationale |
|----------|-----------|
| SQLite + better-sqlite3 | Fast, embedded, no daemon, full-text search ready |
| AES-256-GCM for DM content | End-to-end encryption (future, groundwork in DB) |
| JWT + Bearer token auth | Stateless, scalable, token-per-session audit |
| Socket.io for realtime | Presence, typing, messaging, "quiz en cours" banner (Page vive) |
| Pedagogical content in Page vive | Courses, exercises and quizzes live in a separate product (pagevive.fr); Cursus displays and links to it. Replaces Lumen, Live and cahiers (removed in v95-v97) |
| Pinia (not Vuex) | Composition API friendly, simpler patterns |
| Express.js (not Fastify) | Ecosystem, middleware maturity, better-sqlite3 support |
| Zod validation | Runtime schema validation, type inference |

## Stack Versions
- Node.js: ^18 (from .nvmrc)
- Electron: ^29.1.0
- Express: ^4.22.1
- Vue 3: ^3.5.30
- SQLite: v101 (schema version), better-sqlite3: ^12.8.0
- TypeScript: ^5.9.3

## Project Structure
```
.
├── src/
│   ├── main/              # Electron main process (IPC bridge)
│   ├── preload/           # IPC security context
│   ├── renderer/          # Vue 3 frontend
│   │   ├── src/views/     # 24 views (Dashboard, Messages, Devoirs, 2x Exam, Documents, Agenda, Pagevive, Admin, Bookmarks, Files, 5x Games, Booking + 6x public Booking, Demo)
│   │   ├── src/stores/    # 12 Pinia stores
│   │   └── src/composables/ # 119 reusable hooks
│   └── landing/           # Marketing landing page
├── server/
│   ├── index.js           # Express bootstrap + middleware chain
│   ├── routes/            # 34 route files + admin/, bookings/, demo/ sub-folders (~400 endpoints total)
│   ├── middleware/        # auth, validate, authorize
│   ├── db/                # SQLite models, schema, queries
│   ├── services/          # scheduler, socket handler, Page vive client (pagevive.js, pagevivePartie.js)
│   ├── utils/             # logger, error handling, wrap()
│   └── public/            # admin monitoring UI
├── config/                # nginx (app, admin, landing)
├── resources/             # Icons, installer assets
├── docs/                  # User guides, CODEMAPS/
└── tests/                 # Vitest (unit + integration)
```

## Security Perimeter
- **Public routes**: `/api/auth`, `/api/report-error`, `/api/update/config`, `/health`, `/download`, `/ical/:token.ics`, `/api/bookings/public/*`
- **Protected routes**: `/api/*` (require JWT bearer token)
- **Admin routes**: `/api/admin/*` (require admin role)
- **Static files**: `/uploads` (require JWT), `/admin-monitor` (read-only)
- **Webhook**: `/webhook/deploy` (validates DEPLOY_SECRET)
- **Embedded Page vive**: CSP `frame-src` allows only `'self'` + the Page vive origin (web iframe); in Electron the only `<webview>` is limited to the Page vive origin, in its own `persist:pagevive` session (`src/main/pagevive.ts`)

## Middleware Chain
1. CORS header setup + security headers (CSP, HSTS, X-*)
2. Global rate limit (300 req/min per IP)
3. Request logging (ms, status code, slow query detection)
4. Static files (/uploads, /admin-monitor, /sw.js)
5. Auth limiter on /api/auth (20 req/min)
6. JWT auth on /api/* (extract user from token)
7. Read-only mode check (blocks POST/PUT/PATCH/DELETE unless teacher/ta)
8. Session tracking (upsertSession, async non-blocking)
9. Visit tracking (recordVisit, async non-blocking)
10. Route handlers + Socket.io
11. Global error handler

## Database
- **File**: `server/data.db` (single SQLite file)
- **Migrations**: v0→v101 via PRAGMA user_version
- **Tables**: 56 (see data.md for schema) + `users` VIEW (v70, UNION teachers + students)
- **Encryption**: AES-256-GCM for Page vive link keys (`pagevive_cles`) + Microsoft Graph tokens (Booking) via `server/utils/crypto.js`

## Realtime Features
- **Socket.io**: User presence, typing indicators, live messages, user statuses (emoji)
- **Quiz en cours (Page vive)**: the server polls Page vive every 15 s (`server/services/pagevivePartie.js`) and emits `pagevive:partie` to room `promo:<id>` when a promo's quiz starts or ends; students get a banner and play inside the Page vive panel
- **Kanban**: Project task tracking (group collaboration)
- **Booking (v62-v65)**: Mini-Calendly RDV visio tuteurs entreprise — Microsoft Graph OAuth, buffers, reminders, reschedule, recurrence

## Page vive Bridge
- **Server**: `server/routes/pagevive.js` mounted at `/api/pagevive` (teacher link key, promo links, one-time pass to the promo's space, quiz in progress, weekly follow-up, content search); `server/services/pagevive.js` HTTP client (env `PAGEVIVE_URL`, default `https://pagevive.fr`), server to server only; `server/db/models/pagevive.js` (tables `pagevive_cles`, `pagevive_liaisons`, v100)
- **Front**: `PageviveView.vue` (`/pagevive`, `<webview>` in Electron, `<iframe>` on the web), `TabPagevive.vue` (teacher dashboard tab), `usePageviveCle` / `usePageviveEspace` / `usePagevivePartie`, `src/main/pagevive.ts`, `src/renderer/src/utils/pagevive.ts`
- **Privacy**: no individual student data comes back from Page vive, only aggregates; the student's first name only goes out to prefill the quiz pseudo, in the URL fragment (`#pseudo=`), so it never reaches Page vive's server

## Deployment
- **Development**: `npm run dev` (Electron), `npm run dev:web` (Vite)
- **Production**:
  - Desktop: `npm run build:win|mac|linux` (Electron Builder)
  - Web: `npm run build:web` (Vite + SPA fallback)
  - Server: image Docker publiee sur GHCR (`docker-compose.prod.yml`, voir docs/DEPLOYMENT.md)

## Performance Optimizations
- Better-sqlite3: synchronous, no connection pool overhead
- Async session/visit tracking: non-blocking, backgrounded
- Page visit analytics: indexed by created_at + user_id
- Message indexes: channel_id + dm_student_id + author_id for fast filtering
- Static asset caching: hashed filenames cached long, HTML never cached
