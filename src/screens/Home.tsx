import type { Go } from '../App'
import { useStore } from '../state/store'
import { t } from '../lib/i18n'
import { jamaisNotees, tiragePondere } from '../lib/selectors'

export default function Home({ go }: { go: Go }) {
  const { data, dispatch } = useStore()
  const lang = data.lang
  const file = jamaisNotees(data)
  const aDejaNote = data.notes.length > 0

  function renoter() {
    const p = tiragePondere(data, new Date())
    if (p) go({ name: 'rate', queue: [p.id], index: 0 })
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

      <footer className="mt-auto pt-10 text-xs text-zinc-600">
        {data.personnes.length} {t(lang, 'home.people')}
      </footer>
    </div>
  )
}
