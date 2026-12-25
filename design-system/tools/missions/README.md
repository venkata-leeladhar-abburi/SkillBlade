# Mission pictures

Realistic 3D pictures for the Missions page: ten missions, one photographic style. Built in Blender 4.5 (Cycles) from code. No downloaded assets.
Tier decides the light: C neutral steel, B green dusk, A amber, S green and gold.

1. `labels.sh <labels dir>` prints the textures (menu, ticket, latte art, cup sleeves, stage screen) with Chrome.
2. `THREADS=6 blender -b --factory-startup -P real.py -- <mission id> <card|wide> <labels dir> <out>/<mission id>-<shot>.png <samples> [scale]`
   Every mission needs `card` (3:2, 1440×960), used on every screen size. The current mission also needs `wide` (2000×860) for the banner; add its id to `WIDE` in `MissionArt.tsx`.
   Use 8 samples at scale .34 to test, 28 at scale 1 for final.
3. `node webp-real.mjs <out dir>` writes `portal-colors/public/mission-art/real/`. Copy that folder to `portal/public/mission-art/` too.

Add a mission: write a scene function in `real.py`, add it to the table at the end, give it a line in `FRAME` (lens, vertical shift; keep the bottom-left corner free, the XP tag sits there), then add the id to `RENDERED` in `components/MissionArt.tsx`.

`real.py` uses `props.py`, which uses the kit in `../ascent`. `render.py`, `bake.py`, `screens.sh` and `screens/` belong to the three themed styles rejected on 2026-12-23.
