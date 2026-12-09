/**
 * Appearance settings composable - theme selection, font size, display density,
 * message display toggles, and CSS variable management.
 * Used by SettingsModal.vue
 */
import { ref, watch } from 'vue'
import { Monitor, Sun, Moon, Waves } from 'lucide-vue-next'
import { usePrefs } from '@/composables/usePrefs'
import { buildAccentTokens } from '@/utils/colorUtils'

export type ThemeId = 'auto' | 'dark' | 'light' | 'sepia' | 'night' | 'marine' | 'cursus'

import { Laptop, Coffee } from 'lucide-vue-next'

export const THEMES: { id: ThemeId; label: string; icon: typeof Moon; colors: string[]; accent: string }[] = [
  { id: 'auto',   label: 'Auto',    icon: Laptop,   colors: ['#171A1F', '#F6F7F9', '#1F232A'], accent: '#1D5FD1' },
  { id: 'night',  label: 'Nuit',    icon: Moon,     colors: ['#0D1117', '#161B22', '#1C2128'], accent: '#4C8BF0' },
  { id: 'dark',   label: 'Sombre',  icon: Monitor,  colors: ['#0E1013', '#13161A', '#171A1F'], accent: '#4C8BF0' },
  { id: 'light',  label: 'Clair',   icon: Sun,      colors: ['#F6F7F9', '#FFFFFF', '#E3E6EB'], accent: '#1D5FD1' },
  { id: 'sepia',  label: 'S\u00e9pia',   icon: Coffee,   colors: ['#f0ebe3', '#f5f0e8', '#faf8f4'], accent: '#c27c2c' },
  { id: 'marine', label: 'Marine',  icon: Waves,    colors: ['#0e1829', '#132036', '#192840'], accent: '#5B9BD5' },
]

// 'cursus' n'est plus expose comme choix (alias legacy de 'light').
// On migre la pref a la lecture pour les utilisateurs qui l'avaient.

/** Resolve 'auto' theme to actual theme based on system preference.
 *  v2.290 — bascule vers 'night' (palette GitHub-like) au lieu de 'dark'
 *  comme dark par defaut. */
function resolveTheme(theme: ThemeId): string {
  if (theme !== 'auto') return theme
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'night'
}

function applyTheme(theme: ThemeId) {
  const resolved = resolveTheme(theme)
  document.body.classList.add('theme-transitioning')
  document.body.classList.remove('light', 'sepia', 'night', 'marine', 'cursus')
  if (resolved !== 'dark') document.body.classList.add(resolved)
  setTimeout(() => document.body.classList.remove('theme-transitioning'), 350)
  // Mirror cote main : configure BrowserWindow.backgroundColor au prochain
  // boot (evite les "taches sombres" pendant le splash en theme clair).
  // window.api.setTheme est expose par le preload (electron uniquement) ;
  // en web le shim renvoie undefined (pas une Promise), d'ou la garde
  // typeof.catch — sans elle, .catch() sur undefined throw et crashe le
  // setup() de SettingsModal qui retombe via ErrorBoundary.
  const themeResult = window.api?.setTheme?.(resolved) as Promise<unknown> | undefined
  if (themeResult && typeof themeResult.catch === 'function') {
    themeResult.catch(() => { /* no-op en mode web */ })
  }
}

// Listen for system theme changes (for 'auto' mode)
let _systemThemeListener: ((e: MediaQueryListEvent) => void) | null = null
function setupSystemThemeListener(currentThemeRef: { value: ThemeId }) {
  if (_systemThemeListener) return
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  _systemThemeListener = () => {
    if (currentThemeRef.value === 'auto') applyTheme('auto')
  }
  mq.addEventListener('change', _systemThemeListener)
}

/**
 * Migration one-shot v2.272 (alignement landing).
 *   - 'cursus' (ancien clair indigo) -> 'light'
 * Pose le flag `themeMigratedLandingV2` pour eviter une re-migration.
 *
 * v2.356 : la conversion 'light' -> 'sepia' (ancien clair creme) est
 * retiree. 'light' etant devenu le defaut, elle basculait en sepia tout
 * nouvel utilisateur a sa premiere ouverture des reglages.
 * Retourne le theme apres migration.
 */
function migrateThemePref(
  getPref: ReturnType<typeof usePrefs>['getPref'],
  setPref: ReturnType<typeof usePrefs>['setPref'],
): ThemeId {
  const alreadyMigrated = getPref('themeMigratedLandingV2')
  // v2.356 : le defaut est le theme clair (direction « Clair studieux »).
  // Un theme deja enregistre est conserve tel quel.
  const stored = (getPref('theme') ?? 'light') as ThemeId
  if (alreadyMigrated) return stored

  const migrated: ThemeId = stored === 'cursus' ? 'light' : stored

  if (migrated !== stored) setPref('theme', migrated)
  setPref('themeMigratedLandingV2', true)
  return migrated
}

/** Variables dérivées de l'accent, posées en style inline sur body. */
const ACCENT_VARS = [
  '--accent', '--accent-rgb', '--accent-hover', '--accent-dark', '--accent-light', '--accent-subtle',
  '--cta', '--cta-rgb', '--cta-hover', '--cta-dark', '--cta-subtle',
] as const

/**
 * Applique l'accent custom : recalcule TOUTES les vars derivees a
 * partir du hex fourni. Sans ca (bug v2.285) seuls --accent / --light
 * / --subtle etaient mis a jour, laissant tous les rgba(var(--accent-rgb))
 * sur la valeur du theme — les hovers/borders/focus n'etaient pas
 * customises.
 *
 * Les variables --cta suivent : « un seul bleu pour agir », le CTA vaut
 * l'accent dans tous les themes (base.css). Sans elles, Envoyer, Creer et
 * Enregistrer gardaient le bleu du theme malgre l'accent choisi.
 *
 * Exportee pour App.vue, qui l'applique au demarrage : la modale Reglages
 * n'est montee qu'une fois connecte, l'accent n'etait donc pas applique
 * avant (ecran de connexion, premier rendu).
 */
export function applyCustomAccent(hex: string): void {
  // Sur body et non sur html : les themes clair, sepia et marine
  // redefinissent --accent et --cta sur body, ce qui masquait l'accent choisi.
  const root = document.body
  if (!hex) {
    for (const v of ACCENT_VARS) root.style.removeProperty(v)
    return
  }
  const tokens = buildAccentTokens(hex)
  if (!tokens) return
  const subtle = `rgba(${tokens.rgb}, .14)`
  const values: Record<(typeof ACCENT_VARS)[number], string> = {
    '--accent': tokens.hex,
    '--accent-rgb': tokens.rgb,
    '--accent-hover': tokens.hover,
    '--accent-dark': tokens.dark,
    '--accent-light': tokens.hover,
    '--accent-subtle': subtle,
    '--cta': tokens.hex,
    '--cta-rgb': tokens.rgb,
    '--cta-hover': tokens.hover,
    '--cta-dark': tokens.dark,
    '--cta-subtle': subtle,
  }
  for (const v of ACCENT_VARS) root.style.setProperty(v, values[v])
}

export function useSettingsAppearance() {
  const { getPref, setPref } = usePrefs()

  const initialTheme = migrateThemePref(getPref, setPref)
  const currentTheme   = ref<ThemeId>(initialTheme)
  const fontSize       = ref<string>(getPref('fontSize') ?? 'default')
  const density        = ref<string>(getPref('density') ?? 'default')
  const msgSpacing     = ref<string>(getPref('msgSpacing') ?? 'normal')
  const showTimestamps    = ref(getPref('showTimestamps') ?? true)
  const compactImages     = ref(getPref('compactImages') ?? false)
  const animationsEnabled = ref(getPref('animationsEnabled') ?? true)
  const borderRadius      = ref<string>(getPref('borderRadius') ?? 'default')
  const customAccent      = ref<string>(getPref('customAccent') ?? '')
  const highContrast      = ref(getPref('highContrast') ?? false)

  watch(fontSize, (v) => {
    setPref('fontSize', v as 'small' | 'default' | 'large')
    const sizes: Record<string, string> = { small: '13px', default: '14px', large: '16px' }
    document.documentElement.style.setProperty('--font-size-base', sizes[v])
  })

  watch(density, (v) => {
    setPref('density', v as 'compact' | 'default' | 'cozy')
    const spacings: Record<string, string> = { compact: '4px', default: '8px', cozy: '14px' }
    document.documentElement.style.setProperty('--density-padding', spacings[v])
  })

  watch(msgSpacing, (v) => {
    setPref('msgSpacing', v as 'compact' | 'normal' | 'aere')
    const spacings: Record<string, string> = { compact: '2px', normal: '6px', aere: '12px' }
    document.documentElement.style.setProperty('--msg-spacing', spacings[v])
  })

  watch(showTimestamps, (v) => setPref('showTimestamps', v))
  watch(compactImages,  (v) => setPref('compactImages', v))

  watch(animationsEnabled, (v) => {
    setPref('animationsEnabled', v)
    if (!v) document.documentElement.classList.add('no-animations')
    else document.documentElement.classList.remove('no-animations')
  })

  watch(borderRadius, (v) => {
    setPref('borderRadius', v as 'sharp' | 'default' | 'round')
    const radii: Record<string, string> = { sharp: '4px', default: '8px', round: '14px' }
    document.documentElement.style.setProperty('--radius', radii[v])
    document.documentElement.style.setProperty('--radius-sm', v === 'sharp' ? '2px' : v === 'round' ? '10px' : '6px')
  })

  watch(customAccent, (v) => {
    setPref('customAccent', v)
    applyCustomAccent(v)
  })

  watch(highContrast, (v) => {
    setPref('highContrast', v)
    if (v) document.documentElement.classList.add('high-contrast')
    else document.documentElement.classList.remove('high-contrast')
  })

  function setTheme(theme: ThemeId) {
    currentTheme.value = theme
    setPref('theme', theme)
    applyTheme(theme)
  }

  // Init: apply theme + listen for system changes + apply appearance prefs
  applyTheme(currentTheme.value as ThemeId)
  setupSystemThemeListener(currentTheme as { value: ThemeId })
  // Apply initial border radius
  const initRadii: Record<string, string> = { sharp: '4px', default: '8px', round: '14px' }
  document.documentElement.style.setProperty('--radius', initRadii[borderRadius.value] ?? '8px')
  // Apply initial animations pref
  if (!animationsEnabled.value) document.documentElement.classList.add('no-animations')
  // Apply initial custom accent (toutes les vars derivees, cf. fix v2.286)
  if (customAccent.value) applyCustomAccent(customAccent.value)
  // Apply initial high contrast
  if (highContrast.value) document.documentElement.classList.add('high-contrast')

  /** Re-sync refs from stored prefs (called when modal opens). */
  function resetAppearance() {
    currentTheme.value = migrateThemePref(getPref, setPref)
  }

  function resetAllAppearance() {
    setTheme('light')
    fontSize.value = 'default'
    density.value = 'default'
    msgSpacing.value = 'normal'
    showTimestamps.value = true
    compactImages.value = false
    animationsEnabled.value = true
    borderRadius.value = 'default'
    customAccent.value = ''
    highContrast.value = false
  }

  return {
    currentTheme,
    fontSize,
    density,
    msgSpacing,
    showTimestamps,
    compactImages,
    animationsEnabled,
    borderRadius,
    customAccent,
    highContrast,
    THEMES,
    setTheme,
    resetAppearance,
    resetAllAppearance,
  }
}
