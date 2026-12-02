# Cyclabilité Grand Genève : livraison du 2 décembre 2026

## État

Livraison intégrée et vérifiée en local sur `marced`. Aucune publication Cloudflare ni envoi Git. La livraison précédente et les fichiers actifs avant remplacement sont conservés. Version locale de cache : `20261202-bike-gg-weights`.

## Sources

Les quatre originaux sont conservés, sans modification, sous `data_raw/livraisons/2026-12-02/cyclability/AggloGG/` :

- `attributs_info_bike_WIP.xlsx`, feuille `attributs_info` ;
- `step3_index.parquet` ;
- `step3_aggregated_index_carreau200.parquet` ;
- `step3_aggregated_index_gg_infra_communal.parquet`.

Le fichier GIREC de la livraison précédente n'est pas une source active pour les secteurs GG et n'a pas été remplacé.

## Catalogue et pondérations

Le [catalogue vélo/GG](../../catalogs/cyclability/AggloGG/attributes.csv) reprend les métadonnées du nouveau classeur, les pondérations `initial_weight` et `class_weight`, ainsi que le drapeau `include_in_index_GG`. Les classes, champs, libellés et disponibilités restent identiques : 25 attributs décrits, dont 21 actifs dans cinq classes.

18 attributs changent de pondération initiale : 16 passent de 0,5 à 1, la température passe de 0 à 1 et la qualité de l'air de 0 à 0,5. Le champ documentaire `weight` suit `initial_weight` ; `class_weight` est conservé tel que livré, sans lui attribuer une nouvelle interprétation.

Marc-Edouard indique que l'indice a été recalculé en fonction de ces pondérations. L'application lit les valeurs livrées ; elle n'en refait pas le calcul scientifique. Les contrôles portent sur la correspondance du catalogue, les valeurs, leur conservation au tuilage et leur restitution dans l'interface. Ils ne constituent pas un audit du code amont de calcul de l'indice.

## Contrôles des fichiers livrés

| Support | Objets | Valeurs de `bike_index` modifiées | Valeurs de `bike_index_hierarchised` modifiées |
| --- | ---: | ---: | ---: |
| Tronçons | 609 755 | 607 933 | 437 351 |
| Mailles de 200 m | 41 432 | 41 432 | 39 125 |
| Secteurs infracommunaux | 743 | 743 | 743 |

Comparaison exhaustive avec les fichiers précédemment actifs, dans le même ordre : identifiants uniques, effectifs, identifiants et géométries WKB identiques. Les trois supports sont en EPSG:4326. Les champs actifs attendus sont présents ; les indices et cinq classes ne contiennent ni valeur manquante, ni valeur non finie, ni valeur hors de [0,1]. Les valeurs manquantes de certains attributs sont conservées.

`seuil_atteint` est identique sur les 609 755 tronçons et reste strictement binaire. Les agrégats diffèrent : 13 860 mailles et 717 secteurs contiennent des valeurs strictement entre 0 et 1. La lecture du seuil reste limitée aux tronçons ; aucune fraction n'est transformée en booléen.

Les six géométries de secteurs précédemment signalées sont identiques aux précédentes. Conformément à la décision de Marc-Edouard, aucune réparation géométrique n'est appliquée. Les métadonnées source déjà signalées (`crs=2026` pour bruit, `trure` dans un drapeau GE) restent à clarifier dans le classeur ; elles ne changent ni le SCR effectif des Parquet ni la disponibilité GG.

## Tuilage et activation

Reconstruction ciblée `--mode bikeability --territory grandGeneve`, depuis le dossier de livraison, avec sorties préparées dans `data_tiles/releases/2026-12-02-bike-gg/`. Les paramètres de tuilage sont conservés. Les sorties sont contrôlées avant leur activation dans les emplacements habituels.

- Trois PMTiles validés par `pmtiles verify`.
- Une tuile contrôlée par support : 30 objets, soit 90 objets au total ; 2 604 valeurs numériques comparées aux sources à une tolérance absolue de 10⁻⁶, plus six valeurs manquantes conservées. Ce contrôle échantillonné ne couvre pas toutes les tuiles.
- Pour les trois tuiles contrôlées, contenu PBF décompressé identique entre PMTiles et MBTiles.
- Manifeste des seuils actualisé uniquement pour vélo/GG ; autres branches identiques.
- Empreintes de 13 autres catalogues et archives cartographiques inchangées ; originaux livrés inchangés.

La sauvegarde avant remplacement se trouve dans `data_tiles/archive/avant-2026-12-02-bike-gg/`. Les empreintes, comparaisons et journaux sont conservés dans `data_tiles/qa/2026-12-02/delivery-update/`.

## Vérification de l'interface

Contrôle dans le navigateur intégré de Codex, avec comparaison aux Parquet livrés. Les valeurs ci-dessous sont arrondies à deux décimales comme dans l'application :

| Objet source | Lecture classique | Lecture hiérarchisée | Contrôle spatial |
| --- | ---: | ---: | --- |
| Maille `GK-217` | 0,43 | 0,64 | Contient le point 6.11193, 46.19674 |
| Secteur `467` | 0,50 | 0,75 | Contient le même point |
| Tronçon `447646` | 0,62 | 0,86 | Unique candidat proche du curseur 6.13597, 46.21337 correspondant aux deux indices et cinq classes affichés |

Les cinq valeurs de classes affichées concordent également aux trois supports. Le tronçon contrôlé affiche « Atteint » dans la lecture binaire. L'épinglage reste fonctionnel et aucune erreur n'a été relevée dans la console de cet onglet de contrôle.

49 tests réussis, contrôle des catalogues réussi, build et `git diff --check` réussis. L'avertissement habituel de taille du bundle JavaScript subsiste.
