import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react'
import type { AppData, Lang, Note, Personne } from '../lib/model'
import { fusionner } from '../lib/importExport'
import { loadData, saveData } from '../lib/storage'

export type Action =
  | { type: 'ajouterPersonnes'; personnes: Personne[] }
  | { type: 'ajouterNote'; note: Note }
  | { type: 'definirTags'; personneId: string; tags: string[] }
  | { type: 'changerLangue'; lang: Lang }
  | { type: 'remplacer'; data: AppData }
  | { type: 'fusionnerImport'; data: AppData }

export function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'ajouterPersonnes':
      return { ...state, personnes: [...state.personnes, ...action.personnes] }
    case 'ajouterNote': {
      const { valeur } = action.note
      if (!Number.isInteger(valeur) || valeur < 1 || valeur > 10) return state
      // Append-only : on n'écrase ni ne supprime jamais une note passée.
      return { ...state, notes: [...state.notes, action.note] }
    }
    case 'definirTags':
      return {
        ...state,
        personnes: state.personnes.map((p) =>
          p.id === action.personneId ? { ...p, tags: action.tags } : p,
        ),
      }
    case 'changerLangue':
      return { ...state, lang: action.lang }
    case 'remplacer':
      return action.data
    case 'fusionnerImport':
      return fusionner(state, action.data)
  }
}

interface StoreValue {
  data: AppData
  dispatch: Dispatch<Action>
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, () => loadData())
  useEffect(() => {
    saveData(data)
  }, [data])
  return <StoreContext.Provider value={{ data, dispatch }}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext)
  if (!value) throw new Error('useStore doit être utilisé sous <StoreProvider>')
  return value
}
