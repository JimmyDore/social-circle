# Cercle social — Design

Date : 2026-07-20 · Statut : validé

## Concept

Web app perso **mono-utilisateur** matérialisant un exercice de cartographie sociale : lister tout son cercle (amis, collègues, famille…) et attribuer à chacun une note de **1 à 10**. L'échelle est une **distance**, pas une qualité : plus le chiffre est bas, plus la personne est proche du noyau. **0 = moi**, le centre, non attribuable. Le cercle se lit comme des anneaux concentriques : les 1-2 collés au centre, les 9-10 en périphérie.

## Principes UX non négociables

1. **La note se donne à l'instinct** — pas de critères, pas de grille. L'UX protège la première réaction.
2. **Une seule personne à l'écran pendant la notation.** Jamais de vue d'ensemble, de liste des autres, ni de moyenne visible pendant qu'on note.
3. **En re-notant, ne PAS montrer la note précédente.** L'app assume d'être frustrante là-dessus, c'est volontaire.
4. **Chaque note est un événement horodaté, jamais un écrasement.** Append-only ; la « note actuelle » = la plus récente. La dérive dans le temps est la moitié de l'intérêt.
5. **Le tagging (famille / boulot / amis) se fait APRÈS la notation seulement.** Optionnel.

### Interdits

- Pas de backend / base de données / API / analytics / tracking.
- Pas d'authentification ni de comptes.
- Pas de vue d'ensemble ou de moyenne pendant la notation.
- Pas d'affichage de la note précédente au moment de re-noter.
- Pas d'écrasement ni de suppression d'une note passée.

## Modèle de données (localStorage uniquement)

```ts
interface Personne { id: string; nom: string; tags: string[]; createdAt: string }   // ISO
interface Note     { id: string; personneId: string; valeur: number /* 1..10 */; date: string }  // append-only
interface AppData  { version: 1; lang: 'fr' | 'en'; personnes: Personne[]; notes: Note[] }
```

- Une seule clé localStorage : `cercle-social:v1`. Champ `version` pour migrations futures sans perte d'historique.
- `notes[]` : append-only, aucune mutation ni suppression.
- Note actuelle d'une personne = sa note à la `date` la plus récente.
- Tirage pour re-notation : pondéré par l'ancienneté de la dernière note (poids ∝ temps écoulé). Les « jamais notés » sont dans une file dédiée, exclus du tirage.
- Export : fichier `.json` = `AppData` + `exportedAt`. Import : choix **Remplacer tout** ou **Fusionner** (union par `id` pour personnes et notes ; tags fusionnés).

## Écrans / boucles d'usage

- **Home (retour)** : à chaque visite, redonne du grain à moudre — ajouter les nouvelles têtes ; re-noter quelqu'un tiré au hasard (pondéré ancienneté) ; liquider la file des jamais-notés. Accès visualisations et export/import.
- **AddPeople (init)** : saisie en rafale sans friction (tous les noms d'un coup), puis notation un par un.
- **Rate (notation)** : une personne plein écran, sélecteur 1-10, valider, suivant. Écran épuré, zéro distraction, zéro contexte (ni note précédente, ni moyenne, ni liste).
- **Tags** : post-notation uniquement, optionnel.
- **Circle (visualisation)** : anneaux concentriques D3 à l'instant T — moi au centre, chaque personne sur son anneau selon sa note actuelle. Hors flux de notation.
- **History** : évolution dans le temps — trajectoire d'une personne et/ou du cercle entier (D3). Hors flux de notation.

## Stack & architecture

React + Vite + TypeScript, Tailwind CSS v4 (plugin Vite), D3.js pour les visualisations, vitest pour les tests. Pas de react-router : routing par état d'écran (app à 6 écrans, YAGNI). i18n maison : dictionnaires `fr` (défaut) / `en`, switch dans l'UI, langue persistée dans `AppData.lang`.

```
src/
├── main.tsx / App.tsx        # routing par état d'écran
├── lib/                      # logique pure, testée unitairement
│   ├── model.ts              # types
│   ├── storage.ts            # load/save localStorage versionné
│   ├── selectors.ts          # note actuelle, tirage pondéré, file jamais-notés
│   ├── importExport.ts       # export/import replace|merge
│   └── i18n.ts               # fr/en
├── state/store.ts            # contexte React + reducer sur AppData
├── screens/                  # Home, AddPeople, Rate, Tags, Circle, History
└── viz/rings.ts, timeline.ts # rendu D3 pur, séparé de React
```

## Déploiement

Le VPS Hetzner (77.42.23.215) utilise un **Caddy partagé** (stack ravetycoon) qui détient 80/443 et gère Let's Encrypt automatiquement — pas de nginx/certbot hôte. On suit le pattern mppstats :

- `deploy/Dockerfile` : build Vite multi-stage → `nginx:alpine` servant la SPA (fallback SPA dans `deploy/nginx.conf`).
- `docker-compose.yml` : service `socialcircle-web`, **aucun port publié**, attaché au réseau externe `ravetycoon_default`. Ne pas nommer le service `web` (collision d'alias DNS avec l'upstream ravetycoon).
- Vhost à ajouter dans `/root/ravetycoon/deploy/Caddyfile` : `socialcircle.jimmydore.fr { reverse_proxy socialcircle-web:80 }` + reload Caddy.
- CI/CD : GitHub Actions sur push `main` — SSH `root@77.42.23.215`, clone/pull dans `/root/socialcircle`, `docker compose up -d --build`, prune, health check HTTPS (30 × 5 s). Secrets repo : `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS` (identiques aux autres repos).
- DNS : enregistrement **A `socialcircle` → 77.42.23.215** (pas d'AAAA, comme les autres sous-domaines).
- Repo GitHub public `JimmyDore/social-circle`.

## Ordre de construction

1. Socle : scaffold Vite, modèle + storage + store, tests.
2. Init : ajout en rafale → notation un par un.
3. Boucle de retour : file des jamais-notés + re-notation pondérée.
4. Tags post-notation.
5. Export / import JSON.
6. Visualisations : anneaux D3, puis trajectoires.
7. Deploy : Dockerfile, compose, workflow, vhost Caddy.

## Tests

- `lib/` couvert en unitaire (vitest) : note actuelle, pondération du tirage, file jamais-notés, merge d'import, versioning storage.
- Garde-fous append-only testés (le store refuse mutation/suppression de note).
