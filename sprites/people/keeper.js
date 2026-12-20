/* =====================================================================
   THE KEEPER  (cute + realistic, 4 directions)
   You! An explorer with a wide sun hat, a green shirt and a big backpack.
   Special move: Feed, the Keeper swings a food bucket forward and
   scatters food for the creatures.
   ===================================================================== */

FX.feedbits = (x, y, s = 1) => [[-6, -2, '#f2b84b'], [-2, -6, '#ff8a3d'], [3, -3, '#8fdc5a'], [6, -7, '#f2b84b'], [0, 1, '#ff8a3d'], [-5, 3, '#8fdc5a']]
    .map(([dx, dy, c]) => `<circle cx="${x + dx * s}" cy="${y + dy * s}" r="${1.3 * s}" fill="${c}" stroke="#2b2140" stroke-width=".6"/>`).join('');

RIG_DEFS += `
  <linearGradient id="r-keepshirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ac888"/><stop offset=".6" stop-color="#2f9a5e"/><stop offset="1" stop-color="#1f6a40"/></linearGradient>
  <linearGradient id="r-khaki" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8b088"/><stop offset="1" stop-color="#8a7250"/></linearGradient>
  <linearGradient id="r-strawhat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8dc8a"/><stop offset="1" stop-color="#c8983a"/></linearGradient>
  <linearGradient id="r-leather" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8784a"/><stop offset="1" stop-color="#6e3e1e"/></linearGradient>`;

// a wide sun hat, sized to the head (k = 1 for a head of radius 9.5)
const SUN_HAT = (cx, g, view) => {
    const { P, st } = g, k = P.R / 9.5, H = P.H - (st.hatLift || 0), R = P.R, sh = view === 'side' ? -1.5 : 0;
    return `<path d="M${cx + sh - R - 7 * k} ${H - 3 * k} C${cx + sh - R - k} ${H - 6.6 * k} ${cx + sh + R + k} ${H - 6.6 * k} ${cx + sh + R + 7 * k} ${H - 3 * k} C${cx + sh + R + 3 * k} ${H - 0.6 * k} ${cx + sh - R - 3 * k} ${H - 0.6 * k} ${cx + sh - R - 7 * k} ${H - 3 * k} Z" fill="${st.hatBrim}"/>
        <path d="M${cx - 9 * k} ${H - 4.6 * k} C${cx - 9 * k} ${H - 14 * k} ${cx + 9 * k} ${H - 14 * k} ${cx + 9 * k} ${H - 4.6 * k} Z" fill="${st.hat}"/>
        <path d="M${cx - 8.6 * k} ${H - 6.8 * k} H${cx + 8.6 * k}" stroke="${st.hatBand}" stroke-width="${2.6 * k}"/>`;
};
const KEEPER_OUTFIT = {
    hat: SUN_HAT,
    hairFront: (cx, g, view) => {
        const { P, st } = g, H = P.H, R = P.R;
        return view === 'side'
            ? `<path d="M${cx + 1} ${H - 5} C${cx + R + 1} ${H - 6} ${cx + R + 1} ${H + 3} ${cx + R - 1.6} ${H + 5.6} C${cx + 3} ${H + 2} ${cx + 3} ${H - 2} ${cx + 1} ${H - 5} Z" fill="${st.hair}"/>`
            : `<path d="M${cx - R} ${H + 1} C${cx - R} ${H - 4} ${cx - R + 2} ${H - 5} ${cx - R + 4.4} ${H - 5} L${cx - R + 3} ${H + 1.4} Z M${cx + R} ${H + 1} C${cx + R} ${H - 4} ${cx + R - 2} ${H - 5} ${cx + R - 4.4} ${H - 5} L${cx + R - 3} ${H + 1.4} Z" fill="${st.hair}"/>`;
    },
    hairBack: (cx, g) => `<path d="M${cx - g.P.R} ${g.P.H + 1} C${cx - g.P.R} ${g.P.H - g.P.R} ${cx + g.P.R} ${g.P.H - g.P.R} ${cx + g.P.R} ${g.P.H + 1} C${cx + g.P.R - 2} ${g.P.H + g.P.R * 0.7} ${cx - g.P.R + 2} ${g.P.H + g.P.R * 0.7} ${cx - g.P.R} ${g.P.H + 1} Z" fill="${g.st.hair}"/>`,
    torsoFront: (g) => {
        const { P, st } = g, S = P.S, B = P.B, W = P.W;
        return `<path d="M${32 - 4} ${S - 1} L32 ${S + 6} L${32 + 4} ${S - 1} Z" fill="${st.collar}" stroke-width="1.6"/>
            <path d="M${32 - W + 2} ${S + 1} L${32 - W + 3} ${B}  M${32 + W - 2} ${S + 1} L${32 + W - 3} ${B}" stroke="${st.strap}" stroke-width="2.4"/>${st.shirtFront || ''}`;
    },
    backSide: (g) => {
        const { P, st } = g, S = P.S, W = P.W * 0.72;
        return `<rect x="${32 + W - 3}" y="${S}" width="9" height="${P.B - S - 1}" rx="3" fill="${st.pack}"/><path d="M${32 + W - 2} ${S + 4} h7" stroke="${g.L}" stroke-width="1.2"/>`;
    },
    torsoSide: (g) => `<path d="M${32 + 2} ${g.P.S} L${32 + 3} ${g.P.B - 2}" stroke="${g.st.strap}" stroke-width="2.4"/>`,
    backBack: (g) => {
        const { P, st } = g, S = P.S, h = P.B - S - 1;
        return `<rect x="${32 - 7}" y="${S + 1}" width="14" height="${h}" rx="4" fill="${st.pack}"/>
            <path d="M${32 - 7} ${S + 6} C${32 - 4} ${S + 8} ${32 + 4} ${S + 8} ${32 + 7} ${S + 6}" fill="none" stroke-width="1.4"/>
            <rect x="${32 - 4}" y="${S + 9}" width="8" height="${h - 11}" rx="2" fill="${st.packPocket}" stroke-width="1.2"/>
            <circle cx="32" cy="${S + 7.4}" r="1.1" fill="#e0b84a" stroke-width=".8"/>`;
    },
};
const KEEPER_BUCKET = {
    onlyIn: ['Feed'],
    svg: (hx, hy, view, g) => `<path d="M${hx - 4} ${hy + 1.4} Q${hx} ${hy - 3.6} ${hx + 4} ${hy + 1.4}" stroke="${g.L}" stroke-width="1.2" fill="none"/>
        <path d="M${hx - 4.4} ${hy + 1.6} L${hx + 4.4} ${hy + 1.6} L${hx + 3.4} ${hy + 8.6} L${hx - 3.4} ${hy + 8.6} Z" fill="${g.st.bucket}" stroke-width="1.6"/>
        <ellipse cx="${hx}" cy="${hy + 2}" rx="3.6" ry="1.1" fill="#f2b84b" stroke-width=".8"/>`,
};
const KEEPER_FEED_SIDE = [
    { parts: { armF: { r: 20 } } },
    { body: { dy: -1 }, parts: { armF: { r: 70 }, head: { r: 3 } }, fx: [['feedbits', 12, 44, 0.8]] },
    { parts: { armF: { r: 50 } }, fx: [['feedbits', 10, 55, 1]] },
    { parts: { armF: { r: 6 } }, blink: true, fx: [['feedbits', 8, 59, 0.7], ['sparkle', 10, 40, '#ffe66d', 0.7]] },
];
const KEEPER_FEED_FRONT = [
    { parts: { armR: { r: -20 } } },
    { body: { dy: -1 }, parts: { armR: { r: -60 }, head: { r: -3 } }, fx: [['feedbits', 52, 42, 0.8]] },
    { parts: { armR: { r: -45 } }, fx: [['feedbits', 52, 55, 1]] },
    { parts: { armR: { r: -6 } }, blink: true, fx: [['feedbits', 54, 59, 0.7], ['sparkle', 50, 38, '#ffe66d', 0.7]] },
];
const KEEPER_FEED_BACK = KEEPER_FEED_FRONT.map(f => ({ ...f, parts: Object.fromEntries(Object.entries(f.parts).map(([k, v]) => [k, { ...v, r: -(v.r || 0) }])),
    fx: (f.fx || []).map(([n, x, ...rest]) => [n, 64 - x, ...rest]) }));
const KEEPER_POSES = (side) => side
    ? Object.assign({}, PERSON_SIDE, { Feed: KEEPER_FEED_SIDE })
    : Object.assign({}, PERSON_FACING, { Feed: KEEPER_FEED_FRONT });

/* ---------- CUTE keeper ---------- */
const KPC = '#2b2140';
RIGS.keeper = { name: 'Keeper', color: '#2fa866', special: 'Feed', feet: [32, 58], parts: [], poses: KEEPER_POSES(true) };
RIGS.keeper.views = makePerson({
    line: KPC, shape: 'cute', outfit: KEEPER_OUTFIT, tool: KEEPER_BUCKET,
    sidePoses: KEEPER_POSES(true), facingPoses: KEEPER_POSES(false), backPoses: Object.assign({}, PERSON_FACING, { Feed: KEEPER_FEED_BACK }),
    skin: 'url(#v-ffd2ad)', shirt: 'url(#v-3fbf6b)', sleeve: '#3fbf6b', sleeveFar: '#2f8a50', pants: '#6b5a3a', pantsFar: '#4e4128', shoe: 'url(#v-6b4226)',
    hair: '#6b4226', hat: 'url(#v-ffd34d)', hatBrim: 'url(#v-f2b84b)', hatBand: '#9a5d2e', collar: '#f3dcc0', strap: '#6b4226',
    pack: 'url(#v-9c5a2e)', packPocket: 'url(#v-b86b3a)', bucket: 'url(#v-aab6c8)',
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="1.7" ry="2" fill="${KPC}"/><circle cx="${x + 0.5}" cy="${y - 0.7}" r=".6" fill="#fff"/>`,
    faceFront: (cx, ex, ey) => `<circle cx="${cx - ex - 2.4}" cy="${ey + 3.2}" r="1.8" fill="#ff9fb0" opacity=".6"/><circle cx="${cx + ex + 2.4}" cy="${ey + 3.2}" r="1.8" fill="#ff9fb0" opacity=".6"/>`,
    faceSide: (cx, ex, ey) => `<circle cx="${cx - 1}" cy="${ey + 3.2}" r="1.8" fill="#ff9fb0" opacity=".6"/>`,
});

/* ---------- REALISTIC keeper ---------- */
const KPR = '#3a2416';
RIGS['keeper-real'] = { name: 'Keeper', style: 'Realistic', color: '#2f9a5e', special: 'Feed', outline: KPR, stroke: 1.6, feet: [32, 58], parts: [], poses: KEEPER_POSES(true) };
RIGS['keeper-real'].views = makePerson({
    line: KPR, shape: 'real', hatLift: 1.4, outfit: KEEPER_OUTFIT, tool: KEEPER_BUCKET,
    sidePoses: KEEPER_POSES(true), facingPoses: KEEPER_POSES(false), backPoses: Object.assign({}, PERSON_FACING, { Feed: KEEPER_FEED_BACK }),
    skin: 'url(#r-skin)', shirt: 'url(#r-keepshirt)', sleeve: '#2f9a5e', sleeveFar: '#1f6a40', pants: 'url(#r-khaki)', pantsFar: '#7a6444', shoe: 'url(#r-boot)',
    hair: 'url(#r-hairbrown)', hat: 'url(#r-strawhat)', hatBrim: 'url(#r-strawhat)', hatBand: '#7a4424', collar: '#f3e6d0', strap: '#5a3418',
    pack: 'url(#r-leather)', packPocket: '#8a5430', bucket: 'url(#r-steel)',
    shirtFront: `<path d="M27 40 h3 v3 h-3 Z M34 40 h3 v3 h-3 Z" fill="#2a7a4a" stroke-width=".7"/>`,
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="1.1" ry="1.3" fill="#2a1c10"/><circle cx="${x + 0.35}" cy="${y - 0.5}" r=".35" fill="#fff"/>`,
    faceFront: (cx, ex, ey) => `<path d="M${cx - ex - 1.6} ${ey - 2.4} q1.6 -1 3.2 0 M${cx + ex - 1.6} ${ey - 2.4} q1.6 -1 3.2 0" stroke="#5a3a20" stroke-width=".9" fill="none" stroke-linecap="round"/>
        <path d="M${cx} ${ey + 0.6} q-.8 1.6 .4 2" stroke="#c08a62" stroke-width=".8" fill="none" stroke-linecap="round"/>`,
    faceSide: (cx, ex, ey) => `<path d="M${cx - ex - 2.6} ${ey - 2.4} q1.6 -1 3 0" stroke="#5a3a20" stroke-width=".9" fill="none" stroke-linecap="round"/>`,
});
