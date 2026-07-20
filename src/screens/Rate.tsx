import type { Go, Screen } from '../App'

export default function Rate({
  go,
}: {
  go: Go
  screen: Extract<Screen, { name: 'rate' }>
}) {
  return (
    <button className="p-8 text-zinc-500" onClick={() => go({ name: 'home' })}>
      Rate — à venir. Retour.
    </button>
  )
}
