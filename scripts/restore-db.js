#!/usr/bin/env node
/**
 * Restauration manuelle de la base SQLite depuis une sauvegarde.
 *
 * Usage :
 *   node scripts/restore-db.js                 liste les sauvegardes (ne touche a rien)
 *   node scripts/restore-db.js latest          restaure la plus recente
 *   node scripts/restore-db.js <fichier>       restaure un fichier precis : un nom du
 *                                              dossier des sauvegardes, ou un chemin
 *                                              (.db ou .db.gz)
 *
 * Variables d'environnement :
 *   DB_PATH     base cible (defaut : cursus.db a la racine du depot)
 *   BACKUP_DIR  sauvegardes du serveur (defaut : backups/ a cote de la base,
 *               meme regle que server/db/connection.js)
 *
 * Avant de remplacer quoi que ce soit, le script verifie la sauvegarde
 * (PRAGMA integrity_check) et garde la base actuelle sous
 * <base>.avant-restauration-<date>, pour revenir en arriere.
 *
 * Le serveur doit etre ARRETE pendant la restauration. En production
 * (docker, voir docs/BACKUP.md) :
 *   cd /opt/cursus && docker compose stop cursus
 *   docker compose run --rm --no-deps cursus node scripts/restore-db.js latest
 *   docker compose up -d
 */
const fs   = require('fs')
const path = require('path')
const zlib = require('zlib')

const ROOT       = path.join(__dirname, '..')
const DB_PATH    = process.env.DB_PATH || path.join(ROOT, 'cursus.db')
const BACKUP_DIR = process.env.BACKUP_DIR || path.join(path.dirname(DB_PATH), 'backups')

const BACKUP_PATTERN = /^cursus-.*\.db$/

function fail(message) {
  console.error(`ERREUR : ${message}`)
  process.exit(1)
}

function listBackups() {
  if (!fs.existsSync(BACKUP_DIR)) return []
  return fs.readdirSync(BACKUP_DIR).filter(f => BACKUP_PATTERN.test(f)).sort()
}

function cmdList() {
  console.log(`Base cible : ${DB_PATH}`)
  const files = listBackups()
  if (!files.length) {
    console.log(`Aucune sauvegarde cursus-*.db dans ${BACKUP_DIR}`)
  } else {
    console.log(`Sauvegardes dans ${BACKUP_DIR} :`)
    for (const f of files) {
      const stat = fs.statSync(path.join(BACKUP_DIR, f))
      console.log(`  ${f}  (${(stat.size / 1024).toFixed(0)} Ko, ${stat.mtime.toISOString()})`)
    }
  }
  console.log(`
Restaurer : node scripts/restore-db.js latest | <fichier>   (serveur arrete)`)
}

/** Trouve le fichier a restaurer : "latest", un nom du dossier, ou un chemin. */
function resolveSource(arg) {
  if (arg === 'latest') {
    const files = listBackups()
    if (!files.length) fail(`aucune sauvegarde dans ${BACKUP_DIR}`)
    return path.join(BACKUP_DIR, files[files.length - 1])
  }
  const inDir = path.join(BACKUP_DIR, path.basename(arg))
  if (path.basename(arg) === arg && fs.existsSync(inDir)) return inDir
  if (fs.existsSync(arg)) return path.resolve(arg)
  fail(`sauvegarde introuvable : ${arg}`)
}

/** Copie (et decompresse si .gz) la sauvegarde vers un fichier temporaire. */
function stage(source, tmpPath) {
  if (source.endsWith('.gz')) {
    fs.writeFileSync(tmpPath, zlib.gunzipSync(fs.readFileSync(source)))
  } else {
    fs.copyFileSync(source, tmpPath)
  }
}

/**
 * Verifie la sauvegarde avant de l'installer. better-sqlite3 peut etre compile
 * pour Electron sur un poste de dev : dans ce cas on previent sans bloquer.
 */
function checkIntegrity(file) {
  let Database
  try {
    Database = require('better-sqlite3')
    new Database(':memory:').close()
  } catch {
    console.warn('  better-sqlite3 indisponible ici (compile pour Electron ?) : integrite non verifiee.')
    return
  }
  const db = new Database(file, { readonly: true, fileMustExist: true })
  try {
    const result = db.pragma('integrity_check', { simple: true })
    if (result !== 'ok') throw new Error(`integrity_check : ${result}`)
    const version = db.pragma('user_version', { simple: true })
    console.log(`  Integrite : ok (schema v${version})`)
  } finally {
    db.close()
  }
}

/** Horodatage dont aucune copie de cote n'existe deja (jamais d'ecrasement). */
function uniqueStamp() {
  const base = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  for (let n = 1; ; n++) {
    const stamp = n === 1 ? base : `${base}-${n}`
    if (!fs.existsSync(`${DB_PATH}.avant-restauration-${stamp}`)) return stamp
  }
}

function cmdRestore(arg) {
  const source = resolveSource(arg)
  const stamp  = uniqueStamp()
  const tmp    = `${DB_PATH}.restauration-${stamp}`

  console.log(`Sauvegarde : ${source}`)
  console.log(`Base cible : ${DB_PATH}`)

  try {
    stage(source, tmp)
    checkIntegrity(tmp)
  } catch (err) {
    fs.rmSync(tmp, { force: true })
    fail(`sauvegarde inutilisable (${err.message}). Base actuelle intacte.`)
  }

  // La base actuelle et ses fichiers WAL/SHM sont mis de cote, pas supprimes
  for (const ext of ['', '-wal', '-shm']) {
    const src = DB_PATH + ext
    if (fs.existsSync(src)) {
      const dst = `${DB_PATH}.avant-restauration-${stamp}${ext}`
      fs.renameSync(src, dst)
      console.log(`  ${path.basename(src)} -> ${path.basename(dst)}`)
    }
  }
  fs.renameSync(tmp, DB_PATH)
  console.log('Base restauree. Relancer le serveur.')
}

const arg = process.argv[2]
if (!arg || arg === '--list' || arg === '-l') cmdList()
else if (arg === '--help' || arg === '-h') console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0])
else cmdRestore(arg)
