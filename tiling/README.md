# Pipeline de tuilage

Le pipeline convertit les livraisons géographiques en PMTiles et calcule les seuils de l'application. Les quatre CSV de [catalogs/](../catalogs/README.md) définissent les champs de scores attendus. Le tuilage conserve les propriétés géographiques ; le lecteur commun des catalogues définit les champs analysés par `compute_quantiles.js`.

## Prérequis

La voie native utilise GDAL avec les pilotes Parquet et GeoJSONSeq, Tippecanoe, PMTiles CLI et Node.js. Les outils doivent être disponibles dans le terminal. La voie Docker utilise Docker pour GDAL, Tippecanoe et PMTiles ; Node.js reste nécessaire sur l'hôte pour les seuils.

## Entrées

Les fichiers sont placés sous `data_raw/`. Le nom `AggloGG` comporte deux « g ».

| Indice et territoire | Tronçons | Grille 200 m | Secteurs |
| --- | --- | --- | --- |
| `walkability/AggloGG/` | `step3_index.parquet` | `step3_aggregated_index_carreau200.parquet` | `step3_aggregated_index_gg_infra_communal.parquet` |
| `walkability/CantonGE/` | `step3_index.parquet` | `step3_aggregated_index_carreau200.parquet` | `step3_aggregated_index_girec.parquet` |
| `cyclability/AggloGG/` | `step3_index.parquet` | `step3_aggregated_index_carreau200.parquet` | `step3_aggregated_index_gg_infra_communal.parquet` |
| `cyclability/CantonGE/` | `step3_index.parquet` | `step3_aggregated_index_carreau200.parquet` | `step3_aggregated_index_gg_infra_communal.parquet` |

La frontière cantonale est lue depuis `perimeter/CAD_LIMITE_CANTON_SANS_LAC.parquet`, avec repli sur `perimeter/CAD_LIMITE_CANTON.parquet`. Le script natif prépare aussi `perimeter/points_noirs_provelo.geojson` pour `public/data/perimeter/points_noirs_provelo.geojson` et renseigne la propriété `Qualification`. Cette préparation PROVELO n'est pas effectuée par le script Docker.

Les scripts conservent des chemins de repli pour certaines livraisons : fichiers de tronçons/grille directement sous le dossier d'indice, et fichiers `girec` pour certains secteurs. Utiliser la structure du tableau pour les nouvelles livraisons ; un fichier préféré absent peut autrement conduire à réutiliser un fichier de repli plus ancien.

## Catalogue et contrôle préalable

Mettre à jour le CSV du couple indice/territoire concerné, puis exécuter :

```sh
npm run catalogs:check
npm run test:catalogs
```

Ces contrôles valident la structure des catalogues. Ils n'ouvrent pas les Parquet et ne certifient pas leur correspondance avec une nouvelle livraison. Vérifier séparément champs, unités, SCR, normalisation, valeurs manquantes et définition des agrégations.

## Exécution

Choisir une voie :

```sh
npm run tile
```

ou :

```sh
npm run tile:docker
```

Sans filtre, les deux scripts traitent tous les jeux qu'ils trouvent, remplacent leurs sorties et appellent le calcul des seuils à la fin. Le pipeline natif accepte une reconstruction ciblée :

```sh
npm run tile -- --mode bikeability --territory grandGeneve
```

Les valeurs acceptées sont `walkability`/`bikeability` et `grandGeneve`/`cantonGeneve`. Un filtre peut être utilisé seul pour sélectionner plusieurs jeux. La commande ciblée exige les trois supports du couple sélectionné avant de remplacer une sortie ; elle laisse les autres indices, territoires et compléments PROVELO/périmètre inchangés. L'alternative Docker ne propose pas ces filtres.

Pour préparer les sorties hors des emplacements actifs, le pipeline natif accepte `ATLAS_TILING_RAW_DIR` (racine des entrées contenant les dossiers d'indices), `ATLAS_TILING_OUT_DIR` (MBTiles et sous-dossier `tmp/`), `ATLAS_TILING_PUBLIC_TILES_DIR` (PMTiles) et `ATLAS_THRESHOLD_OUTPUT` (manifeste de seuils). Pour un calcul ciblé en préparation, fournir une copie du manifeste existant à ce dernier emplacement. Les chemins par défaut restent ceux du dépôt.

Conserver la livraison précédente avant remplacement ; ne pas lancer un nettoyage global comme première étape d'une mise à jour partielle.

Les tronçons et secteurs passent par une reprojection WGS84, un export GeoJSONSeq/NDJSON, Tippecanoe puis une conversion PMTiles. La grille 200 m utilise un tuilage sans simplification et un export direct : le code actuel ne force pas sa reprojection. Vérifier son SCR avant le tuilage.

## Sorties

Les préfixes sont `walk_agglo`, `walk_canton`, `bike_agglo` et `bike_canton`. Chaque préfixe produit les suffixes `_segment`, `_carreau200` et `_infracommunal`.

| Fichier | Emplacement |
| --- | --- |
| MBTiles | `data_tiles/<préfixe>_<suffixe>.mbtiles` |
| PMTiles | `public/tiles/<préfixe>_<suffixe>.pmtiles` |
| Intermédiaire des seuils | `data_tiles/tmp/<préfixe>_<suffixe>.ndjson` |
| Frontière cantonale | `public/tiles/canton_perimeter.pmtiles` |
| Seuils et statistiques | `public/data/attribute_thresholds.json` |

Les couches internes attendues sont :

| Indice | Tronçons | Grille | Secteurs |
| --- | --- | --- | --- |
| Marche | `walknet` | `carreau200` | `zone_trafic` |
| Vélo | `bikenet` | `carreau200` | `infra_communal` |

Le navigateur demande ces noms de couches ; ils sont distincts du nom des fichiers PMTiles.

## Seuils et statistiques

```sh
npm run tile:thresholds
```

`compute_quantiles.js` lit les quatre CSV par `catalogs/load-catalogs.mjs`, puis les NDJSON de `data_tiles/tmp/`. Il retient les valeurs numériques entre 0 et 1 pour les champs de l'indice, des classes et des attributs. Il écrit dix seuils quantiles lorsque l'effectif valide atteint dix valeurs, ainsi que les statistiques de chaque champ disponible.

Le manifeste est séparé par indice, territoire et échelle. Pour actualiser seulement vélo/GG :

```sh
npm run tile:thresholds -- --mode bikeability --territory grandGeneve
```

Le calcul ciblé exige un manifeste existant et les trois NDJSON sélectionnés. Il actualise uniquement les branches ciblées et écrit le résultat après calcul complet. Les autres branches sont conservées. Le mode complet sans filtre reste une reconstruction d'ensemble : contrôler les jeux effectivement présents et la cohérence des versions avant livraison.

## Lecture locale

Vite sert directement les fichiers sous `public/tiles/`, accessibles par `/tiles/`. L'application charge le jeu correspondant à l'indice, au territoire et à l'échelle sélectionnés.

Martin est optionnel. `npm run martin` utilise Docker et expose les PMTiles sur le port 3000 par défaut ; `PORT=3001 npm run martin` choisit un autre port. Le script lance un conteneur détaché lorsqu'il n'est pas exécuté dans un terminal interactif. Vérifier l'URL TileJSON effectivement exposée, puis la renseigner dans `.env.local`. Une URL TileJSON configurée est prioritaire sur PMTiles.

Pour la validation de l'interface et la publication des tuiles sur R2, suivre le [README principal](../README.md) et le [guide de déploiement](../docs/DEPLOYMENT.md).
