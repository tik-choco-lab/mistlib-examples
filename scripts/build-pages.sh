#!/usr/bin/env bash
# Assemble the GitHub Pages site for the browser demos.
#
# The demos keep the same paths as in the repository, so
# examples/web/game/ is published at <site>/examples/web/game/.
# The site root shows the demo chooser.
#
# Usage: scripts/build-pages.sh [output-dir]   (default: _site)
set -euo pipefail

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
out=${1:-_site}

# The output directory is replaced, so refuse anything that holds other files.
mkdir -p "$out"
out_abs=$(cd "$out" && pwd)
case "$out_abs" in
  / | "$HOME" | "$root" | "$root"/examples* | "$root"/wrappers* | "$root"/scripts* | "$root"/.git*)
    bad=1 ;;
  *)
    case "$root/" in "$out_abs"/*) bad=1 ;; *) bad=0 ;; esac ;;
esac
if [ "$bad" = 1 ]; then
  echo "build-pages: refusing to replace $out_abs; pass a new directory such as _site" >&2
  exit 1
fi

rm -rf "$out"
mkdir -p "$out/examples" "$out/wrappers/web"
cp -R "$root/examples/web" "$out/examples/"
cp "$root/llms.txt" "$out/"
cp "$root"/wrappers/web/{index.js,options.js,package.json} "$out/wrappers/web/"

# Serve every file as-is (no Jekyll processing of folders or underscores).
touch "$out/.nojekyll"

# The site root reuses the demo chooser, with links resolved from examples/web/.
if ! grep -q '^<head>$' "$root/examples/web/demos.html"; then
  echo "build-pages: examples/web/demos.html must have a <head> line" >&2
  exit 1
fi
sed '/^<head>$/a\  <base href="./examples/web/">' "$root/examples/web/demos.html" > "$out/index.html"

# Pages the published links point to. Fail the build if any is missing.
for page in \
  index.html \
  examples/web/demos.html \
  examples/web/game/index.html \
  examples/web/p2p-multiplayer.html \
  examples/web/tutorial/index.html; do
  if [ ! -f "$out/$page" ]; then
    echo "build-pages: missing $page" >&2
    exit 1
  fi
done

echo "Pages site assembled in $out"
