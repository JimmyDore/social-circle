import { useEffect, useRef, useState } from 'react'
import type { Go } from '../App'
import { useStore } from '../state/store'
import { t } from '../lib/i18n'
import { renderTimeline, seriesDepuis } from '../viz/timeline'

export default function History({ go }: { go: Go }) {
  const { data } = useStore()
  const lang = data.lang
  const svgRef = useRef<SVGSVGElement>(null)
  const [personneId, setPersonneId] = useState<string>('') // '' = tout le cercle

  const series = seriesDepuis(data, personneId || undefined)

  useEffect(() => {
    if (svgRef.current) renderTimeline(svgRef.current, series, 720, 400)
  })

  return (
    <div className="mx-auto flex min-h-screen max-w-2xl flex-col px-6 py-10">
      <button className="mb-6 self-start text-sm text-zinc-500 hover:text-zinc-300" onClick={() => go({ name: 'home' })}>
        ← {t(lang, 'common.back')}
      </button>
      <h2 className="mb-4 text-xl font-light">{t(lang, 'history.title')}</h2>

      <select
        value={personneId}
        onChange={(e) => setPersonneId(e.target.value)}
        className="mb-6 w-fit rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm"
      >
        <option value="">{t(lang, 'history.all')}</option>
        {data.personnes.map((p) => (
          <option key={p.id} value={p.id}>
            {p.nom}
          </option>
        ))}
      </select>

      {series.length === 0 ? (
        <p className="text-sm text-zinc-500">{t(lang, 'history.empty')}</p>
      ) : (
        <svg ref={svgRef} className="w-full" />
      )}
    </div>
  )
}
