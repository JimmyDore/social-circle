import { emptyData, type AppData } from './model'

const KEY = 'cercle-social:v1'

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

export function loadData(storage: StorageLike = localStorage): AppData {
  const raw = storage.getItem(KEY)
  if (raw === null) return emptyData()
  try {
    const parsed = JSON.parse(raw) as Partial<AppData> | null
    if (
      parsed?.version !== 1 ||
      !Array.isArray(parsed.personnes) ||
      !Array.isArray(parsed.notes)
    ) {
      return emptyData()
    }
    return {
      version: 1,
      lang: parsed.lang === 'en' ? 'en' : 'fr',
      personnes: parsed.personnes,
      notes: parsed.notes,
    }
  } catch {
    return emptyData()
  }
}

export function saveData(data: AppData, storage: StorageLike = localStorage): void {
  storage.setItem(KEY, JSON.stringify(data))
}
