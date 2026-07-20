import { describe, it, expect } from 'vitest'
import { emptyData, type AppData, type Note, type Personne } from './model'
import { noteActuelle, jamaisNotees, tiragePondere } from './selectors'

function personne(id: string, nom: string, createdAt = '2026-01-01T00:00:00.000Z'): Personne {
  return { id, nom, tags: [], createdAt }
}
function note(id: string, personneId: string, valeur: number, date: string): Note {
  return { id, personneId, valeur, date }
}
function data(personnes: Personne[], notes: Note[]): AppData {
  return { ...emptyData(), personnes, notes }
}

describe('noteActuelle', () => {
  it('retourne la note la plus récente de la personne', () => {
    const d = data(
      [personne('a', 'Alice')],
      [
        note('n1', 'a', 5, '2026-01-01T00:00:00.000Z'),
        note('n2', 'a', 2, '2026-06-01T00:00:00.000Z'),
        note('n3', 'a', 8, '2026-03-01T00:00:00.000Z'),
      ],
    )
    expect(noteActuelle(d, 'a')?.valeur).toBe(2)
  })

  it('à date identique, la note appendée en dernier gagne (append-only)', () => {
    const d = data(
      [personne('a', 'Alice')],
      [
        note('n1', 'a', 5, '2026-06-01T00:00:00.000Z'),
        note('n2', 'a', 2, '2026-06-01T00:00:00.000Z'),
      ],
    )
    expect(noteActuelle(d, 'a')?.id).toBe('n2')
  })

  it('undefined si jamais notée', () => {
    expect(noteActuelle(data([personne('a', 'Alice')], []), 'a')).toBeUndefined()
  })
})

describe('jamaisNotees', () => {
  it('retourne les personnes sans note, triées par ancienneté d’ajout', () => {
    const d = data(
      [
        personne('b', 'Bob', '2026-02-01T00:00:00.000Z'),
        personne('a', 'Alice', '2026-01-01T00:00:00.000Z'),
        personne('c', 'Chloé', '2026-03-01T00:00:00.000Z'),
      ],
      [note('n1', 'c', 4, '2026-03-02T00:00:00.000Z')],
    )
    expect(jamaisNotees(d).map((p) => p.nom)).toEqual(['Alice', 'Bob'])
  })
})

describe('tiragePondere', () => {
  const now = new Date('2026-07-01T00:00:00.000Z')

  it('exclut les jamais-notés et undefined si personne d’éligible', () => {
    expect(tiragePondere(data([personne('a', 'Alice')], []), now)).toBeUndefined()
  })

  it('favorise la note la plus ancienne (poids ∝ ancienneté)', () => {
    // Alice notée il y a ~6 mois, Bob hier → poids Alice >> Bob.
    const d = data(
      [personne('a', 'Alice'), personne('b', 'Bob')],
      [
        note('n1', 'a', 3, '2026-01-01T00:00:00.000Z'),
        note('n2', 'b', 3, '2026-06-30T00:00:00.000Z'),
      ],
    )
    // random très bas → tombe dans le premier segment (le plus lourd : Alice)
    expect(tiragePondere(d, now, () => 0.0)?.nom).toBe('Alice')
    // random très haut → dernier segment (Bob)
    expect(tiragePondere(d, now, () => 0.999999)?.nom).toBe('Bob')
    // ~99,4 % du poids total est sur Alice : random à 0.9 reste sur Alice
    expect(tiragePondere(d, now, () => 0.9)?.nom).toBe('Alice')
  })

  it('se base sur la DERNIÈRE note de chaque personne', () => {
    const d = data(
      [personne('a', 'Alice'), personne('b', 'Bob')],
      [
        note('n1', 'a', 3, '2026-01-01T00:00:00.000Z'),
        note('n2', 'a', 3, '2026-06-30T23:59:59.000Z'), // re-notée hier → poids quasi nul
        note('n3', 'b', 3, '2026-02-01T00:00:00.000Z'),
      ],
    )
    expect(tiragePondere(d, now, () => 0.5)?.nom).toBe('Bob')
  })
})
