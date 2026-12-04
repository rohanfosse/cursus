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

function base() {
  const url = (process.env.PAGEVIVE_URL || 'https://pagevive.fr').replace(/\/+$/, '')
  return `${url}/api/cursus/v1`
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

module.exports = { PageviveError, listerPromos, base }
