/* =====================================================================
   IMP  (cute + realistic, 4 directions)
   A cheeky little red fire sprite with bat wings, curly horns and a
   pointed tail. It flutters while it runs. Special move: Flare, it
   crouches, leaps up, and a ring of flames bursts out under it.
   Both styles come from one builder (makeImp) with different paint.
   ===================================================================== */

FX.flame = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#7a2a10" stroke-width=".9" stroke-linejoin="round">
    <path d="M0 0 C-5 0 -6 -5 -3 -9 C-3 -6 -1 -6 -1 -8 C-1 -11 1 -13 3 -15 C2 -11 6 -9 5 -4 C5 -1 3 0 0 0 Z" fill="#ff8a3d"/>
    <path d="M0 -1 C-2.4 -1 -3 -3.4 -1.4 -5.4 C-1 -4 .4 -4 .4 -5.6 C1.6 -4.6 2.6 -3 2.2 -2 C1.8 -1.2 1 -1 0 -1 Z" fill="#ffe066" stroke="none"/></g>`;
FX.flamering = (x, y, s = 1) => [[-14, 1, 0.7], [-7, 2, 0.9], [0, 2.4, 1], [7, 2, 0.9], [14, 1, 0.7]]
    .map(([dx, dy, k]) => FX.flame(x + dx * s, y + dy, k * s)).join('');

RIG_DEFS += `
  <linearGradient id="r-impskin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0706a"/><stop offset=".55" stop-color="#c8383a"/><stop offset="1" stop-color="#7a1a22"/></linearGradient>
  <linearGradient id="r-impwing" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5ac8"/><stop offset="1" stop-color="#3e2266"/></linearGradient>
  <linearGradient id="r-imphorn" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#d8c09a"/><stop offset="1" stop-color="#fff2d6"/></linearGradient>
  <radialGradient id="r-impeye" cx=".45" cy=".45" r=".6"><stop offset="0" stop-color="#fff8c0"/><stop offset=".6" stop-color="#ffc83d"/><stop offset="1" stop-color="#d07a10"/></radialGradient>`;

const IMP_FACING = {
    Idle: [
        { parts: { wingL: { r: 0 }, wingR: { r: 0 } } },
        { body: { sy: 1.02 }, parts: { wingL: { r: 8 }, wingR: { r: -8 }, tail: { r: 6 } } },
        { body: { sy: 1.02 }, parts: { wingL: { r: 4 }, wingR: { r: -4 } }, blink: true },
        { parts: { head: { r: 4 }, tail: { r: -6 } }, fx: [['ember', 50, 20, 0.7]] },
    ],
    Walk: [
        { body: { r: -3 }, parts: { footL: { dy: -2.5 }, wingL: { r: 6 }, tail: { r: 6 } } },
        { body: { dy: -1.5 } },
        { body: { r: 3 },  parts: { footR: { dy: -2.5 }, wingR: { r: -6 }, tail: { r: -6 } } },
        { body: { dy: -1.5 } },
    ],
    // flying: the imp lifts off and beats its wings (up, middle, down, middle)
    Run: [
        { body: { dy: -10 }, parts: { wingL: { r: 30 }, wingR: { r: -30 }, footL: { dy: -1.5 }, footR: { dy: -1.5 }, tail: { r: 8 } } },
        { body: { dy: -12, sy: 1.02 }, parts: { wingL: { r: 6 }, wingR: { r: -6 }, footL: { dy: -1.5 }, footR: { dy: -1.5 }, tail: { r: 12 } } },
        { body: { dy: -11, sy: 0.98 }, parts: { wingL: { r: -20 }, wingR: { r: 20 }, footL: { dy: -1.5 }, footR: { dy: -1.5 }, tail: { r: 6 } } },
        { body: { dy: -9 }, parts: { wingL: { r: 4 }, wingR: { r: -4 }, footL: { dy: -1.5 }, footR: { dy: -1.5 }, tail: { r: 2 } } },
    ],
    Flare: [
        { body: { sy: 0.86, sx: 1.08 }, parts: { wingL: { r: -16 }, wingR: { r: 16 } }, fx: [['ember', 20, 50, 0.6], ['ember', 44, 48, 0.6]] },
        { body: { dy: -10, sy: 1.06 }, parts: { wingL: { r: 26 }, wingR: { r: -26 }, tail: { r: 14 } }, fx: [['flame', 32, 60, 0.8]] },
        { body: { dy: -8 }, parts: { wingL: { r: 10 }, wingR: { r: -10 } }, fx: [['flamering', 32, 59, 1]] },
        { body: { sy: 0.97 }, parts: { head: { r: -4 } }, blink: true, fx: [['embers', 32, 54, 1]] },
    ],
};
const IMP_SIDE = {
    Idle: IMP_FACING.Idle,
    Walk: [
        { parts: { footL: { dx: -3 }, footR: { dx: 2 }, wingR: { r: 6 }, tail: { r: 6 } } },
        { body: { dy: -1.5 }, parts: { footL: { dx: -1, dy: -1.5 } } },
        { parts: { footL: { dx: 2 }, footR: { dx: -3 }, wingR: { r: -4 }, tail: { r: -6 } } },
        { body: { dy: -1.5 }, parts: { footR: { dx: -1, dy: -1.5 } } },
    ],
    // flying sideways: leaning forward, feet trailing, wings beating
    Run: [
        { body: { r: -14, dy: -10 }, parts: { wingR: { r: -26 }, wingL: { r: -20 }, footL: { dx: 3, dy: -1 }, footR: { dx: 4, dy: -1 }, tail: { r: 10 } }, fx: [['speed', 58, 30]] },
        { body: { r: -14, dy: -12 }, parts: { wingR: { r: -4 }, wingL: { r: -2 }, footL: { dx: 3, dy: -1 }, footR: { dx: 4, dy: -1 }, tail: { r: 14 } }, fx: [['speed', 58, 26]] },
        { body: { r: -14, dy: -11 }, parts: { wingR: { r: 22 }, wingL: { r: 16 }, footL: { dx: 3, dy: -1 }, footR: { dx: 4, dy: -1 }, tail: { r: 8 } }, fx: [['speed', 58, 30]] },
        { body: { r: -14, dy: -9 }, parts: { wingR: { r: 4 }, wingL: { r: 2 }, footL: { dx: 3, dy: -1 }, footR: { dx: 4, dy: -1 }, tail: { r: 4 } }, fx: [['speed', 58, 34]] },
    ],
    Flare: IMP_FACING.Flare,
};

function makeImp(st) {
    const L = st.line;
    const eyeShut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2.4} ${y} Q${x} ${y - 2} ${x + 2.4} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
    const tail = (d, tip, tipD) => `<path d="${d}" stroke="${L}" stroke-width="${st.tailOut}" fill="none" stroke-linecap="round"/>
        <path d="${d}" stroke="${st.tailCol}" stroke-width="${st.tailIn}" fill="none" stroke-linecap="round"/><path d="${tipD}" fill="${st.skin}"/>`;
    const wingL = `<path d="M23 36 C15 25 4 27 4 33 C8 33 8 37 12 37 C12 41 18 41 23 41 Z" fill="${st.wing}"/>`;
    const wingR = `<path d="M41 36 C49 25 60 27 60 33 C56 33 56 37 52 37 C52 41 46 41 41 41 Z" fill="${st.wing}"/>`;
    const hornsFront = `<path d="M21 22 C17 16 17 10 20 6 C22 12 25 15 27 18 Z M43 22 C47 16 47 10 44 6 C42 12 39 15 37 18 Z" fill="${st.horn}"/>`;
    return {
        front: {
            feet: [32, 58], poses: IMP_FACING,
            parts: [
                { id: 'tail', pivot: [41, 51], svg: tail('M41 51 C53 55 58 46 53 40', 1, 'M53 41 L48 36 L57 34 Z') },
                { id: 'wingL', pivot: [23, 38], svg: wingL, over: st.wingVeinsL },
                { id: 'wingR', pivot: [41, 38], svg: wingR, over: st.wingVeinsR },
                { id: 'footL', pivot: [26, 56], svg: `<ellipse cx="26" cy="58" rx="5" ry="3" fill="${st.foot}"/>` },
                { id: 'footR', pivot: [38, 56], svg: `<ellipse cx="38" cy="58" rx="5" ry="3" fill="${st.foot}"/>` },
                { id: 'body', pivot: [32, 56], svg: `<path d="M22 57 C20 45 25 39 32 39 C39 39 44 45 42 57 Z" fill="${st.skin}"/>`,
                  over: `<ellipse cx="32" cy="50" rx="5.5" ry="4.5" fill="${st.belly}"/>` },
                { id: 'head', pivot: [32, 40], svg: hornsFront + `<path d="M21 28 L11 23 L21.5 34 Z M43 28 L53 23 L42.5 34 Z" fill="${st.skin}"/><circle cx="32" cy="29" r="12" fill="${st.skin}"/>
                    <path d="M25.5 34 Q32 40 38.5 34 Q32 36.5 25.5 34 Z" fill="#fff" stroke-width="${st.thin}"/>
                    <path d="M24 24.5 L29.5 26.5 M40 24.5 L34.5 26.5" fill="none" stroke-width="${st.brow}"/>`,
                  over: `<ellipse cx="29" cy="22" rx="5" ry="3" fill="#fff" opacity=".3"/>${st.faceFront}`,
                  eyes: { open: st.eye(27, 29.2) + st.eye(37, 29.2), shut: eyeShut([[27, 30], [37, 30]]) } },
            ],
        },
        side: {
            feet: [32, 58], poses: IMP_SIDE,
            parts: [
                { id: 'wingL', pivot: [32, 40], svg: `<path d="M33 38 C36 26 46 21 51 25 C48 27 49 30 46 31 C46 35 40 37 35 41 Z" fill="${st.wingFar}"/>` },
                { id: 'tail', pivot: [40, 52], svg: tail('M40 52 C52 56 58 47 53 40', 1, 'M53 41 L48 36 L57 34 Z') },
                { id: 'footR', pivot: [35, 56], svg: `<ellipse cx="34" cy="58" rx="5" ry="3" fill="${st.foot}"/>` },
                { id: 'body', pivot: [32, 56], svg: `<path d="M23 57 C21 45 26 39 32 39 C38 39 42 45 41 57 Z" fill="${st.skin}"/>`,
                  over: `<path d="M23.6 54 C23 49 24.6 45 27 44 C28.4 48 28.6 52 28 56 Z" fill="${st.belly}"/>` },
                { id: 'footL', pivot: [28, 56], svg: `<ellipse cx="27" cy="58" rx="5" ry="3" fill="${st.foot}"/>` },
                { id: 'wingR', pivot: [36, 42], svg: `<path d="M36 40 C40 28 52 24 57 29 C53 31 54 34 50 35 C50 39 44 41 38 45 Z" fill="${st.wing}"/>`, over: st.wingVeinsSide },
                { id: 'head', pivot: [30, 40], svg: `<path d="M33 20 C34 13 38 9 42 8 C40 13 39 16 39 21 Z" fill="${st.horn}"/>
                    <path d="M36 28 L48 23 L37 35 Z" fill="${st.skin}"/><circle cx="29" cy="29" r="12" fill="${st.skin}"/>
                    <path d="M25 18 C22 13 22 8 25 5 C27 10 29 13 31 17 Z" fill="${st.horn}"/>
                    <path d="M17.4 33.4 Q21 38.6 27 35.4 Q21.6 36 17.4 33.4 Z" fill="#fff" stroke-width="${st.thin}"/>
                    <path d="M18.4 24.4 L24.6 26.4" fill="none" stroke-width="${st.brow}"/>`,
                  over: `<ellipse cx="27" cy="22" rx="5" ry="3" fill="#fff" opacity=".3"/>${st.faceSide}`,
                  eyes: { open: st.eye(21.6, 29.2), shut: eyeShut([[21.6, 30]]) } },
            ],
        },
        back: {
            feet: [32, 58], poses: IMP_FACING,
            parts: [
                { id: 'footL', pivot: [26, 56], svg: `<ellipse cx="26" cy="58" rx="5" ry="3" fill="${st.foot}"/>` },
                { id: 'footR', pivot: [38, 56], svg: `<ellipse cx="38" cy="58" rx="5" ry="3" fill="${st.foot}"/>` },
                { id: 'body', pivot: [32, 56], svg: `<path d="M22 57 C20 45 25 39 32 39 C39 39 44 45 42 57 Z" fill="${st.skin}"/>` },
                { id: 'head', pivot: [32, 40], svg: hornsFront + `<path d="M21 28 L11 23 L21.5 34 Z M43 28 L53 23 L42.5 34 Z" fill="${st.skin}"/><circle cx="32" cy="29" r="12" fill="${st.skin}"/>`,
                  over: `<ellipse cx="32" cy="22" rx="5.4" ry="3" fill="#fff" opacity=".25"/>` },
                { id: 'wingL', pivot: [28, 44], svg: `<path d="M28 42 C20 31 9 33 9 39 C13 39 13 43 17 43 C17 47 23 47 28 47 Z" fill="${st.wing}"/>`, over: st.wingVeinsBackL },
                { id: 'wingR', pivot: [36, 44], svg: `<path d="M36 42 C44 31 55 33 55 39 C51 39 51 43 47 43 C47 47 41 47 36 47 Z" fill="${st.wing}"/>`, over: st.wingVeinsBackR },
                { id: 'tail', pivot: [32, 52], svg: tail('M32 52 C30 58 22 60 18 55', 1, 'M18.6 56 L12.4 54.4 L18 50 Z') },
            ],
        },
    };
}

/* ---------- CUTE imp ---------- */
const IMC = '#2b2140';
RIGS.imp = { name: 'Imp', color: '#e5484d', special: 'Flare', feet: [32, 58], parts: [], poses: IMP_SIDE };
RIGS.imp.views = makeImp({
    line: IMC, skin: 'url(#v-e5484d)', wing: 'url(#v-6c3bb8)', wingFar: 'url(#v-5b4a7a)', horn: 'url(#v-ffe0a3)', foot: 'url(#v-b8323a)',
    belly: '#ff8a7a', tailCol: '#e5484d', tailOut: 5.5, tailIn: 2.5, thin: 2, brow: 2.2,
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="2.6" ry="2.4" fill="#ffe14d"/><circle cx="${x + 0.4}" cy="${y + 0.2}" r="1.2" fill="${IMC}"/>`,
    faceFront: '', faceSide: '', wingVeinsL: '', wingVeinsR: '', wingVeinsSide: '', wingVeinsBackL: '', wingVeinsBackR: '',
});

/* ---------- REALISTIC imp ---------- */
const IMR = '#2a1712';
const VEIN = (d) => `<path d="${d}" stroke="#2a1a44" stroke-width=".8" fill="none" opacity=".8"/>`;
RIGS['imp-real'] = { name: 'Imp', style: 'Realistic', color: '#c8383a', special: 'Flare', outline: IMR, stroke: 1.6, feet: [32, 58], parts: [], poses: IMP_SIDE };
RIGS['imp-real'].views = makeImp({
    line: IMR, skin: 'url(#r-impskin)', wing: 'url(#r-impwing)', wingFar: '#3e2266', horn: 'url(#r-imphorn)', foot: '#5a1418',
    belly: '#f09a8a', tailCol: '#c8383a', tailOut: 4.4, tailIn: 2.2, thin: 1.2, brow: 1.6,
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="2.4" ry="2.2" fill="url(#r-impeye)" stroke="${IMR}" stroke-width=".7"/><ellipse cx="${x + 0.3}" cy="${y + 0.2}" rx=".5" ry="1.6" fill="${IMR}"/><circle cx="${x - 0.7}" cy="${y - 0.7}" r=".45" fill="#fff"/>`,
    faceFront: `<path d="M29.4 33 l1 1.6 1 -1.4 1 1.4 1 -1.6" stroke="${IMR}" stroke-width=".5" fill="none"/>
        <path d="M30.6 31.4 l.6 .8 M33.4 31.4 l-.6 .8" stroke="#7a1a22" stroke-width=".8" stroke-linecap="round"/>
        <path d="M20 17 q.8 -2 2 -3 M44 17 q-.8 -2 -2 -3" stroke="#a08868" stroke-width=".6" fill="none"/>`,
    faceSide: `<path d="M17.6 30.8 l.8 .6" stroke="#7a1a22" stroke-width=".8" stroke-linecap="round"/>`,
    wingVeinsL: VEIN('M23 37 L8 31 M23 38.6 L11 36 M23 40 L15 39.6'),
    wingVeinsR: VEIN('M41 37 L56 31 M41 38.6 L53 36 M41 40 L49 39.6'),
    wingVeinsSide: VEIN('M37 41 L54 28 M38 42.6 L50 33 M39 44 L46 37'),
    wingVeinsBackL: VEIN('M28 43 L13 37 M28 44.6 L16 42 M28 46 L20 45.6'),
    wingVeinsBackR: VEIN('M36 43 L51 37 M36 44.6 L48 42 M36 46 L44 45.6'),
});
