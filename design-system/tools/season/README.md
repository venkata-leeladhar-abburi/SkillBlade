# Season, Trials and duel pictures
Three original 3D pictures, built in Blender (no downloads, no people).

    blender -b --factory-startup -P season.py -- <season|trials|call> <out.png> 2000 80
    node pack.mjs <out.png> <season-5|trials|call> [test]

- `season` 3:2: the 5 forged from blades, a sun of blades behind it, the Skillblade Z (traced from `brand/skillblade-z.webp`) on top.
- `trials` 16:10: the empty throne of the Blade King Trials with the crown and a guard of swords.
- `call` 16:10: the duel gong with a clock face at exactly 7:00. Rendered with a clear background; `pack.mjs` puts it on ivory #ECE9E0.
- Uses the kits in `../ascent`. `EV` changes the exposure of `season`, `THREADS` the CPU use.
