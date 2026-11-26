# Règles du harnais de maquettage

> Ce fichier fait partie du **harnais** : il est identique dans tous les dépôts de maquettes et ne se modifie que dans le dépôt modèle `mockup-anything`.
> Tout ce qui est propre à une application (kit, persona, vocabulaire, liberté de design) vit dans `projet/` et prime sur les valeurs par défaut ci-dessous quand il les précise.

## 1. But

Des maquettes HTML fidèles au logiciel réel et de bonne qualité UX, qui servent à **décider** : comparer des directions, faire surgir des questions, valider avec le métier et le développement. Une maquette n'est pas une démonstration ni du code de production.

## 2. Ce qu'il y a dans le dépôt

| Chemin | Rôle | Qui écrit |
|---|---|---|
| `harnais/` | Règles, principes UX, modèles, outils, sélecteur de directions | Dépôt modèle seulement |
| `.claude/skills/` | Skills `maquette-init`, `maquette`, `maquette-sync` | Dépôt modèle seulement |
| `projet/contexte.md` | Application, persona, usages, ton, vocabulaire, kit, liberté de design | `maquette-init`, puis la PM |
| `projet/config.json` | Plateformes, formats, variantes, accessibilité, référence, liens | `maquette-init` |
| `projet/kit/` | Tokens et composants de l'application (source unique des styles) | `maquette-init`, `maquette-sync` |
| `projet/app/` | Copie de l'existant (écrans de référence) | `maquette-sync` seulement |
| `projet/conceptions/<slug>/` | Une conception : écrans modifiés, directions, README | `maquette` |
| `index.html` | Accueil généré (`npm run index`) | Outil |

## 3. Branches

- `main` : copie de l'existant, c'est-à-dire la vérité de l'application telle qu'elle est livrée. On n'y écrit **que** par le skill `maquette-sync` (et `maquette-init` au départ). Chaque synchronisation pose un tag `ref-AAAA-MM-JJ`.
- `itN` (`it1`, `it2`…) : une itération de conception. Elle part de `main`. Elle contient **un dossier par conception** dans `projet/conceptions/`. Elle n'est **jamais** fusionnée dans `main`.
- `demo/<destinataire>` : plus tard, pour montrer une sélection de conceptions à un tiers. Elle part d'une itération et ne garde que les conceptions montrées.
- Pas de branche par conception ni par variante.
- Nouvelle itération : après une synchronisation de `main`, créer `itN+1` depuis `main`, puis y **recopier uniquement les dossiers des conceptions non livrées**. Une conception livrée disparaît : l'application fait foi.
- Commits : `[<slug>] <ce qui change>` ; un commit par étape ; pousser à la fin de chaque étape. Jamais de `push --force` sur `main`.

## 4. Technique

- HTML, CSS et JavaScript **sans build, sans framework, sans dépendance externe** (pas de CDN). Les pages s'ouvrent par un simple serveur statique.
- Chaque écran est un fichier `.html` autonome. Chemins relatifs uniquement.
- En tête de chaque écran :
  ```html
  <link rel="stylesheet" href="<relatif>/projet/kit/…/tokens.css">
  <link rel="stylesheet" href="<relatif>/projet/kit/…/components.css">
  <script src="<relatif>/harnais/assets/variants.js" defer></script>
  ```
- Arborescence par plateforme : `…/desktop/…` et `…/mobile/…`. L'outil de vérification en déduit le format d'écran.
- **Styles : uniquement le kit.** Aucune couleur, police, ombre ou rayon en dur dans `projet/app/` et `projet/conceptions/` : on utilise les variables et classes de `projet/kit/`.
- **Composant manquant** dans une conception : il se crée dans `projet/conceptions/<slug>/extensions.css`, **avec les variables du kit uniquement**, chargé après le kit, et se signale 🟠. Il voyage avec le dossier de la conception ; il n'entre dans `projet/kit/` que par `maquette-sync`, une fois livré. Sur une itération, on ne modifie jamais `projet/kit/`.
- Une conception **copie** depuis `projet/app/` les écrans qu'elle touche (`node harnais/tools/copier-ecran.mjs <slug> <écran>`, qui recalcule les chemins), puis les modifie. Elle ne modifie jamais `projet/app/`. Deux conceptions qui touchent le même écran ne se gênent donc pas ; leur composition se fait au développement.
- Données **fictives et plausibles**, cohérentes d'un écran à l'autre. **Aucune donnée personnelle réelle**, aucune donnée copiée d'un environnement réel ou de recette. Pas de lorem ipsum : des libellés et valeurs métier.
- Le vocabulaire, le ton et la langue sont ceux de `projet/contexte.md`.

## 5. Directions (variantes)

- Nombre : selon `projet/config.json` → `variantes`. Par défaut : **1** si l'élément est extrêmement simple ; sinon **2** ; **3** en cas de vrai doute ; **4 ou 5** s'il y a beaucoup de doutes. Le réflexe est d'en proposer plusieurs.
- Chaque direction répond au même besoin par une **structure ou un parcours différent** (voir `harnais/ux/PRINCIPES.md` § 5). Deux nuances de couleur ne sont pas deux directions.
- Chaque direction porte un **nom de direction** (« Liste dense », « Document d'abord »), jamais « A / B ».
- Mécanique, dans le même fichier :
  ```html
  <section data-variant="liste-dense" data-variant-label="Liste dense">…</section>
  <section data-variant="document-dabord" data-variant-label="Document d'abord">…</section>
  ```
  Un élément commun à plusieurs directions : `data-variant="liste-dense document-dabord"`. Un élément sans `data-variant` est commun à toutes.
- Le sélecteur (`harnais/assets/variants.js`) affiche les directions, bascule par `?v=<nom>`, par clic ou par les touches `[` et `]` (`N` pour les notes). Il est masqué à l'impression et en capture (`?capture=1`).

## 6. Annotations 🟠

- Tout élément **non adossé** au document de conception ou à une décision (ajout de Claude, hypothèse, valeur inventée) porte `data-note="<raison>"`. En mode revue (bouton « Notes » du sélecteur), il est entouré et sa raison s'affiche.
- Ces éléments sont aussi listés dans le README de la conception. Rien d'« ajouté pour faire joli » sans annotation.

## 7. Méthode obligatoire

Toute production d'écran suit le protocole de `harnais/ux/PRINCIPES.md` § 1 : **brief → états → directions → code avec le kit → vérification → relecture des captures → correction**, jusqu'à zéro défaut. Puis rendu (§ 8).

## 8. Vérification

- `npm run check` (ou `npm run check -- projet/conceptions/<slug>`) : capture chaque écran × direction au format de sa plateforme, et signale :
  - erreurs de la console du navigateur et ressources introuvables ;
  - violations d'accessibilité axe-core au-dessus du seuil de `projet/config.json` (un défaut **de l'existant** que la maquette doit reproduire fidèlement peut être accepté dans `accessibilite.exceptions` : `{ "fichier", "regle", "raison" }` ; jamais pour une conception) ;
  - couleurs, polices, ombres en dur hors du kit ;
  - lorem ipsum ;
  - conception sans `README.md`.
- Les captures sont dans `.shots/` (non versionné). **Claude ouvre et relit chaque capture** avec la grille de `PRINCIPES.md` § 4 avant de déclarer un travail terminé. Un `check` vert ne suffit pas : il ne voit pas une hiérarchie ratée.

## 9. Rendu d'un travail

Toujours, en fin de travail :
1. URL de la branche (si l'exposition est configurée) ou chemin local ;
2. directions produites et l'axe qui les sépare ;
3. éléments 🟠 ajoutés, avec leur raison ;
4. questions à reporter dans le document de conception ;
5. résultat de `npm run check`.

## 10. Interdits

- Écrire dans `main` hors `maquette-sync` ; fusionner une itération dans `main`.
- Modifier `harnais/` ou `.claude/skills/` dans un dépôt produit (passer par le dépôt modèle).
- Écrire dans le dépôt de l'application de référence (lecture seule).
- Stocker un identifiant, un mot de passe ou un jeton dans le dépôt.
- Inventer une fonctionnalité, une règle métier ou un persona : ce qui n'a pas de source est marqué 🟠.
