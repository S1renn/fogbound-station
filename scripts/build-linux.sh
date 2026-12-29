#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
node scripts/build.cjs
qtbin=$(pkg-config --variable=libexecdir Qt6Core)
temp=$(mktemp -d "$PWD/build/.qt.XXXXXXXX")
trap 'rm -rf -- "$temp"' EXIT
cat > "$temp/game.qrc" <<'QRC'
<RCC><qresource>
  <file alias="index.html">../Fogbound-Station.html</file>
  <file alias="signal.svg">../../assets/signal.svg</file>
</qresource></RCC>
QRC
"$qtbin/rcc" --no-compress "$temp/game.qrc" -o "$temp/assets.cpp"
c++ -std=c++20 -O2 -fPIC src/desktop.cpp "$temp/assets.cpp" \
    $(pkg-config --cflags --libs Qt6WebEngineWidgets sdl3) -o "$temp/FogboundStation"
mv "$temp/FogboundStation" build/FogboundStation
printf 'Built %s/build/FogboundStation\n' "$PWD"
