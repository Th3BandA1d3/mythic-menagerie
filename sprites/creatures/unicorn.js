/* =====================================================================
   UNICORN  (cute + realistic, 4 directions)
   A white pony with a golden horn and a rainbow mane. It walks and
   gallops like the Púca (same leg names), so it borrows the Púca's Idle,
   Walk and Run moves. Special move: Rainbow, it rears up on its back legs
   and a rainbow arcs over it.
   Both styles come from one builder (makeUnicorn) with different paint.
   ===================================================================== */

FX.rainbow = (x, y, s = 1, o = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke-linecap="round" opacity="${o}">
    ${['#ff8ccf', '#ffd166', '#8ee6a6', '#8ec5ff'].map((c, i) => `<path d="M${-20 + i * 2.6} 0 A${20 - i * 2.6} ${16 - i * 2.2} 0 0 1 ${20 - i * 2.6} 0" stroke="${c}" stroke-width="2.6"/>`).join('')}</g>`;

RIG_DEFS += `
  <linearGradient id="v-rainbow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8ccf"/><stop offset=".35" stop-color="#ffd166"/><stop offset=".65" stop-color="#8ee6a6"/><stop offset="1" stop-color="#8ec5ff"/></linearGradient>
  <linearGradient id="r-unicoat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eeeaf6"/><stop offset="1" stop-color="#c9c2dc"/></linearGradient>
  <linearGradient id="r-unifar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dcd6ea"/><stop offset="1" stop-color="#a69cc0"/></linearGradient>
  <linearGradient id="r-unimane" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6a8d4"/><stop offset=".35" stop-color="#f6d58a"/><stop offset=".65" stop-color="#a8e0b8"/><stop offset="1" stop-color="#9cc4f0"/></linearGradient>
  <linearGradient id="r-horn" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff2b0"/><stop offset=".5" stop-color="#f0c040"/><stop offset="1" stop-color="#b07a10"/></linearGradient>`;

const UNI_RAINBOW_SIDE = [
    { body: { r: 16, dx: 3 }, parts: { legFN: { r: -40 }, legFF: { r: -30 }, head: { r: 6 }, tail: { r: 10 } }, fx: [['sparkle', 10, 6, '#ffe66d']] },
    { body: { r: 18, dx: 3 }, parts: { legFN: { r: 20 }, legFF: { r: -40 }, head: { r: 8 }, tail: { r: 16 } }, fx: [['rainbow', 32, 20, 0.8, 0.8]] },
    { body: { sy: 0.97 }, parts: { tail: { r: 8 } }, fx: [['rainbow', 32, 18, 1.2], ['sparkle', 6, 12, '#ffffff', 0.8]] },
    { parts: { head: { r: -4 } }, blink: true, fx: [['rainbow', 32, 16, 1.3, 0.5], ['sparkle', 50, 8, '#ffe66d'], ['sparkle', 12, 20, '#ff8ccf', 0.7]] },
];
const UNI_SIDE = Object.assign({}, PUCA_SIDE, { Rainbow: UNI_RAINBOW_SIDE });
delete UNI_SIDE.Shift;
const UNI_FACING = Object.assign({}, PUCA_FACING, { Rainbow: [
    { body: { dy: -5, sy: 1.08, sx: 0.95 }, parts: { legL: { dy: -6 }, legR: { dy: -6 }, head: { r: -4 } }, fx: [['sparkle', 10, 8, '#ffe66d']] },
    { body: { dy: -6, sy: 1.1, sx: 0.94 }, parts: { legL: { dy: -5 }, legR: { dy: -7 } }, fx: [['rainbow', 32, 20, 0.8, 0.8]] },
    { body: { sy: 0.97 }, fx: [['rainbow', 32, 18, 1.2], ['sparkle', 8, 14, '#ffffff', 0.8]] },
    { parts: { head: { r: 4 } }, blink: true, fx: [['rainbow', 32, 16, 1.3, 0.5], ['sparkle', 54, 8, '#ffe66d'], ['sparkle', 10, 22, '#ff8ccf', 0.7]] },
] });
delete UNI_FACING.Shift;

function makeUnicorn(st) {
    const L = st.line;
    const leg = (id, x, top, fill) => ({ id, pivot: [x, top + 2], svg: st.real
        ? `<path d="M${x - 2.6} ${top} L${x + 2.6} ${top} L${x + 1.7} 55 L${x - 1.7} 55 Z" fill="${fill}"/><path d="M${x - 2.4} 55 H${x + 2.4} L${x + 2.8} 58.4 H${x - 2.8} Z" fill="#b8b0c8"/>`
        : `<rect x="${x - 3}" y="${top}" width="6" height="${58 - top}" rx="3" fill="${fill}"/>`,
        over: st.real ? '' : `<path d="M${x - 3} 55.5 h6" stroke="#c7b8ff" stroke-width="3.5"/>` });
    const horn = (pts, lines) => `<path d="${pts}" fill="${st.horn}"/>`;
    const hornLines = (d) => `<path d="${d}" stroke="${st.hornLine}" stroke-width="1.4" stroke-linecap="round" fill="none"/>`;
    const eyeShut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2.2} ${y} Q${x} ${y + 1.8} ${x + 2.2} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    return {
        side: {
            feet: [32, 58], poses: UNI_SIDE,
            parts: [
                { id: 'tail', pivot: [50, 40], svg: `<path d="M51 37 C61 34 63 47 57 55 C57 48 54 45 50 44 Z" fill="${st.mane}"/>` },
                leg('legFF', 33, 46, st.far), leg('legBF', 39, 45, st.far),
                { id: 'body', pivot: [36, 50], svg: `<path d="M21 40 L25 22 L36 28 L34 42 Z" fill="${st.coat}"/><ellipse cx="38" cy="41" rx="15" ry="10" fill="${st.coat}"/>`,
                  over: `<ellipse cx="40" cy="37" rx="8" ry="3.4" fill="#fff" opacity=".5"/>${st.bodySide}` },
                leg('legFN', 26, 45, st.coat), leg('legBN', 47, 44, st.coat),
                { id: 'head', pivot: [27, 32], svg: `<path d="M27 15 C36 12 41 19 39 27 C37 34 36 38 36 40 C31 36 31 29 29 24 Z" fill="${st.mane}"/>
                    <ellipse cx="23" cy="24" rx="9.5" ry="9" fill="${st.coat}"/><ellipse cx="14.5" cy="30" rx="7" ry="5.5" fill="${st.muzzle}"/>
                    <path d="M27 17 L30 8 L33 18 Z" fill="${st.coat}"/>` + horn('M19 17 L14 1.5 L24.5 15 Z'),
                  over: hornLines('M17 11 L21 9.5 M15.8 6.5 L19 5.5') + `<ellipse cx="11.5" cy="29.5" rx="1.2" ry="1" fill="${L}"/>
                     <path d="M12.6 33 Q14.6 34.4 16.6 33.4" stroke="${L}" stroke-width="1" fill="none" stroke-linecap="round"/>${st.faceSide}`,
                  eyes: { open: st.eye(22, 23), shut: eyeShut([[22, 23.4]]) } },
            ],
        },
        front: {
            feet: [32, 58], poses: UNI_FACING,
            parts: [
                { id: 'tail', pivot: [44, 38], svg: `<path d="M42 36 C52 34 56 44 52 54 C50 48 47 45 43 44 Z" fill="${st.mane}"/>` },
                leg('backL', 23, 46, st.far), leg('backR', 41, 46, st.far),
                { id: 'body', pivot: [32, 52], svg: `<ellipse cx="32" cy="42" rx="13" ry="9" fill="${st.coat}"/>`, over: st.bodyFront },
                leg('legL', 27, 45, st.coat), leg('legR', 37, 45, st.coat),
                { id: 'head', pivot: [32, 36], svg: `<path d="M24 15 C24 8 40 8 40 15 L38 30 C37 36 27 36 26 30 Z" fill="${st.coat}"/>
                    <ellipse cx="32" cy="31" rx="6" ry="4.4" fill="${st.muzzle}"/>`,
                  over: `<ellipse cx="29.6" cy="31" rx="1" ry="1.3" fill="${L}"/><ellipse cx="34.4" cy="31" rx="1" ry="1.3" fill="${L}"/>
                     <path d="M30 34 Q32 35.2 34 34" stroke="${L}" stroke-width="1" fill="none" stroke-linecap="round"/>${st.faceFront}`,
                  eyes: { open: st.eye(27, 19.6) + st.eye(37, 19.6), shut: eyeShut([[27, 19.6], [37, 19.6]]) } },
                { id: 'earL', parent: 'head', behind: true, pivot: [26, 11], svg: `<path d="M26 12 L23 2 L31 9 Z" fill="${st.coat}"/>` },
                { id: 'earR', parent: 'head', behind: true, pivot: [38, 11], svg: `<path d="M38 12 L41 2 L33 9 Z" fill="${st.coat}"/>` },
                { id: 'mane', parent: 'head', pivot: [32, 10], svg: `<path d="M25 11 C27 4 37 4 39 11 C36 10 34 12 32 15 C30 12 28 10.4 25 11 Z" fill="${st.mane}"/>` + horn('M29.4 9 L32 -3 L34.6 9 Z'),
                  over: hornLines('M30.4 4.6 L33.6 3.4 M31 0.4 L33 -0.4') },
            ],
        },
        back: {
            feet: [32, 58], poses: UNI_FACING,
            parts: [
                leg('legL', 25, 46, st.far), leg('legR', 39, 46, st.far),
                { id: 'head', pivot: [32, 34], svg: horn('M29.6 9 L32 -3 L34.4 9 Z') + `<path d="M24 19 L21.6 38 L42.4 38 L40 19 Z" fill="${st.coat}"/><ellipse cx="32" cy="16" rx="9.4" ry="8.4" fill="${st.coat}"/>` },
                { id: 'earL', parent: 'head', pivot: [27, 11], svg: `<path d="M27 12 L24 2 L31 9 Z" fill="${st.coat}"/>` },
                { id: 'earR', parent: 'head', pivot: [37, 11], svg: `<path d="M37 12 L40 2 L33 9 Z" fill="${st.coat}"/>` },
                { id: 'mane', parent: 'head', pivot: [32, 20], svg: `<path d="M29 8.4 C34 7.6 36.4 13 35.4 21 C34.8 27 34.4 31 33 36 C31 31.6 30 27 29.4 21 C29 16 28 12 29 8.4 Z" fill="${st.mane}"/>` },
                leg('backL', 27, 45, st.coat), leg('backR', 37, 45, st.coat),
                { id: 'body', pivot: [32, 52], svg: `<ellipse cx="32" cy="42" rx="13" ry="9.6" fill="${st.coat}"/>`, over: st.bodyBack },
                { id: 'tail', pivot: [32, 36], svg: `<path d="M32 35 C26 40 26 50 29.4 57 C32 52 35 46 35 38 Z" fill="${st.mane}"/>` },
            ],
        },
    };
}

/* ---------- CUTE unicorn ---------- */
const UNC = '#2b2140';
RIGS.unicorn = { name: 'Unicorn', color: '#b49bff', special: 'Rainbow', feet: [32, 58], parts: [], poses: UNI_SIDE };
RIGS.unicorn.views = makeUnicorn({
    line: UNC, real: false, coat: 'url(#v-ffffff)', far: 'url(#v-ece6ff)', mane: 'url(#v-rainbow)', muzzle: 'url(#v-ffe3f0)',
    horn: 'url(#v-ffd34d)', hornLine: '#c98a1b',
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${UNC}"/><circle cx="${x - 0.9}" cy="${y - 0.9}" r="1" fill="#fff"/>`,
    faceSide: `<circle cx="19" cy="29" r="2.2" fill="#ff9fb0" opacity=".6"/>`,
    faceFront: `<circle cx="25.4" cy="25" r="1.8" fill="#ff9fb0" opacity=".6"/><circle cx="38.6" cy="25" r="1.8" fill="#ff9fb0" opacity=".6"/>`,
    bodySide: '', bodyFront: '', bodyBack: '',
});

/* ---------- REALISTIC unicorn ---------- */
const UNR = '#3a2238';
const UNI_LASH = (x, y, dir = -1) => `<path d="M${x + dir * 2.2} ${y - 1.4} l${dir * 1.2} -1 M${x + dir * 1} ${y - 2.2} l${dir * 0.6} -1.2" stroke="${UNR}" stroke-width=".6" stroke-linecap="round"/>`;
RIGS['unicorn-real'] = { name: 'Unicorn', style: 'Realistic', color: '#a69cc0', special: 'Rainbow', outline: UNR, stroke: 1.6, feet: [32, 58], parts: [], poses: UNI_SIDE };
RIGS['unicorn-real'].views = makeUnicorn({
    line: UNR, real: true, coat: 'url(#r-unicoat)', far: 'url(#r-unifar)', mane: 'url(#r-unimane)', muzzle: '#e8dce8',
    horn: 'url(#r-horn)', hornLine: '#a07010',
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="2.2" fill="#2a1c30" stroke="${UNR}" stroke-width=".6"/><circle cx="${x - 0.6}" cy="${y - 0.8}" r=".6" fill="#fff"/>`,
    faceSide: UNI_LASH(22, 23) + `<path d="M17 27 q-2 2 -1.6 4.6" stroke="#b8aac8" stroke-width=".7" fill="none"/>`,
    faceFront: UNI_LASH(27, 19.6) + UNI_LASH(37, 19.6, 1),
    bodySide: `<path d="M27 34 q2 3 1.6 7 M50 38 q2 3 1 7" stroke="#b8aac8" stroke-width=".8" fill="none" opacity=".8"/>`,
    bodyFront: `<path d="M27 40 q5 2 10 0" stroke="#b8aac8" stroke-width=".8" fill="none"/>`,
    bodyBack: `<path d="M32 43 v7" stroke="#b8aac8" stroke-width=".8"/>`,
});

/* ---------- REALISTIC gallop (Trevor's ask) ----------
   A real horse gallop is a "4-beat" gait: the legs hit the ground one at a
   time (back far, back near, front far, front near), never in pairs. Each
   leg goes through the same 4 stages (reach, plant, push, lift) but starts
   one stage later than the leg before it. */
const GALLOP_STAGES = [{ r: 22 }, { r: 2 }, { r: -24 }, { r: -6, dy: -3 }];
const gallopLeg = (frame, offset, k = 1) => {
    const s = GALLOP_STAGES[(frame + offset) % 4];
    return { r: s.r * k, dy: s.dy || 0 };
};
const GALLOP_LIFT = [0, -1.5, -4, -2];
const gallopLift = (frame, offset) => ({ dy: GALLOP_LIFT[(frame + offset) % 4] });
const GALLOP_BODY = [{ dy: -1, r: -2 }, { dy: 0, r: 0 }, { dy: -2, r: 2 }, { dy: -4, r: -3 }];
const UNI_REAL_RUN_SIDE = [0, 1, 2, 3].map(f => ({
    body: GALLOP_BODY[f],
    parts: { legBF: gallopLeg(f, 0), legBN: gallopLeg(f, 3), legFF: gallopLeg(f, 2, 1.2), legFN: gallopLeg(f, 1, 1.2),
             head: { r: [-4, 0, 3, -2][f] }, tail: { r: [14, 18, 12, 20][f] } },
    fx: f === 3 ? [['speed', 62, 30]] : f === 1 ? [['dust', 50, 61, 0.7]] : [],
}));
const UNI_REAL_RUN_FACING = [0, 1, 2, 3].map(f => ({
    body: GALLOP_BODY[f],
    parts: { backL: gallopLift(f, 0), backR: gallopLift(f, 3), legL: gallopLift(f, 2), legR: gallopLift(f, 1), head: { r: [-3, 0, 2, -1][f] } },
    fx: f === 1 ? [['dust', 48, 61, 0.6]] : [],
}));
const UNI_REAL_SIDE = Object.assign({}, UNI_SIDE, { Run: UNI_REAL_RUN_SIDE });
const UNI_REAL_FACING = Object.assign({}, UNI_FACING, { Run: UNI_REAL_RUN_FACING });
RIGS['unicorn-real'].poses = UNI_REAL_SIDE;
RIGS['unicorn-real'].views.side.poses = UNI_REAL_SIDE;
RIGS['unicorn-real'].views.front.poses = UNI_REAL_FACING;
RIGS['unicorn-real'].views.back.poses = UNI_REAL_FACING;
