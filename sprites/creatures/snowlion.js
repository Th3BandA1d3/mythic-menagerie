/* =====================================================================
   SNOW LION  (cute + realistic, 4 directions)
   The cheerful guardian of the high mountains in Tibetan legend: a white
   lion with a turquoise mane and a big turquoise plume of a tail.
   Uses the shared big-cat body (shared-bodies.js). Special move: Roar, it
   breathes in, then roars so hard that snow shakes loose from above.
   ===================================================================== */

// sound waves spreading left from (x, y); rot turns them (90 = up, -90 = down)
FX.roarwave = (x, y, s = 1, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" fill="none" stroke-linecap="round">
    ${[5, 10, 15].map((r, i) => { const d = `M${-r} ${-r * 0.75} Q${-r * 1.5} 0 ${-r} ${r * 0.75}`;
        return `<path d="${d}" stroke="#2f8fa8" stroke-width="${3.6 - i * 0.5}" opacity="${1 - i * 0.2}"/><path d="${d}" stroke="#d6fbff" stroke-width="${1.8 - i * 0.3}"/>`; }).join('')}</g>`;
// clumps of snow falling from above; t = how far they have fallen (0 to 1)
FX.snowdrop = (t = 0) => [[4, -6, 2.6], [16, -13, 2], [30, -9, 3], [45, -14, 2.2], [57, -7, 2.7], [50, 2, 1.6], [10, 4, 1.5]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${(y + t * 26).toFixed(1)}" r="${r}" fill="#ffffff" stroke="#8fb8d8" stroke-width="1"/>`).join('');

RIG_DEFS += `
  <linearGradient id="r-snowcoat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eef3f8"/><stop offset="1" stop-color="#bccbdc"/></linearGradient>
  <linearGradient id="r-snowfar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d3deea"/><stop offset="1" stop-color="#9aaec4"/></linearGradient>
  <linearGradient id="r-snowmane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fe6e0"/><stop offset=".5" stop-color="#3fb4bc"/><stop offset="1" stop-color="#1f7488"/></linearGradient>`;

const SNOWLION_ROAR = (wave) => [
    { body: { sy: 1.04, sx: 0.98 }, parts: { head: { r: 10, dy: -1 }, mouth: { o: 0 }, tail: { r: -6 } }, blink: true },
    { body: { sy: 0.97, sx: 1.02 }, parts: { head: { r: -4, dy: 0.6 }, mouth: { sx: 0.8, sy: 0.8 }, mane: { sx: 1.05, sy: 1.05 }, tail: { r: 10 } }, fx: [['roarwave', ...wave(0.7)], ['snowdrop', 0]] },
    { body: { sy: 0.96, sx: 1.03 }, parts: { head: { r: -6, dy: 1 }, mouth: {}, mane: { sx: 1.1, sy: 1.1 }, tail: { r: 16 } }, fx: [['roarwave', ...wave(1)], ['snowdrop', 0.8]] },
    { parts: { head: { r: 3 }, mouth: { o: 0 }, tail: { r: 4 } }, blink: true, fx: [['snowdrop', 1.9], ['sparkle', 54, 6, '#d6fbff', 0.8]] },
];
const SNOWLION_MOVES = {
    side: { ...CAT_SIDE, Roar: SNOWLION_ROAR(s => [5, 33, s, 0]) },
    front: { ...CAT_FACING, Roar: SNOWLION_ROAR(s => [32, 38, s, -90]).map(f => ({ ...f, parts: { ...f.parts, head: { dy: f.parts.head.dy } } })) },
    // from behind, the sound goes up over its head
    back: { ...CAT_FACING, Roar: SNOWLION_ROAR(s => [32, 4, s, 90]).map(f => ({ ...f, parts: { ...f.parts, head: { dy: f.parts.head.dy } } })) },
};

function makeSnowlion(st) {
    const L = st.line;
    const shut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2.4} ${y} Q${x} ${y + 2} ${x + 2.4} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
    const ear = (x, y) => `<circle cx="${x}" cy="${y}" r="4.4" fill="${st.coat}"/><circle cx="${x}" cy="${y + 0.6}" r="2.1" fill="#ffb3c1" stroke="none"/>`;
    const curl = st.maneLines;
    return makeCat({
        ...st, pawTone: st.coat, moves: SNOWLION_MOVES,
        over: {
            side: st.furSide, front: st.furFront, back: st.furBack,
        },
        tail: {
            side: { id: 'tail', pivot: [51, 40], svg: `<path d="M49 42 C56 43 58 38 57 31 L61 31 C63 41 58 47 50 46 Z" fill="${st.coat}"/><path d="${fluffPath(58.6, 24, 5.6, 7.6, 7, -90)}" fill="${st.mane}"/>`, over: curl('M57 29 C56 25 58 22 61 21 M60.6 28 C61.6 26 61.4 24.6 60.6 24') },
            front: { id: 'tail', pivot: [42, 48], svg: `<path d="M41 49 C49 50 52 45 51.4 38 L55 38 C57 48 50 54 42 53 Z" fill="${st.coat}"/><path d="${fluffPath(53, 32, 5.2, 7, 7, -90)}" fill="${st.mane}"/>`, over: curl('M51.6 37 C50.6 33 52.6 30 55 29') },
            // swished to one side, so the plume doesn't get lost against the mane
            back: { id: 'tail', pivot: [33, 47], svg: `<path d="M31 45 C35 50 44 50 45.6 42 L49.4 42 C49 53 38 56 30.4 49 Z" fill="${st.coat}"/><path d="${fluffPath(50, 34.6, 5.4, 7.4, 7, -90)}" fill="${st.mane}"/>`, over: curl('M48.6 40 C47.6 36 49 33 52 32') },
        },
        head: {
            side: [
                { id: 'head', pivot: [26, 36], svg: `<ellipse cx="19.5" cy="26.5" rx="10.6" ry="10" fill="${st.coat}"/><ellipse cx="12" cy="31" rx="5.8" ry="4.6" fill="${st.muzzle}"/>
                    <path d="M7 27.6 Q9.4 26 11.4 27.8 Q9.6 30.6 8 30 Z" fill="${st.nose}" stroke-width="1.2"/>`,
                  over: `<path d="M9 31.4 Q11 34.4 14.6 32.6" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/>${st.faceSide}`,
                  eyes: { open: st.eye(16.8, 24.4), shut: shut([[16.8, 24.8]]) } },
                { id: 'mane', parent: 'head', behind: true, pivot: [26, 30], svg: `<path d="${fluffPath(26, 28.4, 13, 13.6, 10, -90)}" fill="${st.mane}"/>`, over: curl('M33 19 C36 21 37 25 36 28 M35 33 C35 37 32 40 29 40 M31 37 C29 40 26 41 23 40') },
                { id: 'ear', parent: 'head', pivot: [25, 17], svg: ear(25.4, 16.4) },
                { id: 'tuft', parent: 'head', pivot: [18, 17], svg: `<path d="M13.4 18 C14 12.6 18.6 11.6 22 14 C21 18.6 17.4 20.4 13.4 18 Z" fill="${st.mane}"/><path d="M13.6 21.2 Q16.4 18.8 19.6 20.6" fill="none" stroke="${st.browTone}" stroke-width="2.2"/>` },
                { id: 'mouth', parent: 'head', onlyIn: ['Roar'], pivot: [10, 32], svg: `<path d="M6.6 31 Q11 29.6 16 31.6 Q15.6 39.4 10.6 39 Q6.8 38 6.6 31 Z" fill="#8e2f45"/><path d="M8.4 37 Q11 34.6 14 36.8 Q12.6 38.8 10.6 38.6 Q9.2 38.2 8.4 37 Z" fill="#ff8fa3" stroke="none"/><path d="M7.4 31.4 l1.2 2.4 1.4 -2.6 Z" fill="#fff" stroke="none"/>` },
            ],
            front: [
                { id: 'head', pivot: [32, 37], svg: `<ellipse cx="32" cy="27" rx="11.4" ry="10.2" fill="${st.coat}"/><ellipse cx="32" cy="32" rx="6.6" ry="4.6" fill="${st.muzzle}"/>
                    <path d="M29.6 28.6 Q32 27.2 34.4 28.6 Q33.4 31 32 31.2 Q30.6 31 29.6 28.6 Z" fill="${st.nose}" stroke-width="1.2"/>`,
                  over: `<path d="M28.6 32.8 Q30.6 35 32 32.6 Q33.4 35 35.4 32.8" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/>${st.faceFront}`,
                  eyes: { open: st.eye(26.8, 25) + st.eye(37.2, 25), shut: shut([[26.8, 25.4], [37.2, 25.4]]) } },
                { id: 'mane', parent: 'head', behind: true, pivot: [32, 28], svg: `<path d="${fluffPath(32, 28.4, 14.8, 14, 12, -90)}" fill="${st.mane}"/>`, over: curl('M18.6 22 C17 26 17 30 18.6 33 M45.4 22 C47 26 47 30 45.4 33 M23 39 C26 41.4 29 42 31 41.4 M41 39 C38 41.4 35 42 33 41.4') },
                { id: 'earL', parent: 'head', pivot: [23, 17], svg: ear(22.4, 16.6) },
                { id: 'earR', parent: 'head', pivot: [41, 17], svg: ear(41.6, 16.6) },
                { id: 'tuft', parent: 'head', pivot: [32, 17], svg: `<path d="M26.4 17.8 C27 12.6 30 11.6 32 13.6 C34 11.6 37 12.6 37.6 17.8 C35.4 19.6 33.6 20.6 32 20.2 C30.4 20.6 28.6 19.6 26.4 17.8 Z" fill="${st.mane}"/>
                    <path d="M23.8 21.4 Q26.4 19.4 29.2 21 M40.2 21.4 Q37.6 19.4 34.8 21" fill="none" stroke="${st.browTone}" stroke-width="2.2"/>` },
                { id: 'mouth', parent: 'head', onlyIn: ['Roar'], pivot: [32, 33], svg: `<path d="M27 32.6 Q32 30.8 37 32.6 Q37 40.6 32 40.8 Q27 40.6 27 32.6 Z" fill="#8e2f45"/><path d="M28.8 38.2 Q32 35.6 35.2 38.2 Q34 40.2 32 40.2 Q30 40.2 28.8 38.2 Z" fill="#ff8fa3" stroke="none"/><path d="M28 32.8 l1.1 2.6 1.3 -3 Z M36 32.8 l-1.1 2.6 -1.3 -3 Z" fill="#fff" stroke="none"/>` },
            ],
            back: [
                { id: 'head', pivot: [32, 37], svg: ear(22.4, 15.6).replace(/#ffb3c1/, st.earBack) + ear(41.6, 15.6).replace(/#ffb3c1/, st.earBack) },
                { id: 'mane', parent: 'head', pivot: [32, 28], svg: `<path d="${fluffPath(32, 28, 14.8, 14, 12, -90)}" fill="${st.mane}"/>`, over: curl('M32 16 C29 19 29 23 32 26 M24 19 C21 23 21 27 23 30 M40 19 C43 23 43 27 41 30 M27 27 C26 30 27 33 29 34 M37 27 C38 30 37 33 35 34') },
            ],
        },
    });
}

// a big animal: fill the frame like the Yeti does
const sizeSnowlion = (views) => { Object.values(views).forEach(v => { v.scale = 1.1; }); views.side.scale = 1.03; return views; };

/* ---------- CUTE snow lion ---------- */
const SNLC = '#2b2140';
RIGS.snowlion = { name: 'Snow Lion', color: '#2f9db0', special: 'Roar', feet: [34, 59], parts: [], poses: SNOWLION_MOVES.side };
RIGS.snowlion.views = sizeSnowlion(makeSnowlion({
    line: SNLC, real: false, coat: 'url(#v-ffffff)', far: 'url(#v-e6ecf5)', mane: 'url(#v-5ec4d6)', muzzle: 'url(#v-fff6e8)', nose: '#ff8fa3',
    browTone: '#3aa6ba', earBack: '#e6ecf5', thin: 1.5,
    maneLines: (d) => `<path d="${d}" stroke="#3aa6ba" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${SNLC}"/><circle cx="${x - 0.9}" cy="${y - 0.9}" r="1" fill="#fff"/>`,
    faceSide: `<circle cx="20.4" cy="29.6" r="2.2" fill="#ff9fb0" opacity=".6"/>`,
    faceFront: `<circle cx="23.6" cy="29.4" r="2.2" fill="#ff9fb0" opacity=".6"/><circle cx="40.4" cy="29.4" r="2.2" fill="#ff9fb0" opacity=".6"/>`,
    furSide: '', furFront: '', furBack: '',
}));

/* ---------- REALISTIC snow lion ---------- */
const SNLR = '#1f3550';
const SL_FUR = (d) => `<path d="${d}" stroke="#93a9c0" stroke-width=".8" fill="none" stroke-linecap="round"/>`;
RIGS['snowlion-real'] = { name: 'Snow Lion', style: 'Realistic', color: '#1f7488', special: 'Roar', outline: SNLR, stroke: 1.6, feet: [34, 59], parts: [], poses: SNOWLION_MOVES.side };
RIGS['snowlion-real'].views = sizeSnowlion(makeSnowlion({
    line: SNLR, real: true, coat: 'url(#r-snowcoat)', far: 'url(#r-snowfar)', mane: 'url(#r-snowmane)', muzzle: '#fbf7f2', nose: '#c86a7c',
    browTone: '#1f7488', earBack: '#c8d6e4', thin: 1,
    maneLines: (d) => `<path d="${d}" stroke="#175a6c" stroke-width=".9" fill="none" stroke-linecap="round"/><path d="${d}" transform="translate(-1.4 -.8)" stroke="#c4f6f2" stroke-width=".7" fill="none" stroke-linecap="round" opacity=".8"/>`,
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="2.3" ry="2.2" fill="url(#r-iris-gold)" stroke="${SNLR}" stroke-width=".9"/><circle cx="${x}" cy="${y}" r="1" fill="#1a1420"/><circle cx="${x - 0.7}" cy="${y - 0.8}" r=".6" fill="#fff"/>`,
    faceSide: `<path d="M10.6 32 l-5 .6 M10.8 33 l-4.6 1.8" stroke="#8fa3b8" stroke-width=".5"/><g fill="#93a9c0"><circle cx="12.6" cy="30" r=".45"/><circle cx="14.4" cy="31" r=".45"/></g>` + SL_FUR('M21 31 l2 1.4 M22 28.4 l2.2 1'),
    faceFront: `<path d="M27 32.6 l-5 .4 M27.2 33.8 l-4.6 1.6 M37 32.6 l5 .4 M36.8 33.8 l4.6 1.6" stroke="#8fa3b8" stroke-width=".5"/><g fill="#93a9c0"><circle cx="28.6" cy="31.4" r=".45"/><circle cx="35.4" cy="31.4" r=".45"/></g>`,
    furSide: SL_FUR('M33 37 l2.6 1.2 M38 36 l2.6 1 M36 41 l2.4 1.4 M32 45 l2.4 1 M40 48 l2.2 .6'),
    furFront: SL_FUR('M29 45 l1 2 M32 46 v2.2 M35 45 l-1 2'),
    furBack: SL_FUR('M25 40 l-1 2.2 M39 40 l1 2.2 M28 44 l-.6 2 M36.6 44 l.6 2'),
}));
