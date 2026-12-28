/* =====================================================================
   CRYSTAL GOLEM  (cute + realistic, 4 directions)
   A slow, gentle giant made of rock, with crystals growing out of its
   head, shoulders and back, and a glowing gem for a heart. It walks with
   heavy, swaying steps. Special move: Shine, it curls in, then throws its
   arms up and every crystal lights up.
   All its shapes come from two small helpers: crystal() and rock paths.
   ===================================================================== */

// beams of light spreading out from (x, y), drawn behind the golem
FX.rays = (x, y, s = 1, o = 0.7, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" opacity="${o}">${[...Array(10)].map((_, i) =>
    `<path transform="rotate(${i * 36})" d="M-2.2 -8 L-5.4 ${i % 2 ? -34 : -42} L5.4 ${i % 2 ? -34 : -42} L2.2 -8 Z" fill="${i % 2 ? '#c8b0ff' : '#aef4ff'}" opacity=".6"/>`).join('')}</g>`;
FX.rays.behind = true;

RIG_DEFS += `
  <linearGradient id="r-golrock" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b4aeb0"/><stop offset=".5" stop-color="#827c82"/><stop offset="1" stop-color="#4c464e"/></linearGradient>
  <linearGradient id="r-golfar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7a747a"/><stop offset="1" stop-color="#3c363e"/></linearGradient>
  <linearGradient id="r-golcry" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2fbff"/><stop offset=".45" stop-color="#6fd0e8"/><stop offset="1" stop-color="#2a7aa8"/></linearGradient>
  <linearGradient id="r-golcry2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4e8ff"/><stop offset=".45" stop-color="#b08ae8"/><stop offset="1" stop-color="#5f3aa4"/></linearGradient>`;

/* One crystal growing from (x, y): straight sides and a pointed tip, with a bright face
   on the left where the light hits. rot 0 = straight up. */
const golemCrystal = (x, y, rot, len, w, fill, facet) => `<g transform="translate(${x} ${y}) rotate(${rot})">
    <path d="M${-w} 1 L${-w} ${-len * 0.66} L0 ${-len} L${w} ${-len * 0.66} L${w} 1 Z" fill="${fill}"/>
    <path d="M${-w * 0.7} 0 L${-w * 0.7} ${-len * 0.62} L${-w * 0.05} ${-len * 0.86} L${-w * 0.05} 0 Z" fill="#fff" opacity=".45" stroke="none"/><path d="M${w * 0.1} ${-len * 0.9} V0" stroke-width="${facet}" fill="none" opacity=".55"/></g>`;

const GOLEM_LIT = (o) => ({ litHead: { o }, litBody: { o }, core: { sx: 1 + o * 0.3, sy: 1 + o * 0.3 } });
const golemMoves = (side) => {
    // arms swing opposite to the legs; the whole body sways like something very heavy
    const step = (l, k) => side
        ? { legL: l > 0 ? { dx: -4 * k, dy: -1.6 * k, r: 6 } : { dx: 3 * k }, legR: l > 0 ? { dx: 3 * k } : { dx: -4 * k, dy: -1.6 * k, r: 6 }, armL: { r: -16 * k * l }, armR: { r: 16 * k * l } }
        : { [l > 0 ? 'legL' : 'legR']: { dy: -3 * k }, armL: { r: 5 * k, dy: l > 0 ? 1 : -1 }, armR: { r: -5 * k, dy: l > 0 ? -1 : 1 } };
    return {
        Idle: [
            { parts: {} },
            { body: { sy: 1.012 }, parts: { head: { dy: -0.4 }, armL: { dy: -0.6 }, armR: { dy: -0.6 }, core: { sx: 1.06, sy: 1.06 } } },
            { body: { sy: 1.012 }, parts: { head: { dy: -0.4 }, armL: { dy: -0.6 }, armR: { dy: -0.6 }, core: { sx: 1.12, sy: 1.12 } }, blink: true },
            { parts: { head: { r: 4 }, core: { sx: 1.06, sy: 1.06 } }, fx: [['sparkle', 52, 12, '#aef4ff', 0.7]] },
        ],
        Walk: [
            { body: { r: side ? -2 : -4 }, parts: { ...step(1, 1), head: { r: side ? 0 : 3 } } },
            { body: { dy: -1, sy: 1.01 }, parts: {} },
            { body: { r: side ? 1 : 4 }, parts: { ...step(-1, 1), head: { r: side ? 0 : -3 } } },
            { body: { dy: -1, sy: 1.01 }, parts: {} },
        ],
        // a lumbering charge: long steps, big arm swings, and dust from every footfall
        Run: [
            { body: { r: side ? -9 : -6, sy: 0.97 }, parts: { ...step(1, 1.7), head: { r: side ? 5 : 4 } }, fx: [['dust', side ? 50 : 42, 61, 1]] },
            { body: { r: side ? -9 : 0, dy: -4, sy: 1.02 }, parts: { ...step(1, 0.5), head: { r: 3 } } },
            { body: { r: side ? -7 : 6, sy: 0.97 }, parts: { ...step(-1, 1.7), head: { r: side ? 5 : -4 } }, fx: [['dust', side ? 54 : 12, 61, 1.1]] },
            { body: { r: side ? -9 : 0, dy: -4, sy: 1.02 }, parts: { ...step(-1, 0.5), head: { r: 3 } } },
        ],
        Shine: [
            { body: { sy: 0.92, sx: 1.03 }, parts: { head: { dy: 2.6 }, armL: { r: side ? 18 : -10 }, armR: { r: side ? 18 : 10 }, ...GOLEM_LIT(0) }, blink: true },
            { body: { sy: 1.02 }, parts: { armL: { r: side ? 50 : 90 }, armR: { r: side ? 76 : -90 }, ...GOLEM_LIT(0.5) }, fx: [['rays', 32, 34, 0.8, 0.6]] },
            { body: { sy: 1.04, dy: -1 }, parts: { armL: { r: side ? 82 : 142 }, armR: { r: side ? 122 : -142 }, head: { dy: -1 }, ...GOLEM_LIT(0.9) }, blink: true, fx: [['rays', 32, 32, 1.12, 0.85, 18], ['sparkle', 4, 8, '#ffffff', 1.1], ['sparkle', 60, 4, '#aef4ff', 1.1], ['sparkle', 62, 42, '#c8b0ff', 0.9]] },
            { parts: { armL: { r: side ? 20 : 14 }, armR: { r: side ? 20 : -14 }, ...GOLEM_LIT(0.3) }, fx: [['sparkle', 8, 22, '#aef4ff', 0.8], ['sparkle', 56, 14, '#c8b0ff', 0.9], ['sparkle', 32, -2, '#ffffff', 0.8]] },
        ],
    };
};
const GOLEM_FACING = golemMoves(false), GOLEM_SIDE = golemMoves(true);

function makeGolem(st) {
    const L = st.line, A = st.cryA, B = st.cryB;
    const c = (x, y, r, len, w, fill) => golemCrystal(x, y, r, len, w, fill, st.facet);
    // every crystal group is drawn once in color, and once in white for the Shine move ("lit")
    const cluster = (list) => list.map(([x, y, r, len, w, k]) => c(x, y, r, len, w, k ? B : A)).join('');
    const lit = (id, parent, list, behind) => ({ id, parent, behind, onlyIn: ['Shine'], pivot: [32, 32], svg: list.map(([x, y, r, len, w]) => c(x, y, r, len, w, '#f4ffff')).join('') });
    const shut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2.6} ${y} Q${x} ${y - 2.2} ${x + 2.6} ${y}`).join(' ')}" stroke="${st.eyeCol}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`;
    const crack = (d) => `<path d="${d}" stroke="${st.crackCol}" stroke-width="${st.crackW}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    const leg = (id, x, fill) => ({ id, pivot: [x, 50], svg: `<path d="M${x - 5} 48 H${x + 5} L${x + 6.4} 56 L${x + 5} 59.6 H${x - 5} L${x - 6.4} 56 Z" fill="${fill}"/>`, over: st.legMark(x) });
    // a rocky arm: upper stone, then a big fist
    const arm = (id, x, y, dx, fill, extra = {}) => ({ id, pivot: [x, y], svg: `<path d="M${x - 3.4} ${y - 2} L${x + 3.4} ${y - 2} L${x + 3.6 + dx * 0.5} ${y + 9} H${x - 3.6 + dx * 0.5} Z" fill="${fill}"/>
        <path d="M${x + dx - 4} ${y + 7.4} L${x + dx + 3.4} ${y + 7} L${x + dx + 6} ${y + 11} L${x + dx + 5} ${y + 17} L${x + dx} ${y + 19} L${x + dx - 5} ${y + 17} L${x + dx - 6} ${y + 11.6} Z" fill="${fill}"/>`, over: st.armMark(x + dx, y), ...extra });
    const core = (x, y, s = 1) => ({ id: 'core', parent: 'body', pivot: [x, y], svg: `<circle cx="${x}" cy="${y}" r="${7.4 * s}" fill="${st.coreGlow}" opacity=".35" stroke="none"/><path d="M${x} ${y - 5.6 * s} L${x + 4.4 * s} ${y - 1.4 * s} L${x} ${y + 5.8 * s} L${x - 4.4 * s} ${y - 1.4 * s} Z" fill="${B}"/><path d="M${x} ${y - 4.4 * s} L${x - 3 * s} ${y - 1.4 * s} L${x} ${y - 1.4 * s} Z" fill="#fff" opacity=".7" stroke="none"/><path d="M${x - 4 * s} ${y - 1.4 * s} H${x + 4 * s}" stroke-width="${st.facet}" fill="none" opacity=".6"/>` });
    const moss = (d) => `<path d="${d}" fill="${st.moss}"/>`;
    const flower = (x, y) => `<g stroke="${L}" stroke-width="${st.facet}">${[0, 72, 144, 216, 288].map(a => `<circle transform="rotate(${a} ${x} ${y})" cx="${x}" cy="${y - 2.1}" r="1.5" fill="#ffb8d8"/>`).join('')}<circle cx="${x}" cy="${y}" r="1.2" fill="#ffd34d"/></g>`;
    const headF = [[26.6, 13.4, -20, 10, 2.6, 1], [37.4, 13.4, 20, 10, 2.6, 1], [32, 12.4, 0, 14, 3.2, 0]];
    const shoulders = [[17.4, 29, -34, 13, 3, 0], [22.6, 26.4, -16, 9, 2.3, 1], [46.6, 29, 34, 13, 3, 0], [41.4, 26.4, 16, 9, 2.3, 1]];
    const backCluster = [[24.6, 35, -30, 12, 2.8, 1], [39.4, 35, 30, 12, 2.8, 1], [32, 44, 0, 17, 4, 0], [26.6, 46, -18, 11, 2.7, 0], [37.6, 46, 18, 11, 2.7, 1]];
    const headS = [[21.6, 12.8, -10, 10, 2.5, 1], [32, 14.4, 30, 11, 2.6, 1], [26.6, 12, 10, 14, 3.1, 0]];
    const spine = [[37.6, 26, 26, 15, 3.4, 0], [44, 31, 52, 15, 3.4, 1], [46.4, 39.4, 78, 11, 2.8, 0]];
    const torsoF = `<path d="M15.6 33 L21 25.6 L31 24 L43 25.6 L48.4 33 L47.6 45 L42 53 L22 53 L16.4 45 Z" fill="${st.rock}"/>`;
    return {
        front: {
            feet: [32, 59], poses: GOLEM_FACING,
            parts: [
                leg('legL', 25, st.rock), leg('legR', 39, st.rock),
                { id: 'body', pivot: [32, 53], svg: torsoF, over: crack('M20 34 L23.6 37 L22.6 40.6 M44 44 L40.6 46 L41 49.6 M27 50 L29 47.6') },
                { id: 'shards', parent: 'body', behind: true, pivot: [32, 30], svg: cluster(shoulders) }, lit('litBody', 'body', shoulders, true),
                core(32, 41),
                { id: 'mossy', parent: 'body', pivot: [43, 28], svg: moss('M39 25 C42 23.6 46.6 26.6 48.6 32.4 C46.6 34.4 45.4 32 44 33 C42.6 33.6 42.4 30.6 40.8 30.6 C39 30.4 38 27 39 25 Z'), over: flower(43.6, 28.4) },
                arm('armL', 14.6, 33, -1.6, st.rock), arm('armR', 49.4, 33, 1.6, st.rock),
                { id: 'head', pivot: [32, 28], svg: `<path d="M21.4 17 L25.4 12 H38.6 L42.6 17 L42 25.6 L37.6 30 H26.4 L22 25.6 Z" fill="${st.rock}"/>`,
                  over: crack('M37 12.8 L36 15.4 L38 17') + `<path d="M29 25.4 Q32 27.8 35 25.4" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/>${st.faceFront}`,
                  eyes: { open: st.eye(27.4, 20.4) + st.eye(36.6, 20.4), shut: shut([[27.4, 21], [36.6, 21]]) } },
                { id: 'headShards', parent: 'head', behind: true, pivot: [32, 13], svg: cluster(headF) }, lit('litHead', 'head', headF, true),
            ],
        },
        side: {
            feet: [32, 59], poses: GOLEM_SIDE,
            parts: [
                leg('legR', 38, st.far), arm('armR', 25.4, 33, -1, st.far),
                { id: 'body', pivot: [33, 53], svg: `<path d="M18.6 34 L23.6 26 L34 24 L43.4 28 L47.4 36 L46 46.6 L40 53 L24.6 53 L19 46 Z" fill="${st.rock}"/>`, over: crack('M41 45 L38 47 L38.6 50.4 M42.6 33 L40 35.6 L41 38.6') },
                { id: 'shards', parent: 'body', behind: true, pivot: [40, 32], svg: cluster(spine) }, lit('litBody', 'body', spine, true),
                core(22.4, 41.6, 0.8),
                { id: 'mossy', parent: 'body', pivot: [37, 27], svg: moss('M32 24.4 C36 22.8 42 25.6 44.6 30.6 C42.4 32.4 41.4 30.4 39.8 31.2 C38 32 37.6 29 35.8 29.2 C33.6 29.4 32 27 32 24.4 Z'), over: flower(38.4, 27.6) },
                leg('legL', 27.6, st.rock),
                { id: 'head', pivot: [27, 28], svg: `<path d="M14.6 18 L19 12.6 L31 12 L36.4 17 L36.6 25 L32 30 L19 30 L14.4 25.6 Z" fill="${st.rock}"/>`,
                  over: crack('M31 13 L29.6 16 L31.6 18') + `<path d="M15.4 25.6 Q18 27.2 20.8 25.8" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/>${st.faceSide}`,
                  eyes: { open: st.eye(20.4, 20.4), shut: shut([[20.4, 21]]) } },
                { id: 'headShards', parent: 'head', behind: true, pivot: [27, 13], svg: cluster(headS) }, lit('litHead', 'head', headS, true),
                arm('armL', 34, 34, -1, st.rock),
            ],
        },
        back: {
            feet: [32, 59], poses: GOLEM_FACING,
            parts: [
                leg('legL', 25, st.rock), leg('legR', 39, st.rock),
                { id: 'head', pivot: [32, 28], svg: `<path d="M21.4 17 L25.4 12 H38.6 L42.6 17 L42 25.6 L37.6 30 H26.4 L22 25.6 Z" fill="${st.rock}"/>`, over: crack('M27 13 L28.6 16 L26.6 19') },
                { id: 'headShards', parent: 'head', behind: true, pivot: [32, 13], svg: cluster(headF) }, lit('litHead', 'head', headF, true),
                { id: 'body', pivot: [32, 53], svg: torsoF, over: crack('M19.6 40 L22.6 42 L21.6 45 M44.6 38 L42 40.6') },
                { id: 'shardsUp', parent: 'body', behind: true, pivot: [32, 30], svg: cluster(shoulders) },
                { id: 'shards', parent: 'body', pivot: [32, 42], svg: cluster(backCluster) }, lit('litBody', 'body', backCluster),
                ...(st.real ? [{ id: 'mossy', parent: 'body', pivot: [32, 50], svg: moss('M21.6 48 C24.6 45.6 28 47.6 31 46.4 C34.6 45.2 39 46.6 42.6 48 C43 50.6 42 53.6 40 53 C38 52.6 37 55 34.6 53.6 C32 52.6 30.6 55.4 28 53.6 C25.6 52.4 23 54.4 22 52 Z') }] : []),   // only the realistic golem has moss on its back
                arm('armL', 14.6, 33, -1.6, st.rock), arm('armR', 49.4, 33, 1.6, st.rock),
            ],
        },
    };
}

/* ---------- CUTE crystal golem ---------- */
const GOLC = '#2b2140';
RIGS.golem = { name: 'Crystal Golem', color: '#5a9ab8', special: 'Shine', feet: [32, 59], parts: [], poses: GOLEM_SIDE };
RIGS.golem.views = makeGolem({
    line: GOLC, real: false, rock: 'url(#v-8f8a94)', far: 'url(#v-6b5560)', cryA: 'url(#v-7fd0ff)', cryB: 'url(#v-b49bff)', moss: 'url(#v-8fdc5a)', coreGlow: '#c8b0ff',
    facet: 1, thin: 1.6, crackCol: '#5a5560', crackW: 1.5, eyeCol: GOLC,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.7" fill="${GOLC}"/><circle cx="${x - 0.8}" cy="${y - 0.9}" r="1.1" fill="#aef4ff"/><circle cx="${x + 0.9}" cy="${y + 0.9}" r=".6" fill="#aef4ff"/>`,
    faceFront: `<circle cx="25" cy="24.6" r="2" fill="#ff9fb0" opacity=".7"/><circle cx="39" cy="24.6" r="2" fill="#ff9fb0" opacity=".7"/>`,
    faceSide: `<circle cx="24" cy="24.8" r="2" fill="#ff9fb0" opacity=".7"/>`, legMark: () => '', armMark: () => '',
});

/* ---------- REALISTIC crystal golem ---------- */
const GOLR = '#2c1d18';
RIGS['golem-real'] = { name: 'Crystal Golem', style: 'Realistic', color: '#5c565e', special: 'Shine', outline: GOLR, stroke: 1.6, feet: [32, 59], parts: [], poses: GOLEM_SIDE };
const GOLEM_CHIP = (d) => `<path d="${d}" stroke="#d8d2d4" stroke-width=".9" fill="none" stroke-linecap="round" opacity=".65"/>`;
RIGS['golem-real'].views = makeGolem({
    line: GOLR, real: true, rock: 'url(#r-golrock)', far: 'url(#r-golfar)', cryA: 'url(#r-golcry)', cryB: 'url(#r-golcry2)', moss: '#6a8a3c', coreGlow: '#b08ae8',
    facet: 0.6, thin: 1, crackCol: '#3a343c', crackW: 0.9, eyeCol: '#aef4ff',
    // deep-set glowing eyes
    eye: (x, y) => `<path d="M${x - 3.4} ${y - 2} L${x + 3.4} ${y - 2} L${x + 2.6} ${y + 2.4} L${x - 2.6} ${y + 2.4} Z" fill="#241c22"/><ellipse cx="${x}" cy="${y + 0.2}" rx="1.9" ry="1.6" fill="#8fe8ff"/><ellipse cx="${x}" cy="${y + 0.2}" rx=".9" ry=".8" fill="#fff"/>`,
    faceFront: GOLEM_CHIP('M22.4 17.4 L25.8 13.2 H31') + `<path d="M23.6 17.4 L30 18 M40.4 17.4 L34 18" stroke="#3a343c" stroke-width="1.1" stroke-linecap="round"/>`,
    faceSide: GOLEM_CHIP('M15.6 18.4 L19.4 13.8 L25 13.4') + `<path d="M16.4 17.6 L24 18" stroke="#3a343c" stroke-width="1.1" stroke-linecap="round"/>`,
    legMark: (x) => GOLEM_CHIP(`M${x - 4} 49.6 L${x - 5} 55`) + `<path d="M${x - 1.8} 57.4 v2 M${x + 1.8} 57.4 v2" stroke="#3a343c" stroke-width=".9" stroke-linecap="round"/>`,
    armMark: (x, y) => GOLEM_CHIP(`M${x - 4.6} ${y + 12} L${x - 3} ${y + 8.6} L${x + 1} ${y + 8.4}`) + `<path d="M${x - 1.6} ${y + 14} v3.4 M${x + 1.8} ${y + 14} v3" stroke="#3a343c" stroke-width=".9" stroke-linecap="round"/>`,
});
