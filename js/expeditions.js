/* =========================================================================
   MYTHIC MENAGERIE: EXPEDITIONS
   The Explorer's Tent and its trips. The Wildlands will replace this file.

   Loaded by index.html in this order: data, core, draw, park, expeditions,
   homestead, ui. All of them share their names with each other, so any
   file's functions can call any other's once the page has loaded.
   ========================================================================= */

/* =========================================================================
   EXPEDITIONS 🏕️
   Walk into the Explorer's Tent, pack a bag, and explore the Whispering
   Dunes to befriend a wild jackalope.

   A trip moves through "phases". Game makers call this a state machine:
     'explore'   walking the desert map
     'encounter' face to face with the jackalope
     'naming'    you befriended it, now give it a name
     'result'    back home, counting up what you found
   The packing screen shows when there is no trip yet (exp === null).
   ========================================================================= */

const destOf = key => DESTINATIONS[key] || DESTINATIONS.dunes;
// "Dune Jackalope", "Moonlit Fairy"...
function variantName(species, golden) {
    const d = Object.values(DESTINATIONS).find(d => d.species === species);
    return d ? `${golden ? d.variant.rare : d.variant.wild} ${species}` : species;
}
function speciesArt(species) {
    const def = CREATURES.find(c => c.name === species);
    return def ? def.art : 'jackalope';
}

let exp = null;                  // the trip in progress. Not saved: closing the game cancels it (and refunds the supplies)
let expeditionOpen = false;      // pauses the park, like the main menu
let expWalkTimer = null;
let packing = { water: EXPEDITION.startWater, carrots: EXPEDITION.startCarrots, dest: 'dunes' };
let placingCatch = false;        // true while the next tap on the map places a caught creature
let devFreeTrips = false;

const rnd = n => Math.floor(Math.random() * n);
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));   // "king moves" distance

// Appeal of a creature caught in the wild (a bit more than a shop one)
function wildAppeal(def, c) {
    if (c.bred) return Math.round(def.appeal * (1 + BREEDING.bredBonus));
    if (!c.wild) return def.appeal;
    return Math.round(def.appeal * (1 + (c.golden ? EXPEDITION.goldenBonus : EXPEDITION.wildBonus)));
}
function explorerRank() { return 1 + Math.floor(state.explorer.xp / EXPEDITION.xpPerRank); }

/* ----- The tent on the park map ----- */
// Every park gets one tent. New parks put it next to the gate; older saves get it on the nearest free square.
function ensureTent() {
    let has = false;
    forEachTile(t => { if (t.type === 'tent') has = true; });
    if (has) return;
    const spots = [TENT_POS, { x: 0, y: 9 }, { x: 1, y: 5 }, { x: 1, y: 9 }, { x: 0, y: 4 }, { x: 0, y: 10 }, { x: 0, y: 3 }, { x: 0, y: 11 }];
    let spot = spots.find(p => state.grid[p.y][p.x].type === 'grass');
    if (!spot) {
        outer: for (let x = 0; x < GRID_SIZE.w; x++) for (let y = 0; y < GRID_SIZE.h; y++) {
            if (state.grid[y][x].type === 'grass') { spot = { x, y }; break outer; }
        }
    }
    if (spot) state.grid[spot.y][spot.x].type = 'tent';
}

/* ----- Opening and closing the tent screen ----- */
function openExpedition() {
    if (menuOpen || expeditionOpen) return;
    ['park-modal', 'robot-modal', 'rating-modal'].forEach(id => $(id).classList.remove('show'));
    placingCatch = false;
    expeditionOpen = true;
    exp = null;
    renderPacking();
    $('expedition').classList.add('show');
    $('expedition').scrollTop = 0;
    playSound('build');
}

function closeExpedition() {
    clearInterval(expWalkTimer);
    $('expedition').classList.remove('woods');
    expeditionOpen = false;
    exp = null;
    $('expedition').classList.remove('show');
    lastFrameTime = null;          // so the park clock doesn't jump forward
    updateUI();
    updateCatchPill();
    updateGoalPill();
}

/* ----- Packing screen ----- */
function packCost() {
    if (devFreeTrips) return 0;
    return packing.water * EXPEDITION.waterPrice + Math.max(0, packing.carrots - ownedLures(packing.dest)) * EXPEDITION.carrotPrice;
}

function stepperRow(item, pic, name, note, value) {
    return `<div class="pack-row">
        <span class="pic">${art(pic)}</span>
        <div><b>${name}</b><small>${note}</small></div>
        <div class="stepper">
            <button onclick="changePack('${item}', -1)" aria-label="Less ${name}">−</button>
            <b>${value}</b>
            <button onclick="changePack('${item}', 1)" aria-label="More ${name}">+</button>
        </div></div>`;
}

function renderPacking() {
    const e = state.explorer;
    const cost = packCost();
    const xpIn = e.xp % EXPEDITION.xpPerRank;
    const warnings = [];
    if (packing.water < 12) warnings.push('💧 That\'s not much water. The dunes are thirsty work!');
    const D = destOf(packing.dest);
    if (packing.carrots === 0) warnings.push(`${D.lure.name === 'Carrots' ? '🥕' : '🍯'} No ${D.lure.name.toLowerCase()}. Winning a ${D.species.toLowerCase()}'s trust will be slow.`);
    if (state.money < cost) warnings.push(`💸 You need $${cost} but have $${state.money.toLocaleString()}. Pack a little less.`);
    const waiting = state.carrier.length
        ? `<div class="exp-warn">🐾 <b>${state.carrier[0].nickname}</b> is still waiting in the carrier. Tap <b>Place</b> at the top of the park map.</div>` : '';
    $('exp-body').innerHTML = `
        <div class="exp-card">
            <h2>🏕️ Explorer's Tent</h2>
            <div class="exp-rank">Explorer rank ${explorerRank()} · ${e.trips} trip${e.trips === 1 ? '' : 's'} · ${xpIn}/${EXPEDITION.xpPerRank} XP to the next rank
                <div class="xpbar"><i style="width:${xpIn}%"></i></div></div>
            <h3>Where to?</h3>
            ${Object.entries(DESTINATIONS).map(([key, dd]) => {
                const locked = explorerRank() < dd.rank;
                const chosen = packing.dest === key;
                return `<button class="exp-dest ${dd.theme || ''} ${chosen ? 'chosen' : ''} ${locked ? 'locked' : ''}" onclick="chooseDest('${key}')">
                    <div class="pic">${art(dd.art)}</div>
                    <div><b>${dd.icon} ${dd.name}</b>${locked ? `🔒 Opens at Explorer rank ${dd.rank}. Every trip earns XP.` : dd.blurb}</div>
                </button>`;
            }).join('')}
            ${waiting}
            <h3>Pack your bag</h3>
            ${stepperRow('water', 'water', 'Water', `$${EXPEDITION.waterPrice} each · 1 per step, 2 on ${D.tiles.dune.toLowerCase()}`, packing.water)}
            ${stepperRow('carrots', D.lure.art, D.lure.name, (ownedLures(packing.dest) ? `${bagLures(packing.dest) ? `🎒 ${bagLures(packing.dest)} in your bag, ` : ''}${pantryLures(packing.dest) ? `🧺 ${pantryLures(packing.dest)} in the pantry, ` : ''}then ` : '') + `$${EXPEDITION.carrotPrice} each · ${D.lure.note}`, packing.carrots)}
            <div class="pack-row">
                <span class="pic">${art('lantern')}</span>
                <div><b>Lantern</b><small>Clears the fog 2 squares away instead of 1. Yours to keep.</small></div>
                ${e.lantern ? '<span class="owned">✓ Owned</span>' : `<button class="mini-btn" onclick="buyLantern()">$${EXPEDITION.lanternPrice}</button>`}
            </div>
            <div class="pack-row team">
                <span class="pic">🐾</span>
                <div><b>Team</b><small>In the Wildlands, one befriended creature can come along as a companion. For now, it's just you.</small></div>
                <span></span>
            </div>
            ${warnings.map(w => `<div class="exp-warn">${w}</div>`).join('')}
            <button class="big-btn" ${state.money < cost ? 'disabled' : ''} onclick="setOff()">🧭 Set off · ${cost ? '$' + cost : 'Free'}</button>
            <button class="big-btn secondary" onclick="closeExpedition()">Back to the park</button>
            <div class="exp-note">The park pauses while you're away.${devFreeTrips ? ' <b>DEV: free trips on.</b>' : ''}</div>
        </div>`;
}

function chooseDest(key) {
    const dd = DESTINATIONS[key];
    if (!dd) return;
    if (explorerRank() < dd.rank) {
        playSound('error');
        return;
    }
    packing.dest = key;
    playSound('build');
    renderPacking();
}

function changePack(item, delta) {
    const max = item === 'water' ? EXPEDITION.maxWater : EXPEDITION.maxCarrots;
    packing[item] = clamp(packing[item] + delta, 0, max);
    playSound('build');
    renderPacking();
}

function buyLantern() {
    if (state.money < EXPEDITION.lanternPrice) { playSound('error'); return; }
    state.money -= EXPEDITION.lanternPrice;
    state.explorer.lantern = true;
    playSound('coin');
    renderPacking();
    updateUI();
}

function setOff() {
    const cost = packCost();
    if (state.money < cost) { playSound('error'); return; }
    if (packing.water < 1) { playSound('error'); return; }
    state.money -= cost;
    state.explorer.tripCost = cost;          // refunded if the game closes mid-trip
    const lureCrop = destOf(packing.dest).lure.pantry;
    // Lures come out of the bait bag first, then the pantry; the rest were bought
    const fromBag = lureCrop ? Math.min(packing.carrots, bagLures(packing.dest)) : 0;
    const fromFarm = lureCrop ? Math.min(packing.carrots - fromBag, pantryLures(packing.dest)) : 0;
    if (fromBag > 0) state.baitBag[lureCrop] -= fromBag;
    if (fromFarm > 0) state.farm.pantry[lureCrop] -= fromFarm;
    if (fromBag + fromFarm > 0) noteLink('farmWild');
    saveGame(false);
    exp = makeDesert();
    exp.destKey = packing.dest;
    exp.D = destOf(packing.dest);
    $('expedition').classList.toggle('woods', exp.D.theme === 'woods');
    exp.water = packing.water;
    exp.carrots = packing.carrots;
    exp.found = { glass: 0, fossil: 0 };
    exp.phase = 'explore';
    exp.bolts = 0;
    exp.caught = null;
    exp.enc = null;
    exp.hint = exp.D.words.start;
    revealAround();
    renderExplore();
    playSound('unlock');
}

/* ----- Making a new random desert -----
   1. Put 3 burrows in the top half, spread apart.
   2. Sprinkle cacti, rocks and dunes (never right next to the start).
   3. Check every burrow can be reached. If not, try again with fewer obstacles.
   4. Pick which burrow the jackalope is in, and lay a winding trail of tracks to it.
   5. Add an oasis and some treasure. */
function makeDesert() {
    const W = EXPEDITION.mapW, H = EXPEDITION.mapH;
    const start = { x: Math.floor(W / 2), y: H - 1 };
    for (let tries = 0; ; tries++) {
        const obstacleRate = 0.15 * Math.max(0, 1 - tries / 40);
        const cells = [];
        for (let y = 0; y < H; y++) {
            cells[y] = [];
            for (let x = 0; x < W; x++) cells[y][x] = { type: 'sand', seen: false, track: null, treasure: null, g: rnd(3) };
        }
        const burrows = [];
        for (let guard = 0; burrows.length < 3 && guard < 300; guard++) {
            const b = { x: rnd(W), y: rnd(7) };
            if (!burrows.some(o => cheb(o, b) < 3)) burrows.push(b);
        }
        if (burrows.length < 3) continue;
        burrows.forEach(b => { cells[b.y][b.x].type = 'burrow'; });

        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const c = cells[y][x];
            if (c.type !== 'sand' || cheb({ x, y }, start) <= 1) continue;
            const r = Math.random();
            if (r < obstacleRate) c.type = Math.random() < 0.6 ? 'cactus' : 'rock';
            else if (r < obstacleRate + 0.18) c.type = 'dune';
        }
        const d = { W, H, cells, start, burrows, pos: { ...start }, facing: 'right' };
        const dist = desertDistances(d, start);
        if (burrows.some(b => dist[b.y][b.x] === undefined)) continue;

        d.home = burrows[rnd(3)];       // where the jackalope is hiding
        layTrail(d, start);

        // An oasis 4 to 9 steps from the start
        const free = [];
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
            const c = cells[y][x];
            if ((c.type === 'sand' || c.type === 'dune') && !c.track && cheb({ x, y }, start) > 1) free.push({ x, y, dist: dist[y][x] });
        }
        const oasisSpots = free.filter(p => p.dist >= 4 && p.dist <= 9);
        if (oasisSpots.length) {
            const o = oasisSpots[rnd(oasisSpots.length)];
            cells[o.y][o.x].type = 'oasis';
            free.splice(free.findIndex(p => p.x === o.x && p.y === o.y), 1);
        }
        // Treasure: 3 bits of desert glass, and a fossil half the time
        const loot = ['glass', 'glass', 'glass'];
        if (Math.random() < 0.5) loot.push('fossil');
        loot.forEach(kind => {
            const spots = free.filter(p => p.dist !== undefined && !cells[p.y][p.x].treasure && cells[p.y][p.x].type !== 'oasis');
            if (!spots.length) return;
            const p = spots[rnd(spots.length)];
            cells[p.y][p.x].treasure = kind;
        });
        return d;
    }
}

function walkable(c) { return c.type !== 'cactus' && c.type !== 'rock'; }
function stepCost(c) { return c.type === 'dune' ? 2 : 1; }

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

function desertNeighbors(d, p) {
    return [[0, -1], [1, 0], [0, 1], [-1, 0]]
        .map(([dx, dy]) => ({ x: p.x + dx, y: p.y + dy }))
        .filter(n => n.x >= 0 && n.y >= 0 && n.x < d.W && n.y < d.H);
}

/* Lays paw tracks from "from" to the jackalope's burrow. Each square gets a random
   "cost" so the trail wanders instead of going in a straight line (this is
   Dijkstra's algorithm: always grow the cheapest route found so far). */
function layTrail(d, from) {
    d.cells.forEach(row => row.forEach(c => { c.track = null; }));
    const key = p => p.y * d.W + p.x;
    const weight = d.cells.map(row => row.map(c => 1 + Math.random() * 3 + (c.type === 'dune' ? 1.5 : 0)));
    const best = new Map([[key(from), 0]]);
    const prev = new Map();
    const open = [from];
    while (open.length) {
        open.sort((a, b) => best.get(key(a)) - best.get(key(b)));
        const p = open.shift();
        if (p.x === d.home.x && p.y === d.home.y) break;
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
    // Walk back from the burrow to build the trail in order
    const trail = [];
    let p = d.home;
    while (p && !(p.x === from.x && p.y === from.y)) { trail.unshift(p); p = prev.get(key(p)); }
    trail.unshift(from);
    // Tracks start a couple of squares out, with a few gaps (but never right before the burrow)
    for (let i = 2; i < trail.length - 1; i++) {
        if (i < trail.length - 3 && Math.random() < 0.2) continue;
        const here = trail[i], next = trail[i + 1];
        const c = d.cells[here.y][here.x];
        if (c.type === 'burrow') continue;
        const angle = { '0,-1': 0, '1,0': 90, '0,1': 180, '-1,0': 270 }[`${next.x - here.x},${next.y - here.y}`];
        c.track = { angle, fresh: i / (trail.length - 1) };
    }
}

function revealAround() {
    const r = state.explorer.lantern ? 2 : 1;
    const d = exp;
    for (let y = d.pos.y - r; y <= d.pos.y + r; y++) for (let x = d.pos.x - r; x <= d.pos.x + r; x++) {
        if (x >= 0 && y >= 0 && x < d.W && y < d.H) d.cells[y][x].seen = true;
    }
}

/* ----- Drawing the desert ----- */
function renderExplore() {
    const d = exp;
    let cells = '';
    for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
        cells += `<button class="dcell" id="dc-${x}-${y}" onclick="tapDesert(${x},${y})" aria-label="Desert square"></button>`;
    }
    $('exp-body').innerHTML = `
        <div class="exp-top">
            <div class="exp-stat" id="exp-water" title="Water">${art('water')}<b>0</b></div>
            <div class="exp-stat" id="exp-carrots" title="${d.D.lure.name}">${art(d.D.lure.art)}<b>0</b></div>
            <div class="exp-stat" id="exp-loot" title="Treasure found">${art('glass')}<b>0</b></div>
            <button class="exp-home" id="exp-home" onclick="headHome()">🏕️ Head home</button>
        </div>
        <div class="exp-hint" id="exp-hint"></div>
        <div class="desert ${d.D.theme || ''}" id="desert">${cells}<div class="dkeeper" id="dkeeper">${art('keeper')}</div></div>
        <div class="exp-dev">DEV:
            <button onclick="devRevealDesert()">Reveal map</button>
            <button onclick="devDesertWater()">+10 water</button>
            <button onclick="devGoToBurrow()">Go to jackalope</button>
        </div>`;
    refreshExplore();
}

function refreshExplore() {
    const d = exp;
    if (!d || d.phase !== 'explore') return;
    $('exp-water').querySelector('b').textContent = d.water;
    $('exp-water').classList.toggle('low', d.water <= 3);
    $('exp-carrots').querySelector('b').textContent = d.carrots;
    $('exp-loot').querySelector('b').textContent = d.found.glass + d.found.fossil;
    $('exp-home').classList.toggle('pulse', !!d.caught);
    $('exp-hint').innerHTML = d.hint;
    const dist = desertDistances(d, d.pos);
    for (let y = 0; y < d.H; y++) for (let x = 0; x < d.W; x++) {
        const c = d.cells[y][x];
        const el = $(`dc-${x}-${y}`);
        let cls = `dcell d-${c.type} g${c.g}`;
        if (!c.seen) cls += ' fog';
        else if (walkable(c) && dist[y][x] !== undefined) cls += ' reach';
        if (c.checked) cls += ' checked';
        if (c.used) cls += ' used';
        let html = '';
        if (c.type === 'cactus' || c.type === 'rock' || c.type === 'oasis' || c.type === 'burrow') html += art(d.D.tiles[c.type]);
        if (c.track) html += `<svg class="art paw" style="${d.D.rotateTrail ? `transform:rotate(${c.track.angle}deg);` : ''}opacity:${(0.3 + c.track.fresh * 0.7).toFixed(2)}"><use href="#art-${d.D.trail}"/></svg>`;
        if (c.treasure) html += art(c.treasure, 'treasure');
        if (el.className !== cls) el.className = cls;
        if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
    }
    const k = $('dkeeper');
    k.style.setProperty('--x', d.pos.x);
    k.style.setProperty('--y', d.pos.y);
    k.classList.toggle('flip', d.facing === 'left');
}

function setHint(text) {
    exp.hint = text;
    if ($('exp-hint')) $('exp-hint').innerHTML = text;
}

/* ----- Walking -----
   Tap any square you can see. The Keeper walks there one step at a time
   (shortest route through squares you've already seen), drinking water as they go. */
function tapDesert(x, y) {
    const d = exp;
    if (!d || d.phase !== 'explore' || d.walking) return;
    const c = d.cells[y][x];
    if (x === d.pos.x && y === d.pos.y) {
        if (c.type === 'burrow') arriveAtBurrow(x, y);
        return;
    }
    if (!c.seen || !walkable(c)) {
        playSound('error');
        setHint(!c.seen ? d.D.words.fog : `${d.D.words.block[c.type]} ${c.type === 'cactus' && d.D.words.block.cactus.includes('Cacti') ? 'block' : 'blocks'} the way.`);
        return;
    }
    const route = desertRoute(d, d.pos, { x, y });
    if (!route) { playSound('error'); setHint("🚫 You can't find a way there yet."); return; }
    walkRoute(route);
}

// Shortest route through squares the Keeper has already seen
function desertRoute(d, from, to) {
    const key = p => `${p.x},${p.y}`;
    const prev = new Map([[key(from), null]]);
    const queue = [from];
    while (queue.length) {
        const p = queue.shift();
        if (p.x === to.x && p.y === to.y) break;
        for (const n of desertNeighbors(d, p)) {
            const c = d.cells[n.y][n.x];
            if (prev.has(key(n)) || !c.seen || !walkable(c)) continue;
            prev.set(key(n), p);
            queue.push(n);
        }
    }
    if (!prev.has(key(to))) return null;
    const route = [];
    for (let p = to; p && key(p) !== key(from); p = prev.get(key(p))) route.unshift(p);
    return route;
}

function walkRoute(route) {
    const d = exp;
    d.walking = true;
    $('dkeeper').classList.add('walking');
    let i = 0;
    const stop = () => {
        clearInterval(expWalkTimer);
        d.walking = false;
        if ($('dkeeper')) $('dkeeper').classList.remove('walking');
    };
    const takeStep = () => {
        if (exp !== d || d.phase !== 'explore') { stop(); return; }
        const next = route[i++];
        if (!next) { stop(); refreshExplore(); return; }
        const c = d.cells[next.y][next.x];
        const cost = stepCost(c);
        if (d.water < cost) { stop(); finishTrip('rescue'); return; }
        d.water -= cost;
        if (next.x !== d.pos.x) d.facing = next.x > d.pos.x ? 'right' : 'left';
        d.pos = { x: next.x, y: next.y };
        revealAround();
        if (stepEvents(c, next)) { stop(); refreshExplore(); return; }
        refreshExplore();
    };
    takeStep();
    expWalkTimer = setInterval(takeStep, 190);
}

// Things that happen when you step on a square. Returns true to stop walking.
function stepEvents(c, p) {
    const d = exp;
    if (c.treasure) {
        d.found[c.treasure]++;
        setHint(c.treasure === 'fossil' ? d.D.words.fossil : d.D.words.treasure);
        c.treasure = null;
        playSound('coin');
        return true;
    }
    if (c.type === 'oasis' && !c.used) {
        c.used = true;
        d.water += EXPEDITION.oasisWater;
        setHint(`${d.D.words.water} (+${EXPEDITION.oasisWater}).`);
        playSound('unlock');
        return true;
    }
    if (c.type === 'burrow') {
        arriveAtBurrow(p.x, p.y);
        return true;
    }
    if (d.water === 0) setHint('⚠️ Out of water! One more step and you\'ll need rescuing.');
    else if (d.water <= 3) setHint(`💧 Only ${d.water} water left. ${d.D.words.lowWater}`);
    else if (c.track) setHint(c.track.fresh > 0.7 ? d.D.words.trackFresh : d.D.words.track);
    return false;
}

function arriveAtBurrow(x, y) {
    const d = exp;
    const c = d.cells[y][x];
    if (d.home && d.home.x === x && d.home.y === y && !d.caught) {
        startEncounter();
        return;
    }
    c.checked = true;
    playSound('clear');
    setHint(d.caught ? d.D.words.safe : !d.home ? d.D.words.gone : d.D.words.empty);
    refreshExplore();
}

/* ----- Encounter: befriending the jackalope -----
   Trust (fill it to win) and Nerve (fill it and it bolts).
   Its mood each turn hints at what will work:
     curious  (ears up)        humming works well
     sniffing (nose twitching) carrots work extra well
     nervous  (thumping)       go slow: sit still */

function startEncounter() {
    const d = exp;
    d.phase = 'encounter';
    markSeen(d.D.species);           // it goes in the field journal
    if (!d.enc) {
        d.enc = { trust: d.trustCarry || 0, nerve: d.D.nerveStart, mood: 'curious', msg: d.D.words.appear };
        d.trustCarry = 0;
    } else {
        d.enc.msg = `The ${d.D.species.toLowerCase()} peeks out again. It remembers you.`;
    }
    d.enc.mood = pickMood();
    playSound('creature');
    renderEncounter();
}

function pickMood() {
    const e = exp.enc;
    const r = Math.random();
    if (e.nerve >= 60) return r < 0.6 ? 'nervous' : r < 0.85 ? 'curious' : 'sniffing';
    if (r < 0.45) return 'curious';
    if (r < 0.75 && exp.carrots > 0) return 'sniffing';
    return r < 0.8 ? 'curious' : 'nervous';
}

function renderEncounter(anim = null) {      // null = first look (card slides in); '' or 'shake' = after an action
    const d = exp, e = d.enc;
    const m = d.D.moods[e.mood];
    $('exp-body').innerHTML = `
        <div class="exp-card ${anim === null ? '' : 'still'}">
            <h2>${d.D.icon} A wild ${d.D.species.toLowerCase()}!</h2>
            <div class="enc-scene ${d.D.theme || ''} ${anim || ''}">
                <div class="enc-burrow">${art(d.D.tiles.burrow)}</div>
                <div class="enc-jack mood-${e.mood}" id="enc-jack">${art(d.D.art)}<span class="enc-bubble">${m.icon}</span></div>
            </div>
            <div class="enc-mood">${m.text}</div>
            <div class="meter trust"><span>💛 Trust</span><div><i style="width:${e.trust}%"></i></div><b>${Math.round(e.trust)}</b></div>
            <div class="meter nerve"><span>💨 Nerve</span><div><i style="width:${e.nerve}%"></i></div><b>${Math.round(e.nerve)}</b></div>
            <div class="enc-msg">${e.msg}</div>
            <div class="enc-actions">
                <button onclick="encAct('carrot')" ${d.carrots ? '' : 'disabled'}>${art(d.D.lure.art)} Offer a ${d.D.lure.one}<small>${d.carrots} left · big trust</small></button>
                <button onclick="encAct('sit')">🤫 Sit still<small>Safe · calms it down</small></button>
                <button onclick="encAct('hum')">🎵 Hum a tune<small>A gamble</small></button>
                <button class="finish" onclick="encAct('reach')">🤲 Reach out<small>Catch it! Needs high trust</small></button>
                <button disabled>🥊 Spar<small>Needs a team (coming soon)</small></button>
                <button onclick="leaveEncounter()">↩️ Back away<small>Return to the map</small></button>
            </div>
            <div class="exp-dev">DEV: <button onclick="devFullTrust()">Trust 100</button></div>
        </div>`;
}

function encAct(action) {
    const d = exp, e = d.enc;
    if (!e || d.phase !== 'encounter') return;
    const mood = e.mood;
    let anim = '';
    if (action === 'carrot') {
        if (!d.carrots) return;
        d.carrots--;
        const gain = mood === 'sniffing' ? 35 : 22;
        e.trust += gain; e.nerve -= 10;
        e.msg = d.D.lure.one === 'carrot'
            ? (mood === 'sniffing' ? `🥕 Crunch crunch! It gobbles the carrot. <b>+${gain} trust</b>` : `🥕 It nibbles the carrot. <b>+${gain} trust</b>`)
            : (mood === 'sniffing' ? `🍯 Mmm! It zips over and slurps the honey. <b>+${gain} trust</b>` : `🍯 It takes a tiny sip of honey. <b>+${gain} trust</b>`);
        playSound('coin');
    } else if (action === 'sit') {
        const gain = mood === 'nervous' ? 8 : 12;
        e.trust += gain; e.nerve -= 18;
        e.msg = `🤫 You sit very still. It relaxes a little. <b>+${gain} trust</b>`;
        playSound('build');
    } else if (action === 'hum') {
        const chance = Math.min(0.95, (mood === 'curious' ? 0.8 : mood === 'sniffing' ? 0.55 : 0.25) * d.D.humChance);
        if (Math.random() < chance) {
            e.trust += 25; e.nerve -= 5;
            e.msg = `🎵 ${d.D.species === 'Fairy' ? 'It twirls along to your tune' : 'Its ears swivel toward your tune'}. It loves it! <b>+25 trust</b>`;
            playSound('unlock');
        } else {
            e.nerve += 30;
            e.msg = '🎵 Eek! It does NOT like that tune. <b>+30 nerve</b>';
            playSound('error'); anim = 'shake';
        }
    } else if (action === 'reach') {
        let chance = e.trust / 100 + (mood === 'curious' ? 0.15 : mood === 'nervous' ? -0.25 : 0);
        if (Math.random() < chance) { befriended(); return; }
        e.nerve += 35; e.trust -= 10;
        e.msg = `🤲 Too soon! It ${d.D.species === 'Fairy' ? 'zips behind a mushroom' : 'hops back into the burrow'}. <b>+35 nerve</b>`;
        playSound('error'); anim = 'shake';
    }
    if (action !== 'sit') e.nerve += 6;          // it gets antsy the longer this takes
    e.trust = clamp(e.trust, 0, 100);
    e.nerve = clamp(e.nerve, 0, 100);
    if (e.trust >= 100) { befriended(); return; }
    if (e.nerve >= 100) { bolt(); return; }
    e.mood = pickMood();
    renderEncounter(anim || '');
}

function leaveEncounter() {
    exp.phase = 'explore';
    renderExplore();
    setHint('↩️ You back away quietly. Tap the burrow to try again.');
}

// Nerve full: it runs to another burrow (or is gone for the day)
function bolt() {
    const d = exp;
    d.bolts++;
    const trust = d.enc.trust;
    d.enc = null;
    d.phase = 'explore';
    d.cells[d.pos.y][d.pos.x].checked = true;
    playSound('error');
    if (d.bolts > EXPEDITION.maxBolts) {
        d.home = null;
        d.cells.forEach(row => row.forEach(c => { c.track = null; }));
        renderExplore();
        setHint(`💨 Zoom! It vanished into the ${d.D.theme === 'woods' ? 'trees' : 'dunes'} for good today. Grab any treasure and head home.`);
        return;
    }
    const others = d.burrows.filter(b => !(b.x === d.pos.x && b.y === d.pos.y));
    d.home = others[rnd(others.length)];
    d.cells[d.home.y][d.home.x].checked = false;
    layTrail(d, d.pos);
    d.trustCarry = Math.floor(trust / 2);
    renderExplore();
    setHint(`💨 Zoom! It ${d.D.theme === 'woods' ? 'flew to another mushroom ring. Follow the bright lights' : 'bolted to another burrow. Follow the fresh tracks'}!`);
}

function befriended() {
    const d = exp;
    d.phase = 'naming';
    d.golden = Math.random() < EXPEDITION.goldenChance;
    const name = d.D.names[rnd(d.D.names.length)];
    playSound('unlock');
    $('exp-body').innerHTML = `
        <div class="exp-card" style="text-align:center">
            <h2>💛 It trusts you!</h2>
            <div class="result-hero ${d.golden ? 'golden' : ''}">${art(d.D.art)}</div>
            <div style="font-size:14px;color:var(--muted)">${d.golden
                ? `✨ Wow, a rare <b>${variantName(d.D.species, true)}</b>! Guests will love it (+50% appeal).`
                : `A wild <b>${variantName(d.D.species, false)}</b>. Guests love creatures from the wild (+25% appeal).`}</div>
            <h3>Give it a name</h3>
            <input id="catch-name" class="name-input" maxlength="14" value="${name}" autocomplete="off">
            <button class="big-btn" onclick="nameCatch()">🧺 Into the carrier</button>
        </div>`;
}

function nameCatch() {
    const d = exp;
    const raw = ($('catch-name').value || '').trim().replace(/[<>&"]/g, '');
    d.caught = { species: d.D.species, nickname: raw || d.D.names[0], golden: !!d.golden };
    d.enc = null;
    d.cells[d.pos.y][d.pos.x].checked = true;
    d.cells.forEach(row => row.forEach(c => { c.track = null; }));
    d.phase = 'explore';
    renderExplore();
    setHint(`🧺 ${d.caught.nickname} is snug in your carrier. Head home whenever you're ready!`);
}

/* ----- Coming home ----- */
function headHome() {
    if (!exp || exp.walking) return;
    finishTrip('home');
}

function finishTrip(how) {
    clearInterval(expWalkTimer);
    const d = exp;
    let { glass, fossil } = d.found;
    if (how === 'rescue') { glass = Math.floor(glass / 2); fossil = Math.floor(fossil / 2); }
    const coins = glass * EXPEDITION.glassValue + fossil * EXPEDITION.fossilValue;
    if (coins) earnMoney(coins);

    const rankBefore = explorerRank();
    const xp = EXPEDITION.xpTrip + (d.caught ? EXPEDITION.xpCatch : 0) + (glass + fossil) * EXPEDITION.xpTreasure;
    state.explorer.xp += xp;
    state.explorer.trips++;
    state.explorer.tripCost = 0;
    const rankUp = explorerRank() > rankBefore;
    // Lures you didn't use come home in the bait bag
    const lureCrop = d.D.lure.pantry;
    const leftover = lureCrop ? d.carrots : 0;
    if (leftover > 0) addToBag(lureCrop, leftover);

    let firstCatch = false, newSpecies = false, shopUnlocked = false;
    if (d.caught) {
        firstCatch = state.caughtSpecies.size === 0;
        newSpecies = !state.caughtSpecies.has(d.caught.species);
        state.carrier.push(d.caught);
        state.caughtSpecies.add(d.caught.species);
        state.catchCount[d.caught.species] = catchesOf(d.caught.species) + 1;
        shopUnlocked = !state.unlockedCreatures.has(d.caught.species);
        checkCreatureUnlocks();
        shopUnlocked = shopUnlocked && state.unlockedCreatures.has(d.caught.species);
        updateCreatureButtons();      // shows the new 🏕️ 2/3 progress
    }
    d.phase = 'result';
    saveGame(false);

    const rows = [];
    if (d.caught) rows.push(`<div class="result-row"><span class="pic">${art(d.D.art)}</span><div><b>${d.caught.nickname} the ${variantName(d.caught.species, d.caught.golden)}</b>Waiting in the carrier</div><span class="val">🧺</span></div>`);
    if (glass) rows.push(`<div class="result-row"><span class="pic">${art('glass')}</span><div><b>${d.D.theme === 'woods' ? 'Glowing crystal' : 'Desert glass'} × ${glass}</b>Sold at the gift shop</div><span class="val">+$${glass * EXPEDITION.glassValue}</span></div>`);
    if (fossil) rows.push(`<div class="result-row"><span class="pic">${art('fossil')}</span><div><b>Fossil × ${fossil}</b>Sold to the museum</div><span class="val">+$${fossil * EXPEDITION.fossilValue}</span></div>`);
    if (leftover > 0) rows.push(`<div class="result-row"><span class="pic">${art(d.D.lure.art)}</span><div><b>${d.D.lure.name} × ${leftover}</b>Back in your 🎒 bait bag</div><span class="val">🎒</span></div>`);
    rows.push(`<div class="result-row"><span class="pic">🎖️</span><div><b>Explorer XP</b>${rankUp ? `Rank up! You're now rank ${explorerRank()}.` : `Rank ${explorerRank()}`}</div><span class="val">+${xp}</span></div>`);

    const title = how === 'rescue' ? '🐫 Rescued!' : d.caught ? '🎉 Back with a new friend!' : '🏕️ Back at the park';
    const intro = how === 'rescue'
        ? 'You ran out of water. A friendly camel caravan carried you home, but half your treasure fell out on the way.'
        : d.caught ? 'What a trip! Build it a cozy pen (6+ squares) and guests will come running.'
        : `No ${d.D.species.toLowerCase()} this time, but the ${d.D.theme === 'woods' ? 'woods' : 'dunes'} will still be there tomorrow.`;
    let unlockNote = '';
    if (d.caught) {
        const def = CREATURES.find(c => c.name === d.caught.species);
        const need = (def.unlock && def.unlock.count) || 1;
        const have = catchesOf(d.caught.species);
        const parts = [];
        if (firstCatch) parts.push('🔓 Your first catch! <b>Gnomes</b> can now be bought in the shop.');
        if (shopUnlocked) parts.push(`🔓 That's ${need} ${d.caught.species}s caught! You can now buy them in the shop too (wild ones are still free, and guests like them more).`);
        else if (have < need) parts.push(`🏕️ ${d.caught.species}s caught: <b>${have}/${need}</b>. Catch ${need - have} more to buy them in the shop.`);
        if (parts.length) unlockNote = `<div class="exp-warn">${parts.join('<br>')}</div>`;
    }
    const rankNote = rankUp && Object.values(DESTINATIONS).some(dd => dd.rank === explorerRank())
        ? `<div class="exp-warn">🗺️ Rank ${explorerRank()}! A new place to explore has opened: <b>${Object.values(DESTINATIONS).find(dd => dd.rank === explorerRank()).name}</b>.</div>` : '';
    const nextBtn = d.caught
        ? `<button class="big-btn" onclick="closeExpedition(); startPlacingCatch()">🏡 Place ${d.caught.nickname} in a pen</button>`
        : '<button class="big-btn" onclick="closeExpedition()">Back to the park</button>';
    $('exp-body').innerHTML = `
        <div class="exp-card">
            <h2>${title}</h2>
            <div style="font-size:14px;color:var(--muted)">${intro}</div>
            ${rows.join('')}
            ${unlockNote}
            ${rankNote}
            ${nextBtn}
        </div>`;
    playSound(how === 'rescue' ? 'error' : 'unlock');
}

/* ----- Placing a caught creature in the park ----- */
function updateCatchPill() {
    const pill = $('catch-pill');
    if (!pill) return;
    if (transfer && !expeditionOpen) {
        const who = transferCreature();
        const name = who ? (who.nickname || 'the ' + who.name) : 'it';
        const pic = who ? art(speciesArt(who.name)) : '🚚';
        pill.classList.add('show');
        pill.classList.toggle('placing', transfer.step === 'pick');
        pill.innerHTML = transfer.step === 'pick' ? `${pic} Tap a new pen for ${name} · <u>Cancel</u>`
            : transfer.step === 'fetch' ? `${pic} Fetching ${name}… · <u>Cancel</u>`
            : `${pic} Carrying ${name}… · <u>Cancel</u>`;
        return;
    }
    const next = state.carrier[0];
    if (!next || expeditionOpen) { pill.classList.remove('show', 'placing'); placingCatch = false; return; }
    pill.classList.add('show');
    pill.classList.toggle('placing', placingCatch);
    pill.innerHTML = placingCatch
        ? `${art(speciesArt(next.species))} Tap a square inside a pen for ${next.nickname} · <u>Cancel</u>`
        : `${art(speciesArt(next.species))} Place ${next.nickname}${state.carrier.length > 1 ? ` (+${state.carrier.length - 1})` : ''}`;
}

function startPlacingCatch() {
    if (!state.carrier.length) return;
    placingCatch = true;
    updateCatchPill();
    logMessage(`🐇 Tap a square inside a fenced pen to let ${state.carrier[0].nickname} out.`);
}

function tapCatchPill() {
    if (transfer) { cancelTransfer(); return; }
    if (placingCatch) { placingCatch = false; updateCatchPill(); return; }
    startPlacingCatch();
}

function placeCaught(x, y) {
    const tile = state.grid[y][x];
    const wild = state.carrier[0];
    const def = CREATURES.find(c => c.name === wild.species);
    if (['fence', 'pengate', 'tent', 'restroom', 'entrance', 'broken', 'incubator', 'cottage'].includes(tile.type)) {
        spawnFloatingText(x, y, 'Blocked!', '#ef4444');
        playSound('error');
        return;
    }
    const creature = {
        id: nextEntityId++, name: def.name, emoji: def.emoji, upkeep: def.upkeep,
        x, y, facing: 'left', hunger: 15, thirst: 0, hatchIn: 0, stress: 0,
        isEnclosed: false, enclosureTiles: [],
        wild: !wild.bred, bred: !!wild.bred, nickname: wild.nickname, golden: !!wild.golden,
        sex: wild.sex === 'F' || wild.sex === 'M' ? wild.sex : randomSex()
    };
    creature.appeal = wildAppeal(def, creature);
    state.carrier.shift();
    placingCatch = false;
    state.creatures.push(creature);
    createCreatureDOM(creature);
    evaluateCreatureEnclosure(creature);
    updateHabitats();
    spawnFloatingText(x, y, `🏡 ${creature.nickname}!`, '#f59e0b');
    playSound('creature');
    if (!creature.isEnclosed) logMessage(`❗ ${creature.nickname} isn't fenced in! Surround it with Fences.`);
    else if (creature.comfort !== 'ok') logMessage(comfortAdvice(creature));
    else logMessage(`🏡 ${creature.nickname} hops around its new home.${state.parkOpen ? '' : ' Make sure guests can see it from a path, and your park will open!'}`);
    updateCatchPill();
    updateGoalPill();
    updateUI();
    saveGame(false);
}

/* ----- Grand opening: guests only come once there's a creature to see ----- */
function creatureOnShow() {
    const seen = computeVisibleTiles(GUEST_RULES.viewRange);
    return state.creatures.some(c => c.isEnclosed && !(c.hatchIn > 0) && c.enclosureTiles.some(p => seen.has(`${p.x},${p.y}`)));
}

function checkGrandOpening() {
    if (state.parkOpen || !creatureOnShow()) return false;
    state.parkOpen = true;
    renderTile(ENTRANCE_POS.x, ENTRANCE_POS.y);
    playSound('unlock');
    logMessage('🎉 Grand opening! Guests can see a creature from the path, so the gates are open.');
    updateGoalPill();
    return true;
}

function goalPillTap() {
    if (!state.parkOpen) {
        if (state.creatures.length || state.carrier.length) toggleHelpModal(true);
        else openExpedition();
        return;
    }
    toggleParkModal(true);
}

/* ----- Dev tools for expeditions ----- */
function devToggleFreeTrips() {
    devFreeTrips = !devFreeTrips;
    $('dev-free-trips').classList.toggle('on', devFreeTrips);
    devDone(devFreeTrips ? '🏕️ Expedition supplies are free' : '🏕️ Supplies cost money again');
}
function devOpenTent() {
    toggleDevMenu(false);
    if (menuOpen) closeMainMenu();
    openExpedition();
}
function devRankUp() {
    state.explorer.xp += EXPEDITION.xpPerRank;
    devDone(`🎖️ Explorer rank ${explorerRank()}`);
}
function devGiveJackalope() {
    state.carrier.push({ species: 'Jackalope', nickname: JACKALOPE_NAMES[rnd(JACKALOPE_NAMES.length)], golden: Math.random() < EXPEDITION.goldenChance });
    state.caughtSpecies.add('Jackalope');
    state.catchCount.Jackalope = catchesOf('Jackalope') + 1;
    checkCreatureUnlocks();
    updateCreatureButtons();
    updateCatchPill();
    devDone('🐇 A jackalope is in your carrier');
}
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
function devGoToBurrow() {
    if (!exp || !exp.home || exp.walking) return;
    exp.pos = { ...exp.home };
    revealAround();
    refreshExplore();
    startEncounter();
}
function devFullTrust() {
    if (!exp || !exp.enc) return;
    exp.enc.trust = 100;
    befriended();
}
