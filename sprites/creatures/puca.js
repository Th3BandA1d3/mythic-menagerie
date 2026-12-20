/* =====================================================================
   PÚCA  (cute + realistic, 4 directions)
   A shy, dusky pony with a starry mane. In old stories the púca changes
   its shape, so its special move is Shift: it vanishes in a puff of
   starry smoke, turns into a little hare for a moment, and puffs back.
   Both styles come from one builder (makePuca) with different paint.
   ===================================================================== */

FX.puff = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#b9a7d9" fill-opacity=".85" stroke="#5b4a7a" stroke-width="1.1">
    <circle cx="-9" cy="-4" r="6"/><circle cx="8" cy="-5" r="6.6"/><circle cx="0" cy="-10" r="7.4"/><circle cx="-1" cy="-2" r="6"/>
    <path d="M-4 -12 l.6 1.4 1.4.6 -1.4.6 -.6 1.4 -.6 -1.4 -1.4 -.6 1.4 -.6 Z M6 -6 l.5 1.2 1.2.5 -1.2.5 -.5 1.2 -.5 -1.2 -1.2 -.5 1.2 -.5 Z" fill="#fff" stroke="none"/></g>`;
// the púca's other shape: a small dusky hare (feet at x, y)
FX.hareform = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#2b2140" stroke-width="1.6" stroke-linejoin="round">
    <ellipse cx="3" cy="-6" rx="8" ry="6" fill="#5b4a7a"/>
    <path d="M-5 -14 L-7 -27 C-5 -29 -3 -27 -2 -15 Z M-1 -14 L1 -26 C3 -27.4 4.4 -25 2 -13.6 Z" fill="#6c5a8a"/>
    <circle cx="-4" cy="-12" r="5.4" fill="#6c5a8a"/>
    <circle cx="11" cy="-8" r="2.4" fill="#d8d0ea"/>
    <ellipse cx="-2" cy="-.6" rx="3.4" ry="1.6" fill="#4a3b65"/>
    <circle cx="-5.4" cy="-12.6" r="1.3" fill="#ffd34d" stroke="none"/><circle cx="-5.4" cy="-12.6" r=".5" fill="#2b2140" stroke="none"/>
    <path d="M6 -10 l.5 1.2 1.2.5 -1.2.5 -.5 1.2 -.5 -1.2 -1.2 -.5 1.2 -.5 Z" fill="#fff" stroke="none"/></g>`;

RIG_DEFS += `
  <linearGradient id="r-puca" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a6a9c"/><stop offset=".55" stop-color="#4c3f6a"/><stop offset="1" stop-color="#2c2442"/></linearGradient>
  <linearGradient id="r-pucafar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3e64"/><stop offset="1" stop-color="#231c36"/></linearGradient>
  <linearGradient id="r-pucamane" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c8b8f0"/><stop offset=".5" stop-color="#8a76c0"/><stop offset="1" stop-color="#3c2f66"/></linearGradient>
  <radialGradient id="r-pucaeye" cx=".4" cy=".4" r=".7"><stop offset="0" stop-color="#fff6c0"/><stop offset=".55" stop-color="#ffc83d"/><stop offset="1" stop-color="#b07a10"/></radialGradient>`;

// side legs: FN front near, FF front far, BN back near, BF back far
const PUCA_SIDE = {
    Idle: [
        { parts: {} },
        { body: { sy: 1.01 }, parts: { tail: { r: 6 }, head: { r: -2 } } },
        { parts: { tail: { r: 3 } }, blink: true, fx: [['sparkle', 30, 10, '#ffffff', 0.6]] },
        { parts: { ear: { r: -10 }, legFN: { r: -10 }, head: { r: 2 } } },
    ],
    Walk: [
        { parts: { legFN: { r: 14 }, legBF: { r: 10 }, legFF: { r: -10 }, legBN: { r: -12 }, tail: { r: 4 }, head: { r: -2 } } },
        { body: { dy: -1 } },
        { parts: { legFN: { r: -10 }, legBF: { r: -12 }, legFF: { r: 14 }, legBN: { r: 10 }, tail: { r: -4 }, head: { r: 2 } } },
        { body: { dy: -1 } },
    ],
    // a gallop: legs gather under, then stretch out front and back
    Run: [
        { body: { sy: 0.96 }, parts: { legFN: { r: -20 }, legFF: { r: -12 }, legBN: { r: 22 }, legBF: { r: 14 }, tail: { r: 8 } }, fx: [['dust', 52, 61, 0.7]] },
        { body: { dy: -6, r: -4 }, parts: { legFN: { r: 34 }, legFF: { r: 26 }, legBN: { r: -34 }, legBF: { r: -26 }, tail: { r: 22 }, head: { r: -6 } }, fx: [['speed', 62, 30]] },
        { body: { dy: -3, r: 2 }, parts: { legFN: { r: 12 }, legFF: { r: 20 }, legBN: { r: -8 }, legBF: { r: -16 }, tail: { r: 14 } } },
        { body: { sy: 0.97 }, parts: { legFN: { r: -6 }, legBN: { r: 8 }, tail: { r: 6 } }, fx: [['dust', 20, 61, 0.8]] },
    ],
    Shift: [
        { body: { sy: 0.94 }, blink: true, fx: [['puff', 32, 52, 0.7]] },
        { body: { o: 0 }, fx: [['puff', 32, 54, 1.2]] },
        { body: { o: 0 }, fx: [['hareform', 30, 59, 1.1], ['sparkle', 14, 30, '#ffffff', 0.7], ['sparkle', 48, 36, '#d8d0ea', 0.6]] },
        { body: { sy: 1.03 }, fx: [['puff', 50, 58, 0.5], ['sparkle', 8, 14, '#ffffff'], ['sparkle', 40, 6, '#d8d0ea', 0.7]] },
    ],
};
const PUCA_FACING = {
    Idle: PUCA_SIDE.Idle,
    Walk: [
        { body: { r: -2 }, parts: { legL: { dy: -2.5 }, backR: { dy: -2 }, head: { r: -3 } } },
        { body: { dy: -1 } },
        { body: { r: 2 },  parts: { legR: { dy: -2.5 }, backL: { dy: -2 }, head: { r: 3 } } },
        { body: { dy: -1 } },
    ],
    Run: [
        { body: { sy: 0.93, sx: 1.04 }, parts: { legL: { dy: -2 }, legR: { dy: -2 } }, fx: [['dust', 48, 61, 0.7]] },
        { body: { dy: -6, sy: 1.04 }, parts: { legL: { dy: -3 }, legR: { dy: -3 }, backL: { dy: -2 }, backR: { dy: -2 }, head: { r: -3 } } },
        { body: { dy: -3 }, parts: { backL: { dy: -2 }, backR: { dy: -2 } } },
        { body: { sy: 0.95, sx: 1.03 }, fx: [['dust', 16, 61, 0.8]] },
    ],
    Shift: [
        { body: { sy: 0.94 }, blink: true, fx: [['puff', 32, 52, 0.7]] },
        { body: { o: 0 }, fx: [['puff', 32, 54, 1.2]] },
        { body: { o: 0 }, fx: [['hareform', 30, 59, 1.1], ['sparkle', 14, 30, '#ffffff', 0.7], ['sparkle', 48, 36, '#d8d0ea', 0.6]] },
        { body: { sy: 1.03 }, fx: [['puff', 50, 58, 0.5], ['sparkle', 10, 14, '#ffffff'], ['sparkle', 52, 8, '#d8d0ea', 0.7]] },
    ],
};

function makePuca(st) {
    const L = st.line;
    const STAR = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -2 l.7 1.3 1.3.7 -1.3.7 -.7 1.3 -.7 -1.3 -1.3 -.7 1.3 -.7 Z" fill="#fff" stroke="none"/>`;
    // a leg hanging from (x, top) down to the ground
    const leg = (id, x, top, fill) => ({ id, pivot: [x, top + 2], svg: st.real
        ? `<path d="M${x - 2.6} ${top} L${x + 2.6} ${top} L${x + 1.7} 55 L${x - 1.7} 55 Z" fill="${fill}"/><path d="M${x - 2.4} 55 H${x + 2.4} L${x + 2.8} 58.4 H${x - 2.8} Z" fill="#241c2e"/>`
        : `<rect x="${x - 3}" y="${top}" width="6" height="${58 - top}" rx="3" fill="${fill}"/>` });
    const eyeShut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2.2} ${y} Q${x} ${y + 1.8} ${x + 2.2} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    return {
        side: {
            feet: [32, 58], poses: PUCA_SIDE,
            parts: [
                { id: 'tail', pivot: [50, 38], svg: `<path d="M50 36 C60 34 62 46 56 54 C56 48 53 45 49 44 Z" fill="${st.mane}"/>`, over: STAR(56, 42, 0.8) },
                leg('legFF', 26, 44, st.far), leg('legBF', 38, 44, st.far),
                { id: 'body', pivot: [33, 50], svg: `<ellipse cx="33" cy="40" rx="19" ry="10" fill="${st.coat}"/>`, over: st.bodySide },
                leg('legFN', 18, 43, st.coat), leg('legBN', 46, 43, st.coat),
                { id: 'head', pivot: [22, 34], svg: `<path d="M14 36 C10 28 10 18 16 12 C22 8 28 12 28 18 C28 24 24 30 22 36 Z" fill="${st.coat}"/>`,
                  over: `<ellipse cx="12.4" cy="27" rx="1.3" ry="1" fill="${L}"/><path d="M11.6 30.6 Q13.4 31.8 15.2 30.8" stroke="${L}" stroke-width="1" fill="none" stroke-linecap="round"/>${st.faceSide}`,
                  eyes: { open: st.eye(16.4, 18.4), shut: eyeShut([[16.4, 18.4]]) } },
                { id: 'ear', parent: 'head', behind: true, pivot: [16, 12], svg: `<path d="M14 12 L12 3 L20 10 Z" fill="${st.coat}"/>` },
                { id: 'mane', parent: 'head', pivot: [24, 16], svg: `<path d="M18 9 C26 6 32 12 30 20 C34 24 30 30 26 30 C28 24 26 18 22 16 Z" fill="${st.mane}"/>`,
                  over: STAR(25, 12) + STAR(29, 23, 0.9) + STAR(27, 17, 0.6) },
            ],
        },
        front: {
            feet: [32, 58], poses: PUCA_FACING,
            parts: [
                { id: 'tail', pivot: [44, 38], svg: `<path d="M42 36 C52 34 56 44 52 54 C50 48 47 45 43 44 Z" fill="${st.mane}"/>` },
                leg('backL', 23, 46, st.far), leg('backR', 41, 46, st.far),
                { id: 'body', pivot: [32, 52], svg: `<ellipse cx="32" cy="42" rx="13" ry="9" fill="${st.coat}"/>`, over: st.bodyFront },
                leg('legL', 27, 45, st.coat), leg('legR', 37, 45, st.coat),
                { id: 'head', pivot: [32, 36], svg: `<path d="M24 15 C24 8 40 8 40 15 L38 30 C37 36 27 36 26 30 Z" fill="${st.coat}"/>
                    <ellipse cx="32" cy="31" rx="6" ry="4.4" fill="${st.muzzle}"/>`,
                  over: `<ellipse cx="29.6" cy="31" rx="1" ry="1.3" fill="${L}"/><ellipse cx="34.4" cy="31" rx="1" ry="1.3" fill="${L}"/>
                     <path d="M30 34 Q32 35.2 34 34" stroke="${L}" stroke-width="1" fill="none" stroke-linecap="round"/>${st.faceFront}`,
                  eyes: { open: st.eye(27, 19.6) + st.eye(37, 19.6), shut: eyeShut([[27, 19.6], [37, 19.6]]) } },
                { id: 'earL', parent: 'head', behind: true, pivot: [26, 11], svg: `<path d="M26 12 L23 2 L31 9 Z" fill="${st.coat}"/>` },
                { id: 'earR', parent: 'head', behind: true, pivot: [38, 11], svg: `<path d="M38 12 L41 2 L33 9 Z" fill="${st.coat}"/>` },
                { id: 'mane', parent: 'head', pivot: [32, 10], svg: `<path d="M27 10 C30 4 38 5 38 11 C36 10 34 11 33 15 C31 12 29 11 27 10 Z" fill="${st.mane}"/>`, over: STAR(34, 8.4, 0.8) },
            ],
        },
        back: {
            feet: [32, 58], poses: PUCA_FACING,
            parts: [
                leg('legL', 25, 46, st.far), leg('legR', 39, 46, st.far),
                { id: 'head', pivot: [32, 34], svg: `<path d="M25.6 20 L23.6 37 L40.4 37 L38.4 20 Z" fill="${st.coat}"/><ellipse cx="32" cy="16" rx="8.4" ry="8" fill="${st.coat}"/>` },
                { id: 'earL', parent: 'head', pivot: [27, 11], svg: `<path d="M27 12 L24 2 L31 9 Z" fill="${st.coat}"/>` },
                { id: 'earR', parent: 'head', pivot: [37, 11], svg: `<path d="M37 12 L40 2 L33 9 Z" fill="${st.coat}"/>` },
                { id: 'mane', parent: 'head', pivot: [32, 20], svg: `<path d="M29 8.4 C34 7.6 36.4 13 35.4 21 C34.8 27 34.4 31 33 36 C31 31.6 30 27 29.4 21 C29 16 28 12 29 8.4 Z" fill="${st.mane}"/>`, over: STAR(32, 16, 0.8) + STAR(32.6, 26, 0.7) },
                leg('backL', 27, 45, st.coat), leg('backR', 37, 45, st.coat),
                { id: 'body', pivot: [32, 52], svg: `<ellipse cx="32" cy="42" rx="13" ry="9.6" fill="${st.coat}"/>`, over: st.bodyBack },
                { id: 'tail', pivot: [32, 36], svg: `<path d="M32 35 C26 40 26 50 29.4 57 C32 52 35 46 35 38 Z" fill="${st.mane}"/>`, over: STAR(30, 44, 0.8) + STAR(31.6, 51, 0.6) },
            ],
        },
    };
}

/* ---------- CUTE púca ---------- */
const PCC = '#2b2140';
RIGS.puca = { name: 'Púca', color: '#5b4a7a', special: 'Shift', feet: [32, 58], parts: [], poses: PUCA_SIDE };
RIGS.puca.views = makePuca({
    line: PCC, real: false, coat: 'url(#v-5b4a7a)', far: 'url(#v-4a3b45)', mane: 'url(#v-8a76b0)', muzzle: 'url(#v-8a7fb0)',
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.7" fill="#ffd34d"/><circle cx="${x}" cy="${y}" r="1.1" fill="${PCC}"/><circle cx="${x + 0.8}" cy="${y - 0.9}" r=".55" fill="#fff"/>`,
    faceSide: `<circle cx="19" cy="25" r="1.7" fill="#ff9fb0" opacity=".5"/>`,
    faceFront: `<circle cx="25.6" cy="25" r="1.7" fill="#ff9fb0" opacity=".5"/><circle cx="38.4" cy="25" r="1.7" fill="#ff9fb0" opacity=".5"/>`,
    bodySide: '', bodyFront: '', bodyBack: '',
});

/* ---------- REALISTIC púca ---------- */
const PCR = '#3a2238';
const PUCA_SHEEN = (d) => `<path d="${d}" stroke="#ffffff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".25"/>`;
RIGS['puca-real'] = { name: 'Púca', style: 'Realistic', color: '#4c3f6a', special: 'Shift', outline: PCR, stroke: 1.6, feet: [32, 58], parts: [], poses: PUCA_SIDE };
RIGS['puca-real'].views = makePuca({
    line: PCR, real: true, coat: 'url(#r-puca)', far: 'url(#r-pucafar)', mane: 'url(#r-pucamane)', muzzle: '#6a5a86',
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.5" fill="url(#r-pucaeye)" stroke="${PCR}" stroke-width=".7"/><ellipse cx="${x}" cy="${y + 0.1}" rx="1.3" ry=".9" fill="#1a1024"/><circle cx="${x + 0.8}" cy="${y - 0.9}" r=".55" fill="#fff"/>`,
    faceSide: PUCA_SHEEN('M16 13 C19 11 23 11.6 25 14') + `<path d="M13 22 q2 1 4 .4" stroke="${PCR}" stroke-width=".6" fill="none" opacity=".6"/>`,
    faceFront: PUCA_SHEEN('M27 11.6 C30 10.4 34 10.4 37 11.6'),
    bodySide: PUCA_SHEEN('M22 33 C28 31 38 31 44 33') + `<path d="M44 38 q3 3 2.4 7 M22 38 q-2 3 -1.4 6" stroke="#2c2442" stroke-width=".8" fill="none" opacity=".7"/>`,
    bodyFront: PUCA_SHEEN('M24 37 C28 35 36 35 40 37'),
    bodyBack: PUCA_SHEEN('M24 37 C28 35 36 35 40 37') + `<path d="M32 43 v7" stroke="#2c2442" stroke-width=".8" opacity=".6"/>`,
});
