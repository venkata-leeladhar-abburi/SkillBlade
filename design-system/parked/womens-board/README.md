# Women's leaderboard (parked 31 December 2026)

Taken out of the portal because there are no women players on the board yet. The design is kept here to bring back later.

**What it looked like:** see `screens/` (desktop, phone, Home card).
- Leaderboards page: "All players / Women" tabs, three palace arches under a peacock tail with one figure in each arch, names below the picture, then a peacock banner and "Next in line".
- Home: "Women of the Arena" peacock card between Top 5 and Tribe Wars.
- Settings, Privacy: "List me on the women's board". Players choose this themselves. It never changes their overall place.
- Arena and Home duels: women who chose the board had their own poster figures.

**To bring it back**
1. Pictures: `arches*.webp` and `team/` to `portal/public/leaderboard/`, `peacock.webp` to `portal/public/season/`, `champions/` to `portal/public/`. Then run `npm run images`.
2. Code: the files in `code/` (remove `.txt`) show every part. `Women.tsx`, `women.css` and `figures.ts` go back whole. The others show the lines to put back.
3. Add `women?: boolean` to `Player` in `lib/types.ts` and `women` to the settings in `prefs.ts`.

The full working version with sample players is commit `819c8f3`.
