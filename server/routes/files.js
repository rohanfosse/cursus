// ─── Route upload de fichiers ─────────────────────────────────────────────────
const router = require('express').Router()
const multer = require('multer')
const path   = require('path')
const fs     = require('fs')
const crypto = require('crypto')
const { recordUpload, getUpload, setUploadScope } = require('../db/models/uploads')
const { signFileToken } = require('../utils/authToken')

// Dossier de stockage - configurable via UPLOAD_DIR dans .env
const UPLOAD_DIR = process.env.UPLOAD_DIR
  ? path.join(process.env.UPLOAD_DIR, 'uploads')
  : path.join(__dirname, '../../uploads')

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true })

// ── Extensions dangereuses rejetées ─────────────────────────────────────────
const BLOCKED_EXTENSIONS = new Set([
  '.exe', '.bat', '.cmd', '.com', '.msi', '.dll', '.scr', '.pif', '.vbs', '.wsf',
  '.html', '.htm', '.svg', '.php', '.jsp', '.aspx', '.py', '.sh', '.ps1', '.reg',
])

// ── Multer : stockage disque ──────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename:    (_req, file, cb) => {
    const ext      = path.extname(file.originalname)
    const safeName = path.basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_\-\u00C0-\u024F]/g, '_')
      .slice(0, 60)
    const id = crypto.randomBytes(6).toString('hex')
    cb(null, `${Date.now()}_${id}_${safeName}${ext}`)
  },
})

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 Mo max
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    if (BLOCKED_EXTENSIONS.has(ext)) {
      return cb(new Error(`Type de fichier non autorisé (${ext}).`))
    }
    cb(null, true)
  },
})

/** Entier strictement non nul, sinon null (champ de formulaire ou JSON). */
function idOrNull(v) {
  const n = Number(v)
  return Number.isInteger(n) && n !== 0 ? n : null
}

/** Portee declaree par le client (form-data ou JSON). */
function parseScope(body) {
  return {
    kind:      typeof body?.kind === 'string' ? body.kind : undefined,
    channelId: idOrNull(body?.channelId),
    dmPeerId:  idOrNull(body?.dmPeerId),
    travailId: idOrNull(body?.travailId),
    promoId:   idOrNull(body?.promoId),
  }
}

/** '/uploads/<nom>' ou 'https://hote/uploads/<nom>?...' -> '<nom>' */
function filenameFromUrl(url) {
  if (typeof url !== 'string') return null
  const m = url.match(/\/uploads\/([^/?#]+)/)
  if (!m) return null
  try { return decodeURIComponent(m[1]) } catch { return null }
}

// POST /api/files/upload
//
// Le client peut passer en form-data les meta de scope :
//   kind          : 'message-attachment' | 'dm-attachment' | 'depot' |
//                   'document' | 'photo-profile' | 'signature' |
//                   'image-paste' | 'audio' | 'attachment' (defaut)
//   channelId     : id du canal (pour message-attachment / document)
//   dmPeerId      : id du peer (pour dm-attachment)
//   travailId     : id du devoir (depot, ressource)
//   promoId       : id de la promo (document de promo)
//
// Sans meta : `kind=attachment` et aucun scope. Le fichier reste accessible
// par son owner uniquement (et admin). Les anciens upload sans meta n'auront
// donc plus le comportement "tout JWT valide passe" pour les nouveaux fichiers.
router.post('/upload', (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ ok: false, error: 'Fichier trop volumineux (max 50 Mo).' })
      return res.status(400).json({ ok: false, error: err.message })
    }
    if (!req.file) return res.status(400).json({ ok: false, error: 'Aucun fichier reçu.' })

    try {
      recordUpload({
        filename:     req.file.filename,
        ownerId:      req.user?.id,
        ownerType:    req.user?.type ?? 'student',
        ...parseScope(req.body),
        fileSize:     req.file.size,
        originalName: req.file.originalname,
      })
    } catch {
      // Non bloquant : si le tracking echoue (ex: DB indispo), on sert le
      // fichier quand meme. Le middleware /uploads aura le fallback legacy.
    }

    res.json({ ok: true, data: `/uploads/${req.file.filename}`, file_size: req.file.size })
  })
})

// POST /api/files/scope  body: { url, kind, channelId?, dmPeerId?, travailId?, promoId? }
// Portee d'un fichier deja envoye : dans la version web, la fenetre de choix
// envoie le fichier avant de savoir a quoi il servira. Reservee a l'auteur ;
// declarer une portee n'ouvre jamais que ses propres fichiers.
router.post('/scope', (req, res) => {
  const filename = filenameFromUrl(req.body?.url)
  const row = filename ? getUpload(filename) : null
  if (!row) return res.status(404).json({ ok: false, error: 'Fichier introuvable.' })
  if (row.owner_id !== Math.abs(Number(req.user.id)) || row.owner_type !== req.user.type) {
    return res.status(403).json({ ok: false, error: "Seul l'auteur du fichier peut en fixer la portée." })
  }
  setUploadScope(filename, parseScope(req.body))
  res.json({ ok: true, data: null })
})

// GET /api/files/token : jeton de lecture des fichiers, a passer en ?ft= dans
// les adresses /uploads (voir middleware/uploadsAuth).
router.get('/token', (req, res) => {
  res.json({ ok: true, data: signFileToken(req.user, req.app.get('jwtSecret')) })
})

module.exports = router
