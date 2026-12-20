/* =====================================================================
   FERN  (cute + realistic, 4 directions)
   Your mentor from the magic academy: a ranger hat with a fern sprig,
   an auburn braid over her shoulder, and a green ranger vest.
   Special move: Guide, she waves hello, then points the way with a
   glowing fern sprig.
   ===================================================================== */

RIG_DEFS += `
  <linearGradient id="r-auburn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d0643a"/><stop offset="1" stop-color="#7a3018"/></linearGradient>
  <linearGradient id="r-vest" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a9a64"/><stop offset="1" stop-color="#1f5a34"/></linearGradient>
  <linearGradient id="r-rangerhat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6c88e"/><stop offset="1" stop-color="#a87e42"/></linearGradient>
  <linearGradient id="r-cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#e6d8bc"/></linearGradient>`;

const FERN_SPRIG = (x, y, s = 1, flip = 1) => `<g transform="translate(${x} ${y}) scale(${s * flip} ${s})" stroke="#3f9a5a" stroke-width="1.6" stroke-linecap="round" fill="none">
    <path d="M0 0 C3 -5 7 -9 12 -11"/><path d="M2.5 -3.5 L1 -7 M5 -6.4 L4 -10 M7.6 -8.6 L7.3 -12 M3 -2.6 L6.5 -2.5 M5.5 -5.5 L9 -5.7 M8.4 -8 L11.5 -8.4"/></g>`;

// ranger hat: wide brim, dented crown, green band and a fern sprig
const RANGER_HAT = (cx, g, view) => {
    const { P, st } = g, k = P.R / 11, H = P.H - (st.hatLift || 0), R = P.R, sh = view === 'side' ? -1.5 : 0;
    const sprig = view === 'back' ? FERN_SPRIG(cx - 7 * k, H - 8 * k, 0.7 * k, -1) : FERN_SPRIG(cx + (view === 'side' ? 4 : 7) * k, H - 8 * k, 0.7 * k);
    return `<path d="M${cx + sh - R - 7 * k} ${H - 4 * k} C${cx + sh - R - k} ${H - 8.4 * k} ${cx + sh + R + k} ${H - 8.4 * k} ${cx + sh + R + 7 * k} ${H - 4 * k} C${cx + sh + R + 2 * k} ${H - 1.6 * k} ${cx + sh - R - 2 * k} ${H - 1.6 * k} ${cx + sh - R - 7 * k} ${H - 4 * k} Z" fill="${st.hatBrim}"/>
        <path d="M${cx - 10 * k} ${H - 6 * k} C${cx - 10 * k} ${H - 19 * k} ${cx + 10 * k} ${H - 19 * k} ${cx + 10 * k} ${H - 6 * k} Z" fill="${st.hat}"/>
        <path d="M${cx - 4 * k} ${H - 15.4 * k} C${cx - 1.6 * k} ${H - 13.4 * k} ${cx + 1.6 * k} ${H - 13.4 * k} ${cx + 4 * k} ${H - 15.4 * k}" fill="none" stroke-width="1.3"/>
        <path d="M${cx - 9.6 * k} ${H - 8.6 * k} H${cx + 9.6 * k}" stroke="${st.hatBand}" stroke-width="${3 * k}"/>` + sprig;
};
const FERN_OUTFIT = {
    hat: RANGER_HAT,
    // facing the screen: long hair and braid hang down her back, behind her body
    backFront: (g) => {
        const { P, st, L } = g, cx = 32, H = P.H, R = P.R, S = P.S;
        return `<path d="M${cx - R - 1} ${H + 2} C${cx - R - 2} ${S + 6} ${cx - R + 1} ${S + 9} ${cx - 4} ${S + 9} L${cx + 4} ${S + 9} C${cx + R - 1} ${S + 9} ${cx + R + 2} ${S + 6} ${cx + R + 1} ${H + 2} Z" fill="${st.hair}"/>
            <path d="M${cx + R - 3} ${S + 4} C${cx + R + 1} ${S + 8} ${cx + R + 2} ${S + 12} ${cx + R + 1} ${S + 16}" stroke="${L}" stroke-width="7" fill="none" stroke-linecap="round"/>
            <path d="M${cx + R - 3} ${S + 4} C${cx + R + 1} ${S + 8} ${cx + R + 2} ${S + 12} ${cx + R + 1} ${S + 16}" stroke="${st.braid}" stroke-width="4.6" fill="none" stroke-linecap="round"/>
            <circle cx="${cx + R + 1}" cy="${S + 16.4}" r="1.6" fill="${st.hatBand}" stroke-width="1"/>`;
    },
    // long hair behind the head, plus the braid
    hairBehind: (cx, g, view) => {
        const { P, st } = g, H = P.H, R = P.R;
        if (view === 'side') return `<path d="M${cx - 2} ${H - R + 2} C${cx + R + 3} ${H - R} ${cx + R + 4} ${H + R} ${cx + R} ${H + R + 4} C${cx + 4} ${H + R + 2} ${cx + 2} ${H + 4} ${cx - 2} ${H - R + 2} Z" fill="${st.hair}"/>
            <path d="M${cx + R - 1} ${H + R} C${cx + R + 2} ${H + R + 6} ${cx + R} ${H + R + 12} ${cx + R + 3} ${H + R + 16}" stroke="${g.L}" stroke-width="7" fill="none" stroke-linecap="round"/>
            <path d="M${cx + R - 1} ${H + R} C${cx + R + 2} ${H + R + 6} ${cx + R} ${H + R + 12} ${cx + R + 3} ${H + R + 16}" stroke="${st.braid}" stroke-width="4.6" fill="none" stroke-linecap="round"/>`;
        return `<path d="M${cx - R - 2.6} ${H - 2} C${cx - R - 3.4} ${H + R} ${cx - R + 1} ${H + R + 2} ${cx - R + 4} ${H + R} L${cx + R - 4} ${H + R} C${cx + R - 1} ${H + R + 2} ${cx + R + 3.4} ${H + R} ${cx + R + 2.6} ${H - 2} Z" fill="${st.hair}"/>`;
    },
    hairFront: (cx, g, view) => {
        const { P, st } = g, H = P.H, R = P.R;
        // side view: hair sweeps over the top and covers the back half of her head, down past her ear
        if (view === 'side') return `<path d="M${cx - R + 0.6} ${H - 1.6} C${cx - R + 1} ${H - R - 0.6} ${cx + R + 1.4} ${H - R} ${cx + R + 1.4} ${H + 1} C${cx + R + 1.4} ${H + R - 1} ${cx + R - 2} ${H + R + 1} ${cx + 2} ${H + R - 0.4} C${cx + 3.4} ${H + 5} ${cx + 1} ${H + 1} ${cx - 1} ${H - 2.4} C${cx - 4} ${H - 3.4} ${cx - 7} ${H - 2.4} ${cx - R + 0.6} ${H - 1.6} Z" fill="${st.fringe}"/>
            <path d="M${cx + 3} ${H - 3} C${cx + 6} ${H} ${cx + 7} ${H + 4} ${cx + 6} ${H + 7}" stroke="${g.L}" stroke-width=".8" fill="none" opacity=".5"/>`;
        // fringe, then the braid over her left shoulder
        return `<path d="M${cx - R + 0.6} ${H - 1.4} C${cx - R + 1.6} ${H - R + 0.6} ${cx - 2} ${H - R - 1.4} ${cx + 1} ${H - R - 0.6} C${cx + 6} ${H - R - 0.6} ${cx + R} ${H - 6} ${cx + R} ${H - 1.4} C${cx + 6} ${H - 5.4} ${cx} ${H - 6} ${cx - 4} ${H - 3.6} C${cx - 6} ${H - 2.6} ${cx - 8} ${H - 1.6} ${cx - R + 0.6} ${H - 1.4} Z" fill="${st.fringe}"/>`;
    },
    hairBack: (cx, g) => {
        const { P, st } = g, H = P.H, R = P.R;
        return `<path d="M${cx - R - 0.6} ${H + 2} C${cx - R - 1} ${H - R - 1} ${cx + R + 1} ${H - R - 1} ${cx + R + 0.6} ${H + 2} C${cx + R + 1} ${H + R + 3} ${cx - R - 1} ${H + R + 3} ${cx - R - 0.6} ${H + 2} Z" fill="${st.hair}"/>
            <path d="M${cx} ${H + R} C${cx + 2} ${H + R + 6} ${cx - 2} ${H + R + 12} ${cx} ${H + R + 18}" stroke="${g.L}" stroke-width="7" fill="none" stroke-linecap="round"/>
            <path d="M${cx} ${H + R} C${cx + 2} ${H + R + 6} ${cx - 2} ${H + R + 12} ${cx} ${H + R + 18}" stroke="${st.braid}" stroke-width="4.6" fill="none" stroke-linecap="round"/>
            <circle cx="${cx}" cy="${H + R + 18.4}" r="1.6" fill="${st.hatBand}" stroke-width="1"/>`;
    },
    torsoFront: (g) => {
        const { P, st } = g, S = P.S, B = P.B, W = P.W;
        return `<path d="M${32 - W} ${B + 1.5} C${32 - W - 1} ${S + 4} ${32 - W + 3} ${S - 1} ${32 - 3} ${S - 1} L${32 - 1.6} ${B + 1.5} Z" fill="${st.vest}"/>
            <path d="M${32 + W} ${B + 1.5} C${32 + W + 1} ${S + 4} ${32 + W - 3} ${S - 1} ${32 + 3} ${S - 1} L${32 + 1.6} ${B + 1.5} Z" fill="${st.vest}"/>
            <path d="M${32 - W + 3.6} ${S + 5} c1.4 -2.2 3.4 -2.2 3.4 0 c0 2 -2 2.6 -3.4 0 Z" fill="#8fdc5a" stroke-width=".9"/>`;
    },
    torsoSide: (g) => {
        const { P, st } = g, S = P.S, B = P.B, W = P.W * 0.72;
        return `<path d="M${32 - 1} ${S - 1} C${32 + W - 3} ${S - 1} ${32 + W + 1} ${S + 4} ${32 + W} ${B + 1.5} L${32 - 1} ${B + 1.5} Z" fill="${st.vest}"/>`;
    },
    torsoBack: (g) => {
        const { P, st } = g, S = P.S, B = P.B, W = P.W;
        return `<path d="M${32 - W} ${B + 1.5} C${32 - W - 1} ${S + 4} ${32 - W + 3} ${S - 1} 32 ${S - 1} C${32 + W - 3} ${S - 1} ${32 + W + 1} ${S + 4} ${32 + W} ${B + 1.5} Z" fill="${st.vest}"/>
            <path d="M${32 - 4} ${S + 7} c2 -3 6 -3 8 0" stroke="#8fdc5a" stroke-width="1.4" fill="none"/>`;
    },
};
const FERN_WAND = {
    onlyIn: ['Guide'],
    svg: (hx, hy, view) => FERN_SPRIG(hx - 1, hy + 1, 0.9, view === 'back' ? -1 : 1),
};
const FERN_GUIDE_FRONT = [
    { parts: { armR: { r: -150 } }, fx: [['sparkle', 50, 12, '#ffe66d', 0.6]] },
    { parts: { armR: { r: -165 }, head: { r: 4 } } },
    { parts: { armR: { r: -90 } }, fx: [['glow', 56, 38, 6, '#d8ffb0', 0.8], ['sparkle', 58, 32, '#8fdc5a']] },
    { parts: { armR: { r: -90 } }, blink: true, fx: [['trail', 58, 36, '#d8ffb0'], ['sparkle', 60, 28, '#ffe66d', 0.7]] },
];
const FERN_GUIDE_SIDE = [
    { parts: { armF: { r: 150 } }, fx: [['sparkle', 22, 6, '#ffe66d', 0.6]] },
    { parts: { armF: { r: 165 }, head: { r: -3 } } },
    { parts: { armF: { r: 90 } }, fx: [['glow', 12, 38, 6, '#d8ffb0', 0.8], ['sparkle', 8, 32, '#8fdc5a']] },
    { parts: { armF: { r: 90 } }, blink: true, fx: [['trail', 8, 36, '#d8ffb0'], ['sparkle', 4, 28, '#ffe66d', 0.7]] },
];
const FERN_GUIDE_BACK = FERN_GUIDE_FRONT.map(f => ({ ...f, parts: Object.fromEntries(Object.entries(f.parts).map(([k, v]) => [k, { ...v, r: -(v.r || 0) }])),
    fx: (f.fx || []).map(([n, x, ...rest]) => [n, 64 - x, ...rest]) }));
const FERN_POSES = {
    side: Object.assign({}, PERSON_SIDE, { Guide: FERN_GUIDE_SIDE }),
    front: Object.assign({}, PERSON_FACING, { Guide: FERN_GUIDE_FRONT }),
    back: Object.assign({}, PERSON_FACING, { Guide: FERN_GUIDE_BACK }),
};

/* ---------- CUTE Fern ---------- */
const FNC = '#2b2140';
RIGS.fern = { name: 'Fern', color: '#2f7a4a', special: 'Guide', feet: [32, 58], parts: [], poses: FERN_POSES.side };
RIGS.fern.views = makePerson({
    line: FNC, shape: 'cute', outfit: FERN_OUTFIT, tool: FERN_WAND,
    sidePoses: FERN_POSES.side, facingPoses: FERN_POSES.front, backPoses: FERN_POSES.back,
    skin: 'url(#v-ffd2ad)', shirt: 'url(#v-fbf1dc)', sleeve: '#fbf1dc', sleeveFar: '#e0d4bc', pants: '#6b4a2e', pantsFar: '#4e3420', shoe: 'url(#v-5a3520)',
    hair: '#a8482a', fringe: '#b9532f', braid: '#b9532f', hat: 'url(#v-e8b86a)', hatBrim: 'url(#v-c8945e)', hatBand: '#2f7a4a', vest: 'url(#v-3f9a5a)',
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="1.8" ry="2.2" fill="${FNC}"/><circle cx="${x + 0.6}" cy="${y - 0.8}" r=".7" fill="#fff"/>`,
    faceFront: (cx, ex, ey) => `<path d="M${cx - ex - 2.2} ${ey - 3.4} Q${cx - ex} ${ey - 4.6} ${cx - ex + 2.2} ${ey - 3.4} M${cx + ex - 2.2} ${ey - 3.4} Q${cx + ex} ${ey - 4.6} ${cx + ex + 2.2} ${ey - 3.4}" stroke="#8a3a20" stroke-width="1.2" fill="none" stroke-linecap="round"/>
        <circle cx="${cx - ex - 2.6}" cy="${ey + 3.4}" r="2" fill="#ff8f9e" opacity=".55"/><circle cx="${cx + ex + 2.6}" cy="${ey + 3.4}" r="2" fill="#ff8f9e" opacity=".55"/>
        <g fill="#c98a5c" opacity=".8"><circle cx="${cx - ex - 1.6}" cy="${ey + 2}" r=".5"/><circle cx="${cx - ex}" cy="${ey + 2.8}" r=".5"/><circle cx="${cx + ex + 1.6}" cy="${ey + 2}" r=".5"/><circle cx="${cx + ex}" cy="${ey + 2.8}" r=".5"/></g>`,
    faceSide: (cx, ex, ey) => `<path d="M${cx - ex - 3.4} ${ey - 3.4} Q${cx - ex - 1.2} ${ey - 4.6} ${cx - ex + 1} ${ey - 3.4}" stroke="#8a3a20" stroke-width="1.2" fill="none" stroke-linecap="round"/>
        <circle cx="${cx - 1.6}" cy="${ey + 3.4}" r="2" fill="#ff8f9e" opacity=".55"/>`,
});

/* ---------- REALISTIC Fern ---------- */
const FNR = '#2c2416';
RIGS['fern-real'] = { name: 'Fern', style: 'Realistic', color: '#1f5a34', special: 'Guide', outline: FNR, stroke: 1.6, feet: [32, 58], parts: [], poses: FERN_POSES.side };
RIGS['fern-real'].views = makePerson({
    line: FNR, shape: 'real', hatLift: 1.2, outfit: FERN_OUTFIT, tool: FERN_WAND,
    sidePoses: FERN_POSES.side, facingPoses: FERN_POSES.front, backPoses: FERN_POSES.back,
    skin: 'url(#r-skin)', shirt: 'url(#r-cream)', sleeve: '#f4ead6', sleeveFar: '#d8c8a8', pants: '#5a3e26', pantsFar: '#3e2a18', shoe: 'url(#r-boot)',
    hair: 'url(#r-auburn)', fringe: 'url(#r-auburn)', braid: '#a8482a', hat: 'url(#r-rangerhat)', hatBrim: 'url(#r-rangerhat)', hatBand: '#2a6a40', vest: 'url(#r-vest)',
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="1.2" ry="1.4" fill="#2a4a2a"/><circle cx="${x + 0.4}" cy="${y - 0.5}" r=".35" fill="#fff"/>
        <path d="M${x - 1.6} ${y - 1.2} l-.6 -.6 M${x + 1.4} ${y - 1.4} l.5 -.6" stroke="${FNR}" stroke-width=".5"/>`,
    faceFront: (cx, ex, ey) => `<path d="M${cx - ex - 1.6} ${ey - 2.6} q1.6 -1 3.2 0 M${cx + ex - 1.6} ${ey - 2.6} q1.6 -1 3.2 0" stroke="#7a3018" stroke-width=".9" fill="none" stroke-linecap="round"/>
        <path d="M${cx} ${ey + 0.6} q-.8 1.6 .4 2" stroke="#c08a62" stroke-width=".8" fill="none" stroke-linecap="round"/>
        <g fill="#b87a52" opacity=".7"><circle cx="${cx - ex - 0.6}" cy="${ey + 2.2}" r=".4"/><circle cx="${cx - ex + 0.8}" cy="${ey + 2.6}" r=".4"/><circle cx="${cx + ex + 0.6}" cy="${ey + 2.2}" r=".4"/><circle cx="${cx + ex - 0.8}" cy="${ey + 2.6}" r=".4"/></g>`,
    faceSide: (cx, ex, ey) => `<path d="M${cx - ex - 2.8} ${ey - 2.6} q1.6 -1 3 0" stroke="#7a3018" stroke-width=".9" fill="none" stroke-linecap="round"/>`,
});
