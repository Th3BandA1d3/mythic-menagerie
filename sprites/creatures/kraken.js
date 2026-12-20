/* =====================================================================
   KRAKEN  (cute + realistic, 4 directions)
   A giant purple octopus, the deep-sea legend. It walks by rippling its
   tentacles like a real octopus crawling. It runs like a real octopus
   swims: "jet propulsion". It squeezes its body, shoots forward with the
   tentacles streaming behind, then spreads out again. Special move: Ink,
   it puffs out a dark ink cloud, hides inside it, and pops back out.
   Both styles come from one builder (makeKraken) with different paint.
   ===================================================================== */

FX.inkcloud = (x, y, s = 1, o = 0.9) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#3a2a5a" fill-opacity="${o}" stroke="#1a1030" stroke-width="1">
    <circle cx="-10" cy="-4" r="7"/><circle cx="10" cy="-5" r="7.6"/><circle cx="0" cy="-11" r="8.6"/><circle cx="-2" cy="-2" r="7"/>
    <circle cx="-4" cy="-13" r="1.4" fill="#8a76c0" stroke="none"/><circle cx="6" cy="-7" r="1" fill="#8a76c0" stroke="none"/></g>`;

RIG_DEFS += `
  <radialGradient id="r-kraken" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#b48ae8"/><stop offset=".55" stop-color="#6a3fb0"/><stop offset="1" stop-color="#341a68"/></radialGradient>
  <linearGradient id="r-krakenarm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4cc4"/><stop offset="1" stop-color="#4a2a8a"/></linearGradient>
  <radialGradient id="r-krakeneye" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#fff8d0"/><stop offset=".7" stop-color="#f0c860"/><stop offset="1" stop-color="#a07020"/></radialGradient>`;

// five tentacles t1..t5 (t3 in the middle)
const KRAKEN_FACING = {
    Idle: [
        { parts: { t1: { r: 0 }, t5: { r: 0 } } },
        { body: { sy: 1.02 }, parts: { t1: { r: 6 }, t2: { r: -4 }, t4: { r: 4 }, t5: { r: -6 } } },
        { body: { sy: 1.02 }, parts: { t1: { r: 3 }, t5: { r: -3 }, t3: { r: 6 } }, blink: true },
        { parts: { t2: { r: 6 }, t4: { r: -6 }, t3: { r: -4 } }, fx: [['bubbles', 50, 16, 0.5]] },
    ],
    Walk: [
        { body: { r: -3 }, parts: { t1: { r: 12 }, t2: { r: -8 }, t3: { r: 6 }, t4: { r: 8 }, t5: { r: -12 } } },
        { body: { dy: -1.5 } },
        { body: { r: 3 },  parts: { t1: { r: -8 }, t2: { r: 8 }, t3: { r: -6 }, t4: { r: -8 }, t5: { r: 8 } } },
        { body: { dy: -1.5 } },
    ],
    // jet propulsion: squeeze, shoot up, spread, settle
    Run: [
        { body: { sy: 1.1, sx: 0.88 }, parts: { t1: { r: -16 }, t2: { r: -10 }, t4: { r: 10 }, t5: { r: 16 } } },
        { body: { dy: -10, sy: 1.12, sx: 0.86 }, parts: { t1: { r: -24 }, t2: { r: -14 }, t4: { r: 14 }, t5: { r: 24 }, t3: { r: 0 } }, fx: [['bubbles', 32, 60, 0.9]] },
        { body: { dy: -8, sy: 0.92, sx: 1.08 }, parts: { t1: { r: 18 }, t2: { r: 10 }, t4: { r: -10 }, t5: { r: -18 } }, fx: [['bubbles', 20, 54, 0.6]] },
        { body: { dy: -3, sy: 0.96, sx: 1.04 }, parts: { t1: { r: 8 }, t5: { r: -8 } } },
    ],
    Ink: [
        { body: { sy: 0.9, sx: 1.08 }, parts: { t1: { r: 10 }, t5: { r: -10 } } },
        { body: { o: 0.7, dy: -2 }, fx: [['inkcloud', 32, 60, 1.1]] },
        { body: { o: 0.2 }, fx: [['inkcloud', 32, 58, 1.6], ['inkcloud', 32, 40, 1.2, 0.8]] },
        { body: { sy: 1.04 }, parts: { t1: { r: -20 }, t5: { r: 20 } }, blink: true, fx: [['inkcloud', 50, 60, 0.4, 0.4], ['sparkle', 12, 10, '#e3dcff']] },
    ],
};
const KRAKEN_SIDE = {
    Idle: KRAKEN_FACING.Idle,
    Walk: KRAKEN_FACING.Walk,
    // swimming sideways: mantle leads, tentacles stream behind
    Run: [
        { body: { sy: 1.08, sx: 0.9 }, parts: { t1: { r: -10 }, t2: { r: -6 }, t4: { r: 8 } } },
        { body: { dy: -9, r: -24, sx: 1.08, sy: 0.9 }, parts: { t1: { r: -30 }, t2: { r: -26 }, t3: { r: -24 }, t4: { r: -14 }, t5: { r: -20 } }, fx: [['speed', 62, 30], ['bubbles', 56, 52, 0.7]] },
        { body: { dy: -7, r: -18 }, parts: { t1: { r: 10 }, t2: { r: 6 }, t3: { r: 0 }, t4: { r: 6 }, t5: { r: 4 } }, fx: [['speed', 62, 34]] },
        { body: { dy: -3, r: -8 }, parts: { t1: { r: 4 }, t4: { r: -4 } } },
    ],
    Ink: KRAKEN_FACING.Ink,
};

function makeKraken(st) {
    const L = st.line;
    // a tentacle: an outlined thick line, a lighter stripe, then suckers
    const arm = (id, pivot, d, dots, color, behind) => ({ id, pivot, svg: `<path d="${d}" fill="none" stroke="${L}" stroke-width="${st.armOut}"/>
        <path d="${d}" fill="none" stroke="${behind ? st.armFar : color}" stroke-width="${st.armIn}"/>
        <path d="${d}" fill="none" stroke="${st.stripe}" stroke-width="${st.stripeW}" opacity=".55"/>`,
        over: dots.map(([x, y], i) => st.sucker(x, y, i)).join('') });
    const eyeShut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 4} ${y} Q${x} ${y + 3} ${x + 4} ${y}`).join(' ')}" stroke="${L}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    const MANTLE = 'M10 30 C10 14 20 4 32 4 C44 4 54 14 54 30 C54 40 44 46 32 46 C20 46 10 40 10 30 Z';
    const FRONT_ARMS = [
        arm('t1', [16, 38], 'M14 38 C6 42 4 52 10 56 C14 58 16 54 13 52', [[7, 48], [9, 53]], st.armA),
        arm('t5', [48, 38], 'M50 38 C58 42 60 52 54 56 C50 58 48 54 51 52', [[57, 48], [55, 53]], st.armA),
        arm('t2', [23, 42], 'M22 42 C18 50 20 58 26 58 C29 58 29 54 26 54', [[19, 52], [23, 57]], st.armB),
        arm('t4', [41, 42], 'M42 42 C46 50 44 58 38 58 C35 58 35 54 38 54', [[45, 52], [41, 57]], st.armB),
        arm('t3', [32, 44], 'M32 44 C32 52 30 58 34 60', [[31, 54], [32, 50]], st.armB),
    ];
    return {
        front: {
            feet: [32, 60], poses: KRAKEN_FACING,
            parts: [
                ...FRONT_ARMS,
                { id: 'head', pivot: [32, 44], svg: `<path d="${MANTLE}" fill="${st.mantle}"/>`,
                  over: `<path d="M28 37 Q32 40 36 37" stroke="${L}" stroke-width="2" fill="none" stroke-linecap="round"/>
                     <path d="M18 12 C22 8 28 7 32 7" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".55"/>${st.mantleFront}`,
                  eyes: { open: st.eye(23, 27) + st.eye(41, 27), shut: eyeShut([[23, 27], [41, 27]]) } },
            ],
        },
        side: {
            feet: [32, 60], poses: KRAKEN_SIDE,
            parts: [
                arm('t4', [42, 40], 'M42 40 C50 44 56 50 54 56 C52 58.4 50 56 52 54', [[53, 50]], st.armA, true),
                arm('t5', [36, 43], 'M36 43 C38 50 38 57 43 57 C46 57 46 54 44 54', [[39, 52]], st.armA, true),
                { id: 'head', pivot: [34, 44], svg: `<path d="M18 30 C16 16 26 5 38 6 C50 7 56 20 52 31 C49 40 41 45 32 45 C24 45 19 39 18 30 Z" fill="${st.mantle}"/>`,
                  over: `<path d="M17.6 37 Q20.6 39.6 23.4 38" stroke="${L}" stroke-width="2" fill="none" stroke-linecap="round"/>
                     <path d="M28 11 C33 8 40 8 44 10" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".55"/>${st.mantleSide}`,
                  eyes: { open: st.eye(25, 27), shut: eyeShut([[25, 27]]) } },
                arm('t1', [22, 40], 'M22 40 C13 43 9 51 13 56 C16 58.4 19 56 17 53.6', [[11, 50], [14, 55]], st.armA),
                arm('t2', [29, 43], 'M29 43 C25 50 25 57 30 58 C33 58.4 33.4 55 31 55', [[26, 52], [29, 57]], st.armB),
                arm('t3', [34, 44], 'M34 44 C34 52 33 57 36 60', [[34, 53]], st.armB),
            ],
        },
        back: {
            feet: [32, 60], poses: KRAKEN_FACING,
            parts: [
                ...FRONT_ARMS,
                { id: 'head', pivot: [32, 44], svg: `<path d="${MANTLE}" fill="${st.mantle}"/>`,
                  over: `<path d="M22 12 C26 8 32 7 38 8" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".5"/>
                     <circle cx="38" cy="18" r="2" fill="#9d86e8" opacity=".6"/><circle cx="24" cy="24" r="1.6" fill="#9d86e8" opacity=".6"/><circle cx="42" cy="32" r="1.4" fill="#9d86e8" opacity=".6"/>${st.mantleBack}` },
            ],
        },
    };
}

/* ---------- CUTE kraken ---------- */
const KRC = '#2b2140';
RIGS.kraken = { name: 'Kraken', color: '#7b5cd6', special: 'Ink', feet: [32, 60], parts: [], poses: KRAKEN_SIDE };
RIGS.kraken.views = makeKraken({
    line: KRC, mantle: 'url(#v-7b5cd6)', armA: '#5a3fa6', armB: '#6b4cc4', armFar: '#4a3488', stripe: '#9d86e8',
    armOut: 8.4, armIn: 6, stripeW: 2,
    sucker: (x, y, i) => i === 0 ? `<circle cx="${x}" cy="${y}" r="1.4" fill="#e3dcff"/>` : '',
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="7" fill="#fff" stroke="${KRC}" stroke-width="2"/><circle cx="${x + 1}" cy="${y + 1}" r="3.6" fill="${KRC}"/><circle cx="${x + 2.3}" cy="${y - 0.6}" r="1.3" fill="#fff"/>`,
    mantleFront: `<circle cx="17" cy="35" r="2.2" fill="#ff9fd0" opacity=".6"/><circle cx="47" cy="35" r="2.2" fill="#ff9fd0" opacity=".6"/>`,
    mantleSide: `<circle cx="22" cy="34.6" r="2.2" fill="#ff9fd0" opacity=".6"/>`, mantleBack: '',
});

/* ---------- REALISTIC kraken ---------- */
const KRR = '#3a2238';
const KR_SPOTS = (pts) => `<g fill="#3a1a6a" opacity=".45">${pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
RIGS['kraken-real'] = { name: 'Kraken', style: 'Realistic', color: '#6a3fb0', special: 'Ink', outline: KRR, stroke: 1.6, feet: [32, 60], parts: [], poses: KRAKEN_SIDE };
RIGS['kraken-real'].views = makeKraken({
    line: KRR, mantle: 'url(#r-kraken)', armA: '#5a3298', armB: '#6a3fb0', armFar: '#3e2070', stripe: '#c8a8f0',
    armOut: 7, armIn: 5.2, stripeW: 1.2,
    sucker: (x, y) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#f0d8e8" stroke="${KRR}" stroke-width=".5"/><circle cx="${x}" cy="${y}" r=".4" fill="#b88aa8"/>`,
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="4" ry="3.6" fill="url(#r-krakeneye)" stroke="${KRR}" stroke-width=".9"/><ellipse cx="${x}" cy="${y + 0.2}" rx="2.4" ry="1.5" fill="${KRR}"/><circle cx="${x - 1.2}" cy="${y - 1.4}" r=".6" fill="#fff"/>
        <path d="M${x - 4.6} ${y - 3} Q${x} ${y - 6} ${x + 4.6} ${y - 3}" stroke="${KRR}" stroke-width="1" fill="none" stroke-linecap="round"/>`,
    mantleFront: KR_SPOTS([[20, 16, 1.4], [44, 14, 1.2], [36, 20, 1], [16, 26, 1], [48, 26, 1.2], [26, 40, 0.9], [40, 41, 1]]),
    mantleSide: KR_SPOTS([[34, 14, 1.4], [44, 18, 1.2], [40, 30, 1], [48, 28, 1.2], [30, 40, 1]]),
    mantleBack: KR_SPOTS([[20, 16, 1.4], [44, 14, 1.2], [30, 26, 1.2], [16, 30, 1], [48, 26, 1.2], [36, 38, 1]]),
});
