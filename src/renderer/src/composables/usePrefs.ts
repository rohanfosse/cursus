// ─── Préférences utilisateur (localStorage) ──────────────────────────────────
import { STORAGE_KEYS } from '@/constants'
import { safeGetJSON, safeSetJSON } from '@/utils/safeStorage'

interface Prefs {
  docsOpenByDefault: boolean
  theme: 'auto' | 'dark' | 'light' | 'sepia' | 'night' | 'marine' | 'cursus'
  fontSize: 'small' | 'default' | 'large'
  density: 'compact' | 'default' | 'cozy'
  msgSpacing: 'compact' | 'normal' | 'aere'
  notifSound: boolean
  notifDesktop: boolean
  enterToSend: boolean
  showTimestamps: boolean
  compactImages: boolean
  rememberMe: boolean
  // Notifications granulaires
  notifMentions: boolean
  notifDms: boolean
  notifDevoirs: boolean
  notifAnnonces: boolean
  // Mode Ne Pas Deranger
  dndEnabled: boolean
  dndStart: string  // "HH:MM" format
  dndEnd: string    // "HH:MM" format
  // Apparence avancee
  animationsEnabled: boolean
  borderRadius: 'sharp' | 'default' | 'round'
  customAccent: string
  highContrast: boolean
  // Link previews (unfurl) — affiche une carte quand un message contient un lien
  unfurlEnabled: boolean
  // Boutons de mise en forme ouverts sous la zone de saisie (sinon : bouton « Aa »)
  composerFormatting: boolean
  // Vue affichee au demarrage (apres restauration de session) :
  //   'last'      : derniere route visitee (default — pattern Discord/Slack)
  //   'dashboard' : toujours le tableau de bord
  //   'messages'  : toujours la liste des messages (legacy v2.254 et avant)
  startView: 'last' | 'dashboard' | 'messages'
  // Flag one-shot pose lors de la migration v2.272 (alignement landing).
  // Avant : 'light' = creme/sepia. Apres : 'light' = clair indigo, 'sepia' = creme.
  // Cf. useSettingsAppearance.ts §migrateThemePref.
  themeMigratedLandingV2: boolean
}

const DEFAULTS: Prefs = {
  docsOpenByDefault: false,
  // v2.356 : clair par defaut. Les prefs sont enregistrees en bloc : un
  // utilisateur qui a deja regle quoi que ce soit garde le theme qu'il voit.
  theme: 'light',
  fontSize: 'default',
  density: 'default',
  msgSpacing: 'normal',
  notifSound: true,
  notifDesktop: true,
  enterToSend: true,
  showTimestamps: true,
  compactImages: false,
  rememberMe: false,
  // Toutes les notifs activees par defaut
  notifMentions: true,
  notifDms: true,
  notifDevoirs: true,
  notifAnnonces: true,
  // DND desactive par defaut
  dndEnabled: false,
  dndStart: '22:00',
  dndEnd: '08:00',
  animationsEnabled: true,
  borderRadius: 'default',
  customAccent: '',
  highContrast: false,
  unfurlEnabled: true,
  composerFormatting: false,
  startView: 'last',
  themeMigratedLandingV2: false,
}

function loadPrefs(): Prefs {
  return { ...DEFAULTS, ...safeGetJSON<Partial<Prefs>>(STORAGE_KEYS.PREFS, {}) }
}

function savePrefs(prefs: Prefs): void {
  safeSetJSON(STORAGE_KEYS.PREFS, prefs)
}

export function usePrefs() {
  function getPref<K extends keyof Prefs>(key: K): Prefs[K] {
    return loadPrefs()[key]
  }

  function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]): void {
    const prefs = loadPrefs()
    prefs[key]  = value
    savePrefs(prefs)
  }

  return { getPref, setPref }
}
