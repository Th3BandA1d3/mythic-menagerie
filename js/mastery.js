/* =========================================================================
   MYTHIC MENAGERIE: MASTERY 🏅
   Three kinds of mastery, each from 1 to 5, each with a reward at the top:

   🧭 Wildlands zones   trips there, treasure found, how much of the map you
                        explored, and how many of its species you befriended.
                        Mastery 5: a shortcut (you start the trip knowing where
                        the creature is), twice the chance of a rare variant,
                        and a one-time prize.
   🏞️ Park areas        happy creatures living there, and guests tipping them.
                        Level 5: every level-5 area adds +5% to ticket sales.
   🏡 The farm          follows farm rank. Mastery 5: the Greenhouse, which lets
                        you plant any seed in any season, with no winter slowdown
                        for fields near it.

   All of it is on the 🏅 Mastery page of the field journal.
   Loaded by index.html after bond.js and before ui.js.

   state.mastery = {
     zones: { dunes: { trips, treasure, reveal } },   reveal = best share of a map seen
     areas: { sandy: 120 },                            area points
     prized: { 'zone:dunes': 41 }                      the day each top reward arrived
   }
   ========================================================================= */

function newMastery() { return { zones: {}, areas: {}, prized: {} }; }
function mastery() { if (!state.mastery) state.mastery = newMastery(); return state.mastery; }
function levelFrom(points, levels) {
    let lv = 1;
    levels.forEach((need, i) => { if (points >= need) lv = i + 1; });
    return lv;
}
const masteryDots = lv => '●'.repeat(lv) + '○'.repeat(5 - lv);

/* ----- 🧭 Wildlands zones ----- */
function zoneStats(key) {
    const z = mastery().zones[key] || { trips: 0, treasure: 0, reveal: 0 };
    const roster = rosterOf(key);
    const friends = roster.filter(r => catchesOf(r.species) > 0).length;
    const M = MASTERY.zone;
    const parts = {
        trips: Math.min(z.trips, M.tripsMax) * M.perTrip,
        treasure: Math.min(z.treasure, M.treasureMax) * M.perTreasure,
        species: Math.round(M.species * friends / roster.length),
        explore: Math.round(M.explore * (z.reveal || 0))
    };
    return { z, parts, friends, total: roster.length, points: parts.trips + parts.treasure + parts.species + parts.explore };
}
// A zone you've mastered stays mastered, even when an update adds new species to find there
function zoneMastery(key) { return mastery().prized[`zone:${key}`] !== undefined ? 5 : levelFrom(zoneStats(key).points, MASTERY.zone.levels); }

// finishTrip(): count the trip, its treasure, and how much of the map you saw
function noteZoneTrip(d) {
    const key = d.destKey;
    if (!DESTINATIONS[key]) return;
    const Z = mastery().zones;
    const z = Z[key] || (Z[key] = { trips: 0, treasure: 0, reveal: 0 });
    z.trips++;
    z.treasure += (d.found.glass || 0) + (d.found.fossil || 0) + (d.found.bone || 0);
    let seen = 0, all = 0;
    d.cells.forEach(row => row.forEach(c => { all++; if (c.seen) seen++; }));
    z.reveal = Math.max(z.reveal || 0, all ? Math.round(100 * seen / all) / 100 : 0);
    const after = zoneMastery(key);
    afterMastery('zone', key, z.lv || 1, after);      // z.lv = the level we last told you about
    z.lv = after;
}
// setOff(): the mastery 5 shortcut shows where the creature is
function zoneShortcut(d) {
    if (zoneMastery(d.destKey) < 5 || !d.creature) return;
    for (let y = d.creature.y - 1; y <= d.creature.y + 1; y++) for (let x = d.creature.x - 1; x <= d.creature.x + 1; x++) {
        if (x >= 0 && y >= 0 && x < d.W && y < d.H) d.cells[y][x].seen = true;
    }
    d.hint = `🏅 Zone mastery 5: you know a shortcut! The ${d.D.species.toLowerCase()} is somewhere in the clearing you can already see.`;
}
// befriended(): rare variants are twice as likely in a mastered zone
function rareChance(destKey) {
    return EXPEDITION.goldenChance * (zoneMastery(destKey) >= 5 ? MASTERY.zone.rareMult : 1);
}
// The packing screen: "🏅 ●●○○○" on each zone
function zoneMasteryTag(key) {
    const lv = zoneMastery(key);
    return `<span class="mastery-tag ${lv >= 5 ? 'top' : ''}">🏅 ${masteryDots(lv)}</span>`;
}

/* ----- 🏞️ Park areas ----- */
function areaPoints(key) { return mastery().areas[key] || 0; }
function areaLevel(key) { return levelFrom(areaPoints(key), MASTERY.area.levels); }
function addAreaPoints(key, pts) {
    if (!key || !AREAS[key]) return;
    const before = areaLevel(key);
    const A = mastery().areas;
    A[key] = Math.min(MASTERY.area.levels[4], (A[key] || 0) + pts);
    const after = areaLevel(key);
    if (after > before) afterMastery('area', key, before, after);
}
// Every second: each happy creature makes its area a little more loved
function tickMastery() {
    state.creatures.forEach(c => {
        if (!c.isEnclosed || c.hatchIn > 0 || c.escaped || c.comfort !== 'ok' || c.hunger >= 70) return;
        addAreaPoints(areaOf(c.x, c.y), MASTERY.area.perCreature);
    });
}
// A guest tipped this creature
function noteAreaTip(c) { addAreaPoints(areaOf(c.x, c.y), MASTERY.area.perTip); }
// Tickets: +5% for each park area at level 5 (exactly 1 with none)
function ticketMastery() {
    const top = Object.keys(AREAS).filter(k => areaLevel(k) >= 5).length;
    return 1 + top * MASTERY.area.ticketBonus;
}

/* ----- 🏡 The farm ----- */
function farmMastery() { return levelFrom(farmRank(), MASTERY.farm.ranks); }
function hasGreenhouse() {
    const b = state.farm && state.farm.built;
    return !!b && Object.values(b).some(x => x.k === 'greenhouse');
}
function greenhouseBlocked() {
    return farmMastery() < 5 ? `🔒 The Greenhouse unlocks at farm mastery 5 (farm rank ${MASTERY.farm.ranks[4]}). You're at rank ${farmRank()}.` : '';
}
// No winter slowdown for fields close to a greenhouse
function greenhouseBoost(b) {
    if (!hasGreenhouse() || typeof b.x !== 'number') return 1;
    const s = seasonOf();
    return s.grow < 1 && nearBuilt(b.x, b.y, 'greenhouse', MASTERY.farm.greenhouseRange) ? 1 / s.grow : 1;
}
let farmMasterySeen = null;
function checkFarmMastery() {
    const lv = farmMastery();
    if (farmMasterySeen !== null && lv > farmMasterySeen) afterMastery('farm', 'farm', farmMasterySeen, lv);
    farmMasterySeen = lv;
}

/* ----- Level ups and the top rewards ----- */
function afterMastery(kind, key, before, after) {
    if (after <= before) return;
    const name = kind === 'zone' ? DESTINATIONS[key].name : kind === 'area' ? AREAS[key].name : 'The Homestead';
    logMessage(`🏅 ${name}: mastery ${after}!`);
    playSound('unlock');
    if (after < 5) return;
    const P = mastery().prized, id = `${kind}:${key}`;
    if (P[id] !== undefined) return;
    P[id] = state.day;
    if (kind === 'zone') {
        earnMoney(MASTERY.zone.prize);
        logMessage(`🏅 ${name} mastered! A shortcut, twice the rare variants there, and a $${MASTERY.zone.prize.toLocaleString()} prize from the explorers' club.`);
    } else if (kind === 'area') {
        logMessage(`🏅 ${name} is a guest favorite! Ticket sales +${Math.round(MASTERY.area.ticketBonus * 100)}%.`);
    } else {
        logMessage('🏅 Farm mastered! You can build a 🏡 Greenhouse at the Homestead (🔨 Build): plant any seed in any season.');
    }
}

/* ----- The 🏅 Mastery page in the journal ----- */
function renderMasteryPage() {
    const row = (icon, name, lv, line, prize) => `<div class="loop-link mastery-row ${lv >= 5 ? 'on' : ''}">
        <span class="loop-icons">${icon}</span>
        <div><b>${name} <span class="mastery-dots">${masteryDots(lv)}</span></b><small>${line}</small>${prize ? `<small class="mastery-prize">${prize}</small>` : ''}</div>
        <span class="loop-check">${lv}</span></div>`;
    let html = `<div class="cc-sub">Master each part of the game from 1 to 5. The top level always brings a reward.</div>`;
    html += `<div class="j-biome">🧭 Wildlands zones</div>`;
    html += Object.entries(DESTINATIONS).sort((a, b) => a[1].rank - b[1].rank).map(([key, D]) => {
        if (explorerRank() < D.rank) return row('🔒', D.name, 1, `Opens at Explorer rank ${D.rank}`, '');
        const s = zoneStats(key), lv = levelFrom(s.points, MASTERY.zone.levels);
        return row(D.icon, D.name, lv,
            `${s.z.trips} trips · ${s.z.treasure} treasure${s.z.treasure === 1 ? '' : 's'} · ${Math.round(100 * (s.z.reveal || 0))}% explored · ${s.friends}/${s.total} species befriended`,
            lv >= 5 ? '✨ Shortcut and double rare variants' : 'At 5: a shortcut, double rare variants and a prize');
    }).join('');
    html += `<div class="j-biome">🏞️ Park areas</div>`;
    html += Object.entries(AREAS).filter(([k]) => k === 'greenhollow' || state.areas[k]).map(([key, a]) => {
        const lv = areaLevel(key), next = MASTERY.area.levels[lv];
        return row(a.icon, a.name, lv, lv >= 5 ? 'A guest favorite!' : `${Math.floor(areaPoints(key))}/${next} points · happy creatures here and their tips`,
            lv >= 5 ? `🎟️ Tickets +${Math.round(MASTERY.area.ticketBonus * 100)}%` : `At 5: tickets +${Math.round(MASTERY.area.ticketBonus * 100)}%`);
    }).join('');
    html += `<div class="j-biome">🏡 The farm</div>`;
    const fl = farmMastery();
    html += row('🌾', 'The Homestead', fl, `Farm rank ${farmRank()}${fl < 5 ? ` · next mastery at rank ${MASTERY.farm.ranks[fl]}` : ''}`,
        fl >= 5 ? (hasGreenhouse() ? '🏡 Greenhouse built: any seed, any season' : '🏡 Build your Greenhouse (🔨 Build at the Homestead)') : 'At 5: the Greenhouse (any seed, any season)');
    return html;
}

function devMasteryAll() {
    const M = mastery();
    Object.keys(DESTINATIONS).forEach(k => { M.zones[k] = { trips: 10, treasure: 10, reveal: 1 }; });
    Object.keys(AREAS).forEach(k => { M.areas[k] = MASTERY.area.levels[4]; });
    state.farm.xp = Math.max(state.farm.xp || 0, farmXpFor(MASTERY.farm.ranks[4]));
    toggleDevMenu(false);
    devDone('🏅 Lots of mastery (befriend each zone\'s species for the last points)');
}
