# Creature sprite sheets

Each creature gets a sheet: **4 frames across × 16 rows**, 128 × 128 px per frame (512 × 2048 total), transparent background.

The 16 rows are 4 blocks of 4, one block per direction, in this order:
1. rows 1-4: facing **Down** (toward you, front view)
2. rows 5-8: facing **Left** (side view)
3. rows 9-12: facing **Right** (the side view mirrored)
4. rows 13-16: facing **Up** (away from you, back view)

Inside each block the moves are:

| Row in block | Animation | Speed |
|-----|-----------|-------|
| 1 | Idle | 4 fps |
| 2 | Walk | 8 fps |
| 3 | Run | 12 fps |
| 4 | Special move (each creature has its own) | 8 fps |

Every creature comes in **two styles**:
- **Cute** (the original look, `rigs.js`) → `sheets/<key>.png`
- **Realistic** (an unlockable upgrade, `rigs-real.js`) → `sheets/<key>-real.png`: natural legs and arms, fur and cloth shading, warm thin outlines, shiny eyes.

Done so far: Gnome (special: Dig), Jackalope (special: Jump), Fairy (special: Cast), Dryad (special: Cast), Frostling (special: Cast), Cinder Beetle (special: Jump), Mushling (special: Spore), Wisp (special: Flicker), Glassback Skink (special: Burrow), Mirage Fox (special: Mirage), Shellsprite (special: Bubble), Selkie (special: Splash), Hob (special: Sweep), Púca (special: Shift), Unicorn (special: Rainbow), Imp (special: Flare), Yeti (special: Stomp), Centaur (special: Arrow), Dragon (special: Fire), Kraken (special: Ink), Snow Lion (special: Roar), Griffin (special: Swoop), Kelpie (special: Dive), Kappa (special: Bow), Phoenix (special: Rebirth), Sphinx (special: Riddle), Moonmoth (special: Glow), Barghest (special: Howl), Crystal Golem (special: Shine), Pegasus (special: Takeoff). Made two at a time.

## How it works
- `rigs.js` cuts each creature into parts (feet, body, head, hat...) like a paper puppet and lists how each part moves in every frame. The shapes and colors come from the game's own art in `index.html`.
- `rigs-real.js` does the same for the realistic versions.
- `rigs-views.js` adds the front and back drawings (`views.front`, `views.back`); the side view faces left and is mirrored for right.
- `creatures/<name>.js` holds newer creatures (both styles and all views in one file).
- `creatures/shared-bodies.js` holds drawings several creatures share: the big-cat body and its moves, the horse body, feather wings, fluffy manes, seaweed ribbons. It loads before the creatures that use it.
- `maker.html` draws labeled posters. Open `sprites/maker.html?live` from the game site to watch them move.
- `export-sprites.js` saves the files: `node sprites/export-sprites.js gnome,jackalope` → `sprites/sheets/<key>.png`, plus posters and a preview GIF.

## Keeping the styles matching
- `STYLE-GUIDE.md` is the rule book for the Cute and Realistic sets (plus the planned size and age scales).
- `style-rules.js` holds the same rules as numbers.
- `node sprites/check-style.js /tmp/out` tests every creature and saves `lineup-cute.png` / `lineup-realistic.png`.
- The `art-director` agent (`.claude/agents/art-director.md`) runs all of that and reports what looks out of place.

People (same sheet layout, built with the shared `people/person.js` maker): Keeper (special: Feed), Fern (special: Guide), Guest short hair (special: Cheer), Guest long hair (special: Photo). Guest colors are CSS variables (--skin, --hair, --shirt, --sleeve, --sleeve-far) so the game can recolor each guest. Guest sun cap (special: Snack, ice cream cone; cap color --hat).

**In the game (v2.25.0):** `js/rig-sprites.js` loads these files in index.html and animates park creatures, guests and the Keeper live (4 directions, Idle/Walk/Run/Special). Main menu → 🎨 Art switches Cute / Realistic (saved on the device as `mm-art-style`). New creature files must also get a `<script>` tag in index.html. Since v2.31.0 the picture used in menus, the journal and the Wildlands is made from the first Idle frame, so no hand-drawn `<symbol>` is needed.
