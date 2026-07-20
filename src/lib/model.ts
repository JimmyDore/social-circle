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

export function creerNote(personneId: string, valeur: number, now: Date = new Date()): Note {
  return { id: crypto.randomUUID(), personneId, valeur, date: now.toISOString() }
}
