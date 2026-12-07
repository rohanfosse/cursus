// ─── Quiz en cours dans Page vive (etape C5 du pont) ────────────────────────
//
// Toutes les 15 secondes, une requete GET /parties par cle d'enseignant qui
// relie au moins une promo (contrat du brief : lecture en memoire cote Page
// vive, 120 requetes par minute et par cle). Une partie lancee pour une promo
// Page vive vaut pour chaque promo Cursus reliee a celle-ci par la meme cle.
//
// Quand la partie d'une promo change (elle commence, finit, ou une autre la
// remplace), `pagevive:partie` part dans la salle socket de la promo :
// { promoId, partie: { code, titre, depuis } | null }. L'etat courant reste en
// memoire pour ceux qui se connectent ensuite (GET /api/pagevive/partie).
const model = require('../db/models/pagevive')
const { listerParties } = require('./pagevive')
const log = require('../utils/logger')

const INTERVALLE_MS = 15_000

/** promoId Cursus -> { code, titre, depuis } */
let etat = new Map()
let enCours = false

const pareil = (a, b) => !!a && !!b && a.code === b.code && a.titre === b.titre

/** La plus recente, si Page vive en rend plusieurs pour une promo. */
function plusRecente(parties) {
  return parties.reduce((a, b) => ((b.depuis ?? '') > (a.depuis ?? '') ? b : a))
}

/**
 * Un passage : interroge Page vive, met l'etat a jour, previent les promos
 * dont la partie a change. Rend l'etat (pour les tests).
 * @param {import('socket.io').Server | null} io
 */
async function interroger(io) {
  if (enCours) return etat
  enCours = true
  try {
    const parCle = new Map()
    for (const l of model.getToutesLesLiaisons()) {
      if (!parCle.has(l.enseignantId)) parCle.set(l.enseignantId, [])
      parCle.get(l.enseignantId).push(l)
    }

    const suivant = new Map()
    await Promise.all([...parCle].map(async ([enseignantId, liaisons]) => {
      const cle = model.getCle(enseignantId)
      if (!cle) return
      try {
        const parties = await listerParties(cle)
        for (const l of liaisons) {
          const siennes = parties.filter((p) => p.promoId === l.pagevivePromoId)
          if (siennes.length) {
            const p = plusRecente(siennes)
            suivant.set(l.promoId, { code: p.code, titre: p.titre, depuis: p.depuis })
          }
        }
      } catch (err) {
        // Cle refusee : plus de banniere pour ces promos. Panne passagere :
        // l'etat precedent reste, plutot qu'une banniere qui clignote.
        if (err.code === 'cle-invalide') return
        log.warn('pagevive_parties_echec', { enseignantId, code: err.code })
        for (const l of liaisons) if (etat.has(l.promoId)) suivant.set(l.promoId, etat.get(l.promoId))
      }
    }))

    const changements = []
    for (const [promoId, partie] of suivant) {
      if (!pareil(etat.get(promoId), partie)) changements.push([promoId, partie])
    }
    for (const promoId of etat.keys()) {
      if (!suivant.has(promoId)) changements.push([promoId, null])
    }
    etat = suivant
    for (const [promoId, partie] of changements) {
      io?.to(`promo:${promoId}`).emit('pagevive:partie', { promoId, partie })
    }
    return etat
  } catch (err) {
    log.warn('pagevive_parties_erreur', { error: err.message })
    return etat
  } finally {
    enCours = false
  }
}

/** Partie en cours d'une promo Cursus, ou null. */
function partieDe(promoId) {
  return etat.get(promoId) ?? null
}

/** Demarre l'interrogation (rien en test : les tests appellent interroger()). */
function demarrer(io) {
  if (process.env.NODE_ENV === 'test') return null
  const timer = setInterval(() => { void interroger(io) }, INTERVALLE_MS)
  timer.unref?.()
  return timer
}

/** Pour les tests. */
function vider() {
  etat = new Map()
  enCours = false
}

module.exports = { interroger, partieDe, demarrer, vider, INTERVALLE_MS }
