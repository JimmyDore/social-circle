import type { Go } from '../App'

export default function History({ go }: { go: Go }) {
  return (
    <button className="p-8 text-zinc-500" onClick={() => go({ name: 'home' })}>
      History — à venir. Retour.
    </button>
  )
}
