# The Ascent: Rank Card art

Blender 4.5 scenes for the Rank Card page. All procedural, no downloads.

1. `node raster.mjs` turns the rank marks into textures in `tex/`.
2. `figure.py` drapes the cloak and saves `figure.blend`.
3. `worlds.py` renders each place (forge, gate, court) as `wide` (backdrop) or `portrait` (card photo).
4. `cards.py` renders each card (blader, rider, elite): `front`, `back`, `gem`, `plate`.
5. `mountain.py` renders the journey (four lands on one mountain) and writes the path that `portal/src/lib/ascent-path.ts` uses.
   Each stop is a small version of its world: the sword and stone ring, the basalt forge with the burning wheel, the pagoda in the great ring, the temple inside the crown (built from `realms/halls.py`). Draft: `blender -b -P mountain.py -- <out.png> <path.json> 1000 479 6` (about a minute). `CROP=x0,x1,y0,y1` renders one part, `SAVE=<file.blend>` keeps the built scene. Final: 2880 x 1380, 32 samples, saturation x1.12 when packed.
6. `cloud.py` renders the cloud sprites.

PNG renders become webp in `portal/public/ascent/`. Names there: `blader-portrait`, `blader-world`, `blader-front`, `blader-back`, `blader-gem`, `blader-plate`, the same for `rider` and `elite`, then `mountain`, `cloud-1`, `cloud-4`.

## realms/: the four worlds behind the ranks

Click a rank on the mountain and you walk through its world in real-time 3D. One blade, four worlds: found on the moor, forged, ridden, crowned.

| Rank | World | What the player does |
| --- | --- | --- |
| Challenger | The Field of Blades | hold to draw the blade, the sun comes up |
| Blader | The Forge | strike the iron three times |
| Blade Rider | The Cloud Gate | steer through the gates, hold to ride through |
| Elite Blader | The Crown Court | hold to raise the blade, a giant crown rises out of the clouds around the court at golden hour |

Render (each step takes `-- args`, set `THREADS` to limit the processor):

1. `tiles.py` seamless surface textures.
2. `scenes.py -- <moor|forge|sky|court> <out> <atlas px> <samples> [geo]` builds a world, bakes its light before and after the moment, writes the GLB, camera path and lamp places. `geo` skips the light. Final light is 2048 px, 14 samples.
3. `pano.py -- <moor-a|moor-b|sky-a|court-a|court-b> <out.rgb> <width> <samples>` paints the skies. Final width is 4608.
4. `figure.py`, then `blades.py` (shapes in `hero.py`): the four blades, the rider, the stone guards. `node etch.mjs <portal>` draws the engraving on the blades. `scenes.py` and `blades.py` read the figure from the file named in `FIGURE=<figure.blend>`.
5. `node pack-all.mjs <portal> <renders>` makes the web files in `portal/public/ascent/realms/`. A third word such as `court,skies` packs only those. It also writes `realms/version.ts`, so browsers never mix an old light picture with a new model.

Big pieces (the forge hall, pagodas and city, the great crown, temples, urns) live in `halls.py`; small shape helpers and the light bake in `kit.py`.

The browser side is `portal/src/components/rankcard/`: `Ascent.tsx` (map), `MapAir.tsx` (sparks, leaves, birds), `Realms.tsx` (full-screen journey), `realms/engine.ts` (travel, camera, reflections), `realms/places.ts` (light and moment of each world), `realms/surface.ts` and `air.ts` (shaders), `sound.ts`.

To check a world in dev, open one and use `__journey.debug(0.5)` to jump along the path and `__journey.skip(2)` to let two seconds pass.
