<!-- Generated: 2026-12-10 | Cursus v2.363.2 | Token estimate: ~160 -->

# Cursus Codemaps Index

Quick navigation to architecture documentation for Cursus — Electron + Express + Vue 3 + SQLite educational platform.

## Codemaps

### 1. **[architecture.md](./architecture.md)** — High-Level Overview
- Project type: Electron + Express + Vue 3 + SQLite
- Entry points: Electron, Server, Vue app
- Key architectural decisions & security perimeter
- Middleware chain overview
- Page vive bridge (pedagogical content lives in pagevive.fr) + privacy rule
- Deployment strategies

**When to read**: Understanding project structure, deployment decisions, tech stack rationale.

### 2. **[backend.md](./backend.md)** — Routes & Server
- 34 route files + 3 sub-route folders (admin, bookings, demo), ~400 endpoints total
- Middleware stack (CORS, auth, rate limiting, logging)
- Page vive bridge: `/api/pagevive` + services `pagevive.js`, `pagevivePartie.js`
- Authorization helpers: requirePromo, requireTeacher, etc.
- Validation schemas (Zod)
- Rate limiting & error handling

**When to read**: Adding/modifying API endpoints, understanding request flow, auth logic.

### 3. **[frontend.md](./frontend.md)** — Views, Stores & Composables
- 24 Vue views (Dashboard, Messages, Assignments, Exam x2, Agenda, Page vive, Admin, Bookmarks, Games, Snake, SpaceInvaders, Tetris, TypeRace, Files, Booking x7...)
- 12 Pinia stores (app, messages, travaux, documents, bookmarks, fichiers, scheduled, statuses, agenda, kanban, modals, ui)
- 119 composable hooks organized by feature
- Socket.io client events
- State management architecture

**When to read**: Working with Vue components, managing state, building new features.

### 4. **[data.md](./data.md)** — Database Schema
- 56 tables (core, messaging, assignments, analytics, projects, bookings, games, bookmarks, statuses, link previews, Page vive bridge)
- Foreign key relationships & ER diagram
- 25+ performance indexes
- Migration history (v0 → v101, incl. retirements of cahiers, Lumen, Live in v95-v97)
- Encryption status

**When to read**: Querying database, understanding data relationships, planning schema changes.

## Quick Reference

### By Task

| Task | Read |
|------|------|
| Add new API endpoint | backend.md (routes section) |
| Create new Vue component | frontend.md (views/composables) |
| Modify database | data.md (schema section) |
| Understand auth flow | backend.md (middleware section) + frontend.md (useApi) |
| Check API for feature X | backend.md (route table) |
| Find table for data X | data.md (tables section) |
| Modify state in Vue | frontend.md (stores section) |
| Fix performance issue | architecture.md (optimizations) + data.md (indexes) |

### By Role

| Role | Start With |
|------|-----------|
| **Backend Engineer** | backend.md → data.md |
| **Frontend Engineer** | frontend.md → backend.md (for API contracts) |
| **Full Stack** | architecture.md → all others |
| **DevOps** | architecture.md (deployment section) |
| **Database Admin** | data.md → backend.md (for query patterns) |

## Key Statistics

- **Lines of code**: ~15k frontend (Vue), ~8k backend (Express)
- **API endpoints**: ~400 across 34 route files + sub-folders
- **Database tables**: 56 normalized tables (+ `users` VIEW)
- **Composables**: 119 reusable hooks
- **Stores**: 12 Pinia modules
- **Schema version**: v101 (latest)
- **Test coverage**: 80%+ (unit + integration + e2e)

## Key Technologies

| Component | Stack |
|-----------|-------|
| Desktop | Electron 29, electron-vite, electron-updater |
| Web | Vite 6, Vue 3, Vue Router 4 |
| State | Pinia 2 |
| Server | Express 4, Socket.io 4, jwt, bcryptjs |
| Database | SQLite, better-sqlite3 |
| Validation | Zod 4 |
| Testing | Vitest, Playwright, Supertest |
| Styling | Lucide icons, CSS custom properties |
| Pedagogical content | Page vive (pagevive.fr), embedded via `<webview>` (Electron) / `<iframe>` (web) |

## Important Notes

1. **Monolithic but modular**: Single codebase, separable Electron (desktop) and web deployments
2. **Async tracking**: Session/visit tracking is non-blocking (doesn't delay responses)
3. **Realtime features**: Socket.io for presence, typing, user statuses, "quiz en cours" banner (`pagevive:partie`)
4. **French-first UI**: All user-facing strings in French, codebase comments mix French/English
5. **External services**: SQLite for DB, error reporting is internal; external APIs are Microsoft Graph (opt-in, Booking) and Page vive (pedagogical content, aggregates only, no individual student data)
6. **Security-conscious**: Rate limiting, JWT validation, password hashing (bcrypt), content security policy

## File Locations

```
docs/CODEMAPS/
├── INDEX.md           ← You are here
├── architecture.md    ← High-level overview
├── backend.md         ← Routes, middleware, auth
├── frontend.md        ← Views, stores, composables
└── data.md            ← Database schema, tables, relationships
```

## Last Updated
**2026-12-10** | Cursus v2.363.2 | Generated from actual source code

---

**For detailed exploration**, start with the relevant codemap above. Each is optimized for ~500 tokens (AI context consumption).
