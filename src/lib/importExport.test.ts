import { describe, it, expect } from 'vitest'
import { emptyData, type AppData } from './model'
import { exporter, parseImport, fusionner } from './importExport'

const alice = { id: 'a', nom: 'Alice', tags: ['amis'], createdAt: '2026-01-01T00:00:00.000Z' }
const bob = { id: 'b', nom: 'Bob', tags: [], createdAt: '2026-02-01T00:00:00.000Z' }
const n1 = { id: 'n1', personneId: 'a', valeur: 2, date: '2026-01-02T00:00:00.000Z' }
const n2 = { id: 'n2', personneId: 'a', valeur: 4, date: '2026-03-02T00:00:00.000Z' }

function data(overrides: Partial<AppData>): AppData {
  return { ...emptyData(), ...overrides }
}

describe('exporter / parseImport', () => {
  it('aller-retour fidèle, avec exportedAt', () => {
    const d = data({ personnes: [alice], notes: [n1] })
    const json = exporter(d, new Date('2026-07-20T12:00:00Z'))
    expect(JSON.parse(json).exportedAt).toBe('2026-07-20T12:00:00.000Z')
    expect(parseImport(json)).toEqual(d)
  })

  it('rejette JSON invalide et format inconnu', () => {
    expect(() => parseImport('{nope')).toThrowError('invalid-json')
    expect(() => parseImport('{"version":2,"personnes":[],"notes":[]}')).toThrowError('invalid-format')
    expect(() => parseImport('{"version":1,"personnes":"x","notes":[]}')).toThrowError('invalid-format')
  })

  it('rejette les notes hors 1..10, non entières ou malformées', () => {
    const avecNote = (n: unknown) =>
      JSON.stringify({ version: 1, personnes: [], notes: [n] })
    expect(() => parseImport(avecNote({ ...n1, valeur: 42 }))).toThrowError('invalid-format')
    expect(() => parseImport(avecNote({ ...n1, valeur: 0 }))).toThrowError('invalid-format')
    expect(() => parseImport(avecNote({ ...n1, valeur: 5.5 }))).toThrowError('invalid-format')
    const { date: _date, ...sansDate } = n1
    expect(() => parseImport(avecNote(sansDate))).toThrowError('invalid-format')
    expect(() => parseImport(avecNote('pas-un-objet'))).toThrowError('invalid-format')
  })

  it('rejette les personnes malformées', () => {
    const avecPersonne = (p: unknown) =>
      JSON.stringify({ version: 1, personnes: [p], notes: [] })
    const { createdAt: _c, ...sansCreatedAt } = alice
    expect(() => parseImport(avecPersonne(sansCreatedAt))).toThrowError('invalid-format')
    expect(() => parseImport(avecPersonne({ ...alice, tags: 'amis' }))).toThrowError('invalid-format')
    expect(() => parseImport(avecPersonne({ ...alice, tags: [1] }))).toThrowError('invalid-format')
    expect(() => parseImport(avecPersonne(null))).toThrowError('invalid-format')
  })
})

describe('fusionner', () => {
  it('union des personnes et des notes par id, sans doublon', () => {
    const current = data({ personnes: [alice], notes: [n1] })
    const incoming = data({ personnes: [alice, bob], notes: [n1, n2] })
    const merged = fusionner(current, incoming)
    expect(merged.personnes.map((p) => p.id).sort()).toEqual(['a', 'b'])
    expect(merged.notes.map((n) => n.id).sort()).toEqual(['n1', 'n2'])
  })

  it('personne en conflit : l’existant gagne, tags fusionnés', () => {
    const current = data({ personnes: [{ ...alice, nom: 'Alice L.', tags: ['amis'] }] })
    const incoming = data({ personnes: [{ ...alice, nom: 'Alice', tags: ['boulot'] }] })
    const merged = fusionner(current, incoming)
    expect(merged.personnes).toHaveLength(1)
    expect(merged.personnes[0].nom).toBe('Alice L.')
    expect(merged.personnes[0].tags.sort()).toEqual(['amis', 'boulot'])
  })

  it('conserve la langue courante et ne perd aucune note existante', () => {
    const current = data({ lang: 'en', notes: [n1] })
    const merged = fusionner(current, data({ lang: 'fr', notes: [n2] }))
    expect(merged.lang).toBe('en')
    expect(merged.notes.map((n) => n.id).sort()).toEqual(['n1', 'n2'])
  })
})
