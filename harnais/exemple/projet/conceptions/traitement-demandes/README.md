---
titre: Qualifier les demandes entrantes (exemple)
slug: traitement-demandes
iteration: it1
document_conception: (exemple fictif)
elements: E1, E2
statut: exploration
directions: 2
---

# Qualifier les demandes entrantes (exemple fictif)

## Brief
- Qui : gestionnaire (persona « Gestionnaire »).
- Où : bureau, double écran.
- Tâche : qualifier et affecter toutes les demandes reçues depuis la veille.
- Fréquence : 40 à 80 demandes par jour (fictif).
- Erreur la plus grave : affecter une demande au mauvais secteur sans s'en apercevoir.

## États couverts
- [x] nominal (volume réaliste)
- [ ] vide (« aucune demande à qualifier »)
- [ ] erreur

## Écrans
| Fichier | Copié depuis | Plateforme |
|---|---|---|
| `desktop/demandes/liste.html` | `app/desktop/demandes/liste.html` | desktop |

## Directions
| Nom (`data-variant`) | Axe | Hypothèse | Risque |
|---|---|---|---|
| `liste-groupee` | Traitement par lot | Plus rapide quand beaucoup de demandes se ressemblent | Erreur d'affectation en masse |
| `vue-partagee` | Traitement un par un | Moins d'erreurs : le détail est sous les yeux | Plus lent sur gros volume |

## Ajouts 🟠
| Élément | Raison |
|---|---|
| Bouton « M'affecter » | Raccourci non demandé, utile si le gestionnaire traite lui-même |

## Questions pour le document de conception
- Une demande peut-elle être qualifiée sans être affectée ?

## Décision
- Direction retenue :
- Par / date :
