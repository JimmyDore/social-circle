import type { Go } from '../App'

export default function Circle({ go }: { go: Go }) {
  return (
    <button className="p-8 text-zinc-500" onClick={() => go({ name: 'home' })}>
      Circle — à venir. Retour.
    </button>
  )
}
