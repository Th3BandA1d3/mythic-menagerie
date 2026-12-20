/* =====================================================================
   HOB  (cute + realistic, 4 directions)
   A small, tidy house spirit with big pointed ears and a twig broom.
   Special move: Sweep, it swishes the broom left and right, kicking up
   dust, and finishes with a sparkle (everything is clean now!).
   Both styles come from one builder (makeHob) with different paint.
   ===================================================================== */

RIG_DEFS += `
  <linearGradient id="r-hobtunic" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fb86a"/><stop offset=".6" stop-color="#5a8a3e"/><stop offset="1" stop-color="#33562a"/></linearGradient>
  <linearGradient id="r-hobhair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a07850"/><stop offset="1" stop-color="#5a3a20"/></linearGradient>
  <linearGradient id="r-straw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d68a"/><stop offset="1" stop-color="#b8892e"/></linearGradient>`;

const HOB_FACING = {
    Idle: [
        { parts: {} },
        { body: { sy: 1.015 }, parts: { earL: { r: -6 }, earR: { r: 6 } } },
        { body: { sy: 1.015 }, blink: true },
        { parts: { head: { r: 3 }, broom: { r: 4 }, earL: { r: 4 } } },
    ],
    Walk: [
        { body: { r: -2 }, parts: { legL: { dy: -2.5 }, broom: { r: -4 }, armL: { r: 10 } } },
        { body: { dy: -1.5 } },
        { body: { r: 2 },  parts: { legR: { dy: -2.5 }, broom: { r: 4 }, armL: { r: -10 } } },
        { body: { dy: -1.5 } },
    ],
    Run: [
        { body: { sy: 0.92, sx: 1.05 }, parts: { legL: { dy: -3 }, earL: { r: 10 }, earR: { r: -10 } }, fx: [['dust', 48, 61, 0.7]] },
        { body: { dy: -6, sy: 1.05 }, parts: { legL: { dy: -2 }, legR: { dy: -2 }, earL: { r: 18 }, earR: { r: -18 }, armL: { r: 30 }, broom: { r: -8 } } },
        { body: { dy: -3 }, parts: { legR: { dy: -3 }, earL: { r: 12 }, earR: { r: -12 } } },
        { body: { sy: 0.94, sx: 1.04 }, fx: [['dust', 16, 61, 0.8]] },
    ],
    Sweep: [
        { parts: { broom: { r: -26 }, head: { r: -4 } }, fx: [['dust', 30, 61, 0.9]] },
        { body: { dy: -1 }, parts: { broom: { r: 18 }, head: { r: 4 } }, fx: [['dust', 54, 61, 1]] },
        { parts: { broom: { r: -20 }, head: { r: -3 } }, fx: [['dust', 32, 61, 0.8], ['sparkle', 52, 50, '#ffffff', 0.6]] },
        { body: { sy: 1.03 }, parts: { head: { r: 4 }, earL: { r: -8 }, earR: { r: 8 } }, blink: true, fx: [['sparkle', 14, 40, '#ffe66d'], ['sparkle', 50, 30, '#ffffff', 0.8]] },
    ],
};
const HOB_SIDE = {
    Idle: HOB_FACING.Idle,
    Walk: [
        { parts: { legL: { dx: -3 }, legR: { dx: 2 }, broom: { r: 4 } } },
        { body: { dy: -1.5 }, parts: { legL: { dx: -1, dy: -1.5 } } },
        { parts: { legL: { dx: 2 }, legR: { dx: -3 }, broom: { r: -4 } } },
        { body: { dy: -1.5 }, parts: { legR: { dx: -1, dy: -1.5 } } },
    ],
    Run: [
        { body: { r: -6, sy: 0.94 }, parts: { legL: { dx: -5 }, legR: { dx: 4 }, earR: { r: 14 } }, fx: [['dust', 46, 61, 0.7]] },
        { body: { r: -8, dy: -6 }, parts: { legL: { dx: -4, dy: -2 }, legR: { dx: 5, dy: -3 }, earR: { r: 22 }, broom: { r: 10 } }, fx: [['speed', 58, 34]] },
        { body: { r: -6, dy: -3 }, parts: { legL: { dx: 4 }, legR: { dx: -4 }, earR: { r: 16 } } },
        { body: { r: -5, sy: 0.95 }, parts: { legL: { dx: 2 }, legR: { dx: -3 } }, fx: [['dust', 46, 61, 0.8]] },
    ],
    Sweep: [
        { parts: { broom: { r: -24 } }, fx: [['dust', 6, 61, 0.9]] },
        { body: { dy: -1 }, parts: { broom: { r: 22 }, head: { r: 3 } }, fx: [['dust', 30, 61, 1]] },
        { parts: { broom: { r: -18 } }, fx: [['dust', 8, 61, 0.8], ['sparkle', 30, 50, '#ffffff', 0.6]] },
        { body: { sy: 1.03 }, parts: { head: { r: -4 }, earR: { r: 10 } }, blink: true, fx: [['sparkle', 10, 36, '#ffe66d'], ['sparkle', 46, 24, '#ffffff', 0.8]] },
    ],
};

function makeHob(st) {
    const L = st.line;
    const boot = (x, rx = 3.4) => `<path d="M${x} 50 L${x} 56" fill="none"/><ellipse cx="${x - 0.4}" cy="57.6" rx="${rx}" ry="2.1" fill="${st.boot}"/>`;
    const hand = (x, y) => `<circle cx="${x}" cy="${y}" r="2.2" fill="${st.skin}"/>`;
    const broom = (hx, hy, top, base, bx, tx = hx) => `<path d="M${tx} ${top} L${bx} ${base}" stroke="${st.handle}" stroke-width="3" fill="none"/>
        <path d="M${bx - 4} ${base} L${bx - 5.4} 60 L${bx + 5.4} 60 L${bx + 4} ${base} Z" fill="${st.straw}"/>`;
    const bristles = (bx, base) => st.bristleLines ? `<path d="M${bx - 2.6} ${base + 1.6} L${bx - 3.4} 59.4 M${bx} ${base + 1.6} V59.4 M${bx + 2.6} ${base + 1.6} L${bx + 3.4} 59.4" stroke="#8a6420" stroke-width=".6"/>
        <path d="M${bx - 4.2} ${base + 1.4} H${bx + 4.2}" stroke="#a0522d" stroke-width="1.2"/>` : '';
    const eyeShut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2} ${y} Q${x} ${y + 1.6} ${x + 2} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    return {
        front: {
            feet: [32, 58], scale: 1.16, poses: HOB_FACING,
            parts: [
                { id: 'legL', pivot: [28, 50], svg: boot(28) },
                { id: 'legR', pivot: [36, 50], svg: boot(36.8) },
                { id: 'body', pivot: [32, 54], svg: `<path d="M22 54 C22 42 26 37 32 37 C38 37 42 42 42 54 Z" fill="${st.tunic}"/>`,
                  over: `<rect x="28" y="45" width="5" height="5" rx="1" fill="#e0b84a" stroke="${L}" stroke-width="1.2"/>${st.tunicFront}` },
                { id: 'armL', pivot: [24, 42], svg: `<path d="M24 42 L19 48" fill="none" stroke-width="${st.armW}"/>` + hand(18.6, 48.6) },
                { id: 'broom', pivot: [44, 44], svg: broom(44, 44, 14, 52, 42) + bristles(42, 52) },
                { id: 'armR', pivot: [40, 42], svg: `<path d="M40 42 L44.4 44.4" fill="none" stroke-width="${st.armW}"/>` + hand(44.6, 44.6) },
                { id: 'head', pivot: [32, 38], svg: `<circle cx="32" cy="27" r="11" fill="${st.skin}"/><path d="M21 23 C22 13 42 13 43 23 C38 19 26 19 21 23 Z" fill="${st.hair}"/>`,
                  over: `<ellipse cx="32" cy="30.6" rx="2.4" ry="1.8" fill="${st.nose}"/><path d="M28.6 34 Q32 36.4 35.4 34" stroke="${L}" stroke-width="1.3" fill="none" stroke-linecap="round"/>${st.faceFront}`,
                  eyes: { open: st.eye(28, 27.4) + st.eye(36, 27.4), shut: eyeShut([[28, 27.4], [36, 27.4]]) } },
                { id: 'earL', parent: 'head', behind: true, pivot: [22, 25], svg: `<path d="M23 23 L10 17 L21 30 Z" fill="${st.skin}"/>`, over: `<path d="M20 23.4 L14 20.4 L19.6 27 Z" fill="${st.earIn}"/>` },
                { id: 'earR', parent: 'head', behind: true, pivot: [42, 25], svg: `<path d="M41 23 L54 17 L43 30 Z" fill="${st.skin}"/>`, over: `<path d="M44 23.4 L50 20.4 L44.4 27 Z" fill="${st.earIn}"/>` },
            ],
        },
        side: {
            feet: [32, 58], scale: 1.16, poses: HOB_SIDE,
            parts: [
                { id: 'legR', pivot: [35, 50], svg: boot(35, 3.8) },
                { id: 'legL', pivot: [29, 50], svg: boot(29, 3.8) },
                { id: 'body', pivot: [32, 54], svg: `<path d="M24 54 C24 42 27 37 32 37 C37 37 40 42 40 54 Z" fill="${st.tunic}"/>`, over: st.tunicSide },
                { id: 'head', pivot: [31, 38], svg: `<circle cx="30" cy="27" r="11" fill="${st.skin}"/><path d="M21 21 C24 13 38 12 41 22 C41 26 40 29 38 31 C37 25 33 20 21 21 Z" fill="${st.hair}"/>`,
                  over: `<ellipse cx="19.4" cy="29.4" rx="2.6" ry="2" fill="${st.nose}"/><path d="M21 33.4 Q23.4 35 25.6 33.6" stroke="${L}" stroke-width="1.3" fill="none" stroke-linecap="round"/>${st.faceSide}`,
                  eyes: { open: st.eye(24.4, 26.6), shut: eyeShut([[24.4, 26.6]]) } },
                { id: 'earR', parent: 'head', pivot: [37, 26], svg: `<path d="M36 24 L50 17 L38 31 Z" fill="${st.skin}"/>`, over: `<path d="M39 24.4 L46 20.6 L40 28 Z" fill="${st.earIn}"/>` },
                { id: 'broom', pivot: [19, 46], svg: broom(19, 46, 18, 53, 21, 12) + bristles(21, 53) },
                { id: 'armR', pivot: [30, 42], svg: `<path d="M30 42 L19.6 46" fill="none" stroke-width="${st.armW}"/>` + hand(19.2, 46.2) },
            ],
        },
        back: {
            feet: [32, 58], scale: 1.16, poses: HOB_FACING,
            parts: [
                { id: 'broom', pivot: [20, 44], svg: broom(20, 44, 14, 52, 22) + bristles(22, 52) },
                { id: 'legL', pivot: [28, 50], svg: boot(28) },
                { id: 'legR', pivot: [36, 50], svg: boot(36.8) },
                { id: 'body', pivot: [32, 54], svg: `<path d="M22 54 C22 42 26 37 32 37 C38 37 42 42 42 54 Z" fill="${st.tunic}"/>`, over: st.tunicBack },
                { id: 'armR', pivot: [24, 42], svg: `<path d="M24 42 L19.6 44.4" fill="none" stroke-width="${st.armW}"/>` + hand(19.6, 44.6) },
                { id: 'armL', pivot: [40, 42], svg: `<path d="M40 42 L45 48" fill="none" stroke-width="${st.armW}"/>` + hand(45.4, 48.6) },
                { id: 'head', pivot: [32, 38], svg: `<circle cx="32" cy="27" r="11" fill="${st.hair}"/>`,
                  over: `<path d="M25 19 C28 16.6 34 16.4 38 18.4" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".35"/>${st.hairBack}` },
                { id: 'earL', parent: 'head', pivot: [22, 25], svg: `<path d="M23 23 L10 17 L21 30 Z" fill="${st.skin}"/>` },
                { id: 'earR', parent: 'head', pivot: [42, 25], svg: `<path d="M41 23 L54 17 L43 30 Z" fill="${st.skin}"/>` },
            ],
        },
    };
}

/* ---------- CUTE hob ---------- */
const HBC = '#2b2140';
RIGS.hob = { name: 'Hob', color: '#6aa84f', special: 'Sweep', feet: [32, 58], parts: [], poses: HOB_SIDE };
RIGS.hob.views = makeHob({
    line: HBC, skin: 'url(#v-c8935e)', hair: '#8a5a2e', tunic: 'url(#v-6aa84f)', boot: 'url(#v-6b4226)', nose: '#a8683a',
    earIn: '#ffb3a8', handle: '#8a5a2e', straw: '#e0b84a', armW: 2.5, bristleLines: false,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2" fill="${HBC}"/><circle cx="${x + 0.6}" cy="${y - 0.7}" r=".65" fill="#fff"/>`,
    faceFront: `<circle cx="25" cy="31" r="1.8" fill="#ff9fb0" opacity=".55"/><circle cx="39" cy="31" r="1.8" fill="#ff9fb0" opacity=".55"/>`,
    faceSide: `<circle cx="28" cy="31" r="1.8" fill="#ff9fb0" opacity=".55"/>`,
    tunicFront: '', tunicSide: '', tunicBack: '', hairBack: '',
});

/* ---------- REALISTIC hob ---------- */
const HBR = '#2c2416';
const HOB_STITCH = (d) => `<path d="${d}" stroke="#2f4a22" stroke-width=".7" fill="none" stroke-dasharray="1.2 1"/>`;
RIGS['hob-real'] = { name: 'Hob', style: 'Realistic', color: '#4f7a36', special: 'Sweep', outline: HBR, stroke: 1.6, feet: [32, 58], parts: [], poses: HOB_SIDE };
RIGS['hob-real'].views = makeHob({
    line: HBR, skin: 'url(#r-skin)', hair: 'url(#r-hobhair)', tunic: 'url(#r-hobtunic)', boot: 'url(#r-boot)', nose: '#b87a52',
    earIn: '#e8a090', handle: '#6b4226', straw: 'url(#r-straw)', armW: 2, bristleLines: true,
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="1.5" ry="1.7" fill="#3a2a14"/><circle cx="${x + 0.5}" cy="${y - 0.6}" r=".5" fill="#fff"/>`,
    faceFront: `<path d="M25.6 24.4 Q28 23 30.2 24.2 M33.8 24.2 Q36 23 38.4 24.4" stroke="#5a3a20" stroke-width="1.1" fill="none" stroke-linecap="round"/>
        <path d="M24.4 30.4 q1.6 1.4 3 1 M39.6 30.4 q-1.6 1.4 -3 1" stroke="#a0603a" stroke-width=".7" fill="none" opacity=".7"/>`,
    faceSide: `<path d="M22.2 23.8 Q24.6 22.4 27 23.8" stroke="#5a3a20" stroke-width="1.1" fill="none" stroke-linecap="round"/>
        <path d="M27.4 30.4 q1.6 1.2 3 .8" stroke="#a0603a" stroke-width=".7" fill="none" opacity=".7"/>`,
    tunicFront: HOB_STITCH('M24 50 Q32 52 40 50') + `<path d="M35 41 h4 v4 h-4 Z" fill="#7a5a3a" stroke="${HBR}" stroke-width=".6"/>`,
    tunicSide: HOB_STITCH('M25.4 50 Q32 52 38.6 50'),
    tunicBack: HOB_STITCH('M24 50 Q32 52 40 50') + `<path d="M26 42 h5 v4 h-5 Z" fill="#7a5a3a" stroke="${HBR}" stroke-width=".6"/>`,
    hairBack: `<path d="M26 22 q2 6 0 12 M32 20 q1 7 0 14 M38 22 q-2 6 0 12" stroke="#4a2e18" stroke-width=".8" fill="none" opacity=".7"/>`,
});
