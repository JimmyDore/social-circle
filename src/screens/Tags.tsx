import type { Go, Screen } from '../App'

export default function Tags({
  go,
}: {
  go: Go
  screen: Extract<Screen, { name: 'tags' }>
}) {
  return (
    <button className="p-8 text-zinc-500" onClick={() => go({ name: 'home' })}>
      Tags — à venir. Retour.
    </button>
  )
}
