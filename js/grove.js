/* =========================================================================
   🌿 FERN'S GROVE (v2.36.0): Fern's own perfect park
   -------------------------------------------------------------------------
   How it works, in plain words:
   1. Fern's Grove is built into the game itself. Nothing about it is stored
      online: every phone draws the very same park from the plan below.
   2. Once your park reaches 5 stars, Fern's Grove shows at the top of the
      🌍 Online parks list. Tap Visit and you walk in through its gate.
   3. Every creature in the game lives there, in its own tidy pen, with
      busy paths full of guests, and Fern strolling around saying hello.
   4. Everyone moves by the clock: where a guest, a creature or Fern is
      depends only on the time. So two players visiting at the same moment
      see Fern in the same spot, without sending any of it over the internet.
   5. Other online players in the Grove walk around with you, and you can
      say friendly phrases to each other (see "Walk and talk" in js/online.js).
   ========================================================================= */

/* ----- 1. Settings: change the park's name and rules here ----- */
const GROVE = {
    name: "Fern's Grove",        // the park's name, everywhere it shows (change it in this one place)
    owner: 'Fern',
    stars: 5.0,                  // the star rating your own park needs before you can visit
    guests: 80,                  // how many guests stroll the paths
    pairs: true,                 // two of each creature (legends stay one of a kind)
    guestStep: 1000,             // milliseconds for a guest to walk one square (the same pace as your park)
    fernStep: 1300,              // Fern strolls a little slower, so you can catch up with her
    creatureStep: 1000,          // milliseconds for a creature to walk one square (the same pace as your park)
    fernTalkEvery: 14000,        // Fern says something new this often
    greetRange: 3,               // walk this close to Fern and she says hello
    room: 'grove'                // where players in the Grove share their positions online
};

// Things Fern says while she walks around (everyone sees the same line at the same time)
const FERN_GROVE_LINES = [
    'Welcome to my Grove! Every creature you can find out there lives here too.',
    'Five stars! I always knew you had it in you.',
    'Take your time. The best keepers stop and watch.',
    'Have you said hello to the Kraken? It hums when it is happy.',
    'A tidy path is a happy path. Thank you for not dropping litter!',
    'I planted every flower here myself. Well, the Hobs helped.',
    'My first creature was a Gnome. He still bosses the others around.',
    'Say hi to the other keepers! Friends make the best parks.',
    'The Dragon pen took me a whole summer to build.',
    'Watch the Púca. It changes its coat when nobody is looking.',
    'If you get lost, follow the big path down the middle.',
    'Every pen has water, food and a favorite thing to play with.'
];
const FERN_HELLOS = ['Hello there, keeper!', 'Oh, hello! Lovely to see you.', 'There you are! Enjoying the Grove?',
    'Hi! Have you found your favorite creature yet?'];

/* ----- 2. Drawing the plan -----
   The Grove uses the same 44 x 52 map as your park:
     rows 0-6    the plaza: the gate on the left, a long main street,
                 shops, restrooms, statues and flowers
     rows 7-45   three bands of pens. Each band: a row of pens, a path,
                 another row of pens. Pens share their side fences.
                 A wide avenue runs down the middle (columns 19-24).
     rows 46-51  the garden: a path, a big pond and a bone exhibit
   Each pen is 6 squares wide and 6 tall with the fence, so 5 x 4 = 20
   squares inside: enough even for a Dragon. */
const GROVE_PLAN = { penW: 6, penH: 6, sideW: 19, bandTop: 7, band: 13, bands: 3, street: 3, garden: 46 };

// Ground for each kind of home
const GROVE_GROUND = { any: 'meadow', meadow: 'meadow', sand: 'sand', forest: 'forest', snow: 'snow', ember: 'ember', shore: 'shore', water: 'shore' };
// A pen prop each region's creatures love
const GROVE_PROP = { meadow: 'hollowlog', woods: 'shroomring', dunes: 'sunrock', frostpeak: 'snowpine', cinder: 'lavarock', coast: 'bigshell' };

let groveCache = null;      // the plan is worked out once, then kept

function buildGrove() {
    if (groveCache && groveCache.w === GRID_SIZE.w && groveCache.h === GRID_SIZE.h) return groveCache;
    const W = GRID_SIZE.w, H = GRID_SIZE.h, P = GROVE_PLAN;
    const grid = [];
    for (let y = 0; y < H; y++) { const row = []; for (let x = 0; x < W; x++) row.push({ type: 'grass', terrain: 'meadow', foodLevel: 0 }); grid.push(row); }
    const inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    const set = (x, y, type, extra) => { if (inMap(x, y)) Object.assign(grid[y][x], { type }, extra || {}); };
    const habitat = new Set();
    const avenueL = P.sideW, avenueR = W - P.sideW - 1;         // columns 19 and 24 (decor), path in between
    const mid = [Math.floor(W / 2) - 1, Math.floor(W / 2)];     // columns 21 and 22: the path down the middle

    // --- Paths: the main street, the avenue, one path per band and the garden path
    for (let x = 1; x < W - 1; x++) set(x, P.street, 'path');
    for (let y = P.street; y <= P.garden; y++) mid.forEach(x => set(x, y, 'path'));
    for (let b = 0; b < P.bands; b++) { const y = P.bandTop + b * P.band + P.penH; for (let x = 1; x < W - 1; x++) set(x, y, 'path'); }
    for (let x = 1; x < W - 1; x++) set(x, P.garden, 'path');
    set(0, P.street, 'entrance');

    // --- Pens: every creature, grouped by the kind of home it needs
    const order = ['any', 'meadow', 'forest', 'sand', 'snow', 'ember', 'shore', 'water'];
    const species = [...CREATURES].sort((a, b) => order.indexOf(a.habitat) - order.indexOf(b.habitat));
    const slots = [];
    for (let b = 0; b < P.bands; b++) {
        const top = P.bandTop + b * P.band;
        [top, top + P.penH + 1].forEach((py, row) => {
            for (let side = 0; side < 2; side++) for (let i = 0; i < 3; i++) {
                const px = side === 0 ? i * P.penW : avenueR + 1 + i * P.penW;
                slots.push({ px, py, gateSide: row === 0 ? 'bottom' : 'top' });
            }
        });
    }
    const pens = [];
    slots.forEach((slot, n) => {
        const def = species[n];
        const { px, py } = slot;
        if (!def) { groveGarden(grid, set, px, py, slot.gateSide); return; }
        const ground = GROVE_GROUND[def.habitat] || 'meadow';
        for (let y = py; y <= py + P.penH - 1; y++) for (let x = px; x <= px + P.penW; x++) if (inMap(x, y)) grid[y][x].terrain = ground;
        // Fence all the way round (neighbours share their side fence)
        for (let x = px; x <= px + P.penW; x++) { set(x, py, 'fence'); set(x, py + P.penH - 1, 'fence'); }
        for (let y = py; y < py + P.penH; y++) { set(px, y, 'fence'); set(px + P.penW, y, 'fence'); }
        const gateY = slot.gateSide === 'bottom' ? py + P.penH - 1 : py;
        set(px + 3, gateY, 'pengate');
        // Inside: 5 x 4 squares
        const inside = [];
        for (let y = py + 1; y < py + P.penH - 1; y++) for (let x = px + 1; x < px + P.penW; x++) { inside.push({ x, y }); habitat.add(`${x},${y}`); }
        const far = slot.gateSide === 'bottom' ? py + 1 : py + P.penH - 2;          // the row away from the path
        const near = slot.gateSide === 'bottom' ? py + P.penH - 2 : py + 1;
        const cells = [];
        if (def.habitat === 'water') {
            // A lagoon: mostly water, with a little beach by the path
            inside.forEach(c => { if (c.y !== near) set(c.x, c.y, 'pond'); });
            set(px + 1, near, 'food', { foodLevel: 100, foodKind: def.diet === 'meat' ? 'meat' : 'fruit' });
            set(px + 5, near, 'bigshell');
            inside.forEach(c => { if (grid[c.y][c.x].type === 'pond') cells.push(c); });
        } else {
            set(px + 1, far, 'food', { foodLevel: 100, foodKind: def.diet === 'meat' ? 'meat' : 'fruit' });
            set(px + 5, far, 'pond');
            const prop = GROVE_PROP[def.biome];
            if (prop) set(px + 3, far, prop);
            inside.forEach(c => { if (grid[c.y][c.x].type === 'grass') cells.push(c); });
        }
        pens.push({ def, cells, count: GROVE.pairs && def.tier !== 'legend' ? 2 : 1 });
    });

    // --- The plaza along the main street
    const plaza = [
        [2, 1, 'flowers'], [3, 1, 'lamppost'], [4, 1, 'snackcart'], [6, 1, 'bench'], [7, 1, 'flowers'], [8, 1, 'restroom'],
        [10, 1, 'souvenir'], [12, 1, 'flowers'], [13, 1, 'bench'], [15, 1, 'statue'], [17, 1, 'flowers'], [19, 1, 'lamppost'],
        [20, 1, 'flowers'], [21, 1, 'fernstatue'], [22, 1, 'flowers'], [23, 1, 'lamppost'], [25, 1, 'farmstand'], [27, 1, 'flowers'],
        [28, 1, 'bench'], [30, 1, 'restroom'], [32, 1, 'snackcart'], [34, 1, 'flowers'], [35, 1, 'bench'], [37, 1, 'souvenir'],
        [39, 1, 'flowers'], [40, 1, 'lamppost'], [42, 1, 'flowers'],
        [1, 2, 'flowers'], [5, 2, 'flowers'], [9, 2, 'flowers'], [14, 2, 'flowers'], [18, 2, 'flowers'], [25, 2, 'flowers'],
        [29, 2, 'flowers'], [33, 2, 'flowers'], [38, 2, 'flowers'], [42, 2, 'flowers'],
        [2, 4, 'bench'], [3, 4, 'flowers'], [5, 4, 'snackcart'], [7, 4, 'flowers'], [9, 4, 'bench'], [11, 4, 'lamppost'],
        [13, 4, 'flowers'], [15, 4, 'restroom'], [17, 4, 'flowers'], [19, 4, 'bench'], [20, 4, 'lamppost'], [23, 4, 'lamppost'],
        [24, 4, 'bench'], [26, 4, 'flowers'], [28, 4, 'restroom'], [30, 4, 'flowers'], [32, 4, 'lamppost'], [34, 4, 'bench'],
        [36, 4, 'flowers'], [38, 4, 'snackcart'], [40, 4, 'flowers'], [41, 4, 'bench'],
        [1, 5, 'flowers'], [6, 5, 'flowers'], [10, 5, 'flowers'], [16, 5, 'flowers'], [27, 5, 'flowers'], [33, 5, 'flowers'], [37, 5, 'flowers'], [42, 5, 'flowers']
    ];
    plaza.forEach(([x, y, t]) => { if (inMap(x, y) && grid[y][x].type === 'grass') set(x, y, t); });

    // --- The avenue: flowers, lamps and benches on both sides of the middle path
    for (let y = P.street + 1; y < P.garden; y++) {
        const isPath = grid[y][mid[0]].type === 'path' && grid[y][mid[0] - 1].type === 'path';
        if (isPath) continue;                                     // a band path crosses here
        const pick = ['flowers', 'lamppost', 'flowers', 'bench'][y % 4];
        [[avenueL, pick], [avenueL + 1, y % 3 === 0 ? 'flowers' : 'grass'], [avenueR - 1, y % 3 === 1 ? 'flowers' : 'grass'], [avenueR, ['bench', 'flowers', 'lamppost', 'flowers'][y % 4]]]
            .forEach(([x, t]) => { if (t !== 'grass' && grid[y][x].type === 'grass') set(x, y, t); });
    }
    // A few shops and restrooms right on the band paths, where the crowds are
    for (let b = 0; b < P.bands; b++) {
        const y = P.bandTop + b * P.band + P.penH;
        [[avenueL, b % 2 ? 'snackcart' : 'restroom'], [avenueR, b % 2 ? 'restroom' : 'souvenir']].forEach(([x, t]) => {
            if (grid[y - 1][x].type === 'grass') set(x, y - 1, t);
            if (grid[y + 1][x].type === 'grass') set(x, y + 1, b === 1 ? 'farmstand' : 'snackcart');
        });
    }

    // --- The garden at the bottom: a big pond, the bone exhibit, benches and flowers
    for (let y = P.garden + 1; y < H; y++) for (let x = 0; x < W; x++) {
        if (x >= 3 && x <= 14 && y >= P.garden + 2 && y <= P.garden + 4) set(x, y, 'pond');
        else if (x >= 29 && x <= 40 && y >= P.garden + 2 && y <= P.garden + 4) set(x, y, 'pond');
        else if ((x + y) % 5 === 0 && y < H - 1) set(x, y, 'flowers');
    }
    [[21, P.garden + 2, 'thunderjaw'], [22, P.garden + 2, 'statue'], [20, P.garden + 2, 'lamppost'], [23, P.garden + 2, 'lamppost'],
     [17, P.garden + 1, 'bench'], [26, P.garden + 1, 'bench'], [18, P.garden + 3, 'bench'], [25, P.garden + 3, 'bench'],
     [16, P.garden + 1, 'snackcart'], [27, P.garden + 1, 'souvenir']].forEach(([x, y, t]) => set(x, y, t));
    for (let x = 0; x < W; x++) if (grid[H - 1][x].type === 'grass' && x % 2 === 0) set(x, H - 1, 'flowers');

    // Every ground square that isn't in a pen, a shop or a pond: where visitors may walk
    const walkable = new Set();
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const t = grid[y][x].type;
        if ((t === 'path' || t === 'entrance' || t === 'grass') && !habitat.has(`${x},${y}`)) walkable.add(`${x},${y}`);
    }

    const route = groveRoute(grid, W, H);
    const areas = {};
    Object.keys(AREAS).forEach(k => { areas[k] = 'cleared'; });
    groveCache = { w: W, h: H, grid, habitat, areas, parkOpen: true, stars: 5, pens, route, walkable,
                   entrance: { x: 0, y: P.street }, name: GROVE.owner, park: GROVE.name,
                   creatureCount: pens.reduce((n, p) => n + p.count, 0) };
    return groveCache;
}

// A spare pen spot becomes a little garden: flowers, a bench and a lamp
function groveGarden(grid, set, px, py, gateSide) {
    const P = GROVE_PLAN;
    for (let y = py; y < py + P.penH; y++) for (let x = px; x <= px + P.penW; x++) {
        if (grid[y] && grid[y][x] && grid[y][x].type === 'grass') set(x, y, (x + y) % 2 ? 'flowers' : 'grass');
    }
    const near = gateSide === 'bottom' ? py + P.penH - 1 : py;
    set(px + 2, near, 'bench'); set(px + 4, near, 'bench'); set(px + 3, near, 'lamppost');
    set(px + 3, gateSide === 'bottom' ? py + 2 : py + 3, 'statue');
}

/* ----- 3. A walk that covers every path -----
   Starting at the gate, we walk every path square the way you'd explore a
   maze by keeping one hand on the wall: into each side path and back out
   again. The result is one long loop. Each guest starts at a different
   point on the loop; half of them walk it backwards. */
function groveRoute(grid, W, H) {
    const isPath = (x, y) => x >= 0 && y >= 0 && x < W && y < H && (grid[y][x].type === 'path' || grid[y][x].type === 'entrance');
    const seen = new Set();
    const route = [];
    const start = { x: 1, y: GROVE_PLAN.street };
    const visit = (x, y) => {
        seen.add(`${x},${y}`);
        route.push({ x, y });
        [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([dx, dy]) => {
            const nx = x + dx, ny = y + dy;
            if (isPath(nx, ny) && !seen.has(`${nx},${ny}`) && grid[ny][nx].type === 'path') {
                visit(nx, ny);
                route.push({ x, y });          // walk back to where we turned off
            }
        });
    };
    visit(start.x, start.y);
    if (route.length > 1) route.pop();            // the walk ends where it started, so don't stand still there twice
    return route;
}

/* ----- 4. Where everyone is, worked out from the clock ----- */
// A repeatable "random" number from a few whole numbers (same answer on every phone)
function groveHash(a, b, c) {
    let h = (a * 374761393 + b * 668265263 + (c || 0) * 2147483647) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0);
}
// A point part-way along the loop
function groveOnRoute(route, steps) {
    const L = route.length;
    const i = Math.floor(steps), k = steps - i;
    const a = route[((i % L) + L) % L], b = route[(((i + 1) % L) + L) % L];
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: b.x - a.x, dy: b.y - a.y };
}
// Guest number n at time t
function grovePosGuest(g, n, t) {
    const L = g.route.length;
    const offset = groveHash(n, 7) % L;
    const speed = GROVE.guestStep * (0.8 + (groveHash(n, 3) % 50) / 100);       // some stroll, some hurry
    const dir = n % 2 ? -1 : 1;
    const steps = offset + dir * (t / speed);
    const p = groveOnRoute(g.route, steps);
    return { x: p.x, y: p.y, dx: p.dx * dir, dy: p.dy * dir };
}
function grovePosFern(g, t) {
    // Fern pauses for a moment every 12 squares to look at a pen
    const cycle = 12 * GROVE.fernStep + 4000;
    const inCycle = t % cycle, laps = Math.floor(t / cycle);
    const walked = Math.min(12, inCycle / GROVE.fernStep);
    const p = groveOnRoute(g.route, laps * 12 + walked);
    const moving = walked < 12;
    return { x: p.x, y: p.y, dx: moving ? p.dx : 0, dy: moving ? p.dy : 0 };
}
// Creature number k of a pen at time t.
// Each creature has its own little loop around its pen: it walks one square at a time
// (the same gentle start-and-stop as creatures in your own park), rests at a few
// favourite spots, then carries on. The loop is worked out once, then read by the clock.
const groveLoops = new Map();
function groveCreatureLoop(pen, pi, k) {
    const key = `${pi},${k}`;
    if (groveLoops.has(key)) return groveLoops.get(key);
    const cells = pen.cells, n = cells.length;
    const inPen = new Set(cells.map(c => `${c.x},${c.y}`));
    // 3 or 4 favourite spots, picked the same way on every phone
    const stops = [];
    const count = 3 + (groveHash(pi, k, 5) % 2);
    for (let j = 0; j < count; j++) {
        const c = cells[groveHash(pi, k * 10 + j, 9) % n];
        if (!stops.length || stops[stops.length - 1] !== c) stops.push(c);
    }
    if (stops.length > 1 && stops[0] === stops[stops.length - 1]) stops.pop();
    // Shortest walk between two spots, staying inside the pen
    const walkBetween = (a, b) => {
        const from = new Map([[`${a.x},${a.y}`, null]]), queue = [a];
        while (queue.length) {
            const c = queue.shift();
            if (c.x === b.x && c.y === b.y) break;
            [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
                const nk = `${c.x + dx},${c.y + dy}`;
                if (inPen.has(nk) && !from.has(nk)) { from.set(nk, c); queue.push({ x: c.x + dx, y: c.y + dy }); }
            });
        }
        const steps = [];
        let c = b;
        while (c && !(c.x === a.x && c.y === a.y)) { steps.unshift(c); c = from.get(`${c.x},${c.y}`); }
        return c ? steps : [];
    };
    const speed = GROVE.creatureStep * (0.85 + (groveHash(pi, k, 6) % 40) / 100);
    const parts = [];
    let t = 0;
    stops.forEach((stop, j) => {
        const rest = 1500 + groveHash(pi, k * 10 + j, 7) % 3500;        // sniff about for a bit
        parts.push({ a: stop, b: stop, start: t, dur: rest });
        t += rest;
        let at = stop;
        walkBetween(stop, stops[(j + 1) % stops.length]).forEach(next => {
            parts.push({ a: at, b: next, start: t, dur: speed });
            t += speed;
            at = next;
        });
    });
    const loop = { parts, total: t, offset: groveHash(pi, k, 8) % Math.max(1, t) };
    groveLoops.set(key, loop);
    return loop;
}
function grovePosCreature(pen, penIndex, k, t) {
    const loop = groveCreatureLoop(pen, penIndex, k);
    const local = (t + loop.offset) % loop.total;
    let lo = 0, hi = loop.parts.length - 1;                     // find the part we're in
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (loop.parts[mid].start <= local) lo = mid; else hi = mid - 1; }
    const part = loop.parts[lo];
    const m = Math.min(1, (local - part.start) / part.dur);
    const e = m * m * (3 - 2 * m);                               // ease in and out, like the park
    const moving = part.a !== part.b;
    return { x: part.a.x + (part.b.x - part.a.x) * e, y: part.a.y + (part.b.y - part.a.y) * e,
        dx: moving ? part.b.x - part.a.x : 0, dy: moving ? part.b.y - part.a.y : 0 };
}
// Guest looks, the same on every phone
function groveGuestLook(n) {
    const L = GUEST_LOOKS, pick = (list, s) => list[groveHash(n, s) % list.length];
    return { kind: pick(L.kinds, 11), skin: pick(L.skin, 12), hair: pick(L.hair, 13), shirt: pick(L.shirt, 14), hat: pick(L.hat, 15) };
}
// What Fern is saying right now, if anything
function groveFernLine(t) {
    const slot = Math.floor(t / GROVE.fernTalkEvery);
    const inSlot = t - slot * GROVE.fernTalkEvery;
    return inSlot < 6000 ? FERN_GROVE_LINES[groveHash(slot, 21) % FERN_GROVE_LINES.length] : '';
}

/* ----- 5. Showing the Grove in the visit window ----- */
const grove = { els: [], frame: 0, said: '', saidUntil: 0, greetedAt: 0 };

// Draw the squares with the game's own drawing code (same trick as visiting a friend)
function drawGroveTiles(g) {
    const keepAreaOf = areaOf;
    try {
        areaOf = () => 'greenhollow';          // the whole Grove is neat, tended ground
        drawVisitTiles(g);
    } finally {
        areaOf = keepAreaOf;
    }
}

function startGroveScene() {
    const g = buildGrove();
    const layer = $('visit-entities');
    grove.els = [];
    g.pens.forEach((pen, pi) => {
        for (let k = 0; k < pen.count; k++) {
            const el = visitCreatureEl({ def: pen.def, egg: false, wild: false, golden: false });
            el.title = pen.def.name;
            layer.appendChild(el);
            grove.els.push({ el, pos: t => grovePosCreature(pen, pi, k, t) });
        }
    });
    for (let n = 0; n < GROVE.guests; n++) {
        const el = visitGuestEl({ look: groveGuestLook(n) });
        layer.appendChild(el);
        grove.els.push({ el, pos: t => grovePosGuest(g, n, t) });
    }
    const fern = visitEntityEl('keeper fern', art('fern'));
    fern.classList.add('grove-fern');
    useRig(fern, 'fern');
    fern.insertAdjacentHTML('beforeend', `<span class="walker-tag fern-tag">🌿 ${GROVE.owner}</span><span class="say"></span>`);
    layer.appendChild(fern);
    grove.fernEl = fern;
    grove.els.push({ el: fern, pos: t => grovePosFern(g, t), fern: true });
    grove.frame = requestAnimationFrame(groveFrame);
}

function stopGroveScene() {
    cancelAnimationFrame(grove.frame);
    grove.els = [];
    grove.fernEl = null;
    grove.said = '';
}

function groveFrame() {
    if (!online.visiting || !online.visiting.grove) return;
    const t = Date.now();
    // Only move the ones you can see (plus a little border). With 140 walkers, skipping the
    // off-screen ones keeps the phone from dropping frames, which is what made it look jumpy.
    const box = $('visit-scroll'), cell = TILE * (visitView.scale || 1);
    const view = box && box.clientWidth ? {
        x0: (box.scrollLeft - 20) / cell - 2, x1: (box.scrollLeft + box.clientWidth) / cell + 2,
        y0: (box.scrollTop - 20) / cell - 2, y1: (box.scrollTop + box.clientHeight) / cell + 2,
    } : null;
    grove.els.forEach(item => {
        const p = item.pos(t);
        if (item.fern) grove.fernAt = p;
        if (view && !item.fern && (p.x < view.x0 || p.x > view.x1 || p.y < view.y0 || p.y > view.y1)) return;
        const move = `translate(${(p.x * TILE).toFixed(1)}px, ${(p.y * TILE).toFixed(1)}px)`;
        if (item.move !== move) { item.move = move; item.el.style.transform = move; }      // only touch the page when something changed
        const z = 10 + Math.round(p.y);
        if (item.z !== z) { item.z = z; item.el.style.zIndex = z; }
        if (item.el.dataset.rig) rigTick(item.el, p.dx, p.dy, { idleSpecials: true });
    });
    // Fern's speech bubble: a hello if you're close, otherwise her line for now
    let line = groveFernLine(t);
    if (grove.saidUntil > t) line = grove.said;
    const me = walk.me;
    if (me && grove.fernAt && Math.hypot(me.x - grove.fernAt.x, me.y - grove.fernAt.y) <= GROVE.greetRange && t - grove.greetedAt > 45000) {
        grove.greetedAt = t;
        fernSays(FERN_HELLOS[Math.floor(Math.random() * FERN_HELLOS.length)]);
        line = grove.said;
    }
    const bubble = grove.fernEl && grove.fernEl.querySelector('.say');
    if (bubble && bubble.dataset.text !== line) {
        bubble.dataset.text = line;
        bubble.textContent = line;
        bubble.classList.toggle('show', !!line);
    }
    grove.frame = requestAnimationFrame(groveFrame);
}

// Make Fern say something (only on your screen): used when she greets you or answers you
function fernSays(text) {
    grove.said = text;
    grove.saidUntil = Date.now() + 6000;
}

// You said a phrase in the Grove: if Fern is close by, she answers
function groveHeard(phraseIndex) {
    if (!grove.fernAt || !walk.me) return;
    if (Math.hypot(walk.me.x - grove.fernAt.x, walk.me.y - grove.fernAt.y) > GROVE.greetRange + 2) return;
    const reply = PHRASE_REPLIES_FERN[phraseIndex];
    if (reply) setTimeout(() => fernSays(reply), 900);
}

/* ----- 6. Telling you when the Grove opens for you ----- */
function groveOpenForMe() { return (state.rating || 0) >= GROVE.stars; }
function checkGroveUnlock() {
    if (!state || !groveOpenForMe()) return;
    let told = false;
    try { told = localStorage.getItem('mm-grove-told') === '1'; } catch (e) {}
    if (told) return;
    try { localStorage.setItem('mm-grove-told', '1'); } catch (e) {}
    showToast(`🌿 Five stars! ${GROVE.owner} invites you to ${GROVE.name}. Go online in 🌍 Online parks to visit.`);
    if (typeof logMessage === 'function') logMessage(`🌿 Your park reached ${GROVE.stars} stars! ${GROVE.name}, ${GROVE.owner}'s own park, is now open to you in 🌍 Online parks.`);
}
setInterval(checkGroveUnlock, 5000);
