# Cyclabilité Grand Genève : livraison du 15 décembre 2026

## Périmètre et sources

Version `20261215-bike-gg`. Mise à jour ciblée des tronçons, mailles de 200 m et secteurs infracommunaux vélo du Grand Genève. Les autres catalogues et archives cartographiques sont inchangés. Les scores scientifiques sont lus tels que livrés, sans recalcul dans l'application.

Les cinq originaux sont conservés sans modification dans `data_raw/livraisons/2026-12-15/cyclability/AggloGG/` : `step3_index.parquet`, `step3_aggregated_index_carreau200.parquet`, `step3_aggregated_index_gg_infra_communal.parquet`, `step3_aggregated_index_girec.parquet` et `attributs_info_bike_WIP.xlsx`. GIREC n'est pas activé pour les secteurs GG.

Les empreintes de tous les originaux, le rapprochement attributaire et les journaux sont conservés localement dans `data_tiles/qa/2026-12-15/delivery-update/`. Sauvegarde de l'état actif précédent : `data_tiles/archive/avant-2026-12-15-bike-gg/`. Le manifeste versionné [tile-release.json](../../config/tile-release.json) donne les tailles et SHA-256 des trois PMTiles publiées.

## Catalogue et pondérations

Le catalogue comporte 26 attributs décrits, dont 22 inclus selon `include_in_index_GG`, contre 25 et 21 auparavant. Ce drapeau pilote la disponibilité indépendamment du poids.

- Ajout d'Interaction tram (`interaction_tram`) en Sécurité : inclus GG, exclu GE, `initial_weight=1`, `class_weight=1`, `socle=false`.
- Conflits modes doux reste inclus et sélectionnable avec `initial_weight=0` et `class_weight=0`.
- Métadonnées de pente, infrastructure cyclable, revêtement et accidents actualisées ; libellé Service de réparation corrigé.
- Les libellés précédemment validés sont conservés lorsque la cellule source est vide. `weight` suit `initial_weight` ; `class_weight` reste une métadonnée livrée.

Le commentaire source d'Interaction tram reprend celui de Charge de trafic. Il est conservé comme métadonnée brute, sans être repris comme description publique. Certains commentaires de traitement restent décalés par rapport aux colonnes structurées, notamment pour l'infrastructure cyclable. Le classeur ne documente pas suffisamment la production des agrégats pour auditer leur recette : les agrégats livrés sont utilisés, sans relancer le notebook amont.

## Contrôles des données

| Support | Objets | Identifiant | Contrôle géométrique |
| --- | ---: | --- | --- |
| Tronçons | 609 693 | `segment_id` | Identifiants uniques ; aucune géométrie nulle, vide ou invalide |
| Mailles de 200 m | 41 432 | `GRID_ID` | Identifiants et géométries WKB inchangés |
| Secteurs infracommunaux | 743 | `unit_id` | Identifiants et géométries WKB inchangés |

Par rapport au réseau précédent : 31 identifiants ajoutés et 93 retirés ; géométries et longueurs identiques pour les 609 662 identifiants communs. Les six géométries de secteurs déjà signalées restent inchangées : aucune réparation n'a été appliquée, conformément à la décision précédente.

Les champs des trois lectures, cinq classes et 22 attributs inclus sont présents sur les trois supports. Les valeurs renseignées contrôlées sont finies et dans [0,1]. Les valeurs manquantes sont conservées, notamment 15 335 coupures et 123 vitesses sur les tronçons, et 11 coupures sur les mailles.

Le seuil est strictement binaire sur les tronçons, mais fractionnaire sur 13 566 mailles et 709 secteurs. Socle infra reste limité aux tronçons ; aucune fraction n'est interprétée comme un booléen.

## Tuilage et seuils

Reconstruction ciblée `npm run tile -- --mode bikeability --territory grandGeneve`, avec entrée dans le dossier de livraison et sorties isolées sous `data_tiles/releases/2026-12-15-bike-gg/`. Les trois archives passent `pmtiles verify`.

Une tuile par support, 40 objets par tuile : 3 600 valeurs numériques concordent avec les Parquet à une tolérance absolue de 10⁻⁶ ; le contenu PBF décompressé est identique entre MBTiles et PMTiles. Cet échantillon ne constitue pas une comparaison exhaustive des tuiles et ne contient pas de valeur nulle.

Les seuils sont recalculés uniquement pour vélo/GG ; les trois autres branches du manifeste restent identiques. Correction du traitement des quantiles répétés : suppression du décalage artificiel de 10⁻⁶, qui produisait des bornes supérieures à 1. Les bornes exactes sont conservées ; les arrêts de couleur identiques sont fusionnés uniquement pour l'expression MapLibre, en conservant la dernière couleur à la borne. Les scores ne changent pas. Quantile socle reste visible et désactivé.

Les cinq originaux et 13 autres artefacts (trois catalogues et dix PMTiles) sont inchangés par rapport aux empreintes de référence.

## Vérification dans le navigateur intégré

Comparaison des valeurs affichées avec les sources, arrondies à deux décimales :

| Objet | Méthode équilibrée | Méthode Socle | Position de contrôle |
| --- | ---: | ---: | --- |
| Maille `GK-217` | 0,47 | 0,75 | 6.11193, 46.19674 |
| Secteur `467`, Les Grandes-Communes | 0,51 | 0,81 | Même point |
| Tronçon `447646` | 0,65 | 0,91 | 6.13597, 46.21337 |

Les cinq classes concordent également. Socle infra conserve le score de la méthode Socle dans le panneau et désactive les supports agrégés. Interaction tram affiche 1,00 sur le tronçon contrôlé et se cartographie sans erreur de console, avec des quantiles répétés à 1. Le fond Bright et les couches métier se chargent aux zooms régional et détaillé, en 2D.

## Publication et retour arrière

Les trois PMTiles sont publiées dans le bucket R2 `bikeability`, juridiction UE, sous `releases/20261215-bike-gg/`. Les anciens objets sous `releases/20261202-bike-gg-weights/` sont conservés. `wrangler.toml`, les seuils, le catalogue et le manifeste changent ensemble. Les Parquet, MBTiles et classeurs ne sont pas téléversés dans R2.

Contrôles requis avant publication : `npm run check`, `npm audit --audit-level=moderate`, `npm run build:release`, `npm run release:check`, vérification Range/CORS et comparaison ETag/MD5 aux fichiers locaux, puis contrôle du rendu dans le navigateur. Les 66 tests, le contrôle des catalogues, le build local et le build de publication passent ; audit npm sans vulnérabilité signalée. Le précontrôle R2 est réussi : réponses 206, tailles et CORS conformes, en-têtes PMTiles v3 et ETag correspondant au MD5 local. Les résultats de publication sont consignés dans le dossier de contrôle local.

Pour revenir en arrière, restaurer ensemble le commit précédent `187fde0f711cc89143a1f0764c2ff4aa0a10b564`, son catalogue, ses seuils et ses URL R2. La sauvegarde locale inclut également les trois anciens Parquet et les trois anciennes PMTiles.


Publication du 15 décembre : commit applicatif `126dbb7a020e185152be54f872bafbe7bbc175cc` poussé sur `marced` et `main`, déploiement de production Cloudflare `ccd6972e-5bee-447c-94c1-9bd703048c0c`. L'application publique sert `/assets/index-Dyxp1FTr.js`, la version de tuiles `20261215-bike-gg` et le manifeste de seuils attendu (SHA-256 identique au fichier local). Les trois supports, les scores, Interaction tram et le mode binaire ont été contrôlés dans le navigateur sur `active.situee.ch`, sans erreur de console relevée.

La preview `marced` est construite, mais ses requêtes R2 sont bloquées par la politique CORS existante, qui n'autorise pas son domaine. L'ajout proposé du domaine stable a été refusé par le contrôle automatique d'autorisation et n'a pas été appliqué. La vérification cartographique distante a donc été faite sur le domaine de production déjà autorisé. Les règles CORS restent inchangées.

Les modifications locales préexistantes d'`AttributePanel.tsx` et `AttributePanel.css` (poids affichés et ajustements du panneau) sont conservées hors de ce commit de livraison.
