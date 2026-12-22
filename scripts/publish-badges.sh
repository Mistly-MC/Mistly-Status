#!/usr/bin/env bash
# Regenerates the badges and commits them only when a state changed.
set -euo pipefail
python3 scripts/badges.py
git add badges
if git diff --cached --quiet; then
  echo "Badges already up to date"
  exit 0
fi
git config user.name "github-actions[bot]"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git commit -m "Update the status badges [skip ci]"
git push
