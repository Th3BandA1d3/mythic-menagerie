/* =====================================================================
   SPHINX  (cute + realistic, 4 directions)
   A calm desert cat who guards secrets, wearing a striped royal
   headdress and a jeweled collar. It uses the shared big-cat body
   (shared-bodies.js), so it prowls and gallops like the Snow Lion.
   Special move: Riddle, it lifts a paw, a big "?" appears... and when
   somebody gets the answer right, it's delighted.
   ===================================================================== */

// a speech bubble with a question mark (or "!") drawn as shapes, so it needs no font.
// Facing right is a mirror image, so the "?" flips itself back to stay readable.
FX.riddle = (x, y, s = 1, mark = '?') => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-9 -8 C-9 -14 9 -14 9 -8 V-1 C9 4 4 5 1 5 L-1 9.6 L-3.6 5 C-7 5 -9 3 -9 -1 Z" fill="#fff8e0" stroke="#2b2140" stroke-width="1.8" stroke-linejoin="round"/>
    ${mark === '?' ? `<g transform="scale(${fxMirrored ? -1 : 1} 1)">` + '<path d="M-3 -6 C-3 -10.4 3.6 -10.4 3.6 -6.2 C3.6 -3.6 0.2 -3.6 0.2 -0.8" stroke="#6c3bb8" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx=".2" cy="2.6" r="1.4" fill="#6c3bb8"/></g>'
        : '<path d="M0 -9.4 V-1.6" stroke="#e0703f" stroke-width="2.8" stroke-linecap="round"/><circle cx="0" cy="2.4" r="1.5" fill="#e0703f"/>'}</g>`;

RIG_DEFS += `
  <linearGradient id="r-sphinx" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4d8a4"/><stop offset=".55" stop-color="#d8ac6c"/><stop offset="1" stop-color="#9c7040"/></linearGradient>
  <linearGradient id="r-sphinxfar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c0945a"/><stop offset="1" stop-color="#7c5630"/></linearGradient>
  <linearGradient id="r-nemes" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a7cc8"/><stop offset=".6" stop-color="#2a4f98"/><stop offset="1" stop-color="#1a3064"/></linearGradient>
  <linearGradient id="r-sphgold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe694"/><stop offset=".5" stop-color="#e4b03c"/><stop offset="1" stop-color="#9c6c18"/></linearGradient>`;

const SPHINX_RIDDLE = (paw, x, y) => [
    { body: { sy: 1.03 }, parts: { ...paw(0.5), tail: { r: -6 } }, fx: [['riddle', x, y + 4, 0.55]] },
    { body: { sy: 1.03 }, parts: { ...paw(1), head: { r: 4 }, tail: { r: 8 } }, fx: [['riddle', x, y, 1]] },
    { body: { sy: 1.03 }, parts: { ...paw(1), head: { r: -4 }, tail: { r: 16 } }, blink: true, fx: [['riddle', x, y - 1, 1.12]] },
    { body: { dy: -3, sy: 1.02 }, parts: { head: { dy: -1 }, tail: { r: 10 } }, blink: true, fx: [['riddle', x, y, 1, '!'], ['sparkle', x + 13, y + 4, '#ffe66d', 0.9], ['sparkle', 58, 20, '#ffe66d', 0.7]] },
];
const SPHINX_FACE_RIDDLE = SPHINX_RIDDLE(k => ({ legL: { dy: -5 * k } }), 1, 0);
const SPHINX_MOVES = {
    side: { ...CAT_SIDE, Riddle: SPHINX_RIDDLE(k => ({ legFN: { r: 46 * k, dy: -1 } }), 2, 0) },
    front: { ...CAT_FACING, Riddle: SPHINX_FACE_RIDDLE }, back: { ...CAT_FACING, Riddle: SPHINX_FACE_RIDDLE },
};

function makeSphinx(st) {
    const L = st.line;
    const shut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2.6} ${y} Q${x} ${y - 2.4} ${x + 2.6} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    const stripes = (d) => `<path d="${d}" stroke="${st.stripe}" stroke-width="${st.stripeW}" fill="none" stroke-linecap="round"/>`;
    const ear = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-4.4 3 L-1 -8 L5 1.6 Z" fill="${st.coat}"/><path d="M-1.8 .8 L-.6 -4.2 L2.4 .8 Z" fill="${st.earIn}" stroke="none"/></g>`;
    const tip = (d, x, y, r) => `<path d="${d}" fill="${st.coat}"/><path transform="translate(${x} ${y}) rotate(${r})" d="M-2.6 2.6 C-5 -1.4 -2.6 -6 .6 -9 C4 -6 5 -1.4 2.6 2.6 C1 3.8 -1 3.8 -2.6 2.6 Z" fill="${st.tuft}"/>`;
    const gem = (x, y) => `<path d="M${x} ${y - 3} L${x + 2.4} ${y} L${x} ${y + 3.4} L${x - 2.4} ${y} Z" fill="${st.gem}" stroke-width="${st.gemW}"/>`;
    return makeCat({
        ...st, pawTone: st.coat, moves: SPHINX_MOVES,
        tail: {
            side: { id: 'tail', pivot: [51, 41], svg: tip('M49 41 C56 43 58.6 37 57.4 29.6 L61 29 C62.4 40 58 48.6 49 46 Z', 59, 27.6, 4) },
            front: { id: 'tail', pivot: [42, 49], svg: tip('M41 49.6 C48.6 50.6 51.6 46 50.8 39 L54.4 38.6 C55.6 49 50 55 41 53.6 Z', 52.4, 36.8, 6) },
            back: { id: 'tail', pivot: [33, 47], svg: tip('M31 45 C35 50 45 50.4 46.6 42 L50 42 C49 53 38 56 30.4 49 Z', 48.6, 40, 12) },
        },
        head: {
            side: [
                { id: 'collar', pivot: [24, 40], svg: `<path d="M19.6 38 C22 43.6 28.6 45.6 35.6 43.6 L36 37 L22 34.6 Z" fill="${st.gold}"/>`, over: st.beads('M21.8 40 C25 43 30 43.6 35.4 41.8') },
                { id: 'head', pivot: [26, 36], svg: `<ellipse cx="19.5" cy="26.2" rx="10.4" ry="9.8" fill="${st.coat}"/><ellipse cx="12" cy="30.4" rx="5.4" ry="4.2" fill="${st.muzzle}"/><path d="M7.4 27.4 Q9.4 26 11.2 27.6 Q9.6 30 8.2 29.4 Z" fill="${st.nose}" stroke-width="1.1"/>`,
                  over: `<path d="M9 31 Q11.4 33.4 14.4 31.8" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/>${st.faceSide}`,
                  eyes: { open: st.eye(17, 24.2, 1), shut: shut([[17, 25]]) } },
                { id: 'nemes', parent: 'head', behind: true, pivot: [28, 24], svg: `<path d="M16 16 C18 9.6 26 8 31 12 C35.6 16 36 22 37 29 L39.6 39.6 C35 43 29 43 24.6 40.6 L22 30 Z" fill="${st.nemes}"/>`,
                  over: stripes('M31.4 17 L35 16.6 M32 21.6 L36.2 21.4 M31.4 26 L36.8 26.4 M30 30.4 L37.6 31 M28.6 35 L38.6 35.6 M27.6 39.2 L36.6 40') },
                { id: 'cap', parent: 'head', pivot: [22, 16], svg: `<path d="M10.4 21.4 C10.6 13.4 17 9.4 24 10.2 C30.6 11 33.4 16.6 32.4 23 C31.4 28 31 32 28.4 35.4 C25.6 31 26.4 23.4 21.6 20.6 C17.6 18.6 13.6 19.4 10.4 21.4 Z" fill="${st.nemes}"/>`,
                  over: stripes('M17.6 12.4 L18.8 17 M23 11.4 L23 18 M28 13.4 L26.4 20 M31 18.4 L28 23.4 M31.4 24.4 L28.6 27.6') + `<path d="M10.4 21.6 C13.6 19.4 17.6 18.8 21.6 20.6 C26.2 23.4 25.6 30.6 28 35" stroke="${L}" stroke-width="${st.bandOut}" fill="none" stroke-linecap="round"/><path d="M10.8 21.4 C13.6 19.4 17.6 18.8 21.6 20.6 C26.2 23.4 25.6 30.6 28 35" stroke="${st.bandCol}" stroke-width="${st.bandIn}" fill="none" stroke-linecap="round"/>` },
                { id: 'ear', parent: 'head', pivot: [26, 12], svg: ear(26.6, 11, 14) },
                { id: 'gem', parent: 'head', pivot: [12.6, 18], svg: gem(12.6, 18) },
            ],
            front: [
                { id: 'collar', pivot: [32, 38], svg: `<path d="M21.6 36 C22 43.6 27 46.6 32 46.6 C37 46.6 42 43.6 42.4 36 Z" fill="${st.gold}"/>`, over: st.beads('M23.6 39.6 C25.6 43 28.6 44 32 44 C35.4 44 38.4 43 40.4 39.6') },
                { id: 'head', pivot: [32, 37], svg: `<ellipse cx="32" cy="26.6" rx="11" ry="10" fill="${st.coat}"/><ellipse cx="32" cy="31" rx="6" ry="4.2" fill="${st.muzzle}"/><path d="M29.8 28.4 Q32 27.2 34.2 28.4 Q33.2 30.4 32 30.6 Q30.8 30.4 29.8 28.4 Z" fill="${st.nose}" stroke-width="1.1"/>`,
                  over: `<path d="M28.8 32 Q30.6 34 32 32 Q33.4 34 35.2 32" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/>${st.faceFront}`,
                  eyes: { open: st.eye(26.6, 25, 1) + st.eye(37.4, 25, -1), shut: shut([[26.6, 25.8], [37.4, 25.8]]) } },
                { id: 'nemes', parent: 'head', behind: true, pivot: [32, 24], svg: `<path d="M32 9.6 C21 9.6 17.6 16 16.6 24 L13.4 39 C16.6 42 21.6 42 24.6 39.6 L27 34 H37 L39.4 39.6 C42.4 42 47.4 42 50.6 39 L47.4 24 C46.4 16 43 9.6 32 9.6 Z" fill="${st.nemes}"/>`,
                  over: stripes('M17 25.6 L21 26 M16.2 30 L22 30.6 M15.2 34.4 L24 35 M14.6 38.4 L23.6 38.8 M47 25.6 L43 26 M47.8 30 L42 30.6 M48.8 34.4 L40 35 M49.4 38.4 L40.4 38.8') },
                { id: 'cap', parent: 'head', pivot: [32, 16], svg: `<path d="M20.2 23.6 C19.8 13.6 25 9.4 32 9.4 C39 9.4 44.2 13.6 43.8 23.6 C41 18.6 36 17.8 32 17.8 C28 17.8 23 18.6 20.2 23.6 Z" fill="${st.nemes}"/>`,
                  over: stripes('M26.4 11 L27.4 17 M32 10.6 V17 M37.6 11 L36.6 17 M22.4 14.6 L24 18.4 M41.6 14.6 L40 18.4') + `<path d="M20.4 23.2 C23 18.6 28 17.8 32 17.8 C36 17.8 41 18.6 43.6 23.2" stroke="${L}" stroke-width="${st.bandOut}" fill="none" stroke-linecap="round"/><path d="M20.6 23 C23 18.6 28 17.8 32 17.8 C36 17.8 41 18.6 43.4 23" stroke="${st.bandCol}" stroke-width="${st.bandIn}" fill="none" stroke-linecap="round"/>` },
                { id: 'earL', parent: 'head', pivot: [23, 12], svg: ear(22.6, 11.4, -20) },
                { id: 'earR', parent: 'head', pivot: [41, 12], svg: `<g transform="translate(64 0) scale(-1 1)">${ear(22.6, 11.4, -20)}</g>` },
                { id: 'gem', parent: 'head', pivot: [32, 17], svg: gem(32, 17.4) },
            ],
            back: [
                { id: 'head', pivot: [32, 37], svg: [ear(22.6, 11.4, -20), `<g transform="translate(64 0) scale(-1 1)">${ear(22.6, 11.4, -20)}</g>`].join('').replaceAll(st.earIn, st.coat)
                    + `<path d="M32 9.6 C21 9.6 17.6 16 16.6 24 L13.6 38 C19 42.6 45 42.6 50.4 38 L47.4 24 C46.4 16 43 9.6 32 9.6 Z" fill="${st.nemes}"/>`,
                  over: stripes('M21 16.4 Q32 13 43 16.4 M18.6 21.6 Q32 18 45.4 21.6 M17.4 27 Q32 23.4 46.6 27 M16.4 32 Q32 29 47.6 32') },
                { id: 'braid', parent: 'head', pivot: [32, 34], svg: `<path d="M29 32 H35 L34.4 43 C34 45.4 30 45.4 29.6 43 Z" fill="${st.gold}"/>`, over: `<path d="M29.8 35.6 h4.4 M30 38.8 h4 M30.2 42 h3.6" stroke="${L}" stroke-width="${st.gemW}"/>` },
            ],
        },
    });
}

/* ---------- CUTE sphinx ---------- */
const SPHC = '#2b2140';
RIGS.sphinx = { name: 'Sphinx', color: '#3566c0', special: 'Riddle', feet: [34, 59], parts: [], poses: SPHINX_MOVES.side };
const sizeSphinx = (views) => { Object.values(views).forEach(v => { v.scale = 1.04; }); views.side.scale = 1.02; return views; };
RIGS.sphinx.views = sizeSphinx(makeSphinx({
    line: SPHC, real: false, coat: 'url(#v-ffe0a3)', far: 'url(#v-e8b86a)', muzzle: 'url(#v-fff6e8)', nose: '#ff8f86', earIn: '#ffb3c1', tuft: 'url(#v-9c5a2e)',
    nemes: 'url(#v-3d7be0)', stripe: '#ffd34d', stripeW: 1.9, bandOut: 4.4, bandIn: 2.2, bandCol: '#ffd34d', gold: 'url(#v-ffd34d)', gem: 'url(#v-ff5a4e)', gemW: 1.4, thin: 1.4,
    beads: (d) => `<path d="${d}" stroke="#2fb0a8" stroke-width="2" fill="none" stroke-dasharray=".1 3.2" stroke-linecap="round"/>`,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${SPHC}"/><circle cx="${x - 0.9}" cy="${y - 0.9}" r="1" fill="#fff"/>`,
    faceSide: `<circle cx="20.4" cy="29.4" r="2.1" fill="#ff9fb0" opacity=".6"/>`,
    faceFront: `<circle cx="23.8" cy="29.2" r="2" fill="#ff9fb0" opacity=".6"/><circle cx="40.2" cy="29.2" r="2" fill="#ff9fb0" opacity=".6"/>`,
}));

/* ---------- REALISTIC sphinx ---------- */
const SPHR = '#2c2416';
const SPHINX_FUR = (d) => `<path d="${d}" stroke="#8c6234" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".8"/>`;
RIGS['sphinx-real'] = { name: 'Sphinx', style: 'Realistic', color: '#2a4f98', special: 'Riddle', outline: SPHR, stroke: 1.6, feet: [34, 59], parts: [], poses: SPHINX_MOVES.side };
RIGS['sphinx-real'].views = sizeSphinx(makeSphinx({
    line: SPHR, real: true, coat: 'url(#r-sphinx)', far: 'url(#r-sphinxfar)', muzzle: '#f8e8c8', nose: '#b8685a', earIn: '#d99a88', tuft: '#5e4022',
    nemes: 'url(#r-nemes)', stripe: '#e4b848', stripeW: 1.2, bandOut: 3, bandIn: 1.7, bandCol: '#f0c858', gold: 'url(#r-sphgold)', gem: '#c0303c', gemW: 0.9, thin: 0.9,
    beads: (d) => `<path d="${d}" stroke="#1f8a88" stroke-width="1.7" fill="none" stroke-dasharray=".1 2.6" stroke-linecap="round"/>`,
    // painted "kohl" lines around green eyes, like in Egyptian art; d = which side the line sweeps to
    eye: (x, y, d) => `<path d="M${x - 3} ${y + 0.4} Q${x} ${y - 4.4} ${x + 3} ${y + 0.4} Q${x} ${y + 3.4} ${x - 3} ${y + 0.4} Z" fill="url(#r-iris-green)" stroke="${SPHR}" stroke-width="1.1" stroke-linejoin="round"/><ellipse cx="${x}" cy="${y}" rx=".8" ry="1.7" fill="#101408"/><circle cx="${x - 0.8}" cy="${y - 0.7}" r=".5" fill="#fff"/>
        <path d="M${x + (d > 0 && x < 20 ? 2.8 : -2.8 * d)} ${y + 0.6} l${d > 0 && x < 20 ? 2.6 : -2.4 * d} .9" stroke="${SPHR}" stroke-width="1.1" stroke-linecap="round"/>`,
    faceSide: `<path d="M10.6 31.4 l-5 .4 M10.8 32.4 l-4.6 1.6" stroke="#a88a5c" stroke-width=".5"/><g fill="#8c6234"><circle cx="12.6" cy="29.6" r=".45"/><circle cx="14.2" cy="30.6" r=".45"/></g>`,
    faceFront: `<path d="M27.4 31.6 l-5 .2 M27.4 32.8 l-4.6 1.4 M36.6 31.6 l5 .2 M36.6 32.8 l4.6 1.4" stroke="#a88a5c" stroke-width=".5"/>`,
    over: { side: SPHINX_FUR('M40 37 l2.6 1 M44 38.4 l2.4 1.2 M37 47 l2.4 .6 M41 45.6 l2 .8'), front: SPHINX_FUR('M30 49 l.6 2 M34 49 l-.6 2'), back: SPHINX_FUR('M25 44 l-.8 2 M39 44 l.8 2') },
}));
