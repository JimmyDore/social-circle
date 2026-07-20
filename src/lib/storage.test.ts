import { describe, it, expect } from 'vitest'
import { emptyData, creerPersonne, creerNote } from './model'
import { loadData, saveData, type StorageLike } from './storage'

function fakeStorage(initial?: Record<string, string>): StorageLike & { dump: () => Map<string, string> } {
  const m = new Map<string, string>(Object.entries(initial ?? {}))
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    dump: () => m,
  }
}

describe('model', () => {
  it('emptyData est versionné, fr, vide', () => {
    expect(emptyData()).toEqual({ version: 1, lang: 'fr', personnes: [], notes: [] })
  })

  it('creerPersonne génère id unique et createdAt ISO', () => {
    const now = new Date('2026-07-20T10:00:00Z')
    const p = creerPersonne('Alice', now)
    expect(p.nom).toBe('Alice')
    expect(p.tags).toEqual([])
    expect(p.createdAt).toBe('2026-07-20T10:00:00.000Z')
    expect(p.id).not.toBe(creerPersonne('Alice', now).id)
  })

  it('creerNote porte personneId, valeur, date ISO', () => {
    const n = creerNote('pid', 3, new Date('2026-07-20T10:00:00Z'))
    expect(n).toMatchObject({ personneId: 'pid', valeur: 3, date: '2026-07-20T10:00:00.000Z' })
  })
})

describe('storage', () => {
  it('loadData sans donnée retourne emptyData', () => {
    expect(loadData(fakeStorage())).toEqual(emptyData())
  })

  it('save puis load fait un aller-retour fidèle', () => {
    const s = fakeStorage()
    const data = emptyData()
    data.personnes.push(creerPersonne('Alice'))
    data.notes.push(creerNote(data.personnes[0].id, 2))
    saveData(data, s)
    expect(loadData(s)).toEqual(data)
  })

  it('écrit sous la clé cercle-social:v1', () => {
    const s = fakeStorage()
    saveData(emptyData(), s)
    expect(s.dump().has('cercle-social:v1')).toBe(true)
  })

  it('JSON corrompu ou version inconnue → emptyData sans crash', () => {
    expect(loadData(fakeStorage({ 'cercle-social:v1': '{oops' }))).toEqual(emptyData())
    expect(loadData(fakeStorage({ 'cercle-social:v1': '{"version":99}' }))).toEqual(emptyData())
  })

  it('payload invalide → préservé sous la clé de backup (jamais perdu)', () => {
    for (const raw of ['{oops', '{"version":99}']) {
      const s = fakeStorage({ 'cercle-social:v1': raw })
      loadData(s)
      expect(s.dump().get('cercle-social:v1:backup')).toBe(raw)
    }
  })

  it('éléments malformés → emptyData + backup (pas de crash différé au reload)', () => {
    const raw = JSON.stringify({
      version: 1,
      lang: 'fr',
      personnes: [{ id: 'a', nom: 'Alice' }], // sans tags ni createdAt
      notes: [{ id: 'n1', personneId: 'a', valeur: 42, date: 'x' }],
    })
    const s = fakeStorage({ 'cercle-social:v1': raw })
    expect(loadData(s)).toEqual(emptyData())
    expect(s.dump().get('cercle-social:v1:backup')).toBe(raw)
  })

  it('payload valide → pas de backup créé', () => {
    const s = fakeStorage()
    saveData(emptyData(), s)
    loadData(s)
    expect(s.dump().has('cercle-social:v1:backup')).toBe(false)
  })
})
