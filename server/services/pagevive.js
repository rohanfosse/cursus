// ─── Client de l'API de lecture de Page vive ─────────────────────────────────
//
// Contrat : .claude/specs/brief-pagevive-p1-p7.md, section « Le contrat
// d'API ». Base `<PAGEVIVE_URL>/api/cursus/v1`, cle de liaison de
// l'enseignant en `Authorization: Bearer`, erreurs `{ erreur: <code> }`.
// Appels de serveur a serveur uniquement : la cle ne passe jamais par le
// navigateur.
const DELAI_MS = 8000

class PageviveError extends Error {
  /**
   * @param {'cle-invalide'|'introuvable'|'trop-de-requetes'|'indisponible'|'reponse-invalide'} code
   */
  constructor(code, message) {
    super(message || code)
    this.name = 'PageviveError'
    this.code = code
  }
}

function site() {
  return (process.env.PAGEVIVE_URL || 'https://pagevive.fr').replace(/\/+$/, '')
}

/**
 * Origine de Page vive (CSP, controle des adresses rendues). Une PAGEVIVE_URL
 * mal formee ne doit pas empecher le serveur de demarrer : les appels
 * echoueront (« Page vive ne repond pas ») et l'origine reste celle par defaut.
 */
function origine() {
  try { return new URL(site()).origin } catch { return 'https://pagevive.fr' }
}

function base() {
  return `${site()}/api/cursus/v1`
}

/** Appel authentifie ; rend le JSON ou leve une PageviveError. */
async function appeler(cle, chemin, { method = 'GET', body } = {}) {
  let res
  try {
    res = await fetch(`${base()}${chemin}`, {
      method,
      headers: {
        Authorization: `Bearer ${cle}`,
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(DELAI_MS),
      redirect: 'error',
    })
  } catch {
    throw new PageviveError('indisponible')
  }
  if (res.status === 401) throw new PageviveError('cle-invalide')
  if (res.status === 404) throw new PageviveError('introuvable')
  if (res.status === 429) throw new PageviveError('trop-de-requetes')
  if (!res.ok) throw new PageviveError('indisponible')
  try {
    return await res.json()
  } catch {
    throw new PageviveError('reponse-invalide')
  }
}

const estTexte = (v) => typeof v === 'string' && v.length > 0 && v.length <= 200

/**
 * Promos et espaces de l'enseignant de la cle (GET /promos). Les entrees mal
 * formees sont ecartees plutot que de faire echouer toute la liste.
 * @returns {Promise<{ id: string, nom: string, archivee: boolean, espaces: { nom: string, titre: string }[] }[]>}
 */
async function listerPromos(cle) {
  const data = await appeler(cle, '/promos')
  if (!data || !Array.isArray(data.promos)) throw new PageviveError('reponse-invalide')
  return data.promos
    .filter((p) => p && estTexte(p.id) && estTexte(p.nom))
    .map((p) => ({
      id: p.id,
      nom: p.nom,
      archivee: p.archivee === true,
      espaces: (Array.isArray(p.espaces) ? p.espaces : [])
        .filter((e) => e && estTexte(e.nom))
        .map((e) => ({ nom: e.nom, titre: estTexte(e.titre) ? e.titre : e.nom })),
    }))
}

/**
 * Laissez-passer pour un espace (POST /espaces/:nom/laissez-passer) : adresse a
 * usage unique, valable 2 minutes, qui ouvre l'espace sans dire qui l'ouvre.
 * Rien sur l'utilisateur n'est envoye. L'adresse doit etre sur Page vive :
 * c'est elle que le panneau de Cursus affichera.
 * @returns {Promise<{ url: string, expireLe: string | null }>}
 */
async function demanderLaissezPasser(cle, espace) {
  const data = await appeler(cle, `/espaces/${encodeURIComponent(espace)}/laissez-passer`, { method: 'POST', body: {} })
  let url
  try { url = new URL(data?.url) } catch { throw new PageviveError('reponse-invalide') }
  if (url.origin !== origine()) throw new PageviveError('reponse-invalide')
  return { url: url.href, expireLe: typeof data.expireLe === 'string' ? data.expireLe : null }
}

// Code d'une partie : il entre dans le chemin /jouer/<code> du panneau.
const FORMAT_CODE = /^[A-Za-z0-9]{4,12}$/

/** Date ISO lisible, sinon null (une date mal formee ne doit rien casser). */
function dateOuNull(v) {
  return typeof v === 'string' && v.length <= 40 && !Number.isNaN(Date.parse(v)) ? v : null
}

/**
 * Parties en cours des promos de la cle (GET /parties), pour la banniere
 * « Quiz en cours » (C5). Seules celles liees a une promo Page vive y sont.
 * @returns {Promise<{ promoId: string, code: string, titre: string, depuis: string | null }[]>}
 */
async function listerParties(cle) {
  const data = await appeler(cle, '/parties')
  if (!data || !Array.isArray(data.parties)) throw new PageviveError('reponse-invalide')
  return data.parties
    .filter((p) => p && estTexte(p.promoId) && typeof p.code === 'string' && FORMAT_CODE.test(p.code))
    .map((p) => ({
      promoId: p.promoId,
      code: p.code,
      titre: estTexte(p.titre) ? p.titre : 'Quiz',
      depuis: dateOuNull(p.depuis),
    }))
}

module.exports = {
  PageviveError, listerPromos, demanderLaissezPasser, listerParties,
  base, site, origine, FORMAT_CODE,
}
