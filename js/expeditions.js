/* =========================================================================
   MYTHIC MENAGERIE: EXPEDITIONS
   The Wildlands Trailhead (the old Explorer's Tent): packing for a trip, meeting a creature face to face
   (the trust-and-nerve encounter), coming home, and placing what you
   befriended. The map you walk around on lives in js/wildlands.js.

   Loaded by index.html in this order: data, core, draw, park, expeditions,
   homestead, ui. All of them share their names with each other, so any
   file's functions can call any other's once the page has loaded.
   ========================================================================= */

/* =========================================================================
   EXPEDITIONS 🏕️
   Walk to the Wildlands Trailhead, pack a bag, and head into the Wildlands
   to befriend a wild creature.

   A trip moves through "phases". Game makers call this a state machine:
     'explore'   walking around the Wildlands map (js/wildlands.js)
     'encounter' face to face with the creature
     'naming'    you befriended it, now give it a name
     'result'    back home, counting up what you found
   The packing screen shows when there is no trip yet (exp === null).
   ========================================================================= */

const destOf = key => DESTINATIONS[key] || DESTINATIONS.dunes;
// "Dune Jackalope", "Moonlit Fairy"...
function variantName(species, golden) {
    const d = WILD_SPECIES[species] || Object.values(DESTINATIONS).find(d => d.species === species);
    return d ? `${golden ? d.variant.rare : d.variant.wild} ${species}` : species;
}
/* ----- Who you meet on a trip -----
   rosterOf: every species in a zone, with the Explorer rank each needs.
   pickWildSpecies: rolls one, favoring the zone's own species and anyone awake now.
   wildDest: the zone's settings with that species' own words and numbers on top. */
function rosterOf(key) {
    const D = DESTINATIONS[key];
    return [{ species: D.species, rank: D.rank, weight: 3 },
        ...Object.entries(WILD_SPECIES).filter(([, w]) => w.dest === key && !w.legend).map(([species, w]) => ({ species, rank: w.rank, weight: w.weight }))];
}
function pickWildSpecies(key) {
    if (clueFor(key)) return clueFor(key);        // 🔎 Fern's clue leads you straight to it (js/requests.js)
    const list = rosterOf(key).filter(r => explorerRank() >= r.rank)
        .map(r => ({ ...r, weight: r.weight * (speciesAwake(r.species) ? 1 : 0.3) * seasonWildWeight(r.species) }));   // 🌸 in-season creatures turn up more
    let roll = Math.random() * list.reduce((s, r) => s + r.weight, 0);
    for (const r of list) { roll -= r.weight; if (roll <= 0) return r.species; }
    return list[0].species;
}
function wildDest(key, species) {
    const D = DESTINATIONS[key];
    const w = WILD_SPECIES[species];
    if (!w || D.species === species) return D;
    return { ...D, ...w, species, art: speciesArt(species), words: { ...D.words, ...w.words }, moods: w.moods || D.moods };
}

function speciesArt(species) {
    const def = CREATURES.find(c => c.name === species);
    return def ? def.art : 'jackalope';
}

let exp = null;                  // the trip in progress. Not saved: closing the game cancels it (and refunds the supplies)
let expeditionOpen = false;      // pauses the park, like the main menu
let packing = { water: EXPEDITION.startWater, carrots: EXPEDITION.startCarrots, dest: 'dunes', companion: null };
let placingCatch = false;        // true while the next tap on the map places a caught creature
let devFreeTrips = false;

const rnd = n => Math.floor(Math.random() * n);
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));   // "king moves" distance

// Appeal of a creature caught in the wild (a bit more than a shop one)
function wildAppeal(def, c) {
    const t = TRAITS[c.trait] ? TRAITS[c.trait].appeal : 1;    // its personality trait
    if (c.bred) return Math.round(def.appeal * (1 + BREEDING.bredBonus + (c.golden ? BOND.goldenBred : 0)) * t);
    if (!c.wild) return def.appeal;
    return Math.round(def.appeal * (1 + (c.golden ? EXPEDITION.goldenBonus : EXPEDITION.wildBonus)) * t);
}
function explorerRank() { return 1 + Math.floor(state.explorer.xp / EXPEDITION.xpPerRank); }

/* ----- The trailhead on the park map -----
   It used to be the Explorer's Tent. The square keeps the type 'tent' so
   old saves load without changes; only the picture and the words changed. */
// Every park gets one trailhead. New parks put it next to the gate; older saves get it on the nearest free square.
function ensureTent() {
    let has = false;
    forEachTile(t => { if (t.type === 'tent') has = true; });
    if (has) return;
    const spots = [TENT_POS, ...[{ x: 0, y: 9 }, { x: 1, y: 5 }, { x: 1, y: 9 }, { x: 0, y: 4 }, { x: 0, y: 10 }, { x: 0, y: 3 }, { x: 0, y: 11 }].map(shiftPos)];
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
    stopWild();
    $('expedition').classList.remove('woods', 'snow', 'ember', 'coast');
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
    return (noWaterNeeded() ? 0 : packing.water * EXPEDITION.waterPrice) + Math.max(0, packing.carrots - ownedLures(packing.dest)) * EXPEDITION.carrotPrice;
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
    if (!noWaterNeeded() && packing.water < 12) warnings.push('💧 That\'s not much water. The dunes are thirsty work!');
    const D = destOf(packing.dest);
    if (packing.carrots === 0) warnings.push(`${D.lure.name === 'Carrots' ? '🥕' : '🍯'} No ${D.lure.name.toLowerCase()}. Winning a ${D.species.toLowerCase()}'s trust will be slow.`);
    if (state.money < cost) warnings.push(`💸 You need $${cost} but have $${state.money.toLocaleString()}. Pack a little less.`);
    const waiting = state.carrier.length
        ? `<div class="exp-warn">🐾 <b>${state.carrier[0].nickname}</b> is still waiting in the carrier. Tap <b>Place</b> at the top of the park map.</div>` : '';
    $('exp-body').innerHTML = `
        <div class="exp-card">
            <button class="farm-close" onclick="closeExpedition()" aria-label="Back to the park">✕</button>
            <button class="travel-btn" onclick="openTravel()">🗺️ Travel</button>
            <h2>🧭 Wildlands Trailhead</h2>
            ${levelBadge()}
            <div class="exp-rank">Explorer rank ${explorerRank()} · ${e.trips} trip${e.trips === 1 ? '' : 's'} · ${xpIn}/${EXPEDITION.xpPerRank} XP to the next rank
                <div class="xpbar"><i style="width:${xpIn}%"></i></div>
                ${nextRankPrize()}</div>
            <div class="exp-time">${WILD_TIMES[wildTime()].icon} <b>${WILD_TIMES[wildTime()].name}</b> in the Wildlands. ${WILD_TIMES[wildTime()].note}</div>
            <h3>Where to?</h3>
            ${Object.entries(DESTINATIONS).sort((a, b) => a[1].rank - b[1].rank).map(([key, dd]) => {
                const locked = explorerRank() < dd.rank;
                const chosen = packing.dest === key;
                return `<button class="exp-dest ${dd.theme || ''} ${chosen ? 'chosen' : ''} ${locked ? 'locked' : ''}" onclick="chooseDest('${key}')">
                    <div class="pic">${art(dd.art)}</div>
                    <div><small class="zone-no">Zone ${dd.zone}</small><b>${dd.icon} ${dd.name}</b>${locked ? '' : zoneMasteryTag(key)}${!locked && !speciesAwake(dd.species) ? `<span class="exp-naptime">💤 ${dd.species}s are napping at this hour.</span> ` : ''}${locked ? `🔒 Opens at Explorer rank ${dd.rank}. Every trip earns XP.` : chosen ? dd.blurb : ''}${locked ? '' : rosterLine(key) + legendNote(key) + clueNote(key)}</div>
                </button>`;
            }).join('')}
            ${waiting}
            <h3>Pack your bag</h3>
            ${noWaterNeeded()
                ? `<div class="pack-row"><span class="pic">${art('water')}</span>
                    <div><b>Water</b><small>🏅 A ${FINDS.title} knows every hidden spring. No water needed!</small></div>
                    <span class="owned">✓ Free</span></div>`
                : stepperRow('water', 'water', 'Water', `$${EXPEDITION.waterPrice} each · 1 per step, 2 on ${D.tiles.dune.toLowerCase()}`, packing.water)}
            ${stepperRow('carrots', D.lure.art, D.lure.name, (ownedLures(packing.dest) ? `${bagLures(packing.dest) ? `🎒 ${bagLures(packing.dest)} in your bag, ` : ''}${pantryLures(packing.dest) ? `🧺 ${pantryLures(packing.dest)} in the pantry, ` : ''}then ` : '') + `$${EXPEDITION.carrotPrice} each · ${D.lure.note}`, packing.carrots)}
            <div class="pack-row">
                <span class="pic">${art('lantern')}</span>
                <div><b>Lantern</b><small>Clears the fog 2 squares away instead of 1. Yours to keep.</small></div>
                ${e.lantern ? '<span class="owned">✓ Owned</span>' : `<button class="mini-btn" onclick="buyLantern()">$${EXPEDITION.lanternPrice}</button>`}
            </div>
            ${companionPicker()}
            ${warnings.map(w => `<div class="exp-warn">${w}</div>`).join('')}
            <div class="exp-note">The park pauses while you're away.${devFreeTrips ? ' <b>DEV: free trips on.</b>' : ''}</div>
            <div class="set-off-bar"><button class="big-btn" ${state.money < cost ? 'disabled' : ''} onclick="setOff()">${D.icon} Set off · ${cost ? '$' + cost : 'Free'}</button></div>
        </div>`;
}

/* ----- Companions -----
   Any hatched creature of yours whose species has a companionSkill can come along.
   packing.companion holds its id (null = going alone). */
function companionChoices() {
    return state.creatures.filter(c => !(c.hatchIn > 0) && !c.escaped && CREATURES.find(d => d.name === c.name)?.companionSkill);
}
function companionFor(id) {
    const c = state.creatures.find(x => x.id === id);
    const def = c && CREATURES.find(d => d.name === c.name);
    if (!def || !def.companionSkill) return null;
    return { id: c.id, name: c.nickname || def.name, species: def.name, art: def.art, skill: def.companionSkill, mult: skillMult(c), bond: bondLevel(c) };
}
function chooseCompanion(id) {
    packing.companion = packing.companion === id ? null : id;
    playSound('build');
    renderPacking();
}
function companionPicker() {
    const list = companionChoices();
    if (!list.length) {
        return `<div class="pack-row team"><span class="pic">🐾</span>
            <div><b>Companion</b><small>One of your creatures can come along and help calm wild ones. Gnomes, Jackalopes, Fairies, Unicorns, Yetis, Frostlings, Cinder Beetles, Shellsprites and Hobs can. Fierce creatures need one. For now, it's just you.</small></div><span></span></div>`;
    }
    if (packing.companion && !list.some(c => c.id === packing.companion)) packing.companion = null;
    const rows = list.slice(0, 8).map(c => {
        const def = CREATURES.find(d => d.name === c.name), sk = COMPANION_SKILLS[def.companionSkill];
        return `<button class="buddy-pick ${packing.companion === c.id ? 'chosen' : ''}" onclick="chooseCompanion(${c.id})">${art(def.art)}<b>${c.nickname || def.name}</b><small>${sk.icon} ${sk.name}</small></button>`;
    }).join('');
    return `<div class="pack-buddies"><b>🐾 Companion</b> <small>Tap one to bring it along (once per meeting it uses its skill).</small><div class="buddy-row">${rows}</div></div>`;
}
function companionButton() {
    const c = exp.companion, sk = c && COMPANION_SKILLS[c.skill];
    if (!sk) return '';
    return `<button class="buddy-btn" onclick="encAct('buddy')" ${exp.enc.buddyUsed ? 'disabled' : ''}>${sk.icon} ${c.name}: ${sk.name}<small>${exp.enc.buddyUsed ? 'Used for this meeting' : 'Your companion helps'}</small></button>`;
}

// "Also here: 🦎 Glassback Skink · 🔒 Wisp (rank 3)" under a zone's name
function rosterLine(key) {
    const extra = rosterOf(key).slice(1);
    if (!extra.length) return '';
    const bits = extra.map(r => {
        const def = CREATURES.find(c => c.name === r.species);
        return explorerRank() >= r.rank ? `${def.emoji} ${r.species}${speciesAwake(r.species) ? '' : ' 💤'}${speciesInSeason(r.species) ? ` ${seasonOf().icon}` : ''}` : `🔒 ${r.species} (rank ${r.rank})`;
    });
    return `<span class="exp-also">Also here: ${bits.join(' · ')}</span>`;
}

// What the next Explorer rank brings (shown under the XP bar)
function nextRankPrize() {
    const next = explorerRank() + 1;
    const prizes = [];
    Object.values(DESTINATIONS).filter(dd => dd.rank === next).forEach(dd => prizes.push(`${dd.icon} ${dd.name}`));
    Object.entries(WILD_SPECIES).filter(([, w]) => w.rank === next).forEach(([s]) => prizes.push(`${CREATURES.find(c => c.name === s).emoji} ${plural(s)}`));
    const seeds = seedsAtRank(next);
    if (seeds.length) prizes.push(`🌱 seeds: ${seedNames(seeds)}`);
    if (HIVE.explorerRank === next) prizes.push('🐝 beekeeping');
    if (POT.explorerRank === next) prizes.push('🍲 Savory Bites recipe');
    return prizes.length ? `<div class="rank-prize">Next rank: ${prizes.join(' · ')}</div>` : '';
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
    if (packing.water < 1 && !noWaterNeeded()) { playSound('error'); return; }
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
    const D = wildDest(packing.dest, legendSpecies(packing.dest, pickWildSpecies(packing.dest)));   // 🐉 a legend, if one is waiting
    exp = makeZone(D);
    exp.destKey = packing.dest;
    exp.D = D;
    packFeast(exp);
    $('expedition').classList.remove('woods', 'snow', 'ember', 'coast');
    if (exp.D.theme) $('expedition').classList.add(exp.D.theme);
    exp.companion = companionFor(packing.companion);       // one of your creatures, coming along
    exp.freeWater = noWaterNeeded();       // 🏅 all secrets found: walk as far as you like
    exp.water = exp.freeWater ? 0 : packing.water;
    exp.carrots = packing.carrots;
    exp.found = { glass: 0, fossil: 0, bone: 0 };
    placeBone(exp, packing.dest);       // 🦴 sometimes an ancient bone is hidden out there
    exp.phase = 'explore';
    exp.bolts = 0;
    exp.caught = null;
    exp.enc = null;
    exp.hint = exp.D.words.start + (exp.bonePlaced ? ' <b>🦴 Something old glints out there in the distance...</b>' : '');
    revealAround();
    zoneShortcut(exp);       // 🏅 a mastered zone: you know where to look
    renderExplore();
    startWild();
    playSound('unlock');
}

/* ----- Encounter: befriending the jackalope -----
   Trust (fill it to win) and Nerve (fill it and it bolts).
   Its mood each turn hints at what will work:
     curious  (ears up)        humming works well
     sniffing (nose twitching) carrots work extra well
     nervous  (thumping)       go slow: sit still */

function startEncounter() {
    const d = exp;
    stopWalking();
    d.phase = 'encounter';
    markSeen(d.D.species);           // it goes in the field journal
    clueMet(d.D.species);            // 🔎 and a clue about it is used up
    if (!d.enc) {
        // A creature you found napping starts a little calmer
        // ...and one that heard you stomping up starts jumpier
        const noisy = Math.round((d.noise || 0) * EXPEDITION.noiseNerve);
        // ...and one that just ate your bait is calmer (used up once you meet)
        const fed = Math.min((d.baitFed || 0) * EXPEDITION.baitCalm, EXPEDITION.baitCalmMax);
        d.baitFed = 0;
        const nerve = clamp(d.D.nerveStart - (d.drowsy ? 10 : 0) + noisy - fed, 0, 99);
        let intro = noisy >= 10 ? `👂 It heard you coming and looks jumpy (<b>+${noisy} nerve</b>). ` : d.drowsy ? '💤 It blinks awake, still sleepy. ' : '';
        if (fed) intro = `😋 Its tummy is full of your ${d.D.lure.one}s (<b>-${fed} nerve</b>). ` + intro;
        d.enc = { trust: d.trustCarry || 0, nerve, mood: 'curious', msg: intro + d.D.words.appear, fierce: !!d.D.fierce };
        d.trustCarry = 0;
    } else {
        d.enc.msg = `The ${d.D.species.toLowerCase()} turns back to you. It remembers you.`;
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
    const sp = d.D.species;      // for the likes and dislikes on the buttons (js/puzzles.js)
    $('exp-body').innerHTML = `
        <div class="exp-card ${anim === null ? '' : 'still'}">
            <h2>${d.D.icon} A wild ${d.D.species.toLowerCase()}!</h2>
            ${d.creature && TRAITS[d.creature.trait] ? `<div class="enc-trait">${TRAITS[d.creature.trait].icon} ${TRAITS[d.creature.trait].name}</div>` : ''}${e.fierce ? `<div class="enc-trait fierce">🔥 ${d.feastKey ? 'Wary legend · offer the feast' : `Fierce · ${d.companion ? 'ask your companion for help' : 'needs a companion to calm it'}`}</div>` : ''}
            <div class="enc-scene ${d.D.theme || ''} ${anim || ''}">
                <div class="enc-burrow">${art(d.D.tiles.burrow)}</div>
                <div class="enc-jack mood-${e.mood}" id="enc-jack">${art(d.D.art)}<span class="enc-bubble">${m.icon}</span></div>
                ${d.companion ? `<div class="enc-buddy">${art(d.companion.art)}</div>` : ''}
            </div>
            <div class="enc-mood">${m.text}</div>
            <div class="meter trust"><span>💛 Trust</span><div><i style="width:${e.trust}%"></i></div><b>${Math.round(e.trust)}</b></div>
            <div class="meter nerve"><span>💨 Nerve</span><div><i style="width:${e.nerve}%"></i></div><b>${Math.round(e.nerve)}</b></div>
            ${e.puzzle ? puzzlePanel(e.puzzle) : `<div class="enc-msg">${e.msg}</div>
            <div class="enc-actions">
                ${puzzleButton()}
                <button onclick="encAct('carrot')" ${d.carrots ? '' : 'disabled'}>${art(d.D.lure.art)} Offer a ${d.D.lure.one}<small>${d.carrots} left · ${tasteTag(sp, 'carrot', 'big trust')}</small></button>
                <button onclick="encAct('sit')">🤫 Sit still<small>${tasteTag(sp, 'sit', 'Safe · calms it down')}</small></button>
                <button onclick="encAct('hum')">🎵 Hum a tune<small>${tasteTag(sp, 'hum', 'A gamble')}</small></button>
                <button class="finish" onclick="encAct('reach')">🤲 Reach out<small>Catch it! Needs high trust</small></button>
                ${feastButton()}
                ${companionButton()}
                <button onclick="leaveEncounter()">↩️ Back away<small>Return to the map</small></button>
            </div>`}
            <div class="exp-dev">DEV: <button onclick="devFullTrust()">Trust 100</button></div>
        </div>`;
}

function encAct(action) {
    const d = exp, e = d.enc;
    if (!e || d.phase !== 'encounter' || e.puzzle) return;
    const trustBefore = e.trust;
    const mood = e.mood;
    let anim = '';
    if (action === 'carrot') {
        if (!d.carrots) return;
        d.carrots--;
        const taste = actionTaste(e, d.D.species, 'carrot');       // 🧩 likes, dislikes and repeats
        const gain = Math.round((mood === 'sniffing' ? 35 : 22) * taste.mult);
        e.trust += gain; e.nerve += taste.nerve - 10;
        e.msg = d.D.lure.one === 'carrot'
            ? (mood === 'sniffing' ? `🥕 Crunch crunch! It gobbles the carrot. <b>+${gain} trust</b>` : `🥕 It nibbles the carrot. <b>+${gain} trust</b>`)
            : d.D.lure.one === 'honey drop'
            ? (mood === 'sniffing' ? `🍯 Mmm! It zips over and slurps the honey. <b>+${gain} trust</b>` : `🍯 It takes a tiny sip of honey. <b>+${gain} trust</b>`)
            : (mood === 'sniffing' ? `😋 Chomp! It gobbles the ${d.D.lure.one} right up. <b>+${gain} trust</b>` : `😋 It takes a careful bite of the ${d.D.lure.one}. <b>+${gain} trust</b>`);
        e.msg += taste.note;
        playSound('coin');
    } else if (action === 'sit') {
        // Sitting still used to win every meeting on its own. Now it works less each time in a row.
        const taste = actionTaste(e, d.D.species, 'sit');
        const calm = PUZZLE_RULES.repeat[Math.min(e.streak, PUZZLE_RULES.repeat.length - 1)];
        const gain = Math.round((mood === 'nervous' ? 8 : 12) * taste.mult);
        e.trust += gain; e.nerve += taste.nerve - Math.round(18 * calm) + (calm ? 0 : 6);
        e.msg = (gain ? `🤫 You sit very still. It relaxes a little. <b>+${gain} trust</b>` : '🤫 You sit very still. It yawns and looks around for something to do.') + taste.note;
        playSound('build');
    } else if (action === 'hum') {
        const chance = Math.min(0.95, (mood === 'curious' ? 0.8 : mood === 'sniffing' ? 0.55 : 0.25) * d.D.humChance);
        const taste = actionTaste(e, d.D.species, 'hum');
        e.nerve += taste.nerve;
        if (Math.random() < chance) {
            const gain = Math.round(25 * taste.mult);
            e.trust += gain; e.nerve -= 5;
            e.msg = `🎵 ${d.D.hum}. <b>+${gain} trust</b>${taste.note}`;
            playSound('unlock');
        } else {
            e.nerve += 30;
            e.msg = '🎵 Eek! It does NOT like that tune. <b>+30 nerve</b>' + taste.note;
            playSound('error'); anim = 'shake';
        }
    } else if (action === 'buddy') {
        const c = d.companion, sk = c && COMPANION_SKILLS[c.skill];
        if (!sk || e.buddyUsed) return;
        e.buddyUsed = true;
        const m = c.mult || 1;                       // 💞 a closer bond = a stronger skill
        const trust = Math.round(sk.trust * m), nerve = Math.round(sk.nerve * m);
        e.trust += trust; e.nerve += nerve;
        if (sk.mood) e.mood = sk.mood;
        e.msg = `${sk.icon} <b>${c.name}</b> ${sk.text}.` + (trust ? ` <b>+${trust} trust</b>` : '') + (nerve ? ` <b>${nerve} nerve</b>` : '') + (m > 1 ? ` <i>💞 bond ${c.bond}</i>` : '');
        addBond(state.creatures.find(x => x.id === c.id), BOND.skill);
        if (e.fierce && d.feastKey) e.msg += ` The ${d.D.species.toLowerCase()} watches, but a legend only trusts the ${FEASTS[d.feastKey].name}.`;   // legends need their feast (v2.24.0)
        else if (e.fierce) { e.fierce = false; e.msg += ` The ${d.D.species.toLowerCase()} stops hissing. It's calm now!`; }
        playSound('unlock');
    } else if (action === 'feast') {
        if (!offerFeast(e)) return;
    } else if (action === 'reach' && e.fierce) {
        e.nerve += 25;
        e.msg = `🔥 It hisses and swipes at the air! A fierce creature won't let you close until a companion calms it. <b>+25 nerve</b>`;
        playSound('error'); anim = 'shake';
    } else if (action === 'reach') {
        let chance = e.trust / 100 + (mood === 'curious' ? 0.15 : mood === 'nervous' ? -0.25 : 0);
        if (Math.random() < chance) { befriended(); return; }
        e.nerve += 35; e.trust -= 10;
        e.msg = `🤲 Too soon! It ${d.D.flee}. <b>+35 nerve</b>`;
        playSound('error'); anim = 'shake';
    }
    if (action !== 'sit' && action !== 'buddy' && action !== 'feast') e.nerve += 6;          // it gets antsy the longer this takes
    if (action === 'reach' || action === 'feast') e.last = null;
    settleEncounter(trustBefore, anim);
}

// After every action or puzzle: keep the meters in range, and see if it's friends, gone, or still thinking
function settleEncounter(trustBefore, anim) {
    const e = exp.enc;
    if (e.trust > trustBefore && inHarmony()) {          // 🤝 harmony: a little extra trust every time
        e.trust += HARMONY.trustBonus;
        e.msg += ` <i>🤝 +${HARMONY.trustBonus} harmony</i>`;
    }
    if (e.fierce && e.trust > FIERCE.trustCap) {          // fierce: trust stops here until a companion helps
        e.trust = FIERCE.trustCap;
        e.msg += ' <i>(It won\'t trust you any more until it calms down.)</i>';
    }
    e.trust = clamp(e.trust, 0, 100);
    e.nerve = clamp(e.nerve, 0, 100);
    if (e.trust >= 100) { befriended(); return; }
    if (e.nerve >= 100) { bolt(); return; }
    e.mood = pickMood();
    renderEncounter(anim || '');
}

function befriended() {
    const d = exp;
    d.phase = 'naming';
    d.golden = Math.random() < goldenOdds(d.destKey);       // 🏅 mastery doubles it, ⏱️ and every miss adds a little
    noteGolden(d.golden);
    const name = freshName(d.D.names);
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

/* ----- Coming home ----- */
function headHome() {
    if (!exp || exp.walking) return;
    finishTrip('home');
}

function finishTrip(how) {
    stopWild();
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
    // Lures you didn't use (and bait nobody ate) come home in the bait bag
    const lureCrop = d.D.lure.pantry;
    const leftover = lureCrop ? d.carrots + (d.baits ? d.baits.length : 0) : 0;
    if (leftover > 0) addToBag(lureCrop, leftover);
    unpackFeast(d);          // 🍖 a feast you never offered comes home
    if (d.companion) addBond(state.creatures.find(x => x.id === d.companion.id), BOND.trip);   // 💞 a trip together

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
        updateCreatureButtons();      // shows the new 🧭 2/3 progress
    }
    bringHomeBones(d.found.bone || 0, d.bonePlaced);    // bones always make it home, even on a rescue
    noteZoneTrip(d);         // 🏅 zone mastery (after the catch is counted)
    // 📌 Did this trip do something a request was waiting for?
    noteRequest('treasure', { zone: d.destKey }, glass + fossil);
    if (d.caught) noteRequest('befriend', { zone: d.destKey });
    if (d.companion) noteRequest('together');
    d.phase = 'result';
    saveGame(false);

    const rows = [];
    if (d.caught) rows.push(`<div class="result-row"><span class="pic">${art(d.D.art)}</span><div><b>${d.caught.nickname} the ${variantName(d.caught.species, d.caught.golden)}</b>Waiting in the carrier</div><span class="val">🧺</span></div>`);
    if (glass) rows.push(`<div class="result-row"><span class="pic">${art('glass')}</span><div><b>${zoneWords(d.D).glass} × ${glass}</b>Sold at the gift shop</div><span class="val">+$${glass * EXPEDITION.glassValue}</span></div>`);
    if (fossil) rows.push(`<div class="result-row"><span class="pic">${art('fossil')}</span><div><b>Fossil × ${fossil}</b>Sold to the museum</div><span class="val">+$${fossil * EXPEDITION.fossilValue}</span></div>`);
    if (d.found.bone) rows.push(`<div class="result-row"><span class="pic">${art('bone')}</span><div><b>Ancient bone (${finds().bones}/${FINDS.bonesNeeded})</b>Too special to sell: it's on the cottage shelf</div><span class="val">🦴</span></div>`);
    if (leftover > 0) rows.push(`<div class="result-row"><span class="pic">${art(d.D.lure.art)}</span><div><b>${d.D.lure.name} × ${leftover}</b>Back in your 🎒 bait bag</div><span class="val">🎒</span></div>`);
    rows.push(`<div class="result-row"><span class="pic">🎖️</span><div><b>Explorer XP</b>${rankUp ? `Rank up! You're now rank ${explorerRank()}.` : `Rank ${explorerRank()}`}</div><span class="val">+${xp}</span></div>`);

    const ZW = zoneWords(d.D);
    const title = how === 'rescue' ? `${ZW.rescueIcon} Rescued!` : d.caught ? '🎉 Back with a new friend!' : '🧭 Back at the park';
    const caughtDef = d.caught && CREATURES.find(c => c.name === d.caught.species);
    const penHint = !caughtDef || LEGENDS[d.caught.species] ? 'What a trip!'
        : `What a trip! Build it a cozy pen (${caughtDef.minPen}+ squares${caughtDef.habitat === 'any' ? '' : ` of ${HABITATS[caughtDef.habitat].icon} <b>${HABITATS[caughtDef.habitat].name}</b>`}) and guests will come running.`;
    const intro = how === 'rescue'
        ? `You ran out of water. ${ZW.rescue} carried you home, but half your treasure fell out on the way. (Tip: pack more 💧 water. Rough ground like brambles and snow uses more.)`
        : d.caught ? penHint
        : `No ${d.D.species.toLowerCase()} this time, but the ${ZW.place} will still be there tomorrow.`;
    let unlockNote = '';
    if (d.caught && LEGENDS[d.caught.species]) {
        unlockNote = `<div class="exp-warn">${CREATURES.find(c => c.name === d.caught.species).emoji} <b>The ${d.caught.species} trusts you!</b> Place her in your ${LEGEND_HOMES[LEGENDS[d.caught.species].home].name}, then look for Fern's letter in the park.</div>`;
    } else if (d.caught) {
        const def = CREATURES.find(c => c.name === d.caught.species);
        const need = (def.unlock && def.unlock.count) || 1;
        const have = catchesOf(d.caught.species);
        const parts = [];
        if (firstCatch) parts.push('🔓 Your first catch! <b>Gnomes</b> can now be bought in the shop.');
        if (shopUnlocked) parts.push(`🔓 That's ${need} ${plural(d.caught.species)} caught! You can now buy them in the shop too (wild ones are still free, and guests like them more).`);
        else if (have < need) parts.push(`🧭 ${plural(d.caught.species)} caught: <b>${have}/${need}</b>. Catch ${need - have} more to buy them in the shop.`);
        if (parts.length) unlockNote = `<div class="exp-warn">${parts.join('<br>')}</div>`;
    }
    let rankNote = rankUp && Object.values(DESTINATIONS).some(dd => dd.rank === explorerRank())
        ? `<div class="exp-warn">🗺️ Rank ${explorerRank()}! A new place to explore has opened: <b>${Object.values(DESTINATIONS).find(dd => dd.rank === explorerRank()).name}</b>.</div>` : '';
    // New rank = new seeds to plant at the Cottage
    const newSeeds = rankUp ? seedsAtRank(explorerRank()) : [];
    if (newSeeds.length) {
        rankNote += `<div class="exp-warn">🌱 You brought home new seeds: <b>${seedNames(newSeeds)}</b>. Plant them at the 🏡 Cottage!</div>`;
        logMessage(`🌱 New seeds at the Cottage: ${seedNames(newSeeds)}`);
    }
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
    if (['fence', 'pengate', 'tent', 'restroom', 'entrance', 'broken', 'incubator', 'cottage', 'brush'].includes(tile.type) || isProp(tile.type)) {
        spawnFloatingText(x, y, 'Blocked!', '#ef4444');
        playSound('error');
        return;
    }
    const creature = {
        id: nextEntityId++, name: def.name, emoji: def.emoji, upkeep: def.upkeep,
        x, y, facing: 'left', hunger: 15, thirst: 0, hatchIn: 0, stress: 0,
        isEnclosed: false, enclosureTiles: [],
        wild: !wild.bred, bred: !!wild.bred, nickname: wild.nickname, golden: !!wild.golden,
        sex: wild.sex === 'F' || wild.sex === 'M' ? wild.sex : randomSex(),
        trait: TRAITS[wild.trait] ? wild.trait : randomTrait()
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
    // The pill shows the next park area: tap it for that area's card
    const key = AREA_ORDER.find(k => state.areas[k] === 'owned') || nextArea();
    if (key) openAreaCard(key);
    else toggleParkModal(true);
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
function devFullTrust() {
    if (!exp || !exp.enc) return;
    exp.enc.trust = 100;
    befriended();
}
