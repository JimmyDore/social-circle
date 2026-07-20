export interface Personne {
  id: string
  nom: string
  tags: string[]
  createdAt: string // ISO
}

export interface Note {
  id: string
  personneId: string
  valeur: number // 1..10 — distance, append-only
  date: string // ISO
}

export type Lang = 'fr' | 'en'

export interface AppData {
  version: 1
  lang: Lang
  personnes: Personne[]
  notes: Note[]
}

export function emptyData(): AppData {
  return { version: 1, lang: 'fr', personnes: [], notes: [] }
}

export function creerPersonne(nom: string, now: Date = new Date()): Personne {
  return { id: crypto.randomUUID(), nom, tags: [], createdAt: now.toISOString() }
}

export function estPersonneValide(x: unknown): x is Personne {
  if (typeof x !== 'object' || x === null) return false
  const p = x as Record<string, unknown>
  return (
    typeof p.id === 'string' &&
    typeof p.nom === 'string' &&
    Array.isArray(p.tags) &&
    p.tags.every((tag) => typeof tag === 'string') &&
    typeof p.createdAt === 'string'
  )
}

export function estNoteValide(x: unknown): x is Note {
  if (typeof x !== 'object' || x === null) return false
  const n = x as Record<string, unknown>
  return (
    typeof n.id === 'string' &&
    typeof n.personneId === 'string' &&
    typeof n.valeur === 'number' &&
    Number.isInteger(n.valeur) &&
    n.valeur >= 1 &&
    n.valeur <= 10 &&
    typeof n.date === 'string'
  )
}

/** Valide un AppData complet (forme top-level ET chaque élément). Retourne null si invalide. */
export function validerAppData(parsed: unknown): AppData | null {
  if (typeof parsed !== 'object' || parsed === null) return null
  const d = parsed as Partial<AppData>
  if (d.version !== 1 || !Array.isArray(d.personnes) || !Array.isArray(d.notes)) return null
  if (!d.personnes.every(estPersonneValide) || !d.notes.every(estNoteValide)) return null
  return {
    version: 1,
    lang: d.lang === 'en' ? 'en' : 'fr',
    personnes: d.personnes,
    notes: d.notes,
  }
}

export function creerNote(personneId: string, valeur: number, now: Date = new Date()): Note {
  return { id: crypto.randomUUID(), personneId, valeur, date: now.toISOString() }
}
