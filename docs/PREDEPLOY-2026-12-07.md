# Vérification avant déploiement, 7 décembre 2026

Ce rapport rassemble les vérifications locales et le contrôle de livraison du 7 décembre 2026. Les changements UI et données déjà présents ont été conservés. Le contrôle final de livraison ci-dessous actualise les blocages constatés pendant la préparation.

## Code mort

Suppression de 46 composants UI jamais importés, de la feuille globale inutilisée et de 734 lignes de styles Mapbox obsolètes avec leur source map intégrée. Le moteur utilisé reste MapLibre. Les dépendances nécessaires passent de 45 à 9 ; les alias d'import versionnés inutiles et deux fonctions/callbacks sans appel sont retirés. TypeScript vérifie maintenant le code avec `strict`, `noUnusedLocals` et `noUnusedParameters`.

## Performances

Le radar et la fenêtre d'information se chargent à la demande. La dépendance Motion, utilisée pour une seule barre, est remplacée par une transition CSS respectant la réduction des animations. Le survol est limité à une recherche par frame et évite de reconstruire le panneau tant que l'objet reste identique. Les coordonnées de débogage ne produisent plus de mises à jour React en production.

Avant : JavaScript monolithique de 476,34 Ko gzip. Après : entrée de 95,78 Ko et moteur MapLibre de 283,76 Ko gzip ; radar de 100,63 Ko chargé à l'ouverture du panneau ; informations de 21,81 Ko chargées au premier accès. La carte nécessite toujours son moteur. Le radar peut rendre le total chargé sur ordinateur légèrement supérieur à l'ancien build après la mise à niveau de sécurité de MapLibre ; le gain porte sur le chargement différé, le cache séparé et le travail de survol. Aucun résultat Lighthouse ni débit utilisateur réel n'est revendiqué.

Les 609 Mo de tuiles locales sont exclus du build Pages. Seuls les fichiers statiques publics nécessaires sont copiés. Les fichiers compilés avec empreinte ont un cache immuable ; les données et seuils restent revalidés. Le script de contrôle refuse tuiles, Parquet, fichiers cachés, source maps et fichiers de plus de 25 Mio dans `build/`.

## Responsive et accessibilité

Contrôles dans le navigateur intégré : 320 × 700, 390 × 844, 755 × 390 et 1280 × 800. Le header utilise une disposition compacte à deux lignes en paysage. Les commandes défilent sur les écrans courts et le panneau reste accessible à côté. Le dialogue d'information reçoit une largeur explicite et une hauteur dynamique ; ses classes passent sur une colonne sur mobile. Après les ajustements de compacité demandés, les boutons du header mesurent 32 px de haut sur petit écran ; les principales commandes du panneau gardent des cibles de 44 px. La marche utilise un texte sombre sur les boutons dorés pour améliorer le contraste.

Les quatre couples indice/territoire, les trois lectures vélo/GG et l'épinglage ont été exercés. Le contrôle automatique du téléchargement PNG n'a pas permis de récupérer un fichier vérifiable. L'export après passage à MapLibre 5.x reste à vérifier manuellement ; la première commande s'est terminée sans erreur console observée.

Les dimensions émulées ne prouvent pas le comportement des gestes sur un téléphone physique. Aucun audit exhaustif WCAG ou lecteur d'écran n'a été réalisé.

## Sécurité

Audit npm avant : 10 paquets signalés, dont un critique. Après correction : zéro vulnérabilité connue au 7 décembre 2026, dépendances de développement comprises. MapLibre passe de 4.7.1 à 5.24.1 pour corriger [GHSA-jrc7-96c5-q579](https://github.com/maplibre/maplibre-gl-js/security/advisories/GHSA-jrc7-96c5-q579). L'option de conservation du canvas d'export est adaptée à l'API 5.x. Vite passe de 6.3.5 à 6.4.6 ; les correctifs transitifs restent dans les plages compatibles.

`public/_headers` définit CSP, nosniff, Referrer-Policy et Permissions-Policy. La CSP autorise les workers Blob nécessaires à MapLibre et les styles en ligne utilisés par React, tout en interdisant scripts externes, objets intégrés et formulaires vers des tiers. Les connexions HTTPS restent ouvertes aux fournisseurs cartographiques et sources configurables. Cette politique a été appliquée au build via un serveur local de contrôle ; elle devra être revérifiée dans les réponses Cloudflare après publication. Aucun motif de clé privée ou jeton courant trouvé dans les fichiers suivis par Git ; ce contrôle ciblé ne remplace pas un audit de l'historique Git ou du compte Cloudflare.

## Vérifications automatisées

`npm run check` : TypeScript, quatre catalogues, 63 tests et build réussis au contrôle final du 7 décembre. Les tests couvrent notamment les variables de publication, les lectures et les couches du fond de carte. `npm audit` : zéro alerte. `git diff --check` doit passer avant commit.

## Publication : blocage initial constaté

Les anciennes URL R2 à la racine du bucket servent encore les fichiers suivants ; leurs tailles ont été revérifiées avant publication :

| Fichier Cyclabilité GG | Taille R2, octets | Taille attendue, octets |
| --- | ---: | ---: |
| bike_agglo_segment.pmtiles | 170932143 | 201162646 |
| bike_agglo_carreau200.pmtiles | 58573382 | 93914283 |
| bike_agglo_infracommunal.pmtiles | 3542568 | 4002413 |

Le serveur répond bien HTTP 206 aux requêtes partielles, mais les fichiers ne sont pas ceux de la livraison locale. `config/tile-release.json` conserve tailles et SHA-256 attendus. `npm run release:check` échoue volontairement tant que les fichiers distants ne correspondent pas en taille et que les requêtes partielles ne fonctionnent pas. Il ne calcule pas le SHA-256 distant : comparer les empreintes lors du téléversement.

Le workflow vérifie `main`, `marced` et les PR vers `main`. La publication reste manuelle, sur `main`, après tous les contrôles et le précontrôle R2. `npm run build:release` lit les variables publiques de `wrangler.toml`, accepte les surcharges explicites de l'environnement et ignore `.env.local`. Il refuse les URL relatives, non HTTPS, locales ou contenant des identifiants. La version de cache préparée est `20261202-bike-gg-weights`.

À faire avant publication : téléverser les trois nouvelles PMTiles, vérifier leurs empreintes, adapter leurs URL si elles sont versionnées, exécuter `npm run release:check`, puis vérifier dans Cloudflare le projet, la branche, la commande `npm run build:release` et les variables. Ne conserver qu'un chemin de publication actif entre l'intégration Git Cloudflare et le workflow manuel pour éviter des publications concurrentes.

La première passe n'avait pas contrôlé le compte Cloudflare ni la version publique ; le compte et la configuration ont été vérifiés pendant la préparation de publication décrite ci-dessous. Les secrets GitHub n'ont pas été lus. Les six géométries de secteurs déjà signalées restent conservées conformément à la décision utilisateur.


## Préparation de publication

Les trois PMTiles locales ont été relues intégralement : leurs tailles et SHA-256 correspondent à `config/tile-release.json`. Audit npm : zéro vulnérabilité connue. Build de production sans `.env.local` : réussi.

La publication prépare maintenant des URL distinctes sous `releases/20261202-bike-gg-weights/`, pour conserver les anciens objets R2 et la version publique précédente. La procédure et les trois fichiers à téléverser sont détaillés dans `docs/DEPLOYMENT.md`. La connexion Wrangler existante est expirée ; l'état du projet Pages doit être vérifié dans le compte avant de pousser la production.


## Contrôle final de livraison R2

Le bucket `bikeability` (UE) et son domaine public ont été vérifiés dans Cloudflare. Les trois PMTiles sont désormais présentes sous `releases/20261202-bike-gg-weights/` ; les objets précédents restent à la racine. Les trois tailles correspondent au manifeste et leurs ETag correspondent aux MD5 des fichiers locaux. Les SHA-256 locaux correspondent aussi au manifeste. `npm run release:check` réussit après téléversement. Les requêtes avec Origin `https://active.situee.ch` reçoivent HTTP 206 et les en-têtes CORS attendus, avec exposition d’ETag, Accept-Ranges, Content-Range et Content-Length.

Les dix autres sources PMTiles configurées répondent également HTTP 206. Le projet Pages est relié à GitHub, sur la branche de production `main`, avec déploiement automatique activé. Sa commande de build a été modifiée de `npm run build` vers `npm run build:release` ; le répertoire publié reste `build`. Aucune surcharge de variable de production n’est configurée dans le tableau de bord. Le chemin actif de publication est donc l’intégration Git Pages ; aucun déploiement manuel concurrent n’a été lancé.

Le passage de `main` et la vérification du site public suivent ce contrôle de livraison. Ce rapport de préparation ne suffit pas, à lui seul, à attester le commit publiquement servi.
