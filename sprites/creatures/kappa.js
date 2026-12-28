/* =====================================================================
   KAPPA  (cute + realistic, 4 directions)
   A small river creature from Japanese folklore: green skin, a turtle
   shell, a beak, and a dish of water on its head that holds its magic. In
   the stories a kappa is so polite that it always bows back, even when
   that spills the water. So its special move is Bow: a deep bow, the
   water pours out, oops! ... and it stands up smiling.
   Both styles come from one builder (makeKappa) with different paint.
   Loads after kelpie.js (water drips).
   ===================================================================== */

// the dish emptying in one little stream, falling from (x, y) to the ground
FX.pour = (x, y) => `<path d="M${x - 2.4} ${y} C${x - 5} ${y + 5} ${x - 4} ${56} ${x - 5.4} 60 H${x + 1.4} C${x} 54 ${x + 2.6} ${y + 6} ${x + 2.6} ${y} Z" fill="#bfe8ff" fill-opacity=".9" stroke="#3d7be0" stroke-width="1"/>
    <path d="M${x - 0.6} ${y + 2} C${x - 2} ${y + 8} ${x - 1.4} 53 ${x - 2.2} 58" stroke="#fff" stroke-width="1" fill="none" stroke-linecap="round"/><ellipse cx="${x - 2}" cy="60.6" rx="9" ry="2.2" fill="#7fd0ff" fill-opacity=".7" stroke="#3d7be0" stroke-width="1"/>`;

RIG_DEFS += `
  <linearGradient id="r-kappaskin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b4d878"/><stop offset=".55" stop-color="#7aa844"/><stop offset="1" stop-color="#46702c"/></linearGradient>
  <linearGradient id="r-kappafar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a943c"/><stop offset="1" stop-color="#345420"/></linearGradient>
  <radialGradient id="r-kappashell" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#8a9a58"/><stop offset=".55" stop-color="#566a38"/><stop offset="1" stop-color="#2c3a20"/></radialGradient>
  <linearGradient id="r-kapparim" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0c890"/><stop offset="1" stop-color="#9c7c48"/></linearGradient>
  <linearGradient id="r-kappabelly" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4e6b4"/><stop offset="1" stop-color="#c4a468"/></linearGradient>
  <linearGradient id="r-kappahair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a5a4c"/><stop offset="1" stop-color="#22261c"/></linearGradient>
  <radialGradient id="r-kappawater" cx=".4" cy=".4" r=".7"><stop offset="0" stop-color="#e4f8ff"/><stop offset="1" stop-color="#5aaedc"/></radialGradient>`;

const KAPPA_IDLE = [
    { parts: {} },
    { body: { sy: 1.015 }, parts: { head: { dy: -0.5 }, armL: { r: 4 }, armR: { r: -4 } } },
    { body: { sy: 1.015 }, parts: { head: { dy: -0.5 }, armL: { r: 4 }, armR: { r: -4 } }, blink: true },
    { parts: { head: { r: 4 }, water: { r: -4 } } },          // tips its head; the water stays level
];
const KAPPA_FACING = {
    Idle: KAPPA_IDLE,
    // a careful waddle, so nothing spills
    Walk: [
        { body: { r: -4 }, parts: { footL: { dy: -3 }, armL: { r: 12 }, armR: { r: 6 }, water: { r: 4 } } },
        { body: { dy: -1.2 } },
        { body: { r: 4 }, parts: { footR: { dy: -3 }, armR: { r: -12 }, armL: { r: -6 }, water: { r: -4 } } },
        { body: { dy: -1.2 } },
    ],
    // a splashy sprint with both arms up to hold the dish steady
    Run: [
        { body: { r: -5, dy: -1 }, parts: { footL: { dy: -4 }, armL: { r: 100 }, armR: { r: -100 } }, fx: [['drips', 32, 8, 0.6]] },
        { body: { dy: -5, sy: 1.03 }, parts: { footL: { dy: -2 }, footR: { dy: -1 }, armL: { r: 106 }, armR: { r: -106 }, water: { dy: -2 } } },
        { body: { r: 5, dy: -1 }, parts: { footR: { dy: -4 }, armL: { r: 100 }, armR: { r: -100 } }, fx: [['drips', 32, 6, 0.6], ['dust', 46, 61, 0.6]] },
        { body: { dy: -5, sy: 1.03 }, parts: { footR: { dy: -2 }, footL: { dy: -1 }, armL: { r: 106 }, armR: { r: -106 }, water: { dy: -2 } } },
    ],
    Bow: [
        { body: { sy: 1.02 }, parts: { armL: { r: -14 }, armR: { r: 14 } } },
        { body: { sy: 0.95 }, parts: { head: { dy: 9 }, dish: { sy: 1.9, dy: 3 }, armL: { r: -20 }, armR: { r: 20 } }, blink: true, fx: [['drips', 32, 30, 0.9]] },
        { body: { sy: 0.95 }, parts: { head: { dy: 9.6 }, dish: { sy: 1.9, dy: 3 }, water: { o: 0 }, armL: { r: -20 }, armR: { r: 20 } }, blink: true, fx: [['pour', 33, 31]] },
        { body: { dy: -2 }, parts: { head: { r: -4 }, water: { o: 0 }, armL: { r: 110 }, armR: { r: -110 } }, fx: [['heart', 54, 8, 0.8], ['drips', 32, 12, 0.6]] },
    ],
};
const KAPPA_BACK = { ...KAPPA_FACING, Bow: [
    KAPPA_FACING.Bow[0],
    { body: { sy: 0.95 }, parts: { head: { dy: 8 } }, fx: [['drips', 32, 20, 0.8]] },
    { body: { sy: 0.95 }, parts: { head: { dy: 9 }, water: { o: 0 } }, fx: [['drips', 14, 50, 0.7], ['drips', 50, 50, 0.7]] },
    KAPPA_FACING.Bow[3],
] };
// Side view: the chest, shell, arms and head hang on one part ("torso") that bends at the hips.
const KAPPA_SIDE = {
    Idle: KAPPA_IDLE.map(f => ({ ...f, parts: { ...f.parts, armR: {} } })),
    Walk: [
        { body: { r: -2 }, parts: { footL: { dx: -4.4, dy: -1.6, r: 12 }, footR: { dx: 3.4 }, armL: { r: -22 }, armR: { r: 22 }, water: { r: 2 } } },
        { body: { dy: -1.4 }, parts: { footL: { dx: -1 }, footR: { dx: 1, dy: -2 } } },
        { body: { r: 2 }, parts: { footR: { dx: -4.4, dy: -1.6, r: 12 }, footL: { dx: 3.4 }, armL: { r: 22 }, armR: { r: -22 }, water: { r: -2 } } },
        { body: { dy: -1.4 }, parts: { footR: { dx: -1 }, footL: { dx: 1, dy: -2 } } },
    ],
    Run: [
        { body: { dy: -1 }, parts: { torso: { r: -14 }, footL: { dx: -7, dy: -2, r: 18 }, footR: { dx: 6, dy: -3, r: -34 }, armL: { r: 60 }, armR: { r: -40 }, water: { r: 10 } }, fx: [['dust', 52, 61, 0.7], ['drips', 40, 6, 0.6]] },
        { body: { dy: -5 }, parts: { torso: { r: -16 }, footL: { dx: -2, dy: -1 }, footR: { dx: 2, dy: -4, r: -20 }, armL: { r: 10 }, armR: { r: 6 }, water: { r: 12 } }, fx: [['speed', 58, 34]] },
        { body: { dy: -1 }, parts: { torso: { r: -14 }, footR: { dx: -7, dy: -2, r: 18 }, footL: { dx: 6, dy: -3, r: -34 }, armL: { r: -40 }, armR: { r: 60 }, water: { r: 10 } }, fx: [['dust', 52, 61, 0.7], ['drips', 44, 8, 0.6]] },
        { body: { dy: -5 }, parts: { torso: { r: -16 }, footR: { dx: -2, dy: -1 }, footL: { dx: 2, dy: -4, r: -20 }, armL: { r: 6 }, armR: { r: 10 }, water: { r: 12 } }, fx: [['speed', 58, 34]] },
    ],
    Bow: [
        { body: { sy: 1.02 }, parts: { torso: { r: 3 }, armL: { r: 10 }, armR: { r: 10 } } },
        { body: { dx: 5 }, parts: { torso: { r: -46 }, armL: { r: 40 }, armR: { r: 40 }, head: { r: -8 } }, blink: true, fx: [['drips', 2, 36, 0.9]] },
        { body: { dx: 5 }, parts: { torso: { r: -52 }, armL: { r: 44 }, armR: { r: 44 }, head: { r: -10 }, water: { o: 0 } }, blink: true, fx: [['pour', -1, 38]] },
        { body: { dy: -2 }, parts: { torso: { r: 3 }, armL: { r: -120 }, armR: { r: -110 }, water: { o: 0 } }, fx: [['heart', 8, 4, 0.8], ['drips', 28, 12, 0.6]] },
    ],
};

function makeKappa(st) {
    const L = st.line;
    const shut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2.4} ${y} Q${x} ${y - 2.2} ${x + 2.4} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
    // a webbed foot: three round toes at the front
    const foot = (id, x, dx, fill) => ({ id, pivot: [x, 53], svg: `<path d="M${x - 3} 50 H${x + 3} L${x + 3.2} 56 H${x - 3.2} Z" fill="${fill}"/>
        <path d="M${x + dx - 6} 58.6 C${x + dx - 6.4} 55.6 ${x + dx - 2} 54.4 ${x + dx} 54.4 C${x + dx + 2} 54.4 ${x + dx + 6.4} 55.6 ${x + dx + 6} 58.6 C${x + dx + 5} 60.2 ${x + dx + 2.8} 60 ${x + dx + 2} 59 C${x + dx + 1.2} 60.4 ${x + dx - 1.2} 60.4 ${x + dx - 2} 59 C${x + dx - 2.8} 60 ${x + dx - 5} 60.2 ${x + dx - 6} 58.6 Z" fill="${fill}"/>` });
    // an arm hanging from (x, y) with a little webbed hand
    const arm = (id, x, y, lean, fill, extra = {}) => ({ id, pivot: [x, y], svg: `<path d="M${x - 2.4} ${y - 1} C${x - 3 + lean} ${y + 4} ${x - 2.6 + lean * 1.6} ${y + 7} ${x - 2.6 + lean * 1.8} ${y + 9} H${x + 2.4 + lean * 1.8} C${x + 2.8 + lean} ${y + 6} ${x + 3} ${y + 3} ${x + 2.6} ${y - 1} C${x + 1.4} ${y - 2.6} ${x - 1.2} ${y - 2.6} ${x - 2.4} ${y - 1} Z" fill="${fill}"/>
        <circle cx="${x + lean * 1.9}" cy="${y + 10}" r="3.4" fill="${fill}"/>`, over: st.real ? `<path d="M${x + lean * 1.9 - 1} ${y + 11} v1.8 M${x + lean * 1.9 + 1} ${y + 11} v1.8" stroke="${L}" stroke-width=".7" stroke-linecap="round"/>` : '', ...extra });
    // the dish (a shallow white bowl) with its water, centered at x
    const dish = (x, w) => [
        { id: 'dish', parent: 'head', pivot: [x, 13], svg: `<ellipse cx="${x}" cy="13" rx="${w}" ry="3.6" fill="${st.dish}"/>` },
        { id: 'water', parent: 'dish', pivot: [x, 13], svg: `<ellipse cx="${x}" cy="12.7" rx="${w - 2.2}" ry="2.1" fill="${st.water}" stroke="none"/><path d="M${x - w * 0.45} 12.3 q${w * 0.3} -1 ${w * 0.6} -.5" stroke="#fff" stroke-width=".9" fill="none"/>` },
    ];
    const plate = (d) => `<path d="${d}" stroke="${st.plateLine}" stroke-width="${st.plateW}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    return {
        front: {
            feet: [32, 59], poses: KAPPA_FACING,
            parts: [
                { id: 'shell', pivot: [32, 50], svg: `<ellipse cx="32" cy="44" rx="19" ry="12.4" fill="${st.rim}"/><ellipse cx="32" cy="43.4" rx="15" ry="10" fill="${st.shell}"/>` },
                foot('footL', 26, -1.4, st.skin), foot('footR', 38, 1.4, st.skin),
                { id: 'body', pivot: [32, 55], svg: `<path d="M22 47 C22 39 26 36 32 36 C38 36 42 39 42 47 C42 53 38 55.4 32 55.4 C26 55.4 22 53 22 47 Z" fill="${st.skin}"/><path d="M25.4 47 C25.4 42 28 40 32 40 C36 40 38.6 42 38.6 47 C38.6 51.6 36 53.4 32 53.4 C28 53.4 25.4 51.6 25.4 47 Z" fill="${st.belly}"/>`,
                  over: plate('M26 45 H38 M26 49 H38 M32 40.6 V53') },
                arm('armL', 23.4, 41, -1, st.skin), arm('armR', 40.6, 41, 1, st.skin),
                { id: 'head', pivot: [32, 38], svg: `<path d="M18.6 26 C18.6 18.6 24 15 32 15 C40 15 45.4 18.6 45.4 26 C45.4 33.6 40 37.6 32 37.6 C24 37.6 18.6 33.6 18.6 26 Z" fill="${st.skin}"/>
                    <path d="M25.6 29.4 C27.4 26.6 30 26.6 32 27.6 C34 26.6 36.6 26.6 38.4 29.4 C38 33.4 35 35 32 35 C29 35 26 33.4 25.6 29.4 Z" fill="${st.beak}"/>`,
                  over: `<path d="M26.4 30 Q29.4 31.6 32 30.4 Q34.6 31.6 37.6 30" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/><circle cx="30.6" cy="28.6" r=".6" fill="${L}"/><circle cx="33.4" cy="28.6" r=".6" fill="${L}"/>${st.faceFront}`,
                  eyes: { open: st.eye(25.8, 23.8) + st.eye(38.2, 23.8), shut: shut([[25.8, 24.6], [38.2, 24.6]]) } },
                { id: 'hair', parent: 'head', pivot: [32, 15], svg: `<path d="M21.6 14 C16.8 17.4 15.4 22 16.4 27 C18.6 25.6 20 24 20.8 21.6 C22 22 23 21.4 24 19.6 C25.4 20.8 26.8 20.6 28 18.8 C29.2 20.6 30.6 21 32 19.4 C33.4 21 34.8 20.6 36 18.8 C37.2 20.6 38.6 20.8 40 19.6 C41 21.4 42 22 43.2 21.6 C44 24 45.4 25.6 47.6 27 C48.6 22 47.2 17.4 42.4 14 C38 11.6 26 11.6 21.6 14 Z" fill="${st.hair}"/>` },
                ...dish(32, 10.6),
            ],
        },
        side: {
            feet: [32, 59], poses: KAPPA_SIDE,
            parts: [
                foot('footR', 35, -2.4, st.far),
                { id: 'torso', pivot: [32, 53], svg: `<path d="M23 48 C22 40 26 35 32 35 C38 35 42 40 41.6 48 C41 53.6 37 55.4 32 55.4 C27 55.4 23.6 53.6 23 48 Z" fill="${st.skin}"/><path d="M23 48 C22.4 42.6 24.4 38.6 27.6 36.6 C29.8 42 29.8 49 27.8 54.6 C25 53.4 23.4 51.6 23 48 Z" fill="${st.belly}"/>`,
                  over: plate('M23.4 44 H29 M23.6 49 H28.8') },
                foot('footL', 30, -2.4, st.skin),
                arm('armR', 29, 41, -1, st.far, { parent: 'torso', behind: true }),
                { id: 'shell', parent: 'torso', pivot: [40, 45], svg: `<path d="M34 34.6 C44 32 51.6 38 51 46 C50.4 52.4 44 56.4 36 55.4 C39.4 49 39 40.6 34 34.6 Z" fill="${st.shell}"/><path d="M33.4 34 C31.6 34.4 32 36.4 33.2 37.4 C36.4 42 36.4 49 34 54 C33.4 55.8 35.4 57 37 55.6 C41 49.6 40.8 40 36 34.8 C35.2 34 34.2 33.8 33.4 34 Z" fill="${st.rim}"/>`,
                  over: plate('M40.4 41 L46 38.6 M41 47.6 L50.4 47 M46 38.6 L46.4 47.2 L43.6 54') },
                { id: 'head', parent: 'torso', pivot: [31, 37], svg: `<path d="M17.4 26 C17.4 18.6 22.6 15 30 15 C38 15 43 19 43 26 C43 33.6 38 37.4 30.6 37.4 C23 37.4 17.4 33.6 17.4 26 Z" fill="${st.skin}"/>
                    <path d="M22.4 27.4 C18 25.6 12.6 26.6 10.4 30.4 C12 34 18 35.4 22.6 33.6 C24.4 31.6 24.2 29 22.4 27.4 Z" fill="${st.beak}"/>`,
                  over: `<path d="M11 30.6 Q16.4 31.8 21.6 30.2" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/><circle cx="15" cy="28.6" r=".7" fill="${L}"/>${st.faceSide}`,
                  eyes: { open: st.eye(24.4, 23.6), shut: shut([[24.4, 24.4]]) } },
                { id: 'hair', parent: 'head', pivot: [30, 15], svg: `<path d="M20 14.4 C18.4 16.6 18 18.6 18.4 20.6 C20.4 21 21.8 20.4 23 18.8 C24.4 20.4 26 20.6 27.6 19 C29 21 30.6 21.6 32 20 C33 24 34.6 27 36.4 30 C38 28.6 38.6 27 38.8 25.4 C40 28 41.4 30 43.4 31.4 C46 25 45 17.6 39.6 14.2 C34 11.4 25 11.6 20 14.4 Z" fill="${st.hair}"/>` },
                ...dish(29.6, 10.2),
                arm('armL', 30, 42, -1, st.skin, { parent: 'torso' }),
            ],
        },
        back: {
            feet: [32, 59], poses: KAPPA_BACK,
            parts: [
                foot('footL', 26, -1.4, st.skin), foot('footR', 38, 1.4, st.skin),
                arm('armL', 21.4, 41, -1.4, st.skin), arm('armR', 42.6, 41, 1.4, st.skin),
                { id: 'head', pivot: [32, 38], svg: `<path d="M18.6 26 C18.6 18.6 24 15 32 15 C40 15 45.4 18.6 45.4 26 C45.4 33.6 40 37.6 32 37.6 C24 37.6 18.6 33.6 18.6 26 Z" fill="${st.skin}"/>` },
                { id: 'hair', parent: 'head', pivot: [32, 15], svg: `<path d="M21.6 14 C15.6 18 14.8 26 17.4 32 C19.4 31 20.8 29.6 21.6 28 C22.6 30.6 24 32.4 26 33.6 C27.2 32.4 28 31 28.4 29.4 C29.4 31.8 30.6 33.4 32 34.4 C33.4 33.4 34.6 31.8 35.6 29.4 C36 31 36.8 32.4 38 33.6 C40 32.4 41.4 30.6 42.4 28 C43.2 29.6 44.6 31 46.6 32 C49.2 26 48.4 18 42.4 14 C38 11.6 26 11.6 21.6 14 Z" fill="${st.hair}"/>` },
                ...dish(32, 10.6),
                { id: 'shell', pivot: [32, 50], svg: `<ellipse cx="32" cy="45" rx="14.4" ry="12" fill="${st.rim}"/><ellipse cx="32" cy="44.4" rx="11.8" ry="9.8" fill="${st.shell}"/>`,
                  over: plate('M28.6 39.6 H35.4 L38.6 44.4 L35.4 49.2 H28.6 L25.4 44.4 Z M28.6 39.6 L26.4 36.4 M35.4 39.6 L37.6 36.4 M38.6 44.4 H43 M25.4 44.4 H21 M35.4 49.2 L37.6 52.4 M28.6 49.2 L26.4 52.4') + `<ellipse cx="28" cy="38.4" rx="4" ry="1.8" fill="#fff" opacity=".22"/>` },
            ],
        },
    };
}

/* ---------- CUTE kappa ---------- */
const KAPC = '#2b2140';
RIGS.kappa = { name: 'Kappa', color: '#5fa03a', special: 'Bow', feet: [32, 59], parts: [], poses: KAPPA_SIDE };
RIGS.kappa.views = makeKappa({
    line: KAPC, real: false, skin: 'url(#v-8fdc5a)', far: 'url(#v-5fb84a)', shell: 'url(#v-9c6b3e)', rim: 'url(#v-e8b86a)', belly: 'url(#v-ffe7a3)', beak: 'url(#v-ffc83d)',
    hair: 'url(#v-3a2a3a)', dish: 'url(#v-ffffff)', water: 'url(#v-7fd0ff)', plateLine: '#6b4226', plateW: 1.5, thin: 1.3,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${KAPC}"/><circle cx="${x - 0.9}" cy="${y - 0.9}" r="1" fill="#fff"/>`,
    faceFront: `<circle cx="22.4" cy="28.6" r="2.2" fill="#ff9fb0" opacity=".65"/><circle cx="41.6" cy="28.6" r="2.2" fill="#ff9fb0" opacity=".65"/>`,
    faceSide: `<circle cx="27.6" cy="29" r="2.2" fill="#ff9fb0" opacity=".65"/>`,
});

/* ---------- REALISTIC kappa ---------- */
const KAPR = '#2c2416';
const KAPPA_SPOTS = (pts) => `<g fill="#46702c" opacity=".6">${pts.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`;
RIGS['kappa-real'] = { name: 'Kappa', style: 'Realistic', color: '#46702c', special: 'Bow', outline: KAPR, stroke: 1.6, feet: [32, 59], parts: [], poses: KAPPA_SIDE };
RIGS['kappa-real'].views = makeKappa({
    line: KAPR, real: true, skin: 'url(#r-kappaskin)', far: 'url(#r-kappafar)', shell: 'url(#r-kappashell)', rim: 'url(#r-kapparim)', belly: 'url(#r-kappabelly)', beak: 'url(#r-beak)',
    hair: 'url(#r-kappahair)', dish: '#ece6da', water: 'url(#r-kappawater)', plateLine: '#3a3a1c', plateW: 0.9, thin: 0.9,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.5" fill="url(#r-iris-gold)" stroke="${KAPR}" stroke-width=".9"/><ellipse cx="${x}" cy="${y}" rx="1.5" ry=".9" fill="#1a140a"/><circle cx="${x - 0.7}" cy="${y - 0.9}" r=".55" fill="#fff"/>
        <path d="M${x - 2.8} ${y - 1.8} Q${x} ${y - 3.8} ${x + 2.8} ${y - 1.8}" stroke="${KAPR}" stroke-width=".8" fill="none" stroke-linecap="round"/>`,
    faceFront: KAPPA_SPOTS([[22, 30, 0.8], [24, 32, 0.6], [21.4, 27.4, 0.6], [42, 30, 0.8], [40, 32, 0.6], [42.6, 27.4, 0.6]]),
    faceSide: KAPPA_SPOTS([[28.6, 29, 0.8], [30.6, 31.6, 0.7], [27.6, 32.6, 0.6], [33, 34, 0.7]]),
});
