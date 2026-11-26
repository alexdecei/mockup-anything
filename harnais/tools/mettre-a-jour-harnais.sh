#!/usr/bin/env bash
# Récupère la dernière version du harnais depuis le dépôt modèle, sur la branche courante.
# Usage : harnais/tools/mettre-a-jour-harnais.sh [url-du-depot-modele]
# À lancer sur main puis sur l'itération en cours. Ne touche jamais à projet/.
# Ce fichier fait partie du harnais.
set -euo pipefail
SRC="${1:-https://github.com/alexdecei/mockup-anything.git}"

git diff --quiet && git diff --cached --quiet || { echo "✖ Modifications non commitées : commit ou stash d'abord."; exit 1; }
git remote get-url harnais >/dev/null 2>&1 || git remote add harnais "$SRC"
git fetch harnais main
SHA="$(git rev-parse --short harnais/main)"

# Fichiers propriété du harnais (jamais projet/).
git checkout harnais/main -- harnais .claude/skills CLAUDE.md README.md package.json .gitignore
git checkout harnais/main -- package-lock.json 2>/dev/null || true

if git diff --cached --quiet; then echo "✔ Harnais déjà à jour ($SHA)."; exit 0; fi
git commit -m "Harnais mis à jour depuis le modèle ($SHA)"
echo "✔ Harnais mis à jour ($SHA). Si package.json a changé : npm install."
echo "ℹ Un fichier supprimé dans le modèle n'est pas supprimé ici : vérifier « git diff harnais/main -- harnais .claude/skills »."
