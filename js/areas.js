/* =========================================================================
   PARK AREAS (v2.11.0)
   The park no longer grows all at once. The map is always full size, but
   only Greenhollow Meadow is yours at the start. Every other area takes
   two steps:
     1. Buy the deed (needs enough ⭐ stars, and an area next to it you own).
     2. Clear the brush, rocks, stumps or ash. Each square costs a little
        money, and sometimes turns up ✨ stardust.
   Then it's ordinary ground: lay paths, pens and a restroom like anywhere else.

   An area's state is saved in state.areas: missing = locked,
   'owned' = deed bought (brush still there), 'cleared' = no brush left.
   Uncleared squares have the tile type 'brush'. Brush blocks building and
   walking, and a pen that touches it isn't closed (just like the old map edge).
   ========================================================================= */

// Which area a square belongs to (the layout is drawn in AREAS, js/data.js)
function areaOf(x, y) {
    if (isLaneSquare(x, y)) return 'lane';
    if (isGateWalk(x, y)) return 'greenhollow';      // the path from the map edge to the old gate is always yours
    // The old map (before v2.28) sits inside the new ring, moved MAP_SHIFT squares
    const ox = x - MAP_SHIFT.x, oy = y - MAP_SHIFT.y;
    if (ox >= 0 && oy >= 0 && ox < OLD_FULL_MAP.w && oy < OLD_FULL_MAP.h) return oldAreaOf(ox, oy);
    return expansionOf(x, y);
}
// 🛤️ Is this square part of the Farm Lane?
function isLaneSquare(x, y) {
    return (x === LANE.x && y >= LANE.top && y <= LANE.row) || (y === LANE.row && x >= LANE.x && x <= LANE.end.x);
}
// ⛩️ Is this square on the gate walk, the short path from the entrance on the map edge to where the gate used to be?
function isGateWalk(x, y) {
    return y === OLD_ENTRANCE_POS.y && x >= 0 && x < OLD_ENTRANCE_POS.x;
}
// Areas you always own, which don't count as "new land"
const STARTING_AREAS = ['greenhollow', 'homestead', 'lane'];

// The seven original areas, in the old map's squares
function oldAreaOf(x, y) {
    if (x < SMALL_MAP.w) {
        if (y < SMALL_MAP.h) return 'greenhollow';
        if (y < BIG_MAP.h) return x < 10 ? 'sandy' : 'grove';
        return 'wildmeadow';
    }
    if (y >= BIG_MAP.h) return 'saltglass';
    const border = 10 + (tileHash(x, 99) % 3) - 1;      // the same wiggly snow/ember line as always (9, 10 or 11)
    return y <= border ? 'frostpeak' : 'cinder';
}
// The ring of expansion land around the outside (see the map drawing in js/data.js)
function expansionOf(x, y) {
    const right = MAP_SHIFT.x + OLD_FULL_MAP.w;          // 37: the first column of the right-hand ring
    const bottom = MAP_SHIFT.y + OLD_FULL_MAP.h;         // 34: the first row of the bottom ring
    if (y >= HOME_ORIGIN.y) {                                                 // the Homestead valley at the bottom
        return x < HOME_ORIGIN.x ? 'lanternfield' : x < HOME_ORIGIN.x + HOMESTEAD.w ? 'homestead' : 'orchardhill';
    }
    if (y < MAP_SHIFT.y) return x < 25 ? 'hollownorth' : 'frostridge';      // the top rows
    if (x >= right) return y <= 15 ? 'frostridge' : y <= 26 ? 'caldera' : 'saltreach';
    if (y >= bottom) return x >= 25 ? 'saltreach' : x >= 15 ? 'deepwood' : 'meadowsouth';
    return y <= 19 ? 'hollowwest' : y <= 26 ? 'sandywest' : 'meadowsouth';  // the left columns
}
// Expansions of this area (none for an expansion itself)
function expansionsOf(key) { return Object.keys(AREAS).filter(k => AREAS[k].parent === key); }

// An area's ground: the one it came with, unless you paid to change it (🎨)
function areaTerrain(key) { return (state.biomes && state.biomes[key]) || AREAS[key].terrain; }
function areaGood(key) { return state.biomes && state.biomes[key] ? BIOME_CHANGE.good[state.biomes[key]] : AREAS[key].good; }

function newAreas() { return Object.fromEntries(STARTING_AREAS.map(k => [k, 'cleared'])); }   // the start, your farm and the lane to it
function areaOwned(key) { return !!state.areas[key]; }
function areaOwnedAt(x, y) { return areaOwned(areaOf(x, y)); }
// Do you own any land past the starting meadow? (Meatmelons need it)
function ownsNewLand() { return Object.keys(state.areas).some(k => !STARTING_AREAS.includes(k)); }

// Every square of an area, as {x, y}
function areaSquares(key) {
    const out = [];
    for (let y = 0; y < GRID_SIZE.h; y++) for (let x = 0; x < GRID_SIZE.w; x++) if (areaOf(x, y) === key) out.push({ x, y });
    return out;
}
function brushLeft(key) { return areaSquares(key).filter(p => state.grid[p.y][p.x].type === 'brush').length; }
// The price of clearing one square: the area's clearing budget shared out over its squares
function clearCostPer(key) { return Math.max(5, Math.round(AREAS[key].clear / areaSquares(key).length)); }

// Can this deed be bought right now? Returns '' if yes, or the reason why not.
function deedProblem(key) {
    const a = AREAS[key];
    if (areaOwned(key)) return 'owned';
    if (a.parent && !areaOwned(a.parent)) return `Buy ${AREAS[a.parent].name} first`;
    if (!a.next.some(areaOwned)) return `Buy ${a.next.map(k => AREAS[k].name).join(' or ')} first`;
    if (state.rating < a.stars) return `Needs ⭐ ${a.stars.toFixed(1)} (now ⭐ ${state.rating.toFixed(1)})`;
    if (state.money < a.deed) return `Needs $${a.deed.toLocaleString()}`;
    return '';
}

// The next area worth working toward: the cheapest one you could buy next
function nextArea() {
    return AREA_ORDER.find(k => !areaOwned(k) && AREAS[k].next.some(areaOwned) && (!AREAS[k].parent || areaOwned(AREAS[k].parent))) || null;
}

function buyDeed(key) {
    const problem = deedProblem(key);
    if (problem) { playSound('error'); logMessage(`🔒 ${AREAS[key].name}: ${problem}.`); return; }
    const a = AREAS[key];
    state.money -= a.deed;
    state.areas[key] = 'owned';
    playSound('unlock');
    setTimeout(() => playSound('creature'), 450);
    logMessage(`📜 You bought ${a.icon} ${a.name}! Clear the brush to use it: tap a square, or Clear all.`);
    renderGrid();
    checkCreatureUnlocks();
    updateGoalPill();
    updateUI();
    openAreaCard(key);
    lookAtArea(key);
    saveGame(false);
}

// Clear one square of brush. Returns true if it was cleared.
function clearBrush(x, y, quiet = false) {
    const tile = state.grid[y][x];
    const key = areaOf(x, y);
    if (tile.type !== 'brush' || !areaOwned(key)) return false;
    const cost = clearCostPer(key);
    if (state.money < cost) {
        if (!quiet) { spawnFloatingText(x, y, 'Need $' + cost, '#ef4444'); playSound('error'); }
        return false;
    }
    state.money -= cost;
    tile.type = 'grass';
    if (Math.random() < AREA_CLEARING.stardustChance) {
        state.stardust = (state.stardust || 0) + 1;
        spawnFloatingText(x, y, '✨ Stardust!', '#a78bfa');
        if (!quiet) logMessage(`✨ You found stardust while clearing! (${state.stardust} so far)`);
    } else if (!quiet) {
        spawnFloatingText(x, y, `-$${cost}`, '#94a3b8');
    }
    if (!quiet) {
        playSound('clear');
        renderAround(x, y);
        recheckAllEnclosures();
        areaClearedCheck(key);
        renderTile(AREAS[key].sign.x, AREAS[key].sign.y);     // the signpost counts what's left
        refreshAreaCard();
        updateUI();
    }
    return true;
}

// Clear every square you can afford in one go
function clearAllBrush(key) {
    const before = state.stardust || 0;
    let n = 0;
    for (const p of areaSquares(key)) {
        if (state.grid[p.y][p.x].type === 'brush' && clearBrush(p.x, p.y, true)) n++;
    }
    if (!n) { playSound('error'); logMessage(`🧹 Not enough money to clear any of ${AREAS[key].name} ($${clearCostPer(key)} a square).`); return; }
    const found = (state.stardust || 0) - before;
    playSound('clear');
    logMessage(`🧹 Cleared ${n} squares of ${AREAS[key].name}` + (found ? `, and found ✨ ${found} stardust!` : '.'));
    renderGrid();
    recheckAllEnclosures();
    areaClearedCheck(key);
    updateUI();
    openAreaCard(key);
    saveGame(false);
}

function areaClearedCheck(key) {
    if (state.areas[key] !== 'owned' || brushLeft(key) > 0) return;
    state.areas[key] = 'cleared';
    playSound('unlock');
    logMessage(`🎉 ${AREAS[key].icon} ${AREAS[key].name} is all clear! Lay a path to it, then build pens.`);
}

// Glide the camera to the middle of an area
function lookAtArea(key) {
    const sq = areaSquares(key);
    const cx = sq.reduce((s, p) => s + p.x, 0) / sq.length, cy = sq.reduce((s, p) => s + p.y, 0) / sq.length;
    const r = viewportRect();
    glideView(r.width / 2 - (cx + 0.5) * TILE * view.scale, r.height / 2 - (cy + 0.5) * TILE * view.scale);
}

/* ----- The area card (a pop-up you get by tapping an area or the goal pill) ----- */
let areaCardKey = null;
function openAreaCard(key) {
    if (areaCardKey !== key) biomePick = null;     // a different area: forget the ground you picked
    areaCardKey = key;
    const a = AREAS[key];
    const state_ = state.areas[key];
    let body;
    if (!state_) {
        const problem = deedProblem(key);
        body = `<div class="area-need">
                <span class="${state.rating >= a.stars ? 'ok' : ''}">⭐ ${a.stars.toFixed(1)} park</span>
                <span class="${state.money >= a.deed ? 'ok' : ''}">📜 Deed $${a.deed.toLocaleString()}</span>
                <span>🧹 Clearing about $${a.clear.toLocaleString()}</span></div>
            <button class="big-btn" ${problem ? 'disabled' : ''} onclick="buyDeed('${key}')">${problem || `Buy the deed ($${a.deed.toLocaleString()})`}</button>`;
    } else if (state_ === 'owned') {
        const left = brushLeft(key), per = clearCostPer(key);
        body = `<p>${left} squares still covered in ${a.cover}. Tap a square to clear it ($${per} each),
                or drag across it with 🧹 Clear.</p>
            <button class="big-btn" onclick="clearAllBrush('${key}')">🧹 Clear all ($${(left * per).toLocaleString()})</button>`;
    } else {
        body = `<p>All clear! Connect a path, add a restroom, and build pens for ${areaGood(key)}.</p>`;
    }
    $('area-card').innerHTML = `
        ${cardX('closeAreaCard()')}
        <div class="area-hero t-${areaTerrain(key)}">${a.icon}</div>
        <h2>${a.name}</h2>
        ${a.parent ? `<div class="area-parent">An expansion of <a onclick="openAreaCard('${a.parent}')">${AREAS[a.parent].icon} ${AREAS[a.parent].name}</a></div>` : ''}
        <div class="area-good">${GROUND_NAMES[areaTerrain(key)] || ''} ground · Good for ${areaGood(key)}</div>
        ${body}
        ${biomeSection(key)}
        ${expansionList(key)}
        ${state.stardust ? `<div class="area-dust">✨ Stardust found: ${state.stardust}</div>` : ''}
`;
    $('land-modal').classList.add('show');
}
// The list of an area's expansions at the bottom of its card (once you own the area)
function expansionList(key) {
    const keys = expansionsOf(key);
    if (!keys.length || !areaOwned(key)) return '';
    const rows = keys.map(k => {
        const e = AREAS[k], st = state.areas[k];
        const what = st === 'cleared' ? '✅ Yours' : st === 'owned' ? `🧹 ${brushLeft(k)} to clear` : `⭐ ${e.stars.toFixed(1)} · $${e.deed.toLocaleString()}`;
        return `<button class="area-exp ${st ? 'mine' : ''}" onclick="openAreaCard('${k}'); lookAtArea('${k}')">
                <span class="e">${e.icon}</span><span><b>${e.name}</b>${what}</span></button>`;
    }).join('');
    return `<div class="area-exps"><div class="area-exps-title">📐 Expansions</div>${rows}</div>`;
}
function closeAreaCard() { $('land-modal').classList.remove('show'); areaCardKey = null; biomePick = null; }
function refreshAreaCard() { if (areaCardKey && $('land-modal').classList.contains('show')) openAreaCard(areaCardKey); }

// Turn an old save's map into the new layout. Squares the park doesn't own become brush.
function coverUnownedLand() {
    for (let y = 0; y < GRID_SIZE.h; y++) for (let x = 0; x < GRID_SIZE.w; x++) {
        const t = state.grid[y][x];
        if (!areaOwnedAt(x, y) && t.type !== 'brush') { t.type = 'brush'; t.foodLevel = 0; }
    }
}

// The signpost drawn on a locked or uncleared area
function areaSign(x, y) {
    const key = areaOf(x, y);
    const a = AREAS[key];
    if (a.sign.x !== x || a.sign.y !== y || state.areas[key] === 'cleared') return '';
    const what = areaOwned(key) ? `🧹 ${brushLeft(key)} to clear` : `⭐ ${a.stars.toFixed(1)} · $${(a.deed / 1000)}k`;
    return `<span class="area-sign"><b>${a.icon} ${a.name}</b>${what}</span>`;
}

/* =========================================================================
   🎨 CHANGE AN AREA'S GROUND (v2.28.0)
   Any area you own can be turned into a different ground (biome) for a fee:
   meadow, sand, forest, snow, embers or shore. Every square in the area
   changes, even squares under paths and pens. Creatures in pens there may
   then be on the wrong ground, so the card warns you before you pay.
   ========================================================================= */
let biomePick = null;      // the ground picked on the area card, waiting for "Change" to be tapped

function biomeCost(key) { return Math.max(BIOME_CHANGE.min, areaSquares(key).length * BIOME_CHANGE.perSquare); }

// Creatures in pens inside this area that would be on the wrong ground after the change
function biomeUnhappy(key, ground) {
    return state.creatures.filter(c => {
        const def = CREATURES.find(d => d.name === c.name);
        if (!def || def.habitat === 'any' || def.habitat === 'water' || def.habitat === ground) return false;
        return c.isEnclosed && c.enclosureTiles.some(p => areaOf(p.x, p.y) === key);
    });
}

// The 🎨 part of the area card
function biomeSection(key) {
    if (!areaOwned(key)) return '';
    const now = areaTerrain(key);
    const buttons = BIOME_CHANGE.grounds.filter(g => g !== now).map(g =>
        `<button class="biome-btn t-${g} ${biomePick === g ? 'picked' : ''}" onclick="pickBiome('${key}', '${g}')">${GROUND_NAMES[g]}</button>`).join('');
    let confirm = '';
    if (biomePick && biomePick !== now) {
        const cost = biomeCost(key);
        const sad = biomeUnhappy(key, biomePick);
        const names = [...new Set(sad.map(c => c.name))];
        confirm = `${sad.length ? `<p class="biome-warn">⚠️ ${sad.length} creature${sad.length > 1 ? 's' : ''} (${names.join(', ')}) would be on the wrong ground and get unhappy.</p>` : ''}
            <button class="big-btn" ${state.money < cost ? 'disabled' : ''} onclick="changeBiome('${key}', '${biomePick}')">
                ${state.money < cost ? `Needs $${cost.toLocaleString()}` : `🎨 Change to ${GROUND_NAMES[biomePick]} ($${cost.toLocaleString()})`}</button>`;
    }
    return `<div class="area-biome"><div class="area-exps-title">🎨 Change the ground</div>
        <div class="biome-row">${buttons}</div>${confirm}</div>`;
}

function pickBiome(key, ground) {
    biomePick = biomePick === ground ? null : ground;     // tap again to un-pick
    openAreaCard(key);
}

function changeBiome(key, ground) {
    const cost = biomeCost(key);
    if (!areaOwned(key) || !BIOME_CHANGE.grounds.includes(ground) || ground === areaTerrain(key)) return;
    if (state.money < cost) { playSound('error'); return; }
    state.money -= cost;
    // Back to how it started? Then forget the change; otherwise remember the new ground
    const changed = { ...state.biomes };
    if (ground === AREAS[key].terrain) state.biomes = Object.fromEntries(Object.entries(changed).filter(([k]) => k !== key));
    else state.biomes = { ...changed, [key]: ground };
    areaSquares(key).forEach(p => { state.grid[p.y][p.x].terrain = ground; });
    biomePick = null;
    playSound('unlock');
    logMessage(`🎨 ${AREAS[key].icon} ${AREAS[key].name} is now ${GROUND_NAMES[ground]} ground (-$${cost.toLocaleString()}).`);
    renderGrid();
    recheckAllEnclosures();
    updateUI();
    openAreaCard(key);
    saveGame(false);
}

/* ----- Dev tool: own and clear every area ----- */
function devOpenAllLand() {
    AREA_ORDER.forEach(k => { state.areas[k] = 'cleared'; });
    for (let y = 0; y < GRID_SIZE.h; y++) for (let x = 0; x < GRID_SIZE.w; x++) {
        if (state.grid[y][x].type === 'brush' && !isHomeSquare(x, y)) state.grid[y][x].type = 'grass';
    }
    renderGrid();
    recheckAllEnclosures();
    checkCreatureUnlocks();
    updateGoalPill();
    devDone('Every area owned and cleared');
}
