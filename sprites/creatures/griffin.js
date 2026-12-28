/* =====================================================================
   GRIFFIN  (cute + realistic, 4 directions)
   Half eagle, half lion: an eagle's head, wings and front talons on a
   lion's body. It uses the shared big-cat body and feather wings
   (shared-bodies.js). It prowls like a cat when it
   walks, and its Run is flying, like the Imp and the Dragon. Special move: Swoop, it
   leaps up, dives with its wings swept back, and lands in a puff of dust.
   ===================================================================== */

// a loose feather drifting down
FX.plume = (x, y, r = 0, s = 1, c = '#c8935e') => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">
    <path d="M-6 0 C-3 -3.4 3 -3.2 6 0 C3 2.6 -3 2.8 -6 0 Z" fill="${c}" stroke="#2b2140" stroke-width="1.1" stroke-linejoin="round"/><path d="M-8.4 .4 L3.6 0" stroke="#2b2140" stroke-width=".9" stroke-linecap="round"/></g>`;

RIG_DEFS += `
  <linearGradient id="r-griffin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2b676"/><stop offset=".55" stop-color="#c08a48"/><stop offset="1" stop-color="#875628"/></linearGradient>
  <linearGradient id="r-griffar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8763c"/><stop offset="1" stop-color="#6a421e"/></linearGradient>
  <linearGradient id="r-grifwing" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9a6a3c"/><stop offset=".65" stop-color="#6e4524"/><stop offset="1" stop-color="#3e2412"/></linearGradient>
  <linearGradient id="r-grifcovert" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8a868"/><stop offset="1" stop-color="#8f5e30"/></linearGradient>
  <linearGradient id="r-grifhead" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#f4ead8"/><stop offset="1" stop-color="#cdb692"/></linearGradient>
  <linearGradient id="r-beak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd872"/><stop offset=".6" stop-color="#e8a52c"/><stop offset="1" stop-color="#8f5a14"/></linearGradient>`;

const GRIFFIN_TUCK = { legFN: { r: 34, dy: -2 }, legFF: { r: 26, dy: -2 }, legBN: { r: -34, dy: -1 }, legBF: { r: -26, dy: -1 } };
const GRIFFIN_SIDE = {
    ...CAT_SIDE,
    // flying: wings up, middle, down, middle. Legs tuck back like a bird of prey's.
    Run: [
        { body: { dy: -9, r: -3 },  parts: { ...GRIFFIN_TUCK, wing: { r: -14 }, wingFar: { r: -10 }, tail: { r: 22 } }, fx: [['speed', 69, 40]] },
        { body: { dy: -12, r: -3 }, parts: { ...GRIFFIN_TUCK, wing: { r: 24 }, wingFar: { r: 22 }, tail: { r: 26 }, head: { r: 2 } }, fx: [['speed', 69, 36]] },
        { body: { dy: -13, r: -3 }, parts: { ...GRIFFIN_TUCK, wing: { r: 72 }, wingFar: { r: 62 }, tail: { r: 20 }, head: { r: 3 } }, fx: [['speed', 69, 34]] },
        { body: { dy: -10, r: -3 }, parts: { ...GRIFFIN_TUCK, wing: { r: 28 }, wingFar: { r: 26 }, tail: { r: 16 } }, fx: [['speed', 69, 38]] },
    ],
    Swoop: [
        { body: { sy: 0.88, sx: 1.05 }, parts: { wing: { r: -16 }, wingFar: { r: -14 }, head: { dy: 1.6 }, tail: { r: -8 } } },
        { body: { dx: -6, dy: -15, r: 12 }, parts: { ...GRIFFIN_TUCK, wing: { r: 40 }, wingFar: { r: 36 }, tail: { r: 14 } }, fx: [['dust', 40, 61, 0.9]] },
        { body: { dy: -9, r: -24 }, parts: { legFN: { r: 50 }, legFF: { r: 38 }, legBN: { r: -40 }, legBF: { r: -32 }, wing: { r: 14 }, wingFar: { r: 12 }, tail: { r: 24 }, head: { r: 8 } }, fx: [['speed', 60, 6], ['speed', 68, 22]] },
        { body: { sy: 0.94, sx: 1.03 }, parts: { wing: { r: -8 }, wingFar: { r: -6 }, head: { r: 2 } }, fx: [['dust', 6, 61, 1], ['dust', 54, 61, 0.8], ['plume', 58, 2, 30, 0.9], ['plume', 4, 10, -24, 0.7]] },
    ],
};
const GRIFFIN_UP = { legL: { dy: -2.4 }, legR: { dy: -2.4 }, backL: { dy: -1 }, backR: { dy: -1 } };
const GRIFFIN_FACING = {
    ...CAT_FACING,
    Run: [
        { body: { dy: -9 },  parts: { ...GRIFFIN_UP, wingL: { r: 14 }, wingR: { r: -14 }, tail: { r: 8 } } },
        { body: { dy: -12 }, parts: { ...GRIFFIN_UP, wingL: { r: -18 }, wingR: { r: 18 }, tail: { r: 12 } } },
        { body: { dy: -13 }, parts: { ...GRIFFIN_UP, wingL: { r: -54 }, wingR: { r: 54 }, tail: { r: 8 } } },
        { body: { dy: -10 }, parts: { ...GRIFFIN_UP, wingL: { r: -20 }, wingR: { r: 20 }, tail: { r: 4 } } },
    ],
    Swoop: [
        { body: { sy: 0.88, sx: 1.05 }, parts: { wingL: { r: 14 }, wingR: { r: -14 }, head: { dy: 1.6 } } },
        { body: { dy: -16, sy: 1.04 }, parts: { ...GRIFFIN_UP, wingL: { r: -44 }, wingR: { r: 44 } }, fx: [['dust', 40, 61, 0.9]] },
        { body: { dy: -9, sy: 0.92, sx: 1.05 }, parts: { ...GRIFFIN_UP, wingL: { r: 20 }, wingR: { r: -20 }, head: { dy: 3 } }, fx: [['speed', 4, 4], ['speed', 54, 4]] },
        { body: { sy: 0.94, sx: 1.03 }, parts: { wingL: { r: -6 }, wingR: { r: 6 } }, fx: [['dust', 6, 61, 1], ['dust', 52, 61, 0.8], ['plume', 60, 4, 30, 0.9], ['plume', 4, 8, -24, 0.7]] },
    ],
};
const GRIFFIN_MOVES = { side: GRIFFIN_SIDE, front: GRIFFIN_FACING, back: GRIFFIN_FACING };

function makeGriffin(st) {
    const L = st.line;
    const shut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2.4} ${y} Q${x} ${y + 2} ${x + 2.4} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
    // an eagle's front leg: feathery thigh, thin scaly shin, three gold toes
    const foreleg = (id, x, top, fill, view) => {
        const toe = (dx) => `<ellipse cx="${x + dx}" cy="57.6" rx="${view === 'side' ? 2.5 : 2}" ry="2" fill="${st.talon}"/>`;
        const lean = view === 'side' ? -2.4 : 0;
        return { id, pivot: [x, top + 3],
            svg: `<path d="M${x - st.shin} ${top + 5} L${x - st.shin} 56.6 H${x + st.shin} L${x + st.shin} ${top + 5} Z" fill="${st.talon}"/>
                  ${st.real ? toe(lean - 2.4) + toe(lean + 2.6) + toe(lean + 0.1)
                    // cute: one chunky foot with two little notches (three tiny toes would be all outline)
                    : `<ellipse cx="${x + lean * 0.7}" cy="57.2" rx="5" ry="2.9" fill="${st.talon}"/><path d="M${x + lean * 0.7 - 1.7} 57.4 v1.4 M${x + lean * 0.7 + 1.7} 57.4 v1.4" stroke-width="1.4"/>`}
                  <path d="M${x - 4} ${top + 2} C${x - 4} ${top - 3} ${x + 4} ${top - 3} ${x + 4} ${top + 2} C${x + 4} ${top + 5} ${x + 3} ${top + 7} ${x + 2.4} ${top + 8} L${x + 0.8} ${top + 6.4} L${x - 0.6} ${top + 8.4} L${x - 2} ${top + 6.4} C${x - 3.4} ${top + 5.6} ${x - 4} ${top + 4} ${x - 4} ${top + 2} Z" fill="${fill}"/>`,
            over: st.talonMarks(x, lean) };
    };
    const wing = (x, y, o = {}) => featherWing(x, y, { n: st.real ? 7 : 5, fat: st.real ? 2.7 : 3.4, feather: st.feather, covert: st.covert, line2: st.featherLine, ...o });
    const tuftTail = (d, tx, ty, rot) => `<path d="${d}" fill="${st.coat}"/><path transform="translate(${tx} ${ty}) rotate(${rot})" d="M-3 3 C-6 -2 -3 -7 1 -11 C5 -7 6 -1 3 3 C1 4.4 -1 4.4 -3 3 Z" fill="${st.tuft}"/>`;
    return makeCat({
        ...st, pawTone: st.coat, moves: GRIFFIN_MOVES, foreleg,
        over: { side: st.bodySide, front: st.bodyFront, back: st.bodyBack },
        tail: {
            side: { id: 'tail', pivot: [51, 41], svg: tuftTail('M49 41 C56 43 60 40 60 33 L63 33 C64 43 57 48 49 46 Z', 61.4, 31, 8) },
            front: { id: 'tail', pivot: [42, 49], svg: tuftTail('M41 50 C49 51 53 48 53 42 L56 42 C57 51 50 55 41 54 Z', 54.4, 40, 8) },
            back: { id: 'tail', pivot: [32, 46], svg: tuftTail('M30.4 45 C30 50 34 54 41 52 L42 55 C33 58 26.6 52 27.4 45 Z', 43.6, 52.6, 74) },
        },
        wings: {
            sideFar: [{ id: 'wingFar', pivot: [34, 37], svg: wing(33, 36, { s: 0.92, feather: st.wingFar, covert: st.wingFar }) }],
            side: [{ id: 'wing', pivot: [37, 39], svg: wing(37, 39, { s: 1.06 }) }],
            front: [{ id: 'wingL', pivot: [24, 40], svg: wing(23, 40, { s: 0.92, flip: true }) }, { id: 'wingR', pivot: [40, 40], svg: wing(41, 40, { s: 0.92 }) }],
            back: [{ id: 'wingL', pivot: [28, 41], svg: wing(28, 41, { s: 0.98, flip: true }) }, { id: 'wingR', pivot: [36, 41], svg: wing(36, 41, { s: 0.98 }) }],
        },
        head: {
            side: [
                { id: 'head', pivot: [25, 36], svg: `<path d="M10.8 22.6 C5.4 21.6 1.6 25.4 3.2 32.6 C5.8 30.2 8.6 30.6 11.8 30.4 Z" fill="${st.beak}"/>
                    <path d="M29 38 C31 34 32 30 31 25 C30 17 24.6 13.6 19.6 14 C12.6 14.4 9.2 19 9.6 24.6 C10 30.6 13.6 34 18 34.6 Z" fill="${st.headTone}"/>`,
                  over: `<path d="M5 28.6 Q8.6 26.6 13.4 28.4" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/><ellipse cx="8" cy="24.8" rx=".9" ry=".7" fill="${L}"/>${st.faceSide}`,
                  eyes: { open: st.eye(17, 22.6, 1), shut: shut([[17, 23]]) } },
                { id: 'ruff', parent: 'head', behind: true, pivot: [27, 36], svg: `<path d="${fluffPath(26, 35, 8.4, 7.6, 8, -90)}" fill="${st.headTone}"/>` },
                { id: 'crest', parent: 'head', behind: true, pivot: [24, 16], svg: `<path d="M20 16 C21 9 25 5 30 3.4 C29 7 29.4 10 28 13 C31 11.6 33.6 12 35.4 13 C33 15.4 32 19 29 20.6 Z" fill="${st.crest}"/>` },
            ],
            front: [
                { id: 'head', pivot: [32, 36], svg: `<path d="M21 24.6 C21 17 26 13.6 32 13.6 C38 13.6 43 17 43 24.6 C43 32 38 36.4 32 36.4 C26 36.4 21 32 21 24.6 Z" fill="${st.headTone}"/>
                    <path d="M27.4 27 Q32 23.4 36.6 27 Q36.4 32.6 32 37 Q27.6 32.6 27.4 27 Z" fill="${st.beak}"/>`,
                  over: `<ellipse cx="30.2" cy="27.6" rx=".7" ry=".8" fill="${L}"/><ellipse cx="33.8" cy="27.6" rx=".7" ry=".8" fill="${L}"/>${st.faceFront}`,
                  eyes: { open: st.eye(26, 22.6, -1) + st.eye(38, 22.6, 1), shut: shut([[26, 23], [38, 23]]) } },
                { id: 'ruff', parent: 'head', behind: true, pivot: [32, 37], svg: `<path d="${fluffPath(32, 36.4, 9.6, 6.4, 9, -90)}" fill="${st.headTone}"/>` },
                { id: 'crest', parent: 'head', behind: true, pivot: [32, 16], svg: `<path d="M23 19 C20 13 19.6 8 20.6 4 C24 7 28 10 30 14 Z M41 19 C44 13 44.4 8 43.4 4 C40 7 36 10 34 14 Z" fill="${st.crest}"/>` },
            ],
            back: [
                { id: 'head', pivot: [32, 36], svg: `<path d="M21 24.6 C21 17 26 13.6 32 13.6 C38 13.6 43 17 43 24.6 C43 30 42 34 43 38 H21 C22 34 21 30 21 24.6 Z" fill="${st.headTone}"/>`, over: st.headBack },
                { id: 'crest', parent: 'head', behind: true, pivot: [32, 16], svg: `<path d="M23 19 C20 13 19.6 8 20.6 4 C24 7 28 10 30 14 Z M41 19 C44 13 44.4 8 43.4 4 C40 7 36 10 34 14 Z" fill="${st.crest}"/>` },
            ],
        },
    });
}

// long wings and tail: draw the side view a touch smaller so it matches the others
const sizeGriffin = (views) => { views.side.scale = 0.95; return views; };

/* ---------- CUTE griffin ---------- */
const GFC = '#2b2140';
RIGS.griffin = { name: 'Griffin', color: '#b86b3a', special: 'Swoop', feet: [34, 59], parts: [], poses: GRIFFIN_SIDE };
RIGS.griffin.views = sizeGriffin(makeGriffin({
    line: GFC, real: false, shin: 2.4, coat: 'url(#v-e8b86a)', far: 'url(#v-c8945e)', headTone: 'url(#v-ffffff)', beak: 'url(#v-ffc83d)', talon: 'url(#v-ffb84d)',
    feather: 'url(#v-c8945e)', covert: 'url(#v-9c5a2e)', wingFar: 'url(#v-9a5d2e)', crest: 'url(#v-9c5a2e)', tuft: 'url(#v-9c5a2e)', featherLine: '', thin: 1.5,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${GFC}"/><circle cx="${x - 0.9}" cy="${y - 0.9}" r="1" fill="#fff"/>`,
    faceSide: `<circle cx="20.6" cy="28" r="2.2" fill="#ff9fb0" opacity=".6"/>`,
    faceFront: `<circle cx="24.4" cy="28" r="2.1" fill="#ff9fb0" opacity=".6"/><circle cx="39.6" cy="28" r="2.1" fill="#ff9fb0" opacity=".6"/>`,
    headBack: '', bodySide: '', bodyFront: '', bodyBack: '', talonMarks: () => '',
}));

/* ---------- REALISTIC griffin ---------- */
const GFR = '#3a2416';
const GF_FUR = (d) => `<path d="${d}" stroke="#7a4c22" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".8"/>`;
const GF_PLUME = (d) => `<path d="${d}" stroke="#b09a78" stroke-width=".8" fill="none" stroke-linecap="round"/>`;
RIGS['griffin-real'] = { name: 'Griffin', style: 'Realistic', color: '#875628', special: 'Swoop', outline: GFR, stroke: 1.6, feet: [34, 59], parts: [], poses: GRIFFIN_SIDE };
RIGS['griffin-real'].views = sizeGriffin(makeGriffin({
    line: GFR, real: true, shin: 1.8, coat: 'url(#r-griffin)', far: 'url(#r-griffar)', headTone: 'url(#r-grifhead)', beak: 'url(#r-beak)', talon: 'url(#r-beak)',
    feather: 'url(#r-grifwing)', covert: 'url(#r-grifcovert)', wingFar: '#6e4524', crest: 'url(#r-grifcovert)', tuft: '#5a3518', featherLine: '#3e2412', thin: 1,
    // a hooded brow over a gold eye gives it the serious eagle look
    eye: (x, y, d) => `<circle cx="${x}" cy="${y}" r="2.3" fill="url(#r-iris-gold)" stroke="${GFR}" stroke-width=".9"/><circle cx="${x}" cy="${y}" r="1.1" fill="#1a1008"/><circle cx="${x - 0.7}" cy="${y - 0.8}" r=".6" fill="#fff"/>
        <path d="M${x - 3.2 * d} ${y - 1.2} L${x + 2.8 * d} ${y - 3}" stroke="${GFR}" stroke-width="1.3" stroke-linecap="round"/>`,
    faceSide: GF_PLUME('M21 28 q1.4 1.6 1 3.4 M25 24 q1.6 2 1 4.4 M24.6 30 q1.2 1.6 .6 3.6 M22 18 q2.4 .8 3.4 3'),
    faceFront: GF_PLUME('M24 29 q.6 2 2.4 3 M40 29 q-.6 2 -2.4 3 M30 17 q2 -1.2 4 0 M28 19.4 q1 -1 2 -1 M36 19.4 q-1 -1 -2 -1'),
    headBack: GF_PLUME('M27 20 q1.6 2 3.2 0 M33.8 20 q1.6 2 3.2 0 M30.4 24 q1.6 2 3.2 0 M25 26 q1.6 2 3.2 0 M35.8 26 q1.6 2 3.2 0 M30.4 30 q1.6 2 3.2 0'),
    bodySide: GF_FUR('M40 37 l2.6 1 M44 38 l2.4 1.4 M36 47 l2.4 .8 M32 48 l2.4 .6 M41 46 l2 1'),
    bodyFront: GF_FUR('M30 46 l.8 2 M34 46 l-.8 2 M32 48.6 v2'),
    bodyBack: GF_FUR('M26 44 l-.8 2 M38 44 l.8 2 M32 42 v2.4'),
    talonMarks: (x, lean) => `<path d="M${x - 1.2} 54 h2.4 M${x - 1.2} 55.6 h2.4" stroke="#8f5a14" stroke-width=".6"/>
        <path d="M${x + lean - 4.2} 58.4 l-1 1 M${x + lean - 1.6} 58.8 l-.6 1.2 M${x + lean + 1.4} 58.8 l-.2 1.2" stroke="#2a1a10" stroke-width="1" stroke-linecap="round"/>`,
}));
