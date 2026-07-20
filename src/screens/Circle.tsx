import { useEffect, useRef } from 'react'
import type { Go } from '../App'
import { useStore } from '../state/store'
import { t } from '../lib/i18n'
import { noteActuelle } from '../lib/selectors'
import { renderRings, type PersonnePlacee } from '../viz/rings'

export default function Circle({ go }: { go: Go }) {
  const { data } = useStore()
  const lang = data.lang
  const svgRef = useRef<SVGSVGElement>(null)

  const placees: PersonnePlacee[] = data.personnes.flatMap((p) => {
    const note = noteActuelle(data, p.id)
    return note ? [{ nom: p.nom, valeur: note.valeur, tags: p.tags }] : []
  })

  useEffect(() => {
    if (svgRef.current) renderRings(svgRef.current, placees, 640, t(lang, 'circle.me'))
  })

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-6 py-10">
      <button className="mb-6 self-start text-sm text-zinc-500 hover:text-zinc-300" onClick={() => go({ name: 'home' })}>
        ← {t(lang, 'common.back')}
      </button>
      <h2 className="mb-6 text-xl font-light">{t(lang, 'circle.title')}</h2>
      {placees.length === 0 ? (
        <p className="text-sm text-zinc-500">{t(lang, 'circle.empty')}</p>
      ) : (
        <svg ref={svgRef} className="w-full" />
      )}
    </div>
  )
}
