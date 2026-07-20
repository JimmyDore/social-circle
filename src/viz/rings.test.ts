import { describe, it, expect } from 'vitest'
import { placerAngles, type PersonnePlacee } from './rings'

function p(nom: string, valeur: number): PersonnePlacee {
  return { nom, valeur, tags: [] }
}

describe('placerAngles', () => {
  it('répartit les personnes du même anneau à angles réguliers', () => {
    const places = placerAngles([p('A', 3), p('B', 3), p('C', 3), p('D', 7)])
    const anneaux3 = places.filter((x) => x.valeur === 3).map((x) => x.angle)
    expect(anneaux3).toHaveLength(3)
    const ecart1 = (anneaux3[1] - anneaux3[0] + 2 * Math.PI) % (2 * Math.PI)
    const ecart2 = (anneaux3[2] - anneaux3[1] + 2 * Math.PI) % (2 * Math.PI)
    expect(ecart1).toBeCloseTo((2 * Math.PI) / 3, 5)
    expect(ecart2).toBeCloseTo((2 * Math.PI) / 3, 5)
  })

  it('conserve toutes les personnes', () => {
    expect(placerAngles([p('A', 1), p('B', 10)])).toHaveLength(2)
  })
})
