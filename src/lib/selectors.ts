import type { AppData, Note, Personne } from './model'

export function noteActuelle(data: AppData, personneId: string): Note | undefined {
  let latest: Note | undefined
  for (const n of data.notes) {
    if (n.personneId !== personneId) continue
    // >= : à date identique, la note appendée en dernier gagne (sémantique append-only).
    if (!latest || n.date >= latest.date) latest = n
  }
  return latest
}

export function jamaisNotees(data: AppData): Personne[] {
  const notees = new Set(data.notes.map((n) => n.personneId))
  return data.personnes
    .filter((p) => !notees.has(p.id))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function tiragePondere(
  data: AppData,
  now: Date,
  random: () => number = Math.random,
): Personne | undefined {
  const candidats = data.personnes.flatMap((p) => {
    const note = noteActuelle(data, p.id)
    if (!note) return []
    const poids = Math.max(1, now.getTime() - new Date(note.date).getTime())
    return [{ p, poids }]
  })
  if (candidats.length === 0) return undefined
  const total = candidats.reduce((somme, c) => somme + c.poids, 0)
  let r = random() * total
  for (const c of candidats) {
    r -= c.poids
    if (r <= 0) return c.p
  }
  return candidats[candidats.length - 1].p
}
