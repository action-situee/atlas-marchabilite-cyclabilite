# Design et comportement de l'application

Ce document décrit le code courant. La finalité du produit est dans [PRODUCT.md](PRODUCT.md), les règles de données dans le [guide des catalogues](catalogs/README.md) et la publication dans le [guide de déploiement](docs/DEPLOYMENT.md).

## Organisation de l'écran

La carte MapLibre occupe l'écran. L'en-tête regroupe le logo Située, le titre Mobilité Active, les choix d'indice, de lecture, de territoire et d'échelle, la valeur d’indice et les informations. Le panneau droit privilégie le statut, l’identité compacte de l’objet, le radar et les classes. La comparaison des lectures vélo/GG est repliée après les classes ; la légende reste en bas. Les détails de légende et la distribution restent accessibles par Détails. Les commandes cartographiques sont placées en bas à gauche.

`src/components/AppHeader.tsx` et son CSS définissent une grille de contrôles, sur une ligne d'environ 76 px de haut sur grand écran. Jusqu'à 900 px, l'en-tête suit trois lignes explicites : identité, score et informations ; indice, territoire et échelle dans trois colonnes alignées ; lecture, lorsqu'elle est disponible. Une séparation discrète distingue l'identité des réglages. Les libellés des groupes restent visibles, tandis que certains boutons deviennent des icônes ou des abréviations. Les angles des groupes et de la pastille sont arrondis de 6 px. Sur les écrans de 600 à 900 px de large et d'au plus 600 px de haut, une disposition à deux lignes conserve davantage de place pour la carte. Sur petit écran, les boutons du header font 32 px de haut ; les espacements et la ligne d’identité sont resserrés pour libérer la carte.

Le logo conserve le lien permanent GitHub défini dans `AppHeader.tsx`, avec une copie locale identique en secours si le chargement distant échoue. Sa provenance est documentée dans [public/images/README.md](public/images/README.md). La hauteur réelle de l'en-tête est mesurée par `ResizeObserver` et transmise à `App.tsx` dans `--app-header-height`, plutôt que déduite d'une hauteur fixe par variante. Cette variable positionne le panneau et l'indicateur de chargement sous les contrôles.

## Référence des attributs

Les quatre fichiers `catalogs/<indice>/<territoire>/attributes.csv` définissent les classes, champs d'indice, champs d'attributs, libellés, descriptions de classes, couleurs, ordres et disponibilités. `src/config/catalogs.ts` charge ces tables et les vues vélo/GG de `catalogs/cyclability/AggloGG/map_views.json`. `getModeConfig(mode, territory)` compose le catalogue sélectionné avec les thèmes et les sources de `src/config/modes.ts`.

Le panneau droit, le radar, la sélection cartographique et les classes de la fenêtre d'information suivent le catalogue du couple choisi. Les propriétés de chaque objet sont lues par leur champ exact. Une sélection d'attribut est identifiée par `Libellé de classe.champ` ; les points sont donc interdits dans ces deux éléments du CSV.

Les métadonnées documentaires supplémentaires sont conservées dans la configuration, mais ne sont pas toutes rendues dans le panneau et ne recalculent pas les indices. `available=false` conserve une ligne grisée, non sélectionnable. En vélo/GG, les attributs explicitement exclus (`include_in_index=false`), dont Connectivité et Alentours, sont masqués dans le panneau et conservés dans le catalogue. Les champs de ces lignes restent inclus dans la liste des champs examinés pour les statistiques si des valeurs sont présentes.

## Indices et territoires

Les routes sont `/marchabilite` et `/cyclabilite`. Les liens avec hash sont pris en charge par une redirection dans l'application. Les identifiants internes sont `walkability`/`bikeability` et `grandGeneve`/`cantonGeneve` ; les dossiers vélo utilisent le nom `cyclability`.

Les thèmes sont jaune-beige pour la marche et verts pour le vélo. Les classes affichées, leurs couleurs et le champ d'indice sont ceux du catalogue choisi. Le changement d'indice remet le territoire sur Grand Genève et l'échelle sur Rue, et réinitialise les sélections et états analytiques. Au changement de territoire, les sélections qui n'existent plus ou ne sont plus disponibles dans le catalogue sont retirées.

## Échelles

| Sélection | Identifiant | Support |
| --- | --- | --- |
| Rue | `segment` | Tronçons, avec une vue grille aux zooms éloignés lorsque cette source est configurée. |
| Quartier | `carreau200` | Grille de 200 m. |
| Secteur | `zoneTrafic` | Zones de trafic, secteurs infracommunaux ou GIREC selon le jeu. |

Hors vue Socle infra, la transition Rue/grille utilise un seuil principal de zoom 11. L'échelle sélectionnée et le support effectivement affiché peuvent donc différer. Les boutons des échelles sans source configurée sont désactivés ; l'existence d'une URL configurée ne prouve pas à elle seule que le fichier distant est disponible.

## Scores et couleurs

La carte lit les propriétés des tuiles. Sans sélection de classe ou d'attribut, elle colore le champ de lecture choisi ou, sans sélecteur de lecture, `index_field`. Une classe sélectionnée utilise `class_field`, et un attribut sélectionné utilise `attribute_field`.

Pour les lectures de scores, les palettes disponibles sont Rouge-vert, Bleu-jaune et Viridis. La marche et le vélo démarrent en Rouge-vert. Le mode initial de classement est Quantile. Quantile socle est temporairement désactivé : son bouton reste visible mais grisé, et une sélection antérieure revient au classement Quantile. Le drapeau `SOCLE_QUANTILES_ENABLED` dans `src/colors.ts` pilote sa disponibilité. Pour l’indice global de la méthode équilibrée en cyclabilité GG, ce troisième choix applique aux scores `bike_index` les seuils précalculés de `bike_index_hierarchised`, pour le même territoire et le même support réellement affiché. Il permet de comparer les couleurs des deux méthodes sur une échelle commune. Les scores, les classes et les attributs ne sont pas recalculés. La légende, la distribution et l’export utilisent cette référence ; le cartouche de l’export la précise. Les classes et attributs cartographiés conservent leurs propres quantiles. Le mode Linéaire utilise les seuils fixes de `src/colors.ts` ; les quantiles utilisent `public/data/attribute_thresholds.json`, séparé par indice, territoire, échelle et champ. En l'absence d'une entrée de manifeste, un calcul de secours peut s'appuyer sur les objets chargés dans la carte et dépendre du cadrage.

Le code de couleur cartographique ne retourne pas automatiquement les valeurs selon `attribute_favorable`. La polarité du CSV est présentée par les pastilles vertes ou rouges du panneau ; les barres d'attributs sont grises. L'orientation des scores livrés doit être explicitement vérifiée lors d'une mise à jour.

## Panneau droit et survol

Sans objet survolé ni épinglé, les valeurs du panneau sont présentées par un tiret et le radar reste vide. Sur grand écran, le statut et le radar restent au-dessus de la zone défilante. Le nom ou le type de l’objet accompagne le radar, sans volet Identification ni identifiant technique visible. La zone défilante contient les classes, le volet replié Comparer les méthodes puis la légende en bas. Les lignes de classes et d'attributs conservent des colonnes alignées pour les libellés, les barres et les scores. Les actions de cartographie et de dépliage sont distinctes. Une classe cartographiée est signalée par une teinte et un contour sur toute sa ligne, ainsi qu’une coche. Les autres classes restent sélectionnables et lisibles, avec un indicateur vide et un libellé de poids normal ; elles ne sont pas désactivées. La question descriptive apparaît à l'ouverture directement sous le nom de classe, dans le même bloc visuel. Les attributs montrent leur libellé, leur barre et leur score, sans afficher le nom technique de la colonne. Une classe différente de la sélection reste lisible ; les attributs indisponibles conservent leur état grisé.

La politique de restitution est définie par `score_policy` dans le catalogue :

- `as_delivered`, activé pour vélo/GG : classes et attributs sont lus directement entre 0 et 1, sans nouvelle inversion ni normalisation. La valeur « Indice global » lit le champ de score sélectionné, ou `index_field` sans sélecteur. Pour la carte binaire Socle infra, elle conserve le score Méthode "Socle". Elle reste globale lorsqu’une classe ou un attribut est cartographié ; la légende précise alors « Carte : [libellé] ». Une valeur absente, non numérique ou hors de cet intervalle reste manquante et s'affiche par un tiret ; elle n'est pas assimilée à zéro. Un profil incomplet ne dessine pas de polygone radar complet. Les valeurs cartographiques manquantes reçoivent une couleur sans données.
- `legacy_minmax`, comportement des trois autres catalogues : le panneau applique une renormalisation min-max et borne les valeurs entre 0 et 1. Une valeur manquante devient zéro dans ce traitement. La valeur d’en-tête porte le libellé « Moy. classes » : c’est la moyenne simple des classes affichées, qui peut différer du champ d’indice cartographié.

Pour vélo/GG, `index_field=bike_index_hierarchised` et l'orientation « 1 = favorable » ont été confirmés par Marc-Edouard le 2 décembre 2026. La livraison du 2 décembre 2026 conserve 21 attributs actifs. Les pondérations initiales de température et de qualité de l'air sont désormais respectivement 1 et 0,5 ; les pondérations restent des métadonnées de la restitution, le calcul ayant été réalisé en amont. Les libellés et la sélection restent pilotés par le catalogue ; le calcul scientifique n'est pas effectué dans l'interface.

Les tronçons marqués `rd_hors_agglo_masked` conservent un état masqué et une note au survol, sans scores affichés. Le panneau permet de déplier une classe, sélectionner un attribut, changer de classement et afficher une distribution.

Le radar utilise un cadre de 190 px de haut, des marges réduites et un rayon adapté aux profils de quatre ou cinq classes. Les libellés inférieurs sont centrés pour agrandir la grille sans couper les noms de classes dans le panneau étroit. Sa hauteur est définie dans `SpiderChart.tsx`, sans surcharge concurrente dans le CSS du panneau.

### Identité, comparaison et légende

L’identité utilise uniquement les champs livrés : `unit_name` ou `NOM` pour les secteurs, `commune_name` lorsqu’il apporte une information distincte, et le type de support à défaut de nom. Aucun nom de rue ou de commune n’est déduit. Les identifiants livrés restent utilisés en interne pour la sélection et l’épinglage, sans bloc Identification dans le panneau. Un secteur conserve son type `zoneTrafic`, distinct d’une maille.

En vélo/GG, le volet Comparer les méthodes, replié par défaut après les classes, présente les trois lectures du même objet, indépendamment de la variable cartographiée. Les deux indices sont lus directement dans leurs colonnes, sans recalcul. Le seuil binaire est affiché seulement sur les tronçons ; sur les mailles et secteurs, la mention Tronçons uniquement évite toute interprétation booléenne des fractions agrégées. Une explication dans ce volet rappelle que la moyenne des classes du radar n’est pas l’indice hiérarchisé.

La légende compacte reste en bas du panneau, après les classes et la comparaison repliée. Elle indique la variable et le support effectif. Lorsque Rue utilise les mailles au dézoom, la mention au dézoom explicite le changement de support ; une infobulle invite à zoomer pour retrouver les tronçons. Les repères numériques suivent les bornes réellement utilisées par la carte. Détails donne toutes les classes de couleur, leur provenance (jeu territorial, objets chargés ou seuils fixes), et la distribution des objets chargés. Les bornes visibles sont arrondies à trois décimales ; les couleurs utilisent les valeurs complètes. Les intervalles vides dus aux quantiles répétés sont signalés, sans modifier les seuils.

L’épinglage d’un nouvel objet remet le défilement en tête. L’ouverture des détails de légende se fait à leur emplacement en bas du panneau. Sur mobile, le contenu entier défile sous le statut ; la hauteur reste bornée par l’en-tête et les commandes cartographiques.

### Épinglage d'un objet

Un clic sur un objet rendu fige ses valeurs dans le panneau. Les mouvements suivants du pointeur ne les remplacent pas. Un clic sur un autre objet remplace l'épingle ; recliquer sur le même objet, cliquer dans le vide, appuyer sur Échap ou utiliser Libérer la retire. Le statut Objet épinglé distingue cette consultation du survol.

L'épingle est libérée lors d'un changement d'indice, de territoire, d'échelle, de lecture ou de fond de carte. Elle l'est aussi si le support effectivement affiché bascule entre grille et tronçons au zoom. La sélection d'une classe ou d'un attribut conserve l'objet épinglé tant qu'elle ne change pas la lecture ou le support. Revenir à la lecture déjà active rétablit l'indice global sans perdre cet objet.

Le contour est une surcouche de consultation fondée sur la géométrie rendue par MapLibre. Celle-ci peut être découpée par les tuiles ; le contour ne constitue donc pas une restitution garantie de la géométrie source complète. Cette épingle n'est pas ajoutée à l'export PNG.

Le panneau peut être replié sur grand écran par une croix discrète dans sa barre de statut, puis rouvert par le petit bouton Légende. Le repli conserve la sélection de classe ou d’attribut, les classes dépliées et l’objet épinglé. Le focus clavier est placé sur le contrôle visible après repli ou réouverture. Sur mobile, Légende et son chevron ouvrent ou referment le même panneau non modal. Le haut du panneau reste ancré sous l’en-tête de l’application, ouvert comme fermé : seul son contenu se déplie vers le bas. L’épinglage d’un nouvel objet le rouvre sur les deux formats. Sa hauteur maximale et son défilement respectent l'espace entre l'en-tête et les commandes du bas. `Map.tsx` mesure cet encombrement par `ResizeObserver` ; `App.tsx` le transmet par `--map-controls-space` pour positionner le panneau au-dessus des commandes.

## Trois lectures vélo/GG

Trois boutons exclusifs sont intégrés au groupe Lecture de l'en-tête, uniquement pour cyclabilité/Grand Genève :

| Lecture | Champ | Interprétation |
| --- | --- | --- |
| Méthode équilibrée | `bike_index` | Attributs pondérés au sein des classes, puis moyenne des classes à poids égal. |
| Méthode "Socle" | `bike_index_hierarchised` | Socle infrastructurel et sécuritaire évalué en premier ; attractivité, confort et équipements entrent dans le calcul si le socle est atteint. Lecture par défaut. |
| Socle infra | `seuil_atteint` | Socle infrastructurel et sécuritaire atteint ou non. |

Les trois champs sont calculés en amont et lus tels que livrés. Le score global au survol suit la lecture sélectionnée pour les deux indices. Lorsque la carte montre Socle infra, le score global reste celui de Méthode "Socle" (`bike_index_hierarchised`) ; il ne présente pas le booléen comme une note. Le header et la ligne compacte au-dessus du radar indiquent explicitement cette méthode. Les scores de classe et d’attributs restent ceux livrés. Le choix de lecture ne modifie ni la pondération ni les agrégations. Les trois autres couples indice/territoire ne proposent pas ces boutons et conservent leur restitution existante.

Socle infra n'est pas un score continu ni une garantie de sécurité réelle. Sur cette livraison, les 609 755 tronçons ne contiennent que 0 ou 1 pour ce champ, tandis que 13 860 des 41 432 carreaux et 717 des 743 secteurs infracommunaux ont une valeur fractionnaire. Cette vue reste donc limitée à Rue : les boutons Quartier et Secteur sont temporairement désactivés, et la grille hybride n'est pas utilisée, même aux zooms éloignés. L'interface ne classe pas les fractions agrégées comme si elles étaient des booléens.

Dans cette vue binaire, la palette est fixe : vert soutenu pour Socle atteint, rouge pour Socle non atteint et gris ardoise pour Sans donnée. La légende présente ces trois catégories et rappelle les limites d'interprétation ; les réglages de palette et de classement continu ne s'appliquent pas. Dans les lectures Méthode équilibrée et Méthode "Socle", la légende conserve les palettes et classements de scores. Les boutons affichent une explication au survol, au focus clavier et à l’activation ; Une petite croix permet de fermer chaque explication ; Échap ou un appui hors du groupe la ferme également. La fermeture depuis la fenêtre rend le focus au bouton d’origine sans rouvrir l’explication. L’aperçu reste survolable et les écrans compacts utilisent `shortLabel`. L'export PNG A3 reprend le champ, la lecture et la légende correspondants.

## Navigation et fonds

Les commandes sont regroupées en Navigation, Fond et couleurs, Couches, avec Exporter séparé. Elles permettent le zoom, le recentrage, la perspective, l'orientation, les noms, la frontière cantonale et l'export PNG A3. Jusqu’à 1100 px de large, les trois groupes sont empilés et repliés par défaut ; chaque titre devient un bouton de dépliage de 168 px de large, avec un seul groupe ouvert à la fois. Le groupe ouvert passe à 280 px pour garder ses commandes lisibles, dans la limite de la largeur disponible. Au-delà, les commandes restent directement visibles. Le bouton d’export utilise une icône seule, avec un libellé accessible et une infobulle. L’échelle métrique MapLibre est placée juste au-dessus des groupes. Les commandes sont ancrées près du bas de la carte, en réservant la place des crédits, y compris sur mobile. Le message d’aide sous les commandes a été supprimé ; le statut de sélection demeure dans le panneau d’analyse. La hauteur des commandes dépliées continue d’être mesurée pour positionner le panneau mobile. La caméra initiale est centrée sur `[6.1600, 46.2300]`, au zoom 11, sans inclinaison ni rotation. Le code borne la navigation autour du périmètre d'analyse et conserve la caméra lors d'un changement de fond.

Le fond par défaut est OpenFreeMap Bright en 2D (`https://tiles.openfreemap.org/styles/bright`), sans clé API. Les autres fonds sont Voyager, 3D bâtiments, Swisstopo, Satellite et Sans fond. Les libellés sont visibles au démarrage ; leurs couleurs sobres et halos blancs préservent la lecture au-dessus des couches métier. Les lignes routières du fond sont atténuées, sans atténuer les voies ferrées ni les couches métier. Les URL sont résolues dans `src/components/Map.tsx`, avec remplacements possibles par variables d'environnement. Le fond sans tuiles ne rend pas les autres ressources de l'application autonomes du réseau. La caméra initiale de l’atlas, ses limites et le cadrage lors d’un changement de fond sont conservés. Seul le choix explicite de 3D bâtiments peut incliner la caméra.

Les cartouches de numéros de routes (A 1, A 40, D 884, etc.) sont masqués indépendamment du bouton Afficher les noms. Les noms de rues, lieux et transports restent disponibles. La détection cible les couches de cartouches et les références `ref` de `transportation_name` ; le réglage est partagé par la carte et l’export PNG.

L’ordre de dessin est partagé avec l’export dans `src/utils/basemaps.mjs` : agrégats de l’atlas, eau, routes et ponts du fond, réseau scoré, lignes de transport, symboles et libellés, couches métier de corridors et PROVELO, périmètre et épingle. L’atlas n’a pas de commandes Routes au premier plan / Eau au premier plan ; aucun couplage de commandes n’a été introduit. Les ponts du fond et du réseau restent au-dessus de l’eau.

Les crédits natifs des sources sont affichés par le contrôle d’attribution MapLibre, avec les crédits OpenFreeMap, OpenMapTiles et OpenStreetMap explicitement conservés pour Bright et 3D bâtiments. Le panneau laisse une bande libre en bas et les crédits se replient sur plusieurs lignes sur petit écran. Le cartouche des PNG A3 reprend les trois noms et `openstreetmap.org/copyright`, sans dépendre du contrôle HTML (absent d’un canvas).

En cyclabilité, des commandes permettent d'afficher les corridors d'ensemble et les catégories PROVELO. Les corridors sont masqués par défaut. Leurs géométries et celles de PROVELO sont distinctes des scores d'indice et des catalogues d'attributs. Les zones PROVELO ont un intérieur transparent et un contour de la couleur du bouton de catégorie : doré pour les Rustines d’or, rouge pour les Pneus crevés ; le masque blanc extérieur conserve la mise en évidence de la zone sans teinter l’indice. Ce rendu est partagé avec l’export PNG.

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
| 1440 px | Sélecteur d'indice compact, avec icônes, dans la disposition sur une ligne. |
| 1240 px | Territoires abrégés en GG et GE dans la disposition sur une ligne. |
| 1120 px | Bloc marque réduit au logo dans la disposition sur une ligne. |
| 980 px | Sélecteur d'échelle compact dans la disposition sur une ligne ; panneau de 268 px. |
| 900 px | Identité et score en première ligne, trois groupes de réglages alignés en deuxième ligne, lecture en troisième ligne lorsqu'elle existe. |
| 760 px | Panneau Légende dépliable, ancré en haut à droite sous l’en-tête dans les deux états ; hauteur disponible calculée à partir des commandes réellement affichées. |
| 720 px | Boutons d'indice avec icônes, territoires GG et GE ; colonne Échelle plus large. |
| 540 px | Boutons d'échelle avec icônes, marque et textes de lecture compacts ; légende binaire conservée. |
| 360 px | Marque réduite au logo et espacements resserrés. |

Sur les écrans d'une hauteur inférieure ou égale à 760 px et d'au moins 761 px de large, une règle complémentaire réduit la largeur du panneau à 260 px. Les hauteurs d'en-tête et de commandes sont mesurées : le calcul du panneau ne dépend pas d'un nombre supposé de lignes. Les cibles interactives et l'absence de chevauchement doivent être vérifiées dans le navigateur intégré aux dimensions concernées.

## Chargement et publication

Le radar est chargé à la première ouverture du panneau et la fenêtre d'information au premier accès. Les barres d'attributs utilisent une transition CSS désactivée en réduction des animations. Le survol cartographique est limité à une recherche par frame, avec mise à jour du panneau au changement d'objet. Les indications de caméra restent réservées au développement.

Les données locales de tuilage ne sont pas copiées dans le build de publication. Les contrôles et la politique HTTP sont documentés dans [le guide de déploiement](docs/DEPLOYMENT.md) et [le rapport avant publication](docs/PREDEPLOY-2026-12-07.md).

## Explication de la méthode vélo Grand Genève

Le dialogue d'information du couple vélo/GG intègre `CyclabilityMethodology.tsx` après l'introduction méthodologique. Il juxtapose la pyramide « Oser / Pouvoir / Vouloir » et les explications des méthodes ; sous 700 px, les éléments se suivent dans une colonne. La figure vectorielle locale `public/images/cyclability-needs.svg` reconstitue les niveaux du visuel fourni : Sûrs, Directs, Interconnectés, Confortables, Attractifs. Elle comporte une transcription textuelle et une référence liée au manuel CROW indiqué sur le visuel. Cette reconstitution n'atteste pas la présence de cette mise en page exacte dans le manuel original.

Les explications distinguent les deux scores et la lecture binaire du socle. La méthode équilibrée reprend la description du catalogue. La méthode Socle explique la condition infrastructure/sécurité avant la prise en compte d'attractivité, de confort et d'équipement, sans ajouter de formule ni de seuil numérique. Socle infra conserve les couleurs et la règle du score associé de l'application. Une note précise que les niveaux conceptuels ne correspondent pas un à un aux classes de l'indice et que le seuil modélisé ne garantit pas la sécurité réelle.

Ce dialogue passe à une largeur maximale de 54 rem pour vélo/GG ; les trois autres couples conservent leur présentation. Le schéma et les textes ne changent aucun score ni catalogue de données.
