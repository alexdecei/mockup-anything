---
name: maquette
description: Maquette une conception en HTML dans l'itération en cours du dépôt de maquettes (tout sur main) — placement obligatoire dans la structure de l'application (et question à la PM si l'emplacement n'est pas évident), brief, états, plusieurs directions codées A1/B1/C1 dans la même page, kit uniquement, vérification et relecture des captures, rendu avec URL, ajouts 🟠 et questions. Sert aussi à reprendre une direction (A2), retenir une direction et l'intégrer dans la maquette globale, et ouvrir l'itération suivante. À utiliser pour « maquette la conception X », « propose 3 directions », « reprends A », « on garde B1 », « intègre », « ouvre l'itération suivante ».
---

# maquette — maquetter une conception

`harnais/REGLES.md` et `harnais/ux/PRINCIPES.md` s'appliquent en entier (importés par `CLAUDE.md`). Ce skill en est la procédure. Tout se fait sur **`main`** (seule branche exposée).

## 0. Préconditions

1. Le dépôt est initialisé (`projet/contexte.md`, `projet/config.json`) ; sinon proposer `maquette-init`. Harnais en v2 (`harnais/VERSION` ≥ 2, dossier `projet/iterations/`) ; s'il reste un dossier `projet/conceptions/` : proposer `maquette-maj` d'abord.
2. `git checkout main && git pull --ff-only`, arbre propre.
3. Lire `projet/contexte.md`, `projet/config.json` et **`projet/structure.md`**. Si `structure.md` manque ou ne couvre pas la zone visée : le compléter d'abord (depuis `projet/app/`, le dépôt de l'application ou la PM, avec sources), ou demander.
4. Itération en cours = celle dont `iteration.json` → `statut` vaut `en cours` (la plus récente). Aucune : `node harnais/tools/nouvelle-iteration.mjs it1`.
5. Obtenir le **document de conception** et le lire. Sans document : demander le minimum (besoin, règles, éléments) ; ce qui n'est pas sourcé devient 🟠.

## 1. Placer (avant tout code) — REGLES § 4.1

1. Chercher dans `structure.md` le module et l'écran où vit le sujet : un paramétrage dans le module de paramétrage, une administration dans l'administration, une liste dans son module, etc.
2. **Emplacement évident** (le document de conception ou `structure.md` le dit) : le noter avec sa source.
3. **Pas évident, ou module absent de la structure : s'arrêter et demander à la PM**, avec 2 ou 3 options concrètes :
   > « Où placer <sujet> ? 1. <Module › écran>, entrée par <menu/onglet/bouton> — <avantage>. 2. <…>. 3. <…>. »
   Utiliser l'outil de question à choix quand il existe. Ne rien construire avant la réponse. Jamais de conception « à la volée » hors structure.
4. Créer la conception : `node harnais/tools/conception.mjs nouvelle <slug> --titre "<titre>"` (slug kebab-case, jamais déjà pris), puis renseigner `conception.json` → `emplacement` (`module`, `ecran`, `entree`, `fichier_app`), `document_conception`, `elements`.
5. Copier **l'écran de ce module** : `node harnais/tools/copier-ecran.mjs <slug> projet/app/<plateforme>/<module>/<écran>.html`. Nouvel écran : le créer dans le dossier de la conception, sous le même chemin de module que l'existant, à partir d'un écran de même nature de ce module.

## 2. Cadrer

Dans le README (modèle déjà posé) : **brief** (PRINCIPES § 1), **emplacement** (avec source), **états** retenus (§ 3), **directions** : nombre selon `config.json` → `variantes`, **axe(s) de divergence** (§ 5), et pour chacune : **code** (A1, B1, C1…), nom, hypothèse, risque. Un choix structurant non tranché par le document devient une **question** ; les directions peuvent incarner les options.

## 3. Construire

- Directions **dans le même fichier** : `data-variant="<nom>" data-variant-code="<A1>" data-variant-label="<Libellé>"` ; parties communes sans attribut ; `variants.js` chargé (déjà présent si l'écran est copié).
- **Kit uniquement**. Composant manquant → `extensions.css` de la conception (variables du kit seulement), annoté 🟠. Jamais de modification de `projet/kit/` ni de `projet/app/`.
- Respecter la **liberté de design** de `contexte.md` (strict / extensions / exploratoire).
- **Libellés réels**, vocabulaire du projet ; **données fictives** plausibles et cohérentes ; aucune donnée personnelle réelle.
- Élément non adossé au document : `data-note="<raison>"` + ligne dans « Ajouts 🟠 » du README.
- **États** : bloc sous un intertitre « État : … » quand il ne concerne qu'une zone, ou fichier dédié (`…/ecran--vide.html`) quand tout l'écran change.
- **Parcours** (REGLES § 5.1) : ranger `conception.json` → `ecrans` dans l'ordre de lecture, donner à chaque étape un titre distinct qui dit ce qu'elle montre et, si besoin, son `profil` ; relier les écrans entre eux (l'action qui mène à l'étape suivante est un vrai lien). Une direction n'est jamais une étape.
- Puis `node harnais/tools/conception.mjs maj <slug>` (directions relues ; écrans nouveaux ajoutés en fin de parcours, l'ordre et les titres existants sont gardés ; renseigner ensuite `axe` de chaque direction et placer les nouveaux écrans).

## 4. Vérifier (boucle obligatoire)

```bash
npm run check -- projet/iterations/<itN>/conceptions/<slug>
```
1. Corriger chaque défaut (y compris `emplacement`, `directions`, `notes`).
2. **Ouvrir chaque capture** de `.shots/` et l'évaluer avec la grille de PRINCIPES § 4 ; relire aussi les captures `__notes` (étiquettes lisibles, dans l'écran).
3. Vérifier que les directions **diffèrent vraiment** (structure ou parcours) ; sinon en refaire une.
3 bis. Parcourir la conception **dans l'ordre** avec la barre (‹ ›) et en cliquant dans les écrans : chaque étape s'enchaîne logiquement, aucune étape ne double un écran pour une simple direction.
4. Recommencer jusqu'à zéro défaut et grille satisfaite. Au-delà de 3 passes sans convergence : s'arrêter et exposer le blocage.

## 5. Publier

```bash
npm run index
git add -A
git diff --cached --name-status   # seulement projet/iterations/<itN>/…, projet/structure.md éventuellement, et le hub
git commit -m "[<slug>] <ce qui change>"
git push origin main
```
Toute autre ligne dans le diff (`projet/app/`, `projet/kit/`, une itération close, `harnais/`) : s'arrêter et exposer l'écart.

## 6. Rendre (toujours)

1. URL : `config.json` → `exposition.url_production` + chemin de l'écran principal (+ `?v=<code>`), sinon `npm run serve` + chemin ; et le hub.
2. Emplacement (module › écran, point d'entrée).
3. Parcours : les étapes numérotées (et leur profil) ; directions : code, nom, axe, hypothèse — une ligne chacune.
4. Ajouts 🟠 et leur raison.
5. Questions à reporter dans le document de conception.
6. Résultat du contrôle (zéro défaut) et nombre de captures relues.

## Procédure : reprendre une direction (« reprends A »)

Ajouter une section **A2** (même lettre, révision suivante) à côté de A1 : `data-variant="<nouveau-nom>" data-variant-code="A2"`. A1 reste dans la page (affichée comme révision antérieure). README : ligne A2 dans « Directions » avec ce qui change. Puis § 3 à 5.

## Procédure : retenir et intégrer (« on garde B1 »)

1. `node harnais/tools/conception.mjs retenir <slug> B1` (statut `retenue`). README : section « Décision » (direction, par qui, date, source).
2. `node harnais/tools/conception.mjs integrer <slug>` : copie les écrans de la conception dans la maquette globale `projet/iterations/<itN>/app/`, au chemin de l'écran de l'existant, direction imposée (statut `integree`). La conception garde toutes ses directions (mémoire du choix).
3. **Conflit** (un autre écran intégré au même endroit) : composer les deux conceptions à la main dans le fichier de la maquette globale (garder les deux `<meta name="maquette-integration">` n'est pas possible : garder celle de la plus récente et citer l'autre en commentaire HTML), puis relancer avec `--forcer` pour les autres écrans.
4. **Nouvel écran** : ajouter son point d'entrée (lien de menu, onglet, bouton) dans l'écran parent **de la maquette globale** (jamais dans `projet/app/`).
5. `npm run check -- projet/iterations/<itN>` ; relire les captures de la maquette globale ; publier (§ 5) avec `[<slug>] direction <code> intégrée`.

## Procédure : ouvrir une nouvelle itération

Après une synchronisation de l'existant (`maquette-sync`) :
1. Lister les conceptions de l'itération en cours et leur statut ; demander lesquelles sont **livrées** (le rapport de `maquette-sync` en propose une liste) et passer celles-là en `livree`.
2. `node harnais/tools/nouvelle-iteration.mjs it<N+1> --depuis it<N> <slug non livré> …` : clôt `it<N>`, recopie les conceptions non livrées, reconstruit la maquette globale depuis le nouvel existant et y réintègre les directions retenues.
3. Pour chaque conception reprise : vérifier qu'elle tient face au nouvel existant (contrôle ; recopier un écran modifié si besoin) ; noter « reprise depuis it<N> » dans son README.
4. `npm run index`, contrôle complet, commit `[it<N+1>] ouverture ; reprises : …`, push.
