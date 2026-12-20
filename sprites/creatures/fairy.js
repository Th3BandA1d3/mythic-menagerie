/* =====================================================================
   FAIRY  (cute + realistic, 4 directions)
   Fairies never touch the ground: every pose floats a little (dy below 0),
   so the shadow underneath shrinks automatically. Wings flap by squashing
   them sideways (sx) in the front/back views, or turning them (r) in the side view.
   Special move: Cast, a wave of the wand with a burst of sparkles.
   ===================================================================== */

// --- extra effects used by the magic creatures (added to the shared FX list) ---
FX.glow = (x, y, r = 8, c = '#fff6a8', o = 0.7) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o * 0.35}"/><circle cx="${x}" cy="${y}" r="${r * 0.55}" fill="${c}" opacity="${o * 0.5}"/>`;
FX.burst = (x, y, c = '#ffe66d', s = 1) => [0, 72, 144, 216, 288].map(a => {
    const rad = a * Math.PI / 180;
    return FX.sparkle(x + Math.cos(rad) * 9 * s, y + Math.sin(rad) * 9 * s, c, 0.55 + 0.25 * s);
}).join('');
FX.trail = (x, y, c = '#ffd6f2') =>
    `<g fill="${c}" stroke="#b07aa8" stroke-width=".6"><circle cx="${x}" cy="${y}" r="1.6"/><circle cx="${x + 5}" cy="${y + 3}" r="1.1"/><circle cx="${x + 9}" cy="${y + 1}" r=".8"/></g>`;

RIG_DEFS += `
  <linearGradient id="r-dress" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb3dd"/><stop offset=".6" stop-color="#f06cb4"/><stop offset="1" stop-color="#b8407f"/></linearGradient>
  <linearGradient id="r-hair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7a1"/><stop offset=".5" stop-color="#f4c04e"/><stop offset="1" stop-color="#c98f25"/></linearGradient>
  <radialGradient id="r-wing" cx=".3" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".6" stop-color="#cfeeff" stop-opacity=".7"/><stop offset="1" stop-color="#b9b2ff" stop-opacity=".55"/></radialGradient>
  <radialGradient id="r-star" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fffbe0"/><stop offset=".6" stop-color="#ffd84a"/><stop offset="1" stop-color="#e0a020"/></radialGradient>
  <radialGradient id="r-iris" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#7cc8ff"/><stop offset=".6" stop-color="#2f7fd1"/><stop offset="1" stop-color="#173f7a"/></radialGradient>`;

/* ---------- moves ---------- */
const FAIRY_POSES_FACING = {
    Idle: [
        { body: { dy: -3 },   parts: { wingL: { sx: 1 },   wingR: { sx: 1 } } },
        { body: { dy: -4.5 }, parts: { wingL: { sx: 0.55 }, wingR: { sx: 0.55 }, legL: { r: 4 }, legR: { r: -4 } } },
        { body: { dy: -3 },   parts: { wingL: { sx: 1 },   wingR: { sx: 1 } }, blink: true },
        { body: { dy: -1.8 }, parts: { wingL: { sx: 0.55 }, wingR: { sx: 0.55 } } },
    ],
    Walk: [
        { body: { dy: -3, r: -3 }, parts: { wingL: { sx: 1 },   wingR: { sx: 1 },   legL: { dy: -1.5 }, wand: { r: 6 } } },
        { body: { dy: -5 },        parts: { wingL: { sx: 0.5 }, wingR: { sx: 0.5 } } },
        { body: { dy: -3, r: 3 },  parts: { wingL: { sx: 1 },   wingR: { sx: 1 },   legR: { dy: -1.5 }, wand: { r: -6 } } },
        { body: { dy: -5 },        parts: { wingL: { sx: 0.5 }, wingR: { sx: 0.5 } } },
    ],
    Run: [
        { body: { dy: -6, sy: 1.04 }, parts: { wingL: { sx: 1.05 }, wingR: { sx: 1.05 }, legL: { r: 10 }, legR: { r: -10 } }, fx: [['trail', 20, 56], ['trail', 38, 58]] },
        { body: { dy: -8 },           parts: { wingL: { sx: 0.4 },  wingR: { sx: 0.4 } }, fx: [['trail', 22, 58]] },
        { body: { dy: -6, sy: 1.04 }, parts: { wingL: { sx: 1.05 }, wingR: { sx: 1.05 }, legL: { r: 10 }, legR: { r: -10 } }, fx: [['trail', 36, 56], ['trail', 18, 58]] },
        { body: { dy: -8 },           parts: { wingL: { sx: 0.4 },  wingR: { sx: 0.4 } }, fx: [['trail', 30, 58]] },
    ],
    Cast: [
        { body: { dy: -3 }, parts: { wand: { r: 18 }, wingL: { sx: 0.7 }, wingR: { sx: 0.7 } } },
        { body: { dy: -5, sy: 1.03 }, parts: { wand: { r: -10 }, wingL: { sx: 1.1 }, wingR: { sx: 1.1 } }, fx: [['glow', 46, 22, 6]] },
        { body: { dy: -6 }, parts: { wand: { r: -25 }, wingL: { sx: 0.5 }, wingR: { sx: 0.5 } }, blink: true, fx: [['glow', 44, 17, 10], ['burst', 44, 17, '#ffe66d', 0.8]] },
        { body: { dy: -4 }, parts: { wand: { r: -15 }, wingL: { sx: 1 }, wingR: { sx: 1 } }, fx: [['burst', 45, 19, '#ffd6f2', 1.5], ['sparkle', 14, 14, '#c9ecff', 0.8]] },
    ],
};
// side view: wings swing open/shut (r), she leans into the direction she flies
const FAIRY_POSES_SIDE = {
    Idle: [
        { body: { dy: -3 },   parts: { wingR: { r: 0 },  wingL: { r: -10 } } },
        { body: { dy: -4.5 }, parts: { wingR: { r: 30 }, wingL: { r: 22 }, legL: { r: 6 }, legR: { r: 10 } } },
        { body: { dy: -3 },   parts: { wingR: { r: 0 },  wingL: { r: -10 } }, blink: true },
        { body: { dy: -1.8 }, parts: { wingR: { r: 30 }, wingL: { r: 22 } } },
    ],
    Walk: [
        { body: { dy: -3, r: -6 }, parts: { wingR: { r: 0 },  wingL: { r: -10 }, legL: { r: -12 }, legR: { r: 12 } } },
        { body: { dy: -5, r: -6 }, parts: { wingR: { r: 32 }, wingL: { r: 24 } } },
        { body: { dy: -3, r: -6 }, parts: { wingR: { r: 0 },  wingL: { r: -10 }, legL: { r: 12 }, legR: { r: -12 } } },
        { body: { dy: -5, r: -6 }, parts: { wingR: { r: 32 }, wingL: { r: 24 } } },
    ],
    Run: [
        { body: { dy: -6, r: -18 }, parts: { wingR: { r: 0 },  wingL: { r: -10 }, legL: { r: 30 }, legR: { r: 38 } }, fx: [['trail', 46, 52], ['speed', 56, 30]] },
        { body: { dy: -7, r: -18 }, parts: { wingR: { r: 36 }, wingL: { r: 28 }, legL: { r: 34 }, legR: { r: 42 } }, fx: [['trail', 50, 56]] },
        { body: { dy: -6, r: -18 }, parts: { wingR: { r: 0 },  wingL: { r: -10 }, legL: { r: 30 }, legR: { r: 38 } }, fx: [['trail', 44, 54], ['speed', 56, 30]] },
        { body: { dy: -7, r: -18 }, parts: { wingR: { r: 36 }, wingL: { r: 28 }, legL: { r: 34 }, legR: { r: 42 } }, fx: [['trail', 52, 52]] },
    ],
    Cast: [
        { body: { dy: -3, r: 4 }, parts: { wand: { r: -20 }, wingR: { r: 10 } } },
        { body: { dy: -5, r: -2 }, parts: { wand: { r: 10 }, wingR: { r: 30 } }, fx: [['glow', 17, 34, 6]] },
        { body: { dy: -6, r: -4 }, parts: { wand: { r: 30 }, wingR: { r: 0 } }, blink: true, fx: [['glow', 16, 28, 10], ['burst', 16, 28, '#ffe66d', 0.8]] },
        { body: { dy: -4 }, parts: { wand: { r: 20 }, wingR: { r: 28 } }, fx: [['burst', 13, 31, '#ffd6f2', 1.5]] },
    ],
};

/* ---------- CUTE fairy ---------- */
const FC = '#2b2140';
const fairyWing = (side, fill = 'url(#v-c9ecff)', line = FC, w = 2) => side === 'L'
    ? `<g stroke="${line}" stroke-width="${w}" stroke-linejoin="round" fill="${fill}"><path d="M30 28 C22 10 6 9 7 20 C8 28 20 30 30 31 Z"/><path d="M30 33 C20 34 10 40 14 47 C18 52 26 43 30 35 Z"/></g>
       <path d="M12 18 C16 16 21 19 25 24" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`
    : `<g stroke="${line}" stroke-width="${w}" stroke-linejoin="round" fill="${fill}"><path d="M34 28 C42 10 58 9 57 20 C56 28 44 30 34 31 Z"/><path d="M34 33 C44 34 54 40 50 47 C46 52 38 43 34 35 Z"/></g>
       <path d="M52 18 C48 16 43 19 39 24" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
const STAR = (x, y) => `<path transform="translate(${x - 49} ${y - 27.5})" d="M49 22 L50.6 25.9 L54.7 26.1 L51.5 28.8 L52.5 32.9 L49 30.6 L45.5 32.9 L46.5 28.8 L43.3 26.1 L47.4 25.9 Z" fill="url(#v-ffe066)" stroke-width="2"/>`;

RIGS.fairy = {
    name: 'Fairy', color: '#d9479b', special: 'Cast', feet: [32, 60],
    parts: [], poses: FAIRY_POSES_FACING,
};
RIGS.fairy.views = {
    front: {
        feet: [32, 60], poses: FAIRY_POSES_FACING,
        parts: [
            { id: 'wingL', pivot: [31, 31], under: fairyWing('L'), svg: '' },
            { id: 'wingR', pivot: [33, 31], under: fairyWing('R'), svg: '' },
            { id: 'legL', pivot: [29, 53], svg: `<path d="M29 53 V59" fill="none"/>` },
            { id: 'legR', pivot: [35, 53], svg: `<path d="M35 53 V59" fill="none"/>` },
            { id: 'dress', pivot: [32, 52], svg: `<path d="M24 53 L28.5 34 H35.5 L40 53 Q32 57 24 53 Z" fill="url(#v-ff7ac8)"/>`,
              over: `<path d="M24.5 45 Q32 48 39.5 45" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none" stroke-linecap="round"/>` },
            { id: 'wand', pivot: [37, 40], svg: `<path d="M38 41 L46 32" fill="none"/>${STAR(49, 27.5)}` },
            { id: 'head', pivot: [32, 34], svg: `
                <circle cx="32" cy="12" r="4.5" fill="url(#v-ffc83d)"/>
                <circle cx="32" cy="25" r="10" fill="url(#v-ffd9bd)"/>
                <path d="M21.6 26 C21 16 26.5 14.5 32 14.5 C38 14.5 43 16 42.4 26 C40 21 36.5 19.5 33 19.5 C30 22.5 25.5 23.5 21.6 26 Z" fill="url(#v-ffc83d)"/>`,
              over: `<path d="M29.5 31 Q32 33 34.5 31" stroke="${FC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
                     <circle cx="25.5" cy="30" r="2" fill="#ff9fb0" opacity=".6"/><circle cx="38.5" cy="30" r="2" fill="#ff9fb0" opacity=".6"/>`,
              eyes: { open: `<circle cx="28" cy="27" r="1.8" fill="${FC}"/><circle cx="36" cy="27" r="1.8" fill="${FC}"/>`,
                      shut: `<path d="M26.4 27.4 Q28 28.8 29.6 27.4 M34.4 27.4 Q36 28.8 37.6 27.4" stroke="${FC}" stroke-width="1.5" fill="none" stroke-linecap="round"/>` } },
        ],
    },
    side: {
        feet: [32, 60], poses: FAIRY_POSES_SIDE,
        parts: [
            { id: 'wingL', pivot: [35, 31], under: `<g opacity=".65" transform="translate(2 -1)">${fairyWing('R')}</g>`, svg: '' },
            { id: 'legR', pivot: [33.5, 53], svg: `<path d="M33.5 53 V59" fill="none"/>` },
            { id: 'legL', pivot: [30, 53], svg: `<path d="M30 53 V59" fill="none"/>` },
            { id: 'dress', pivot: [32, 52], svg: `<path d="M25 53 L29 34 H35 L39 53 Q32 57 25 53 Z" fill="url(#v-ff7ac8)"/>`,
              over: `<path d="M25.5 45 Q32 48 38.5 45" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none" stroke-linecap="round"/>` },
            { id: 'head', pivot: [32, 34], svg: `
                <circle cx="38" cy="13" r="4.5" fill="url(#v-ffc83d)"/>
                <circle cx="31" cy="25" r="10" fill="url(#v-ffd9bd)"/>
                <path d="M21.4 24 C21 15.5 27 14.5 32 14.5 C39 14.5 43 18.5 41.5 27.5 C40.5 32 38 34.6 35.6 34 C37 29 36 24 33 21 C29 22.4 25 22.6 21.4 24 Z" fill="url(#v-ffc83d)"/>`,
              over: `<path d="M22.6 31 Q24.6 32.4 26.4 31" stroke="${FC}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
                     <circle cx="28.6" cy="30" r="2" fill="#ff9fb0" opacity=".6"/>`,
              eyes: { open: `<circle cx="25.4" cy="27" r="1.8" fill="${FC}"/>`,
                      shut: `<path d="M23.8 27.4 Q25.4 28.8 27 27.4" stroke="${FC}" stroke-width="1.5" fill="none" stroke-linecap="round"/>` } },
            { id: 'wingR', pivot: [35, 31], under: fairyWing('R'), svg: '' },
            { id: 'wand', pivot: [31, 40], svg: `<path d="M31 40 L22 41" fill="none"/>${STAR(18, 41)}` },
        ],
    },
    back: {
        feet: [32, 60], poses: FAIRY_POSES_FACING,
        parts: [
            { id: 'legL', pivot: [29, 53], svg: `<path d="M29 53 V59" fill="none"/>` },
            { id: 'legR', pivot: [35, 53], svg: `<path d="M35 53 V59" fill="none"/>` },
            { id: 'wand', pivot: [27, 40], svg: `<path d="M26 41 L18 32" fill="none"/>${STAR(15, 27.5)}` },
            { id: 'dress', pivot: [32, 52], svg: `<path d="M24 53 L28.5 34 H35.5 L40 53 Q32 57 24 53 Z" fill="url(#v-ff7ac8)"/>`,
              over: `<path d="M30 36 l2 3 2 -3" stroke="#b23f86" stroke-width="1.2" fill="none" stroke-linecap="round"/>` },
            { id: 'head', pivot: [32, 34], svg: `
                <circle cx="32" cy="25" r="10" fill="url(#v-ffc83d)"/>
                <circle cx="32" cy="13" r="4.5" fill="url(#v-ffc83d)"/>`,
              over: `<path d="M27 20 q1 6 0 12 M32 18 v15 M37 20 q-1 6 0 12" stroke="#d99a1e" stroke-width="1" fill="none" stroke-linecap="round"/>` },
            { id: 'wingL', pivot: [31, 31], under: fairyWing('L'), svg: '' },
            { id: 'wingR', pivot: [33, 31], under: fairyWing('R'), svg: '' },
        ],
    },
};

/* ---------- REALISTIC fairy ---------- */
const FR = '#3a2238';
const rWing = (side) => {
    const m = side === 'L' ? '' : 'transform="translate(64 0) scale(-1 1)"';
    return `<g ${m}>
        <g stroke="#6d7fb8" stroke-width="1.1" stroke-linejoin="round" fill="url(#r-wing)">
            <path d="M30.5 29 C24 13 9 6 5 14 C2 22 14 29 30.5 31.5 Z"/>
            <path d="M30.5 33 C21 34.5 11 40 13 48 C16 53 25 45 30.5 35.5 Z"/></g>
        <path d="M29 29.5 C22 22 14 15 8 13 M26 28 C20 26 14 23 9 22 M29 34.5 C24 39 19 43 15 47" stroke="#9fb3e8" stroke-width=".7" fill="none" stroke-linecap="round"/>
        <path d="M9 12 C13 10 18 13 22 18" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".9"/></g>`;
};
const R_STAR = (x, y) => `<g transform="translate(${x} ${y})"><circle r="4.6" fill="#fff6a8" opacity=".45" stroke="none"/>
    <path d="M0 -4.6 L1.3 -1.4 L4.6 -1.2 L2 1 L2.8 4.3 L0 2.5 L-2.8 4.3 L-2 1 L-4.6 -1.2 L-1.3 -1.4 Z" fill="url(#r-star)" stroke-width="1.2"/></g>`;
const rFairyFace = `
    <ellipse cx="28.6" cy="23.4" rx="1.7" ry="2.1" fill="url(#r-iris)" stroke="${FR}" stroke-width=".8"/><circle cx="28.1" cy="22.7" r=".6" fill="#fff"/>
    <ellipse cx="35.4" cy="23.4" rx="1.7" ry="2.1" fill="url(#r-iris)" stroke="${FR}" stroke-width=".8"/><circle cx="34.9" cy="22.7" r=".6" fill="#fff"/>
    <path d="M26.6 21.2 l-.9 -.8 M37.4 21.2 l.9 -.8" stroke="${FR}" stroke-width=".7" stroke-linecap="round"/>`;
const rFairyShut = `<path d="M27 23.6 Q28.6 25 30.2 23.6 M33.8 23.6 Q35.4 25 37 23.6" stroke="${FR}" stroke-width="1" fill="none" stroke-linecap="round"/>`;

RIGS['fairy-real'] = {
    name: 'Fairy', style: 'Realistic', color: '#b23f86', special: 'Cast', outline: FR, stroke: 1.5,
    feet: [32, 60], parts: [], poses: FAIRY_POSES_FACING,
};
RIGS['fairy-real'].views = {
    front: {
        feet: [32, 60], poses: FAIRY_POSES_FACING,
        parts: [
            { id: 'hairBack', pivot: [32, 30], svg: `<path d="M23 22 C22 32 23 38 26 41 L38 41 C41 38 42 32 41 22 Z" fill="url(#r-hair)"/>` },
            { id: 'wingL', pivot: [31, 31], under: rWing('L'), svg: '' },
            { id: 'wingR', pivot: [33, 31], under: rWing('R'), svg: '' },
            { id: 'legL', pivot: [30, 52], svg: `<path d="M29.2 51 L30.8 51 L30.4 58.4 L29 58.4 Z" fill="url(#r-skin)"/><ellipse cx="29.4" cy="59" rx="1.8" ry="1.1" fill="#f06cb4"/>` },
            { id: 'legR', pivot: [34, 52], svg: `<path d="M33.2 51 L34.8 51 L35 58.4 L33.6 58.4 Z" fill="url(#r-skin)"/><ellipse cx="34.6" cy="59" rx="1.8" ry="1.1" fill="#f06cb4"/>` },
            { id: 'dress', pivot: [32, 52], svg: `
                <path d="M28.6 31 C30 33 34 33 35.4 31 L36 38 C35 40 29 40 28 38 Z" fill="url(#r-dress)"/>
                <path d="M28.4 38 C25 42 23 47 22.4 52 L25.6 50.6 L27.4 53.4 L30 51.4 L32 54 L34 51.4 L36.6 53.4 L38.4 50.6 L41.6 52 C41 47 39 42 35.6 38 Z" fill="url(#r-dress)"/>`,
              over: `<path d="M28.4 38.2 Q32 39.6 35.6 38.2" stroke="#ffe7a1" stroke-width="1.2" fill="none"/>
                     <path d="M30 41 q-2 5 -3.6 10 M34 41 q2 5 3.6 10" stroke="#b8407f" stroke-width=".7" fill="none" opacity=".8"/>` },
            { id: 'armL', pivot: [28.6, 32], svg: `<path d="M28.8 31.6 C26.4 34 25.4 38 25.6 41.6 L27 41.6 C27.2 38.4 28 35.4 29.6 33.4 Z" fill="url(#r-skin)"/>` },
            { id: 'wand', pivot: [35.4, 32], svg: `
                <path d="M35.2 31.6 C37.6 34 39 37 39.6 39.6 L38.2 40.2 C37.4 37.6 36 35.4 34.4 33.4 Z" fill="url(#r-skin)"/>
                <path d="M39 39.6 L46 30.4" stroke-width="2.4"/><path d="M39 39.6 L46 30.4" stroke="#e9d9ff" stroke-width="1"/>${R_STAR(47.4, 28.4)}` },
            { id: 'head', pivot: [32, 31], svg: `
                <path d="M30.6 28 L33.4 28 L33.4 31.4 L30.6 31.4 Z" fill="url(#r-skin)"/>
                <ellipse cx="32" cy="22.6" rx="7.4" ry="8" fill="url(#r-skin)"/>
                <circle cx="32" cy="10" r="3.8" fill="url(#r-hair)"/>
                <path d="M24.2 23 C23.6 15 27.6 12.4 32 12.4 C36.4 12.4 40.4 15 39.8 23 C37.8 18.6 35 17 32.6 17.4 C30.4 19.6 27.4 20.8 24.2 23 Z" fill="url(#r-hair)"/>`,
              over: `<path d="M30.6 27.6 Q32 28.6 33.4 27.6" stroke="#c0565e" stroke-width="1" fill="none" stroke-linecap="round"/>
                     <ellipse cx="26.6" cy="26" rx="1.8" ry="1.1" fill="#ff8fa8" opacity=".5"/><ellipse cx="37.4" cy="26" rx="1.8" ry="1.1" fill="#ff8fa8" opacity=".5"/>
                     <path d="M27 15.6 C29 14 33 13.6 36 14.6" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" fill="none" stroke-linecap="round"/>`,
              eyes: { open: rFairyFace, shut: rFairyShut } },
        ],
    },
    side: {
        feet: [32, 60], poses: FAIRY_POSES_SIDE,
        parts: [
            { id: 'wingL', pivot: [35, 31], under: `<g opacity=".6" transform="translate(2 -1)">${rWing('R')}</g>`, svg: '' },
            { id: 'legR', pivot: [33, 52], svg: `<path d="M32.4 51 L34 51 L34 58.4 L32.6 58.4 Z" fill="url(#r-skin)"/><ellipse cx="32.6" cy="59" rx="2" ry="1.1" fill="#b8407f"/>` },
            { id: 'legL', pivot: [30.6, 52], svg: `<path d="M29.8 51 L31.4 51 L31.2 58.4 L29.8 58.4 Z" fill="url(#r-skin)"/><ellipse cx="29.8" cy="59" rx="2" ry="1.1" fill="#f06cb4"/>` },
            { id: 'dress', pivot: [32, 52], svg: `
                <path d="M29.6 31 C31 32.6 33.4 32.6 34.4 31 L35 38 C34 40 30 40 29 38 Z" fill="url(#r-dress)"/>
                <path d="M29.2 38 C26 42 24.4 47 24 52 L27 50.6 L29 53.4 L31.6 51.4 L34 53.8 L36 51.4 L38.4 53 L40.4 51.6 C39.4 46.6 37.6 42 34.8 38 Z" fill="url(#r-dress)"/>`,
              over: `<path d="M29.2 38.2 Q32 39.6 34.8 38.2" stroke="#ffe7a1" stroke-width="1.2" fill="none"/>` },
            { id: 'head', pivot: [32, 31], svg: `
                <path d="M30.6 28 L33.4 28 L33.4 31.4 L30.6 31.4 Z" fill="url(#r-skin)"/>
                <path d="M33 21 C33 33 38 38 40 41 L33 41 C31 36 30 30 30 24 Z" fill="url(#r-hair)"/>
                <ellipse cx="31" cy="22.6" rx="7.2" ry="8" fill="url(#r-skin)"/>
                <path d="M23.8 22.4 L22.6 24.4 L24 24.8" fill="url(#r-skin)" stroke-width="1"/>
                <circle cx="37" cy="11.4" r="3.8" fill="url(#r-hair)"/>
                <path d="M24.4 21 C24 14.4 28 12.4 32 12.4 C37.6 12.4 40.6 16 39 24.6 C38.4 28 36.6 30.2 35.2 29.8 C36 25.4 35.2 21.4 33 18.6 C30 19.6 27 20 24.4 21 Z" fill="url(#r-hair)"/>`,
              over: `<path d="M24.6 27.6 Q26 28.4 27.2 27.6" stroke="#c0565e" stroke-width="1" fill="none" stroke-linecap="round"/>
                     <ellipse cx="29.6" cy="26" rx="1.8" ry="1.1" fill="#ff8fa8" opacity=".5"/>`,
              eyes: { open: `<ellipse cx="26.6" cy="23.4" rx="1.4" ry="2" fill="url(#r-iris)" stroke="${FR}" stroke-width=".8"/><circle cx="26.2" cy="22.7" r=".55" fill="#fff"/><path d="M25.4 21.4 l-.9 -.6" stroke="${FR}" stroke-width=".7" stroke-linecap="round"/>`,
                      shut: `<path d="M25 23.6 Q26.6 25 28.2 23.6" stroke="${FR}" stroke-width="1" fill="none" stroke-linecap="round"/>` } },
            { id: 'wingR', pivot: [35, 31], under: rWing('R'), svg: '' },
            { id: 'wand', pivot: [31, 32.5], svg: `
                <path d="M32 31.6 C29 34 27.4 36.6 26.4 39 L27.8 39.6 C28.8 37.6 30.6 35.4 33 33.6 Z" fill="url(#r-skin)"/>
                <path d="M27 39 L19 40" stroke-width="2.4"/><path d="M27 39 L19 40" stroke="#e9d9ff" stroke-width="1"/>${R_STAR(17, 40)}` },
        ],
    },
    back: {
        feet: [32, 60], poses: FAIRY_POSES_FACING,
        parts: [
            { id: 'legL', pivot: [30, 52], svg: `<path d="M29.2 51 L30.8 51 L30.4 58.4 L29 58.4 Z" fill="url(#r-skin)"/><ellipse cx="29.4" cy="59" rx="1.8" ry="1.1" fill="#f06cb4"/>` },
            { id: 'legR', pivot: [34, 52], svg: `<path d="M33.2 51 L34.8 51 L35 58.4 L33.6 58.4 Z" fill="url(#r-skin)"/><ellipse cx="34.6" cy="59" rx="1.8" ry="1.1" fill="#f06cb4"/>` },
            { id: 'wand', pivot: [28.6, 32], svg: `
                <path d="M28.8 31.6 C26.4 34 25 37 24.4 39.6 L25.8 40.2 C26.6 37.6 28 35.4 29.6 33.4 Z" fill="url(#r-skin)"/>
                <path d="M25 39.6 L18 30.4" stroke-width="2.4"/><path d="M25 39.6 L18 30.4" stroke="#e9d9ff" stroke-width="1"/>${R_STAR(16.6, 28.4)}` },
            { id: 'armR', pivot: [35.4, 32], svg: `<path d="M35.2 31.6 C37.6 34 38.6 38 38.4 41.6 L37 41.6 C36.8 38.4 36 35.4 34.4 33.4 Z" fill="url(#r-skin)"/>` },
            { id: 'dress', pivot: [32, 52], svg: `
                <path d="M28.6 31 C30 32 34 32 35.4 31 L36 38 C35 40 29 40 28 38 Z" fill="url(#r-dress)"/>
                <path d="M28.4 38 C25 42 23 47 22.4 52 L25.6 50.6 L27.4 53.4 L30 51.4 L32 54 L34 51.4 L36.6 53.4 L38.4 50.6 L41.6 52 C41 47 39 42 35.6 38 Z" fill="url(#r-dress)"/>`,
              over: `<path d="M24.4 49 Q32 51 39.6 49" stroke="#ffb3dd" stroke-width=".8" fill="none"/>` },
            { id: 'head', pivot: [32, 31], svg: `
                <ellipse cx="32" cy="22.6" rx="7.6" ry="8.2" fill="url(#r-hair)"/>
                <path d="M24.6 24 C23.6 32 24.6 38 27 41 L37 41 C39.4 38 40.4 32 39.4 24 Z" fill="url(#r-hair)"/>
                <circle cx="32" cy="10" r="3.8" fill="url(#r-hair)"/>`,
              over: `<path d="M28 18 q-1 10 0.4 21 M36 18 q1 10 -0.4 21" stroke="#e0a93a" stroke-width=".7" fill="none" stroke-linecap="round"/>` },
            { id: 'wingL', pivot: [31, 31], under: rWing('L'), svg: '' },
            { id: 'wingR', pivot: [33, 31], under: rWing('R'), svg: '' },
        ],
    },
};
