# Mythic Menagerie: creature art style guide

Every creature comes in two looks. The rule of thumb: **all Cute creatures should look like they came from the same box of stickers, and all Realistic creatures should look like pages from the same storybook.** A new creature should never be the odd one out in its set.

The `art-director` agent (`.claude/agents/art-director.md`) uses this file, `style-rules.js` and `check-style.js` to keep both sets matching.

---

## 1. Cute (the original look)

| Thing | Rule |
|---|---|
| Outline | `#2b2140` (dark plum), width **2.5** (2 for wings or tiny bits) |
| Colors | The game's shaded colors `url(#v-xxxxxx)` from `index.html`. Few colors per creature (3-5), bright and friendly |
| Shading | Only what the `v-` gradients give (light on top, darker below). No fur strokes |
| Proportions | Chibi: the head is about **40-50%** of the height. Short, stubby limbs or none |
| Eyes | Solid dark dots (`r` 1.8-2.7), at most one small white shine. Blinks are a curved line |
| Faces | Pink cheek circles (`#ff9fb0`, opacity .6) on anything with a face |
| Size in frame | Adult fills about **50-60 units** of the 64-unit grid on its longer side (tall creatures by height, low wide ones like beetles by width), feet on **y 59-62** |
| Shapes | Round, simple, chunky: circles, ellipses, soft paths. No thin spiky details |

## 2. Realistic (the unlockable look)

| Thing | Rule |
|---|---|
| Outline | A **warm dark** that suits the creature (`#3a2416` fur, `#2c1d18` gnome, `#3a2238` fairy, `#2c2416` dryad, `#1f3550` ice, `#2a1712` lava, `#123c3a` spirit-teal...), width **1.5-1.8** |
| Colors | Soft gradients `url(#r-xxxx)` defined in `RIG_DEFS`: light on top, dark underneath. Reuse existing ones (`r-fur`, `r-skin`, `r-cream`, `r-leaf`...) before adding new ones |
| Shading | Add texture lines: fur strokes, cloth folds, bark lines, beard strands (thin, `.7-1` wide, a darker shade of the base color) and one soft white highlight on the top edge |
| Proportions | Still a little cute, but natural: head about **25-35%** of the height. Real joints: legs, paws, arms, hands, long hare feet |
| Eyes | Coloured iris (`r-eye`, `r-iris`, `r-iris-green`...) with a dark ring and a white shine. Lashes or brows where they fit |
| Anatomy | Limbs that bend like the real animal (see the jackalope's back leg kicking out when running) |
| Size in frame | Same as Cute: about **50-60 units** tall, feet on **y 59-62**, so swapping styles never makes a creature jump in size |

## 3. Rules for both

- **Sheet layout:** 4 frames across, 16 rows: Down, Left, Right, Up blocks, each with Idle, Walk, Run, Special. 128 px frames, transparent.
- **Directions:** the side view faces **left**; right is a mirror. Front (`views.front`) and back (`views.back`) are separate drawings.
- **Moves:** Idle has a blink (frame 3). Walk alternates feet. Run leans forward (side) or bobs (front/back) with dust, leaves or sparkles. Special is the creature's signature move.
- **Effects** come from the shared `FX` list (dust, speed, sparkle, glow, burst, leaf...), and look the same on every creature.
- **Shadow:** soft plum ellipse under the feet that shrinks when the creature is in the air. Never draw your own.
- **Light** comes from the **top left**.
- **Keep it original:** no copying characters from other games or shows.

## 4. Sizes and ages (sizes built in v2.38.0, ages still planned)

Sprites are always drawn as a full-size **adult filling the frame**. The game scales them when drawing, using two numbers:

**Adult size** (how tall it stands, in **people**: 1 = a guest). The game reads `CREATURE_SIZES` in `js/data.js`; `style-rules.js` keeps a copy for the checker.

| Size | Height | Creatures |
|---|---|---|
| Tiny | 0.5 | Gnome, Fairy, Mushling, Wisp, Glassback Skink, Shellsprite, Hob, Kappa |
| Small | 0.75 | Jackalope, Cinder Beetle, Frostling, Imp, Mirage Fox |
| Medium | 1.0 | Dryad, Selkie, Púca, Phoenix, Moonmoth, Barghest |
| Large | 1.6 | Unicorn, Yeti, Centaur, Snow Lion, Griffin, Kelpie, Sphinx, Crystal Golem, Pegasus |
| Huge | 3.0 | Dragon, Kraken |

**Age** (multiplied by the adult size):

| Age | Scale | Looks |
|---|---|---|
| Baby | 0.30 | Bigger head and eyes, stubby legs |
| Child | 0.50 | A bit less round |
| Teen | 0.75 | Close to adult, lankier |
| Adult | 1.00 | As drawn |

So a baby Dragon would be 3 × 0.30 = **0.9** people, a little bigger than an adult Jackalope (0.75), and an adult Dragon is 6 times bigger than a Gnome.

Notes for later: babies may get their own drawings (bigger heads), and Huge creatures may need 256 px frames so they stay sharp when drawn big.
