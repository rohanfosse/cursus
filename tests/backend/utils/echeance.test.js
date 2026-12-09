const { formaterEcheance } = require('../../../server/utils/echeance')

describe('formaterEcheance', () => {
  it('lit une deadline locale sans la décaler', () => {
    expect(formaterEcheance('2026-12-16T23:59:00')).toBe('mercredi 16 décembre à 23 h 59')
  })
  it('écrit les heures pleines sans minutes', () => {
    expect(formaterEcheance('2026-12-16T18:00')).toBe('mercredi 16 décembre à 18 h')
  })
  it('accepte une date seule', () => {
    expect(formaterEcheance('2026-12-16')).toBe('mercredi 16 décembre')
  })
  it('convertit une date UTC en heure de Paris', () => {
    expect(formaterEcheance('2026-12-16T22:59:00Z')).toBe('mercredi 16 décembre à 23 h 59')
  })
  it('rend tel quel ce qu\'il ne sait pas lire', () => {
    expect(formaterEcheance('bientôt')).toBe('bientôt')
    expect(formaterEcheance(null)).toBe('')
  })
})
