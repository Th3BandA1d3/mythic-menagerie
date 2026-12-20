/* =========================================================================
   MYTHIC MENAGERIE: BOND LEVELS 💞
   Every creature has its own bond with the Keeper, from 1 to 5. It grows
   with care (a happy creature in a good pen), time together (the Keeper
   standing nearby) and trips as a companion.

   Each level above 1:  +4% appeal, and a stronger companion skill.
   At bond 5:           its companion skill is +50% stronger,
                        babies from its pen can hatch golden,
                        its species' journal page turns gold,
                        and it can be named the park's 🌟 Star Attraction.

   Loaded by index.html after legends.js and before ui.js.
   Saved on each creature as c.bond (points) and state.starId (the star).
   ========================================================================= */

function bondLevel(c) {
    const pts = (c && c.bond) || 0;
    let lv = 1;
    BOND.levels.forEach((need, i) => { if (pts >= need) lv = i + 1; });
    return lv;
}
// How far to the next level, as 0..1 (1 at bond 5)
function bondProgress(c) {
    const lv = bondLevel(c);
    if (lv >= BOND.levels.length) return 1;
    const from = BOND.levels[lv - 1], to = BOND.levels[lv];
    return Math.max(0, Math.min(1, ((c.bond || 0) - from) / (to - from)));
}
function bondAppeal(c) { return (bondLevel(c) - 1) * BOND.appealPer; }
function starAppeal(c) { return state.starId && c.id === state.starId ? BOND.starAppeal : 0; }
function skillMult(c) { return 1 + (bondLevel(c) - 1) * BOND.skillPer; }

// Add bond points to one creature; says so when it reaches a new level
function addBond(c, pts) {
    if (!c || c.hatchIn > 0) return;
    const before = bondLevel(c);
    c.bond = Math.min(BOND.levels[BOND.levels.length - 1], (c.bond || 0) + pts);
    const after = bondLevel(c);
    if (after > before) {
        const name = c.nickname || `your ${c.name}`;
        const perk = after === 5 ? ' Max bond! Its skill is at full strength, its babies may hatch golden, and it can be your 🌟 Star Attraction.'
            : ` +${Math.round(BOND.appealPer * 100 * (after - 1))}% appeal.`;
        logMessage(`💞 ${name} is now bond ${after}!${perk}`);
        if (typeof spawnFloatingText === 'function' && c.x !== undefined) spawnFloatingText(c.x, c.y, `💞 Bond ${after}!`, '#ec4899');
        playSound('unlock');
    }
}

// Every second: happy creatures in a pen grow closer; more with the Keeper nearby
function tickBond() {
    state.creatures.forEach(c => {
        if (!c.isEnclosed || c.hatchIn > 0 || c.escaped || c.hunger >= 70 || (c.thirst || 0) >= 70 || c.comfort !== 'ok') return;
        if ((c.bond || 0) >= BOND.levels[BOND.levels.length - 1]) return;
        const near = keeper && Math.max(Math.abs(keeper.x - c.x), Math.abs(keeper.y - c.y)) <= BOND.keeperRange;
        addBond(c, BOND.passive + (near ? BOND.keeperNear : 0));
    });
    if (state.starId && !state.creatures.some(c => c.id === state.starId)) state.starId = null;   // sold or gone
}

// "💞 ●●●○○" and a bar, for the creature card
function bondNote(c) {
    const lv = bondLevel(c);
    const dots = '●'.repeat(lv) + '○'.repeat(5 - lv);
    const pct = Math.round(bondProgress(c) * 100);
    const star = state.starId === c.id;
    const next = lv >= 5 ? 'Max bond!' : `${pct}% to bond ${lv + 1}`;
    const starBtn = lv >= 5
        ? `<button class="mini-btn star-btn ${star ? 'on' : ''}" onclick="toggleStar(${c.id})">${star ? '🌟 Star Attraction' : '🌟 Make it the star'}</button>` : '';
    return `<div class="cc-note bond-note"><div class="bond-row"><span>💞 <b>Bond ${lv}</b> <span class="bond-dots">${dots}</span></span><small>${next}</small></div>
        <i class="bond-bar"><b style="width:${lv >= 5 ? 100 : pct}%"></b></i>
        <small>${lv > 1 ? `+${Math.round(bondAppeal(c) * 100)}% appeal` : 'Happy days in a good pen, the Keeper nearby, and trips as a companion all build bond.'}${star ? ` · 🌟 +${Math.round(BOND.starAppeal * 100)}% as the park's star` : ''}</small>${starBtn}</div>`;
}

function toggleStar(id) {
    const c = state.creatures.find(x => x.id === id);
    if (!c || bondLevel(c) < 5) return;
    state.starId = state.starId === id ? null : id;
    if (state.starId) logMessage(`🌟 ${c.nickname || c.name} is your park's Star Attraction! Guests will love it even more (+${Math.round(BOND.starAppeal * 100)}% appeal).`);
    playSound('coin');
    renderCreatureCard();
    saveGame(false);
}

// Breeding: a pen with a bond-5 parent can lay a golden egg
function goldenEggRoll(tiles) {
    const inPen = new Set(tiles.map(p => `${p.x},${p.y}`));
    const best = state.creatures.some(c => inPen.has(`${c.x},${c.y}`) && bondLevel(c) >= 5);
    return best && Math.random() < BOND.goldenEgg;      // only rolls when there IS a bond-5 parent
}

// The journal: a species with any bond-5 creature gets a gold page
function speciesMaxBond(name) {
    return state.creatures.some(c => c.name === name && bondLevel(c) >= 5);
}

// The animals list: a little 💞 number
function bondTag(c) { return c.hatchIn > 0 ? '' : `💞${bondLevel(c)}`; }

function devBondAll() {
    state.creatures.forEach(c => { if (!(c.hatchIn > 0)) c.bond = BOND.levels[BOND.levels.length - 1]; });
    toggleDevMenu(false);
    devDone('💞 Every creature is at bond 5');
}
