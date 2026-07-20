import type { Go } from '../App'

export default function AddPeople({ go }: { go: Go }) {
  return (
    <button className="p-8 text-zinc-500" onClick={() => go({ name: 'home' })}>
      AddPeople — à venir. Retour.
    </button>
  )
}
