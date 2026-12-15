#!/bin/sh
# Package the desktop app. Run from the repo root after building game.js:
#   sh desktop/build.sh <assets-dir>   (assets-dir holds people/, city/, scenes/)
set -e
ASSETS=${1:-assets}
rm -rf desktop/game && mkdir -p desktop/game
cp index.html game.js desktop/game/ && cp -r "$ASSETS" desktop/game/assets
npx @electron/packager desktop "GovCon Tycoon" --out=desktop/dist --overwrite --platform=win32 --arch=x64 --electron-version=33.4.11
npx @electron/packager desktop "GovCon Tycoon" --out=desktop/dist --overwrite --platform=darwin --arch=arm64,x64 --electron-version=33.4.11
