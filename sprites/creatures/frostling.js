/* =====================================================================
   FROSTLING  (cute + realistic, 4 directions)
   A little snow spirit. It toddles on stubby feet and its ice crown
   glints. Special move: Cast, arms up, snowflakes swirl, ice burst.
   ===================================================================== */

FX.snowflake = (x, y, s = 1, c = '#ffffff') => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#5aa6e0" stroke-width=".7" stroke-linecap="round">
    <path d="M0 -4 V4 M-3.5 -2 L3.5 2 M-3.5 2 L3.5 -2" stroke="#5aa6e0" stroke-width="2.4"/>
    <path d="M0 -4 V4 M-3.5 -2 L3.5 2 M-3.5 2 L3.5 -2" stroke="${c}" stroke-width="1.2"/></g>`;
FX.flurry = (x, y, t = 0) => [0, 120, 240].map(a => {
    const rad = (a + t * 120) * Math.PI / 180;
    return FX.snowflake(x + Math.cos(rad) * 13, y + Math.sin(rad) * 7, 0.8);
}).join('');

RIG_DEFS += `
  <linearGradient id="r-ice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4fbff"/><stop offset=".6" stop-color="#cfe9fb"/><stop offset="1" stop-color="#9cc8e8"/></linearGradient>
  <linearGradient id="r-crystal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8f8ff"/><stop offset=".5" stop-color="#8fd3ff"/><stop offset="1" stop-color="#3f8fd0"/></linearGradient>
  <linearGradient id="r-scarf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b8fe0"/><stop offset="1" stop-color="#2a4f9a"/></linearGradient>
  <radialGradient id="r-iris-ice" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#d6f3ff"/><stop offset=".55" stop-color="#4aa3e8"/><stop offset="1" stop-color="#1b4f8a"/></radialGradient>`;

const FROST_POSES = {
    Idle: [
        { body: { sy: 1.0 } },
        { body: { sy: 1.03, sx: 0.98 }, parts: { crown: { dy: -0.6 }, armL: { r: -6 }, armR: { r: 6 } }, fx: [['sparkle', 44, 10, '#ffffff', 0.6]] },
        { body: { sy: 1.03, sx: 0.98 }, parts: { crown: { dy: -0.6 } }, blink: true },
        { body: { sy: 0.99, sx: 1.01 }, parts: { armL: { r: 4 }, armR: { r: -4 } } },
    ],
    Walk: [
        { body: { r: -4 }, parts: { footL: { dy: -3 }, legL: { dy: -2.5 }, armL: { r: 14 }, armR: { r: 8 } } },
        { body: { dy: -2 } },
        { body: { r: 4 },  parts: { footR: { dy: -3 }, legR: { dy: -2.5 }, armL: { r: -8 }, armR: { r: -14 } } },
        { body: { dy: -2 } },
    ],
    Run: [
        { body: { r: -6, sy: 0.96 }, parts: { footL: { dy: -5 }, legL: { dy: -4 }, armL: { r: 30 }, armR: { r: 15 }, scarf: { r: 10 } }, fx: [['snowflake', 50, 56, 0.6]] },
        { body: { dy: -5, sy: 1.05 }, parts: { footL: { dy: -2 }, footR: { dy: -2 }, scarf: { r: 18 } } },
        { body: { r: 6, sy: 0.96 },  parts: { footR: { dy: -5 }, legR: { dy: -4 }, armL: { r: -15 }, armR: { r: -30 }, scarf: { r: 10 } }, fx: [['snowflake', 14, 56, 0.6]] },
        { body: { dy: -5, sy: 1.05 }, parts: { footL: { dy: -2 }, footR: { dy: -2 }, scarf: { r: 18 } } },
    ],
    Cast: [
        { body: { sy: 0.94, sx: 1.03 }, parts: { armL: { r: 20 }, armR: { r: -20 } }, blink: true },
        { body: { dy: -2, sy: 1.04 }, parts: { armL: { r: 45 }, armR: { r: -45 } }, fx: [['flurry', 32, 30, 0]] },
        { body: { dy: -3, sy: 1.06 }, parts: { armL: { r: 60 }, armR: { r: -60 } }, fx: [['flurry', 32, 28, 0.5], ['glow', 32, 26, 14, '#d6f3ff']] },
        { body: { sy: 1.0 }, parts: { armL: { r: 30 }, armR: { r: -30 } }, fx: [['snowflake', 8, 20, 1.2], ['snowflake', 56, 18, 1.1], ['snowflake', 50, 40, 0.8], ['burst', 32, 20, '#d6f3ff', 1.3]] },
    ],
};
const FROST_SIDE = JSON.parse(JSON.stringify(FROST_POSES));
// side view: leans into the run, arms swing forward/back
FROST_SIDE.Walk = [
    { body: { r: -4 }, parts: { footL: { dx: -4, dy: -3 }, legL: { r: 16 }, armL: { r: 18 }, armR: { r: -14 } } },
    { body: { dy: -2, r: -3 } },
    { body: { r: -2 }, parts: { footR: { dx: -4, dy: -3 }, legR: { r: 16 }, armL: { r: -14 }, armR: { r: 18 } } },
    { body: { dy: -2, r: -3 } },
];
FROST_SIDE.Run = [
    { body: { r: -12 }, parts: { footL: { dx: -6, dy: -4 }, legL: { r: 30 }, legR: { r: -24 }, armL: { r: 40 }, armR: { r: -30 }, scarf: { r: 20 } }, fx: [['snowflake', 52, 56, 0.6], ['dust', 48, 61, 0.5]] },
    { body: { r: -12, dy: -4 }, parts: { scarf: { r: 30 } }, fx: [['speed', 56, 32]] },
    { body: { r: -12 }, parts: { footR: { dx: -6, dy: -4 }, legR: { r: 30 }, legL: { r: -24 }, armL: { r: -30 }, armR: { r: 40 }, scarf: { r: 20 } }, fx: [['snowflake', 54, 50, 0.6], ['dust', 48, 61, 0.5]] },
    { body: { r: -12, dy: -4 }, parts: { scarf: { r: 30 } }, fx: [['speed', 56, 32]] },
];
FROST_SIDE.Cast = [
    { body: { sy: 0.94 }, parts: { armL: { r: 20 }, armR: { r: 10 } }, blink: true },
    { body: { dy: -2, sy: 1.04, r: 4 }, parts: { armL: { r: 50 }, armR: { r: 30 } }, fx: [['flurry', 26, 30, 0]] },
    { body: { dy: -3, sy: 1.06, r: 6 }, parts: { armL: { r: 75 }, armR: { r: 45 } }, fx: [['flurry', 26, 28, 0.5], ['glow', 26, 26, 14, '#d6f3ff']] },
    { body: { sy: 1.0 }, parts: { armL: { r: 30 }, armR: { r: 15 } }, fx: [['snowflake', 6, 22, 1.2], ['snowflake', 14, 40, 0.9], ['burst', 10, 28, '#d6f3ff', 1.3]] },
];

/* ---------- CUTE frostling ---------- */
const FL = '#2b2140';
const CROWN = (dx = 0) => `<g transform="translate(${dx} 0)"><path d="M22 22 L24 12 L28 20 L32 8 L36 20 L40 12 L42 22 Z" fill="url(#v-8fd3ff)"/></g>`;
const CROWN_SHINE = (dx = 0) => `<path transform="translate(${dx} 0)" d="M31 12 L32 18 M25 16 L26 20 M39 16 L38 20" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>`;
RIGS.frostling = { name: 'Frostling', color: '#3d7bd6', special: 'Cast', feet: [32, 60], parts: [], poses: FROST_POSES };
RIGS.frostling.views = {
    front: {
        feet: [32, 60], poses: FROST_POSES,
        parts: [
            { id: 'armL', pivot: [17, 40], svg: `<path d="M17 40 L8 35" fill="none"/>` },
            { id: 'armR', pivot: [47, 40], svg: `<path d="M47 40 L56 35" fill="none"/>` },
            { id: 'footL', pivot: [24, 57], svg: `<ellipse cx="24" cy="57" rx="6" ry="3" fill="url(#v-bfe6ff)"/>` },
            { id: 'footR', pivot: [40, 57], svg: `<ellipse cx="40" cy="57" rx="6" ry="3" fill="url(#v-bfe6ff)"/>` },
            { id: 'body', pivot: [32, 50], svg: `<circle cx="32" cy="38" r="18" fill="url(#v-eaf6ff)"/>`,
              over: `<circle cx="26.8" cy="36.2" r=".7" fill="#fff"/><circle cx="38.8" cy="36.2" r=".7" fill="#fff"/>
                     <path d="M29 43 Q32 45.5 35 43" stroke="${FL}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
                     <circle cx="22" cy="42" r="2.4" fill="#8fc8ff" opacity=".7"/><circle cx="42" cy="42" r="2.4" fill="#8fc8ff" opacity=".7"/>`,
              eyes: { open: `<circle cx="26" cy="37" r="2.2" fill="${FL}"/><circle cx="38" cy="37" r="2.2" fill="${FL}"/><circle cx="26.8" cy="36.2" r=".7" fill="#fff"/><circle cx="38.8" cy="36.2" r=".7" fill="#fff"/>`,
                      shut: `<path d="M24 37.4 Q26 39 28 37.4 M36 37.4 Q38 39 40 37.4" stroke="${FL}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
            { id: 'crown', parent: 'body', pivot: [32, 22], svg: CROWN(), shine: CROWN_SHINE() },
        ],
    },
    side: {
        feet: [32, 60], poses: FROST_SIDE,
        parts: [
            { id: 'armR', pivot: [40, 40], svg: `<path d="M40 40 L50 35" fill="none"/>` },
            { id: 'footR', pivot: [36, 57], svg: `<ellipse cx="36" cy="57" rx="6" ry="3" fill="url(#v-bfe6ff)"/>` },
            { id: 'footL', pivot: [27, 57], svg: `<ellipse cx="27" cy="57.4" rx="6.4" ry="3" fill="url(#v-bfe6ff)"/>` },
            { id: 'body', pivot: [32, 50], svg: `<circle cx="32" cy="38" r="18" fill="url(#v-eaf6ff)"/>`,
              over: `<path d="M17.6 43.4 Q19.6 45 21.6 43.6" stroke="${FL}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
                     <circle cx="26" cy="42" r="2.4" fill="#8fc8ff" opacity=".7"/>`,
              eyes: { open: `<circle cx="21.6" cy="37" r="2.2" fill="${FL}"/><circle cx="22.4" cy="36.2" r=".7" fill="#fff"/>`,
                      shut: `<path d="M19.6 37.4 Q21.6 39 23.6 37.4" stroke="${FL}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
            { id: 'crown', parent: 'body', pivot: [34, 22], svg: CROWN(3), shine: CROWN_SHINE(3) },
            { id: 'armL', pivot: [26, 44], svg: `<path d="M26 44 L16 42" fill="none"/>` },
        ],
    },
    back: {
        feet: [32, 60], poses: FROST_POSES,
        parts: [
            { id: 'footL', pivot: [24, 57], svg: `<ellipse cx="24" cy="57" rx="6" ry="3" fill="url(#v-bfe6ff)"/>` },
            { id: 'footR', pivot: [40, 57], svg: `<ellipse cx="40" cy="57" rx="6" ry="3" fill="url(#v-bfe6ff)"/>` },
            { id: 'body', pivot: [32, 50], svg: `<circle cx="32" cy="38" r="18" fill="url(#v-eaf6ff)"/>`,
              over: `<path d="M24 32 q4 4 0 8 M40 34 q-4 4 0 8 M31 46 q2 -3 4 0" stroke="#bfe6ff" stroke-width="1.6" fill="none" stroke-linecap="round"/>` },
            { id: 'crown', parent: 'body', pivot: [32, 22], svg: CROWN() },
            { id: 'armL', pivot: [17, 40], svg: `<path d="M17 40 L8 35" fill="none"/>` },
            { id: 'armR', pivot: [47, 40], svg: `<path d="M47 40 L56 35" fill="none"/>` },
        ],
    },
};

/* ---------- REALISTIC frostling ---------- */
const FRL = '#1f3550';
const ICE_HAIR = `<path d="M22.4 24 L18.6 15 L23.6 17.4 L22.6 8 L27.6 14 L30 3.6 L33 13 L37.4 5.6 L37.6 15 L43 10.4 L41.6 24 C37.6 19.6 26.6 19.6 22.4 24 Z" fill="url(#r-crystal)"/>`;
const ICE_HAIR_SHINE = `<path d="M30 7 L31 13 M24.4 11.6 L26 16 M37 9 L36.4 14.4" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".9"/>`;
const R_ICE_LEG = (id, x) => ({ id, pivot: [x, 50], svg: `
    <path d="M${x - 1.8} 49 L${x + 1.8} 49 L${x + 1.5} 57.4 L${x - 1.5} 57.4 Z" fill="url(#r-ice)"/>
    <ellipse cx="${x}" cy="58.6" rx="3.4" ry="1.9" fill="url(#r-crystal)"/>` });
const R_ICE_ARM = (id, side) => {
    const sx = 32 + side * 6;
    return { id, pivot: [sx, 37], svg: `
        <path d="M${sx} 36.4 C${sx + side * 3} 39 ${sx + side * 4} 43 ${sx + side * 4} 46.6 L${sx + side * 2} 46.8 C${sx + side * 1.8} 43.6 ${sx + side * 0.6} 40.6 ${sx - side * 1.2} 38.6 Z" fill="url(#r-ice)"/>
        <circle cx="${sx + side * 3}" cy="47.8" r="1.9" fill="url(#r-ice)"/>` };
};
const R_ICE_BODY = `<path d="M25.4 36 C25.4 33.6 28 32.4 32 32.4 C36 32.4 38.6 33.6 38.6 36 L39.4 47 C39.4 50 36 51 32 51 C28 51 24.6 50 24.6 47 Z" fill="url(#r-ice)"/>`;
const R_ICE_BODY_LINES = `<path d="M28 38 l2 3 -1 3 M36 39 l-2 2 1 3 M31 47 h3" stroke="#9cc8e8" stroke-width=".8" fill="none" stroke-linecap="round"/>`;

RIGS['frostling-real'] = { name: 'Frostling', style: 'Realistic', color: '#2a5fae', special: 'Cast', outline: FRL, stroke: 1.5, feet: [32, 60], parts: [], poses: FROST_POSES };
RIGS['frostling-real'].views = {
    front: {
        feet: [32, 60], poses: FROST_POSES,
        parts: [
            R_ICE_LEG('legL', 29), R_ICE_LEG('legR', 35),
            { id: 'body', pivot: [32, 50], svg: R_ICE_BODY, over: R_ICE_BODY_LINES },
            R_ICE_ARM('armL', -1), R_ICE_ARM('armR', 1),
            { id: 'head', pivot: [32, 33], svg: `
                <path d="M24.4 23.6 L19.6 20 L24.8 27.6 Z" fill="url(#r-ice)"/><path d="M39.6 23.6 L44.4 20 L39.2 27.6 Z" fill="url(#r-ice)"/>
                <ellipse cx="32" cy="25" rx="8" ry="8.6" fill="url(#r-ice)"/>`,
              under: ICE_HAIR,
              over: `${ICE_HAIR_SHINE}
                     <path d="M30.8 30.4 Q32 31.2 33.2 30.4" stroke="#5a7fa8" stroke-width=".9" fill="none" stroke-linecap="round"/>
                     <ellipse cx="27" cy="28.6" rx="1.8" ry="1" fill="#8fc8ff" opacity=".6"/><ellipse cx="37" cy="28.6" rx="1.8" ry="1" fill="#8fc8ff" opacity=".6"/>`,
              eyes: { open: `<ellipse cx="28.6" cy="25.4" rx="1.9" ry="2.3" fill="url(#r-iris-ice)" stroke="${FRL}" stroke-width=".8"/><circle cx="28" cy="24.6" r=".7" fill="#fff"/>
                             <ellipse cx="35.4" cy="25.4" rx="1.9" ry="2.3" fill="url(#r-iris-ice)" stroke="${FRL}" stroke-width=".8"/><circle cx="34.8" cy="24.6" r=".7" fill="#fff"/>`,
                      shut: `<path d="M26.8 25.6 Q28.6 27 30.4 25.6 M33.6 25.6 Q35.4 27 37.2 25.6" stroke="${FRL}" stroke-width="1" fill="none" stroke-linecap="round"/>` } },
            { id: 'scarf', pivot: [36, 34], svg: `
                <path d="M25.6 32.6 C29 35 35 35 38.4 32.6 L38.8 35.6 C35 37.8 29 37.8 25.2 35.6 Z" fill="url(#r-scarf)"/>
                <path d="M35.4 35.6 L37.6 43 L34.4 43.4 L33.4 36.4 Z" fill="url(#r-scarf)"/>`,
              over: `<path d="M34.6 42.4 l.4 1.6 M36.4 42.2 l.4 1.6" stroke="#2a4f9a" stroke-width=".8" stroke-linecap="round"/>` },
        ],
    },
    side: {
        feet: [32, 60], poses: FROST_SIDE,
        parts: [
            R_ICE_ARM('armR', 1),
            R_ICE_LEG('legR', 33.4), R_ICE_LEG('legL', 30),
            { id: 'scarf', pivot: [36, 34], svg: `<path d="M36 34 L44 37.4 L43 40.4 L35.6 37 Z" fill="url(#r-scarf)"/>` },
            { id: 'body', pivot: [32, 50], svg: `<path d="M26.4 36 C26.4 33.6 28.6 32.4 32 32.4 C35.4 32.4 37.6 33.6 37.6 36 L38.4 47 C38.4 50 35.4 51 32 51 C28.6 51 25.6 50 25.6 47 Z" fill="url(#r-ice)"/>`, over: R_ICE_BODY_LINES },
            { id: 'head', pivot: [32, 33], svg: `
                <ellipse cx="31" cy="25" rx="7.8" ry="8.6" fill="url(#r-ice)"/>`,
              under: `<g transform="translate(1.4 0)">${ICE_HAIR}</g><path d="M35.6 23 L42 18.6 L37.6 28 Z" fill="url(#r-ice)" stroke="${FRL}" stroke-width="1.5" stroke-linejoin="round"/>`,
              over: `<g transform="translate(1.4 0)">${ICE_HAIR_SHINE}</g>
                     <path d="M24.4 30.4 Q25.6 31.2 26.8 30.4" stroke="#5a7fa8" stroke-width=".9" fill="none" stroke-linecap="round"/>
                     <ellipse cx="29.6" cy="28.6" rx="1.8" ry="1" fill="#8fc8ff" opacity=".6"/>
                     <path d="M25.6 32.6 C29 35 34 35 37.6 32.6 L37.8 35.6 C34 37.8 29 37.8 25.2 35.6 Z" fill="url(#r-scarf)" stroke="${FRL}" stroke-width="1.5" stroke-linejoin="round"/>`,
              eyes: { open: `<ellipse cx="26.4" cy="25.4" rx="1.5" ry="2.3" fill="url(#r-iris-ice)" stroke="${FRL}" stroke-width=".8"/><circle cx="26" cy="24.6" r=".6" fill="#fff"/>`,
                      shut: `<path d="M24.8 25.6 Q26.4 27 28 25.6" stroke="${FRL}" stroke-width="1" fill="none" stroke-linecap="round"/>` } },
            { id: 'armL', pivot: [30, 37], svg: `
                <path d="M31 36.4 C28 39 26.8 43 26.8 46.6 L28.8 46.8 C29 43.6 30.2 40.6 32 38.6 Z" fill="url(#r-ice)"/>
                <circle cx="27.8" cy="47.8" r="1.9" fill="url(#r-ice)"/>` },
        ],
    },
    back: {
        feet: [32, 60], poses: FROST_POSES,
        parts: [
            R_ICE_LEG('legL', 29), R_ICE_LEG('legR', 35),
            { id: 'body', pivot: [32, 50], svg: R_ICE_BODY, over: `<path d="M29 40 l3 4 3 -4 M30 46 h4" stroke="#9cc8e8" stroke-width=".8" fill="none" stroke-linecap="round"/>` },
            R_ICE_ARM('armL', -1), R_ICE_ARM('armR', 1),
            { id: 'head', pivot: [32, 33], svg: `
                <path d="M24.4 23.6 L19.6 20 L24.8 27.6 Z" fill="url(#r-ice)"/><path d="M39.6 23.6 L44.4 20 L39.2 27.6 Z" fill="url(#r-ice)"/>
                <ellipse cx="32" cy="25" rx="8" ry="8.6" fill="url(#r-ice)"/>
                <path d="M24.2 25 C23 19 27 15.6 32 15.6 C37 15.6 41 19 39.8 25 C37 23 27 23 24.2 25 Z" fill="url(#r-crystal)"/>`,
              under: ICE_HAIR, over: ICE_HAIR_SHINE },
            { id: 'scarf', pivot: [32, 34], svg: `
                <path d="M25.6 32.6 C29 35 35 35 38.4 32.6 L38.8 35.6 C35 37.8 29 37.8 25.2 35.6 Z" fill="url(#r-scarf)"/>
                <path d="M28.6 35.8 L27 43 L30 43.4 L31 36.6 Z" fill="url(#r-scarf)"/>` },
        ],
    },
};
