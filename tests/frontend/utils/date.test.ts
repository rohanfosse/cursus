import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { deadlineClass, deadlineLabel, formatDateSeparator, relativeTime, isoForDatetimeLocal, capitalizeFirst, localIsoDate, localDateKey } from '@/utils/date'

describe('deadlineClass', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-19T12:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('returns deadline-passed for past dates', () => {
    expect(deadlineClass('2026-03-18T00:00:00Z')).toBe('deadline-passed')
  })

  it('returns deadline-critical for < 24h', () => {
    expect(deadlineClass('2026-03-20T06:00:00Z')).toBe('deadline-critical')
  })

  it('returns deadline-soon for < 3 days', () => {
    expect(deadlineClass('2026-03-21T18:00:00Z')).toBe('deadline-soon')
  })

  it('returns deadline-warning for < 7 days', () => {
    expect(deadlineClass('2026-03-24T12:00:00Z')).toBe('deadline-warning')
  })

  it('returns deadline-ok for > 7 days', () => {
    expect(deadlineClass('2026-04-01T00:00:00Z')).toBe('deadline-ok')
  })

  it('boundary: exactly 24h is deadline-soon (not critical)', () => {
    // 24h after = 2026-03-20T12:00:00Z
    expect(deadlineClass('2026-03-20T12:00:01Z')).toBe('deadline-soon')
  })
})

describe('deadlineLabel', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-19T12:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('shows neutral formatted date for past dates (no "Retard" wording, anti-anxiogene)', () => {
    const label = deadlineLabel('2026-03-18T12:00:00Z')
    expect(label).not.toContain('Retard')
    expect(label).toMatch(/^Le \d+ \S+/) // "Le 18 mars" (mois abrege fr)
  })

  it('shows "Moins d\'1h" for < 1 hour', () => {
    expect(deadlineLabel('2026-03-19T12:30:00Z')).toBe("Moins d'1 h !")
  })

  it('shows hours for < 24h', () => {
    const label = deadlineLabel('2026-03-20T06:00:00Z')
    expect(label).toMatch(/Dans \d+ h/)
  })

  it('shows "Demain" for ~1 day ahead', () => {
    // 30h ahead = within the 24-48h range, ceil(30/24)=2 → "Dans 2 jours"
    // Actually: the function returns "Demain" when ceil(h/24) === 1
    // 18h ahead → ceil(18/24) = 1 → but 18h < 24h so it shows "Dans Xh"
    // Need >24h: 2026-03-20T13:00:00Z = 25h → ceil(25/24) = 2 → "Dans 2 jours"
    // The function shows "Demain" when d === 1, i.e., ceil(h/24) = 1
    // h must be >= 24 for the day branch. ceil(24.001/24)=2. So "Demain" is unreachable?
    // Looking at code: h < 24 → hours. Then d = ceil(h/24). For d=1, h must be exactly 24.
    // ceil(24/24) = 1 → "Demain". But h < 24 catches everything under 24.
    // So we need exactly 24h or a hair over: deadlineLabel at exactly 24h.
    expect(deadlineLabel('2026-03-20T12:00:00Z')).toBe('Demain')
  })

  it('shows days for <= 7 days', () => {
    const label = deadlineLabel('2026-03-24T12:00:00Z')
    expect(label).toMatch(/Dans \d+ jours/)
  })

  it('shows weeks for <= 30 days', () => {
    const label = deadlineLabel('2026-04-05T12:00:00Z')
    expect(label).toMatch(/Dans \d+ sem\./)
  })

  it('shows months for > 30 days', () => {
    const label = deadlineLabel('2026-06-01T12:00:00Z')
    expect(label).toMatch(/Dans \d+ mois/)
  })
})

describe('formatDateSeparator', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-19T12:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('returns "Aujourd\'hui" for today', () => {
    expect(formatDateSeparator('2026-03-19T08:00:00Z')).toBe("Aujourd'hui")
  })

  it('returns "Hier" for yesterday', () => {
    expect(formatDateSeparator('2026-03-18T15:00:00Z')).toBe('Hier')
  })

  it('returns full date for older dates', () => {
    const result = formatDateSeparator('2026-03-10T12:00:00Z')
    // Should contain day name, day number, month, year in French
    expect(result).toMatch(/\d+/)
  })

  it('capitalise seulement la premiere lettre de la date complete', () => {
    // "Mardi 10 mars 2026" : jour en majuscule initiale, mois en minuscules
    expect(formatDateSeparator('2026-03-10T12:00:00Z')).toBe('Mardi 10 mars 2026')
  })

  it('returns weekday name for < 7 days ago', () => {
    // 3 days ago = 2026-03-16
    const result = formatDateSeparator('2026-03-16T12:00:00Z')
    // Should be a capitalized French weekday
    expect(result).toMatch(/^[A-ZÀ-Ü]/)
  })
})

describe('relativeTime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-19T12:00:00Z'))
  })
  afterEach(() => vi.useRealTimers())

  it('returns "à l\'instant" for just now', () => {
    expect(relativeTime(Date.now())).toBe("à l'instant")
  })

  it('returns minutes for < 1h', () => {
    const tenMinAgo = Date.now() - 10 * 60_000
    expect(relativeTime(tenMinAgo)).toBe('il y a 10 min')
  })

  it('returns hours for < 24h', () => {
    const threeHoursAgo = Date.now() - 3 * 3600_000
    expect(relativeTime(threeHoursAgo)).toBe('il y a 3 h')
  })

  it('returns "Hier" for 1 day ago', () => {
    const oneDayAgo = Date.now() - 24 * 3600_000
    expect(relativeTime(oneDayAgo)).toBe('Hier')
  })

  it('returns days for < 7 days', () => {
    const threeDaysAgo = Date.now() - 3 * 24 * 3600_000
    expect(relativeTime(threeDaysAgo)).toBe('il y a 3 j')
  })

  it('returns weeks for >= 7 days', () => {
    const twoWeeksAgo = Date.now() - 14 * 24 * 3600_000
    expect(relativeTime(twoWeeksAgo)).toBe('il y a 2 sem.')
  })

  it('handles string input', () => {
    expect(relativeTime('2026-03-19T11:55:00Z')).toBe('il y a 5 min')
  })

  it('handles Date input', () => {
    expect(relativeTime(new Date('2026-03-19T11:55:00Z'))).toBe('il y a 5 min')
  })

  it('handles future timestamps (clamps to 0)', () => {
    const future = Date.now() + 60_000
    expect(relativeTime(future)).toBe("à l'instant")
  })
})

describe('isoForDatetimeLocal', () => {
  it('returns a string in YYYY-MM-DDTHH:mm format', () => {
    const result = isoForDatetimeLocal(new Date('2026-03-19T12:00:00Z'))
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  })

  it('returns a 16-char string', () => {
    const result = isoForDatetimeLocal(new Date())
    expect(result.length).toBe(16)
  })
})

describe('capitalizeFirst', () => {
  it('met une majuscule a la premiere lettre uniquement', () => {
    expect(capitalizeFirst('mercredi 9 décembre 2026')).toBe('Mercredi 9 décembre 2026')
    expect(capitalizeFirst('écrire')).toBe('Écrire')
  })

  it('laisse la chaine vide intacte', () => {
    expect(capitalizeFirst('')).toBe('')
  })
})

describe('localIsoDate', () => {
  it('donne la date locale d\'un minuit local, pas la veille en UTC', () => {
    // Minuit local : en France, toISOString() tombe la veille à 23 h UTC.
    const lundi = new Date(2026, 11, 7, 0, 0, 0, 0)
    expect(localIsoDate(lundi)).toBe('2026-12-07')
  })

  it('donne la date locale juste avant minuit', () => {
    expect(localIsoDate(new Date(2026, 11, 7, 23, 59))).toBe('2026-12-07')
  })
})

describe('localDateKey', () => {
  it('traite un horodatage SQLite sans fuseau comme de l\'UTC', () => {
    // 00:30 à Paris le 8 = 23:30 UTC le 7, tel que stocké par datetime('now').
    const local = new Date(2026, 11, 8, 0, 30)
    const sqlite = local.toISOString().slice(0, 19).replace('T', ' ')
    expect(localDateKey(sqlite)).toBe('2026-12-08')
  })

  it('convertit un ISO avec fuseau en jour local', () => {
    const local = new Date(2026, 11, 8, 0, 30)
    expect(localDateKey(local.toISOString())).toBe('2026-12-08')
  })

  it('laisse une date seule inchangée', () => {
    expect(localDateKey('2026-12-08')).toBe('2026-12-08')
  })

  it('retombe sur les 10 premiers caractères si la valeur est illisible', () => {
    expect(localDateKey('2026-12-08 bientôt')).toBe('2026-12-08')
  })
})
