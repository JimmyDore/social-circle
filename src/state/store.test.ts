import { describe, it, expect } from 'vitest'
import { emptyData, creerPersonne, creerNote, type AppData } from '../lib/model'
import { reducer } from './store'

function withAlice(): { state: AppData; aliceId: string } {
  const alice = creerPersonne('Alice')
  const state = reducer(emptyData(), { type: 'ajouterPersonnes', personnes: [alice] })
  return { state, aliceId: alice.id }
}

describe('reducer', () => {
  it('ajouterPersonnes ajoute sans toucher au reste', () => {
    const { state } = withAlice()
    expect(state.personnes).toHaveLength(1)
    expect(state.notes).toEqual([])
  })

  it('ajouterNote est append-only : re-noter n’écrase jamais', () => {
    const { state, aliceId } = withAlice()
    const s1 = reducer(state, { type: 'ajouterNote', note: creerNote(aliceId, 3) })
    const s2 = reducer(s1, { type: 'ajouterNote', note: creerNote(aliceId, 7) })
    expect(s2.notes).toHaveLength(2)
    expect(s2.notes[0]).toEqual(s1.notes[0]) // la note passée est intacte
  })

  it('ajouterNote rejette les valeurs hors 1..10 ou non entières', () => {
    const { state, aliceId } = withAlice()
    for (const valeur of [0, 11, 5.5, -1]) {
      expect(reducer(state, { type: 'ajouterNote', note: creerNote(aliceId, valeur) })).toBe(state)
    }
  })

  it('definirTags remplace les tags sans toucher aux notes', () => {
    const { state, aliceId } = withAlice()
    const s1 = reducer(state, { type: 'ajouterNote', note: creerNote(aliceId, 3) })
    const s2 = reducer(s1, { type: 'definirTags', personneId: aliceId, tags: ['famille'] })
    expect(s2.personnes[0].tags).toEqual(['famille'])
    expect(s2.notes).toEqual(s1.notes)
  })

  it('changerLangue', () => {
    expect(reducer(emptyData(), { type: 'changerLangue', lang: 'en' }).lang).toBe('en')
  })

  it('remplacer écrase tout, fusionnerImport unionne', () => {
    const { state, aliceId } = withAlice()
    const s1 = reducer(state, { type: 'ajouterNote', note: creerNote(aliceId, 3) })
    const incoming: AppData = { ...emptyData(), personnes: [creerPersonne('Bob')] }
    expect(reducer(s1, { type: 'remplacer', data: incoming })).toEqual(incoming)
    const merged = reducer(s1, { type: 'fusionnerImport', data: incoming })
    expect(merged.personnes).toHaveLength(2)
    expect(merged.notes).toHaveLength(1)
  })
})
