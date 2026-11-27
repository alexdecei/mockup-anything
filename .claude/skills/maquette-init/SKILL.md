---
name: maquette-init
description: Initialise un dépôt de maquettes HTML créé depuis le modèle mockup-anything pour une application donnée (CZ4, CZ3, autre) — pose les questions de configuration (application, personas, ton, UI kit, liberté de design, application de référence, accessibilité, variantes), écrit projet/contexte.md, projet/config.json et projet/structure.md (arborescence de l'application), construit le kit, lance la première copie de l'existant, puis explique la prise en main et propose le skill de chat maquette-depot. À utiliser une fois par dépôt produit, ou pour reprendre une partie de la configuration (« reconfigure le kit », « ajoute un persona »).
---

# maquette-init — configurer un dépôt de maquettes

Lire d'abord `harnais/REGLES.md` et `harnais/ux/PRINCIPES.md` (déjà importés par `CLAUDE.md`), puis les modèles `harnais/modeles/contexte.md` et `harnais/modeles/config.json`.

## 0. Vérifier où l'on est

1. Nom du dépôt (`git remote get-url origin`). **Si c'est le dépôt modèle `mockup-anything`** : ne rien initialiser ici. Proposer de créer le dépôt produit depuis le modèle, puis d'y relancer ce skill :
   ```bash
   gh repo create <compte>/<code>-maquettes --private --template <compte>/mockup-anything --clone
   ```
   (ou bouton « Use this template » sur GitHub, dépôt **privé**). S'arrêter là.
2. Branche : `main` (la seule, et la seule exposée). Arbre propre (`git status`).
3. Si `projet/contexte.md` existe déjà : **mode reprise**. Demander quelle partie reconfigurer (groupes A à F ci-dessous) et ne traiter que celle-là.
4. `npm run setup` si `node_modules/` est absent (Playwright + axe ; si le téléchargement du navigateur échoue, le contrôle se rabat sur Chrome installé).

## 1. Recueillir la configuration

Règles :
- Poser les questions **par groupe** (un groupe par message, ou un formulaire de choix quand l'outil existe), avec la **réponse par défaut** proposée. Aller vite : l'utilisatrice peut répondre « défaut » ou coller un lien.
- Accepter des **documents ou liens** comme réponse (document de cadrage, Data, glossaire, SharePoint, skill, artifact) : les lire avec les outils disponibles et en extraire l'information, **en citant la source**.
- **Ne jamais inventer** un persona, une contrainte ou un terme. Ce qui manque reste 🟠 dans `contexte.md`.
- Ne jamais écrire d'identifiant, mot de passe ou jeton dans le dépôt.

### Groupe A — Application
| Question | Défaut |
|---|---|
| Nom de l'application et code court (sert au nom du dépôt et aux titres) | — |
| Plateformes à maquetter : desktop, mobile, les deux | desktop |
| Formats d'écran | desktop 1440×900 ; mobile 390×844 |
| Langue des interfaces | français |
| Sources fonctionnelles de référence (liens : cadrage, Data, specs, documentation produit) | — |

### Groupe B — Personas (un bloc par persona)
| Question | Défaut |
|---|---|
| Rôle et missions | — |
| Environnement d'usage : bureau / terrain / mixte ; appareil ; réseau ; contraintes (une main, extérieur, gants, interruptions) | — |
| Fréquence d'usage de l'application | — |
| **Aisance technologique** : faible / moyenne / forte | moyenne 🟠 |
| Tâches principales ; irritants actuels | — |
| Source de ces informations | — |

### Groupe C — Ton et vocabulaire
| Question | Défaut |
|---|---|
| Registre des libellés (ex. administratif sobre, direct) | sobre, phrases courtes, verbes d'action |
| Termes imposés → termes interdits | — |
| Glossaire de référence (lien ou fichier) | — |

### Groupe D — UI kit et liberté de design (par plateforme)
| Question | Choix |
|---|---|
| Source du kit | (1) skill Claude installé (nom) · (2) artifact Design System (lien) · (3) à extraire du dépôt de l'application · (4) fichiers fournis (CSS, export Figma, captures) · (5) aucun : kit minimal à construire depuis des captures |
| **Liberté de design** | **strict** (uniquement l'existant, même daté : cas d'une application ancienne) · **extensions** (kit + nouveaux composants dans le même langage, signalés) · **exploratoire** |
| Contraintes techniques qui limitent le réalisable (stack, bibliothèque de composants) | — |

### Groupe E — Application de référence
| Question | Défaut |
|---|---|
| Dépôt de l'application (URL git ou chemin local), stack, branche ou tag de référence | — |
| URL de recette (les identifiants de test ne sont **jamais** enregistrés : les fournir au moment de la session si besoin) | — |
| Écrans à copier en premier (périmètre de la première copie) | ceux des prochaines conceptions |
| Ce qu'il ne faut jamais copier | toute donnée réelle |

### Groupe F — Divers
| Question | Défaut |
|---|---|
| Accessibilité visée | WCAG 2.2 AA ; seuil axe : serious + critical |
| Règle de variantes | 1 si extrêmement simple ; 2 par défaut ; 3 si doute ; 4-5 si beaucoup de doutes |
| Dossier des documents de conception (pour les liens dans les README) | — |
| Données fictives : entités, volumes réalistes, référentiels plausibles (lieux, catégories, statuts) | à déduire des sources, 🟠 sinon |
| Exposition des maquettes (URL, qui y a accès) | à configurer plus tard |

## 2. Écrire la configuration

1. `projet/contexte.md` depuis `harnais/modeles/contexte.md` : chaque ligne renseignée porte sa source ; les manques restent 🟠.
2. `projet/config.json` depuis `harnais/modeles/config.json` (plateformes actives, formats, liberté, variantes, accessibilité, référence, liens). JSON valide.
3. Montrer un résumé en 10 lignes maximum et la liste des 🟠. Corriger si l'utilisatrice le demande.

## 3. Construire le kit (`projet/kit/<plateforme>/`)

Pour chaque plateforme active :
- `tokens.css` : **seul fichier aux valeurs brutes**. Variables CSS reprenant les **noms de la source** (commentaire d'en-tête : source, version, date). Couleurs (y compris états : survol, focus, erreur, succès, désactivé), typographie (familles, tailles, graisses, interlignes), espacements, rayons, ombres, tailles de cible tactile.
- `components.css` : classes des composants **avec les variables uniquement** (le contrôle refuse toute valeur brute hors `tokens.css`). Nommer les classes comme les composants de la source pour faciliter la correspondance avec le développement. Couvrir au minimum : gabarit (en-tête, navigation, contenu), boutons (primaire, secondaire, danger, désactivé), champs (texte, liste, case, radio, date, erreur), tableau, liste, étiquettes de statut, panneau / carte, onglets, modale, message (info, succès, erreur), barre d'outils, pagination ; mobile : barre d'application, barre d'onglets, liste tactile, bouton d'action, feuille du bas.
- `gallery.html` : chaque composant et ses états, avec `variants.js` chargé. C'est le **design system de fait** du dépôt.

Selon la source :
- **(1) skill** : lire `SKILL.md` et ses références (tokens, composants) ; transposer fidèlement, sans rien ajouter.
- **(2) artifact Design System** : lire ses fichiers de tokens et de composants avec les outils d'artifact ; transposer.
- **(3) dépôt** : suivre la partie « kit » du skill `maquette-sync` (lecture seule du dépôt).
- **(4) fichiers** : transposer ; marquer 🟠 toute valeur estimée depuis une capture.
- **(5) aucun** : kit minimal sobre, entièrement 🟠, à faire valider.

Vérifier : `npm run check -- projet/kit` (le kit est dispensé du contrôle des valeurs brutes, mais la galerie est capturée et contrôlée : console, accessibilité). Relire la capture de `gallery.html` et la comparer à la source. Le statut du kit (validé / de fait / à construire) est noté dans `contexte.md` § 4.

## 4. Première copie de l'existant (`projet/app/`)

- Dépôt de référence disponible → appliquer le skill `maquette-sync` (périmètre du groupe E).
- Sinon, URL de recette accessible → reproduire les écrans depuis le navigateur (captures + lecture du DOM), **signaler la copie comme approximative** dans `contexte.md` § 6, aucune donnée réelle.
- Sinon → `projet/app/` reste vide ; les premières conceptions partiront du kit. Le signaler.

## 4 bis. Structure de l'application (`projet/structure.md`)

Depuis `harnais/modeles/structure.md`, écrire l'arborescence de l'application : gabarit et navigation, **familles / modules / écrans / onglets**, type de chaque écran, point d'entrée, chemin dans `projet/app/` quand l'écran est copié. Section « Où vont les sujets transverses » : où se trouvent le **paramétrage**, l'**administration**, les habilitations, les listes et les fiches. Sources : menus et routes du dépôt de l'application, recette, documentation produit ; chaque ligne porte sa source, le reste est 🟠. C'est ce fichier qui permet au skill `maquette` de placer une conception au bon endroit (REGLES § 4.1).

## 5. Vérifier, indexer, commiter

```bash
npm run check          # zéro défaut ; relire les captures (grille PRINCIPES § 4)
npm run index
git add -A
git commit -m "Initialisation <application> (maquette-init)"
git tag ref-$(date +%Y-%m-%d)
git push -u origin main --tags
```

## 6. Rendre et expliquer la prise en main

- Résumé de la configuration (application, personas, kit et son statut, liberté, référence, structure).
- Liste des 🟠 à compléter, et par qui.
- **Comment s'en servir** (en 8 lignes au plus, et lien vers la page « Prise en main » du hub, `prise-en-main.html`, générée par `npm run index`) :
  - trois niveaux : existant (`projet/app/`), maquette globale d'itération (`projet/iterations/itN/app/`), conception (`projet/iterations/itN/conceptions/<slug>/`) ;
  - codes de direction A1, B1… ; reprise de A = A2 ; `?v=A1` dans l'URL ;
  - barre du bas : directions, Notes 🟠 (touche N), « Lire la conception » (touche L), liens hub et maquette globale ;
  - cycle : conception → choix (« on garde B1 ») → intégration dans la maquette globale → synchro après livraison → itération suivante ;
  - commandes : « maquette la conception … », « synchronise avec le front », « mets à jour le harnais » (`maquette-maj`).
- **Proposer le skill de chat** `maquette-depot` (skill de compte claude.ai, à jour pour la v2) pour ouvrir ce dépôt depuis une conversation, avec la ligne à ajouter à son tableau « Dépôts » (elle figure aussi dans la page Prise en main) :
  ```
  | <Application> | `<compte>/<dépôt>` (privé) | <URL d'exposition> |
  ```
  plus 1 ou 2 « particularités à connaître » (liberté de design, nature de l'existant).
- Exposition : si l'URL s'ouvre sans authentification, **rappeler d'activer Cloudflare Access** (ou l'équivalent) avant tout partage.
- Prochaines étapes : maquetter une première conception (`maquette`).
