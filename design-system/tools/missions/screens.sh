#!/bin/zsh
# Screen designs → PNG. screens.sh <out dir>  (needs screens/img/photo.png from: render.py photo cafe card)
cd "${0:A:h}/screens"; C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
for j in cafe-desktop:1440,908 cafe-phone:780,1686 ticket-phone:780,1690 library-desktop:1280,898; do
  "$C" --headless=new --hide-scrollbars --allow-file-access-from-files --force-device-scale-factor=$([[ $j == *phone* ]] && echo 1 || echo 2) --user-data-dir=$(mktemp -d) --window-size=${j#*:} --screenshot="$1/${j%:*}.png" "file://$PWD/${j%:*}.html" >/dev/null 2>&1 &
done; wait
