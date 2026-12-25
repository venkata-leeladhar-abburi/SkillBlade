#!/bin/zsh
# Printed surfaces (menu, ticket, latte art, sleeves, stage screen) → PNG textures. labels.sh <out dir>
cd "${0:A:h}/labels"; python3 gen.py; C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"; mkdir -p "$1"
for j in menu:1200,860 ticket:760,1340 latte:1000,1000 sleeve:900,460 sleeve-w:900,460 reserved:900,460 stage:1600,800; do
  "$C" --headless=new --hide-scrollbars --allow-file-access-from-files --user-data-dir=$(mktemp -d) --window-size=${j#*:} --virtual-time-budget=1500 --screenshot="$1/${j%:*}.png" "file://$PWD/${j%:*}.html" >/dev/null 2>&1
done
