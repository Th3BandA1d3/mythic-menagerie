/* =====================================================================
   MOONMOTH  (cute + realistic, 4 directions)
   A giant fluffy moth that only comes out at night. Its wings carry
   little moons, and it glows. It toddles on tiny feet when it walks and
   flutters when it runs, bobbing up and down like a real moth.
   Special move: Glow Dust (called "Glow"), it closes its wings, then
   snaps them open and a shower of moonlight drifts down.
   ===================================================================== */

// glowing dust floating down; t = how far it has fallen (0 to 1)
FX.moondust = (t = 0) => [[-4, 6, 1.6], [6, 18, 1.1], [14, 2, 1.3], [24, 12, 1], [42, 10, 1.1], [51, 3, 1.5], [60, 16, 1.2], [68, 7, 1.5], [33, -3, 1.2]]
    .map(([x, y, r], i) => { const X = x + (i % 2 ? 2 : -2) * t, Y = (y + t * (24 + (i % 3) * 5)).toFixed(1);
        return `<circle cx="${X}" cy="${Y}" r="${r * 2.1}" fill="#fff3b0" opacity=".35"/><circle cx="${X}" cy="${Y}" r="${r}" fill="#fffbe0" stroke="#c9a94a" stroke-width=".5"/>`; }).join('');
// a soft ring of moonlight
FX.moonglow = (x, y, r = 24, o = 0.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff3b0" opacity="${o * 0.5}"/><circle cx="${x}" cy="${y}" r="${r * 0.7}" fill="#fffbe0" opacity="${o * 0.6}"/>`;
FX.moonglow.behind = true;      // drawn behind the moth, so it shines around it

RIG_DEFS += `
  <radialGradient id="r-mothwing" cx=".75" cy=".7" r=".95"><stop offset="0" stop-color="#e4dcf8"/><stop offset=".55" stop-color="#a493d8"/><stop offset="1" stop-color="#5e4e9a"/></radialGradient>
  <radialGradient id="r-mothlow" cx=".7" cy=".2" r="1"><stop offset="0" stop-color="#eef0fb"/><stop offset=".6" stop-color="#b9b6e4"/><stop offset="1" stop-color="#7470b4"/></radialGradient>
  <linearGradient id="r-mothfur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#efe8f2"/><stop offset="1" stop-color="#c0b2d0"/></linearGradient>
  <radialGradient id="r-moon" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffbe0"/><stop offset="1" stop-color="#f0c85a"/></radialGradient>`;

const MOTH_FACE_WINGS = (r, sx) => ({ wingL: { r, sx }, wingR: { r: -r, sx }, lowL: { r: r * 0.6, sx }, lowR: { r: -r * 0.6, sx } });
const MOTH_SIDE_WINGS = (r) => ({ wing: { r }, wingFar: { r: r * 0.7 }, low: { r: r * 0.6 }, lowFar: { r: r * 0.4 } });
const MOTH_HANG = { legL: { dy: -1.4 }, legR: { dy: -1.4 } };
const MOTH_MOVES = (W, side) => ({
    Idle: [
        { parts: W(0, 1) },
        { body: { sy: 1.015 }, parts: { ...W(3, 0.97), feelers: { r: -2 }, head: { dy: -0.4 } } },
        { body: { sy: 1.015 }, parts: { ...W(5, 0.94), feelers: { r: -3 }, head: { dy: -0.4 } }, blink: true },
        { parts: { ...W(2, 0.98), feelers: { r: 4 }, head: { r: 3 } } },
    ],
    Walk: [
        { body: { r: side ? -2 : -4 }, parts: { ...W(3, 0.97), legL: side ? { dx: -3, dy: -1 } : { dy: -2.4 }, legR: side ? { dx: 2.4 } : {}, feelers: { r: 3 } } },
        { body: { dy: -1.4 }, parts: W(6, 0.93) },
        { body: { r: side ? 2 : 4 }, parts: { ...W(3, 0.97), legR: side ? { dx: -3, dy: -1 } : { dy: -2.4 }, legL: side ? { dx: 2.4 } : {}, feelers: { r: -3 } } },
        { body: { dy: -1.4 }, parts: W(0, 1) },
    ],
    // a real moth's flight: big quick flaps, and the body bobs opposite to the wings
    Run: [
        { body: { dy: -9, r: side ? -6 : 0 },  parts: { ...MOTH_HANG, ...W(side ? -8 : 18, side ? 1 : 0.8), feelers: { r: side ? 14 : 0 } } },
        { body: { dy: -11, r: side ? -6 : 2 }, parts: { ...MOTH_HANG, ...W(side ? 22 : -4, 1.04), feelers: { r: side ? 18 : 0 } } },
        { body: { dy: -15, r: side ? -6 : 0 }, parts: { ...MOTH_HANG, ...W(side ? 58 : -26, side ? 1 : 0.92), feelers: { r: side ? 14 : 0 } }, fx: [['sparkle', side ? 62 : 32, 58, '#fff3b0', 0.6]] },
        { body: { dy: -11, r: side ? -6 : -2 }, parts: { ...MOTH_HANG, ...W(side ? 24 : -4, 1.02), feelers: { r: side ? 10 : 0 } } },
    ],
    Glow: [
        { body: { sy: 0.95 }, parts: { ...W(side ? -14 : 20, side ? 1 : 0.5), head: { dy: 1.4 }, feelers: { r: -6 } }, blink: true },
        { body: { dy: -4, sy: 1.03 }, parts: { ...W(side ? 14 : -6, 1.08), feelers: { r: 4 } }, fx: [['moonglow', 32, 34, 26, 0.7], ['moondust', 0]] },
        { body: { dy: -5, sy: 1.02 }, parts: { ...W(side ? 20 : -10, 1.12), feelers: { r: 6 } }, blink: true, fx: [['moonglow', 32, 34, 38, 0.6], ['moondust', 0.5]] },
        { body: { dy: -1 }, parts: { ...W(4, 1), feelers: { r: 0 } }, fx: [['moonglow', 32, 34, 44, 0.25], ['moondust', 1.1]] },
    ],
});
const MOTH_FACING = MOTH_MOVES(MOTH_FACE_WINGS, false), MOTH_SIDE = MOTH_MOVES(MOTH_SIDE_WINGS, true);

function makeMoonmoth(st) {
    const L = st.line;
    const flip = (svg) => `<g transform="translate(64 0) scale(-1 1)">${svg}</g>`;
    const shut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 3} ${y} Q${x} ${y + 2.6} ${x + 3} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
    const moon = (x, y, r, rot = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${st.ring}" stroke-width="${st.ringW}"/><path transform="translate(${x} ${y}) rotate(${rot}) scale(${r / 4})" d="M.8 -2.9 A3 3 0 1 0 2.9 .8 A2.6 2.6 0 0 1 .8 -2.9 Z" fill="${st.moon}" stroke="none"/>`;
    // upper wing and tailed lower wing, seen flat (front and back views), drawn for the left side
    const up = `<path d="M27 38 C23 24 10 12 -1 13.6 C-4.6 18 -1 24 1 27 C1.6 35 12 41.6 27 41 Z" fill="${st.wing}"/>` + st.veinUp + moon(8.6, 24, st.moonR, -20);
    const low = `<path d="M27 40 C16 39.6 6.6 43 6.4 50 C7.6 54.6 12.6 55 15 53 C14.4 57 11.6 59.6 9.4 61.4 C14 62.6 19.6 59 21.6 54 C24.6 51 27 46 28 42 Z" fill="${st.low}"/>` + st.veinLow + moon(15, 47.6, st.moonR * 0.6, -20);
    const wingSide = (c, extra) => `<path d="M34 39 C28 24 36 6 50 1 C57 3 56 10 54.6 14 C59 22 52 36 37 41 Z" fill="${c}"/>${extra ? st.veinSide + moon(46, 15.6, st.moonR, 30) : ''}`;
    const lowSide = (c, extra) => `<path d="M34 41 C44 34.6 57 37 59.6 43.6 C60 48.6 55.6 50.6 52.6 49.6 C55 53.6 58.6 55.6 61 56.4 C57 59.4 50.6 57.6 47 53 C42 52 36.6 47 34 41 Z" fill="${c}"/>${extra ? st.veinLowSide + moon(50.6, 43.4, st.moonR * 0.6, 30) : ''}`;
    // feathery antennae: each one is a curved plume, like a little feather, with fine barbs
    const feeler = (x, y) => `<path d="M${x} ${y} C${x - 3.6} ${y - 1} ${x - 9.4} ${y - 4} ${x - 11.6} ${y - 13} C${x - 5} ${y - 14.6} ${x + 0.4} ${y - 8} ${x} ${y} Z" fill="${st.feelCol}"/>
        <path d="M${x} ${y} C${x - 1.6} ${y - 5} ${x - 5} ${y - 9.6} ${x - 9.4} ${y - 11.6} M${x - 2} ${y - 4.6} l-3.4 .8 M${x - 4.2} ${y - 7.8} l-3.8 .4 M${x - 2} ${y - 4.6} l.6 -3 M${x - 4.2} ${y - 7.8} l0 -3.2" stroke="${st.feelRib}" stroke-width="${st.feelW}" fill="none" stroke-linecap="round"/>`;
    const foot = (id, x) => ({ id, pivot: [x, 54], svg: `<ellipse cx="${x}" cy="57.6" rx="3.8" ry="2.5" fill="${st.foot}"/>` });
    const belly = (d) => `<path d="${d}" stroke="${st.bandCol}" stroke-width="${st.bandW}" fill="none" stroke-linecap="round"/>`;
    const wingParts = [
        { id: 'lowL', pivot: [28, 42], svg: low }, { id: 'lowR', pivot: [36, 42], svg: flip(low) },
        { id: 'wingL', pivot: [28, 39], svg: up }, { id: 'wingR', pivot: [36, 39], svg: flip(up) },
    ];
    return {
        front: {
            feet: [32, 59], poses: MOTH_FACING,
            parts: [
                ...wingParts, foot('legL', 28), foot('legR', 36),
                { id: 'body', pivot: [32, 55], svg: `<path d="M23.6 46 C23.6 38 27 36 32 36 C37 36 40.4 38 40.4 46 C40.4 53 37 56.6 32 56.6 C27 56.6 23.6 53 23.6 46 Z" fill="${st.fur}"/>`, over: belly('M26.4 47.6 Q32 50 37.6 47.6 M27.6 52 Q32 54 36.4 52') },
                { id: 'armL', pivot: [27, 42], svg: `<ellipse cx="27.6" cy="44.4" rx="2" ry="2.8" transform="rotate(-24 27.6 44.4)" fill="${st.foot}"/>` }, { id: 'armR', pivot: [37, 42], svg: `<ellipse cx="36.4" cy="44.4" rx="2" ry="2.8" transform="rotate(24 36.4 44.4)" fill="${st.foot}"/>` },
                { id: 'head', pivot: [32, 36], svg: `<path d="${fluffPath(32, 37, 9.4, 4.6, 9, -90)}" fill="${st.ruff}"/><path d="${fluffPath(32, 26, 10.8, 9.8, 11, -90)}" fill="${st.fur}"/>`,
                  over: `<path d="M30.4 31 Q32 32.6 33.6 31" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/>${st.faceFront}`,
                  eyes: { open: st.eye(26.6, 26) + st.eye(37.4, 26), shut: shut([[26.6, 26], [37.4, 26]]) } },
                { id: 'feelers', parent: 'head', behind: true, pivot: [32, 18], svg: feeler(29, 17.6) + flip(feeler(29, 17.6)) },
            ],
        },
        side: {
            feet: [32, 59], poses: MOTH_SIDE,
            parts: [
                { id: 'lowFar', pivot: [35, 42], svg: `<g transform="translate(-3 -1)">${lowSide(st.far, false)}</g>` },
                { id: 'wingFar', pivot: [34, 40], svg: `<g transform="translate(-6 1)">${wingSide(st.far, false)}</g>` },
                foot('legR', 35),
                { id: 'body', pivot: [32, 55], svg: `<path d="M22 44 C22 37 28 35 33 37 C40 39.6 46 47 46.6 53 C42 57.6 34 57.6 28 56 C23.6 54 22 49.6 22 44 Z" fill="${st.fur}"/>`, over: belly('M35 41.4 C33.6 46 33.6 51 35 55 M40 45.6 C39 49 39 52.6 40 55.4') },
                foot('legL', 28.4),
                { id: 'low', pivot: [35, 42], svg: lowSide(st.low, true) },
                { id: 'wing', pivot: [35, 40], svg: wingSide(st.wing, true) },
                { id: 'head', pivot: [26, 36], svg: `<path d="${fluffPath(27.4, 36.6, 8.4, 6, 9, -90)}" fill="${st.ruff}"/><path d="${fluffPath(21.6, 26, 10.4, 9.8, 11, -90)}" fill="${st.fur}"/>`,
                  over: `<path d="M12.4 30 Q13.6 32 15.8 31.4" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/>${st.faceSide}`,
                  eyes: { open: st.eye(17.2, 25.6), shut: shut([[17.2, 25.6]]) } },
                { id: 'feelers', parent: 'head', behind: true, pivot: [20, 18], svg: feeler(19, 17.6) + `<g transform="translate(44 0) scale(-1 1)">${feeler(20, 17)}</g>` },
            ],
        },
        back: {
            feet: [32, 59], poses: MOTH_FACING,
            parts: [
                foot('legL', 28), foot('legR', 36),
                { id: 'head', pivot: [32, 36], svg: `<path d="${fluffPath(32, 26, 10.8, 9.8, 11, -90)}" fill="${st.fur}"/><path d="${fluffPath(32, 36.4, 9.4, 4.6, 9, -90)}" fill="${st.ruff}"/>`, over: st.headBack },
                { id: 'feelers', parent: 'head', behind: true, pivot: [32, 18], svg: feeler(29, 17.6) + flip(feeler(29, 17.6)) },
                ...wingParts,
                { id: 'body', pivot: [32, 55], svg: `<path d="M26 44 C26 39 28.6 37.6 32 37.6 C35.4 37.6 38 39 38 44 C38 52 35 57 32 57 C29 57 26 52 26 44 Z" fill="${st.fur}"/>`, over: belly('M28 43.6 Q32 45.6 36 43.6 M28.4 48 Q32 50 35.6 48 M29.6 52 Q32 53.4 34.4 52') },
            ],
        },
    };
}

/* ---------- CUTE moonmoth ---------- */
const MOTC = '#2b2140';
RIGS.moonmoth = { name: 'Moonmoth', color: '#7b5cd6', special: 'Glow', feet: [32, 59], parts: [], poses: MOTH_SIDE };
// big wings: draw the whole moth a little smaller so it fits the set
const sizeMoth = (views) => { views.front.scale = views.back.scale = 0.89; views.side.scale = 0.98; return views; };
RIGS.moonmoth.views = sizeMoth(makeMoonmoth({
    line: MOTC, real: false, wing: 'url(#v-b49bff)', low: 'url(#v-bfe6ff)', far: 'url(#v-8a7fb0)', fur: 'url(#v-ffffff)', ruff: 'url(#v-ffe7a3)', foot: 'url(#v-8a76b0)',
    moon: '#ffe066', ring: '#5b4a9a', ringW: 1.6, moonR: 4.8, bandCol: '#d8c8f0', bandW: 2, feelCol: 'url(#v-ffe7a3)', feelRib: '#c9a05a', feelW: 1.2, thin: 1.4,
    veinUp: '', veinLow: '', veinSide: '', veinLowSide: '',
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="3.3" fill="${MOTC}"/><circle cx="${x - 1.1}" cy="${y - 1.2}" r="1.2" fill="#fff"/><circle cx="${x + 1.1}" cy="${y + 1.1}" r=".6" fill="#b49bff"/>`,
    faceFront: `<circle cx="24.8" cy="31" r="2" fill="#ff9fb0" opacity=".6"/><circle cx="39.2" cy="31" r="2" fill="#ff9fb0" opacity=".6"/>`,
    faceSide: `<circle cx="20.6" cy="31" r="2" fill="#ff9fb0" opacity=".6"/>`, headBack: '',
}));

/* ---------- REALISTIC moonmoth ---------- */
const MOTR = '#3a2238';
const MOTH_VEIN = (d) => `<path d="${d}" stroke="#4e3e8a" stroke-width=".7" fill="none" opacity=".65"/>`;
const MOTH_FUZZ = (d) => `<path d="${d}" stroke="#a898ba" stroke-width=".7" fill="none" stroke-linecap="round"/>`;
RIGS['moonmoth-real'] = { name: 'Moonmoth', style: 'Realistic', color: '#5e4e9a', special: 'Glow', outline: MOTR, stroke: 1.6, feet: [32, 59], parts: [], poses: MOTH_SIDE };
RIGS['moonmoth-real'].views = sizeMoth(makeMoonmoth({
    line: MOTR, real: true, wing: 'url(#r-mothwing)', low: 'url(#r-mothlow)', far: '#8478b0', fur: 'url(#r-mothfur)', ruff: '#e8d6b0', foot: '#6a5480',
    moon: 'url(#r-moon)', ring: '#4a3a80', ringW: 0.9, moonR: 4.2, bandCol: '#b4a2c8', bandW: 1.2, feelCol: '#e8d6b0', feelRib: '#8a6c48', feelW: .7, thin: 0.9,
    veinUp: MOTH_VEIN('M26 38 C20 30 10 20 1 15 M26 39 C18 34 8 29 1 26 M26 40 C18 39 9 36 3.6 32 M24 34 C22 27 15 18 8 14.4') + `<path d="M-1.6 16 C-1 21 2 25 2.6 29" stroke="#f4e8c0" stroke-width="1" fill="none" opacity=".7"/>`,
    veinLow: MOTH_VEIN('M26.6 42 C20 43 12 46 8 50.6 M26.6 43 C22 47 17 53 13 60'),
    veinSide: MOTH_VEIN('M36 38 C36 26 42 12 50.6 3.6 M37 38.6 C42 30 50 20 54 13.6 M38 39.4 C46 34 53 28 55 21') + `<path d="M53.4 5 C54.6 8 53 11 52.6 14" stroke="#f4e8c0" stroke-width="1" fill="none" opacity=".7"/>`,
    veinLowSide: MOTH_VEIN('M36 41.6 C44 39 54 40 58 44.6 M37 42.6 C44 45 52 51 58 56'),
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="3" fill="#1c1230" stroke="${MOTR}" stroke-width=".7"/><circle cx="${x}" cy="${y}" r="2" fill="#4a3a80" opacity=".6"/><circle cx="${x - 1}" cy="${y - 1.1}" r=".9" fill="#fff"/><circle cx="${x + 1.1}" cy="${y + 1}" r=".5" fill="#c8b8f8"/>`,
    faceFront: MOTH_FUZZ('M30 19.6 l.4 2 M34 19.6 l-.4 2 M32 18.8 v2.2 M27 33 l1.4 1 M37 33 l-1.4 1'),
    faceSide: MOTH_FUZZ('M24 20 l1 2 M27 23 l1.8 1.4 M27.4 27.6 l1.8 .8 M24 31.6 l1.4 1.2'),
    headBack: MOTH_FUZZ('M28 21 l.6 2.4 M32 20 v2.6 M36 21 l-.6 2.4 M30 26 l.4 2.2 M34 26 l-.4 2.2'),
}));
