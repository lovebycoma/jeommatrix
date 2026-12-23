#!/bin/sh
# Save a cover as a PNG. Needs zola and Chromium; set CHROME to use another browser.
#
#   ./cover.sh cover.png "lang=en&theme=dark&w=1920&h=1080"
#   ./cover.sh cover.png "turn=-20&tilt=10&blur=150&split=200"   # the sliders of /cover/
#   ./cover.sh cover.png "webgl=0"                                 # flat
#   ./cover.sh --social     # the images for links, static/og/*.png
set -eu
cd "$(dirname "$0")"

port=1199
chrome=${CHROME:-chromium}
work=$(mktemp -d)

zola serve --drafts --port "$port" --output-dir "$work/site" --force > "$work/log" 2>&1 &
server=$!
trap 'kill "$server" 2> /dev/null; rm -rf "$work"' EXIT

until grep -q "Web server is available" "$work/log"; do
  kill -0 "$server" 2> /dev/null || { cat "$work/log" >&2; exit 1; }
  sleep 0.2
done

# save <file> <options>
save() {
  width=$(echo "&$2" | sed -n 's/.*&w=\([0-9]*\).*/\1/p')
  height=$(echo "&$2" | sed -n 's/.*&h=\([0-9]*\).*/\1/p')
  # Without a graphics card in reach, the 3D view is painted by the processor.
  "$chrome" --headless --enable-unsafe-swiftshader --hide-scrollbars --virtual-time-budget=5000 \
    --user-data-dir="$work/profile" \
    --window-size="${width:-1200},${height:-630}" \
    --screenshot="$(realpath -m "$1")" \
    "http://127.0.0.1:$port/cover/?shot&$2" 2> /dev/null
  echo "$1"
}

if [ "$1" = "--social" ]; then
  mkdir -p static/og
  save static/og/ko.png "lang=ko"
  save static/og/en.png "lang=en"
else
  save "$1" "${2:-}"
fi
