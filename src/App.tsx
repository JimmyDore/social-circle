import { useState } from 'react'
import { StoreProvider } from './state/store'
import Home from './screens/Home'
import AddPeople from './screens/AddPeople'
import Rate from './screens/Rate'
import Tags from './screens/Tags'
import Circle from './screens/Circle'
import History from './screens/History'

export type Screen =
  | { name: 'home' }
  | { name: 'add' }
  | { name: 'rate'; queue: string[]; index: number }
  | { name: 'tags'; ids: string[]; index: number }
  | { name: 'circle' }
  | { name: 'history' }

export type Go = (s: Screen) => void

function Router() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  switch (screen.name) {
    case 'home':
      return <Home go={setScreen} />
    case 'add':
      return <AddPeople go={setScreen} />
    case 'rate':
      return <Rate go={setScreen} screen={screen} />
    case 'tags':
      return <Tags go={setScreen} screen={screen} />
    case 'circle':
      return <Circle go={setScreen} />
    case 'history':
      return <History go={setScreen} />
  }
}

export default function App() {
  return (
    <StoreProvider>
      <div className="min-h-screen bg-zinc-950 text-zinc-100">
        <Router />
      </div>
    </StoreProvider>
  )
}
