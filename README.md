# mockup-anything

Harnais de **maquettage HTML piloté par Claude Code**, commun à toutes les applications (City Zen 4, City Zen 3, autres).

Une maquette est ici du HTML statique, fidèle au logiciel réel et à son UI kit. On l'utilise pour **décider** : comparer plusieurs directions dans la même page, faire surgir les questions, valider avec le métier et le développement.

Le harnais apporte :
- une **vision UX** explicite (protocole, grille de revue, anti-motifs) : `harnais/ux/PRINCIPES.md` ;
- des **règles** de dépôt, de branches et de style : `harnais/REGLES.md` ;
- un **sélecteur de directions** et un mode revue des ajouts 🟠 : `harnais/assets/variants.js` ;
- une **vérification automatique** (valeurs en dur hors kit, console, ressources, accessibilité axe-core, captures à relire) : `npm run check` ;
- trois **skills** Claude Code : `maquette-init`, `maquette`, `maquette-sync`.

> Ce dépôt est le **modèle**. On n'y maquette rien : chaque application a son dépôt créé depuis ce modèle.

---

## Démarrer une application

```bash
# 1. Créer le dépôt produit depuis le modèle (privé)
gh repo create <compte>/<code>-maquettes --private --template <compte>/mockup-anything --clone
cd <code>-maquettes

# 2. Installer (une fois) : Playwright + axe. Si le navigateur ne se télécharge pas, Chrome installé est utilisé.
npm run setup

# 3. Configurer avec Claude Code
claude
> /maquette-init
```

`maquette-init` pose les questions par groupes (application, personas, ton, UI kit et liberté de design, application de référence, divers), écrit `projet/contexte.md` et `projet/config.json`, construit le kit et copie l'existant sur `main`.

## Au quotidien

| Je veux… | Je dis à Claude Code |
|---|---|
| Maquetter une conception | « maquette la conception <lien ou fichier> » → skill `maquette` |
| Plus de directions sur un écran | « propose 3 directions pour <écran> » |
| Retenir une direction | « on garde la direction <nom> pour <conception> » |
| Mettre l'existant à jour après une livraison | « synchronise avec le front » → skill `maquette-sync` |
| Ouvrir l'itération suivante | « ouvre l'itération suivante » (reprend les conceptions non livrées) |

Dans une maquette : **`[` / `]`** changent de direction, **`N`** affiche les notes 🟠 ; `?v=<direction>` dans l'URL ouvre une direction précise (lien partageable).

## Modèle de branches

```mermaid
gitGraph
  commit id: "existant" tag: "ref-2026-11-26"
  branch it1
  checkout it1
  commit id: "conception A (3 directions)"
  commit id: "conception B (1)"
  checkout main
  commit id: "synchro après livraison" tag: "ref-2026-12-15"
  branch it2
  checkout it2
  commit id: "reprise de B (non livrée)"
```

- **`main`** = l'existant, la vérité livrée. Écrit seulement par `maquette-sync` (tag `ref-AAAA-MM-JJ`).
- **`itN`** = une itération, partie de `main`, **un dossier par conception**. Jamais fusionnée dans `main`.
- Après une livraison : synchro de `main`, puis `itN+1` depuis `main` avec seulement les conceptions non livrées.
- `demo/<destinataire>` : plus tard, pour montrer une sélection à un tiers.
- Pas de branche par conception ni par variante : les directions vivent dans la même page.

## Structure

```
CLAUDE.md                 importe les règles, les principes UX et le contexte projet
harnais/                  ← propriété du modèle : ne pas modifier dans un dépôt produit
  REGLES.md               règles du dépôt
  ux/PRINCIPES.md         vision UX : protocole, calibrage persona, états, grille, axes de divergence, anti-motifs
  assets/variants.js      sélecteur de directions + notes 🟠
  modeles/                contexte.md, config.json, README de conception
  tools/                  check, index, serve, copier-ecran, nouvelle-iteration, mettre-a-jour-harnais
  exemple/projet/         exemple fictif complet (npm run exemple)
.claude/skills/           maquette-init, maquette, maquette-sync
projet/                   ← propre à l'application (rempli par maquette-init)
  contexte.md · config.json
  kit/<plateforme>/       tokens.css (seules valeurs brutes) · components.css · gallery.html
  app/<plateforme>/…      copie de l'existant (main)
  conceptions/<slug>/     README.md (brief, directions, 🟠, questions) · écrans · extensions.css
index.html                accueil généré (npm run index)
```

## Commandes

| Commande | Effet |
|---|---|
| `npm run setup` | Dépendances + navigateur de vérification |
| `npm run check [-- <chemin>]` | Vérifie et capture ; rapport dans `.shots/rapport.md` ; code 1 s'il y a des défauts |
| `npm run index` | Régénère `index.html` |
| `npm run serve` | Serveur local http://127.0.0.1:4173/ |
| `npm run exemple` | Lance la vérification sur l'exemple fictif |
| `node harnais/tools/copier-ecran.mjs <slug> <écran>` | Copie un écran de l'existant dans une conception (chemins recalculés) |
| `harnais/tools/nouvelle-iteration.sh <itN+1> <itN> <slug…>` | Ouvre une itération depuis `main` et reprend des conceptions |
| `harnais/tools/mettre-a-jour-harnais.sh` | Récupère la dernière version du harnais dans un dépôt produit |

## Faire évoluer le harnais

1. Modifier **ce dépôt modèle** (règles, principes, outils, skills), tester avec `npm run exemple`, commiter.
2. Dans chaque dépôt produit, sur `main` puis sur l'itération en cours : `harnais/tools/mettre-a-jour-harnais.sh`. Seuls `harnais/`, `.claude/skills/`, `CLAUDE.md`, `README.md`, `package.json` et `.gitignore` sont remplacés ; `projet/` n'est jamais touché.

## Règles qui ne se discutent pas

- Données **fictives** uniquement ; aucune donnée personnelle ni donnée de recette.
- Aucun identifiant, mot de passe ou jeton dans un dépôt.
- Dépôt de l'application de référence en **lecture seule**.
- Tout ajout non adossé au document de conception est **annoté 🟠** avec sa raison.
- Dépôts et exposition **privés**.

## Exposition

À configurer (hébergement statique privé, une URL par branche). Les pages sont du HTML statique : tout hébergeur statique convient, à condition que l'accès soit restreint.
