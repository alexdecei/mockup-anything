# Structure de l'application — Exemple (fictif)

> Exemple de démonstration du harnais. Source : écrans de `projet/app/` (inventés).

## 1. Navigation

- Gabarit : menu latéral fixe (Demandes, Affectations, Paramétrage) ; contenu à droite. (app)
- Points d'entrée vers un module : menu latéral uniquement. (app)

## 2. Arborescence

| Famille | Module | Écran / onglet | Type | Point d'entrée | Chemin dans `projet/app/` |
|---|---|---|---|---|---|
| Traitement | Demandes | Liste des demandes | liste | menu latéral › Demandes | `desktop/demandes/liste.html` |
| Traitement | Affectations | Tableau des affectations | liste | menu latéral › Affectations | 🟠 non copié |
| Paramétrage | Paramétrage | Secteurs | paramétrage (liste) | menu latéral › Paramétrage › onglet Secteurs | `desktop/parametrage/secteurs.html` |
| Paramétrage | Paramétrage | Équipes | paramétrage (liste) | menu latéral › Paramétrage › onglet Équipes | 🟠 non copié |
| Paramétrage | Paramétrage | Catégories de demande | paramétrage (liste) | menu latéral › Paramétrage › onglet Catégories | 🟠 non copié |

## 3. Où vont les sujets transverses

| Sujet | Emplacement |
|---|---|
| Paramétrage (par le service) | module Paramétrage, un onglet par référentiel |
| Administration | 🟠 non relevé |
| Habilitations, droits | 🟠 non relevé |
| Listes, recherches | une liste par module, filtres en barre d'outils |
| Fiches, détails | 🟠 non relevé |

## 4. Questions ouvertes

- Aucune (exemple).
