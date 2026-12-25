#!/bin/zsh
# Bring the newest portal/ screens into this preview and recolour them. Never writes to portal/.
set -e
cd "${0:A:h}/.."
rsync -a --exclude 'app/globals.css' --exclude 'app/layout.tsx' --exclude 'lib/theme.ts' --exclude 'components/Shell.tsx' ../portal/src/ src/
rsync -a ../portal/public/ public/
node scripts/tokenise.mjs ../portal/src/app/globals.css src
node scripts/check-palette.mjs
