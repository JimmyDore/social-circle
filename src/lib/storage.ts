import { emptyData, validerAppData, type AppData } from './model'

const KEY = 'cercle-social:v1'
const BACKUP_KEY = 'cercle-social:v1:backup'

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

export function loadData(storage: StorageLike = localStorage): AppData {
  const raw = storage.getItem(KEY)
  if (raw === null) return emptyData()
  try {
    const data = validerAppData(JSON.parse(raw))
    if (data !== null) return data
  } catch {
    // JSON illisible — traité comme payload invalide ci-dessous.
  }
  // Payload corrompu ou version inconnue : on le préserve sous une clé de
  // backup avant de repartir de zéro, car StoreProvider sauvegarde dès le
  // montage et écraserait sinon définitivement des données récupérables
  // (ou issues d'une version future de l'app).
  storage.setItem(BACKUP_KEY, raw)
  return emptyData()
}

export function saveData(data: AppData, storage: StorageLike = localStorage): void {
  storage.setItem(KEY, JSON.stringify(data))
}
