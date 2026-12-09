#!/bin/bash
# ─── Release hebdomadaire de l'application de bureau ─────────────────────────
# Lance chaque lundi par .github/workflows/release-weekly.yml (ou a la main
# depuis l'onglet Actions). Le serveur, lui, est deploye a chaque fusion.
#
# Publie la version de package.json si elle n'a pas encore de release et si
# la CI de ce commit a reussi. Les notes reprennent toutes les entrees du
# CHANGELOG depuis la release precedente.
set -euo pipefail

VERSION="v$(node -p "require('./package.json').version")"
SHA=$(git rev-parse HEAD)

if git rev-parse -q --verify "refs/tags/$VERSION" >/dev/null; then
  echo "$VERSION est deja publiee : rien de nouveau depuis la derniere release."
  exit 0
fi

CI=$(gh run list --workflow test.yml --branch main --commit "$SHA" --limit 1 \
  --json conclusion --jq '.[0].conclusion // "absente"')
if [ "$CI" != success ]; then
  echo "::error::CI du commit ${SHA:0:7} : $CI. Release de $VERSION reportee."
  exit 1
fi

PREV=$(git describe --tags --abbrev=0 --match 'v*' 2>/dev/null || true)
NOTES=$(mktemp)
# Entrees du CHANGELOG plus recentes que la release precedente
awk -v stop="## ${PREV:-aucune} " '
  index($0, stop) == 1 { exit }
  /^## v/ { found = 1 }
  found { print }
' CHANGELOG.md > "$NOTES"
[ -s "$NOTES" ] || echo "Voir CHANGELOG.md." > "$NOTES"
echo "Release $VERSION (precedente : ${PREV:-aucune}), $(grep -c '^## v' "$NOTES") entree(s) du CHANGELOG."

gh release create "$VERSION" --target "$SHA" --title "$VERSION" --notes-file "$NOTES"
gh workflow run release.yml -f tag="$VERSION" --ref "$VERSION"
echo "Builds Windows, macOS et Linux lances pour $VERSION."
