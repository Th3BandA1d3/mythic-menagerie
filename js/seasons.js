/* =========================================================================
   SEASONS YOU CAN SEE AND FEEL  (v2.27.0)
   The calendar itself (seasonOf, seasonDay, crops that only grow in some
   seasons) lives in js/homestead.js. This file adds what the seasons do to
   the PARK:
     - the park changes look (blossoms, golden leaves, snow on the ground)
     - guests: more in summer, fewer in winter (SEASONS[].guests)
     - every creature has a favorite season. In it, the creature is
       "in season": more appeal, and it shows up more often on trips.
   The numbers are in js/data.js (SEASONS and SEASON_RULES).
   ========================================================================= */

// Which season a creature loves. It comes from its home biome
// (Frostling lives on Frostpeak, Frostpeak loves winter -> winter).
// A creature can pick its own with loveSeason: 'summer' in CREATURES.
function lovedSeason(species) {
    const def = CREATURES.find(d => d.name === species);
    if (!def) return null;
    if (def.loveSeason) return SEASONS.find(s => s.key === def.loveSeason);
    return SEASONS.find(s => s.loves.includes(def.biome)) || null;
}
function speciesInSeason(species) {
    const s = lovedSeason(species);
    return !!s && s.key === seasonOf().key;
}

// Extra appeal (0.15 = +15%) for a creature in its favorite season. Used by creatureAppeal().
function seasonAppeal(c) { return speciesInSeason(c.name) ? SEASON_RULES.lovedAppeal : 0; }

// How many guests come this season (1 = normal). Used by maybeSpawnGuest().
function seasonGuests() { return seasonOf().guests || 1; }

// Trips: in-season creatures turn up more often. Used by pickWildSpecies().
function seasonWildWeight(species) { return speciesInSeason(species) ? SEASON_RULES.wildWeight : 1; }

// The line on a creature's card
function seasonNote(c) {
    const s = lovedSeason(c.name);
    if (!s) return '';
    if (s.key === seasonOf().key) {
        return `<div class="cc-note season-note in">${s.icon} <b>In season!</b> ${c.name}s love ${s.name.toLowerCase()}: +${Math.round(SEASON_RULES.lovedAppeal * 100)}% appeal.</div>`;
    }
    return `<div class="cc-note season-note">${s.icon} Favorite season: <b>${s.name}</b> (+${Math.round(SEASON_RULES.lovedAppeal * 100)}% appeal then)</div>`;
}

// Which of your creatures (by species) love the season that just started
function lovedSpeciesNow() {
    const s = seasonOf();
    return [...new Set(state.creatures.filter(c => !(c.hatchIn > 0) && speciesInSeason(c.name)).map(c => c.name))];
}

/* ----- The park's look -----
   We put a class like "season-winter" on the #world box. css/style.css then
   tints the grass, recolors the tree ring and adds falling petals/leaves.
   Only touched when the season changes, so it costs nothing each frame. */
let seasonLookKey = null;
function applySeasonLook() {
    const key = seasonOf().key;
    if (key === seasonLookKey) return;
    const world = $('world');
    if (!world) return;
    if (seasonLookKey) world.classList.remove(`season-${seasonLookKey}`);
    world.classList.add(`season-${key}`);
    seasonLookKey = key;
    // Falling petals (spring), leaves (autumn) or flakes (winter): a dozen little
    // pieces that drift down forever, each with its own speed and start time.
    let fx = $('season-fx');
    if (!fx) {
        fx = document.createElement('div');
        fx.id = 'season-fx';
        world.appendChild(fx);
    }
    const count = { spring: 14, summer: 0, autumn: 16, winter: 10 }[key];
    let html = '';
    for (let i = 0; i < count; i++) {
        const left = (i * 37 + 11) % 100;           // spread out across the park
        const dur = 14 + (i * 7) % 11;              // 14 to 24 seconds to fall
        const delay = -((i * 13) % dur);            // already part-way down when the page opens
        const sway = 20 + (i * 17) % 40;
        html += `<i style="left:${left}%;--dur:${dur}s;--delay:${delay}s;--sway:${sway}px;--tilt:${(i * 53) % 360}deg"></i>`;
    }
    fx.innerHTML = html;
}

/* ----- A big banner when a new season begins ----- */
function showSeasonBanner(s, extra) {
    let b = $('season-banner');
    if (!b) {
        b = document.createElement('div');
        b.id = 'season-banner';
        b.className = 'map-ui';
        b.onclick = () => b.classList.remove('show');
        $('viewport').appendChild(b);
    }
    b.className = `map-ui s-${s.key}`;
    b.innerHTML = `<big>${s.icon}</big><b>${s.name} has come!</b><span>${s.guestNote}</span>${extra ? `<small>${extra}</small>` : ''}`;
    void b.offsetWidth;                 // restart the slide-in animation
    b.classList.add('show');
    clearTimeout(showSeasonBanner.timer);
    showSeasonBanner.timer = setTimeout(() => b.classList.remove('show'), 5500);
}
