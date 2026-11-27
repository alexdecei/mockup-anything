# Dépôt de maquettes HTML (harnais mockup-anything)

Ce dépôt produit des maquettes HTML d'une application, selon un harnais commun à tous les logiciels.

@harnais/REGLES.md
@harnais/ux/PRINCIPES.md
@projet/contexte.md
@projet/structure.md

## Avant toute action

- Si `projet/contexte.md` ou `projet/config.json` n'existe pas, le dépôt n'est **pas initialisé** : proposer le skill `maquette-init` avant toute maquette.
- Si ce dépôt est le **dépôt modèle** (`mockup-anything`), ne rien maquetter ici : on y fait évoluer le harnais seulement (tester avec `npm run exemple`, tenir `CHANGELOG.md` et `harnais/VERSION`). Les maquettes vivent dans un dépôt produit créé depuis le modèle.
- Tout se fait sur **`main`**, la seule branche exposée. Trois niveaux en dossiers : existant `projet/app/`, maquette globale `projet/iterations/<itN>/app/`, conceptions `projet/iterations/<itN>/conceptions/<slug>/`.
- S'il reste un dossier `projet/conceptions/` (harnais v1) : proposer `maquette-maj` avant tout maquettage.

## Skills

| Skill | Quand |
|---|---|
| `maquette-init` | Une fois, dans un nouveau dépôt produit : contexte, structure, kit, référence, première copie de l'existant, prise en main |
| `maquette` | Maquetter une conception (placement dans la structure, directions A1/B1…, vérification, rendu) ; reprendre une direction ; retenir et intégrer dans la maquette globale ; ouvrir une itération |
| `maquette-sync` | Après une livraison : remettre l'existant, le kit et la structure en phase avec l'application |
| `maquette-maj` | Mettre à jour le harnais depuis `mockup-anything`, sans régression (migrations comprises) |

## Commandes

- `npm run setup` : dépendances et navigateur de vérification (une fois).
- `npm run check [-- <chemin>]` : vérification + captures dans `.shots/` (relire les captures).
- `npm run index` : régénère le hub (`index.html`, `prise-en-main.html`, `404.html`).
- `npm run serve` : serveur local sur http://127.0.0.1:4173/.
- `npm run maj` : mise à jour du harnais (skill `maquette-maj`).
- Outils : `harnais/tools/conception.mjs` (nouvelle, maj, retenir, integrer), `copier-ecran.mjs`, `nouvelle-iteration.mjs`.
