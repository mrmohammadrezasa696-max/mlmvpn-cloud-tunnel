#!/bin/sh
# Publishes the YasiPlanner app as the site root.
#
# The app is a plain static bundle with no build step: planner/ holds the
# source and docs/ is the generated copy that GitHub Pages serves. For Vercel
# the app has to sit at the site root, so planner/ is copied into _site/ and
# becomes the output directory.
set -e

echo "==> Preparing the YasiPlanner site"

if [ ! -f planner/index.html ]; then
  echo "error: planner/index.html is missing" >&2
  exit 1
fi

rm -rf _site
mkdir -p _site

# Copy the app, leaving the test harness and other dev-only files behind.
cp -R planner/. _site/
rm -rf _site/tests

# Serve a portable single-file HTML entry point from the same source.
node scripts/export-html.cjs
cp html/index.html _site/index.html

# Ship the legal and community documents next to the app.
for doc in LICENSE CONTRIBUTING.md SECURITY.md; do
  [ -f "$doc" ] && cp "$doc" _site/
done

echo "==> Copied planner/ into _site/"
ls -1 _site | head -20
