# Règles du harnais de maquettage

> Ce fichier fait partie du **harnais** (mockup-anything v2) : il est identique dans tous les dépôts de maquettes et ne se modifie que dans le dépôt modèle `mockup-anything`, puis se propage par le skill `maquette-maj`.
> Tout ce qui est propre à une application (kit, persona, vocabulaire, liberté de design, structure) vit dans `projet/` et prime sur les valeurs par défaut ci-dessous quand il les précise.

## 1. But

Des maquettes HTML fidèles au logiciel réel et de bonne qualité UX, qui servent à **décider** : comparer des directions, faire surgir des questions, valider avec le métier et le développement. Une maquette n'est pas une démonstration ni du code de production.

## 2. Ce qu'il y a dans le dépôt

Tout vit sur **une seule branche, `main`**, la seule exposée. Trois niveaux, en dossiers :

| Chemin | Rôle | Qui écrit |
|---|---|---|
| `harnais/` | Règles, principes UX, modèles, outils, barre mockup-anything, migrations, `VERSION` | Dépôt modèle seulement (propagé par `maquette-maj`) |
| `.claude/skills/` | Skills `maquette-init`, `maquette`, `maquette-sync`, `maquette-maj` | Dépôt modèle seulement |
| `projet/contexte.md` | Application, persona, usages, ton, vocabulaire, kit, liberté de design | `maquette-init`, puis la PM |
| `projet/config.json` | Plateformes, formats, variantes, accessibilité, référence, liens, exposition | `maquette-init` |
| `projet/structure.md` | Arborescence de l'application : familles, modules, écrans, onglets, points d'entrée, place du paramétrage et de l'administration | `maquette-init`, `maquette-sync` |
| `projet/kit/` | Tokens et composants de l'application (source unique des styles) | `maquette-init`, `maquette-sync` |
| `projet/app/` | **(a) Existant** : copie de l'application livrée | `maquette-sync` seulement |
| `projet/iterations/<itN>/iteration.json` | Titre, statut (`en cours` / `close`), date, conceptions | `maquette` (outils) |
| `projet/iterations/<itN>/app/` | **(b) Maquette globale** : copie de l'existant + directions retenues intégrées à leur emplacement | `maquette` (outils `nouvelle-iteration.mjs`, `conception.mjs integrer`) |
| `projet/iterations/<itN>/conceptions/<slug>/` | **(c) Conception** : `conception.json`, `README.md`, écrans, directions, `extensions.css` | `maquette` |
| `index.html`, `prise-en-main.html`, `404.html` | Hub généré (`npm run index`) | Outil |

## 3. Niveaux, itérations, publication

- **Une seule branche, `main`** : c'est la seule publiée. Pas de branche d'itération, ni par conception, ni par variante. (Les démonstrations à une collectivité sont hors périmètre v2, à trancher plus tard.)
- **(a) Existant** (`projet/app/`) : la vérité de l'application livrée. On n'y écrit **que** par `maquette-sync` (et `maquette-init` au départ). Chaque synchronisation pose un tag `ref-AAAA-MM-JJ`.
- **(c) Conception** : un dossier par conception dans l'itération en cours. Elle se **place dans la structure** de l'application (§ 4.1), copie l'écran de son module et le modifie ; ses directions vivent dans la même page.
- **(b) Maquette globale** : se construit **à partir** des conceptions. Quand une direction est retenue, elle est intégrée dans `iterations/<itN>/app/` au chemin de l'écran qu'elle modifie (`node harnais/tools/conception.mjs integrer <slug>`). Deux conceptions sur le même écran : l'outil refuse d'écraser, on compose les deux à la main dans la maquette globale.
- **Statuts d'une conception** : `exploration` → `retenue` (direction choisie) → `integree` (dans la maquette globale) → `livree` (constatée par `maquette-sync`).
- **Clôture et itération suivante** : après une synchronisation de l'existant, `node harnais/tools/nouvelle-iteration.mjs it<N+1> --depuis it<N> <slugs non livrés>` clôt `it<N>` (`statut: close`, gardée pour mémoire) et recopie les conceptions non livrées ; la nouvelle maquette globale repart du nouvel existant.
- Une publication ne touche que l'itération en cours, `projet/structure.md` si on le complète, et le hub. Jamais `projet/app/`, `projet/kit/`, ni une itération close (hors `maquette-sync`).
- Commits : `[<slug>] <ce qui change>` ; un commit par étape ; `git push origin main` à la fin de chaque étape. Jamais de `push --force`.

## 4. Technique

- HTML, CSS et JavaScript **sans build, sans framework, sans dépendance externe** (pas de CDN). Les pages s'ouvrent par un simple serveur statique.
- Chaque écran est un fichier `.html` autonome. Chemins relatifs uniquement (les outils les recalculent quand un écran change de dossier).
- En tête de chaque écran :
  ```html
  <link rel="stylesheet" href="<relatif>/projet/kit/…/tokens.css">
  <link rel="stylesheet" href="<relatif>/projet/kit/…/components.css">
  <script src="<relatif>/harnais/assets/variants.js" defer></script>
  ```
- Arborescence par plateforme : `…/desktop/…` et `…/mobile/…`. L'outil de vérification en déduit le format d'écran.
- **Styles : uniquement le kit.** Aucune couleur, police, ombre ou rayon en dur dans `projet/app/` et `projet/iterations/` : on utilise les variables et classes de `projet/kit/`.
- **Composant manquant** dans une conception : il se crée dans `…/conceptions/<slug>/extensions.css`, **avec les variables du kit uniquement**, chargé après le kit, et se signale 🟠. Il n'entre dans `projet/kit/` que par `maquette-sync`, une fois livré.
- La direction artistique de **mockup-anything** (cyan + vert : hub, barre, notes, pages d'erreur) ne s'applique **jamais** aux maquettes.
- Données **fictives et plausibles**, cohérentes d'un écran à l'autre. **Aucune donnée personnelle réelle**, aucune donnée copiée d'un environnement réel ou de recette. Pas de lorem ipsum : des libellés et valeurs métier.
- Le vocabulaire, le ton et la langue sont ceux de `projet/contexte.md`.

### 4.1 Placer une conception (obligatoire, avant tout écran)

1. Lire `projet/structure.md` et déterminer **l'emplacement** : module, écran (ou onglet), point d'entrée (menu, onglet, bouton). Un sujet de paramétrage va dans le module de paramétrage, un sujet d'administration dans l'administration, etc. (§ 3 de `structure.md`).
2. L'écrire dans `conception.json` → `emplacement` (`module`, `ecran`, `entree`, `fichier_app` = écran de `projet/app/` concerné) et dans le README (§ Emplacement, avec sa source).
3. Copier **l'écran de ce module** (`node harnais/tools/copier-ecran.mjs <slug> projet/app/<…>.html`), jamais un écran pris ailleurs « pour aller vite ».
4. **Si l'emplacement n'est pas évident, ou si le module n'existe pas dans `structure.md` : poser la question à la PM avec 2 ou 3 options** (module, écran, point d'entrée, avantage de chacune), avant de construire. Jamais de conception « à la volée » hors structure. Si deux emplacements sont réellement en débat, ils peuvent devenir deux directions : l'emplacement noté reste le module de rattachement, la question va dans le README.
5. Le contrôle signale toute conception sans emplacement.

## 5. Directions (variantes)

- Nombre : selon `projet/config.json` → `variantes`. Par défaut : **1** si l'élément est extrêmement simple ; sinon **2** ; **3** en cas de vrai doute ; **4 ou 5** s'il y a beaucoup de doutes. Le réflexe est d'en proposer plusieurs.
- Chaque direction répond au même besoin par une **structure ou un parcours différent** (voir `harnais/ux/PRINCIPES.md` § 5). Deux nuances de couleur ne sont pas deux directions.
- Chaque direction porte un **code** et un **nom** :
  - **code** : lettre = direction (A, B, C…), chiffre = révision de cette direction. Première version : `A1`, `B1`, `C1`. Quand la PM demande une reprise de A, on **ajoute** `A2` ; A1 reste dans la page, affichée comme révision antérieure ;
  - **nom** : parlant (« Liste dense », « Document d'abord »), jamais « A / B » seul.
- Mécanique, dans le même fichier :
  ```html
  <section data-variant="liste-dense" data-variant-code="A1" data-variant-label="Liste dense">…</section>
  <section data-variant="document-dabord" data-variant-code="B1" data-variant-label="Document d'abord">…</section>
  ```
  Un élément commun à plusieurs directions : `data-variant="liste-dense document-dabord"`. Un élément sans `data-variant` est commun à toutes. Les directions sont aussi déclarées dans `conception.json` → `directions` (`node harnais/tools/conception.mjs maj <slug>` les relit dans les écrans).
- La barre mockup-anything (`harnais/assets/variants.js`), centrée en bas, affiche « A1 · Liste dense », bascule par clic, par `?v=<code ou nom>` ou par les touches `[` et `]` (`N` : notes ; `L` : lire la conception). Elle porte aussi le parcours de la conception (§ 5.1), « Lire la conception » et le lien vers le hub ; la maquette globale s'ouvre depuis le hub. Elle est masquée à l'impression et en capture (`?capture=1`). Dans la maquette globale, la direction retenue est imposée (`<meta name="maquette-direction">`).

### 5.1 Parcours : un sens de lecture, un flow cliquable

- Les écrans d'une conception forment un **parcours** : `conception.json` → `ecrans`, **dans l'ordre de lecture** (l'ordre dans lequel la PM et le métier doivent les découvrir). La barre les numérote (« 2/6 · Résultats d'une plaque ») et donne précédent / suivant et la liste complète.
- **Une étape = un écran.** Les directions (A1, B1…) ne sont **jamais** des étapes : deux entrées qui ne diffèrent que par la direction font croire à un écran de plus. Un état ne devient une étape que s'il change tout l'écran (`…--vide.html`) ; sinon il reste un bloc dans l'écran.
- Chaque étape a un **titre qui dit ce qu'elle montre** (« Résultats d'une plaque », « Aucun résultat », « Journal — accès refusé »), jamais le `<title>` générique répété : le contrôle refuse deux titres identiques.
- Écrans propres à un **profil** (droits) : champ `profil` (« Agent habilité », « Responsable », « Agent non habilité ») ; la liste les regroupe sous ce profil, dans la même numérotation.
- **Le flow est cliquable** : dans les écrans, l'action qui mène à l'étape suivante est un vrai lien vers elle (bouton « Rechercher » → résultats, « Modifier » → édition, lien de menu → écran). Pas d'écran isolé qu'on ne peut atteindre que par la barre, sauf un profil différent (droits) : il se rejoint par la barre.

## 6. Annotations 🟠

- Tout élément **non adossé** au document de conception ou à une décision (ajout de Claude, hypothèse, valeur inventée) porte `data-note="<raison>"`. En mode revue (bouton « Notes » ou touche N), il est entouré et sa raison s'affiche dans une étiquette qui reste **toujours dans l'écran**.
- Ces éléments sont aussi listés dans le README de la conception. Rien d'« ajouté pour faire joli » sans annotation.

## 7. Méthode obligatoire

Toute production d'écran suit le protocole de `harnais/ux/PRINCIPES.md` § 1 : **brief → emplacement → états → directions → code avec le kit → vérification → relecture des captures → correction**, jusqu'à zéro défaut. Puis rendu (§ 9).

## 8. Vérification

- `npm run check` (existant, itérations en cours, hub) ou `npm run check -- projet/iterations/<itN>/conceptions/<slug>` : capture chaque écran × direction au format de sa plateforme (et, s'il y a des notes, l'écran avec ses étiquettes), et signale :
  - erreurs de la console du navigateur et ressources introuvables ;
  - violations d'accessibilité axe-core au-dessus du seuil de `projet/config.json` (un défaut **de l'existant** que la maquette doit reproduire fidèlement peut être accepté dans `accessibilite.exceptions` : `{ "fichier", "regle", "raison" }` ; il vaut aussi pour sa copie dans les maquettes globales ; jamais pour une conception) ;
  - couleurs, polices, ombres en dur hors du kit ;
  - lorem ipsum ;
  - structure : `structure.md`, `iteration.json`, `conception.json` (titre, **emplacement**, directions et codes cohérents avec les écrans), `README.md` ;
  - étiquettes de notes 🟠 hors de l'écran ;
  - accessibilité du hub et de la barre mockup-anything (AA).
- Les captures sont dans `.shots/` (non versionné). **Claude ouvre et relit chaque capture** avec la grille de `PRINCIPES.md` § 4 avant de déclarer un travail terminé. Un `check` vert ne suffit pas : il ne voit pas une hiérarchie ratée.

## 9. Rendu d'un travail

Toujours, en fin de travail :
1. URL exposée de l'écran (`<exposition>` + chemin, `?v=<code>`) ou chemin local ;
2. emplacement (module › écran, point d'entrée) ;
3. directions produites (code, nom) et l'axe qui les sépare ;
4. éléments 🟠 ajoutés, avec leur raison ;
5. questions à reporter dans le document de conception ;
6. résultat de `npm run check`.

## 10. Interdits

- Écrire dans `projet/app/` hors `maquette-sync` ; modifier une itération close.
- Placer une conception hors de `projet/structure.md` sans l'accord de la PM.
- Modifier `harnais/` ou `.claude/skills/` dans un dépôt produit (passer par le dépôt modèle, puis `maquette-maj`).
- Écrire dans le dépôt de l'application de référence (lecture seule).
- Stocker un identifiant, un mot de passe ou un jeton dans le dépôt.
- Inventer une fonctionnalité, une règle métier ou un persona : ce qui n'a pas de source est marqué 🟠.
