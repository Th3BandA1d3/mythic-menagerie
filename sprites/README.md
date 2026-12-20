# Creature sprite sheets

Each creature gets a sheet: **4 rows × 4 frames**, 128 × 128 px per frame (512 × 512 total), transparent background, facing LEFT like the rest of the game art.

| Row | Animation | Speed |
|-----|-----------|-------|
| 1 | Idle | 4 fps |
| 2 | Walk | 8 fps |
| 3 | Run | 12 fps |
| 4 | Special move (each creature has its own) | 8 fps |

Done so far: Gnome (special: Dig), Jackalope (special: Jump). Made two at a time.

## How it works
- `rigs.js` cuts each creature into parts (feet, body, head, hat...) like a paper puppet and lists how each part moves in every frame. The shapes and colors come from the game's own art in `index.html`.
- `maker.html` draws labeled posters. Open `sprites/maker.html?live` from the game site to watch them move.
- `export-sprites.js` saves the files: `node sprites/export-sprites.js gnome,jackalope` → `sprites/sheets/<key>.png`, plus posters and a preview GIF.
