#!/bin/sh
# Build the site on Cloudflare Pages, with the fonts of the latest release.
# Building the fonts there would take minutes for every change of the site.
set -eu
cd "$(dirname "$0")"

release=${RELEASE:-https://github.com/lovebycoma/jeommatrix/releases/latest/download/JeomMatrix.zip}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

curl -fsSL --retry 3 -o "$work/fonts.zip" "$release"
python3 -m zipfile -e "$work/fonts.zip" "$work"
./sync-fonts.sh "$work/JeomMatrix/webfonts"

# Previews need their own address, or the browser would block their files.
if [ "${CF_PAGES_BRANCH:-main}" = main ]; then
  zola build
else
  zola build --base-url "$CF_PAGES_URL"
fi
