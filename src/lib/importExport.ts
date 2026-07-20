import type { AppData } from './model'

export interface ExportFile extends AppData {
  exportedAt: string
}

export function exporter(data: AppData, now: Date = new Date()): string {
  const file: ExportFile = { ...data, exportedAt: now.toISOString() }
  return JSON.stringify(file, null, 2)
}

export function parseImport(json: string): AppData {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error('invalid-json')
  }
  const d = parsed as Partial<AppData> | null
  if (d?.version !== 1 || !Array.isArray(d.personnes) || !Array.isArray(d.notes)) {
    throw new Error('invalid-format')
  }
  return {
    version: 1,
    lang: d.lang === 'en' ? 'en' : 'fr',
    personnes: d.personnes,
    notes: d.notes,
  }
}

export function fusionner(current: AppData, incoming: AppData): AppData {
  const personnes = new Map(current.personnes.map((p) => [p.id, p]))
  for (const p of incoming.personnes) {
    const existante = personnes.get(p.id)
    personnes.set(
      p.id,
      existante ? { ...existante, tags: [...new Set([...existante.tags, ...p.tags])] } : p,
    )
  }
  const notes = new Map(current.notes.map((n) => [n.id, n]))
  for (const n of incoming.notes) {
    if (!notes.has(n.id)) notes.set(n.id, n)
  }
  return {
    version: 1,
    lang: current.lang,
    personnes: [...personnes.values()],
    notes: [...notes.values()],
  }
}
