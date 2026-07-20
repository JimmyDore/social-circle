# Cercle social — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web app mono-utilisateur de cartographie sociale (notes de distance 1-10, historique append-only, anneaux concentriques D3), 100 % localStorage, déployée sur socialcircle.jimmydore.fr.

**Architecture:** SPA React + Vite + TypeScript. Toute la logique métier vit dans `src/lib/` (fonctions pures, testées vitest, dépendances injectables : storage, random, dates). L'état React est un `useReducer` sur `AppData` persisté en localStorage. Les rendus D3 sont des fonctions pures dans `src/viz/` appelées depuis des wrappers React. Déploiement : conteneur nginx derrière le Caddy partagé du VPS.

**Tech Stack:** React 19, Vite 7, TypeScript 5, Tailwind CSS v4 (plugin Vite), D3 7, vitest 3, Docker (nginx:alpine), GitHub Actions.

## Global Constraints

- localStorage uniquement — aucun backend, API, analytics, tracking, compte.
- `notes[]` est **append-only** : aucune action du reducer ne modifie ni ne supprime une note existante.
- Pendant la notation : une seule personne à l'écran, jamais de note précédente, de moyenne, ni de liste visible.
- Tagging uniquement post-notation, optionnel.
- Clé localStorage : `cercle-social:v1` ; `AppData.version === 1`.
- Notes : entiers 1..10 uniquement (0 = moi, non attribuable).
- UI en français par défaut, switch EN (i18n maison, pas de lib).
- Pas de react-router : routing par état d'écran dans `App.tsx`.
- Service Docker nommé `socialcircle-web` (JAMAIS `web` — collision d'alias DNS avec l'upstream Caddy de ravetycoon).
- Commits : messages conventionnels (`feat:`, `test:`, `chore:`…), terminés par `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.

## File Structure

```
index.html, package.json, tsconfig.json, vite.config.ts, .gitignore
src/
├── main.tsx, App.tsx, index.css
├── lib/model.ts, storage.ts, selectors.ts, importExport.ts, i18n.ts
├── state/store.tsx
├── screens/Home.tsx, AddPeople.tsx, Rate.tsx, Tags.tsx, Circle.tsx, History.tsx
└── viz/rings.ts, timeline.ts
tests → src/lib/*.test.ts, src/state/store.test.ts (co-localisés)
deploy/Dockerfile, deploy/nginx.conf
docker-compose.yml
.github/workflows/deploy.yml
```

---

### Task 1: Scaffold Vite + Tailwind + vitest

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `.gitignore`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/lib/smoke.test.ts`

**Interfaces:**
- Produces: commandes `npm run dev`, `npm run build`, `npm test` fonctionnelles ; Tailwind actif ; vitest opérationnel.

- [ ] **Step 1: Write config + entry files**

`package.json`:
```json
{
  "name": "cercle-social",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run"
  },
  "dependencies": {
    "d3": "^7.9.0",
    "react": "^19.1.0",
    "react-dom": "^19.1.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "^4.1.0",
    "@types/d3": "^7.4.3",
    "@types/react": "^19.1.0",
    "@types/react-dom": "^19.1.0",
    "@vitejs/plugin-react": "^4.5.0",
    "tailwindcss": "^4.1.0",
    "typescript": "~5.8.0",
    "vite": "^7.0.0",
    "vitest": "^3.2.0"
  }
}
```

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["vite/client"]
  },
  "include": ["src"]
}
```

`vite.config.ts`:
```ts
/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'node',
  },
})
```

`index.html`:
```html
<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Cercle social</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

`.gitignore`:
```
node_modules
dist
*.local
.DS_Store
```

`src/index.css`:
```css
@import "tailwindcss";
```

`src/main.tsx`:
```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

`src/App.tsx` (placeholder, remplacé en Task 7):
```tsx
export default function App() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">
      <h1 className="text-2xl font-light tracking-wide">Cercle social</h1>
    </div>
  )
}
```

`src/lib/smoke.test.ts`:
```ts
import { describe, it, expect } from 'vitest'

describe('smoke', () => {
  it('vitest tourne', () => {
    expect(1 + 1).toBe(2)
  })
})
```

- [ ] **Step 2: Install and verify**

Run: `npm install && npm test && npm run build`
Expected: install OK, 1 test PASS, build produit `dist/` sans erreur.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "chore: scaffold Vite + React + TS + Tailwind v4 + vitest"
```

---

### Task 2: Modèle + storage

**Files:**
- Create: `src/lib/model.ts`, `src/lib/storage.ts`
- Test: `src/lib/storage.test.ts`
- Delete: `src/lib/smoke.test.ts`

**Interfaces:**
- Produces:
  - `interface Personne { id: string; nom: string; tags: string[]; createdAt: string }`
  - `interface Note { id: string; personneId: string; valeur: number; date: string }`
  - `type Lang = 'fr' | 'en'`
  - `interface AppData { version: 1; lang: Lang; personnes: Personne[]; notes: Note[] }`
  - `emptyData(): AppData`
  - `creerPersonne(nom: string, now?: Date): Personne` (id = `crypto.randomUUID()`)
  - `creerNote(personneId: string, valeur: number, now?: Date): Note`
  - `loadData(storage?: StorageLike): AppData` / `saveData(data: AppData, storage?: StorageLike): void` — défaut `localStorage`, `type StorageLike = Pick<Storage, 'getItem' | 'setItem'>`

- [ ] **Step 1: Write failing tests**

`src/lib/storage.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { emptyData, creerPersonne, creerNote } from './model'
import { loadData, saveData, type StorageLike } from './storage'

function fakeStorage(initial?: Record<string, string>): StorageLike & { dump: () => Map<string, string> } {
  const m = new Map<string, string>(Object.entries(initial ?? {}))
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    dump: () => m,
  }
}

describe('model', () => {
  it('emptyData est versionné, fr, vide', () => {
    expect(emptyData()).toEqual({ version: 1, lang: 'fr', personnes: [], notes: [] })
  })

  it('creerPersonne génère id unique et createdAt ISO', () => {
    const now = new Date('2026-07-20T10:00:00Z')
    const p = creerPersonne('Alice', now)
    expect(p.nom).toBe('Alice')
    expect(p.tags).toEqual([])
    expect(p.createdAt).toBe('2026-07-20T10:00:00.000Z')
    expect(p.id).not.toBe(creerPersonne('Alice', now).id)
  })

  it('creerNote porte personneId, valeur, date ISO', () => {
    const n = creerNote('pid', 3, new Date('2026-07-20T10:00:00Z'))
    expect(n).toMatchObject({ personneId: 'pid', valeur: 3, date: '2026-07-20T10:00:00.000Z' })
  })
})

describe('storage', () => {
  it('loadData sans donnée retourne emptyData', () => {
    expect(loadData(fakeStorage())).toEqual(emptyData())
  })

  it('save puis load fait un aller-retour fidèle', () => {
    const s = fakeStorage()
    const data = emptyData()
    data.personnes.push(creerPersonne('Alice'))
    data.notes.push(creerNote(data.personnes[0].id, 2))
    saveData(data, s)
    expect(loadData(s)).toEqual(data)
  })

  it('écrit sous la clé cercle-social:v1', () => {
    const s = fakeStorage()
    saveData(emptyData(), s)
    expect(s.dump().has('cercle-social:v1')).toBe(true)
  })

  it('JSON corrompu ou version inconnue → emptyData sans crash', () => {
    expect(loadData(fakeStorage({ 'cercle-social:v1': '{oops' }))).toEqual(emptyData())
    expect(loadData(fakeStorage({ 'cercle-social:v1': '{"version":99}' }))).toEqual(emptyData())
  })
})
```

- [ ] **Step 2: Run tests, verify failure**

Run: `npm test`
Expected: FAIL — modules `./model` / `./storage` introuvables.

- [ ] **Step 3: Implement**

`src/lib/model.ts`:
```ts
export interface Personne {
  id: string
  nom: string
  tags: string[]
  createdAt: string // ISO
}

export interface Note {
  id: string
  personneId: string
  valeur: number // 1..10 — distance, append-only
  date: string // ISO
}

export type Lang = 'fr' | 'en'

export interface AppData {
  version: 1
  lang: Lang
  personnes: Personne[]
  notes: Note[]
}

export function emptyData(): AppData {
  return { version: 1, lang: 'fr', personnes: [], notes: [] }
}

export function creerPersonne(nom: string, now: Date = new Date()): Personne {
  return { id: crypto.randomUUID(), nom, tags: [], createdAt: now.toISOString() }
}

export function creerNote(personneId: string, valeur: number, now: Date = new Date()): Note {
  return { id: crypto.randomUUID(), personneId, valeur, date: now.toISOString() }
}
```

`src/lib/storage.ts`:
```ts
import { emptyData, type AppData } from './model'

const KEY = 'cercle-social:v1'

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

export function loadData(storage: StorageLike = localStorage): AppData {
  const raw = storage.getItem(KEY)
  if (raw === null) return emptyData()
  try {
    const parsed = JSON.parse(raw) as Partial<AppData> | null
    if (
      parsed?.version !== 1 ||
      !Array.isArray(parsed.personnes) ||
      !Array.isArray(parsed.notes)
    ) {
      return emptyData()
    }
    return {
      version: 1,
      lang: parsed.lang === 'en' ? 'en' : 'fr',
      personnes: parsed.personnes,
      notes: parsed.notes,
    }
  } catch {
    return emptyData()
  }
}

export function saveData(data: AppData, storage: StorageLike = localStorage): void {
  storage.setItem(KEY, JSON.stringify(data))
}
```

Supprimer `src/lib/smoke.test.ts`.

- [ ] **Step 4: Run tests, verify pass**

Run: `npm test`
Expected: PASS (7 tests).

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: modèle de données et persistance localStorage versionnée"
```

---

### Task 3: Selectors (note actuelle, file jamais-notés, tirage pondéré)

**Files:**
- Create: `src/lib/selectors.ts`
- Test: `src/lib/selectors.test.ts`

**Interfaces:**
- Consumes: `AppData`, `Note`, `Personne` (Task 2).
- Produces:
  - `noteActuelle(data: AppData, personneId: string): Note | undefined` — note à la date la plus récente.
  - `jamaisNotees(data: AppData): Personne[]` — personnes sans aucune note, triées par `createdAt` croissant.
  - `tiragePondere(data: AppData, now: Date, random?: () => number): Personne | undefined` — parmi les personnes AYANT une note ; poids = ms écoulées depuis la dernière note (min 1).

- [ ] **Step 1: Write failing tests**

`src/lib/selectors.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { emptyData, type AppData, type Note, type Personne } from './model'
import { noteActuelle, jamaisNotees, tiragePondere } from './selectors'

function personne(id: string, nom: string, createdAt = '2026-01-01T00:00:00.000Z'): Personne {
  return { id, nom, tags: [], createdAt }
}
function note(id: string, personneId: string, valeur: number, date: string): Note {
  return { id, personneId, valeur, date }
}
function data(personnes: Personne[], notes: Note[]): AppData {
  return { ...emptyData(), personnes, notes }
}

describe('noteActuelle', () => {
  it('retourne la note la plus récente de la personne', () => {
    const d = data(
      [personne('a', 'Alice')],
      [
        note('n1', 'a', 5, '2026-01-01T00:00:00.000Z'),
        note('n2', 'a', 2, '2026-06-01T00:00:00.000Z'),
        note('n3', 'a', 8, '2026-03-01T00:00:00.000Z'),
      ],
    )
    expect(noteActuelle(d, 'a')?.valeur).toBe(2)
  })

  it('undefined si jamais notée', () => {
    expect(noteActuelle(data([personne('a', 'Alice')], []), 'a')).toBeUndefined()
  })
})

describe('jamaisNotees', () => {
  it('retourne les personnes sans note, triées par ancienneté d’ajout', () => {
    const d = data(
      [
        personne('b', 'Bob', '2026-02-01T00:00:00.000Z'),
        personne('a', 'Alice', '2026-01-01T00:00:00.000Z'),
        personne('c', 'Chloé', '2026-03-01T00:00:00.000Z'),
      ],
      [note('n1', 'c', 4, '2026-03-02T00:00:00.000Z')],
    )
    expect(jamaisNotees(d).map((p) => p.nom)).toEqual(['Alice', 'Bob'])
  })
})

describe('tiragePondere', () => {
  const now = new Date('2026-07-01T00:00:00.000Z')

  it('exclut les jamais-notés et undefined si personne d’éligible', () => {
    expect(tiragePondere(data([personne('a', 'Alice')], []), now)).toBeUndefined()
  })

  it('favorise la note la plus ancienne (poids ∝ ancienneté)', () => {
    // Alice notée il y a ~6 mois, Bob hier → poids Alice >> Bob.
    const d = data(
      [personne('a', 'Alice'), personne('b', 'Bob')],
      [
        note('n1', 'a', 3, '2026-01-01T00:00:00.000Z'),
        note('n2', 'b', 3, '2026-06-30T00:00:00.000Z'),
      ],
    )
    // random très bas → tombe dans le premier segment (le plus lourd : Alice)
    expect(tiragePondere(d, now, () => 0.0)?.nom).toBe('Alice')
    // random très haut → dernier segment (Bob)
    expect(tiragePondere(d, now, () => 0.999999)?.nom).toBe('Bob')
    // ~99,4 % du poids total est sur Alice : random à 0.9 reste sur Alice
    expect(tiragePondere(d, now, () => 0.9)?.nom).toBe('Alice')
  })

  it('se base sur la DERNIÈRE note de chaque personne', () => {
    const d = data(
      [personne('a', 'Alice'), personne('b', 'Bob')],
      [
        note('n1', 'a', 3, '2026-01-01T00:00:00.000Z'),
        note('n2', 'a', 3, '2026-06-30T23:59:59.000Z'), // re-notée hier → poids quasi nul
        note('n3', 'b', 3, '2026-02-01T00:00:00.000Z'),
      ],
    )
    expect(tiragePondere(d, now, () => 0.5)?.nom).toBe('Bob')
  })
})
```

- [ ] **Step 2: Run tests, verify failure**

Run: `npm test`
Expected: FAIL — `./selectors` introuvable.

- [ ] **Step 3: Implement**

`src/lib/selectors.ts`:
```ts
import type { AppData, Note, Personne } from './model'

export function noteActuelle(data: AppData, personneId: string): Note | undefined {
  let latest: Note | undefined
  for (const n of data.notes) {
    if (n.personneId !== personneId) continue
    if (!latest || n.date > latest.date) latest = n
  }
  return latest
}

export function jamaisNotees(data: AppData): Personne[] {
  const notees = new Set(data.notes.map((n) => n.personneId))
  return data.personnes
    .filter((p) => !notees.has(p.id))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function tiragePondere(
  data: AppData,
  now: Date,
  random: () => number = Math.random,
): Personne | undefined {
  const candidats = data.personnes.flatMap((p) => {
    const note = noteActuelle(data, p.id)
    if (!note) return []
    const poids = Math.max(1, now.getTime() - new Date(note.date).getTime())
    return [{ p, poids }]
  })
  if (candidats.length === 0) return undefined
  const total = candidats.reduce((somme, c) => somme + c.poids, 0)
  let r = random() * total
  for (const c of candidats) {
    r -= c.poids
    if (r <= 0) return c.p
  }
  return candidats[candidats.length - 1].p
}
```

- [ ] **Step 4: Run tests, verify pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: selectors — note actuelle, file jamais-notés, tirage pondéré par ancienneté"
```

---

### Task 4: Export / import JSON (remplacer ou fusionner)

**Files:**
- Create: `src/lib/importExport.ts`
- Test: `src/lib/importExport.test.ts`

**Interfaces:**
- Consumes: `AppData` (Task 2).
- Produces:
  - `exporter(data: AppData, now?: Date): string` — JSON indenté de `AppData & { exportedAt: string }`.
  - `parseImport(json: string): AppData` — valide ; `throw new Error('invalid-json' | 'invalid-format')`.
  - `fusionner(current: AppData, incoming: AppData): AppData` — union par `id` (personnes : l'existant gagne, tags = union ; notes : union), `lang` de `current` conservé.

- [ ] **Step 1: Write failing tests**

`src/lib/importExport.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { emptyData, type AppData } from './model'
import { exporter, parseImport, fusionner } from './importExport'

const alice = { id: 'a', nom: 'Alice', tags: ['amis'], createdAt: '2026-01-01T00:00:00.000Z' }
const bob = { id: 'b', nom: 'Bob', tags: [], createdAt: '2026-02-01T00:00:00.000Z' }
const n1 = { id: 'n1', personneId: 'a', valeur: 2, date: '2026-01-02T00:00:00.000Z' }
const n2 = { id: 'n2', personneId: 'a', valeur: 4, date: '2026-03-02T00:00:00.000Z' }

function data(overrides: Partial<AppData>): AppData {
  return { ...emptyData(), ...overrides }
}

describe('exporter / parseImport', () => {
  it('aller-retour fidèle, avec exportedAt', () => {
    const d = data({ personnes: [alice], notes: [n1] })
    const json = exporter(d, new Date('2026-07-20T12:00:00Z'))
    expect(JSON.parse(json).exportedAt).toBe('2026-07-20T12:00:00.000Z')
    expect(parseImport(json)).toEqual(d)
  })

  it('rejette JSON invalide et format inconnu', () => {
    expect(() => parseImport('{nope')).toThrowError('invalid-json')
    expect(() => parseImport('{"version":2,"personnes":[],"notes":[]}')).toThrowError('invalid-format')
    expect(() => parseImport('{"version":1,"personnes":"x","notes":[]}')).toThrowError('invalid-format')
  })
})

describe('fusionner', () => {
  it('union des personnes et des notes par id, sans doublon', () => {
    const current = data({ personnes: [alice], notes: [n1] })
    const incoming = data({ personnes: [alice, bob], notes: [n1, n2] })
    const merged = fusionner(current, incoming)
    expect(merged.personnes.map((p) => p.id).sort()).toEqual(['a', 'b'])
    expect(merged.notes.map((n) => n.id).sort()).toEqual(['n1', 'n2'])
  })

  it('personne en conflit : l’existant gagne, tags fusionnés', () => {
    const current = data({ personnes: [{ ...alice, nom: 'Alice L.', tags: ['amis'] }] })
    const incoming = data({ personnes: [{ ...alice, nom: 'Alice', tags: ['boulot'] }] })
    const merged = fusionner(current, incoming)
    expect(merged.personnes).toHaveLength(1)
    expect(merged.personnes[0].nom).toBe('Alice L.')
    expect(merged.personnes[0].tags.sort()).toEqual(['amis', 'boulot'])
  })

  it('conserve la langue courante et ne perd aucune note existante', () => {
    const current = data({ lang: 'en', notes: [n1] })
    const merged = fusionner(current, data({ lang: 'fr', notes: [n2] }))
    expect(merged.lang).toBe('en')
    expect(merged.notes.map((n) => n.id).sort()).toEqual(['n1', 'n2'])
  })
})
```

- [ ] **Step 2: Run tests, verify failure**

Run: `npm test`
Expected: FAIL — `./importExport` introuvable.

- [ ] **Step 3: Implement**

`src/lib/importExport.ts`:
```ts
import type { AppData } from './model'

export interface ExportFile extends AppData {
  exportedAt: string
}

export function exporter(data: AppData, now: Date = new Date()): string {
  const file: ExportFile = { ...data, exportedAt: now.toISOString() }
  return JSON.stringify(file, null, 2)
}

export function parseImport(json: string): AppData {
  let parsed: unknown
  try {
    parsed = JSON.parse(json)
  } catch {
    throw new Error('invalid-json')
  }
  const d = parsed as Partial<AppData> | null
  if (d?.version !== 1 || !Array.isArray(d.personnes) || !Array.isArray(d.notes)) {
    throw new Error('invalid-format')
  }
  return {
    version: 1,
    lang: d.lang === 'en' ? 'en' : 'fr',
    personnes: d.personnes,
    notes: d.notes,
  }
}

export function fusionner(current: AppData, incoming: AppData): AppData {
  const personnes = new Map(current.personnes.map((p) => [p.id, p]))
  for (const p of incoming.personnes) {
    const existante = personnes.get(p.id)
    personnes.set(
      p.id,
      existante ? { ...existante, tags: [...new Set([...existante.tags, ...p.tags])] } : p,
    )
  }
  const notes = new Map(current.notes.map((n) => [n.id, n]))
  for (const n of incoming.notes) {
    if (!notes.has(n.id)) notes.set(n.id, n)
  }
  return {
    version: 1,
    lang: current.lang,
    personnes: [...personnes.values()],
    notes: [...notes.values()],
  }
}
```

- [ ] **Step 4: Run tests, verify pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: export JSON et import remplacer/fusionner"
```

---

### Task 5: i18n (fr défaut / en)

**Files:**
- Create: `src/lib/i18n.ts`
- Test: `src/lib/i18n.test.ts`

**Interfaces:**
- Consumes: `Lang` (Task 2).
- Produces: `t(lang: Lang, key: MsgKey): string` ; `type MsgKey` = clés du dictionnaire. Les écrans (Tasks 7-13) n'utilisent QUE ces clés.

- [ ] **Step 1: Write failing tests**

`src/lib/i18n.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { t, messages } from './i18n'

describe('i18n', () => {
  it('traduit en fr et en', () => {
    expect(t('fr', 'home.add')).toBe('Ajouter des personnes')
    expect(t('en', 'home.add')).toBe('Add people')
  })

  it('fr et en ont exactement les mêmes clés', () => {
    expect(Object.keys(messages.en).sort()).toEqual(Object.keys(messages.fr).sort())
  })
})
```

- [ ] **Step 2: Run tests, verify failure**

Run: `npm test`
Expected: FAIL — `./i18n` introuvable.

- [ ] **Step 3: Implement**

`src/lib/i18n.ts`:
```ts
import type { Lang } from './model'

export const messages = {
  fr: {
    'app.title': 'Cercle social',
    'home.add': 'Ajouter des personnes',
    'home.rerate': 'Re-noter quelqu’un',
    'home.queue': 'À noter',
    'home.circle': 'Voir le cercle',
    'home.history': 'Évolution',
    'home.export': 'Exporter',
    'home.import': 'Importer',
    'home.importReplace': 'Remplacer tout',
    'home.importMerge': 'Fusionner',
    'home.importCancel': 'Annuler',
    'home.importError': 'Fichier invalide — import annulé.',
    'home.importPrompt': 'Que faire des données importées ?',
    'home.empty': 'Commence par lister ton cercle : tous ceux avec qui tu interagis vraiment.',
    'home.people': 'personnes',
    'add.title': 'Qui fait partie de ton cercle ?',
    'add.hint': 'Un nom, Entrée, le suivant. Balance tout, sans réfléchir.',
    'add.placeholder': 'Un prénom ou un nom…',
    'add.added': 'ajoutés',
    'add.rateNow': 'Noter maintenant',
    'add.later': 'Plus tard',
    'rate.hint': '1 = tout proche · 10 = périphérie',
    'rate.skip': 'Passer',
    'rate.done': 'C’est noté.',
    'rate.backHome': 'Retour à l’accueil',
    'rate.tagNow': 'Ajouter des tags (optionnel)',
    'tags.title': 'Des tags ?',
    'tags.hint': 'Optionnel — famille, boulot, amis… ou rien.',
    'tags.placeholder': 'Autre tag + Entrée',
    'tags.next': 'Suivant',
    'tags.done': 'Terminer',
    'circle.title': 'Ton cercle',
    'circle.me': 'moi',
    'circle.empty': 'Personne de noté pour l’instant.',
    'history.title': 'Évolution',
    'history.all': 'Tout le cercle',
    'history.empty': 'Pas encore d’historique.',
    'common.back': 'Retour',
    'common.validate': 'Valider',
    'lang.switch': 'English',
  },
  en: {
    'app.title': 'Social circle',
    'home.add': 'Add people',
    'home.rerate': 'Re-rate someone',
    'home.queue': 'To rate',
    'home.circle': 'View the circle',
    'home.history': 'Over time',
    'home.export': 'Export',
    'home.import': 'Import',
    'home.importReplace': 'Replace everything',
    'home.importMerge': 'Merge',
    'home.importCancel': 'Cancel',
    'home.importError': 'Invalid file — import cancelled.',
    'home.importPrompt': 'What to do with the imported data?',
    'home.empty': 'Start by listing your circle: everyone you actually interact with.',
    'home.people': 'people',
    'add.title': 'Who is in your circle?',
    'add.hint': 'One name, Enter, next one. Dump everyone, don’t overthink.',
    'add.placeholder': 'A name…',
    'add.added': 'added',
    'add.rateNow': 'Rate now',
    'add.later': 'Later',
    'rate.hint': '1 = very close · 10 = periphery',
    'rate.skip': 'Skip',
    'rate.done': 'Done.',
    'rate.backHome': 'Back home',
    'rate.tagNow': 'Add tags (optional)',
    'tags.title': 'Tags?',
    'tags.hint': 'Optional — family, work, friends… or nothing.',
    'tags.placeholder': 'Other tag + Enter',
    'tags.next': 'Next',
    'tags.done': 'Finish',
    'circle.title': 'Your circle',
    'circle.me': 'me',
    'circle.empty': 'No one rated yet.',
    'history.title': 'Over time',
    'history.all': 'Whole circle',
    'history.empty': 'No history yet.',
    'common.back': 'Back',
    'common.validate': 'Confirm',
    'lang.switch': 'Français',
  },
} as const

export type MsgKey = keyof typeof messages.fr

export function t(lang: Lang, key: MsgKey): string {
  return messages[lang][key]
}
```

- [ ] **Step 4: Run tests, verify pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: i18n fr/en"
```

---

### Task 6: Store (reducer + provider persistant)

**Files:**
- Create: `src/state/store.tsx`
- Test: `src/state/store.test.ts`

**Interfaces:**
- Consumes: `AppData`, `creerPersonne`, `creerNote`, `loadData`, `saveData`, `fusionner`.
- Produces:
  - `type Action = { type: 'ajouterPersonnes'; personnes: Personne[] } | { type: 'ajouterNote'; note: Note } | { type: 'definirTags'; personneId: string; tags: string[] } | { type: 'changerLangue'; lang: Lang } | { type: 'remplacer'; data: AppData } | { type: 'fusionnerImport'; data: AppData }`
  - `reducer(state: AppData, action: Action): AppData` — pur, exporté pour tests.
  - `StoreProvider({ children })` — `useReducer` initialisé par `loadData()`, `useEffect` → `saveData(data)` à chaque changement.
  - `useStore(): { data: AppData; dispatch: Dispatch<Action> }` — throw si hors provider.

- [ ] **Step 1: Write failing tests**

`src/state/store.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { emptyData, creerPersonne, creerNote, type AppData } from '../lib/model'
import { reducer } from './store'

function withAlice(): { state: AppData; aliceId: string } {
  const alice = creerPersonne('Alice')
  const state = reducer(emptyData(), { type: 'ajouterPersonnes', personnes: [alice] })
  return { state, aliceId: alice.id }
}

describe('reducer', () => {
  it('ajouterPersonnes ajoute sans toucher au reste', () => {
    const { state } = withAlice()
    expect(state.personnes).toHaveLength(1)
    expect(state.notes).toEqual([])
  })

  it('ajouterNote est append-only : re-noter n’écrase jamais', () => {
    const { state, aliceId } = withAlice()
    const s1 = reducer(state, { type: 'ajouterNote', note: creerNote(aliceId, 3) })
    const s2 = reducer(s1, { type: 'ajouterNote', note: creerNote(aliceId, 7) })
    expect(s2.notes).toHaveLength(2)
    expect(s2.notes[0]).toEqual(s1.notes[0]) // la note passée est intacte
  })

  it('ajouterNote rejette les valeurs hors 1..10 ou non entières', () => {
    const { state, aliceId } = withAlice()
    for (const valeur of [0, 11, 5.5, -1]) {
      expect(reducer(state, { type: 'ajouterNote', note: creerNote(aliceId, valeur) })).toBe(state)
    }
  })

  it('definirTags remplace les tags sans toucher aux notes', () => {
    const { state, aliceId } = withAlice()
    const s1 = reducer(state, { type: 'ajouterNote', note: creerNote(aliceId, 3) })
    const s2 = reducer(s1, { type: 'definirTags', personneId: aliceId, tags: ['famille'] })
    expect(s2.personnes[0].tags).toEqual(['famille'])
    expect(s2.notes).toEqual(s1.notes)
  })

  it('changerLangue', () => {
    expect(reducer(emptyData(), { type: 'changerLangue', lang: 'en' }).lang).toBe('en')
  })

  it('remplacer écrase tout, fusionnerImport unionne', () => {
    const { state, aliceId } = withAlice()
    const s1 = reducer(state, { type: 'ajouterNote', note: creerNote(aliceId, 3) })
    const incoming: AppData = { ...emptyData(), personnes: [creerPersonne('Bob')] }
    expect(reducer(s1, { type: 'remplacer', data: incoming })).toEqual(incoming)
    const merged = reducer(s1, { type: 'fusionnerImport', data: incoming })
    expect(merged.personnes).toHaveLength(2)
    expect(merged.notes).toHaveLength(1)
  })
})
```

- [ ] **Step 2: Run tests, verify failure**

Run: `npm test`
Expected: FAIL — `./store` introuvable.

- [ ] **Step 3: Implement**

`src/state/store.tsx`:
```tsx
import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react'
import type { AppData, Lang, Note, Personne } from '../lib/model'
import { fusionner } from '../lib/importExport'
import { loadData, saveData } from '../lib/storage'

export type Action =
  | { type: 'ajouterPersonnes'; personnes: Personne[] }
  | { type: 'ajouterNote'; note: Note }
  | { type: 'definirTags'; personneId: string; tags: string[] }
  | { type: 'changerLangue'; lang: Lang }
  | { type: 'remplacer'; data: AppData }
  | { type: 'fusionnerImport'; data: AppData }

export function reducer(state: AppData, action: Action): AppData {
  switch (action.type) {
    case 'ajouterPersonnes':
      return { ...state, personnes: [...state.personnes, ...action.personnes] }
    case 'ajouterNote': {
      const { valeur } = action.note
      if (!Number.isInteger(valeur) || valeur < 1 || valeur > 10) return state
      // Append-only : on n'écrase ni ne supprime jamais une note passée.
      return { ...state, notes: [...state.notes, action.note] }
    }
    case 'definirTags':
      return {
        ...state,
        personnes: state.personnes.map((p) =>
          p.id === action.personneId ? { ...p, tags: action.tags } : p,
        ),
      }
    case 'changerLangue':
      return { ...state, lang: action.lang }
    case 'remplacer':
      return action.data
    case 'fusionnerImport':
      return fusionner(state, action.data)
  }
}

interface StoreValue {
  data: AppData
  dispatch: Dispatch<Action>
}

const StoreContext = createContext<StoreValue | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, dispatch] = useReducer(reducer, undefined, () => loadData())
  useEffect(() => {
    saveData(data)
  }, [data])
  return <StoreContext.Provider value={{ data, dispatch }}>{children}</StoreContext.Provider>
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext)
  if (!value) throw new Error('useStore doit être utilisé sous <StoreProvider>')
  return value
}
```

- [ ] **Step 4: Run tests, verify pass**

Run: `npm test && npm run build`
Expected: PASS, build OK.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: store React — reducer append-only + persistance localStorage"
```

---

### Task 7: App shell + Home

**Files:**
- Create: `src/screens/Home.tsx`
- Modify: `src/App.tsx` (remplace le placeholder)

**Interfaces:**
- Consumes: `useStore`, `t`, `jamaisNotees`, `tiragePondere`.
- Produces:
  - `type Screen = { name: 'home' } | { name: 'add' } | { name: 'rate'; queue: string[]; index: number } | { name: 'tags'; ids: string[]; index: number } | { name: 'circle' } | { name: 'history' }`
  - `App` : `StoreProvider` + switch sur `Screen` ; passe `screen` et `go: (s: Screen) => void` aux écrans.
  - `Home({ go })` : boutons ajouter / re-noter (désactivé si aucun éligible) / file « À noter (n) » (masqué si vide) / cercle / historique (Tasks 12-13, boutons présents mais menant aux écrans) / export-import (branchés en Task 11 — ici absents) / switch langue.

- [ ] **Step 1: Implement App shell**

`src/App.tsx`:
```tsx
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
```

Créer des placeholders minimaux pour les écrans pas encore construits, chacun sur ce modèle (AddPeople, Rate, Tags, Circle, History — remplacés Tasks 8-13) :

`src/screens/AddPeople.tsx` (idem pour les autres en adaptant nom/props) :
```tsx
import type { Go } from '../App'

export default function AddPeople({ go }: { go: Go }) {
  return (
    <button className="p-8 text-zinc-500" onClick={() => go({ name: 'home' })}>
      AddPeople — à venir. Retour.
    </button>
  )
}
```
Pour `Rate` et `Tags`, la prop supplémentaire : `screen: Extract<Screen, { name: 'rate' }>` (resp. `'tags'`), importée depuis `../App`.

- [ ] **Step 2: Implement Home**

`src/screens/Home.tsx`:
```tsx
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
```

Ajouter les classes boutons dans `src/index.css` :
```css
@import "tailwindcss";

@layer components {
  .btn-primary {
    @apply rounded-xl bg-zinc-100 px-5 py-3 text-left font-medium text-zinc-900 transition hover:bg-white;
  }
  .btn-secondary {
    @apply rounded-xl border border-zinc-700 px-5 py-3 text-left text-zinc-200 transition hover:border-zinc-500;
  }
  .btn-ghost {
    @apply rounded-xl px-5 py-3 text-left text-zinc-400 transition hover:text-zinc-200;
  }
}
```

- [ ] **Step 3: Verify manually**

Run: `npm run build && npm run dev`
Expected: build OK ; sur http://localhost:5173 — écran Home sombre, titre, bouton « Ajouter des personnes », switch English fonctionnel (persiste après reload), compteur « 0 personnes ».

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: app shell (routing par état) + écran d'accueil"
```

---

### Task 8: AddPeople — saisie en rafale

**Files:**
- Modify: `src/screens/AddPeople.tsx` (remplace le placeholder)

**Interfaces:**
- Consumes: `useStore`, `creerPersonne`, `t`, `Go`.
- Produces: écran de saisie rapide ; à la fin, propose « Noter maintenant » → `go({ name: 'rate', queue: idsAjoutés, index: 0 })` ou « Plus tard » → home.

- [ ] **Step 1: Implement**

`src/screens/AddPeople.tsx`:
```tsx
import { useRef, useState } from 'react'
import type { Go } from '../App'
import { useStore } from '../state/store'
import { creerPersonne } from '../lib/model'
import { t } from '../lib/i18n'

export default function AddPeople({ go }: { go: Go }) {
  const { data, dispatch } = useStore()
  const lang = data.lang
  const [nom, setNom] = useState('')
  const [ajoutes, setAjoutes] = useState<string[]>([]) // ids de cette session
  const inputRef = useRef<HTMLInputElement>(null)

  function ajouter() {
    const propre = nom.trim()
    if (!propre) return
    const p = creerPersonne(propre)
    dispatch({ type: 'ajouterPersonnes', personnes: [p] })
    setAjoutes((ids) => [...ids, p.id])
    setNom('')
    inputRef.current?.focus()
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col px-6 py-10">
      <button className="mb-8 self-start text-sm text-zinc-500 hover:text-zinc-300" onClick={() => go({ name: 'home' })}>
        ← {t(lang, 'common.back')}
      </button>
      <h2 className="mb-2 text-xl font-light">{t(lang, 'add.title')}</h2>
      <p className="mb-8 text-sm text-zinc-500">{t(lang, 'add.hint')}</p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          ajouter()
        }}
      >
        <input
          ref={inputRef}
          autoFocus
          value={nom}
          onChange={(e) => setNom(e.target.value)}
          placeholder={t(lang, 'add.placeholder')}
          className="w-full rounded-xl border border-zinc-700 bg-transparent px-5 py-3 outline-none placeholder:text-zinc-600 focus:border-zinc-400"
        />
      </form>

      <p className="mt-4 text-sm text-zinc-500">
        {ajoutes.length} {t(lang, 'add.added')}
      </p>

      {ajoutes.length > 0 && (
        <div className="mt-auto flex flex-col gap-3 pt-10">
          <button className="btn-primary" onClick={() => go({ name: 'rate', queue: ajoutes, index: 0 })}>
            {t(lang, 'add.rateNow')} ({ajoutes.length})
          </button>
          <button className="btn-ghost" onClick={() => go({ name: 'home' })}>
            {t(lang, 'add.later')}
          </button>
        </div>
      )}
    </div>
  )
}
```

Note : on affiche seulement le COMPTEUR d'ajoutés, pas la liste des noms — cohérent avec l'esprit « pas de vue d'ensemble » et garde l'écran épuré.

- [ ] **Step 2: Verify manually**

Run: `npm run build && npm run dev`
Expected: taper « Alice » + Entrée → compteur passe à 1, champ vidé, focus conservé. Reload → compteur Home affiche les personnes, « À noter (n) » apparaît.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: saisie en rafale des personnes"
```

---

### Task 9: Rate — notation plein écran

**Files:**
- Modify: `src/screens/Rate.tsx` (remplace le placeholder)

**Interfaces:**
- Consumes: `useStore`, `creerNote`, `t`, `Screen`, `Go`.
- Produces: notation une personne à la fois sur `screen.queue` ; fin de file → écran « C'est noté. » avec « Ajouter des tags (optionnel) » → `go({ name: 'tags', ids: queue, index: 0 })` et « Retour à l'accueil ».

**Contraintes UX critiques (ne pas transiger) :** l'écran n'affiche QUE le nom de la personne courante, l'échelle 1-10, le hint d'échelle et « Passer ». Jamais la note précédente, jamais de moyenne, jamais la liste, pas d'indicateur de position dans la file.

- [ ] **Step 1: Implement**

`src/screens/Rate.tsx`:
```tsx
import { useState } from 'react'
import type { Go, Screen } from '../App'
import { useStore } from '../state/store'
import { creerNote } from '../lib/model'
import { t } from '../lib/i18n'

const VALEURS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

export default function Rate({ go, screen }: { go: Go; screen: Extract<Screen, { name: 'rate' }> }) {
  const { data, dispatch } = useStore()
  const lang = data.lang
  const [index, setIndex] = useState(screen.index)

  const id = screen.queue[index]
  const personne = data.personnes.find((p) => p.id === id)

  function suivant() {
    if (index + 1 < screen.queue.length) setIndex(index + 1)
    else setIndex(screen.queue.length) // fin de file
  }

  function noter(valeur: number) {
    if (!personne) return
    dispatch({ type: 'ajouterNote', note: creerNote(personne.id, valeur) })
    suivant()
  }

  if (index >= screen.queue.length || !personne) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-6 px-6">
        <p className="text-xl font-light">{t(lang, 'rate.done')}</p>
        <button className="btn-secondary" onClick={() => go({ name: 'tags', ids: screen.queue, index: 0 })}>
          {t(lang, 'rate.tagNow')}
        </button>
        <button className="btn-ghost" onClick={() => go({ name: 'home' })}>
          {t(lang, 'rate.backHome')}
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6">
      <h2 className="mb-2 text-center text-4xl font-light tracking-wide">{personne.nom}</h2>
      <p className="mb-12 text-xs text-zinc-600">{t(lang, 'rate.hint')}</p>

      <div className="grid w-full grid-cols-5 gap-3">
        {VALEURS.map((v) => (
          <button
            key={v}
            onClick={() => noter(v)}
            className="aspect-square rounded-xl border border-zinc-700 text-lg text-zinc-200 transition hover:border-zinc-300 hover:bg-zinc-900 active:bg-zinc-100 active:text-zinc-900"
          >
            {v}
          </button>
        ))}
      </div>

      <button className="mt-12 text-sm text-zinc-600 hover:text-zinc-400" onClick={suivant}>
        {t(lang, 'rate.skip')}
      </button>
    </div>
  )
}
```

- [ ] **Step 2: Verify manually**

Run: `npm run build && npm run dev`
Expected: depuis « À noter (n) » — un nom plein écran, grille 1-10, aucun autre contexte. Cliquer une valeur → personne suivante. Fin → « C'est noté. ». Re-noter depuis Home → la note précédente n'apparaît NULLE PART. « Passer » saute sans créer de note (vérifier : la personne reste dans la file « À noter » après reload).

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: écran de notation plein écran, une personne à la fois"
```

---

### Task 10: Tags post-notation

**Files:**
- Modify: `src/screens/Tags.tsx` (remplace le placeholder)

**Interfaces:**
- Consumes: `useStore`, `t`, `Screen`, `Go`, action `definirTags`.
- Produces: pour chaque id de `screen.ids` : chips prédéfinis (famille / boulot / amis) + tag libre ; « Suivant » (ou « Terminer » sur le dernier) → home à la fin.

- [ ] **Step 1: Implement**

`src/screens/Tags.tsx`:
```tsx
import { useState } from 'react'
import type { Go, Screen } from '../App'
import { useStore } from '../state/store'
import { t } from '../lib/i18n'

const PREDEFINIS = ['famille', 'boulot', 'amis']

export default function Tags({ go, screen }: { go: Go; screen: Extract<Screen, { name: 'tags' }> }) {
  const { data, dispatch } = useStore()
  const lang = data.lang
  const [index, setIndex] = useState(screen.index)
  const [libre, setLibre] = useState('')

  const id = screen.ids[index]
  const personne = data.personnes.find((p) => p.id === id)

  if (!personne) {
    go({ name: 'home' })
    return null
  }

  const dernier = index + 1 >= screen.ids.length

  function basculer(tag: string) {
    if (!personne) return
    const tags = personne.tags.includes(tag)
      ? personne.tags.filter((t_) => t_ !== tag)
      : [...personne.tags, tag]
    dispatch({ type: 'definirTags', personneId: personne.id, tags })
  }

  function ajouterLibre() {
    const propre = libre.trim().toLowerCase()
    if (!propre || !personne || personne.tags.includes(propre)) {
      setLibre('')
      return
    }
    dispatch({ type: 'definirTags', personneId: personne.id, tags: [...personne.tags, propre] })
    setLibre('')
  }

  function suivant() {
    setLibre('')
    if (dernier) go({ name: 'home' })
    else setIndex(index + 1)
  }

  const tous = [...new Set([...PREDEFINIS, ...personne.tags])]

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6">
      <h2 className="mb-1 text-3xl font-light">{personne.nom}</h2>
      <p className="mb-2 text-lg text-zinc-400">{t(lang, 'tags.title')}</p>
      <p className="mb-8 text-xs text-zinc-600">{t(lang, 'tags.hint')}</p>

      <div className="mb-6 flex flex-wrap justify-center gap-2">
        {tous.map((tag) => (
          <button
            key={tag}
            onClick={() => basculer(tag)}
            className={
              personne.tags.includes(tag)
                ? 'rounded-full bg-zinc-100 px-4 py-1.5 text-sm text-zinc-900'
                : 'rounded-full border border-zinc-700 px-4 py-1.5 text-sm text-zinc-400 hover:border-zinc-500'
            }
          >
            {tag}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          ajouterLibre()
        }}
      >
        <input
          value={libre}
          onChange={(e) => setLibre(e.target.value)}
          placeholder={t(lang, 'tags.placeholder')}
          className="rounded-xl border border-zinc-800 bg-transparent px-4 py-2 text-sm outline-none placeholder:text-zinc-600 focus:border-zinc-500"
        />
      </form>

      <button className="btn-primary mt-10 w-full text-center" onClick={suivant}>
        {dernier ? t(lang, 'tags.done') : t(lang, 'tags.next')}
      </button>
    </div>
  )
}
```

- [ ] **Step 2: Verify manually**

Run: `npm run build && npm run dev`
Expected: après une session de notation → « Ajouter des tags » → chips toggleables par personne, tag libre ajouté par Entrée, « Terminer » sur la dernière → Home. Les tags persistent après reload.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: tagging optionnel post-notation"
```

---

### Task 11: Export / import dans Home

**Files:**
- Modify: `src/screens/Home.tsx`

**Interfaces:**
- Consumes: `exporter`, `parseImport` (Task 4), actions `remplacer` / `fusionnerImport` (Task 6).
- Produces: bouton Exporter (télécharge `cercle-social-YYYY-MM-DD.json`) ; bouton Importer (input file caché) → si parse OK, panneau « Remplacer tout / Fusionner / Annuler » ; si erreur, message `home.importError`.

- [ ] **Step 1: Implement**

Dans `src/screens/Home.tsx`, ajouter les imports :
```tsx
import { useRef, useState } from 'react'
import { exporter, parseImport } from '../lib/importExport'
import type { AppData } from '../lib/model'
```

Dans le composant `Home`, ajouter l'état et les handlers :
```tsx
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
```

Avant `</footer>` (dans le footer, remplacer son contenu) :
```tsx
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
```

- [ ] **Step 2: Verify manually**

Run: `npm run build && npm run dev`
Expected: Exporter télécharge un .json valide. L'importer → panneau Remplacer/Fusionner/Annuler ; Remplacer restaure à l'identique ; importer un fichier bidon → message d'erreur, données intactes.

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: export/import JSON depuis l'accueil"
```

---

### Task 12: Anneaux concentriques D3

**Files:**
- Create: `src/viz/rings.ts`
- Modify: `src/screens/Circle.tsx` (remplace le placeholder)
- Test: `src/viz/rings.test.ts`

**Interfaces:**
- Consumes: `noteActuelle`.
- Produces:
  - `interface PersonnePlacee { nom: string; valeur: number /* 1..10 */; tags: string[] }`
  - `placerAngles(personnes: PersonnePlacee[]): (PersonnePlacee & { angle: number })[]` — pur, testé : répartit les personnes d'un même anneau à angles réguliers (offset par anneau pour éviter l'alignement).
  - `renderRings(svg: SVGSVGElement, personnes: PersonnePlacee[], size: number, labelMoi: string): void` — idempotent (clear puis draw).

- [ ] **Step 1: Write failing test for placerAngles**

`src/viz/rings.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { placerAngles, type PersonnePlacee } from './rings'

function p(nom: string, valeur: number): PersonnePlacee {
  return { nom, valeur, tags: [] }
}

describe('placerAngles', () => {
  it('répartit les personnes du même anneau à angles réguliers', () => {
    const places = placerAngles([p('A', 3), p('B', 3), p('C', 3), p('D', 7)])
    const anneaux3 = places.filter((x) => x.valeur === 3).map((x) => x.angle)
    expect(anneaux3).toHaveLength(3)
    const ecart1 = (anneaux3[1] - anneaux3[0] + 2 * Math.PI) % (2 * Math.PI)
    const ecart2 = (anneaux3[2] - anneaux3[1] + 2 * Math.PI) % (2 * Math.PI)
    expect(ecart1).toBeCloseTo((2 * Math.PI) / 3, 5)
    expect(ecart2).toBeCloseTo((2 * Math.PI) / 3, 5)
  })

  it('conserve toutes les personnes', () => {
    expect(placerAngles([p('A', 1), p('B', 10)])).toHaveLength(2)
  })
})
```

- [ ] **Step 2: Run test, verify failure**

Run: `npm test`
Expected: FAIL — `./rings` introuvable.

- [ ] **Step 3: Implement rings.ts**

`src/viz/rings.ts`:
```ts
import * as d3 from 'd3'

export interface PersonnePlacee {
  nom: string
  valeur: number // 1..10
  tags: string[]
}

export function placerAngles(
  personnes: PersonnePlacee[],
): (PersonnePlacee & { angle: number })[] {
  const parAnneau = d3.group(personnes, (p) => p.valeur)
  const resultat: (PersonnePlacee & { angle: number })[] = []
  for (const [valeur, groupe] of parAnneau) {
    // Offset dépendant de l'anneau pour éviter que tous les anneaux s'alignent sur le même rayon.
    const offset = (valeur * Math.PI) / 7
    groupe.forEach((p, i) => {
      resultat.push({ ...p, angle: offset + (i * 2 * Math.PI) / groupe.length })
    })
  }
  return resultat
}

export function renderRings(
  svg: SVGSVGElement,
  personnes: PersonnePlacee[],
  size: number,
  labelMoi: string,
): void {
  const sel = d3.select(svg)
  sel.selectAll('*').remove()
  sel.attr('viewBox', `0 0 ${size} ${size}`)

  const centre = size / 2
  const rayonMax = size / 2 - 24
  const rayon = (valeur: number) => (valeur / 10) * rayonMax

  const g = sel.append('g').attr('transform', `translate(${centre},${centre})`)

  // Anneaux 1..10
  g.selectAll('circle.anneau')
    .data(d3.range(1, 11))
    .join('circle')
    .attr('class', 'anneau')
    .attr('r', rayon)
    .attr('fill', 'none')
    .attr('stroke', '#27272a')
    .attr('stroke-width', 1)

  // Moi, au centre
  g.append('circle').attr('r', 5).attr('fill', '#fafafa')
  g.append('text')
    .attr('y', 20)
    .attr('text-anchor', 'middle')
    .attr('fill', '#71717a')
    .attr('font-size', 11)
    .text(labelMoi)

  // Personnes
  const places = placerAngles(personnes)
  const noeud = g
    .selectAll('g.personne')
    .data(places)
    .join('g')
    .attr('class', 'personne')
    .attr(
      'transform',
      (d) => `translate(${rayon(d.valeur) * Math.cos(d.angle)},${rayon(d.valeur) * Math.sin(d.angle)})`,
    )

  noeud.append('circle').attr('r', 4).attr('fill', '#a1a1aa')
  noeud
    .append('text')
    .attr('y', -9)
    .attr('text-anchor', 'middle')
    .attr('fill', '#d4d4d8')
    .attr('font-size', 11)
    .text((d) => d.nom)
}
```

- [ ] **Step 4: Run tests, verify pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Implement Circle screen**

`src/screens/Circle.tsx`:
```tsx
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
```

- [ ] **Step 6: Verify manually**

Run: `npm run build && npm run dev`
Expected: avec quelques personnes notées — 10 anneaux, « moi » au centre, chaque personne sur l'anneau de sa note actuelle, noms lisibles, plusieurs personnes sur un même anneau bien réparties.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: visualisation anneaux concentriques D3"
```

---

### Task 13: Trajectoires dans le temps

**Files:**
- Create: `src/viz/timeline.ts`
- Modify: `src/screens/History.tsx` (remplace le placeholder)

**Interfaces:**
- Consumes: `AppData`.
- Produces:
  - `interface Serie { nom: string; points: { date: Date; valeur: number }[] }`
  - `seriesDepuis(data: AppData, personneId?: string): Serie[]` — pur, testé : une série par personne ayant ≥ 1 note (ou la seule personne demandée), points triés par date.
  - `renderTimeline(svg: SVGSVGElement, series: Serie[], width: number, height: number): void` — axe X temps, axe Y **1 en haut** (proche) → 10 en bas, une ligne + points par série, label en bout de ligne. Idempotent.

- [ ] **Step 1: Write failing test for seriesDepuis**

`src/viz/timeline.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { emptyData, type AppData } from '../lib/model'
import { seriesDepuis } from './timeline'

const d: AppData = {
  ...emptyData(),
  personnes: [
    { id: 'a', nom: 'Alice', tags: [], createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'b', nom: 'Bob', tags: [], createdAt: '2026-01-01T00:00:00.000Z' },
    { id: 'c', nom: 'Chloé', tags: [], createdAt: '2026-01-01T00:00:00.000Z' }, // jamais notée
  ],
  notes: [
    { id: 'n2', personneId: 'a', valeur: 4, date: '2026-06-01T00:00:00.000Z' },
    { id: 'n1', personneId: 'a', valeur: 2, date: '2026-01-02T00:00:00.000Z' },
    { id: 'n3', personneId: 'b', valeur: 8, date: '2026-02-01T00:00:00.000Z' },
  ],
}

describe('seriesDepuis', () => {
  it('une série par personne notée, points triés par date', () => {
    const series = seriesDepuis(d)
    expect(series.map((s) => s.nom).sort()).toEqual(['Alice', 'Bob'])
    const alice = series.find((s) => s.nom === 'Alice')!
    expect(alice.points.map((p) => p.valeur)).toEqual([2, 4])
  })

  it('filtre sur une personne si demandé', () => {
    expect(seriesDepuis(d, 'b').map((s) => s.nom)).toEqual(['Bob'])
  })
})
```

- [ ] **Step 2: Run test, verify failure**

Run: `npm test`
Expected: FAIL — `./timeline` introuvable.

- [ ] **Step 3: Implement timeline.ts**

`src/viz/timeline.ts`:
```ts
import * as d3 from 'd3'
import type { AppData } from '../lib/model'

export interface Serie {
  nom: string
  points: { date: Date; valeur: number }[]
}

export function seriesDepuis(data: AppData, personneId?: string): Serie[] {
  return data.personnes
    .filter((p) => (personneId ? p.id === personneId : true))
    .map((p) => ({
      nom: p.nom,
      points: data.notes
        .filter((n) => n.personneId === p.id)
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((n) => ({ date: new Date(n.date), valeur: n.valeur })),
    }))
    .filter((s) => s.points.length > 0)
}

export function renderTimeline(
  svg: SVGSVGElement,
  series: Serie[],
  width: number,
  height: number,
): void {
  const sel = d3.select(svg)
  sel.selectAll('*').remove()
  sel.attr('viewBox', `0 0 ${width} ${height}`)

  const marge = { top: 16, right: 90, bottom: 28, left: 28 }
  const dates = series.flatMap((s) => s.points.map((p) => p.date))
  if (dates.length === 0) return

  const x = d3
    .scaleTime()
    .domain(d3.extent(dates) as [Date, Date])
    .range([marge.left, width - marge.right])
  // 1 (proche) en HAUT, 10 (périphérie) en bas — l'axe se lit comme une distance.
  const y = d3
    .scaleLinear()
    .domain([1, 10])
    .range([marge.top, height - marge.bottom])

  sel
    .append('g')
    .attr('transform', `translate(0,${height - marge.bottom})`)
    .call(d3.axisBottom(x).ticks(5).tickSizeOuter(0))
    .attr('color', '#52525b')

  sel
    .append('g')
    .attr('transform', `translate(${marge.left},0)`)
    .call(d3.axisLeft(y).tickValues([1, 5, 10]).tickSizeOuter(0))
    .attr('color', '#52525b')

  const couleur = d3.scaleOrdinal<string, string>(d3.schemeTableau10).domain(series.map((s) => s.nom))
  const ligne = d3
    .line<{ date: Date; valeur: number }>()
    .x((p) => x(p.date))
    .y((p) => y(p.valeur))

  for (const s of series) {
    sel
      .append('path')
      .datum(s.points)
      .attr('fill', 'none')
      .attr('stroke', couleur(s.nom))
      .attr('stroke-width', 1.5)
      .attr('d', ligne)
    sel
      .selectAll(null)
      .data(s.points)
      .join('circle')
      .attr('cx', (p) => x(p.date))
      .attr('cy', (p) => y(p.valeur))
      .attr('r', 3)
      .attr('fill', couleur(s.nom))
    const fin = s.points[s.points.length - 1]
    sel
      .append('text')
      .attr('x', x(fin.date) + 8)
      .attr('y', y(fin.valeur) + 4)
      .attr('fill', couleur(s.nom))
      .attr('font-size', 11)
      .text(s.nom)
  }
}
```

- [ ] **Step 4: Run tests, verify pass**

Run: `npm test`
Expected: PASS.

- [ ] **Step 5: Implement History screen**

`src/screens/History.tsx`:
```tsx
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
```

- [ ] **Step 6: Verify manually**

Run: `npm run build && npm run dev`
Expected: courbes par personne (couleurs distinctes, labels en bout), axe Y avec 1 en haut ; sélecteur pour isoler une trajectoire ; re-noter quelqu'un ajoute un point.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: trajectoires des notes dans le temps (D3)"
```

---

### Task 14: Dockerfile + nginx + compose + workflow

**Files:**
- Create: `deploy/Dockerfile`, `deploy/nginx.conf`, `docker-compose.yml`, `.github/workflows/deploy.yml`, `README.md`

**Interfaces:**
- Consumes: `npm run build` → `dist/`.
- Produces: image nginx servant la SPA ; stack compose attachée au réseau `ravetycoon_default` ; workflow de déploiement sur push `main`.

- [ ] **Step 1: Write deploy files**

`deploy/Dockerfile`:
```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
```

`deploy/nginx.conf`:
```nginx
server {
    listen 80;
    server_name _;
    root /usr/share/nginx/html;
    index index.html;

    # SPA : toute route inconnue retombe sur index.html
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Assets fingerprintés par Vite : cache long
    location /assets/ {
        add_header Cache-Control "public, max-age=31536000, immutable";
    }
}
```

`docker-compose.yml`:
```yaml
# Stack socialcircle.jimmydore.fr — un conteneur nginx servant la SPA statique.
# Pas de ports publiés : le trafic arrive via le Caddy partagé (stack ravetycoon)
# qui reverse-proxy vers ce conteneur sur le réseau Docker `ravetycoon_default`.
# ATTENTION : ne pas nommer ce service `web` (collision d'alias DNS avec
# l'upstream Caddy de ravetycoon).
services:
  socialcircle:
    build:
      context: .
      dockerfile: deploy/Dockerfile
    image: socialcircle-web
    container_name: socialcircle-web
    restart: unless-stopped
    networks:
      - ravetycoon_default

networks:
  ravetycoon_default:
    external: true
```

`.github/workflows/deploy.yml`:
```yaml
name: Deploy to Hetzner

on:
  push:
    branches: [main]
  workflow_dispatch:

concurrency:
  group: deploy-socialcircle
  cancel-in-progress: false

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm test
      - run: npm run build

  deploy:
    runs-on: ubuntu-latest
    needs: test
    steps:
      - name: Configure SSH
        run: |
          mkdir -p ~/.ssh
          echo "${{ secrets.DEPLOY_SSH_KEY }}" > ~/.ssh/id_ed25519
          chmod 600 ~/.ssh/id_ed25519
          echo "${{ secrets.DEPLOY_KNOWN_HOSTS }}" > ~/.ssh/known_hosts
          chmod 644 ~/.ssh/known_hosts

      - name: Deploy on server
        run: |
          ssh -i ~/.ssh/id_ed25519 root@77.42.23.215 'bash -s' <<'EOF'
          set -euo pipefail
          REPO=https://github.com/JimmyDore/social-circle.git
          DIR=/root/socialcircle
          if [ -d "$DIR/.git" ]; then
            cd "$DIR"
            git fetch --prune origin
            git checkout -B main origin/main
          else
            git clone "$REPO" "$DIR"
            cd "$DIR"
          fi
          docker compose up -d --build
          docker image prune -f
          EOF

      - name: Health check
        run: |
          for i in $(seq 1 30); do
            code=$(curl -fsS -o /dev/null -w '%{http_code}' https://socialcircle.jimmydore.fr/ || true)
            if [ "$code" = "200" ]; then
              echo "Health check passed on attempt $i"
              exit 0
            fi
            echo "Attempt $i: got '$code', retrying in 5s..."
            sleep 5
          done
          echo "Health check failed after 30 attempts"
          exit 1
```

`README.md`:
```markdown
# Cercle social

Cartographie de son cercle social : chaque personne reçoit une note de
distance de 1 (noyau) à 10 (périphérie), à l'instinct. Les notes sont des
événements horodatés, jamais écrasés — la dérive dans le temps est la
moitié de l'intérêt. Visualisation en anneaux concentriques (D3).

**Vie privée :** aucune donnée ne quitte le navigateur. Pas de backend, pas
de compte, pas d'analytics — tout vit en localStorage. Pense à exporter
régulièrement (bouton Exporter) : c'est la seule sauvegarde.

https://socialcircle.jimmydore.fr — chaque visiteur a sa propre instance
privée dans son navigateur.

## Dev

npm install && npm run dev — tests : npm test — build : npm run build

## Déploiement

Push sur `main` → GitHub Actions teste, build, déploie sur le VPS
(conteneur nginx derrière le Caddy partagé) et vérifie la prod.
Spécs : docs/superpowers/specs/, plan : docs/superpowers/plans/.
```

- [ ] **Step 2: Verify docker build locally (si Docker dispo)**

Run: `docker build -f deploy/Dockerfile -t socialcircle-test . && docker run --rm -d -p 8080:80 --name sc-test socialcircle-test && sleep 1 && curl -s -o /dev/null -w '%{http_code}\n' http://localhost:8080/ && docker rm -f sc-test`
Expected: `200`. (Si Docker absent en local : sauter, le workflow le validera.)

- [ ] **Step 3: Commit (ne pas pousser encore)**

```bash
git add -A
git commit -m "chore: Dockerfile, compose, workflow de déploiement"
```

---

### Task 15: Mise en service (secrets, Caddy, DNS, premier déploiement)

**Files:**
- Modify (sur le VPS): `/root/ravetycoon/deploy/Caddyfile`

**Interfaces:**
- Consumes: workflow Task 14 ; secrets des repos existants.
- Produces: https://socialcircle.jimmydore.fr en production.

- [ ] **Step 1: Vérifier le DNS (action utilisateur si manquant)**

Run: `dig +short socialcircle.jimmydore.fr A`
Expected: `77.42.23.215`. Sinon → demander à Jimmy d'ajouter l'enregistrement **A `socialcircle` → 77.42.23.215** et attendre la propagation avant Step 4.

- [ ] **Step 2: Copier les secrets GitHub**

Les secrets `DEPLOY_SSH_KEY` et `DEPLOY_KNOWN_HOSTS` existent dans les repos mpp-dashboard / RaveTycoon mais leurs valeurs ne sont pas relisibles via l'API. Deux options :
1. La clé privée de déploiement est peut-être disponible localement (vérifier `~/.ssh/`, sinon demander à Jimmy).
2. Sinon, générer une paire dédiée et l'autoriser sur le serveur :

```bash
ssh-keygen -t ed25519 -N '' -C 'deploy-socialcircle' -f /tmp/deploy_socialcircle
ssh root@77.42.23.215 'cat >> /root/.ssh/authorized_keys' < /tmp/deploy_socialcircle.pub
gh secret set DEPLOY_SSH_KEY -R JimmyDore/social-circle < /tmp/deploy_socialcircle
ssh-keyscan 77.42.23.215 2>/dev/null | gh secret set DEPLOY_KNOWN_HOSTS -R JimmyDore/social-circle
rm /tmp/deploy_socialcircle /tmp/deploy_socialcircle.pub
```

- [ ] **Step 3: Ajouter le vhost Caddy sur le VPS**

```bash
ssh root@77.42.23.215 'bash -s' <<'EOF'
set -euo pipefail
grep -q 'socialcircle.jimmydore.fr' /root/ravetycoon/deploy/Caddyfile || cat >> /root/ravetycoon/deploy/Caddyfile <<'CADDY'

socialcircle.jimmydore.fr {
	reverse_proxy socialcircle-web:80
}
CADDY
docker exec ravetycoon-caddy-1 caddy reload --config /etc/caddy/Caddyfile
EOF
```
Expected: reload sans erreur. (Le cert Let's Encrypt sera émis à la première requête une fois le DNS propagé et le conteneur up.)

- [ ] **Step 4: Push et premier déploiement**

```bash
git push origin main
gh run watch --repo JimmyDore/social-circle --exit-status
```
Expected: jobs `test` puis `deploy` verts, health check 200.

- [ ] **Step 5: Vérification finale**

Run: `curl -sI https://socialcircle.jimmydore.fr/ | head -3`
Expected: `HTTP/2 200`, cert Let's Encrypt valide. Ouvrir l'app, ajouter une personne, la noter, vérifier le cercle — puis annoncer la mise en ligne à Jimmy.

- [ ] **Step 6: Commit final éventuel**

Si des ajustements ont été nécessaires (docs, workflow), commit + push.

---

## Self-Review (fait à l'écriture du plan)

- **Spec coverage** : concept/échelle (T2-T3), UX notation épurée (T9), pas de note précédente ni moyenne (T9 — rien de tel n'est rendu), append-only + garde-fou testé (T6), tags post-notation (T10), saisie en rafale (T8), boucle de retour file + tirage pondéré (T3, T7), export/import remplacer-fusionner (T4, T11), anneaux D3 (T12), trajectoires (T13), i18n fr/en (T5), localStorage versionné (T2), deploy Caddy/Docker/Actions + DNS (T14-T15). ✔
- **Placeholders** : aucun TBD ; tout code montré. ✔
- **Type consistency** : `Screen`/`Go` (T7) utilisés par T8-T13 ; `PersonnePlacee` (T12), `Serie` (T13), actions du store (T6) cohérents. ✔
