/* =====================================================================
   DRYAD  (cute + realistic, 4 directions)
   A forest spirit. She walks slowly on little root feet, her leafy hair
   sways, and her special move is Cast: she lifts her branch arms and makes
   leaves swirl until a flower blooms.
   ===================================================================== */

// a single little leaf (x, y, turn in degrees, color)
FX.leaf = (x, y, r = 0, c = '#7bd17f') =>
    `<path transform="translate(${x} ${y}) rotate(${r})" d="M-3.4 0 C-2 -2.4 2 -2.4 3.4 0 C2 2.4 -2 2.4 -3.4 0 Z M-3.4 0 H3" fill="${c}" stroke="#2f5e2a" stroke-width=".8"/>`;
FX.leaves = (x, y, t = 0) => [0, 90, 180, 270].map((a, i) => {
    const rad = (a + t * 90) * Math.PI / 180;
    return FX.leaf(x + Math.cos(rad) * 11, y + Math.sin(rad) * 6, a + t * 90, i % 2 ? '#a8e07a' : '#5fb84a');
}).join('');
FX.bloom = (x, y) => `<g transform="translate(${x} ${y})" stroke="#2b2140" stroke-width="1">
    ${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-3.6" rx="2.4" ry="3.4" transform="rotate(${a})" fill="#ff9fc8"/>`).join('')}
    <circle r="2" fill="#ffe066"/></g>`;

RIG_DEFS += `
  <linearGradient id="r-dryskin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef6d6"/><stop offset=".6" stop-color="#d3e4a8"/><stop offset="1" stop-color="#aac27c"/></linearGradient>
  <linearGradient id="r-bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b58457"/><stop offset=".5" stop-color="#8a5e38"/><stop offset="1" stop-color="#5a3a20"/></linearGradient>
  <linearGradient id="r-leaf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a6e07e"/><stop offset=".55" stop-color="#5fb84a"/><stop offset="1" stop-color="#357a35"/></linearGradient>
  <linearGradient id="r-leafdark" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5aa84a"/><stop offset="1" stop-color="#2b5e2a"/></linearGradient>
  <linearGradient id="r-hairbrown" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a06a3c"/><stop offset=".5" stop-color="#7a4a26"/><stop offset="1" stop-color="#4d2e17"/></linearGradient>
  <radialGradient id="r-iris-green" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#b6ec7c"/><stop offset=".6" stop-color="#4f9a2e"/><stop offset="1" stop-color="#244d16"/></radialGradient>`;

/* ---------- moves (front/back share one set, the side view has its own) ---------- */
const DRYAD_POSES_FACING = {
    Idle: [
        { parts: { hair: { r: 0 }, armL: { r: 0 }, armR: { r: 0 } } },
        { body: { sy: 1.015 }, parts: { hair: { r: -2 }, armL: { r: -4 }, armR: { r: 3 }, hairBack: { r: -2 } } },
        { body: { sy: 1.02 }, parts: { hair: { r: -1 }, armL: { r: -3 }, armR: { r: 4 } }, blink: true },
        { body: { sy: 1.005 }, parts: { hair: { r: 2 }, armL: { r: 2 }, armR: { r: -2 }, hairBack: { r: 2 } } },
    ],
    Walk: [
        { body: { r: -3 },   parts: { rootL: { dy: -2.5 }, legL: { dy: -2.5 }, armL: { r: 10 }, armR: { r: 6 }, hair: { r: 2 }, hairBack: { r: 2 } } },
        { body: { dy: -1 } },
        { body: { r: 3 },    parts: { rootR: { dy: -2.5 }, legR: { dy: -2.5 }, armL: { r: -6 }, armR: { r: -10 }, hair: { r: -2 }, hairBack: { r: -2 } } },
        { body: { dy: -1 } },
    ],
    Run: [
        { body: { r: -5, sy: 0.97 }, parts: { rootL: { dy: -4 }, legL: { dy: -4 }, armL: { r: 25 }, armR: { r: 12 }, hair: { r: 5 }, hairBack: { r: 5 } }, fx: [['leaf', 50, 30, 30]] },
        { body: { dy: -3, sy: 1.04 }, parts: { rootL: { dy: -1 }, rootR: { dy: -1 } }, fx: [['leaf', 54, 40, 80, '#a8e07a']] },
        { body: { r: 5, sy: 0.97 },  parts: { rootR: { dy: -4 }, legR: { dy: -4 }, armL: { r: -12 }, armR: { r: -25 }, hair: { r: -5 }, hairBack: { r: -5 } }, fx: [['leaf', 12, 30, -30]] },
        { body: { dy: -3, sy: 1.04 }, parts: { rootL: { dy: -1 }, rootR: { dy: -1 } }, fx: [['leaf', 10, 40, -80, '#a8e07a']] },
    ],
    // Cast: branch arms rise, leaves swirl around her, then a flower blooms at her feet
    Cast: [
        { body: { sy: 0.97 }, parts: { armL: { r: 25 }, armR: { r: -25 } }, blink: true },
        { body: { dy: -1, sy: 1.03 }, parts: { armL: { r: 55 }, armR: { r: -55 }, hair: { r: -2 } }, fx: [['leaves', 32, 34, 0]] },
        { body: { dy: -2, sy: 1.05 }, parts: { armL: { r: 70 }, armR: { r: -70 }, hair: { r: 2 } }, fx: [['leaves', 32, 30, 0.5], ['glow', 32, 30, 14, '#c9f7a8']] },
        { body: { sy: 1.0 }, parts: { armL: { r: 40 }, armR: { r: -40 } }, fx: [['bloom', 12, 57], ['bloom', 52, 58], ['sparkle', 32, 4, '#ffe66d']] },
    ],
};
const DRYAD_POSES_SIDE = {
    Idle: DRYAD_POSES_FACING.Idle,
    Walk: [
        { body: { r: -4 },   parts: { rootL: { dx: -4, dy: -2.5 }, legL: { r: 14 }, armL: { r: 14 }, armR: { r: -10 }, hair: { r: 3 }, hairBack: { r: 3 } } },
        { body: { dy: -1, r: -2 } },
        { body: { r: -1 },   parts: { rootR: { dx: -4, dy: -2.5 }, legR: { r: 14 }, armL: { r: -10 }, armR: { r: 14 }, hair: { r: -1 } } },
        { body: { dy: -1, r: -2 } },
    ],
    Run: [
        { body: { r: -12 }, parts: { rootL: { dx: -6, dy: -4 }, legL: { r: 25 }, legR: { r: -20 }, armL: { r: 40 }, armR: { r: -30 }, hair: { r: 10 }, hairBack: { r: 10 } }, fx: [['leaf', 52, 26, 30], ['dust', 48, 61, 0.6]] },
        { body: { r: -12, dy: -3 }, parts: { hair: { r: 12 }, hairBack: { r: 12 } }, fx: [['leaf', 56, 36, 80, '#a8e07a']] },
        { body: { r: -12 }, parts: { rootR: { dx: -6, dy: -4 }, legR: { r: 25 }, legL: { r: -20 }, armL: { r: -30 }, armR: { r: 40 }, hair: { r: 10 }, hairBack: { r: 10 } }, fx: [['leaf', 54, 22, 60], ['dust', 48, 61, 0.6]] },
        { body: { r: -12, dy: -3 }, parts: { hair: { r: 12 }, hairBack: { r: 12 } }, fx: [['leaf', 58, 40, 120, '#a8e07a']] },
    ],
    Cast: [
        { body: { sy: 0.97 }, parts: { armL: { r: 30 }, armR: { r: 20 } }, blink: true },
        { body: { dy: -1, sy: 1.03, r: 4 }, parts: { armL: { r: 70 }, armR: { r: 50 }, hair: { r: -2 } }, fx: [['leaves', 28, 34, 0]] },
        { body: { dy: -2, sy: 1.05, r: 6 }, parts: { armL: { r: 95 }, armR: { r: 70 } }, fx: [['leaves', 28, 30, 0.5], ['glow', 28, 30, 14, '#c9f7a8']] },
        { body: { sy: 1.0 }, parts: { armL: { r: 50 }, armR: { r: 30 } }, fx: [['bloom', 10, 57], ['bloom', 50, 58], ['sparkle', 30, 4, '#ffe66d']] },
    ],
};

/* ---------- CUTE dryad ---------- */
// The cute dryad's big leafy hair would hide her arms if she lifted them high,
// so her Cast keeps the branches out to the sides instead.
const armCast = (a, b) => JSON.parse(JSON.stringify(a)).map((f, i) => ({ ...f, parts: { ...f.parts, ...b[i] } }));
const DRYAD_CUTE_FACING = { ...DRYAD_POSES_FACING, Cast: armCast(DRYAD_POSES_FACING.Cast,
    [{ armL: { r: 10 }, armR: { r: -10 } }, { armL: { r: 25 }, armR: { r: -25 } }, { armL: { r: 32 }, armR: { r: -32 } }, { armL: { r: 18 }, armR: { r: -18 } }]) };
const DRYAD_CUTE_SIDE = { ...DRYAD_POSES_SIDE, Cast: armCast(DRYAD_POSES_SIDE.Cast,
    [{ armL: { r: 8 } }, { armL: { r: 20 } }, { armL: { r: 28 } }, { armL: { r: 14 } }]) };
const DC = '#2b2140';
const CANOPY = `<path d="M14 30 C7 16 20 4 32 6 C44 4 57 16 50 30 C55 39 46 45 42 41 L22 41 C18 45 9 39 14 30 Z" fill="url(#v-5fb84a)"/>`;
const CANOPY_TOP = `<path d="M20 14 Q26 10 30 13 M38 11 Q44 11 46 16" stroke="#a8e07a" stroke-width="2" fill="none" stroke-linecap="round"/>`;
const FLOWER = (x, y) => `<circle cx="${x}" cy="${y}" r="3.4" fill="#ff9fc8" stroke="${DC}" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="1.2" fill="#ffe066"/>`;
const ROOTS = (xl, xr) => [
    { id: 'rootL', pivot: [xl, 59], svg: `<ellipse cx="${xl}" cy="59.6" rx="4.2" ry="2.3" fill="url(#v-9c6b3e)"/>` },
    { id: 'rootR', pivot: [xr, 59], svg: `<ellipse cx="${xr}" cy="59.6" rx="4.2" ry="2.3" fill="url(#v-9c6b3e)"/>` },
];
const BARK_LINES = `<path d="M28 44 L27 56 M34 43 L36 57 M39 47 L40 54" stroke="#6b4422" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/>`;

RIGS.dryad = { name: 'Dryad', color: '#3f8f3a', special: 'Cast', feet: [32, 61], parts: [], poses: DRYAD_POSES_FACING };
RIGS.dryad.views = {
    front: {
        feet: [32, 61], poses: DRYAD_CUTE_FACING,
        parts: [
            ...ROOTS(26, 38),
            { id: 'trunk', pivot: [32, 58], svg: `<path d="M24 38 L40 38 L45 58 Q32 62 19 58 Z" fill="url(#v-9c6b3e)"/>`, over: BARK_LINES },
            { id: 'head', pivot: [32, 38], svg: `<circle cx="32" cy="27" r="10.5" fill="url(#v-e4f0c0)"/>`,
              over: `<path d="M29.5 31.5 Q32 33.5 34.5 31.5" stroke="${DC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
                     <circle cx="25" cy="30" r="2" fill="#ff9fb0" opacity=".6"/><circle cx="39" cy="30" r="2" fill="#ff9fb0" opacity=".6"/>`,
              eyes: { open: `<circle cx="28" cy="27" r="1.9" fill="${DC}"/><circle cx="36" cy="27" r="1.9" fill="${DC}"/>`,
                      shut: `<path d="M26.2 27.4 Q28 29 29.8 27.4 M34.2 27.4 Q36 29 37.8 27.4" stroke="${DC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
            { id: 'hair', parent: 'head', behind: true, pivot: [32, 32], svg: CANOPY, over: CANOPY_TOP + FLOWER(45, 15) },
            { id: 'armL', pivot: [23, 42], svg: `<path d="M23 43 L12 36 L8 30 M12 36 L7 38" fill="none"/><ellipse cx="8" cy="29" rx="3.5" ry="2.5" fill="url(#v-5fb84a)"/>` },
            { id: 'armR', pivot: [41, 42], svg: `<path d="M41 43 L52 36 L56 30 M52 36 L57 38" fill="none"/><ellipse cx="56" cy="29" rx="3.5" ry="2.5" fill="url(#v-5fb84a)"/>` },
        ],
    },
    side: {
        feet: [32, 61], poses: DRYAD_CUTE_SIDE,
        parts: [
            { id: 'armR', pivot: [36, 42], svg: `<path d="M36 43 L47 38 L51 33" fill="none"/><ellipse cx="51.5" cy="32" rx="3.5" ry="2.5" fill="url(#v-5fb84a)"/>` },
            ...ROOTS(27, 37),
            { id: 'trunk', pivot: [32, 58], svg: `<path d="M25 38 L39 38 L43 58 Q32 61.5 21 58 Z" fill="url(#v-9c6b3e)"/>`, over: BARK_LINES },
            { id: 'head', pivot: [32, 38], svg: `<circle cx="30" cy="27" r="10.5" fill="url(#v-e4f0c0)"/>`,
              over: `<path d="M22.6 31.5 Q24.6 33 26.6 31.5" stroke="${DC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
                     <circle cx="29" cy="30" r="2" fill="#ff9fb0" opacity=".6"/>`,
              eyes: { open: `<circle cx="25" cy="27" r="1.9" fill="${DC}"/>`,
                      shut: `<path d="M23.2 27.4 Q25 29 26.8 27.4" stroke="${DC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
            { id: 'hair', parent: 'head', behind: true, pivot: [34, 32], svg: `<g transform="translate(4 0)">${CANOPY}</g>`, over: `<g transform="translate(4 0)">${CANOPY_TOP}</g>${FLOWER(48, 16)}` },
            { id: 'armL', pivot: [28, 42], svg: `<path d="M28 43 L17 40 L12 35 M17 40 L13 44" fill="none"/><ellipse cx="11.5" cy="34" rx="3.5" ry="2.5" fill="url(#v-5fb84a)"/>` },
        ],
    },
    back: {
        feet: [32, 61], poses: DRYAD_CUTE_FACING,
        parts: [
            ...ROOTS(26, 38),
            { id: 'trunk', pivot: [32, 58], svg: `<path d="M24 38 L40 38 L45 58 Q32 62 19 58 Z" fill="url(#v-9c6b3e)"/>`,
              over: `<path d="M27 42 L26 56 M32 41 L32 58 M37 42 L39 56" stroke="#6b4422" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/>` },
            { id: 'head', pivot: [32, 38], svg: `<circle cx="32" cy="27" r="10.5" fill="url(#v-e4f0c0)"/>` },
            { id: 'hair', parent: 'head', pivot: [32, 32], svg: CANOPY,
              over: `<path d="M20 20 Q26 16 30 19 M36 17 Q42 16 45 21 M24 32 Q32 36 40 32" stroke="#a8e07a" stroke-width="2" fill="none" stroke-linecap="round"/>${FLOWER(19, 15)}` },
            { id: 'armL', pivot: [23, 42], svg: `<path d="M23 43 L12 36 L8 30 M12 36 L7 38" fill="none"/><ellipse cx="8" cy="29" rx="3.5" ry="2.5" fill="url(#v-5fb84a)"/>` },
            { id: 'armR', pivot: [41, 42], svg: `<path d="M41 43 L52 36 L56 30 M52 36 L57 38" fill="none"/><ellipse cx="56" cy="29" rx="3.5" ry="2.5" fill="url(#v-5fb84a)"/>` },
        ],
    },
};

/* ---------- REALISTIC dryad ---------- */
const DR = '#2c2416';
const TWIGS = (dx = 0) => `<g transform="translate(${dx} 0)">
    <path d="M27.4 15 L24.6 9.6 L21.4 7.6 M24.6 9.6 L24 5.4 M36.6 15 L39.4 9.6 L42.6 7.6 M39.4 9.6 L40 5.4" stroke="${DR}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M27.4 15 L24.6 9.6 L21.4 7.6 M24.6 9.6 L24 5.4 M36.6 15 L39.4 9.6 L42.6 7.6 M39.4 9.6 L40 5.4" stroke="url(#r-bark)" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${FX.leaf(21, 7, -30, '#8fd16a')}${FX.leaf(43, 7, 30, '#8fd16a')}</g>`;
const R_FLOWER = (x, y) => `<g transform="translate(${x} ${y}) scale(.7)" stroke="${DR}" stroke-width="1">
    ${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-3.2" rx="2.2" ry="3.2" transform="rotate(${a})" fill="#ffd1e6"/>`).join('')}<circle r="1.8" fill="#ffd34d"/></g>`;
const LEAF_HEM = `<path d="M22 52 L24.4 49 L26.2 53.6 L28.6 50 L31 54.4 L33.4 50 L35.8 53.6 L38.2 49 L42 52 L40.6 47 L23.4 47 Z" fill="url(#r-leafdark)"/>`;
const R_LEG = (id, x) => ({ id, pivot: [x, 50], svg: `
    <path d="M${x - 1.6} 49 L${x + 1.6} 49 L${x + 1.3} 57.6 L${x - 1.3} 57.6 Z" fill="url(#r-bark)"/>
    <path d="M${x - 3.6} 59.8 C${x - 3} 57.4 ${x + 3} 57.4 ${x + 3.6} 59.8 Z M${x - 3.6} 59.8 l-1.2 1 M${x + 3.6} 59.8 l1.2 1" fill="url(#r-bark)"/>` });
const R_ARM = (id, side) => {
    // side = -1 for her right (our left), +1 for her left (our right)
    const sx = 32 + side * 5.4;
    return { id, pivot: [sx, 34], svg: `
        <path d="M${sx} 33.4 C${sx + side * 3} 36 ${sx + side * 4.4} 40 ${sx + side * 4.6} 44 L${sx + side * 2.8} 44.4 C${sx + side * 2.4} 41 ${sx + side * 1.2} 38 ${sx - side * 1} 35.6 Z" fill="url(#r-bark)"/>
        <path d="M${sx + side * 3.7} 44 C${sx + side * 6} 45.6 ${sx + side * 5.6} 49.6 ${sx + side * 3.6} 50.4 C${sx + side * 1.8} 49 ${sx + side * 2} 45.6 ${sx + side * 3.7} 44 Z" fill="url(#r-leaf)"/>` };
};

RIGS['dryad-real'] = { name: 'Dryad', style: 'Realistic', color: '#2f6b2c', special: 'Cast', outline: DR, stroke: 1.5, feet: [32, 61], parts: [], poses: DRYAD_POSES_FACING };
RIGS['dryad-real'].views = {
    front: {
        feet: [32, 61], poses: DRYAD_POSES_FACING,
        parts: [
            { id: 'hairBack', pivot: [32, 26], svg: `<path d="M23 21 C20.6 32 21 43 24.6 51 C27 49 37 49 39.4 51 C43 43 43.4 32 41 21 Z" fill="url(#r-hairbrown)"/>`,
              over: `${FX.leaf(23.4, 40, 70, '#8fd16a')}${FX.leaf(40.6, 44, 110, '#5fb84a')}${FX.leaf(24.6, 48, 90, '#5fb84a')}` },
            R_LEG('legL', 29.4), R_LEG('legR', 34.6),
            { id: 'dress', pivot: [32, 52], svg: `
                <path d="M27.4 32.4 C29.4 34 34.6 34 36.6 32.4 L37.4 40 C40.6 43 41.6 46 41.6 48 L22.4 48 C22.4 46 23.4 43 26.6 40 Z" fill="url(#r-leaf)"/>${LEAF_HEM}`,
              over: `<path d="M27 40 Q32 42 37 40 M29 35 q3 2 6 0" stroke="#357a35" stroke-width=".8" fill="none"/>
                     <path d="M25 44 q2 -2 4 0 M35 44 q2 -2 4 0 M30 46 q2 -2 4 0" stroke="#c4f0a0" stroke-width=".7" fill="none" opacity=".8"/>` },
            R_ARM('armL', -1), R_ARM('armR', 1),
            { id: 'head', pivot: [32, 32], svg: `
                <path d="M30.6 28.6 L33.4 28.6 L33.6 33 L30.4 33 Z" fill="url(#r-dryskin)"/>
                <path d="M25.2 22.6 L19.6 18.4 L25.4 26.6 Z" fill="url(#r-dryskin)"/>
                <path d="M38.8 22.6 L44.4 18.4 L38.6 26.6 Z" fill="url(#r-dryskin)"/>
                <ellipse cx="32" cy="23.4" rx="7.2" ry="8" fill="url(#r-dryskin)"/>
                <path d="M24.4 22.4 C24 15.6 28 13.2 32 13.2 C36 13.2 40 15.6 39.6 22.4 C37.4 18.4 34.6 17.2 32 18.4 C29.4 17.2 26.6 18.4 24.4 22.4 Z" fill="url(#r-hairbrown)"/>`,
              under: TWIGS(),
              over: `${R_FLOWER(37.4, 15.4)}${FX.leaf(27, 15.6, -20, '#a6e07e')}
                     <path d="M30.8 28.2 Q32 29 33.2 28.2" stroke="#7a5a3a" stroke-width=".9" fill="none" stroke-linecap="round"/>
                     <ellipse cx="27.4" cy="26.6" rx="1.6" ry="1" fill="#e9a07a" opacity=".45"/><ellipse cx="36.6" cy="26.6" rx="1.6" ry="1" fill="#e9a07a" opacity=".45"/>
                     <circle cx="26.6" cy="25" r=".35" fill="#7a9a4a"/><circle cx="37.4" cy="25" r=".35" fill="#7a9a4a"/>`,
              eyes: { open: `<ellipse cx="29" cy="23.6" rx="1.5" ry="1.9" fill="url(#r-iris-green)" stroke="${DR}" stroke-width=".8"/><circle cx="28.6" cy="23" r=".5" fill="#fff"/>
                             <ellipse cx="35" cy="23.6" rx="1.5" ry="1.9" fill="url(#r-iris-green)" stroke="${DR}" stroke-width=".8"/><circle cx="34.6" cy="23" r=".5" fill="#fff"/>`,
                      shut: `<path d="M27.4 23.8 Q29 25.2 30.6 23.8 M33.4 23.8 Q35 25.2 36.6 23.8" stroke="${DR}" stroke-width="1" fill="none" stroke-linecap="round"/>` } },
        ],
    },
    side: {
        feet: [32, 61], poses: DRYAD_POSES_SIDE,
        parts: [
            { id: 'armR', pivot: [33, 34], svg: R_ARM('x', 1).svg.replace(/url\(#r-bark\)/, '#6e4a2a') },
            R_LEG('legR', 33.4), R_LEG('legL', 30),
            { id: 'hairBack', pivot: [33, 26], svg: `<path d="M30 20 C33 30 36 42 40.4 50 C37 51 33 50 30.6 48 C29 40 28.6 30 28.6 22 Z" fill="url(#r-hairbrown)"/>`,
              over: `${FX.leaf(34.6, 40, 70, '#8fd16a')}${FX.leaf(38.6, 48, 100, '#5fb84a')}` },
            { id: 'dress', pivot: [32, 52], svg: `
                <path d="M28.4 32.4 C30 33.6 33.6 33.6 35 32.4 L35.8 40 C38.6 43 39.4 46 39.6 48 L24 48 C24 46 24.8 43 27.6 40 Z" fill="url(#r-leaf)"/>
                <path d="M23.6 52 L25.6 49 L27.6 53.4 L30 50 L32.4 54 L34.8 50 L37 53.4 L40 51 L39.4 47 L24.6 47 Z" fill="url(#r-leafdark)"/>`,
              over: `<path d="M28 40 Q31.6 42 35.6 40" stroke="#357a35" stroke-width=".8" fill="none"/>` },
            { id: 'head', pivot: [32, 32], svg: `
                <path d="M30.4 28.6 L33.2 28.6 L33.4 33 L30.2 33 Z" fill="url(#r-dryskin)"/>
                <ellipse cx="31" cy="23.4" rx="7" ry="8" fill="url(#r-dryskin)"/>
                <path d="M33 21.6 L39 16.4 L34.4 25.4 Z" fill="url(#r-dryskin)"/>
                <path d="M24.4 21 C24 15 28 13.2 32 13.2 C37.4 13.2 40 17 38.4 24.6 C37.6 28.4 35.6 30 34.4 29.4 C35 25 34.6 21.4 32.4 18.6 C29.4 19.6 26.8 20 24.4 21 Z" fill="url(#r-hairbrown)"/>`,
              under: `<g transform="translate(2 0)">${TWIGS()}</g>`,
              over: `${R_FLOWER(36.4, 16)}
                     <path d="M24.6 28.2 Q25.8 29 27 28.2" stroke="#7a5a3a" stroke-width=".9" fill="none" stroke-linecap="round"/>
                     <ellipse cx="29.6" cy="26.6" rx="1.6" ry="1" fill="#e9a07a" opacity=".45"/>`,
              eyes: { open: `<ellipse cx="26.6" cy="23.6" rx="1.3" ry="1.9" fill="url(#r-iris-green)" stroke="${DR}" stroke-width=".8"/><circle cx="26.2" cy="23" r=".5" fill="#fff"/>`,
                      shut: `<path d="M25 23.8 Q26.6 25.2 28.2 23.8" stroke="${DR}" stroke-width="1" fill="none" stroke-linecap="round"/>` } },
            { id: 'armL', pivot: [30.6, 34], svg: `
                <path d="M31.6 33.4 C28.6 36 27 40 26.6 44 L28.4 44.4 C28.8 41 30.2 38 32.4 35.6 Z" fill="url(#r-bark)"/>
                <path d="M27.4 44 C25 45.6 25.4 49.6 27.4 50.4 C29.2 49 29 45.6 27.4 44 Z" fill="url(#r-leaf)"/>` },
        ],
    },
    back: {
        feet: [32, 61], poses: DRYAD_POSES_FACING,
        parts: [
            R_LEG('legL', 29.4), R_LEG('legR', 34.6),
            { id: 'dress', pivot: [32, 52], svg: `
                <path d="M27.4 32.4 C29.4 34 34.6 34 36.6 32.4 L37.4 40 C40.6 43 41.6 46 41.6 48 L22.4 48 C22.4 46 23.4 43 26.6 40 Z" fill="url(#r-leaf)"/>${LEAF_HEM}` },
            R_ARM('armL', -1), R_ARM('armR', 1),
            { id: 'head', pivot: [32, 32], svg: `
                <path d="M25.2 22.6 L19.6 18.4 L25.4 26.6 Z" fill="url(#r-dryskin)"/>
                <path d="M38.8 22.6 L44.4 18.4 L38.6 26.6 Z" fill="url(#r-dryskin)"/>
                <ellipse cx="32" cy="23" rx="7.6" ry="8.4" fill="url(#r-hairbrown)"/>`,
              under: TWIGS(), over: R_FLOWER(26.6, 15.4) },
            // long hair hangs down her back, OVER the dress
            { id: 'hairBack', pivot: [32, 26], svg: `<path d="M24.4 24 C22.6 33 23 43 25.6 50 C28.6 48.4 35.4 48.4 38.4 50 C41 43 41.4 33 39.6 24 Z" fill="url(#r-hairbrown)"/>`,
              over: `<path d="M28 27 q-1 10 0 21 M32 26 v23 M36 27 q1 10 0 21" stroke="#a06a3c" stroke-width=".7" fill="none" opacity=".8"/>
                     ${FX.leaf(26.4, 36, 70, '#8fd16a')}${FX.leaf(37.4, 42, 110, '#5fb84a')}${FX.leaf(30, 46, 90, '#a6e07e')}` },
        ],
    },
};
