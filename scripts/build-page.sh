#!/usr/bin/env bash
# Builds the status page in _site/: page/ as is, plus history/<slug>/ (the address used by the
# README table and the badges), which opens the row of that service.
set -euo pipefail
rm -rf _site
cp -r page _site
sed -n 's/^    slug: \([a-z0-9-]*\)$/\1/p' .upptimerc.yml | while read -r slug; do
  mkdir -p "_site/history/$slug"
  printf '<!doctype html><meta charset="utf-8"><title>Mistly Status</title><meta http-equiv="refresh" content="0;url=../../#%s"><a href="../../#%s">Mistly Status</a>\n' "$slug" "$slug" \
    > "_site/history/$slug/index.html"
done
