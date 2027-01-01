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
const COTTAGE_SPOTS = [{ x: 0, y: 10 }, { x: 0, y: 11 }, { x: 1, y: 10 }, { x: 0, y: 3 }, { x: 0, y: 4 }, { x: 1, y: 4 }, { x: 0, y: 12 }].map(shiftPos);
let farmOpen = false;
let pipTimer = 0;

function newFarm() {
    return {
        beds: HOMESTEAD.oldBeds.slice(0, FARM.startBeds).map(p => ({ x: p.x, y: p.y, crop: null, watered: false, grown: 0 })),
        yard: newYard(HOMESTEAD.oldBeds.slice(0, FARM.startBeds)),   // what covers each farmyard square (see THE HOMESTEAD MAP)
        res: { wood: 0, stone: 0, fiber: 0 },   // gathered by clearing the farmyard
        mode: 'tend',                           // 'tend', 'dig' or 'build'
        built: {},                              // things built in the farmyard, keyed "x,y" (🔨 Build mode)
        craft: 'stonepath',                     // what Build mode places
        pantry: { carrot: 0, berry: 0, melon: 0, honey: 0, soy: 0, savoryBites: 0, oats: 0, frostroot: 0, dewpea: 0, lanternfruit: 0 },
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
function inSeason(key) { const c = CROPS[key]; return !c.seasons || c.seasons.includes(seasonOf().key) || hasGreenhouse(); }   // 🏡 a greenhouse: any season
// How much a watered crop grows each game second (1 = normal)
function growRate(crop) {
    const s = seasonOf();
    return (CROPS[crop].coldHardy && s.grow < 1 ? 1 : s.grow) * stylePerk('growMult');   // a Grower's crops grow faster
}
// Called at dawn: announce a new season
function checkSeasonChange() {
    if (seasonDay() !== 1 || state.day === 1) return;
    const s = seasonOf();
    const seeds = Object.entries(CROPS).filter(([, c]) => c.seasons && c.seasons[0] === s.key).map(([k]) => k);
    const loved = lovedSpeciesNow();
    const lovedLine = loved.length ? `In season: ${loved.join(', ')} (+${Math.round(SEASON_RULES.lovedAppeal * 100)}% appeal).` : '';
    logMessage(`${s.icon} ${s.name} has come! ${s.guestNote} ${s.note}${seeds.length ? ` New seasonal seeds: ${seedNames(seeds)}.` : ''}${lovedLine ? ' ' + lovedLine : ''}`);
    showSeasonBanner(s, lovedLine || s.note);   // js/seasons.js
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
// A field square with nothing growing (it keeps its place on the map)
function emptyBed(b) { return { x: b.x, y: b.y, crop: null, watered: false, grown: 0 }; }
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
    let changed = rainWatersFarm(f);     // 🌧️ rain waters every planted square (js/weather.js)
    f.beds.forEach((b, i) => {
        if (!b.crop || !b.watered) return;
        const c = CROPS[b.crop];
        const end = c.grow + (c.bloom || 0);     // flowers keep going while they bloom
        if (b.grown < end) {
            const before = bedStage(b);
            b.grown = Math.min(end, b.grown + (b.grown < c.grow ? growRate(b.crop) * scarecrowBoost(b) * (b.compost ? COMPOST.growBoost : 1) * (b.gift ? REQUEST_RULES.seedBoost : 1) : 1));   // seasons, scarecrows and compost change growing, not blooming
            if (bedStage(b) !== before) changed = true;
        }
        if (c.bloom && b.grown >= end) {         // the bloom is over: the flower wilts
            f.beds[i] = emptyBed(b);
            if (f.pip && state.money >= seedPrice(b.crop)) { plantBed(i, b.crop, true); f.beds[i].watered = true; }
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
    if (changed) renderFarm();           // the farmyard is on the park map, so always keep it fresh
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
        if (state.money >= seedPrice(crop)) { plantBed(ripe, crop, true); f.beds[ripe].watered = true; }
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
    renderFarm();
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
    const c = CROPS[crop], gift = seedsLeft(crop) > 0, price = seedPrice(crop);      // 📌 free quick seeds go first
    if (state.money < price) { if (!quiet) { farmToast(`💸 Need $${c.seed} for ${c.name.toLowerCase()} seeds`); playSound('error'); } return false; }
    state.money -= price;
    const bed = state.farm.beds[i] = { ...emptyBed(state.farm.beds[i]), crop };
    const pond = typeof bed.x === 'number' && nearWater(bed.x, bed.y);
    if (pond) bed.watered = true;
    if (gift) { board().seeds[crop]--; bed.gift = true; }
    if (state.farm.compost > 0) { state.farm.compost--; bed.compost = true; }      // compost goes in automatically
    if (!quiet) noteRequest('sow', { crop });      // 📌 only squares you plant yourself count, not Pip's
    const paid = gift ? '🎁 free' : `-$${price}`;
    if (!quiet) { playSound('build'); farmToast(pond ? `🌱 Planted ${c.name.toLowerCase()} (${paid}). 💧 The pond keeps it watered!` : `🌱 Planted ${c.name.toLowerCase()} (${paid}). Tap again to water!`); }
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
    f.beds[i] = emptyBed(b);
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
    // Park level tops out at 5 (5 stars), so explorer and farm count as 5 once past it.
    // Before v2.24.0 harmony became impossible once those ranks raced ahead.
    const lv = [parkLevel(), explorerRank(), farmRank()].map(n => Math.min(5, n));
    return Math.max(...lv) - Math.min(...lv) <= HARMONY.gap;
}
function pillarLevels() { return { park: parkLevel(), wild: explorerRank(), farm: farmRank() }; }
// The part you lean into (2+ levels ahead of the lowest, and on top alone), or null
function keeperStyle() {
    const L = pillarLevels(), v = Object.values(L);
    const top = Math.max(...v), low = Math.min(...v);
    if (top - low < STYLES.lead || v.filter(n => n === top).length > 1) return null;
    const pillar = Object.keys(L).find(k => L[k] === top);
    return Object.keys(STYLES).find(k => STYLES[k].pillar === pillar) || null;
}
function stylePerk(field) {
    const s = STYLES[keeperStyle()];
    return s && s[field] ? s[field] : 1;
}
// Everything that changes guest tips: harmony and the Host style
function tipPerks() { return (inHarmony() ? HARMONY.tipMult : 1) * stylePerk('tipMult'); }
// withNotes: also show the harmony and Keeper style lines under the three levels
function levelBadge(withNotes = true) {
    const st = STYLES[keeperStyle()];
    return `<div class="level-badge" title="Park, Explorer and Farm levels">
        <span>🏞️ Park <b>${parkLevel()}</b></span><span>🧭 Explorer <b>${explorerRank()}</b></span><span>🌾 Farm <b>${farmRank()}</b></span>
        </div>${withNotes ? `<div class="level-notes">
        ${inHarmony() ? `<span class="harmony" title="All three levels within ${HARMONY.gap} of each other">🤝 In harmony: +${Math.round((HARMONY.tipMult - 1) * 100)}% tips, +${HARMONY.trustBonus} trust</span>`
            : '<span class="harmony off">Raise the lowest for 🤝 harmony</span>'}
        ${st ? `<span class="kstyle">${st.icon} ${st.name} style: ${st.perk}</span>` : ''}</div>` : ''}`;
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
    if (!el || !farmOpen) { logMessage(text); return; }      // on the park map: use the park's message bar
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(farmToastTimer);
    farmToastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// The farm panel's tabs. openFarm('pantry') opens it on a certain one.
const FARM_TABS = {
    plant:   { icon: '🌱', name: 'Plant' },
    pantry:  { icon: '🧺', name: 'Pantry' },
    helpers: { icon: '🐝', name: 'Helpers' },
    shelf:   { icon: '🏺', name: 'Shelf' }
};
let farmTab = 'plant';
function showFarmTab(tab) {
    farmTab = tab;
    renderFarm();
}

function openFarm(tab) {
    if (menuOpen || expeditionOpen) return;
    if (FARM_TABS[tab]) farmTab = tab;
    farmOpen = true;
    ensureYard(state.farm);       // fill in anything a brand-new or older farm is missing
    renderFarm();
    $('farm').classList.add('show');
    playSound('build');
}

function closeFarm() {
    farmOpen = false;
    $('farm').classList.remove('show');
    updateHomeBar();
    saveGame(false);
}

function renderFarm() {
    renderHomeLayer();            // the farmyard on the park map
    updateHomeBar();
    if (!farmOpen) return;        // the farm panel is closed: nothing else to draw
    const f = state.farm;
    const seeds = Object.entries(CROPS).filter(([, c]) => !c.fromHive && !c.cooked).map(([k, c]) => {
        const locked = !cropUnlocked(k);
        return `<button class="seed ${f.seed === k ? 'chosen' : ''} ${locked ? 'locked' : ''}" onclick="chooseSeed('${k}')">
            <span class="pic">${art(c.art)}</span><b>${c.name}</b><small>${locked ? `🔒 ${cropLockReason(k)}` : seedsLeft(k) ? `🎁 ${seedsLeft(k)} free · ${fmtTime(c.grow / REQUEST_RULES.seedBoost)}` : `$${c.seed} · ${fmtTime(c.grow)}`}</small></button>`;
    }).join('');
    syncQuality();
    const Q = farmQuality();
    const qualityTag = k => [Q.fine[k] ? `✨ ${Q.fine[k]} Fine` : '', Q.prize[k] ? `🏆 ${Q.prize[k]} Prize` : ''].filter(Boolean).join(' · ');
    const pantry = Object.entries(CROPS).filter(([, c]) => !c.bloom).map(([k, c]) => `<div class="pantry-item">
            <span class="pic">${art(c.art)}</span><div><b>${f.pantry[k]}</b> ${c.name}${qualityTag(k) ? ` <span class="q-tag">${qualityTag(k)}</span>` : ''}<small>${c.use}</small></div>
            <button class="mini-btn" onclick="sellExtras('${k}')" ${f.pantry[k] ? '' : 'disabled'}>Sell $${c.sell} ea</button></div>`).join('');
    // One tab at a time, so the panel is a short page instead of a very long one
    const pip = `<div class="pip-card ${f.pip ? 'hired' : ''}">
                <span class="pic">${art('pip')}</span>
                <div><b>Pip the farmhand</b><small>${f.pip ? `Hired · waters, harvests and replants · $${FARM.pipWage}/day` : `Waters, harvests and replants for you · $${FARM.pipHireCost} to hire, then $${FARM.pipWage}/day`}</small></div>
                <button class="mini-btn" onclick="togglePip()">${f.pip ? 'Let go' : 'Hire'}</button>
            </div>`;
    const pages = {
        plant: () => `${farmToolsHtml()}
            <div class="farm-label">Seeds</div>
            <div class="seed-row">${seeds}</div>
            <button class="big-btn" onclick="closeFarm(); goToHomestead()">🏡 Go to the farmyard</button>`,
        pantry: () => pantry + bagCard(),
        helpers: () => pip + hiveCard() + potCard() + feastCard(),
        shelf: () => shelfHtml()
    };
    const panel = `
        <div class="exp-card farm-card">
            <button class="farm-close" onclick="closeFarm()" aria-label="Back to the park">✕</button>
            <button class="travel-btn" onclick="openTravel()">🗺️ Travel</button>
            <h2>🏡 The Homestead</h2>
            ${levelBadge()}
            ${seasonLine()}
            ${farmRankLine()}
            <div class="farm-tabs">${Object.entries(FARM_TABS).map(([k, t]) => `
                <button class="${farmTab === k ? 'chosen' : ''}" onclick="showFarmTab('${k}')"><span>${t.icon}</span>${t.name}</button>`).join('')}</div>
            ${pages[farmTab]()}
        </div>
        <div id="farm-toast"></div>`;
    // ⚡ Only rebuild the panel when something in it changed: rebuilding it every few
    // seconds (Pip, the cook pot...) made it flicker and could swallow a tap
    const body = $('farm-body');
    if (body && (panel !== lastFarmPanel || !body.firstElementChild)) { body.innerHTML = panel; lastFarmPanel = panel; }
}
let lastFarmPanel = '';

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
   THE HOMESTEAD MAP 🗺️ (v2.16.0: a cozy farmyard)
   A 16 x 12 farmyard you can walk around. It starts overgrown with weeds,
   rocks, stumps and fallen logs. Tap one and the Keeper walks over and
   clears it with the right tool, which gives 🌿 fiber, 🪨 stone or 🪵 wood.
   In ⛏️ Dig mode, tapping open grass digs a new field square (tap an empty
   field square again to fill it back in). Plant, water and harvest each
   field square by tapping it. Some weeds grow back every morning.

   farm.yard[y][x] holds what covers each square: 'grass', 'weed', 'rock',
   'stump' or 'log'. Field squares are the farm.beds list: { x, y, crop, ... }.
   Things you build (🔨 Build mode) live in farm.built, keyed "x,y":
   { k: 'fence' | 'stonepath' | 'scarecrow' | 'tree' | 'pond', age, fruit }.
   ========================================================================= */
let homeKeeper = null;        // { x, y } where the Keeper stands on the Homestead map
let homeWalkTimer = null;
let pipSpot = null;           // the bed index Pip last worked on

function isHomePath(x, y) { return HOMESTEAD.path.some(p => p.x === x && p.y === y); }
function bedAt(x, y) { return state.farm.beds.findIndex(b => b.x === x && b.y === y); }
function builtAt(x, y) { const b = state.farm.built; return b ? b[`${x},${y}`] || null : null; }
// The squares that are always kept clear (buildings, the pond, the path, the doorstep)
function homeReserved(x, y) {
    const H = HOMESTEAD;
    const at = list => list.some(p => p.x === x && p.y === y);
    return at(H.cottage) || at(H.pond) || at(H.path) || at([H.door, H.chest, H.pot, H.hive]);
}

// A fresh, overgrown farmyard. Squares in keepClear stay grass (for the starting fields).
// A tiny seeded dice roller just for the farmyard, so making a yard never
// changes the park's own random rolls (and the same seed gives the same yard)
function yardDice(seed) {
    let t = (seed >>> 0) || 1;
    return () => {
        t = (t + 0x6D2B79F5) >>> 0;
        let r = Math.imul(t ^ (t >>> 15), 1 | t);
        r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
        return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
}

function newYard(keepClear = []) {
    const H = HOMESTEAD, yard = [], dice = yardDice(Date.now());
    for (let y = 0; y < H.h; y++) {
        yard[y] = [];
        for (let x = 0; x < H.w; x++) {
            const r = dice();
            const clear = homeReserved(x, y) || keepClear.some(p => Math.abs(p.x - x) + Math.abs(p.y - y) <= 0)
                || (Math.abs(x - H.door.x) <= 1 && Math.abs(y - H.door.y) <= 1);
            yard[y][x] = clear ? 'grass' : r < FIELD.cover.weed ? 'weed' : r < FIELD.cover.weed + FIELD.cover.rock ? 'rock'
                : r < FIELD.cover.weed + FIELD.cover.rock + FIELD.cover.stump ? 'stump'
                : r < FIELD.cover.weed + FIELD.cover.rock + FIELD.cover.stump + FIELD.cover.log ? 'log' : 'grass';
        }
    }
    return yard;
}

// Older farms had beds with no place on the map: give each one a spot, and clear the yard under them
function ensureYard(f) {
    f.beds.forEach((b, i) => {
        if (typeof b.x !== 'number') { const p = HOMESTEAD.oldBeds[i] || HOMESTEAD.oldBeds[0]; b.x = p.x; b.y = p.y; }
    });
    if (!Array.isArray(f.yard) || f.yard.length !== HOMESTEAD.h) f.yard = newYard(f.beds);
    f.beds.forEach(b => { f.yard[b.y][b.x] = 'grass'; });
    f.res = { wood: 0, stone: 0, fiber: 0, ...(f.res || {}) };
    if (!f.built || typeof f.built !== 'object') f.built = {};
    if (!CRAFTS[f.craft]) f.craft = 'stonepath';
    if (f.mode !== 'dig' && f.mode !== 'build') f.mode = 'tend';
}

// How many field squares you may dig: more as your farm rank grows
function maxFields() { return Math.min(FIELD.maxSoil, FIELD.startSoil + FIELD.soilPerRank * (farmRank() - 1)); }

function homeThing(x, y) {
    const H = HOMESTEAD;
    if (H.cottage.some(p => p.x === x && p.y === y)) return { kind: 'cottage' };
    if (H.chest.x === x && H.chest.y === y) return { kind: 'chest' };
    if (H.pot.x === x && H.pot.y === y) return { kind: 'pot' };
    if (H.hive.x === x && H.hive.y === y) return { kind: 'hive' };
    if (H.pond.some(p => p.x === x && p.y === y)) return { kind: 'pond' };
    const built = builtAt(x, y);
    if (built) return built.k === 'pond' ? { kind: 'pond', built } : { kind: 'built', built };
    const i = bedAt(x, y);
    if (i !== -1) return { kind: 'bed', i };
    if (isHomePath(x, y)) return { kind: 'path' };
    const cover = state.farm.yard[y][x];
    if (DEBRIS[cover]) return { kind: 'debris', cover };
    return { kind: 'grass' };
}
function homeWalkable(x, y) {
    if (x < 0 || y < 0 || x >= HOMESTEAD.w || y >= HOMESTEAD.h) return false;
    const k = homeThing(x, y).kind;
    if (k === 'built') return !!CRAFTS[homeThing(x, y).built.k].walk;   // stone paths, yes; fences and trees, no
    return k === 'grass' || k === 'path' || k === 'bed';      // you can walk on field squares, like a real farm
}
// Shortest walk (breadth-first search) to the target, or to a square next to it
function homeRoute(from, target, onto = false) {
    const goal = (x, y) => onto ? x === target.x && y === target.y
        : (Math.abs(x - target.x) + Math.abs(y - target.y) === 1 && homeWalkable(x, y));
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

function setFarmMode(mode) {
    if (state.farm.mode !== mode) clearHomeJobs();   // the jobs were picked for the old mode
    state.farm.mode = mode;
    playSound('click');
    renderFarm();
    farmToast(mode === 'dig' ? `⛏️ Dig mode: tap open grass to dig a field square (${state.farm.beds.length}/${maxFields()}). Tap an empty one to fill it in.`
        : mode === 'build' ? `🔨 Build mode: pick something below, then tap open grass to build it. Tap something you built to pick it back up.`
        : '🧺 Tend mode: tap fields to plant, water and pick. Tap weeds, rocks and wood to clear them.');
}

/* ----- Building in the farmyard -----
   Everything is paid for with what you cleared: wood, stone and fiber. */
// Costs are paid in wood, stone and fiber, or ✨ stardust (kept with the park, in state.stardust)
function haveRes(k) { return k === 'stardust' ? (state.stardust || 0) : (state.farm.res[k] || 0); }
function addRes(k, n) { if (k === 'stardust') state.stardust = (state.stardust || 0) + n; else state.farm.res[k] = (state.farm.res[k] || 0) + n; }
function costText(cost) { return Object.entries(cost).map(([k, n]) => `${n} ${k === 'stardust' ? '✨' : RESOURCES[k].icon}`).join(' '); }
function canAfford(cost) { return Object.entries(cost).every(([k, n]) => haveRes(k) >= n); }
function chooseCraft(key) {
    state.farm.craft = key;
    playSound('click');
    renderFarm();
    const c = CRAFTS[key];
    farmToast(`${c.icon} ${c.name} (${costText(c.cost)}): ${c.tip}`);
}
function buildHere(x, y) {
    const f = state.farm, key = f.craft, c = CRAFTS[key];
    if (key === 'greenhouse' && (greenhouseBlocked() || hasGreenhouse())) {
        playSound('error');
        farmToast(greenhouseBlocked() || '🏡 One greenhouse is all a homestead needs!');
        return;
    }
    if (!canAfford(c.cost)) {
        playSound('error');
        farmToast(`🪓 Not enough yet: a ${c.name.toLowerCase()} needs ${costText(c.cost)}. Clear more weeds, rocks and wood!`);
        return;
    }
    Object.entries(c.cost).forEach(([k, n]) => addRes(k, -n));
    if (key === 'starbloom' && !finds().starbloom) { finds().starbloom = true; checkFindsTitle(); }
    f.built[`${x},${y}`] = key === 'tree' ? { k: key, age: 0, fruit: 0 } : { k: key };
    const k = $('hkeeper');
    if (k) { k.classList.remove('swing'); void k.offsetWidth; k.classList.add('swing'); }
    playSound('build');
    addFarmXp(1);
    farmToast(`🔨 Built a ${c.name.toLowerCase()}! ${c.tip}`);
    renderFarm();
}
function pickUpBuilt(x, y) {
    const f = state.farm, b = builtAt(x, y);
    if (!b) return;
    const c = CRAFTS[b.k];
    delete f.built[`${x},${y}`];
    Object.entries(c.cost).forEach(([k, n]) => addRes(k, n));
    playSound('clear');
    farmToast(`↩️ Picked up the ${c.name.toLowerCase()}: ${costText(c.cost)} back.`);
    renderFarm();
}
function useBuilt(b, x, y) {
    const c = CRAFTS[b.k];
    if (b.k === 'tree') {
        if (b.age < FARM_BUILD.treeGrowDays) { farmToast(`🌱 This moonberry tree is still growing: ${FARM_BUILD.treeGrowDays - b.age} more morning${FARM_BUILD.treeGrowDays - b.age === 1 ? '' : 's'}.`); return; }
        if (!b.fruit) { farmToast(seasonOf().key === 'winter' ? '❄️ The tree is resting for winter.' : '🌳 No moonberries yet. Fresh ones drop every morning.'); return; }
        const n = b.fruit;
        b.fruit = 0;
        state.farm.pantry.berry += n;
        state.farm.harvested += n;
        addFarmXp(n);
        playSound('coin');
        farmToast(`🧺 Picked ${n} ${CROPS.berry.icon} moonberr${n === 1 ? 'y' : 'ies'} from the tree!`);
        renderFarm();
        updateUI();
        return;
    }
    if (b.k === 'scarecrow') { farmToast(`🧑‍🌾 The scarecrow keeps watch. ${c.tip}`); return; }
    if (b.k === 'starbloom') { farmToast(`🌟 The Starbloom hums with soft light. ${c.tip}`); return; }
    if (b.k === 'fence') { farmToast('🪵 A sturdy fence. Switch to 🔨 Build to move it.'); return; }
}
// Is this field square near a scarecrow / near water?
function nearBuilt(x, y, kind, range) {
    const f = state.farm;
    for (const key in f.built) {
        if (f.built[key].k !== kind) continue;
        const [bx, by] = key.split(',').map(Number);
        if (Math.max(Math.abs(bx - x), Math.abs(by - y)) <= range) return true;
    }
    return false;
}
function nearWater(x, y) {
    const r = FARM_BUILD.pondRange;
    return HOMESTEAD.pond.some(p => Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) <= r) || nearBuilt(x, y, 'pond', r);
}
function scarecrowBoost(b) {
    if (!state.farm.built || typeof b.x !== 'number') return 1;
    return (nearBuilt(b.x, b.y, 'scarecrow', FARM_BUILD.scarecrowRange) ? FARM_BUILD.scarecrowBoost : 1)
        * (nearBuilt(b.x, b.y, 'starbloom', FINDS.starbloomRange) ? FINDS.starbloomBoost : 1)       // 🌟 a Starbloom helps too
        * greenhouseBoost(b);                                                                       // 🏡 no winter slowdown
}

/* ----- ⚡ The Keeper's to-do list (v2.34.0) -----
   Tap squares as fast as you like: each one joins homeJobs and gets a little
   numbered marker, and the Keeper does them in order. Tap a marked square
   again to take it off the list (the one they're walking to now, too).
   What to do on a square is worked out when the Keeper gets there, so it's
   always right even if Pip or the weather changed it on the way. */
let homeJobs = [];            // [{ x, y }], in order; the first is the one being done now
let homePause = null;         // the short breath between two jobs
function homeJobAt(x, y) { return homeJobs.findIndex(j => j.x === x && j.y === y); }
function homeBusy() { return !!homeWalkTimer || !!homePause; }

function tapHome(x, y) {
    if (!homeKeeper) homeKeeper = { ...HOMESTEAD.door };
    const thing = homeThing(x, y);
    const build = state.farm.mode === 'build';
    if ((thing.kind === 'pond' && !(build && thing.built)) || thing.kind === 'cottage') {
        farmToast(thing.kind === 'pond' ? '🐸 A frog hops into the pond. Ribbit!' : '🏡 Home sweet home. Fern\'s old academy books line the shelves.');
        return;
    }
    const at = homeJobAt(x, y);
    if (at !== -1) {                          // tapped again: take it off the list
        homeJobs.splice(at, 1);
        playSound('click');
        if (at === 0 && homeWalkTimer) {      // that's where they were headed: stop and go on to the next one
            clearInterval(homeWalkTimer); homeWalkTimer = null;
            setHomeWalking(false);
            runHomeJobs();
        }
        renderHomeLayer();
        return;
    }
    if (homeJobs.length >= HOMESTEAD.maxJobs) {
        playSound('error');
        farmToast(`🧺 That's ${HOMESTEAD.maxJobs} jobs lined up! Let the Keeper catch up first.`);
        return;
    }
    homeJobs.push({ x, y });
    if (homeJobs.length > 1 || homeBusy() || !keeperAtHome) playSound('click');
    renderHomeLayer();                        // shows the marker straight away
    if (keeperAtHome && !homeBusy()) runHomeJobs();
}

// Start the next job on the list (skipping any the Keeper can't do)
function runHomeJobs() {
    clearTimeout(homePause); homePause = null;
    if (!keeperAtHome || homeWalkTimer) return;
    while (homeJobs.length) {
        if (startHomeJob(homeJobs[0])) return;
        homeJobs.shift();                     // couldn't do that one: on to the next
    }
    setHomeWalking(false);
    renderHomeLayer();
}

// Walk to one square and do what it needs. Returns false if it can't be done.
function startHomeJob(job) {
    const { x, y } = job;
    const thing = homeThing(x, y);
    const dig = state.farm.mode === 'dig', build = state.farm.mode === 'build';
    if ((thing.kind === 'pond' && !(build && thing.built)) || thing.kind === 'cottage') return false;
    if (dig && thing.kind === 'grass' && state.farm.beds.length >= maxFields()) {
        farmToast(`🌱 That's all the fields you can look after for now (${maxFields()}). A higher farm rank lets you dig more.`);
        playSound('error');
        return false;
    }
    // Walking onto open ground just moves you there; everything else, you walk up next to it
    const onto = (thing.kind === 'grass' || thing.kind === 'path') && !dig && !build;
    const route = homeRoute(homeKeeper, { x, y }, onto);
    if (!route) { playSound('error'); farmToast('🚧 You can\'t get there yet. Clear a way through!'); return false; }
    const arrive = () => {
        clearInterval(homeWalkTimer); homeWalkTimer = null;
        if (x !== homeKeeper.x) homeKeeper.facing = x < homeKeeper.x ? 'left' : 'right';
        placeHomeKeeper();
        homeJobs.shift();
        useHomeThing(homeThing(x, y), x, y);  // a fresh look: the square may have changed on the way
        if (homeJobs.length) {
            homePause = setTimeout(runHomeJobs, HOMESTEAD.jobPauseMs);   // a breath, so the tool swing shows
        } else setHomeWalking(false);
        renderHomeLayer();
    };
    if (!route.length) { arrive(); return true; }
    setHomeWalking(true);
    homeWalkTimer = setInterval(() => {
        const next = route.shift();
        if (!next) { arrive(); return; }
        homeKeeper.facing = next.x < homeKeeper.x ? 'left' : next.x > homeKeeper.x ? 'right' : homeKeeper.facing;
        homeKeeper.x = next.x;
        homeKeeper.y = next.y;
        placeHomeKeeper();
        if (!route.length) arrive();
    }, HOMESTEAD.stepMs);
    return true;
}

// Forget the whole list (a new mode, or the Keeper heads back to the park)
function clearHomeJobs() {
    const had = homeJobs.length;
    homeJobs = [];
    clearTimeout(homePause); homePause = null;
    clearInterval(homeWalkTimer); homeWalkTimer = null;
    setHomeWalking(false);
    if (had) renderHomeLayer();
}
function setHomeWalking(on) { const k = $('hkeeper'); if (k) k.classList.toggle('walking', on); }

// Clear one weed, rock, stump or log: the Keeper swings the right tool and collects what it gives
function clearDebris(x, y) {
    const f = state.farm, cover = f.yard[y][x], d = DEBRIS[cover];
    if (!d) return;
    f.yard[y][x] = 'grass';
    f.res[d.gives] = (f.res[d.gives] || 0) + d.amount;
    const k = $('hkeeper');
    if (k) { k.classList.remove('swing'); void k.offsetWidth; k.classList.add('swing'); }
    playSound('clear');
    farmToast(`${d.tool} ${d.verb} the ${d.name}: +${d.amount} ${RESOURCES[d.gives].icon} ${RESOURCES[d.gives].name.toLowerCase()}`);
    maybeFindOrb();          // 🔮 something old might be buried here...
    noteRequest('tidy');     // 📌
    addFarmXp(1);
    renderFarm();
}

function digField(x, y) {
    const f = state.farm;
    if (f.beds.length >= maxFields()) { farmToast(`🌱 You can look after ${maxFields()} field squares for now.`); playSound('error'); return; }
    f.beds.push({ x, y, crop: null, watered: false, grown: 0 });
    playSound('build');
    farmToast(`⛏️ Dug a field square (${f.beds.length}/${maxFields()}). Switch to 🧺 Tend to plant it.`);
    renderFarm();
}
function fillField(i) {
    const f = state.farm;
    f.beds.splice(i, 1);
    pipSpot = null;
    playSound('clear');
    farmToast('🟩 Filled that square back in with grass.');
    renderFarm();
}

// What the Keeper does on arriving
function useHomeThing(thing, x, y) {
    const dig = state.farm.mode === 'dig', build = state.farm.mode === 'build';
    if (thing.kind === 'grass' && dig) { digField(x, y); return; }
    if (thing.kind === 'grass' && build) { buildHere(x, y); return; }
    if (thing.built && build) { pickUpBuilt(x, y); return; }
    if (thing.kind === 'built') { useBuilt(thing.built, x, y); return; }
    if (thing.kind === 'grass' || thing.kind === 'path') return;
    if (thing.kind === 'debris') { clearDebris(x, y); return; }
    if (thing.kind === 'bed') {
        const i = bedAt(x, y);
        if (dig && i !== -1 && !state.farm.beds[i].crop) { fillField(i); return; }
        if (i !== -1) tapBed(i);
        return;
    }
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

// Every morning a few weeds sprout on open grass (never on fields or right by the door)
function farmNewDay() {
    const f = state.farm;
    if (!f || !f.yard) return;
    const open = [];
    for (let y = 0; y < HOMESTEAD.h; y++) for (let x = 0; x < HOMESTEAD.w; x++) {
        if (f.yard[y][x] === 'grass' && !homeReserved(x, y) && bedAt(x, y) === -1 && !builtAt(x, y)
            && !(Math.abs(x - HOMESTEAD.door.x) <= 1 && Math.abs(y - HOMESTEAD.door.y) <= 1)) open.push({ x, y });
    }
    const dice = yardDice((state.day || 1) * 7919 + open.length);
    const weeds = f.yard.flat().filter(c => c === 'weed').length;
    for (let n = 0; n < Math.min(FIELD.weedsPerDay, FIELD.maxWeeds - weeds) && open.length; n++) {
        const p = open.splice(Math.floor(dice() * open.length), 1)[0];
        f.yard[p.y][p.x] = 'weed';
    }
    // The wind knocks down a branch now and then, and frost heaves up a rock, so wood
    // and stone never run out for good (v2.24.0: the Greenhouse could be lost forever)
    if (open.length && dice() < FIELD.logChance) {
        const p = open.splice(Math.floor(dice() * open.length), 1)[0];
        f.yard[p.y][p.x] = 'log';
    }
    if (open.length && dice() < FIELD.rockChance) {
        const p = open.splice(Math.floor(dice() * open.length), 1)[0];
        f.yard[p.y][p.x] = 'rock';
    }
    // Fruit trees grow up, then drop fruit each morning (they rest in winter)
    const winter = seasonOf().key === 'winter';
    Object.values(f.built || {}).forEach(b => {
        if (b.k !== 'tree') return;
        if (b.age < FARM_BUILD.treeGrowDays) b.age++;
        else if (!winter) b.fruit = Math.min(FARM_BUILD.treeMaxFruit, (b.fruit || 0) + 1);
    });
}

function placeHomeKeeper() {
    const k = $('hkeeper');
    if (!k || !homeKeeper) return;
    placeSprite(k, keeperAtHome ? homeKeeper : null);
    k.classList.toggle('flip', homeKeeper.facing === 'left');
}

// ⚡ One farmyard square: its class names, what's drawn inside it, and its name for screen readers
function homeCellLook(x, y) {
    const f = state.farm, H = HOMESTEAD;
    const t = homeThing(x, y);
    let cls = 'hcell', inner = '';
    if (t.kind === 'cottage') { cls += ' h-cottage'; if (x === H.cottage[0].x && y === H.cottage[0].y) inner = `<span class="h-big">${art('cottage')}</span>`; }
    else if (t.kind === 'chest') { cls += ' h-thing'; inner = '<span class="h-emoji">🎒</span>' + (bagCount() ? `<span class="bed-badge">${bagCount()}</span>` : ''); }
    else if (t.kind === 'pot') { cls += ' h-thing' + (f.pot ? '' : ' ghost'); inner = art('cookpot') + (f.cooking ? '<span class="bed-badge">🔥</span>' : ''); }
    else if (t.kind === 'hive') { cls += ' h-thing' + (f.hive ? '' : ' ghost'); inner = art('beehive'); }
    else if (t.kind === 'pond') cls += ' h-pond' + (t.built ? ' h-built' : '');
    else if (t.kind === 'built') {
        const b = t.built, c = CRAFTS[b.k];
        cls += ` h-built h-${b.k}`;
        if (b.k === 'tree') {
            inner = b.age < FARM_BUILD.treeGrowDays ? `<span class="plant small">${art('sprout')}</span>` : art('fruittree');
            if (b.fruit) inner += `<span class="bed-badge">${CROPS.berry.icon}${b.fruit}</span>`;
        } else if (c.art) inner = art(c.art);
    }
    else if (t.kind === 'path') cls += ' h-path';
    else if (t.kind === 'debris') { cls += ` h-debris`; inner = art(DEBRIS[t.cover].art); }
    else if (t.kind === 'bed') {
        const b = f.beds[t.i], st = bedStage(b), c = b.crop && CROPS[b.crop];
        cls += ' bed h-bed' + (b.crop && !b.watered ? ' dry' : '') + (b.crop && b.watered ? ' wet' : '') + (st === 4 && !c.bloom ? ' ripe' : '');
        if (st === 1) inner = '<i class="seeds"></i>';
        if (st === 2) inner = `<span class="plant small">${art('sprout')}</span>`;
        if (st === 3) inner = `<span class="plant">${art('sprout')}</span>`;
        if (st === 4) inner = `<span class="plant ripe">${art(c.art)}</span>`;
        if (b.compost && b.crop) cls += ' composted';
        if (b.crop && !b.watered) inner += '<span class="bed-badge">💧</span>';
        else if (st === 4) inner += `<span class="bed-badge">${c.bloom ? '🐝' : '🧺'}</span>`;
        const pct = c ? Math.min(100, Math.round(100 * b.grown / c.grow)) : 0;
        if (c && b.watered && st < 4) inner += `<span class="bed-bar"><i style="width:${pct}%"></i></span>`;
    } else if (t.kind === 'grass' && ((f.mode === 'dig' && f.beds.length < maxFields()) || f.mode === 'build')) cls += ' h-diggable';
    if (t.kind === 'bed' && f.built && scarecrowBoost(f.beds[t.i]) > 1) cls += ' boosted';
    const label = t.kind === 'bed' ? 'Field square' : t.kind === 'debris' ? DEBRIS[t.cover].name : t.built ? CRAFTS[t.built.k].name : t.kind;
    const q = homeJobAt(x, y);
    if (q !== -1) { cls += ' queued'; inner += `<span class="q-mark">${q + 1}</span>`; }
    return { cls, inner, label };
}

// Where Pip stands (by the field square he last worked on), or null with no Pip
function pipStandAt() {
    const f = state.farm, H = HOMESTEAD;
    const pb = f.pip && pipSpot !== null && f.beds[pipSpot];
    return pb ? { x: pb.x, y: Math.min(H.h - 1, pb.y + 1) } : (f.pip ? { x: H.door.x + 2, y: H.door.y } : null);
}

// The empty farmyard: every square's button, the Keeper and Pip. Made once; after that
// renderHomeLayer() only changes the squares that changed, and the Keeper and Pip stay
// the same figures, so they glide from square to square instead of popping.
let homeCells = null;
function buildHomeLayer(layer) {
    const H = HOMESTEAD;
    let cells = '';
    for (let y = 0; y < H.h; y++) for (let x = 0; x < H.w; x++) cells += `<button class="hcell" onclick="tapHome(${x},${y})"></button>`;
    layer.innerHTML = `<div class="home-map on-park" style="--w:${H.w};--h:${H.h};--cell:${TILE}px">${cells}
        <div class="hsprite" id="hkeeper" style="display:none">${art('keeper')}</div>
        <div class="hsprite pip" id="hpip" style="display:none">${art('pip')}</div>
    </div>`;
    homeCells = Array.from(layer.querySelectorAll('.hcell'));
}

// Show or hide a farmyard figure and put it on its square. A figure that was hidden
// jumps straight to its square (no sliding in from where it was last time).
function placeSprite(el, at) {
    if (!el) return;
    if (!at) { el.style.display = 'none'; return; }
    const appearing = el.style.display === 'none';
    if (appearing) { el.style.transition = 'none'; el.style.display = ''; }
    el.style.setProperty('--x', at.x);
    el.style.setProperty('--y', at.y);
    if (appearing) { void el.offsetWidth; el.style.transition = ''; }
}

// The wood / stone / fiber you've gathered, and the Tend / Dig switch
function farmToolsHtml() {
    const f = state.farm;
    const res = Object.entries(RESOURCES).map(([k, r]) => `<span class="res-chip" title="${r.name}">${r.icon} <b>${f.res[k] || 0}</b> ${r.name}</span>`).join('')
        + `<span class="res-chip" title="Compost: made by refilling park troughs. Each new planting uses 1 and grows ${Math.round((COMPOST.growBoost - 1) * 100)}% faster.">🟫 <b>${f.compost || 0}</b> Compost</span>`;
    return `<div class="farm-tools">
        <div class="res-row">${res}</div>
        <div class="mode-row">
            <button class="mode-btn ${f.mode === 'tend' ? 'on' : ''}" onclick="setFarmMode('tend')">🧺 Tend</button>
            <button class="mode-btn ${f.mode === 'dig' ? 'on' : ''}" onclick="setFarmMode('dig')">⛏️ Dig <small>${f.beds.length}/${maxFields()}</small></button>
            <button class="mode-btn ${f.mode === 'build' ? 'on' : ''}" onclick="setFarmMode('build')">🔨 Build</button>
        </div>
        ${f.mode === 'build' ? `<div class="craft-row">${Object.entries(CRAFTS).map(([k, c]) => `
            <button class="craft-btn ${f.craft === k ? 'on' : ''} ${canAfford(c.cost) ? '' : 'poor'}" onclick="chooseCraft('${k}')">
                <span class="craft-icon">${k === 'greenhouse' && greenhouseBlocked() ? '🔒' : c.icon}</span><b>${c.name}</b><small>${k === 'greenhouse' && greenhouseBlocked() ? 'Farm mastery 5' : costText(c.cost)}</small>
            </button>`).join('')}</div>` : ''}
        </div>`;
}

/* =========================================================================
   🏡 THE HOMESTEAD ON THE PARK MAP (v2.29.0)
   The farmyard used to be its own screen. Now it's drawn right on the park
   map, at the bottom of the valley (HOME_ORIGIN in js/data.js). The park
   squares under it are kept as 'brush' so park tools, guests and creatures
   leave them alone, and a tap there is handed to tapHome() with farmyard
   squares (x, y measured from the farmyard's top-left corner).

   There's only one Keeper. While they work on the farm (keeperAtHome),
   their park figure is hidden; any park chore brings them back.
   The farm panel (seeds, pantry, Pip...) is still a pop-up: 🏡 on the farm bar.
   ========================================================================= */
let keeperAtHome = false;

// Is this park square part of the farmyard?
function isHomeSquare(x, y) {
    return x >= HOME_ORIGIN.x && y >= HOME_ORIGIN.y && x < HOME_ORIGIN.x + HOMESTEAD.w && y < HOME_ORIGIN.y + HOMESTEAD.h;
}

// Keep the farmyard's park squares as 'brush' (nobody builds, walks or fences there)
function fenceOffHomestead() {
    for (let y = 0; y < HOMESTEAD.h; y++) for (let x = 0; x < HOMESTEAD.w; x++) {
        const t = state.grid[HOME_ORIGIN.y + y][HOME_ORIGIN.x + x];
        t.type = 'brush'; t.foodLevel = 0; t.litter = 0;
    }
}

// Lay the 🛤️ Farm Lane's squares (older saves had brush there)
function layFarmLane() {
    for (let y = 0; y < GRID_SIZE.h; y++) for (let x = 0; x < GRID_SIZE.w; x++) {
        if (isLaneSquare(x, y)) { const t = state.grid[y][x]; t.type = 'lane'; t.foodLevel = 0; t.litter = 0; }
    }
}

// A tap on the farmyard, from the park map
function tapHomeFromPark(x, y) {
    const fx = x - HOME_ORIGIN.x, fy = y - HOME_ORIGIN.y;
    if (keeperAtHome) { tapHome(fx, fy); return; }
    // Not on the farm yet: the tap joins the to-do list, and the Keeper walks down the
    // Farm Lane (once) and starts on the list when they get there
    const heading = keeper && keeper.task && keeper.task.kind === 'farm';
    tapHome(fx, fy);
    if (!heading && !keeperAtHome && homeJobs.length) walkDownLane(null);
}

// Send the park Keeper down the 🛤️ Farm Lane. "then" is a farmyard square to tap on arrival.
function walkDownLane(then) {
    if (keeper && sendKeeper({ kind: 'farm', x: LANE.end.x, y: LANE.end.y, then: then || null }, true)) {
        keeperFollow = false;           // you're looking at the farm: let the camera stay there
        if (keeper.route.length) logMessage('🛤️ The Keeper heads down the Farm Lane to the Homestead...');
        return true;
    }
    keeperToHome();                          // no way down the lane (or no Keeper yet): hop straight there
    if (then) tapHome(then.x, then.y);
    return false;
}
// Called by the park Keeper when they reach the bottom of the lane
function arriveAtFarm(task) {
    keeperToHome();
    if (task.then) tapHome(task.then.x, task.then.y);
}

// The Keeper steps off the lane into the farmyard: their park figure hides, the farm one appears
function keeperToHome() {
    if (keeperAtHome) return;
    keeperAtHome = true;
    const gateIn = { x: 0, y: LANE.row - HOME_ORIGIN.y };      // the farmyard square at the end of the lane
    homeKeeper = homeWalkable(gateIn.x, gateIn.y) ? { ...gateIn, facing: 'right' } : { ...HOMESTEAD.door, facing: 'right' };
    if (keeper) { keeper.x = LANE.end.x; keeper.y = LANE.end.y; keeper.t = 0; }   // back up from here later
    const el = $('keeper-el');
    if (el) el.classList.add('at-home');
    if (keeper) { keeper.route = []; keeper.task = null; if (typeof showKeeperTarget === 'function') showKeeperTarget(null); }
    renderHomeLayer();
    runHomeJobs();                           // anything tapped on the way down the lane
}
// ...and back up to the park (they reappear where they left off)
function keeperBackToPark() {
    if (!keeperAtHome) return;
    keeperAtHome = false;
    clearHomeJobs();
    const el = $('keeper-el');
    if (el) el.classList.remove('at-home');
    renderHomeLayer();
}
function lookAtKeeper() {
    if (!keeper) return;
    const r = viewportRect();
    glideView(r.width / 2 - (keeper.x + 0.5) * TILE * view.scale, r.height / 2 - (keeper.y + 0.5) * TILE * view.scale);
}

// Glide the camera down to the farm, and send the Keeper there (down the lane)
function goToHomestead() {
    if (farmOpen) closeFarm();
    ensureYard(state.farm);
    if (!keeperAtHome) walkDownLane(null);
    const r = viewportRect();
    const cx = HOME_ORIGIN.x + HOMESTEAD.w / 2, cy = HOME_ORIGIN.y + HOMESTEAD.h / 2;
    glideView(r.width / 2 - cx * TILE * view.scale, r.height / 2 - cy * TILE * view.scale);
    playSound('build');
    if (!state.farm.seenOnMap) {
        state.farm.seenOnMap = true;       // only explain it the first time
        logMessage('🏡 This is your Homestead! Tap the farmyard and the Keeper walks over. Use the farm bar for Tend, Dig, Build and seeds.');
    }
}

// Draw (or redraw) the farmyard on the park map
function renderHomeLayer() {
    const layer = $('home-layer');
    if (!layer || !state.farm || !state.farm.yard) return;
    layer.style.left = `${HOME_ORIGIN.x * TILE}px`;
    layer.style.top = `${HOME_ORIGIN.y * TILE}px`;
    if (!homeKeeper) homeKeeper = { ...HOMESTEAD.door, facing: 'right' };
    if (!homeCells || !homeCells[0] || !layer.contains(homeCells[0])) buildHomeLayer(layer);
    const W = HOMESTEAD.w;
    homeCells.forEach((btn, i) => {
        const x = i % W, y = (i - x) / W;
        const look = homeCellLook(x, y), key = look.cls + '|' + look.inner;
        if (btn._look === key) return;            // nothing new on this square: leave it alone
        btn._look = key;
        btn.className = look.cls;
        btn.innerHTML = look.inner;
        btn.setAttribute('aria-label', look.label);
    });
    placeHomeKeeper();
    placeSprite($('hpip'), pipStandAt());
}

// Is any of the farmyard on screen? (the farm bar only shows then)
function homesteadInView() {
    if (typeof viewportRect !== 'function') return false;
    const r = viewportRect();
    const left = view.tx + HOME_ORIGIN.x * TILE * view.scale, top = view.ty + HOME_ORIGIN.y * TILE * view.scale;
    const right = left + HOMESTEAD.w * TILE * view.scale, bottom = top + HOMESTEAD.h * TILE * view.scale;
    // The middle of the screen is on (or right next to) the farmyard
    const pad = 2 * TILE * view.scale, cx = r.width / 2, cy = r.height / 2;
    return cx > left - pad && cx < right + pad && cy > top - pad && cy < bottom + pad;
}

// The farm bar: Tend / Dig / Build, what you're planting or building, and 🏡 for the full farm panel
let homeBarShown = null;
function updateHomeBar() {
    const bar = $('home-bar');
    if (!bar || !state.farm) return;
    const show = homesteadInView() && !farmOpen;
    if (show !== homeBarShown) {
        bar.classList.toggle('show', show);
        $('app').classList.toggle('at-farm', show);        // hides the park's build icons (see "at-farm" in style.css)
        homeBarShown = show;
    }
    if (!show) return;
    const f = state.farm;
    const pick = f.mode === 'build' ? CRAFTS[f.craft].icon : CROPS[f.seed] ? CROPS[f.seed].icon : '🌱';
    const pickName = f.mode === 'build' ? CRAFTS[f.craft].name : CROPS[f.seed] ? CROPS[f.seed].name : 'Seeds';
    const html = `
        <button class="hb-mode ${f.mode === 'tend' ? 'on' : ''}" onclick="setFarmMode('tend')">🧺<span>Tend</span></button>
        <button class="hb-mode ${f.mode === 'dig' ? 'on' : ''}" onclick="setFarmMode('dig')">⛏️<span>Dig ${f.beds.length}/${maxFields()}</span></button>
        <button class="hb-mode ${f.mode === 'build' ? 'on' : ''}" onclick="setFarmMode('build')">🔨<span>Build</span></button>
        <button class="hb-pick" onclick="openFarm('plant')" title="Change what you plant or build">${pick}<span>${pickName} ▾</span></button>
        <button class="hb-farm" onclick="openFarm('pantry')" title="Pantry, Pip, beehive and more">🏡<span>Farm</span></button>`;
    if (bar.innerHTML !== html) bar.innerHTML = html;
}

/* =========================================================================
   THE TRAVEL MAP 🗺️
   Three stops: the park, the Homestead and the Wildlands trailhead.
   ========================================================================= */
function openTravel() {
    if (menuOpen) return;
    const here = expeditionOpen ? 'wildlands' : (farmOpen || keeperAtHome) ? 'homestead' : 'park';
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
    if (key === 'park') { if (farmOpen) closeFarm(); if (expeditionOpen && !exp) closeExpedition(); keeperBackToPark(); lookAtKeeper(); return; }
    if (key === 'homestead') { if (expeditionOpen && !exp) closeExpedition(); if (farmOpen) closeFarm(); goToHomestead(); return; }
    if (key === 'wildlands') { if (farmOpen) closeFarm(); if (!expeditionOpen) openExpedition(); }
}

function devGiveHoney() {
    state.farm.pantry.honey += 5;
    renderFarm();
    devDone('🍯 +5 honey drops in the pantry');
}

function devGrowFarm() {
    state.farm.beds.forEach(b => { if (b.crop) { b.watered = true; b.grown = CROPS[b.crop].grow; } });
    renderFarm();
    devDone('🌾 Every planted crop is ripe');
}
