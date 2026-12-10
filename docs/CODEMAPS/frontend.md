<!-- Generated: 2026-12-10 | Cursus v2.363.2 | Token estimate: ~700 -->

# Frontend Views, Stores & Composables

## Views (24 files in `src/renderer/src/views/`, routes in `src/renderer/src/router/index.ts`)

| View File | Route | Purpose | Role |
|-----------|-------|---------|------|
| `DashboardView.vue` | `/dashboard` (+ `/` redirect) | Home + quick stats + widgets | both |
| `MessagesView.vue` | `/messages` | Channel chat + DM inbox | both |
| `DevoirsView.vue` | `/devoirs` (+ `/travaux` redirect) | Travaux (homework/projects) list + details | both |
| `ExamSessionView.vue` | `/exam/:travailId` (`exam-session`) | Passage d'un examen surveille plein ecran : enonce, editeur CodeMirror, timer, auto-save local | student |
| `ExamReviewView.vue` | `/exam-review/:travailId` (`exam-review`) | Debrief prof d'un examen : code soumis, timeline des evenements suspects, notation | teacher |
| `DocumentsView.vue` | `/documents` | Project-scoped document library | both |
| `FilesView.vue` | `/fichiers` | Fichiers partages par les etudiants (teacher only) | teacher |
| `AgendaView.vue` | `/agenda` | Calendar + schedule view | both |
| `PageviveView.vue` | `/pagevive` (`pagevive`) | Espace Page vive de la promo affiche dans Cursus : `<webview>` dans Electron, `<iframe>` en web, ouvert par un laissez-passer a usage unique. Avec `?partie=<code>`, la partie de quiz en cours (pseudo prerempli avec le prenom) | both |
| `AdminView.vue` | `/admin` | Console d'administration (users, audit, stats, moderation, maintenance) | admin |
| `BookmarksView.vue` | `/signets` | Vue dediee signets de messages (recherche + filtres + note) | both |
| `GamesView.vue` | `/jeux` | Hub des mini-jeux (module opt-in) | both |
| `TypeRaceView.vue` | `/typerace` | Mini-jeu typing speed FR + leaderboard promo | both |
| `SnakeView.vue` | `/snake` | Mini-jeu Snake + leaderboard | both |
| `SpaceInvadersView.vue` | `/space-invaders` | Mini-jeu Space Invaders + leaderboard | both |
| `BookingPublicView.vue` | `/book/:token` | Page publique de reservation RDV (Calendly-like), pas d'auth | public |
| `BookingCancelView.vue` | `/book/cancel/:token` | Page publique d'annulation/reschedule RDV, pas d'auth | public |

Not detailed above: `BookingView.vue`, `BookingCampaignView.vue`, `BookingConfirmView.vue`, `BookingPublicEventView.vue`, `BookingTeacherView.vue`, `DemoLandingView.vue`, `TetrisView.vue`.

## Stores (12 total, Pinia)

| Store | Key State | Key Actions | Purpose |
|-------|-----------|-------------|---------|
| `app.ts` | user, promo, notifications | login, logout, fetchPromos, setNotification | Auth state, user profile, active promo |
| `messages.ts` | channels, messages, dms, threads | fetchMessages, sendMessage, editMessage, deleteMessage, reaction | Chat + messaging |
| `travaux.ts` | assignments, filters, view | fetchAssignments, createAssignment, updateAssignment, getGantt | Assignment management |
| `documents.ts` | docs, activeProject, filter | fetchDocuments, uploadFile, deleteFile, filterByProject | Document library |
| `agenda.ts` | events, selectedDate, view | fetchEvents, createEvent, updateEvent, syncCalendar | Calendar + scheduling |
| `kanban.ts` | cards, columns, filter | fetchCards, createCard, updateCard, moveCard | Kanban task board |
| `modals.ts` | open, type, data, callback | openModal, closeModal, confirmAction | Modal manager (global) |
| `bookmarks.ts` | ids (Set), list | initIds, toggle, fetchList, setNote, importBulk | Signets de messages : Set charge une fois au login pour O(1) has() cote bulle |
| `fichiers.ts` | files[], loading, selectedStudentId, filterType | fetchFiles, selectStudent, setFilterType | Vue teacher des fichiers DM recus des etudiants (images / docs) |
| `scheduled.ts` | items[], loading | fetchMine, schedule (create), cancel, editContent | Messages programmes de l'utilisateur (envoi differe par cron serveur) |
| `statuses.ts` | byUserId Map<number, UserStatus>, mine, loaded | init, set, clear, applyRealtime (presence + status:change) | Statuts emoji + texte utilisateurs : load initial + mises a jour Socket.io |
| `ui.ts` | sidebarOpen, sidebarCollapsed (localStorage) | toggleSidebar, openSidebar, closeSidebar, toggleSidebarCollapsed | Etat UI global de la sidebar (drawer mobile, repli desktop) |

Page vive state is not in a store: `usePageviveCle` and `usePagevivePartie` keep shared module-level state.

## Composables (119 total, organized by feature)

### Core/API
- `useApi.ts` — HTTP client wrapper + auto retry + error handling
- `useOfflineCache.ts` — LocalStorage cache + sync queue
- `useActionCenter.ts` — Toast + notification manager

### Messaging
- `useMsgSend.ts` — Message composition + validation
- `useMsgAttachment.ts` — File upload in messages
- `useMsgAutocomplete.ts` — @mention + emoji autocomplete
- `useMsgDraft.ts` — Draft recovery + auto-save
- `useMsgFormatting.ts` — Markdown + mentions + links parsing
- `useLocalTasks.ts` — Overlay per-user des checklist `- [ ]` / `- [x]` des messages chat. Stocke dans localStorage (cle `cc_local_tasks`) pour permettre a chaque utilisateur de cocher/decocher ses taches sans muter le message source. Passe comme 4e argument a `src/renderer/src/utils/html.ts` au render. Ajoute en v2.241.0.

### UI Components (Bubbles = message interactions)
- `useBubbleActions.ts` — Context menu (pin, react, delete)
- `useBubbleMenu.ts` — Message hover menu
- `useBubbleReactions.ts` — Emoji picker + reaction count
- `useBubbleBookmarks.ts` — Save/bookmark messages

### Dashboard
- `useDashboardStudent.ts` — Student dashboard widgets (upcoming, recent)
- `useDashboardTeacher.ts` — Teacher dashboard (pending grading, new messages)
- `useDashboardWidgets.ts` — Widget grid + drag-drop customization
- `useMultiPromo.ts` — Multi-promo metrics: gantt + rendus par promo, upcoming deadlines, toGrade count

### Assignments
- `useDevoirsStudent.ts` — Student view: filter, sort, submit
- `useDevoirsTeacher.ts` — Teacher view: grading, feedback, rubrics, gantt, rendus
- `useDevoirContextMenu.ts` — Travail context menu (edit, delete, publish)

### Devoir Modal Sub-Components (v2.5.0)

- `modals/devoir/DevoirMetaSection.vue` — Status (incl. "Programme"), badges, deadline, progress
- `modals/devoir/DevoirRendusList.vue` — Unified submissions list (submitted + pending), grade distribution
- `modals/devoir/DevoirReminderBuilder.vue` — Modular reminder message composer

### Dashboard Widgets (v2.5.0)

- `dashboard/MultiPromoCard.vue` — Vue multi-promo: metriques par promo, deadlines top 3, navigation cross-promo

### Documents
- `useDocumentsData.ts` — Fetch + cache documents
- `useDocumentsAdd.ts` — Upload + create document
- `useDocumentsEdit.ts` — Rename + delete + move

### Grading & Assessment
- `useTeacherGrading.ts` — Rubric scoring + feedback
- `useBatchGrading.ts` — Notation en lot: split view, keyboard nav (A/B/C/D), auto-save, filters
- `useStudentDeposit.ts` — Submit assignment
- `useSignature.ts` — Digital signature workflow

### Settings
- `useSettingsAppearance.ts` — Theme + dark mode
- `useSettingsPreferences.ts` — App preferences (sidebar, notifications)
- `useSettingsAccount.ts` — Password change, profile edit
- `usePrefs.ts` — LocalStorage key-value preferences

### Sidebar
- `useSidebarNav.ts` — Main nav (home, messages, assignments, etc)
- `useSidebarData.ts` — Sidebar state (collapsed, search)
- `useSidebarProjects.ts` — Project list in sidebar
- `useSidebarDm.ts` — DM list + search

### Analytics & Teacher Tools
- `useTeacherAnalytics.ts` — Engagement charts + metrics
- `useTeacherBento.ts` — Bento grid layout for dashboard
- `useStudentBadges.ts` — Achievement badges
- `useStudentReminders.ts` — Deadline notifications
- `useWidgetGrid.ts` — Widget grid management
- `useWidgetPresets.ts` — Preset dashboard layouts

### Clocks
- `useClockTimer.ts` — Shared reactive clock + auto-refresh with cleanup
- `useRealtimeClock.ts` — Real-time clock display

### Page vive
- `usePageviveCle.ts` — Cle de liaison de l'enseignant (Reglages > Integrations, cartes de promo) : le client n'en voit que le debut
- `usePageviveEspace.ts` — Ouvre l'espace de la promo : demande un laissez-passer neuf (usage unique, 2 min) a chaque ouverture
- `usePagevivePartie.ts` — Quiz en cours dans la promo : relit `/api/pagevive/partie` au demarrage et a la reconnexion, ecoute `pagevive:partie`, construit l'adresse `/jouer/<code>?integre=1#pseudo=<prenom>`

### Booking (v62-v65)
- `useBooking.ts` — Flow public reservation (fetch slots, book, cancel, reschedule)

### Agenda & iCal
- `useAgendaFilters.ts`, `useAgendaIcsExport.ts`, `useAgendaKeyboardShortcuts.ts`, `useAgendaOutlookPolling.ts`, `useAgendaViewNav.ts`, `useCalendarFeed.ts` — Filtres, export ICS, raccourcis clavier, polling Outlook (Microsoft Graph), feed abonnement

### Games (module opt-in)
- `useArcadeGame.ts` — Boucle de rendu + gestion score/anti-triche cote client (partagee Snake/SpaceInvaders)

### Depots & Grading
- `useDepotActions.ts`, `useDepotFeedbackBank.ts`, `useDepotFilterSort.ts`, `useDepotInlineGrading.ts`, `useDepotStats.ts` — Actions rendu, banque de commentaires reutilisables, filtres/tri, notation inline, stats

### Statuses & Presence
- `useStatuses` (integre dans le store) + `useAppListeners.ts` — Ecoute `status:change` / `presence:update`

### Utilities
- `usePermissions.ts` — Check user role (student, teacher, admin)
- `useDebounce.ts` — Debounce hook
- `useFocusTrap.ts` — Modal focus management
- `useFocusTrap.ts` — Modal focus trap
- `useFileDrop.ts` — Drag-drop file upload
- `useConfirm.ts` — Confirmation dialog
- `useToast.ts` — Toast notifications
- `useOpenExternal.ts` — Open URLs in default browser
- `useSwipeNav.ts` — Mobile swipe navigation
- `useFrise.ts` — Timeline/frise component logic
- `useModules.ts` — Module/bloc loading

## Socket.io Events (Client)

| Event | Payload | Direction |
|-------|---------|-----------|
| `user-status` | { userId, status: online/offline } | emit |
| `message` | { id, content, author, channelId } | on |
| `message-edited` | { messageId, newContent } | on |
| `message-deleted` | { messageId } | on |
| `typing` | { userId, channelId, isTyping } | emit/on |
| `reaction-added` | { messageId, emoji, userId } | on |
| `kanban-update` | { cardId, status, position } | emit/on |
| `status:change` | { userId, emoji, text, expiresAt } | on |
| `presence:update` | { userId, online, status? } | on |
| `pagevive:partie` | { promoId, partie: { code, titre, depuis } \| null } — room `promo:<id>`, wired in `src/preload/socketEvents.ts` and `src/web/api-shim.ts` | on |

## Data Flow Patterns

```
User Action
  ↓
Composable Hook (useApi, useMsgSend, etc)
  ↓
Call Store Action (messages.sendMessage)
  ↓
HTTP POST + error handling
  ↓
Update Pinia state (optimistic + server sync)
  ↓
Socket.io broadcast to other clients
  ↓
Component re-render (reactivity)
```

## State Management Layers

1. **Pinia stores** — App state (user, messages, assignments, etc)
2. **LocalStorage** — User preferences (theme, layout, drafts)
3. **IndexedDB** — Offline cache (messages, assignments, files)
4. **Socket.io** — Realtime updates + presence
5. **Component state** — Local UI state (collapsed, selected item)

## Performance Optimizations

- **Lazy loading**: `defineAsyncComponent()` for heavy routes
- **Memoization**: Computed properties in stores
- **Virtual scrolling**: Long message lists + file lists
- **Debounced search**: useDebounce on assignment/document search
- **Offline-first**: useOfflineCache syncs when online
- **Socket.io rooms**: Per-channel to avoid broadcast spam

## Accessibility

- Focus trap on modals (useFocusTrap)
- ARIA labels on buttons
- Keyboard navigation (arrow keys, Enter, Escape)
- Touch targets >= 44px (mobile-friendly)
- Contrast ratios meet WCAG AA (per memory: Phase 8)

## Page vive Bridge (front)

Le contenu pedagogique (cours, exercices, quiz) vit dans Page vive ; Cursus l'affiche et y renvoie, sans rien en garder. Entree "Page vive" dans la nav (`useNavItems.ts`, masquee en demo).

| Fichier | Role | Notes |
|---------|------|-------|
| `views/PageviveView.vue` | Espace Page vive de la promo (route `/pagevive`) | `<webview>` dans Electron, `<iframe>` en web ; `?partie=<code>` affiche le quiz en cours |
| `components/dashboard/TabPagevive.vue` | Onglet "Page vive" du tableau de bord enseignant (`DashboardTeacher.vue`) | Seances de quiz et dernier point de la semaine, agregats seulement (aucun pseudo) ; calculs dans `utils/pageviveSuivi.ts` |
| `components/dashboard/PromoPageviveLink.vue` | Liaison d'une promo Cursus avec une promo + espace Page vive, sur la carte de promo | Cache si l'enseignant ne gere pas la promo |
| `components/layout/PagevivePartieBanner.vue` | Banniere "Quiz en cours" pour l'etudiant | Jouer ouvre la partie dans `PageviveView` |
| `components/modals/settings/SettingsIntegrations.vue` | Saisie / retrait de la cle de liaison | Via `usePageviveCle` |
| `components/modals/RessourcesModal.vue` | Ressource de devoir de categorie `pagevive` (recherche `/api/pagevive/recherche`) | Lien verifie par `estSurPagevive` |
| `utils/pagevive.ts` | `PAGEVIVE_URL` (env `VITE_PAGEVIVE_URL`, defaut `https://pagevive.fr`), `pagevivePath`, `openPagevive`, `estSurPagevive` | Aussi utilise par `LinkPreviewCard.vue` |
| `src/main/pagevive.ts` | Process principal : origines permises pour le seul `<webview>` (Page vive, + `PAGEVIVE_URL` en dev non empaquete), partition `persist:pagevive` | Toute navigation hors Page vive part dans le navigateur systeme |
