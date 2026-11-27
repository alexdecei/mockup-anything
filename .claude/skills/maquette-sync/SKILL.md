---
name: maquette-sync
description: Remet l'existant du dépôt de maquettes (projet/app/, projet/kit/, projet/structure.md) en phase avec l'application réelle — lit le dépôt de l'application en lecture seule, met à jour le kit (tokens, composants, galerie), la structure de l'application, et reproduit les écrans livrés en HTML statique avec des données fictives, puis produit un rapport d'écarts entre maquettes et livré. À utiliser après une livraison en recette, à l'initialisation, ou sur « synchronise avec le front », « mets à jour l'existant », « recopie l'écran X du dev ».
---

# maquette-sync — copier l'existant dans `projet/app/`

`harnais/REGLES.md` s'applique (importé par `CLAUDE.md`). `projet/app/` est la vérité de l'application livrée ; ce skill est **le seul** à y écrire (avec `projet/kit/` et `projet/structure.md`) après l'initialisation. Tout se fait sur `main`.

## 0. Préconditions

1. `projet/config.json` → `reference` : dépôt de l'application (URL ou chemin), stack, branche ou tag de référence. S'il manque, le demander.
2. Accès au dépôt de l'application en **lecture seule** :
   - chemin local fourni → le lire sur place ;
   - URL → le cloner **hors du dépôt de maquettes** (ex. `../_ref/<nom>` ou `/tmp/<nom>`), `git checkout <branche ou tag>`. Ne jamais commiter ni pousser dans ce dépôt.
   - aucun accès → se rabattre sur l'URL de recette avec le navigateur (copie **approximative**, à signaler) ou s'arrêter.
3. Dépôt de maquettes : `git checkout main`, arbre propre, `git pull`.
4. **Périmètre** : demander quels écrans synchroniser si ce n'est pas évident. Par défaut : écrans livrés depuis la dernière synchro (`git log` du dépôt de l'application depuis le tag `ref-…` précédent) + écrans touchés par les conceptions de l'itération en cours (`conception.json` → `emplacement.fichier_app`). Ne pas reproduire toute une application d'un coup sans accord.

## 1. Comprendre l'application

- Stack et structure : fichiers de configuration (ex. `package.json`, `angular.json`, `pom.xml`, `web.xml`), routes ou menus, gabarit principal (en-tête, navigation), bibliothèque de composants et son thème.
- Sources de style : variables SCSS/LESS, propriétés CSS personnalisées, thème de la bibliothèque, fichiers de polices et d'icônes.
- Libellés : gabarits, fichiers de traduction (`i18n`, `messages*.properties`, `*.json`).
- Noter la référence exacte lue (branche, tag, commit court).

## 2. Mettre à jour le kit (`projet/kit/<plateforme>/`)

- `tokens.css` : reprendre les valeurs **exactes** de la source, avec les noms de la source (commentaire d'origine : fichier, variable). Seul fichier aux valeurs brutes.
- `components.css` : reproduire l'apparence des composants réellement utilisés, avec les variables uniquement ; nommer les classes comme les composants de la source.
- `gallery.html` : ajouter ou corriger les composants et leurs états.
- Si `contexte.md` § 4 désigne une autre source de kit (skill, Design System) pour une plateforme, elle prime : le dépôt sert à la confirmer et à signaler les écarts, pas à l'écraser.
- Composants livrés qui étaient en `extensions.css` dans une conception : ils entrent maintenant dans le kit.

## 3. Reproduire les écrans (`projet/app/<plateforme>/<module>/<ecran>.html`)

- Un fichier par écran, même structure et même hiérarchie que l'application : gabarit, navigation, zones, composants, libellés réels.
- Statique : aucun appel serveur ; les liens de navigation pointent vers les autres écrans de `projet/app/` quand ils existent, sinon `#`.
- **Données fictives** plausibles et cohérentes entre écrans ; **aucune donnée réelle**, même si la recette en contient.
- `variants.js` chargé (pour les notes) ; aucune direction dans l'existant.
- Comportements significatifs (onglets, panneau dépliable, modale) : simulés en JavaScript minimal dans la page si nécessaire à la compréhension, sinon montrés dans un état fixe.

## 3 bis. Mettre à jour la structure (`projet/structure.md`)

Modules, écrans, onglets et points d'entrée ajoutés, renommés ou supprimés ; chemins dans `projet/app/` des écrans copiés ; emplacement du paramétrage et de l'administration. Chaque ligne avec sa source (fichier de routes, menu, commit).

## 4. Vérifier

```bash
npm run check -- projet/app
npm run check -- projet/kit
```
Zéro défaut. Relire les captures ; si la recette est accessible, comparer visuellement aux écrans réels (structure, densité, libellés) et corriger les écarts.

## 5. Rapport d'écarts (à rendre)

1. **Existant** : écrans ajoutés / modifiés / supprimés dans `projet/app/` (`git diff --stat`), changements du kit.
2. **Conceptions de l'itération en cours** (`projet/iterations/<itN>/conceptions/`, `conception.json` et README) : pour chacune, *livrée* (le livré correspond), *livrée autrement* (écarts à lister : c'est un retour pour la conception), *non livrée*.
3. Kit : écarts entre la source désignée et le dépôt de l'application, s'il y en a.

## 6. Commiter (sur `main`)

Passer en `livree` (`conception.json` → `statut`) les conceptions dont le livré correspond, après accord de la PM.

```bash
npm run index
git add -A
git commit -m "Synchro référence <AAAA-MM-JJ> (<dépôt>@<commit court>)"
git tag ref-<AAAA-MM-JJ>
git push origin main --tags
```

## 7. Proposer la suite

Clore l'itération et ouvrir la suivante en reprenant les conceptions **non livrées** (procédure « ouvrir une nouvelle itération » du skill `maquette` : `nouvelle-iteration.mjs it<N+1> --depuis it<N> …`, qui reconstruit la maquette globale depuis le nouvel existant) ; signaler les conceptions « livrées autrement » à reporter dans leurs documents de conception.

## Interdits

- Écrire dans le dépôt de l'application ; y lancer une commande qui le modifie (installation comprise : lire les fichiers suffit).
- Copier des données réelles (recette, captures, exports).
- Enregistrer un identifiant, un mot de passe ou un jeton.
- Modifier une conception ou une maquette globale (ce skill ne touche que `projet/app/`, `projet/kit/`, `projet/structure.md`, et le statut `livree` des conceptions).
