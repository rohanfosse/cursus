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

// ── Suivi de la promo (C6) ──────────────────────────────────────────────────
//
// Seuls des agregats viennent de Page vive. Les reponses sont recopiees champ
// par champ : un champ en trop (un pseudo, une phrase d'eleve) ne passerait
// pas, meme si Page vive l'envoyait par erreur.

/** Texte court, sinon null. */
const texte = (v, max = 200) => (typeof v === 'string' && v.trim().length > 0 ? v.slice(0, max) : null)
const entier = (v) => (Number.isInteger(v) && v >= 0 ? v : null)
const ratio = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1 ? v : null)

function nuageDe(v, max = 30) {
  return (Array.isArray(v) ? v : [])
    .filter((m) => m && texte(m.mot, 60) && entier(m.nombre) !== null && m.nombre > 0)
    .map((m) => ({ mot: texte(m.mot, 60), nombre: m.nombre }))
    .sort((a, b) => b.nombre - a.nombre)
    .slice(0, max)
}

/** Options et totaux d'une question a crans (meteo, echelle, sondage). */
function totauxDe(options, totaux) {
  if (!Array.isArray(options) || !Array.isArray(totaux) || options.length !== totaux.length) return null
  if (!options.length || options.length > 12) return null
  if (!options.every((o) => texte(o, 80)) || !totaux.every((t) => entier(t) !== null)) return null
  return { options: options.map((o) => texte(o, 80)), totaux: totaux.slice() }
}

function seanceDe(s) {
  const date = dateOuNull(s?.date)
  if (!date) return null
  return {
    date,
    titre: texte(s.titre) ?? 'Quiz',
    quizId: texte(s.quizId, 120),
    participants: entier(s.participants) ?? 0,
    taux: ratio(s.taux),
    xp: entier(s.xp),
    aRevoir: (Array.isArray(s.aRevoir) ? s.aRevoir : [])
      .filter((q) => q && texte(q.enonce, 500))
      .slice(0, 3)
      .map((q) => ({ enonce: texte(q.enonce, 500), taux: ratio(q.taux), fausseFrequente: texte(q.fausseFrequente) })),
  }
}

/**
 * Seances d'une promo Page vive, plus recentes d'abord
 * (GET /promos/:id/seances?limite=).
 */
async function listerSeances(cle, pagevivePromoId, limite = 20) {
  const n = Math.min(100, Math.max(1, Math.trunc(limite) || 20))
  const data = await appeler(cle, `/promos/${encodeURIComponent(pagevivePromoId)}/seances?limite=${n}`)
  if (!data || !Array.isArray(data.seances)) throw new PageviveError('reponse-invalide')
  return data.seances.map(seanceDe).filter(Boolean).slice(0, n)
}

/**
 * Dernier point de la semaine d'un espace (GET /espaces/:nom/point), ou null.
 * Les questions du jour gardent leur resume (nuage ou totaux) ; une question
 * a phrases libres n'a ni l'un ni l'autre et n'est pas reprise.
 */
async function lirePoint(cle, espace) {
  const data = await appeler(cle, `/espaces/${encodeURIComponent(espace)}/point`)
  if (!data || !('point' in data)) throw new PageviveError('reponse-invalide')
  const p = data.point
  if (!p) return null
  const meteo = totauxDe(p.meteo?.crans, p.meteo?.totaux)
  return {
    titre: texte(p.titre) ?? 'Point de la semaine',
    closLe: dateOuNull(p.closLe),
    telephones: entier(p.telephones),
    meteo: meteo ? { crans: meteo.options, totaux: meteo.totaux } : null,
    nuage: nuageDe(p.nuage),
    duJour: (Array.isArray(p.duJour) ? p.duJour : [])
      .map((q) => {
        const question = texte(q?.question, 300)
        if (!question) return null
        const nuage = nuageDe(q.nuage, 15)
        const crans = totauxDe(q.options, q.totaux)
        if (!nuage.length && !crans) return null
        return { question, nuage, ...(crans ? { options: crans.options, totaux: crans.totaux } : {}) }
      })
      .filter(Boolean)
      .slice(0, 5),
  }
}

// ── Recherche de contenus (C7) ──────────────────────────────────────────────
//
// La recherche publique de Page vive (GET /api/content/search?q=), sans cle :
// chapitres, exercices et parcours, pour les rattacher a un devoir. Tout
// Cursus sort d'une seule IP (limite de Page vive : 300 requetes par minute et
// par IP) : les reponses sont gardees une minute.
const TYPES_DE_CONTENU = { CHAPTER: 'chapitre', EXERCISE: 'exercice', MODULE: 'parcours' }
const CACHE_MS = 60_000
const CACHE_MAX = 200
const cacheRecherche = new Map()

/** Chemin relatif de Page vive (pas //hote, pas de schema). */
const estChemin = (v) => typeof v === 'string' && v.length <= 300 && /^\/(?![/\\])[^\s]*$/.test(v)

/**
 * @returns {Promise<{ type: 'chapitre'|'exercice'|'parcours', titre: string, sousTitre: string | null, url: string }[]>}
 */
async function chercherContenus(q) {
  const terme = String(q ?? '').trim().slice(0, 100)
  if (terme.length < 2) return []
  const cle = terme.toLowerCase()
  const garde = cacheRecherche.get(cle)
  if (garde && Date.now() - garde.le < CACHE_MS) return garde.resultats

  let res
  try {
    res = await fetch(`${site()}/api/content/search?q=${encodeURIComponent(terme)}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(DELAI_MS),
      redirect: 'error',
    })
  } catch {
    throw new PageviveError('indisponible')
  }
  if (res.status === 429) throw new PageviveError('trop-de-requetes')
  if (!res.ok) throw new PageviveError('indisponible')
  let data
  try { data = await res.json() } catch { throw new PageviveError('reponse-invalide') }
  if (!data || !Array.isArray(data.results)) throw new PageviveError('reponse-invalide')

  const resultats = data.results
    .filter((r) => r && TYPES_DE_CONTENU[r.type] && texte(r.title) && estChemin(r.href))
    .slice(0, 12)
    .map((r) => ({
      type: TYPES_DE_CONTENU[r.type],
      titre: texte(r.title),
      sousTitre: texte(r.subtitle),
      url: `${site()}${r.href}`,
    }))
  if (cacheRecherche.size >= CACHE_MAX) cacheRecherche.delete(cacheRecherche.keys().next().value)
  cacheRecherche.set(cle, { le: Date.now(), resultats })
  return resultats
}

/** Pour les tests. */
function viderCacheRecherche() { cacheRecherche.clear() }

/** Une adresse est-elle sur Page vive (ressource de categorie « pagevive ») ? */
function estSurPagevive(url) {
  try {
    const u = new URL(url)
    return u.origin === origine() && (u.protocol === 'https:' || u.protocol === 'http:')
  } catch {
    return false
  }
}

module.exports = {
  PageviveError, listerPromos, demanderLaissezPasser, listerParties,
  listerSeances, lirePoint, chercherContenus, viderCacheRecherche, estSurPagevive,
  base, site, origine, FORMAT_CODE,
}
