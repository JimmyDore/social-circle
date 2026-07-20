import { useRef, useState } from 'react'
import type { Go } from '../App'
import { useStore } from '../state/store'
import { creerPersonne } from '../lib/model'
import { t } from '../lib/i18n'

export default function AddPeople({ go }: { go: Go }) {
  const { data, dispatch } = useStore()
  const lang = data.lang
  const [nom, setNom] = useState('')
  const [ajoutes, setAjoutes] = useState<string[]>([]) // ids de cette session
  const inputRef = useRef<HTMLInputElement>(null)

  function ajouter() {
    const propre = nom.trim()
    if (!propre) return
    const p = creerPersonne(propre)
    dispatch({ type: 'ajouterPersonnes', personnes: [p] })
    setAjoutes((ids) => [...ids, p.id])
    setNom('')
    inputRef.current?.focus()
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-10">
      <button className="mb-8 self-start text-sm text-zinc-500 hover:text-zinc-300" onClick={() => go({ name: 'home' })}>
        ← {t(lang, 'common.back')}
      </button>
      <h2 className="mb-2 text-xl font-light">{t(lang, 'add.title')}</h2>
      <p className="mb-8 text-sm text-zinc-500">{t(lang, 'add.hint')}</p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          ajouter()
        }}
      >
        <input
          ref={inputRef}
          autoFocus
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          placeholder={t(lang, 'add.placeholder')}
          className="w-full rounded-xl border border-zinc-700 bg-transparent px-5 py-3 outline-none placeholder:text-zinc-600 focus:border-zinc-400"
        />
      </form>

      <p className="mt-4 text-sm text-zinc-500">
        {ajoutes.length} {t(lang, 'add.added')}
      </p>

      {ajoutes.length > 0 && (
        <div className="mt-auto flex flex-col gap-3 pt-10">
          <button className="btn-primary" onClick={() => go({ name: 'rate', queue: ajoutes, index: 0 })}>
            {t(lang, 'add.rateNow')} ({ajoutes.length})
          </button>
          <button className="btn-ghost" onClick={() => go({ name: 'home' })}>
            {t(lang, 'add.later')}
          </button>
        </div>
      )}
    </div>
  )
}
