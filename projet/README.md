# projet/

Partie **propre à l'application** du dépôt (harnais mockup-anything v2). Vide dans le dépôt modèle ; remplie par le skill `maquette-init`. Tout vit sur `main`, la seule branche exposée.

| Chemin | Contenu | Qui écrit |
|---|---|---|
| `contexte.md` | Application, personas, ton, vocabulaire, kit, liberté de design, référence | `maquette-init`, puis la PM |
| `config.json` | Plateformes, formats, variantes, accessibilité, référence, liens, exposition | `maquette-init` |
| `structure.md` | Arborescence de l'application (familles, modules, écrans, points d'entrée) : où placer une conception | `maquette-init`, `maquette-sync` |
| `kit/<plateforme>/` | `tokens.css`, `components.css`, `gallery.html` : source unique des styles | `maquette-init`, `maquette-sync` |
| `app/<plateforme>/…` | **(a) Existant** : copie de l'application livrée | `maquette-sync` seulement |
| `iterations/<itN>/iteration.json` | Titre, statut (en cours / close), date, conceptions | `maquette` |
| `iterations/<itN>/app/…` | **(b) Maquette globale** : l'existant + les directions retenues intégrées | outils `conception.mjs integrer`, `nouvelle-iteration.mjs` |
| `iterations/<itN>/conceptions/<slug>/` | **(c) Conception** : `conception.json`, `README.md`, écrans et directions | `maquette` |

Exemple complet et fictif : `harnais/exemple/projet/`.
