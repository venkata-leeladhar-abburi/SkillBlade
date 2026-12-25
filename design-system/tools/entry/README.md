# Pictures for login, sign-up and the 404 page

These pages show the four Rank Card worlds as silent 8 second loops (`public/worlds/*.mp4`) with a first picture (`*.webp`).
They are filmed from the live 3D worlds, so film them again when a world changes.

1. Start the portal on port 4320.
2. `node film.mjs <folder with playwright-core> <Chromium program> <temp folder> moor` (also `forge`, `sky`, `court`; about a minute each)
3. `sh loop.sh <temp folder> moor <full path to portal/public/worlds>`
4. Copy `public/worlds` to `portal-colors/public/worlds`.

Camera spot, waiting time and hidden parts for each world are at the top of `film.mjs`.
The earlier design (text over the Field of Blades) is kept in `docs/backup/entry-field-of-blades`.
