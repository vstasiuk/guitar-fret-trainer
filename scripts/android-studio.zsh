#!/bin/zsh
set -euo pipefail
cd "${0:A:h}/../android"
node_path="$(command -v node)"
export PATH="${node_path:h}:$PATH"
studio="${ANDROID_STUDIO_BIN:-/Applications/Android Studio.app/Contents/MacOS/studio}"
[[ -x "$studio" ]] || { print -u2 "Android Studio not found: $studio"; exit 1; }
print "Node: $node_path ($(node --version))"
print "Quit any running Android Studio instance first (Cmd+Q) so it inherits this PATH."
exec "$studio" "$PWD"
