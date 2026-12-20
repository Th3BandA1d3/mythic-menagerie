/* =====================================================================
   GUESTS  (cute + realistic, 4 directions)
   Park visitors, built with the same person maker as the Keeper and Fern.
   The game gives every guest random skin, hair, shirt (+ --sleeve, --sleeve-far) and hat (--hat) colors, so
   those paints are written as var(--skin, default): the sheet uses the
   default color, and the game can swap in its own.
     guest-a: short hair      special: Cheer (jumps with arms up, hearts)
     guest-b: long hair       special: Photo (snaps a picture, flash!)
     guest-c: sun cap         special: Snack (licks an ice cream cone)
   ===================================================================== */

FX.heart = (x, y, s = 1, c = '#ff5a7a') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 2.6 C-4 -0.4 -4 -4 -1.6 -4 C-0.6 -4 0 -3.2 0 -2.4 C0 -3.2 0.6 -4 1.6 -4 C4 -4 4 -0.4 0 2.6 Z" fill="${c}" stroke="#2b2140" stroke-width=".8"/>`;
FX.flash = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="6" fill="#fffbe0" opacity=".7"/>
    <path d="M0 -9 L1.4 -1.4 L9 0 L1.4 1.4 L0 9 L-1.4 1.4 L-9 0 L-1.4 -1.4 Z" fill="#ffffff" stroke="#f2b84b" stroke-width=".8"/></g>`;

RIG_DEFS += `
  <linearGradient id="r-jeans" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6c94"/><stop offset="1" stop-color="#2e3a58"/></linearGradient>
  <linearGradient id="r-teegreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7ed8a8"/><stop offset="1" stop-color="#2f9a68"/></linearGradient>
  <linearGradient id="r-teepink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffa8d8"/><stop offset="1" stop-color="#d0509a"/></linearGradient>
  <linearGradient id="r-teeblue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ab8f0"/><stop offset="1" stop-color="#2a5aa8"/></linearGradient>
  <linearGradient id="r-capyellow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8d27a"/><stop offset="1" stop-color="#c8902e"/></linearGradient>
  <linearGradient id="r-sneaker" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b8c0cc"/></linearGradient>`;

/* ---------- hairstyles ---------- */
const SHORT_HAIR = {
    hairFront: (cx, g, view) => {
        const { P, st } = g, H = P.H, R = P.R;
        if (view === 'side') return `<path d="M${cx - R + 0.6} ${H - 1} C${cx - R} ${H - R - 1} ${cx + R + 1.4} ${H - R - 1} ${cx + R + 1.2} ${H + 1} C${cx + R + 1} ${H + R - 3} ${cx + R - 2} ${H + R - 1} ${cx + 3} ${H + R - 2.4} C${cx + 4} ${H + 3} ${cx + 2} ${H - 1} ${cx - 1} ${H - 3} C${cx - 4} ${H - 3.6} ${cx - 7} ${H - 2.4} ${cx - R + 0.6} ${H - 1} Z" fill="${st.hair}"/>`;
        return `<path d="M${cx - R - 0.6} ${H + 1} C${cx - R - 1.6} ${H - R - 1} ${cx + R + 1.6} ${H - R - 1} ${cx + R + 0.6} ${H + 1} C${cx + R - 3} ${H - 4.4} ${cx + 4} ${H - 6} ${cx - 1} ${H - 5} C${cx - 5} ${H - 4.4} ${cx - R + 3} ${H - 2.6} ${cx - R - 0.6} ${H + 1} Z" fill="${st.hair}"/>`;
    },
    hairBack: (cx, g) => {
        const { P, st } = g, H = P.H, R = P.R;
        return `<path d="M${cx - R - 0.6} ${H + 2} C${cx - R - 1.4} ${H - R - 1} ${cx + R + 1.4} ${H - R - 1} ${cx + R + 0.6} ${H + 2} C${cx + R} ${H + R - 2} ${cx - R} ${H + R - 2} ${cx - R - 0.6} ${H + 2} Z" fill="${st.hair}"/>`;
    },
};
const LONG_HAIR = {
    // long hair hangs behind the body when facing the screen
    backFront: (g) => {
        const { P, st } = g, cx = 32, H = P.H, R = P.R, S = P.S;
        return `<path d="M${cx - R - 2} ${H} C${cx - R - 3} ${S + 6} ${cx - R} ${S + 9} ${cx - 4} ${S + 9} L${cx + 4} ${S + 9} C${cx + R} ${S + 9} ${cx + R + 3} ${S + 6} ${cx + R + 2} ${H} Z" fill="${st.hair}"/>`;
    },
    hairBehind: (cx, g, view) => {
        const { P, st } = g, H = P.H, R = P.R;
        if (view === 'side') return `<path d="M${cx - 1} ${H - R + 1} C${cx + R + 3} ${H - R} ${cx + R + 4} ${H + R} ${cx + R + 2} ${H + R + 7} C${cx + 5} ${H + R + 6} ${cx + 2} ${H + 4} ${cx - 1} ${H - R + 1} Z" fill="${st.hair}"/>`;
        return `<path d="M${cx - R - 2.4} ${H - 2} C${cx - R - 3.2} ${H + R} ${cx - R + 1} ${H + R + 2} ${cx - R + 4} ${H + R} L${cx + R - 4} ${H + R} C${cx + R - 1} ${H + R + 2} ${cx + R + 3.2} ${H + R} ${cx + R + 2.4} ${H - 2} Z" fill="${st.hair}"/>`;
    },
    hairFront: (cx, g, view) => {
        const { P, st } = g, H = P.H, R = P.R;
        if (view === 'side') return `<path d="M${cx - R + 0.6} ${H - 1.4} C${cx - R + 1} ${H - R - 0.8} ${cx + R + 1.4} ${H - R} ${cx + R + 1.4} ${H + 1} C${cx + R + 1.4} ${H + R - 1} ${cx + R - 2} ${H + R + 1} ${cx + 2} ${H + R - 0.4} C${cx + 3.4} ${H + 5} ${cx + 1} ${H + 1} ${cx - 1} ${H - 2.6} C${cx - 4} ${H - 3.4} ${cx - 7} ${H - 2.4} ${cx - R + 0.6} ${H - 1.4} Z" fill="${st.hair}"/>`;
        // bangs with a part on one side
        return `<path d="M${cx - R} ${H + 0.6} C${cx - R - 0.6} ${H - R - 1.4} ${cx + R + 0.6} ${H - R - 1.4} ${cx + R} ${H + 0.6} C${cx + R - 2} ${H - 3} ${cx + 4} ${H - 4.4} ${cx + 2} ${H - 7} C${cx} ${H - 3.4} ${cx - 5} ${H - 3} ${cx - R} ${H + 0.6} Z" fill="${st.hair}"/>`;
    },
    hairBack: (cx, g) => {
        const { P, st } = g, H = P.H, R = P.R, S = P.S;
        return `<path d="M${cx - R - 1} ${H + 1} C${cx - R - 1.6} ${H - R - 1} ${cx + R + 1.6} ${H - R - 1} ${cx + R + 1} ${H + 1} C${cx + R + 2.6} ${S + 4} ${cx + R} ${S + 9} ${cx} ${S + 9} C${cx - R} ${S + 9} ${cx - R - 2.6} ${S + 4} ${cx - R - 1} ${H + 1} Z" fill="${st.hair}"/>`;
    },
};

/* ---------- specials ---------- */
const flipPoses = (frames) => frames.map(f => ({ ...f, parts: Object.fromEntries(Object.entries(f.parts || {}).map(([k, v]) => [k, { ...v, r: -(v.r || 0) }])),
    fx: (f.fx || []).map(([n, x, ...rest]) => [n, 64 - x, ...rest]) }));
const CHEER_FRONT = [
    { body: { sy: 0.92, sx: 1.04 }, parts: { armL: { r: 20 }, armR: { r: -20 } } },
    { body: { dy: -8 }, parts: { armL: { r: 155 }, armR: { r: -155 }, legL: { dy: -1.5 }, legR: { dy: -1.5 } }, fx: [['heart', 12, 14, 0.9], ['heart', 52, 10, 0.8, '#ff8ccf']] },
    { body: { dy: -4 }, parts: { armL: { r: 140 }, armR: { r: -140 } }, fx: [['heart', 10, 8, 1], ['heart', 54, 4, 0.9, '#ff8ccf']] },
    { body: { sy: 0.97 }, parts: { armL: { r: 30 }, armR: { r: -30 } }, blink: true, fx: [['heart', 32, 2, 1.1]] },
];
const CHEER_SIDE = [
    { body: { sy: 0.92, sx: 1.04 }, parts: { armF: { r: -20 }, armB: { r: -14 } } },
    { body: { dy: -8 }, parts: { armF: { r: 128 }, armB: { r: 212 }, legF: { r: 12 }, legB: { r: -10 } }, fx: [['heart', 10, 14, 0.9], ['heart', 50, 10, 0.8, '#ff8ccf']] },
    { body: { dy: -4 }, parts: { armF: { r: 118 }, armB: { r: 204 } }, fx: [['heart', 8, 8, 1], ['heart', 52, 4, 0.9, '#ff8ccf']] },
    { body: { sy: 0.97 }, parts: { armF: { r: 20 }, armB: { r: 14 } }, blink: true, fx: [['heart', 26, 2, 1.1]] },
];
const PHOTO_FRONT = [
    { parts: { armR: { r: 80 } } },
    { parts: { armR: { r: 145 } } },
    { parts: { armR: { r: 145 } }, fx: [['flash', 32, 24, 1.1]] },
    { parts: { armR: { r: 40 }, head: { r: 4 } }, blink: true, fx: [['sparkle', 50, 14, '#ffe66d', 0.7]] },
];
const PHOTO_SIDE = [
    { parts: { armF: { r: 80 } } },
    { parts: { armF: { r: 146 } } },
    { parts: { armF: { r: 146 } }, fx: [['flash', 14, 24, 1.1]] },
    { parts: { armF: { r: 40 }, head: { r: -3 } }, blink: true, fx: [['sparkle', 8, 14, '#ffe66d', 0.7]] },
];
const PHOTO_BACK = [
    { parts: { armR: { r: -80 } } },
    { parts: { armR: { r: -142 } } },
    { parts: { armR: { r: -142 } }, fx: [['flash', 32, 10, 1.1]] },
    { parts: { armR: { r: -40 }, head: { r: -4 } }, fx: [['sparkle', 14, 14, '#ffe66d', 0.7]] },
];
const CAMERA = {
    onlyIn: ['Photo'],
    svg: (hx, hy, view, g) => `<rect x="${hx - 4}" y="${hy - 2.6}" width="8" height="5.6" rx="1.2" fill="#3a3a48" stroke-width="1.2"/>
        <circle cx="${hx}" cy="${hy + 0.2}" r="1.8" fill="#8fd3ff" stroke-width=".8"/><rect x="${hx - 3}" y="${hy - 3.8}" width="2.4" height="1.4" fill="#3a3a48" stroke-width=".6"/>`,
};
const guestPoses = (name, front, side, back) => ({
    side: Object.assign({}, PERSON_SIDE, { [name]: side }),
    front: Object.assign({}, PERSON_FACING, { [name]: front }),
    back: Object.assign({}, PERSON_FACING, { [name]: back }),
});
const CHEER = guestPoses('Cheer', CHEER_FRONT, CHEER_SIDE, flipPoses(CHEER_FRONT));
const PHOTO = guestPoses('Photo', PHOTO_FRONT, PHOTO_SIDE, PHOTO_BACK);

/* ---------- paints ---------- */
const GSC = '#2b2140', GSR = '#3a2238';
const CUTE_GUEST = (shirt, hair, sl, slFar) => ({
    line: GSC, shape: 'cute',
    skin: 'var(--skin, url(#v-ffd2ad))', shirt: `var(--shirt, ${shirt})`, sleeve: `var(--sleeve, ${sl})`, sleeveFar: `var(--sleeve-far, ${slFar})`,
    pants: '#3b4a6b', pantsFar: '#2c3852', shoe: 'url(#v-ffffff)', hair: `var(--hair, ${hair})`,
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="1.7" ry="2" fill="${GSC}"/><circle cx="${x + 0.5}" cy="${y - 0.7}" r=".6" fill="#fff"/>`,
    faceFront: (cx, ex, ey) => `<circle cx="${cx - ex - 2.4}" cy="${ey + 3.2}" r="1.8" fill="#ff9fb0" opacity=".6"/><circle cx="${cx + ex + 2.4}" cy="${ey + 3.2}" r="1.8" fill="#ff9fb0" opacity=".6"/>`,
    faceSide: (cx, ex, ey) => `<circle cx="${cx - 1}" cy="${ey + 3.2}" r="1.8" fill="#ff9fb0" opacity=".6"/>`,
});
const REAL_GUEST = (shirt, hair, sl, slFar) => ({
    line: GSR, shape: 'real',
    skin: 'var(--skin, url(#r-skin))', shirt: `var(--shirt, ${shirt})`, sleeve: `var(--sleeve, ${sl})`, sleeveFar: `var(--sleeve-far, ${slFar})`,
    pants: 'url(#r-jeans)', pantsFar: '#2e3a58', shoe: 'url(#r-sneaker)', hair: `var(--hair, ${hair})`,
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="1.1" ry="1.3" fill="#2a1c10"/><circle cx="${x + 0.35}" cy="${y - 0.5}" r=".35" fill="#fff"/>`,
    faceFront: (cx, ex, ey) => `<path d="M${cx - ex - 1.6} ${ey - 2.4} q1.6 -1 3.2 0 M${cx + ex - 1.6} ${ey - 2.4} q1.6 -1 3.2 0" stroke="#4a3020" stroke-width=".9" fill="none" stroke-linecap="round"/>
        <path d="M${cx} ${ey + 0.6} q-.8 1.6 .4 2" stroke="#c08a62" stroke-width=".8" fill="none" stroke-linecap="round"/>`,
    faceSide: (cx, ex, ey) => `<path d="M${cx - ex - 2.6} ${ey - 2.4} q1.6 -1 3 0" stroke="#4a3020" stroke-width=".9" fill="none" stroke-linecap="round"/>`,
});
const makeGuestRig = (base, outfit, poses, tool) => {
    const views = makePerson(Object.assign(base, { outfit, tool, sidePoses: poses.side, facingPoses: poses.front, backPoses: poses.back }));
    // no hat, so the cute guests come out a touch short: scale up 3% to match the set
    if (base.shape === 'cute') Object.values(views).forEach(v => { v.scale = 1.03; });
    return views;
};

/* ---------- guest A: short hair, Cheer ---------- */
RIGS['guest-a'] = { name: 'Guest (short hair)', color: '#4cc38a', special: 'Cheer', feet: [32, 58], parts: [], poses: CHEER.side };
RIGS['guest-a'].views = makeGuestRig(CUTE_GUEST('url(#v-56d27f)', '#5a3520', '#56d27f', '#3a9a5c'), SHORT_HAIR, CHEER);
RIGS['guest-a-real'] = { name: 'Guest (short hair)', style: 'Realistic', color: '#2f9a68', special: 'Cheer', outline: GSR, stroke: 1.6, feet: [32, 58], parts: [], poses: CHEER.side };
RIGS['guest-a-real'].views = makeGuestRig(REAL_GUEST('url(#r-teegreen)', 'url(#r-hairbrown)', '#4fb882', '#2a7a52'), SHORT_HAIR, CHEER);

/* ---------- guest B: long hair, Photo ---------- */
RIGS['guest-b'] = { name: 'Guest (long hair)', color: '#ff7ac8', special: 'Photo', feet: [32, 58], parts: [], poses: PHOTO.side };
RIGS['guest-b'].views = makeGuestRig(CUTE_GUEST('url(#v-ff7ac8)', '#2b2140', '#ff7ac8', '#c8559a'), LONG_HAIR, PHOTO, CAMERA);
RIGS['guest-b-real'] = { name: 'Guest (long hair)', style: 'Realistic', color: '#d0509a', special: 'Photo', outline: GSR, stroke: 1.6, feet: [32, 58], parts: [], poses: PHOTO.side };
RIGS['guest-b-real'].views = makeGuestRig(REAL_GUEST('url(#r-teepink)', '#2a1c24', '#e470b4', '#a83e7c'), LONG_HAIR, PHOTO, CAMERA);

/* ---------- guest C: sun cap, Snack ---------- */
// a cap with a visor, like the in-game guest: dome on top, visor out front
const SUN_CAP = (cx, g, view) => {
    const { P, st } = g, k = P.R / 9.5, H = P.H - (st.hatLift || 0), R = P.R;
    const shade = (d) => `<path d="${d}" fill="${st.hat}"/><path d="${d}" fill="#000" opacity=".18" stroke="none"/>`;
    const dome = (x) => `<path d="M${x - R - 0.6 * k} ${H - 1.6 * k} C${x - R - 0.6 * k} ${H - R - 4 * k} ${x + R + 0.6 * k} ${H - R - 4 * k} ${x + R + 0.6 * k} ${H - 1.6 * k} Z" fill="${st.hat}"/>
        <path d="M${x} ${H - R - 3 * k} V${H - 1.8 * k}" stroke-width=".9" opacity=".5"/><circle cx="${x}" cy="${H - R - 2.6 * k}" r="${1.2 * k}" fill="${st.hat}" stroke-width="1"/>`;
    if (view === 'side') return dome(cx + 0.6) + shade(`M${cx - R + 1.4} ${H - 3.6 * k} L${cx - R - 6.6 * k} ${H - 3 * k} Q${cx - R - 8.4 * k} ${H - 0.6 * k} ${cx - R - 5.4 * k} ${H + 0.6 * k} L${cx - R + 1.8} ${H + 0.2 * k} Z`);
    if (view === 'back') return dome(cx) + `<path d="M${cx - 2.6 * k} ${H - 1.7 * k} Q${cx} ${H - 4.6 * k} ${cx + 2.6 * k} ${H - 1.7 * k}" fill="${st.skin}" stroke-width="1"/>`;
    return dome(cx) + shade(`M${cx - R - 1.8 * k} ${H - 2.4 * k} Q${cx} ${H - 5.4 * k} ${cx + R + 1.8 * k} ${H - 2.4 * k} Q${cx + R + 0.6 * k} ${H + 0.6 * k} ${cx} ${H - 0.4 * k} Q${cx - R - 0.6 * k} ${H + 0.6 * k} ${cx - R - 1.8 * k} ${H - 2.4 * k} Z`);
};
const CAP_HAIR = { hat: SUN_CAP, hairFront: SHORT_HAIR.hairFront, hairBack: SHORT_HAIR.hairBack };
// ice cream cone: the scoop sits past the hand, so it points up when the arm is raised
const CONE = {
    onlyIn: ['Snack'],
    svg: (hx, hy) => `<path d="M${hx - 2.6} ${hy + 1.4} L${hx + 2.6} ${hy + 1.4} L${hx} ${hy - 5} Z" fill="#e0a85a" stroke-width="1.1"/>
        <path d="M${hx - 1.4} ${hy - 1} L${hx + 1.8} ${hy + 1.2} M${hx + 1.4} ${hy - 1} L${hx - 1.8} ${hy + 1.2}" stroke="#a8702e" stroke-width=".6"/>
        <circle cx="${hx}" cy="${hy + 4}" r="3.4" fill="#ffb3cf" stroke-width="1.1"/><circle cx="${hx - 1}" cy="${hy + 5}" r=".7" fill="#ff5a7a" stroke="none"/>`,
};
const SNACK_FRONT = [
    { parts: { armR: { r: 100 } } },
    { parts: { armR: { r: 140 }, head: { r: 3 } }, fx: [['sparkle', 46, 18, '#ffb3cf', 0.6]] },
    { parts: { armR: { r: 140 }, head: { r: 3 } }, blink: true, fx: [['sparkle', 48, 12, '#ffe66d', 0.7]] },
    { body: { dy: -2 }, parts: { armR: { r: 100 } }, blink: true, fx: [['heart', 32, 4, 1]] },
];
const SNACK_SIDE = [
    { parts: { armF: { r: 100 } } },
    { parts: { armF: { r: 140 }, head: { r: -3 } }, fx: [['sparkle', 10, 18, '#ffb3cf', 0.6]] },
    { parts: { armF: { r: 140 }, head: { r: -3 } }, blink: true, fx: [['sparkle', 8, 12, '#ffe66d', 0.7]] },
    { body: { dy: -2 }, parts: { armF: { r: 100 } }, blink: true, fx: [['heart', 26, 4, 1]] },
];
const SNACK = guestPoses('Snack', SNACK_FRONT, SNACK_SIDE, flipPoses(SNACK_FRONT));
const capPaint = (base, hat) => Object.assign(base, { hat: `var(--hat, ${hat})` });
RIGS['guest-c'] = { name: 'Guest (sun cap)', color: '#3d7be0', special: 'Snack', feet: [32, 58], parts: [], poses: SNACK.side };
RIGS['guest-c'].views = makeGuestRig(capPaint(CUTE_GUEST('url(#v-3d7be0)', '#a0602a', '#3d7be0', '#2a5aa8'), 'url(#v-f2b84b)'), CAP_HAIR, SNACK, CONE);
RIGS['guest-c-real'] = { name: 'Guest (sun cap)', style: 'Realistic', color: '#2a5aa8', special: 'Snack', outline: GSR, stroke: 1.6, feet: [32, 58], parts: [], poses: SNACK.side };
RIGS['guest-c-real'].views = makeGuestRig(capPaint(Object.assign(REAL_GUEST('url(#r-teeblue)', 'url(#r-hairbrown)', '#4a86d8', '#2a5aa8'), { hatLift: 1.2 }), 'url(#r-capyellow)'), CAP_HAIR, SNACK, CONE);
