#!/bin/sh
# Copy the dynamic subset of JeomMatrix Code into the site.
# Build it first: scripts/build.py, then scripts/webfonts.py. Or name another webfonts folder.
set -eu
cd "$(dirname "$0")"

from=${1:-../fonts/webfonts}
to=static/fonts

rm -rf "$to"
mkdir -p "$to/dynamic-subset"
cp "$from/jeommatrix-code-dynamic-subset.css" "$to/"
cp "$from"/dynamic-subset/JeomMatrixCode-*.woff2 "$to/dynamic-subset/"

# The Latin slice is on every first screen.
echo '{ "preload": ["JeomMatrixCode-Regular.0.woff2"] }' > "$to/preload.json"
