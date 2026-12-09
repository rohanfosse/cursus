/**
 * Description d'un devoir sur la carte de l'etudiant (C7) : adresses cliquables.
 */
import { describe, it, expect } from 'vitest'
import { formaterDescription, lierLesAdresses } from '@/utils/descriptionDevoir'
import { estSurPagevive } from '@/utils/pagevive'

const lien = (url: string) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`

describe('lierLesAdresses', () => {
  it('une adresse dans une phrase devient un lien ; la ponctuation finale reste dehors', () => {
    expect(lierLesAdresses('Lire https://pagevive.fr/algo/chapitre/recursivite.'))
      .toBe(`Lire ${lien('https://pagevive.fr/algo/chapitre/recursivite')}.`)
    expect(lierLesAdresses('(voir https://exemple.fr/a), puis http://b.fr !'))
      .toBe(`(voir ${lien('https://exemple.fr/a')}), puis ${lien('http://b.fr')} !`)
  })

  it('les parentheses equilibrees font partie de l adresse', () => {
    expect(lierLesAdresses('https://fr.wikipedia.org/wiki/Pile_(informatique)'))
      .toBe(lien('https://fr.wikipedia.org/wiki/Pile_(informatique)'))
  })

  it('tout est echappe, adresse comprise ; rien d autre ne devient lien', () => {
    expect(lierLesAdresses('<b>x</b> https://a.fr/?q=1&r=<script> javascript:alert(1)'))
      .toBe(`&lt;b&gt;x&lt;/b&gt; ${lien('https://a.fr/?q=1&amp;r=')}&lt;script&gt; javascript:alert(1)`)
    expect(lierLesAdresses('https://a.fr/"onmouseover="x')).toBe(`${lien('https://a.fr/')}&quot;onmouseover=&quot;x`)
  })

  it('un schema seul n est pas une adresse', () => {
    expect(lierLesAdresses('https:// rien')).toBe('https:// rien')
  })
})

describe('formaterDescription', () => {
  it('gras et retours a la ligne, comme avant', () => {
    expect(formaterDescription('**A rendre** vendredi\nsur https://pagevive.fr/x'))
      .toBe(`<strong>A rendre</strong> vendredi<br>sur ${lien('https://pagevive.fr/x')}`)
  })

  it('une adresse en gras ne garde pas les etoiles', () => {
    expect(formaterDescription('**https://pagevive.fr/x**')).toBe(`<strong>${lien('https://pagevive.fr/x')}</strong>`)
  })
})

describe('estSurPagevive', () => {
  it('meme origine que le site seulement', () => {
    expect(estSurPagevive('https://pagevive.fr/algo', 'https://pagevive.fr')).toBe(true)
    expect(estSurPagevive('https://pagevive.fr.ailleurs.example/x', 'https://pagevive.fr')).toBe(false)
    expect(estSurPagevive('http://pagevive.fr/algo', 'https://pagevive.fr')).toBe(false)
    expect(estSurPagevive('javascript:alert(1)', 'https://pagevive.fr')).toBe(false)
    expect(estSurPagevive('', 'https://pagevive.fr')).toBe(false)
    expect(estSurPagevive('http://localhost:3000/x', 'http://localhost:3000')).toBe(true)
  })
})
