#!/usr/bin/env bash
# Ouvre une itération depuis main et y reprend les conceptions non livrées de l'itération précédente.
# Usage : harnais/tools/nouvelle-iteration.sh <nouvelle> [<ancienne> <slug> <slug>…]
#   ex. : harnais/tools/nouvelle-iteration.sh it3 it2 arretes-verif notifications-socle
# Ce fichier fait partie du harnais.
set -euo pipefail
NEW="${1:?nom de la nouvelle itération (ex. it3)}"; shift || true
OLD="${1:-}"; [ $# -gt 0 ] && shift || true

git diff --quiet && git diff --cached --quiet || { echo "✖ Modifications non commitées : commit ou stash d'abord."; exit 1; }
git rev-parse --verify --quiet "refs/heads/$NEW" >/dev/null && { echo "✖ La branche $NEW existe déjà."; exit 1; }

git checkout main
if git remote get-url origin >/dev/null 2>&1; then git pull --ff-only origin main; fi
git checkout -b "$NEW"

REPRISES=()
for SLUG in "$@"; do
  git checkout "$OLD" -- "projet/conceptions/$SLUG"
  REPRISES+=("$SLUG")
done

npm run --silent index || true
git add -A
REF="$(git describe --tags --abbrev=0 2>/dev/null || echo main)"
git commit -m "[$NEW] ouverture depuis $REF${REPRISES:+ ; reprise depuis $OLD : ${REPRISES[*]}}"
echo "✔ $NEW ouverte depuis $REF. Reprises : ${REPRISES[*]:-aucune}. Pousser : git push -u origin $NEW"
