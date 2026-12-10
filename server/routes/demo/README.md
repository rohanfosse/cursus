# Routes demo

Quatre fichiers, une responsabilite par fichier :

| Fichier | Role | Touche au tenant ? |
|---------|------|--------------------|
| `index.js` | Router racine, POST /start, POST /end, mount middleware + sous-routers | CRUD session |
| `real.js` | Endpoints qui lisent les tables `demo_*` et le feed temps-reel (messages, presence, notif feed, typing, recent DMs) | Lecture + ecritures POST/messages |
| `interactive.js` | Endpoints d'actions etudiantes qui DOIVENT persister pendant la session (bookmarks, pin, reactions, edit/delete message) | Oui (DB + Map en memoire) |
| `mocks.js` | Fallbacks hardcoded pour les features prod non couvertes par le seed (booking, documents, kanban, signatures...) | Non (sauf lookups statiques) |

## Ordre de dispatch

```
POST /start              -> index.js (avant demoMode)
[demoMode middleware]    -> index.js
POST /end                -> index.js
GET  /messages/...       -> real.js  (read + recent DMs + notif feed)
POST /bookmarks          -> interactive.js (etat per-tenant)
POST /messages/reactions -> interactive.js (DB write)
GET  /bookings/...       -> mocks.js
GET  /<inconnu>          -> mocks.js wildcard ({ ok: true, data: [] })
POST /<inconnu>          -> mocks.js wildcard (403 + message)
```

L'ordre `real -> interactive -> mocks` garantit qu'un endpoint vrai prevaut toujours sur un fallback du meme path.

## Etat en memoire (interactive.js)

Pour les actions qui n'ont pas de table demo_* dediee, on maintient un Map per-tenant :

```js
// server/routes/demo/interactive.js
const _state = new Map()  // tenantId -> {
//   bookmarks: Map<msgId, { note, addedAt }>,
//   bookmarkRemovals: Set<msgId>,           // baseline mask
// }
```

Le state est purge dans `index.js > POST /end`, en plus des Hawkes/typing/sims du demoBots. Sans cette purge, un visiteur qui demarre N sessions accumule N* l'etat en memoire.

## Ajouter un mock

1. Identifier l'URL prod (ex: `/api/bookings/event-types`)
2. Identifier le shape attendu cote frontend (Devtools + types)
3. Ajouter `router.get('/bookings/event-types', (_, res) => res.json({...}))` dans la section thematique de `mocks.js`
4. Si le shape doit ressembler a la realite, regarder `server/db/models/<feature>.js` pour les colonnes effectives

Pour qu'un endpoint **modifie** le tenant (ex: nouveau message), passer par `real.js` avec une requete SQL parametree par `req.tenantId`.

Pour qu'un endpoint **ecrive un etat ephemere** sans table dediee (ex: signet pose par le visiteur), passer par `interactive.js` qui utilise les Maps en memoire.

## Algos demo (demoBotsAlgo.js)

3 sous-systemes algorithmiques pour rendre les bots "vivants" :

1. **Graphe social pondere** (`SOCIAL_GRAPH`) : matrice d'affinite bot<->bot qui drive QUI repond/reagit/DM a QUI (cf. `pickAffineBot`).
2. **Processus de Hawkes** (`getIntensity`, `recordEvent`) : auto-excitation -> les PROB.* du tick sont multipliees par lambda. Reproduit les rafales naturelles.
3. **Topic scoring** (`topicVector`, `pickByTopic`) : TF-IDF light sur 6 topics + tags par template. Le visiteur tape "AVL" -> les bots gravitent vers les phrases tagees `algo`.

Plus un simulateur cote prof :

- `getSimulatedSubmissions` : courbe de remises selon distance a deadline + diligence des etudiants

## DEMO_STRICT

`DEMO_STRICT=1` fait que le wildcard renvoie 501 au lieu de `[]`. Utile en CI pour reperer les nouvelles routes prod qui meritent un mock. Toutes les wildcards hits sont aussi log via `console.warn` pour analyse a posteriori.

## Tests

Voir `tests/backend/demo/` :

- `routes.test.js` — cycle session (start/end), routes core (promotions/channels/messages), wildcard fallback
- `seed.test.js` — seedTenant : volumes, isolation par tenant, reactions au format enrichi
- `bots.test.js` — actions individuelles des bots (post/reply/react/edit) avec mockRandom
- `interactive.test.js` — bookmarks, pin/reactions/edit/delete (ownership), welcome DM, recent-dm-contacts
- `feeds.test.js` — notification feed (bots + DMs), typing feed
- `student-journey.test.js` — smoke test end-to-end happy path : 1 test qui parcourt tout le journey sans 4xx/5xx

99 tests verts au moment de l'ecriture (cf. `demo-hardening-4` tag).
