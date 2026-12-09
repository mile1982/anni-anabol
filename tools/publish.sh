#!/usr/bin/env bash
# Veröffentlicht den Stand von `main` auf GitHub (Remote `origin`, Branch `main` → GitHub Pages).
# Persönliche Notizen und Rohgrafiken bleiben dabei nur lokal; die veröffentlichten Commits
# tragen die anonyme GitHub-Adresse statt der privaten Mail.
# Aufruf: bash tools/publish.sh "Kurze Beschreibung"
set -euo pipefail
cd "$(dirname "$0")/.."

EXCLUDE=(SITZUNGSNOTIZEN.md PLAN.md assets/raw .claude)
NAME="mile1982"
MAIL="225088743+mile1982@users.noreply.github.com"
MSG="${1:-App-Update}"
LOCAL=veroeffentlicht   # lokaler Branch mit dem bereinigten Verlauf

tmp_index="$(mktemp)"
trap 'rm -f "$tmp_index"' EXIT
GIT_INDEX_FILE="$tmp_index" git read-tree main
GIT_INDEX_FILE="$tmp_index" git rm -r -q --cached --ignore-unmatch "${EXCLUDE[@]}"
tree="$(GIT_INDEX_FILE="$tmp_index" git write-tree)"

parent=()
if git rev-parse -q --verify "refs/heads/$LOCAL" >/dev/null; then
  if [ "$(git rev-parse "$LOCAL^{tree}")" = "$tree" ]; then echo "Nichts Neues zu veröffentlichen."; exit 0; fi
  parent=(-p "$LOCAL")
fi
commit="$(GIT_AUTHOR_NAME="$NAME" GIT_AUTHOR_EMAIL="$MAIL" GIT_COMMITTER_NAME="$NAME" GIT_COMMITTER_EMAIL="$MAIL" \
  git commit-tree "$tree" "${parent[@]}" -m "$MSG")"
git update-ref "refs/heads/$LOCAL" "$commit"
git push origin "$LOCAL:main"
echo "Veröffentlicht: $commit"
