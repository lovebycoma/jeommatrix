#!/bin/sh
# Build the site on Cloudflare Workers, with the fonts of the latest release.
# Building the fonts there would take minutes for every change of the site.
set -eu
cd "$(dirname "$0")"

zola=0.23.6
zola_sha256=7d77a4220a4f699cba2fc0e0c7859f780e887e269159ad4fab90e11ea16c906f
release=${RELEASE:-https://github.com/lovebycoma/jeommatrix/releases/latest/download/JeomMatrix.zip}
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

curl -fsSL --retry 3 -o "$work/fonts.zip" "$release"
python3 -m zipfile -e "$work/fonts.zip" "$work"
./sync-fonts.sh "$work/JeomMatrix/webfonts"

curl -fsSL --retry 3 -o "$work/zola.tar.gz" \
  "https://github.com/getzola/zola/releases/download/v$zola/zola-v$zola-x86_64-unknown-linux-musl.tar.gz"
echo "$zola_sha256  $work/zola.tar.gz" | sha256sum -c -
tar -xzf "$work/zola.tar.gz" -C "$work"
"$work/zola" build
