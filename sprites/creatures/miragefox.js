/* =====================================================================
   MIRAGE FOX  (cute + realistic, 4 directions)
   A desert fox with a shimmering lavender tail tip. Special move: Mirage,
   it shimmers and splits into see-through copies (the "echo" frames), like
   heat haze in the desert, then snaps back.
   ===================================================================== */

RIG_DEFS += `
  <linearGradient id="r-foxfur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7c27a"/><stop offset=".55" stop-color="#e08a3a"/><stop offset="1" stop-color="#a85a22"/></linearGradient>
  <linearGradient id="r-foxfar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9964e"/><stop offset="1" stop-color="#8a4818"/></linearGradient>
  <linearGradient id="r-mirage" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#e4d4ff"/><stop offset="1" stop-color="#a68ae8"/></linearGradient>`;

const FOX_FACING = {
    Idle: [
        { parts: { tail: { r: 0 } } },
        { body: { sy: 1.015 }, parts: { tail: { r: -5 }, earR: { r: 6 } } },
        { body: { sy: 1.015 }, parts: { tail: { r: -8 } }, blink: true },
        { parts: { tail: { r: -3 }, head: { r: 2 } }, fx: [['sparkle', 56, 18, '#c9b3ff', 0.6]] },
    ],
    Walk: [
        { body: { r: -3 }, parts: { pawL: { dy: -2.5 }, tail: { r: 6 }, head: { r: -2 } } },
        { body: { dy: -1.5 } },
        { body: { r: 3 },  parts: { pawR: { dy: -2.5 }, tail: { r: -6 }, head: { r: 2 } } },
        { body: { dy: -1.5 } },
    ],
    Run: [
        { body: { sy: 0.9, sx: 1.06 }, parts: { earL: { r: -10 }, earR: { r: 10 }, tail: { r: 10 } }, fx: [['dust', 48, 61, 0.7]] },
        { body: { dy: -7, sy: 1.08, sx: 0.95 }, parts: { pawL: { dy: -2 }, pawR: { dy: -2 }, earL: { r: -16 }, earR: { r: 16 }, tail: { r: 16 } } },
        { body: { dy: -4, sy: 1.03 }, parts: { earL: { r: -12 }, earR: { r: 12 }, tail: { r: 8 } } },
        { body: { sy: 0.94, sx: 1.04 }, parts: { earL: { r: -8 }, earR: { r: 8 } }, fx: [['dust', 16, 61, 0.8]] },
    ],
    Mirage: [
        { body: { sy: 0.96 }, blink: true, fx: [['glow', 32, 38, 14, '#e4d4ff', 0.7]] },
        { body: { o: 0.6 }, echo: [{ dx: -12, o: 0.3 }, { dx: 12, o: 0.3 }], fx: [['sparkle', 10, 20, '#c9b3ff', 0.7]] },
        { body: { o: 0.4 }, echo: [{ dx: -20, o: 0.22 }, { dx: 20, o: 0.22 }], fx: [['sparkle', 54, 16, '#c9b3ff', 0.8], ['sparkle', 6, 34, '#e4d4ff', 0.6]] },
        { body: { sy: 1.03 }, fx: [['burst', 32, 30, '#c9b3ff', 1.6]] },
    ],
};
const FOX_SIDE = {
    Idle: FOX_FACING.Idle,
    Walk: [
        { parts: { pawFront: { dx: -3 }, pawBack: { dx: 2 }, tail: { r: 4 }, head: { r: -2 } } },
        { body: { dy: -2, r: 3 }, parts: { pawFront: { dx: -4, dy: -2 }, tail: { r: 8 } } },
        { parts: { pawFront: { dx: 1 }, pawBack: { dx: -2 }, tail: { r: 2 } } },
        { body: { dy: -1, sy: 0.98 }, parts: { pawBack: { dx: -3, dy: -1.5 }, head: { r: -1 } } },
    ],
    Run: [
        { body: { sx: 0.94, sy: 1.03 }, parts: { pawFront: { dx: 5 }, pawBack: { dx: -5 }, earL: { r: 10 }, earR: { r: 10 } }, fx: [['dust', 56, 61, 0.7]] },
        { body: { dy: -7, sx: 1.12, sy: 0.92, r: -6 }, parts: { pawFront: { dx: -7, dy: -2 }, pawBack: { dx: 7, dy: -1 }, tail: { r: 20 }, earL: { r: 22 }, earR: { r: 22 } }, fx: [['speed', 62, 34]] },
        { body: { dy: -4, sx: 1.05, sy: 0.97, r: 3 }, parts: { pawFront: { dx: -4 }, pawBack: { dx: 4 }, tail: { r: 14 }, earL: { r: 16 }, earR: { r: 16 } }, fx: [['speed', 62, 34]] },
        { body: { sx: 0.96, sy: 1.02 }, parts: { pawFront: { dx: 3 }, pawBack: { dx: -3 }, earL: { r: 8 }, earR: { r: 8 } }, fx: [['dust', 56, 61, 1]] },
    ],
    Mirage: [
        { body: { sy: 0.96 }, blink: true, fx: [['glow', 34, 38, 14, '#e4d4ff', 0.7]] },
        { body: { o: 0.6 }, echo: [{ dx: -14, o: 0.3 }, { dx: 14, o: 0.3 }] },
        { body: { o: 0.4 }, echo: [{ dx: -22, o: 0.22 }, { dx: 22, o: 0.22 }], fx: [['sparkle', 56, 16, '#c9b3ff', 0.8]] },
        { body: { sy: 1.03 }, fx: [['burst', 30, 30, '#c9b3ff', 1.6]] },
    ],
};

/* ---------- CUTE mirage fox ---------- */
const XC = '#2b2140';
const FOX_TWINKLE = `<path d="M59 20 l.9 2.2 2.2.9 -2.2.9 -.9 2.2 -.9 -2.2 -2.2 -.9 2.2 -.9 Z" fill="#c9b3ff"/>`;
const HAPPY_EYES = (pts) => ({
    open: `<path d="${pts.map(([x, y]) => `M${x - 2} ${y} Q${x} ${y - 2} ${x + 2} ${y}`).join(' ')}" stroke="${XC}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    shut: `<path d="${pts.map(([x, y]) => `M${x - 2} ${y - 0.6} L${x + 2} ${y - 0.6}`).join(' ')}" stroke="${XC}" stroke-width="2" fill="none" stroke-linecap="round"/>` });
RIGS.miragefox = { name: 'Mirage Fox', color: '#e0782a', special: 'Mirage', feet: [32, 60], parts: [], poses: FOX_FACING };
RIGS.miragefox.views = {
    front: {
        feet: [32, 60], poses: FOX_FACING,
        parts: [
            { id: 'tail', pivot: [42, 50], svg: `<path d="M40 52 C55 54 61 41 57 28 C55 21 50 23 51 29 C53 38 48 45 40 45 Z" fill="url(#v-f0a04b)"/>
                <path d="M57 28 C55 21 50 23 51 29 C51.6 32 55.5 33 57 28 Z" fill="#e4d4ff"/>`, over: FOX_TWINKLE },
            { id: 'body', pivot: [32, 57], svg: `<path d="M21 57 C17 45 21 34 32 34 C43 34 47 45 43 57 Z" fill="url(#v-f0a04b)"/>
                <path d="M26 57 C25 47 28 41 32 41 C36 41 39 47 38 57 Z" fill="#fff6e8"/>` },
            { id: 'pawL', pivot: [27, 57], svg: `<ellipse cx="27.4" cy="57.6" rx="4" ry="2.4" fill="#fff6e8"/>` },
            { id: 'pawR', pivot: [37, 57], svg: `<ellipse cx="36.6" cy="57.6" rx="4" ry="2.4" fill="#fff6e8"/>` },
            { id: 'head', pivot: [32, 36], svg: `<path d="M18 26 C18 18 24 14 32 14 C40 14 46 18 46 26 C46 32 40 36 32 37 C24 36 18 32 18 26 Z" fill="url(#v-f0a04b)"/>`,
              over: `<ellipse cx="32" cy="30.5" rx="7.5" ry="5" fill="#fff6e8"/><circle cx="32" cy="27.5" r="2.3" fill="${XC}"/>
                     <path d="M29.5 32 Q32 34 34.5 32" stroke="${XC}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,
              eyes: HAPPY_EYES([[26, 23], [38, 23]]) },
            { id: 'earL', parent: 'head', behind: true, pivot: [24, 18], svg: `<path d="M20 21 L17 4 L29 15 Z" fill="url(#v-f0a04b)"/>`, over: `<path d="M20.5 17 L19.5 9 L25 14 Z" fill="#ffb3a8"/>` },
            { id: 'earR', parent: 'head', behind: true, pivot: [40, 18], svg: `<path d="M44 21 L47 4 L35 15 Z" fill="url(#v-f0a04b)"/>`, over: `<path d="M43.5 17 L44.5 9 L39 14 Z" fill="#ffb3a8"/>` },
        ],
    },
    side: {
        feet: [32, 60], poses: FOX_SIDE,
        parts: [
            { id: 'tail', pivot: [42, 50], svg: `<path d="M40 54 C56 56 62 42 58 29 C56 22 51 24 52 30 C54 39 49 46 40 47 Z" fill="url(#v-f0a04b)"/>
                <path d="M58 29 C56 22 51 24 52 30 C52.6 33 56.5 34 58 29 Z" fill="#e4d4ff"/>`, over: FOX_TWINKLE },
            { id: 'pawBack', pivot: [40, 56], svg: `<ellipse cx="40" cy="57.6" rx="5" ry="2.4" fill="url(#v-f0a04b)"/>` },
            { id: 'body', pivot: [33, 57], svg: `<path d="M22 57 C19 46 24 37 34 37 C43 37 47 46 45 57 Z" fill="url(#v-f0a04b)"/>
                <path d="M22.6 57 C21.4 49 24 44 28 43 C30 48 30.4 53 29.4 57 Z" fill="#fff6e8"/>` },
            { id: 'pawFront', pivot: [25, 56], svg: `<ellipse cx="24.6" cy="57.8" rx="4.4" ry="2.4" fill="#fff6e8"/>` },
            { id: 'head', pivot: [28, 36], svg: `<path d="M10 29 C12 26 16 24 20 22 C22 17 27 14 32 15 C38 16 41 21 40 27 C39 33 33 36 27 36 C22 36 17 33 13 32 C11 31.6 10 30.6 10 29 Z" fill="url(#v-f0a04b)"/>`,
              over: `<path d="M10.6 29.6 C13 31.4 18 32 22 31 C22 34 18 35 14.6 34 C12.6 33.2 11.2 31.6 10.6 29.6 Z" fill="#fff6e8"/>
                     <circle cx="10.4" cy="28.6" r="1.8" fill="${XC}"/><path d="M15 32.6 Q17 33.8 19 33" stroke="${XC}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
              eyes: HAPPY_EYES([[24, 24.6]]) },
            { id: 'earR', parent: 'head', behind: true, pivot: [36, 17], svg: `<path d="M32 18 L38 2.6 L41.6 17 Z" fill="url(#v-f0a04b)" opacity=".85"/>` },
            { id: 'earL', parent: 'head', behind: true, pivot: [29, 17], svg: `<path d="M25 19 L27.4 2.6 L35 15 Z" fill="url(#v-f0a04b)"/>`, over: `<path d="M27 16.4 L28 8.6 L32 14 Z" fill="#ffb3a8"/>` },
        ],
    },
    back: {
        feet: [32, 60], poses: FOX_FACING,
        parts: [
            { id: 'pawL', pivot: [27, 57], svg: `<ellipse cx="27.4" cy="57.6" rx="4" ry="2.4" fill="url(#v-f0a04b)"/>` },
            { id: 'pawR', pivot: [37, 57], svg: `<ellipse cx="36.6" cy="57.6" rx="4" ry="2.4" fill="url(#v-f0a04b)"/>` },
            { id: 'body', pivot: [32, 57], svg: `<path d="M21 57 C17 45 21 34 32 34 C43 34 47 45 43 57 Z" fill="url(#v-f0a04b)"/>` },
            { id: 'head', pivot: [32, 36], svg: `<path d="M18 26 C18 18 24 14 32 14 C40 14 46 18 46 26 C46 32 40 36 32 37 C24 36 18 32 18 26 Z" fill="url(#v-f0a04b)"/>` },
            { id: 'earL', parent: 'head', pivot: [24, 18], svg: `<path d="M20 21 L17 4 L29 15 Z" fill="url(#v-f0a04b)"/>` },
            { id: 'earR', parent: 'head', pivot: [40, 18], svg: `<path d="M44 21 L47 4 L35 15 Z" fill="url(#v-f0a04b)"/>` },
            { id: 'tail', pivot: [36, 52], svg: `<path d="M38 57.4 C52 58 58 48 55 37 C54 31 49.6 32 50.4 37 C52 45 47.6 50.6 38 51 Z" fill="url(#v-f0a04b)"/>
                <path d="M55 37 C54 31 49.6 32 50.4 37 C51 40 54 40.6 55 37 Z" fill="#e4d4ff"/>`, over: FOX_TWINKLE },
        ],
    },
};

/* ---------- REALISTIC mirage fox ---------- */
const XR = '#3a2416';
const R_FOX_EYE = (x, y, rx = 1.9) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="2.1" fill="url(#r-iris-gold)" stroke="${XR}" stroke-width=".9"/><ellipse cx="${x}" cy="${y + 0.2}" rx=".7" ry="1.4" fill="${XR}"/><circle cx="${x - 0.6}" cy="${y - 0.7}" r=".55" fill="#fff"/>`;
const R_FOX_SHUT = (x, y) => `M${x - 2} ${y + 0.2} Q${x} ${y + 1.6} ${x + 2} ${y + 0.2}`;
const R_TAIL_FRONT = `<path d="M38 53 C54 56 62 44 58.4 30 C57 23.6 51.4 23 51.6 29.6 C52.4 39 48 45.4 38.6 46 Z" fill="url(#r-foxfur)"/>
    <path d="M58.4 30 C57 23.6 51.4 23 51.6 29.6 C52 33.6 56.6 35 58.4 30 Z" fill="url(#r-mirage)"/>`;
const R_TAIL_FUR = `<path d="M44 50 q4 -.6 7 -3 M48 44 q3 -1 4.6 -4.6 M53 37 q1.4 -2 1.4 -4" stroke="#a85a22" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".8"/>${FOX_TWINKLE}`;
const R_FOX_EAR = (d, inner) => `<path d="${d}" fill="url(#r-foxfur)"/>${inner ? `<path d="${inner}" fill="#ffc9bd" stroke="none"/>` : ''}`;
const R_FLEG = (id, x) => ({ id, pivot: [x, 46], svg: `
    <path d="M${x - 1.8} 45 L${x + 1.8} 45 L${x + 1.5} 57.4 L${x - 1.5} 57.4 Z" fill="url(#r-foxfur)"/>
    <ellipse cx="${x}" cy="58.4" rx="2.8" ry="1.6" fill="#fff6e8"/>`,
    over: `<path d="M${x - 0.8} 59 v-1 M${x + 0.8} 59 v-1" stroke="${XR}" stroke-width=".6" stroke-linecap="round"/>` });

RIGS['miragefox-real'] = { name: 'Mirage Fox', style: 'Realistic', color: '#b85a1c', special: 'Mirage', outline: XR, stroke: 1.6, feet: [32, 60], parts: [], poses: FOX_FACING };
RIGS['miragefox-real'].views = {
    front: {
        feet: [32, 60], poses: FOX_FACING,
        parts: [
            { id: 'tail', pivot: [42, 50], svg: R_TAIL_FRONT, over: R_TAIL_FUR },
            { id: 'body', pivot: [32, 57], svg: `
                <path d="M22.4 57 C19.6 46 23 36 32 36 C41 36 44.4 46 41.6 57 Z" fill="url(#r-foxfur)"/>
                <path d="M26.6 56 C26 47.6 28.6 41 32 41 C35.4 41 38 47.6 37.4 56 Z" fill="#fff6e8" stroke="none"/>`,
              over: `<path d="M29.6 45 q2.4 1.4 4.8 0 M29 49 q3 1.4 6 0" stroke="#e8d4b8" stroke-width=".8" fill="none"/>` },
            R_FLEG('pawL', 28.6), R_FLEG('pawR', 35.4),
            { id: 'head', pivot: [32, 36], svg: `
                <path d="M20 26 C20 19 25.4 15.6 32 15.6 C38.6 15.6 44 19 44 26 C44 32 39 35.6 32 36.6 C25 35.6 20 32 20 26 Z" fill="url(#r-foxfur)"/>
                <path d="M21 28 C23 32 27 34.6 32 35.4 C37 34.6 41 32 43 28 C40 30 36 30.6 32 30.6 C28 30.6 24 30 21 28 Z" fill="#fff6e8" stroke="none"/>`,
              over: `<path d="M30.4 28.6 C30.6 27.6 33.4 27.6 33.6 28.6 C33.4 29.8 32.4 30.4 32 30.4 C31.6 30.4 30.6 29.8 30.4 28.6 Z" fill="${XR}"/>
                     <path d="M32 30.4 v1.4 M32 31.8 q-1.4 1 -2.6 .4 M32 31.8 q1.4 1 2.6 .4" stroke="${XR}" stroke-width=".8" fill="none" stroke-linecap="round"/>
                     <path d="M29.4 30.4 L22 29 M29.4 31.4 L22.4 32.8 M34.6 30.4 L42 29 M34.6 31.4 L41.6 32.8" stroke="#fff" stroke-opacity=".8" stroke-width=".5"/>
                     <path d="M24 19.6 C27 17.4 37 17.4 40 19.6" stroke="#fff" stroke-opacity=".35" stroke-width="1.3" fill="none" stroke-linecap="round"/>`,
              eyes: { open: R_FOX_EYE(27, 24.6) + R_FOX_EYE(37, 24.6),
                      shut: `<path d="${R_FOX_SHUT(27, 24.6)} ${R_FOX_SHUT(37, 24.6)}" stroke="${XR}" stroke-width="1" fill="none" stroke-linecap="round"/>` } },
            { id: 'earL', parent: 'head', behind: true, pivot: [24, 19], svg: R_FOX_EAR('M21.6 22 L14.6 1.6 L30 16 Z', 'M21.6 18.4 L17.6 6.6 L26.4 15.4 Z') },
            { id: 'earR', parent: 'head', behind: true, pivot: [40, 19], svg: R_FOX_EAR('M42.4 22 L49.4 1.6 L34 16 Z', 'M42.4 18.4 L46.4 6.6 L37.6 15.4 Z') },
        ],
    },
    side: {
        feet: [32, 60], poses: FOX_SIDE,
        parts: [
            { id: 'tail', pivot: [42, 50], svg: `<path d="M40 54 C56 56.4 62.6 43 58.6 29.4 C57 23 51.4 23.4 52 30 C53.6 39 49 46 40 47 Z" fill="url(#r-foxfur)"/>
                <path d="M58.6 29.4 C57 23 51.4 23.4 52 30 C52.6 33.6 57 35 58.6 29.4 Z" fill="url(#r-mirage)"/>`, over: R_TAIL_FUR },
            { id: 'pawBack', pivot: [42, 50], svg: `<path d="M37 56 C36 50 40 46.6 45 47.6 C48.4 48.6 48 54 45.6 56.4 Z" fill="url(#r-foxfar)"/>
                <path d="M36.4 58.6 C36.4 56.8 40 56.4 46 56.8 C47.4 57.2 47.4 59 46 59.2 L37.6 59.4 Z" fill="#fff6e8"/>` },
            { id: 'body', pivot: [33, 57], svg: `<path d="M23 56 C20.6 46 25 38 34 38 C42.6 38 46.4 46 44.4 56 C38 57.6 28 57.6 23 56 Z" fill="url(#r-foxfur)"/>
                <path d="M23.6 55 C22.6 48 25 44 28.6 43.4 C30.4 48 30.6 52 29.6 56 Z" fill="#fff6e8" stroke="none"/>`,
              over: `<path d="M34 42 q4 -1 8 1 M38 47 q3 -.4 5 1.4" stroke="#a85a22" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".8"/>` },
            { id: 'pawFront', pivot: [26, 46], svg: `<path d="M24.4 45 L28 45 L27.4 57.4 L24.2 57.4 Z" fill="url(#r-foxfur)"/><ellipse cx="25" cy="58.4" rx="3.2" ry="1.6" fill="#fff6e8"/>` },
            { id: 'head', pivot: [28, 36], svg: `
                <path d="M9.6 29 C11.6 26 15.6 24 19.6 22.4 C21.6 17.4 26.6 14.6 31.6 15.4 C37.6 16.4 40.6 21 40 27 C39.4 33 33 36 27 36 C22 36 17 33.4 13 32.4 C11 32 9.6 30.6 9.6 29 Z" fill="url(#r-foxfur)"/>
                <path d="M10.4 29.8 C13 31.6 18 32.2 22.4 31.2 C24 33.4 27 34.4 30 34.4 C27 36 21 35.6 17 34.4 C13.6 33.4 11.4 31.8 10.4 29.8 Z" fill="#fff6e8" stroke="none"/>`,
              over: `<ellipse cx="10" cy="28.6" rx="1.7" ry="1.4" fill="${XR}"/>
                     <path d="M12 30.6 L5 29.4 M12.4 31.6 L5.6 33.4" stroke="#fff" stroke-opacity=".8" stroke-width=".5"/>
                     <path d="M22 19.4 C25 16.6 31 16 35 17.4" stroke="#fff" stroke-opacity=".35" stroke-width="1.3" fill="none" stroke-linecap="round"/>`,
              eyes: { open: R_FOX_EYE(23.6, 24.4, 1.6),
                      shut: `<path d="${R_FOX_SHUT(23.6, 24.4)}" stroke="${XR}" stroke-width="1" fill="none" stroke-linecap="round"/>` } },
            { id: 'earR', parent: 'head', behind: true, pivot: [36, 17], svg: `<path d="M31.6 18 L39.4 0.6 L42.4 17.4 Z" fill="url(#r-foxfar)"/>` },
            { id: 'earL', parent: 'head', behind: true, pivot: [29, 17], svg: R_FOX_EAR('M24.4 19 L26 0.6 L35.4 15.4 Z', 'M26.4 16 L27.2 5.6 L32.6 14 Z') },
        ],
    },
    back: {
        feet: [32, 60], poses: FOX_FACING,
        parts: [
            R_FLEG('pawL', 28.6), R_FLEG('pawR', 35.4),
            { id: 'body', pivot: [32, 57], svg: `<path d="M22.4 57 C19.6 46 23 36 32 36 C41 36 44.4 46 41.6 57 Z" fill="url(#r-foxfur)"/>`,
              over: `<path d="M27 42 q5 -2 10 0 M26 48 q6 -1.6 12 0" stroke="#a85a22" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".8"/>` },
            { id: 'head', pivot: [32, 36], svg: `<path d="M20 26 C20 19 25.4 15.6 32 15.6 C38.6 15.6 44 19 44 26 C44 32 39 35.6 32 36.6 C25 35.6 20 32 20 26 Z" fill="url(#r-foxfur)"/>`,
              over: `<path d="M28 22 q4 -1.6 8 0 M27 28 q5 1.6 10 0" stroke="#a85a22" stroke-width=".8" fill="none" stroke-linecap="round" opacity=".7"/>` },
            { id: 'earL', parent: 'head', behind: true, pivot: [24, 19], svg: `<path d="M21.6 22 L14.6 1.6 L30 16 Z" fill="url(#r-foxfar)"/>` },
            { id: 'earR', parent: 'head', behind: true, pivot: [40, 19], svg: `<path d="M42.4 22 L49.4 1.6 L34 16 Z" fill="url(#r-foxfar)"/>` },
            { id: 'tail', pivot: [36, 52], svg: `<path d="M38 57.4 C52 58 58.4 48 55.4 36.6 C54.4 30.6 49.6 31.6 50.4 37 C52 45 47.6 50.6 38 51 Z" fill="url(#r-foxfur)"/>
                <path d="M55.4 36.6 C54.4 30.6 49.6 31.6 50.4 37 C51 40.4 54.4 41 55.4 36.6 Z" fill="url(#r-mirage)"/>`, over: R_TAIL_FUR },
        ],
    },
};
