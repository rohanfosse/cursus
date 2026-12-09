#!/usr/bin/env node
// ─── Vérification des dépendances runtime avant le build ─────────────────────
// Usage : node scripts/check-runtime-deps.js
// Échoue avec exit(1) si un module nécessaire au processus main est manquant
// ou si le binaire natif de better-sqlite3 ne se charge pas.

const path = require('path')
const fs   = require('fs')

// Modules réellement requis par le processus main Electron au runtime
// (tout le reste est bundlé par Vite dans out/renderer/)
const RUNTIME_DEPS = [
  'better-sqlite3',
  'bcryptjs',
]

let ok = true

for (const dep of RUNTIME_DEPS) {
  const depPath = path.join(__dirname, '..', 'node_modules', dep)
  if (!fs.existsSync(depPath)) {
    console.error(`[check-runtime-deps] MANQUANT : ${dep}`)
    console.error(`  → Lancez : npm install ${dep}`)
    ok = false
  } else {
    const pkg = JSON.parse(fs.readFileSync(path.join(depPath, 'package.json'), 'utf8'))
    console.log(`[check-runtime-deps] OK  ${dep}@${pkg.version}`)
  }
}

// better-sqlite3 (N-API) : le binaire precompile de la plateforme sert aussi
// bien a Node qu'a Electron. Le charger ici prouve qu'il est utilisable.
if (ok) {
  try {
    const Database = require('better-sqlite3')
    const db = new Database(':memory:')
    const { v } = db.prepare('SELECT sqlite_version() AS v').get()
    db.close()
    const compile = path.join(__dirname, '..', 'node_modules', 'better-sqlite3', 'build', 'Release')
    const origine = fs.existsSync(compile) ? 'compile localement' : `precompile ${process.platform}-${process.arch}`
    console.log(`[check-runtime-deps] OK  better-sqlite3 natif (${origine}, SQLite ${v})`)
  } catch (err) {
    console.error(`[check-runtime-deps] ECHEC : better-sqlite3 ne se charge pas (${err.message})`)
    ok = false
  }
}

if (!ok) {
  process.exit(1)
} else {
  console.log('[check-runtime-deps] Toutes les dépendances runtime sont présentes.')
}
