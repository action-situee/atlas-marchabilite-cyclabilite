# Atlas Marchabilité et Cyclabilité

Application React, TypeScript, Vite et MapLibre GL de restitution des indices de mobilité active du Grand Genève et du Canton de Genève. Les données cartographiques sont préparées en amont, converties en PMTiles et consultées à trois échelles : rue, grille de 200 m et secteur.

## Démarrage local

Avec les dépendances et les tuiles déjà présentes, lancer uniquement le serveur :

```sh
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
```

Ouvrir `/cyclabilite` ou `/marchabilite` sur l'URL retournée par Vite, dans le navigateur intégré à Codex. Sans choix d'indice dans l'URL, l'application ouvre la cyclabilité Grand Genève avec la lecture Méthode Socle. L'ouverture automatique du navigateur système est désactivée. Si le port est occupé, vérifier d'abord le serveur existant.

Pour une première installation des dépendances :

```sh
npm ci
```

Le projet et son workflow utilisent Node.js 22 ou plus récent. Les tuiles PMTiles peuvent être servies directement par Vite depuis `public/tiles/` : Martin n'est pas nécessaire dans cette configuration. Les fonds de carte et le logo utilisent des services externes ; un serveur local ne constitue pas un fonctionnement hors ligne. Le fond initial est OpenFreeMap Bright en 2D, avec les libellés visibles. Les crédits OpenFreeMap, OpenMapTiles et OpenStreetMap restent visibles dans la carte et dans le cartouche des exports PNG A3. Voir la [documentation OpenFreeMap](https://openfreemap.org/quick_start/).

## Répartition des fichiers

| Emplacement | Rôle |
| --- | --- |
| `catalogs/` | Quatre tables CSV autonomes, les vues JSON vélo/GG et leurs lecteurs communs. |
| `src/config/catalogs.ts` | Import des CSV et des vues JSON dans l'application. |
| `src/config/modes.ts` | Thèmes, sources cartographiques et résolution de la configuration du couple indice/territoire. |
| `src/components/AppHeader.tsx` | Organisation des choix d'analyse et mesure de la hauteur de l'en-tête. |
| `src/components/Map.tsx` | Carte, couleurs, interactions et lecture des propriétés. |
| `src/components/MapControls.css` | Groupes de commandes cartographiques et adaptation aux écrans. |
| `src/components/AttributePanel.tsx` | Classes, attributs, légende et distribution du panneau droit. |
| `data_raw/` | Données géographiques sources, locales et exclues de Git. |
| `data_tiles/` | Fichiers intermédiaires, locaux et exclus de Git. |
| `public/tiles/` | PMTiles locales ; les fichiers de tuiles sont exclus de Git. |
| `public/data/attribute_thresholds.json` | Seuils et statistiques précalculés, versionnés. |
| `build/` | Résultat du build, exclu de Git. |

Les dossiers `cyclability/AggloGG`, `cyclability/CantonGE`, `walkability/AggloGG` et `walkability/CantonGE` sont utilisés dans `catalogs/` et `data_raw/`. Les identifiants internes de l'application sont `bikeability`/`walkability` et `grandGeneve`/`cantonGeneve`.

## Catalogues et panneau droit

Les libellés, champs, classes, couleurs de classes, ordres et disponibilités se modifient dans le CSV correspondant, selon le [schéma des catalogues](catalogs/README.md). La carte, le panneau, le radar, la fenêtre d'information et le calcul des seuils utilisent ces tables.

```sh
npm run catalogs:check
npm test
```

Les métadonnées documentaires sont distinctes des scores calculés en amont. Modifier un poids documentaire ne recalcule pas l'indice. Les métadonnées inconnues restent à compléter ; `available` ne prouve pas l'inclusion dans le calcul scientifique.

La politique `score_policy` du catalogue définit la restitution des valeurs. Pour vélo/GG, `as_delivered` affiche directement les scores livrés ; la carte sans sélection de détail suit le champ de lecture choisi, avec `bike_index_hierarchised` par défaut. Le score global suit les deux lectures d’indice ; dans Socle infra, il reste celui de Méthode "Socle" tandis que la carte montre le booléen. Les trois autres catalogues conservent le comportement `legacy_minmax` : renormalisation du panneau et valeur « Moy. classes » dans l’en-tête. Voir le [document de design](design.md).

### Trois lectures pour la cyclabilité GG

Depuis l'évolution du 2 décembre 2026, trois boutons exclusifs, proposés uniquement en cyclabilité/Grand Genève, lisent les champs définis dans [map_views.json](catalogs/cyclability/AggloGG/map_views.json) :

- Méthode équilibrée : `bike_index`, attributs pondérés au sein des classes, puis moyenne des classes à poids égal.
- Méthode "Socle", lecture par défaut : `bike_index_hierarchised`, socle infrastructurel et sécuritaire évalué d’abord, puis attractivité, confort et équipements si le socle est atteint.
- Socle infra : `seuil_atteint`, lecture binaire des conditions minimales du modèle. Ce seuil ne garantit pas à lui seul la sécurité réelle d'un trajet.

Le panneau identifie l’objet avec les noms livrés ou son type de support, sans identifiant technique visible. Le score global suit la lecture sélectionnée ; les explications des méthodes sont accessibles dans les aperçus du groupe Lecture et la fenêtre d’information. La légende compacte reste en bas du panneau, directement après les classes : variable cartographiée, support effectif et repères des couleurs. Détails présente toutes les bornes, leur provenance et la distribution des objets chargés.

Ces valeurs sont livrées et ne sont pas recalculées par l'interface. La vue Socle infra est limitée aux tronçons : les valeurs agrégées sur grille et secteurs peuvent être fractionnaires. Dans cette vue, Quartier et Secteur sont temporairement désactivés, la grille hybride n'est pas utilisée et la palette vert/rouge/gris est fixe. La légende et l'export s'adaptent à la lecture choisie. Voir [design.md](design.md) et [la note de livraison](docs/livraisons/2026-12-02-cyclabilite-gg.md).

## Consultation et navigation

L'en-tête regroupe les choix d'indice, de lecture, de territoire et d'échelle, avec la pastille Score et les informations. Les lectures ne sont plus placées dans une ligne isolée : la grille reste sur une ligne sur grand écran et se répartit en groupes sur les écrans étroits. Sa hauteur réelle est mesurée pour positionner les panneaux.

Le survol alimente le panneau. Un clic sur un objet fige ses valeurs et affiche son contour ; un clic sur un autre objet remplace cette sélection. Recliquez sur l'objet, cliquez dans le vide, appuyez sur Échap ou utilisez Libérer pour reprendre le survol. L'épingle est libérée lorsque l'indice, le territoire, l'échelle, la lecture, le support effectivement affiché ou le fond change. Le contour suit la géométrie rendue, qui peut être un fragment de tuile ; il n'est pas ajouté à l'export PNG.

Le panneau présente des lignes de classes et d'attributs alignées, avec des actions distinctes pour cartographier et déplier. Sur mobile, le bouton Analyse ouvre le panneau ; une épingle l'ouvre automatiquement. Son contenu défile dans l'espace disponible au-dessus des commandes cartographiques.

Les commandes du bas sont regroupées en Navigation, Fond et couleurs, Couches, avec Exporter séparé. Elles restent accessibles en revenant à la ligne sur mobile, y compris les noms, la frontière, les corridors et les catégories PROVELO lorsque l'indice les propose.

## Mise à jour d'une livraison

Les livraisons sont classées par date avant l'indice et le territoire : `data_raw/livraisons/AAAA-MM-JJ/<indice>/<territoire>/`. Chaque dossier conserve les fichiers `step3*`, le catalogue reçu et la note de version éventuelle. Le pipeline ne lit pas cette archive directement ; les fichiers validés sont ensuite intégrés dans les dossiers de travail décrits ci-dessous. Plusieurs livraisons le même jour peuvent être distinguées par un suffixe de version après la date.

1. Conserver la livraison précédente hors des répertoires de travail avant remplacement.
2. Déposer les nouveaux Parquet dans le dossier indice/territoire correspondant sous `data_raw/`.
3. Comparer leurs champs et leurs définitions au CSV ; mettre à jour le catalogue si nécessaire.
4. Valider les catalogues, puis reconstruire les tuiles et leurs seuils.
5. Vérifier les trois échelles et le panneau dans le navigateur intégré, en comparant des objets aux valeurs sources.
6. Construire l'application et contrôler le résultat avant toute publication.

```sh
npm run catalogs:check
npm run tile
npm test
npm run build
```

Le [guide de tuilage](tiling/README.md) décrit les prérequis, les fichiers et l'alternative Docker. Pour cibler uniquement vélo/GG avec le pipeline natif :

```sh
npm run tile -- --mode bikeability --territory grandGeneve
```

Sans filtre, le pipeline traite tous les jeux disponibles. Le calcul des seuils accepte les mêmes filtres et préserve alors les autres couples indice/territoire du manifeste. Conserver les NDJSON de `data_tiles/tmp/` nécessaires aux jeux ciblés ; un jeu ciblé incomplet doit interrompre la mise à jour.

Un changement limité à un libellé ou à l'ordre d'affichage ne nécessite pas de reconstruire les géométries. Un changement de champs ou de valeurs doit être répercuté dans les tuiles et les seuils concernés.

## Configuration des sources

Les valeurs locales sont définies dans `.env.local`, exclu de Git. Voir [.env.example](.env.example). Sans remplacement par une variable d'environnement, les sources PMTiles utilisent `/tiles/` et les noms déclarés dans `src/config/modes.ts`.

Exemple pour les tronçons vélo GG :

```dotenv
VITE_PM_TILES_BIKE_SEGMENT=/tiles/bike_agglo_segment.pmtiles
VITE_BIKE_SOURCE_LAYER=bikenet
```

Une URL TileJSON configurée est prioritaire sur PMTiles. Martin est une alternative optionnelle, décrite dans le guide de tuilage. Les variables `VITE_*` sont intégrées au build ; changer une configuration de production nécessite donc de reconstruire l'application.

## Validation et publication

```sh
npm run check
npm audit --audit-level=moderate
npm run build:release
npm run release:check
git diff --check
```

Pour inspecter le build avec les sources R2, `npm exec vite -- preview --host 127.0.0.1 --port 4173 --strictPort` lance un serveur de prévisualisation. Ouvrir l'URL retournée dans Codex. Les tuiles locales sont servies par le serveur de développement, mais exclues de `build/` : utiliser `npm run dev` pour contrôler ces données avant téléversement.

Le [contrôle du 7 décembre 2026](docs/PREDEPLOY-2026-12-07.md) décrit les corrections, validations et limites. Les PMTiles Cyclabilité GG sont publiées sous des préfixes R2 versionnés ; vérifier leur disponibilité avec `npm run release:check` avant chaque publication.

L'application est configurée pour Cloudflare Pages et les grandes tuiles pour R2. Le [guide de déploiement](docs/DEPLOYMENT.md) précise les variables, le cache et les vérifications de publication. Un push Git ne suffit pas à attester la version effectivement servie.

Le build produit les pages `/`, `/marchabilite` et `/cyclabilite`, ainsi que les fichiers SEO à partir de `VITE_SITE_URL`. Les liens publics utilisent les routes sans hash ; les anciens liens avec hash sont redirigés par l'application.

## Documentation

- [Catalogues et schéma CSV](catalogs/README.md).
- [Pipeline de tuilage](tiling/README.md).
- [Déploiement](docs/DEPLOYMENT.md).
- [Comportement et design de l'interface](design.md).
- [Finalité du produit](PRODUCT.md).
- [Consignes de contribution](src/guidelines/Guidelines.md).
- [Attributions conservées](src/Attributions.md) et [licence du dépôt](LICENSE).

`Example/` est un répertoire local de démonstration distinct, exclu de Git ; il ne définit pas le fonctionnement de cette application.

Dernière livraison intégrée : [cyclabilité GG, 15 décembre 2026](docs/livraisons/2026-12-15-cyclabilite-gg.md), 22 attributs inclus et trois supports.
