// Prepare le poste de dev pour l'application de bureau.
//
// - better-sqlite3 (v13+, N-API) fournit un binaire precompile qui marche tel
//   quel sous Node comme sous Electron : plus de recompilation a faire.
// - Electron (v42+) ne telecharge plus son binaire a l'installation, or
//   electron-vite (npm run dev) le lit directement sans le telecharger : on le
//   recupere ici s'il manque.
//
// Sans Electron (image Docker du serveur, installee sans devDependencies),
// rien a faire. En CI, npm ci --ignore-scripts saute ce script : la CI ne lance
// pas Electron, et electron-builder telecharge sa propre copie.
const { execFileSync } = require('child_process')
const fs = require('fs')
const path = require('path')

let electronDir
try {
  electronDir = path.dirname(require.resolve('electron/package.json'))
} catch {
  console.log('[postinstall] Electron absent : rien a preparer.')
  process.exit(0)
}

if (fs.existsSync(path.join(electronDir, 'path.txt'))) {
  console.log('[postinstall] Binaire Electron deja present.')
  process.exit(0)
}

console.log('[postinstall] Telechargement du binaire Electron...')
try {
  execFileSync(process.execPath, [path.join(electronDir, 'install.js')], { stdio: 'inherit' })
} catch (err) {
  // On ne bloque pas npm install : seule l'application de bureau en a besoin.
  console.warn(`[postinstall] ECHEC du telechargement (${err.message}). Relancer : npx install-electron --no`)
}
