// ─── Telechargement d'un fichier genere dans la page ─────────────────────────
// Fonctionne dans le navigateur comme dans Electron (l'ancre declenche le
// telechargement natif).

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.style.display = 'none'
  // Append au DOM : Firefox exige que l'ancre soit dans le document pour que .click() déclenche.
  document.body.appendChild(a)
  try {
    a.click()
  } finally {
    document.body.removeChild(a)
    // Revoke différé : certains navigateurs annulent le download si revoke sync.
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }
}
