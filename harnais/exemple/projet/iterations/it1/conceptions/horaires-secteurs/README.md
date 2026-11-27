# Horaires d'intervention par secteur (exemple fictif)

> Exemple de démonstration du harnais : une conception de **paramétrage**, placée dans le module Paramétrage (et non « à la volée »).

## Brief
- Qui : responsable du service (fictif), paramétrage occasionnel.
- Où : bureau.
- Tâche : déclarer les jours et heures où chaque secteur intervient.
- Fréquence : quelques fois par an.
- Erreur la plus grave : un secteur sans horaires, dont les demandes ne sont jamais planifiées.

## Emplacement
- Module › écran : Paramétrage › Secteurs (`structure.md`, ligne « Paramétrage › Secteurs »).
- Point d'entrée : menu latéral › Paramétrage › onglet Secteurs (A1) ; nouvel onglet « Horaires » (B1).
- Source : `structure.md` § 3, « Paramétrage : module Paramétrage, un onglet par référentiel ».

## États couverts
- [x] nominal
- [ ] erreur de saisie (fin avant début)

## Directions
| Code | Nom (`data-variant`) | Axe | Hypothèse | Risque |
|---|---|---|---|---|
| A1 | `colonne-liste` | Structure : liste + panneau | Rien de nouveau à apprendre | Horaires par jour peu lisibles |
| B1 | `onglet-dedie` | Structure : grille de la semaine | Vue d'ensemble immédiate, horaires différents par jour | Un onglet de plus |

## Ajouts 🟠
| Élément | Raison |
|---|---|
| Bouton « Enregistrer la grille » (B1) | Mode d'enregistrement non précisé |

## Décision
- Direction retenue : **B1 · Onglet « Horaires » dédié**
- Par / date : exemple fictif, 27/11/2026
