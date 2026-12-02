# Déploiement de l'atlas

## Configuration du dépôt

| Élément | Valeur dans le dépôt |
| --- | --- |
| Application | React / Vite / MapLibre GL / PMTiles |
| Build | `npm run build` |
| Répertoire publié | `build/` |
| Projet déclaré dans `wrangler.toml` | `atlas-marchabilite-cyclabilite` |
| URL canonique configurée | `https://active.situee.ch` |
| Catalogues | Quatre CSV dans `catalogs/`, importés au build |
| Tuiles de production | URL R2 configurées par variables `VITE_*` |

Ces informations décrivent la configuration locale. La branche de production et le commit effectivement publié doivent être vérifiés dans le projet Cloudflare ; ils ne sont pas déduits d'un push Git.

## Préparer une version

Conserver la livraison précédente, puis suivre le [guide de tuilage](../tiling/README.md) pour actualiser ensemble données, catalogue et seuils. Contrôler l'interface dans le navigateur intégré à Codex.

```sh
npm run catalogs:check
npm run test:catalogs
npm run build
git diff --check
```

Le build génère les routes `/`, `/marchabilite` et `/cyclabilite`, `robots.txt` et `sitemap.xml`. La variable `VITE_SITE_URL` sert à construire les URL canoniques.

## Variables de build

Les variables `VITE_*` sont consommées par Vite pendant le build. Le build local lit les fichiers d'environnement Vite, notamment `.env.local`. `npm run build` ne lit pas automatiquement les valeurs de `wrangler.toml` : pour une livraison de production, rendre les variables nécessaires disponibles dans l'environnement du build et vérifier les URL effectivement intégrées aux fichiers produits.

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

## Chemins de déploiement présents

Cloudflare Pages peut utiliser une intégration Git configurée dans le compte. Son état, sa branche et ses variables restent à confirmer dans Cloudflare avant publication.

Le workflow `.github/workflows/cloudflare-pages.yml` propose également un déclenchement manuel et un déclenchement automatique sur `master`, alors que le dépôt utilise `main`. Il requiert `CF_API_TOKEN`, `CF_ACCOUNT_ID` et `CF_PROJECT_NAME`. Son étape de build ne transmet actuellement que trois variables de sources marche : elle doit être complétée et sa branche alignée avant de servir de procédure automatisée pour l'ensemble de l'atlas. L'audit documentaire ne change pas ce déclenchement.

## Contrôle et retour à la version précédente

Contrôler les réponses HTTP et les requêtes partielles des PMTiles, le domaine des sources chargées, la version de cache, les champs sélectionnables et les seuils. Un succès du build ou de la publication ne suffit pas à attester ces points.

Pour revenir à une livraison précédente, restaurer ensemble son build, ses URL de tuiles, ses CSV et ses seuils. Conserver les versions R2 nécessaires jusqu'à validation de la livraison suivante.
