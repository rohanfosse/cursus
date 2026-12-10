// ─── Lecture d'un CSV d'etudiants ────────────────────────────────────────────
// Format documente dans la modale d'import : une ligne d'en-tete (name;email;
// password, ou nom/mail/mdp), separateur ; ou ,. Le serveur lit les cles par
// nom de colonne (server/db/models/students.js, bulkImportStudents).
//
// Module sans dependance Electron : utilise par le preload et par le shim web,
// pour que l'appli de bureau et le navigateur lisent un fichier de la meme facon
// (le preload decoupait sur la virgule en supposant nom,prenom,email et
// envoyait une cle que le serveur ne lisait pas : l'import par fichier
// echouait sur le bureau).

export type StudentCsvResult =
  | { ok: true; rows: Record<string, string>[] }
  | { ok: false; error: string }

const unquote = (v: string) => v.trim().replace(/^"|"$/g, '').trim()

export function parseStudentCsv(text: string): StudentCsvResult {
  const raw   = text.replace(/^\uFEFF/, '')
  const lines = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(l => l.trim())
  if (lines.length < 2) return { ok: false, error: 'Fichier CSV vide ou sans données.' }

  const sep     = lines[0].includes(';') ? ';' : ','
  const headers = lines[0].split(sep).map(h => unquote(h).toLowerCase())
  if (!headers.some(h => h === 'name' || h === 'nom') || !headers.some(h => h === 'email' || h === 'mail')) {
    return { ok: false, error: 'En-tête attendu : name;email;password (la colonne password est facultative).' }
  }

  const rows: Record<string, string>[] = []
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(sep).map(unquote)
    const row: Record<string, string> = {}
    headers.forEach((h, j) => { row[h] = cols[j] ?? '' })
    rows.push(row)
  }
  return { ok: true, rows }
}
