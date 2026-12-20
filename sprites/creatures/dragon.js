/* =====================================================================
   DRAGON  (cute + realistic, 4 directions)
   The last and grandest creature: a chubby green dragon with leathery
   wings. It waddles when it walks, and when it runs it takes off and
   flies (like the Imp), wings beating while its shadow stays on the
   ground. Special move: Fire, it rears back, breathes a big cone of fire,
   and finishes with a smoky puff.
   Both styles come from one builder (makeDragon) with different paint.
   ===================================================================== */

// a cone of fire pointing left from (x, y); rot turns it (-90 = down, 90 = up)
FX.firebreath = (x, y, s = 1, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" stroke="#7a2a10" stroke-width="1" stroke-linejoin="round">
    <path d="M0 0 C-6 -7 -14 -9 -24 -5 C-19 -2.4 -20 2.4 -24 5 C-14 9 -6 7 0 0 Z" fill="#ff8a3d"/>
    <path d="M-2 0 C-6 -3.6 -11 -4.6 -17 -2.6 C-14 -1 -14 1 -17 2.6 C-11 4.6 -6 3.6 -2 0 Z" fill="#ffe066" stroke="none"/></g>`;
FX.smoke = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#c9c2d0" fill-opacity=".85" stroke="#6b6070" stroke-width="1">
    <circle cx="0" cy="0" r="3.4"/><circle cx="-4" cy="-4" r="2.6"/><circle cx="-1" cy="-8" r="2"/></g>`;

RIG_DEFS += `
  <linearGradient id="r-dragon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fd08a"/><stop offset=".55" stop-color="#2f9a5a"/><stop offset="1" stop-color="#175a34"/></linearGradient>
  <linearGradient id="r-dragonfar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f8050"/><stop offset="1" stop-color="#123e24"/></linearGradient>
  <linearGradient id="r-dragonwing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b8eac0"/><stop offset=".6" stop-color="#5aae72"/><stop offset="1" stop-color="#2a6a40"/></linearGradient>
  <linearGradient id="r-dragonbelly" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0c0"/><stop offset="1" stop-color="#d8b060"/></linearGradient>
  <linearGradient id="r-dragonsnout" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ad8a0"/><stop offset="1" stop-color="#3a9a5e"/></linearGradient>`;

const DRAGON_FACING = {
    Idle: [
        { parts: {} },
        { body: { sy: 1.015 }, parts: { wingL: { r: 6 }, wingR: { r: -6 }, tail: { r: 4 } } },
        { body: { sy: 1.015 }, parts: { wingL: { r: 3 }, wingR: { r: -3 } }, blink: true },
        { parts: { head: { r: 3 }, tail: { r: -4 } }, fx: [['smoke', 8, 20, 0.5]] },
    ],
    Walk: [
        { body: { r: -4 }, parts: { footL: { dy: -2.5 }, tail: { r: 6 } } },
        { body: { dy: -1.2 } },
        { body: { r: 4 },  parts: { footR: { dy: -2.5 }, tail: { r: -6 } } },
        { body: { dy: -1.2 } },
    ],
    // flying: up, middle, down, middle wing beats
    Run: [
        { body: { dy: -11 }, parts: { wingL: { r: 28 }, wingR: { r: -28 }, footL: { dy: -2 }, footR: { dy: -2 }, tail: { r: 6 } } },
        { body: { dy: -13, sy: 1.02 }, parts: { wingL: { r: 6 }, wingR: { r: -6 }, footL: { dy: -2 }, footR: { dy: -2 }, tail: { r: 10 } } },
        { body: { dy: -12, sy: 0.98 }, parts: { wingL: { r: -22 }, wingR: { r: 22 }, footL: { dy: -2 }, footR: { dy: -2 }, tail: { r: 4 } } },
        { body: { dy: -10 }, parts: { wingL: { r: 4 }, wingR: { r: -4 }, footL: { dy: -2 }, footR: { dy: -2 } } },
    ],
    Fire: [
        { body: { sy: 1.05 }, parts: { head: { dy: -1.5 }, wingL: { r: 12 }, wingR: { r: -12 } } },
        { body: { sy: 0.97 }, parts: { head: { dy: 1 } }, fx: [['firebreath', 32, 37, 0.7, -90]] },
        { body: { sy: 0.97 }, parts: { head: { dy: 1 }, wingL: { r: -6 }, wingR: { r: 6 } }, fx: [['firebreath', 32, 37, 1, -90]] },
        { parts: { head: { r: -3 } }, blink: true, fx: [['smoke', 30, 34, 0.8], ['smoke', 38, 30, 0.6]] },
    ],
};
const DRAGON_SIDE = {
    Idle: DRAGON_FACING.Idle,
    Walk: [
        { body: { r: -3 }, parts: { footF: { dx: -3 }, footB: { dx: 2 }, tail: { r: 6 }, wing: { r: -4 } } },
        { body: { dy: -1.2 } },
        { body: { r: 3 }, parts: { footF: { dx: 2 }, footB: { dx: -3 }, tail: { r: -6 }, wing: { r: 4 } } },
        { body: { dy: -1.2 } },
    ],
    Run: [
        { body: { dy: -11, r: -10 }, parts: { wing: { r: -24 }, wingFar: { r: -20 }, footF: { dx: 3, dy: -2 }, footB: { dx: 4, dy: -2 }, tail: { r: 6 } }, fx: [['speed', 62, 30]] },
        { body: { dy: -13, r: -10 }, parts: { wing: { r: 0 }, wingFar: { r: 2 }, footF: { dx: 3, dy: -2 }, footB: { dx: 4, dy: -2 }, tail: { r: 10 } }, fx: [['speed', 62, 26]] },
        { body: { dy: -12, r: -10 }, parts: { wing: { r: 30 }, wingFar: { r: 24 }, footF: { dx: 3, dy: -2 }, footB: { dx: 4, dy: -2 }, tail: { r: 4 } }, fx: [['speed', 62, 30]] },
        { body: { dy: -10, r: -10 }, parts: { wing: { r: 8 }, wingFar: { r: 6 }, footF: { dx: 3, dy: -2 }, footB: { dx: 4, dy: -2 } }, fx: [['speed', 62, 34]] },
    ],
    Fire: [
        { body: { sy: 1.04 }, parts: { head: { r: 10 }, wing: { r: -10 } } },
        { parts: { head: { r: -4 } }, fx: [['firebreath', 7, 33, 0.7]] },
        { parts: { head: { r: -6 }, wing: { r: 6 } }, fx: [['firebreath', 7, 34, 1]] },
        { parts: { head: { r: 3 } }, blink: true, fx: [['smoke', 6, 30, 0.8], ['smoke', 12, 24, 0.6]] },
    ],
};

// seen from behind, the fire goes up over its head (not out the back!)
const DRAGON_BACK = Object.assign({}, DRAGON_FACING, { Fire: [
    { body: { sy: 1.05 }, parts: { head: { dy: 1.5 }, wingL: { r: 12 }, wingR: { r: -12 } } },
    { body: { sy: 1.02 }, parts: { head: { dy: -1.5 } }, fx: [['firebreath', 32, 16, 0.7, 90]] },
    { body: { sy: 1.02 }, parts: { head: { dy: -2 }, wingL: { r: -6 }, wingR: { r: 6 } }, fx: [['firebreath', 32, 16, 1, 90]] },
    { parts: { head: { r: 3 } }, fx: [['smoke', 30, 6, 0.8], ['smoke', 38, 2, 0.6]] },
] });

function makeDragon(st) {
    const L = st.line;
    const eyeShut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2.6} ${y} Q${x} ${y + 2} ${x + 2.6} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    const foot = (id, x) => ({ id, pivot: [x, 55], svg: `<ellipse cx="${x}" cy="57.5" rx="6" ry="3.5" fill="${st.scale}"/>`, over: st.claws(x) });
    const wingLeft = `<path d="M22 38 C10 30 2 18 4 12 C8 16 12 16 13 20 C16 18 19 22 18 26 C22 26 24 30 25 34 Z" fill="${st.wing}"/>`;
    const wingRight = `<path d="M42 38 C54 30 62 18 60 12 C56 16 52 16 51 20 C48 18 45 22 46 26 C42 26 40 30 39 34 Z" fill="${st.wing}"/>`;
    const bones = (d) => `<path d="${d}" stroke="${L}" stroke-width="${st.boneW}" fill="none" stroke-linecap="round"/>`;
    return {
        side: {
            feet: [32, 58], scale: 1.04, poses: DRAGON_SIDE,
            parts: [
                { id: 'wingFar', pivot: [38, 31], svg: `<path d="M36 30 C38 14 48 6 54 8 C51 12 53 16 49 19 C51 23 47 27 43 27 C43 31 39 33 36 32 Z" fill="${st.far}"/>` },
                { id: 'tail', pivot: [44, 47], svg: `<path d="M44 51 C56 53 60 44 58 36 L63 32 L56 30 C55 41 52 46 44 44 Z" fill="${st.scale}"/>`, over: st.tailSide },
                foot('footB', 42),
                { id: 'body', pivot: [36, 56], svg: `<path d="M38 33 L41 26 L44 32 M45 37 L49 31 L50 38" fill="${st.spike}"/><ellipse cx="36" cy="44" rx="15" ry="13" fill="${st.scale}"/>
                    <ellipse cx="31" cy="47" rx="8" ry="9" fill="${st.belly}"/><path d="M24.5 44 H37.5 M24 48.5 H38 M25 53 H37" stroke-width="${st.bellyW}" fill="none"/>`,
                  over: `<ellipse cx="38" cy="38" rx="7" ry="4" fill="#fff" opacity=".3"/>${st.scalesSide}` },
                foot('footF', 26),
                { id: 'wing', pivot: [40, 33], svg: `<path d="M38 32 C42 15 55 8 61 11 C57 15 59 19 55 22 C57 26 53 30 49 30 C49 34 43 36 38 35 Z" fill="${st.wing}"/>` + bones('M44 31 L55 16 M47 32 L56 23') },
                { id: 'head', pivot: [28, 34], svg: `<path d="M25.5 17 L29 5 L31.5 17.5 Z M17 18 L16.5 8 L22.5 16 Z" fill="${st.horn}"/>
                    <ellipse cx="23" cy="26" rx="12" ry="10.5" fill="${st.scale}"/><ellipse cx="12.5" cy="30.5" rx="7" ry="5.5" fill="${st.snout}"/>
                    <path d="M7.5 34 Q13 37.5 18 34" fill="none" stroke-width="${st.mouthW}"/>`,
                  over: `<circle cx="9.5" cy="29" r="1.2" fill="${L}"/><circle cx="13.5" cy="28.5" r="1.2" fill="${L}"/><path d="M14 34.8 L15 37.2 L16 34.6 Z" fill="#fff"/>${st.faceSide}`,
                  eyes: { open: st.eye(22.6, 23.6), shut: eyeShut([[22.6, 24]]) } },
            ],
        },
        front: {
            feet: [32, 58], poses: DRAGON_FACING,
            parts: [
                { id: 'wingL', pivot: [24, 34], svg: wingLeft + bones('M20 33 L7 15 M21 30 L13 20'), over: st.membraneL },
                { id: 'wingR', pivot: [40, 34], svg: wingRight + bones('M44 33 L57 15 M43 30 L51 20'), over: st.membraneR },
                { id: 'tail', pivot: [44, 50], svg: `<path d="M44 53 C54 55 58 48 58 42 L62 40 L56 37 C55 44 52 48 44 48 Z" fill="${st.scale}"/>` },
                foot('footL', 24), foot('footR', 40),
                { id: 'body', pivot: [32, 56], svg: `<ellipse cx="32" cy="45" rx="13" ry="12" fill="${st.scale}"/>
                    <ellipse cx="32" cy="48" rx="8" ry="8.6" fill="${st.belly}"/><path d="M25.4 45 H38.6 M25 49.4 H39 M26 53.6 H38" stroke-width="${st.bellyW}" fill="none"/>`,
                  over: st.scalesFront },
                { id: 'head', pivot: [32, 36], svg: `<path d="M22 18 L19 6 L26 15 Z M42 18 L45 6 L38 15 Z" fill="${st.horn}"/>
                    <ellipse cx="32" cy="26" rx="12" ry="10" fill="${st.scale}"/><ellipse cx="32" cy="31.5" rx="7" ry="5" fill="${st.snout}"/>
                    <path d="M27 34.4 Q32 37.4 37 34.4" fill="none" stroke-width="${st.mouthW}"/>`,
                  over: `<circle cx="29.6" cy="30.4" r="1.1" fill="${L}"/><circle cx="34.4" cy="30.4" r="1.1" fill="${L}"/><path d="M28.6 35.2 L29.4 37.2 L30.4 35.6 Z M35.4 35.2 L34.6 37.2 L33.6 35.6 Z" fill="#fff"/>
                     <ellipse cx="28" cy="19.6" rx="4" ry="2" fill="#fff" opacity=".3"/>${st.faceFront}`,
                  eyes: { open: st.eye(26.6, 24) + st.eye(37.4, 24), shut: eyeShut([[26.6, 24.4], [37.4, 24.4]]) } },
            ],
        },
        back: {
            feet: [32, 58], poses: DRAGON_BACK,
            parts: [
                foot('footL', 24), foot('footR', 40),
                { id: 'head', pivot: [32, 36], svg: `<path d="M22 18 L19 6 L26 15 Z M42 18 L45 6 L38 15 Z" fill="${st.horn}"/><ellipse cx="32" cy="26" rx="12" ry="10" fill="${st.scale}"/>`,
                  over: `<ellipse cx="32" cy="20" rx="5" ry="2.4" fill="#fff" opacity=".3"/>` },
                { id: 'body', pivot: [32, 56], svg: `<ellipse cx="32" cy="45" rx="13" ry="12" fill="${st.scale}"/>
                    <path d="M32 33 L29.6 37 L34.4 37 Z M32 39 L29.6 43 L34.4 43 Z M32 45 L29.6 49 L34.4 49 Z" fill="${st.spike}"/>`, over: st.scalesBack },
                { id: 'wingL', pivot: [27, 37], svg: `<path d="M28 40 C16 36 5 26 3 17 C8 20 11 20 13 24 C15 22 19 25 19 29 C23 29 25 32 27 34 Z" fill="${st.wing}"/>` + bones('M25 37 L7 20 M25 33 L14 25'), over: st.membraneBackL },
                { id: 'wingR', pivot: [37, 37], svg: `<path d="M36 40 C48 36 59 26 61 17 C56 20 53 20 51 24 C49 22 45 25 45 29 C41 29 39 32 37 34 Z" fill="${st.wing}"/>` + bones('M39 37 L57 20 M39 33 L50 25'), over: st.membraneBackR },
                { id: 'tail', pivot: [32, 52], svg: `<path d="M34 52 C34 58 28 61 20 58 L14 60 L16 54 C22 56 28 55 29 50 Z" fill="${st.scale}"/>` },
            ],
        },
    };
}

/* ---------- CUTE dragon ---------- */
const DRC = '#2b2140';
RIGS.dragon = { name: 'Dragon', color: '#3fbf6b', special: 'Fire', feet: [32, 58], parts: [], poses: DRAGON_SIDE };
RIGS.dragon.views = makeDragon({
    line: DRC, scale: 'url(#v-3fbf6b)', far: 'url(#v-3a7d5c)', wing: 'url(#v-8fe3a8)', belly: 'url(#v-ffe7a3)', snout: 'url(#v-56d27f)',
    horn: 'url(#v-fff3d6)', spike: 'url(#v-ffb84d)', boneW: 1.8, bellyW: 1.6, mouthW: 2,
    eye: (x, y) => `<ellipse cx="${x + 0.4}" cy="${y - 0.4}" rx="4" ry="4.2" fill="#fff" stroke="${DRC}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="2.3" fill="${DRC}"/><circle cx="${x - 0.8}" cy="${y - 0.8}" r=".9" fill="#fff"/>`,
    faceSide: `<circle cx="27" cy="31" r="2" fill="#ff9fb0" opacity=".5"/>`,
    faceFront: `<circle cx="22.6" cy="29.6" r="2" fill="#ff9fb0" opacity=".5"/><circle cx="41.4" cy="29.6" r="2" fill="#ff9fb0" opacity=".5"/>`,
    claws: () => '', tailSide: '', scalesSide: '', scalesFront: '', scalesBack: '',
    membraneL: '', membraneR: '', membraneBackL: '', membraneBackR: '',
});

/* ---------- REALISTIC dragon ---------- */
const DRR = '#2c1d18';
const DR_SCALES = (pts) => `<g fill="none" stroke="#175a34" stroke-width=".7" opacity=".75">${pts.map(([x, y]) => `<path d="M${x} ${y} q1.6 1.6 3.2 0 M${x + 1.6} ${y + 2.4} q1.6 1.6 3.2 0"/>`).join('')}</g>`;
const DR_MEMBRANE = (d) => `<path d="${d}" stroke="#2a6a40" stroke-width=".6" fill="none" opacity=".8"/>`;
RIGS['dragon-real'] = { name: 'Dragon', style: 'Realistic', color: '#2f9a5a', special: 'Fire', outline: DRR, stroke: 1.6, feet: [32, 58], parts: [], poses: DRAGON_SIDE };
RIGS['dragon-real'].views = makeDragon({
    line: DRR, scale: 'url(#r-dragon)', far: 'url(#r-dragonfar)', wing: 'url(#r-dragonwing)', belly: 'url(#r-dragonbelly)', snout: 'url(#r-dragonsnout)',
    horn: 'url(#r-imphorn)', spike: '#e0a040', boneW: 1.3, bellyW: 1, mouthW: 1.4,
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="2.8" ry="2.6" fill="url(#r-iris-gold)" stroke="${DRR}" stroke-width=".8"/><ellipse cx="${x}" cy="${y}" rx=".6" ry="2.2" fill="${DRR}"/><circle cx="${x - 0.9}" cy="${y - 0.9}" r=".55" fill="#fff"/>
        <path d="M${x - 3.6} ${y - 3.4} Q${x} ${y - 5.2} ${x + 3.6} ${y - 3}" stroke="${DRR}" stroke-width="1.2" fill="none" stroke-linecap="round"/>`,
    faceSide: DR_SCALES([[20, 30], [27, 28]]) + `<path d="M8 27 q2 -2 4 -1.6" stroke="#175a34" stroke-width=".7" fill="none"/>`,
    faceFront: DR_SCALES([[22, 27], [39, 27]]),
    claws: (x) => `<path d="M${x - 4} 59.6 l-1 1.2 M${x - 1} 60.4 l-.4 1.4 M${x + 2} 60.4 l.4 1.4" stroke="#f0e6d0" stroke-width="1.1" stroke-linecap="round"/>`,
    tailSide: DR_SCALES([[48, 46], [53, 42]]),
    scalesSide: DR_SCALES([[40, 40], [44, 46], [38, 50], [46, 52]]),
    scalesFront: DR_SCALES([[20, 42], [41, 42], [21, 49], [40, 49]]),
    scalesBack: DR_SCALES([[22, 40], [38, 40], [24, 48], [36, 49]]),
    membraneL: DR_MEMBRANE('M19 30 L5 14 M18 34 L9 22'), membraneR: DR_MEMBRANE('M45 30 L59 14 M46 34 L55 22'),
    membraneBackL: DR_MEMBRANE('M22 31 L6 19 M24 36 L11 26'), membraneBackR: DR_MEMBRANE('M42 31 L58 19 M40 36 L53 26'),
});
