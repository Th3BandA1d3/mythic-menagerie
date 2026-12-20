/* =====================================================================
   GLASSBACK SKINK  (cute + realistic, 4 directions)
   A sand lizard with glass crystals growing on its back. It scuttles with
   a side-to-side wiggle (legs on opposite corners move together, like real
   lizards). Special move: Burrow, it dives into the sand and pops back out.
   ===================================================================== */

FX.mound = (x, y, s = 1, tips = false) => `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-14 0 C-10 -7 10 -7 14 0 Z" fill="#e8c88a" stroke="#8a6a3a" stroke-width="1.2" stroke-linejoin="round"/>
    <path d="M-8 -3 q3 -2 6 0 M3 -4 q3 -1.4 5 .6" stroke="#fff3d6" stroke-width="1" fill="none" stroke-linecap="round"/>
    ${tips ? '<path d="M-5 -5 L-3 -11 L-1 -5 Z M1 -5.4 L3.4 -13 L5.6 -5.4 Z" fill="#9ff3ff" stroke="#2b6f80" stroke-width="1"/>' : ''}</g>`;
FX.sandspray = (x, y, s = 1) => [[-9, -4], [-5, -10], [0, -13], [5, -10], [9, -4]]
    .map(([dx, dy], i) => `<circle cx="${x + dx * s}" cy="${y + dy * s}" r="${1.4 + (i % 2) * 0.6}" fill="#e8c88a" stroke="#8a6a3a" stroke-width=".6"/>`).join('');

RIG_DEFS += `
  <linearGradient id="r-sandscale" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3d49a"/><stop offset=".55" stop-color="#d9a660"/><stop offset="1" stop-color="#9c6a34"/></linearGradient>
  <linearGradient id="r-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset=".45" stop-color="#9ff3ff" stop-opacity=".8"/><stop offset="1" stop-color="#4fb8d8" stop-opacity=".85"/></linearGradient>
  <radialGradient id="r-iris-gold" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#fff0a8"/><stop offset=".6" stop-color="#e0a020"/><stop offset="1" stop-color="#8a5a10"/></radialGradient>`;

// lizard gait: legs on opposite corners move together
const SKINK_SIDE = {
    Idle: [
        { parts: { tail: { r: 0 } } },
        { body: { sy: 1.02 }, parts: { tail: { r: -4 }, head: { r: 2 } } },
        { body: { sy: 1.02 }, parts: { tail: { r: -6 } }, blink: true, fx: [['sparkle', 34, 14, '#ffffff', 0.7]] },
        { parts: { tail: { r: -2 }, head: { r: -2 } } },
    ],
    Walk: [
        { parts: { legFront: { r: 18 }, legBack: { r: -14 }, legMid: { r: -10 }, tail: { r: 5 }, head: { r: -2 } } },
        { body: { dy: -0.6 }, parts: { tail: { r: 0 } } },
        { parts: { legFront: { r: -14 }, legBack: { r: 18 }, legMid: { r: 14 }, tail: { r: -5 }, head: { r: 2 } } },
        { body: { dy: -0.6 }, parts: { tail: { r: 0 } } },
    ],
    Run: [
        { body: { r: -4 }, parts: { legFront: { r: 30 }, legBack: { r: -26 }, legMid: { r: -20 }, tail: { r: 10 } }, fx: [['dust', 56, 61, 0.6]] },
        { body: { r: -4, dy: -2 }, parts: { tail: { r: 14 } }, fx: [['speed', 60, 32]] },
        { body: { r: -4 }, parts: { legFront: { r: -26 }, legBack: { r: 30 }, legMid: { r: 26 }, tail: { r: 6 } }, fx: [['dust', 56, 61, 0.6]] },
        { body: { r: -4, dy: -2 }, parts: { tail: { r: 14 } }, fx: [['speed', 60, 32]] },
    ],
    Burrow: [
        { body: { r: -16, sy: 0.92 }, parts: { tail: { r: 16 } }, fx: [['sandspray', 14, 60, 0.8]] },
        { body: { o: 0 }, fx: [['mound', 30, 61, 1, true], ['sandspray', 30, 56, 1]] },
        { body: { dy: -6, r: 10, sy: 1.06 }, parts: { tail: { r: -10 } }, fx: [['mound', 30, 61, 0.8], ['sandspray', 30, 54, 1.3]] },
        { body: { sy: 0.96 }, parts: { head: { r: -4 } }, blink: true, fx: [['sparkle', 30, 12, '#ffffff'], ['sparkle', 44, 18, '#9ff3ff', 0.7]] },
    ],
};
const SKINK_FACING = {
    Idle: SKINK_SIDE.Idle,
    Walk: [
        { body: { r: -3 }, parts: { legL: { r: 14 }, hindR: { r: -12 }, tail: { r: 6 } } },
        { body: { dy: -0.6 } },
        { body: { r: 3 },  parts: { legR: { r: -14 }, hindL: { r: 12 }, tail: { r: -6 } } },
        { body: { dy: -0.6 } },
    ],
    Run: [
        { body: { r: -6 }, parts: { legL: { r: 26 }, hindR: { r: -22 }, tail: { r: 12 } }, fx: [['dust', 48, 61, 0.6]] },
        { body: { dy: -2 } },
        { body: { r: 6 },  parts: { legR: { r: -26 }, hindL: { r: 22 }, tail: { r: -12 } }, fx: [['dust', 16, 61, 0.6]] },
        { body: { dy: -2 } },
    ],
    Burrow: [
        { body: { sy: 0.84, sx: 1.06 }, fx: [['sandspray', 32, 60, 0.8]] },
        { body: { o: 0 }, fx: [['mound', 32, 61, 1, true], ['sandspray', 32, 56, 1]] },
        { body: { dy: -6, sy: 1.08 }, fx: [['mound', 32, 61, 0.8], ['sandspray', 32, 54, 1.3]] },
        { body: { sy: 0.96 }, blink: true, fx: [['sparkle', 24, 12, '#ffffff'], ['sparkle', 42, 16, '#9ff3ff', 0.7]] },
    ],
};

/* ---------- CUTE skink ---------- */
const SC = '#2b2140';
const SK_SPINES_SIDE = `<path d="M20 35 L24 24 L28.5 35 Z M27.5 34 L32.5 21 L37 34 Z M35 36 L40 26 L43 38 Z" fill="url(#v-9ff3ff)"/>`;
RIGS.skink = { name: 'Glassback Skink', color: '#c98a3e', special: 'Burrow', feet: [32, 60], parts: [], poses: SKINK_SIDE };
RIGS.skink.views = {
    side: {
        feet: [32, 54], drop: 6, poses: SKINK_SIDE,
        parts: [
            { id: 'tail', pivot: [40, 40], svg: `<path d="M40 43 C50 46 58 42 60 34 C61 30 57.5 29 57 32 C55 38 48 40 40 38 Z" fill="url(#v-e8b86a)"/>` },
            { id: 'legBack', pivot: [37, 46], svg: `<path d="M37 46 L40 54" fill="none"/>` },
            { id: 'legMid', pivot: [26, 47], svg: `<path d="M26 47 L28 54" fill="none"/>` },
            { id: 'legFront', pivot: [22, 46], svg: `<path d="M22 46 L19 54" fill="none"/>` },
            { id: 'body', pivot: [31, 46], svg: SK_SPINES_SIDE + `<ellipse cx="31" cy="41" rx="14" ry="7.5" fill="url(#v-e8b86a)"/>`,
              over: `<path d="M23 27 L24.5 31 M31.5 24 L32.5 29 M39 29 L40 33" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>
                     <path d="M24 43 Q31 46 40 43" stroke="#c98a3e" stroke-width="2" fill="none" stroke-linecap="round" opacity=".6"/>` },
            { id: 'head', pivot: [18, 40], svg: `<ellipse cx="13" cy="37" rx="9.5" ry="7.5" fill="url(#v-e8b86a)"/>`,
              over: `<path d="M5 40 Q9 42.5 13 41" stroke="${SC}" stroke-width="1.6" fill="none" stroke-linecap="round"/><circle cx="16" cy="40" r="1.8" fill="#ff9f7a" opacity=".55"/>`,
              eyes: { open: `<circle cx="10.5" cy="35" r="2.2" fill="${SC}"/><circle cx="11.2" cy="34.2" r=".7" fill="#fff"/>`,
                      shut: `<path d="M8.4 35.4 Q10.5 37 12.6 35.4" stroke="${SC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
        ],
        scale: 1.04,
    },
    front: {
        feet: [32, 54], drop: 6, scale: 1.2, poses: SKINK_FACING,
        parts: [
            { id: 'tail', pivot: [38, 34], svg: `<path d="M38 37 C46 32 53 30 55 24 C56 21 53 19.4 52 22 C50 27 45 28 37 31.4 Z" fill="url(#v-e8b86a)"/>` },
            { id: 'hindL', pivot: [24, 40], svg: `<path d="M24 40 L17 37" fill="none"/>` },
            { id: 'hindR', pivot: [40, 40], svg: `<path d="M40 40 L47 37" fill="none"/>` },
            { id: 'body', pivot: [32, 46], svg: `<path d="M24 34 L27 23 L30 34 Z M29 33 L32 19 L35 33 Z M34 34 L37 23 L40 34 Z" fill="url(#v-9ff3ff)"/><ellipse cx="32" cy="39" rx="12" ry="7.5" fill="url(#v-e8b86a)"/>`,
              over: `<path d="M27 25.6 L27.8 29 M32 22 L32.6 26.4 M37 25.6 L37.6 29" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>` },
            { id: 'legL', pivot: [23, 46], svg: `<path d="M23 46 L15 53" fill="none"/>` },
            { id: 'legR', pivot: [41, 46], svg: `<path d="M41 46 L49 53" fill="none"/>` },
            { id: 'head', pivot: [32, 50], svg: `<ellipse cx="32" cy="46" rx="10" ry="7.4" fill="url(#v-e8b86a)"/>`,
              over: `<path d="M26 49.4 Q32 52.6 38 49.4" stroke="${SC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
                     <circle cx="24.6" cy="48" r="1.7" fill="#ff9f7a" opacity=".55"/><circle cx="39.4" cy="48" r="1.7" fill="#ff9f7a" opacity=".55"/>`,
              eyes: { open: `<circle cx="27.6" cy="44.4" r="2.2" fill="${SC}"/><circle cx="28.3" cy="43.6" r=".7" fill="#fff"/><circle cx="36.4" cy="44.4" r="2.2" fill="${SC}"/><circle cx="37.1" cy="43.6" r=".7" fill="#fff"/>`,
                      shut: `<path d="M25.6 44.8 Q27.6 46.4 29.6 44.8 M34.4 44.8 Q36.4 46.4 38.4 44.8" stroke="${SC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
        ],
    },
    back: {
        feet: [32, 54], drop: 1, scale: 1.45, poses: SKINK_FACING,
        parts: [
            { id: 'legL', pivot: [24, 40], svg: `<path d="M24 40 L16 36" fill="none"/>` },
            { id: 'legR', pivot: [40, 40], svg: `<path d="M40 40 L48 36" fill="none"/>` },
            { id: 'head', pivot: [32, 34], svg: `<ellipse cx="32" cy="32" rx="8" ry="5.4" fill="url(#v-e8b86a)"/>` },
            { id: 'hindL', pivot: [23, 47], svg: `<path d="M23 47 L15 53" fill="none"/>` },
            { id: 'hindR', pivot: [41, 47], svg: `<path d="M41 47 L49 53" fill="none"/>` },
            { id: 'body', pivot: [32, 46], svg: `<ellipse cx="32" cy="42" rx="12" ry="8.6" fill="url(#v-e8b86a)"/><path d="M28 41 L32 29 L36 41 Z M29 47 L32 38 L35 47 Z" fill="url(#v-9ff3ff)"/>`,
              over: `<path d="M31.4 32 L31.8 36" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>` },
            { id: 'tail', pivot: [32, 50], svg: `<path d="M29 49 C27 54 30 58.6 36 58.4 C40 58.2 42 55.6 40.6 54.4 C37 56 33.4 54 34.4 49 Z" fill="url(#v-e8b86a)"/>` },
        ],
    },
};

/* ---------- REALISTIC skink ---------- */
const SR = '#3a2416';
// a faceted glass crystal: base shape + a lighter facet + an edge line
const CRYSTAL = (x, base, tip, w) => `<path d="M${x - w} ${base} L${x - w * 0.3} ${tip} L${x + w} ${base} Z" fill="url(#r-glass)"/>
    <path d="M${x - w * 0.3} ${tip} L${x + w * 0.1} ${base}" stroke="#ffffff" stroke-width=".7" opacity=".8"/>`;
const R_SPINES_SIDE = CRYSTAL(24, 35, 22, 4.4) + CRYSTAL(32.4, 34, 18.6, 5) + CRYSTAL(40, 36, 24, 4.2) + CRYSTAL(46, 39, 30, 3);
const SCALE_DOTS = `<g fill="#9c6a34" opacity=".55"><circle cx="22" cy="40" r=".9"/><circle cx="27" cy="38.6" r="1.1"/><circle cx="33" cy="39" r=".9"/><circle cx="38" cy="40.4" r="1.1"/><circle cx="30" cy="43" r=".8"/></g>
    <path d="M18 44 Q30 48.4 44 44.6" stroke="#f6e2b8" stroke-width="1.2" fill="none" opacity=".8"/>`;
const TOES = (x, y, dir = -1) => `<path d="M${x} ${y} l${dir * 2.4} .6 M${x} ${y} l${dir * 1.4} 1.8 M${x} ${y} l${-dir * 0.6} 1.8" stroke="${SR}" stroke-width=".9" stroke-linecap="round"/>`;
const SKINK_RLEG = (x1, y1, x2, y2, x3, y3, dir) => `<path d="M${x1} ${y1} L${x2} ${y2} L${x3} ${y3}" stroke="${SR}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M${x1} ${y1} L${x2} ${y2} L${x3} ${y3}" stroke="#d9a660" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${TOES(x3, y3, dir)}`;
const R_SKINK_EYE = (x, y) => ({
    open: `<ellipse cx="${x}" cy="${y}" rx="2.2" ry="2" fill="url(#r-iris-gold)" stroke="${SR}" stroke-width=".8"/><ellipse cx="${x}" cy="${y}" rx=".5" ry="1.6" fill="${SR}"/><circle cx="${x - 0.7}" cy="${y - 0.7}" r=".5" fill="#fff"/>`,
    shut: `<path d="M${x - 2.2} ${y + 0.2} Q${x} ${y + 1.6} ${x + 2.2} ${y + 0.2}" stroke="${SR}" stroke-width="1" fill="none" stroke-linecap="round"/>` });

RIGS['skink-real'] = { name: 'Glassback Skink', style: 'Realistic', color: '#9c6a34', special: 'Burrow', outline: SR, stroke: 1.6, feet: [32, 60], parts: [], poses: SKINK_SIDE };
RIGS['skink-real'].views = {
    side: {
        feet: [32, 54], drop: 6, scale: 1.04, poses: SKINK_SIDE,
        parts: [
            { id: 'tail', pivot: [42, 42], svg: `<path d="M42 44.6 C50 47 57 45 61 39 C63 36 62 33 60 34 C57 40 51 42 42 39 Z" fill="url(#r-sandscale)"/>`,
              over: `<path d="M47 43.4 l.4 1.2 M52 42.6 l.4 1.2 M57 40 l.6 1" stroke="#9c6a34" stroke-width=".8" stroke-linecap="round"/>` },
            { id: 'legBack', pivot: [38, 46], under: SKINK_RLEG(38, 45, 42, 49, 40, 54.4, 1), svg: '' },
            { id: 'legMid', pivot: [28, 46], under: SKINK_RLEG(28, 46, 31, 50, 29.4, 54.6, -1), svg: '' },
            { id: 'body', pivot: [31, 46], svg: R_SPINES_SIDE + `<path d="M17 41 C17 36 24 33.6 31 33.6 C39 33.6 45 36.6 45 41.4 C45 46 38 48 31 48 C23 48 17 46 17 41 Z" fill="url(#r-sandscale)"/>`,
              over: SCALE_DOTS },
            { id: 'legFront', pivot: [21, 46], under: SKINK_RLEG(21, 45, 17, 49, 18.6, 54.6, -1), svg: '' },
            { id: 'head', pivot: [18, 40], svg: `<path d="M3.6 39 C3.6 35 8 31.6 13.6 31.6 C19 31.6 22 35 22 39 C22 43 18 45 13 45 C8 45 3.6 43.4 3.6 39 Z" fill="url(#r-sandscale)"/>`,
              over: `<path d="M4 40.6 Q9 42.6 15 41.6" stroke="${SR}" stroke-width=".9" fill="none" stroke-linecap="round"/><circle cx="5.6" cy="37.6" r=".5" fill="${SR}"/>
                     <path d="M9 33.6 q3 -1.4 7 -.6" stroke="#fff" stroke-opacity=".4" stroke-width="1.2" fill="none" stroke-linecap="round"/>`,
              eyes: R_SKINK_EYE(11.4, 36.8) },
        ],
    },
    front: {
        feet: [32, 54], drop: 6, scale: 1.2, poses: SKINK_FACING,
        parts: [
            { id: 'tail', pivot: [38, 34], svg: `<path d="M38 37 C46 33 53 30.6 56 24 C57.4 21 55 19 53.6 21.4 C51 27 45 28.6 37 31.4 Z" fill="url(#r-sandscale)"/>` },
            { id: 'hindL', pivot: [24, 40], under: SKINK_RLEG(24, 40, 19, 37, 15.6, 39.6, -1), svg: '' },
            { id: 'hindR', pivot: [40, 40], under: SKINK_RLEG(40, 40, 45, 37, 48.4, 39.6, 1), svg: '' },
            { id: 'body', pivot: [32, 46], svg: CRYSTAL(27, 34, 22, 3.6) + CRYSTAL(32.4, 33, 18, 4.2) + CRYSTAL(37.6, 34, 22, 3.6) +
                `<path d="M20 39 C20 34 26 32 32 32 C38 32 44 34 44 39 C44 44 38 46 32 46 C26 46 20 44 20 39 Z" fill="url(#r-sandscale)"/>`,
              over: `<g fill="#9c6a34" opacity=".55"><circle cx="25" cy="38" r=".9"/><circle cx="39" cy="38" r=".9"/><circle cx="32" cy="36" r="1"/></g>` },
            { id: 'legL', pivot: [24, 46], under: SKINK_RLEG(24, 46, 18, 48, 15.4, 53.4, -1), svg: '' },
            { id: 'legR', pivot: [40, 46], under: SKINK_RLEG(40, 46, 46, 48, 48.6, 53.4, 1), svg: '' },
            { id: 'head', pivot: [32, 50], svg: `<path d="M22.4 46 C22.4 41.6 27 39.4 32 39.4 C37 39.4 41.6 41.6 41.6 46 C41.6 50.6 37 53.4 32 53.4 C27 53.4 22.4 50.6 22.4 46 Z" fill="url(#r-sandscale)"/>`,
              over: `<path d="M25.6 49.6 Q32 52.4 38.4 49.6" stroke="${SR}" stroke-width=".9" fill="none" stroke-linecap="round"/><circle cx="30.4" cy="47.4" r=".45" fill="${SR}"/><circle cx="33.6" cy="47.4" r=".45" fill="${SR}"/>
                     <path d="M27 41.4 q5 -1.6 10 0" stroke="#fff" stroke-opacity=".4" stroke-width="1.2" fill="none" stroke-linecap="round"/>`,
              eyes: { open: R_SKINK_EYE(26.4, 44.6).open + R_SKINK_EYE(37.6, 44.6).open, shut: R_SKINK_EYE(26.4, 44.6).shut + R_SKINK_EYE(37.6, 44.6).shut } },
        ],
    },
    back: {
        feet: [32, 54], drop: 1, scale: 1.45, poses: SKINK_FACING,
        parts: [
            { id: 'legL', pivot: [24, 40], under: SKINK_RLEG(24, 40, 19, 37, 15.6, 39.6, -1), svg: '' },
            { id: 'legR', pivot: [40, 40], under: SKINK_RLEG(40, 40, 45, 37, 48.4, 39.6, 1), svg: '' },
            { id: 'head', pivot: [32, 34], svg: `<ellipse cx="32" cy="32" rx="8" ry="5.4" fill="url(#r-sandscale)"/>` },
            { id: 'hindL', pivot: [24, 47], under: SKINK_RLEG(24, 47, 18, 49, 15.4, 54, -1), svg: '' },
            { id: 'hindR', pivot: [40, 47], under: SKINK_RLEG(40, 47, 46, 49, 48.6, 54, 1), svg: '' },
            { id: 'body', pivot: [32, 46], svg: `<path d="M20 42 C20 36.6 26 34 32 34 C38 34 44 36.6 44 42 C44 47.6 38 50.6 32 50.6 C26 50.6 20 47.6 20 42 Z" fill="url(#r-sandscale)"/>` + CRYSTAL(32, 41, 29, 4) + CRYSTAL(32, 47.4, 38, 3.2),
              over: `<g fill="#9c6a34" opacity=".55"><circle cx="25" cy="42" r=".9"/><circle cx="39" cy="42" r=".9"/><circle cx="26" cy="46.6" r=".8"/><circle cx="38" cy="46.6" r=".8"/></g>` },
            { id: 'tail', pivot: [32, 50], svg: `<path d="M29.4 49.4 C27.4 54 30 58.6 36 58.4 C40 58.2 42 55.6 40.6 54.4 C37 56 33.6 54 34.6 49.4 Z" fill="url(#r-sandscale)"/>` },
        ],
    },
};
