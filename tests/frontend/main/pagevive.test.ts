/**
 * Panneau Page vive : adresses que le <webview> de l'application peut afficher
 * (src/main/pagevive.ts, utilise par le processus principal).
 */
import { describe, it, expect } from 'vitest'
import {
  originesPagevive, estSurPagevive, estLienWeb, estLienExterne, aUneSessionPagevive, PAGEVIVE_ORIGINE,
} from '../../../src/main/pagevive'

describe('aUneSessionPagevive', () => {
  it('jeton d acces ou de rafraichissement de Page vive : session ouverte', () => {
    expect(aUneSessionPagevive(['access_token'])).toBe(true)
    expect(aUneSessionPagevive(['_umami', 'refresh_token'])).toBe(true)
  })

  it('autres cookies, ou aucun : pas de session', () => {
    expect(aUneSessionPagevive([])).toBe(false)
    expect(aUneSessionPagevive(['_umami', 'preferences'])).toBe(false)
  })
})

describe('originesPagevive', () => {
  it('application empaquetee : Page vive seul, PAGEVIVE_URL ignoree', () => {
    expect(originesPagevive('http://localhost:3100', true)).toEqual([PAGEVIVE_ORIGINE])
  })

  it('developpement : ajoute l origine de PAGEVIVE_URL', () => {
    expect(originesPagevive('http://localhost:3100/chemin', false)).toEqual([PAGEVIVE_ORIGINE, 'http://localhost:3100'])
  })

  it('PAGEVIVE_URL absente, mal formee ou deja Page vive : pas de doublon ni d erreur', () => {
    expect(originesPagevive(undefined, false)).toEqual([PAGEVIVE_ORIGINE])
    expect(originesPagevive('pas une adresse', false)).toEqual([PAGEVIVE_ORIGINE])
    expect(originesPagevive('https://pagevive.fr/', false)).toEqual([PAGEVIVE_ORIGINE])
  })
})

describe('estSurPagevive', () => {
  const origines = [PAGEVIVE_ORIGINE]

  it('accepte les pages de Page vive', () => {
    expect(estSurPagevive('https://pagevive.fr/espace/cpi-a2/entree?integre=1#passe=x', origines)).toBe(true)
    expect(estSurPagevive('https://pagevive.fr/jouer/482913', origines)).toBe(true)
  })

  it('refuse le reste, y compris les sosies', () => {
    expect(estSurPagevive('http://pagevive.fr/espace/x', origines)).toBe(false)
    expect(estSurPagevive('https://pagevive.fr.evil.test/espace/x', origines)).toBe(false)
    expect(estSurPagevive('https://evil.test/?https://pagevive.fr', origines)).toBe(false)
    expect(estSurPagevive('file:///C:/Windows/system32', origines)).toBe(false)
    expect(estSurPagevive('', origines)).toBe(false)
    expect(estSurPagevive(undefined, origines)).toBe(false)
  })
})

describe('estLienWeb', () => {
  it('seuls http et https partent vers le navigateur', () => {
    expect(estLienWeb('https://pagevive.fr/chapitre')).toBe(true)
    expect(estLienWeb('http://exemple.fr')).toBe(true)
    expect(estLienWeb('file:///etc/passwd')).toBe(false)
    expect(estLienWeb('javascript:alert(1)')).toBe(false)
    expect(estLienWeb('cursus://quelque-chose')).toBe(false)
  })
})

describe('estLienExterne (window.open de l interface)', () => {
  it('web et courriel partent vers le systeme', () => {
    expect(estLienExterne('https://visio.exemple.fr/salle')).toBe(true)
    expect(estLienExterne('mailto:ta@exemple.fr')).toBe(true)
    expect(estLienExterne('MAILTO:ta@exemple.fr')).toBe(true)
  })

  it('le reste ne sort pas', () => {
    expect(estLienExterne('file:///C:/Windows/system32/cmd.exe')).toBe(false)
    expect(estLienExterne('javascript:alert(1)')).toBe(false)
    expect(estLienExterne('blob:file:///1234')).toBe(false)
    expect(estLienExterne('about:blank')).toBe(false)
    expect(estLienExterne('smb://serveur/partage')).toBe(false)
  })
})
