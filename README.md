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
