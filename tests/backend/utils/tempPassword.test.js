import { describe, it, expect } from 'vitest'
const { generateTempPassword } = require('../../../server/utils/tempPassword')

describe('generateTempPassword', () => {
  it('produit 12 caracteres avec majuscule, minuscule, chiffre et special', () => {
    for (let n = 0; n < 500; n++) {
      const pwd = generateTempPassword()
      expect(pwd).toHaveLength(12)
      expect(pwd).toMatch(/[A-Z]/)
      expect(pwd).toMatch(/[a-z]/)
      expect(pwd).toMatch(/[0-9]/)
      expect(pwd).toMatch(/[^A-Za-z0-9]/)
    }
  })

  it('evite les caracteres ambigus (0, 1, I, O, i, l, o)', () => {
    const tous = Array.from({ length: 300 }, () => generateTempPassword()).join('')
    expect(tous).not.toMatch(/[01IOilo]/)
  })

  it('ne se repete pas', () => {
    const lot = new Set(Array.from({ length: 1000 }, () => generateTempPassword()))
    expect(lot.size).toBe(1000)
  })

  it('respecte une longueur demandee', () => {
    expect(generateTempPassword(20)).toHaveLength(20)
  })
})
