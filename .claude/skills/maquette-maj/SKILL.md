---
name: maquette-maj
description: Met à jour le harnais d'un dépôt de maquettes produit (mockup-CZ4, mockup-CZ3-old, autre) depuis le dépôt modèle mockup-anything, sans régression — lit le CHANGELOG, contrôle et capture avant, remplace les fichiers du harnais (jamais projet/), applique les migrations de structure (ex. v1 → v2 : branches itN → projet/iterations/), contrôle et compare les captures après, commite seulement s'il n'y a aucun écart. À utiliser sur « mets à jour le harnais », « récupère la dernière version de mockup-anything », « migre ce dépôt en v2 », ou depuis le skill de chat maquette-depot.
---

# maquette-maj — mettre à jour le harnais depuis mockup-anything

Le harnais (`harnais/`, `.claude/skills/`, `CLAUDE.md`, `README.md`, `CHANGELOG.md`, `package.json`, `package-lock.json`, `.gitignore`) appartient au modèle `mockup-anything`. On ne le corrige jamais dans un dépôt produit : la PM corrige le modèle, ce skill propage. `projet/` n'est jamais remplacé ; seules les **migrations** scriptées (`harnais/migrations/<version>.mjs`, idempotentes) peuvent en changer la structure.

## 0. Préconditions

1. Être dans un **dépôt produit** (pas `mockup-anything`), sur `main`, arbre propre, `git pull --ff-only`.
2. `node_modules/` présent (`npm run setup` sinon) : le contrôle avant/après a besoin de Playwright.
3. Version locale : `harnais/VERSION` (absent = 1.0.0). Version du modèle : son `harnais/VERSION` ; nouveautés : son `CHANGELOG.md`.

## 1. Lancer

```bash
npm run maj                                   # modèle : https://github.com/alexdecei/mockup-anything.git
node harnais/tools/maj.mjs --source <chemin ou URL du modèle>
```
Dépôt encore en **v1** (pas de `harnais/tools/maj.mjs`) : récupérer le modèle à côté (`git clone --depth 1 https://github.com/alexdecei/mockup-anything.git ../mockup-anything`), puis depuis la racine du dépôt produit :
```bash
node ../mockup-anything/harnais/tools/maj.mjs --source ../mockup-anything
```

L'outil enchaîne : clone du modèle et lecture du CHANGELOG → **contrôle complet AVANT** (défauts + captures) → remplacement des fichiers du harnais → `npm install` si `package.json` a changé → **migrations** de la version locale à celle du modèle → hub → **contrôle complet APRÈS** → comparaison :
- défauts **nouveaux** (hors défauts attendus déclarés par une migration, ex. emplacement à renseigner) ;
- captures de l'existant et des conceptions : même écran, même direction, **écart de pixels** au-delà du seuil (0,2 % par défaut) ; seul l'habillage du harnais (masqué en capture) peut changer ;
- captures disparues.

Aucun écart → commit `Harnais <version>`. Écart → **pas de commit**, arbre laissé modifié, rapport dans `.shots/maj-rapport.md`.

## 2. Après

1. Lire `.shots/maj-rapport.md` en entier.
2. **Écart** : analyser (captures avant/après, défauts). Si c'est un défaut du modèle : le corriger **dans `mockup-anything`** (avec une entrée de CHANGELOG), pousser le modèle, annuler ici (`git checkout -- . && git clean -fd`) et relancer. Ne jamais corriger le harnais dans le dépôt produit.
3. **À compléter** (listé par la migration) : le traiter avec la PM, sources à l'appui — en v2 : `projet/structure.md` (arborescence) et l'**emplacement** de chaque conception migrée (`conception.json`). Commit séparé `[structure] …` / `[<slug>] emplacement`.
4. `npm run check` complet, relecture des captures (hub, maquettes globales, une conception par itération), puis `git push origin main`.
5. Vérifier en ligne (l'exposition suit `main`) : hub, une conception, une maquette globale. Si l'URL s'ouvre sans authentification : rappeler à la PM d'activer Cloudflare Access.
6. Anciennes branches `itN` (v1) : leur contenu est désormais dans `projet/iterations/` ; proposer à la PM de les supprimer du dépôt distant (`git push origin --delete itN`), seulement sur son accord.

## 3. Rendre

Versions (avant → après), nouveautés du CHANGELOG, résultat de la comparaison (défauts, captures comparées, écarts), migrations appliquées, ce qui reste à compléter, URL vérifiée.

## Interdits

- Modifier un fichier du harnais à la main dans un dépôt produit pour « faire passer » la mise à jour.
- Commiter malgré un écart signalé.
- `push --force`.
