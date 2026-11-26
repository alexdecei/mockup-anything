# Dépôt de maquettes HTML (harnais)

Ce dépôt produit des maquettes HTML d'une application, selon un harnais commun à tous les logiciels.

@harnais/REGLES.md
@harnais/ux/PRINCIPES.md
@projet/contexte.md

## Avant toute action

- Si `projet/contexte.md` ou `projet/config.json` n'existe pas, le dépôt n'est **pas initialisé** : proposer le skill `maquette-init` avant toute maquette.
- Si ce dépôt est le **dépôt modèle** (`mockup-anything`), ne rien maquetter ici : on y fait évoluer le harnais seulement. Les maquettes vivent dans un dépôt produit créé depuis le modèle.
- Vérifier la branche courante (`git branch --show-current`) : `main` = existant (écriture par `maquette-sync` seulement) ; `itN` = conceptions.

## Skills

| Skill | Quand |
|---|---|
| `maquette-init` | Une fois, dans un nouveau dépôt produit : contexte, kit, référence, première copie de l'existant |
| `maquette` | Maquetter une conception dans l'itération (directions, vérification, rendu) ; ouvrir une itération |
| `maquette-sync` | Après une livraison : remettre `main` sur l'existant à partir du dépôt de l'application |

## Commandes

- `npm run setup` : dépendances et navigateur de vérification (une fois).
- `npm run check [-- <chemin>]` : vérification + captures dans `.shots/` (relire les captures).
- `npm run index` : régénère `index.html`.
- `npm run serve` : serveur local sur http://127.0.0.1:4173/.
