import { describe, it, expect } from 'vitest'
import { emptyData, type AppData } from '../lib/model'
import { seriesDepuis } from './timeline'

const d: AppData = {
  ...emptyData(),
  personnes: [
    { id: 'a', nom: 'Alice', tags: [], createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'b', nom: 'Bob', tags: [], createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'c', nom: 'Chloé', tags: [], createdAt: '2026-01-01T00:00:00.000Z' }, // jamais notée
  ],
  notes: [
    { id: 'n2', personneId: 'a', valeur: 4, date: '2026-06-01T00:00:00.000Z' },
    { id: 'n1', personneId: 'a', valeur: 2, date: '2026-01-02T00:00:00.000Z' },
    { id: 'n3', personneId: 'b', valeur: 8, date: '2026-02-01T00:00:00.000Z' },
  ],
}

describe('seriesDepuis', () => {
  it('une série par personne notée, points triés par date', () => {
    const series = seriesDepuis(d)
    expect(series.map((s) => s.nom).sort()).toEqual(['Alice', 'Bob'])
    const alice = series.find((s) => s.nom === 'Alice')!
    expect(alice.points.map((p) => p.valeur)).toEqual([2, 4])
  })

  it('filtre sur une personne si demandé', () => {
    expect(seriesDepuis(d, 'b').map((s) => s.nom)).toEqual(['Bob'])
  })
})
