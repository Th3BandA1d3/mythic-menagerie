/* =====================================================================
   PEGASUS  (cute + realistic, 4 directions)
   The winged horse of Greek legend: a pale sky-colored coat, a golden mane,
   and big white wings. A true mix of shared parts: the horse body and
   the feather wings both come from shared-bodies.js. It trots when it
   walks and gallops through the air when it runs. Special move: Takeoff,
   it crouches, leaps, and climbs up onto a little cloud.
   Loads after unicorn.js (walk and gallop).
   ===================================================================== */

FX.cloud = (x, y, s = 1, o = 0.95) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${o}"><path d="M-17 4 C-22 4 -22 -3 -16.6 -3.4 C-16 -8.6 -8.6 -9.6 -6.4 -5.8 C-3.6 -10.6 5 -10 6 -4.8 C9.6 -8 16 -5.6 15.4 -1.4 C20 -1 20 4 16 4 Z" fill="#ffffff" stroke="#9db4d6" stroke-width="1.3" stroke-linejoin="round"/>
    <path d="M-12 1 q3 -2.6 6 0 M2 .6 q3 -2.6 6 0" stroke="#c9d8ec" stroke-width="1.2" fill="none" stroke-linecap="round"/></g>`;
FX.cloudback = (...a) => FX.cloud(...a);
FX.cloudback.behind = true;

RIG_DEFS += `
  <linearGradient id="r-pegcoat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e2ebf5"/><stop offset="1" stop-color="#a4b8d2"/></linearGradient>
  <linearGradient id="r-pegfar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4d2e4"/><stop offset="1" stop-color="#8298b8"/></linearGradient>
  <linearGradient id="r-pegmane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffeaa0"/><stop offset=".5" stop-color="#e4b448"/><stop offset="1" stop-color="#a06c1c"/></linearGradient>
  <linearGradient id="r-pegwing" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#dfe9f6"/><stop offset="1" stop-color="#86a8d8"/></linearGradient>`;

// While flying, the legs keep galloping in the air: near and far legs reach and push in turn.
const PEG_AIR = [
    { legFN: { r: 34, dy: -1 }, legFF: { r: 12, dy: -1 }, legBN: { r: -30, dy: -1 }, legBF: { r: -12, dy: -1 } },
    { legFN: { r: 22, dy: -1 }, legFF: { r: 32, dy: -1 }, legBN: { r: -14, dy: -1 }, legBF: { r: -28, dy: -1 } },
    { legFN: { r: 2, dy: -1 }, legFF: { r: 34, dy: -1 }, legBN: { r: 8, dy: -1 }, legBF: { r: -32, dy: -1 } },
    { legFN: { r: 22, dy: -1 }, legFF: { r: 14, dy: -1 }, legBN: { r: -12, dy: -1 }, legBF: { r: -8, dy: -1 } },
];
const PEG_FLAP_S = (r) => ({ wing: { r }, wingFar: { r: r * 0.86 } });
const PEG_FLAP_F = (r) => ({ wingL: { r: -r }, wingR: { r } });
const pegWithWings = (frames, wings) => frames.map((f, i) => ({ ...f, fx: [], parts: { ...f.parts, ...wings(i) } }));   // borrow moves, add wing positions
const PEG_SIDE = {
    Idle: pegWithWings(PUCA_SIDE.Idle, i => PEG_FLAP_S([0, 3, 5, 2][i])),
    Walk: pegWithWings(PUCA_SIDE.Walk, i => PEG_FLAP_S([0, 4, 0, 4][i])),
    Run: [
        { body: { dy: -9, r: -3 },  parts: { ...PEG_AIR[0], ...PEG_FLAP_S(-14), tail: { r: -18 }, head: { r: -3 } }, fx: [['speed', 70, 44]] },
        { body: { dy: -11, r: -3 }, parts: { ...PEG_AIR[1], ...PEG_FLAP_S(26), tail: { r: -22 } }, fx: [['speed', 70, 40]] },
        { body: { dy: -13, r: -3 }, parts: { ...PEG_AIR[2], ...PEG_FLAP_S(74), tail: { r: -16 }, head: { r: 3 } }, fx: [['speed', 70, 46]] },
        { body: { dy: -11, r: -3 }, parts: { ...PEG_AIR[3], ...PEG_FLAP_S(28), tail: { r: -20 } }, fx: [['speed', 70, 42]] },
    ],
    Takeoff: [
        { body: { sy: 0.9, sx: 1.03 }, parts: { ...PEG_FLAP_S(-18), head: { dy: 2, r: -4 } } },
        { body: { dy: -5, r: 22, dx: -5 }, parts: { legFN: { r: -50 }, legFF: { r: -34 }, ...PEG_FLAP_S(24), tail: { r: 10 }, head: { r: -8 } }, fx: [['dust', 38, 61, 1], ['dust', 54, 61, 0.7]] },
        { body: { dy: -17, r: 6 }, parts: { ...PEG_AIR[0], ...PEG_FLAP_S(-10), tail: { r: -14 } }, fx: [['cloudback', 8, 56, 0.55, 0.8], ['cloudback', 58, 58, 0.45, 0.7]] },
        { body: { dy: -12 }, parts: { ...PEG_FLAP_S(6), head: { r: 4 } }, blink: true, fx: [['cloud', 34, 52, 1.35], ['sparkle', 4, 2, '#ffe66d'], ['sparkle', 62, -4, '#ffe66d', 0.8]] },
    ],
};
const PEG_UP = (k) => ({ legL: { dy: -2 - k }, legR: { dy: -3 + k }, backL: { dy: -2 + k }, backR: { dy: -1 - k } });
const PEG_FACING = {
    Idle: pegWithWings(PUCA_FACING.Idle, i => PEG_FLAP_F([0, 3, 5, 2][i])),
    Walk: pegWithWings(PUCA_FACING.Walk, i => PEG_FLAP_F([0, 4, 0, 4][i])),
    Run: [
        { body: { dy: -9 },  parts: { ...PEG_UP(0), ...PEG_FLAP_F(-14), head: { r: -2 } } },
        { body: { dy: -11 }, parts: { ...PEG_UP(1), ...PEG_FLAP_F(18) } },
        { body: { dy: -13 }, parts: { ...PEG_UP(0), ...PEG_FLAP_F(54), head: { r: 2 } } },
        { body: { dy: -11 }, parts: { ...PEG_UP(-1), ...PEG_FLAP_F(20) } },
    ],
    Takeoff: [
        { body: { sy: 0.9, sx: 1.03 }, parts: { ...PEG_FLAP_F(-16), head: { dy: 2 } } },
        { body: { dy: -6, sy: 1.06, sx: 0.97 }, parts: { legL: { dy: -6 }, legR: { dy: -5 }, ...PEG_FLAP_F(48) }, fx: [['dust', 38, 61, 1], ['dust', 16, 61, 0.7]] },
        { body: { dy: -17 }, parts: { ...PEG_UP(1), ...PEG_FLAP_F(-10) }, fx: [['cloudback', 6, 56, 0.55, 0.8], ['cloudback', 58, 58, 0.45, 0.7]] },
        { body: { dy: -12 }, parts: { ...PEG_FLAP_F(4), head: { r: 3 } }, blink: true, fx: [['cloud', 32, 52, 1.2], ['sparkle', 2, 2, '#ffe66d'], ['sparkle', 62, -4, '#ffe66d', 0.8]] },
    ],
};
const PEG_MOVES = { side: PEG_SIDE, front: PEG_FACING, back: PEG_FACING };

function makePegasus(st) {
    const lock = (x, y, r, len, w = 3.4) => frond(x, y, r, len, w, st.mane, st.hair);
    const p = (d) => `<path d="${d}" fill="${st.mane}"/>`;
    const wing = (x, y, o = {}) => featherWing(x, y, { n: st.real ? 7 : 5, fat: st.real ? 2.7 : 3.4, feather: st.feather, covert: st.covert, line2: st.featherLine, ...o });
    return makeHorse({
        ...st, moves: PEG_MOVES,
        earShape: `<path d="M-3 2 C-3.6 -3 -2 -7 .6 -9.6 C3 -7 4 -3 3 2 Z" fill="${st.coat}"/><path d="M-.8 .6 C-1 -2.4 -.2 -4.4 .8 -5.6 C1.8 -4 2 -2 1.4 .6 Z" fill="${st.earIn}" stroke="none"/>`,
        mane: {
            side: lock(34.6, 30, -14, 13) + lock(33, 24, -34, 14) + p('M16.8 18.6 C16.6 11.6 24 8.4 30 11.6 C36 15 38 24 38.4 33 C35.6 34 33.4 32 32.4 28.6 C31.4 23 29 19.8 25.4 18.8 C22.6 21 19.4 21 16.8 18.6 Z'),
            frontBehind: lock(25, 15, 26, 19) + lock(39, 15, -26, 19),
            front: p('M24.4 14 C25.6 7 38.4 7 39.6 14 C38 15.8 36.4 15.4 35 14.2 C34.8 17 33 18.8 31 18.6 C31.6 17 31.2 15.6 30.4 14.4 C28.2 15.8 26 15.4 24.4 14 Z'),
            back: lock(27.6, 14, 14, 22) + lock(36.6, 14, -14, 22) + lock(32, 13, 0, 25, 4) + p('M24.4 15 C25.6 7 38.4 7 39.6 15 C37 18.4 34 19.2 32 18.2 C30 19.2 27 18.4 24.4 15 Z'),
        },
        tail: {
            side: lock(50.8, 37, -46, 19, 3.6) + lock(50.4, 38, -22, 20, 3.6),
            front: lock(43, 39, -40, 18, 3.4),
            back: lock(31, 36, 12, 20, 3.4) + lock(33.4, 36, -12, 21, 3.6),
        },
        wings: {
            sideFar: [{ id: 'wingFar', pivot: [34, 36], svg: wing(33, 34, { s: 0.94, feather: st.wingFar, covert: st.wingFar }) }],
            side: [{ id: 'wing', pivot: [37, 38], svg: wing(37, 38, { s: 1.08 }) }],
            front: [{ id: 'wingL', pivot: [24, 39], svg: wing(23, 39, { s: 0.94, flip: true }) }, { id: 'wingR', pivot: [40, 39], svg: wing(41, 39, { s: 0.94 }) }],
            back: [{ id: 'wingL', pivot: [27, 40], svg: wing(27, 40, { s: 0.98, flip: true }) }, { id: 'wingR', pivot: [37, 40], svg: wing(37, 40, { s: 0.98 }) }],
        },
    });
}
const sizePegasus = (views) => { views.side.scale = 0.98; views.front.scale = 0.97; return views; };

/* ---------- CUTE pegasus ---------- */
const PEGC = '#2b2140';
RIGS.pegasus = { name: 'Pegasus', color: '#5a9be0', special: 'Takeoff', feet: [32, 58], parts: [], poses: PEG_SIDE };
RIGS.pegasus.views = sizePegasus(makePegasus({
    line: PEGC, real: false, coat: 'url(#v-bfe6ff)', far: 'url(#v-8fb8e8)', muzzle: 'url(#v-fff6e8)', hoof: 'url(#v-ffd34d)', mane: 'url(#v-ffd34d)', hair: '', earIn: '#ffb3c1',
    feather: 'url(#v-ffffff)', covert: 'url(#v-eaf6ff)', wingFar: 'url(#v-c9d3e0)', featherLine: '',
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${PEGC}"/><circle cx="${x - 0.9}" cy="${y - 0.9}" r="1" fill="#fff"/>`,
    face: { side: `<circle cx="20" cy="28.4" r="2.1" fill="#ff9fb0" opacity=".65"/>`, front: `<circle cx="26" cy="25.4" r="2" fill="#ff9fb0" opacity=".65"/><circle cx="38" cy="25.4" r="2" fill="#ff9fb0" opacity=".65"/>` },
}));

/* ---------- REALISTIC pegasus ---------- */
const PEGR = '#1f3550';
const PEG_LINE = (d) => `<path d="${d}" stroke="#8ba2c0" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".9"/>`;
RIGS['pegasus-real'] = { name: 'Pegasus', style: 'Realistic', color: '#5f7fae', special: 'Takeoff', outline: PEGR, stroke: 1.6, feet: [32, 58], parts: [], poses: PEG_SIDE };
RIGS['pegasus-real'].views = sizePegasus(makePegasus({
    line: PEGR, real: true, coat: 'url(#r-pegcoat)', far: 'url(#r-pegfar)', muzzle: '#d8d4dc', hoof: '#c89a3c', mane: 'url(#r-pegmane)', hair: '#a87420', earIn: '#d8a8a8',
    feather: 'url(#r-pegwing)', covert: 'url(#r-pegcoat)', wingFar: '#a9bdd8', featherLine: '#7d9ac4',
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="2.2" ry="2.3" fill="url(#r-iris)" stroke="${PEGR}" stroke-width=".9"/><circle cx="${x}" cy="${y}" r="1.1" fill="#0c1828"/><circle cx="${x - 0.7}" cy="${y - 0.8}" r=".6" fill="#fff"/><path d="M${x - 2.6} ${y - 1.4} Q${x} ${y - 3.6} ${x + 2.6} ${y - 1.4}" stroke="${PEGR}" stroke-width=".9" fill="none" stroke-linecap="round"/>`,
    face: { side: PEG_LINE('M24 30 q1.4 2 .4 4.4 M16.6 24 q-1.4 2 -1.6 3.6'), front: PEG_LINE('M29.6 23.4 V26.6 M34.4 23.4 V26.6') },
    over: { side: PEG_LINE('M29 36 q2.4 3 2 7.6 M46 37 q2.6 3 1.6 7'), front: PEG_LINE('M27 41 q5 2 10 0'), back: PEG_LINE('M32 44 v6') },
}));
