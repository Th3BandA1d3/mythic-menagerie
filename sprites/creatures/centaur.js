/* =====================================================================
   CENTAUR  (cute + realistic, 4 directions)
   Half archer, half chestnut horse. The horse half moves like the
   Unicorn: the cute one gallops like the Púca, and the realistic one
   uses the real 4-beat horse gallop from unicorn.js (each leg lands at a
   different time), while the rider half bobs with the stride.
   Special move: Arrow, it raises its bow, shoots, and the arrow zips off.
   Both styles come from one builder (makeCentaur) with different paint.
   ===================================================================== */

// an arrow flying left; x,y = the arrowhead
FX.arrow = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" stroke-linecap="round">
    <path d="M0 0 H16" stroke="#6b4226" stroke-width="1.6"/><path d="M-3 0 L1.6 -2.4 L1.6 2.4 Z" fill="#c9d3e0" stroke="#2b2140" stroke-width=".8"/>
    <path d="M13 0 L17 -3 M13 0 L17 3 M15 0 L18.6 -2.4 M15 0 L18.6 2.4" stroke="#e5484d" stroke-width="1.2"/></g>`;
FX.arrowup = (x, y, s = 1) => `<g transform="translate(${x} ${y}) rotate(90) scale(${s})">${FX.arrow(0, 0, 1).replace(/^<g[^>]*>/, '<g>')}</g>`;

RIG_DEFS += `
  <linearGradient id="r-chestnut" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d08a52"/><stop offset=".55" stop-color="#a85e2e"/><stop offset="1" stop-color="#6e3818"/></linearGradient>
  <linearGradient id="r-chestnutfar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a4c24"/><stop offset="1" stop-color="#4e2810"/></linearGradient>
  <linearGradient id="r-sash" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6fbf80"/><stop offset="1" stop-color="#2e6a3e"/></linearGradient>
  <linearGradient id="r-bowwood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0b060"/><stop offset="1" stop-color="#8a5a1c"/></linearGradient>`;

const CENT_ARROW_SIDE = [
    { parts: { torso: { r: -4 }, bow: { r: -8 } }, fx: [['arrow', 4, 33, 0.8]] },
    { parts: { torso: { r: -6 }, bow: { r: -12 } }, fx: [['arrow', 0, 33, 0.8]] },
    { parts: { torso: { r: 2 }, bow: { r: 4 } }, fx: [['arrow', -14, 31, 0.8], ['speed', 30, 30]] },
    { parts: { torso: { r: 3 } }, blink: true, fx: [['sparkle', 8, 12, '#ffe66d']] },
];
const CENT_ARROW_FACING = [
    { parts: { torso: { dy: -1 }, bow: { r: -10 } } },
    { parts: { torso: { dy: -1 }, bow: { r: -14 } }, fx: [['arrowup', 18, 6, 0.7]] },
    { parts: { bow: { r: 4 } }, fx: [['arrowup', 18, -10, 0.7]] },
    { parts: { torso: { r: 3 } }, blink: true, fx: [['sparkle', 46, 10, '#ffe66d']] },
];
const riderBob = (run, k) => run.map((f, i) => Object.assign({}, f, { parts: Object.assign({}, f.parts, { torso: { dy: [1, 0, -1, 1][i] * k, r: [-3, 0, 2, -2][i] } }) }));
const CENT_SIDE_CUTE = Object.assign({}, PUCA_SIDE, { Run: riderBob(PUCA_SIDE.Run, 1), Arrow: CENT_ARROW_SIDE });
delete CENT_SIDE_CUTE.Shift;
const CENT_FACING_CUTE = Object.assign({}, PUCA_FACING, { Arrow: CENT_ARROW_FACING });
delete CENT_FACING_CUTE.Shift;
const CENT_SIDE_REAL = Object.assign({}, CENT_SIDE_CUTE, { Run: riderBob(UNI_REAL_RUN_SIDE, 1) });
const CENT_FACING_REAL = Object.assign({}, CENT_FACING_CUTE, { Run: UNI_REAL_RUN_FACING });

function makeCentaur(st) {
    const L = st.line;
    const leg = (id, x, top, fill) => ({ id, pivot: [x, top + 2], svg: st.real
        ? `<path d="M${x - 2.6} ${top} L${x + 2.6} ${top} L${x + 1.7} 55 L${x - 1.7} 55 Z" fill="${fill}"/><path d="M${x - 2.4} 55 H${x + 2.4} L${x + 2.8} 58.4 H${x - 2.8} Z" fill="#2c1d18"/>`
        : `<rect x="${x - 3}" y="${top}" width="6" height="${58 - top}" rx="3" fill="${fill}"/>`,
        over: st.real ? '' : `<path d="M${x - 3} 54.6 h6" stroke="#4a2a14" stroke-width="4"/>` });
    const bow = (d) => `<path d="${d}" fill="none" stroke="${L}" stroke-width="${st.bowOut}"/><path d="${d}" fill="none" stroke="${st.bowCol}" stroke-width="${st.bowIn}" stroke-linecap="round"/>`;
    const eyeShut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2} ${y} Q${x} ${y + 1.6} ${x + 2} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    return {
        side: {
            feet: [32, 58], scale: 1.12, poses: st.sidePoses,
            parts: [
                { id: 'tail', pivot: [52, 40], svg: `<path d="M52 37 C62 37 63 49 58 56 C57 49 55 46 51 44 Z" fill="${st.hair}"/>`, over: st.tailLines },
                leg('legFF', 35, 46, st.far), leg('legBF', 40, 45, st.far),
                leg('legFN', 29, 45, st.coat), leg('legBN', 48, 44, st.coat),
                { id: 'body', pivot: [40, 50], svg: `<ellipse cx="40" cy="41" rx="14" ry="9.5" fill="${st.coat}"/>`,
                  over: `<ellipse cx="42" cy="37" rx="7" ry="3" fill="#fff" opacity=".3"/>${st.coatSide}` },
                { id: 'torso', pivot: [28, 43], svg: `<path d="M21 43 C19 33 21 27 28 27 C35 27 37 33 35 43 Z" fill="${st.skin}"/>
                    <path d="M21.5 37 L34.5 30.5 L35.5 34.5 L22 41 Z" fill="${st.sash}"/>
                    <path d="M33 20 C38 20 40 25 37 30 C36 26 34 24 32 24 Z" fill="${st.hair}"/>
                    <circle cx="27" cy="19" r="8" fill="${st.skin}"/>
                    <path d="M19 19 C18 11 25 9.5 29 10.5 C34 11.5 36 15 35 20 C32 16 27 15 24 16 C22 17 20 18 19 19 Z" fill="${st.hair}"/>`,
                  over: `<path d="M22 24 Q24.5 25.5 26.5 24" stroke="${L}" stroke-width="1.3" fill="none" stroke-linecap="round"/>${st.faceSide}`,
                  eyes: { open: st.eye(24.5, 20), shut: eyeShut([[24.5, 20]]) } },
                { id: 'bow', parent: 'torso', pivot: [20, 32], svg: bow('M12 21 Q3 33 12 45') + `<path d="M12 21 V45" stroke="${st.string}" stroke-width="1"/>
                    <path d="M24 32 L13 33" fill="none" stroke-width="${st.armOut}"/>`,
                  over: `<path d="M24 32 L13 33" stroke="${st.armCol}" stroke-width="${st.armIn}" stroke-linecap="round"/>` },
            ],
        },
        front: {
            feet: [32, 58], scale: 1.12, poses: st.facingPoses,
            parts: [
                { id: 'tail', pivot: [44, 38], svg: `<path d="M43 38 C52 36 56 46 52 55 C50 49 47 46 43 45 Z" fill="${st.hair}"/>` },
                leg('backL', 23, 47, st.far), leg('backR', 41, 47, st.far),
                { id: 'body', pivot: [32, 52], svg: `<ellipse cx="32" cy="45" rx="13" ry="8.6" fill="${st.coat}"/>`, over: st.coatFront },
                leg('legL', 27, 46, st.coat), leg('legR', 37, 46, st.coat),
                { id: 'torso', pivot: [32, 44], svg: `<path d="M24.6 44 C23 34 25 28 32 28 C39 28 41 34 39.4 44 Z" fill="${st.skin}"/>
                    <path d="M25 37 L38.6 30.4 L39.4 34 L25.4 40.6 Z" fill="${st.sash}"/>
                    <circle cx="32" cy="19" r="8" fill="${st.skin}"/>
                    <path d="M24 19 C23 11 29 9.4 33 9.6 C38 10 41 14 40 20 C38 16 35 15 32 15 C28 15 25.6 17 24 19 Z" fill="${st.hair}"/>`,
                  over: `<path d="M29.6 24 Q32 25.6 34.4 24" stroke="${L}" stroke-width="1.3" fill="none" stroke-linecap="round"/>${st.faceFront}`,
                  eyes: { open: st.eye(29, 20) + st.eye(35, 20), shut: eyeShut([[29, 20], [35, 20]]) } },
                { id: 'bow', parent: 'torso', pivot: [20, 33], svg: bow('M18 20 Q10 33 18 46') + `<path d="M18 20 V46" stroke="${st.string}" stroke-width="1"/>
                    <path d="M26 32 L18 33" fill="none" stroke-width="${st.armOut}"/>`,
                  over: `<path d="M26 32 L18 33" stroke="${st.armCol}" stroke-width="${st.armIn}" stroke-linecap="round"/>` },
            ],
        },
        back: {
            feet: [32, 58], scale: 1.12, poses: st.facingPoses,
            parts: [
                leg('legL', 25, 47, st.far), leg('legR', 39, 47, st.far),
                { id: 'torso', pivot: [32, 44], svg: `<path d="M24.6 44 C23 34 25 28 32 28 C39 28 41 34 39.4 44 Z" fill="${st.skin}"/>
                    <path d="M25 30.4 L38.6 37 L38.2 40.6 L24.6 34 Z" fill="${st.sash}"/>
                    <path d="M35 27 L40 25 L43 40 L38 42 Z" fill="${st.quiver}"/>
                    <path d="M37 26 L36 21 M39.4 25 L39 20" stroke="#e5484d" stroke-width="1.6"/>
                    <circle cx="32" cy="19" r="8" fill="${st.hair}"/>
                    <path d="M30 24 C28 30 30 34 32 37 C34 34 36 30 34 24 Z" fill="${st.hair}"/>`,
                  over: `<path d="M27 15 q5 -2.4 10 0" stroke="#fff" stroke-width="1.4" fill="none" opacity=".3" stroke-linecap="round"/>` },
                { id: 'bow', parent: 'torso', pivot: [46, 33], svg: bow('M46 20 Q54 33 46 46') + `<path d="M46 20 V46" stroke="${st.string}" stroke-width="1"/>
                    <path d="M38 32 L46 33" fill="none" stroke-width="${st.armOut}"/>`,
                  over: `<path d="M38 32 L46 33" stroke="${st.armCol}" stroke-width="${st.armIn}" stroke-linecap="round"/>` },
                leg('backL', 27, 46, st.coat), leg('backR', 37, 46, st.coat),
                { id: 'body', pivot: [32, 52], svg: `<ellipse cx="32" cy="45" rx="13" ry="9" fill="${st.coat}"/>`, over: st.coatBack },
                { id: 'tail', pivot: [32, 40], svg: `<path d="M32 39 C26 44 26 52 29.4 58 C32 53 35 48 35 42 Z" fill="${st.hair}"/>` },
            ],
        },
    };
}

/* ---------- CUTE centaur ---------- */
const CTC = '#2b2140';
RIGS.centaur = { name: 'Centaur', color: '#b86b3a', special: 'Arrow', feet: [32, 58], parts: [], poses: CENT_SIDE_CUTE };
RIGS.centaur.views = makeCentaur({
    line: CTC, real: false, sidePoses: CENT_SIDE_CUTE, facingPoses: CENT_FACING_CUTE,
    coat: 'url(#v-b86b3a)', far: 'url(#v-9c5a2e)', hair: 'url(#v-5a3520)', skin: 'url(#v-ffd2ad)', sash: 'url(#v-3f9a5a)', quiver: 'url(#v-6b4226)',
    bowCol: '#c98a1b', bowOut: 5.5, bowIn: 2.3, string: '#fff', armCol: '#ffd2ad', armOut: 4, armIn: 1.6,
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${CTC}"/><circle cx="${x + 0.5}" cy="${y - 0.6}" r=".55" fill="#fff"/>`,
    faceSide: `<circle cx="29" cy="22.5" r="1.8" fill="#ff9fb0" opacity=".6"/>`,
    faceFront: `<circle cx="26.6" cy="22.6" r="1.6" fill="#ff9fb0" opacity=".6"/><circle cx="37.4" cy="22.6" r="1.6" fill="#ff9fb0" opacity=".6"/>`,
    tailLines: '', coatSide: '', coatFront: '', coatBack: '',
});

/* ---------- REALISTIC centaur ---------- */
const CTR = '#3a2416';
RIGS['centaur-real'] = { name: 'Centaur', style: 'Realistic', color: '#a85e2e', special: 'Arrow', outline: CTR, stroke: 1.6, feet: [32, 58], parts: [], poses: CENT_SIDE_REAL };
RIGS['centaur-real'].views = makeCentaur({
    line: CTR, real: true, sidePoses: CENT_SIDE_REAL, facingPoses: CENT_FACING_REAL,
    coat: 'url(#r-chestnut)', far: 'url(#r-chestnutfar)', hair: 'url(#r-hairbrown)', skin: 'url(#r-skin)', sash: 'url(#r-sash)', quiver: '#6b4226',
    bowCol: 'url(#r-bowwood)', bowOut: 4.2, bowIn: 2, string: '#f6efe0', armCol: '#e8b48a', armOut: 3.4, armIn: 1.6,
    eye: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="1.3" ry="1.5" fill="#3a2a14"/><circle cx="${x + 0.4}" cy="${y - 0.6}" r=".45" fill="#fff"/>`,
    faceSide: `<path d="M22.6 17.6 Q24.6 16.6 26.6 17.6" stroke="#5a3a20" stroke-width=".9" fill="none" stroke-linecap="round"/><path d="M20.4 21 q-.8 1.2 .2 1.6" stroke="#c08a62" stroke-width=".7" fill="none"/>`,
    faceFront: `<path d="M27.4 17.6 Q29 16.8 30.6 17.6 M33.4 17.6 Q35 16.8 36.6 17.6" stroke="#5a3a20" stroke-width=".9" fill="none" stroke-linecap="round"/><path d="M32 21 v1.4" stroke="#c08a62" stroke-width=".7"/>`,
    tailLines: `<path d="M55 42 q3 5 2 10 M53 44 q2 4 1.6 8" stroke="#3a2416" stroke-width=".6" fill="none" opacity=".6"/>`,
    coatSide: `<path d="M30 40 q2 4 1 8 M50 38 q2 4 0 9" stroke="#6e3818" stroke-width=".8" fill="none" opacity=".8"/>`,
    coatFront: `<path d="M27 46 q5 2 10 0" stroke="#6e3818" stroke-width=".8" fill="none"/>`,
    coatBack: `<path d="M32 46 v7" stroke="#6e3818" stroke-width=".8"/>`,
});
