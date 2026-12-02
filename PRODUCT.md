# Product

## Register

product

## Users

L'atlas est principalement utilisé par des collectivités publiques et des partenaires territoriaux en situation de restitution, d'échange ou d'aide à la décision autour de la mobilité active.

Les utilisateurs consultent l'outil pour comprendre la répartition spatiale des indices de marchabilité et de cyclabilité, comparer les échelles d'analyse, identifier des secteurs ou tronçons à discuter, et soutenir une lecture commune des enjeux territoriaux.

## Product Purpose

L'application est un atlas cartographique de diagnostic de la mobilité active. Elle donne accès à des indices territorialisés de marchabilité et de cyclabilité sur plusieurs échelles spatiales et périmètres d'analyse.

Le produit doit rendre les résultats lisibles sans transformer l'interface en logiciel SIG complet. Le succès se mesure à la capacité de la carte à soutenir une discussion informée : comprendre où les situations sont favorables ou défavorables, changer d'échelle sans perdre le fil, et relier les scores aux classes d'attributs qui les composent.

## Brand Personality

Sobre, analytique, opérationnelle.

La voix de l'interface doit rester précise et factuelle. Elle doit inspirer confiance par la clarté de la donnée, la stabilité des contrôles et la retenue visuelle, plutôt que par un effet démonstratif ou promotionnel.

## Anti-references

L'application ne doit pas ressembler à un dashboard SaaS générique, à une carte décorative de présentation marketing, à une interface SIG trop technique, ni à une UI/UX trop complexe qui ferait passer la manipulation de l'outil avant la lecture territoriale.

À éviter en particulier : surcharge de panneaux, multiplication d'états visuels concurrents, contrôles non standards, effets décoratifs, hiérarchie confuse entre carte, score, légende et filtres.

## Design Principles

1. Prioriser la lecture cartographique.
   La carte est la surface principale. Les contrôles et panneaux doivent soutenir l'analyse sans masquer inutilement les phénomènes spatiaux.

2. Rendre les changements d'échelle explicites.
   Les passages entre rue, quartier et secteur doivent être lisibles, notamment lorsque la vue combine des tronçons et des carreaux 200 m.

3. Garder une interface de restitution.
   L'outil doit être compréhensible par des partenaires non spécialistes tout en restant assez précis pour appuyer une discussion technique.

4. Stabiliser le vocabulaire visuel.
   Les boutons, filtres, états actifs, légendes et modes de coloration doivent utiliser des conventions cohérentes dans toute l'application.

5. Montrer les limites sans alourdir l'usage.
   Les informations sur les données, les seuils, les sources et les effets d'échelle doivent rester accessibles, mais ne pas saturer l'écran principal.

## Accessibility & Inclusion

Exigences formelles : [À COMPLÉTER].

Base de travail à respecter : contrastes lisibles, tailles de cibles adaptées aux usages en réunion ou sur écran partagé, états actifs identifiables autrement que par la couleur seule lorsque c'est possible, navigation clavier préservée pour les contrôles principaux, et absence d'animation décorative indispensable à la compréhension.

## Références de données et de fonctionnement

Les attributs sont décrits dans quatre catalogues CSV indépendants, un par indice et territoire, sous `catalogs/`. Le [schéma des catalogues](catalogs/README.md) définit leur rôle. Les calculs scientifiques sont réalisés en amont ; les catalogues pilotent la restitution et le choix des champs pour les seuils, sans recalculer les indices.

Le [document de design](design.md) décrit les traitements réellement appliqués aux valeurs dans l'interface, les différences possibles entre score d'en-tête et indice cartographié, ainsi que les limites de la consultation mobile. Les procédures de livraison sont dans le [README](README.md), le [guide de tuilage](tiling/README.md) et le [guide de déploiement](docs/DEPLOYMENT.md).
