#!/usr/bin/env bash
# Builds the status page in _site/:
# - page/ as is;
# - incidents/, which is index.html with the <main> of page/parts/incidents.html;
# - history/<slug>/ (the address used by the README table and the badges), which opens the row
#   of that service.
set -euo pipefail
rm -rf _site
cp -r page _site
rm -r _site/parts

mkdir -p _site/incidents
moon=$(grep '^<svg class="banner-moon"' page/index.html)
{
  sed '/^<main>$/,$d' page/index.html \
    | sed -e 's|<title>.*</title>|<title>Incident history · Mistly Status</title>|' \
      -e 's|<a href="./" aria-current="page">|<a href="./">|' \
      -e 's|<a href="./incidents/">|<a href="./incidents/" aria-current="page">|'
  while IFS= read -r line; do
    if [ "$line" = "@MOON@" ]; then printf '%s\n' "$moon"; else printf '%s\n' "$line"; fi
  done < page/parts/incidents.html
  sed '1,/^<\/main>$/d' page/index.html
} | sed -E 's#(href|src)="(\./|assets/|css/|status\.js)#\1="../\2#g' > _site/incidents/index.html

sed -n 's/^    slug: \([a-z0-9-]*\)$/\1/p' .upptimerc.yml | while read -r slug; do
  mkdir -p "_site/history/$slug"
  printf '<!doctype html><meta charset="utf-8"><title>Mistly Status</title><meta http-equiv="refresh" content="0;url=../../#%s"><a href="../../#%s">Mistly Status</a>\n' "$slug" "$slug" \
    > "_site/history/$slug/index.html"
done
