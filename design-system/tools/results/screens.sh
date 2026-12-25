#!/bin/zsh
# Sample project screens and the ink stroke → PNG. screens.sh <out dir>   (screens/img/coffee.webp is the coffee render)
cd "${0:A:h}"; C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
shot(){ perl -e 'alarm 40; exec @ARGV' "$C" --headless=new --hide-scrollbars --allow-file-access-from-files --default-background-color=00000000 --user-data-dir=$(mktemp -d) --force-device-scale-factor=$3 --window-size=$2 --disable-gpu --screenshot="$1" "file://$PWD/$4" >/dev/null 2>&1; }
shot "$1/ui-phone.png" 1170,2544 1 "screens/phone.html" & shot "$1/ui-wide.png" 1280,832 3 "screens/card.html" & shot "$1/ink.png" 3000,2000 1 "ink.html" & wait
