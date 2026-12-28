/* =====================================================================
   BARGHEST  (cute + realistic, 4 directions)
   The great black dog of northern English legend: shaggy fur, glowing
   ember eyes... and a wagging tail, because this one is scary but loyal.
   It uses the shared big-cat body (shared-bodies.js) with shaggy fur on
   top, and runs with the same stretch-and-gather gallop real dogs use.
   Special move: Howl, it lifts its nose and howls at a rising moon.
   Loads after snowlion.js (sound waves).
   ===================================================================== */

// a full moon with a soft glow
FX.fullmoon = (x, y, r = 9, o = 1) => `<g opacity="${o}"><circle cx="${x}" cy="${y}" r="${r * 1.5}" fill="#fff3b0" opacity=".35"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fff6cc" stroke="#c9a94a" stroke-width="1.2"/>
    <g fill="#ecd68a"><circle cx="${x - r * 0.3}" cy="${y - r * 0.25}" r="${r * 0.22}"/><circle cx="${x + r * 0.38}" cy="${y + r * 0.1}" r="${r * 0.16}"/><circle cx="${x - r * 0.1}" cy="${y + r * 0.45}" r="${r * 0.18}"/></g></g>`;
FX.fullmoon.behind = true;

RIG_DEFS += `
  <radialGradient id="v-bargcoat" cx=".5" cy=".28" r=".9" fx=".45" fy=".18"><stop offset="0" stop-color="#9898b4"/><stop offset=".5" stop-color="#54546f"/><stop offset="1" stop-color="#3c3a58"/></radialGradient>
  <radialGradient id="v-bargfar" cx=".5" cy=".28" r=".9" fx=".45" fy=".18"><stop offset="0" stop-color="#66667f"/><stop offset=".5" stop-color="#3e3d56"/><stop offset="1" stop-color="#302e48"/></radialGradient>
  <radialGradient id="v-bargruff" cx=".5" cy=".28" r=".9" fx=".45" fy=".18"><stop offset="0" stop-color="#b8b8d0"/><stop offset=".5" stop-color="#7c7c9c"/><stop offset="1" stop-color="#5c5a7c"/></radialGradient>
  <linearGradient id="r-bargcoat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#76707c"/><stop offset=".5" stop-color="#423c48"/><stop offset="1" stop-color="#221c26"/></linearGradient>
  <linearGradient id="r-bargfar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a343e"/><stop offset="1" stop-color="#19141c"/></linearGradient>
  <linearGradient id="r-bargruff" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#96909c"/><stop offset="1" stop-color="#4a434e"/></linearGradient>
  <radialGradient id="r-bargeye" cx=".45" cy=".45" r=".6"><stop offset="0" stop-color="#fff2b0"/><stop offset=".5" stop-color="#ff9a3a"/><stop offset="1" stop-color="#d8381c"/></radialGradient>`;

const BARG_WAG = [{ tail: { r: -8 } }, { tail: { r: 10 } }, { tail: { r: -6 } }, { tail: { r: 12 } }];
const BARG_IDLE = (base) => base.map((f, i) => ({ ...f, parts: { ...f.parts, ...BARG_WAG[i] } }));     // same idle as the cats, but the tail wags
const BARG_HOWL = (headUp, wave, moon) => [
    { body: { sy: 0.97 }, parts: { head: headUp(-0.2), mouth: { o: 0 }, tongue: { o: 0 }, tail: { r: 8 } }, blink: true, fx: [['fullmoon', ...moon, 5, 0.6]] },
    { body: { sy: 1.02 }, parts: { head: headUp(0.8), mouth: { sx: 0.8, sy: 0.8 }, tongue: { o: 0 }, tail: { r: 2 } }, blink: true, fx: [['fullmoon', ...moon, 8], ['roarwave', ...wave(0.65)]] },
    { body: { sy: 1.03 }, parts: { head: headUp(1), mouth: {}, tongue: { o: 0 }, tail: { r: 0 } }, blink: true, fx: [['fullmoon', ...moon, 9], ['roarwave', ...wave(0.95)]] },
    { parts: { head: headUp(0.1), mouth: { o: 0 }, tail: { r: 12 } }, fx: [['fullmoon', ...moon, 7, 0.6], ['heart', 10, 6, 0.7]] },
];
const BARG_MOVES = {
    side: { ...CAT_SIDE, Idle: BARG_IDLE(CAT_SIDE.Idle), Howl: BARG_HOWL(k => ({ r: 46 * k, dx: 1.5 * k, dy: -1 * k }), s => [5, 5, s, 48], [58, 0]) },
    front: { ...CAT_FACING, Idle: BARG_IDLE(CAT_FACING.Idle), Howl: BARG_HOWL(k => ({ dy: -3 * k, sy: 1 - 0.06 * k }), s => [32, 4, s, 90], [60, 0]) },
    back: { ...CAT_FACING, Idle: BARG_IDLE(CAT_FACING.Idle), Howl: BARG_HOWL(k => ({ dy: 2.4 * k }), s => [32, 4, s, 90], [60, 0]) },
};

function makeBarghest(st) {
    const L = st.line;
    const shut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2.6} ${y} Q${x} ${y + 2} ${x + 2.6} ${y}`).join(' ')}" stroke="${st.lidCol}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    const nose = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="2.7" ry="2" fill="${L}" stroke="none"/><ellipse cx="${x - 0.8}" cy="${y - 0.7}" rx=".9" ry=".5" fill="#fff" opacity=".7" stroke="none"/>`;
    const tuft = (d) => `<path d="${d}" fill="${st.coat}"/>`;
    // a bushy tail: pointed tufts sweeping up to a tip
    const bushy = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-3 2 C-6 -2 -6.6 -6 -5.4 -9 L-7.6 -10 C-6.4 -14 -4 -16 -2 -17 L-3 -19.6 C.6 -20.6 3.6 -22 5.6 -24.4 C6.6 -20 6.4 -17 5.4 -14.6 L7.6 -13.6 C7.4 -9.6 6 -7 4.6 -5 L6 -3.4 C5 -.6 3 1.6 1 3 Z" fill="${st.coat}"/></g>`;
    const ear = (x, y, r, flip) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${flip ? -1 : 1} 1)"><path d="M-4.6 3 C-4.6 -2 -3 -7.6 1.6 -11.6 L2 -8 L4 -8.4 C5.4 -4.6 5.4 -1 4.6 3 Z" fill="${st.coat}"/><path d="M-1.8 1.4 C-1.6 -2 -.6 -4.6 1.2 -6.4 C2.6 -4 2.8 -1 2.4 1.4 Z" fill="${st.earIn}" stroke="none"/></g>`;
    return makeCat({
        ...st, pawTone: st.coat, moves: BARG_MOVES,
        shag: {
            // spiky back and long belly fur
            side: tuft('M37 34 L40.6 30.4 L41.6 33.6 L46.4 31 L46.6 34.6 L51.4 34 L51 38.4 C47 35.6 41 34.4 37 34 Z') + tuft('M30 49.6 L31.4 54.4 L34.4 51.4 L36.6 55 L39 51.2 L41.4 54 L42.6 49.6 Z'),
            front: '', back: tuft('M27 36 L28.6 32 L31 34.6 L32.6 31.4 L34.4 34.6 L37 32 L37.4 36 Z'),
        },
        tail: {
            side: { id: 'tail', pivot: [51, 41], svg: bushy(52, 41, 6) },
            front: { id: 'tail', pivot: [43, 47], svg: bushy(44.6, 46, 30) },
            back: { id: 'tail', pivot: [33, 46], svg: bushy(35, 46, 34) },
        },
        head: {
            side: [
                { id: 'ruff', pivot: [27, 38], svg: `<path d="${shagPath(26.6, 37, 8, 7.4, 9, 4.2, 20, 0.2)}" fill="${st.ruff}"/>` },
                { id: 'head', pivot: [27, 34], svg: `<path d="${shagPath(23, 24, 9.4, 8.8, 9, 2.6, -10, 0.25)}" fill="${st.coat}"/>
                    <path d="M17.6 21 C12.6 22.6 6 24.6 3.6 27.4 C2.6 31 5 33.4 8.6 33.4 C13 33.6 18 33 21 30.6 Z" fill="${st.muzzle}"/>` + nose(5, 26.8),
                  over: `<path d="M7 30.8 C10.6 31.8 14 31 17 29" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/>${st.fang('M9.6 31.4 l1 2.2 1.2 -2.2 Z')}${st.faceSide}`,
                  eyes: { open: st.eye(19.6, 21.6), shut: shut([[19.6, 22]]) } },
                { id: 'earFar', parent: 'head', behind: true, pivot: [21, 16], svg: ear(20.6, 15.6, 2) },
                { id: 'ear', parent: 'head', pivot: [27, 16], svg: ear(27, 16.4, 18) },
                { id: 'tongue', parent: 'head', behind: true, pivot: [11, 32], svg: `<path d="M8.6 32 C8.6 36.6 9.4 38.4 11 38.4 C12.8 38.4 13.4 36 13.2 32 Z" fill="#ff8fa3"/>` },
                { id: 'mouth', parent: 'head', onlyIn: ['Howl'], behind: true, pivot: [14, 32], svg: `<path d="M5.6 31.6 C7 37 11.6 39.6 17.6 37 L20 31 Z" fill="#8e2f45"/><path d="M6.6 35 C8 39.4 13 41.4 19 38.4 L20.6 33 C16.4 37.4 11 38 6.6 35 Z" fill="${st.muzzle}"/>` },
            ],
            front: [
                { id: 'ruff', pivot: [32, 38], svg: `<path d="${shagPath(32, 37, 9.4, 7, 11, 4, 90 - 180 / 11 * 1.4, 0)}" fill="${st.ruff}"/>` },
                { id: 'head', pivot: [32, 36], svg: `<path d="${shagPath(32, 24.4, 10.4, 9.4, 11, 2.6, -90 - 180 / 11, 0)}" fill="${st.coat}"/>
                    <path d="M25.4 29.6 C25.4 26 28 23.8 32 23.8 C36 23.8 38.6 26 38.6 29.6 C38.6 33.4 35.6 35.4 32 35.4 C28.4 35.4 25.4 33.4 25.4 29.6 Z" fill="${st.muzzle}"/>` + nose(32, 27),
                  over: `<path d="M28 31 Q30.4 33 32 30.6 Q33.6 33 36 31" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/>${st.fang('M28.6 31.6 l.8 2.2 1.2 -1.8 Z M35.4 31.6 l-.8 2.2 -1.2 -1.8 Z')}${st.faceFront}`,
                  eyes: { open: st.eye(26, 21.4) + st.eye(38, 21.4), shut: shut([[26, 21.8], [38, 21.8]]) } },
                { id: 'earL', parent: 'head', behind: true, pivot: [24, 16], svg: ear(23.6, 16.6, -20, true) },
                { id: 'earR', parent: 'head', behind: true, pivot: [40, 16], svg: ear(40.4, 16.6, 20) },
                { id: 'tongue', parent: 'head', pivot: [32, 33], svg: `<path d="M30.2 32.6 C30 36.6 30.6 38 32 38 C33.4 38 34 36.6 33.8 32.6 Z" fill="#ff8fa3"/>` },
                { id: 'mouth', parent: 'head', onlyIn: ['Howl'], pivot: [32, 32], svg: `<ellipse cx="32" cy="32.6" rx="3.4" ry="4" fill="#8e2f45"/><path d="M30 34.6 Q32 33 34 34.6 Q33.4 36 32 36 Q30.6 36 30 34.6 Z" fill="#ff8fa3" stroke="none"/>` },
            ],
            back: [
                { id: 'head', pivot: [32, 36], svg: `<path d="${shagPath(32, 24.4, 10.4, 9.4, 11, 2.6, -90 - 180 / 11, 0)}" fill="${st.coat}"/><path d="${shagPath(32, 35, 9, 5, 9, 3.4, 90 - 28, 0)}" fill="${st.ruff}"/>`, over: st.headBack },
                { id: 'earL', parent: 'head', behind: true, pivot: [24, 16], svg: ear(23.6, 16.6, -20, true).replace(st.earIn, 'none') },
                { id: 'earR', parent: 'head', behind: true, pivot: [40, 16], svg: ear(40.4, 16.6, 20).replace(st.earIn, 'none') },
            ],
        },
    });
}
const sizeBarghest = (views) => { Object.values(views).forEach(v => { v.scale = 1.06; }); views.side.scale = 0.98; return views; };

/* ---------- CUTE barghest ---------- */
const BARC = '#2b2140';
RIGS.barghest = { name: 'Barghest', color: '#54546f', special: 'Howl', feet: [34, 59], parts: [], poses: BARG_MOVES.side };
RIGS.barghest.views = sizeBarghest(makeBarghest({
    line: BARC, real: false, coat: 'url(#v-bargcoat)', far: 'url(#v-bargfar)', ruff: 'url(#v-bargruff)', muzzle: 'url(#v-bargruff)', earIn: '#c98aa0', lidCol: '#ffb84d', thin: 1.4,
    // glowing eyes: a soft halo, then ember orange with a dark dot
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="4.4" fill="#ff8a3d" opacity=".35"/><circle cx="${x}" cy="${y}" r="2.9" fill="#ffb03d" stroke="#e0503a" stroke-width=".9"/><circle cx="${x}" cy="${y}" r="1.3" fill="${BARC}"/><circle cx="${x - 0.8}" cy="${y - 0.9}" r=".7" fill="#fff"/>`,
    fang: (d) => `<path d="${d}" fill="#fff"/>`,
    faceSide: `<circle cx="22" cy="27.4" r="1.9" fill="#ff9fb0" opacity=".45"/>`,
    faceFront: `<circle cx="23.6" cy="27" r="1.9" fill="#ff9fb0" opacity=".45"/><circle cx="40.4" cy="27" r="1.9" fill="#ff9fb0" opacity=".45"/>`, headBack: '',
}));

/* ---------- REALISTIC barghest ---------- */
const BARR = '#2a1712';
const BARG_FUR = (d) => `<path d="${d}" stroke="#a8a0ae" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".7"/>`;
RIGS['barghest-real'] = { name: 'Barghest', style: 'Realistic', color: '#423c48', special: 'Howl', outline: BARR, stroke: 1.6, feet: [34, 59], parts: [], poses: BARG_MOVES.side };
RIGS['barghest-real'].views = sizeBarghest(makeBarghest({
    line: BARR, real: true, coat: 'url(#r-bargcoat)', far: 'url(#r-bargfar)', ruff: 'url(#r-bargruff)', muzzle: 'url(#r-bargruff)', earIn: '#7a5060', lidCol: '#d88a4a', thin: 0.9,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="4.6" fill="#ff7a2a" opacity=".3"/><ellipse cx="${x}" cy="${y}" rx="2.6" ry="2.2" fill="url(#r-bargeye)" stroke="${BARR}" stroke-width=".9"/><circle cx="${x}" cy="${y}" r=".9" fill="#2a0c06"/><circle cx="${x - 0.8}" cy="${y - 0.7}" r=".5" fill="#fff"/>`,
    fang: (d) => `<path d="${d}" fill="#f8f0e0" stroke="${BARR}" stroke-width=".4"/>`,
    faceSide: BARG_FUR('M24 17.6 l1.8 1.2 M27.4 21 l2 1 M26 26 l2 1.4 M23 29.4 l1.8 1.4 M11 25.4 l2 -.8') + `<g fill="#221c26"><circle cx="9.4" cy="29" r=".4"/><circle cx="11.4" cy="28.4" r=".4"/></g>`,
    faceFront: BARG_FUR('M30 16.6 l.6 2.2 M34 16.6 l-.6 2.2 M32 15.6 v2.6 M23 26.6 l-1 1.8 M41 26.6 l1 1.8'),
    headBack: BARG_FUR('M28 19 l.4 2.4 M32 17.6 v2.6 M36 19 l-.4 2.4 M29.6 24.6 l.4 2.4 M34.4 24.6 l-.4 2.4 M26 35 l-.4 2.4 M32 36 v2.6 M38 35 l.4 2.4'),
    over: { side: BARG_FUR('M36 38 l2.6 1.4 M41 38 l2.6 1.4 M38 43 l2.4 1.4 M34 46 l2.2 1.2 M44.6 36.4 l2.4 1.2'), front: BARG_FUR('M29.4 48 l.6 2.4 M32 49.6 v2.4 M34.6 48 l-.6 2.4'), back: BARG_FUR('M25 41 l-.8 2.4 M39 41 l.8 2.4 M28 46 l-.4 2.4 M36 48 l.4 2.4') },
}));
