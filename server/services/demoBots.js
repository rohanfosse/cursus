/**
 * Bots scriptes du mode demo (jalon V5 — bots intelligents).
 *
 * Worker leger qui scanne periodiquement les sessions demo actives et,
 * pour chaque session, declenche plusieurs actions probabilistes pour
 * creer l'illusion d'une "promo vivante" et reactive au visiteur.
 *
 * V5 ameliorations :
 *   - Tier 1 : reactivite au visiteur (replies @mention, reactions
 *     ciblees sur ses posts dans les 60s)
 *   - Tier 2 : personnalites stables par bot (pragmatique / curieuse /
 *     serviable / organisee / senior / discret)
 *   - Tier 3 : variance de longueur (court / moyen / long), awareness
 *     time-of-day (matin / journee / soir)
 *   - Tier 4 : edits realistes (vrais corrections, pas juste un suffixe),
 *     reactions threadees avec quote, bursts (rafale de messages)
 *
 * En NODE_ENV=test, le worker n'est PAS demarre automatiquement (laisse
 * les tests piloter manuellement via runOnce()).
 */
const { getDemoDb } = require('../db/demo-connection')
const grammar = require('./demoGrammar')
const algo    = require('./demoBotsAlgo')

// Tick rapide : 30s donne une "sensation de reel" sans spammer. Sur une
// session demo de 5 min un visiteur recupere ~10 ticks, soit en moyenne
// 5-7 messages bots + autant de reactions (cf. PROB ci-dessous).
const TICK_INTERVAL_MS = 30_000

// 40% des messages spontanes utilisent la grammaire CFG (combinatoire
// elargie : ~150 lemmes x 30 templates = milliers de phrases possibles).
// Les 60% restants pikent dans le pool persona pour garder la coherence
// de caractere (Lucas pragmatique, Sara curieuse, etc.).
const GRAMMAR_RATIO = 0.40

// Probabilites de chaque action par tick (independantes). Calibrees pour
// ressentir comme une promo active sans spammer. Bumpees v2.270 :
// post/react plus frequents pour donner du grain au visiteur sans qu'il
// ait besoin d'attendre 2 minutes pour voir bouger un canal.
const PROB = {
  replyToVisitor:  0.80, // SI le visiteur a poste recemment, 80% de reponse
  reactToVisitor:  0.65, // SI le visiteur a poste recemment, 65% de reaction
  replyToBot:      0.30, // bot repond a un autre bot (cree des "conversations")
  post:            0.45, // post spontane (pas en reponse)
  reactToRecent:   0.40, // reaction sur message recent (pas du visiteur)
  cascadeReact:    0.45, // +1 reaction sur un message deja reagi (effet "+1")
  editOwn:         0.08, // edit d'un message recent du bot
  burst:           0.15, // x2 actions de plus ce tick (rafale)
}

// Pool d'emojis. 10 emojis neutres et universellement compris.
const REACT_EMOJIS = ['👍', '❤️', '🎉', '😂', '🤔', '🔥', '💡', '🙏', '✅', '👀']

// Reaction a un trigger contextuel (ex: si message contient "merci" -> ❤️).
// Utilise pour reagir intelligemment plutot qu'aleatoirement aux messages
// du visiteur.
function pickEmojiForContent(content) {
  const c = (content || '').toLowerCase()
  if (/merci|thanks|cimer/.test(c))               return '🙏'
  if (/bug|broken|cassed?|plante|crash/.test(c))  return '🔥' // ironique
  if (/```|<code>|=>|function|=== /.test(c))      return '🔥'
  if (/g[eé]nial|top|super|cool|nickel/.test(c))     return '🎉'
  if (/mdr|lol|haha|ptdr/.test(c))                return '😂'
  if (/^https?:\/\//m.test(c))                    return '💡'
  if (/^\?/.test(c) || /\?$/.test(c.trim()))      return '🤔'
  // Default : 50/50 entre 👍 et ❤️
  return Math.random() < 0.5 ? '👍' : '❤️'
}

// ────────────────────────────────────────────────────────────────────
//  Personnalites des bots
//
//  Chaque bot a un caractere stable et un pool de phrases qui colle
//  a ce caractere. Le visiteur voit toujours Lucas comme le pragmatique,
//  Sara comme la curieuse, etc. Ca rend la conversation lisible —
//  on reconnait qui parle.
// ────────────────────────────────────────────────────────────────────
const PERSONAS = {
  'Lucas Bernard': {
    style: 'pragmatique',
    favChannels: ['developpement-web', 'projets'],
    short: ['ok', 'noted', 'top', 'ça marche', 'go', 'merci'],
    medium: [
      'J\'ai update la branche main, pensez à faire un pull.',
      'Tests CI passent, je deploy la preview.',
      'Le bug du form validé au 1er render est fixé.',
      'PR prêtes pour review, ça presse pas.',
      'Push fait, attendez 30s pour le deploy.',
    ],
    long: [
      'J\'ai refactoré le module auth ce matin :\n```js\nconst session = await verify(token)\nreturn session?.user ?? null\n```\nC\'est plus lisible et évite la double-promise. Review bienvenue.',
    ],
    questions: [
      'Quelqu\'un d\'autre a le bug du loader infini sur Safari ?',
      'On part sur fetch ou axios pour ce projet ?',
    ],
  },
  'Sara Bouhassoun': {
    style: 'curieuse',
    favChannels: ['algorithmique', 'developpement-web'],
    short: ['ah ok', 'génial', 'jamais entendu', 'wow', 'curieuse'],
    medium: [
      'Je viens de tester, ça marche super bien.',
      'Je vais relire la doc, je suis pas sûre d\'avoir compris.',
      'Du coup la rotation double c\'est juste 2 simples à la suite ?',
    ],
    long: [],
    questions: [
      'Quelqu\'un a compris la rotation double ? Je bloque sur le cas gauche-droite.',
      'Pourquoi argon2 plutôt que bcrypt ? Les deux sont pas sûrs ?',
      'C\'est quoi la différence entre BFS et DFS déjà ?',
      'Vous prenez quoi comme éditeur ? VS Code suffit ou y a mieux ?',
    ],
  },
  'Mehdi Chaouki': {
    style: 'serviable',
    favChannels: ['projets', 'algorithmique'],
    short: ['je share', 'voilà', 'check ça', 'utile ?'],
    medium: [
      'Mon schéma rotations AVL : github.com/mehdi-c/avl-cheatsheet — fork si besoin.',
      'J\'ai trouvé un visualiseur sympa pour les arbres : usfca.edu/galles.',
      'Pour les tests, regarde Vitest, c\'est plus rapide que Jest.',
    ],
    long: [
      'Petit tip pour ceux qui galèrent avec npm install :\n```bash\nrm -rf node_modules package-lock.json\nnpm install\n```\nRésolu 80% des cas chez moi.',
    ],
    questions: [],
  },
  'Alice Martin': {
    style: 'organisee',
    favChannels: ['general', 'projets'],
    short: ['ok pour moi', 'noté', 'ajouté au kanban'],
    medium: [
      'On se voit dans la salle B204 à 14h pour la review.',
      'Réunion d\'équipe demain 10h, validez le créneau svp.',
      'Le Kanban est à jour, j\'ai bougé les cartes en "En cours".',
      'La maquette Figma est prête, je share ce soir.',
    ],
    long: [],
    questions: [
      'On garde Trello ou on switch sur le Kanban Cursus ?',
    ],
  },
  'Jean Durand': {
    style: 'senior',
    favChannels: ['algorithmique', 'developpement-web'],
    short: ['exactement', 'bon point', 'piège classique'],
    medium: [
      'L\'invariant AVL garantit une profondeur en O(log n) — voilà pourquoi l\'insertion reste log.',
      'Pense à ajouter `npm audit` au workflow, ça break si une dep critique est détectée.',
      'CORS, c\'est l\'origine exacte qui doit matcher côté serveur. Pas `*` avec credentials.',
    ],
    long: [
      'Pour le `balanceFactor` :\n```python\ndef balance(node):\n    return height(node.left) - height(node.right)\n```\nSi > 1 et fils gauche < 0, rotation gauche-droite. Sinon, simple droite.',
    ],
    questions: [],
  },
  'Hugo Petit': {
    style: 'discret',
    favChannels: ['general', 'algorithmique'],
    short: ['ok', 'merci', 'noté', 'compris', 'oki', '+1'],
    medium: [
      'Je vais y réfléchir.',
      'Je note pour vendredi.',
      'Je teste ce soir.',
    ],
    long: [],
    questions: [],
  },
  'Lea Rousseau': {
    style: 'organisee',
    favChannels: ['general', 'projets'],
    short: ['ok', 'reçu', 'à demain'],
    medium: [
      'Petit rappel : le formulaire d\'évaluation est ouvert jusqu\'à vendredi.',
      'Je reste 5 min après le cours pour les questions.',
    ],
    long: [],
    questions: [],
  },
}

// Replies au visiteur : matcher (regex) -> reply template. Utilise quand
// le visiteur a poste un message recemment (les bots "lui repondent").
// Le {NAME} est interpole avec le prenom du visiteur, {Q} avec sa question.
const VISITOR_REPLIES = [
  // Salutations
  { match: /^(salut|hello|coucou|hi|yo|bonjour)/i,
    replies: ['Salut {NAME} !', 'Hello {NAME}, ça va ?', '@{NAME} bonjour'] },
  // Remerciements
  { match: /\b(merci|thanks|cimer)\b/i,
    replies: ['De rien {NAME} !', '@{NAME} avec plaisir', 'Pas de souci'] },
  // Questions sur le code
  { match: /(comment|pourquoi|c'est quoi|quoi)\s+.*(\?|$)/i,
    replies: [
      '@{NAME} bonne question, j\'allais demander la même chose',
      'Je crois qu\'il y a la doc sur Page vive, regarde le chap 2',
      'Hmm pas sûr, mais regarde dans Documents > Cours',
      '@{NAME} je crois c\'est expliqué dans le cours d\'hier',
    ] },
  // Help / blocked
  { match: /\b(aide|help|bloque|galere|comprend pas|comprends pas)\b/i,
    replies: [
      '@{NAME} je peux t\'aider, raconte ?',
      'Tu peux poster un screen ?',
      'On en parle après le cours si tu veux',
    ] },
  // Code / techie
  { match: /```|`[^`]+`|=>|=== |function|const \w+ =/i,
    replies: [
      '@{NAME} ah c\'est propre ça',
      'Tu peux pousser sur le repo qu\'on regarde ?',
      'Marche chez moi, weird',
    ] },
  // Question generale (finit par ?)
  { match: /\?\s*$/,
    replies: [
      '@{NAME} laisse-moi 5 min je regarde',
      'Bonne question, qui sait ?',
      'Hmm je crois que oui mais à vérifier',
      '@{NAME} je dirais oui, mais Jean confirmera',
    ] },
  // Default / catch-all
  { match: /.*/,
    replies: [
      '@{NAME} ok',
      '@{NAME} +1',
      '@{NAME} carrément',
      '@{NAME} bien vu',
      'Vu',
      '+1',
    ] },
]

// Variations d'edition : vraies corrections sur le texte plutot qu'un
// suffixe colle. Pioche un pattern qui matche le contenu original.
const EDIT_PATTERNS = [
  // Typos courantes
  { from: /\bvraimt\b/gi,    to: 'vraiment' },
  { from: /\btres\b(?! [a-z])/gi, to: 'tres' },
  { from: /\bdu cou\b/gi,    to: 'du coup' },
  { from: /\bptetre\b/gi,    to: 'peut-être' },
  // Espace insecable FR avant ponctuation forte
  { from: / ?\?$/,           to: ' ?' },
  { from: / ?!$/,            to: ' !' },
  { from: / ?:(\s|$)/,       to: ' :$1' },
  // Extension : remplace point final par ", ..."
  { from: /\.$/,             to: ', du coup je teste.' },
  { from: /\.$/,             to: ' (à confirmer).' },
  // Ajout d'un emoji discret
  { from: /(\bok\b)$/i,      to: 'ok 👍' },
]

let tickIv = null

// ────────────────────────────────────────────────────────────────────
//  Etat typing en memoire (cf. /api/demo/typing-feed)
//
//  Avant d'inserer un message bot, on enregistre un flag "X est en train
//  d'ecrire dans #channel" qui expire ~3s plus tard. Le front poll cet
//  etat a 1.5s d'intervalle (useDemoTyping) et affiche l'indicateur via
//  messagesStore.setTyping. Apporte un signal de "vivant" tres fort pour
//  un cout minimal — pas de socket.io en demo, juste un Map en memoire.
//
//  Shape : { tenantId: { channelId: { authorName, until } } }
// ────────────────────────────────────────────────────────────────────
const typingState = new Map()

function setTyping(tenantId, channelId, authorName, durationMs = 3000) {
  if (!tenantId || !channelId || !authorName) return
  let byChannel = typingState.get(tenantId)
  if (!byChannel) { byChannel = new Map(); typingState.set(tenantId, byChannel) }
  byChannel.set(channelId, { authorName, until: Date.now() + durationMs })
}

function clearTyping(tenantId, channelId) {
  const byChannel = typingState.get(tenantId)
  if (!byChannel) return
  // channelId null = purge complete du tenant (appele depuis /demo/end)
  if (channelId == null) { typingState.delete(tenantId); return }
  byChannel.delete(channelId)
  if (byChannel.size === 0) typingState.delete(tenantId)
}

function getActiveTyping(tenantId) {
  const byChannel = typingState.get(tenantId)
  if (!byChannel) return []
  const now = Date.now()
  const out = []
  for (const [channelId, entry] of byChannel) {
    if (entry.until > now) out.push({ channelId, authorName: entry.authorName, until: entry.until })
    else byChannel.delete(channelId)
  }
  return out
}

// ────────────────────────────────────────────────────────────────────
//  Helpers communs
// ────────────────────────────────────────────────────────────────────

function pickRandom(arr) {
  if (!arr || !arr.length) return null
  return arr[Math.floor(Math.random() * arr.length)]
}

// Parse les reactions au format enrichi { emoji: { count, users[] } } et tolere
// l'ancien format { emoji: [user_ids] } en le convertissant. Le frontend
// (stores/messages.ts initReactions) attend le format enrichi, sinon il
// affiche le tableau d'ids brut dans la pill au lieu du compteur.
function parseReactions(json) {
  if (!json) return {}
  let raw
  try { raw = JSON.parse(json) } catch { return {} }
  const out = {}
  for (const [emoji, v] of Object.entries(raw || {})) {
    if (Array.isArray(v)) {
      out[emoji] = { count: v.length, users: [] }
    } else if (v && typeof v === 'object' && 'count' in v) {
      out[emoji] = { count: Number(v.count) || 0, users: Array.isArray(v.users) ? v.users : [] }
    } else if (typeof v === 'number') {
      out[emoji] = { count: v, users: [] }
    }
  }
  return out
}

function getStudentByName(db, tenantId, name) {
  return db.prepare(
    `SELECT id, name, avatar_initials FROM demo_students
     WHERE tenant_id = ? AND name = ?`
  ).get(tenantId, name)
}

function getChannels(db, tenantId) {
  return db.prepare(
    `SELECT id, name FROM demo_channels WHERE tenant_id = ?`
  ).all(tenantId)
}

/** Renvoie l'heure du serveur en 'morning' | 'day' | 'evening' | 'night'.
 *  Injectable pour les tests via `__setTimeOfDayForTests` : sinon le test
 *  postSpontaneous flake quand CI tourne entre 23h et 6h (night gate l.450
 *  fait un return null avant l'insertion). */
let _timeOfDayProvider = () => {
  const h = new Date().getHours()
  if (h >= 6  && h < 11) return 'morning'
  if (h >= 11 && h < 18) return 'day'
  if (h >= 18 && h < 23) return 'evening'
  return 'night'
}
function timeOfDay() { return _timeOfDayProvider() }
function __setTimeOfDayForTests(fn) {
  _timeOfDayProvider = typeof fn === 'function'
    ? fn
    : () => {
        const h = new Date().getHours()
        if (h >= 6  && h < 11) return 'morning'
        if (h >= 11 && h < 18) return 'day'
        if (h >= 18 && h < 23) return 'evening'
        return 'night'
      }
}

/**
 * Pioche un message dans les pools d'une persona, avec variance de longueur :
 * 50% court, 35% medium, 15% long. Retourne null si le pool retenu est vide
 * (la persona peut ne pas avoir de "long" par exemple).
 */
function pickPersonaMessage(persona, prefer = 'mixed') {
  const r = Math.random()
  let pool = null
  if (prefer === 'short')   pool = persona.short
  else if (prefer === 'medium') pool = persona.medium
  else if (prefer === 'long')   pool = persona.long
  else if (prefer === 'question') pool = persona.questions
  else {
    // Mixed : 50% short, 35% medium, 15% long. Si pool vide, fallback medium.
    if (r < 0.50)      pool = persona.short
    else if (r < 0.85) pool = persona.medium
    else               pool = persona.long
  }
  return pickRandom(pool) || pickRandom(persona.medium) || pickRandom(persona.short)
}

/** Pioche une persona qui a ce canal dans ses favoris. */
function pickPersonaForChannel(channelName) {
  const candidates = Object.entries(PERSONAS).filter(([_, p]) => p.favChannels.includes(channelName))
  const [name, persona] = pickRandom(candidates) || pickRandom(Object.entries(PERSONAS))
  return { name, persona }
}

/**
 * Insert un message d'un bot. Resout l'auteur dans demo_students du tenant.
 * Skip silencieusement si le message est identique au dernier du canal
 * (avoid spam) ou si l'auteur n'existe pas (seed corrompu, peu probable).
 *
 * Si `withTyping`, expose un flag "X ecrit dans #channel" pendant ~2.8s
 * AVANT l'insertion (cf. typingState). Le visiteur voit donc l'indicateur
 * "X est en train d'ecrire" ~2s puis le message arrive. Beaucoup plus
 * "vivant" qu'une apparition seche.
 */
function insertBotMessage(db, tenantId, channelId, authorName, content, opts = {}) {
  const author = getStudentByName(db, tenantId, authorName)
  if (!author) return null

  const lastMsg = db.prepare(
    `SELECT content FROM demo_messages WHERE tenant_id = ? AND channel_id = ?
     ORDER BY id DESC LIMIT 1`
  ).get(tenantId, channelId)
  if (lastMsg && lastMsg.content === content) return null

  // Typing pre-insert : pose le flag immediatement, programme l'INSERT 2.5s
  // plus tard. Retourne immediatement avec un id `pending` (le caller s'en
  // sert juste pour comptage de stats).
  // En NODE_ENV=test, on skip le delai pour garder les tests synchrones et
  // deterministes (pas de manipulation de timers fakes a faire).
  if (opts.withTyping && channelId && process.env.NODE_ENV !== 'test') {
    setTyping(tenantId, channelId, authorName, 3000)
    setTimeout(() => {
      try {
        clearTyping(tenantId, channelId)
        const r = db.prepare(
          `SELECT content FROM demo_messages WHERE tenant_id = ? AND channel_id = ?
           ORDER BY id DESC LIMIT 1`
        ).get(tenantId, channelId)
        if (r && r.content === content) return
        db.prepare(
          `INSERT INTO demo_messages
             (tenant_id, channel_id, author_id, author_name, author_type, author_initials, content)
           VALUES (?, ?, ?, ?, 'student', ?, ?)`
        ).run(tenantId, channelId, author.id, author.name, author.avatar_initials, content)
      } catch { /* tenant purge entre temps : ignore */ }
    }, 2500)
    return { id: 0, channelId, content, authorName, pending: true }
  }

  const result = db.prepare(
    `INSERT INTO demo_messages
       (tenant_id, channel_id, author_id, author_name, author_type, author_initials, content)
     VALUES (?, ?, ?, ?, 'student', ?, ?)`
  ).run(tenantId, channelId, author.id, author.name, author.avatar_initials, content)

  return { id: result.lastInsertRowid, channelId, content, authorName }
}

// ────────────────────────────────────────────────────────────────────
//  Action 1 : POST spontane (sans visiteur recent)
//
//  Mix entre 2 sources de contenu :
//   - Grammaire CFG (40%) : combinatoire elargie, ~150 lemmes x 30 templates
//     = milliers de phrases possibles. Intentions selon le canal.
//   - Pool persona (60%) : phrases hardcoded par bot (Lucas pragmatique,
//     Sara curieuse, etc.) — preserve la coherence de caractere.
// ────────────────────────────────────────────────────────────────────
function postSpontaneous(db, session) {
  const channels = getChannels(db, session.tenant_id)
  if (!channels.length) return null

  // Pioche un canal random, puis une persona qui aime ce canal
  const channel = pickRandom(channels)
  const { name: authorName, persona } = pickPersonaForChannel(channel.name)

  // Time-of-day : la nuit on poste rarement et plus court ; soir = + posts
  const tod = timeOfDay()
  if (tod === 'night' && Math.random() < 0.7) return null

  // Vecteur topic du canal (10 derniers messages) — sert au scoring
  // contextuel des templates persona. Le visiteur tape "AVL" -> les bots
  // gravitent vers les phrases tagees `algo` au lieu de tirer au hasard.
  const recentChannelMsgs = db.prepare(
    `SELECT content FROM demo_messages
     WHERE tenant_id = ? AND channel_id = ?
     ORDER BY id DESC LIMIT 10`
  ).all(session.tenant_id, channel.id)
  const channelTopics = algo.topicVector(recentChannelMsgs)

  let content
  if (Math.random() < GRAMMAR_RATIO) {
    // CFG : pioche une intention selon le canal pour rester contextuel
    const intentByChannel = {
      general:              ['ANNOUNCE', 'QUESTION', 'ACK'],
      'developpement-web':  ['STATUS', 'QUESTION', 'HELP'],
      algorithmique:        ['QUESTION', 'STATUS', 'HELP'],
      projets:              ['STATUS', 'ANNOUNCE'],
    }
    const candidates = intentByChannel[channel.name] || ['STATUS', 'QUESTION']
    const intent = candidates[Math.floor(Math.random() * candidates.length)]
    content = grammar.generateMessage({ intent })
  } else {
    const prefer = tod === 'morning' ? 'short' : 'mixed'
    // Pool persona : on tire d'abord 5 candidats, puis on score chacun
    // par overlap topic avec le canal et on pondere le tirage final.
    const pool = pickPersonaPool(persona, prefer)
    if (pool && pool.length) {
      // Echantillonne max 8 phrases pour scoring (eviter cout sur long pool)
      const sample = pool.length <= 8 ? pool : pool.slice().sort(() => Math.random() - 0.5).slice(0, 8)
      content = algo.pickByTopic(sample, channelTopics)
    } else {
      content = pickPersonaMessage(persona, prefer)
    }
  }
  if (!content) return null

  const inserted = insertBotMessage(db, session.tenant_id, channel.id, authorName, content, { withTyping: true })
  return inserted ? { type: 'post', ...inserted } : null
}

// Helper : retourne le pool de phrases d'une persona pour une preference
// de longueur, sans fallback (le caller decide). Different de
// pickPersonaMessage qui retourne directement une phrase.
function pickPersonaPool(persona, prefer) {
  if (prefer === 'short')   return persona.short
  if (prefer === 'medium')  return persona.medium
  if (prefer === 'long')    return persona.long
  if (prefer === 'question') return persona.questions
  // mixed : concatene short + medium + long pondere par defaut
  return [...(persona.short || []), ...(persona.medium || []), ...(persona.long || [])]
}

// ────────────────────────────────────────────────────────────────────
//  Action 2 : REPLY au visiteur
//
//  Le visiteur a poste un message dans les 90 dernieres secondes ?
//  Un bot lui repond avec @mention et un template adapte au contenu
//  (regex matching). Au plus 1 reply par message visiteur (`replied_at`
//  pseudo-flag : on regarde si un message bot vient APRES le sien et
//  contient son @mention dans le meme canal).
// ────────────────────────────────────────────────────────────────────
function replyToVisitor(db, session, visitorName) {
  // Pioche le dernier message du visiteur, recent et non-encore-replied
  const lastVisitorMsg = db.prepare(
    `SELECT m.id, m.channel_id, m.content, m.author_name FROM demo_messages m
     WHERE m.tenant_id = ?
       AND m.author_type IN ('student', 'teacher')
       AND m.author_name = ?
       AND datetime(m.created_at) >= datetime('now', '-90 seconds')
     ORDER BY m.id DESC LIMIT 1`
  ).get(session.tenant_id, visitorName)
  if (!lastVisitorMsg) return null

  // Deja replied ? On cherche un message bot apres celui-ci dans le meme
  // canal qui contient @<prenom du visiteur>.
  const firstName = visitorName.split(' ')[0]
  const alreadyReplied = db.prepare(
    `SELECT 1 FROM demo_messages
     WHERE tenant_id = ? AND channel_id = ? AND id > ?
       AND content LIKE ?
     LIMIT 1`
  ).get(session.tenant_id, lastVisitorMsg.channel_id, lastVisitorMsg.id, `%@${firstName}%`)
  if (alreadyReplied) return null

  // Trouve un template qui matche le contenu du visiteur. Au sein du
  // template, on choisit la replique par scoring topic : si le canal
  // discute d'AVL et la replique generique mentionne "rotation", elle
  // est priorisee sur "ok carrement".
  const template = VISITOR_REPLIES.find(t => t.match.test(lastVisitorMsg.content)) || VISITOR_REPLIES[VISITOR_REPLIES.length - 1]
  const recentChannelMsgs = db.prepare(
    `SELECT content FROM demo_messages
     WHERE tenant_id = ? AND channel_id = ?
     ORDER BY id DESC LIMIT 10`
  ).all(session.tenant_id, lastVisitorMsg.channel_id)
  const channelTopics = algo.topicVector(recentChannelMsgs)
  const reply = (algo.pickByTopic(template.replies, channelTopics) || pickRandom(template.replies))
    .replace(/\{NAME\}/g, firstName)

  // Pioche une persona du canal, ponderee par affinite envers le visiteur.
  // Si Emma (visiteur) parle dans #algo, Lucas (affinite 0.9 avec Emma)
  // est plus susceptible de repondre que Hugo (affinite de base 0.15).
  const channelInfo = db.prepare(
    `SELECT name FROM demo_channels WHERE id = ? AND tenant_id = ?`
  ).get(lastVisitorMsg.channel_id, session.tenant_id)
  if (!channelInfo) return null
  const channelPersonas = Object.entries(PERSONAS)
    .filter(([_, p]) => p.favChannels.includes(channelInfo.name))
    .map(([n]) => n)
  const authorName = algo.pickAffineBot(visitorName, channelPersonas)
    || pickPersonaForChannel(channelInfo.name).name
  if (!authorName) return null

  const inserted = insertBotMessage(db, session.tenant_id, lastVisitorMsg.channel_id, authorName, reply, { withTyping: true })
  return inserted ? { type: 'reply', visitorMsgId: lastVisitorMsg.id, ...inserted } : null
}

// ────────────────────────────────────────────────────────────────────
//  Action 3 : REACT au visiteur (recente)
// ────────────────────────────────────────────────────────────────────
function reactToVisitor(db, session, visitorName) {
  const lastVisitorMsg = db.prepare(
    `SELECT id, content, reactions FROM demo_messages
     WHERE tenant_id = ?
       AND author_name = ?
       AND datetime(created_at) >= datetime('now', '-60 seconds')
     ORDER BY id DESC LIMIT 1`
  ).get(session.tenant_id, visitorName)
  if (!lastVisitorMsg) return null

  const emoji = pickEmojiForContent(lastVisitorMsg.content)
  const reactor = db.prepare(
    `SELECT id, name FROM demo_students WHERE tenant_id = ? ORDER BY RANDOM() LIMIT 1`
  ).get(session.tenant_id)
  if (!reactor) return null

  const reactions = parseReactions(lastVisitorMsg.reactions)
  const entry = reactions[emoji] || { count: 0, users: [] }
  if (entry.users.includes(reactor.name)) return null
  entry.count = (entry.count || 0) + 1
  entry.users = [...(entry.users || []), reactor.name]
  reactions[emoji] = entry

  db.prepare(
    `UPDATE demo_messages SET reactions = ? WHERE id = ? AND tenant_id = ?`
  ).run(JSON.stringify(reactions), lastVisitorMsg.id, session.tenant_id)

  return { type: 'react-visitor', messageId: lastVisitorMsg.id, emoji, reactorId: reactor.id }
}

// ────────────────────────────────────────────────────────────────────
//  Action 4 : REACT a un message recent (pas du visiteur)
// ────────────────────────────────────────────────────────────────────
function reactToRecent(db, session, visitorName) {
  // Cible : messages des 30 dernieres minutes, NON-postes par le visiteur
  // (sinon double avec reactToVisitor).
  const recentMessages = db.prepare(
    `SELECT id, content, reactions FROM demo_messages
     WHERE tenant_id = ?
       AND author_name != ?
       AND datetime(created_at) >= datetime('now', '-30 minutes')
     ORDER BY id DESC LIMIT 20`
  ).all(session.tenant_id, visitorName)
  if (!recentMessages.length) return null

  const target = pickRandom(recentMessages)
  // Reaction contextuelle plutot qu'aleatoire
  const emoji = pickEmojiForContent(target.content)
  const reactor = db.prepare(
    `SELECT id, name FROM demo_students WHERE tenant_id = ? ORDER BY RANDOM() LIMIT 1`
  ).get(session.tenant_id)
  if (!reactor) return null

  const reactions = parseReactions(target.reactions)
  const entry = reactions[emoji] || { count: 0, users: [] }
  if (entry.users.includes(reactor.name)) return null
  entry.count = (entry.count || 0) + 1
  entry.users = [...(entry.users || []), reactor.name]
  reactions[emoji] = entry

  db.prepare(
    `UPDATE demo_messages SET reactions = ? WHERE id = ? AND tenant_id = ?`
  ).run(JSON.stringify(reactions), target.id, session.tenant_id)

  return { type: 'react', messageId: target.id, emoji, reactorId: reactor.id }
}

// ────────────────────────────────────────────────────────────────────
//  Action 5 : EDIT realiste — vraies corrections, pas un suffixe colle
// ────────────────────────────────────────────────────────────────────
function botEditOwn(db, session) {
  const candidate = db.prepare(
    `SELECT m.id, m.content, m.author_id FROM demo_messages m
     WHERE m.tenant_id = ?
       AND m.author_type = 'student'
       AND m.edited = 0
       AND datetime(m.created_at) >= datetime('now', '-5 minutes')
       AND m.author_id IN (SELECT id FROM demo_students WHERE tenant_id = ?)
     ORDER BY RANDOM() LIMIT 5`
  ).all(session.tenant_id, session.tenant_id)
  if (!candidate.length) return null

  // Cherche un candidat dont le contenu matche au moins un EDIT_PATTERN.
  // Sinon (aucun match), append un suffixe simple comme fallback.
  let edited = null
  for (const c of candidate) {
    for (const p of EDIT_PATTERNS) {
      if (p.from.test(c.content)) {
        edited = { id: c.id, content: c.content.replace(p.from, p.to) }
        break
      }
    }
    if (edited) break
  }
  if (!edited) {
    const c = candidate[0]
    edited = { id: c.id, content: c.content + ' (edit)' }
  }

  db.prepare(
    `UPDATE demo_messages SET content = ?, edited = 1 WHERE id = ? AND tenant_id = ?`
  ).run(edited.content, edited.id, session.tenant_id)

  return { type: 'edit', messageId: edited.id }
}

// ────────────────────────────────────────────────────────────────────
//  Action 6 : CASCADE de reactions
//
//  Quand un message a deja >=1 reaction recente (signe d'engagement),
//  on ajoute 1-2 reactions de plus de bots differents — meme emoji
//  (effet "+1") ou un emoji different. Reproduit le pattern Slack
//  "tout le monde reagit en chaine quand quelqu'un commence".
// ────────────────────────────────────────────────────────────────────
function cascadeReactions(db, session, visitorName) {
  // Cible : message des 5 dernieres minutes ayant deja AU MOINS une reaction
  // (sinon ca cree une 1ere reaction au lieu de cascader). Pas le visiteur
  // pour ne pas masquer reactToVisitor qui a la priorite.
  const targets = db.prepare(
    `SELECT id, content, reactions FROM demo_messages
     WHERE tenant_id = ?
       AND author_name != ?
       AND reactions IS NOT NULL AND reactions != '' AND reactions != '{}'
       AND datetime(created_at) >= datetime('now', '-5 minutes')
     ORDER BY id DESC LIMIT 10`
  ).all(session.tenant_id, visitorName)
  if (!targets.length) return null

  const target = pickRandom(targets)
  const existing = parseReactions(target.reactions)
  const existingEmojis = Object.keys(existing)
  if (!existingEmojis.length) return null

  // 70% : meme emoji (effet "+1"), 30% : emoji different (echo varie)
  const emoji = Math.random() < 0.7
    ? pickRandom(existingEmojis)
    : pickRandom(REACT_EMOJIS.filter(e => !existingEmojis.includes(e))) || pickRandom(REACT_EMOJIS)

  // Pioche un reactor pas deja present sur cet emoji. On choisit par
  // affinite envers le 1er reactor de cet emoji (l'initiateur de la
  // cascade) — donne l'effet "le groupe d'amis pile en chaine".
  const entry = existing[emoji] || { count: 0, users: [] }
  const initiator = entry.users[0] || null
  const allBots = Object.keys(PERSONAS).filter(n => !entry.users.includes(n))
  if (!allBots.length) return null
  const reactorName = algo.pickAffineBot(initiator, allBots)
  if (!reactorName) return null
  const reactor = db.prepare(
    `SELECT id, name FROM demo_students WHERE tenant_id = ? AND name = ?`
  ).get(session.tenant_id, reactorName)
  if (!reactor) return null

  entry.count = (entry.count || 0) + 1
  entry.users = [...(entry.users || []), reactor.name]
  existing[emoji] = entry

  db.prepare(
    `UPDATE demo_messages SET reactions = ? WHERE id = ? AND tenant_id = ?`
  ).run(JSON.stringify(existing), target.id, session.tenant_id)

  return { type: 'cascade', messageId: target.id, emoji, reactorId: reactor.id }
}

// ────────────────────────────────────────────────────────────────────
//  DM de bienvenue : un bot envoie un DM perso au visiteur dans les
//  premieres secondes. Cree un moment "tu es attendu(e)" qui colore
//  toute la session demo. Appele depuis /api/demo/start avec un
//  setTimeout(15s).
// ────────────────────────────────────────────────────────────────────
const WELCOME_DM_LINES = [
  'Hey ! Tu viens d\'arriver ? Si tu galères avec quelque chose, hésite pas à demander.',
  'Salut ! T\'es nouveau/nouvelle ici ? On bosse sur le projet web cette semaine, dis-moi si tu veux qu\'on coordonne.',
  'Yo ! J\'ai vu que tu venais d\'ouvrir Cursus, bienvenue. Si t\'as des questions sur les TPs en cours, je suis dispo.',
  'Coucou ! Prêt(e) pour le TP4 sur les AVL ? J\'ai commencé hier, je peux te filer un coup de main si besoin.',
  'Hello ! Tu as vu le quiz AVL sur Page vive ? Je l\'ai fait hier, il est pas mal pour réviser.',
]
function sendWelcomeDm(db, tenantId, visitorId) {
  // Le bot DM est choisi par affinite envers le visiteur : si Emma joue
  // la demo, c'est Lucas (affinite 0.9) qui DM en priorite, pas un
  // tirage uniforme. Si le visiteur n'est pas dans le graphe (cas teacher
  // ou student inconnu), fallback sur Alice (l'organisatrice du seed).
  const visitor = db.prepare(
    `SELECT name FROM demo_students WHERE id = ? AND tenant_id = ?`
  ).get(visitorId, tenantId)
  const visitorName = visitor?.name || ''

  const candidatesNames = ['Lucas Bernard', 'Sara Bouhassoun', 'Alice Martin', 'Mehdi Chaouki', 'Jean Durand']
  // Filtre : exclus le visiteur lui-meme (cas Emma joue Emma ne s'envoie
  // pas un DM). Trie par affinite descendante mais on essaie d'abord le
  // top — si le student n'existe pas dans le tenant on passe au suivant.
  const ranked = candidatesNames
    .filter(n => n !== visitorName)
    .map(n => ({ n, a: algo.getAffinity(visitorName, n) }))
    .sort((x, y) => y.a - x.a)
    .map(x => x.n)

  for (const name of ranked) {
    const author = getStudentByName(db, tenantId, name)
    if (!author || author.id === visitorId) continue
    const content = pickRandom(WELCOME_DM_LINES)
    try {
      db.prepare(
        `INSERT INTO demo_messages
           (tenant_id, channel_id, dm_student_id, author_id, author_name, author_type,
            author_initials, content)
         VALUES (?, NULL, ?, ?, ?, 'student', ?, ?)`
      ).run(tenantId, visitorId, author.id, author.name, author.avatar_initials, content)
      return { authorName: author.name, content }
    } catch { /* tenant purge : ignore */ }
  }
  return null
}

// ────────────────────────────────────────────────────────────────────
//  Action 7 : REPLY a un autre bot (creation de "conversations")
//
//  Quand un bot a poste sans question dans les ~3 dernieres minutes et
//  qu'il n'a pas encore ete repondu, on tente une replique courte d'un
//  autre bot. Donne l'illusion d'echanges naturels meme quand le visiteur
//  ne participe pas.
// ────────────────────────────────────────────────────────────────────
const BOT_REPLIES = [
  'ah ok', 'bon à savoir', '+1', 'noted', 'je vais regarder', 'pareil',
  'merci pour l\'info', 'top', 'bien vu', 'je t\'envoie un MP',
  'on en parle demain', 'ça me va', 'je tente ce soir',
]
function replyToBot(db, session, visitorName) {
  // Cible : message bot des 3 dernieres minutes, dans un canal, qui n'a
  // pas encore eu de reponse plus recente du meme canal.
  const target = db.prepare(
    `SELECT m.id, m.channel_id, m.author_name, c.name AS channel_name
     FROM demo_messages m
     JOIN demo_channels c ON c.id = m.channel_id AND c.tenant_id = m.tenant_id
     WHERE m.tenant_id = ?
       AND m.author_type = 'student'
       AND m.author_name != ?
       AND m.channel_id IS NOT NULL
       AND datetime(m.created_at) >= datetime('now', '-3 minutes')
     ORDER BY m.id DESC LIMIT 5`
  ).all(session.tenant_id, visitorName)
  if (!target.length) return null

  // Pioche aleatoire parmi les candidats
  const t = pickRandom(target)
  // Repondant choisi par affinite envers l'auteur cible : si Sara a
  // poste, Jean (affinite 0.85) est priorise sur Hugo (affinite 0.15).
  // Filtre prealable sur le canal pour rester thematique.
  const candidatesNames = Object.entries(PERSONAS)
    .filter(([name, p]) => name !== t.author_name && p.favChannels.includes(t.channel_name))
    .map(([n]) => n)
  const fallbackNames = Object.keys(PERSONAS).filter(n => n !== t.author_name)
  const authorName = algo.pickAffineBot(t.author_name, candidatesNames)
    || algo.pickAffineBot(t.author_name, fallbackNames)
  if (!authorName) return null

  const reply = pickRandom(BOT_REPLIES)
  const inserted = insertBotMessage(db, session.tenant_id, t.channel_id, authorName, reply, { withTyping: true })
  return inserted ? { type: 'reply-bot', targetMsgId: t.id, ...inserted } : null
}

// ────────────────────────────────────────────────────────────────────
//  Tick principal
//
//  Pour chaque session active :
//    1. Identifie le visiteur (via demo_sessions.user_name)
//    2. Si visiteur a poste recemment : tente reply + react cibles
//    3. Sinon : tente post spontane
//    4. Toujours : tente reactToRecent + editOwn
//    5. Burst : 10% de chance de re-tirer 2 actions de plus
//
//  Renvoie des compteurs par type pour observabilite.
// ────────────────────────────────────────────────────────────────────
function runOnceForSession(db, session) {
  const stats = { posted: 0, replied: 0, reactedVisitor: 0, reacted: 0, edited: 0, repliedBot: 0, cascaded: 0 }

  // Identifie le visiteur (le user_name dans demo_sessions est le pseudo
  // du currentUser : "Emma Lefevre" pour student, "Prof. Lemaire" pour teacher)
  const visitorName = session.user_name || ''

  // Hawkes : multiplicateur d'intensite pour ce tick. Apres une rafale
  // de messages recents, lambda > 1 -> les PROB.* sont gonflees, plus
  // d'actions ce tick. Apres un creux, lambda < 1 (mais clampe a 0.5
  // mini) -> les bots se calment. Reproduit la respiration humaine.
  const k = algo.intensityMultiplier(session.tenant_id)
  const p = (base) => Math.min(0.95, base * k)

  // Detection "visiteur a poste recemment" — feature Tier 1.1/1.2
  const visitorPostedRecently = db.prepare(
    `SELECT 1 FROM demo_messages
     WHERE tenant_id = ? AND author_name = ?
       AND datetime(created_at) >= datetime('now', '-90 seconds')
     LIMIT 1`
  ).get(session.tenant_id, visitorName)

  // Helper qui execute une action, met a jour les stats et enregistre
  // l'event Hawkes pour amplifier le tick suivant si succes.
  const tryAction = (prob, fn, statKey) => {
    if (Math.random() >= p(prob)) return
    if (fn()) {
      stats[statKey]++
      algo.recordEvent(session.tenant_id)
    }
  }

  // 1. Si le visiteur a parle, on repond/reagit prioritairement
  if (visitorPostedRecently) {
    tryAction(PROB.replyToVisitor, () => replyToVisitor(db, session, visitorName), 'replied')
    tryAction(PROB.reactToVisitor, () => reactToVisitor(db, session, visitorName), 'reactedVisitor')
  } else {
    // 2. Sinon, post spontane
    tryAction(PROB.post, () => postSpontaneous(db, session), 'posted')
  }

  // 3. Reaction sur un message recent quelconque (toujours, en plus)
  tryAction(PROB.reactToRecent, () => reactToRecent(db, session, visitorName), 'reacted')

  // 4. Reply entre bots : si un bot a poste recemment, un autre lui repond.
  // Donne l'illusion d'echanges naturels meme quand le visiteur observe.
  tryAction(PROB.replyToBot, () => replyToBot(db, session, visitorName), 'repliedBot')

  // 4b. Cascade de reactions : un message deja reagi attire +1 d'un autre bot.
  // Effet "+1 collectif" tres caracteristique d'une promo engagee.
  tryAction(PROB.cascadeReact, () => cascadeReactions(db, session, visitorName), 'cascaded')

  // 5. Edit d'un message recent du bot (toujours, faible probabilite)
  tryAction(PROB.editOwn, () => botEditOwn(db, session), 'edited')

  // 6. Burst : rejoue 2 actions de plus (post + react) — donne l'effet
  // "rafale de discussion" comme dans une vraie conversation qui decolle.
  // Le burst lui-meme est gate par PROB.burst (non-amplifie pour eviter
  // des avalanches en haute intensite).
  if (Math.random() < PROB.burst) {
    if (postSpontaneous(db, session)) { stats.posted++; algo.recordEvent(session.tenant_id) }
    if (reactToRecent(db, session, visitorName)) { stats.reacted++; algo.recordEvent(session.tenant_id) }
  }

  return stats
}

function runOnce() {
  try {
    const db = getDemoDb()
    const sessions = db.prepare(
      `SELECT id, tenant_id, user_name FROM demo_sessions
       WHERE expires_at > datetime('now')`
    ).all()
    const total = { sessions: sessions.length, posted: 0, replied: 0, reactedVisitor: 0, reacted: 0, edited: 0, repliedBot: 0, cascaded: 0 }
    for (const s of sessions) {
      const got = runOnceForSession(db, s)
      total.repliedBot      += got.repliedBot
      total.cascaded        += got.cascaded
      total.posted          += got.posted
      total.replied         += got.replied
      total.reactedVisitor  += got.reactedVisitor
      total.reacted         += got.reacted
      total.edited          += got.edited
    }
    return total
  } catch (err) {
    return { sessions: 0, posted: 0, replied: 0, reactedVisitor: 0, reacted: 0, edited: 0, error: err.message }
  }
}

function start() {
  if (tickIv) return
  if (process.env.NODE_ENV === 'test') return // pilote par les tests
  tickIv = setInterval(runOnce, TICK_INTERVAL_MS)
}

function stop() {
  if (tickIv) { clearInterval(tickIv); tickIv = null }
}

module.exports = {
  start,
  stop,
  runOnce,
  // Exports pour les tests qui veulent forcer une action specifique
  postSpontaneous,
  replyToVisitor,
  reactToVisitor,
  reactToRecent,
  replyToBot,
  cascadeReactions,
  sendWelcomeDm,
  botEditOwn,
  pickEmojiForContent,
  // Typing indicator (cf. /api/demo/typing-feed)
  getActiveTyping,
  setTyping,
  clearTyping,
  PERSONAS,
  REACT_EMOJIS,
  VISITOR_REPLIES,
  EDIT_PATTERNS,
  // Helper test-only : permet de figer timeOfDay() pour rendre les tests
  // deterministes (sinon ils flake quand CI tourne entre 23h et 6h).
  __setTimeOfDayForTests,
}
