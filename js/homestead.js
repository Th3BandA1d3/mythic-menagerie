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
     🌸 Starflowers aren't picked: they bloom, and the beehive turns
        blooming beds into 🍯 honey drops for Mossglen Woods trips
     🫘 Soybeans go in the cooking pot and come out as 🍢 Savory Bites,
        which fill meat troughs (and will be bait for Imps and Yetis)
   Extras can be sold. Pip the farmhand can be hired to water and harvest.
   The farm keeps growing while you're on its screen (only the tent pauses).
   ========================================================================= */
const COTTAGE_SPOTS = [{ x: 0, y: 10 }, { x: 0, y: 11 }, { x: 1, y: 10 }, { x: 0, y: 3 }, { x: 0, y: 4 }, { x: 1, y: 4 }, { x: 0, y: 12 }];
let farmOpen = false;
let pipTimer = 0;

function newFarm() {
    return {
        beds: Array.from({ length: FARM.startBeds }, () => ({ crop: null, watered: false, grown: 0 })),
        pantry: { carrot: 0, berry: 0, melon: 0, honey: 0, soy: 0, savoryBites: 0, oats: 0, frostroot: 0 },
        seed: 'carrot',
        pip: false,
        harvested: 0,
        hive: false,          // bought the beehive yet?
        hiveProgress: 0,      // part-made honey: 1.0 = one more drop
        xp: 0,                // farm XP (see farmRank)
        quality: { fine: {}, prize: {} },   // how many of each pantry crop are Fine or Prize
        pot: false,           // bought the cooking pot yet?
        cooking: 0            // game seconds left on what's in the pot (0 = empty)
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

// How many lures for this trip you already own: what's in the bait bag, then
// the pantry. Only the trip's own lure counts, so carrots never pay for honey.
function bagLures(destKey) {
    const crop = destOf(destKey).lure.pantry;
    return crop ? (state.baitBag[crop] || 0) : 0;
}
function pantryLures(destKey) {
    const crop = destOf(destKey).lure.pantry;
    return (state.farm && crop) ? (state.farm.pantry[crop] || 0) : 0;
}
function ownedLures(destKey) { return bagLures(destKey) + pantryLures(destKey); }

/* ----- BAIT BAG 🎒 -----
   state.baitBag holds lures the Keeper carries: { carrot: 3, honey: 2 }.
   Fill it from the pantry on the farm screen. Trips take lures from the bag
   first, then the pantry, then buy the rest, and unused lures come home in
   the bag. Later the Wildlands will let you place bait from this bag. */
function bagCount() { return BAIT_BAG.kinds.reduce((n, k) => n + (state.baitBag[k] || 0), 0); }

// Put lures in the bag, up to BAIT_BAG.size. Overflow goes to the pantry.
function addToBag(kind, n) {
    const fits = Math.max(0, Math.min(n, BAIT_BAG.size - bagCount()));
    state.baitBag[kind] = (state.baitBag[kind] || 0) + fits;
    if (n > fits && state.farm) state.farm.pantry[kind] = (state.farm.pantry[kind] || 0) + (n - fits);
    return fits;
}

// Fill the bag from the pantry, taking turns between kinds so it stays mixed
function fillBag() {
    const p = state.farm.pantry;
    let moved = 0, again = true;
    while (again && bagCount() < BAIT_BAG.size) {
        again = false;
        for (const k of BAIT_BAG.kinds) {
            if (bagCount() >= BAIT_BAG.size) break;
            if ((p[k] || 0) > 0) { p[k]--; state.baitBag[k]++; moved++; again = true; }
        }
    }
    if (moved) { playSound('click'); farmToast(`🎒 Packed ${moved} lure${moved === 1 ? '' : 's'} into the bait bag`); }
    else { playSound('error'); farmToast(bagCount() >= BAIT_BAG.size ? '🎒 The bait bag is full' : '🎒 Grow 🥕 carrots or 🍯 honey to fill the bag'); }
    renderFarm();
}

function emptyBag() {
    BAIT_BAG.kinds.forEach(k => { state.farm.pantry[k] += state.baitBag[k] || 0; state.baitBag[k] = 0; });
    playSound('click');
    farmToast('🎒 Unpacked the bait bag into the pantry');
    renderFarm();
}

function bagSummary() {
    const parts = BAIT_BAG.kinds.filter(k => state.baitBag[k]).map(k => `${CROPS[k].icon} ${state.baitBag[k]}`);
    return parts.length ? parts.join(' · ') : 'empty';
}

function bagCard() {
    const full = bagCount();
    return `<div class="pip-card ${full ? 'hired' : ''}">
        <span class="pic" style="font-size:28px;text-align:center">🎒</span>
        <div><b>Bait bag · ${full}/${BAIT_BAG.size}</b><small>${bagSummary()} · goes on every trip; unused lures come back</small></div>
        <span style="display:flex;gap:4px"><button class="mini-btn" onclick="fillBag()">Fill</button>${full ? '<button class="mini-btn" onclick="emptyBag()">Empty</button>' : ''}</span></div>`;
}
/* Seeds come home with you from the Wildlands: each crop's explorerRank says
   which Explorer rank brings its seeds (no explorerRank = you start with it). */
function seedsAtRank(rank) {
    return Object.entries(CROPS).filter(([, c]) => !c.fromHive && !c.cooked && (c.explorerRank || 1) === rank).map(([k]) => k);
}
function seedNames(keys) { return keys.map(k => `${CROPS[k].icon} ${CROPS[k].name}`).join(', '); }

/* ----- Seasons ----- */
function seasonOf(day = state.day) { return SEASONS[Math.floor((day - 1) / SEASON_DAYS) % SEASONS.length]; }
function seasonDay(day = state.day) { return ((day - 1) % SEASON_DAYS) + 1; }
function seasonNames(keys) { return keys.map(k => SEASONS.find(s => s.key === k).name).join(' & '); }
function inSeason(key) { const c = CROPS[key]; return !c.seasons || c.seasons.includes(seasonOf().key); }
// How much a watered crop grows each game second (1 = normal)
function growRate(crop) {
    const s = seasonOf();
    return CROPS[crop].coldHardy && s.grow < 1 ? 1 : s.grow;
}
// Called at dawn: announce a new season
function checkSeasonChange() {
    if (seasonDay() !== 1 || state.day === 1) return;
    const s = seasonOf();
    const seeds = Object.entries(CROPS).filter(([, c]) => c.seasons && c.seasons[0] === s.key).map(([k]) => k);
    logMessage(`${s.icon} ${s.name} has come! ${s.note}${seeds.length ? ` New seasonal seeds: ${seedNames(seeds)}.` : ''}`);
    playSound('unlock');
}
function seasonLine() {
    const s = seasonOf();
    return `<div class="season-line">${s.icon} <b>${s.name}</b>, day ${seasonDay()} of ${SEASON_DAYS} · ${s.note}</div>`;
}

function cropUnlocked(key) {
    const c = CROPS[key];
    if (!inSeason(key)) return false;
    if (c.fromHive || c.cooked) return false;                  // honey and cooked food aren't planted
    if (c.needsLand && !ownsNewLand()) return false;
    if (c.explorerRank && explorerRank() < c.explorerRank) return false;
    return true;
}
// Why a seed is locked, in a few words (for the seed button)
function cropLockReason(key) {
    const c = CROPS[key];
    if (c.needsLand && !ownsNewLand()) return 'New land';
    if (c.explorerRank && explorerRank() < c.explorerRank) return `Explorer rank ${c.explorerRank}`;
    if (!inSeason(key)) return seasonNames(c.seasons);
    return '';
}
// Ripe = ready to pick. Flowers are never picked: they bloom instead.
function bedRipe(b) { return b.crop && !CROPS[b.crop].bloom && b.grown >= CROPS[b.crop].grow; }
function bedBlooming(b) { return b.crop && CROPS[b.crop].bloom && b.grown >= CROPS[b.crop].grow; }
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
    f.beds.forEach((b, i) => {
        if (!b.crop || !b.watered) return;
        const c = CROPS[b.crop];
        const end = c.grow + (c.bloom || 0);     // flowers keep going while they bloom
        if (b.grown < end) {
            const before = bedStage(b);
            b.grown = Math.min(end, b.grown + (b.grown < c.grow ? growRate(b.crop) : 1));   // seasons change growing, not blooming
            if (bedStage(b) !== before) changed = true;
        }
        if (c.bloom && b.grown >= end) {         // the bloom is over: the flower wilts
            f.beds[i] = { crop: null, watered: false, grown: 0 };
            if (f.pip && state.money >= c.seed) { plantBed(i, b.crop, true); f.beds[i].watered = true; }
            changed = true;
        }
    });
    if (tickHive()) changed = true;
    if (tickPot()) changed = true;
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
    if (ripe !== -1) pipSpot = ripe;
    else { const d = f.beds.findIndex(b => b.crop && !b.watered); if (d !== -1) pipSpot = d; }
    if (ripe !== -1) {
        const crop = f.beds[ripe].crop;
        harvestBed(ripe, true);
        if (state.money >= CROPS[crop].seed) { plantBed(ripe, crop, true); f.beds[ripe].watered = true; }
        return true;
    }
    const dry = f.beds.find(b => b.crop && !b.watered);
    if (dry) { dry.watered = true; return true; }
    if (f.pot && !f.cooking && f.pantry.soy >= POT.soyIn) { startCooking(true); return true; }   // Pip cooks too
    return false;
}

/* ----- The cooking pot -----
   Put in POT.soyIn soybeans and after POT.cookSeconds you get POT.bitesOut
   Savory Bites. They fill meat troughs (after any Meatmelons), and wild
   Imps and Yetis love them, so they'll be bait once those creatures roam. */
function buyPot() {
    const f = state.farm;
    if (f.pot) return;
    if (explorerRank() < POT.explorerRank) { farmToast(`🔒 You'll learn the recipe at Explorer rank ${POT.explorerRank}`); playSound('error'); return; }
    if (state.money < POT.price) { farmToast(`💸 A cooking pot costs $${POT.price}`); playSound('error'); return; }
    state.money -= POT.price;
    f.pot = true;
    playSound('unlock');
    farmToast(`🍲 Your cooking pot is ready! ${POT.soyIn} 🫘 soybeans make ${POT.bitesOut} 🍢 Savory Bites.`);
    renderFarm();
    updateUI();
}
function startCooking(byPip) {
    const f = state.farm;
    if (!f.pot || f.cooking) return;
    if (f.pantry.soy < POT.soyIn) { if (!byPip) { farmToast(`🫘 You need ${POT.soyIn} soybeans to cook`); playSound('error'); } return; }
    f.pantry.soy -= POT.soyIn;
    f.cooking = POT.cookSeconds;
    if (!byPip) { playSound('build'); farmToast(`🍲 Bubbling away... ready in ${fmtTime(POT.cookSeconds)}`); renderFarm(); }
}
function tickPot() {
    const f = state.farm;
    if (!f.cooking) return false;
    f.cooking--;
    if (f.cooking > 0) return f.cooking % 10 === 0;      // redraw the progress now and then
    f.pantry.savoryBites += POT.bitesOut;
    f.harvested += POT.bitesOut;
    addFarmXp(POT.bitesOut * FARM.xpCook);
    if (farmOpen) farmToast(`🍢 +${POT.bitesOut} Savory Bites in the pantry!`);
    else logMessage(`🍢 ${POT.bitesOut} Savory Bites are ready at the 🏡 Cottage`);
    return true;
}
function potCard() {
    const f = state.farm;
    let note, btn = '';
    if (f.pot) {
        if (f.cooking) {
            const pct = Math.round(100 * (1 - f.cooking / POT.cookSeconds));
            note = `🍲 Cooking... ${fmtTime(f.cooking)} left<span class="bed-bar pot-bar"><i style="width:${pct}%"></i></span>`;
        } else {
            note = `${POT.soyIn} 🫘 soybeans → ${POT.bitesOut} 🍢 Savory Bites · ${fmtTime(POT.cookSeconds)}${f.pip ? " · Pip cooks when there's soy" : ''}`;
            btn = `<button class="mini-btn" onclick="startCooking()" ${f.pantry.soy >= POT.soyIn ? '' : 'disabled'}>Cook</button>`;
        }
    } else if (explorerRank() < POT.explorerRank) {
        note = `🔒 Learn the Savory Bites recipe at Explorer rank ${POT.explorerRank}.`;
    } else {
        note = `Cook 🫘 soybeans into 🍢 Savory Bites for meat troughs · $${POT.price}`;
        btn = `<button class="mini-btn" onclick="buyPot()">Buy</button>`;
    }
    return `<div class="pip-card ${f.pot ? 'hired' : ''}">
        <span class="pic">${art('cookpot')}</span>
        <div><b>Cooking pot</b><small>${note}</small></div>${btn}</div>`;
}
function devGiveSoy() {
    state.farm.pantry.soy += 6;
    if (farmOpen) renderFarm();
    devDone('🫘 +6 soybeans in the pantry');
}


/* ----- The beehive -----
   Every game second the bees add a little to hiveProgress. Each whole 1.0
   becomes a honey drop in the pantry. Returns true if a drop was made. */
function fairiesInPark() {
    return state.creatures.filter(c => c.name === 'Fairy' && c.isEnclosed && !(c.hatchIn > 0)).length;
}
function hiveRate() {
    const f = state.farm;
    const blooms = Math.min(HIVE.maxBlooms, f.beds.filter(bedBlooming).length);
    const boost = Math.min(HIVE.maxFairyBoost, fairiesInPark() * HIVE.fairyBoost);
    return blooms * (1 + boost) / HIVE.secondsPerHoney;     // honey drops per game second
}
function tickHive() {
    const f = state.farm;
    if (!f.hive || f.pantry.honey >= HIVE.maxHoney) return false;
    f.hiveProgress += hiveRate();
    if (f.hiveProgress < 1) return false;
    f.hiveProgress -= 1;
    f.pantry.honey++;
    f.harvested++;
    addFarmXp(1);
    return true;
}
function buyHive() {
    const f = state.farm;
    if (f.hive) return;
    if (explorerRank() < HIVE.explorerRank) { farmToast(`🔒 Reach Explorer rank ${HIVE.explorerRank} to learn beekeeping`); playSound('error'); return; }
    if (state.money < HIVE.price) { farmToast(`💸 A beehive costs $${HIVE.price}`); playSound('error'); return; }
    state.money -= HIVE.price;
    f.hive = true;
    playSound('unlock');
    farmToast('🐝 Your beehive is buzzing! Plant 🌸 Starflowers so the bees can make honey.');
    renderFarm();
    updateUI();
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
    const f = state.farm;
    const b = f.beds[i];
    const c = CROPS[b.crop];
    f.pantry[b.crop] += c.yield;
    f.harvested += c.yield;
    // Each crop rolls for quality: Prize, Fine or Plain
    let fine = 0, prize = 0;
    const q = qualityChances();
    for (let n = 0; n < c.yield; n++) {
        const r = Math.random();
        if (r < q.prize) prize++;
        else if (r < q.prize + q.fine) fine++;
    }
    const Q = farmQuality();
    if (fine) Q.fine[b.crop] = (Q.fine[b.crop] || 0) + fine;
    if (prize) Q.prize[b.crop] = (Q.prize[b.crop] || 0) + prize;
    f.beds[i] = { crop: null, watered: false, grown: 0 };
    addFarmXp(c.yield + fine + prize * 3);
    const extra = [fine ? `${fine} Fine ✨` : '', prize ? `${prize} Prize 🏆` : ''].filter(Boolean).join(', ');
    if (!byPip) { playSound('coin'); farmToast(`🧺 +${c.yield} ${c.icon} ${c.name} in the pantry${extra ? ` (${extra})` : ''}`); }
}

/* ----- Farm rank and crop quality -----
   Bringing in crops earns farm XP. A higher farm rank means more Fine and
   Prize crops, which sell for 2x and 4x. The pantry still counts every crop;
   farm.quality only remembers how many of those are Fine or Prize. Plain
   ones always get used first (troughs, trips, cooking), so quality crops
   are kept for selling. */
function farmQuality() {
    const f = state.farm;
    if (!f.quality) f.quality = { fine: {}, prize: {} };
    return f.quality;
}
function farmXpFor(rank) { return FARM.xpStep * (rank - 1) * rank / 2; }   // total XP to reach this rank
function farmRank() {
    const xp = (state.farm && state.farm.xp) || 0;
    let r = 1;
    while (xp >= farmXpFor(r + 1)) r++;
    return r;
}
function qualityChances(rank = farmRank()) {
    return {
        fine: Math.min(FARM.fineMax, FARM.fineChance * (rank - 1)),
        prize: Math.min(FARM.prizeMax, FARM.prizeChance * (rank - 1))
    };
}
function addFarmXp(n) {
    const f = state.farm;
    const before = farmRank();
    f.xp = (f.xp || 0) + n;
    const after = farmRank();
    if (after > before) {
        const q = qualityChances(after);
        const text = `🌾 Farm rank ${after}! Now ${Math.round(q.fine * 100)}% Fine and ${Math.round(q.prize * 100)}% Prize crops.`;
        if (farmOpen) farmToast(text); else logMessage(text);
        playSound('unlock');
    }
}
// Quality can't be more than what's in the pantry: when plain ones run out, quality ones go next
function syncQuality() {
    const f = state.farm, Q = farmQuality();
    Object.keys(f.pantry).forEach(k => {
        let over = (Q.fine[k] || 0) + (Q.prize[k] || 0) - f.pantry[k];
        if (over <= 0) return;
        const cut = Math.min(over, Q.fine[k] || 0);
        Q.fine[k] = (Q.fine[k] || 0) - cut;
        over -= cut;
        if (over > 0) Q.prize[k] = Math.max(0, (Q.prize[k] || 0) - over);
    });
}
// The farm screen's progress line
function farmRankLine() {
    const f = state.farm, r = farmRank();
    const from = farmXpFor(r), to = farmXpFor(r + 1);
    const pct = Math.round(100 * ((f.xp || 0) - from) / (to - from));
    const q = qualityChances(r);
    return `<div class="exp-rank farm-rank">🌾 Farm rank ${r} · ${(f.xp || 0) - from}/${to - from} XP to the next rank
        <div class="xpbar"><i style="width:${pct}%"></i></div>
        <div class="rank-prize">${r > 1 ? `✨ Fine ${Math.round(q.fine * 100)}% · 🏆 Prize ${Math.round(q.prize * 100)}%` : 'Rank up to start growing ✨ Fine and 🏆 Prize crops'}</div></div>`;
}

/* ----- The three levels: park, explorer, farm -----
   Park level is your star rating (rounded down, at least 1). */
function parkLevel() { return Math.max(1, Math.floor(state.rating)); }
function inHarmony() {
    const lv = [parkLevel(), explorerRank(), farmRank()];
    return Math.max(...lv) - Math.min(...lv) <= HARMONY.gap;
}
function levelBadge() {
    return `<div class="level-badge" title="Park, Explorer and Farm levels">
        <span>🏞️ Park <b>${parkLevel()}</b></span><span>🧭 Explorer <b>${explorerRank()}</b></span><span>🌾 Farm <b>${farmRank()}</b></span>
        ${inHarmony() ? '<span class="harmony">🤝 In harmony</span>' : '<span class="harmony off">Raise the lowest for 🤝 harmony</span>'}</div>`;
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
    } else if (bedBlooming(b)) {
        const c = CROPS[b.crop];
        farmToast(`🌸 In bloom for ${fmtTime(c.grow + c.bloom - b.grown)} more.${f.hive ? ' The bees love it!' : ' A beehive would turn it into honey.'}`);
    } else {
        farmToast(`⏳ ${CROPS[b.crop].name}: ${fmtTime(CROPS[b.crop].grow - b.grown)} to go`);
    }
    renderFarm();
    updateUI();
}

function fmtTime(sec) {
    sec = Math.ceil(sec);
    const m = Math.floor(sec / 60), s2 = sec % 60;
    return m ? `${m} min${s2 >= 30 ? ' 30s' : ''}` : `${s2}s`;
}

function chooseSeed(key) {
    if (!cropUnlocked(key)) {
        const c = CROPS[key];
        farmToast(c.needsLand && !ownsNewLand()
            ? `🔒 ${c.name} need richer soil. Buy a new park area first (tap the 🗺️ goal on the park)!`
            : !inSeason(key) ? `${seasonOf().icon} It's ${seasonOf().name}. ${c.name} can only be planted in ${seasonNames(c.seasons)}.`
            : `🔒 ${c.name} seeds come home with you at Explorer rank ${c.explorerRank}. Keep exploring!`);
        playSound('error');
        return;
    }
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
    syncQuality();
    const Q = farmQuality();
    const fine = Q.fine[key] || 0, prize = Q.prize[key] || 0;
    const earned = (n - fine - prize) * CROPS[key].sell + fine * CROPS[key].sell * FARM.fineSell + prize * CROPS[key].sell * FARM.prizeSell;
    f.pantry[key] = 0;
    Q.fine[key] = 0;
    Q.prize[key] = 0;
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
    clearInterval(homeWalkTimer);
    homeWalkTimer = null;
    $('farm').classList.remove('show');
    saveGame(false);
}

function renderFarm() {
    const f = state.farm;
    const seeds = Object.entries(CROPS).filter(([, c]) => !c.fromHive && !c.cooked).map(([k, c]) => {
        const locked = !cropUnlocked(k);
        return `<button class="seed ${f.seed === k ? 'chosen' : ''} ${locked ? 'locked' : ''}" onclick="chooseSeed('${k}')">
            <span class="pic">${art(c.art)}</span><b>${c.name}</b><small>${locked ? `🔒 ${cropLockReason(k)}` : `$${c.seed} · ${fmtTime(c.grow)}`}</small></button>`;
    }).join('');
    syncQuality();
    const Q = farmQuality();
    const qualityTag = k => [Q.fine[k] ? `✨ ${Q.fine[k]} Fine` : '', Q.prize[k] ? `🏆 ${Q.prize[k]} Prize` : ''].filter(Boolean).join(' · ');
    const pantry = Object.entries(CROPS).filter(([, c]) => !c.bloom).map(([k, c]) => `<div class="pantry-item">
            <span class="pic">${art(c.art)}</span><div><b>${f.pantry[k]}</b> ${c.name}${qualityTag(k) ? ` <span class="q-tag">${qualityTag(k)}</span>` : ''}<small>${c.use}</small></div>
            <button class="mini-btn" onclick="sellExtras('${k}')" ${f.pantry[k] ? '' : 'disabled'}>Sell $${c.sell} ea</button></div>`).join('');
    $('farm-body').innerHTML = `
        <div class="exp-card farm-card">
            <button class="farm-close" onclick="closeFarm()" aria-label="Back to the park">✕</button>
            <button class="travel-btn" onclick="openTravel()">🗺️ Travel</button>
            <h2>🏡 The Homestead</h2>
            ${levelBadge()}
            ${seasonLine()}
            ${farmRankLine()}
            <div class="farm-intro">Pick a seed, then tap an empty bed to plant, tap again to water, and pick it when it's ripe. Homegrown food refills troughs for free.</div>
            <div class="farm-label">🗺️ Your farmyard <small class="farm-hint">Tap something and the Keeper walks over to use it</small></div>
            ${homeMapHtml()}
            <div class="farm-label">Seeds</div>
            <div class="seed-row">${seeds}</div>
            <div class="farm-label">🧺 Pantry</div>
            ${pantry}
            ${bagCard()}
            ${hiveCard()}
            ${potCard()}
            <div class="pip-card ${f.pip ? 'hired' : ''}">
                <span class="pic">${art('pip')}</span>
                <div><b>Pip the farmhand</b><small>${f.pip ? `Hired · waters, harvests and replants · $${FARM.pipWage}/day` : `Waters, harvests and replants for you · $${FARM.pipHireCost} to hire, then $${FARM.pipWage}/day`}</small></div>
                <button class="mini-btn" onclick="togglePip()">${f.pip ? 'Let go' : 'Hire'}</button>
            </div>
            <button class="big-btn" onclick="closeFarm()">Back to the park</button>
        </div>
        <div id="farm-toast"></div>`;
}

// The beehive row on the farm screen
function hiveCard() {
    const f = state.farm;
    const locked = explorerRank() < HIVE.explorerRank;
    let note, btn = '';
    if (f.hive) {
        const blooms = f.beds.filter(bedBlooming).length;
        const fairies = fairiesInPark();
        const rate = hiveRate();
        note = f.pantry.honey >= HIVE.maxHoney ? `Full! Use or sell some honey and the bees get back to work.`
            : !blooms ? 'The bees need 🌸 blooming Starflowers to make honey.'
            : `🐝 ${Math.min(blooms, HIVE.maxBlooms)} blooming bed${blooms === 1 ? '' : 's'}${fairies ? ` · 🧚 Fairies +${Math.round(Math.min(HIVE.maxFairyBoost, fairies * HIVE.fairyBoost) * 100)}%` : ''} · a drop about every ${fmtTime(Math.ceil(1 / rate))}`;
    } else if (locked) {
        note = `🔒 Learn beekeeping at Explorer rank ${HIVE.explorerRank}. Bees turn Starflowers into honey for the Woods.`;
    } else {
        note = `Bees turn 🌸 Starflowers into 🍯 honey drops for Woods trips · $${HIVE.price}`;
        btn = `<button class="mini-btn" onclick="buyHive()">Buy</button>`;
    }
    return `<div class="pip-card ${f.hive ? 'hired' : ''}">
        <span class="pic">${art('beehive')}</span>
        <div><b>Beehive</b><small>${note}</small></div>${btn}</div>`;
}

/* =========================================================================
   THE HOMESTEAD MAP 🗺️
   The top of the Cottage screen is a little farmyard you can walk around.
   Tap a bed, the chest, the pot or the hive: the Keeper walks next to it
   (shortest route around things, like the park Keeper) and then uses it.
   Pip stands by the last bed Pip worked on.
   ========================================================================= */
let homeKeeper = null;        // { x, y } where the Keeper stands on the Homestead map
let homeWalkTimer = null;
let pipSpot = null;           // the bed index Pip last worked on

function homeThing(x, y) {
    const H = HOMESTEAD;
    if (H.cottage.some(p => p.x === x && p.y === y)) return { kind: 'cottage' };
    if (H.chest.x === x && H.chest.y === y) return { kind: 'chest' };
    if (H.pot.x === x && H.pot.y === y) return { kind: 'pot' };
    if (H.hive.x === x && H.hive.y === y) return { kind: 'hive' };
    if (H.pond.some(p => p.x === x && p.y === y)) return { kind: 'pond' };
    const i = H.beds.findIndex(p => p.x === x && p.y === y);
    if (i !== -1) return { kind: i < state.farm.beds.length ? 'bed' : i === state.farm.beds.length && i < FARM.maxBeds ? 'buybed' : 'grass', i };
    return { kind: 'grass' };
}
function homeWalkable(x, y) {
    if (x < 0 || y < 0 || x >= HOMESTEAD.w || y >= HOMESTEAD.h) return false;
    return homeThing(x, y).kind === 'grass';
}
// Shortest walk (breadth-first search) to any square next to the target
function homeRoute(from, target) {
    const goal = (x, y) => Math.abs(x - target.x) + Math.abs(y - target.y) === 1 && homeWalkable(x, y)
        || (x === target.x && y === target.y && homeWalkable(x, y));
    if (goal(from.x, from.y)) return [];
    const prev = {}, key = (x, y) => `${x},${y}`;
    const queue = [from];
    prev[key(from.x, from.y)] = null;
    while (queue.length) {
        const p = queue.shift();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const n = { x: p.x + dx, y: p.y + dy };
            if (!homeWalkable(n.x, n.y) || key(n.x, n.y) in prev) continue;
            prev[key(n.x, n.y)] = p;
            if (goal(n.x, n.y)) {
                const path = [n];
                let c = p;
                while (c && !(c.x === from.x && c.y === from.y)) { path.unshift(c); c = prev[key(c.x, c.y)]; }
                return path;
            }
            queue.push(n);
        }
    }
    return null;
}

function tapHome(x, y) {
    if (!homeKeeper) homeKeeper = { ...HOMESTEAD.door };
    const thing = homeThing(x, y);
    if (thing.kind === 'pond' || thing.kind === 'cottage') {
        farmToast(thing.kind === 'pond' ? '🐸 A frog hops into the pond. Ribbit!' : '🏡 Home sweet home. Fern\'s old academy books line the shelves.');
        return;
    }
    const route = homeRoute(homeKeeper, { x, y });
    if (!route) { playSound('error'); return; }
    clearInterval(homeWalkTimer);
    const arrive = () => { clearInterval(homeWalkTimer); homeWalkTimer = null; setHomeWalking(false); useHomeThing(thing, x, y); };
    if (!route.length) { arrive(); return; }
    setHomeWalking(true);
    homeWalkTimer = setInterval(() => {
        const next = route.shift();
        if (!next || !farmOpen) { arrive(); return; }
        homeKeeper.facing = next.x < homeKeeper.x ? 'left' : next.x > homeKeeper.x ? 'right' : homeKeeper.facing;
        homeKeeper.x = next.x;
        homeKeeper.y = next.y;
        placeHomeKeeper();
        if (!route.length) arrive();
    }, HOMESTEAD.stepMs);
}
function setHomeWalking(on) { const k = $('hkeeper'); if (k) k.classList.toggle('walking', on); }

// What the Keeper does on arriving
function useHomeThing(thing, x, y) {
    if (thing.kind === 'grass') return;
    if (thing.kind === 'bed') { tapBed(thing.i); return; }
    if (thing.kind === 'buybed') { buyBed(); return; }
    if (thing.kind === 'chest') { if (bagCount() < BAIT_BAG.size) fillBag(); else farmToast(`🎒 The bait bag is full: ${bagSummary()}`); return; }
    if (thing.kind === 'pot') {
        const f = state.farm;
        if (!f.pot) buyPot();
        else if (f.cooking) farmToast(`🍲 Still bubbling: ${fmtTime(f.cooking)} left`);
        else startCooking();
        return;
    }
    if (thing.kind === 'hive') {
        if (!state.farm.hive) buyHive();
        else farmToast(`🐝 Bzzz! ${state.farm.pantry.honey} 🍯 honey drops in the pantry.`);
    }
}

function placeHomeKeeper() {
    const k = $('hkeeper');
    if (!k || !homeKeeper) return;
    k.style.setProperty('--x', homeKeeper.x);
    k.style.setProperty('--y', homeKeeper.y);
    k.classList.toggle('flip', homeKeeper.facing === 'left');
}

function homeMapHtml() {
    const f = state.farm, H = HOMESTEAD;
    if (!homeKeeper) homeKeeper = { ...H.door, facing: 'right' };
    let cells = '';
    for (let y = 0; y < H.h; y++) for (let x = 0; x < H.w; x++) {
        const t = homeThing(x, y);
        let cls = 'hcell', inner = '';
        if (t.kind === 'cottage') { cls += ' h-cottage'; if (x === 0 && y === 0) inner = `<span class="h-big">${art('cottage')}</span>`; }
        else if (t.kind === 'chest') { cls += ' h-thing'; inner = '<span class="h-emoji">🎒</span>' + (bagCount() ? `<span class="bed-badge">${bagCount()}</span>` : ''); }
        else if (t.kind === 'pot') { cls += ' h-thing' + (f.pot ? '' : ' ghost'); inner = art('cookpot') + (f.cooking ? '<span class="bed-badge">🔥</span>' : ''); }
        else if (t.kind === 'hive') { cls += ' h-thing' + (f.hive ? '' : ' ghost'); inner = art('beehive'); }
        else if (t.kind === 'pond') cls += ' h-pond';
        else if (t.kind === 'buybed') { cls += ' h-buy'; inner = `＋<small>$${FARM.bedPrice(f.beds.length)}</small>`; }
        else if (t.kind === 'bed') {
            const b = f.beds[t.i], st = bedStage(b), c = b.crop && CROPS[b.crop];
            cls += ' bed h-bed' + (b.crop && !b.watered ? ' dry' : '') + (st === 4 && !c.bloom ? ' ripe' : '');
            if (st === 1) inner = '<i class="seeds"></i>';
            if (st === 2) inner = `<span class="plant small">${art('sprout')}</span>`;
            if (st === 3) inner = `<span class="plant">${art('sprout')}</span>`;
            if (st === 4) inner = `<span class="plant ripe">${art(c.art)}</span>`;
            if (b.crop && !b.watered) inner += '<span class="bed-badge">💧</span>';
            else if (st === 4) inner += `<span class="bed-badge">${c.bloom ? '🐝' : '🧺'}</span>`;
            const pct = c ? Math.min(100, Math.round(100 * b.grown / c.grow)) : 0;
            if (c && b.watered && st < 4) inner += `<span class="bed-bar"><i style="width:${pct}%"></i></span>`;
        } else if (y === 2 || y === 4 || y === 6) cls += ' h-path';
        cells += `<button class="${cls}" onclick="tapHome(${x},${y})" aria-label="${t.kind === 'bed' ? 'Garden bed ' + (t.i + 1) : t.kind}">${inner}</button>`;
    }
    const pipAt = f.pip && pipSpot !== null && H.beds[pipSpot] ? { x: H.beds[pipSpot].x, y: H.beds[pipSpot].y + 1 } : (f.pip ? { x: 7, y: 2 } : null);
    return `<div class="home-map" style="--w:${H.w};--h:${H.h}">${cells}
        <div class="hsprite" id="hkeeper" style="--x:${homeKeeper.x};--y:${homeKeeper.y}">${art('keeper')}</div>
        ${pipAt ? `<div class="hsprite pip" style="--x:${pipAt.x};--y:${pipAt.y}">${art('pip')}</div>` : ''}
    </div>`;
}

/* =========================================================================
   THE TRAVEL MAP 🗺️
   Three stops: the park, the Homestead and the Wildlands trailhead.
   ========================================================================= */
function openTravel() {
    if (menuOpen) return;
    const here = expeditionOpen ? 'wildlands' : farmOpen ? 'homestead' : 'park';
    if (expeditionOpen && exp && exp.phase !== undefined) { farmToast('🧭 Head home from the Wildlands first!'); logMessage('🧭 Head home from the Wildlands first!'); return; }
    $('travel-stops').innerHTML = TRAVEL_STOPS.map((s, i) => `
        <button class="travel-stop s${i} ${s.key === here ? 'here' : ''}" onclick="travelTo('${s.key}')">
            <span class="ts-icon">${s.icon}</span><b>${s.name}</b><small>${s.key === here ? '📍 You are here' : s.note}</small>
        </button>`).join('');
    $('travel-modal').classList.add('show');
    playSound('build');
}
function closeTravel() { $('travel-modal').classList.remove('show'); }
function travelTo(key) {
    closeTravel();
    if (key === 'park') { if (farmOpen) closeFarm(); if (expeditionOpen && !exp) closeExpedition(); return; }
    if (key === 'homestead') { if (expeditionOpen && !exp) closeExpedition(); if (!farmOpen) openFarm(); return; }
    if (key === 'wildlands') { if (farmOpen) closeFarm(); if (!expeditionOpen) openExpedition(); }
}

function devGiveHoney() {
    state.farm.pantry.honey += 5;
    if (farmOpen) renderFarm();
    devDone('🍯 +5 honey drops in the pantry');
}

function devGrowFarm() {
    state.farm.beds.forEach(b => { if (b.crop) { b.watered = true; b.grown = CROPS[b.crop].grow; } });
    if (farmOpen) renderFarm();
    devDone('🌾 Every planted crop is ripe');
}
