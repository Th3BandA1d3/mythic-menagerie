/* =====================================================================
   KELPIE  (cute + realistic, 4 directions)
   The water horse of Scottish lochs: a deep teal horse with a mane and
   tail of seaweed, fins for ears, and glowing eyes. It uses the shared
   horse body (shared-bodies.js) and borrows the Unicorn's walk and real
   4-beat gallop. Special move: Dive, it leaps, splashes down into a pool
   until only its seaweed shows, then bursts back up.
   Loads after puca.js, unicorn.js and selkie.js (moves and water effects).
   ===================================================================== */

// just the top of the kelpie's head peeking out of the water at (x, y); back = seen from behind (no eyes)
FX.kelptop = (x, y, s = 1, back = false) => {
    const fin = '<path d="M-3 1 C-4 -4 -3.4 -8 -2 -11 L1 -8.4 L4.4 -10 L4.4 -6 L7 -5 C6 -1.6 4 .6 2 1.6 Z" fill="#9ff3ff"/>';
    return `<g transform="translate(${x} ${y}) scale(${s})" stroke="#2b2140" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <g transform="translate(-6 -9) rotate(-14) scale(-1 1)">${fin}</g><g transform="translate(6 -9) rotate(14)">${fin}</g>
    <path d="M-10 1 C-11 -14 11 -14 10 1 Z" fill="#44a8b0"/>
    <path d="M-9 -7 C-13 -5 -15 -2 -18 1 H-11 C-10 -1 -9.4 -3 -9 -7 Z M9 -7 C13 -5 15 -2 18 1 H11 C10 -1 9.4 -3 9 -7 Z" fill="#8fdc5a"/>
    <path d="${back ? 'M-8 -8 C-5 -14 5 -14 8 -8 C8 -4 6 -1 5 1 H-5 C-6 -1 -8 -4 -8 -8 Z' : 'M-7 -9.4 C-4 -14 4 -14 7 -9.4 C4 -7 3 -6 0 -4 C-2 -7 -4 -7 -7 -9.4 Z'}" fill="#8fdc5a"/>
    ${back ? '' : '<g stroke="none"><circle cx="-5" cy="-3" r="2.7" fill="#d8fff4"/><circle cx="5" cy="-3" r="2.7" fill="#d8fff4"/><circle cx="-5" cy="-3" r="1.5" fill="#2b2140"/><circle cx="5" cy="-3" r="1.5" fill="#2b2140"/></g>'}</g>`;
};
// a few drops falling off a wet creature
FX.drips = (x, y, s = 1) => [[-12, 0, 1.3], [-5, 7, 1], [4, 2, 1.4], [11, 8, 1.1]]
    .map(([dx, dy, r]) => `<path transform="translate(${x + dx * s} ${y + dy * s}) scale(${r * s})" d="M0 -2.4 C1.2 -.6 1.5 .2 1.5 .8 C1.5 2.6 -1.5 2.6 -1.5 .8 C-1.5 .2 -1.2 -.6 0 -2.4 Z" fill="#bfe8ff" stroke="#3d7be0" stroke-width=".7"/>`).join('');

RIG_DEFS += `
  <radialGradient id="v-kelpcoat" cx=".5" cy=".28" r=".9" fx=".45" fy=".18"><stop offset="0" stop-color="#a8dcdc"/><stop offset=".5" stop-color="#44a8b0"/><stop offset="1" stop-color="#2f7f90"/></radialGradient>
  <radialGradient id="v-kelpfar" cx=".5" cy=".28" r=".9" fx=".45" fy=".18"><stop offset="0" stop-color="#5a98a0"/><stop offset=".5" stop-color="#22687a"/><stop offset="1" stop-color="#1c5264"/></radialGradient>
  <linearGradient id="r-kelpcoat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6cb4b4"/><stop offset=".5" stop-color="#2a7480"/><stop offset="1" stop-color="#123f50"/></linearGradient>
  <linearGradient id="r-kelpfar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a6670"/><stop offset="1" stop-color="#0e3040"/></linearGradient>
  <linearGradient id="r-kelpweed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8cc5a"/><stop offset=".5" stop-color="#5a8c34"/><stop offset="1" stop-color="#2c5424"/></linearGradient>
  <linearGradient id="r-kelpfin" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#3f9c98"/><stop offset="1" stop-color="#b8f0e0"/></linearGradient>
  <radialGradient id="r-kelpeye" cx=".45" cy=".45" r=".6"><stop offset="0" stop-color="#f0fff8"/><stop offset=".55" stop-color="#7fe8cc"/><stop offset="1" stop-color="#1f8a80"/></radialGradient>`;

const KELP_DIVE = (leap, x, back = false) => [
    { body: leap.crouch, parts: { tail: { r: 6 }, head: { dy: 1.5 } }, fx: [['ripple', x, 61, 0.7]] },
    { body: leap.jump, parts: leap.legs, fx: [['ripple', x, 61, 1], ['drips', 34, 44, 0.9]] },
    { body: { o: 0 }, fx: [['ripple', x + 2, 60, 1.35], ['kelptop', x + 2, 60, 1.1, back], ['splash', x + 2, 50, 1.3]] },
    { body: { dy: -2, sy: 1.04 }, parts: { head: { r: 5, dy: -1 }, tail: { r: 16 }, mane: { r: 4 } }, blink: true, fx: [['ripple', x + 2, 61, 1.2], ['splash', x + 4, 8, 1.6], ['drips', 32, 48, 0.8]] },
];
const KELP_SIDE_MOVES = (run) => ({
    ...PUCA_SIDE, Run: run,
    // no stars on this one: a drop of water falls from the mane instead
    Idle: [PUCA_SIDE.Idle[0], PUCA_SIDE.Idle[1], { parts: { tail: { r: 3 }, mane: { r: 2 } }, blink: true }, { ...PUCA_SIDE.Idle[3], fx: [['drips', 44, 50, 0.6]] }],
    Dive: KELP_DIVE({ crouch: { sy: 0.92, r: -2 }, jump: { dy: -13, dx: 2, r: -22 }, legs: { legFN: { r: 44 }, legFF: { r: 34 }, legBN: { r: -30 }, legBF: { r: -22 }, tail: { r: 24 }, head: { r: -8 } } }, 26),
});
const KELP_FACE_MOVES = (run, back = false) => ({
    ...PUCA_FACING, Run: run,
    Idle: [PUCA_FACING.Idle[0], PUCA_FACING.Idle[1], { parts: { tail: { r: 3 }, mane: { sy: 1.03 } }, blink: true }, { parts: { head: { r: 2 }, tail: { r: -3 } }, fx: [['drips', 34, 50, 0.6]] }],
    Dive: KELP_DIVE({ crouch: { sy: 0.92 }, jump: { dy: -13, sy: 1.06, sx: 0.96 }, legs: { legL: { dy: -4 }, legR: { dy: -5 }, backL: { dy: -1 }, backR: { dy: -1 }, head: { dy: 2 }, tail: { r: 10 } } }, 32, back),
});
const KELP_MOVES = { side: KELP_SIDE_MOVES(PUCA_SIDE.Run), front: KELP_FACE_MOVES(PUCA_FACING.Run), back: KELP_FACE_MOVES(PUCA_FACING.Run, true) };
const KELP_REAL_MOVES = { side: KELP_SIDE_MOVES(UNI_REAL_RUN_SIDE), front: KELP_FACE_MOVES(UNI_REAL_RUN_FACING), back: KELP_FACE_MOVES(UNI_REAL_RUN_FACING, true) };

function makeKelpie(st) {
    const f = (x, y, r, len, w = 2.6) => frond(x, y, r, len, w, st.weed, st.rib);
    return makeHorse({
        ...st,
        // a webbed fin instead of an ear
        earShape: `<path d="M-3 1 C-4 -4 -3.4 -8 -2 -11 L1 -8.4 L4.4 -10 L4.4 -6 L7 -5 C6 -1.6 4 .6 2 1.6 Z" fill="${st.fin}"/><path d="M-.6 0 L-1.4 -7 M.8 0 L3 -6.4" stroke-width="${st.finW}" fill="none"/>`,
        // little fins above the hooves (realistic only; too small for the chunky cute outlines)
        fetlock: (x, y, d) => !st.real ? '' : `<path d="M${x} ${y - 2} L${x + d * 4.4} ${y - 3.4} L${x + d * 3.4} ${y} L${x + d * 4} ${y + 2} L${x} ${y + 1.6} Z" fill="${st.fin}"/>`,
        mane: {
            side: f(35, 31, -24, 16) + f(34, 26, -40, 17) + f(32, 21, -56, 16) + f(29, 17, -72, 15) + `<path d="M17.6 18.4 C18 12.6 24 9.6 30 13 C34 16 36.4 24 37 32 C34.6 32.4 33 30.6 32.4 28 C31.4 22.6 28.6 19.6 25 19 C22.4 20.6 20 20.6 17.6 18.4 Z" fill="${st.weed}"/>`,
            frontBehind: f(24, 16, 18, 20) + f(40, 16, -18, 20) + f(25, 14, 40, 14) + f(39, 14, -40, 14),
            front: `<path d="M25 13.4 C27 7.4 37 7.4 39 13.4 C37.6 15.6 36.4 17 35.4 16.6 C34.8 19 33 20.6 31.6 21 C30.6 19.6 30.4 17.6 29.6 16 C28 16.6 26 15.4 25 13.4 Z" fill="${st.weed}"/>`,
            back: f(26, 14, 22, 22) + f(38, 14, -22, 22) + f(29, 14, 8, 25) + f(35.6, 14, -8, 25) + f(32, 13, 0, 27) + `<path d="M24.6 15 C26 7.4 38 7.4 39.4 15 C37 18.6 34 19.4 32 18.4 C30 19.4 27 18.6 24.6 15 Z" fill="${st.weed}"/>`,
        },
        tail: {
            side: f(50.6, 36, -64, 17, 2.8) + f(51, 37, -44, 20, 2.8) + f(50.6, 38, -24, 20, 2.8),
            front: f(43, 38, -52, 17, 2.6) + f(43, 39, -30, 18, 2.6),
            back: f(31, 36, 18, 21, 2.8) + f(33, 36, -18, 21, 2.8) + f(32, 35, 0, 23, 2.8),
        },
    });
}

/* ---------- CUTE kelpie ---------- */
const KELC = '#2b2140';
RIGS.kelpie = { name: 'Kelpie', color: '#2f8a94', special: 'Dive', feet: [32, 58], parts: [], poses: KELP_MOVES.side };
RIGS.kelpie.views = makeKelpie({
    line: KELC, real: false, moves: KELP_MOVES, coat: 'url(#v-kelpcoat)', far: 'url(#v-kelpfar)', muzzle: 'url(#v-5ec4d6)', hoof: 'url(#v-9ff3ff)',
    weed: 'url(#v-8fdc5a)', rib: '', fin: 'url(#v-9ff3ff)', finW: 1.4,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.9" fill="#d8fff4"/><circle cx="${x}" cy="${y}" r="1.7" fill="${KELC}"/><circle cx="${x - 0.7}" cy="${y - 0.7}" r=".7" fill="#fff"/>`,
    face: { side: `<circle cx="20" cy="28.4" r="2" fill="#ff9fb0" opacity=".6"/>`, front: `<circle cx="26" cy="25.6" r="1.9" fill="#ff9fb0" opacity=".6"/><circle cx="38" cy="25.6" r="1.9" fill="#ff9fb0" opacity=".6"/>` },
});

/* ---------- REALISTIC kelpie ---------- */
const KELR = '#123c3a';
const KELP_SCALES = (pts) => `<g fill="none" stroke="#a8e4dc" stroke-width=".7" opacity=".6">${pts.map(([x, y]) => `<path d="M${x} ${y} q1.4 1.5 2.8 0 q1.4 1.5 2.8 0 M${x + 1.4} ${y + 2.2} q1.4 1.5 2.8 0"/>`).join('')}</g>`;
RIGS['kelpie-real'] = { name: 'Kelpie', style: 'Realistic', color: '#1f5a66', special: 'Dive', outline: KELR, stroke: 1.6, feet: [32, 58], parts: [], poses: KELP_REAL_MOVES.side };
RIGS['kelpie-real'].views = makeKelpie({
    line: KELR, real: true, moves: KELP_REAL_MOVES, coat: 'url(#r-kelpcoat)', far: 'url(#r-kelpfar)', muzzle: '#4f98a0', hoof: '#0e2a34',
    weed: 'url(#r-kelpweed)', rib: '#d4e88c', fin: 'url(#r-kelpfin)', finW: 0.8,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.4" fill="url(#r-kelpeye)" stroke="${KELR}" stroke-width=".9"/><ellipse cx="${x}" cy="${y + 0.1}" rx="1.4" ry=".9" fill="#082028"/><circle cx="${x - 0.7}" cy="${y - 0.8}" r=".5" fill="#fff"/>`,
    face: { side: `<path d="M24.6 30 q1.6 2 .8 4.4 M27 28.6 q1.8 2.4 .9 5" stroke="${KELR}" stroke-width=".8" fill="none" stroke-linecap="round"/><path d="M14 23.6 C17 19.6 20 17.6 23 17" stroke="#c8f0ea" stroke-width="1" fill="none" stroke-linecap="round" opacity=".5"/>`,
        front: `<path d="M29.4 24 V27 M34.6 24 V27" stroke="${KELR}" stroke-width=".6" opacity=".6"/>` },
    over: { side: KELP_SCALES([[38, 37], [44, 38], [40, 42], [33, 42]]), front: KELP_SCALES([[26, 42], [33, 42]]), back: KELP_SCALES([[21.6, 40], [37, 40]]) },
});
