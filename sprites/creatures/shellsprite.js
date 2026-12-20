/* =====================================================================
   SHELLSPRITE  (cute + realistic, 4 directions)
   A tiny water spirit that lives in a pink spiral shell and carries it
   around like a hermit crab. Special move: Bubble, it ducks inside the
   shell, the shell wobbles and blows bubbles, then it pops back out.
   Both styles are built by one function (makeShellsprite) with different
   paint, so their shapes always match.
   ===================================================================== */

FX.bubbles = (x, y, s = 1) => [[0, 0, 2.6], [-5, -6, 1.8], [4, -9, 2.2], [-2, -14, 1.4], [6, -16, 1.2]]
    .map(([dx, dy, r]) => `<g transform="translate(${x + dx * s} ${y + dy * s})"><circle r="${r * s}" fill="#ffffff" fill-opacity=".35" stroke="#3fa8c8" stroke-width=".8"/>
        <circle cx="${-r * s * 0.35}" cy="${-r * s * 0.35}" r="${r * s * 0.3}" fill="#fff"/></g>`).join('');

RIG_DEFS += `
  <linearGradient id="r-shell" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="#fff2f0"/><stop offset=".5" stop-color="#f4a9b8"/><stop offset="1" stop-color="#b45a76"/></linearGradient>
  <radialGradient id="r-nacre" cx=".4" cy=".4" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#ffe3ec"/><stop offset="1" stop-color="#e8a0b8"/></radialGradient>
  <radialGradient id="r-water" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#f0fdff"/><stop offset=".5" stop-color="#8ad8f2"/><stop offset="1" stop-color="#3a8fc8"/></radialGradient>`;

// one set of moves for every direction (the side view only has one arm, armL)
const SHELL_POSES = {
    Idle: [
        { parts: {} },
        { parts: { head: { r: 4 }, sprite: { sy: 1.03 } } },
        { parts: { head: { r: 4 } }, blink: true },
        { parts: { armL: { r: -24 }, head: { r: -2 } }, fx: [['bubbles', 12, 22, 0.5]] },
    ],
    Walk: [
        { body: { r: -3 }, parts: { shell: { r: 2 }, armL: { r: 12 }, armR: { r: -6 }, head: { r: -3 } } },
        { body: { dy: -1.2 } },
        { body: { r: 3 },  parts: { shell: { r: -2 }, armL: { r: -8 }, armR: { r: 12 }, head: { r: 3 } } },
        { body: { dy: -1.2 } },
    ],
    Run: [
        { body: { sy: 0.9, sx: 1.06 }, parts: { armL: { r: 20 }, armR: { r: -20 } }, fx: [['dust', 52, 61, 0.6]] },
        { body: { dy: -6, sy: 1.06, sx: 0.96 }, parts: { head: { r: -8 }, armL: { r: -30 }, armR: { r: 30 }, shell: { r: 4 } }, fx: [['speed', 62, 34]] },
        { body: { dy: -3, sy: 1.02 }, parts: { head: { r: -4 }, armL: { r: -14 }, armR: { r: 14 } } },
        { body: { sy: 0.94, sx: 1.04 }, fx: [['dust', 14, 61, 0.7]] },
    ],
    Bubble: [
        { parts: { head: { dx: 6, dy: 8, o: 0 }, sprite: { o: 0 }, armL: { o: 0 }, armR: { o: 0 }, shell: { r: -4 } }, fx: [['bubbles', 22, 44, 0.6]] },
        { body: { dy: -1 }, parts: { head: { o: 0 }, sprite: { o: 0 }, armL: { o: 0 }, armR: { o: 0 }, shell: { r: 5 } }, fx: [['bubbles', 20, 36, 1]] },
        { body: { dy: -3, sy: 1.08 }, parts: { head: { dy: -2, r: -6 }, armL: { r: -40 }, armR: { r: 40 } }, fx: [['bubbles', 14, 22, 1.2]] },
        { parts: { head: { r: 3 } }, blink: true, fx: [['sparkle', 10, 16, '#bfe8ff'], ['bubbles', 50, 18, 0.6]] },
    ],
};

// st = the paint for one style
function makeShellsprite(st) {
    const L = st.line;
    const eyes = (pts) => ({
        open: pts.map(([x, y]) => st.eye(x, y)).join(''),
        shut: `<path d="${pts.map(([x, y]) => `M${x - 2} ${y} Q${x} ${y + 1.6} ${x + 2} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.4" fill="none" stroke-linecap="round"/>` });
    const mouth = (x, y) => `<path d="M${x - 1.8} ${y} Q${x} ${y + 1.6} ${x + 1.8} ${y}" stroke="${L}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
    const blush = (pts) => st.blush ? pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#ff9fb0" opacity=".6"/>`).join('') : '';
    const tuft = (x, y) => `<path d="M${x} ${y + 9.6} C${x - 3} ${y + 5} ${x - 1} ${y + 0.6} ${x + 3.6} ${y + 1} C${x + 1.4} ${y + 2.6} ${x + 1.6} ${y + 6} ${x + 4} ${y + 8.4} Z" fill="${st.sprite}"/>`;
    return {
        side: {
            feet: [32, 58], scale: 1.08, poses: SHELL_POSES,
            parts: [
                { id: 'shell', pivot: [42, 58], svg: `<path d="M26 57 C21 43 29 28 43 28 C54 28 60 37 59 46 C58 54 51 58 43 58 L29 58 C27.6 58 26.4 57.6 26 57 Z" fill="${st.shell}"/>
                    <path d="M43 28 C52 30 56 38 53 45 C50 50 43 50 41 45 C39.6 41 42 38 45.4 39" fill="none" stroke-width="${st.spiralW}"/>`,
                  over: `<path d="M31 34 C34 30.4 38 29 42 29" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>${st.ridgesSide}` },
                { id: 'sprite', pivot: [20, 58], svg: `<path d="M10 58 C10 50 15 45 21 45 C27 45 30 51 30 58 Z" fill="${st.sprite}"${st.alpha}/>`, over: st.ripplesSide },
                { id: 'head', pivot: [20, 46], svg: tuft(19, 19) + `<circle cx="19" cy="38" r="9.5" fill="${st.sprite}"${st.alpha}/>`,
                  over: mouth(17.4, 41.6) + blush([[12.4, 40.8], [22.8, 40.8]]) + `<path d="M13.6 33 Q16 30.6 19 30.6" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/>`,
                  eyes: eyes([[14.6, 37.4], [20.6, 37.4]]) },
                { id: 'armL', pivot: [15, 49], svg: `<path d="M15.4 49 C11 49 8.6 52 10 53.8 C12 54.4 14.6 52.4 16 50.4 Z" fill="${st.sprite}"/>` },
            ],
        },
        front: {
            feet: [32, 58], scale: 1.28, poses: SHELL_POSES,
            parts: [
                { id: 'shell', pivot: [32, 54], svg: `<circle cx="32" cy="36" r="17" fill="${st.shell}"/>
                    <path d="M32 19 C42 19 48 27 46 35 C44 41 37 41 36 37 C35 34 37 32 39.4 33" fill="none" stroke-width="${st.spiralW}"/>`,
                  over: `<path d="M19 30 C21 25 25 21.6 29 20.6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>${st.ridgesFront}` },
                { id: 'armL', pivot: [24, 50], svg: `<path d="M24.4 50 C20 50 17.6 53 19 54.8 C21 55.4 23.6 53.4 25 51.4 Z" fill="${st.sprite}"/>` },
                { id: 'armR', pivot: [40, 50], svg: `<path d="M39.6 50 C44 50 46.4 53 45 54.8 C43 55.4 40.4 53.4 39 51.4 Z" fill="${st.sprite}"/>` },
                { id: 'sprite', pivot: [32, 58], svg: `<path d="M22 58 C22 50 26 46 32 46 C38 46 42 50 42 58 Z" fill="${st.sprite}"${st.alpha}/>`, over: st.ripplesFront },
                { id: 'head', pivot: [32, 49], svg: tuft(32, 22) + `<circle cx="32" cy="41" r="9.5" fill="${st.sprite}"${st.alpha}/>`,
                  over: mouth(32, 44.6) + blush([[25.6, 43.8], [38.4, 43.8]]) + `<path d="M26 36.4 Q28.4 33.6 31.6 33.4" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/>`,
                  eyes: eyes([[28.4, 40.4], [35.6, 40.4]]) },
            ],
        },
        back: {
            feet: [32, 58], scale: 1.2, poses: SHELL_POSES,
            parts: [
                { id: 'head', pivot: [32, 34], svg: tuft(32, 14) + `<circle cx="32" cy="30" r="8" fill="${st.sprite}"${st.alpha}/>` },
                { id: 'armL', pivot: [16, 48], svg: `<path d="M17 46 C12.6 46 10.2 49 11.6 50.8 C13.6 51.4 16.2 49.4 17.6 47.4 Z" fill="${st.sprite}"/>` },
                { id: 'armR', pivot: [48, 48], svg: `<path d="M47 46 C51.4 46 53.8 49 52.4 50.8 C50.4 51.4 47.8 49.4 46.4 47.4 Z" fill="${st.sprite}"/>` },
                { id: 'shell', pivot: [32, 58], svg: `<circle cx="32" cy="40" r="18" fill="${st.shell}"/>
                    <path d="M32 22 C42 22 49 30 48 40 C47 48 39 52 33 49 C28 46 28 39 33 37 C36 36 38 38 37.4 40.4" fill="none" stroke-width="${st.spiralW}"/>`,
                  over: `<path d="M18 34 C20 28 24 24.4 28 23" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".7"/>${st.ridgesBack}` },
            ],
        },
    };
}

/* ---------- CUTE shellsprite ---------- */
const SHC = '#2b2140';
RIGS.shellsprite = { name: 'Shellsprite', color: '#ff8fb0', special: 'Bubble', feet: [32, 58], parts: [], poses: SHELL_POSES };
RIGS.shellsprite.views = makeShellsprite({
    line: SHC, shell: 'url(#v-ffb8c8)', sprite: 'url(#v-7fd0ff)', alpha: '', spiralW: 2, blush: true,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2" fill="${SHC}"/><circle cx="${x + 0.6}" cy="${y - 0.7}" r=".65" fill="#fff"/>`,
    ridgesSide: '', ridgesFront: '', ridgesBack: '', ripplesSide: '', ripplesFront: '',
});

/* ---------- REALISTIC shellsprite ---------- */
const SHR = '#3a2238';
const SH_RIDGE = (d) => `<path d="${d}" stroke="#b45a76" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".75"/>`;
RIGS['shellsprite-real'] = { name: 'Shellsprite', style: 'Realistic', color: '#d46a8c', special: 'Bubble', outline: SHR, stroke: 1.6, feet: [32, 58], parts: [], poses: SHELL_POSES };
RIGS['shellsprite-real'].views = makeShellsprite({
    line: SHR, shell: 'url(#r-shell)', sprite: 'url(#r-water)', alpha: ' fill-opacity=".9"', spiralW: 1.3, blush: false,
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="1.7" ry="2" fill="#123a5a" stroke="${SHR}" stroke-width=".6"/><circle cx="${x - 0.5}" cy="${y - 0.7}" r=".6" fill="#fff"/><circle cx="${x + 0.6}" cy="${y + 0.8}" r=".3" fill="#bfe8ff"/>`,
    ridgesSide: SH_RIDGE('M33 31 L36.4 40 M39 29.4 L40.6 38.6 M49 30.6 L46.4 38 M56 38 L51 42.4 M58.6 47.6 L52.6 47.4 M55 54 L49 50') + `<path d="M28 57 C27 50 29 44 32 41 C35 46 36 52 35 57.4 Z" fill="url(#r-nacre)" stroke="none" opacity=".9"/>`,
    ridgesFront: SH_RIDGE('M18 40 L24 38 M21 47 L26 43 M28 52 L30 46 M45 46 L40 42 M48.6 38 L44 36.6 M44 23.6 L40 27'),
    ridgesBack: SH_RIDGE('M15.6 46 L22 43.6 M20 54 L25 49 M30 57.6 L31 51.4 M42 56 L39.4 50.6 M49.6 47 L44.6 45 M49 31 L44 33 M40 23 L38 28.4'),
    ripplesSide: `<path d="M13 54 q4 -2 8 0 M18 50 q3 -1.6 6 0" stroke="#e8fbff" stroke-width=".8" fill="none" opacity=".8"/>`,
    ripplesFront: `<path d="M26 54 q6 -2.4 12 0 M28 50.4 q4 -1.6 8 0" stroke="#e8fbff" stroke-width=".8" fill="none" opacity=".8"/>`,
});
