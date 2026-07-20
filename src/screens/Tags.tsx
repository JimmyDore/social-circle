import { useEffect, useState } from 'react'
import type { Go, Screen } from '../App'
import { useStore } from '../state/store'
import { t, type MsgKey } from '../lib/i18n'
import type { Lang } from '../lib/model'

// Valeurs STOCKÉES (stables quelle que soit la langue) ; le libellé affiché est localisé.
const PREDEFINIS = ['famille', 'boulot', 'amis'] as const

const LIBELLES: Record<string, MsgKey> = {
  famille: 'tags.predef.famille',
  boulot: 'tags.predef.boulot',
  amis: 'tags.predef.amis',
}

function libelle(lang: Lang, tag: string): string {
  return tag in LIBELLES ? t(lang, LIBELLES[tag]) : tag
}

export default function Tags({ go, screen }: { go: Go; screen: Extract<Screen, { name: 'tags' }> }) {
  const { data, dispatch } = useStore()
  const lang = data.lang
  const [index, setIndex] = useState(screen.index)
  const [libre, setLibre] = useState('')

  const id = screen.ids[index]
  const personne = data.personnes.find((p) => p.id === id)

  // Redirection hors rendu : appeler go() (setState du Router) pendant le rendu
  // déclencherait « Cannot update a component while rendering a different component ».
  useEffect(() => {
    if (!personne) go({ name: 'home' })
  }, [personne, go])

  if (!personne) return null

  const dernier = index + 1 >= screen.ids.length

  function basculer(tag: string) {
    if (!personne) return
    const tags = personne.tags.includes(tag)
      ? personne.tags.filter((t_) => t_ !== tag)
      : [...personne.tags, tag]
    dispatch({ type: 'definirTags', personneId: personne.id, tags })
  }

  function ajouterLibre() {
    const propre = libre.trim().toLowerCase()
    if (!propre || !personne || personne.tags.includes(propre)) {
      setLibre('')
      return
    }
    dispatch({ type: 'definirTags', personneId: personne.id, tags: [...personne.tags, propre] })
    setLibre('')
  }

  function suivant() {
    setLibre('')
    if (dernier) go({ name: 'home' })
    else setIndex(index + 1)
  }

  const tous = [...new Set([...PREDEFINIS, ...personne.tags])]

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6">
      <h2 className="mb-1 text-3xl font-light">{personne.nom}</h2>
      <p className="mb-2 text-lg text-zinc-400">{t(lang, 'tags.title')}</p>
      <p className="mb-8 text-xs text-zinc-600">{t(lang, 'tags.hint')}</p>

      <div className="mb-6 flex flex-wrap justify-center gap-2">
        {tous.map((tag) => (
          <button
            key={tag}
            onClick={() => basculer(tag)}
            className={
              personne.tags.includes(tag)
                ? 'rounded-full bg-zinc-100 px-4 py-1.5 text-sm text-zinc-900'
                : 'rounded-full border border-zinc-700 px-4 py-1.5 text-sm text-zinc-400 hover:border-zinc-500'
            }
          >
            {libelle(lang, tag)}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          ajouterLibre()
        }}
      >
        <input
          value={libre}
          onChange={(e) => setLibre(e.target.value)}
          placeholder={t(lang, 'tags.placeholder')}
          className="rounded-xl border border-zinc-800 bg-transparent px-4 py-2 text-sm outline-none placeholder:text-zinc-600 focus:border-zinc-500"
        />
      </form>

      <button className="btn-primary mt-10 w-full text-center" onClick={suivant}>
        {dernier ? t(lang, 'tags.done') : t(lang, 'tags.next')}
      </button>
    </div>
  )
}
