# Consignes de contribution

## Références

Lire le [README principal](../../README.md), le [document produit](../../PRODUCT.md) et le [design de l'interface](../../design.md). Les procédures de données et de publication sont dans [tiling/README.md](../../tiling/README.md) et [docs/DEPLOYMENT.md](../../docs/DEPLOYMENT.md).

## Attributs et métadonnées

Modifier les tables CSV de [catalogs/](../../catalogs/README.md) pour les champs, classes, libellés, couleurs de classes, ordres et disponibilités. Choisir le fichier du couple indice/territoire concerné. Les thèmes et les URL des sources restent dans `src/config/modes.ts` ; les listes d'attributs ne doivent pas y être recopiées.

Le panneau, le radar, la carte, la fenêtre d'information et le calcul des seuils doivent rester raccordés aux mêmes catalogues. Les poids documentaires ne recalculent pas les valeurs de la livraison. Documenter les inconnues sans les remplacer par des hypothèses implicites.

## Interface

Conserver les contrôles existants lors d'une correction ciblée. Le titre de l'en-tête doit céder la place aux commandes sur les écrans étroits. Utiliser le logo configuré dans `src/App.tsx`. Vérifier les changements dans le navigateur intégré à Codex ; ne pas ouvrir de navigateur externe sans demande explicite.

## Données et validation

Préserver les livraisons précédentes avant remplacement. Les dossiers `data_raw/`, `data_tiles/`, les tuiles et les fichiers d'environnement locaux restent exclus de Git. Ne pas ouvrir les données individuelles de mobilité sans autorisation spécifique.

Avant livraison, exécuter `npm run catalogs:check`, `npm test`, `npm run build` et `git diff --check`. Vérifier les couples indice/territoire concernés et les états du panneau. Une vérification de code ou un build ne remplace pas le contrôle des données ni celui de la version publiée.
