/* =========================================================================
   HIDDEN FINDS ✨ and THE COTTAGE SHELF
   Three rare finds for players who look closely, each with its own name and art:

   🦴 Ancient bones: rare dig spots in the Whispering Dunes and Cinder Flats.
      Find all 6, then assemble the Thunderjaw skeleton as a park exhibit
      that guests crowd around (build bar, next to the statue).
   ✨ Stardust: about 1 in 50 litter piles sparkles when it's picked up, and
      clearing new park land turns up more. 50 stardust plants a Starbloom
      on the farm (🔨 Build): a night flower that glows and helps crops grow.
   🔮 The Keeper's Orb: while clearing the farmyard you may dig up an old
      acorn-shaped orb of green glass with a brass leaf cap.

   Everything you find sits on the cottage shelf (at the Homestead). Finding
   all three earns the Keeper a title.

   state.finds = { bones, skeleton, starbloom, orb, title }
   ========================================================================= */
function newFinds() { return { bones: 0, skeleton: false, starbloom: false, orb: 0, title: 0 }; }
function finds() { if (!state.finds) state.finds = newFinds(); return state.finds; }

/* ----- 🦴 Ancient bones (Wildlands) ----- */
// Called when a trip starts: sometimes hides one bone in the zone
function placeBone(d, key) {
    if (!FINDS.boneZones.includes(key) || finds().bones >= FINDS.bonesNeeded) return;
    if (Math.random() >= boneOdds()) { noteBone(false); return; }      // ⏱️ luck has a floor: likelier after each miss
    const spots = [];
    d.cells.forEach((row, y) => row.forEach((c, x) => {
        const far = Math.abs(x - d.start.x) + Math.abs(y - d.start.y) >= 6;
        if (far && walkable(c) && !c.treasure && c.type !== 'oasis') spots.push({ x, y });
    }));
    if (!spots.length) return;
    const p = spots[Math.floor(Math.random() * spots.length)];
    d.cells[p.y][p.x].treasure = 'bone';
    d.bonePlaced = true;      // the trip start hint says something glints
}
// Called when a trip ends with bones in the pack
// Luck only resets when a bone is actually found (v2.24.0: it used to reset when one
// was hidden, so a player who never found them never got the extra luck)
function bringHomeBones(n, placed) {
    if (!n) { if (placed) noteBone(false); return; }
    noteBone(true);
    const F = finds();
    F.bones = Math.min(FINDS.bonesNeeded, F.bones + n);
    refreshFindTools();
    if (F.bones >= FINDS.bonesNeeded) logMessage(`🦴 All ${FINDS.bonesNeeded} ancient bones! Assemble the Thunderjaw skeleton from the build bar ($${TOOLS.thunderjaw.cost.toLocaleString()}).`);
    else logMessage(`🦴 An ancient bone (${F.bones}/${FINDS.bonesNeeded}) is on the cottage shelf. Something huge lived here once...`);
}
// The Thunderjaw button in the build bar stays locked until all 6 bones are home
function refreshFindTools() {
    const btn = $('tool-thunderjaw');
    if (btn) btn.classList.toggle('locked', finds().bones < FINDS.bonesNeeded);
}
function thunderjawBlocked() {
    if (finds().bones < FINDS.bonesNeeded) return `🦴 Find all ${FINDS.bonesNeeded} ancient bones first (${finds().bones} so far). Look for dig spots in the Whispering Dunes and Cinder Flats.`;
    let built = false;
    forEachTile(t => { if (t.type === 'thunderjaw') built = true; });
    return built ? '🦖 You already have the Thunderjaw skeleton. There was only ever one!' : '';
}
function builtThunderjaw() {
    const F = finds();
    if (!F.skeleton) {
        F.skeleton = true;
        logMessage('🦖 The Thunderjaw skeleton towers over the path! Guests will crowd around it.');
        checkFindsTitle();
    }
}

/* ----- ✨ Stardust (park) ----- */
function litterStardust(x, y) {
    if (Math.random() >= FINDS.litterStardust) return;
    state.stardust = (state.stardust || 0) + 1;
    spawnFloatingText(x, y - 0.4, '✨ Stardust!', '#a855f7');
    logMessage(`✨ That litter sparkled: stardust! (${state.stardust} so far${state.stardust < FINDS.starbloomCost ? `, ${FINDS.starbloomCost} plants a Starbloom` : ''})`);
}

/* ----- 🔮 The Keeper's Orb (farm) ----- */
// Called each time a weed, rock or stump is cleared from the farmyard
function maybeFindOrb() {
    const F = finds(), f = state.farm;
    if (F.orb) return false;
    f.cleared = (f.cleared || 0) + 1;
    const chance = FINDS.orbBase + f.cleared * FINDS.orbRamp;
    const roll = yardDice(f.cleared * 7907 + 13)();      // its own dice, so the farm's other rolls don't shift
    if (roll >= chance && f.cleared < FINDS.orbSureBy) return false;
    F.orb = state.day;
    logMessage('🔮 You dug up an old glass orb shaped like an acorn, with a brass leaf cap and a swirl of light inside! Fern laughs: "Some folk once tried to carry creatures around in things like that. Here, we earn their trust." It\'s on the cottage shelf now.');
    farmToast('🔮 You found the Keeper\'s Orb! It\'s on the cottage shelf.');
    playSound('unlock');
    checkFindsTitle();
    return true;
}

/* ----- The title ----- */
// 🏅 Find every secret (the title) and Wildlands trips no longer need water (v2.28.0)
function noWaterNeeded() { return !!(state.finds && state.finds.title); }
function checkFindsTitle() {
    const F = finds();
    if (F.title || !(F.skeleton && F.starbloom && F.orb)) return;
    F.title = state.day;
    logMessage(`🏅 Thunderjaw, Starbloom and the Keeper's Orb: you've earned the title "${FINDS.title}"!`);
    setTimeout(() => logMessage('💧 A Keeper of Wonders knows every hidden spring: Wildlands trips no longer need water!'), 1500);
    playSound('unlock');
}

/* ----- The cottage shelf (shown at the Homestead) ----- */
function shelfHtml() {
    const F = finds(), dust = state.stardust || 0;
    const slot = (have, pic, name, line) => `<div class="shelf-slot ${have ? 'have' : ''}"><span class="pic">${have ? pic : '❔'}</span><b>${have ? name : '???'}</b><small>${line}</small></div>`;
    return `<div class="farm-label">🏡 Cottage shelf ${F.title ? `<small class="farm-hint">🏅 ${FINDS.title}</small>` : ''}</div>
        <div class="shelf">
            ${slot(F.bones > 0, art('bone'), 'Ancient bones', F.skeleton ? '🦖 Thunderjaw on show!' : `${F.bones}/${FINDS.bonesNeeded}${F.bones >= FINDS.bonesNeeded ? ' · assemble it in the park' : ''}`)}
            ${slot(dust > 0 || F.starbloom, art('starbloom'), 'Stardust', F.starbloom ? '🌟 Starbloom planted' : `${dust}/${FINDS.starbloomCost} ✨`)}
            ${slot(F.orb, art('keeperorb'), "The Keeper's Orb", F.orb ? `Found on day ${F.orb}` : 'Somewhere under the farmyard...')}
        </div>`;
}

function devFinds() {
    const F = finds();
    F.bones = FINDS.bonesNeeded;
    state.stardust = Math.max(state.stardust || 0, FINDS.starbloomCost);
    refreshFindTools();
    toggleDevMenu(false);
    devDone(`🦴 ${FINDS.bonesNeeded} bones and ✨ ${FINDS.starbloomCost} stardust`);
}
