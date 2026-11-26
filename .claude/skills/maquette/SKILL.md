---
name: maquette
description: Maquette une conception en HTML dans la branche d'itération du dépôt de maquettes — brief, états, plusieurs directions comparables dans la même page, kit de l'application uniquement, vérification automatique et relecture des captures, rendu avec URL, ajouts 🟠 et questions. Sert aussi à trancher entre directions et à ouvrir une nouvelle itération. À utiliser pour « maquette la conception X », « ajoute X à l'itération », « propose 3 directions pour cet écran », « on garde la direction Y », « ouvre l'itération suivante ».
---

# maquette — maquetter une conception

`harnais/REGLES.md` et `harnais/ux/PRINCIPES.md` s'appliquent en entier (importés par `CLAUDE.md`). Ce skill en est la procédure.

## 0. Préconditions

1. Le dépôt est initialisé (`projet/contexte.md` et `projet/config.json` existent) ; sinon proposer `maquette-init`.
2. Lire `projet/contexte.md` (personas, aisance technologique, ton, vocabulaire, liberté de design) et `projet/config.json`.
3. Branche : **jamais `main`**. Prendre l'itération en cours (`git branch --list 'it*'`, la plus récente) ou celle demandée. S'il n'y en a aucune : `harnais/tools/nouvelle-iteration.sh it1`. Arbre propre, `git pull` si la branche existe à distance.
4. Obtenir le **document de conception** (lien, fichier, doc de projet) et le lire. Sans document : demander le minimum (besoin, règles, éléments) ; ce qui n'est pas sourcé devient 🟠.

## 1. Cadrer (avant tout code)

1. **Slug** court en kebab-case (ex. `arretes-verif-lot`). Créer `projet/conceptions/<slug>/README.md` depuis `harnais/modeles/conception-README.md`.
2. **Écrans** concernés :
   - existants → les copier : `node harnais/tools/copier-ecran.mjs <slug> projet/app/<plateforme>/<module>/<ecran>.html` (chemins recalculés) ;
   - nouveaux → les créer dans `projet/conceptions/<slug>/<plateforme>/<module>/`, en partant du gabarit d'un écran existant de même nature.
3. Écrire dans le README : **brief** (PRINCIPES § 1), **états** retenus (§ 3), **directions** : nombre selon la règle de `config.json` → `variantes` (1 si extrêmement simple, sinon 2, 3 en cas de doute, 4-5 si beaucoup de doutes ; le réflexe est d'en proposer plusieurs), **axe(s) de divergence** (§ 5), et pour chaque direction : nom, hypothèse, risque.
4. Si un choix structurant n'est pas tranché par le document (ex. droits, ordre des étapes), le poser comme **question** au lieu de le deviner ; les directions peuvent incarner les options.

## 2. Construire

- Directions **dans le même fichier** : `data-variant="<nom>" data-variant-label="<Libellé>"` ; parties communes sans attribut ; `variants.js` chargé (déjà présent si l'écran est copié).
- **Kit uniquement** (`projet/kit/`). Composant manquant → `projet/conceptions/<slug>/extensions.css` (variables du kit seulement, chargé après le kit), annoté 🟠. Jamais de modification de `projet/kit/` sur une itération.
- Respecter la **liberté de design** de `contexte.md` (strict / extensions / exploratoire).
- **Libellés réels** et vocabulaire du projet ; **données fictives** plausibles et cohérentes ; aucune donnée personnelle réelle.
- Tout élément non adossé au document de conception : `data-note="<raison>"` + ligne dans « Ajouts 🟠 » du README.
- Montrer les **états** retenus. Un état n'est pas une direction : le présenter soit par un bloc d'état sous un intertitre explicite (« État : aucune demande ») quand il ne concerne qu'une zone, soit par un fichier d'écran dédié quand tout l'écran change (`…/ecran--vide.html`, `…/ecran--erreur.html`).

## 3. Vérifier (boucle obligatoire)

```bash
npm run check -- projet/conceptions/<slug>
```
1. Corriger chaque défaut signalé.
2. **Ouvrir chaque capture** de `.shots/` (outil de lecture d'image) et l'évaluer avec la grille de PRINCIPES § 4 : hiérarchie, action primaire, densité adaptée au persona, feedback, formulaires, mobile terrain, accessibilité, cohérence avec l'existant, anti-motifs (§ 8).
3. Vérifier que les directions **diffèrent vraiment** (structure ou parcours) ; sinon en refaire une.
4. Recommencer jusqu'à zéro défaut et grille satisfaite. Au-delà de 3 passes sans convergence : s'arrêter et exposer le blocage.

## 4. Publier

```bash
npm run index
git add -A
git commit -m "[<slug>] <ce qui change>"
git push -u origin <itN>
```

## 5. Rendre (toujours)

1. URL de la branche si `config.json` → `exposition` est renseigné, sinon `npm run serve` + chemin.
2. Directions : nom, axe, hypothèse — en 1 ligne chacune.
3. Ajouts 🟠 et leur raison.
4. Questions à reporter dans le document de conception.
5. Résultat du contrôle (zéro défaut) et nombre de captures relues.

## Procédure : trancher entre directions

Quand une direction est retenue (« on garde Y ») :
1. Dans chaque écran de la conception, supprimer les blocs des autres directions ; retirer les attributs `data-variant` restants.
2. README : `statut: retenue`, section « Décision » (direction, par qui, date), directions écartées résumées en une ligne (pour mémoire).
3. Contrôle, index, commit `[<slug>] direction retenue : <nom>`.

## Procédure : ouvrir une nouvelle itération

Après une synchronisation de `main` (`maquette-sync`) :
1. Lister les conceptions de l'itération précédente et leur statut ; demander lesquelles sont **livrées** (le rapport d'écarts de `maquette-sync` en propose une liste).
2. `harnais/tools/nouvelle-iteration.sh it<N+1> it<N> <slug non livré> …`
3. Pour chaque conception reprise : vérifier qu'elle tient encore face au nouvel existant (relancer le contrôle ; recopier un écran modifié si besoin) ; noter dans son README « reprise depuis it<N> ».
4. `git push -u origin it<N+1>`.

## Procédure : branche de démonstration (plus tard)

`git checkout -b demo/<destinataire> it<N>` ; supprimer les conceptions non montrées ; `npm run index` ; aucune note 🟠 visible par défaut (les notes restent masquées tant qu'on n'active pas le mode revue). Une fonctionnalité montrée à un tiers est engagée : faire valider la sélection avant de partager.
