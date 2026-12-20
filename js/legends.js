/* =========================================================================
   MYTHIC MENAGERIE: THE LEGENDS 🐉
   The Dragon of the Cinder Flats (and, next, the Kraken of the Saltglass
   Coast). Each one comes home through one of Fern's lessons (js/story.js):

     1. a top park (4 stars, lots of guests)
     2. a special home: LEGEND_HOMES (a big pen with the right prop inside)
     3. a feast cooked at the Homestead pot: FEASTS
     4. a trip to its zone with the feast in your pack. With everything
        ready, you meet the legend instead of the zone's usual creatures.
        The feast is a special button in the encounter: it calms the legend
        (like a companion does for a fierce creature) and wins lots of trust.

   Loaded by index.html after story.js and before ui.js.
   state.farm.feasts = { dragonsFeast: 1 }   feasts in the pantry
   ========================================================================= */

// Fern's lesson tasks for the legends (see STORY_CHECKS in js/story.js)
Object.assign(STORY_CHECKS, {
    stars40:   () => [state.rating, 4],
    guests600: () => [state.totalGuests, 600],
    roost:     () => [legendHomeReady('roost') ? 1 : 0, 1],
    dfeast:    () => [feastMade('dragonsFeast'), 1],
    dragon:    () => [catchesOf('Dragon'), 1],
    selkie:    () => [catchesOf('Selkie'), 1],
    lagoon:    () => [legendHomeReady('lagoon') ? 1 : 0, 1],
    kfeast:    () => [feastMade('deepseaFeast'), 1],
    kraken:    () => [catchesOf('Kraken'), 1]
});

function feastsOf() {
    const f = state.farm;
    if (!f.feasts) f.feasts = {};
    return f.feasts;
}
function feastCount(key) { return feastsOf()[key] || 0; }
// How many you've ever cooked (a packed or eaten feast still counts for Fern's lesson)
function feastMade(key) {
    const made = (state.farm.feastsMade || {})[key] || 0;
    const ate = catchesOf(Object.keys(LEGENDS).find(n => LEGENDS[n].feast === key));
    return Math.max(made, feastCount(key), ate);
}
// Which legends' recipes you know: their lesson is the one you're on (or done)
function feastKnown(key) {
    const i = STORY.findIndex(l => l.key === FEASTS[key].lesson);
    return i !== -1 && story().at >= i;
}
// Enough in the pantry for this recipe?
function feastMissing(key) {
    const p = state.farm.pantry, need = FEASTS[key].needs;
    return Object.keys(need).filter(k => (p[k] || 0) < need[k]);
}
function cookFeast(key) {
    const F = FEASTS[key], f = state.farm;
    if (!f.pot || !feastKnown(key)) return;
    const missing = feastMissing(key);
    if (missing.length) {
        farmToast(`${F.icon} You still need ${missing.map(k => `${F.needs[k]} ${CROPS[k].icon} ${CROPS[k].name}`).join(' and ')}`);
        playSound('error');
        return;
    }
    Object.entries(F.needs).forEach(([k, n]) => { f.pantry[k] -= n; });
    syncQuality();
    feastsOf()[key] = feastCount(key) + 1;
    state.farm.feastsMade = { ...(state.farm.feastsMade || {}), [key]: ((state.farm.feastsMade || {})[key] || 0) + 1 };
    addFarmXp(FARM.xpCook * 5);
    farmToast(`${F.icon} A ${F.name}! ${F.say}. It smells legendary.`);
    playSound('unlock');
    renderFarm();
    saveGame(false);
}
// The legend recipes card under the cooking pot
function feastCard() {
    const f = state.farm;
    const known = Object.keys(FEASTS).filter(feastKnown);
    if (!f.pot || !known.length) return '';
    return known.map(key => {
        const F = FEASTS[key], missing = feastMissing(key);
        const recipe = Object.entries(F.needs).map(([k, n]) => `${n} ${CROPS[k].icon}`).join(' + ');
        return `<div class="pip-card hired feast-card">
            <span class="pic">${art(F.art)}</span>
            <div><b>${F.name} <span class="feast-tag">Legend recipe</span></b><small>${recipe} → 1 ${F.icon}${feastCount(key) ? ` · <b>${feastCount(key)} ready</b>` : ''}</small></div>
            <button class="mini-btn" onclick="cookFeast('${key}')" ${missing.length ? 'disabled' : ''}>Cook</button></div>`;
    }).join('');
}

/* ----- The legend's home ----- */
let homeCache = {};
function legendHomeReady(key) {
    const H = LEGEND_HOMES[key];
    const c = homeCache[key];
    if (c && Date.now() - c.at < 2000) return c.ok;            // a whole-map check: once every 2 seconds is plenty
    const ok = fernPens().some(pen => pen.length >= H.size
        && pen.some(p => state.grid[p.y][p.x].type === H.prop)
        && (!H.trough || pen.some(p => { const t = state.grid[p.y][p.x]; return t.type === 'food' && t.foodKind === H.trough; }))
        && (!H.pondShare || pen.filter(p => state.grid[p.y][p.x].type === 'pond').length >= H.pondShare * pen.length));
    homeCache[key] = { at: Date.now(), ok };
    return ok;
}

/* ----- Meeting the legend -----
   Which legend (if any) is waiting in this zone right now? It needs its
   lesson to be the current one, every other task of it done, and a feast. */
function legendWaiting(destKey) {
    return Object.keys(LEGENDS).find(name => legendProblem(name, destKey) === '') || null;
}
// '' = ready; otherwise what's still missing (shown on the packing screen); null = not this zone or lesson
function legendProblem(name, destKey) {
    const G = LEGENDS[name];
    if (G.dest !== destKey) return null;
    const L = currentLesson();
    if (!L || L.key !== G.lesson) return null;
    const missing = L.tasks.filter(t => t.id !== legendTaskId(name) && !taskState(t).met).map(t => t.text.split(':')[0]);
    if (!feastCount(G.feast)) missing.push(`a ${FEASTS[G.feast].icon} ${FEASTS[G.feast].name}`);
    return missing.join(' · ');
}
function legendTaskId(name) { return name.toLowerCase(); }

// The packing screen: a note under the zone that the legend lives in
function legendNote(destKey) {
    for (const name of Object.keys(LEGENDS)) {
        const why = legendProblem(name, destKey);
        if (why === null) continue;
        const def = CREATURES.find(c => c.name === name);
        return why
            ? `<span class="exp-legend">${def.emoji} The ${name} is watching from afar. Still needed: ${why}</span>`
            : `<span class="exp-legend ready">${def.emoji} The ${name} is waiting for you here! Your ${FEASTS[LEGENDS[name].feast].icon} feast goes in the pack.</span>`;
    }
    return '';
}

// setOff(): swap the zone's usual creature for the legend, and pack the feast
function legendSpecies(destKey, species) {
    const name = legendWaiting(destKey);
    return name || species;
}
function packFeast(d) {
    const G = LEGENDS[d.D.species];
    d.feast = 0;
    if (!G) return;
    feastsOf()[G.feast] = feastCount(G.feast) - 1;
    d.feast = 1;
    d.feastKey = G.feast;
}
// finishTrip(): a feast you never offered comes home again
function unpackFeast(d) {
    if (d.feast > 0 && d.feastKey) feastsOf()[d.feastKey] = feastCount(d.feastKey) + d.feast;
    d.feast = 0;
}
// The encounter button
function feastButton() {
    const d = exp;
    if (!d.feastKey) return '';
    const F = FEASTS[d.feastKey];
    return `<button class="buddy-btn feast-btn" onclick="encAct('feast')" ${d.feast > 0 ? '' : 'disabled'}>${F.icon} Offer the ${F.name}<small>${d.feast > 0 ? 'Calms it, and lots of trust' : 'Every last crumb is gone'}</small></button>`;
}
// encAct('feast')
function offerFeast(e) {
    const d = exp, F = FEASTS[d.feastKey];
    if (!F || d.feast <= 0) return false;
    d.feast--;
    e.trust += F.trust; e.nerve += F.nerve;
    e.mood = 'curious';
    e.fierce = false;
    e.msg = `${F.icon} You set down the ${F.name}. The ${d.D.species.toLowerCase()} sniffs it... and eats the whole thing in one gulp! <b>+${F.trust} trust</b> <b>${F.nerve} nerve</b>`;
    playSound('unlock');
    return true;
}

/* ----- When the lesson is done: the legend is home ----- */
function legendHome(lessonKey) {
    const name = Object.keys(LEGENDS).find(n => LEGENDS[n].lesson === lessonKey);
    if (!name) return;
    const G = LEGENDS[name];
    state.events.buzzUntil = Math.max(state.events.buzzUntil || 0, state.day + G.buzzDays);
    logMessage(`📰 Word is out: the ${name} has come home! Extra guests for ${G.buzzDays} days.`);
}

/* ----- Dev menu: jump to a legend's lesson with everything ready ----- */
function devLegend(name) {
    const G = LEGENDS[name];
    const i = STORY.findIndex(l => l.key === G.lesson);
    const S = story();
    for (let k = S.at; k < i; k++) { STORY[k].tasks.forEach(t => { if (S.done[t.id] === undefined) S.done[t.id] = state.day; }); S.sent[k] = state.day; }
    S.at = i;
    STORY[i].tasks.forEach(t => { if (t.id !== legendTaskId(name) && S.done[t.id] === undefined) S.done[t.id] = state.day; });
    feastsOf()[G.feast] = feastCount(G.feast) + 1;
    const rank = DESTINATIONS[G.dest].rank;
    if (explorerRank() < rank) state.explorer.xp = (rank - 1) * EXPEDITION.xpPerRank;
    toggleDevMenu(false);
    devDone(`${CREATURES.find(c => c.name === name).emoji} The ${name}'s lesson is ready: go to ${DESTINATIONS[G.dest].name} with the feast`);
}
