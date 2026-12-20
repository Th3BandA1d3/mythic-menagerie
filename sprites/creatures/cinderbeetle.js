/* =====================================================================
   CINDER BEETLE  (cute + realistic, 4 directions)
   A beetle with lava glowing through the cracks of its shell. Six legs
   scuttle in two groups that take turns (like real insects). Special move:
   Jump, a hop that lands in a puff of embers.
   ===================================================================== */

FX.ember = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="2.2" fill="#ff8a3d" stroke="#7a2a10" stroke-width=".7"/><circle r="1" fill="#ffe066"/></g>`;
FX.embers = (x, y, s = 1) => [[-8, -2], [-3, -8], [4, -6], [9, -1], [0, -12]]
    .map(([dx, dy], i) => FX.ember(x + dx * s, y + dy * s, 0.6 + (i % 2) * 0.3)).join('');

RIG_DEFS += `
  <linearGradient id="r-rock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a5560"/><stop offset=".5" stop-color="#3e2e36"/><stop offset="1" stop-color="#1c1216"/></linearGradient>
  <linearGradient id="r-rockhead" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5e4a52"/><stop offset="1" stop-color="#241a1e"/></linearGradient>
  <radialGradient id="r-lava" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#fff1a8"/><stop offset=".5" stop-color="#ffb347"/><stop offset="1" stop-color="#e2541c"/></radialGradient>`;

const BEETLE_FACING = {
    Idle: [
        { parts: { antennae: { r: 0 } } },
        { body: { sy: 1.02 }, parts: { antennae: { r: -6 } }, fx: [['glow', 32, 40, 8, '#ffb347', 0.5]] },
        { body: { sy: 1.02 }, parts: { antennae: { r: 4 } }, blink: true },
        { parts: { antennae: { r: 2 } }, fx: [['glow', 32, 40, 6, '#ffb347', 0.35]] },
    ],
    Walk: [
        { body: { dy: 0 },  parts: { legsL: { r: 10 }, legsR: { r: 8 }, antennae: { r: -3 } } },
        { body: { dy: -1 }, parts: { legsL: { r: 0 }, legsR: { r: 0 } } },
        { body: { dy: 0 },  parts: { legsL: { r: -8 }, legsR: { r: -10 }, antennae: { r: 3 } } },
        { body: { dy: -1 }, parts: { legsL: { r: 0 }, legsR: { r: 0 } } },
    ],
    Run: [
        { body: { dy: -1, r: -3 }, parts: { legsL: { r: 18 }, legsR: { r: 14 }, antennae: { r: -8 } }, fx: [['ember', 10, 58, 0.7]] },
        { body: { dy: -3 },        parts: { legsL: { r: -6 }, legsR: { r: -6 } }, fx: [['ember', 54, 56, 0.6]] },
        { body: { dy: -1, r: 3 },  parts: { legsL: { r: -14 }, legsR: { r: -18 }, antennae: { r: 8 } }, fx: [['ember', 54, 58, 0.7]] },
        { body: { dy: -3 },        parts: { legsL: { r: 6 }, legsR: { r: 6 } }, fx: [['ember', 10, 56, 0.6]] },
    ],
    Jump: [
        { body: { sy: 0.84, sx: 1.08 }, parts: { legsL: { r: -12 }, legsR: { r: 12 } }, blink: true, fx: [['glow', 32, 40, 10, '#ffb347', 0.6]] },
        { body: { dy: -12, sy: 1.08, sx: 0.94 }, parts: { legsL: { r: 22 }, legsR: { r: -22 }, antennae: { r: -10 } }, fx: [['dust', 26, 61, 1]] },
        { body: { dy: -16 }, parts: { legsL: { r: 28 }, legsR: { r: -28 } }, fx: [['ember', 14, 30, 0.8], ['ember', 50, 26, 0.7]] },
        { body: { sy: 0.88, sx: 1.08 }, parts: { legsL: { r: -16 }, legsR: { r: 16 } }, fx: [['embers', 32, 58, 1.4], ['glow', 32, 52, 12, '#ffb347', 0.6]] },
    ],
};
const BEETLE_SIDE = {
    Idle: BEETLE_FACING.Idle,
    Walk: [
        { parts: { legsA: { r: 12 }, legsB: { r: -10 }, antennae: { r: -3 } } },
        { body: { dy: -1 } },
        { parts: { legsA: { r: -10 }, legsB: { r: 12 }, antennae: { r: 3 } } },
        { body: { dy: -1 } },
    ],
    Run: [
        { body: { r: -5, dy: -1 }, parts: { legsA: { r: 22 }, legsB: { r: -18 }, antennae: { r: 10 } }, fx: [['ember', 60, 56, 0.7], ['dust', 54, 61, 0.5]] },
        { body: { r: -5, dy: -3 }, parts: { antennae: { r: 12 } }, fx: [['speed', 62, 34]] },
        { body: { r: -5, dy: -1 }, parts: { legsA: { r: -18 }, legsB: { r: 22 }, antennae: { r: 10 } }, fx: [['ember', 62, 50, 0.6], ['dust', 54, 61, 0.5]] },
        { body: { r: -5, dy: -3 }, parts: { antennae: { r: 12 } }, fx: [['speed', 62, 34]] },
    ],
    Jump: [
        { body: { sy: 0.86, sx: 1.06 }, parts: { legsA: { r: -10 }, legsB: { r: 10 } }, blink: true, fx: [['glow', 38, 40, 10, '#ffb347', 0.6]] },
        { body: { dy: -12, r: 14 }, parts: { legsA: { r: 25 }, legsB: { r: 30 }, antennae: { r: 10 } }, fx: [['dust', 40, 61, 1]] },
        { body: { dy: -16, r: -6 }, parts: { legsA: { r: 30 }, legsB: { r: 34 } }, fx: [['ember', 60, 28, 0.8], ['ember', 66, 38, 0.6]] },
        { body: { sy: 0.88, sx: 1.08, r: -4 }, parts: { legsA: { r: -12 }, legsB: { r: -8 } }, fx: [['embers', 30, 58, 1.4], ['glow', 30, 52, 12, '#ffb347', 0.6]] },
    ],
};

/* ---------- CUTE cinder beetle ---------- */
const CB = '#2b2140';
const CRACKS_TOP = `<path d="M22 32 L26 38 L23 44 M42 32 L38 38 L41 44" stroke="#ff8a3d" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const TIP = (x, y) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#ff8a3d" stroke="${CB}" stroke-width="1.5"/>`;
RIGS.cinderbeetle = { name: 'Cinder Beetle', color: '#c9481f', special: 'Jump', feet: [32, 60], parts: [], poses: BEETLE_FACING };
RIGS.cinderbeetle.views = {
    front: {
        feet: [32, 60], poses: BEETLE_FACING,
        parts: [
            { id: 'legsL', pivot: [19, 44], svg: `<path d="M20 36 L11 33 M18 43 L8 46 M19 50 L10 57" fill="none"/>` },
            { id: 'legsR', pivot: [45, 44], svg: `<path d="M44 36 L53 33 M46 43 L56 46 M45 50 L54 57" fill="none"/>` },
            { id: 'shell', pivot: [32, 54], svg: `<ellipse cx="32" cy="38" rx="17" ry="14" fill="url(#v-3a2a3a)"/><path d="M32 24.5 V40" fill="none" stroke-width="2"/>`,
              over: `${CRACKS_TOP}<path d="M22 30 Q26 27 30 28" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".45"/>` },
            { id: 'head', pivot: [32, 50], svg: `<ellipse cx="32" cy="48" rx="10" ry="7.4" fill="url(#v-4a3b45)"/><path d="M27 54 L25 58 M37 54 L39 58" fill="none" stroke-width="2"/>`,
              eyes: { open: `<circle cx="28" cy="47" r="2.2" fill="#ffd34d"/><circle cx="36" cy="47" r="2.2" fill="#ffd34d"/><circle cx="28" cy="47" r=".9" fill="${CB}"/><circle cx="36" cy="47" r=".9" fill="${CB}"/>`,
                      shut: `<path d="M26 47.4 Q28 49 30 47.4 M34 47.4 Q36 49 38 47.4" stroke="#ffd34d" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
            { id: 'antennae', parent: 'head', behind: true, pivot: [32, 42], svg: `<path d="M28 42 C25 32 21 26 16 25 M36 42 C39 32 43 26 48 25" fill="none"/>`, over: TIP(16, 25) + TIP(48, 25) },
        ],
    },
    side: {
        feet: [36, 60], poses: BEETLE_SIDE,
        parts: [
            { id: 'legsFar', pivot: [36, 50], svg: `<path d="M29 49 L25 57 M39 50 L39 58 M48 49 L52 57" fill="none" stroke="#4a3b45"/>` },
            { id: 'antennae', pivot: [15, 42], svg: `<path d="M15 42 C12 33 8 29 3 29" fill="none"/>`, over: TIP(3, 29) },
            { id: 'shell', pivot: [38, 52], svg: `<path d="M19 51 C18 36 28 27 40 27 C52 27 59 37 58 51 C46 54 30 54 19 51 Z" fill="url(#v-3a2a3a)"/>`,
              over: `<path d="M30 32 L34 38 L31 44 M45 31 L43 39 L47 46" stroke="#ff8a3d" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                     <path d="M25 36 Q30 30 37 29.6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".45"/>` },
            { id: 'head', pivot: [20, 48], svg: `<ellipse cx="16" cy="47" rx="7.4" ry="6.4" fill="url(#v-4a3b45)"/><path d="M10 51 L7 54" fill="none" stroke-width="2"/>`,
              eyes: { open: `<circle cx="13" cy="45.4" r="2.2" fill="#ffd34d"/><circle cx="12.6" cy="45.4" r=".9" fill="${CB}"/>`,
                      shut: `<path d="M11 45.8 Q13 47.4 15 45.8" stroke="#ffd34d" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
            { id: 'legsA', pivot: [36, 51], svg: `<path d="M24 51 L19 58.6 M46 51 L50 58.6" fill="none"/>` },
            { id: 'legsB', pivot: [35, 51], svg: `<path d="M35 52 L34 59.4" fill="none"/>` },
        ],
    },
    back: {
        feet: [32, 60], poses: BEETLE_FACING,
        parts: [
            { id: 'antennae', pivot: [32, 30], svg: `<path d="M28 30 C25 21 21 16 16 15 M36 30 C39 21 43 16 48 15" fill="none"/>`, over: TIP(16, 15) + TIP(48, 15) },
            { id: 'legsL', pivot: [19, 44], svg: `<path d="M20 36 L11 33 M18 43 L8 46 M19 50 L10 58.6" fill="none"/>` },
            { id: 'legsR', pivot: [45, 44], svg: `<path d="M44 36 L53 33 M46 43 L56 46 M45 50 L54 58.6" fill="none"/>` },
            { id: 'shell', pivot: [32, 54], svg: `<ellipse cx="32" cy="41" rx="17.4" ry="15" fill="url(#v-3a2a3a)"/><path d="M32 26 V56" fill="none" stroke-width="2"/>`,
              over: `<path d="M22 34 L26 40 L23 46 M42 34 L38 40 L41 46 M27 52 L30 46 M37 52 L34 46" stroke="#ff8a3d" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                     <path d="M22 32 Q26 29 30 30" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".45"/>` },
        ],
    },
};

/* ---------- REALISTIC cinder beetle ---------- */
const CR = '#2a1712';
// glowing lava crack: a faint wide glow, the orange crack, then a hot yellow core
const LAVA = (d) => `<path d="${d}" stroke="#ff8a3d" stroke-width="4" fill="none" opacity=".3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${d}" stroke="#ff7a2a" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${d}" stroke="#ffe28a" stroke-width=".7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
// a leg in two bent pieces with a little claw: from body (x1,y1) to knee (x2,y2) to foot (x3,y3)
const SEG_LEG = (x1, y1, x2, y2, x3, y3) => `
    <path d="M${x1} ${y1} L${x2} ${y2} L${x3} ${y3}" stroke="${CR}" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M${x1} ${y1} L${x2} ${y2} L${x3} ${y3}" stroke="#4e3a42" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${x2}" cy="${y2}" r="1" fill="#6a5560"/>`;
const R_EYES_FRONT = {
    open: `<ellipse cx="27.4" cy="46.4" rx="2.1" ry="1.8" fill="url(#r-lava)" stroke="${CR}" stroke-width=".8"/><ellipse cx="36.6" cy="46.4" rx="2.1" ry="1.8" fill="url(#r-lava)" stroke="${CR}" stroke-width=".8"/>
           <circle cx="26.8" cy="45.8" r=".55" fill="#fff"/><circle cx="36" cy="45.8" r=".55" fill="#fff"/>`,
    shut: `<path d="M25.4 46.6 Q27.4 48 29.4 46.6 M34.6 46.6 Q36.6 48 38.6 46.6" stroke="#ff8a3d" stroke-width="1.1" fill="none" stroke-linecap="round"/>` };

RIGS['cinderbeetle-real'] = { name: 'Cinder Beetle', style: 'Realistic', color: '#9e3614', special: 'Jump', outline: CR, stroke: 1.6, feet: [32, 60], parts: [], poses: BEETLE_FACING };
RIGS['cinderbeetle-real'].views = {
    front: {
        feet: [32, 60], poses: BEETLE_FACING,
        parts: [
            { id: 'legsL', pivot: [19, 44], under: SEG_LEG(21, 37, 14, 33, 9, 37) + SEG_LEG(19, 44, 11, 44, 7, 50) + SEG_LEG(21, 50, 15, 53, 12, 59), svg: '' },
            { id: 'legsR', pivot: [45, 44], under: SEG_LEG(43, 37, 50, 33, 55, 37) + SEG_LEG(45, 44, 53, 44, 57, 50) + SEG_LEG(43, 50, 49, 53, 52, 59), svg: '' },
            { id: 'shell', pivot: [32, 54], svg: `
                <path d="M15.4 40 C15 30 22 23.6 32 23.6 C42 23.6 49 30 48.6 40 C48.4 47 43 52 32 52 C21 52 15.6 47 15.4 40 Z" fill="url(#r-rock)"/>
                <path d="M32 24 V42" fill="none" stroke-width="1.3"/>`,
              over: LAVA('M22 30 L25.6 35 L23 40.6 L26 45') + LAVA('M42 30 L38.6 35.4 L41.4 41 L38 45') +
                    `<path d="M20.6 29 Q25 25.6 30 26" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".35"/>
                     <circle cx="28" cy="31" r=".7" fill="#6a5560"/><circle cx="36.6" cy="28.6" r=".6" fill="#6a5560"/><circle cx="44" cy="38" r=".7" fill="#6a5560"/>` },
            { id: 'head', pivot: [32, 50], svg: `
                <path d="M22.6 47.4 C22.6 43 27 41 32 41 C37 41 41.4 43 41.4 47.4 C41.4 52 37 55 32 55 C27 55 22.6 52 22.6 47.4 Z" fill="url(#r-rockhead)"/>
                <path d="M29.6 42 C29 36.6 30.4 33 32 31 C33.6 33 35 36.6 34.4 42 Z" fill="url(#r-rockhead)"/>
                <path d="M27.4 54 C26.6 56 25.4 57.4 24 58 M36.6 54 C37.4 56 38.6 57.4 40 58" fill="none" stroke-width="1.6"/>`,
              over: `<path d="M30.6 34 L31.4 39" stroke="#ff7a2a" stroke-width=".9" stroke-linecap="round"/>
                     <path d="M25 51.6 Q32 54.4 39 51.6" stroke="#ff7a2a" stroke-width=".9" fill="none" opacity=".8"/>`,
              eyes: R_EYES_FRONT },
            { id: 'antennae', parent: 'head', behind: true, pivot: [32, 42], svg: `<path d="M27.6 43 C25 34 21.6 28 17 26 M36.4 43 C39 34 42.4 28 47 26" fill="none" stroke-width="1.4"/>`,
              over: `<path d="M17 26 l-2 -1.6 M17 26 l-1 2 M47 26 l2 -1.6 M47 26 l1 2" stroke="${CR}" stroke-width="1.2" stroke-linecap="round"/>` },
        ],
    },
    side: {
        feet: [36, 60], poses: BEETLE_SIDE,
        parts: [
            { id: 'legsFar', pivot: [36, 50], under: SEG_LEG(29, 48, 26, 52, 23, 58) + SEG_LEG(39, 49, 41, 53, 40, 58) + SEG_LEG(48, 48, 52, 52, 55, 57), svg: '' },
            { id: 'antennae', pivot: [15, 42], svg: `<path d="M15 42 C12 33 8 29 3 28.6" fill="none" stroke-width="1.4"/>`, over: `<path d="M3 28.6 l-2 -1.4 M3 28.6 l-1 2" stroke="${CR}" stroke-width="1.2" stroke-linecap="round"/>` },
            { id: 'shell', pivot: [38, 52], svg: `
                <path d="M19 50.6 C18.4 36 28 27 40 27 C52 27 59.4 37 58.4 50.6 C46 54 30 54 19 50.6 Z" fill="url(#r-rock)"/>
                <path d="M20 50 C30 52.6 46 52.6 57.6 50" fill="none" stroke-width="1.2"/>`,
              over: LAVA('M30 32 L34 38 L31 44 L34 48') + LAVA('M45 31 L43 39 L47 45') +
                    `<path d="M24.6 37 Q29 30.6 37 29.6" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".35"/>
                     <path d="M21 51 Q38 55 57 51" stroke="#ff7a2a" stroke-width="1" fill="none" opacity=".7"/>` },
            { id: 'head', pivot: [20, 48], svg: `
                <path d="M9 47 C9 42.6 12.6 40.4 17 40.6 C21.4 41 23 44 22.6 48 C22.2 52 19 54 15 53.6 C11.6 53.4 9 51 9 47 Z" fill="url(#r-rockhead)"/>
                <path d="M11.6 42.6 C9.4 38 9 33 10.6 29.6 C12.6 33 14.6 37 16.6 41 Z" fill="url(#r-rockhead)"/>
                <path d="M10 51 C8.6 52.6 7.4 53.4 6 53.6" fill="none" stroke-width="1.6"/>`,
              over: `<path d="M11 33 L12.6 38" stroke="#ff7a2a" stroke-width=".9" stroke-linecap="round"/>`,
              eyes: { open: `<ellipse cx="13.4" cy="45.6" rx="2" ry="1.8" fill="url(#r-lava)" stroke="${CR}" stroke-width=".8"/><circle cx="12.8" cy="45" r=".55" fill="#fff"/>`,
                      shut: `<path d="M11.4 45.8 Q13.4 47.2 15.4 45.8" stroke="#ff8a3d" stroke-width="1.1" fill="none" stroke-linecap="round"/>` } },
            { id: 'legsA', pivot: [36, 51], under: SEG_LEG(25, 50, 21, 54, 18, 59) + SEG_LEG(47, 50, 51, 54, 53, 59), svg: '' },
            { id: 'legsB', pivot: [35, 51], under: SEG_LEG(35, 51, 36.6, 55, 34.6, 59.6), svg: '' },
        ],
    },
    back: {
        feet: [32, 60], poses: BEETLE_FACING,
        parts: [
            { id: 'antennae', pivot: [32, 30], svg: `<path d="M28 30 C25 21 21.6 16 17 14.6 M36 30 C39 21 42.4 16 47 14.6" fill="none" stroke-width="1.4"/>` },
            { id: 'legsL', pivot: [19, 44], under: SEG_LEG(21, 37, 14, 33, 9, 37) + SEG_LEG(19, 44, 11, 44, 7, 50) + SEG_LEG(21, 50, 15, 53, 12, 59), svg: '' },
            { id: 'legsR', pivot: [45, 44], under: SEG_LEG(43, 37, 50, 33, 55, 37) + SEG_LEG(45, 44, 53, 44, 57, 50) + SEG_LEG(43, 50, 49, 53, 52, 59), svg: '' },
            { id: 'shell', pivot: [32, 54], svg: `
                <path d="M14.6 42 C14.2 31 22 25.6 32 25.6 C42 25.6 49.8 31 49.4 42 C49 52 42 56.6 32 56.6 C22 56.6 15 52 14.6 42 Z" fill="url(#r-rock)"/>
                <path d="M32 26 V56.4" fill="none" stroke-width="1.3"/>`,
              over: LAVA('M22 33 L25.6 38.6 L23 44 L26.4 49') + LAVA('M42 33 L38.4 38.6 L41 44 L37.6 49') + LAVA('M28.6 52.6 L30 48') + LAVA('M35.4 52.6 L34 48') +
                    `<path d="M20.6 31 Q25 27.6 30 28" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".35"/>` },
        ],
    },
};
