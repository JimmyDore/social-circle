import { useRef, useState } from 'react'
import type { Go } from '../App'
import { useStore } from '../state/store'
import { t } from '../lib/i18n'
import { jamaisNotees, tiragePondere } from '../lib/selectors'
import { exporter, parseImport } from '../lib/importExport'
import type { AppData } from '../lib/model'

export default function Home({ go }: { go: Go }) {
  const { data, dispatch } = useStore()
  const lang = data.lang
  const file = jamaisNotees(data)
  const aDejaNote = data.notes.length > 0

  function renoter() {
    const p = tiragePondere(data, new Date())
    if (p) go({ name: 'rate', queue: [p.id], index: 0 })
  }

  const fileRef = useRef<HTMLInputElement>(null)
  const [enAttente, setEnAttente] = useState<AppData | null>(null)
  const [erreurImport, setErreurImport] = useState(false)

  function telecharger() {
    const blob = new Blob([exporter(data)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cercle-social-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  async function fichierChoisi(f: File | undefined) {
    if (!f) return
    setErreurImport(false)
    try {
      setEnAttente(parseImport(await f.text()))
    } catch {
      setErreurImport(true)
    }
    if (fileRef.current) fileRef.current.value = ''
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-10">
      <header className="mb-10 flex items-baseline justify-between">
        <h1 className="text-2xl font-light tracking-wide">{t(lang, 'app.title')}</h1>
        <button
          className="text-xs text-zinc-500 hover:text-zinc-300"
          onClick={() => dispatch({ type: 'changerLangue', lang: lang === 'fr' ? 'en' : 'fr' })}
        >
          {t(lang, 'lang.switch')}
        </button>
      </header>

      {data.personnes.length === 0 && (
        <p className="mb-8 text-sm leading-relaxed text-zinc-400">{t(lang, 'home.empty')}</p>
      )}

      <nav className="flex flex-col gap-3">
        <button className="btn-primary" onClick={() => go({ name: 'add' })}>
          {t(lang, 'home.add')}
        </button>
        {file.length > 0 && (
          <button
            className="btn-secondary"
            onClick={() => go({ name: 'rate', queue: file.map((p) => p.id), index: 0 })}
          >
            {t(lang, 'home.queue')} ({file.length})
          </button>
        )}
        {aDejaNote && (
          <button className="btn-secondary" onClick={renoter}>
            {t(lang, 'home.rerate')}
          </button>
        )}
        {aDejaNote && (
          <>
            <button className="btn-ghost" onClick={() => go({ name: 'circle' })}>
              {t(lang, 'home.circle')}
            </button>
            <button className="btn-ghost" onClick={() => go({ name: 'history' })}>
              {t(lang, 'home.history')}
            </button>
          </>
        )}
      </nav>

      <footer className="mt-auto flex flex-col gap-3 pt-10">
        {enAttente ? (
          <div className="rounded-xl border border-zinc-700 p-4">
            <p className="mb-3 text-sm text-zinc-300">{t(lang, 'home.importPrompt')}</p>
            <div className="flex flex-wrap gap-2">
              <button
                className="rounded-lg bg-zinc-100 px-3 py-1.5 text-sm text-zinc-900"
                onClick={() => {
                  dispatch({ type: 'remplacer', data: enAttente })
                  setEnAttente(null)
                }}
              >
                {t(lang, 'home.importReplace')}
              </button>
              <button
                className="rounded-lg border border-zinc-600 px-3 py-1.5 text-sm"
                onClick={() => {
                  dispatch({ type: 'fusionnerImport', data: enAttente })
                  setEnAttente(null)
                }}
              >
                {t(lang, 'home.importMerge')}
              </button>
              <button className="px-3 py-1.5 text-sm text-zinc-500" onClick={() => setEnAttente(null)}>
                {t(lang, 'home.importCancel')}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex gap-4 text-xs text-zinc-500">
            <button className="hover:text-zinc-300" onClick={telecharger}>
              {t(lang, 'home.export')}
            </button>
            <button className="hover:text-zinc-300" onClick={() => fileRef.current?.click()}>
              {t(lang, 'home.import')}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => fichierChoisi(e.target.files?.[0])}
            />
          </div>
        )}
        {erreurImport && <p className="text-xs text-red-400">{t(lang, 'home.importError')}</p>}
        <p className="text-xs text-zinc-600">
          {data.personnes.length} {t(lang, 'home.people')}
        </p>
      </footer>
    </div>
  )
}
