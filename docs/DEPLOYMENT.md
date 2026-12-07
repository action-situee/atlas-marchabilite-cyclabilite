# Déploiement de l'atlas

## Configuration du dépôt

| Élément | Valeur dans le dépôt |
| --- | --- |
| Application | React / Vite / MapLibre GL / PMTiles |
| Build de publication | `npm run build:release` |
| Répertoire publié | `build/` |
| Projet déclaré dans `wrangler.toml` | `atlas-marchabilite-cyclabilite` |
| URL canonique configurée | `https://active.situee.ch` |
| Catalogues | Quatre CSV dans `catalogs/`, importés au build |
| Tuiles de production | URL R2 configurées par variables `VITE_*` |

Configuration du compte vérifiée le 7 décembre 2026 : le projet Pages `atlas-marchabilite-cyclabilite` est relié à ce dépôt GitHub, sa branche de production est `main` et les déploiements automatiques sont activés. La commande a été mise à jour vers `npm run build:release` ; la sortie reste `build/`. Le commit effectivement publié doit être vérifié après chaque publication.

## Préparer une version

Conserver la livraison précédente, puis suivre le [guide de tuilage](../tiling/README.md) pour actualiser ensemble données, catalogue et seuils. Contrôler l'interface dans le navigateur intégré à Codex.

```sh
npm run check
npm audit --audit-level=moderate
npm run build:release
npm run release:check
git diff --check
```

Le build génère les routes `/`, `/marchabilite` et `/cyclabilite`, `robots.txt` et `sitemap.xml`. La variable `VITE_SITE_URL` sert à construire les URL canoniques.

## Variables de build

Les variables `VITE_*` sont consommées pendant le build et sont publiques. N'y placer aucun secret. Le build de développement `npm run build` lit les fichiers d'environnement Vite, notamment `.env.local`.

Pour la publication, `npm run build:release` charge explicitement les chaînes de la section `[vars]` de `wrangler.toml` et les surcharges `VITE_*` fournies par l'environnement. Il ignore les fichiers `.env*`, vérifie les douze sources d'indice et la frontière, refuse les URL relatives/non HTTPS/locales ou contenant des identifiants, puis génère routes, SEO et fichiers statiques. Le projet requiert Node.js 22 ou plus récent. Ne pas remplacer ce build de publication par un build local.

`wrangler.toml` contient les URL R2 configurées dans le dépôt. Le jeu marche et le jeu vélo utilisent des domaines R2 distincts. Pour chaque indice, renseigner les sources aux trois échelles et pour les deux territoires ; une seule URL de tronçons ne configure pas les autres couches. Les noms des variables se trouvent dans [.env.example](../.env.example) et `src/config/modes.ts`.

Configurer également :

- `VITE_SITE_URL` pour le domaine public ;
- `VITE_TILES_VERSION` pour la version de cache des tuiles et du manifeste de seuils ;
- les noms de couches internes si les valeurs de tuilage diffèrent des valeurs du [guide de tuilage](../tiling/README.md).

Une source TileJSON configurée est prioritaire sur la source PMTiles correspondante. Vérifier qu'aucune URL locale de développement n'est intégrée au build de production.

## Publication cohérente

1. Valider le catalogue du couple indice/territoire concerné et sa correspondance aux propriétés livrées.
2. Générer et vérifier les PMTiles et le manifeste de seuils de la même livraison.
3. Préparer les fichiers sur R2 et les URL du build. Préférer des URL de livraison distinctes pour conserver la version précédente accessible.
4. Donner une nouvelle valeur à `VITE_TILES_VERSION` si des objets sont remplacés à la même URL.
5. Construire l'application avec les variables de production, puis publier le contenu de `build/` sur le projet Pages prévu.
6. Vérifier la page publique, les trois échelles, les quatre couples indice/territoire et les valeurs du panneau sur des objets de contrôle.

Les PMTiles locales, les Parquet, les MBTiles et les intermédiaires ne sont pas versionnés dans Git. Les CSV et `public/data/attribute_thresholds.json` le sont. Un push du code ne remplace pas les objets R2.

### Livraison R2 préparée le 7 décembre 2026

Dans le bucket vélo dont le domaine public est `pub-23cee30d1f03450dbc03f60446ae3cf6.r2.dev`, créer le préfixe `releases/20261202-bike-gg-weights/` et y téléverser seulement les trois fichiers suivants, provenant de `public/tiles/` :

| Fichier | Taille, octets | Taille, Mo décimaux |
| --- | ---: | ---: |
| `bike_agglo_segment.pmtiles` | 201162646 | 201,16 |
| `bike_agglo_carreau200.pmtiles` | 93914283 | 93,91 |
| `bike_agglo_infracommunal.pmtiles` | 4002413 | 4,00 |

Les trois URL vélo/GG de `wrangler.toml` pointent vers ce préfixe. Conserver les anciens objets à la racine du bucket pour que la version publique précédente et le retour arrière restent utilisables. Le bucket vérifié dans le compte est `bikeability`, juridiction UE ; son domaine public correspond à celui configuré dans le dépôt.

Ne pas téléverser les `step3*`, CSV, classeurs attributaires, MBTiles ou Parquet dans R2 : les trois PMTiles contiennent les données cartographiques préparées. Les catalogues, seuils, contours et images sont livrés avec le build Pages. Les jeux marche et CantonGE sont inchangés.

Une éventuelle surcharge Cloudflare des variables `VITE_PM_TILES_BIKE_SEGMENT`, `VITE_PM_TILES_BIKE_CARREAU200` et `VITE_PM_TILES_BIKE_INFRACOMMUNAL` doit reprendre ces URL versionnées. Exécuter `npm run release:check` après le téléversement et avant publication de `main`.


## Chemins de déploiement présents

Le chemin actif vérifié dans le compte est l’intégration Git Cloudflare Pages, sur `main`, avec les déploiements automatiques activés. Le 7 décembre 2026, aucune surcharge de variable n’est définie dans les paramètres de production ; le build de publication utilise donc les valeurs suivies dans `wrangler.toml`.

Le workflow `.github/workflows/cloudflare-pages.yml` exécute TypeScript, catalogues, tests, audit npm et build de publication sur `main`, `marced` et les PR vers `main`. Il conserve le build en artefact. La publication est uniquement manuelle (`workflow_dispatch`, option `deploy`), depuis `main`, via Wrangler et l'environnement GitHub `production`. Elle requiert `CF_API_TOKEN`, `CF_ACCOUNT_ID` et `CF_PROJECT_NAME`.

Avant la publication, le job exécute `npm run release:check`. Ce script compare la version de cache, le fonctionnement des requêtes partielles et les tailles des fichiers R2 avec `config/tile-release.json`. Les SHA-256 du manifeste doivent être comparés lors du téléversement ; une requête partielle ne vérifie pas le contenu complet.

Au contrôle du 7 décembre 2026, les trois anciennes URL Cyclabilité GG à la racine du bucket servent encore des tuiles dont les tailles diffèrent de la livraison locale. Le précontrôle des nouvelles URL versionnées doit échouer tant que les nouveaux objets n'y ont pas été téléversés. Voir le [rapport de vérification](PREDEPLOY-2026-12-07.md).

Si l'intégration Git Cloudflare est utilisée à la place du workflow, définir `main` comme branche de production et `npm run build:release` comme commande, et exécuter le même précontrôle avant publication. Vérifier dans le compte quel chemin est actif pour éviter les publications concurrentes. L'état du compte et des secrets n'est pas attesté par les fichiers du dépôt.

## Contrôle et retour à la version précédente

Contrôler les réponses HTTP et les requêtes partielles des PMTiles, le domaine des sources chargées, la version de cache, les champs sélectionnables et les seuils. Un succès du build ou de la publication ne suffit pas à attester ces points.

Pour revenir à une livraison précédente, restaurer ensemble son build, ses URL de tuiles, ses CSV et ses seuils. Conserver les versions R2 nécessaires jusqu'à validation de la livraison suivante.

## Build statique et protections HTTP

Le build exclut les tuiles et archives locales de `public/tiles/`. `scripts/check-build.mjs` refuse les artefacts de données brutes, fichiers cachés, source maps et fichiers dépassant 25 Mio. Les PMTiles sont publiées séparément sur R2.

`public/_headers` est copié dans le build. Il définit CSP, nosniff, Referrer-Policy, Permissions-Policy et cache des fichiers compilés. La CSP laisse les connexions HTTPS disponibles pour les sources cartographiques configurables ; les styles en ligne et workers Blob sont nécessaires à l'implémentation courante. Vérifier ces en-têtes et toutes les variantes de fond après déploiement, car le serveur Vite standard ne reproduit pas les règles Pages. Voir la [documentation des en-têtes Cloudflare](https://developers.cloudflare.com/pages/configuration/headers/).
