import { useState } from 'react'
import type { Go, Screen } from '../App'
import { useStore } from '../state/store'
import { creerNote } from '../lib/model'
import { t } from '../lib/i18n'

const VALEURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

export default function Rate({ go, screen }: { go: Go; screen: Extract<Screen, { name: 'rate' }> }) {
  const { data, dispatch } = useStore()
  const lang = data.lang
  const [index, setIndex] = useState(screen.index)
  // Ids effectivement notés dans cette session (les « Passer » n'y entrent pas) :
  // le tagging n'est proposé que pour eux — jamais pour une personne jamais notée.
  const [notees, setNotees] = useState<string[]>([])

  const id = screen.queue[index]
  const personne = data.personnes.find((p) => p.id === id)

  function suivant() {
    if (index + 1 < screen.queue.length) setIndex(index + 1)
    else setIndex(screen.queue.length) // fin de file
  }

  function noter(valeur: number) {
    if (!personne) return
    dispatch({ type: 'ajouterNote', note: creerNote(personne.id, valeur) })
    setNotees((ids) => [...ids, personne.id])
    suivant()
  }

  if (index >= screen.queue.length || !personne) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-6 px-6">
        <p className="text-xl font-light">{t(lang, 'rate.done')}</p>
        {notees.length > 0 && (
          <button className="btn-secondary" onClick={() => go({ name: 'tags', ids: notees, index: 0 })}>
            {t(lang, 'rate.tagNow')}
          </button>
        )}
        <button className="btn-ghost" onClick={() => go({ name: 'home' })}>
          {t(lang, 'rate.backHome')}
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6">
      <h2 className="mb-2 text-center text-4xl font-light tracking-wide">{personne.nom}</h2>
      <p className="mb-12 text-xs text-zinc-600">{t(lang, 'rate.hint')}</p>

      <div className="grid w-full grid-cols-5 gap-3">
        {VALEURS.map((v) => (
          <button
            key={v}
            onClick={() => noter(v)}
            className="aspect-square rounded-xl border border-zinc-700 text-lg text-zinc-200 transition hover:border-zinc-300 hover:bg-zinc-900 active:bg-zinc-100 active:text-zinc-900"
          >
            {v}
          </button>
        ))}
      </div>

      <button className="mt-12 text-sm text-zinc-600 hover:text-zinc-400" onClick={suivant}>
        {t(lang, 'rate.skip')}
      </button>
    </div>
  )
}
