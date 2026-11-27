# Journal des versions — mockup-anything

Chaque version du harnais est décrite ici. Le skill `maquette-maj` lit ce fichier et applique les migrations de `harnais/migrations/<version>.mjs`.

## 2.1.0 — 2026-11-27

Retours de la PM du 27/11/2026. **Migration** `2.1.0` (aucun fichier modifié ; parcours à compléter).

- **Style sobre, mode clair uniquement** : barre blanche, accents cyan discrets, plus de fond sombre ni de couleurs vives ; le hub n'a plus de thème sombre.
- **Barre** : lien « Maquette globale » retiré (elle s'ouvre depuis le hub) ; « Lire la conception » devient un bouton ordinaire.
- **Parcours** : `conception.json` → `ecrans` est l'ordre de lecture de la conception (titre distinct par étape, `profil` optionnel). La barre numérote les écrans (« 2/6 · étape »), avec précédent / suivant et la liste groupée par profil. Une direction n'est jamais une étape.
- **Contrôle** : écran absent du parcours, titres d'étape identiques, entrée qui pointe vers une direction (`?v=`) ou en double → défaut `parcours`.
- `conception.mjs maj` conserve l'ordre, les titres et les profils du parcours (les nouveaux écrans s'ajoutent à la fin).
- Règles (§ 5.1) et skill `maquette` : sens de lecture, flow cliquable entre écrans.

## 2.0.2 — 2026-11-27

- `maj.mjs` : ne compare plus les captures du hub (habillage du harnais, régénéré à chaque mise à jour) ; la clé de comparaison inclut la plateforme (desktop / mobile). Corrige un faux « écart » qui bloquait la mise à jour.
- `maj.mjs` se met à jour lui-même : si le modèle en a une autre version, c'est elle qui est exécutée.

## 2.0.1 — 2026-11-27

- Correctif : un libellé ou un code de direction contenant l'autre guillemet (ex. `data-variant-label="Question d'abord"`) n'était pas lu par les outils (hub, `conception.json`, contrôle) ; le nom technique s'affichait à la place. Après mise à jour : `node harnais/tools/conception.mjs maj <slug>` rafraîchit les libellés d'une conception.

## 2.0.0 — 2026-11-27

Le harnais devient un mini-outil. **Migration de structure** (`harnais/migrations/2.0.0.mjs`).

### Structure
- **Une seule branche, `main`** (la seule exposée). Fin des branches `itN`.
- Trois niveaux en dossiers : **existant** `projet/app/`, **maquette globale** `projet/iterations/<itN>/app/`, **conception** `projet/iterations/<itN>/conceptions/<slug>/`.
- `iteration.json` (titre, statut en cours / close, date, conceptions) ; `conception.json` (titre, **emplacement**, statut exploration / retenue / intégrée / livrée, directions, direction retenue, écrans). Le README de conception n'a plus de front matter.
- Nouveau `projet/structure.md` : arborescence de l'application (familles, modules, écrans, points d'entrée, place du paramétrage et de l'administration), écrit par `maquette-init`, tenu par `maquette-sync`.
- **Placement obligatoire** d'une conception dans la structure ; question à la PM (2 ou 3 options) quand l'emplacement n'est pas évident. Le contrôle signale une conception sans emplacement.

### Directions
- **Codes** : lettre = direction, chiffre = révision (`A1`, `B1`, `C1` ; reprise de A → `A2`, A1 reste consultable). `data-variant-code`, repli A, B, C… ; `?v=A1` accepté en plus du nom.
- Intégration de la direction retenue dans la maquette globale (`conception.mjs integrer`), direction imposée par `<meta name="maquette-direction">`.

### Interface (direction artistique mockup-anything : cyan + vert, « friendly » ; jamais appliquée aux maquettes)
- **Hub** : blocs Existant · Itérations (carte par itération, la plus récente ouverte, lien « maquette globale », une ligne et un seul lien par conception avec badges : codes de direction, statut, emplacement, nombre de 🟠) · Kit ; README rendu en HTML dans un panneau dépliable ; filtre texte et « avec notes 🟠 » ; page **Prise en main** ; `404.html`.
- **Barre** centrée en bas, réductible, lisible sur fond clair ou sombre : « A1 · Liste dense », Notes 🟠, **Lire la conception** (README rendu dans la page, touche L), menu des écrans de la conception, liens hub et maquette globale.
- **Notes 🟠** : étiquettes toujours dans l'écran (bords gauche, droit, haut), repositionnées au défilement et au redimensionnement, empilées si elles se chevauchent.

### Outils
- Nouveaux : `conception.mjs` (nouvelle, maj, retenir, integrer), `nouvelle-iteration.mjs` (dossier, clôture, reprises), `maj.mjs` (mise à jour sans régression), `harnais/lib/` (chemins, projet, opérations), `harnais/assets/markdown.js` (rendu minimal sans dépendance), `harnais/assets/outil.css`.
- `check.mjs` : périmètre existant + itérations en cours + hub ; contrôles de structure, d'emplacement, de cohérence des codes de direction, de notes hors écran, d'accessibilité du hub et de la barre ; les écarts acceptés de l'existant valent pour sa copie dans les maquettes globales.
- `copier-ecran.mjs` : copie vers l'itération en cours.
- Supprimés : `mettre-a-jour-harnais.sh` (→ skill `maquette-maj`), `nouvelle-iteration.sh` (→ `nouvelle-iteration.mjs`).

### Skills
- Nouveau `maquette-maj`. `maquette` : placement, codes, reprise (A2), retenir et intégrer, itération suivante. `maquette-init` : `structure.md`, prise en main, proposition du skill de chat `maquette-depot`. `maquette-sync` : structure, statut livrée, plus de branche.

### Hors périmètre
- Démonstrations par collectivité (`demo/<collectivité>`) : à trancher plus tard.

## 1.0.0 — 2026-11-26

Première version : règles, principes UX, sélecteur de directions, vérification (axe-core, captures), skills `maquette-init`, `maquette`, `maquette-sync`, modèle `main` + branches `itN`.
