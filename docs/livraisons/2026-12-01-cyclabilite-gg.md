# Cyclabilité Grand Genève : livraison du 1er décembre 2026

## État

Livraison intégrée et vérifiée en local le 2 décembre 2026 sur la branche `marced`. Aucune publication Cloudflare ni envoi Git n'a été effectué pour cette livraison. L'activation locale initiale utilisait la version de cache `20261201-bike-gg-hierarchised`.

## Sources reçues

Dossier : `data_raw/livraisons/2026-12-01/cyclability/AggloGG/`. Le classeur `attributs_info_bike_WIP.xlsx`, onglet `attributs_info`, décrit les attributs. La date du dossier désigne la livraison, pas un millésime unique des sources géographiques.

| Fichier | Unité d'observation | Effectif |
| --- | --- | ---: |
| `step3_index.parquet` | Tronçon | 609 755 |
| `step3_aggregated_index_carreau200.parquet` | Carreau de 200 m | 41 432 |
| `step3_aggregated_index_gg_infra_communal.parquet` | Secteur infracommunal | 743 |
| `step3_aggregated_index_girec.parquet` | Secteur GIREC | 475 |

Les trois premiers supports alimentent l'application vélo/GG. Le GIREC est conservé dans la livraison et le dossier de travail, mais n'est pas la source du bouton Secteur pour le GG. Les trois supports actifs sont en WGS84/EPSG:4326 ; les identifiants sont uniques et non manquants.

## Choix confirmés par Marc-Edouard

- Lecture par défaut de l'indice cartographié et de la pastille Score : `bike_index_hierarchised`. Les lectures complémentaires sont décrites dans l'évolution ci-dessous.
- Scores livrés déjà normalisés et orientés : 1 signifie une situation favorable au vélo. Aucune nouvelle inversion ni normalisation min-max.
- Tous les attributs `include_in_index_GG=true` sont activés, même avec un poids initial nul. Température et qualité de l'air sont donc maintenues.
- Contours conservés tels que livrés, sans réparation géométrique.

## Catalogue et interface

Le [catalogue vélo GG](../../catalogs/cyclability/AggloGG/attributes.csv) contient 25 attributs décrits, dont 21 activés et 4 exclus. Il conserve les métadonnées disponibles dans le classeur et les références de ligne source. Les quatre exclus sont `connectivite`, `alentours`, `sens_inverse` et `tourner_droite` ; ils apparaissent grisés comme non retenus dans l'indice. La présence d'une variable dans le fichier ne signifie pas son inclusion dans le calcul.

Les nouveaux champs comprennent `bruit`, `environnement_ouvert_naturel`, `infra_cyclable`, `coupure` et `charge`. Les libellés suivent le classeur reçu. La politique `score_policy=as_delivered` restitue les scores tels quels. Une valeur absente ou invalide est présentée comme manquante, sans être transformée en zéro. Le radar ne dessine pas un profil complet si un score de classe manque.

La carte et la pastille utilisent le même indice livré, indépendamment de la moyenne des cinq classes. Les poids du classeur restent documentaires : l'application ne recalcule pas l'indice. Les trois autres catalogues conservent leur configuration et leur politique de restitution.

## Préparation et activation

Construction ciblée avec `tiling/make_tiles.sh --mode bikeability --territory grandGeneve`, entrées limitées à la nouvelle livraison et sorties préparées dans `data_tiles/releases/2026-12-01-bike-gg/`.

Les archives produites sont `bike_agglo_segment.pmtiles`, `bike_agglo_carreau200.pmtiles` et `bike_agglo_infracommunal.pmtiles`. Le manifeste de seuils actualise seulement les trois entrées vélo/GG. Les branches des autres indices et territoires ont été comparées à la version précédente et sont identiques.

Les données précédentes sont conservées dans `data_raw/livraisons/avant-2026-12-01/cyclability/AggloGG/`. Le catalogue, les seuils et les PMTiles précédents sont sauvegardés sous `data_tiles/archive/avant-2026-12-01/`. Les cinq fichiers livrés sont restés identiques par contrôle SHA-256.

## Contrôles de l'intégration initiale

- Correspondance du drapeau d'inclusion du classeur avec les 21 attributs activés ; présence de ces champs, des cinq classes et de l'indice aux trois échelles.
- Absence de scores d'indice ou de classes manquants, non finis ou hors de l'intervalle 0–1 dans les trois supports actifs. Certains attributs présentent des valeurs manquantes, notamment `coupure` et `vitesse_motorisee` dans les tronçons ; elles restent manquantes dans la restitution.
- Vérification structurelle des trois PMTiles avec `pmtiles verify` et contrôle des noms de couches et des champs.
- Décodage d'une tuile de contrôle par support, dans le secteur de Genève : 30 objets par tuile, soit 90 objets et 2 430 valeurs comparées aux Parquet, avec une tolérance de 10⁻⁶. Ce contrôle ne constitue pas un contrôle exhaustif de toutes les propriétés de toutes les tuiles.
- Contrôle du panneau et des survols aux trois échelles dans le navigateur intégré à Codex ; valeurs de grille et de secteur comparées aux sources à un point de contrôle.
- Contrôle du changement de territoire et absence d'erreur dans la console pendant ces vérifications.
- `npm test` : 38 tests réussis. `npm run build` et `git diff --check` réussis. Le build signale toujours un avertissement de taille du bundle JavaScript.

Les rapports JSON et les empreintes des fichiers sont conservés localement dans `data_tiles/qa/2026-12-01/`.

## Limites conservées

Six géométries de secteurs infracommunaux présentent des auto-intersections : Gland, Arzier-Le Muids, Bougy-Villars, Saint-Oyens, Gimel et Le Chenit. Elles ne sont pas réparées, conformément à la décision de Marc-Edouard. Aucun score n'a été recalculé à partir des géométries.

Le tuilage des tronçons réduit la densité à certains faibles zooms selon les paramètres existants ; les lectures de scores en vue Rue utilisent la grille aux zooms éloignés. La lecture binaire Seuil atteint fait exception et reste sur les tronçons. Les limites méthodologiques, millésimes détaillés et paramètres de calcul doivent être confirmés dans la chaîne de production de l'indice. La colonne `crs` du classeur pour `bruit` contient `2026` ; cette métadonnée source est conservée et reste à vérifier, tandis que le SCR des Parquet livrés est bien EPSG:4326.

## Évolution du 2 décembre 2026 : trois lectures cartographiques

Le fichier [map_views.json](../../catalogs/cyclability/AggloGG/map_views.json) définit désormais trois lectures exclusives pour le seul couple cyclabilité/Grand Genève :

| Lecture | Champ livré | Sens |
| --- | --- | --- |
| Classique | `bike_index` | Attributs pondérés, puis moyenne des classes. |
| Hiérarchisé, par défaut | `bike_index_hierarchised` | Priorité aux conditions minimales du modèle, puis aux autres attributs. |
| Seuil atteint | `seuil_atteint` | Conditions minimales du modèle atteintes ou non, sans garantie de sécurité réelle. |

Les valeurs sont lues telles que livrées ; l'interface ne recalcule aucun de ces champs. La carte, la pastille Score, la légende et l'export suivent la lecture choisie. Les trois autres catalogues ne proposent pas ce sélecteur.

Le contrôle du champ `seuil_atteint` distingue les supports :

| Support livré | Effectif total | Valeurs strictement entre 0 et 1 |
| --- | ---: | ---: |
| Tronçons | 609 755 | 0 |
| Carreaux de 200 m | 41 432 | 13 880 |
| Secteurs infracommunaux GG | 743 | 718 |

Le champ est binaire sur les tronçons, mais fractionnaire sur une partie des agrégats. La vue Seuil atteint reste donc limitée à Rue : Quartier et Secteur sont temporairement désactivés, et le passage hybride à la grille aux zooms éloignés est suspendu pour cette lecture. Aucune fraction n'est convertie arbitrairement en état atteint/non atteint. La palette fixe distingue Atteint en vert, Non atteint en brun et Sans donnée en gris.

La première disposition des nouvelles lectures utilisait des commandes arrondies de 8 px et une deuxième ligne dédiée de 52 px, portée à 80 px pour la vue binaire sur écran étroit. Elle a ensuite été remplacée par l'organisation ergonomique décrite ci-dessous.

Les contrôles et le décompte de tests rapportés dans « Contrôles de l'intégration initiale » concernent cette première intégration ; ils ne constituent pas à eux seuls une validation de ces nouvelles interactions. Les limites géométriques et méthodologiques décrites ci-dessus restent applicables.

### Validation des nouvelles lectures avant réorganisation ergonomique

- 46 tests réussis, dont validation du catalogue des lectures et évaluation des couleurs binaires par MapLibre. Build et contrôle des catalogues réussis ; l'avertissement de taille du bundle reste présent.
- Vérification dans le navigateur intégré : démarrage Hiérarchisé ; passage au Classique au même emplacement ; statuts Atteint et Non atteint au survol ; retour à l'échelle précédente après la vue binaire ; sortie de cette vue par sélection de classe ; absence du sélecteur en vélo/CantonGE et en marchabilité.
- Sur une même maille au point de contrôle affiché `6.08481, 46.18307`, la pastille affiche 0,49 en Classique et 0,76 en Hiérarchisé. Les scores de classes restent identiques lors de ce changement.
- Rendu contrôlé aux largeurs 1 438, 1 181, 768, 390 et 320 px. À 320 px, les espacements de la ligne principale sont réduits pour conserver le bouton d'information visible.
- Les seuils précalculés incluent les trois champs des lectures. Les autres couples indice/territoire sont identiques à la sauvegarde du manifeste antérieure à cette évolution. Version locale de cache : `20261202-bike-gg-views`.
- Le code de l'export reprend la lecture et sa légende. Si la lecture ou les réglages changent pendant sa préparation, l'export est annulé explicitement pour éviter une carte et un cartouche incohérents. Le fichier PNG final n'a pas été vérifié visuellement, la tentative dans le navigateur intégré n'ayant pas abouti à un fichier vérifiable.

## Réorganisation ergonomique du 2 décembre 2026

L'en-tête est désormais porté par `AppHeader.tsx` : indice, lecture, territoire et échelle sont organisés dans une grille cohérente, avec le score et les informations. La disposition de grand écran tient sur une ligne d'environ 76 px ; les groupes se répartissent sur plusieurs lignes lorsque la largeur diminue. La hauteur réelle est mesurée par `ResizeObserver` et transmise au reste de l'interface dans `--app-header-height`. La ligne isolée de lectures n'est plus utilisée. Les commandes ont des angles arrondis de 6 px.

Un clic fixe l'objet dans le panneau, avec le statut Objet épinglé et un contour cartographique. Un autre objet remplace la sélection ; le même objet, un clic dans le vide, Échap ou Libérer la retirent. Les valeurs restent lisibles pendant le déplacement du pointeur. Les changements d'indice, de territoire, d'échelle, de lecture ou de fond libèrent l'épingle, de même que la bascule de support Rue/grille au zoom. Le contour porte sur la géométrie rendue et peut correspondre à un fragment de tuile ; l'export PNG n'inclut pas l'épingle.

Le panneau droit utilise des lignes de classes et d'attributs alignées, avec des actions distinctes pour cartographier et déplier. Les descriptions apparaissent à l'ouverture. Sur mobile, Analyse donne accès au panneau et l'épinglage l'ouvre automatiquement. Sa hauteur maximale permet le défilement du contenu ; sa position tient compte des commandes du bas mesurées et de la variable `--map-controls-space`.

Les commandes cartographiques sont regroupées en Navigation, Fond et couleurs, Couches, avec Exporter séparé. Elles reviennent à la ligne sur mobile ; les boutons de noms, frontière, corridors, PROVELO, fonds et couleurs restent accessibles lorsqu'ils s'appliquent à l'indice et à la lecture.

### Validation de la réorganisation

- 49 tests réussis ; build, contrôle des quatre catalogues et `git diff --check` réussis. L'avertissement de taille du bundle JavaScript reste présent.
- Vérification dans le navigateur intégré de la fixation au clic, du remplacement par un autre objet, de la libération par reclic, vide, Échap et bouton Libérer. Les valeurs restent fixées pendant le dépliage, la sélection d'un attribut et le retour à la lecture déjà active. Un changement réel de lecture ou la bascule grille/tronçons au zoom libère l'objet.
- Contrôle de l'en-tête de 320 à 1 450 px, aux seuils de largeur pertinents, sans débordement des groupes. Vérification complémentaire à 641 px en vélo/CantonGE et en marchabilité, sans sélecteur de lecture.
- Contrôle mobile à 390 × 844 et 320 × 760 px : Analyse s'ouvre au clic sur un objet ; le contenu défile jusqu'aux classes et à la légende ; le panneau laisse une marge au-dessus des commandes cartographiques. La légende binaire reste visible dans l'en-tête.
- Les graphiques sont démontés lorsque le panneau mobile est fermé, afin d'éviter de mesurer un graphique masqué. Aucun nouvel avertissement Recharts n'a été observé après ce correctif lors du cycle ouverture, fermeture et redimensionnement contrôlé.
- Le lien permanent du logo reste prioritaire. Une copie de secours identique est conservée dans `public/images/action-situee.png`, avec sa provenance documentée, pour les échecs intermittents de chargement distant.

Les données, valeurs d'indice et limites géométriques de la livraison restent celles documentées plus haut. Aucune publication ni envoi Git n'a été effectué.
