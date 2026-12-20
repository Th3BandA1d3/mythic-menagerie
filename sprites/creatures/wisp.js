/* =====================================================================
   WISP  (cute + realistic, 4 directions)
   A floating flame spirit that only comes out at dusk. It never touches
   the ground, its flame flickers and leans as it drifts, and its special
   move is Flicker: it fades, splits into three little flames, and pops
   back together.
   ===================================================================== */

FX.miniwisp = (x, y, s = 1, line = '#2b2140') => `<g transform="translate(${x} ${y}) scale(${s})">
    <circle r="7" fill="#b9f5ff" opacity=".3"/>
    <path d="M0 -8 C3 -4 5 -1 4.4 3 C4 6.6 2 8 0 8 C-2.6 8 -4.4 6 -4.4 3.4 C-4.4 0 -2 -1 -1 -4 C0 -2.6 .6 -2.4 1 -3 C.2 -5 .2 -6.6 0 -8 Z"
          fill="#6ee0c8" stroke="${line}" stroke-width="1.4" stroke-linejoin="round"/>
    <path d="M0 -1 C1.6 1 2.2 2.6 2 4 C1.8 5.6 1 6 0 6 C-1.2 6 -2 5.2 -2 4 C-2 2.6 -1 1.6 0 -1 Z" fill="#e8fffb" opacity=".8"/></g>`;
FX.wisptrail = (x, y) => FX.miniwisp(x, y, 0.45) + FX.sparkle(x + 7, y - 3, '#b9f5ff', 0.5);

RIG_DEFS += `
  <linearGradient id="r-wisp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d6fff7"/><stop offset=".45" stop-color="#5fd8c4"/><stop offset="1" stop-color="#1f8f8a"/></linearGradient>
  <radialGradient id="r-wispcore" cx=".5" cy=".6" r=".55"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e8fffb" stop-opacity=".9"/><stop offset="1" stop-color="#b9f5ff" stop-opacity="0"/></radialGradient>
  <radialGradient id="r-wispaura" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="#b9f5ff" stop-opacity=".55"/><stop offset="1" stop-color="#b9f5ff" stop-opacity="0"/></radialGradient>`;

const WISP_FACING = {
    Idle: [
        { body: { dy: -4 },   parts: { flame: { sx: 1, sy: 1 } } },
        { body: { dy: -5 },   parts: { flame: { sx: 0.95, sy: 1.06 }, aura: { o: 0.7 } } },
        { body: { dy: -5.5 }, parts: { flame: { sx: 1.03, sy: 0.97 } }, blink: true },
        { body: { dy: -4.5 }, parts: { flame: { sx: 0.98, sy: 1.03, r: 3 }, aura: { o: 0.85 } } },
    ],
    Walk: [
        { body: { dy: -4 }, parts: { flame: { r: -7 } } },
        { body: { dy: -6 }, parts: { flame: { r: 0, sy: 1.04 } } },
        { body: { dy: -4 }, parts: { flame: { r: 7 } } },
        { body: { dy: -6 }, parts: { flame: { r: 0, sy: 1.04 } } },
    ],
    Run: [
        { body: { dy: -6 }, parts: { flame: { sx: 0.9, sy: 1.1, r: -4 } }, fx: [['wisptrail', 20, 60]] },
        { body: { dy: -8 }, parts: { flame: { sx: 0.88, sy: 1.14 } }, fx: [['wisptrail', 42, 62]] },
        { body: { dy: -6 }, parts: { flame: { sx: 0.9, sy: 1.1, r: 4 } }, fx: [['wisptrail', 44, 60]] },
        { body: { dy: -8 }, parts: { flame: { sx: 0.88, sy: 1.14 } }, fx: [['wisptrail', 22, 62]] },
    ],
    Flicker: [
        { body: { dy: -4, o: 0.7 }, parts: { flame: { sx: 0.7, sy: 0.7 } }, blink: true },
        { body: { dy: -4, o: 0.12 }, fx: [['miniwisp', 14, 30, 1], ['miniwisp', 50, 28, 1], ['miniwisp', 32, 14, 1]] },
        { body: { dy: -4, o: 0.35 }, parts: { flame: { sx: 0.8, sy: 0.8 } }, fx: [['miniwisp', 22, 36, 0.8], ['miniwisp', 42, 34, 0.8], ['miniwisp', 32, 26, 0.8], ['glow', 32, 38, 14, '#b9f5ff']] },
        { body: { dy: -5, sy: 1.06 }, fx: [['burst', 32, 30, '#b9f5ff', 1.6]] },
    ],
};
const WISP_SIDE = JSON.parse(JSON.stringify(WISP_FACING));
// side view: the flame tip trails behind (to the right) as it moves left
WISP_SIDE.Walk = [
    { body: { dy: -4 }, parts: { flame: { r: 8 } } },
    { body: { dy: -6 }, parts: { flame: { r: 12, sy: 1.03 } } },
    { body: { dy: -4 }, parts: { flame: { r: 8 } } },
    { body: { dy: -6 }, parts: { flame: { r: 4, sy: 1.03 } } },
];
WISP_SIDE.Run = [
    { body: { dy: -6 }, parts: { flame: { r: 20, sx: 1.08, sy: 0.94 } }, fx: [['wisptrail', 56, 44], ['speed', 58, 24]] },
    { body: { dy: -7 }, parts: { flame: { r: 24, sx: 1.1, sy: 0.92 } }, fx: [['wisptrail', 62, 38]] },
    { body: { dy: -6 }, parts: { flame: { r: 20, sx: 1.08, sy: 0.94 } }, fx: [['wisptrail', 58, 48], ['speed', 58, 24]] },
    { body: { dy: -7 }, parts: { flame: { r: 24, sx: 1.1, sy: 0.92 } }, fx: [['wisptrail', 64, 40]] },
];

/* ---------- CUTE wisp ---------- */
const WC = '#2b2140';
const FLAME = `M32 8 C40 17 48 25 46.5 38 C45 50 37.5 55 32 55 C24 55 17.5 49 17.5 40 C17.5 32 23 30 25 21 C27.5 27 29 29 31 27.5 C29 21 29.5 15 32 8 Z`;
const FLAME_SIDE = `M38 8 C44 18 49 27 46.5 39 C45 50 37.5 55 32 55 C24 55 17.5 49 17.5 40 C17.5 33 22 30 25 23 C28 28 30 29.4 33 27.6 C32 20 34 14 38 8 Z`;
const CORE = `<path d="M32 26 C37 32 40 36 39 43 C38 48 35 50 32 50 C28 50 25 47 25 43 C25 38 29 35 32 26 Z" fill="#e8fffb" opacity=".75"/>`;
const WISP_TWINKLE = `<path d="M53 20 l.9 2.2 2.2.9 -2.2.9 -.9 2.2 -.9 -2.2 -2.2 -.9 2.2 -.9 Z M10 28 l.7 1.8 1.8.7 -1.8.7 -.7 1.8 -.7 -1.8 -1.8 -.7 1.8 -.7 Z" fill="#fff"/>`;
RIGS.wisp = { name: 'Wisp', color: '#1f9e90', special: 'Flicker', feet: [32, 58], parts: [], poses: WISP_FACING };
RIGS.wisp.views = {
    front: {
        feet: [32, 58], poses: WISP_FACING,
        parts: [
            { id: 'aura', pivot: [32, 38], under: `<circle cx="32" cy="38" r="24" fill="#b9f5ff" opacity=".28"/>${WISP_TWINKLE}`, svg: '' },
            { id: 'flame', pivot: [32, 55], svg: `<path d="${FLAME}" fill="url(#v-6ee0c8)"/>`,
              over: `${CORE}<path d="M30 45.5 Q32 47 34 45.5" stroke="${WC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
                     <circle cx="25.5" cy="44" r="1.8" fill="#7fe3ff" opacity=".7"/><circle cx="38.5" cy="44" r="1.8" fill="#7fe3ff" opacity=".7"/>`,
              eyes: { open: `<circle cx="28" cy="41" r="2" fill="${WC}"/><circle cx="36" cy="41" r="2" fill="${WC}"/>`,
                      shut: `<path d="M26 41.4 Q28 43 30 41.4 M34 41.4 Q36 43 38 41.4" stroke="${WC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
        ],
    },
    side: {
        feet: [32, 58], poses: WISP_SIDE,
        parts: [
            { id: 'aura', pivot: [32, 38], under: `<circle cx="32" cy="38" r="24" fill="#b9f5ff" opacity=".28"/>${WISP_TWINKLE}`, svg: '' },
            { id: 'flame', pivot: [32, 55], svg: `<path d="${FLAME_SIDE}" fill="url(#v-6ee0c8)"/>`,
              over: `<g transform="translate(1 0)">${CORE}</g><path d="M21 45.6 Q23 47 25 45.6" stroke="${WC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
                     <circle cx="29" cy="44" r="1.8" fill="#7fe3ff" opacity=".7"/>`,
              eyes: { open: `<circle cx="23.4" cy="41" r="2" fill="${WC}"/>`,
                      shut: `<path d="M21.4 41.4 Q23.4 43 25.4 41.4" stroke="${WC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
        ],
    },
    back: {
        feet: [32, 58], poses: WISP_FACING,
        parts: [
            { id: 'aura', pivot: [32, 38], under: `<circle cx="32" cy="38" r="24" fill="#b9f5ff" opacity=".28"/>${WISP_TWINKLE}`, svg: '' },
            { id: 'flame', pivot: [32, 55], svg: `<path d="${FLAME}" fill="url(#v-6ee0c8)"/>`, over: CORE },
        ],
    },
};

/* ---------- REALISTIC wisp ---------- */
const WR = '#123c3a';
const R_FLAME = `M32 5.6 C35.6 11 38.4 13.4 40 17.6 C42 14 42 11.6 41.2 8.8 C47.4 15 50.4 24.6 48.4 36.4 C47 48 39.4 55.4 32 55.4 C23.6 55.4 15.6 49 15.6 39 C15.6 31 20.6 27 22.6 19 C24.6 23 26.6 25.2 28.6 24.4 C27 18 28.6 11 32 5.6 Z`;
const R_FLAME_SIDE = `M39 5.6 C41.6 11.6 42.6 14 43.4 18 C46 15 46.6 12.6 46.4 9.6 C50.6 17 51.4 26 48.6 37 C47 48 39.4 55.4 32 55.4 C23.6 55.4 15.6 49 15.6 39.6 C15.6 32 20 28.6 22.4 22 C25 26 27.4 27.6 30 26.4 C29.4 19 33 11 39 5.6 Z`;
const R_TENDRILS = `<path d="M18 46 C12 48 9 46 7.4 42.6 M46 46 C52 48.6 55 46.6 56.6 43" stroke="#5fd8c4" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".7"/>`;
const R_CORE = `<ellipse cx="32" cy="42" rx="9" ry="11" fill="url(#r-wispcore)"/>`;
const R_WISP_EYES = (xs) => ({
    open: xs.map(x => `<ellipse cx="${x}" cy="40.6" rx="1.7" ry="2.4" fill="#ffffff" stroke="${WR}" stroke-width="1"/><ellipse cx="${x}" cy="41.2" rx=".9" ry="1.3" fill="#1f8f8a"/>`).join(''),
    shut: `<path d="${xs.map(x => `M${x - 2} 41 Q${x} 42.6 ${x + 2} 41`).join(' ')}" stroke="${WR}" stroke-width="1.1" fill="none" stroke-linecap="round"/>` });
const R_WISP_GLINTS = `<path d="M52 18 l.8 2 2 .8 -2 .8 -.8 2 -.8 -2 -2 -.8 2 -.8 Z M9 26 l.6 1.6 1.6 .6 -1.6 .6 -.6 1.6 -.6 -1.6 -1.6 -.6 1.6 -.6 Z M50 52 l.5 1.3 1.3 .5 -1.3 .5 -.5 1.3 -.5 -1.3 -1.3 -.5 1.3 -.5 Z" fill="#e8fffb"/>`;

RIGS['wisp-real'] = { name: 'Wisp', style: 'Realistic', color: '#16736c', special: 'Flicker', outline: WR, stroke: 1.5, feet: [32, 58], parts: [], poses: WISP_FACING };
RIGS['wisp-real'].views = {
    front: {
        feet: [32, 58], poses: WISP_FACING,
        parts: [
            { id: 'aura', pivot: [32, 38], under: `<circle cx="32" cy="37" r="25" fill="url(#r-wispaura)"/>${R_WISP_GLINTS}`, svg: '' },
            { id: 'flame', pivot: [32, 55], under: R_TENDRILS,
              svg: `<path d="${R_FLAME}" fill="url(#r-wisp)"/>`,
              over: `${R_CORE}<path d="M24 26 C25.6 21 27.6 17 30 13" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" fill="none" stroke-linecap="round"/>
                     <path d="M30.8 46 Q32 46.8 33.2 46" stroke="${WR}" stroke-width=".9" fill="none" stroke-linecap="round"/>`,
              eyes: R_WISP_EYES([28.4, 35.6]) },
        ],
    },
    side: {
        feet: [32, 58], poses: WISP_SIDE,
        parts: [
            { id: 'aura', pivot: [32, 38], under: `<circle cx="32" cy="37" r="25" fill="url(#r-wispaura)"/>${R_WISP_GLINTS}`, svg: '' },
            { id: 'flame', pivot: [32, 55], under: R_TENDRILS,
              svg: `<path d="${R_FLAME_SIDE}" fill="url(#r-wisp)"/>`,
              over: `<g transform="translate(1.6 0)">${R_CORE}</g><path d="M22.6 46 Q23.8 46.8 25 46" stroke="${WR}" stroke-width=".9" fill="none" stroke-linecap="round"/>`,
              eyes: R_WISP_EYES([24.6]) },
        ],
    },
    back: {
        feet: [32, 58], poses: WISP_FACING,
        parts: [
            { id: 'aura', pivot: [32, 38], under: `<circle cx="32" cy="37" r="25" fill="url(#r-wispaura)"/>${R_WISP_GLINTS}`, svg: '' },
            { id: 'flame', pivot: [32, 55], under: R_TENDRILS, svg: `<path d="${R_FLAME}" fill="url(#r-wisp)"/>`,
              over: `${R_CORE}<path d="M38 24 C39.4 20 40 16 40 12" stroke="#fff" stroke-opacity=".4" stroke-width="1.2" fill="none" stroke-linecap="round"/>` },
        ],
    },
};
