# Key art (Home pictures)
All: `Blender -b --factory-startup -P <file>.py -- <out.png> <width> <samples>`; test with width 760 and 12 samples, final 2000 to 2400 and 60 samples.
- `z-key.py`  the Skillblade Z in a storm of blades, sunlit arena (Arena Feed, "Season 5 starts"). 12:5.
- `trophy.py` the season trophy in the arena (Home, Top 5). 4:3.
- `peacock.py` the jewelled peacock (Women of the Arena). 16:10.
- `kit3.py`   shared metal, enamel, light and camera helpers.
Publish: `node ../season/pack.mjs <out.png> <z-key|trophy|peacock>` writes the webp to portal and portal-colors `/season/`.
Founder, 2026-12-24: a flat Z on a ribbed wall and a fire bowl were rejected.
