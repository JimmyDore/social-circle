import { describe, it, expect } from 'vitest'
import { t, messages } from './i18n'

describe('i18n', () => {
  it('traduit en fr et en', () => {
    expect(t('fr', 'home.add')).toBe('Ajouter des personnes')
    expect(t('en', 'home.add')).toBe('Add people')
  })

  it('fr et en ont exactement les mêmes clés', () => {
    expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.fr).sort())
  })
})
