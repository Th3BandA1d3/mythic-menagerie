/* =========================================================================
   MYTHIC MENAGERIE: THE HOMESTEAD
   The Keeper's Cottage farm. It will grow into the walkable Homestead.

   Loaded by index.html in this order: data, core, draw, park, expeditions,
   homestead, ui. All of them share their names with each other, so any
   file's functions can call any other's once the page has loaded.
   ========================================================================= */

/* =========================================================================
   KEEPER'S COTTAGE 🏡 (the farm)
   A cottage by the gate opens the farm screen. Its garden beds grow crops:
     plant a seed -> water it once -> it grows (sprout, leaves, ripe) -> harvest
   Harvested crops go in the pantry:
     🫐 Moonberries refill fruit troughs for free
     🍈 Meatmelons refill meat troughs for free
     🥕 Carrots go on desert expeditions as lures, for free
   Extras can be sold. Pip the farmhand can be hired to water and harvest.
   The farm keeps growing while you're on its screen (only the tent pauses).
   ========================================================================= */
const COTTAGE_SPOTS = [{ x: 0, y: 10 }, { x: 0, y: 11 }, { x: 1, y: 10 }, { x: 0, y: 3 }, { x: 0, y: 4 }, { x: 1, y: 4 }, { x: 0, y: 12 }];
let farmOpen = false;
let pipTimer = 0;

function newFarm() {
    return {
        beds: Array.from({ length: FARM.startBeds }, () => ({ crop: null, watered: false, grown: 0 })),
        pantry: { carrot: 0, berry: 0, melon: 0 },
        seed: 'carrot',
        pip: false,
        harvested: 0
    };
}

function ensureCottage() {
    let has = false;
    forEachTile(t => { if (t.type === 'cottage') has = true; });
    if (has) return;
    let spot = COTTAGE_SPOTS.find(p => state.grid[p.y][p.x].type === 'grass');
    if (!spot) {
        outer: for (let x = 0; x < GRID_SIZE.w; x++) for (let y = GRID_SIZE.h - 1; y >= 0; y--) {
            if (state.grid[y][x].type === 'grass') { spot = { x, y }; break outer; }
        }
    }
    if (spot) state.grid[spot.y][spot.x].type = 'cottage';
}

// How many lures for this trip the farm pantry can pay for. Only lures with a
// pantry crop count, so carrots never pay for honey drops on a Woods trip.
function pantryLures(destKey) {
    const crop = destOf(destKey).lure.pantry;
    return (state.farm && crop) ? (state.farm.pantry[crop] || 0) : 0;
}
function cropUnlocked(key) { return !CROPS[key].needsLand || state.mapExpanded; }
function bedRipe(b) { return b.crop && b.grown >= CROPS[b.crop].grow; }
function farmHasRipe() { return !!(state.farm && state.farm.beds.some(bedRipe)); }

// How a bed looks: 0 empty, 1 seeds, 2 sprout, 3 leafy, 4 ripe
function bedStage(b) {
    if (!b.crop) return 0;
    const k = b.grown / CROPS[b.crop].grow;
    return k >= 1 ? 4 : k >= 0.5 ? 3 : k > 0 ? 2 : 1;
}

// Once per game second
let cottageRipe = false;
function tickFarm() {
    const f = state.farm;
    if (!f) return;
    let changed = false;
    f.beds.forEach(b => {
        if (b.crop && b.watered && b.grown < CROPS[b.crop].grow) {
            const before = bedStage(b);
            b.grown++;
            if (bedStage(b) !== before) changed = true;
        }
    });
    if (f.pip && ++pipTimer >= FARM.pipEvery) { pipTimer = 0; if (pipWork()) changed = true; }
    // The cottage shows a 🧺 when something's ready to pick
    const ripe = farmHasRipe();
    if (ripe !== cottageRipe) {
        cottageRipe = ripe;
        forEachTileXY((t, x, y) => { if (t.type === 'cottage') renderTile(x, y); });
        if (ripe && !farmOpen) logMessage('🧺 Crops are ripe at the 🏡 Cottage!');
    }
    if (changed && farmOpen) renderFarm();
}

// Pip does one job: harvest (and replant), or water a dry bed
function pipWork() {
    const f = state.farm;
    const ripe = f.beds.findIndex(bedRipe);
    if (ripe !== -1) {
        const crop = f.beds[ripe].crop;
        harvestBed(ripe, true);
        if (state.money >= CROPS[crop].seed) { plantBed(ripe, crop, true); f.beds[ripe].watered = true; }
        return true;
    }
    const dry = f.beds.find(b => b.crop && !b.watered);
    if (dry) { dry.watered = true; return true; }
    return false;
}

function plantBed(i, crop, quiet) {
    const c = CROPS[crop];
    if (state.money < c.seed) { if (!quiet) { farmToast(`💸 Need $${c.seed} for ${c.name.toLowerCase()} seeds`); playSound('error'); } return false; }
    state.money -= c.seed;
    state.farm.beds[i] = { crop, watered: false, grown: 0 };
    if (!quiet) { playSound('build'); farmToast(`🌱 Planted ${c.name.toLowerCase()} (-$${c.seed}). Tap again to water!`); }
    return true;
}

function harvestBed(i, byPip) {
    const b = state.farm.beds[i];
    const c = CROPS[b.crop];
    state.farm.pantry[b.crop] += c.yield;
    state.farm.harvested += c.yield;
    state.farm.beds[i] = { crop: null, watered: false, grown: 0 };
    if (!byPip) { playSound('coin'); farmToast(`🧺 +${c.yield} ${c.icon} ${c.name} in the pantry`); }
}

function tapBed(i) {
    const f = state.farm;
    const b = f.beds[i];
    if (!b.crop) {
        if (!cropUnlocked(f.seed)) { playSound('error'); return; }
        plantBed(i, f.seed);
    } else if (!b.watered) {
        b.watered = true;
        playSound('click');
        farmToast(`💧 Watered! ${CROPS[b.crop].name} will be ready in about ${fmtTime(CROPS[b.crop].grow)}.`);
    } else if (bedRipe(b)) {
        harvestBed(i);
    } else {
        farmToast(`⏳ ${CROPS[b.crop].name}: ${fmtTime(CROPS[b.crop].grow - b.grown)} to go`);
    }
    renderFarm();
    updateUI();
}

function fmtTime(sec) {
    const m = Math.floor(sec / 60), s2 = sec % 60;
    return m ? `${m} min${s2 >= 30 ? ' 30s' : ''}` : `${s2}s`;
}

function chooseSeed(key) {
    if (!cropUnlocked(key)) { farmToast('🔒 Meatmelons grow in the new land. Reach the land goal first!'); playSound('error'); return; }
    state.farm.seed = key;
    renderFarm();
}

function buyBed() {
    const f = state.farm;
    if (f.beds.length >= FARM.maxBeds) return;
    const price = FARM.bedPrice(f.beds.length);
    if (state.money < price) { farmToast(`💸 Need $${price} for another bed`); playSound('error'); return; }
    state.money -= price;
    f.beds.push({ crop: null, watered: false, grown: 0 });
    playSound('build');
    renderFarm();
    updateUI();
}

function sellExtras(key) {
    const f = state.farm;
    const n = f.pantry[key];
    if (!n) return;
    const earned = n * CROPS[key].sell;
    f.pantry[key] = 0;
    state.money += earned;          // not guest money, so it doesn't count toward goals
    playSound('coin');
    farmToast(`💰 Sold ${n} ${CROPS[key].icon} for $${earned}`);
    renderFarm();
    updateUI();
}

function togglePip() {
    const f = state.farm;
    if (!f.pip) {
        if (state.money < FARM.pipHireCost) { farmToast(`💸 Hiring Pip costs $${FARM.pipHireCost}`); playSound('error'); return; }
        state.money -= FARM.pipHireCost;
        f.pip = true;
        playSound('unlock');
        farmToast("👋 Pip the farmhand is hired! Pip waters, harvests and replants for you.");
    } else {
        f.pip = false;
        farmToast('👋 Pip waves goodbye. You can hire Pip again any time.');
    }
    renderFarm();
    updateUI();
}

let farmToastTimer = null;
function farmToast(text) {
    const el = $('farm-toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(farmToastTimer);
    farmToastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function openFarm() {
    if (menuOpen || expeditionOpen) return;
    farmOpen = true;
    renderFarm();
    $('farm').classList.add('show');
    playSound('build');
}

function closeFarm() {
    farmOpen = false;
    $('farm').classList.remove('show');
    saveGame(false);
}

function renderFarm() {
    const f = state.farm;
    const seeds = Object.entries(CROPS).map(([k, c]) => {
        const locked = !cropUnlocked(k);
        return `<button class="seed ${f.seed === k ? 'chosen' : ''} ${locked ? 'locked' : ''}" onclick="chooseSeed('${k}')">
            <span class="pic">${art(c.art)}</span><b>${c.name}</b><small>${locked ? '🔒 New land' : `$${c.seed} · ${fmtTime(c.grow)}`}</small></button>`;
    }).join('');
    const beds = f.beds.map((b, i) => {
        const st = bedStage(b);
        const c = b.crop && CROPS[b.crop];
        let inner = '', badge = '';
        if (st === 1) inner = '<i class="seeds"></i>';
        if (st === 2) inner = `<span class="plant small">${art('sprout')}</span>`;
        if (st === 3) inner = `<span class="plant">${art('sprout')}</span>`;
        if (st === 4) inner = `<span class="plant ripe">${art(c.art)}</span>`;
        if (b.crop && !b.watered) badge = '<span class="bed-badge">💧</span>';
        else if (st === 4) badge = '<span class="bed-badge">🧺</span>';
        const pct = c ? Math.min(100, Math.round(100 * b.grown / c.grow)) : 0;
        const bar = c && b.watered && st < 4 ? `<span class="bed-bar"><i style="width:${pct}%"></i></span>` : '';
        return `<button class="bed ${b.crop && !b.watered ? 'dry' : ''} ${st === 4 ? 'ripe' : ''}" onclick="tapBed(${i})" aria-label="Garden bed ${i + 1}">${inner}${badge}${bar}</button>`;
    }).join('');
    const more = f.beds.length < FARM.maxBeds
        ? `<button class="bed buy" onclick="buyBed()">＋<small>$${FARM.bedPrice(f.beds.length)}</small></button>` : '';
    const pantry = Object.entries(CROPS).map(([k, c]) => `<div class="pantry-item">
            <span class="pic">${art(c.art)}</span><div><b>${f.pantry[k]}</b> ${c.name}<small>${c.use}</small></div>
            <button class="mini-btn" onclick="sellExtras('${k}')" ${f.pantry[k] ? '' : 'disabled'}>Sell $${c.sell} ea</button></div>`).join('');
    $('farm-body').innerHTML = `
        <div class="exp-card farm-card">
            <button class="farm-close" onclick="closeFarm()" aria-label="Back to the park">✕</button>
            <h2>🏡 Keeper's Cottage</h2>
            <div class="farm-intro">Tap an empty bed to plant, tap again to water, and pick it when it's ripe. Homegrown food refills troughs for free.</div>
            <div class="farm-label">Seeds</div>
            <div class="seed-row">${seeds}</div>
            <div class="farm-label">Garden beds</div>
            <div class="bed-grid">${beds}${more}</div>
            <div class="farm-label">🧺 Pantry</div>
            ${pantry}
            <div class="pip-card ${f.pip ? 'hired' : ''}">
                <span class="pic">${art('pip')}</span>
                <div><b>Pip the farmhand</b><small>${f.pip ? `Hired · waters, harvests and replants · $${FARM.pipWage}/day` : `Waters, harvests and replants for you · $${FARM.pipHireCost} to hire, then $${FARM.pipWage}/day`}</small></div>
                <button class="mini-btn" onclick="togglePip()">${f.pip ? 'Let go' : 'Hire'}</button>
            </div>
            <button class="big-btn" onclick="closeFarm()">Back to the park</button>
        </div>
        <div id="farm-toast"></div>`;
}

function devGrowFarm() {
    state.farm.beds.forEach(b => { if (b.crop) { b.watered = true; b.grown = CROPS[b.crop].grow; } });
    if (farmOpen) renderFarm();
    devDone('🌾 Every planted crop is ripe');
}
