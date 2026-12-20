/* =====================================================================
   SELKIE  (cute + realistic, 4 directions)
   A big-eyed seal who sometimes comes ashore. On land it "galumphs": the
   whole body squashes and stretches like a caterpillar, because seals
   can't really walk on their flippers. Special move: Splash, it hops up,
   dives into a puddle, and pops back out flapping its flippers.
   Both styles come from one function (makeSelkie) with different paint.
   ===================================================================== */

FX.ripple = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse rx="16" ry="3.6" fill="#7fd0ff" fill-opacity=".55" stroke="#3d7be0" stroke-width="1"/>
    <ellipse rx="9" ry="1.8" fill="none" stroke="#ffffff" stroke-width="1" opacity=".9"/></g>`;
FX.splash = (x, y, s = 1) => [[-10, -4, -30], [-6, -11, -15], [0, -14, 0], [6, -11, 15], [10, -4, 30]]
    .map(([dx, dy, a]) => `<path transform="translate(${x + dx * s} ${y + dy * s}) rotate(${a}) scale(${s})" d="M0 -3.2 C1.6 -1 2 .4 2 1 C2 2.2 1 3 0 3 C-1 3 -2 2.2 -2 1 C-2 .4 -1.6 -1 0 -3.2 Z"
        fill="#bfe8ff" stroke="#3d7be0" stroke-width=".7"/>`).join('');

RIG_DEFS += `
  <linearGradient id="r-seal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c4ccd6"/><stop offset=".55" stop-color="#8592a2"/><stop offset="1" stop-color="#4f5b6c"/></linearGradient>
  <linearGradient id="r-sealbelly" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f4"/><stop offset="1" stop-color="#b9c3ce"/></linearGradient>
  <radialGradient id="r-sealeye" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#4a4a5a"/><stop offset=".6" stop-color="#15151e"/><stop offset="1" stop-color="#05050a"/></radialGradient>`;

const SELKIE_SIDE = {
    Idle: [
        { parts: {} },
        { body: { sy: 1.02 }, parts: { head: { r: 3 }, tailFlip: { r: -6 } } },
        { body: { sy: 1.02 }, parts: { head: { r: 4 } }, blink: true },
        { parts: { head: { r: -2 }, flipFront: { r: -10 }, tailFlip: { r: 4 } } },
    ],
    // galumph: squash, then stretch forward
    Walk: [
        { body: { sx: 1.05, sy: 0.95 }, parts: { flipFront: { r: 14 }, tailFlip: { r: 6 } } },
        { body: { dy: -2, sx: 0.97, sy: 1.04, r: -4 }, parts: { flipFront: { r: -10 }, head: { r: -3 }, tailFlip: { r: -6 } } },
        { body: { sx: 1.05, sy: 0.95, r: 2 }, parts: { flipFront: { r: 10 }, tailFlip: { r: -8 } } },
        { body: { dy: -1 }, parts: { head: { r: 2 } } },
    ],
    Run: [
        { body: { sx: 1.08, sy: 0.92 }, parts: { flipFront: { r: 18 }, tailFlip: { r: 10 } }, fx: [['dust', 54, 61, 0.7]] },
        { body: { dy: -5, sx: 0.95, sy: 1.06, r: -8 }, parts: { flipFront: { r: -22 }, tailFlip: { r: 16 }, head: { r: -4 } }, fx: [['speed', 62, 34]] },
        { body: { dy: -3, r: -3 }, parts: { flipFront: { r: 14 }, tailFlip: { r: -6 } } },
        { body: { sx: 1.06, sy: 0.94 }, parts: { flipFront: { r: 6 } }, fx: [['dust', 20, 61, 0.8]] },
    ],
    Splash: [
        { body: { dy: -9, r: -24 }, parts: { flipFront: { r: -30 }, tailFlip: { r: 20 } }, fx: [['ripple', 24, 60, 0.8]] },
        { body: { o: 0 }, fx: [['ripple', 28, 60, 1], ['splash', 28, 58, 1.2]] },
        { body: { dy: 3, sy: 0.86 }, parts: { head: { r: 6 } }, fx: [['ripple', 30, 60, 1.1], ['splash', 30, 52, 1]] },
        { parts: { flipFront: { r: -40 }, head: { r: -4 } }, blink: true, fx: [['splash', 34, 30, 0.7], ['sparkle', 6, 14, '#bfe8ff']] },
    ],
};
const SELKIE_FACING = {
    Idle: SELKIE_SIDE.Idle,
    Walk: [
        { body: { sx: 1.04, sy: 0.95, r: -3 }, parts: { flipL: { r: 14 }, flipR: { r: -6 } } },
        { body: { dy: -2, sy: 1.04 } },
        { body: { sx: 1.04, sy: 0.95, r: 3 },  parts: { flipR: { r: -14 }, flipL: { r: 6 } } },
        { body: { dy: -2, sy: 1.04 } },
    ],
    Run: [
        { body: { sx: 1.08, sy: 0.9 }, parts: { flipL: { r: 16 }, flipR: { r: -16 } }, fx: [['dust', 50, 61, 0.7]] },
        { body: { dy: -6, sy: 1.07, sx: 0.95 }, parts: { flipL: { r: -24 }, flipR: { r: 24 }, head: { r: -3 } } },
        { body: { dy: -3 }, parts: { flipL: { r: -10 }, flipR: { r: 10 } } },
        { body: { sx: 1.06, sy: 0.93 }, fx: [['dust', 14, 61, 0.7]] },
    ],
    Splash: [
        { body: { dy: -9, sy: 1.08, sx: 0.94 }, parts: { flipL: { r: -30 }, flipR: { r: 30 } }, fx: [['ripple', 32, 60, 0.8]] },
        { body: { o: 0 }, fx: [['ripple', 32, 60, 1], ['splash', 32, 58, 1.2]] },
        { body: { dy: 3, sy: 0.86 }, fx: [['ripple', 32, 60, 1.1], ['splash', 32, 52, 1]] },
        { parts: { flipL: { r: -44 }, flipR: { r: 44 } }, blink: true, fx: [['splash', 32, 14, 0.7], ['sparkle', 10, 18, '#bfe8ff']] },
    ],
};

function makeSelkie(st) {
    const L = st.line;
    const whisk = (pts) => `<path d="${pts}" stroke="${st.whisker}" stroke-width="${st.whiskerW}" stroke-linecap="round" fill="none"/>`;
    return {
        side: {
            feet: [32, 58], poses: SELKIE_SIDE,
            parts: [
                { id: 'tailFlip', pivot: [50, 55], svg: `<path d="M48 55 C52 52 56 48 61 46 C60 50 60 53 62.4 56.4 C58 58.4 52 58.6 48 58 Z" fill="${st.far}"/>` },
                { id: 'body', pivot: [32, 58], svg: `<path d="M11 56 C9 46 13 36 21 33 C33 30 45 40 52 51 C54.4 55 52.6 58 48 58 L14 58 C12.4 58 11.2 57.4 11 56 Z" fill="${st.fur}"/>
                    <path d="M12 56 C11 48 14 42 18.6 39.6 C21.4 46 23.6 52 25 58 L14 58 C12.6 58 12 57.2 12 56 Z" fill="${st.belly}" stroke="none"/>`,
                  over: `<path d="M28 37 C36 38 44 44 48 50" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".45"/>${st.spotsSide}` },
                { id: 'flipFront', pivot: [24, 47], svg: `<path d="M23 46 C21 51 18.6 55.4 14.6 57.6 C20.6 59 26.4 56 27.6 49.6 Z" fill="${st.fur}"/>`, over: st.clawsSide },
                { id: 'head', pivot: [22, 36], svg: `<path d="M20 15 C27 15 32 20 32 27 C32 34 27 38 20 38 C17 38 15 37 13.6 35.6 C9 35.4 6 33 6 30 C6 27 8.6 25.6 11 25.8 C11.6 19.4 15 15 20 15 Z" fill="${st.fur}"/>`,
                  over: `<path d="M6.8 30.6 C7.4 33.2 10.4 35 13.6 35 C16 35 17.2 33.4 16.4 31.4 C13.6 32.6 9.6 32.4 6.8 30.6 Z" fill="${st.muzzle}"/>
                     <ellipse cx="7.6" cy="28.8" rx="1.8" ry="1.3" fill="${L}"/>
                     <path d="M9.4 33.2 Q11.2 34.4 13 33.2" stroke="${L}" stroke-width="1" fill="none" stroke-linecap="round"/>
                     ${whisk('M10.4 31.8 L2.8 30.6 M10.4 33 L3.4 35.2')}${st.headSide}`,
                  eyes: { open: st.eye(16.6, 25.6), shut: `<path d="M14 26 Q16.6 28.2 19.2 26" stroke="${L}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
            ],
        },
        front: {
            feet: [32, 58], scale: 1.18, poses: SELKIE_FACING,
            parts: [
                { id: 'body', pivot: [32, 58], svg: `<path d="M19 58 C15 46 21 36 32 36 C43 36 49 46 45 58 Z" fill="${st.fur}"/>
                    <path d="M25 58 C24 50 27 44 32 44 C37 44 40 50 39 58 Z" fill="${st.belly}" stroke="none"/>`, over: st.spotsFront },
                { id: 'flipL', pivot: [22, 47], svg: `<path d="M22 45 C17 48 13 53 12 57.4 C17 58.4 22 55 24.6 50 Z" fill="${st.fur}"/>` },
                { id: 'flipR', pivot: [42, 47], svg: `<path d="M42 45 C47 48 51 53 52 57.4 C47 58.4 42 55 39.4 50 Z" fill="${st.fur}"/>` },
                { id: 'head', pivot: [32, 38], svg: `<circle cx="32" cy="${st.headY}" r="${st.headR}" fill="${st.fur}"/>`,
                  over: `<ellipse cx="29.2" cy="31.6" rx="3.6" ry="2.8" fill="${st.muzzle}"/><ellipse cx="34.8" cy="31.6" rx="3.6" ry="2.8" fill="${st.muzzle}"/>
                     <ellipse cx="32" cy="29.4" rx="2.2" ry="1.5" fill="${L}"/>
                     <path d="M30.6 34 Q32 35.2 33.4 34" stroke="${L}" stroke-width="1" fill="none" stroke-linecap="round"/>
                     ${whisk('M26.4 31 L19.6 30 M26.4 32.6 L20.4 34.6 M37.6 31 L44.4 30 M37.6 32.6 L43.6 34.6')}${st.headFront}`,
                  eyes: { open: st.eye(26.6, 25) + st.eye(37.4, 25),
                          shut: `<path d="M24 25.4 Q26.6 27.6 29.2 25.4 M34.8 25.4 Q37.4 27.6 40 25.4" stroke="${L}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
            ],
        },
        back: {
            feet: [32, 58], scale: 1.18, poses: SELKIE_FACING,
            parts: [
                { id: 'flipL', pivot: [22, 47], svg: `<path d="M22 45 C17 48 13 53 12 57.4 C17 58.4 22 55 24.6 50 Z" fill="${st.far}"/>` },
                { id: 'flipR', pivot: [42, 47], svg: `<path d="M42 45 C47 48 51 53 52 57.4 C47 58.4 42 55 39.4 50 Z" fill="${st.far}"/>` },
                { id: 'body', pivot: [32, 58], svg: `<path d="M19 58 C15 46 21 36 32 36 C43 36 49 46 45 58 Z" fill="${st.fur}"/>`,
                  over: `<path d="M24 44 C27 40 31 39 35 39.4" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".4"/>${st.spotsBack}` },
                { id: 'head', pivot: [32, 38], svg: `<circle cx="32" cy="${st.headY}" r="${st.headR}" fill="${st.fur}"/>`,
                  over: `<path d="M24 22 C26 18.6 29 17.4 32 17.2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".45"/>${st.spotsHead}` },
                { id: 'tailFlip', pivot: [32, 55], svg: `<path d="M32 52 C28 56 24 58 21 59 C26 60.4 30 59.4 32 57.4 C34 59.4 38 60.4 43 59 C40 58 36 56 32 52 Z" fill="${st.far}"/>` },
            ],
        },
    };
}

/* ---------- CUTE selkie ---------- */
const SLC = '#2b2140';
RIGS.selkie = { name: 'Selkie', color: '#8a96a8', special: 'Splash', feet: [32, 58], parts: [], poses: SELKIE_SIDE };
RIGS.selkie.views = makeSelkie({
    line: SLC, fur: 'url(#v-8a96a8)', far: 'url(#v-4a5568)', belly: 'url(#v-c9d3e0)', muzzle: '#e6ecf5', headR: 12, headY: 26,
    whisker: '#5b4a7a', whiskerW: .8,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${SLC}"/><circle cx="${x + 1.1}" cy="${y - 1.3}" r="1.2" fill="#fff"/><circle cx="${x - 1}" cy="${y + 1.2}" r=".5" fill="#fff"/>`,
    spotsSide: '', spotsFront: '', spotsBack: '', spotsHead: '', clawsSide: '',
    headSide: `<circle cx="20.6" cy="31" r="1.8" fill="#ff9fb0" opacity=".6"/>`,
    headFront: `<circle cx="22.6" cy="30" r="1.8" fill="#ff9fb0" opacity=".6"/><circle cx="41.4" cy="30" r="1.8" fill="#ff9fb0" opacity=".6"/>`,
});

/* ---------- REALISTIC selkie ---------- */
const SLR = '#1f3550';
const SEAL_SPOTS = (pts) => `<g fill="#3f4a5a" opacity=".45" stroke="none">${pts.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.7}"/>`).join('')}</g>`;
RIGS['selkie-real'] = { name: 'Selkie', style: 'Realistic', color: '#5f6c7d', special: 'Splash', outline: SLR, stroke: 1.6, feet: [32, 58], parts: [], poses: SELKIE_SIDE };
RIGS['selkie-real'].views = makeSelkie({
    line: SLR, fur: 'url(#r-seal)', far: 'url(#r-seal)', belly: 'url(#r-sealbelly)', muzzle: '#dfe5ea', headR: 10.4, headY: 27,
    whisker: '#ffffff', whiskerW: 0.55,
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="2.9" ry="3.1" fill="url(#r-sealeye)" stroke="${SLR}" stroke-width=".7"/><ellipse cx="${x + 0.9}" cy="${y - 1.2}" rx=".9" ry=".7" fill="#fff"/>`,
    spotsSide: SEAL_SPOTS([[30, 40, 1.4], [36, 44, 1.1], [42, 47, 1.5], [33, 50, 1], [46, 53, 1.1], [26, 46, 0.9]]),
    spotsFront: SEAL_SPOTS([[22, 46, 1.2], [42, 46, 1.2], [21, 52, 0.9], [43, 52, 1]]),
    spotsBack: SEAL_SPOTS([[26, 46, 1.4], [37, 44, 1.1], [32, 51, 1.5], [40, 52, 1], [23, 53, 1]]),
    spotsHead: SEAL_SPOTS([[28, 24, 0.9], [36, 22, 1]]),
    clawsSide: `<path d="M16.6 57 l-1.4 1.2 M18.6 56.6 l-1 1.4 M20.6 56 l-.8 1.4" stroke="${SLR}" stroke-width=".6" stroke-linecap="round"/>`,
    headSide: `<g fill="${SLR}" opacity=".5"><circle cx="12" cy="31.4" r=".35"/><circle cx="13.4" cy="32.6" r=".35"/><circle cx="11" cy="33" r=".35"/></g>`,
    headFront: `<g fill="${SLR}" opacity=".5"><circle cx="28.4" cy="31.4" r=".35"/><circle cx="27.4" cy="33" r=".35"/><circle cx="35.6" cy="31.4" r=".35"/><circle cx="36.6" cy="33" r=".35"/></g>`,
});
