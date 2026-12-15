# Catalogues des attributs

Ces quatre CSV sont la référence des champs, classes et attributs présentés dans l'atlas :

| Indice | Territoire | Fichier |
| --- | --- | --- |
| Cyclabilité | Grand Genève | `cyclability/AggloGG/attributes.csv` |
| Cyclabilité | Canton de Genève | `cyclability/CantonGE/attributes.csv` |
| Marchabilité | Grand Genève | `walkability/AggloGG/attributes.csv` |
| Marchabilité | Canton de Genève | `walkability/CantonGE/attributes.csv` |

Chaque table définit le catalogue du couple indice/territoire correspondant. La disponibilité décrit la configuration de l'interface ; elle ne certifie pas la présence du champ dans une livraison de données.

## Modifier une table

Une ligne correspond à un score d'attribut présenté dans le panneau. Les informations de classe et le champ d'indice sont répétés pour que chaque CSV soit autonome. Les valeurs répétées doivent être identiques pour une même classe.

Format : CSV UTF-8, séparateur virgule, en-tête conservé. Les cellules contenant une virgule, un retour à la ligne ou un guillemet sont encadrées de guillemets doubles. Les booléens s'écrivent `true` ou `false`. Les ordres sont des entiers positifs uniques dans leur groupe. Le lecteur accepte les fins de ligne LF/CRLF et un BOM UTF-8.

| Colonnes | Utilisation |
| --- | --- |
| `index_field` | Champ exact de l'indice dans les tuiles. |
| `score_policy` (optionnel) | `as_delivered` affiche les scores 0–1 tels que livrés et utilise le champ de la lecture sélectionnée, ou `index_field` sans choix de lecture, pour la pastille Score ; `legacy_minmax` conserve la normalisation et la moyenne des classes existantes. Une colonne absente utilise `legacy_minmax`. |
| `class_id`, `class_label`, `class_field` | Identifiant de classe, libellé et champ de score de classe. |
| `class_description`, `class_favorable` | Description et polarité de la classe. |
| `class_color`, `class_order` | Couleur hexadécimale et ordre de la classe dans le panneau et le radar. |
| `attribute_field`, `attribute_label` | Champ exact dans les tuiles et libellé de l'attribut. |
| `attribute_favorable` | Polarité déclarée, utilisée par le panneau. Ne transforme pas la valeur. |
| `available` | Active la sélection de l'attribut. `false` conserve une ligne grisée, sauf les attributs vélo/GG explicitement exclus (`include_in_index=false`), masqués dans le panneau. |
| `attribute_order` | Ordre de l'attribut à l'intérieur de sa classe. |
| `description`, `unit`, `source`, `source_year`, `normalization` | Métadonnées documentaires de l'attribut. |
| `weight`, `class_weight`, `include_in_index` | Informations documentaires du calcul réalisé en amont. Elles ne recalculent pas l'indice dans l'application. |

Le catalogue vélo/GG utilise `as_delivered` et `bike_index_hierarchised`, selon la confirmation de Marc-Edouard du 2 décembre 2026. Tous les attributs `include_in_index_GG=true` du classeur reçu sont activés. Ce drapeau pilote la disponibilité, indépendamment du poids. La livraison du 15 décembre décrit 26 attributs, dont 22 actifs. Interaction tram rejoint Sécurité ; Conflits modes doux reste inclus avec un poids nul. Voir [la note de livraison](../docs/livraisons/2026-12-15-cyclabilite-gg.md). Pour une nouvelle importation, traduire ce drapeau dans `available` et vérifier l'égalité des listes avant activation. Les trois autres catalogues conservent `legacy_minmax`.

Les métadonnées non établies sont laissées vides et restent [À COMPLÉTER]. Ne pas déduire `include_in_index` de `available`. Ajouter des métadonnées n'ajoute pas automatiquement de nouveaux éléments visuels au panneau.

Ne pas mettre de point dans les libellés de classe ou les noms techniques : la sélection actuelle de la carte utilise `Classe.champ`. Les identifiants de classes regroupent les lignes ; les libellés, champs et ordres de classes doivent être uniques ; un même champ d'attribut ne peut pas appartenir à deux classes dans un catalogue.

## Lectures cartographiques vélo/GG

Le fichier [cyclability/AggloGG/map_views.json](cyclability/AggloGG/map_views.json) complète uniquement le catalogue vélo du Grand Genève. Il décrit les champs de lecture, sans recalculer les valeurs de la livraison :

| Identifiant | Libellé | Champ livré | Type | Sens |
| --- | --- | --- | --- | --- |
| `classic` | Méthode équilibrée | `bike_index` | `score` | Attributs pondérés, puis moyenne des classes. |
| `hierarchised` | Méthode "Socle" | `bike_index_hierarchised` | `score` | Priorité aux conditions minimales du modèle, puis aux autres attributs. |
| `threshold` | Socle infra | `seuil_atteint` | `binary` | Conditions minimales du modèle atteintes ou non. Ce seuil ne garantit pas la sécurité réelle d'un trajet. |

Chaque objet JSON contient `id`, `label`, `field`, `kind` et `description`. Le lecteur partagé `read-map-views.mjs` valide ces propriétés et l'unicité des identifiants et champs. Le chargement renvoie `mapViews: []` pour les trois autres catalogues ; leurs lectures existantes restent inchangées. Les champs des trois vues sont inclus dans les clés analysées pour les seuils et statistiques.

La lecture par défaut est Méthode "Socle". Les trois boutons sont exclusifs et ne sont proposés qu'en cyclabilité/GG. Le choix porte sur des champs déjà calculés dans les fichiers `step3*` ; il ne modifie ni les poids ni la méthode d'agrégation.

La vue Socle infra est limitée aux tronçons. Dans la livraison du 15 décembre 2026, `seuil_atteint` ne vaut que 0 ou 1 pour les 609 693 tronçons, mais contient des fractions dans 13 566 des 41 432 carreaux et 709 des 743 secteurs infracommunaux. L'interface ne transforme pas ces fractions en booléens : Quartier et Secteur sont désactivés temporairement dans cette vue, et la grille hybride aux zooms éloignés n'est pas utilisée. La palette y est fixe : vert pour Socle atteint, rouge pour Socle non atteint et gris ardoise pour Sans donnée. La légende et l'export suivent la lecture sélectionnée. Voir [la note de livraison](../docs/livraisons/2026-12-02-cyclabilite-gg.md).

## Chargement et contrôles

`src/config/catalogs.ts` importe les quatre CSV et les vues JSON vélo/GG dans l'application. La carte, le panneau, le radar et la fenêtre d'information utilisent le catalogue du couple indice/territoire sélectionné. Les thèmes et les URL des tuiles restent dans `src/config/modes.ts`.

`tiling/compute_quantiles.js` lit les mêmes CSV et vues par `load-catalogs.mjs`. Le lecteur et la validation sont partagés dans `read-catalog.mjs` ; le calcul des seuils n'exécute plus le code de l'interface.

```sh
npm run catalogs:check
npm test
npm run build
```

Vite recharge les CSV modifiés pendant le développement. Une modification des catalogues nécessite un nouveau build pour la production. Si les champs ou les données changent, régénérer aussi les tuiles et les seuils correspondants. La normalisation et le score de l'en-tête suivent le comportement décrit dans [design.md](../design.md). Les sources géographiques et la reconstruction des tuiles suivent [tiling/README.md](../tiling/README.md).

Les vues peuvent préciser un `shortLabel` non vide pour les boutons compacts et un `previewTitle` non vide pour le titre du popup. Sans `previewTitle`, le popup utilise `label`. `label` reste le nom complet dans le panneau et les exports ; `description` alimente l'aperçu explicatif au survol, au focus et à l'activation du bouton. Les libellés courants vélo/GG sont Méthode équilibrée, Méthode "Socle" et Socle infra. Ces métadonnées ne recalculent pas les valeurs livrées.

La vue binaire Socle infra cartographie `seuil_atteint`, mais son score global au survol est celui de la vue `hierarchised` (`bike_index_hierarchised`). La résolution est partagée entre le header et le panneau ; les deux autres vues affichent leur propre score. Les valeurs de classe et d'attributs restent lues indépendamment dans les colonnes livrées.
