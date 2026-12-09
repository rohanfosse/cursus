/**
 * Modules enrichissement - source unique.
 *
 * Consomme par :
 *   - server/routes/admin/settings.js      (POST /api/admin/modules : allowlist)
 *   - server/routes/admin/settings-read.js (GET  /api/admin/modules : liste + etats)
 *   - server/public/admin/modules/modules-config.js via GET /api/admin/modules/meta
 *
 * Le renderer Electron (src/renderer/src/composables/useModules.ts) garde sa propre
 * liste statique pour rester operationnel offline - a synchroniser manuellement ici.
 */

const MODULE_KEYS = ['kanban', 'frise', 'signatures', 'games']

const MODULE_META = {
  kanban:     { label: 'Kanban projet',        desc: 'Tableau kanban pour la gestion de projet en groupe' },
  frise:      { label: 'Frise chronologique',  desc: 'Vue timeline des événements et jalons' },
  signatures: { label: 'Signature PDF',        desc: 'Demandes de signature électronique de documents' },
  games:      { label: 'Jeux',                 desc: 'Mini-jeux (TypeRace, etc.) avec leaderboard — opt-in' },
}

module.exports = { MODULE_KEYS, MODULE_META }
