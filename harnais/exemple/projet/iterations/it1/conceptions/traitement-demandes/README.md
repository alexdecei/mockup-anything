# Qualifier les demandes entrantes (exemple fictif)

> Exemple de démonstration du harnais : application, besoin et données inventés.

## Brief
- Qui : gestionnaire (persona « Gestionnaire », aisance forte).
- Où : bureau, double écran.
- Tâche : qualifier et affecter toutes les demandes reçues depuis la veille.
- Fréquence : 40 à 80 demandes par jour (fictif).
- Erreur la plus grave : affecter une demande au mauvais secteur sans s'en apercevoir.

## Emplacement
- Module › écran : Demandes › Liste des demandes (`structure.md`).
- Point d'entrée : menu latéral › Demandes.
- Source : document de conception fictif (« la qualification se fait depuis la liste »).

## États couverts
- [x] nominal (volume réaliste)
- [x] vide (« aucune demande à qualifier », fichier `liste--vide.html`)
- [ ] erreur

## Écrans
| Fichier | Copié depuis | Plateforme |
|---|---|---|
| `desktop/demandes/liste.html` | `app/desktop/demandes/liste.html` | desktop |
| `desktop/demandes/liste--vide.html` | même écran, état vide | desktop |

## Directions
| Code | Nom (`data-variant`) | Axe | Hypothèse | Risque |
|---|---|---|---|---|
| A1 | `liste-groupee` | Traitement par lot | Plus rapide quand beaucoup de demandes se ressemblent | Erreur d'affectation en masse |
| B1 | `vue-partagee` | Traitement un par un, liste visible | Moins d'erreurs : le détail est sous les yeux | Plus lent sur gros volume |
| C1 | `file-guidee` | Traitement un par un, file imposée | Aucune demande oubliée ; décisions dans l'ordre | Perte de la vue d'ensemble |

## Ajouts 🟠
| Élément | Raison |
|---|---|
| Compteur dans le menu | Savoir s'il reste du travail sans ouvrir la liste |
| Bouton « Nouvelle demande » conservé | À confirmer une fois la file en place |
| Bouton « M'affecter » (B1) | Raccourci non demandé, utile si le gestionnaire traite lui-même |
| Bouton « Passer » (C1) | Passer une demande sans la qualifier |

## Questions pour le document de conception
1. Une demande peut-elle être qualifiée sans être affectée ?
2. La création d'une demande reste-t-elle sur cet écran ?

## Décision
- Direction retenue : (en exploration)
- Par / date :
