/* =====================================================================
   PHOENIX  (cute + realistic, 4 directions)
   The fire bird: scarlet and gold, with a crest of flame feathers and a
   long, trailing tail. It struts when it walks and flies when it runs.
   Its wings are drawn twice: folded (Idle and Walk) and open (Run and
   Rebirth), and each move only shows the pair it needs ("onlyIn").
   Special move: Rebirth, it bursts into flame, a chick peeks out of the
   ashes, and then the grown phoenix rises again.
   Loads after imp.js (flames) and shared-bodies.js (feather wings).
   ===================================================================== */

// one big bonfire flame standing on (x, y)
FX.pyre = (x, y, s = 1) => FX.flame(x - 13 * s, y, 1.7 * s) + FX.flame(x + 13 * s, y, 1.8 * s) + FX.flame(x, y + 1, 3.3 * s);
// a heap of ashes with a tiny phoenix chick peeking out; back = seen from behind
FX.ashchick = (x, y, back = false) => `<g transform="translate(${x} ${y})" stroke="#2b2140" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M-1 -23 C-4 -27 -3 -31 0 -34 C0 -31 3 -31 3 -27 C5 -28 5 -30 5 -31 C8 -28 6 -24 3 -22 Z" fill="#ff8a3d"/>
    <circle cx="0" cy="-14" r="9.6" fill="#ffb84d"/>
    ${back ? '' : `<path d="M-2.6 -13 L2.6 -13 L0 -9 Z" fill="#ffe066" stroke-width="1.4"/><g stroke="none"><circle cx="-4.4" cy="-15.4" r="2" fill="#2b2140"/><circle cx="4.4" cy="-15.4" r="2" fill="#2b2140"/><circle cx="-5" cy="-16.2" r=".7" fill="#fff"/><circle cx="3.8" cy="-16.2" r=".7" fill="#fff"/><circle cx="-6.6" cy="-11.8" r="1.6" fill="#ff7a6a" opacity=".7"/><circle cx="6.6" cy="-11.8" r="1.6" fill="#ff7a6a" opacity=".7"/></g>`}
    <path d="M-19 0 C-18 -5 -13 -5 -11 -8 C-8 -11 -5 -7 -2 -8.6 C2 -10.4 5 -7 8 -9 C12 -9.6 13 -5 16 -4.6 C19 -3.6 19.6 -1.4 19 0 Z" fill="#8f8a94"/>
    <path d="M-12 -3 h4 M-2 -4.6 h5 M8 -3 h4" stroke="#6b6070" stroke-width="1.2" fill="none"/><circle cx="-8" cy="-5" r=".9" fill="#ff8a3d" stroke="none"/><circle cx="6" cy="-2" r=".9" fill="#ff8a3d" stroke="none"/></g>`;

RIG_DEFS += `
  <linearGradient id="r-phxbody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4704a"/><stop offset=".5" stop-color="#cc3428"/><stop offset="1" stop-color="#7e1620"/></linearGradient>
  <linearGradient id="r-phxbelly" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd66a"/><stop offset="1" stop-color="#e8762c"/></linearGradient>
  <linearGradient id="r-phxfeather" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d8402c"/><stop offset=".55" stop-color="#f08a30"/><stop offset="1" stop-color="#ffd860"/></linearGradient>
  <linearGradient id="r-phxcovert" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8543a"/><stop offset="1" stop-color="#98202a"/></linearGradient>
  <linearGradient id="r-phxtail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a82430"/><stop offset=".55" stop-color="#e86a2a"/><stop offset="1" stop-color="#ffdc68"/></linearGradient>`;

const PHX_IDLE = [
    { parts: {} },
    { body: { sy: 1.015 }, parts: { head: { dy: -0.5 }, tail: { r: 3 }, crest: { r: 4 } } },
    { body: { sy: 1.015 }, parts: { head: { dy: -0.5 }, tail: { r: 5 }, crest: { r: 7 } }, blink: true, fx: [['ember', 52, 22, 0.7]] },
    { parts: { head: { r: 5 }, tail: { r: 2 }, crest: { r: 3 } }, fx: [['ember', 56, 14, 0.5]] },
];
const PHX_REBIRTH = (up, chickBack) => [
    { body: { sy: 1.05 }, parts: { ...up, crest: { sy: 1.2 } }, blink: true, fx: [['flamering', 32, 60, 1.1]] },
    { body: { o: 0 }, fx: [['pyre', 32, 60, 1]] },
    { body: { o: 0 }, fx: [['ashchick', 32, 60, chickBack], ['embers', 32, 26, 1]] },
    { body: { dy: -8, sy: 1.04 }, parts: { ...up, crest: { sy: 1.25 }, tail: { r: 6 } }, fx: [['flamering', 32, 61, 0.8], ['sparkle', 6, 4, '#ffe66d'], ['sparkle', 58, 2, '#ffe66d', 0.8]] },
];
const PHX_SIDE = {
    Idle: PHX_IDLE,
    // a proud strut: birds push their head forward, then hold it still while the body catches up
    Walk: [
        { body: { r: -2 }, parts: { legL: { r: 22 }, legR: { r: -20 }, head: { dx: -2 }, tail: { r: 3 } } },
        { body: { dy: -1.2 }, parts: { legR: { dy: -2, r: 6 }, head: { dx: 0.6 } } },
        { body: { r: -2 }, parts: { legL: { r: -20 }, legR: { r: 22 }, head: { dx: -2 }, tail: { r: -3 } } },
        { body: { dy: -1.2 }, parts: { legL: { dy: -2, r: 6 }, head: { dx: 0.6 } } },
    ],
    // flying: wings up, middle, down, middle; legs tuck back and the tail streams behind
    Run: [
        { body: { dy: -9, r: -8 },  parts: { wing: { r: -14 }, wingFar: { r: -10 }, legL: { r: -58, dy: -2 }, legR: { r: -64, dy: -2 }, tail: { r: 4 }, crest: { r: 24 } }, fx: [['ember', 62, 52, 0.8]] },
        { body: { dy: -11, r: -8 }, parts: { wing: { r: 26 }, wingFar: { r: 22 }, legL: { r: -58, dy: -2 }, legR: { r: -64, dy: -2 }, tail: { r: -2 }, crest: { r: 28 } }, fx: [['ember', 66, 56, 0.6]] },
        { body: { dy: -13, r: -8 }, parts: { wing: { r: 74 }, wingFar: { r: 64 }, legL: { r: -58, dy: -2 }, legR: { r: -64, dy: -2 }, tail: { r: -7 }, crest: { r: 24 } }, fx: [['ember', 60, 58, 0.7]] },
        { body: { dy: -11, r: -8 }, parts: { wing: { r: 28 }, wingFar: { r: 24 }, legL: { r: -58, dy: -2 }, legR: { r: -64, dy: -2 }, tail: { r: -1 }, crest: { r: 20 } }, fx: [['ember', 66, 54, 0.6]] },
    ],
    Rebirth: PHX_REBIRTH({ wing: { r: -16 }, wingFar: { r: -22 }, head: { r: 12 } }, false),
};
const PHX_LEGS_UP = { legL: { dy: -3 }, legR: { dy: -3 } };
const PHX_FACING = (chickBack) => ({
    Idle: PHX_IDLE,
    Walk: [
        { body: { r: -3 }, parts: { legL: { dy: -2.6 }, head: { r: 3 }, tail: { r: 3 } } },
        { body: { dy: -1.2 } },
        { body: { r: 3 }, parts: { legR: { dy: -2.6 }, head: { r: -3 }, tail: { r: -3 } } },
        { body: { dy: -1.2 } },
    ],
    Run: [
        { body: { dy: -9 },  parts: { ...PHX_LEGS_UP, wingL: { r: 14 }, wingR: { r: -14 } }, fx: [['ember', 50, 56, 0.7]] },
        { body: { dy: -11 }, parts: { ...PHX_LEGS_UP, wingL: { r: -18 }, wingR: { r: 18 } } },
        { body: { dy: -13 }, parts: { ...PHX_LEGS_UP, wingL: { r: -54 }, wingR: { r: 54 } }, fx: [['ember', 16, 58, 0.7]] },
        { body: { dy: -11 }, parts: { ...PHX_LEGS_UP, wingL: { r: -20 }, wingR: { r: 20 } } },
    ],
    Rebirth: PHX_REBIRTH({ wingL: { r: 6 }, wingR: { r: -6 } }, chickBack),
});
const PHX_FRONT = PHX_FACING(false), PHX_BACK = PHX_FACING(true);

function makePhoenix(st) {
    const L = st.line, OPEN = ['Run', 'Rebirth'], FOLDED = ['Idle', 'Walk'];
    const shut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2.4} ${y} Q${x} ${y + 2} ${x + 2.4} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
    const leg = (id, x, lean) => ({ id, pivot: [x, 51], svg: `<path d="M${x - st.shin} 49 V56.6 H${x + st.shin} V49 Z" fill="${st.gold}"/>` + (st.real
        ? [-2.6, 2.6, 0].map(d => `<ellipse cx="${x + lean + d}" cy="57.8" rx="1.9" ry="1.7" fill="${st.gold}"/>`).join('')
        : `<ellipse cx="${x + lean}" cy="57.4" rx="4.6" ry="2.5" fill="${st.gold}"/>`),
        over: st.real ? `<path d="M${x - 1.2} 53 h2.4 M${x - 1.2} 54.8 h2.4" stroke="#8f5a14" stroke-width=".6"/>` : '' });
    // a tail plume: a long ribbon with a round "eye" near the tip, like a peacock's
    const plume = (x, y, rot, len, w, c) => frond(x, y, rot, len, w, c, st.rib)
        + `<circle transform="translate(${x} ${y}) rotate(${rot})" cx="${w * 0.25}" cy="${len * 0.8}" r="${st.eyeSpot}" fill="${st.spot}" stroke="none"/>`;
    const tuft = (x, y, rot, len, w, c) => `<path transform="translate(${x} ${y}) rotate(${rot})" d="M${-w} 0 C${-w * 1.6} ${-len * 0.5} ${-w * 0.4} ${-len * 0.7} ${w * 0.4} ${-len} C${w * 1.8} ${-len * 0.6} ${w * 1.5} ${-len * 0.3} ${w} 0 Z" fill="${c}"/>`;
    const wing = (x, y, o = {}) => featherWing(x, y, { n: st.real ? 7 : 5, fat: st.real ? 2.7 : 3.4, feather: st.feather, covert: st.covert, line2: st.featherLine, ...o });
    const [red, orange, yellow] = st.tailColors;
    const neckRuff = (cx, cy, rx) => `<path d="${fluffPath(cx, cy, rx, 4.6, 8, -90)}" fill="${st.belly}"/>`;
    const crestFront = [tuft(27.6, 14, -24, 10, 2.2, orange), tuft(36.4, 14, 24, 10, 2.2, orange), tuft(32, 13.6, 0, 13, 2.6, yellow)].join('');
    return {
        side: {
            feet: [33, 59], scale: 0.98, poses: PHX_SIDE,
            parts: [
                { id: 'wingFar', onlyIn: OPEN, pivot: [31, 37], svg: wing(31, 36, { s: 0.9, feather: st.wingFar, covert: st.wingFar }) },
                { id: 'tail', pivot: [42, 44], svg: plume(41, 43, -100, 25, 2.9, red) + plume(41, 46, -58, 23, 2.9, red) + plume(41, 44.6, -80, 27, 3.1, orange) },
                leg('legR', 37, -1.4), leg('legL', 29.6, -1.4),
                { id: 'body', pivot: [33, 52], svg: `<path d="M20.6 40 C20.6 33 25 30 31 31 C39 32.4 45 37 46 43 C46 49 40 53 33 53 C25.6 53 20.6 48 20.6 40 Z" fill="${st.coat}"/><path d="M20.6 40 C20.6 36 22 33.4 24.6 32 C28 38 28.6 46 27.6 51.6 C23.4 49.6 20.6 45.6 20.6 40 Z" fill="${st.belly}"/>`, over: st.bodySide },
                { id: 'fold', onlyIn: FOLDED, pivot: [31, 40], svg: `<path d="M29.6 38 C33 33.4 42 34.6 47 39.6 C50 42.6 52.6 45 54.6 45.6 C52 48 48.6 48.4 45.6 47.6 C46 49 45.6 50 44.6 50.6 C38 51 30 47.6 29.6 38 Z" fill="${st.covert}"/><path d="M36 42.6 C41 42.4 46 44.6 50.4 46.6 M35.6 46 C39 46.4 42.4 47.6 45.6 47.6" fill="none" stroke-width="${st.foldW}"/>`, over: st.foldSide },
                { id: 'head', pivot: [26, 32], svg: neckRuff(26.4, 32.4, 7) + `<path d="M13.6 21.6 C9.4 21 5.8 23.4 6 28 C8.6 26.8 11 27.2 14 27.4 Z" fill="${st.beak}"/><circle cx="22.6" cy="22.6" r="10.4" fill="${st.coat}"/>`,
                  over: `<path d="M7.4 25.4 Q10.4 24.2 14.4 25.4" stroke="${L}" stroke-width="${st.thin}" fill="none" stroke-linecap="round"/>${st.faceSide}`,
                  eyes: { open: st.eye(19.2, 21), shut: shut([[19.2, 21.4]]) } },
                { id: 'crest', parent: 'head', behind: true, pivot: [26, 14], svg: tuft(28.6, 17.6, 62, 12, 2.4, red) + tuft(26.6, 15.4, 38, 13, 2.4, orange) + tuft(23.4, 14, 14, 12, 2.4, yellow) },
                { id: 'wing', onlyIn: OPEN, pivot: [34, 39], svg: wing(34, 39, { s: 1.04 }) },
            ],
        },
        front: {
            feet: [32, 59], poses: PHX_FRONT,
            parts: [
                { id: 'wingL', onlyIn: OPEN, pivot: [25, 40], svg: wing(24, 40, { s: 0.92, flip: true }) }, { id: 'wingR', onlyIn: OPEN, pivot: [39, 40], svg: wing(40, 40, { s: 0.92 }) },
                { id: 'tail', pivot: [32, 48], svg: plume(34, 46, -112, 24, 2.8, red) + plume(30, 46, 112, 24, 2.8, red) + plume(34, 48, -86, 25, 2.9, orange) + plume(30, 48, 86, 25, 2.9, orange) },
                leg('legL', 27.6, -0.4), leg('legR', 36.4, 0.4),
                { id: 'body', pivot: [32, 52], svg: `<path d="M20.4 42 C20.4 34 25 30.6 32 30.6 C39 30.6 43.6 34 43.6 42 C43.6 49.6 38.6 53 32 53 C25.4 53 20.4 49.6 20.4 42 Z" fill="${st.coat}"/><path d="M25 40 C25 34.6 28 33 32 33 C36 33 39 34.6 39 40 C39 47 36 51 32 51 C28 51 25 47 25 40 Z" fill="${st.belly}"/>`, over: st.bodyFront },
                { id: 'fold', onlyIn: FOLDED, pivot: [32, 38], svg: `<path d="M22.4 35 C17.6 37 16.4 44 19 51.4 C22.6 50.4 25 46.6 25.4 42 C25.4 38.6 24.4 36 22.4 35 Z M41.6 35 C46.4 37 47.6 44 45 51.4 C41.4 50.4 39 46.6 38.6 42 C38.6 38.6 39.6 36 41.6 35 Z" fill="${st.covert}"/><path d="M21.6 40 C20.6 43 20.4 46 20.8 48.6 M42.4 40 C43.4 43 43.6 46 43.2 48.6" fill="none" stroke-width="${st.foldW}"/>` },
                { id: 'head', pivot: [32, 32], svg: neckRuff(32, 32.6, 7.6) + `<circle cx="32" cy="22.8" r="10.8" fill="${st.coat}"/><path d="M28.4 24.4 Q32 21.8 35.6 24.4 Q35.2 28.4 32 31 Q28.8 28.4 28.4 24.4 Z" fill="${st.beak}"/>`,
                  over: st.faceFront, eyes: { open: st.eye(26.6, 20.8) + st.eye(37.4, 20.8), shut: shut([[26.6, 21.2], [37.4, 21.2]]) } },
                { id: 'crest', parent: 'head', behind: true, pivot: [32, 14], svg: crestFront },
            ],
        },
        back: {
            feet: [32, 59], poses: PHX_BACK,
            parts: [
                leg('legL', 27.6, -0.4), leg('legR', 36.4, 0.4),
                { id: 'head', pivot: [32, 32], svg: `<circle cx="32" cy="22.8" r="10.8" fill="${st.coat}"/>` + neckRuff(32, 32.6, 7.6), over: st.headBack },
                { id: 'crest', parent: 'head', pivot: [32, 14], svg: crestFront },
                { id: 'body', pivot: [32, 52], svg: `<path d="M20.4 42 C20.4 34 25 31.6 32 31.6 C39 31.6 43.6 34 43.6 42 C43.6 49.6 38.6 53 32 53 C25.4 53 20.4 49.6 20.4 42 Z" fill="${st.coat}"/>`, over: st.bodyBack },
                { id: 'tail', pivot: [32, 42], svg: plume(29.6, 42, 38, 20, 2.7, red) + plume(34.4, 42, -38, 20, 2.7, red) + plume(32, 41, 0, 20, 3.1, orange) },
                { id: 'fold', onlyIn: FOLDED, pivot: [32, 38], svg: `<path d="M30.6 36 C24 33.6 18.4 37 18 43 C17.8 47 18.8 50 20.6 52 C25.6 50 30.4 44 30.6 36 Z M33.4 36 C40 33.6 45.6 37 46 43 C46.2 47 45.2 50 43.4 52 C38.4 50 33.6 44 33.4 36 Z" fill="${st.covert}"/><path d="M26.6 40 C25.6 43.6 23.4 46.6 21 48.6 M37.4 40 C38.4 43.6 40.6 46.6 43 48.6" fill="none" stroke-width="${st.foldW}"/>` },
                { id: 'wingL', onlyIn: OPEN, pivot: [28, 40], svg: wing(28, 40, { s: 0.98, flip: true }) }, { id: 'wingR', onlyIn: OPEN, pivot: [36, 40], svg: wing(36, 40, { s: 0.98 }) },
            ],
        },
    };
}

/* ---------- CUTE phoenix ---------- */
const PHXC = '#2b2140';
RIGS.phoenix = { name: 'Phoenix', color: '#e0503a', special: 'Rebirth', feet: [33, 59], parts: [], poses: PHX_SIDE };
RIGS.phoenix.views = makePhoenix({
    line: PHXC, real: false, shin: 2, thin: 1.3, foldW: 1.8, coat: 'url(#v-ff5a4e)', belly: 'url(#v-ffd34d)', covert: 'url(#v-b8323a)', feather: 'url(#v-ff8a3d)', wingFar: 'url(#v-c8553d)',
    beak: 'url(#v-ffe066)', gold: 'url(#v-ffb84d)', tailColors: ['url(#v-ff5a4e)', 'url(#v-ff8a3d)', 'url(#v-ffd34d)'], rib: '', spot: '#ffe066', eyeSpot: 1.5, featherLine: '',
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="${PHXC}"/><circle cx="${x - 0.9}" cy="${y - 0.9}" r="1" fill="#fff"/>`,
    faceSide: `<circle cx="22.6" cy="26.4" r="2.1" fill="#ffc0b0" opacity=".75"/>`,
    faceFront: `<circle cx="24.6" cy="25.8" r="2" fill="#ffc0b0" opacity=".75"/><circle cx="39.4" cy="25.8" r="2" fill="#ffc0b0" opacity=".75"/>`,
    headBack: '', bodySide: '', bodyFront: '', bodyBack: '', foldSide: '',
});

/* ---------- REALISTIC phoenix ---------- */
const PHXR = '#2a1712';
const PHX_SCALLOP = (pts, c = '#7e1620') => `<g fill="none" stroke="${c}" stroke-width=".7" opacity=".8" stroke-linecap="round">${pts.map(([x, y]) => `<path d="M${x} ${y} q1.6 1.8 3.2 0"/>`).join('')}</g>`;
RIGS['phoenix-real'] = { name: 'Phoenix', style: 'Realistic', color: '#a82430', special: 'Rebirth', outline: PHXR, stroke: 1.6, feet: [33, 59], parts: [], poses: PHX_SIDE };
RIGS['phoenix-real'].views = makePhoenix({
    line: PHXR, real: true, shin: 1.5, thin: 0.9, foldW: 1, coat: 'url(#r-phxbody)', belly: 'url(#r-phxbelly)', covert: 'url(#r-phxcovert)', feather: 'url(#r-phxfeather)', wingFar: '#98302a',
    beak: 'url(#r-beak)', gold: 'url(#r-beak)', tailColors: ['url(#r-phxtail)', 'url(#r-phxtail)', 'url(#r-phxbelly)'], rib: '#7e1620', spot: '#c02a3a', eyeSpot: 1.3, featherLine: '#8a2420',
    eye: (x, y) => `<circle cx="${x}" cy="${y}" r="2.3" fill="url(#r-iris-gold)" stroke="${PHXR}" stroke-width=".9"/><circle cx="${x}" cy="${y}" r="1.1" fill="#1a0a08"/><circle cx="${x - 0.7}" cy="${y - 0.8}" r=".6" fill="#fff"/>`,
    faceSide: PHX_SCALLOP([[23, 26], [26, 22], [21, 28.6], [25.6, 28]]) + `<path d="M15.6 18.6 Q19 16.6 22.8 18" stroke="#ffd860" stroke-width="1.1" fill="none" stroke-linecap="round"/>`,
    faceFront: PHX_SCALLOP([[23, 26], [37.8, 26], [30.4, 17]]) + `<path d="M23.4 18.4 Q26 16.4 29.4 18.2 M40.6 18.4 Q38 16.4 34.6 18.2" stroke="#ffd860" stroke-width="1.1" fill="none" stroke-linecap="round"/>`,
    headBack: PHX_SCALLOP([[26, 20], [30.4, 20], [34.8, 20], [28.2, 24], [32.6, 24]]),
    bodySide: PHX_SCALLOP([[22.6, 38], [24.4, 42], [22.8, 45]], '#c05a20'),
    bodyFront: PHX_SCALLOP([[28, 38], [32.8, 38], [30.4, 42], [28, 46], [32.8, 46]], '#c05a20'),
    bodyBack: PHX_SCALLOP([[30.4, 37]]),
    foldSide: PHX_SCALLOP([[33, 39], [37, 38], [41, 40]], '#ffb070'),
});
