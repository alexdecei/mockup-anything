# mockup-anything

Harnais de **maquettage HTML piloté par Claude Code**, commun à toutes les applications. Version : voir `harnais/VERSION` et `CHANGELOG.md`.

Une maquette est ici du HTML statique, fidèle au logiciel réel et à son UI kit. On l'utilise pour **décider** : comparer plusieurs directions dans la même page, faire surgir les questions, valider avec le métier et le développement.

Le harnais apporte :
- une **vision UX** explicite (protocole, grille de revue, anti-motifs) : `harnais/ux/PRINCIPES.md` ;
- des **règles** de dépôt, de niveaux et de style : `harnais/REGLES.md` ;
- un **hub** (accueil généré) qui sépare l'existant, les itérations et le kit, avec une page « Prise en main » ;
- une **barre** sobre en bas de chaque maquette : parcours numéroté de la conception (‹ 2/6 · étape ›), directions codées A1 · B1 · C1, notes 🟠 qui restent dans l'écran, lecture de la conception, lien vers le hub : `harnais/assets/variants.js` ;
- une **vérification automatique** (valeurs en dur hors kit, console, ressources, accessibilité axe-core, emplacement des conceptions, notes hors écran, captures à relire) : `npm run check` ;
- quatre **skills** Claude Code : `maquette-init`, `maquette`, `maquette-sync`, `maquette-maj` ;
- une **mise à jour sans régression** des dépôts produits depuis ce modèle (`maquette-maj`, migrations scriptées).

> Ce dépôt est le **modèle** (public : aucune donnée d'éditeur ni de client dedans). On n'y maquette rien : chaque application a son dépôt privé créé depuis ce modèle. L'exemple `harnais/exemple/` est entièrement fictif.

---

## Trois niveaux, une seule branche

Tout vit sur `main`, la seule branche exposée :

```
projet/
  contexte.md · config.json · structure.md
  kit/<plateforme>/…                       styles (source unique)
  app/<plateforme>/…                       (a) EXISTANT : l'application livrée
  iterations/<itN>/
    iteration.json                         titre, statut (en cours / close), date, conceptions
    app/<plateforme>/…                     (b) MAQUETTE GLOBALE : l'existant + les directions retenues intégrées
    conceptions/<slug>/
      conception.json                      titre, emplacement (module, écran), statut, directions, direction retenue
      README.md                            brief, états, directions, 🟠, questions (lu dans le hub et la page)
      <plateforme>/…                       (c) CONCEPTION : écrans, directions dans le même fichier
```

Cycle : **conception** (placée dans `structure.md`, plusieurs directions) → **choix** (« on garde B1 ») → **intégration** dans la maquette globale → **synchro** de l'existant après livraison → itération suivante (les conceptions non livrées sont reprises).

## Démarrer une application

```bash
# 1. Créer le dépôt produit depuis le modèle (privé)
gh repo create <compte>/mockup-<code> --private --template <compte>/mockup-anything --clone
cd mockup-<code>

# 2. Installer (une fois) : Playwright + axe. Si le navigateur ne se télécharge pas, Chrome installé est utilisé.
npm run setup

# 3. Configurer avec Claude Code
claude
> /maquette-init
```

`maquette-init` pose les questions par groupes, écrit `projet/contexte.md`, `projet/config.json` et `projet/structure.md`, construit le kit, copie l'existant, puis explique la prise en main et propose le skill de chat `maquette-depot`.

## Au quotidien

| Je veux… | Je dis à Claude Code |
|---|---|
| Maquetter une conception | « maquette la conception <lien ou fichier> » → `maquette` (il situe d'abord la conception dans la structure, et demande si ce n'est pas évident) |
| Plus de directions | « propose 3 directions pour <écran> » |
| Reprendre une direction | « reprends A » → A2 à côté de A1 |
| Retenir et intégrer | « on garde B1 pour <conception> » → maquette globale de l'itération |
| Mettre l'existant à jour après une livraison | « synchronise avec le front » → `maquette-sync` |
| Ouvrir l'itération suivante | « ouvre l'itération suivante » |
| Mettre le harnais à jour | « mets à jour le harnais » → `maquette-maj` |

Dans une maquette : **`[` / `]`** changent de direction, **`N`** affiche les notes 🟠, **`L`** lit la conception ; `?v=A1` dans l'URL ouvre une direction précise.

## Commandes

| Commande | Effet |
|---|---|
| `npm run setup` | Dépendances + navigateur de vérification |
| `npm run check [-- <chemin>]` | Vérifie et capture ; rapport dans `.shots/rapport.md` ; code 1 s'il y a des défauts |
| `npm run index` | Régénère le hub |
| `npm run serve` | Serveur local http://127.0.0.1:4173/ |
| `npm run exemple` | Hub + vérification de l'exemple fictif (banc d'essai du modèle) |
| `npm run maj` | Met à jour le harnais d'un dépôt produit depuis ce modèle |
| `node harnais/tools/conception.mjs nouvelle\|maj\|retenir\|integrer <slug>` | Gère une conception de l'itération en cours |
| `node harnais/tools/copier-ecran.mjs <slug> <écran de projet/app>` | Copie un écran de l'existant dans une conception (chemins recalculés) |
| `node harnais/tools/nouvelle-iteration.mjs <itN> [--depuis <itM> <slug…>]` | Ouvre une itération (clôt la précédente, reprend des conceptions) |

## Faire évoluer le harnais

1. Modifier **ce dépôt modèle** (règles, principes, outils, skills) ; si la structure de `projet/` change, écrire une migration `harnais/migrations/<version>.mjs` (idempotente).
2. Tester : `npm run exemple` vert et captures relues (hub, barre, notes en bord d'écran, maquette globale, conception).
3. Monter la version dans `harnais/VERSION` et `package.json`, ajouter l'entrée de `CHANGELOG.md`, commiter, pousser.
4. Dans chaque dépôt produit : skill `maquette-maj` (contrôle et captures avant/après, aucun commit en cas d'écart).

Fichiers propriété du harnais (remplacés par `maquette-maj`) : `harnais/`, `.claude/skills/`, `CLAUDE.md`, `README.md`, `CHANGELOG.md`, `package.json`, `package-lock.json`, `.gitignore`. `projet/` n'est jamais remplacé.

## Règles qui ne se discutent pas

- Données **fictives** uniquement ; aucune donnée personnelle ni donnée de recette.
- Aucun identifiant, mot de passe ou jeton dans un dépôt.
- Dépôt de l'application de référence en **lecture seule**.
- Tout ajout non adossé au document de conception est **annoté 🟠** avec sa raison.
- Dépôts produits **privés** ; exposition **protégée** (ex. Cloudflare Access) avant tout partage.

## Exposition

Tout hébergeur statique convient (les pages sont du HTML statique servi depuis `main`), à condition que l'accès soit restreint. Le hub fournit `404.html` pour les hébergeurs qui l'utilisent.
