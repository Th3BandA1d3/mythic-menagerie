/* =========================================================================
   MYTHIC MENAGERIE: THE WILDLANDS 🧭
   The map you explore on a trip. Each zone (Whispering Dunes, Mossglen
   Woods...) is one entry in DESTINATIONS in js/data.js, drawn with the same
   code but different pictures and words.

   What's out there:
     - a wild creature that wanders, grazes and naps. You can see it once
       you've explored the squares around it.
     - its tracks: fresh ones are dark (or bright, for fairy lights) and
       fade over a couple of minutes, so they point to where it went
     - hiding spots (burrows, mushroom rings) where it likes to nap
     - an oasis or spring to refill your water, and treasure to pick up

   Walk next to the creature and the trust-and-nerve encounter starts
   (that part lives in js/expeditions.js).

   HOW THE CREATURE DECIDES WHAT TO DO (a "state machine")
     'wander'  step to a nearby square every second, leaving tracks
     'graze'   stand still and nibble for a few seconds
     'sleep'   nap at its hiding spot (easier to befriend!)
     'flee'    its nerve ran out: run to a far hiding spot, then nap
   wildTick() runs 4 times a second and moves it along.

   Loaded by index.html after expeditions.js.
   ========================================================================= */

let wildTimer = null;     // the creature "brain" ticking
let walkTimer = null;     // the Keeper walking a tapped route
let joyTimer = null;      // the Keeper walking with the joystick or arrow keys
let joyDir = null;        // { x, y } while the joystick is held

/* ----- Making a zone -----
   1. Sprinkle obstacles and dunes (never right next to the start).
   2. Put a few hiding spots in the top two thirds, spread apart.
   3. Check every hiding spot can be reached. If not, try again with fewer obstacles.
   4. Put the creature at a hiding spot far from the start, and lay a trail of
      older tracks from near the start toward it.
   5. Add springs and some treasure. */
function makeZone(D) {
    const W = EXPEDITION.mapW, H = EXPEDITION.mapH;
    const start = { x: Math.floor(W / 2), y: H - 1 };
    for (let tries = 0; ; tries++) {
        const obstacleRate = 0.13 * Math.max(0, 1 - tries / 40);
        const cells = [];
        for (let y = 0; y < H; y++) {
            cells[y] = [];
            for (let x = 0; x < W; x++) cells[y][x] = { type: 'sand', seen: false, track: null, treasure: null, g: rnd(3) };
        }
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            if (cheb({ x, y }, start) <= 1) continue;
            const r = Math.random();
            if (r < obstacleRate) cells[y][x].type = Math.random() < 0.6 ? 'cactus' : 'rock';
            else if (r < obstacleRate + 0.16) cells[y][x].type = 'dune';
        }
        const spots = [];
        for (let guard = 0; spots.length < EXPEDITION.hideSpots && guard < 400; guard++) {
            const b = { x: rnd(W), y: rnd(Math.floor(H * 2 / 3)) };
            if (!spots.some(o => cheb(o, b) < 4)) spots.push(b);
        }
        if (spots.length < EXPEDITION.hideSpots) continue;
        spots.forEach(b => { cells[b.y][b.x].type = 'burrow'; });

        const d = { W, H, cells, start, spots, pos: { ...start }, facing: 'right', ticks: 0, noise: 0, sneak: false, baits: [], baitFed: 0 };
        const dist = desertDistances(d, start);
        if (spots.some(b => dist[b.y][b.x] === undefined)) continue;

        // The creature starts napping at the hiding spot farthest from you
        const home = [...spots].sort((a, b) => dist[b.y][b.x] - dist[a.y][a.x])[0];
        d.time = wildTime();
        d.creature = { species: D.species, x: home.x, y: home.y, home, state: 'sleep', timer: 0, spotted: false, gone: false, trait: randomTrait() };
        d.creature.timer = napLength(d, d.creature);
        layTrail(d, start, home);

        // Springs: one 5 to 10 steps out, one farther away
        const free = [];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const c = cells[y][x];
            if ((c.type === 'sand' || c.type === 'dune') && !c.track && cheb({ x, y }, start) > 1 && dist[y][x] !== undefined) free.push({ x, y, dist: dist[y][x] });
        }
        [[5, 10], [11, 99]].slice(0, EXPEDITION.oases).forEach(([lo, hi]) => {
            const ok = free.filter(p => p.dist >= lo && p.dist <= hi && cells[p.y][p.x].type !== 'oasis');
            if (!ok.length) return;
            const o = ok[rnd(ok.length)];
            cells[o.y][o.x].type = 'oasis';
        });
        // Treasure: 4 bits of glass, and a fossil half the time
        const loot = ['glass', 'glass', 'glass', 'glass'];
        if (Math.random() < 0.5) loot.push('fossil');
        loot.forEach(kind => {
            const ok = free.filter(p => !cells[p.y][p.x].treasure && cells[p.y][p.x].type !== 'oasis');
            if (!ok.length) return;
            const p = ok[rnd(ok.length)];
            cells[p.y][p.x].treasure = kind;
        });
        return d;
    }
}

function walkable(c) { return c.type !== 'cactus' && c.type !== 'rock'; }
function stepCost(c) { return c.type === 'dune' ? 2 : 1; }

function desertNeighbors(d, p) {
    return [[0, -1], [1, 0], [0, 1], [-1, 0]]
        .map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy }))
        .filter(n => n.x >= 0 && n.y >= 0 && n.x < d.W && n.y < d.H);
}

// How many steps from "from" to every square (undefined = can't get there)
function desertDistances(d, from) {
    const dist = d.cells.map(row => row.map(() => undefined));
    dist[from.y][from.x] = 0;
    const queue = [from];
    while (queue.length) {
        const p = queue.shift();
        for (const n of desertNeighbors(d, p)) {
            if (dist[n.y][n.x] !== undefined || !walkable(d.cells[n.y][n.x])) continue;
            dist[n.y][n.x] = dist[p.y][p.x] + 1;
            queue.push(n);
        }
    }
    return dist;
}

/* Shortest route from "from" to "to" (a list of squares, not counting "from").
   onlySeen = the Keeper only plans through squares they've already seen. */
function zoneRoute(d, from, to, onlySeen) {
    const key = p => `${p.x},${p.y}`;
    const prev = new Map([[key(from), null]]);
    const queue = [from];
    while (queue.length) {
        const p = queue.shift();
        if (p.x === to.x && p.y === to.y) break;
        for (const n of desertNeighbors(d, p)) {
            const c = d.cells[n.y][n.x];
            if (prev.has(key(n)) || !walkable(c) || (onlySeen && !c.seen)) continue;
            prev.set(key(n), p);
            queue.push(n);
        }
    }
    if (!prev.has(key(to))) return null;
    const route = [];
    for (let p = to; p && key(p) !== key(from); p = prev.get(key(p))) route.unshift(p);
    return route;
}

const ANGLES = { '0,-1': 0, '1,0': 90, '0,1': 180, '-1,0': 270 };

/* Lays older tracks from near "from" toward "to". Each square gets a random
   "cost" so the trail wanders instead of going in a straight line (this is
   Dijkstra's algorithm: always grow the cheapest route found so far). */
function layTrail(d, from, to) {
    const key = p => p.y * d.W + p.x;
    const weight = d.cells.map(row => row.map(c => 1 + Math.random() * 3 + (c.type === 'dune' ? 1.5 : 0)));
    const best = new Map([[key(from), 0]]);
    const prev = new Map();
    const open = [from];
    while (open.length) {
        open.sort((a, b) => best.get(key(a)) - best.get(key(b)));
        const p = open.shift();
        if (p.x === to.x && p.y === to.y) break;
        for (const n of desertNeighbors(d, p)) {
            if (!walkable(d.cells[n.y][n.x])) continue;
            const cost = best.get(key(p)) + weight[n.y][n.x];
            if (!best.has(key(n)) || cost < best.get(key(n))) {
                best.set(key(n), cost);
                prev.set(key(n), p);
                if (!open.some(o => o.x === n.x && o.y === n.y)) open.push(n);
            }
        }
    }
    const trail = [];
    let p = to;
    while (p && !(p.x === from.x && p.y === from.y)) { trail.unshift(p); p = prev.get(key(p)); }
    trail.unshift(from);
    // Tracks start a couple of squares out, with a few gaps, and get fresher toward the creature
    for (let i = 2; i < trail.length - 1; i++) {
        if (i < trail.length - 3 && Math.random() < 0.2) continue;
        const here = trail[i], next = trail[i + 1];
        const c = d.cells[here.y][here.x];
        if (c.type === 'burrow') continue;
        c.track = { angle: ANGLES[`${next.x - here.x},${next.y - here.y}`], fresh: 0.25 + 0.6 * i / (trail.length - 1) };
    }
}

/* ----- Time of day and personality ----- */
function wildTime() {
    const p = state.dayTimer / state.dayDuration;
    return p > 0.8 ? 'night' : p > 0.6 ? 'dusk' : 'day';
}
// Is this kind of creature normally awake at this time of day?
function speciesAwake(species, time = wildTime()) {
    const def = CREATURES.find(c => c.name === species);
    return ACTIVE_TIMES[(def && def.activeAt) || 'any'].includes(time);
}
// How long a nap lasts (in creature ticks), from its trait and the time of day
function napLength(d, cr) {
    let t = 40 + rnd(40);
    if (cr.trait === 'sleepy') t *= 1.8;
    if (cr.trait === 'showoff') t *= 0.5;
    if (!speciesAwake(cr.species, d.time)) t *= 2.5;
    return Math.round(t);
}
function wanderLength(d, cr) {
    let t = 24 + rnd(32);
    if (!speciesAwake(cr.species, d.time)) t *= 0.4;
    return Math.round(t);
}

function revealAround() {
    const r = state.explorer.lantern ? 2 : 1;
    const d = exp;
    for (let y = d.pos.y - r; y <= d.pos.y + r; y++) for (let x = d.pos.x - r; x <= d.pos.x + r; x++) {
        if (x >= 0 && y >= 0 && x < d.W && y < d.H) d.cells[y][x].seen = true;
    }
}

/* ----- Drawing the zone -----
   The zone is bigger than the screen, so it sits inside a "window"
   (#wild-view) and slides so the Keeper stays near the middle. --cell is
   the size of one square in pixels, worked out from the window's width. */
function renderExplore() {
    const d = exp;
    let cells = '';
    for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
        cells += `<button class="dcell" id="dc-${x}-${y}" onclick="tapDesert(${x},${y})" aria-label="${d.D.tiles.sand} square"></button>`;
    }
    $('exp-body').innerHTML = `
        <div class="exp-top">
            <div class="exp-stat" id="exp-water" title="Water">${art('water')}<b>0</b></div>
            <div class="exp-stat" id="exp-carrots" title="${d.D.lure.name}">${art(d.D.lure.art)}<b>0</b></div>
            <div class="exp-stat" id="exp-loot" title="Treasure found">${art('glass')}<b>0</b></div>
            <button class="exp-home" id="exp-home" onclick="headHome()">🏕️ Head home</button>
        </div>
        <div class="exp-hint" id="exp-hint"></div>
        <div class="wild-view ${d.D.theme || ''} t-${d.time || 'day'} weather-${weatherKey()}" id="wild-view">
            <div class="desert ${d.D.theme || ''}" id="desert" style="--w:${d.W};--h:${d.H}">${cells}
                <div class="dwild" id="dwild" style="--size:${creatureSize(CREATURES.find(c => c.art === d.D.art))}" onclick="tapCreature()">${art(d.D.art)}<span class="dwild-bubble"></span></div>
                <div class="dkeeper" id="dkeeper">${art('keeper')}</div>
            </div>
        </div>
        <div class="wild-controls">
            <div class="wjoy" id="wjoy" aria-label="Joystick: drag to walk"><i id="wjoy-thumb"></i></div>
            <div class="wild-side">
                <div class="wild-btns">
                    <button class="wsneak ${d.sneak ? 'on' : ''}" id="wsneak" onclick="toggleSneak()" aria-pressed="${d.sneak}">🤫 <span>${d.sneak ? 'Sneaking' : 'Sneak'}</span></button>
                    <button class="wbait" id="wbait" onclick="dropBait()">${art(d.D.lure.art)} <span>Drop bait</span></button>
                </div>
                <div class="meter noise" id="wnoise"><span>🔊 Noise</span><div><i></i></div></div>
                <div class="wild-tip">${isTouch() ? 'Drag the stick to walk, or tap a square you can see.' : 'Arrow keys or WASD to walk. C to sneak.'}</div>
            </div>
        </div>
        <div class="exp-dev">DEV:
            <button onclick="devRevealDesert()">Reveal map</button>
            <button onclick="devDesertWater()">+10 water</button>
            <button onclick="devGoToCreature()">Go to creature</button>
        </div>`;
    setupJoystick();
    refreshExplore();
}

function refreshExplore() {
    const d = exp;
    if (!d || d.phase !== 'explore' || !$('desert')) return;
    $('exp-water').querySelector('b').textContent = d.freeWater ? '∞' : d.water;
    $('exp-water').classList.toggle('low', !d.freeWater && d.water <= 3);
    $('exp-carrots').querySelector('b').textContent = d.carrots;
    $('exp-loot').querySelector('b').textContent = d.found.glass + d.found.fossil;
    $('exp-home').classList.toggle('pulse', !!d.caught);
    const here = d.cells[d.pos.y][d.pos.x];
    if ($('wbait')) $('wbait').disabled = !d.carrots || d.baits.length >= EXPEDITION.maxBaitOut || here.bait || !baitGround(here);
    $('exp-hint').innerHTML = d.hint;
    const dist = desertDistances(d, d.pos);
    for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
        const c = d.cells[y][x];
        const el = $(`dc-${x}-${y}`);
        let cls = `dcell d-${c.type} g${c.g}`;
        if (!c.seen) cls += ' fog';
        else if (walkable(c) && dist[y][x] !== undefined) cls += ' reach';
        if (c.used) cls += ' used';
        let html = '';
        if (c.type === 'cactus' || c.type === 'rock' || c.type === 'oasis' || c.type === 'burrow') html += art(d.D.tiles[c.type]);
        if (c.track) html += `<svg class="art paw" style="${d.D.rotateTrail ? `transform:rotate(${c.track.angle}deg);` : ''}opacity:${(0.25 + c.track.fresh * 0.75).toFixed(1)}"><use href="#art-${d.D.trail}"/></svg>`;
        if (c.treasure) html += art(c.treasure, 'treasure');
        if (c.bait) html += art(d.D.lure.art, 'bait');
        if (el.className !== cls) el.className = cls;
        if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
    }
    placeWildSprites();
}

// Moves the Keeper, the creature and the camera (cheap, so the creature ticks call it often)
function placeWildSprites() {
    const d = exp;
    const view = $('wild-view');
    if (!view) return;
    const cell = view.clientWidth / EXPEDITION.viewCols;
    view.style.setProperty('--cell', `${cell}px`);
    const cx = clamp(d.pos.x - Math.floor(EXPEDITION.viewCols / 2), 0, d.W - EXPEDITION.viewCols);
    const cy = clamp(d.pos.y - Math.floor(EXPEDITION.viewRows / 2), 0, d.H - EXPEDITION.viewRows);
    $('desert').style.transform = `translate(${-cx * cell}px, ${-cy * cell}px)`;
    const k = $('dkeeper');
    k.style.setProperty('--x', d.pos.x);
    k.style.setProperty('--y', d.pos.y);
    k.classList.toggle('flip', d.facing === 'left');
    k.classList.toggle('sneak', !!d.sneak);
    const bar = $('wnoise');
    if (bar) {
        bar.querySelector('i').style.width = `${Math.round(d.noise)}%`;
        bar.classList.toggle('loud', d.noise >= EXPEDITION.noiseAlert);
    }
    const w = $('dwild'), cr = d.creature;
    const show = cr && !cr.gone && d.cells[cr.y][cr.x].seen;
    w.classList.toggle('show', !!show);
    if (cr) {
        w.style.setProperty('--x', cr.x);
        w.style.setProperty('--y', cr.y);
        w.classList.toggle('flip', cr.facing === 'left');
        w.className = w.className.replace(/\bst-\w+/g, '').trim() + ` st-${cr.state}`;
        w.querySelector('.dwild-bubble').textContent = cr.state === 'flee' ? '💨' : cr.alert ? '❗' : { sleep: '💤', graze: '…', seek: '👃', eat: '😋' }[cr.state] || '';
    }
}

function setHint(text) {
    exp.hint = text;
    if ($('exp-hint')) $('exp-hint').innerHTML = text;
}

/* ----- Walking -----
   Two ways to move:
     - tap a square you can see: the Keeper walks the shortest route there
     - the joystick (or arrow keys): one step at a time, even into the fog
   Every step drinks water (2 on dunes or brambles). */

// One step onto the square "next". Returns false if the walk should stop.
function stepTo(next) {
    const d = exp;
    if (!d || d.phase !== 'explore') return false;
    const c = d.cells[next.y][next.x];
    if (!walkable(c)) {
        playSound('error');
        setHint(`${d.D.words.block[c.type]} ${c.type === 'cactus' && d.D.words.block.cactus.includes('Cacti') ? 'block' : 'blocks'} the way.`);
        return false;
    }
    const cr = d.creature;
    if (cr && !cr.gone && cr.x === next.x && cr.y === next.y) return false;   // don't walk into it
    const cost = d.freeWater ? 0 : stepCost(c);      // 🏅 a Keeper of Wonders needs no water
    if (d.water < cost) { stopWalking(); finishTrip('rescue'); return false; }
    d.water -= cost;
    makeNoise(c);
    if (next.x !== d.pos.x) d.facing = next.x > d.pos.x ? 'right' : 'left';
    d.pos = { x: next.x, y: next.y };
    revealAround();
    const stop = stepEvents(c);
    refreshExplore();
    const cr2 = d.creature;
    if (d.noise >= 100 && canHear(d, cr2)) { startle(d, cr2); return false; }
    if (checkMeet()) return false;
    return !stop;
}

function stopWalking() {
    clearInterval(walkTimer);
    walkTimer = null;
    if (exp) exp.walking = false;
    if ($('dkeeper')) $('dkeeper').classList.remove('walking');
}

function tapDesert(x, y) {
    const d = exp;
    if (!d || d.phase !== 'explore') return;
    const cr = d.creature;
    if (cr && !cr.gone && cr.x === x && cr.y === y && d.cells[y][x].seen) { tapCreature(); return; }
    const c = d.cells[y][x];
    if (x === d.pos.x && y === d.pos.y) return;
    if (!c.seen || !walkable(c)) {
        playSound('error');
        setHint(!c.seen ? d.D.words.fog : `${d.D.words.block[c.type]} ${c.type === 'cactus' && d.D.words.block.cactus.includes('Cacti') ? 'block' : 'blocks'} the way.`);
        return;
    }
    const route = zoneRoute(d, d.pos, { x, y }, true);
    if (!route) { playSound('error'); setHint("🚫 You can't find a way there yet."); return; }
    walkRoute(route);
}

// Tap the creature: walk up next to it (the encounter starts when you arrive)
function tapCreature() {
    const d = exp, cr = d && d.creature;
    if (!cr || cr.gone || d.phase !== 'explore') return;
    d.encCooldown = false;
    if (cheb(d.pos, cr) <= 1) { checkMeet(); return; }
    const goals = desertNeighbors(d, cr).filter(n => walkable(d.cells[n.y][n.x]) && d.cells[n.y][n.x].seen);
    const routes = goals.map(g => zoneRoute(d, d.pos, g, true)).filter(Boolean).sort((a, b) => a.length - b.length);
    if (!routes.length) { playSound('error'); setHint("🚫 You can't find a way over there yet."); return; }
    walkRoute(routes[0]);
}

function walkRoute(route) {
    const d = exp;
    stopWalking();
    d.walking = true;
    $('dkeeper').classList.add('walking');
    let i = 0;
    const takeStep = () => {
        if (exp !== d || d.phase !== 'explore') { stopWalking(); return; }
        const next = route[i++];
        if (!next || !stepTo(next)) stopWalking();
    };
    takeStep();
    if (d.walking) walkTimer = setInterval(takeStep, d.sneak ? EXPEDITION.sneakStepMs : 190);
}

// Things that happen when you step on a square. Returns true to stop walking.
function stepEvents(c) {
    const d = exp;
    if (c.bait) {
        removeBait(d, d.pos);
        d.carrots++;
        setHint(`You pick the ${d.D.lure.one} back up.`);
    }
    if (c.treasure) {
        d.found[c.treasure]++;
        setHint(c.treasure === 'bone' ? '🦴 An ancient bone, as big as your arm! Something enormous lived here long ago.'
            : c.treasure === 'fossil' ? d.D.words.fossil : d.D.words.treasure);
        c.treasure = null;
        playSound('coin');
        return true;
    }
    if (c.type === 'oasis' && !c.used && !d.freeWater) {
        c.used = true;
        d.water += EXPEDITION.oasisWater;
        setHint(`${d.D.words.water} (+${EXPEDITION.oasisWater}).`);
        playSound('unlock');
        return true;
    }
    if (d.freeWater) { /* no water to worry about */ }
    else if (d.water === 0) setHint('⚠️ Out of water! One more step and you\'ll need rescuing.');
    else if (d.water <= 3) setHint(`💧 Only ${d.water} water left. ${d.D.words.lowWater}`);
    else if (c.track && !(d.creature && d.creature.spotted && !d.creature.gone)) setHint(c.track.fresh > 0.7 ? d.D.words.trackFresh : d.D.words.track);
    return false;
}

/* ----- Noise and sneaking -----
   Every step makes noise (crunchy dunes and brambles make double). Sneaking
   makes much less but you walk slower. The meter drains while you're quiet.
   A creature that hears you (close enough, and noise high enough) looks up;
   if the meter fills while it can hear you, it runs off. The noise you
   arrive with also makes it jumpier when you meet (more starting nerve). */
function makeNoise(c) {
    const d = exp;
    let n = stepCost(c) > 1 ? EXPEDITION.noiseLoud : EXPEDITION.noiseStep;
    if (d.sneak) n *= EXPEDITION.sneakNoise;
    n *= stylePerk('noiseMult');                  // a Ranger moves more quietly
    n *= weatherNoise();                          // 🌧️ rain hides your footsteps
    d.noise = clamp(d.noise + n, 0, 100);
}

function toggleSneak() {
    const d = exp;
    if (!d || d.phase !== 'explore') return;
    d.sneak = !d.sneak;
    const b = $('wsneak');
    if (b) {
        b.classList.toggle('on', d.sneak);
        b.setAttribute('aria-pressed', d.sneak);
        b.querySelector('span').textContent = d.sneak ? 'Sneaking' : 'Sneak';
    }
    playSound('build');
    // Walk at the new speed
    if (joyTimer) { const dir = joyDir; stopJoy(); joyDir = dir; startJoy(); }
    placeWildSprites();
}

// How far away the creature can hear you right now
function canHear(d, cr) {
    if (!cr || cr.gone || cr.state === 'flee') return false;
    const range = (cr.state === 'sleep' || cr.state === 'eat' ? EXPEDITION.hearAsleep : EXPEDITION.hearRange) + (cr.trait === 'shy' ? 1 : 0) + weatherHear();   // 🌫️ fog muffles you
    return cheb(d.pos, cr) <= range;
}

// Called every creature tick
function listen(d, cr) {
    d.noise = Math.max(0, d.noise - EXPEDITION.noiseFade);
    if (!cr || cr.gone) return;
    const hears = canHear(d, cr);
    cr.alert = hears && d.noise >= EXPEDITION.noiseAlert;
    if (hears && d.noise >= 100) startle(d, cr);
}

// Too loud! It runs to the hiding spot farthest from you (this doesn't count as a bolt)
function startle(d, cr) {
    stopWalking();
    const far = [...d.spots].sort((a, b) => cheb(b, d.pos) - cheb(a, d.pos))[0];
    cr.home = far;
    cr.route = zoneRoute(d, cr, far, false) || [];
    cr.state = 'flee';
    cr.alert = false;
    playSound('error');
    setHint(`👂 Too loud! It heard you and ran off. Try <b>🤫 Sneak</b> when you get close.`);
}

/* ----- Bait -----
   Set a lure from your pack on the ground, then back off. An awake creature
   that smells it (EXPEDITION.baitSmell squares) walks over and eats it,
   which makes it calmer when you meet (less starting nerve). It hears less
   while it munches, so that's a good time to sneak up. Walk over your own
   bait to pick it back up; bait left on the ground comes home with you. */
function baitGround(c) { return walkable(c) && c.type !== 'oasis' && c.type !== 'burrow'; }

function dropBait() {
    const d = exp;
    if (!d || d.phase !== 'explore') return;
    const c = d.cells[d.pos.y][d.pos.x];
    if (!d.carrots || c.bait || !baitGround(c) || d.baits.length >= EXPEDITION.maxBaitOut) { playSound('error'); return; }
    d.carrots--;
    c.bait = true;
    d.baits.push({ x: d.pos.x, y: d.pos.y });
    playSound('build');
    setHint(`${d.D.lure.one === 'carrot' ? '🥕' : '🍯'} You set a ${d.D.lure.one} down. Now step back and wait. It might smell it!`);
    refreshExplore();
}

function removeBait(d, p) {
    d.cells[p.y][p.x].bait = false;
    d.baits = d.baits.filter(b => b.x !== p.x || b.y !== p.y);
}

// The creature's bait brain. Returns true if it moved, false if not, or null if bait isn't on its mind
function thinkBait(d, cr) {
    if (cr.state === 'eat') {
        if (!d.cells[cr.y][cr.x].bait) { cr.state = 'graze'; cr.timer = 8; return false; }   // you took it back!
        if (--cr.timer > 0) return false;
        removeBait(d, cr);
        d.baitFed++;
        cr.state = 'graze';
        cr.timer = 20 + rnd(12);
        if (d.cells[cr.y][cr.x].seen) setHint(`😋 It gobbled up the ${d.D.lure.one}! It looks a lot calmer now.`);
        return false;
    }
    if (cr.state === 'seek') {
        const goal = cr.goal;
        if (!d.cells[goal.y][goal.x].bait) { cr.state = 'graze'; cr.timer = 8; cr.route = null; return false; }
        if (cr.x === goal.x && cr.y === goal.y) { cr.state = 'eat'; cr.timer = EXPEDITION.baitEatTicks; return false; }
        if (d.ticks % 2) return false;                    // it trots: a step every half second
        const next = cr.route && cr.route[0];
        if (!next) { cr.route = zoneRoute(d, cr, goal, false); return false; }
        if (moveCreature(d, cr, next)) { cr.route.shift(); return true; }
        return false;                                      // you're in the way: it waits
    }
    if (cr.state !== 'wander' && cr.state !== 'graze') return null;
    const smell = EXPEDITION.baitSmell + (cr.trait === 'greedy' ? 3 : 0);
    const near = d.baits.filter(b => cheb(b, cr) <= smell).sort((a, b) => cheb(a, cr) - cheb(b, cr))[0];
    if (!near) return null;
    const route = zoneRoute(d, cr, near, false);
    if (!route) return null;
    cr.state = 'seek';
    cr.goal = { x: near.x, y: near.y };
    cr.route = route;
    if (d.cells[cr.y][cr.x].seen) setHint(`👃 It smells the ${d.D.lure.one}! Stay still...`);
    return false;
}

/* ----- Meeting the creature -----
   Standing next to it starts the encounter. After you back away, it won't
   start again until you've stepped away and come back (encCooldown). */
function checkMeet() {
    const d = exp, cr = d && d.creature;
    if (!cr || cr.gone || d.caught || d.phase !== 'explore') return false;
    const near = cheb(d.pos, cr) <= 1;
    if (!near) { d.encCooldown = false; return false; }
    if (d.encCooldown || cr.state === 'flee') return false;
    d.drowsy = cr.state === 'sleep';
    startEncounter();
    return true;
}

/* ----- The creature's brain (4 times a second) ----- */
function startWild() {
    stopWild();
    wildTimer = setInterval(wildTick, EXPEDITION.wildTickMs);
}

function stopWild() {
    clearInterval(wildTimer);
    wildTimer = null;
    stopWalking();
    stopJoy();
}

function wildTick() {
    const d = exp;
    if (!d || d.phase !== 'explore' || !$('desert')) return;
    d.ticks++;
    // Tracks slowly fade
    let faded = false;
    d.cells.forEach(row => row.forEach(c => {
        if (!c.track) return;
        c.track.fresh -= EXPEDITION.trackFade;
        if (c.track.fresh <= 0.05) { c.track = null; faded = true; }
    }));
    const cr = d.creature;
    listen(d, cr);
    let moved = false;
    if (cr && !cr.gone) moved = creatureThink(d, cr);
    // First time you see it: say so
    if (cr && !cr.gone && !cr.spotted && d.cells[cr.y][cr.x].seen) {
        cr.spotted = true;
        markSeen(cr.species);
        setHint((cr.state === 'sleep' ? d.D.words.asleep : d.D.words.spot) + (TRAITS[cr.trait] ? `<br>${TRAITS[cr.trait].icon} ${TRAITS[cr.trait].spot}` : ''));
        playSound('creature');
    }
    if (moved || faded || d.ticks % 8 === 0) refreshExplore();
    else placeWildSprites();
    if (moved) checkMeet();
}

// Returns true if the creature moved
function creatureThink(d, cr) {
    const bait = cr.state === 'flee' || cr.state === 'sleep' ? null : thinkBait(d, cr);
    if (bait !== null) return bait;
    cr.timer--;
    if (cr.state === 'flee') {
        const next = cr.route && cr.route.shift();
        if (next) return moveCreature(d, cr, next);
        cr.state = 'sleep';
        cr.timer = napLength(d, cr);
        return false;
    }
    if (cr.state === 'sleep' || cr.state === 'graze') {
        if (cr.timer <= 0) { cr.state = 'wander'; cr.timer = wanderLength(d, cr); }
        return false;
    }
    // Wandering: a step every second, staying near its hiding spot
    if (cr.timer <= 0) {
        const atHome = cr.x === cr.home.x && cr.y === cr.home.y;
        const napChance = cr.trait === 'sleepy' ? 0.75 : cr.trait === 'showoff' ? 0.2 : 0.5;
        cr.state = atHome && Math.random() < napChance ? 'sleep' : 'graze';
        cr.timer = cr.state === 'sleep' ? napLength(d, cr) : 12 + rnd(16);
        return false;
    }
    if (d.ticks % EXPEDITION.wanderEvery) return false;
    const options = desertNeighbors(d, cr).filter(n => walkable(d.cells[n.y][n.x])
        && !(n.x === d.pos.x && n.y === d.pos.y) && cheb(n, cr.home) <= 5);
    if (!options.length) return false;
    // Lean toward home when it's getting far away
    const homeward = options.filter(n => cheb(n, cr.home) < cheb(cr, cr.home));
    const pickFrom = cheb(cr, cr.home) >= 4 && homeward.length && Math.random() < 0.6 ? homeward : options;
    return moveCreature(d, cr, pickFrom[rnd(pickFrom.length)]);
}

function moveCreature(d, cr, next) {
    if (next.x === d.pos.x && next.y === d.pos.y) return false;
    const c = d.cells[cr.y][cr.x];
    if (c.type !== 'burrow') c.track = { angle: ANGLES[`${next.x - cr.x},${next.y - cr.y}`], fresh: 1 };
    if (next.x !== cr.x) cr.facing = next.x > cr.x ? 'right' : 'left';
    cr.x = next.x;
    cr.y = next.y;
    return true;
}

/* Its nerve ran out in the encounter: it runs to the hiding spot farthest from
   you. After EXPEDITION.maxBolts runs, it's gone for the day. */
function bolt() {
    const d = exp, cr = d.creature;
    d.bolts++;
    const trust = d.enc.trust;
    d.enc = null;
    d.phase = 'explore';
    d.encCooldown = true;
    playSound('error');
    renderExplore();
    if (d.bolts > EXPEDITION.maxBolts) {
        cr.gone = true;
        d.cells.forEach(row => row.forEach(c => { c.track = null; }));
        refreshExplore();
        setHint(`💨 Zoom! It vanished into the ${d.D.place || 'wilds'} for good today. Grab any treasure and head home.`);
        return;
    }
    const far = [...d.spots].sort((a, b) => cheb(b, d.pos) - cheb(a, d.pos))[0];
    cr.home = far;
    cr.route = zoneRoute(d, cr, far, false) || [];
    cr.state = 'flee';
    d.trustCarry = Math.floor(trust / 2);
    setHint(`💨 Zoom! It ${d.D.boltTrail || 'ran off. Follow the fresh tracks'}!`);
}

function leaveEncounter() {
    const d = exp;
    d.phase = 'explore';
    d.encCooldown = true;
    if (d.creature) { d.creature.state = 'graze'; d.creature.timer = 8 + rnd(8); }
    renderExplore();
    setHint('↩️ You back away quietly. Tap it, or walk up to it again, when you\'re ready.');
}

function nameCatch() {
    const d = exp;
    const raw = ($('catch-name').value || '').trim().replace(/[<>&"]/g, '');
    d.caught = { species: d.D.species, nickname: raw || freshName(d.D.names), golden: !!d.golden, trait: d.creature && d.creature.trait };
    d.enc = null;
    if (d.creature) d.creature.gone = true;
    d.cells.forEach(row => row.forEach(c => { c.track = null; }));
    d.phase = 'explore';
    renderExplore();
    setHint(`🧺 ${d.caught.nickname} is snug in your carrier. Head home whenever you're ready!`);
}

/* ----- The joystick -----
   Press anywhere on the round pad and drag. Whichever way the thumb leans
   most (up, down, left or right) is the way the Keeper walks, one square
   every 0.2 seconds, until you let go. Arrow keys and WASD work too. */
function setupJoystick() {
    const pad = $('wjoy');
    if (!pad) return;
    const aim = (e) => {
        const r = pad.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        const max = r.width / 2 - 18;
        const len = Math.hypot(dx, dy) || 1;
        const k = Math.min(1, max / len);
        $('wjoy-thumb').style.transform = `translate(${dx * k}px, ${dy * k}px)`;
        if (len < 14) { joyDir = null; return; }           // the middle: stand still
        joyDir = Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
    };
    pad.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        pad.setPointerCapture(e.pointerId);
        pad.classList.add('held');
        aim(e);
        startJoy();
    });
    pad.addEventListener('pointermove', (e) => { if (pad.classList.contains('held')) aim(e); });
    const release = () => { pad.classList.remove('held'); $('wjoy-thumb').style.transform = ''; stopJoy(); };
    pad.addEventListener('pointerup', release);
    pad.addEventListener('pointercancel', release);
}

function startJoy() {
    if (joyTimer) return;
    stopWalking();
    joyStep();
    joyTimer = setInterval(joyStep, exp && exp.sneak ? EXPEDITION.sneakStepMs : 200);
}

function stopJoy() {
    clearInterval(joyTimer);
    joyTimer = null;
    joyDir = null;
    if ($('dkeeper')) $('dkeeper').classList.remove('walking');
}

function joyStep() {
    const d = exp;
    if (!d || d.phase !== 'explore') { stopJoy(); return; }
    if (!joyDir) { $('dkeeper').classList.remove('walking'); return; }
    const next = { x: d.pos.x + joyDir.x, y: d.pos.y + joyDir.y };
    if (next.x < 0 || next.y < 0 || next.x >= d.W || next.y >= d.H) return;
    $('dkeeper').classList.add('walking');
    stepTo(next);
}

// Arrow keys / WASD on a computer
const WILD_KEYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyC' && !e.repeat && exp && exp.phase === 'explore' && expeditionOpen) { toggleSneak(); return; }
    const dir = WILD_KEYS[e.code];
    if (!dir || !exp || exp.phase !== 'explore' || !expeditionOpen) return;
    e.preventDefault();
    if (e.repeat && joyTimer) return;
    joyDir = { x: dir[0], y: dir[1] };
    startJoy();
});
window.addEventListener('keyup', (e) => { if (WILD_KEYS[e.code] && joyTimer) stopJoy(); });
window.addEventListener('resize', () => { if (exp && exp.phase === 'explore') placeWildSprites(); });

/* ----- Dev tools for the Wildlands ----- */
function devRevealDesert() {
    if (!exp) return;
    exp.cells.forEach(row => row.forEach(c => { c.seen = true; }));
    refreshExplore();
}
function devDesertWater() {
    if (!exp) return;
    exp.water += 10;
    refreshExplore();
}
function devGoToCreature() {
    const d = exp, cr = d && d.creature;
    if (!cr || cr.gone || d.phase !== 'explore') return;
    stopWalking();
    const spot = desertNeighbors(d, cr).find(n => walkable(d.cells[n.y][n.x]));
    if (!spot) return;
    d.pos = { ...spot };
    d.encCooldown = false;
    revealAround();
    refreshExplore();
    checkMeet();
}
