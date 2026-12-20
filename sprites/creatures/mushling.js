/* =====================================================================
   MUSHLING  (cute + realistic, 4 directions)
   A little walking mushroom. Its face is on the stem, and its big cap
   bounces when it moves. Special move: Spore, a squash and a puff of
   glittery spores.
   ===================================================================== */

FX.spores = (x, y, s = 1) => [[-8, -2, 2.2], [-3, -8, 1.6], [4, -5, 2.4], [9, -10, 1.4], [0, -14, 1.8], [-10, -12, 1.2], [11, -2, 1.6]]
    .map(([dx, dy, r]) => `<circle cx="${x + dx * s}" cy="${y + dy * s}" r="${r * (0.7 + s * 0.3)}" fill="#f6e7a8" stroke="#b59a4a" stroke-width=".6" opacity=".9"/>`).join('');

RIG_DEFS += `
  <radialGradient id="r-cap" cx=".4" cy=".25" r=".85"><stop offset="0" stop-color="#ff8a7a"/><stop offset=".5" stop-color="#d9362f"/><stop offset="1" stop-color="#8e1d1d"/></radialGradient>
  <linearGradient id="r-stem" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff8ea"/><stop offset=".6" stop-color="#f0dfc0"/><stop offset="1" stop-color="#c9ad85"/></linearGradient>
  <linearGradient id="r-gills" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9d6b4"/><stop offset="1" stop-color="#b99a72"/></linearGradient>`;

const MUSH_FACING = {
    Idle: [
        { parts: { cap: { r: 0 } } },
        { body: { sy: 1.02 }, parts: { cap: { r: -2, dy: -0.5 }, armL: { r: -5 }, armR: { r: 5 } } },
        { body: { sy: 1.02 }, parts: { cap: { r: -1, dy: -0.5 } }, blink: true },
        { body: { sy: 0.99, sx: 1.01 }, parts: { cap: { r: 2 }, armL: { r: 3 }, armR: { r: -3 } } },
    ],
    Walk: [
        { body: { r: -4 }, parts: { footL: { dy: -3 }, armL: { r: 15 }, armR: { r: 8 }, cap: { r: 3 } } },
        { body: { dy: -1.5 }, parts: { cap: { dy: -1 } } },
        { body: { r: 4 },  parts: { footR: { dy: -3 }, armL: { r: -8 }, armR: { r: -15 }, cap: { r: -3 } } },
        { body: { dy: -1.5 }, parts: { cap: { dy: -1 } } },
    ],
    Run: [
        { body: { r: -6, sy: 0.95 }, parts: { footL: { dy: -5 }, armL: { r: 30 }, armR: { r: 15 }, cap: { r: 6, dy: 1 } }, fx: [['dust', 46, 61, 0.6]] },
        { body: { dy: -5, sy: 1.05 }, parts: { footL: { dy: -2 }, footR: { dy: -2 }, cap: { dy: -2, sy: 0.94 } } },
        { body: { r: 6, sy: 0.95 },  parts: { footR: { dy: -5 }, armL: { r: -15 }, armR: { r: -30 }, cap: { r: -6, dy: 1 } }, fx: [['dust', 12, 61, 0.6]] },
        { body: { dy: -5, sy: 1.05 }, parts: { footL: { dy: -2 }, footR: { dy: -2 }, cap: { dy: -2, sy: 0.94 } } },
    ],
    Spore: [
        { body: { sy: 0.86, sx: 1.08 }, parts: { cap: { dy: 2, sy: 1.05 }, armL: { r: -20 }, armR: { r: 20 } }, blink: true },
        { body: { dy: -2, sy: 1.08, sx: 0.95 }, parts: { cap: { dy: -4, sy: 0.88, sx: 1.06 }, armL: { r: 30 }, armR: { r: -30 } }, fx: [['spores', 32, 18, 0.7]] },
        { body: { sy: 1.0 }, parts: { cap: { dy: -1 } }, fx: [['spores', 32, 12, 1.3], ['glow', 32, 10, 12, '#f6e7a8', 0.6]] },
        { body: { sy: 1.0 }, parts: { cap: { r: 2 } }, fx: [['spores', 32, 6, 1.8], ['sparkle', 10, 18, '#f6e7a8', 0.8], ['sparkle', 54, 14, '#f6e7a8', 0.7]] },
    ],
};
const MUSH_SIDE = JSON.parse(JSON.stringify(MUSH_FACING));
MUSH_SIDE.Walk = [
    { body: { r: -4 }, parts: { footL: { dx: -4, dy: -3 }, armL: { r: 18 }, armR: { r: -12 }, cap: { r: 4 } } },
    { body: { dy: -1.5, r: -2 }, parts: { cap: { dy: -1 } } },
    { body: { r: -1 }, parts: { footR: { dx: -4, dy: -3 }, armL: { r: -12 }, armR: { r: 18 }, cap: { r: 1 } } },
    { body: { dy: -1.5, r: -2 }, parts: { cap: { dy: -1 } } },
];
MUSH_SIDE.Run = [
    { body: { r: -12 }, parts: { footL: { dx: -6, dy: -4 }, armL: { r: 40 }, armR: { r: -30 }, cap: { r: 12 } }, fx: [['dust', 50, 61, 0.6]] },
    { body: { r: -12, dy: -4 }, parts: { cap: { r: 16, sy: 0.94 } }, fx: [['speed', 58, 34]] },
    { body: { r: -12 }, parts: { footR: { dx: -6, dy: -4 }, armL: { r: -30 }, armR: { r: 40 }, cap: { r: 12 } }, fx: [['dust', 50, 61, 0.6]] },
    { body: { r: -12, dy: -4 }, parts: { cap: { r: 16, sy: 0.94 } }, fx: [['speed', 58, 34]] },
];

/* ---------- CUTE mushling ---------- */
const MC = '#2b2140';
const DOTS = `<circle cx="20" cy="22" r="3.5" fill="#fff"/><circle cx="33" cy="17" r="3" fill="#fff"/><circle cx="45" cy="23" r="3.8" fill="#fff"/><circle cx="27" cy="28" r="2" fill="#fff"/><circle cx="40" cy="29.5" r="1.8" fill="#fff"/>`;
const CAP = `<path d="M8 31 C8 12 56 12 56 31 C56 36 8 36 8 31 Z" fill="url(#v-e5484d)"/>`;
const MUSH_EYES = (a, b) => ({
    open: `<circle cx="${a}" cy="41" r="2" fill="${MC}"/>` + (b ? `<circle cx="${b}" cy="41" r="2" fill="${MC}"/>` : ''),
    shut: `<path d="M${a - 2} 41.4 Q${a} 43 ${a + 2} 41.4${b ? ` M${b - 2} 41.4 Q${b} 43 ${b + 2} 41.4` : ''}" stroke="${MC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` });
RIGS.mushling = { name: 'Mushling', color: '#d63a33', special: 'Spore', feet: [32, 60], parts: [], poses: MUSH_FACING };
RIGS.mushling.views = {
    front: {
        feet: [32, 60], poses: MUSH_FACING,
        parts: [
            { id: 'footL', pivot: [25, 56], svg: `<ellipse cx="25" cy="56" rx="5.5" ry="3.2" fill="url(#v-c96f3a)"/>` },
            { id: 'footR', pivot: [39, 56], svg: `<ellipse cx="39" cy="56" rx="5.5" ry="3.2" fill="url(#v-c96f3a)"/>` },
            { id: 'armL', pivot: [20, 40], svg: `<path d="M20 40 L14 46" fill="none"/>` },
            { id: 'armR', pivot: [44, 40], svg: `<path d="M44 40 L50 46" fill="none"/>` },
            { id: 'stem', pivot: [32, 54], svg: `<rect x="20" y="29" width="24" height="25" rx="11" fill="url(#v-fff1dc)"/>`,
              over: `<path d="M29.5 45.5 Q32 47.5 34.5 45.5" stroke="${MC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
                     <circle cx="24.5" cy="44" r="2" fill="#ff9fb0" opacity=".6"/><circle cx="39.5" cy="44" r="2" fill="#ff9fb0" opacity=".6"/>`,
              eyes: MUSH_EYES(28, 36) },
            { id: 'cap', parent: 'stem', pivot: [32, 32], svg: CAP, shine: DOTS },
        ],
    },
    side: {
        feet: [32, 60], poses: MUSH_SIDE,
        parts: [
            { id: 'armR', pivot: [40, 40], svg: `<path d="M40 40 L47 45" fill="none"/>` },
            { id: 'footR', pivot: [37, 56], svg: `<ellipse cx="37" cy="56" rx="5.5" ry="3.2" fill="url(#v-c96f3a)"/>` },
            { id: 'footL', pivot: [27, 56], svg: `<ellipse cx="27" cy="56.4" rx="6" ry="3.2" fill="url(#v-c96f3a)"/>` },
            { id: 'stem', pivot: [32, 54], svg: `<rect x="21" y="29" width="22" height="25" rx="10.5" fill="url(#v-fff1dc)"/>`,
              over: `<path d="M22.6 45.6 Q24.6 47.2 26.6 45.6" stroke="${MC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
                     <circle cx="30.5" cy="44" r="2" fill="#ff9fb0" opacity=".6"/>`,
              eyes: MUSH_EYES(25) },
            { id: 'cap', parent: 'stem', pivot: [32, 32], svg: `<g transform="translate(2 0)">${CAP}</g>`, shine: `<g transform="translate(2 0)">${DOTS}</g>` },
            { id: 'armL', pivot: [25, 42], svg: `<path d="M25 42 L18 46" fill="none"/>` },
        ],
    },
    back: {
        feet: [32, 60], poses: MUSH_FACING,
        parts: [
            { id: 'footL', pivot: [25, 56], svg: `<ellipse cx="25" cy="56" rx="5.5" ry="3.2" fill="url(#v-c96f3a)"/>` },
            { id: 'footR', pivot: [39, 56], svg: `<ellipse cx="39" cy="56" rx="5.5" ry="3.2" fill="url(#v-c96f3a)"/>` },
            { id: 'stem', pivot: [32, 54], svg: `<rect x="20" y="29" width="24" height="25" rx="11" fill="url(#v-fff1dc)"/>`,
              over: `<path d="M27 40 q-1 6 0 10 M37 40 q1 6 0 10" stroke="#e8d6b8" stroke-width="1.6" fill="none" stroke-linecap="round"/>` },
            { id: 'cap', parent: 'stem', pivot: [32, 32], svg: CAP,
              shine: `<circle cx="22" cy="23" r="3.2" fill="#fff"/><circle cx="35" cy="18" r="3.6" fill="#fff"/><circle cx="44" cy="25" r="2.6" fill="#fff"/><circle cx="30" cy="27" r="1.8" fill="#fff"/>` },
            { id: 'armL', pivot: [20, 40], svg: `<path d="M20 40 L14 46" fill="none"/>` },
            { id: 'armR', pivot: [44, 40], svg: `<path d="M44 40 L50 46" fill="none"/>` },
        ],
    },
};

/* ---------- REALISTIC mushling ---------- */
const MR = '#3a2416';
const R_CAP = (dx = 0) => `<g transform="translate(${dx} 0)">
    <path d="M7.4 31.4 C6.6 20 17 11.6 32 11.6 C47 11.6 57.4 20 56.6 31.4 C52 33.6 12 33.6 7.4 31.4 Z" fill="url(#r-cap)"/></g>`;
const R_WARTS = (dx = 0) => `<g transform="translate(${dx} 0)" fill="#fff6e6" stroke="#c9ad85" stroke-width=".6">
    <path d="M17 20.6 l2.4 -1.6 2.6 .8 .6 2.4 -2 1.8 -2.8 -.4 Z"/><path d="M30.4 15.6 l2.6 -1 2.4 1.2 -.2 2.4 -2.6 1 -2.2 -1.4 Z"/>
    <path d="M43 20.4 l3 -.6 2 1.8 -.8 2.6 -2.8 .4 -1.8 -2 Z"/><path d="M24.6 26.6 l1.8 -.8 1.6 1 -.4 1.6 -1.8 .4 Z"/>
    <path d="M38.4 27.4 l1.6 -.8 1.6 .8 -.2 1.6 -1.8 .4 Z"/><path d="M11.6 27 l1.4 -.6 1.2 .8 -.4 1.2 -1.4 .2 Z"/><path d="M50.6 27 l1.4 -.4 1 1 -.6 1.2 -1.4 0 Z"/></g>
    <path d="M${14 + dx} 20 C${20 + dx} 14 ${28 + dx} 12.6 ${34 + dx} 12.8" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
const R_GILLS = `<path d="M10 31.6 C14 35.4 50 35.4 54 31.6 C50 33 14 33 10 31.6 Z" fill="url(#r-gills)"/>
    <path d="M16 33 l1 1.4 M22 33.6 l.6 1.6 M28 33.8 v1.6 M36 33.8 v1.6 M42 33.6 l-.6 1.6 M48 33 l-1 1.4" stroke="#8a6e4c" stroke-width=".6"/>`;
const R_STEM = (x = 21, w = 22) => `<path d="M${x + 2} 33 C${x + 1} 40 ${x} 47 ${x + 1} 53 C${x + 4} 55.6 ${x + w - 4} 55.6 ${x + w - 1} 53 C${x + w} 47 ${x + w - 1} 40 ${x + w - 2} 33 Z" fill="url(#r-stem)"/>`;
const R_SKIRT = (x = 21, w = 22) => `<path d="M${x + 1.4} 37.4 C${x + 6} 40 ${x + w - 6} 40 ${x + w - 1.4} 37.4 L${x + w - 0.6} 40.4 C${x + w - 6} 43 ${x + 6} 43 ${x + 0.6} 40.4 Z" fill="#fff6e6"/>`;
const R_ROOTFOOT = (id, x) => ({ id, pivot: [x, 56], svg: `
    <path d="M${x - 5.4} 58.6 C${x - 5} 54.6 ${x + 5} 54.6 ${x + 5.4} 58.6 C${x + 3} 60 ${x - 3} 60 ${x - 5.4} 58.6 Z" fill="url(#r-gills)"/>
    <path d="M${x - 4} 59.4 l-1.6 1.4 M${x + 4} 59.4 l1.6 1.4 M${x} 60 v1.4" stroke="${MR}" stroke-width="1"/>` });
const R_ROOTARM = (id, x, side) => ({ id, pivot: [x, 44], svg: `
    <path d="M${x} 44 C${x + side * 3} 46 ${x + side * 5} 48 ${x + side * 6} 51" fill="none" stroke-width="3"/>
    <path d="M${x} 44 C${x + side * 3} 46 ${x + side * 5} 48 ${x + side * 6} 51" fill="none" stroke="#e9d6b4" stroke-width="1.4"/>
    <path d="M${x + side * 6} 51 l${side * 1.6} .4 M${x + side * 6} 51 l${side * 0.4} 1.8" stroke="${MR}" stroke-width=".9" stroke-linecap="round"/>` });
const R_MUSH_EYES = (xs) => ({
    open: xs.map(x => `<ellipse cx="${x}" cy="45" rx="1.6" ry="2" fill="url(#r-eye)" stroke="${MR}" stroke-width=".8"/><circle cx="${x - 0.5}" cy="44.3" r=".55" fill="#fff"/>`).join(''),
    shut: `<path d="${xs.map(x => `M${x - 1.8} 45.2 Q${x} 46.6 ${x + 1.8} 45.2`).join(' ')}" stroke="${MR}" stroke-width="1" fill="none" stroke-linecap="round"/>` });

RIGS['mushling-real'] = { name: 'Mushling', style: 'Realistic', color: '#a8231f', special: 'Spore', outline: MR, stroke: 1.6, feet: [32, 60], parts: [], poses: MUSH_FACING };
RIGS['mushling-real'].views = {
    front: {
        feet: [32, 60], poses: MUSH_FACING,
        parts: [
            R_ROOTFOOT('footL', 26), R_ROOTFOOT('footR', 38),
            R_ROOTARM('armL', 22.4, -1), R_ROOTARM('armR', 41.6, 1),
            { id: 'stem', pivot: [32, 54], svg: R_STEM() + R_SKIRT(),
              over: `<path d="M26 44 q-.6 5 .4 9 M38 44 q.6 5 -.4 9 M31 47 v6" stroke="#d9c4a0" stroke-width=".7" fill="none" stroke-linecap="round"/>
                     <path d="M30.8 49 Q32 49.8 33.2 49" stroke="#8a5a3a" stroke-width=".9" fill="none" stroke-linecap="round"/>
                     <ellipse cx="26.4" cy="47.6" rx="1.6" ry="1" fill="#ec8f86" opacity=".45"/><ellipse cx="37.6" cy="47.6" rx="1.6" ry="1" fill="#ec8f86" opacity=".45"/>`,
              eyes: R_MUSH_EYES([28.6, 35.4]) },
            { id: 'cap', parent: 'stem', pivot: [32, 32], svg: R_CAP() + R_GILLS, shine: R_WARTS() },
        ],
    },
    side: {
        feet: [32, 60], poses: MUSH_SIDE,
        parts: [
            R_ROOTARM('armR', 40, 1),
            R_ROOTFOOT('footR', 37), R_ROOTFOOT('footL', 27.4),
            { id: 'stem', pivot: [32, 54], svg: R_STEM(22, 20) + R_SKIRT(22, 20),
              over: `<path d="M34 44 q.6 5 -.4 9" stroke="#d9c4a0" stroke-width=".7" fill="none" stroke-linecap="round"/>
                     <path d="M23.6 49 Q24.8 49.8 26 49" stroke="#8a5a3a" stroke-width=".9" fill="none" stroke-linecap="round"/>
                     <ellipse cx="30" cy="47.6" rx="1.6" ry="1" fill="#ec8f86" opacity=".45"/>`,
              eyes: R_MUSH_EYES([26]) },
            { id: 'cap', parent: 'stem', pivot: [32, 32], svg: R_CAP(2) + `<g transform="translate(2 0)">${R_GILLS}</g>`, shine: R_WARTS(2) },
            R_ROOTARM('armL', 24, -1),
        ],
    },
    back: {
        feet: [32, 60], poses: MUSH_FACING,
        parts: [
            R_ROOTFOOT('footL', 26), R_ROOTFOOT('footR', 38),
            { id: 'stem', pivot: [32, 54], svg: R_STEM() + R_SKIRT(),
              over: `<path d="M27 44 q-.6 5 .4 9 M32 44 v10 M37 44 q.6 5 -.4 9" stroke="#d9c4a0" stroke-width=".7" fill="none" stroke-linecap="round"/>` },
            { id: 'cap', parent: 'stem', pivot: [32, 32], svg: R_CAP() + R_GILLS, shine: R_WARTS() },
            R_ROOTARM('armL', 22.4, -1), R_ROOTARM('armR', 41.6, 1),
        ],
    },
};
