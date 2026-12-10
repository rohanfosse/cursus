<!-- Generated: 2026-12-10 | Cursus v2.363.2 | Token estimate: ~620 -->

# Database Schema (SQLite v101)

## Core Tables

| Table | Key Columns | Purpose | References |
|-------|------------|---------|-----------|
| `promotions` | id, name, color, archived | Class cohorts | students, channels, travaux, projects, pagevive_liaisons |
| `students` | id, promo_id, email, password (bcrypt), photo_data, onboarding_done, must_change_password | Student accounts | messages, groups, depots, teacher_notes |
| `teachers` | id, email, password (bcrypt), role (admin/teacher/ta), photo_data, must_change_password | Teacher accounts | messages, rubrics, teacher_notes, pagevive_cles |
| `channels` | id, promo_id, name, type (chat/annonce), is_private, archived, category, group_id | Chat channels | messages, channel_documents, teacher_channels (deprecated) |
| `groups` | id, promo_id, name | Student groups | group_members, kanban_cards |
| `group_members` | group_id, student_id | Group membership | (pivot) |

## Assignment Tables

| Table | Key Columns | Purpose | References |
|-------|------------|---------|-----------|
| `travaux` | id, promo_id, title, type (livrable/soutenance/cctl/etude_de_cas/memoire/autre), deadline, published, scheduled_publish_at, channel_id, group_id, requires_submission, room, aavs | Assignments + milestones + publication programmee | depots, rubrics, ressources, kanban_cards, project_travaux |
| `depots` | id, travail_id, student_id, group_id (v77), file_path, file_name, note (grade), feedback, link_url, deploy_url, submitted_at | Student submissions (un depot = toute l'equipe pour devoirs de groupe v77) | rubric_scores |
| `travail_group_members` | travail_id, student_id, group_id | Assignment group access | (pivot) |
| `ressources` | id, travail_id, type (file/link), name, path_or_url, category (Moodle/Github/LinkedIn/Site Web/Autre, `pagevive` = lien vers Page vive verifie cote serveur) | Assignment resources | |
| `rubrics` | id, travail_id, title | Grading rubrics | rubric_criteria, rubric_scores |
| `rubric_criteria` | id, rubric_id, label, max_pts, weight, position | Rubric evaluation items | rubric_scores |
| `rubric_scores` | id, depot_id, criterion_id, points | Score per criterion | |
| `kanban_cards` | id, travail_id, group_id, title, description, status (todo/doing/blocked/done), position | Task tracking | |

## Document & File Tables

| Table | Key Columns | Purpose | References |
|-------|------------|---------|-----------|
| `channel_documents` | id, promo_id, channel_id, project, category, type (file/link), name, path_or_url, description, file_size, travail_id | Shared documents | project_documents |
| `project_documents` | project_id, document_id | Doc-project link | (pivot) |

## Messaging Tables

| Table | Key Columns | Purpose | References |
|-------|------------|---------|-----------|
| `messages` | id, channel_id, dm_student_id, author_id (±id), author_name, author_type, content, created_at, edited (flag), deleted_at, pinned, reactions (JSON), reply_to_id, reply_to_author, reply_to_preview, poll_votes (JSON v78) | Chat messages + DM + sondages structures | reports |
| `reports` | id, message_id, reporter_id, reporter_name, reason (spam/harassment/inappropriate/off_topic/other), status (pending/reviewed/dismissed), resolved_at | Flagged messages | |
| `scheduled_messages` | id, channel_id (nullable v80), dm_student_id, dm_peer_id, author_id, author_name, author_type, content, reply_to_id/author/preview, attachments_json, send_at, sent (flag), failed_at, error, created_at | Messages programmes user-scope (rebuild v80 : DMs + reply + attachments + crash-safe) | |
| `bookmarks` | id, user_id (signe), user_type, message_id (FK messages ON DELETE CASCADE), note, created_at. UNIQUE(user_id, message_id) | Signets server-side (v79, remplace localStorage, sync cross-device) | messages |
| `user_statuses` | user_id PK (signe), user_type, emoji, text, expires_at, updated_at | Statuts personnalises utilisateurs broadcastes via socket (presence:update / status:change) v81 | |
| `link_previews` | url_hash PK (sha256 url normalisee), url, title, description, image, site_name, status (HTTP ou 0 si fetch error), fetched_at, expires_at | Cache OpenGraph TTL 24h (v82) — partage entre tous les messages | |

## Admin & Monitoring Tables

| Table | Key Columns | Purpose | References |
|-------|------------|---------|-----------|
| `active_sessions` | id, user_id, user_name, user_type, token_hash, ip, user_agent, created_at, last_seen | Logged-in sessions | |
| `login_attempts` | id, email, success, ip, user_agent, created_at | Auth audit trail | |
| `audit_log` | id, actor_id, actor_name, actor_type, action, target, details, ip, created_at | Admin action log | |
| `app_config` | key (TEXT PK), value | Global settings (read_only mode) | |
| `error_reports` | id, user_id, user_name, user_type, page, message, stack, user_agent, app_version, created_at | Frontend error logs | |
| `page_visits` | id, user_id, user_name, user_type, path, created_at | Usage analytics (DAU/WAU/MAU) | |
| `feedback` | id, user_id, user_name, user_type, type (bug/improvement/question), title, description, status (open/in_progress/resolved/wontfix), admin_reply, created_at | User feedback | |

## Teacher Tools Tables

| Table | Key Columns | Purpose | References |
|-------|------------|---------|-----------|
| `teacher_notes` | id, teacher_id, student_id, promo_id, content, tag (progression/objectif/observation/alerte/autre), category, created_at, updated_at | Private student notes | |
| `teacher_reminders` | id, promo_tag, date, title, description, bloc, done (flag) | Scheduling reminders | |
| `teacher_projects` | teacher_id, project_id, can_grade, assigned_at | Teacher-project assignment | |
| `teacher_promos` | teacher_id, promo_id | Teacher-promo access | |

## Digital Signatures
| Table | Key Columns | Purpose |
|-------|------------|---------|
| `signature_requests` | id, message_id, dm_student_id, file_url, file_name, file_hash (SHA256), status (pending/signed/rejected), rejection_reason, signed_file_url, signer_id, signer_name, signer_ip, signed_at, created_by, created_ip, created_at | Signature workflows |

## Projects (v42+)
| Table | Key Columns | Purpose | References |
|-------|------------|---------|-----------|
| `projects` | id, promo_id, name, description, channel_id, deadline, created_by, created_at | Organizational unit | project_travaux, project_documents, teacher_projects |
| `project_travaux` | project_id, travail_id | Assignment-project link | (pivot) |
| `project_documents` | project_id, document_id | Document-project link | (pivot) |

## Key Relationships (ER Diagram)

```
promotions
  ├─→ students
  ├─→ teachers (via teacher_promos)
  ├─→ channels
  ├─→ travaux
  ├─→ groups
  ├─→ projects
  └─→ pagevive_liaisons (0..1)

students
  ├─→ group_members → groups
  ├─→ messages (as dm_student_id)
  ├─→ depots → travaux
  └─→ teacher_notes

teachers
  ├─→ messages (author)
  ├─→ teacher_projects → projects
  ├─→ teacher_notes
  ├─→ teacher_reminders
  └─→ pagevive_cles (0..1) → pagevive_liaisons

travaux
  ├─→ depots → rubric_scores
  ├─→ rubrics → rubric_criteria
  ├─→ ressources
  ├─→ kanban_cards → groups
  ├─→ project_travaux → projects
  └─→ channel_documents

channels
  ├─→ messages
  ├─→ channel_documents
  └─→ scheduled_messages
```

## Indexes (25+ for performance)

| Index | Columns | Use Case |
|-------|---------|----------|
| idx_audit_created | audit_log(created_at) | Timeline queries |
| idx_audit_action | audit_log(action) | Filter by action |
| idx_messages_channel | messages(channel_id, created_at) | Load channel history |
| idx_messages_dm | messages(dm_student_id, created_at) | Load DM history |
| idx_messages_author_id | messages(author_id) | Find user's messages |
| idx_messages_deleted | messages(deleted_at) | Soft delete recovery |
| idx_channels_promo | channels(promo_id) | List promo channels |
| idx_visits_created | page_visits(created_at) | Analytics over time |
| idx_visits_user | page_visits(user_id) | User engagement |
| idx_sessions_user | active_sessions(user_id) | Multi-device tracking |
| idx_login_email | login_attempts(email) | Brute-force detection |
| idx_login_created | login_attempts(created_at) | Time-based queries |
| idx_travelers_promo | travaux(promo_id) | List assignments |
| idx_depots_student | depots(student_id) | Get student submissions |
| idx_depots_travail | depots(travail_id) | Get submissions per task |
| idx_doc_promo | channel_documents(promo_id) | Filter by promo |
| idx_doc_promo_project | channel_documents(promo_id, project) | Project docs |
| idx_teacher_notes_student | teacher_notes(student_id) | Get notes per student |

## Migrations (v0 → v101)

| Version | Feature Added |
|---------|---------------|
| v1 | Channel types, message feedback, assignment group |
| v5 | Private channels, student passwords |
| v12 | Teachers table with roles (teacher/ta) |
| v16 | Bcrypt password hashing + must_change_password |
| v19 | Reports, scheduled messages, sessions, app_config |
| v23 | Live quiz sessions + activities + responses |
| v25 | Kahoot-style scoring (live_scores table) |
| v26 | REX (anonymous feedback) sessions |
| v31 | Teacher notes per student |
| v37 | Digital signature requests |
| v42 | Projects + admin role + teacher_promos |
| v43 | Data migration: travaux → projects |
| v44 | Error reports (monitoring) |
| v45 | Student onboarding flag |
| v47 | Channel archiving |
| v50-v55 | Lumen v1 (deprecated) — cours stockes en DB, drafts/published, snapshot repo read-only |
| v56 | **Lumen pivot GitHub** — DROP lumen_courses/notes/reads, CREATE lumen_github_auth + lumen_repos + lumen_file_cache + lumen_chapter_notes + lumen_chapter_reads, ALTER promotions ADD github_org |
| v57 | Lumen — liaison N:M devoirs <-> chapitres (lumen_chapter_travaux) |
| v58 | Lumen — visibilite repo (is_visible sur lumen_repos, par defaut 1 pour repos existants, 0 pour nouveaux) |
| v59 | Lumen — FTS5 fulltext search (table virtuelle `lumen_chapter_fts`, tokenize unicode61 remove_diacritics, alimentee lazy au fetch chapitre) |
| v60 | Cahier — editeur collaboratif Yjs CRDT + TipTap (table `cahiers` : yjs_state BLOB, promo_id, group_id, project) |
| v61 | **Live unifie** — fusion Spark + Pulse + Code + Board (live_sessions_v2, live_activities_v2 avec category, live_responses_v2, live_board_cards, live_board_votes) |
| v62 | **Booking mini-Calendly** — booking_event_types, booking_availability_rules, booking_tokens, bookings, microsoft_tokens (OAuth Microsoft Graph) |
| v63 | Booking — buffer time entre RDV (booking_event_types.buffer_minutes) |
| v64 | Booking — reminders (booking_reminders), reschedule (rescheduled_from_id), timezone (par defaut Europe/Paris) |
| v65 | Booking — recurrence (recurrence_group_id) + availability overrides (booking_availability_overrides par date) |
| v66 | Spark replay — mode async apres fin de session (colonne `mode` live/replay sur live_responses_v2 + live_scores, UNIQUE etendue) |
| v67 | Message Wall — colonne `hidden` sur live_board_cards (moderation) + table live_confusion_signals |
| v68 | Self-paced mode — colonne `self_paced` sur live_sessions_v2 |
| v69 | Texte a trous — no DB change (type stocke comme string dans live_activities_v2, reutilise correct_answers JSON existant) |
| v70 | Fix `users` manquant — drop FK cassees vers `users(id)` sur cahiers/booking_event_types/booking_availability_rules/microsoft_tokens, CREATE VIEW `users` (UNION teachers + students) pour les JOINs existants |
| v71 | OAuth states en DB (Booking Microsoft Graph) — table `oauth_states` (nonce PK, teacher_id, expires_at). Survit aux redemarrages et au multi-instance |
| v72 | Calendar feed tokens — table `calendar_feed_tokens` ((user_type, user_id) PK, token UNIQUE) pour abonnement iCal public par utilisateur (revocation = DELETE) |
| v73 | TypeRace — table `typerace_scores` (user_type/user_id, promo_id, phrase_id, wpm, accuracy, score, duration_ms) pour leaderboard mini-jeu typing FR |
| v74 | Arcade games scores — table generique `game_scores` (game_id, user_type/user_id, promo_id, score, duration_ms, meta JSON) pour Snake/Space Invaders/Pacman/etc. |
| v75 | Index `idx_travaux_channel` sur travaux(channel_id) pour getTravaux(channelId) |
| v76 | Backfill `requires_submission = 0` pour type IN ('cctl', 'soutenance', 'etude_de_cas') — ces examens en salle ne sont pas des devoirs a rendre |
| v77 | Devoirs de groupe "un depot = toute l'equipe" — ALTER depots ADD group_id (FK groups ON DELETE SET NULL), backfill depuis travaux.group_id, dedup sur (travail_id, group_id), index partiel `idx_depots_group` |
| v78 | Sondages structures dans messages — ALTER messages ADD poll_votes TEXT (JSON `{ totals, voters }`) pour sortir les votes du contenu et des reactions emoji |
| v79 | Signets server-side — table `bookmarks` (user_id signe + message_id UNIQUE, FK messages ON DELETE CASCADE). Remplace localStorage, sync cross-device |
| v80 | Messages programmes user-scope — rebuild `scheduled_messages` : channel_id NULLABLE, author_id, dm_student_id/dm_peer_id (DMs), reply_to_*, attachments_json, failed_at/error (crash-safe). CHECK XOR channel vs DM |
| v81 | Statuts personnalises utilisateurs — table `user_statuses` (user_id PK signe, user_type, emoji, text, expires_at). Broadcast via socket `presence:update` + `status:change` |
| v82 | Cache OpenGraph link previews — table `link_previews` (url_hash sha256 PK, title/description/image/site_name, status HTTP, expires_at TTL 24h). Evite de re-fetcher les liens morts |
| v83-v94 | (non detaillees dans ce codemap, voir `server/db/schema.js`) |
| v95 | **Retrait des cahiers collaboratifs** (Yjs/Hocuspocus) — DROP TABLE `cahiers`. Le contenu pedagogique vit dans Page vive |
| v96 | **Retrait de Lumen** (liseuse de cours adossee a GitHub) — DROP des 7 tables `lumen_*` (dont la FTS5 `lumen_chapter_fts`), ALTER promotions DROP COLUMN github_org. Les cours vivent dans Page vive, Cursus n'y fait plus que des liens |
| v97 | **Retrait de Live (v1 et v2) et des tables REX mortes** — DROP de toutes les tables `live_*` (sessions, activites, reponses, scores, board, confusion, v1 et v2) et `rex_*`. Les quiz en classe vivent dans Page vive |
| v98 | ALTER messages ADD `dm_peer_id` (l'autre participant d'un DM), backfill depuis author_id, index `idx_messages_dm_peer` (dm_student_id, dm_peer_id, id). Une boite DM ne melange plus toutes les conversations de son proprietaire |
| v99 | Portee des fichiers deja envoyes — ALTER uploads ADD promo_id, backfill de la portee (kind, travail_id, channel_id, promo_id, dm_peer_id) d'apres ce qui reference le fichier (rendu, ressource, document, signature, message de canal). Les PDF signes entrent dans `uploads` avec la portee du DM de l'etudiant |
| v100 | **Liaison Page vive** — tables `pagevive_cles` (cle de liaison chiffree, 1 par enseignant) + `pagevive_liaisons` (promo Cursus → promo + espace Page vive). Retirer la cle retire ses liaisons (cascade) |
| v101 | **Mode examen surveille** — ALTER travaux ADD exam_mode + starter_code, ALTER depots ADD code_content, table `exam_events` (exam_start/exam_submit/exam_timeout/focus_loss/paste_blocked/heartbeat/crash_recovered, index (travail_id, student_id, ts)). Ex-v95 de main, renumerotee a la fusion de decembre ; repete le DROP `cahiers` (idempotent) |

## Booking Tables (v62-v65)

| Table | Key Columns | Purpose |
|-------|------------|---------|
| `booking_event_types` | id, teacher_id, title, slug (UNIQUE), description, duration_minutes, color, fallback_visio_url, is_active, buffer_minutes (v63), timezone (v64), created_at | Type de RDV bookable (1 prof peut en avoir plusieurs) |
| `booking_availability_rules` | id, teacher_id, day_of_week (0-6), start_time, end_time, is_active | Creneaux hebdo recurrents |
| `booking_availability_overrides` | id, event_type_id, override_date, start_time, end_time, is_blocked. UNIQUE(event_type_id, override_date, start_time) | Exceptions ponctuelles (v65) |
| `booking_tokens` | id, event_type_id, student_id, token (UNIQUE), created_at | Token d'invitation public (envoye a l'etudiant pour partage tuteur) |
| `bookings` | id, event_type_id, student_id, teacher_id, tutor_name, tutor_email, start_datetime, end_datetime, teams_join_url, outlook_event_id, status (confirmed/cancelled/rescheduled), cancel_token (UNIQUE), rescheduled_from_id (v64), recurrence_group_id (v65), created_at | RDV reserve (visio Teams via Graph) |
| `booking_reminders` | id, booking_id, type (email_24h…), scheduled_at, sent_at. UNIQUE(booking_id, type) | Rappels email automatiques (v64) |
| `microsoft_tokens` | teacher_id (PK), access_token_enc, refresh_token_enc (AES-256-GCM), expires_at, updated_at | Token OAuth Microsoft Graph (chiffre) |
| `oauth_states` (v71) | nonce (PK), teacher_id, created_at, expires_at | State store OAuth Microsoft Graph en DB (resout perte d'etat multi-instance / redemarrage) |

## Calendar Feed (v72)

| Table | Key Columns | Purpose |
|-------|------------|---------|
| `calendar_feed_tokens` | (user_type, user_id) PK composite, token UNIQUE, created_at | Abonnement iCal public `/ical/:token.ics` par utilisateur. Token opaque aleatoire (1 seul actif par user), revocation = DELETE, rotation = upsert |

## Games Tables (v73-v74)

| Table | Key Columns | Purpose |
|-------|------------|---------|
| `typerace_scores` (v73) | id, user_type, user_id, promo_id (nullable), phrase_id, wpm, accuracy, score, duration_ms, created_at | Leaderboard TypeRace (typing speed FR). Partie re-jouable illimitee, aggregation best par user sur fenetre (jour/semaine/all). Anti-triche : coherence wpm/durationMs verifiee au POST |
| `game_scores` (v74) | id, game_id, user_type, user_id, promo_id (nullable), score, duration_ms, meta (JSON), created_at | Table generique arcade (Snake, Space Invaders, Pacman...). Schema unifie evite 1 table par jeu |

## Page vive Tables (v100)

| Table | Key Columns | Purpose | References |
|-------|------------|---------|-----------|
| `pagevive_cles` | teacher_id PK (FK teachers ON DELETE CASCADE), cle_chiffree (AES-256-GCM via `server/utils/crypto`), debut (8 premiers caracteres, seuls montres dans les reglages), created_at | Cle de liaison creee dans Page vive et collee par l'enseignant ; ne repart jamais vers le client | teachers, pagevive_liaisons |
| `pagevive_liaisons` | promo_id PK (FK promotions ON DELETE CASCADE), teacher_id (FK pagevive_cles ON DELETE CASCADE), pagevive_promo_id, pagevive_promo_nom, espace, espace_titre, created_at. Index `idx_pagevive_liaisons_teacher` | Relie une promo Cursus a une promo et un espace Page vive par la cle d'un enseignant (1 liaison max par promo) | promotions, pagevive_cles |

Model : `server/db/models/pagevive.js`. Upsert en `ON CONFLICT DO UPDATE` (pas `INSERT OR REPLACE`, qui supprimerait les liaisons en cascade).

## Notes

- **`users` VIEW (v70)** : n'est PAS une table physique. C'est une VIEW SQL `SELECT id, name, email, 'teacher' AS role FROM teachers UNION ALL SELECT id, name, email, 'student' AS role FROM students` — utilisee par les JOINs existants dans les models (bookings, calendar, campaigns, games, typerace). Les tables qui pointaient `REFERENCES users(id)` (cahiers, booking_event_types, booking_availability_rules, microsoft_tokens) ont ete recrees en v70 sans cette FK cassee.
- **user_id signe** (convention) : dans bookmarks, user_statuses, scheduled_messages (author_id), messages (author_id), l'id utilisateur est **signe** : positif = etudiant, negatif = enseignant. Pas de FK (compatibilite double table students/teachers).

## Encryption Status

- **Passwords**: bcrypt SHA-256 (v16+)
- **Tokens**: JWT signed with APP_JWT_SECRET
- **DMs**: AES-256-GCM (`server/utils/crypto.js`, prefix `enc:`)
- **Page vive link keys (v100)**: AES-256-GCM same helpers on `pagevive_cles.cle_chiffree`, never sent back to the client (only `debut`)
- **Microsoft Graph tokens (Booking v62+)**: AES-256-GCM sur access_token_enc + refresh_token_enc
- **Files**: No encryption (access via JWT bearer token)
