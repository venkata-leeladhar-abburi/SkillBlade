# Leaderboard art

**The idea:** big champions in a marble hall, then one hall per rank.

1. `players.mjs` cuts the three champions out of the brand posters (the paper goes, the paint strokes stay) and paints over the name patch on one sleeve. It uses the Mac's own Vision cut-out through `cut.swift`; nothing is downloaded.
   `swiftc -O cut.swift -o <tmp>/cut && node players.mjs ../../../portal "../../../SB Assets" <tmp>`
   Sources: poster WA0024 (first), `poster-art/hero-blader.webp` (second), `poster-art/hero-rider.webp` (third).
2. `hall.py` renders the marble wall and the metal 1, 2 and 3 in Blender 4.5:
   `blender -b -P hall.py -- hall <out>/hall.png 1700 16` and `blender -b -P hall.py -- 1 <out>/num-1.png 420 48` (same for 2 and 3). The numerals are gold, silver and bronze leaf, like the crest on the first champion's coat.
3. `node pack.mjs ../../../portal <out>` writes the hall and numerals to `portal/public/leaderboard/`.

Where each champion stands is set in `leaderboard.css` (`--h` height, `--x` place on the stage, `--b` where the body is in the picture). The figure belongs to the place, not to the player; the player's rank is written on the name plate.

The rank halls use the four worlds in `portal/public/worlds/`, the ZP halls use the crests in `portal/public/kingdom/`.

Earlier versions: `docs/backup/leaderboard-swords-before/` (swords as score bars, small cloaked champions, with their Blender tools) and `docs/backup/leaderboard-before/`. The oldest styles (`.hof-*`, `.tbl.lb`, `.standing`) are still in `globals.css`; remove them once this page is approved.
