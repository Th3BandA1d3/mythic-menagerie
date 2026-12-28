/* =====================================================================
   CREATURE RIGS  (the "puppets" for the sprite sheets)

   A sprite sheet is a grid of pictures. Each ROW is one animation and
   each picture in a row is one FRAME, like a flip book:
       row 1 = Idle    (standing, breathing, blinking)
       row 2 = Walk
       row 3 = Run
       row 4 = Special (each creature gets its own move)

   Instead of painting 16 separate pictures, each creature is cut into
   PARTS (feet, body, head, hat...) like a paper puppet. For every frame we
   say how far to move, turn or squash each part. Same idea as Trevor's
   reference sheets, but the computer does the drawing.

   The shapes are copied from the game's art (index.html, <symbol id="art-...">),
   so the creatures look the same in the game and on the sheets.
   Drawing grid: 64 x 64, x goes right, y goes DOWN. Creatures face LEFT.

   A pose is a list of 4 frames. Each frame can have:
       body:  {dx, dy, r, sx, sy}  moves the WHOLE creature (r = turn in degrees,
                                    sx/sy = stretch sideways / up-down, 1 = normal)
       parts: { partName: {dx, dy, r, sx, sy} }  moves just one part
       blink: true                  closes the eyes
       fx:    [...]                 little effects: dust, dirt, sparkles...
   ===================================================================== */

const OUTLINE = '#2b2140';

const RIGS = {

    /* ---------------- GNOME ---------------- */
    gnome: {
        name: 'Gnome', color: '#c0392b', special: 'Dig',
        feet: [32, 61],                       // the point the whole body turns around
        // Parts are drawn in this order (later = on top).
        // pivot = the point a part turns/squashes around.
        parts: [
            { id: 'footL', pivot: [24, 58], svg: `<ellipse cx="24" cy="58" rx="7" ry="4" fill="url(#v-6b4226)"/>` },
            { id: 'footR', pivot: [40, 58], svg: `<ellipse cx="40" cy="58" rx="7" ry="4" fill="url(#v-6b4226)"/>` },
            { id: 'body', pivot: [32, 57], svg: `
                <path d="M17 57 C16 44 22 38 32 38 C42 38 48 44 47 57 Z" fill="url(#v-3d7be0)"/>
                <rect x="28" y="47" width="8" height="6" rx="1.5" fill="url(#v-f2b84b)"/>` },
            { id: 'head', pivot: [32, 42], svg: `
                <circle cx="32" cy="33" r="11" fill="url(#v-ffd2ad)"/>
                <path d="M20.5 33 C21 47 26 54 32 54 C38 54 43 47 43.5 33 C40 38 36 40 32 40 C28 40 24 38 20.5 33 Z" fill="url(#v-ffffff)"/>
                <path d="M24.5 40 Q28.5 36.5 32 39.5 Q35.5 36.5 39.5 40 Q35.5 43 32 41.5 Q28.5 43 24.5 40 Z" fill="url(#v-ffffff)"/>
                <circle cx="32" cy="36.5" r="3.6" fill="url(#v-ff8f86)"/>`,
              eyes: { open: `<circle cx="27" cy="32" r="1.9" fill="${OUTLINE}"/><circle cx="37" cy="32" r="1.9" fill="${OUTLINE}"/>`,
                      shut: `<path d="M25 32.5 Q27 34 29 32.5 M35 32.5 Q37 34 39 32.5" stroke="${OUTLINE}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
            { id: 'hat', pivot: [32, 28], parent: 'head', svg: `
                <path d="M16 27 C20 16 30 6 46 2 C41 10 44 19 48 27 C38 30 26 30 16 27 Z" fill="url(#v-e5484d)"/>`,
              shine: `<path d="M22 23 C25 16 31 11 38 8" stroke="#fff" stroke-opacity=".5" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
        ],
        poses: {
            // Idle: slow breathing, the hat tip sways, a blink on frame 3.
            Idle: [
                { body: { sy: 1.00 }, parts: { head: { dy: 0 }, hat: { r: 0 } } },
                { body: { sy: 1.025, sx: 0.99 }, parts: { head: { dy: -0.6 }, hat: { r: -2 } } },
                { body: { sy: 1.03, sx: 0.985 }, parts: { head: { dy: -0.8 }, hat: { r: -3 } }, blink: true },
                { body: { sy: 1.01 }, parts: { head: { dy: -0.3 }, hat: { r: -1 } } },
            ],
            // Walk: feet take turns lifting, the body bobs and rocks a little.
            Walk: [
                { body: { dy: 0,  r: -3 }, parts: { footL: { dx: -5, dy: -3, r: -14 }, footR: { dx: 3 }, hat: { r: 3 } } },
                { body: { dy: -1.5 },      parts: { footL: { dx: -1 }, footR: { dx: 1, dy: -1 }, hat: { r: 1 } } },
                { body: { dy: 0,  r: 3 },  parts: { footR: { dx: -5, dy: -3, r: -14 }, footL: { dx: 3 }, hat: { r: -2 } } },
                { body: { dy: -1.5 },      parts: { footR: { dx: -1 }, footL: { dx: 1, dy: -1 }, hat: { r: 1 } } },
            ],
            // Run: leans forward, big steps, both feet off the ground in frames 2 and 4,
            // the hat flops backward, and dust puffs kick up behind.
            Run: [
                { body: { r: -9, dy: 0 },  parts: { footL: { dx: -6, dy: -4, r: -20 }, footR: { dx: 5, dy: -1, r: 15 }, hat: { r: 8 } }, fx: [['dust', 50, 60, 0.6]] },
                { body: { r: -10, dy: -4, sy: 1.04 }, parts: { footL: { dx: -2, dy: -2 }, footR: { dx: 1, dy: -3 }, hat: { r: 12 } }, fx: [['dust', 56, 58, 1]] },
                { body: { r: -9, dy: 0 },  parts: { footR: { dx: -6, dy: -4, r: -20 }, footL: { dx: 5, dy: -1, r: 15 }, hat: { r: 8 } }, fx: [['dust', 50, 60, 0.6]] },
                { body: { r: -10, dy: -4, sy: 1.04 }, parts: { footR: { dx: -2, dy: -2 }, footL: { dx: 1, dy: -3 }, hat: { r: 12 } }, fx: [['dust', 56, 58, 1]] },
            ],
            // Dig (special): bends down and scoops dirt back over its shoulder,
            // then pops up with a fresh sprout. (Gnomes love a tidy garden!)
            Dig: [
                { body: { r: -14, sy: 0.94 }, parts: { head: { dy: 1 }, hat: { r: 6 } }, fx: [['hole', 6, 61]] },
                { body: { r: -20, sy: 0.9 },  parts: { head: { dy: 2 }, hat: { r: 10 }, footR: { dy: -2 } }, fx: [['hole', 6, 61], ['dirt', 0.3]] },
                { body: { r: -8, sy: 0.96 },  parts: { hat: { r: 4 } }, fx: [['hole', 6, 61], ['dirt', 1]] },
                { body: { dy: -3, sy: 1.05, sx: 0.97 }, parts: { head: { dy: -1 }, hat: { r: -6 } }, blink: true, fx: [['sprout', 6, 61], ['sparkle', 6, 44, '#ffe66d'], ['sparkle', 19, 40, '#ffe66d', 0.7]] },
            ],
        },
    },

    /* ---------------- JACKALOPE ---------------- */
    jackalope: {
        name: 'Jackalope', color: '#8a5a2b', special: 'Jump',
        feet: [36, 59],
        parts: [
            { id: 'tail', pivot: [50, 44], svg: `<circle cx="54" cy="42" r="5.5" fill="url(#v-ffffff)"/>` },
            { id: 'body', pivot: [38, 50], svg: `
                <ellipse cx="38" cy="45" rx="16" ry="12" fill="url(#v-c8945e)"/>
                <ellipse cx="30" cy="49" rx="6" ry="6.5" fill="url(#v-f3dcc0)" stroke="none"/>` },
            { id: 'haunch', pivot: [44, 50], svg: `<path d="M35 57 C34 47 44 42 50 48 C53 52 51 57 45 57 Z" fill="url(#v-b5804b)"/>` },
            { id: 'paw', pivot: [27, 54], svg: `<ellipse cx="24" cy="56.5" rx="5.5" ry="3.2" fill="url(#v-f3dcc0)"/>` },
            { id: 'head', pivot: [24, 40], svg: `
                <ellipse cx="34" cy="15" rx="4.5" ry="11" transform="rotate(30 34 15)" fill="url(#v-c8945e)"/>
                <circle cx="22" cy="33" r="11.5" fill="url(#v-c8945e)"/>
                <ellipse cx="14.5" cy="37.5" rx="5.5" ry="4.2" fill="url(#v-f3dcc0)"/>`,
              under: `
                <path d="M17 24 L13 13 M13 13 L7 10 M13 13 L14 5 M24 22 L27 12 M27 12 L33 9 M27 12 L25 5" stroke="${OUTLINE}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M17 24 L13 13 M13 13 L7 10 M13 13 L14 5 M24 22 L27 12 M27 12 L33 9 M27 12 L25 5" stroke="#f4e2bd" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
              over: `
                <ellipse cx="34" cy="15" rx="1.8" ry="7.5" transform="rotate(30 34 15)" fill="#ffb3c1"/>
                <ellipse cx="10" cy="35.5" rx="2.2" ry="1.7" fill="#ff7b9c"/>
                <circle cx="25" cy="37" r="2.6" fill="#ff9fb0" opacity=".6"/>`,
              eyes: { open: `<circle cx="19" cy="30.5" r="2.7" fill="${OUTLINE}"/><circle cx="18.1" cy="29.6" r="1" fill="#fff"/>`,
                      shut: `<path d="M16.5 31 Q19 33 21.5 31" stroke="${OUTLINE}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
        ],
        poses: {
            // Idle: nose twitches (tiny head bob), tail flicks, a blink.
            Idle: [
                { parts: { head: { r: 0 }, tail: { r: 0 } } },
                { body: { sy: 1.02 }, parts: { head: { r: 3, dy: -0.5 }, tail: { dy: -1 } } },
                { body: { sy: 1.02 }, parts: { head: { r: 1, dy: -0.5 } }, blink: true },
                { parts: { head: { r: -2 }, tail: { dy: -0.5 } } },
            ],
            // Walk: a soft hop-hop. Front paw reaches, back leg pushes.
            Walk: [
                { body: { dy: 0 },  parts: { paw: { dx: -3 }, haunch: { dx: 2, r: 6 }, head: { r: -3 } } },
                { body: { dy: -3, r: 4 }, parts: { paw: { dx: -5, dy: -2 }, haunch: { dx: 3, r: 12 }, tail: { dy: -1 }, head: { r: 2 } } },
                { body: { dy: -1, r: -2 }, parts: { paw: { dx: 0 }, haunch: { dx: -2, r: -4 }, head: { r: 0 } } },
                { body: { dy: 0, sy: 0.97 }, parts: { paw: { dx: 1 }, haunch: { dx: -3, r: -8 }, head: { r: -2 } } },
            ],
            // Run: real bunny bounds! Gather (bunched up), then stretch out in the air.
            Run: [
                { body: { sx: 0.92, sy: 1.04 }, parts: { paw: { dx: 6, dy: -1 }, haunch: { dx: -6, r: -12 }, head: { r: 4 } }, fx: [['dust', 56, 59, 0.7]] },
                { body: { dy: -6, sx: 1.12, sy: 0.92, r: -6 }, parts: { paw: { dx: -7, dy: -2 }, haunch: { dx: 6, r: 25 }, head: { r: -4 } }, fx: [['speed', 58, 40]] },
                { body: { dy: -4, sx: 1.06, sy: 0.96, r: 4 }, parts: { paw: { dx: -4, dy: 1 }, haunch: { dx: 3, r: 12 } }, fx: [['speed', 58, 40]] },
                { body: { sx: 0.95, sy: 1.02 }, parts: { paw: { dx: 3 }, haunch: { dx: -4, r: -8 }, head: { r: 2 } }, fx: [['dust', 56, 59, 1]] },
            ],
            // Jump (special): crouch... launch... the big leap... land.
            Jump: [
                { body: { sy: 0.86, sx: 1.06 }, parts: { haunch: { dx: -2, r: -8 }, head: { dy: 2, r: -4 } }, blink: true },
                { body: { dy: -10, r: 18, sy: 1.08, sx: 0.95 }, parts: { haunch: { dx: 5, r: 30 }, paw: { dx: -2, dy: -3 } }, fx: [['dust', 40, 60, 1]] },
                { body: { dy: -16, r: -4, sx: 1.1, sy: 0.94 }, parts: { haunch: { dx: 6, r: 28 }, paw: { dx: -7, dy: -1 }, tail: { dy: -2 } }, fx: [['sparkle', 6, 4, '#ffe66d'], ['sparkle', 52, 10, '#ffffff', 0.7]] },
                { body: { dy: -3, r: -14 }, parts: { paw: { dx: -4, dy: 1 }, haunch: { dx: 1, r: 6 } }, fx: [['dust', 14, 61, 0.8]] },
            ],
        },
    },
};

/* ---------- little drawing helpers ---------- */

// Turns {dx, dy, r, sx, sy} into an SVG transform around a pivot point.
function toTransform(t, pivot) {
    if (!t) return '';
    const [px, py] = pivot;
    const dx = t.dx || 0, dy = t.dy || 0, r = t.r || 0, sx = t.sx ?? 1, sy = t.sy ?? 1;
    return `translate(${dx} ${dy}) translate(${px} ${py}) rotate(${r}) scale(${sx} ${sy}) translate(${-px} ${-py})`;
}

// Small effects that make the moves read better (dust, dirt, sparkles...).
const FX = {
    dust: (x, y, s = 1) => `<g opacity="${0.55 * s + 0.2}" fill="#e9dcc3" stroke="#b8a589" stroke-width="1.2">
        <circle cx="${x}" cy="${y - 2}" r="${3.2 * s}"/><circle cx="${x + 4 * s}" cy="${y - 4}" r="${2.4 * s}"/><circle cx="${x + 7 * s}" cy="${y - 1.5}" r="${1.7 * s}"/></g>`,
    speed: (x, y) => `<g stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity=".85">
        <path d="M${x} ${y} h8 M${x + 2} ${y + 7} h6 M${x - 1} ${y - 7} h5"/></g>`,
    hole: (x, y) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="2.6" fill="#5b3a21" stroke="${OUTLINE}" stroke-width="1.4"/>`,
    dirt: (t) => {                                   // clods flying back over the shoulder
        const pts = [[40, 22, 2.4], [50, 14, 1.8], [56, 26, 2], [46, 8, 1.4]];
        return pts.map(([x, y, r], i) => `<circle cx="${x - 14 + t * 14 + i}" cy="${y + 10 - t * 10}" r="${r}" fill="#7a4e2d" stroke="${OUTLINE}" stroke-width="1"/>`).join('');
    },
    sprout: (x, y) => `<g stroke="${OUTLINE}" stroke-width="1.4" stroke-linejoin="round">
        <ellipse cx="${x}" cy="${y}" rx="7" ry="2.2" fill="#6b4226"/>
        <path d="M${x} ${y} V${y - 9}" stroke="#2f7a3a" stroke-width="2"/>
        <path d="M${x} ${y - 6} C${x - 7} ${y - 8} ${x - 8} ${y - 14} ${x - 2} ${y - 13} C${x - 1} ${y - 10} ${x} ${y - 8} ${x} ${y - 6} Z" fill="#7bd17f"/>
        <path d="M${x} ${y - 8} C${x + 6} ${y - 10} ${x + 8} ${y - 15} ${x + 2} ${y - 15} C${x} ${y - 12} ${x} ${y - 10} ${x} ${y - 8} Z" fill="#9be39c"/></g>`,
    sparkle: (x, y, c = '#ffe66d', s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -5 L1.3 -1.3 L5 0 L1.3 1.3 L0 5 L-1.3 1.3 L-5 0 L-1.3 -1.3 Z"
        fill="${c}" stroke="${OUTLINE}" stroke-width="1" stroke-linejoin="round"/>`,
};

/* Draws ONE frame of one creature as SVG markup (in the 64 x 64 grid,
   with room around it for jumps and effects). */
// The 4 directions, in the order they sit on the sheet. "right" is the side view mirrored.
const DIRS = [
    { name: 'Down',  view: 'front' },
    { name: 'Left',  view: 'side' },
    { name: 'Right', view: 'side', mirror: true },
    { name: 'Up',    view: 'back' },
];

// True while a mirrored (facing right) frame is being drawn, so effects with writing can flip back.
let fxMirrored = false;

function drawFrame(key, poseName, frameIndex, dirName = 'Left') {
    const dir = DIRS.find(d => d.name === dirName);
    const base = RIGS[key];
    // pick the drawing for this direction (creatures without extra views just use their one drawing)
    const rig = { ...base, ...((base.views && base.views[dir.view]) || {}) };
    const f = rig.poses[poseName][frameIndex];
    const parts = f.parts || {};
    const body = f.body || {};

    // Ground shadow: shrinks and fades when the creature is up in the air.
    const lift = Math.max(0, -(body.dy || 0));
    const shrink = Math.max(0.45, 1 - lift / 22);
    let out = `<ellipse cx="${rig.feet[0]}" cy="62" rx="${17 * shrink}" ry="${3 * shrink}" fill="${OUTLINE}" opacity="${0.22 * shrink}"/>`;

    const fxBehind = [], fxFront = [];
    fxMirrored = !!dir.mirror;
    (f.fx || []).forEach(([name, ...args]) => {
        (name === 'hole' || FX[name].behind ? fxBehind : fxFront)   // glows and moons go behind the creature
            .push(FX[name](...args));
    });
    out += fxBehind.join('');

    // Build each part. A part with a "parent" is tucked inside its parent, so it moves
    // along with it (the hat sits on the head, so when the head bobs, the hat bobs too).
    const line = rig.outline || OUTLINE, width = rig.stroke || 2.5;
    const kids = (p, behind) => rig.parts.filter(c => c.parent === p.id && !!c.behind === behind).map(drawPart).join('');
    const drawPart = (p) => {
        if (p.onlyIn && !p.onlyIn.includes(poseName)) return '';   // e.g. the trowel only shows while digging
        let g = kids(p, true);                                         // children that sit BEHIND the part (ears)
        g += p.under || '';
        g += `<g stroke="${line}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">${p.svg}</g>`;
        g += p.over || '';
        g += kids(p, false);                                           // children that sit ON TOP (the hat)
        g += p.shine || '';
        if (p.eyes) g += f.blink ? p.eyes.shut : p.eyes.open;   // eyes go last so nothing covers them
        const t = parts[p.id];
        const fade = t && t.o !== undefined ? ` opacity="${t.o}"` : '';   // o = see-through amount (1 solid, 0 invisible)
        return `<g transform="${toTransform(t, p.pivot)}"${fade}>${g}</g>`;
    };
    const inner = rig.parts.filter(p => !p.parent).map(drawPart).join('');
    // a view can be drawn bigger or smaller (scale) around its feet, e.g. low lizards
    // and moved down (drop) so its feet sit on the ground line
    const sized = (rig.scale || rig.drop) ? `<g transform="${toTransform({ dy: rig.drop || 0, sx: rig.scale || 1, sy: rig.scale || 1 }, rig.feet)}">${inner}</g>` : inner;
    const creature = `<g transform="${toTransform(body, rig.feet)}"${body.o !== undefined ? ` opacity="${body.o}"` : ''}>${sized}</g>`;
    out += creature;
    // echo = see-through copies of the creature beside it (afterimages), e.g. the Mirage Fox
    (f.echo || []).forEach(e => { out += `<g transform="translate(${e.dx || 0} ${e.dy || 0})" opacity="${e.o ?? 0.35}">${creature}</g>`; });
    out += fxFront.join('');
    // facing right = flip the whole picture like a mirror around the middle (x = 32)
    return dir.mirror ? `<g transform="translate(64 0) scale(-1 1)">${out}</g>` : out;
}

// Extra colors the realistic sprites use (soft light-on-top shading), added to the page once.
var RIG_DEFS = `
  <linearGradient id="r-fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d1a477"/><stop offset=".55" stop-color="#b07f52"/><stop offset="1" stop-color="#7d5233"/></linearGradient>
  <linearGradient id="r-furfar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a77a50"/><stop offset="1" stop-color="#6a4428"/></linearGradient>
  <linearGradient id="r-cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf0dc"/><stop offset="1" stop-color="#dcc19a"/></linearGradient>
  <linearGradient id="r-antler" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4e8cf"/><stop offset="1" stop-color="#c2a47a"/></linearGradient>
  <linearGradient id="r-ear" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6b8b0"/><stop offset="1" stop-color="#d98b86"/></linearGradient>
  <radialGradient id="r-tail" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e4d9c8"/></radialGradient>
  <radialGradient id="r-eye" cx=".45" cy=".4" r=".6"><stop offset="0" stop-color="#8a5a2e"/><stop offset=".55" stop-color="#4a2c16"/><stop offset="1" stop-color="#1c110a"/></radialGradient>
  <radialGradient id="r-skin" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffe2c6"/><stop offset=".7" stop-color="#f2b991"/><stop offset="1" stop-color="#d9956c"/></radialGradient>
  <radialGradient id="r-nose" cx=".35" cy=".3" r=".7"><stop offset="0" stop-color="#ffb4a2"/><stop offset="1" stop-color="#d9705e"/></radialGradient>
  <linearGradient id="r-hat" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e4574a"/><stop offset=".6" stop-color="#c63a32"/><stop offset="1" stop-color="#8e2223"/></linearGradient>
  <linearGradient id="r-tunic" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4f86d6"/><stop offset=".6" stop-color="#3566b0"/><stop offset="1" stop-color="#244880"/></linearGradient>
  <linearGradient id="r-beard" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9d6d2"/></linearGradient>
  <linearGradient id="r-boot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a35"/><stop offset="1" stop-color="#4e301b"/></linearGradient>
  <linearGradient id="r-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9eef2"/><stop offset="1" stop-color="#8c99a5"/></linearGradient>`;

const ROWS = (key) => ['Idle', 'Walk', 'Run', RIGS[key].special];
// How fast each row plays (frames per second) when used in the game.
const ROW_FPS = { Idle: 4, Walk: 8, Run: 12, Special: 8 };

if (typeof module !== 'undefined') module.exports = { RIGS, RIG_DEFS, DIRS, drawFrame, ROWS, ROW_FPS };
