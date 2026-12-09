// Recompile better-sqlite3 pour l'ABI d'Electron quand Electron est installe
// (poste de dev, CI de release). Sans Electron (image Docker du serveur,
// installe sans devDependencies), le binaire Node standard convient : rien a faire.
const { execFileSync } = require('child_process')
const path = require('path')

// Chemin direct : le champ "exports" de @electron/rebuild interdit require.resolve
const REBUILD_CLI = path.join(__dirname, '..', 'node_modules', '@electron', 'rebuild', 'lib', 'cli.js')

let electronInstalled = true
try {
  require.resolve('electron')
} catch {
  electronInstalled = false
}

if (!electronInstalled) {
  console.log('[postinstall] Electron absent : better-sqlite3 reste compile pour Node.')
} else {
  console.log('[postinstall] Electron present : recompilation de better-sqlite3 pour Electron...')
  try {
    execFileSync(process.execPath, [REBUILD_CLI, '-f', '-w', 'better-sqlite3'], {
      stdio: 'inherit',
    })
  } catch (err) {
    // On ne bloque pas npm install, mais l'application de bureau ne pourra
    // pas ouvrir la base tant que la recompilation n'aura pas reussi.
    console.warn(`[postinstall] ECHEC de la recompilation (${err.message}). Relancer : npm run rebuild`)
  }
}
