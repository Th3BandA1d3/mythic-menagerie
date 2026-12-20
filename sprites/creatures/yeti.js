/* =====================================================================
   YETI  (cute + realistic, 4 directions)
   A big fluffy snow beast with a blue face and little horns. It walks
   with a heavy sway, and runs like a real great ape: a "knuckle lope",
   swinging its long arms down to the ground and vaulting its body over
   them. Special move: Stomp, it lifts a huge foot, slams it down, and a
   burst of snow flies up.
   Both styles come from one builder (makeYeti) with different paint.
   ===================================================================== */

FX.snowburst = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#ffffff" stroke="#8fb8e8" stroke-width="1">
    <circle cx="-12" cy="-3" r="4"/><circle cx="12" cy="-3" r="4"/><circle cx="-7" cy="-7" r="4.6"/><circle cx="7" cy="-7" r="4.6"/><circle cx="0" cy="-9" r="5"/></g>`
    + FX.snowflake(x - 16 * s, y - 14 * s, 0.7 * s) + FX.snowflake(x + 16 * s, y - 16 * s, 0.6 * s) + FX.snowflake(x, y - 20 * s, 0.8 * s);

RIG_DEFS += `
  <linearGradient id="r-yetifur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#e4ecf6"/><stop offset="1" stop-color="#b4c4d8"/></linearGradient>
  <linearGradient id="r-yetifar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4deea"/><stop offset="1" stop-color="#94a6bf"/></linearGradient>
  <radialGradient id="r-yetiface" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#a8c8ec"/><stop offset=".7" stop-color="#6a94c8"/><stop offset="1" stop-color="#3f6aa0"/></radialGradient>
  <linearGradient id="r-yetihorn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#c8b48c"/><stop offset="1" stop-color="#fff6e0"/></linearGradient>
  <linearGradient id="r-yetisole" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7c98c0"/><stop offset="1" stop-color="#3f5a80"/></linearGradient>`;

const YETI_FACING = {
    Idle: [
        { parts: {} },
        { body: { sy: 1.015 }, parts: { armL: { r: 3 }, armR: { r: -3 } } },
        { body: { sy: 1.015 }, blink: true },
        { parts: { face: { r: 3 }, armR: { r: -6 } }, fx: [['snowflake', 54, 14, 0.6]] },
    ],
    Walk: [
        { body: { r: -4 }, parts: { footL: { dy: -3 }, armL: { r: 8 }, armR: { r: 4 } } },
        { body: { dy: -1.5 } },
        { body: { r: 4 },  parts: { footR: { dy: -3 }, armR: { r: -8 }, armL: { r: -4 } } },
        { body: { dy: -1.5 } },
    ],
    Run: [
        { body: { sy: 0.92, sx: 1.05 }, parts: { armL: { dy: 3, r: -6 }, armR: { dy: 3, r: 6 } }, fx: [['snowflake', 12, 56, 0.6], ['snowflake', 52, 56, 0.6]] },
        { body: { dy: -6, sy: 1.04 }, parts: { footL: { dy: -2 }, footR: { dy: -2 }, armL: { r: 14 }, armR: { r: -14 } } },
        { body: { dy: -3 }, parts: { footL: { dy: -3 } } },
        { body: { sy: 0.94, sx: 1.04 }, parts: { armL: { dy: 2 }, armR: { dy: 2 } }, fx: [['snowflake', 30, 58, 0.6]] },
    ],
    Stomp: [
        { body: { r: 6, dy: -2 }, parts: { footL: { dy: -8 }, armL: { r: 20 }, armR: { r: -10 } } },
        { body: { sy: 0.88, sx: 1.08 }, parts: { armL: { r: -6 }, armR: { r: 6 } }, fx: [['snowburst', 32, 61, 1]] },
        { body: { dy: -3, sy: 1.05 }, parts: { armL: { r: 40 }, armR: { r: -40 } }, fx: [['snowburst', 32, 60, 0.7], ['snowflake', 8, 20, 0.9], ['snowflake', 56, 24, 0.8]] },
        { parts: { face: { r: -3 } }, blink: true, fx: [['snowflake', 14, 14, 0.7], ['snowflake', 50, 10, 0.6]] },
    ],
};
// knuckle lope: arms reach forward and plant, the body vaults over them
const YETI_SIDE = {
    Idle: YETI_FACING.Idle,
    Walk: [
        { body: { r: -3 }, parts: { footN: { dx: -4 }, footF: { dx: 3 }, armN: { r: -10 }, armF: { r: 8 } } },
        { body: { dy: -1.5 } },
        { body: { r: 3 }, parts: { footN: { dx: 3 }, footF: { dx: -4 }, armN: { r: 10 }, armF: { r: -8 } } },
        { body: { dy: -1.5 } },
    ],
    Run: [
        { body: { r: -14, dy: 1 }, parts: { armN: { r: 18 }, armF: { r: 10 }, footN: { dx: 5 }, footF: { dx: 7 } }, fx: [['snowflake', 8, 58, 0.6]] },
        { body: { r: -10, dy: -5 }, parts: { armN: { r: 2 }, armF: { r: -4 }, footN: { dx: -4, dy: -3 }, footF: { dx: -2, dy: -4 } }, fx: [['speed', 60, 30]] },
        { body: { r: -8, dy: -1 }, parts: { armN: { r: -22 }, armF: { r: -28 }, footN: { dx: -7 }, footF: { dx: -5 } }, fx: [['snowflake', 44, 58, 0.7]] },
        { body: { r: -12, dy: -2 }, parts: { armN: { r: 8 }, armF: { r: 2 }, footN: { dx: 0 }, footF: { dx: 2, dy: -2 } } },
    ],
    Stomp: [
        { body: { r: 6, dy: -2 }, parts: { footN: { dy: -8, dx: -2 }, armN: { r: -20 }, armF: { r: 14 } } },
        { body: { sy: 0.88, sx: 1.06 }, parts: { armN: { r: 8 } }, fx: [['snowburst', 26, 61, 1]] },
        { body: { dy: -3, sy: 1.05 }, parts: { armN: { r: -60 }, armF: { r: -50 } }, fx: [['snowburst', 26, 60, 0.7], ['snowflake', 6, 18, 0.9], ['snowflake', 54, 22, 0.8]] },
        { parts: { face: { r: 4 } }, blink: true, fx: [['snowflake', 10, 12, 0.7], ['snowflake', 50, 10, 0.6]] },
    ],
};

function makeYeti(st) {
    const L = st.line;
    const ZIG = 'Q46 54 43 57.5 Q39.5 54 36 57.5 Q32 54 28 57.5 Q24.5 54 21 57.5 Q17.5 54 14 57 Z';
    const tufts = (d) => `<path d="${d}" stroke="${st.tuft}" stroke-width="${st.tuftW}" fill="none" stroke-linecap="round"/>`;
    const eyeShut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2} ${y} Q${x} ${y + 1.6} ${x + 2} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
    const foot = (id, x, fill) => ({ id, pivot: [x, 56], svg: `<ellipse cx="${x}" cy="59" rx="6" ry="3.2" fill="${fill}"/>`, over: st.toes(x) });
    return {
        front: {
            feet: [32, 60], poses: YETI_FACING,
            parts: [
                foot('footL', 22, st.sole), foot('footR', 42, st.sole),
                { id: 'body', pivot: [32, 57], svg: `<path d="M14 57 C9 45 11 29 19 21 C21 10 43 10 45 21 C53 29 55 45 50 57 ${ZIG}" fill="${st.fur}"/>`,
                  over: tufts('M22 45 q2 -3 4 0 M36 47 q2 -3 4 0 M28 52 q2 -3 4 0 M40 40 q2 -3 4 0 M19 37 q2 -3 4 0 M27 15.5 q2 -3 4 0 q2 -3 4 0') + st.furFront },
                { id: 'armL', pivot: [12, 38], svg: `<path d="M12 34 C5 42 5 52 10 54 C13 55 15 51 16 46 Z" fill="${st.arm}"/>`, over: st.claws(9, 54) },
                { id: 'armR', pivot: [52, 38], svg: `<path d="M52 34 C59 42 59 52 54 54 C51 55 49 51 48 46 Z" fill="${st.arm}"/>`, over: st.claws(55, 54) },
                { id: 'face', pivot: [32, 34], svg: `<path d="M19 15 C15 13 14 8 16 5 C18 9 21 10 24 11 Z M45 15 C49 13 50 8 48 5 C46 9 43 10 40 11 Z" fill="${st.horn}"/>
                    <ellipse cx="32" cy="30" rx="10.5" ry="8" fill="${st.face}"/>
                    <path d="M26.5 33 Q32 38 37.5 33 Z" fill="${L}" stroke-width="2"/>
                    <path d="M24.5 25 L29.5 26.5 M39.5 25 L34.5 26.5" fill="none" stroke-width="2"/>`,
                  over: `<path d="M28 33.3 L29.2 35.8 L30.4 33.6 Z M36 33.3 L34.8 35.8 L33.6 33.6 Z" fill="#fff"/>${st.faceFront}`,
                  eyes: { open: st.eye(28, 29) + st.eye(36, 29), shut: eyeShut([[28, 29], [36, 29]]) } },
            ],
        },
        side: {
            feet: [32, 60], poses: YETI_SIDE,
            parts: [
                { id: 'armF', pivot: [37, 34], svg: `<path d="M34 31 C29 40 29 50 31 55.6 C33 58 36.6 57.6 37.6 54.6 C39.4 49 40 41 40 35 Z" fill="${st.far}"/><ellipse cx="34" cy="57.4" rx="3.6" ry="2.2" fill="${st.far}"/>` },
                foot('footF', 38, st.sole),
                { id: 'body', pivot: [32, 57], svg: `<path d="M18 57 C13 45 14 29 21 21 C24 11 42 11 45 21 C52 30 53 45 49 57 Q46 54 43 57.5 Q39.5 54 36 57.5 Q32 54 28 57.5 Q24.5 54 21 57.5 Q19.4 55.6 18 57 Z" fill="${st.fur}"/>`,
                  over: tufts('M38 44 q2 -3 4 0 M30 50 q2 -3 4 0 M42 34 q2 -3 4 0 M33 17 q2 -3 4 0') + st.furSide },
                foot('footN', 27, st.sole),
                { id: 'face', pivot: [24, 34], svg: `<path d="M31 15 C28 12 28 7 30 4 C32 8 35 10 38 11 Z" fill="${st.horn}"/>
                    <ellipse cx="22.4" cy="30" rx="8" ry="7.6" fill="${st.face}"/>
                    <path d="M15.6 33 Q19.4 37 23.6 33.6 Z" fill="${L}" stroke-width="2"/>
                    <path d="M16.6 25 L22 26.6" fill="none" stroke-width="2"/>`,
                  over: `<path d="M17.6 33.4 L18.6 35.6 L19.8 33.8 Z" fill="#fff"/>${st.faceSide}`,
                  eyes: { open: st.eye(19.6, 29), shut: eyeShut([[19.6, 29]]) } },
                { id: 'armN', pivot: [32, 34], svg: `<path d="M29 31 C23.6 40 23 50 24.6 55.6 C26.4 58.2 30.4 58 31.6 55 C33.6 49 35 41 35 35 Z" fill="${st.arm}"/><ellipse cx="27.6" cy="57.4" rx="3.8" ry="2.3" fill="${st.arm}"/>`, over: st.claws(25.6, 57.8) },
            ],
        },
        back: {
            feet: [32, 60], poses: YETI_FACING,
            parts: [
                foot('footL', 22, st.sole), foot('footR', 42, st.sole),
                { id: 'armL', pivot: [12, 38], svg: `<path d="M12 34 C5 42 5 52 10 54 C13 55 15 51 16 46 Z" fill="${st.arm}"/>` },
                { id: 'armR', pivot: [52, 38], svg: `<path d="M52 34 C59 42 59 52 54 54 C51 55 49 51 48 46 Z" fill="${st.arm}"/>` },
                { id: 'face', pivot: [32, 34], svg: `<path d="M19 15 C15 13 14 8 16 5 C18 9 21 10 24 11 Z M45 15 C49 13 50 8 48 5 C46 9 43 10 40 11 Z" fill="${st.horn}"/>` },
                { id: 'body', pivot: [32, 57], svg: `<path d="M14 57 C9 45 11 29 19 21 C21 10 43 10 45 21 C53 29 55 45 50 57 ${ZIG}" fill="${st.fur}"/>`,
                  over: tufts('M22 42 q2 -3 4 0 M36 44 q2 -3 4 0 M28 50 q2 -3 4 0 M30 28 q2 -3 4 0 M20 30 q2 -3 4 0 M40 32 q2 -3 4 0') + st.furBack },
            ],
        },
    };
}

/* ---------- CUTE yeti ---------- */
const YTC = '#2b2140';
RIGS.yeti = { name: 'Yeti', color: '#8fb8e8', special: 'Stomp', feet: [32, 60], parts: [], poses: YETI_SIDE };
RIGS.yeti.views = makeYeti({
    line: YTC, fur: 'url(#v-f4f8ff)', arm: 'url(#v-e6efff)', far: 'url(#v-c9d3e0)', face: 'url(#v-8fb8e8)', horn: 'url(#v-fff3d6)', sole: 'url(#v-9db4d6)',
    tuft: '#b9cdea', tuftW: 1.8,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${YTC}"/><circle cx="${x + 0.5}" cy="${y - 0.6}" r=".55" fill="#fff"/>`,
    faceFront: `<circle cx="25" cy="31.5" r="1.8" fill="#ff9fb0" opacity=".5"/><circle cx="39" cy="31.5" r="1.8" fill="#ff9fb0" opacity=".5"/>`,
    faceSide: `<circle cx="25" cy="31.4" r="1.8" fill="#ff9fb0" opacity=".5"/>`,
    furFront: '', furSide: '', furBack: '', toes: () => '', claws: () => '',
});

/* ---------- REALISTIC yeti ---------- */
const YTR = '#1f3550';
const YETI_STRANDS = (pts) => `<g stroke="#9aaec8" stroke-width=".7" fill="none" stroke-linecap="round" opacity=".9">${pts.map(([x, y]) => `<path d="M${x} ${y} q1 3 -.4 6 M${x + 3} ${y + 1} q1 3 -.4 6"/>`).join('')}</g>`;
RIGS['yeti-real'] = { name: 'Yeti', style: 'Realistic', color: '#6a94c8', special: 'Stomp', outline: YTR, stroke: 1.6, feet: [32, 60], parts: [], poses: YETI_SIDE };
RIGS['yeti-real'].views = makeYeti({
    line: YTR, fur: 'url(#r-yetifur)', arm: 'url(#r-yetifur)', far: 'url(#r-yetifar)', face: 'url(#r-yetiface)', horn: 'url(#r-yetihorn)', sole: 'url(#r-yetisole)',
    tuft: '#a8bcd6', tuftW: 1.1,
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="1.6" ry="1.4" fill="#0e1a2c"/><circle cx="${x + 0.5}" cy="${y - 0.5}" r=".45" fill="#bfe8ff"/>`,
    faceFront: `<path d="M30.6 30.6 l.6 1 M33.4 30.6 l-.6 1" stroke="${YTR}" stroke-width=".9" stroke-linecap="round"/>
        <path d="M23.6 28 q1.4 1.6 1 3.4 M40.4 28 q-1.4 1.6 -1 3.4" stroke="#3f6aa0" stroke-width=".7" fill="none"/>
        <path d="M17 9 l2 1 M47 9 l-2 1 M16.4 12 l2.2 .6 M47.6 12 l-2.2 .6" stroke="#a08c64" stroke-width=".6"/>`,
    faceSide: `<path d="M15.2 31 l.8 .4" stroke="${YTR}" stroke-width=".9" stroke-linecap="round"/><path d="M31 9 l2 1 M31 12 l2.2 .4" stroke="#a08c64" stroke-width=".6"/>`,
    furFront: YETI_STRANDS([[18, 42], [44, 40], [24, 50], [38, 50], [30, 44]]),
    furSide: YETI_STRANDS([[34, 38], [44, 46], [36, 50], [26, 22]]),
    furBack: YETI_STRANDS([[18, 40], [42, 38], [26, 46], [36, 48], [30, 24]]),
    toes: (x) => `<path d="M${x - 3} 60.4 v1.2 M${x} 60.8 v1.2 M${x + 3} 60.4 v1.2" stroke="#e8eef6" stroke-width="1" stroke-linecap="round"/>`,
    claws: (x, y) => `<path d="M${x - 2} ${y} l-.6 1.6 M${x} ${y + 0.4} v1.6 M${x + 2} ${y} l.6 1.6" stroke="#3a3a48" stroke-width=".9" stroke-linecap="round"/>`,
});
