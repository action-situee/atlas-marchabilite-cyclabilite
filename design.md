# Design et comportement de l'application

Ce document décrit le code courant. La finalité du produit est dans [PRODUCT.md](PRODUCT.md), les règles de données dans le [guide des catalogues](catalogs/README.md) et la publication dans le [guide de déploiement](docs/DEPLOYMENT.md).

## Organisation de l'écran

La carte MapLibre occupe l'écran. L'en-tête regroupe le logo Située, le titre Mobilité Active, les choix d'indice, de lecture, de territoire et d'échelle, la pastille Score et les informations. Le panneau droit présente le statut de consultation, le radar, les classes, les attributs, la légende et la distribution. Les commandes cartographiques sont placées en bas à gauche.

`src/components/AppHeader.tsx` et son CSS définissent une grille de contrôles, sur une ligne d'environ 76 px de haut sur grand écran. Les lectures sont intégrées à cette grille et ne forment plus une ligne isolée. Sur les écrans étroits, les groupes se répartissent sur plusieurs lignes ; certains libellés deviennent des icônes ou des abréviations. Le territoire et le score restent consultables sur mobile. Les angles des groupes et de la pastille sont arrondis de 6 px.

Le logo conserve le lien permanent GitHub défini dans `AppHeader.tsx`, avec une copie locale identique en secours si le chargement distant échoue. Sa provenance est documentée dans [public/images/README.md](public/images/README.md). La hauteur réelle de l'en-tête est mesurée par `ResizeObserver` et transmise à `App.tsx` dans `--app-header-height`, plutôt que déduite d'une hauteur fixe par variante. Cette variable positionne le panneau et l'indicateur de chargement sous les contrôles.

## Référence des attributs

Les quatre fichiers `catalogs/<indice>/<territoire>/attributes.csv` définissent les classes, champs d'indice, champs d'attributs, libellés, descriptions de classes, couleurs, ordres et disponibilités. `src/config/catalogs.ts` charge ces tables et les vues vélo/GG de `catalogs/cyclability/AggloGG/map_views.json`. `getModeConfig(mode, territory)` compose le catalogue sélectionné avec les thèmes et les sources de `src/config/modes.ts`.

Le panneau droit, le radar, la sélection cartographique et les classes de la fenêtre d'information suivent le catalogue du couple choisi. Les propriétés de chaque objet sont lues par leur champ exact. Une sélection d'attribut est identifiée par `Libellé de classe.champ` ; les points sont donc interdits dans ces deux éléments du CSV.

Les métadonnées documentaires supplémentaires sont conservées dans la configuration, mais ne sont pas toutes rendues dans le panneau et ne recalculent pas les indices. `available=false` conserve une ligne grisée, non sélectionnable. Les champs de ces lignes restent inclus dans la liste des champs examinés pour les statistiques si des valeurs sont présentes.

## Indices et territoires

Les routes sont `/marchabilite` et `/cyclabilite`. Les liens avec hash sont pris en charge par une redirection dans l'application. Les identifiants internes sont `walkability`/`bikeability` et `grandGeneve`/`cantonGeneve` ; les dossiers vélo utilisent le nom `cyclability`.

Les thèmes sont jaune-beige pour la marche et verts pour le vélo. Les classes affichées, leurs couleurs et le champ d'indice sont ceux du catalogue choisi. Le changement d'indice remet le territoire sur Grand Genève et l'échelle sur Rue, et réinitialise les sélections et états analytiques. Au changement de territoire, les sélections qui n'existent plus ou ne sont plus disponibles dans le catalogue sont retirées.

## Échelles

| Sélection | Identifiant | Support |
| --- | --- | --- |
| Rue | `segment` | Tronçons, avec une vue grille aux zooms éloignés lorsque cette source est configurée. |
| Quartier | `carreau200` | Grille de 200 m. |
| Secteur | `zoneTrafic` | Zones de trafic, secteurs infracommunaux ou GIREC selon le jeu. |

Hors vue Seuil atteint, la transition Rue/grille utilise un seuil principal de zoom 11. L'échelle sélectionnée et le support effectivement affiché peuvent donc différer. Les boutons des échelles sans source configurée sont désactivés ; l'existence d'une URL configurée ne prouve pas à elle seule que le fichier distant est disponible.

## Scores et couleurs

La carte lit les propriétés des tuiles. Sans sélection de classe ou d'attribut, elle colore le champ de lecture choisi ou, sans sélecteur de lecture, `index_field`. Une classe sélectionnée utilise `class_field`, et un attribut sélectionné utilise `attribute_field`.

Pour les lectures de scores, les palettes disponibles sont Rouge-vert, Bleu-jaune et Viridis. La marche démarre en Rouge-vert ; le vélo en Bleu-jaune. Le mode initial de classement est Quantile. Le mode Linéaire utilise les seuils fixes de `src/colors.ts` ; les quantiles utilisent `public/data/attribute_thresholds.json`, séparé par indice, territoire, échelle et champ. En l'absence d'une entrée de manifeste, un calcul de secours peut s'appuyer sur les objets chargés dans la carte et dépendre du cadrage.

Le code de couleur cartographique ne retourne pas automatiquement les valeurs selon `attribute_favorable`. La polarité du CSV est présentée par les pastilles vertes ou rouges du panneau ; les barres d'attributs sont grises. L'orientation des scores livrés doit être explicitement vérifiée lors d'une mise à jour.

## Panneau droit et survol

Sans objet survolé ni épinglé, les valeurs du panneau sont présentées par un tiret et le radar reste vide. Sur grand écran, le statut et la vue d'ensemble restent au-dessus de la zone défilante des classes et de la légende. Les lignes de classes et d'attributs conservent des colonnes alignées pour les libellés, les barres et les scores. Les actions de cartographie et de dépliage sont distinctes. La question descriptive apparaît à l'ouverture directement sous le nom de classe, dans le même bloc visuel. Les attributs montrent leur libellé, leur barre et leur score, sans afficher le nom technique de la colonne. Une classe différente de la sélection reste lisible ; les attributs indisponibles conservent leur état grisé.

La politique de restitution est définie par `score_policy` dans le catalogue :

- `as_delivered`, activé pour vélo/GG : classes et attributs sont lus directement entre 0 et 1, sans nouvelle inversion ni normalisation. La pastille Score lit le champ de lecture sélectionné, ou `index_field` sans sélecteur, comme la carte. Une valeur absente, non numérique ou hors de cet intervalle reste manquante et s'affiche par un tiret ; elle n'est pas assimilée à zéro. Un profil incomplet ne dessine pas de polygone radar complet. Les valeurs cartographiques manquantes reçoivent une couleur sans données.
- `legacy_minmax`, comportement des trois autres catalogues : le panneau applique une renormalisation min-max et borne les valeurs entre 0 et 1. Une valeur manquante devient zéro dans ce traitement. La pastille Score est la moyenne simple des classes affichées et peut différer du champ d'indice cartographié.

Pour vélo/GG, `index_field=bike_index_hierarchised` et l'orientation « 1 = favorable » ont été confirmés par Marc-Edouard le 2 décembre 2026. La livraison du 2 décembre 2026 conserve 21 attributs actifs. Les pondérations initiales de température et de qualité de l'air sont désormais respectivement 1 et 0,5 ; les pondérations restent des métadonnées de la restitution, le calcul ayant été réalisé en amont. Les libellés et la sélection restent pilotés par le catalogue ; le calcul scientifique n'est pas effectué dans l'interface.

Les tronçons marqués `rd_hors_agglo_masked` conservent un état masqué et une note au survol, sans scores affichés. Le panneau permet de déplier une classe, sélectionner un attribut, changer de classement et afficher une distribution. Ses paramètres de debug sont limités au développement.

Le radar utilise un cadre de 190 px de haut, des marges réduites et un rayon adapté aux profils de quatre ou cinq classes. Les libellés inférieurs sont centrés pour agrandir la grille sans couper les noms de classes dans le panneau étroit. Sa hauteur est définie dans `SpiderChart.tsx`, sans surcharge concurrente dans le CSS du panneau.

### Épinglage d'un objet

Un clic sur un objet rendu fige ses valeurs dans le panneau. Les mouvements suivants du pointeur ne les remplacent pas. Un clic sur un autre objet remplace l'épingle ; recliquer sur le même objet, cliquer dans le vide, appuyer sur Échap ou utiliser Libérer la retire. Le statut Objet épinglé distingue cette consultation du survol.

L'épingle est libérée lors d'un changement d'indice, de territoire, d'échelle, de lecture ou de fond de carte. Elle l'est aussi si le support effectivement affiché bascule entre grille et tronçons au zoom. La sélection d'une classe ou d'un attribut conserve l'objet épinglé tant qu'elle ne change pas la lecture ou le support. Revenir à la lecture déjà active rétablit l'indice global sans perdre cet objet.

Le contour est une surcouche de consultation fondée sur la géométrie rendue par MapLibre. Celle-ci peut être découpée par les tuiles ; le contour ne constitue donc pas une restitution garantie de la géométrie source complète. Cette épingle n'est pas ajoutée à l'export PNG.

Sur mobile, le bouton Analyse ouvre ou referme le panneau non modal ; l'épinglage l'ouvre automatiquement. Sa hauteur maximale et son défilement respectent l'espace entre l'en-tête et les commandes du bas. `Map.tsx` mesure cet encombrement par `ResizeObserver` ; `App.tsx` le transmet par `--map-controls-space` pour positionner le panneau au-dessus des commandes.

## Trois lectures vélo/GG

Trois boutons exclusifs sont intégrés au groupe Lecture de l'en-tête, uniquement pour cyclabilité/Grand Genève :

| Lecture | Champ | Interprétation |
| --- | --- | --- |
| Classique | `bike_index` | Attributs pondérés, puis moyenne des classes. |
| Hiérarchisé | `bike_index_hierarchised` | Conditions minimales du modèle prioritaires, puis autres attributs. Lecture par défaut. |
| Seuil atteint | `seuil_atteint` | Conditions minimales du modèle atteintes ou non. |

Les trois champs sont calculés en amont et lus tels que livrés. Le choix de lecture ne modifie ni la pondération ni les agrégations. Les trois autres couples indice/territoire ne proposent pas ces boutons et conservent leur restitution existante.

Seuil atteint n'est pas un score continu ni une garantie de sécurité réelle. Sur cette livraison, les 609 755 tronçons ne contiennent que 0 ou 1 pour ce champ, tandis que 13 860 des 41 432 carreaux et 717 des 743 secteurs infracommunaux ont une valeur fractionnaire. Cette vue reste donc limitée à Rue : les boutons Quartier et Secteur sont temporairement désactivés, et la grille hybride n'est pas utilisée, même aux zooms éloignés. L'interface ne classe pas les fractions agrégées comme si elles étaient des booléens.

Dans cette vue binaire, la palette est fixe : vert pour Atteint, brun pour Non atteint et gris pour Sans donnée. La légende présente ces trois catégories et rappelle les limites d'interprétation ; les réglages de palette et de classement continu ne s'appliquent pas. Dans les lectures Classique et Hiérarchisé, la légende conserve les palettes et classements de scores. L'export PNG A3 reprend le champ, la lecture et la légende correspondants.

## Navigation et fonds

Les commandes sont regroupées en Navigation, Fond et couleurs, Couches, avec Exporter séparé. Elles permettent le zoom, le recentrage, la perspective, l'orientation, les noms, la frontière cantonale et l'export PNG A3. Les groupes reviennent à la ligne quand la place diminue ; les contrôles secondaires et les fonds restent accessibles sur mobile. La caméra initiale est centrée sur `[6.1600, 46.2300]`, au zoom 11, sans inclinaison ni rotation. Le code borne la navigation autour du périmètre d'analyse et conserve la caméra lors d'un changement de fond.

Les fonds disponibles sont Voyager, 3D bâtiments, Swisstopo, Satellite et Sans fond. Les URL sont résolues dans `src/components/Map.tsx`, avec remplacements possibles par variables d'environnement. Le fond sans tuiles ne rend pas les autres ressources de l'application autonomes du réseau.

En cyclabilité, des commandes permettent d'afficher les corridors d'ensemble et les catégories PROVELO. Les corridors sont masqués par défaut. Leurs géométries et celles de PROVELO sont distinctes des scores d'indice et des catalogues d'attributs.

| Raccourci | Effet |
| --- | --- |
| `T` | Noms du fond de carte. |
| `O` | Perspective. |
| `N` | Nord en haut. |
| `F` ou `P` | Frontière cantonale. |
| Échap | Libérer l'objet épinglé. |

Le bouton des corridors mentionne `C`, mais le gestionnaire clavier ne traite pas cette touche actuellement.

## Adaptation aux écrans

| Largeur maximale | Adaptation |
| --- | --- |
| 1440 px | Sélecteur d'indice compact, avec icônes. |
| 1240 px | Territoires abrégés en GG et GE. |
| 1120 px | Bloc marque réduit au logo dans la disposition sur une ligne. |
| 980 px | Sélecteur d'échelle compact dans la disposition sur une ligne ; panneau de 268 px. |
| 900 px | Groupes de l'en-tête sur deux lignes en vélo/GG ; sans lectures, la répartition passe sur deux lignes jusqu'à 800 px. |
| 760 px | Panneau Analyse dépliable et commandes cartographiques revenant à la ligne ; hauteur disponible calculée à partir des contrôles réellement affichés. |
| 640 px | En-tête compact sur plusieurs lignes, lecture sur toute la largeur en vélo/GG ; légende binaire conservée. |
| 360 px | Espacements de l'en-tête et taille du logo réduits. |

Sur les écrans d'une hauteur inférieure ou égale à 760 px et d'au moins 761 px de large, une règle complémentaire réduit la largeur du panneau à 260 px. Les hauteurs d'en-tête et de commandes sont mesurées : le calcul du panneau ne dépend pas d'un nombre supposé de lignes. Les cibles interactives et l'absence de chevauchement doivent être vérifiées dans le navigateur intégré aux dimensions concernées.
