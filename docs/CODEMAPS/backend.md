<!-- Generated: 2026-12-10 | Cursus v2.363.2 | Token estimate: ~560 -->

# Backend Routes & Middleware

## Middleware Stack (in order)
1. `cors()` — CORS headers for origin
2. `express.json({ limit: '20mb' })` — Body parser
3. Security headers middleware — CSP, HSTS, X-Content-Type-Options, X-Frame-Options
4. Request logging — ms, status, slow query detection
5. Global rate limit — 300 req/min per IP (express-rate-limit)
6. JWT secret + io + jwtSecret set on app
7. **Auth routes** — `/api/auth` (20 req/min limiter)
8. **Error reporting** — `/api/report-error` (no auth)
9. **JWT auth middleware** — on `/api/*` (extract user from Bearer token)
10. Read-only mode check — blocks mutations unless teacher/ta
11. Session tracking — upsertSession (async, non-blocking)
12. Visit tracking — recordVisit on GET (async, non-blocking)
13. **Protected route handlers**
14. Global error handler

## Route Files (34 files + 3 sub-route folders: admin, bookings, demo)

| Route | Handlers | Purpose |
|-------|----------|---------|
| `/api/auth` | login, logout, register, changePassword, init | Auth + password resets |
| `/api/promotions` | list, create, update, delete, archive | Promo management |
| `/api/students` | list, get, update, delete, bulk | Student profiles + avatar |
| `/api/teachers` | list, get, update, delete, setRole | Teacher profiles + roles (admin/ta) |
| `/api/messages` | send, edit, delete, getChannelMessages, getDMs, pin, react, report | Chat + DM + reactions |
| `/api/messages/scheduled` | list, create, cancel, edit (user-scope) | Messages programmes (envoi differe) — monte avant `/api/messages` |
| `/api/assignments` | list, create, update, delete, getGantt, getSchedule, publish, schedule, mark-missing | Travaux (devoirs/soutenance/etc) + publication programmee + groupe |
| `/api/depots` | list, create, update, delete, getStudentSubmissions | Student submissions |
| `/api/groups` | list, create, update, delete, addMember, removeMember | Groupes + members |
| `/api/resources` | list, create, delete | Ressources (files/links for travaux) |
| `/api/documents` | list, create, update, delete, search | Channel documents (shared files) |
| `/api/rubrics` | get, create, update, delete, scoreSubmission | Grading rubrics |
| `/api/files` | upload (multipart), download (auth via JWT header) | File upload/download |
| `/api/admin/*` | sub-folder : audit, deploy, feedback, import, maintenance, moderation, monitor, scheduled, security, sessions, settings, settings-read, stats, users | Console admin eclatee en sous-modules (15 fichiers) |
| `/api/kanban` | getCards, createCard, updateCard, deleteCard | Task tracking |
| `/api/teacher-notes` | list, create, update, delete (per student) | Private teacher notes |
| `/api/engagement` | getUserMetrics, getClassMetrics | Engagement analytics |
| `/api/signatures` | list, createRequest, downloadFile, submitSignature, rejectSignature | Digital signatures |
| `/api/projects` | list, create, update, delete, setTeachers | Project (v42+) management |
| `/api/bookmarks` | toggle, list, import (bulk), note | Signets de messages (stockes DB, cf v79) |
| `/api/pagevive` | cle (GET/PUT/DELETE), promos, liaisons/:promoId (GET/PUT/DELETE), laissez-passer (POST), partie, suivi/:promoId, recherche | Pont vers Page vive (`routes/pagevive.js`). Cle, promos, liaisons et recherche : enseignants (une liaison se gere par un responsable de la promo, `requirePromoAdmin`). Laissez-passer et partie en cours : tout membre de la promo. Suivi (agregats seulement) : equipe de la promo (`requireRole('ta')` + `requirePromoMember`). Client HTTP : `services/pagevive.js` ; quiz en cours : `services/pagevivePartie.js` |
| `/api/calendar` | /feed.ics (auth), tokens CRUD, Outlook sync (Microsoft Graph) | Feed iCal abonnement + integrations calendrier |
| `/api/games/:gameId` | scores (POST), leaderboard, me | Scores mini-jeux arcade generiques (Snake, SpaceInvaders) avec anti-triche score/sec |
| `/api/typerace` | phrases/random, scores, leaderboard, me | Mini-jeu typing FR dedie (phrases JSON, metriques wpm/accuracy) |
| `/api/link-preview` | resolve (batch), image (proxy SSRF-safe) | Unfurl liens (OpenGraph) + proxy image anti-fuite IP |
| `/api/bookings/*` | sub-folder : teacherAdmin (event-types, availability, tokens, my-bookings), oauth (MS Graph), publicBooking (/public/:token/info,slots,book), cancellation (+ reschedule + ics) | Mini-Calendly : RDV visio tuteurs entreprise (v62-v65) |
| `/api/statuses` | GET /api/me/status, PUT, DELETE, GET /api/statuses (liste active) | Statuts utilisateurs (emoji + texte + expiresAt), broadcast via Socket.io |
| `/api/update/config` | GET public | Config auto-updater (disabled, minVersion, channel, message) — public, pas de JWT |
| `/api/error-report` | report (no auth) | Frontend error logging |
| `/ical/:token.ics` | feed iCal public (no auth, token-scoped) | Abonnement Google/Outlook/Apple Calendar sans auth |
| `/download` | github releases proxy (no auth) | App updates |
| `/webhook/deploy` | validates DEPLOY_SECRET | GitHub deployment webhook — ecrit un fichier signal dans /deploy-signal |

## Key Route Patterns

```javascript
// Standard middleware chain on protected routes:
router.get('/:id',
  requirePromo(promoFromTravail),      // Check promo access
  wrap((req) => queries.getTravailById(Number(req.params.id)))
)

// Teacher-only with validation:
router.post('/',
  requireTeacher,                      // User must be teacher
  validate(createAssignmentSchema),    // Zod schema validation
  wrap((req) => queries.createTravail(req.body))
)

// Async non-blocking (session/visit tracking):
app.use('/api', (req, _res, next) => {
  if (req.user && req.headers.authorization) {
    try {
      upsertSession({...})  // Async, doesn't block response
    } catch (err) { log.warn(...) }
  }
  next()
})
```

## Page vive Bridge

Pedagogical content (courses, exercises, quizzes) lives in Page vive (pagevive.fr); Cursus displays it and links to it.

- `services/pagevive.js` — HTTP client, server to server only (the key never reaches the browser). Base `<PAGEVIVE_URL>/api/cursus/v1` (env `PAGEVIVE_URL`, default `https://pagevive.fr`), teacher's link key as `Authorization: Bearer`, 8 s timeout. Errors become `PageviveError` codes, translated by the route to 400/409/404/429/502. Aggregates are copied field by field, so no pseudo or student text gets through. Content search uses Page vive's public `/api/content/search` (no key), cached 1 min.
- `services/pagevivePartie.js` — started in `server/index.js`. Every 15 s, one `GET /parties` per teacher key that links a promo; when a promo's quiz starts, ends or changes, emits `pagevive:partie` `{ promoId, partie: { code, titre, depuis } | null }` to room `promo:<id>`. Current state kept in memory for `GET /api/pagevive/partie`.
- `db/models/pagevive.js` — `pagevive_cles` + `pagevive_liaisons` (see data.md).
- CSP `frame-src` allows the Page vive origin (web iframe of `PageviveView`).
- `routes/resources.js` — category `pagevive` accepted only for a link on the Page vive origin; the same link is attached only once per devoir.

## Authorization Middleware

| Function | Checks | Returns |
|----------|--------|---------|
| `requirePromo(fn)` | User has access to promo (from req.query.promoId or via fn) | next() or 403 |
| `requireTeacher` | User type === 'teacher' or 'ta' or 'admin' | next() or 403 |
| `requireMessageOwner` | Message author is current user | next() or 403 |
| `requireDmParticipant` | User is DM recipient or sender | next() or 403 |
| `promoFromChannel` | Extract promo from channelId in query | Promo ID |
| `promoFromTravail` | Extract promo from travail_id in params | Promo ID |

## Validation Schemas (Zod)

**Auth**: loginSchema, registerSchema, changePasswordSchema
**Messages**: sendMessageSchema, editMessageSchema, reactionSchema
**Assignments**: createAssignmentSchema, updateAssignmentSchema
**Documents**: createDocumentSchema, updateDocumentSchema
**Rubrics**: createRubricSchema, scoreSchema
**Signatures**: createSignatureSchema, submitSignatureSchema

## Performance Features

- **Rate limiting**: Per-endpoint (auth: 20/min, messages: 30/min, global: 300/min)
- **Caching**: None at HTTP level (realtime app, cached via Pinia on frontend)
- **Indexing**: 25+ database indexes on frequently filtered columns
- **Async**: Session/visit tracking non-blocking
- **Middleware wrap()**: Automatic error handling + response formatting
- **Request logging**: 1000ms+ logged as slow_request

## Error Handling

- **Validation errors** (400): Zod parse failures
- **Auth errors** (401): Missing/invalid JWT token
- **Permission errors** (403): Insufficient role or promo access
- **Not found** (404): Resource doesn't exist
- **Rate limit** (429): Too many requests
- **Server errors** (500): Unhandled exceptions, logged with full stack in dev mode only
