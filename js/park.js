/* =========================================================================
   MYTHIC MENAGERIE: THE PARK
   Everything in the park: building, pens, unlocks, creature, robot and guest
   behavior, restrooms, the walking Keeper, breeding, the creature card,
   moving creatures and ponds.

   Loaded by index.html in this order: data, core, draw, park, expeditions,
   homestead, ui. All of them share their names with each other, so any
   file's functions can call any other's once the page has loaded.
   ========================================================================= */

/* =========================================================================
   TOOL SELECTION & TILE PLACEMENT
   ========================================================================= */
function setTool(tool) {
    const lockedCreature = CREATURES.find(c => c.name === tool && !state.unlockedCreatures.has(c.name));
    if (lockedCreature) {
        logMessage(`🔒 ${lockedCreature.name} unlocks with ${requirementText(lockedCreature, true)}`);
        playSound('error');
        return;
    }
    if (tool === 'thunderjaw' && finds().bones < FINDS.bonesNeeded) {
        logMessage(thunderjawBlocked());
        playSound('error');
        return;
    }
    if (tool === 'fernstatue' && !lessonFinished('journal')) {
        logMessage(fernStatueBlocked());
        playSound('error');
        return;
    }
    if (tool === 'worker') checkWorkerUnlock();     // in case the rule is already met (see init)
    if (tool === 'worker' && !state.workerUnlocked) {
        logMessage(`🔒 Robots: ${robotGoalsMissing(true).join(' & ')}`);
        playSound('error');
        return;
    }

    if (tool !== 'relocate') cancelRelocate();     // switching tools puts down anything that's held
    state.selectedTool = tool;
    document.querySelectorAll('.tool').forEach(btn => btn.classList.remove('active'));
    // Open the group this tool lives in (so Fern, or a shortcut, can pick any tool)
    const group = toolGroupOf(tool);
    if (group && (group !== openToolGroup || toolsTucked)) showToolGroup(group);
    updateToolRail();
    const activeBtn = $(`tool-${tool}`);
    if (activeBtn && activeBtn.classList.contains('tool')) {
        activeBtn.classList.add('active');
        scrollToolbarTo(activeBtn, false);
    }

    // Picking a tool means you want to build, so switch out of Move mode.
    if (state.inputMode === 'move' || state.inputMode === 'work') setInputMode('build');

    const creature = CREATURES.find(c => c.name === tool);
    const info = creature
        ? { icon: art(creature.art), name: creature.name, cost: creature.cost }
        : { icon: art(TOOLS[tool].art), name: TOOLS[tool].name, cost: costOfTool(tool) };
    let how = PAINT_TOOLS.includes(tool) ? 'drag to paint' : tool === 'pengate' ? 'tap a fence so robots can get in' : 'tap to place';
    if (tool === 'food') how = 'for plant-eaters · tap a trough to refill';
    if (tool === 'meat') how = 'for Yeti, Imp & Dragon · tap a trough to refill';
    if (creature) {
        const hab = HABITATS[creature.habitat];
        how = `pen ${creature.minPen}+ squares${creature.habitat === 'any' ? '' : ` of ${hab.icon} ${hab.name}`}`;
        if (creature.diet === 'meat') how += ' · eats 🍖 meat';
    }
    if (tool === 'relocate') how = 'tap something you\'ve built, then tap where it goes';
    const price = tool === 'clear' ? '50% refund' : tool === 'relocate' ? 'free' : giftsLeft(tool) ? `🎁 ${giftsLeft(tool)} free` : `$${info.cost.toLocaleString()}`;
    $('tool-hint').innerHTML = `${info.icon} ${info.name} · ${price} <em>· ${how}</em>`;
    $('ghost').innerHTML = `<span>${info.icon}</span>`;
    showRelocateHint();      // shows what's held, if anything
}

/* Tapping a trough: refill it, or (with the other food tool) swap its food.
   Empty troughs don't vanish any more, so this is how you keep creatures fed. */
function tapTrough(x, y, tool) {
    const tile = state.grid[y][x];
    const kind = tool === 'meat' ? 'meat' : tool === 'food' ? 'fruit' : troughKind(tile);
    const swapping = kind !== troughKind(tile);
    if (!swapping && tile.foodLevel >= 100) {
        spawnFloatingText(x, y, `${FOODS[kind].icon} Full!`, '#16a34a');
        return;
    }
    const price = refillPrice(tile, kind);
    if (!fillTrough(x, y, kind, 'player')) {
        logMessage(`💸 Need $${price} to fill this trough!`);
        spawnFloatingText(x, y, `Need $${price}`, '#ef4444');
        playSound('error');
        return;
    }
    if (swapping) logMessage(`${FOODS[kind].icon} This trough now holds ${FOODS[kind].name}.`);
    playSound('build');
    updateUI();
}

// Friendly name for what's on a square, for messages
function buildingName(type) {
    if (type === 'broken') return 'broken fence';
    return (TOOLS[type]?.name || type).toLowerCase();
}

function costOfTool(tool) {
    const creature = CREATURES.find(c => c.name === tool);
    return creature ? creature.cost : giftsLeft(tool) ? 0 : (TOOLS[tool]?.cost || 0);      // 🎁 a free one from Fern's board
}

/* opts.dragging is true while a finger is sliding across the map.
   We use it to stop the Clear tool from accidentally removing creatures mid-drag. */
function handleTileInteract(x, y, opts = {}) {
    const dragging = !!opts.dragging;
    const tile = state.grid[y][x];
    if (transfer && transfer.step === 'pick' && !dragging) { chooseTransferSpot(x, y); return; }
    if (placingCatch && !dragging) { placeCaught(x, y); return; }
    // 📦 RELOCATE: pick something up, then set it down somewhere else (see THE RELOCATE TOOL below)
    if (state.selectedTool === 'relocate') { if (!dragging) relocateTap(x, y); return; }
    // 🏡 THE HOMESTEAD: its squares belong to the farmyard, so the farm handles the tap
    if (isHomeSquare(x, y)) { if (!dragging) tapHomeFromPark(x, y); return; }
    // 🛤️ THE FARM LANE: kept clear for the Keeper. A tap walks them there.
    if (tile.type === 'lane') {
        if (!dragging) {
            // Any mode: the Keeper walks there (the bottom of the lane leads into the farmyard)
            if (sendKeeper({ kind: 'walk', x, y }) && state.inputMode !== 'work' && !state.farm.laneTip) {
                state.farm.laneTip = true;       // only explain it once
                logMessage('🛤️ The Farm Lane! Walk the Keeper to the bottom and they step right into the Homestead.');
            }
        }
        return;
    }
    // BRUSH: land you haven't bought shows its deed; land you own gets cleared (drag with Clear to clear lots)
    if (tile.type === 'brush') {
        if (!areaOwnedAt(x, y)) { if (!dragging) openAreaCard(areaOf(x, y)); }
        else if (!dragging || state.selectedTool === 'clear') clearBrush(x, y);
        return;
    }
    if (tile.type === 'tent') {
        if (!dragging) openExpedition();
        return;
    }
    if (tile.type === 'cottage') {
        if (!dragging) goToHomestead();      // the little cottage by the gate points the way to the farm
        return;
    }
    if (tile.type === 'entrance') {
        if (!dragging) {
            logMessage("⛩️ That's the main Park Entrance!");
            spawnFloatingText(x, y, '⛩️ Gate', '#f59e0b');
        }
        return;
    }

    const tool = state.selectedTool;

    // TAPPING AN ESCAPED CREATURE (or right next to it) recaptures it.
    // We check the 8 squares around the tap because moving creatures are hard to hit exactly.
    if (!dragging && tool !== 'clear') {
        const runaway = state.creatures.find(c => c.escaped && !c.sedatedFor && Math.abs(c.x - x) <= 1 && Math.abs(c.y - y) <= 1);
        if (runaway) {
            sendKeeper({ kind: 'capture', creatureId: runaway.id, x: runaway.x, y: runaway.y });
            return;
        }
    }

    // TAPPING A CAPTIVE-BRED EGG sends the Keeper to pick it up
    const nest = nestEggAt(x, y);
    if (nest && tool !== 'clear') {
        if (!dragging) sendKeeper({ kind: 'egg', eggId: nest.id, x, y });
        return;
    }

    // TAPPING AN INCUBATOR: the Keeper puts an egg in, checks on it, or collects the baby.
    // It can't be removed or replaced while an egg is inside.
    if (tile.type === 'incubator') {
        const replacing = state.inputMode === 'remodel' && TOOLS[tool] && tool !== 'incubator' && tool !== 'worker';
        if (tool !== 'clear' && !replacing) {
            if (!dragging) sendKeeper({ kind: 'incubator', x, y });
            return;
        }
        if (tile.incubating) {
            if (!dragging) {
                logMessage("🥚 There's an egg inside! Wait for it to hatch first.");
                spawnFloatingText(x, y, '🥚 Busy', '#c2410c');
                playSound('error');
            }
            return;
        }
    }

    // TAPPING A RESTROOM cleans it (with any tool except Clear, which removes it).
    // Dragging across it does nothing, so painting a fence can't wreck it.
    const replacingRestroom = state.inputMode === 'remodel' && TOOLS[tool] && tool !== 'restroom' && tool !== 'worker';
    if (tile.type === 'restroom' && tool !== 'clear' && !replacingRestroom) {
        if (!dragging) sendKeeper({ kind: 'restroom', x, y });
        return;
    }

    // TAPPING LITTER on a path picks it up for free (except with Clear, or in Remodel mode).
    if (tile.type === 'path' && tile.litter > 0 && tool !== 'clear' && state.inputMode !== 'remodel') {
        if (!dragging) sendKeeper({ kind: 'litter', x, y });
        return;
    }

    // TAPPING A TROUGH refills it (with any tool except Clear, a creature or a robot).
    // With the Food or Meat tool you can also swap what kind of food is in it.
    const isCreatureTool = CREATURES.some(c => c.name === tool);
    const replacingTrough = state.inputMode === 'remodel' && TOOLS[tool] && tool !== 'food' && tool !== 'meat';
    if (tile.type === 'food' && tool !== 'clear' && tool !== 'worker' && !isCreatureTool && !replacingTrough) {
        if (!dragging) sendKeeper({ kind: 'trough', x, y, tool });
        return;
    }

    // TAPPING A CREATURE opens its card (where you can sell it).
    // Creature tools still place a new creature, and a drag never opens it.
    if (!dragging && !isCreatureTool && tool !== 'worker') {
        const here = state.creatures.find(c => c.x === x && c.y === y && !(c.escaped && !c.sedatedFor));
        if (here) { openCreatureCard(here.id); return; }
    }

    // CLEAR / DEMOLISH TOOL
    if (tool === 'clear') {
        if (!dragging) {
            // Only a deliberate tap removes a robot or creature
            const workerIdx = state.workers.findIndex(w => w.x === x && w.y === y);
            if (workerIdx !== -1) {
                const removedW = state.workers.splice(workerIdx, 1)[0];
                const refund = Math.floor(TOOLS.worker.cost * 0.5);
                state.money += refund;
                removeEntityDOM(`worker-${removedW.id}`);
                updateRobotUI();
                spawnFloatingText(x, y, `+$${refund.toLocaleString()}`, '#10b981');
                playSound('clear');
                logMessage(`Decommissioned 🤖 ${removedW.name || 'Robot'} (+$${refund.toLocaleString()} refund).`);
                updateUI();
                return;
            }

            const creatureIdx = state.creatures.findIndex(c => c.x === x && c.y === y);
            if (creatureIdx !== -1) {
                const removed = state.creatures.splice(creatureIdx, 1)[0];
                const def = CREATURES.find(c => c.name === removed.name);
                // Shop creatures give half their price back. Wild ones cost nothing, so they're set free instead.
                const refund = removed.wild ? 0 : Math.floor((def?.cost || 50) * 0.5);
                state.money += refund;
                removeEntityDOM(`creature-${removed.id}`);
                spawnFloatingText(x, y, refund ? `+$${refund}` : '🌿 Free!', '#10b981');
                playSound('clear');
                logMessage(removed.wild ? `🌿 ${removed.nickname || removed.name} hopped back to the wild.` : `Rehomed ${removed.name} (+$${refund} refund).`);
                updateHabitats();
                updateUI();
                return;
            }
        }

        if (tile.type !== 'grass') {
            const refund = Math.floor((TOOLS[tile.type]?.cost || 10) * 0.5);
            tile.type = 'grass';
            tile.foodLevel = 0;
            tile.dirt = 0;
            tile.incubating = null;
            state.money += refund;
            if (refund > 0) spawnFloatingText(x, y, `+$${refund}`, '#10b981');
            playSound('clear');
            renderAround(x, y);
            recheckAllEnclosures();
            updateUI();
        }
        return;
    }

    // ROBOT WORKER PLACEMENT ($10,000)
    if (tool === 'worker') {
        if (!state.workerUnlocked) {
            playSound('error');
            return;
        }
        const cost = TOOLS.worker.cost;
        if (state.money < cost) {
            logMessage(`💸 Need $${cost.toLocaleString()} to deploy a 🤖 Robot Worker!`);
            spawnFloatingText(x, y, `Need $${cost.toLocaleString()}`, '#ef4444');
            playSound('error');
            return;
        }
        if (!robotCanEnter(x, y)) {
            logMessage('⚠️ Put the robot on open ground, not on a fence or building.');
            playSound('error');
            return;
        }
        state.money -= cost;
        // A new robot takes whichever job fewer robots are doing, so a 2nd robot starts as a cleaner
        const feeders = state.workers.filter(w => w.job === 'feed').length;
        const job = feeders > state.workers.length - feeders ? 'clean' : 'feed';
        const newWorker = { id: nextEntityId++, name: pickRobotName(), job, x, y, task: 'Patrolling', cooldown: 0, facing: 'left' };
        state.workers.push(newWorker);
        createWorkerDOM(newWorker);
        spawnFloatingText(x, y, `-$${cost.toLocaleString()}`, '#6366f1');
        playSound('creature');
        const jobText = job === 'clean' ? '🧽 clean restrooms' : '🍎 feed creatures';
        logMessage(`🤖 ${newWorker.name} is online! It will ${jobText}. Tap 🤖 Robots to change its job.`);
        updateRobotUI();
        updateUI();
        return;
    }

    // INFRASTRUCTURE PLACEMENT (Fence, Path, Food, Restroom)
    if (TOOLS[tool]) {
        const cost = costOfTool(tool);
        if (tile.type === tool) return;

        /* PROTECTION: in normal Build mode you can only build on empty ground
           (or repair a broken fence with the Fence tool). Replacing something
           needs Remodel mode, so dragging a path can't wipe out a fence by accident. */
        const repairing = (tile.type === 'broken' && tool === 'fence')
            || (tool === 'pengate' && (tile.type === 'fence' || tile.type === 'broken'));   // gates go INTO fences
        const occupied = tile.type !== 'grass' && !repairing;
        if (occupied && state.inputMode !== 'remodel') {
            if (!dragging) {
                logMessage(`🔒 There's already a ${buildingName(tile.type)} here. Switch to 🔁 Remodel to replace it.`);
                spawnFloatingText(x, y, '🔒', '#c2410c');
                playSound('error');
            }
            return;
        }

        if ((tool === 'fence' || tool === 'pengate' || tool === 'path' || tool === 'restroom' || tool === 'incubator' || tool === 'pond' || isProp(tool)) && (state.creatures.some(c => c.x === x && c.y === y) || nestEggAt(x, y))) {
            if (!dragging) {
                logMessage("⚠️ Can't build directly on top of a creature!");
                playSound('error');
            }
            return;
        }

        if (tool === 'thunderjaw' && thunderjawBlocked()) {
            if (!dragging) { logMessage(thunderjawBlocked()); playSound('error'); }
            return;
        }
        if (tool === 'fernstatue' && fernStatueBlocked()) {
            if (!dragging) { logMessage(fernStatueBlocked()); playSound('error'); }
            return;
        }
        if (state.money < cost) {
            logMessage(`💸 Need $${cost} to build ${TOOLS[tool].name}!`);
            spawnFloatingText(x, y, `Need $${cost}`, '#ef4444');
            playSound('error');
            return;
        }

        // Remodeling gives back half of what the old thing cost (like Clear does)
        const refund = occupied ? Math.floor((TOOLS[tile.type]?.cost || 10) * 0.5) : 0;
        state.money += refund - cost;
        const isTrough = tool === 'food' || tool === 'meat';
        tile.type = isTrough ? 'food' : tool;          // Meat is a trough too, just with different food
        tile.foodLevel = isTrough ? 100 : 0;
        tile.foodKind = tool === 'meat' ? 'meat' : 'fruit';
        tile.dirt = 0;
        tile.incubating = null;

        const net = cost - refund;
        const label = !occupied ? (cost || !giftsLeft(tool) ? `-$${cost}` : '🎁 Free!') : net > 0 ? `🔁 -$${net}` : net < 0 ? `🔁 +$${-net}` : '🔁 Swapped';
        spawnFloatingText(x, y, label, net < 0 ? '#10b981' : '#ef4444');
        playSound('build');
        renderAround(x, y);
        popTile(x, y);
        recheckAllEnclosures();
        if (tool === 'meat') logMessage('🍖 Meat trough! Yeti, Imps and Dragons eat meat. Tap it to refill it when it runs out.');
        if (tool === 'pond' && !dragging) logMessage(habitatTiles.has(`${x},${y}`)
            ? '💧 Pond dug! Creatures in this pen drink from its edge.'
            : '💧 Pond dug! Put ponds inside a pen so creatures can reach them.');
        if (tool === 'incubator') logMessage(keeper && keeper.carrying
            ? '🥚 Incubator built! Tap it to have the Keeper put the egg inside.'
            : '🥚 Incubator built! When a pen lays a rare captive-bred egg, the Keeper brings it here to keep warm.');
        if (tool === 'pengate') logMessage('🚪 Gate built! Robots can now walk in and out of this pen. Creatures stay inside.');
        if (DRESSING_TYPES.includes(tool) && !dragging) logMessage(dressingMessage(tool, x, y));
        if (tool === 'thunderjaw') builtThunderjaw();
        useGift(tool);          // 📌 a free one from Fern's board gets used up
        if (tool === 'flowers' && decorNearPath(x, y)) noteRequest('decorate');
        if (SHOPS[tool] && !dragging) {
            const nextToPath = getNeighbors(x, y).some(n => state.grid[n.y][n.x].type === 'path');
            logMessage(!nextToPath ? `${TOOLS[tool].icon} Built! Guests only shop at a ${TOOLS[tool].name.toLowerCase()} right next to a path.`
                : tool === 'farmstand' ? '🧺 Farm stand open! Guests buy crops from your pantry at 1.5x the sell price.'
                : tool === 'snackcart' ? '🍦 Snack cart open! Guests love snacks, but watch out for wrappers on the path.'
                : '🎁 Gift stand open! Happy guests buy souvenirs on the way past.');
        }
        if (DECOR[tool] && !dragging) {
            const nearPath = decorNearPath(x, y);
            logMessage(nearPath
                ? `${TOOLS[tool].icon} ${TOOLS[tool].name} placed! Guests walking by within ${DECOR.range} squares will cheer up.`
                : `${TOOLS[tool].icon} Placed! Guests only enjoy decorations within ${DECOR.range} squares of a path.`);
        }
        if (tool === 'restroom') {
            const nextToPath = getNeighbors(x, y).some(n => state.grid[n.y][n.x].type === 'path');
            logMessage(nextToPath
                ? '🚻 Restroom open! Tap it to clean it when it gets dirty.'
                : '🚻 Built! Guests can only use it if a path runs right next to it.');
        }
        updateUI();
        return;
    }

    // CREATURE PLACEMENT
    const creatureDef = CREATURES.find(c => c.name === tool);
    if (creatureDef) {
        if (!state.unlockedCreatures.has(creatureDef.name)) { playSound('error'); return; }
        if (tile.type === 'fence' || tile.type === 'pengate') {
            logMessage(`⚠️ Can't place ${creatureDef.name} on a ${buildingName(tile.type)}!`);
            spawnFloatingText(x, y, 'Blocked!', '#ef4444');
            playSound('error');
            return;
        }
        if (state.money < creatureDef.cost) {
            logMessage(`💸 Need $${creatureDef.cost.toLocaleString()} for a ${creatureDef.name}!`);
            spawnFloatingText(x, y, `Need $${creatureDef.cost}`, '#ef4444');
            playSound('error');
            return;
        }

        state.money -= creatureDef.cost;
        const newCreature = {
            id: nextEntityId++,
            name: creatureDef.name,
            emoji: creatureDef.emoji,
            appeal: creatureDef.appeal,
            upkeep: creatureDef.upkeep,
            x, y,
            facing: 'left',
            hunger: 15, // 0 = full, 100 = starving
            thirst: 0,  // 0 = just drank, 100 = parched
            hatchIn: creatureDef.hatch,   // seconds until the egg hatches (0 = hatched)
            sex: randomSex(),             // 'M' or 'F': one of each in a pen can (rarely) lay an egg
            stress: 0,
            isEnclosed: false,
            enclosureTiles: []
        };

        state.creatures.push(newCreature);
        createCreatureDOM(newCreature);
        evaluateCreatureEnclosure(newCreature);
        updateHabitats();

        spawnFloatingText(x, y, `-$${creatureDef.cost.toLocaleString()}`, '#ef4444');
        playSound('creature');

        if (!newCreature.isEnclosed) {
            logMessage(`❗ ${creatureDef.name} isn't fenced in! Surround it with Fences.`);
        } else if (newCreature.comfort !== 'ok') {
            logMessage(comfortAdvice(newCreature));
        } else {
            logMessage(`🥚 A ${creatureDef.name} egg! It will hatch in ${creatureDef.hatch} seconds.`);
        }
        updateUI();
    }
}

/* =========================================================================
   ROBOT WORKER UNLOCK PROGRESSION
   ========================================================================= */
function recordEnclosedSpecies(speciesName) {
    if (!state.enclosedSpeciesEver.has(speciesName)) {
        state.enclosedSpeciesEver.add(speciesName);
        checkWorkerUnlock();
        updateUnlockTrackerUI();
    }
}

function checkWorkerUnlock() {
    if (state.workerUnlocked) return;
    if (robotGoalsMissing().length === 0) {
        state.workerUnlocked = true;
        playSound('unlock');
        logMessage("🎉 UNLOCKED: 🤖 Robot Worker ($10,000)! It can feed creatures or clean restrooms!");
        updateUnlockTrackerUI();
        updateRobotUI();
    }
}

// What's still stopping the robot unlock, as a list of short phrases (empty list = ready)
// short = true gives a compact version that fits the little message bar
function robotGoalsMissing(short = false) {
    const missing = [];
    const notFenced = STARTER_CREATURES.filter(c => !state.enclosedSpeciesEver.has(c.name)).map(c => c.name);
    if (notFenced.length) missing.push(`fence in ${notFenced.join(', ')}`);
    if (state.totalEarned < ROBOT_UNLOCK_EARNINGS) {
        const left = Math.ceil(ROBOT_UNLOCK_EARNINGS - state.totalEarned);
        missing.push(short ? `earn $${left.toLocaleString()} more`
            : `earn $${ROBOT_UNLOCK_EARNINGS.toLocaleString()} in total (now $${Math.floor(state.totalEarned).toLocaleString()})`);
    }
    return missing;
}

// "$12.3k/$30k" next to the robot tracker in the dock
function updateEarnedLabel() {
    const el = $('unlock-earned');
    if (!el || state.workerUnlocked) return;
    const k = n => `$${(n / 1000).toFixed(1).replace('.0', '')}k`;
    const text = `${k(Math.min(state.totalEarned, ROBOT_UNLOCK_EARNINGS))}/${k(ROBOT_UNLOCK_EARNINGS)}`;
    if (el.textContent !== text) el.textContent = text;
    el.classList.toggle('ok', state.totalEarned >= ROBOT_UNLOCK_EARNINGS);
}

function updateUnlockTrackerUI() {
    $('species-checklist').innerHTML = STARTER_CREATURES.map(c => {
        const done = state.enclosedSpeciesEver.has(c.name);
        return `<span class="chip ${done ? 'done' : ''}" title="${c.name}: ${done ? 'Enclosed!' : 'Not yet enclosed'}">${art(c.art)}</span>`;
    }).join('');

    const workerBtn = $('tool-worker');
    $('unlock').classList.toggle('ready', state.workerUnlocked);
    if (state.workerUnlocked) {
        $('unlock-label').innerHTML = `${art('robot')} Unlocked!`;
        workerBtn.classList.remove('locked');
        $('worker-lock').style.display = 'none';
    } else {
        const done = STARTER_CREATURES.filter(c => state.enclosedSpeciesEver.has(c.name)).length;
        $('unlock-label').innerHTML = `${art('robot')} ${done}/${STARTER_CREATURES.length}`;
        workerBtn.classList.add('locked');
        updateEarnedLabel();
    }
}

/* =========================================================================
   CREATURE UNLOCKS & PARK AREAS
   Each creature has an "unlock" rule. Every second we check the rules;
   once a creature unlocks it stays unlocked, even if your rating dips.
   ========================================================================= */
// Catchable creatures only show up in the shop after you've caught this many in the wild
function catchesOf(species) { return state.catchCount[species] || 0; }

function requirementMet(rule) {
    if (!rule) return true;
    if (rule.caught) return catchesOf(rule.caught) >= (rule.count || 1);
    if (rule.firstCatch) return state.caughtSpecies.size > 0;
    if (rule.quest) return lessonFinished(rule.quest);          // a legend: Fern's lesson (js/story.js)
    if (rule.area && !areaOwned(rule.area)) return false;
    if (rule.stars && state.rating < rule.stars) return false;
    if (rule.guests && state.totalGuests < rule.guests) return false;
    return true;
}

// "Fairy" -> "Fairies", "Mirage Fox" -> "Mirage Foxes" (1 stays as it is)
function plural(name, n) {
    if (n === 1) return name;
    if (/[^aeiou]y$/i.test(name)) return name.slice(0, -1) + 'ies';
    if (/(x|s|ch|sh)$/i.test(name)) return name + 'es';
    return name + 's';
}

// e.g. "⭐ 2.0 and 40 guests (now ⭐ 1.6, 22 guests)"
function requirementText(def, withProgress = false) {
    const r = def.unlock || {};
    if (r.caught) return `catching ${r.count || 1} wild ${plural(r.caught, r.count || 1)} (🧭 Wildlands Trailhead)` + (withProgress ? ` (${Math.min(catchesOf(r.caught), r.count || 1)}/${r.count || 1} so far)` : '');
    if (r.firstCatch) return 'your first creature from the Wildlands (🧭 Trailhead)';
    if (r.quest) { const L = STORY.find(l => l.key === r.quest); return `finishing Fern's lesson "${L ? L.title : r.quest}" (📌)`; }
    const parts = [];
    if (r.area) parts.push(`${AREAS[r.area].icon} owning ${AREAS[r.area].name}`);
    if (r.stars) parts.push(`⭐ ${r.stars.toFixed(1)}`);
    if (r.guests) parts.push(`${r.guests} guests`);
    let text = parts.join(' and ');
    if (withProgress) {
        const now = [];
        if (r.stars) now.push(`⭐ ${state.rating.toFixed(1)}`);
        if (r.guests) now.push(`${state.totalGuests} guests`);
        if (now.length) text += ` (now ${now.join(', ')})`;
    }
    return text;
}

function checkCreatureUnlocks() {
    CREATURES.forEach(def => {
        if (state.unlockedCreatures.has(def.name) || !requirementMet(def.unlock)) return;
        state.unlockedCreatures.add(def.name);
        playSound('unlock');
        logMessage(`🔓 New creature unlocked: ${def.emoji} ${def.name}! It needs a pen of ${def.minPen}+ squares.`);
        updateCreatureButtons();
        markToolGroupNew('creatures');
    });
}

// Grey out and lock creature buttons you can't buy yet. The price spot shows what's needed.
function updateCreatureButtons() {
    CREATURES.forEach(def => {
        const btn = $(`tool-${def.name}`);
        if (!btn) return;
        const locked = !state.unlockedCreatures.has(def.name);
        btn.classList.toggle('locked', locked);
        const r = def.unlock || {};
        btn.querySelector('.price').textContent = !locked ? `$${def.cost.toLocaleString()}`
            : r.caught ? `🧭 ${Math.min(catchesOf(r.caught), r.count || 1)}/${r.count || 1}`
            : r.firstCatch ? '🧭 Explore'
            : r.quest ? '📜 Legend'
            : r.area && !areaOwned(r.area) ? `${AREAS[r.area].icon} Land`
            : r.stars ? `⭐ ${r.stars.toFixed(1)}` : "🔒";
    });
}

// Called every tick: keeps the goal pill (and an open area card) up to date
function checkLandGoal() {
    updateGoalPill();
}

// The little pill at the top-left of the map: progress toward the new land
function updateGoalPill() {
    const pill = $('goal-pill');
    if (!state.parkOpen) {
        const html = state.creatures.length || state.carrier.length
            ? '🎉 Opening soon: let guests see a creature from a path'
            : "🧭 Find your first creature at the Wildlands Trailhead";
        if (pill.innerHTML !== html) pill.innerHTML = html;
        pill.classList.add('show');
        return;
    }
    // Next land to buy: "🏜️ ⭐ 1.6/2.0 · $1.2k/$3k", or a nudge to clear land you've bought
    const owned = AREA_ORDER.find(k => state.areas[k] === 'owned');
    const key = owned || nextArea();
    if (!key) { pill.classList.remove('show'); return; }
    const a = AREAS[key];
    const k = n => n >= 1000 ? `$${(n / 1000).toFixed(n % 1000 && n < 10000 ? 1 : 0)}k` : `$${Math.floor(n)}`;
    const html = owned ? `${a.icon} 🧹 Clear ${a.name}`
        : !deedProblem(key) ? `${a.icon} <span class="ok">${a.name} is for sale!</span>`
        : `${a.icon} <span class="${state.rating >= a.stars ? 'ok' : 'no'}">⭐ ${state.rating.toFixed(1)}/${a.stars.toFixed(1)}</span>`
          + ` · <span class="${state.money >= a.deed ? 'ok' : 'no'}">${k(state.money)}/${k(a.deed)}</span>`;
    if (pill.innerHTML !== html) pill.innerHTML = html;
    pill.classList.add('show');
}

// The Goals list in the ☰ menu
const GOALS_SHOWN = 3;
function renderGoals() {
    const rows = [];
    const lesson = storyGoalRow();      // 📜 Fern's current lesson comes first
    if (lesson) rows.push(lesson);
    const requests = requestGoalRow();  // 📌 then today's requests
    if (requests) rows.push(requests);
    AREA_ORDER.forEach(key => {
        const a = AREAS[key];
        const st = state.areas[key];
        if (a.parent && !areaOwned(a.parent)) return;     // an expansion shows up once you own its area
        if (st === 'cleared') {
            rows.push(`<div class="goal done" onclick="openAreaCard('${key}')"><span class="e">${a.icon}</span><div><b>${a.name}</b>Yours, and all clear</div></div>`);
        } else if (st === 'owned') {
            rows.push(`<div class="goal" onclick="openAreaCard('${key}')"><span class="e">${a.icon}</span><div><b>${a.name}</b>Yours! ${brushLeft(key)} squares left to clear</div></div>`);
        } else {
            rows.push(`<div class="goal" onclick="openAreaCard('${key}')"><span class="e">${a.icon}</span><div><b>Buy ${a.name}</b>
                <span class="${state.rating >= a.stars ? 'ok' : ''}">⭐ ${state.rating.toFixed(1)} / ${a.stars.toFixed(1)}</span> ·
                <span class="${state.money >= a.deed ? 'ok' : ''}">$${state.money.toLocaleString()} / $${a.deed.toLocaleString()}</span></div></div>`);
        }
    });
    if (!state.workerUnlocked) {
        rows.push(`<div class="goal"><span class="e">${art('robot')}</span><div><b>Unlock Robot Workers</b>Still need to ${robotGoalsMissing().join(' and ')}</div></div>`);
    }
    CREATURES.forEach(def => {
        if (state.unlockedCreatures.has(def.name) || !def.unlock) return;
        rows.push(`<div class="goal"><span class="e">${art(def.art)}</span><div><b>${def.name}</b>Unlocks with ${requirementText(def, true)}</div></div>`);
    });
    // Show the next few, and fold the rest away so the list stays short
    const todo = rows.filter(r => !r.includes('goal done')), done = rows.filter(r => r.includes('goal done'));
    const fold = (title, list) => list.length ? `<details class="fold"><summary>${title}</summary>${list.join('')}</details>` : '';
    $('goal-list').innerHTML = (todo.length ? todo.slice(0, GOALS_SHOWN).join('') : '<div class="goal"><span class="e">🌟</span><div><b>All done!</b>You finished every goal here.</div></div>')
        + fold(`More goals (${todo.length - GOALS_SHOWN})`, todo.slice(GOALS_SHOWN))
        + fold(`✅ Finished (${done.length})`, done);
}

/* =========================================================================
   ENCLOSURE DETECTION (Flood-fill)
   Spreads out from the creature like spilled paint. If the paint reaches
   the edge of the map (or gets huge), the pen isn't closed.
   ========================================================================= */
// Spill paint from one square: which squares does it reach, and is it a closed pen?
function penFrom(x, y, brokenIsWall) {
    const visited = new Set();
    const queue = [{ x, y }];
    const areaTiles = [];
    let touchesEdge = false;
    const MAX_ENCLOSURE_SIZE = 75;

    while (queue.length > 0) {
        const curr = queue.shift();
        const key = `${curr.x},${curr.y}`;
        if (visited.has(key)) continue;
        visited.add(key);

        if (curr.x === 0 || curr.x === GRID_SIZE.w - 1 || curr.y === 0 || curr.y === GRID_SIZE.h - 1) {
            touchesEdge = true;
        }
        if (state.grid[curr.y][curr.x].type === 'brush') touchesEdge = true;   // brush and unbought land leak, like the map edge

        areaTiles.push(curr);
        if (areaTiles.length > MAX_ENCLOSURE_SIZE) {
            touchesEdge = true;
            break;
        }

        for (const n of getNeighbors(curr.x, curr.y)) {
            const nType = state.grid[n.y][n.x].type;
            if (OPEN_WALLS.includes(nType)) touchesEdge = true;      // grass next to a path: guests could reach in
            if (brokenIsWall && nType === 'broken') continue;         // "would it be closed once the fence is fixed?"
            if (!WALL_TYPES.includes(nType) && !visited.has(`${n.x},${n.y}`)) {
                queue.push(n);
            }
        }
    }
    return { tiles: areaTiles, closed: !touchesEdge && areaTiles.length >= 1 };
}

function evaluateCreatureEnclosure(creature) {
    const pen = penFrom(creature.x, creature.y);
    const areaTiles = pen.tiles;
    const touchesEdge = !pen.closed;

    creature.isEnclosed = !touchesEdge && areaTiles.length >= 1;
    creature.enclosureTiles = areaTiles;
    creature.comfort = penComfort(creature);
    if (creature.isEnclosed) creature.escaped = false;     // back behind a fence = safe again

    if (creature.isEnclosed) {
        recordEnclosedSpecies(creature.name);
    }
    updateCreatureDOM(creature);
}

/* Is the pen right for this creature?
   'ok'       = happy home
   'cramped'  = pen has fewer squares than the creature's minPen
   'wrongHome'= most of the pen isn't the creature's ground (e.g. a Yeti on grass)
   An uncomfortable creature still counts as fenced in, but guests aren't impressed. */
function penComfort(creature) {
    if (!creature.isEnclosed) return 'ok';
    const def = CREATURES.find(c => c.name === creature.name);
    if (!def) return 'ok';
    if (def.habitat === 'water') {
        // A LAGOON PEN: at least half of the pen is Pond squares
        const water = creature.enclosureTiles.filter(p => state.grid[p.y][p.x].type === 'pond').length;
        if (water < creature.enclosureTiles.length * 0.5) return 'wrongHome';
    } else if (def.habitat !== 'any') {
        const matching = creature.enclosureTiles.filter(p => (state.grid[p.y][p.x].terrain || 'meadow') === def.habitat).length;
        if (matching < creature.enclosureTiles.length * 0.6) return 'wrongHome';
    }
    if (creature.enclosureTiles.length < def.minPen) return 'cramped';
    return 'ok';
}

// A short "why is my creature unhappy" sentence for messages
function comfortAdvice(creature) {
    const def = CREATURES.find(c => c.name === creature.name);
    if (creature.comfort === 'cramped') {
        return `😣 ${def.name} feels cramped! Its pen needs at least ${def.minPen} squares (now ${creature.enclosureTiles.length}).`;
    }
    if (creature.comfort === 'wrongHome') {
        const hab = HABITATS[def.habitat];
        return `${hab.wrongIcon} ${def.name} wants a pen on ${hab.icon} ${hab.name}!`;
    }
    return '';
}

function recheckAllEnclosures() {
    state.creatures.forEach(c => evaluateCreatureEnclosure(c));
    updateHabitats();
}

/* Tints every square inside a closed pen so the player can see it worked. */
function updateHabitats() {
    habitatTiles = new Set();
    state.creatures.forEach(c => {
        if (c.isEnclosed) c.enclosureTiles.forEach(p => habitatTiles.add(`${p.x},${p.y}`));
    });
    for (let y = 0; y < GRID_SIZE.h; y++) {
        for (let x = 0; x < GRID_SIZE.w; x++) {
            const type = state.grid[y][x].type;
            const inside = habitatTiles.has(`${x},${y}`) && (type === 'grass' || type === 'food' || DRESSING_TYPES.includes(type));
            tileElements[y][x].classList.toggle('habitat', inside);
        }
    }
}

/* =========================================================================
   CREATURE AI: WANDERING, EATING, & STATUS BUBBLES
   ========================================================================= */
function updateCreatures() {
    state.creatures.forEach(creature => {
        // Still an egg? Count down, and hatch at zero.
        if (creature.hatchIn > 0) {
            creature.hatchIn--;
            if (creature.hatchIn === 0) hatchCreature(creature);
            updateCreatureDOM(creature);
            return;      // eggs don't move or get hungry
        }

        creature.hunger = Math.min(100, creature.hunger + FEEDING.hungerPerSecond * (TRAITS[creature.trait] ? TRAITS[creature.trait].hunger : 1));
        if (creature.isEnclosed && CREATURES.find(d => d.name === creature.name)?.tidies && Math.random() < HOB_TIDY.chance) hobTidy(creature);
        creature.thirst = swims(creature) && state.grid[creature.y][creature.x].type === 'pond'
            ? 0                                                     // a swimmer in its pond is never thirsty
            : Math.min(100, (creature.thirst || 0) + WATER_RULES.thirstPerSecond * weatherThirst());   // 🥵 faster in a heat wave
        updateStress(creature);

        // Recaptured creatures doze in place for a while
        if (creature.sedatedFor > 0) {
            creature.sedatedFor--;
            updateCreatureDOM(creature);
            return;
        }

        let targetTile = null;
        const diet = dietOf(creature);      // 'fruit' or 'meat': they ignore the other kind
        if (creature.hunger >= 45) {
            const searchPool = creature.isEnclosed ? creature.enclosureTiles : getNeighbors(creature.x, creature.y);
            const foodTiles = searchPool.filter(pos => hasFoodFor(state.grid[pos.y][pos.x], diet));
            if (foodTiles.length > 0) targetTile = foodTiles[0];
        }
        // Thirstier than hungry? Head for the nearest pond instead.
        if (creature.thirst >= 45 && (!targetTile || creature.thirst > creature.hunger)) {
            const pond = nearestPond(creature);
            if (pond) targetTile = pond;
        }

        const neighbors = getNeighbors(creature.x, creature.y).filter(pos => {
            const t = state.grid[pos.y][pos.x].type;
            if (creature.isEnclosed) return t === 'grass' || t === 'food' || (t === 'pond' && swims(creature));
            return t !== 'fence' && t !== 'pengate' && t !== 'entrance' && t !== 'restroom' && t !== 'incubator' && t !== 'pond' && t !== 'cottage' && t !== 'brush' && !isProp(t);   // a broken fence is a gap they CAN walk through
        });

        if (neighbors.length > 0) {
            let nextPos;
            if (targetTile) {
                neighbors.sort((a, b) => dist(a, targetTile) - dist(b, targetTile));
                nextPos = neighbors[0];
            } else if (Math.random() < 0.7) {
                nextPos = neighbors[Math.floor(Math.random() * neighbors.length)];
            }

            if (nextPos) {
                if (nextPos.x !== creature.x) creature.facing = nextPos.x > creature.x ? 'right' : 'left';
                creature.x = nextPos.x;
                creature.y = nextPos.y;
            }
        }

        // Standing at the water's edge: have a drink
        if (creature.thirst > 20 && nextToPond(creature.x, creature.y)) {
            creature.thirst = Math.max(0, creature.thirst - WATER_RULES.drink);
            spawnFloatingText(creature.x, creature.y, '💧 Slurp!', '#2f7fb8');
        }

        const currentTile = state.grid[creature.y][creature.x];
        if (hasFoodFor(currentTile, diet) && creature.hunger > 20) {
            creature.hunger = Math.max(0, creature.hunger - FEEDING.bite);
            currentTile.foodLevel = Math.max(0, currentTile.foodLevel - FEEDING.biteFood);
            spawnFloatingText(creature.x, creature.y, diet === 'meat' ? '😋 Chomp!' : '😋 Nom!', '#16a34a');
            // The empty trough STAYS. It just needs refilling.
            if (currentTile.foodLevel === 0) {
                logMessage(`🍽️ A ${FOODS[diet].name} trough in the ${creature.name} pen is empty. Tap it to refill!`);
            }
            renderTile(creature.x, creature.y);
        }

        updateCreatureDOM(creature);
    });
}

function hatchCreature(creature) {
    spawnFloatingText(creature.x, creature.y, `🐣 ${creature.name}!`, '#f59e0b');
    playSound('creature');
    if (Math.random() < 0.5 || creature.appeal >= 65) logMessage(`🐣 Your ${creature.name} hatched!`);
}

/* Stress goes up when a strong creature is starving or uncomfortable, and down when
   it's happy. Only creatures marked "strong" can break out. */
function updateStress(creature) {
    const def = CREATURES.find(c => c.name === creature.name);
    if (!def || !def.strong || !creature.isEnclosed) {
        creature.stress = 0;
        return;
    }
    let change = STRESS_RULES.calm;
    if (creature.hunger >= 90 || (creature.thirst || 0) >= 90) change = STRESS_RULES.starving;
    else if (creature.comfort !== 'ok') change = STRESS_RULES.uncomfortable;
    creature.stress = clamp((creature.stress || 0) + change, 0, 100);
    if (creature.stress >= 100) breakOut(creature);
}

// The creature smashes the fence closest to it and runs!
function breakOut(creature) {
    const pen = new Set(creature.enclosureTiles.map(p => `${p.x},${p.y}`));
    let best = null;
    forEachTile((tile, x, y) => {
        if (tile.type !== 'fence') return;
        const touchesPen = getNeighbors(x, y).some(n => pen.has(`${n.x},${n.y}`));
        if (!touchesPen) return;
        const d = dist(creature, { x, y });
        if (!best || d < best.d) best = { x, y, d };
    });
    creature.stress = 0;
    if (!best) return;

    const wasPenned = state.creatures.filter(c => c.isEnclosed);
    state.grid[best.y][best.x].type = 'broken';
    renderAround(best.x, best.y);
    popTile(best.x, best.y);
    recheckAllEnclosures();          // the pen is open now, so its creatures are loose
    // Everyone who just lost their fence (pen-mates too) counts as escaped
    wasPenned.filter(c => !c.isEnclosed).forEach(c => {
        c.escaped = true;
        c.home = { x: c.x, y: c.y };
    });

    playSound('alarm');
    const vp = $('viewport');
    vp.classList.remove('alarm');
    void vp.offsetWidth;
    vp.classList.add('alarm');
    setTimeout(() => vp.classList.remove('alarm'), 3200);
    spawnFloatingText(best.x, best.y, '💥 CRASH!', '#e5484d');
    logMessage(`🚨 BREAKOUT! The ${creature.name} smashed a fence! Tap it to recapture, then fix the fence.`);
}

/* Put an escaped creature back home. By hand it costs a fee; Ranger robots do it free.
   It dozes for a while so you have time to repair the fence. */
function captureCreature(creature, who) {
    const def = CREATURES.find(c => c.name === creature.name);
    const fee = who === 'player' ? Math.max(50, Math.round(def.cost * STRESS_RULES.captureFee)) : 0;
    if (state.money < fee) {
        logMessage(`💸 Need $${fee.toLocaleString()} to recapture the ${creature.name}!`);
        playSound('error');
        return;
    }
    state.money -= fee;
    const home = recaptureSpot(creature);
    creature.x = creature.fromX = home.x;     // fromX too, so it appears there instead of gliding
    creature.y = creature.fromY = home.y;
    creature.sedatedFor = STRESS_RULES.sedateSeconds;
    creature.stress = 0;
    creature.hunger = Math.min(creature.hunger, 40);   // a snack in the transport crate
    evaluateCreatureEnclosure(creature);
    updateHabitats();
    playSound('coin');
    spawnFloatingText(home.x, home.y, who === 'robot' ? '🛡️ Caught!' : `💤 -$${fee}`, '#6366f1');
    const broken = countBrokenFences();
    logMessage(broken > 0
        ? `💤 ${creature.name} is back home, sleeping. Fix the broken fence before it wakes up, or tap it and pick 🚚 Move to give it another pen!`
        : `💤 ${creature.name} is safely back home.`);
    updateUI();
}

/* Where a recaptured creature goes: its old spot if that's inside a pen (a pen with a
   broken fence counts, since you'll fix it), else a free square in a closed pen that
   already holds its species, else any closed pen. If there's no pen at all, it stays
   where it was saved (and the message says to build one). */
function recaptureSpot(creature) {
    const home = creature.home || { x: creature.x, y: creature.y };
    const okSquare = (x, y) => {
        const t = state.grid[y] && state.grid[y][x];
        return t && !WALL_TYPES.includes(t.type) && t.type !== 'broken' && t.type !== 'brush' && !isProp(t.type) && t.type !== 'food' && t.type !== 'pond';
    };
    if (okSquare(home.x, home.y) && penFrom(home.x, home.y, true).closed) return home;
    // Every closed pen that has creatures in it, best first: one with the same species,
    // else the one with the most room to spare
    const pens = new Map();
    state.creatures.forEach(c => {
        if (c === creature || !c.isEnclosed || c.escaped || c.hatchIn > 0) return;
        const pen = penFrom(c.x, c.y);
        if (!pen.closed) return;
        const key = pen.tiles.map(t => t.x + ',' + t.y).sort()[0];
        if (!pens.has(key)) pens.set(key, { pen, same: false, need: 0, at: new Set() });
        const P = pens.get(key);
        if (c.name === creature.name) P.same = true;
        P.need += (CREATURES.find(d => d.name === c.name) || {}).minPen || 4;
        P.at.add(c.x + ',' + c.y);
    });
    const ranked = [...pens.values()].sort((a, b) =>
        (b.same - a.same) || ((b.pen.tiles.length - b.need) - (a.pen.tiles.length - a.need)));
    for (const P of ranked) {
        const spot = P.pen.tiles.find(t => okSquare(t.x, t.y) && !P.at.has(t.x + ',' + t.y));
        if (spot) { creature.home = spot; return spot; }
    }
    return home;
}

/* Once, for parks saved before v2.24.0: grass boxed in by paths used to count as a pen.
   Creatures "living" in a spot like that move into a real pen (one with their species
   if possible), and the log says so. */
function rehomeAfterPenRule() {
    if (state.penRule >= 2) return;
    state.penRule = 2;
    const moved = [];
    state.creatures.forEach(c => {
        if (c.isEnclosed || c.escaped || c.hatchIn > 0) return;
        c.home = null;
        const spot = recaptureSpot(c);
        if (spot.x === c.x && spot.y === c.y) return;
        c.x = c.fromX = spot.x; c.y = c.fromY = spot.y;
        c.home = null;
        evaluateCreatureEnclosure(c);
        moved.push(c.nickname || c.name);
    });
    if (moved.length) {
        updateHabitats();
        setTimeout(() => logMessage(`🚚 Only fences make pens now, not paths. ${moved.join(', ')} moved into a fenced pen. Check that pens aren't too crowded!`), 2500);
    }
}

function countBrokenFences() {
    let n = 0;
    forEachTile(t => { if (t.type === 'broken') n++; });
    return n;
}

/* =========================================================================
   ROBOT WORKER AI: PHASES THROUGH FENCES TO AUTO-FEED & BOOST IDLE REVENUE
   ========================================================================= */
function updateWorkers() {
    if (state.workers.length === 0) return;

    state.workers.forEach(worker => {
        if (worker.cooldown > 0) worker.cooldown--;
        worker.midX = worker.midY = undefined;

        // Each robot does whichever job you picked in the 🤖 Robots panel.
        // If there's nothing to do for that job, it patrols and earns idle tips.
        const doJob = { feed: robotFeed, clean: robotClean, ranger: robotRanger, multi: robotMulti }[worker.job] || robotFeed;
        if (worker.job === 'multi' && !hasUpgrade(worker, 'multi')) worker.job = 'feed';
        const busy = doJob(worker);
        if (!busy) robotIdle(worker);

        // ⚡ Turbo Wheels: a busy robot gets a second turn every second.
        // We remember the square in between (midX/midY) so the slide
        // animation goes around corners instead of cutting through fences.
        if (busy && hasUpgrade(worker, 'fast')) {
            const midX = worker.x, midY = worker.y;
            if (doJob(worker) && (worker.x !== midX || worker.y !== midY)) {
                worker.midX = midX;
                worker.midY = midY;
            }
        }

        updateWorkerDOM(worker);
    });
    updateGateDoors();
}

/* ----- How robots get around -----
   Robots WALK now: fences and buildings block them, so to reach a creature
   inside a pen, the pen needs a Gate. They find the shortest route with the
   same "breadth-first search" idea guests use (see stepToward). */
function robotCanEnter(x, y) {
    const t = state.grid[y][x].type;
    return t !== 'fence' && t !== 'restroom' && t !== 'tent' && t !== 'incubator' && t !== 'pond' && t !== 'cottage' && t !== 'brush' && !isProp(t);      // gates, paths, grass, food and broken fences are fine
}

// Returns 'here' if the robot is already at a goal square, the next {x, y} step, or null if no route.
function robotRoute(start, isGoal) {
    if (isGoal(start.x, start.y)) return 'here';
    const startKey = `${start.x},${start.y}`;
    const cameFrom = new Map([[startKey, null]]);
    const queue = [{ x: start.x, y: start.y }];
    while (queue.length > 0) {
        const curr = queue.shift();
        if (isGoal(curr.x, curr.y)) {
            let step = curr;
            while (cameFrom.get(`${step.x},${step.y}`) !== startKey) {
                const [px, py] = cameFrom.get(`${step.x},${step.y}`).split(',').map(Number);
                step = { x: px, y: py };
            }
            return step;
        }
        for (const n of getNeighbors(curr.x, curr.y)) {
            const key = `${n.x},${n.y}`;
            if (cameFrom.has(key) || !robotCanEnter(n.x, n.y)) continue;
            cameFrom.set(key, `${curr.x},${curr.y}`);
            queue.push(n);
        }
    }
    return null;
}

// Squares where a robot counts as "next to" a creature. For a penned creature
// that means inside its pen (or on its gate), so robots can't feed through a fence.
function nextToCreature(creature) {
    const inside = creature.isEnclosed ? new Set(creature.enclosureTiles.map(p => `${p.x},${p.y}`)) : null;
    return (x, y) => dist({ x, y }, creature) <= 1.5
        && (!inside || inside.has(`${x},${y}`) || state.grid[y][x].type === 'pengate');
}
const nextToSquare = target => (x, y) => dist({ x, y }, target) <= 1.5;

// Take one step along the route. Returns true once the robot has arrived.
function robotMove(worker, step) {
    if (step === 'here' || !step) return step === 'here';
    if (step.x !== worker.x) worker.facing = step.x > worker.x ? 'right' : 'left';
    worker.x = step.x;
    worker.y = step.y;
    return false;
}

// Robots say (once per creature) when a pen has no gate for them
const gateWarnings = new Set();
function warnNeedsGate(creature) {
    if (gateWarnings.has(creature.id)) return;
    gateWarnings.add(creature.id);
    logMessage(`🚪 Robots can't get into the ${creature.name} pen. Add a Gate to its fence!`);
    spawnFloatingText(creature.x, creature.y, '🚪 Needs a gate', '#c2410c');
}

// Gates swing open while a robot stands in them
let openGates = new Set();
function updateGateDoors() {
    const walkers = keeper ? [...state.workers, keeper] : state.workers;
    const now = new Set(walkers.filter(w => state.grid[w.y][w.x].type === 'pengate').map(w => `${w.x},${w.y}`));
    new Set([...openGates, ...now]).forEach(key => {
        const [x, y] = key.split(',').map(Number);
        const el = tileElements[y] && tileElements[y][x];
        if (el) el.classList.toggle('open', now.has(key));
    });
    openGates = now;
}

/* FEED job, in order of importance:
     1. refill EMPTY troughs (an empty trough means a whole pen goes hungry)
     2. feed the hungriest creature
     3. top up troughs that are running low
   Each helper returns true if it found something to do, and "||" means
   "try the next one only if that one had nothing to do".
   Returns true if the robot had something to do. */
function robotFeed(worker) {
    worker.blockedBy = null;
    return refillTrough(worker, true) || feedHungryCreature(worker) || refillTrough(worker, false);
}

/* 🔀 BOTH job (Multitask upgrade): the urgent feeding jobs first, then cleaning,
   then the "nice to have" trough top-ups. */
function robotMulti(worker) {
    worker.blockedBy = null;
    return refillTrough(worker, true) || feedHungryCreature(worker) || robotClean(worker) || refillTrough(worker, false);
}

// Walk to the hungriest creature and feed it, then stock its pen
function feedHungryCreature(worker) {
    // Hungriest first, skipping any the robot can't walk to (a pen with no gate)
    const hungry = state.creatures.filter(c => c.hunger > 30 && !(c.hatchIn > 0)).sort((a, b) => b.hunger - a.hunger);
    let targetCreature = null, step = null;
    for (const c of hungry) {
        step = robotRoute(worker, nextToCreature(c));
        if (step) { targetCreature = c; break; }
        warnNeedsGate(c);
        if (!worker.blockedBy) worker.blockedBy = c.name;
    }
    if (!targetCreature) return false;

    worker.task = 'Feeding';
    worker.target = null;
    if (robotMove(worker, step) || nextToCreature(targetCreature)(worker.x, worker.y)) {
        targetCreature.hunger = 0;
        updateCreatureDOM(targetCreature);
        spawnFloatingText(targetCreature.x, targetCreature.y, '🤖⚡ Fed!', '#3b82f6');

        if (targetCreature.isEnclosed) stockPen(targetCreature);
        worker.cooldown = 2;
    }
    return true;
}

/* After feeding a creature, a robot makes sure its pen has a trough of the
   RIGHT food: it tops one up, switches an empty wrong-food trough, or builds one. */
function stockPen(creature) {
    const kind = dietOf(creature);
    const troughs = creature.enclosureTiles.filter(p => state.grid[p.y][p.x].type === 'food');
    const right = troughs.find(p => troughKind(state.grid[p.y][p.x]) === kind);
    if (right) {
        if (state.grid[right.y][right.x].foodLevel < 80) fillTrough(right.x, right.y, kind, 'robot');
        return;
    }
    const emptyWrong = troughs.find(p => state.grid[p.y][p.x].foodLevel <= 0);
    if (emptyWrong) { fillTrough(emptyWrong.x, emptyWrong.y, kind, 'robot'); return; }

    const price = TOOLS[FOODS[kind].tool].cost;
    const spot = creature.enclosureTiles.find(p => state.grid[p.y][p.x].type === 'grass'
        && !state.creatures.some(c => c.x === p.x && c.y === p.y));
    if (!spot || state.money < price) return;
    state.money -= price;
    Object.assign(state.grid[spot.y][spot.x], { type: 'food', foodLevel: 100, foodKind: kind });
    renderAround(spot.x, spot.y);
    popTile(spot.x, spot.y);
    spawnFloatingText(spot.x, spot.y, `🤖${FOODS[kind].icon} New trough`, '#d97706');
}

/* Feed robots walk to troughs and fill them back up.
   emptyOnly = true:  only troughs that are completely EMPTY (done first)
   emptyOnly = false: any trough under TROUGH_LOW %
   They only refill food that a creature in that pen actually eats,
   pick the closest trough, and two robots won't chase the same one. */
function refillTrough(worker, emptyOnly) {
    const claimed = new Set(state.workers.filter(w => w !== worker && w.target).map(w => w.target));
    const wanted = new Map();   // "x,y" -> set of diets of the creatures in that pen
    state.creatures.forEach(c => {
        if (!c.isEnclosed || c.hatchIn > 0) return;
        c.enclosureTiles.forEach(p => {
            const key = `${p.x},${p.y}`;
            if (!wanted.has(key)) wanted.set(key, new Set());
            wanted.get(key).add(dietOf(c));
        });
    });
    const low = [];
    forEachTile((tile, x, y) => {
        const key = `${x},${y}`;
        if (tile.type !== 'food' || claimed.has(key)) return;
        if (emptyOnly ? tile.foodLevel > 0 : tile.foodLevel >= TROUGH_LOW) return;
        if (!wanted.has(key) || !wanted.get(key).has(troughKind(tile))) return;
        if (state.money < refillPrice(tile, troughKind(tile))) return;
        low.push({ x, y });
    });
    low.sort((a, b) => dist(worker, a) - dist(worker, b));
    for (const t of low) {
        const onTrough = (x, y) => x === t.x && y === t.y;
        const step = robotRoute(worker, onTrough);
        if (!step) continue;               // trough is in a pen with no gate
        worker.target = `${t.x},${t.y}`;
        worker.task = emptyOnly ? 'RefillingEmpty' : 'Refilling';
        if (robotMove(worker, step) || onTrough(worker.x, worker.y)) {
            const tile = state.grid[t.y][t.x];
            fillTrough(t.x, t.y, troughKind(tile), 'robot');
            worker.target = null;
            worker.cooldown = 2;
        }
        return true;
    }
    worker.target = null;
    return false;
}

/* CLEAN job, in order of importance:
     1. restrooms that are getting gross (50%+ dirty), dirtiest first
     2. litter on the paths, closest first
     3. restrooms that are a bit dirty (25%+)
   Two robots won't chase the same restroom or piece of litter. */
function robotClean(worker) {
    const claimed = new Set(state.workers.filter(w => w !== worker && w.target).map(w => w.target));
    return cleanDirtiestRestroom(worker, claimed, 50) || pickUpNearestLitter(worker, claimed) || cleanDirtiestRestroom(worker, claimed, 25);
}

function cleanDirtiestRestroom(worker, claimed, minDirt) {
    let best = null;
    forEachTile((tile, x, y) => {
        if (tile.type !== 'restroom' || tile.dirt < minDirt || claimed.has(`${x},${y}`)) return;
        if (!best || tile.dirt > best.dirt) best = { x, y, dirt: tile.dirt };
    });
    worker.target = best ? `${best.x},${best.y}` : null;
    if (!best) return false;

    const step = robotRoute(worker, nextToSquare(best));
    if (!step) { worker.target = null; return false; }
    worker.task = 'Cleaning';
    if (robotMove(worker, step) || nextToSquare(best)(worker.x, worker.y)) {
        cleanRestroom(best.x, best.y, 'robot');
        worker.target = null;
        worker.cooldown = 2;
    }
    return true;
}

function pickUpNearestLitter(worker, claimed) {
    const spots = [];
    forEachTile((tile, x, y) => {
        if (tile.type === 'path' && tile.litter > 0 && !claimed.has(`${x},${y}`)) spots.push({ x, y });
    });
    spots.sort((a, b) => dist(worker, a) - dist(worker, b));
    for (const spot of spots.slice(0, 5)) {        // only try the 5 closest, to keep things quick
        const onSpot = (x, y) => x === spot.x && y === spot.y;
        const step = robotRoute(worker, onSpot);
        if (!step) continue;
        worker.target = `${spot.x},${spot.y}`;
        worker.task = 'Litter';
        if (robotMove(worker, step) || onSpot(worker.x, worker.y)) {
            pickUpLitter(spot.x, spot.y, 'robot');
            worker.target = null;
        }
        return true;
    }
    worker.target = null;
    return false;
}

/* RANGER job: first catch any escaped creature, then repair broken fences ($10 each). */
function robotRanger(worker) {
    const runaways = state.creatures.filter(c => c.escaped && !c.sedatedFor);
    if (runaways.length > 0) {
        runaways.sort((a, b) => dist(worker, a) - dist(worker, b));
        for (const target of runaways) {
            const step = robotRoute(worker, nextToSquare(target));
            if (!step) continue;
            worker.task = 'Catching';
            if (robotMove(worker, step) || nextToSquare(target)(worker.x, worker.y)) captureCreature(target, 'robot');
            return true;
        }
    }

    let broken = null;
    forEachTile((tile, x, y) => {
        if (tile.type !== 'broken') return;
        if (!broken || dist(worker, { x, y }) < dist(worker, broken)) broken = { x, y };
    });
    if (!broken || state.money < TOOLS.fence.cost) return false;

    const fixStep = robotRoute(worker, nextToSquare(broken));
    if (!fixStep) return false;
    worker.task = 'Repairing';
    if (robotMove(worker, fixStep) || nextToSquare(broken)(worker.x, worker.y)) {
        state.money -= TOOLS.fence.cost;
        state.grid[broken.y][broken.x].type = 'fence';
        renderAround(broken.x, broken.y);
        popTile(broken.x, broken.y);
        recheckAllEnclosures();
        spawnFloatingText(broken.x, broken.y, '🛡️🔨 Fixed!', '#6366f1');
        playSound('build');
        worker.cooldown = 2;
    }
    return true;
}

// Nothing to do: wander and earn a small bonus from enclosed creatures.
function robotIdle(worker) {
    worker.task = 'Idle Boost';
    worker.target = null;
    const validMoves = getNeighbors(worker.x, worker.y).filter(p => p.x >= 1 && robotCanEnter(p.x, p.y));

    if (validMoves.length > 0 && Math.random() < 0.75) {
        const next = validMoves[Math.floor(Math.random() * validMoves.length)];
        if (next.x !== worker.x) worker.facing = next.x > worker.x ? 'right' : 'left';
        worker.x = next.x;
        worker.y = next.y;
    }

    const enclosedCount = state.creatures.filter(c => c.isEnclosed).length;
    if (enclosedCount > 0 && worker.cooldown === 0) {
        const idleBonus = Math.max(15, Math.round(enclosedCount * 12 * state.rating));
        earnMoney(idleBonus);
        spawnFloatingText(worker.x, worker.y, `🤖 +$${idleBonus}`, '#6366f1');
        worker.cooldown = 4;
    }
}

/* ----- Robot upgrades ----- */
function hasUpgrade(worker, key) {
    return !!(worker.upgrades && worker.upgrades[key]);
}

function buyRobotUpgrade(workerId, key) {
    const worker = state.workers.find(w => w.id === workerId);
    const up = ROBOT_UPGRADES[key];
    if (!worker || !up || hasUpgrade(worker, key)) return;
    if (state.money < up.cost) {
        logMessage(`💸 ${up.name} costs $${up.cost.toLocaleString()}.`);
        return;
    }
    state.money -= up.cost;
    worker.upgrades = { ...(worker.upgrades || {}), [key]: true };
    logMessage(`🔧 ${worker.name} got ${up.name}! It ${up.what}.`);
    spawnFloatingText(worker.x, worker.y, up.name, '#9b6bff');
    playSound('build');
    // Multitask is only useful with the Both job, so switch to it right away
    if (key === 'multi') { worker.job = 'multi'; worker.target = null; }
    updateWorkerDOM(worker);
    renderRobotPanel();
    updateUI();
}

function pickRobotName() {
    const used = new Set(state.workers.map(w => w.name));
    const free = ROBOT_NAMES.find(n => !used.has(n));
    return free || `Robo-${state.workers.length + 1}`;
}

// Change ONE robot's job (from its switch in the Robots panel)
function setRobotJob(workerId, job) {
    const worker = state.workers.find(w => w.id === workerId);
    if (!worker || worker.job === job) return;
    const needs = ROBOT_JOBS[job] && ROBOT_JOBS[job].needs;
    if (needs && !hasUpgrade(worker, needs)) return;
    worker.job = job;
    worker.target = null;
    worker.task = 'Patrolling';     // forget the old job's task, so the status line is right
    updateWorkerDOM(worker);
    renderRobotPanel();
    playSound('build');
    const what = { feed: '🍎 refill troughs and feed hungry creatures', clean: '🧽 scrub restrooms and pick up litter', ranger: '🛡️ catch escaped creatures and fix fences', multi: '🔀 feed creatures AND keep the park clean' }[job];
    logMessage(`🤖 ${worker.name} will now ${what}.`);
}

function setAllRobotJobs(job) {
    const needs = ROBOT_JOBS[job].needs;
    // Robots without the upgrade a job needs just keep their old job
    state.workers.forEach(w => { if (needs && !hasUpgrade(w, needs)) return; w.job = job; w.target = null; updateWorkerDOM(w); });
    renderRobotPanel();
    playSound('build');
}

// Shows the "🤖 Robots" button (in place of the unlock chips) once robots are unlocked
function updateRobotUI() {
    $('robots-btn').classList.toggle('show', state.workerUnlocked);
    $('unlock').style.display = state.workerUnlocked ? 'none' : '';
    $('robots-btn-count').textContent = state.workers.length;
    if ($('robot-modal').classList.contains('show')) renderRobotPanel();
}

function toggleRobotModal(show) {
    $('robot-modal').classList.toggle('show', show);
    if (show) renderRobotPanel();
}

// What a robot is up to, in words
function robotStatus(w) {
    if (w.task === 'Feeding') return '🍎 Feeding a hungry creature';
    if (w.task === 'RefillingEmpty') return '🍽️ Rushing to an EMPTY trough';
    if (w.task === 'Refilling') return '🍽️ Topping up a trough';
    if (w.task === 'Cleaning') return '🧽 Heading to a dirty restroom';
    if (w.task === 'Litter') return '🗑️ Picking up litter';
    if (w.task === 'Catching') return '🛡️ Chasing an escaped creature!';
    if (w.task === 'Repairing') return '🔨 Fixing a broken fence';
    if (w.job === 'clean') return '⚡ Restrooms and paths clean, earning tips';
    if (w.job === 'multi') return w.blockedBy ? `🚪 Can't reach the ${w.blockedBy} pen. Add a Gate!` : '⚡ All fed and clean, earning tips';
    if (w.job === 'ranger') return '⚡ Park is safe, earning tips';
    if (w.blockedBy) return `🚪 Can't reach the ${w.blockedBy} pen. Add a Gate!`;
    return '⚡ Everyone is fed, earning tips';
}

/* Builds one row per robot. We only rebuild when something changes
   (rebuilding every second could swallow a tap mid-press), and update
   the little status lines separately in updateRobotStatuses(). */
function renderRobotPanel() {
    const list = $('robot-list');
    if (state.workers.length === 0) {
        list.innerHTML = `<div class="empty-note">No robots yet. Pick the 🤖 <b>Robot</b> tool ($10k) and tap the map to build one.</div>`;
        return;
    }
    list.innerHTML = state.workers.map(w => `
        <div class="robot-row">
            <span class="face" style="--bot:${(ROBOT_JOBS[w.job] || ROBOT_JOBS.feed).color}">${art('robot')}</span>
            <div class="who"><b>${w.name}</b></div>
            <div class="seg" role="group" aria-label="${w.name}'s job">
                ${Object.entries(ROBOT_JOBS).filter(([, j]) => !j.needs || hasUpgrade(w, j.needs)).map(([job, j]) =>
                    `<button class="${w.job === job ? 'active' : ''}" onclick="setRobotJob(${w.id}, '${job}')">${j.label}</button>`).join('')}
            </div>
            <button class="find-btn" onclick="findRobot(${w.id})" title="Show me this robot">📍</button>
            <div class="upgrades">
                ${Object.entries(ROBOT_UPGRADES).map(([key, u]) => hasUpgrade(w, key)
                    ? `<span class="owned" title="${u.what}">${u.name} ✓</span>`
                    : `<button onclick="buyRobotUpgrade(${w.id}, '${key}')" title="${u.what}">${u.name} · $${u.cost / 1000}k</button>`).join('')}
            </div>
            <small class="status" id="robot-status-${w.id}">${robotStatus(w)}</small>
        </div>`).join('') + (state.workers.length > 1 ? `
        <div class="set-all">Set all:
            <div class="seg">
                ${Object.entries(ROBOT_JOBS).filter(([, j]) => !j.needs || state.workers.some(w => hasUpgrade(w, j.needs)))
                    .map(([job, j]) => `<button onclick="setAllRobotJobs('${job}')">${j.label}</button>`).join('')}
            </div>
        </div>` : '');
}

function updateRobotStatuses() {
    if (!$('robot-modal').classList.contains('show')) return;
    state.workers.forEach(w => {
        const el = $(`robot-status-${w.id}`);
        if (el) el.textContent = robotStatus(w);
    });
}

// Close the panel, slide the camera to the robot, and flash a ring around it
function findRobot(workerId) {
    const w = state.workers.find(r => r.id === workerId);
    if (!w) return;
    toggleRobotModal(false);
    const r = viewportRect();
    glideView(r.width / 2 - (w.x + 0.5) * TILE * view.scale, r.height / 2 - (w.y + 0.5) * TILE * view.scale);
    const el = $(`worker-${w.id}`);
    if (el) {
        el.classList.remove('found');
        void el.offsetWidth;
        el.classList.add('found');
        setTimeout(() => el.classList.remove('found'), 2500);
    }
    logMessage(`📍 Here's ${w.name}!`);
}

/* =========================================================================
   RESTROOMS
   Every visit adds a little dirt (0 = spotless, 100 = filthy).
   Cleaning sets it back to 0: tap it yourself, or send a robot.
   ========================================================================= */
function cleanRestroom(x, y, who) {
    const tile = state.grid[y][x];
    if (tile.type !== 'restroom') return;
    if (tile.dirt < 1) {
        if (who === 'player') spawnFloatingText(x, y, '✨ Already clean', '#0ea5e9');
        return;
    }
    tile.dirt = 0;
    renderTile(x, y);
    const el = tileElements[y][x];
    el.classList.add('sparkle');
    setTimeout(() => el.classList.remove('sparkle'), 1200);
    spawnFloatingText(x, y, who === 'robot' ? '🤖🧽 Scrubbed!' : '🧽 Sparkling!', '#0ea5e9');
    playSound('build');
}

// Path squares a guest can stand on to use a restroom
function restroomDoorways() {
    const spots = new Map();   // "x,y" of the path square → the restroom next to it
    forEachTile((tile, x, y) => {
        if (tile.type !== 'restroom') return;
        getNeighbors(x, y).forEach(n => {
            if (state.grid[n.y][n.x].type !== 'path') return;
            const key = `${n.x},${n.y}`;
            const other = spots.get(key);
            // If two restrooms share a doorway, guests pick the cleaner one
            if (!other || state.grid[other.y][other.x].dirt > tile.dirt) spots.set(key, { x, y });
        });
    });
    return spots;
}

function forEachTile(fn) {
    for (let y = 0; y < GRID_SIZE.h; y++) {
        for (let x = 0; x < GRID_SIZE.w; x++) fn(state.grid[y][x], x, y);
    }
}

/* =========================================================================
   GUEST AI: WALKING PATHS, VIEWING CREATURES, & PAYING TIPS
   ========================================================================= */
function maybeSpawnGuest() {
    if (!state.parkOpen && !checkGrandOpening()) return;      // no guests until there's a creature to see
    const maxGuests = Math.min(25, Math.floor(state.rating * 4) + 1);
    if (state.guests.length >= maxGuests) return;

    const startPath = getNeighbors(ENTRANCE_POS.x, ENTRANCE_POS.y).find(p => state.grid[p.y][p.x].type === 'path');
    if (!startPath) return;

    const spawnChance = (ECONOMY.spawnBase + state.rating * ECONOMY.spawnPerStar) * seasonGuests() * weatherGuests();   // 🌸 more guests in summer, fewer in winter; 🌧️ fewer in the rain
    if (Math.random() < (buzzMultiplier() > 1 ? spawnChance * buzzMultiplier() : spawnChance)) {
        state.totalGuests++;
        const ticketPrice = Math.round((ECONOMY.ticketBase + state.rating * ECONOMY.ticketPerStar) * ticketMastery());   // 🏅 level-5 areas
        earnMoney(ticketPrice);
        playSound('coin');
        spawnFloatingText(ENTRANCE_POS.x, ENTRANCE_POS.y, `🎟️ +$${ticketPrice}`, '#10b981');
        makeGuest(startPath);
    }
}

// A new guest walking in from the gate onto startPath (also used for the critic in js/events.js)
function makeGuest(startPath) {
        const guest = {
            id: nextEntityId++,
            look: randomGuestLook(),          // body shape + skin/hair/shirt colors
            x: startPath.x,
            y: startPath.y,
            prevX: ENTRANCE_POS.x,
            prevY: ENTRANCE_POS.y,
            fromX: ENTRANCE_POS.x,       // glide in through the gate
            fromY: ENTRANCE_POS.y,
            facing: 'right',
            steps: 0,
            maxSteps: 18 + Math.floor(Math.random() * 15),
            viewedCreatures: new Set(),
            mood: GUEST_RULES.startMood + Math.floor(Math.random() * 11) + weatherMood() + seasonMood(),   // 🌈 happier on a rainbow day or a festival
            bladder: Math.floor(Math.random() * 40),            // how badly they need a restroom
            bladderRate: 1.5 + Math.random() * 2,               // how fast that grows each second
            sinceLastSight: 0,
            usedRestroom: false,
            insideFor: 0,       // seconds left inside a restroom
            leaving: false,
            moodNote: '',       // a reaction emoji shown for a moment (😍, 🤢 ...)
            wish: pickGuestWish()   // a creature they hope to see, or null
        };

        state.guests.push(guest);
        createGuestDOM(guest);
        return guest;
}

/* ----- Guest wishes 💭 -----
   Wishes use their own dice (yardDice from homestead.js), so adding them
   doesn't shift the park's other random rolls. */
let wishDice = null;
let lastWishHint = 0;
function parkSpecies() {
    return [...new Set(state.creatures.filter(c => c.isEnclosed && !(c.hatchIn > 0) && !c.escaped).map(c => c.name))];
}
// Where in the Wildlands a species lives (the zone's key), or null
function wildHome(species) {
    return Object.keys(DESTINATIONS).find(k => rosterOf(k).some(r => r.species === species)) || null;
}
function wildRank(species) {
    const k = wildHome(species);
    return k ? rosterOf(k).find(r => r.species === species).rank : Infinity;
}
function pickGuestWish() {
    // A fresh dice for each guest, seeded from the guest count and day (same game = same wishes)
    wishDice = yardDice(((state.totalGuests + 1) * 2654435761) ^ (state.day * 40503));
    if (wishDice() >= WISHES.chance) return null;
    const owned = parkSpecies();
    // Not in the park yet, but findable in the Wildlands at (or just past) your explorer rank
    const findable = CREATURES.map(c => c.name)
        .filter(n => !owned.includes(n) && wildRank(n) <= explorerRank() + 1);
    const pool = owned.length && (wishDice() < WISHES.ownedShare || !findable.length) ? owned : findable;
    return pool.length ? pool[Math.floor(wishDice() * pool.length)] : null;
}
// Called when a guest sees a happy creature: a matching wish pays extra
function grantWish(guest, c, tip) {
    if (!guest.wish || guest.wish !== c.name) return 0;
    const bonus = tip * (WISHES.tipMult - 1);
    earnMoney(bonus);
    changeMood(guest, WISHES.mood, '🤩');
    spawnFloatingText(guest.x, guest.y - 0.4, `💭 Wish! +$${bonus}`, '#ec4899');
    logMessage(`💭 A guest's wish came true: a happy ${c.name}! (+$${tip + bonus})`);
    guest.wish = null;
    updateGuestWish(guest);
    playSound('coin');
    return bonus;
}
// On the way out: a wish for a creature you don't have is a tip about where to find one
function wishHint(guest) {
    if (!guest.wish || parkSpecies().includes(guest.wish)) return;
    if (Date.now() - lastWishHint < WISHES.hintEveryMs) return;
    lastWishHint = Date.now();
    const k = wildHome(guest.wish), D = k && DESTINATIONS[k];
    logMessage(`💭 A guest was hoping to see a ${guest.wish}.${D ? ` Look for one in ${D.icon} ${D.name}!` : ''}`);
}

/* ----- Decorations 🌷 -----
   Each kind of decoration cheers a guest up once per visit, when they walk
   within DECOR.range squares of one. */
function enjoyDecor(guest) {
    const r = DECOR.range;
    if (!guest.enjoyed) guest.enjoyed = new Set();
    for (let y = Math.max(0, guest.y - r); y <= Math.min(GRID_SIZE.h - 1, guest.y + r); y++) {
        for (let x = Math.max(0, guest.x - r); x <= Math.min(GRID_SIZE.w - 1, guest.x + r); x++) {
            const t = state.grid[y][x].type, d = DECOR[t];
            if (!d || guest.enjoyed.has(t)) continue;
            guest.enjoyed.add(t);
            changeMood(guest, isNight() && d.night ? d.night : d.mood, d.note);
            if (t === 'statue' || (t === 'lamppost' && isNight())) spawnFloatingText(guest.x, guest.y, d.note, '#a855f7');
        }
    }
}
/* ----- Shops 🍦🎁🧺 -----
   A guest walking right past a shop (next to their path square) may buy once per kind per visit. */
function visitShops(guest) {
    for (const n of getNeighbors(guest.x, guest.y)) {
        const t = state.grid[n.y][n.x].type, s = SHOPS[t];
        if (!s) continue;
        if (!guest.shopped) guest.shopped = new Set();
        if (guest.shopped.has(t)) continue;
        guest.shopped.add(t);
        if (s.minMood && guest.mood < s.minMood) continue;
        if (Math.random() >= s.chance) continue;
        let price, label = s.note;
        if (t === 'farmstand') {
            const f = state.farm, k = f && s.sells.find(c => f.pantry[c] > 0);
            if (!k) continue;                       // nothing in the pantry to sell
            f.pantry[k]--;
            const q = f.quality;                    // keep the count of Fine/Prize crops honest
            if (q) ['fine', 'prize'].forEach(lvl => { if ((q[lvl][k] || 0) > f.pantry[k]) q[lvl][k] = f.pantry[k]; });
            price = Math.max(1, Math.round(CROPS[k].sell * s.markup));
            label = CROPS[k].icon;
            noteLink('farmPark');
        } else {
            price = Math.round(s.base + state.rating * s.perStar) + (t === 'souvenir' ? STUDY.giftBonus * studiedCount() : 0);
        }
        earnMoney(price);
        state.shopSales = (state.shopSales || 0) + price;
        if (s.mood) changeMood(guest, s.mood, s.note);
        spawnFloatingText(n.x, n.y, `${label} +$${price}`, '#0ea5e9');
        if (s.litter && Math.random() < s.litter) {
            const tile = state.grid[guest.y][guest.x];
            if (tile.type === 'path' && (tile.litter || 0) < LITTER_RULES.maxPerSquare) { tile.litter = (tile.litter || 0) + 1; renderTile(guest.x, guest.y); }
        }
    }
}

function decorNearPath(x, y) {
    const r = DECOR.range;
    for (let yy = Math.max(0, y - r); yy <= Math.min(GRID_SIZE.h - 1, y + r); yy++)
        for (let xx = Math.max(0, x - r); xx <= Math.min(GRID_SIZE.w - 1, x + r); xx++)
            if (state.grid[yy][xx].type === 'path') return true;
    return false;
}

/* ----- Creature study 📖 -----
   Happy creatures fill their species' journal page a little every second;
   the Keeper standing close by fills it much faster. */
function studyPoints(name) { return (state.journal.study || {})[name] || 0; }
function studyDone(name) { return studyPoints(name) >= STUDY.full; }
function studiedCount() { return Object.keys(state.journal.study || {}).filter(studyDone).length; }
function upkeepOf(c) {
    let cut = studyDone(c.name) ? STUDY.upkeepCut : 0;
    if (typeof bondLevel === 'function' && bondLevel(c) >= 5) cut += SAFETY_NET.bondCut;   // max-bond creatures help out
    return Math.round(c.upkeep * (1 - cut));
}
function tickStudy() {
    if (!state.journal.study) state.journal.study = {};
    const S = state.journal.study;
    state.creatures.forEach(c => {
        if (!c.isEnclosed || c.hatchIn > 0 || c.escaped || c.hunger >= 70 || (c.thirst || 0) >= 70 || c.comfort !== 'ok') return;
        if ((S[c.name] || 0) >= STUDY.full) return;
        const near = keeper && Math.max(Math.abs(keeper.x - c.x), Math.abs(keeper.y - c.y)) <= STUDY.keeperRange;
        S[c.name] = Math.min(STUDY.full, (S[c.name] || 0) + STUDY.passive + (near ? STUDY.keeperNear : 0));
        if (S[c.name] >= STUDY.full) {
            logMessage(`📖 Study complete: ${c.name}! Its upkeep drops ${Math.round(STUDY.upkeepCut * 100)}%, and gift stands now sell ${c.name} souvenirs.`);
            spawnFloatingText(c.x, c.y, '📖 Studied!', '#7c5cff');
            playSound('unlock');
        }
    });
}
function studyNote(name) {
    const pts = Math.floor(studyPoints(name));
    if (studyDone(name)) return `<div class="cc-note">📖 <b>Study complete:</b> upkeep -${Math.round(STUDY.upkeepCut * 100)}%, and its souvenirs sell at gift stands.</div>`;
    return `<div class="cc-note">📖 <b>Study ${pts}/${STUDY.full}:</b> happy creatures fill their journal page. Stand the Keeper nearby to study faster.</div>`;
}

/* ----- Habitat dressing 🍄 -----
   Pen props a creature's biome loves make it a better show: +10% appeal per
   loved KIND in its pen (up to 2 kinds). */
function lovedProps(c) {
    const def = CREATURES.find(d => d.name === c.name);
    return DRESSING_TYPES.filter(k => def && DRESSING[k].biomes.includes(def.biome));
}
function dressingKinds(c) {
    if (!c.isEnclosed || !c.enclosureTiles) return [];
    const loved = lovedProps(c);
    if (!loved.length) return [];
    return [...new Set(c.enclosureTiles.map(p => state.grid[p.y][p.x].type).filter(t => loved.includes(t)))];
}
function dressingBonus(c) { return Math.min(DRESSING.maxKinds, dressingKinds(c).length) * DRESSING.bonus; }
// Pen props, bond level and the star spot all add to appeal (none of them = exactly the base appeal)
function creatureAppeal(c) { const b = dressingBonus(c) + bondAppeal(c) + starAppeal(c) + seasonAppeal(c) + weatherAppeal(c); return b ? Math.round(c.appeal * (1 + b)) : c.appeal; }
function dressingNote(c) {
    const loved = lovedProps(c);
    if (!loved.length) return '';
    const have = dressingKinds(c);
    const names = loved.map(k => `${have.includes(k) ? '✅' : '▫️'} ${TOOLS[k].name}`).join(' · ');
    const pct = Math.round(dressingBonus(c) * 100);
    return `<div class="cc-note">🍄 <b>Pen props it loves:</b> ${names}${pct ? ` <b>(+${pct}% appeal)</b>` : ''}</div>`;
}
function dressingMessage(tool, x, y) {
    const t = TOOLS[tool];
    if (!habitatTiles.has(`${x},${y}`)) return `${t.icon} ${t.name} placed. Pen props work INSIDE a closed pen.`;
    const fans = [...new Set(state.creatures.filter(c => c.isEnclosed && c.enclosureTiles.some(p => p.x === x && p.y === y)
        && lovedProps(c).includes(tool)).map(c => c.name))];
    const biomes = DRESSING[tool].biomes.map(b => BIOMES[b].icon + ' ' + BIOMES[b].name).join(' and ');
    return fans.length ? `${t.icon} The ${fans.join(' and ')} love${fans.length === 1 ? 's' : ''} the ${t.name.toLowerCase()}! (+${Math.round(DRESSING.bonus * 100)}% appeal)`
        : `${t.icon} ${t.name} placed. Creatures from ${biomes} love these.`;
}

function changeMood(guest, amount, note) {
    guest.mood = clamp(guest.mood + amount, 0, 100);
    if (note) { guest.moodNote = note; guest.noteTimer = 2; guest.noteHappy = amount > 0; }   // happy guests do their special move
}

// A face for a mood number. Used over guests' heads and in the top bar.
function moodFace(mood) {
    if (mood >= 75) return '😄';
    if (mood >= 50) return '🙂';
    if (mood >= 30) return '😕';
    return '😠';
}

function updateGuests() {
    const doorways = restroomDoorways();

    for (let i = state.guests.length - 1; i >= 0; i--) {
        const guest = state.guests[i];
        guest.steps++;
        if (guest.noteTimer > 0 && --guest.noteTimer === 0) guest.moodNote = '';

        // Already through the gate on the way out? Then they're gone.
        if (guest.exiting) {
            finishVisit(guest, i);
            continue;
        }

        // Inside a restroom: wait, then pop back out
        if (guest.insideFor > 0) {
            if (--guest.insideFor === 0) $(`guest-${guest.id}`)?.classList.remove('inside');
            updateGuestDOM(guest);
            continue;
        }

        guest.bladder = Math.min(100, guest.bladder + guest.bladderRate);
        lookAtCreatures(guest);
        enjoyDecor(guest);
        visitShops(guest);
        sniffRestrooms(guest);

        // Bored if nothing to see for a while
        guest.sinceLastSight++;
        if (guest.sinceLastSight > 15) changeMood(guest, GUEST_RULES.bored);

        // Time to go home? (Or too grumpy to stay.)
        if (!guest.leaving && (guest.steps >= guest.maxSteps || guest.mood <= GUEST_RULES.leaveWhenMoodBelow)) {
            guest.leaving = true;
            if (guest.mood <= GUEST_RULES.leaveWhenMoodBelow) {
                changeMood(guest, 0, '😤');
                spawnFloatingText(guest.x, guest.y, "😤 I'm leaving!", '#ef4444');
            }
        }

        // Pick where to walk
        const needsRestroom = !guest.leaving && guest.bladder >= GUEST_RULES.needRestroomAt;
        let next = null;

        if (guest.leaving) {
            const atGate = getNeighbors(guest.x, guest.y).some(n => n.x === ENTRANCE_POS.x && n.y === ENTRANCE_POS.y);
            if (atGate) {
                next = { ...ENTRANCE_POS };
                guest.exiting = true;      // walk onto the gate, disappear next second
            } else {
                next = stepToward(guest, (x, y) =>
                    getNeighbors(x, y).some(n => n.x === ENTRANCE_POS.x && n.y === ENTRANCE_POS.y));
                if (!next) { finishVisit(guest, i); continue; }   // no path home: they just leave
            }
        } else if (needsRestroom) {
            const here = doorways.get(`${guest.x},${guest.y}`);
            if (here) {
                useRestroom(guest, here);
                updateGuestDOM(guest);
                continue;
            }
            next = doorways.size ? stepToward(guest, (x, y) => doorways.has(`${x},${y}`)) : null;
            if (!next && guest.bladder >= 100) {
                changeMood(guest, GUEST_RULES.noRestroom, '🚽');
            }
        }

        if (!next) next = wanderStep(guest);
        if (!next) {
            // Path removed under their feet: send them home
            finishVisit(guest, i);
            continue;
        }

        guest.prevX = guest.x;
        guest.prevY = guest.y;
        if (next.x !== guest.x) guest.facing = next.x > guest.x ? 'right' : 'left';
        guest.x = next.x;
        guest.y = next.y;
        guestLitter(guest);
        updateGuestDOM(guest);
    }
}

/* LITTER: a guest might drop trash where they stand (grumpy guests are messier),
   and nobody likes walking through it. */
function guestLitter(guest) {
    const tile = state.grid[guest.y][guest.x];
    if (tile.type !== 'path') return;
    if (tile.litter > 0) changeMood(guest, LITTER_RULES.walkThrough, '🗑️');
    const chance = guest.mood < 40 ? LITTER_RULES.grumpyDropChance : LITTER_RULES.dropChance;
    if (Math.random() < chance && (tile.litter || 0) < LITTER_RULES.maxPerSquare) {
        tile.litter = (tile.litter || 0) + 1;
        renderTile(guest.x, guest.y);
    }
}

function countLitter() {
    let n = 0;
    forEachTile(t => { if (t.type === 'path') n += t.litter || 0; });
    return n;
}

// Pick up all the litter on one square (who = 'player' or 'robot')
function pickUpLitter(x, y, who) {
    const tile = state.grid[y][x];
    if (!(tile.litter > 0)) return;
    tile.litter = 0;
    renderTile(x, y);
    spawnFloatingText(x, y, who === 'robot' ? '🤖🗑️ Tidied!' : '🗑️ Tidied!', '#0ea5e9');
    litterStardust(x, y);         // ✨ about 1 pile in 50 sparkles
    if (who === 'player') playSound('build');
}

/* =========================================================================
   GUEST VIEW
   Guests can only see so far: GUEST_RULES.viewRange squares in daylight
   (viewRangeNight after dark). Restrooms are solid buildings, so they block
   the view, but guests can look over fences. A pen far from any path is
   hidden, and hidden creatures earn no tips!
   ========================================================================= */
let showViewOverlay = false;      // is the 👁️ button switched on?
let visibleTiles = new Set();     // "x,y" squares guests can see from a path (kept fresh while it's on)

function isNight() { return state.dayTimer / state.dayDuration > 0.8; }
function currentViewRange() { return isNight() ? GUEST_RULES.viewRangeNight : GUEST_RULES.viewRange; }

/* Is the straight line between two squares blocked by a building?
   We walk along the line in small steps and check each square we pass over. */
function lineOfSightClear(a, b) {
    const steps = Math.ceil(dist(a, b) * 3);
    for (let i = 1; i < steps; i++) {
        const x = Math.round(a.x + (b.x - a.x) * i / steps);
        const y = Math.round(a.y + (b.y - a.y) * i / steps);
        if ((x === a.x && y === a.y) || (x === b.x && y === b.y)) continue;
        if (state.grid[y][x].type === 'restroom') return false;
    }
    return true;
}

// Can someone standing at "from" see the square "to"? (+0.3 so the corners of the range count)
function canSee(from, to, range = currentViewRange()) {
    return dist(from, to) <= range + 0.3 && lineOfSightClear(from, to);
}

// Every square a guest could see from SOME path square
function computeVisibleTiles(range = currentViewRange()) {
    const seen = new Set();
    const r = Math.ceil(range);
    forEachTile((tile, px, py) => {
        if (tile.type !== 'path' && tile.type !== 'entrance') return;
        for (let y = Math.max(0, py - r); y <= Math.min(GRID_SIZE.h - 1, py + r); y++) {
            for (let x = Math.max(0, px - r); x <= Math.min(GRID_SIZE.w - 1, px + r); x++) {
                const key = `${x},${y}`;
                if (!seen.has(key) && canSee({ x: px, y: py }, { x, y }, range)) seen.add(key);
            }
        }
    });
    return seen;
}

// Re-shade the map (only does work while the 👁️ overlay is on)
function refreshViewOverlay() {
    if (!showViewOverlay) return;
    visibleTiles = computeVisibleTiles();
    for (let y = 0; y < GRID_SIZE.h; y++) {
        for (let x = 0; x < GRID_SIZE.w; x++) {
            tileElements[y][x].classList.toggle('out-of-view', !visibleTiles.has(`${x},${y}`));
        }
    }
}

function toggleViewOverlay() {
    showViewOverlay = !showViewOverlay;
    $('grid').classList.toggle('show-view', showViewOverlay);
    $('btn-view').classList.toggle('on', showViewOverlay);
    if (showViewOverlay) {
        refreshViewOverlay();
        logMessage(`👁️ Guests see ${currentViewRange()} squares from a path${isNight() ? ' (less at night)' : ''}. Dark = hidden.`);
    }
}

// Creatures hidden from every path in daylight (for the ⭐ tips)
function hiddenCreatures() {
    const daylight = computeVisibleTiles(GUEST_RULES.viewRange);
    return state.creatures.filter(c => c.isEnclosed && !(c.hatchIn > 0)
        && !c.enclosureTiles.some(p => daylight.has(`${p.x},${p.y}`)));
}

// Guests notice each creature they can SEE (in range, not behind a building) once per visit
function lookAtCreatures(guest) {
    const range = currentViewRange();
    state.creatures.forEach(c => {
        if (guest.viewedCreatures.has(c.id) || !canSee(guest, c, range)) return;
        guest.viewedCreatures.add(c.id);
        guest.sinceLastSight = 0;

        if (c.hatchIn > 0) {             // an egg is a fun little preview
            changeMood(guest, 3, '🥚');
            return;
        }
        if (c.escaped) {                 // a creature on the loose: run for the exit!
            changeMood(guest, GUEST_RULES.looseCreature, '😱');
            guest.leaving = true;
            return;
        }

        if (c.isEnclosed && c.hunger < 75 && (c.thirst || 0) < 75 && c.comfort === 'ok') {
            changeMood(guest, GUEST_RULES.happyCreature, '😍');
            // Happier guests tip more (from 0.7x when grumpy up to 1.3x when delighted)
            const moodMultiplier = 0.7 + (guest.mood / 100) * 0.6;
            const workerMultiplier = 1 + (state.workers.length * 0.25);
            const tip = Math.max(ECONOMY.tipMin, Math.round(creatureAppeal(c) * ECONOMY.tipRate * workerMultiplier * moodMultiplier * tipPerks()));
            earnMoney(tip);
            noteAreaTip(c);          // 🏅 park area mastery
            noteSeen(guest, c);      // 📌 a request might be waiting for this
            spawnFloatingText(guest.x, guest.y, `😍 +$${tip}`, '#eab308');
            if (grantWish(guest, c, tip)) {
                // the wish already wrote its own message
            } else if (Math.random() < 0.3) {
                logMessage(`💬 "Whoa, look at that happy ${c.name}!" (+$${tip})`);
            }
        } else if (c.isEnclosed) {
            changeMood(guest, GUEST_RULES.hungryCreature, '😟');
            if (Math.random() < 0.3) {
                logMessage(c.comfort === 'ok'
                    ? `💬 "That ${c.name} looks so hungry..."`
                    : `💬 "That poor ${c.name} doesn't look comfy..." ${comfortAdvice(c)}`);
            }
        } else {
            changeMood(guest, GUEST_RULES.looseCreature, '😱');
            logMessage(`😱 A guest panicked seeing a loose ${c.name}!`);
        }
    });
}

// Walking right past a filthy restroom is stinky
function sniffRestrooms(guest) {
    const stinky = getNeighbors(guest.x, guest.y).some(n => {
        const t = state.grid[n.y][n.x];
        return t.type === 'restroom' && t.dirt >= 70;
    });
    if (stinky) changeMood(guest, GUEST_RULES.filthySmell, '🤢');
}

function useRestroom(guest, spot) {
    const tile = state.grid[spot.y][spot.x];
    const dirt = tile.dirt;

    if (dirt < 35) {
        changeMood(guest, GUEST_RULES.cleanRestroom, '😌');
    } else if (dirt < 70) {
        changeMood(guest, GUEST_RULES.messyRestroom, '😖');
    } else {
        changeMood(guest, GUEST_RULES.filthyRestroom, '🤢');
        spawnFloatingText(spot.x, spot.y, '🤢 Gross!', '#65a30d');
        if (Math.random() < 0.4) logMessage('🤢 "Ew! This restroom is filthy!" Tap it to clean it.');
    }

    tile.dirt = Math.min(100, dirt + RESTROOM_DIRT_PER_USE);
    renderTile(spot.x, spot.y);
    guest.bladder = 0;
    guest.usedRestroom = true;
    guest.insideFor = 2;
    $(`guest-${guest.id}`)?.classList.add('inside');
}

// Random stroll along paths, avoiding turning straight back if possible
function wanderStep(guest) {
    const pathNeighbors = getNeighbors(guest.x, guest.y).filter(p => state.grid[p.y][p.x].type === 'path');
    if (pathNeighbors.length === 0) return null;
    const forwardOptions = pathNeighbors.filter(p => !(p.x === guest.prevX && p.y === guest.prevY));
    const choices = forwardOptions.length > 0 ? forwardOptions : pathNeighbors;
    return choices[Math.floor(Math.random() * choices.length)];
}

/* Finds the shortest route along paths to any square where isGoal(x, y) is true,
   and returns the FIRST step of that route (or null if there's no route).
   This is "breadth-first search": check every square 1 step away, then 2 steps,
   then 3... The first goal we reach is guaranteed to be the closest one. */
function stepToward(start, isGoal) {
    if (isGoal(start.x, start.y)) return null;
    const startKey = `${start.x},${start.y}`;
    const cameFrom = new Map([[startKey, null]]);
    const queue = [{ x: start.x, y: start.y }];

    while (queue.length > 0) {
        const curr = queue.shift();
        if (isGoal(curr.x, curr.y)) {
            // Walk backwards from the goal until we find the square right after the start
            let step = curr;
            while (cameFrom.get(`${step.x},${step.y}`) && cameFrom.get(`${step.x},${step.y}`) !== startKey) {
                const [px, py] = cameFrom.get(`${step.x},${step.y}`).split(',').map(Number);
                step = { x: px, y: py };
            }
            return step;
        }
        for (const n of getNeighbors(curr.x, curr.y)) {
            const key = `${n.x},${n.y}`;
            if (cameFrom.has(key) || state.grid[n.y][n.x].type !== 'path') continue;
            cameFrom.set(key, `${curr.x},${curr.y}`);
            queue.push(n);
        }
    }
    return null;
}

// A guest goes home. Their mood is remembered for the park rating.
function finishVisit(guest, index) {
    if (guest.critic) reviewPark(guest);
    wishHint(guest);
    state.recentMoods.push(Math.round(guest.mood));
    if (state.recentMoods.length > 30) state.recentMoods.shift();

    if (guest.mood >= 80) {
        noteRequest('delight');      // 📌
        // Delighted guests buy a souvenir on the way out
        const souvenir = Math.round(5 + state.rating * 3);
        earnMoney(souvenir);
        spawnFloatingText(ENTRANCE_POS.x, ENTRANCE_POS.y, `🎁 +$${souvenir}`, '#a855f7');
    }

    removeEntityDOM(`guest-${guest.id}`);
    state.guests.splice(index, 1);
}

// Average mood of guests in the park now plus the last 30 who went home
function averageGuestMood() {
    const moods = [...state.recentMoods, ...state.guests.map(g => g.mood)];
    if (moods.length === 0) return null;
    return moods.reduce((a, b) => a + b, 0) / moods.length;
}

/* The park rating is 1 star plus four "categories". Each one is worked out
   separately so the ⭐ panel can show you exactly what's helping or hurting. */
function calculateParkRating() {
    const parts = { creatures: 0, guests: 0, facilities: 0, safety: 0 };

    /* Creatures: appeal counts more when the creature is comfortable, with
       diminishing returns (the 10th gnome adds less than the 1st), and every
       different happy species adds a variety bonus. */
    let happyAppeal = 0;
    const happySpecies = new Set();
    state.creatures.forEach(c => {
        if (c.hatchIn > 0) return;                       // eggs don't count yet
        if (c.escaped) parts.safety -= 1.0;              // a breakout is scary!
        else if (!c.isEnclosed) parts.safety -= 0.5;     // never fenced in
        else {
            const comfort = overallComfort(c) / 100;
            const cared = c.hunger < 70 && (c.thirst || 0) < 70 && c.comfort === 'ok';
            happyAppeal += creatureAppeal(c) * (cared ? comfort : 0.4 * comfort);
            if (cared) happySpecies.add(c.name);
        }
    });
    parts.creatures = ECONOMY.appealStars * (1 - Math.exp(-happyAppeal / ECONOMY.appealScale))
        + Math.min(ECONOMY.varietyMax, happySpecies.size * ECONOMY.varietyStar);
    parts.safety -= countBrokenFences() * 0.1;

    const hasCreatures = state.creatures.length > 0;
    // Guests: happiness nudges the rating up to +0.8 (delighted) or down to -0.8 (furious)
    const mood = averageGuestMood();
    if (mood !== null && hasCreatures) parts.guests = clamp((mood - 55) / 45, -1, 1) * 0.8;

    // Facilities: clean restrooms help, filthy ones (or none at all) hurt
    if (hasCreatures && state.totalGuests > 0) {
        const dirts = [];
        forEachTile(t => { if (t.type === 'restroom') dirts.push(t.dirt || 0); });
        if (dirts.length === 0) parts.facilities = -0.3;
        else {
            const avg = dirts.reduce((a, b) => a + b, 0) / dirts.length;
            parts.facilities = avg < 35 ? 0.3 : avg < 70 ? 0 : -0.3;
        }
        // Litter on the paths drags it down too
        parts.facilities -= Math.min(LITTER_RULES.ratingMax, countLitter() * LITTER_RULES.ratingPerPiece);
    }

    state.ratingParts = parts;
    const score = 1 + parts.creatures + parts.guests + parts.facilities + parts.safety;
    state.rating = Math.max(0.5, Math.min(5.0, Number(score.toFixed(1))));
    if (devStarsOverride !== null) state.rating = devStarsOverride;   // the dev menu is holding the rating
    if ($('rating-modal').classList.contains('show')) renderRatingPanel();
}

function toggleRatingModal(show) {
    $('rating-modal').classList.toggle('show', show);
    if (show) renderRatingPanel();
}

function renderRatingPanel() {
    const p = state.ratingParts || { creatures: 0, guests: 0, facilities: 0, safety: 0 };
    $('rating-big').innerHTML = `${state.rating.toFixed(1)} <small>/ 5</small>`;
    const rows = [
        ['🐉', 'Creatures', 'Fed, comfy creatures in good pens', p.creatures],
        ['😄', 'Guests', 'How happy your visitors are', p.guests],
        ['🚻', 'Facilities', 'Clean restrooms and litter-free paths', p.facilities],
        ['🛡️', 'Safety', 'No loose creatures or broken fences', p.safety]
    ];
    $('rating-rows').innerHTML = rows.map(([e, name, desc, v]) => {
        const cls = v > 0.05 ? 'up' : v < -0.05 ? 'down' : 'zero';
        const txt = `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`;
        return `<div class="rating-row"><span class="e">${e}</span><div><b>${name}</b>${desc}</div><span class="val ${cls}">${txt}</span></div>`;
    }).join('');
    $('rating-tips').innerHTML = ratingTips().map(t => `<li><span class="e">${t[0]}</span><div>${t[1]}</div></li>`).join('');
}

// Up to 4 friendly suggestions, most urgent first
function ratingTips() {
    const tips = [];
    const hatched = state.creatures.filter(c => !(c.hatchIn > 0));
    // One line for all of them, so the other tips still fit
    const escaped = hatched.filter(c => c.escaped);
    if (escaped.length === 1) tips.push(['🚨', `The <b>${escaped[0].name}</b> escaped! Tap it to recapture it, or send a 🛡️ Ranger robot.`]);
    else if (escaped.length) {
        const kinds = [...new Set(escaped.map(c => c.name))];
        tips.push(['🚨', `<b>${escaped.length} creatures escaped</b> (${kinds.slice(0, 3).join(', ')}${kinds.length > 3 ? ' and more' : ''}). Tap each one to recapture it, or send a 🛡️ Ranger robot.`]);
    }
    const broken = countBrokenFences();
    if (broken) tips.push(['🔨', `Fix ${broken} broken fence${broken > 1 ? 's' : ''} with the Fence tool.`]);
    const loose = hatched.filter(c => !c.isEnclosed && !c.escaped);
    if (loose.length) tips.push(['❗', `${loose.length} creature${loose.length > 1 ? 's are' : ' is'} not fenced in.`]);
    const hungry = hatched.filter(c => c.isEnclosed && c.hunger >= 70);
    if (hungry.length) {
        const meatEaters = [...new Set(hungry.filter(c => dietOf(c) === 'meat').map(c => c.name))];
        tips.push(['🍎', `${hungry.length} creature${hungry.length > 1 ? 's are' : ' is'} hungry. Refill the troughs in their pens, or add a 🍎 Feed robot.`
            + (meatEaters.length ? ` ${meatEaters.join(', ')} only eat${meatEaters.length > 1 ? '' : 's'} 🍖 meat!` : '')]);
    }
    const thirsty = hatched.filter(c => c.isEnclosed && (c.thirst || 0) >= 70);
    if (thirsty.length) tips.push(['💧', `${thirsty.length} creature${thirsty.length > 1 ? 's are' : ' is'} thirsty. Paint a 💧 Pond inside ${thirsty.length > 1 ? 'their pens' : 'its pen'}.`]);
    hatched.filter(c => c.isEnclosed && c.comfort !== 'ok').slice(0, 2).forEach(c => tips.push(['😣', comfortAdvice(c).replace(/^\S+\s/, '')]));
    const stressed = hatched.filter(c => (c.stress || 0) >= STRESS_RULES.showAt);
    if (stressed.length) tips.push(['😤', `${stressed.map(c => c.name).join(', ')} ${stressed.length > 1 ? 'are' : 'is'} stressed and might break out!`]);
    const p = state.ratingParts || {};
    const litter = countLitter();
    if (litter >= 3) tips.push(['🗑️', `There ${litter === 1 ? 'is' : 'are'} ${litter} pieces of litter on your paths. Tap them to pick them up, or send a 🧽 Clean robot.`]);
    if (p.facilities < 0 && litter < 3) tips.push(['🚻', 'Build a restroom next to a path, and keep it clean.']);
    const hidden = [...new Set(hiddenCreatures().map(c => c.name))];
    if (hidden.length) tips.push(['🙈', `Guests can't see your ${hidden.join(', ')} from any path. Run a path within ${GUEST_RULES.viewRange} squares of the pen. Tap 👁️ on the map to check.`]);
    if (p.guests < 0) tips.push(['😕', 'Guests are grumpy. Put pens right next to paths so they can see creatures.']);
    if (tips.length === 0) {
        tips.push(state.creatures.length === 0
            ? ['🧙', 'Fence in a Gnome next to a path to get your first star points.']
            : ['✨', 'Your park is running smoothly! Add more creatures to climb higher.']);
    }
    return tips.slice(0, 4);
}

/* =========================================================================
   THE KEEPER 🧑‍🌾
   You! A character who walks around the park doing the chores.
   - In 🧹 Work mode, tap anywhere to walk there, or tap a chore
     (trough, restroom, litter, an escaped creature, the tent) to send
     the Keeper to do it.
   - In Build and Remodel mode, tapping a chore also sends the Keeper.
   - The Keeper can't climb fences, so pens need a 🚪 Gate to get inside.

   keeper.x, keeper.y   the square the Keeper is on
   keeper.route         the squares still to walk, in order
   keeper.t             how far (0 to 1) toward route[0] the Keeper has got
   keeper.task          what to do on arrival ({ kind, x, y, ... })
   ========================================================================= */
const CHORE_ICONS = { trough: '🍎', restroom: '🧽', litter: '🗑️', capture: '💤', transfer: '🤲', drop: '🏡', tent: '🧭', cottage: '🏡', egg: '🥚', incubator: '🐣', walk: '' };
let keeper = null;

function keeperCanEnter(x, y) {
    if (x < 0 || y < 0 || x >= GRID_SIZE.w || y >= GRID_SIZE.h) return false;
    const t = state.grid[y][x].type;
    return t !== 'fence' && t !== 'restroom' && t !== 'tent' && t !== 'entrance' && t !== 'incubator' && t !== 'pond' && t !== 'cottage' && t !== 'brush' && !isProp(t);
}

// Shortest list of squares from the Keeper to any square where isGoal(x, y) is true.
// Returns [] if already there, or null if there's no way (BFS, like the robots use).
function keeperRoute(isGoal, from = null) {
    const start = from || { x: keeper.x, y: keeper.y };
    if (isGoal(start.x, start.y)) return [];
    const key = p => `${p.x},${p.y}`;
    const cameFrom = new Map([[key(start), null]]);
    const queue = [start];
    while (queue.length) {
        const p = queue.shift();
        if (isGoal(p.x, p.y)) {
            const route = [];
            for (let s = p; s && key(s) !== key(start); s = cameFrom.get(key(s))) route.unshift(s);
            return route;
        }
        for (const n of getNeighbors(p.x, p.y)) {
            if (cameFrom.has(key(n)) || !keeperCanEnter(n.x, n.y)) continue;
            cameFrom.set(key(n), p);
            queue.push(n);
        }
    }
    return null;
}

// Where the Keeper has to stand to do a task
function taskGoal(task) {
    const next4 = (x, y) => Math.abs(x - task.x) + Math.abs(y - task.y) <= 1;
    if (task.kind === 'walk' || task.kind === 'litter' || task.kind === 'farm') return (x, y) => x === task.x && y === task.y;
    if (task.kind === 'capture' || task.kind === 'transfer') {
        const c = state.creatures.find(c => c.id === task.creatureId);
        return c ? (x, y) => Math.abs(x - c.x) <= 1 && Math.abs(y - c.y) <= 1 : () => false;
    }
    return next4;          // trough, restroom, tent: on it or right next to it
}

/* ----- Setting up ----- */
function keeperStartSpot() {
    const saved = state.keeper;
    if (saved && saved.x < GRID_SIZE.w && saved.y < GRID_SIZE.h && keeperCanEnter(saved.x, saved.y)) return { x: saved.x, y: saved.y };
    // Otherwise: the nearest square the Keeper can stand on, starting next to the gate
    const start = { x: ENTRANCE_POS.x + 1, y: ENTRANCE_POS.y };
    const seen = new Set();
    const queue = [start];
    while (queue.length) {
        const p = queue.shift();
        const k = `${p.x},${p.y}`;
        if (seen.has(k) || p.x < 0 || p.y < 0 || p.x >= GRID_SIZE.w || p.y >= GRID_SIZE.h) continue;
        seen.add(k);
        if (keeperCanEnter(p.x, p.y)) return p;
        queue.push(...getNeighbors(p.x, p.y));
    }
    return start;
}

function createKeeper() {
    const spot = keeperStartSpot();
    keeper = { x: spot.x, y: spot.y, route: [], t: 0, task: null, facing: 'right', working: 0,
               carrying: (state.keeper && state.keeper.carrying) || null };   // a captive-bred egg in the Keeper's arms
    const el = makeEntityEl('keeper-el', 'keeper', art('keeper'));
    useRig(el, 'keeper');
    el.insertAdjacentHTML('beforeend', `<i class="carry">${art('egg')}</i><i class="hold"></i>`);
    transfer = null;
    renderKeeperCarry();
    const mark = document.createElement('div');
    mark.id = 'keeper-target';
    $('entities-layer').appendChild(mark);
    renderKeeper();
}

/* ----- Giving the Keeper something to do ----- */
function sendKeeper(task, quiet = false) {
    if (!keeper) return false;
    if (keeperAtHome) keeperBackToPark();       // 🏡 back up the lane from the farm
    // Arms full of creature: finish the move (or Cancel it) before doing anything else
    if (keeper.holding && task.kind !== 'drop') {
        spawnFloatingText(keeper.x, keeper.y, '🤲 Hands full!', '#ef4444');
        logMessage(`🚚 The Keeper is carrying ${keeper.holding.nickname || 'the ' + keeper.holding.name}. Tap the pill at the top to cancel the move.`);
        playSound('error');
        return false;
    }
    // A new job while walking to fetch a creature means the move is off
    if (transfer && transfer.step === 'fetch' && task.kind !== 'transfer') { transfer = null; updateCatchPill(); }
    // Mid-step? Finish stepping onto that square first, then head off from there.
    const mid = keeper.route.length && keeper.t > 0 ? keeper.route[0] : null;
    const route = keeperRoute(taskGoal(task), mid);
    if (route === null) {
        playSound('error');
        const inPen = state.grid[task.y][task.x].type === 'food' || habitatTiles.has(`${task.x},${task.y}`);
        const msg = task.kind === 'walk' && !keeperCanEnter(task.x, task.y)
            ? "🚧 The Keeper can't walk there."
            : inPen ? "🚪 The Keeper can't get into that pen. Add a Gate to its fence!"
            : "🚧 The Keeper can't find a way there.";
        spawnFloatingText(task.x, task.y, '🚫 No way in', '#ef4444');
        logMessage(msg);
        return false;
    }
    if (task.kind !== 'farm' && typeof clearHomeJobs === 'function') clearHomeJobs();   // 🏡 a park chore instead: forget the farm to-do list
    keeper.task = task;
    keeper.working = 0;
    $('keeper-el').classList.remove('working');
    keeper.route = mid ? [mid, ...route] : route;
    if (!mid) keeper.t = 0;
    showKeeperTarget(task);
    if (keeper.route.length) startKeeperFollow();   // 🎥 the camera follows them on the way
    if (!keeper.route.length) arriveKeeper();
    else if (!quiet && task.kind !== 'walk') setBubble($('keeper-el'), CHORE_ICONS[task.kind]);
    else setBubble($('keeper-el'), '');
    return true;
}

function showKeeperTarget(task) {
    const mark = $('keeper-target');
    if (!mark) return;
    if (!task || task.kind === 'capture' || task.kind === 'transfer') { mark.className = ''; return; }
    mark.style.transform = `translate(${task.x * TILE}px, ${task.y * TILE}px)`;
    mark.className = 'show';
}

/* ----- Every frame: walk along the route ----- */
function updateKeeper(dt) {
    if (!keeper || dt <= 0) return;
    if (keeper.working > 0) {
        keeper.working -= dt;
        if (keeper.working <= 0) finishChore();
        return;
    }
    let guard = 0;
    while (keeper.route.length && guard++ < 4) {
        const next = keeper.route[0];
        if (!keeperCanEnter(next.x, next.y)) {         // something got built in the way: find a new route
            const again = keeper.task ? keeperRoute(taskGoal(keeper.task)) : null;
            keeper.t = 0;
            if (!again) {
                keeper.route = []; keeper.task = null; showKeeperTarget(null); setBubble($('keeper-el'), '❓');
                if (keeper.holding) { logMessage("🚧 Something blocked the way, so the Keeper took the creature back."); returnHeldCreature(); }
                else if (transfer && transfer.step === 'fetch') { transfer = null; updateCatchPill(); }
                return;
            }
            keeper.route = again;
            continue;
        }
        const ground = state.grid[next.y][next.x].type;
        keeper.t += dt * (ground === 'lane' ? KEEPER_RULES.laneSpeed : ground === 'path' ? KEEPER_RULES.pathSpeed : KEEPER_RULES.grassSpeed);
        dt = 0;
        if (keeper.t < 1) break;
        keeper.t -= 1;
        if (next.x !== keeper.x) keeper.facing = next.x > keeper.x ? 'right' : 'left';
        keeper.x = next.x; keeper.y = next.y;
        keeper.route.shift();
        updateGateDoors();
        // Chasing a runaway: it moves, so aim again every square
        if (keeper.task && (keeper.task.kind === 'capture' || keeper.task.kind === 'transfer')) {
            const again = keeperRoute(taskGoal(keeper.task));
            if (again) keeper.route = again;
        }
        if (!keeper.route.length) { keeper.t = 0; arriveKeeper(); break; }
    }
}

function arriveKeeper() {
    const task = keeper.task;
    if (!task || task.kind === 'walk') {
        keeper.task = null;
        showKeeperTarget(null);
        setBubble($('keeper-el'), '');
        // 🏡 Walked to the bottom of the Farm Lane: step through the gate into the farmyard
        if (keeper.x === LANE.end.x && keeper.y === LANE.end.y) arriveAtFarm({});
        return;
    }
    if (task.kind === 'tent') { keeper.task = null; showKeeperTarget(null); setBubble($('keeper-el'), ''); openExpedition(); return; }
    if (task.kind === 'cottage') { keeper.task = null; showKeeperTarget(null); setBubble($('keeper-el'), ''); goToHomestead(); return; }
    if (task.kind === 'farm') { keeper.task = null; showKeeperTarget(null); setBubble($('keeper-el'), ''); arriveAtFarm(task); return; }   // 🏡 down the lane
    keeper.working = KEEPER_RULES.workSeconds;      // a short pause while the chore gets done
    const tx = task.kind === 'capture' || task.kind === 'transfer' ? (state.creatures.find(c => c.id === task.creatureId) || task).x : task.x;
    if (tx !== keeper.x) keeper.facing = tx > keeper.x ? 'right' : 'left';
    setBubble($('keeper-el'), CHORE_ICONS[task.kind]);
    $('keeper-el').classList.add('working');
}

function finishChore() {
    const task = keeper.task;
    keeper.task = null;
    keeper.working = 0;
    $('keeper-el').classList.remove('working');
    setBubble($('keeper-el'), '');
    showKeeperTarget(null);
    if (!task) return;
    const tile = state.grid[task.y] && state.grid[task.y][task.x];
    if (task.kind === 'trough' && tile && tile.type === 'food') tapTrough(task.x, task.y, task.tool);
    else if (task.kind === 'restroom' && tile && tile.type === 'restroom') cleanRestroom(task.x, task.y, 'player');
    else if (task.kind === 'litter' && tile) pickUpLitter(task.x, task.y, 'player');
    else if (task.kind === 'egg') pickUpNestEgg(task.eggId);
    else if (task.kind === 'incubator' && tile && tile.type === 'incubator') useIncubator(task.x, task.y);
    else if (task.kind === 'transfer') {
        const c = state.creatures.find(c => c.id === task.creatureId);
        if (!c || !transfer || transfer.id !== c.id) { transfer = null; updateCatchPill(); }
        else if (Math.abs(c.x - keeper.x) <= 1 && Math.abs(c.y - keeper.y) <= 1) pickUpForTransfer(c);
        else sendKeeper(task, true);               // it wandered off: follow it
    }
    else if (task.kind === 'drop') dropTransferred();
    else if (task.kind === 'capture') {
        const c = state.creatures.find(c => c.id === task.creatureId);
        if (c && c.escaped && !c.sedatedFor) {
            if (Math.abs(c.x - keeper.x) <= 1 && Math.abs(c.y - keeper.y) <= 1) captureCreature(c, 'player');
            else sendKeeper(task, true);           // it hopped away: keep chasing
        }
    }
    updateUI();
}

function renderKeeper() {
    const el = $('keeper-el');
    if (!el || !keeper) return;
    const next = keeper.route[0];
    const k = next ? keeper.t : 0;
    const x = keeper.x + ((next ? next.x : keeper.x) - keeper.x) * k;
    const y = keeper.y + ((next ? next.y : keeper.y) - keeper.y) * k;
    el.style.transform = `translate(${(x * TILE).toFixed(1)}px, ${(y * TILE).toFixed(1)}px)`;
    el.style.zIndex = 11 + Math.round(y);
    el.classList.toggle('moving', !!next);
    el.querySelector('.face').classList.toggle('flip', keeper.facing === 'left');
    rigTick(el, next ? next.x - keeper.x : 0, next ? next.y - keeper.y : 0, { special: !next && el.classList.contains('working') });
}

/* ----- Taps that become Keeper jobs ----- */
// A tap in Work mode
function keeperTapTile(x, y) {
    if (!keeper || x < 0 || y < 0 || x >= GRID_SIZE.w || y >= GRID_SIZE.h) return;
    if (transfer && transfer.step === 'pick') { chooseTransferSpot(x, y); return; }
    if (placingCatch) { placeCaught(x, y); return; }
    // 🏡 The farmyard: walk down the Farm Lane and in (or, already there, walk around the farm)
    if (isHomeSquare(x, y)) { tapHomeFromPark(x, y); return; }
    const chore = choreAt(x, y, null);
    if (chore) { sendKeeper(chore); return; }
    const here = state.creatures.find(c => c.x === x && c.y === y);
    if (here) { openCreatureCard(here.id); return; }
    // Land you haven't bought yet shows its deed, just like in Build mode
    if (state.grid[y][x].type === 'brush' && !areaOwnedAt(x, y)) { openAreaCard(areaOf(x, y)); return; }
    if (!keeperCanEnter(x, y)) {
        spawnFloatingText(x, y, "Can't walk there", '#ef4444');
        playSound('error');
        return;
    }
    sendKeeper({ kind: 'walk', x, y });
}

// Is there a chore on this square? (tool = the tool in hand, so Food/Meat can swap a trough's food)
function choreAt(x, y, tool) {
    const tile = state.grid[y][x];
    const runaway = state.creatures.find(c => c.escaped && !c.sedatedFor && Math.abs(c.x - x) <= 1 && Math.abs(c.y - y) <= 1);
    if (runaway) return { kind: 'capture', creatureId: runaway.id, x: runaway.x, y: runaway.y };
    if (tile.type === 'tent') return { kind: 'tent', x, y };
    if (tile.type === 'cottage') return { kind: 'cottage', x, y };
    const nest = nestEggAt(x, y);
    if (nest) return { kind: 'egg', eggId: nest.id, x, y };
    if (tile.type === 'incubator') return { kind: 'incubator', x, y };
    if (tile.type === 'restroom') return { kind: 'restroom', x, y };
    if (tile.type === 'path' && tile.litter > 0) return { kind: 'litter', x, y };
    if (tile.type === 'food') return { kind: 'trough', x, y, tool };
    return null;
}

// Saves remember where the Keeper stood
function keeperSaveData() {
    return keeper ? { x: keeper.route.length && keeper.t > 0.5 ? keeper.route[0].x : keeper.x, y: keeper.route.length && keeper.t > 0.5 ? keeper.route[0].y : keeper.y, carrying: keeper.carrying || undefined } : null;
}

/* =========================================================================
   CAPTIVE BREEDING 💕
   Every creature is male (♂) or female (♀). At dawn, each pen that holds a
   happy pair of the same kind (fed, comfy, calm, both hatched) has a small
   chance to lay a rare "captive-bred" egg somewhere in the pen.
   1. Tap the egg: the Keeper walks in (through a gate!) and picks it up.
   2. The Keeper carries it to an 🥚 Incubator, which keeps it warm.
   3. When it's ready, tap the incubator: the baby goes in your carrier,
      and you release it into a pen, just like a creature you caught.
   ========================================================================= */

function randomSex() { return Math.random() < 0.5 ? 'M' : 'F'; }
function nestEggAt(x, y) { return state.nestEggs.find(e => e.x === x && e.y === y) || null; }
function incubationTime(species) {
    const def = CREATURES.find(c => c.name === species);
    return BREEDING.incubateBase + BREEDING.incubatePerHatch * (def ? def.hatch : 20);
}

// Is this creature in the mood? (fed, comfy, calm, and not an egg, escaped or asleep)
function readyToBreed(c) {
    return c.isEnclosed && !(c.hatchIn > 0) && !c.escaped && !(c.sedatedFor > 0)
        && c.hunger < 60 && (c.thirst || 0) < 60 && c.comfort === 'ok' && (c.stress || 0) < STRESS_RULES.showAt;
}

// Groups the happy creatures by pen and species. A group with a ♂ and a ♀ is a breeding pair.
function breedingPairs() {
    const groups = new Map();
    state.creatures.filter(readyToBreed).forEach(c => {
        // A pen's "name" is its top-left square, so everyone in the same pen gets the same key
        const pen = c.enclosureTiles.reduce((m, p) => Math.min(m, p.y * 1000 + p.x), Infinity);
        const key = `${pen}|${c.name}`;
        if (!groups.has(key)) groups.set(key, { species: c.name, tiles: c.enclosureTiles, sexes: new Set() });
        groups.get(key).sexes.add(c.sex);
    });
    return [...groups.values()].filter(g => g.sexes.has('M') && g.sexes.has('F'));
}

// Called every dawn (force = true from the dev menu)
function tryBreeding(force = false) {
    let laid = 0;
    breedingPairs().forEach(pair => {
        const inPen = new Set(pair.tiles.map(p => `${p.x},${p.y}`));
        if (state.nestEggs.some(e => inPen.has(`${e.x},${e.y}`))) return;     // one egg per pen at a time
        if (!force && Math.random() >= BREEDING.chancePerDay) return;
        const spots = pair.tiles.filter(p => state.grid[p.y][p.x].type === 'grass' && !state.creatures.some(c => c.x === p.x && c.y === p.y));
        if (!spots.length) return;
        const spot = spots[rnd(spots.length)];
        const egg = { id: nextEntityId++, species: pair.species, sex: randomSex(), x: spot.x, y: spot.y };
        if (goldenEggRoll(pair.tiles)) egg.golden = true;      // 💞 a bond-5 parent (js/bond.js)
        state.nestEggs.push(egg);
        createNestEggDOM(egg);
        spawnFloatingText(spot.x, spot.y, '💕 An egg!', '#ec4899');
        logMessage(`💕 Rare news! Your ${pair.species} pair laid a captive-bred egg. Tap it so the Keeper can carry it to an 🥚 Incubator.`);
        laid++;
    });
    if (laid) playSound('unlock');
    return laid;
}

function createNestEggDOM(egg) {
    const def = CREATURES.find(c => c.name === egg.species);
    const el = makeEntityEl(`nest-${egg.id}`, 'nest-egg', art('egg'));
    el.style.setProperty('--egg', def.egg[0]);
    el.style.setProperty('--spot', def.egg[1]);
    el.style.transform = `translate(${egg.x * TILE}px, ${egg.y * TILE}px)`;
    el.style.zIndex = 10 + egg.y;
    el.title = `A captive-bred ${egg.species} egg! Tap to have the Keeper pick it up.`;
    setBubble(el, '💕');
}

// The Keeper is standing next to the egg
function pickUpNestEgg(eggId) {
    const i = state.nestEggs.findIndex(e => e.id === eggId);
    if (i === -1) return;
    const egg = state.nestEggs[i];
    if (keeper.carrying) {
        spawnFloatingText(egg.x, egg.y, 'Hands full!', '#ef4444');
        logMessage('🥚 The Keeper is already carrying an egg. Put it in an Incubator first.');
        playSound('error');
        return;
    }
    state.nestEggs.splice(i, 1);
    removeEntityDOM(`nest-${egg.id}`);
    keeper.carrying = { species: egg.species, sex: egg.sex, golden: !!egg.golden };
    renderKeeperCarry();
    playSound('creature');
    // Head straight for the closest free incubator the Keeper can reach
    let best = null;
    forEachTileXY((t, x, y) => {
        if (t.type !== 'incubator' || t.incubating) return;
        const route = keeperRoute((rx, ry) => Math.abs(rx - x) + Math.abs(ry - y) <= 1);
        if (route && (!best || route.length < best.len)) best = { x, y, len: route.length };
    });
    if (best) {
        logMessage(`🥚 Got the ${egg.species} egg! Carrying it to the Incubator.`);
        sendKeeper({ kind: 'incubator', x: best.x, y: best.y }, true);
    } else {
        logMessage(`🥚 Got the ${egg.species} egg! Build an 🥚 Incubator ($${TOOLS.incubator.cost}) and tap it. The Keeper will hold the egg until then.`);
    }
}

// The Keeper is at an incubator: collect a baby, put an egg in, or just check on it
function useIncubator(x, y) {
    const tile = state.grid[y][x];
    const inc = tile.incubating;
    if (inc && inc.left <= 0) {
        const nickname = freshName(BREEDING.names);
        state.carrier.push({ species: inc.species, nickname, sex: inc.sex, bred: true, golden: !!inc.golden, trait: randomTrait() });
        if (inc.golden) logMessage(`✨ ${nickname} hatched GOLDEN! A gift from a parent with a bond-5 friendship.`);
        tile.incubating = null;
        spawnFloatingText(x, y, `🐣 ${nickname}!`, '#f59e0b');
        playSound('unlock');
        logMessage(`🐣 ${nickname} the ${inc.species} hatched! ${inc.sex === 'F' ? 'She' : 'He'}'s in your carrier: tap the pill at the top to release ${inc.sex === 'F' ? 'her' : 'him'} into a pen.`);
        updateCatchPill();
    } else if (inc) {
        spawnFloatingText(x, y, `⏳ ${inc.left}s`, '#9a5d2e');
        logMessage(`🥚 The ${inc.species} egg is warm and cozy. About ${inc.left} seconds to go.`);
        return;
    }
    if (!tile.incubating && keeper.carrying) {
        const egg = keeper.carrying;
        const total = incubationTime(egg.species);
        tile.incubating = { species: egg.species, sex: egg.sex, left: total, total, golden: !!egg.golden };
        keeper.carrying = null;
        renderKeeperCarry();
        spawnFloatingText(x, y, '🥚 In!', '#f59e0b');
        playSound('build');
        logMessage(`🥚 The ${egg.species} egg is in the Incubator. It will hatch in about ${total} seconds.`);
    } else if (!inc) {
        spawnFloatingText(x, y, 'Empty', '#9a5d2e');
        logMessage('🥚 This Incubator is empty. It warms captive-bred eggs that your pens lay.');
    }
    renderTile(x, y);
}

// Once per game second
function tickIncubators() {
    forEachTileXY((t, x, y) => {
        const inc = t.incubating;
        if (t.type !== 'incubator' || !inc || inc.left <= 0) return;
        inc.left--;
        if (inc.left === 0) {
            spawnFloatingText(x, y, '🐣 Hatching!', '#f59e0b');
            playSound('creature');
            logMessage(`🐣 The ${inc.species} egg is hatching! Tap the Incubator to collect the baby.`);
        }
        renderTile(x, y);
    });
}

function incubatorPieces(tile) {
    const inc = tile.incubating;
    let inside = '', extra = '';
    if (inc) {
        const def = CREATURES.find(c => c.name === inc.species);
        if (inc.left <= 0) {
            inside = `<span class="incu-baby">${art(def.art)}</span>`;
            extra = '<span class="incu-sign">READY!</span>';
        } else {
            inside = `<span class="incu-egg" style="--egg:${def.egg[0]};--spot:${def.egg[1]}">${art('egg')}</span>`;
            const pct = Math.round(100 * (1 - inc.left / (inc.total || inc.left)));
            extra = `<span class="dirt-meter incu-meter"><i style="width:${Math.max(6, pct)}%"></i></span>`;
        }
    }
    return `<span class="incu${inc ? ' warm' : ''}">${art('incubator')}${inside}</span>${extra}`;
}

function incubatorTitle(tile) {
    const inc = tile.incubating;
    if (!inc) return 'Incubator: empty. Captive-bred eggs go here.';
    if (inc.left <= 0) return `Incubator: a baby ${inc.species} has hatched! Tap to collect it.`;
    return `Incubator: ${inc.species} egg, about ${inc.left}s to go.`;
}

// Shows a little egg in the Keeper's arms while carrying one
function renderKeeperCarry() {
    const el = $('keeper-el');
    if (!el || !keeper) return;
    el.classList.toggle('carrying', !!keeper.carrying);
    el.classList.toggle('holding', !!keeper.holding);
    const hold = el.querySelector('.hold');
    if (hold) hold.innerHTML = keeper.holding ? art(speciesArt(keeper.holding.name)) : '';
    if (keeper.carrying) {
        const def = CREATURES.find(c => c.name === keeper.carrying.species);
        el.style.setProperty('--egg', def.egg[0]);
        el.style.setProperty('--spot', def.egg[1]);
    }
}

function devBreedNow() {
    const n = tryBreeding(true);
    devDone(n ? `Laid ${n} egg${n === 1 ? '' : 's'}` : 'No happy ♂+♀ pair in a pen (or each pen already has an egg)');
}

function devFinishIncubators() {
    let n = 0;
    forEachTileXY((t, x, y) => {
        if (t.type === 'incubator' && t.incubating && t.incubating.left > 0) { t.incubating.left = 1; n++; }
    });
    devDone(`${n} egg${n === 1 ? '' : 's'} about to hatch`);
}

/* =========================================================================
   CREATURE CARD & SELLING 💰
   Tap any creature to see its card. The Sell button asks twice, then the
   creature goes to a new home and you get money for it.
   How much? It depends on where the creature came from:
     shop       half of what you paid
     wild       a quarter of the shop price (a golden one: more), so the park
                stays the best way to earn from a catch
     park-born  three quarters of the shop price (they're rare!)
   ========================================================================= */
let cardCreatureId = null;
let cardMoreOpen = false;       // is "More about..." unfolded? (the card redraws every second, so we remember)
let sellConfirmTimer = null;

function sellPrice(c) {
    const def = CREATURES.find(d => d.name === c.name);
    const cost = def ? def.cost : 50;
    let share = c.bred ? SELL_RULES.bred : c.golden ? SELL_RULES.golden : c.wild ? SELL_RULES.wild : SELL_RULES.shop;
    if (c.hatchIn > 0) share = Math.min(share, SELL_RULES.egg);       // an unhatched egg is worth a bit less
    return Math.round(cost * share / 5) * 5;                         // round to $5
}

function creatureOrigin(c) {
    if (c.bred) return '💕 Park-born';
    if (c.golden) return '✨ Golden wild';
    if (c.wild) return '🌿 Wild';
    return '🛒 From the shop';
}

function openCreatureCard(id) {
    const c = state.creatures.find(c => c.id === id);
    if (!c) return;
    cardCreatureId = id;
    if (animalsOpen) closeAnimalsMenu();
    resetSellButton();
    renderCreatureCard();
    $('creature-modal').classList.add('show');
}

function renderCreatureCard() {
    const c = state.creatures.find(c => c.id === cardCreatureId);
    if (!c) { closeCreatureCard(); return; }
    const def = CREATURES.find(d => d.name === c.name);
    const isEgg = c.hatchIn > 0;
    const title = c.nickname || c.name;
    const kind = c.nickname ? (c.wild && !c.bred ? variantName(c.name, c.golden) : c.name) : 'Shop ' + c.name.toLowerCase();
    const sex = c.sex === 'F' ? '<span class="f">♀ Female</span>' : '<span class="m">♂ Male</span>';
    const mood = isEgg ? `🥚 Hatches in ${c.hatchIn}s`
        : c.sedatedFor > 0 ? '💤 Sleeping it off'
        : !c.isEnclosed ? '❗ Not fenced in'
        : c.hunger >= 60 ? '😫 Hungry'
        : c.comfort === 'cramped' ? '😣 Cramped'
        : c.comfort === 'wrongHome' ? '😟 Wrong ground'
        : '😊 Happy';
    const order = animalOrder();
    const at = order.indexOf(c.id);
    const nav = `<div class="cc-nav">
            <button onclick="stepCreatureCard(-1)" aria-label="Previous animal" ${order.length < 2 ? 'disabled' : ''}>‹</button>
            <button class="all" onclick="closeCreatureCard(); openAnimalsMenu()">🐾 All animals · ${at + 1} of ${order.length}</button>
            <button onclick="stepCreatureCard(1)" aria-label="Next animal" ${order.length < 2 ? 'disabled' : ''}>›</button>
            <button class="card-x in-row" onclick="closeCreatureCard()" aria-label="Close">✕</button>
        </div>`;
    const more = [
        TRAITS[c.trait] ? `<div class="cc-note">${TRAITS[c.trait].icon} <b>${TRAITS[c.trait].name}:</b> ${TRAITS[c.trait].park}</div>` : '',
        isEgg ? '' : dressingNote(c), isEgg ? '' : seasonNote(c), isEgg ? '' : weatherCardNote(c), isEgg ? '' : studyNote(c.name),
        `<div class="cc-note">${c.bred ? 'Park-born creatures are rare, so buyers pay well for them.' : c.wild ? 'Wild creatures sell for less than they earn in your park, so think twice!' : 'Shop creatures sell for half of what they cost.'}</div>`
    ].join('');
    $('creature-card-body').innerHTML = nav + `
        <div class="cc-head">
            <div class="cc-pic" style="--egg:${def.egg[0]};--spot:${def.egg[1]}">${art(isEgg ? 'egg' : def.art)}</div>
            <div>
                <h2>${title}</h2>
                <div class="cc-sub">${kind}</div>
                <div class="cc-tags">${sex}<span>${creatureOrigin(c)}</span>${TRAITS[c.trait] ? `<span class="trait">${TRAITS[c.trait].icon} ${TRAITS[c.trait].name}</span>` : ''}</div>
            </div>
        </div>
        ${isEgg ? '' : comfortBars(c)}
        <div class="cc-stats">
            <div>Guests pay<b>⭐ ${creatureAppeal(c)} appeal</b></div>
            <div>Upkeep<b>$${upkeepOf(c).toLocaleString()} / day</b></div>
            <div>Feeling<b>${mood}</b></div>
            <div>Sells for<b>$${sellPrice(c).toLocaleString()}</b></div>
        </div>
        ${isEgg ? '' : bondNote(c)}
        <details class="fold" ${cardMoreOpen ? 'open' : ''} ontoggle="cardMoreOpen = this.open"><summary>More about ${title}</summary>${more}</details>`;
    const btn = $('btn-sell');
    if (!btn.classList.contains('confirm')) btn.textContent = `💰 Sell $${sellPrice(c).toLocaleString()}`;
    const fee = transferFee(c);
    $('btn-move').textContent = fee ? `🚚 Catch & move $${fee.toLocaleString()}` : '🚚 Move to a pen';
}

function comfortBars(c) {
    const s = comfortScores(c);
    const def = CREATURES.find(d => d.name === c.name);
    const hab = HABITATS[def.habitat];
    const habNote = !c.isEnclosed ? 'Not in a pen'
        : `${def.habitat === 'any' ? 'Any ground' : `${s.ground}% ${hab.name.toLowerCase()}`} · ${s.squares}/${s.minPen}+ squares`;
    const foodNote = `${FOODS[dietOf(c)].icon} Eats ${FOODS[dietOf(c)].name}`;
    const waterNote = !c.isEnclosed ? '' : s.hasPond ? 'Pond in pen' : 'No pond in pen!';
    const bar = (icon, name, val, note) => {
        const color = val >= 70 ? '#34c46e' : val >= 40 ? '#f2b84b' : '#e5484d';
        return `<div class="cc-bar"><span>${icon} ${name}</span><i><b style="width:${Math.max(4, val)}%;background:${color}"></b></i><small>${note}</small></div>`;
    };
    const overall = Math.round((s.habitat + s.food + s.water) / 3);
    return `<div class="cc-comfort"><div class="cc-overall">Comfort <b>${overall}%</b></div>
        ${bar('🏞️', 'Habitat', s.habitat, habNote)}
        ${bar('🍎', 'Food', s.food, foodNote)}
        ${bar('💧', 'Water', s.water, waterNote)}</div>`;
}

function closeCreatureCard() {
    $('creature-modal').classList.remove('show');
    cardCreatureId = null;
    resetSellButton();
}

function resetSellButton() {
    clearTimeout(sellConfirmTimer);
    $('btn-sell').classList.remove('confirm');
}

// First tap asks "are you sure?", the second tap sells
function sellCreatureTap() {
    const c = state.creatures.find(c => c.id === cardCreatureId);
    if (!c) return closeCreatureCard();
    const btn = $('btn-sell');
    if (!btn.classList.contains('confirm')) {
        btn.classList.add('confirm');
        btn.textContent = `⚠️ Tap again to sell ${c.nickname || 'this ' + c.name}`;
        clearTimeout(sellConfirmTimer);
        sellConfirmTimer = setTimeout(() => { resetSellButton(); renderCreatureCard(); }, 4000);
        return;
    }
    sellCreature(c);
    closeCreatureCard();
}

function sellCreature(c) {
    if (transfer && transfer.id === c.id) cancelTransfer(true);
    const price = sellPrice(c);
    state.creatures = state.creatures.filter(o => o !== c);
    removeEntityDOM(`creature-${c.id}`);
    state.money += price;          // not "earned" from guests, so it doesn't count toward goals
    spawnFloatingText(c.x, c.y, `+$${price.toLocaleString()}`, '#10b981');
    playSound('coin');
    logMessage(`💰 Sold ${c.nickname || 'a ' + c.name} for $${price.toLocaleString()}. Off to a good new home!`);
    updateHabitats();
    updateUI();
    saveGame(false);
}

/* =========================================================================
   MOVING A CREATURE TO ANOTHER PEN 🚚
   1. Tap 🚚 Move on the creature card.
   2. Tap a square inside the new pen (we warn if it's too small or the
      wrong ground; tap the same pen again to move anyway).
   3. The Keeper walks over, picks the creature up, carries it to the
      new pen and lets it go. Pens need a 🚪 Gate so the Keeper can get in.
   An escaped creature that's still running loose costs the normal
   recapture fee. One that's already asleep (recaptured) moves for free.

   transfer = null when nothing is moving, otherwise
     { id, step: 'pick' | 'fetch' | 'carry', x, y, fee, warned }
   While the creature is in the Keeper's arms (step 'carry') it's taken
   out of state.creatures and kept in keeper.holding, so it doesn't walk,
   eat or count for guests until it's let out.
   ========================================================================= */
let transfer = null;

function transferCreature() {
    if (!transfer) return null;
    if (keeper && keeper.holding && keeper.holding.id === transfer.id) return keeper.holding;
    return state.creatures.find(c => c.id === transfer.id) || null;
}

function transferFee(c) {
    if (!c.escaped || c.sedatedFor > 0) return 0;
    const def = CREATURES.find(d => d.name === c.name);
    return Math.max(50, Math.round(def.cost * STRESS_RULES.captureFee));
}

function startTransfer() {
    const c = state.creatures.find(c => c.id === cardCreatureId);
    if (!c) return closeCreatureCard();
    if (keeper && keeper.carrying) {
        logMessage('🥚 The Keeper is holding an egg. Put it in an Incubator first, then move the creature.');
        playSound('error');
        return;
    }
    if (transfer) cancelTransfer(true);
    placingCatch = false;
    transfer = { id: c.id, step: 'pick' };
    closeCreatureCard();
    updateCatchPill();
    playSound('build');
    logMessage(`🚚 Tap a square inside the pen where ${c.nickname || 'the ' + c.name} should live.`);
}

// Step 2: the player tapped a square for the new home
function chooseTransferSpot(x, y) {
    const c = state.creatures.find(c => c.id === transfer.id);
    if (!c) { cancelTransfer(true); return; }
    const name = c.nickname || 'the ' + c.name;
    const tile = state.grid[y][x];
    const nope = (text, msg) => { spawnFloatingText(x, y, text, '#ef4444'); if (msg) logMessage(msg); playSound('error'); };
    if (tile.type !== 'grass' && tile.type !== 'food') return nope('Not here!', `🚚 Pick an open square of ground inside a pen for ${name}.`);
    const pen = penFrom(x, y);
    if (!pen.closed) return nope('🚧 No fence', "🚧 That square isn't inside a closed pen. Fence it in first!");
    const penKeys = new Set(pen.tiles.map(p => `${p.x},${p.y}`));
    if (c.isEnclosed && penKeys.has(`${c.x},${c.y}`)) return nope('Same pen', `🚚 ${name} already lives in this pen. Tap a square in a different one.`);

    // Will it be comfy there? Warn once per pen, like a "are you sure?"
    const trial = { name: c.name, isEnclosed: true, enclosureTiles: pen.tiles };
    trial.comfort = penComfort(trial);
    const penId = pen.tiles.map(p => p.y * 1000 + p.x).sort((a, b) => a - b)[0];
    if (trial.comfort !== 'ok' && transfer.warned !== penId) {
        transfer.warned = penId;
        spawnFloatingText(x, y, 'Tap again?', '#f59e0b');
        logMessage(`${comfortAdvice(trial)} Tap that pen again to move ${name} anyway.`);
        playSound('error');
        return;
    }

    const fee = transferFee(c);
    if (state.money < fee) return nope('💸 Need cash', `💸 Catching ${name} costs $${fee.toLocaleString()}.`);

    // Can the Keeper reach both the creature and the new pen?
    if (keeper) {
        const toPen = keeperRoute((rx, ry) => Math.abs(rx - x) + Math.abs(ry - y) <= 1);
        if (toPen === null) return nope('🚫 No way in', "🚪 The Keeper can't get into that pen. Add a Gate to its fence!");
        if (keeperRoute(taskGoal({ kind: 'transfer', creatureId: c.id })) === null) {
            return nope('🚫 No way in', `🚪 The Keeper can't reach ${name}. Add a Gate to its pen's fence!`);
        }
    }

    transfer.step = 'fetch';
    transfer.x = x; transfer.y = y; transfer.fee = fee;
    updateCatchPill();
    spawnFloatingText(x, y, '🏡 New home', '#10b981');
    if (!keeper) { pickUpForTransfer(c); return; }
    logMessage(`🚚 The Keeper is off to fetch ${name}.`);
    sendKeeper({ kind: 'transfer', creatureId: c.id, x: c.x, y: c.y });
}

// Step 3a: the Keeper is next to the creature and picks it up
function pickUpForTransfer(c) {
    const fee = transferFee(c);
    if (state.money < fee) {
        logMessage(`💸 Need $${fee.toLocaleString()} to catch ${c.nickname || 'the ' + c.name}!`);
        playSound('error');
        cancelTransfer(true);
        return;
    }
    state.money -= fee;
    transfer.fee = fee;
    state.creatures = state.creatures.filter(o => o !== c);
    removeEntityDOM(`creature-${c.id}`);
    updateHabitats();
    if (fee) spawnFloatingText(c.x, c.y, `-$${fee.toLocaleString()}`, '#ef4444');
    playSound('creature');
    if (!keeper) { dropTransferredAt(c, transfer.x, transfer.y); return; }
    keeper.holding = c;
    transfer.step = 'carry';
    renderKeeperCarry();
    updateCatchPill();
    logMessage(`🤲 Got ${c.nickname || 'the ' + c.name}! Carrying it to the new pen.`);
    if (!sendKeeper({ kind: 'drop', x: transfer.x, y: transfer.y }, true)) returnHeldCreature();
    updateUI();
}

// Step 3b: the Keeper reached the new pen
function dropTransferred() {
    if (!keeper || !keeper.holding || !transfer) return;
    const c = keeper.holding;
    const tile = state.grid[transfer.y][transfer.x];
    const pen = penFrom(transfer.x, transfer.y);
    if ((tile.type !== 'grass' && tile.type !== 'food' && !(tile.type === 'pond' && swims(c))) || !pen.closed) {
        logMessage('🚧 The new pen changed while the Keeper was walking, so the creature went back home.');
        returnHeldCreature();
        return;
    }
    keeper.holding = null;
    renderKeeperCarry();
    dropTransferredAt(c, transfer.x, transfer.y);
}

function dropTransferredAt(c, x, y) {
    const wasLoose = c.escaped;
    c.x = c.fromX = x;
    c.y = c.fromY = y;
    c.home = null;
    if (wasLoose) c.stress = 0;          // a fresh, safe pen calms it down
    transfer = null;
    state.creatures.push(c);
    createCreatureDOM(c);
    evaluateCreatureEnclosure(c);
    updateHabitats();
    const name = c.nickname || 'The ' + c.name;
    spawnFloatingText(x, y, `🏡 ${c.nickname || c.name}!`, '#f59e0b');
    playSound('creature');
    if (c.comfort !== 'ok') logMessage(comfortAdvice(c));
    else logMessage(wasLoose ? `🏡 ${name} is safe in a new pen. Phew!` : `🏡 ${name} is settling into its new pen.`);
    updateCatchPill();
    updateUI();
    saveGame(false);
}

// Put a creature from the Keeper's arms back where it was picked up (and refund any fee)
function returnHeldCreature() {
    if (!keeper || !keeper.holding) return;
    const c = keeper.holding;
    keeper.holding = null;
    renderKeeperCarry();
    if (transfer && transfer.fee) state.money += transfer.fee;
    transfer = null;
    state.creatures.push(c);
    createCreatureDOM(c);
    evaluateCreatureEnclosure(c);
    updateHabitats();
    updateCatchPill();
    updateUI();
}

function cancelTransfer(quiet = false) {
    if (!transfer) return;
    if (keeper && keeper.holding) {
        const name = keeper.holding.nickname || 'the ' + keeper.holding.name;
        keeper.task = null;
        keeper.route = keeper.route.length && keeper.t > 0 ? [keeper.route[0]] : [];
        showKeeperTarget(null);
        setBubble($('keeper-el'), '');
        returnHeldCreature();
        if (!quiet) logMessage(`🚚 Move cancelled. ${name} is back where it was.`);
        return;
    }
    if (keeper && keeper.task && keeper.task.kind === 'transfer') {
        keeper.task = null;
        keeper.route = keeper.route.length && keeper.t > 0 ? [keeper.route[0]] : [];
        showKeeperTarget(null);
        setBubble($('keeper-el'), '');
    }
    transfer = null;
    updateCatchPill();
    if (!quiet) logMessage('🚚 Move cancelled.');
}

// Keep the card's numbers fresh while it's open
setInterval(() => { if (cardCreatureId !== null) renderCreatureCard(); }, 1000);

/* =========================================================================
   PONDS & THIRST 💧
   Creatures get thirsty (thirst goes 0 -> 100). When it's high they walk
   to the nearest pond square in their pen and drink from the edge.
   Ponds never run dry, so one pond per pen is enough.
   ========================================================================= */

function nextToPond(x, y) {
    return getNeighbors(x, y).some(n => state.grid[n.y][n.x].type === 'pond');
}

// The closest pond square a creature can reach (inside its pen, or right beside a loose one)
/* A happy Hob sweeps up litter on paths near its pen (the closest piece within HOB_TIDY.range squares). */
const HOB_TIDY = { chance: 0.08, range: 3 };
function hobTidy(c) {
    let best = null;
    for (let dy = -HOB_TIDY.range; dy <= HOB_TIDY.range; dy++) for (let dx = -HOB_TIDY.range; dx <= HOB_TIDY.range; dx++) {
        const x = c.x + dx, y = c.y + dy;
        if (x < 0 || y < 0 || x >= GRID_SIZE.w || y >= GRID_SIZE.h) continue;
        const t = state.grid[y][x];
        if (t.type === 'path' && t.litter > 0 && (!best || Math.abs(dx) + Math.abs(dy) < best.d)) best = { x, y, d: Math.abs(dx) + Math.abs(dy) };
    }
    if (!best) return;
    state.grid[best.y][best.x].litter--;
    renderTile(best.x, best.y);
    spawnFloatingText(best.x, best.y, '🧹 Tidy!', '#6aa84f');
}

// Lagoon creatures (habitat 'water') swim: they can move onto Pond squares in their pen
function swims(c) {
    const def = CREATURES.find(d => d.name === c.name);
    return !!def && def.habitat === 'water';
}

function nearestPond(c) {
    const pool = c.isEnclosed ? c.enclosureTiles : getNeighbors(c.x, c.y);
    let best = null;
    pool.forEach(p => {
        if (state.grid[p.y][p.x].type !== 'pond') return;
        const d = dist(c, p);
        if (!best || d < best.d) best = { x: p.x, y: p.y, d };
    });
    return best;
}

/* Comfort, as three 0-100 scores for the creature card:
   habitat = right ground + enough room, food = not hungry, water = not thirsty */
function comfortScores(c) {
    const def = CREATURES.find(d => d.name === c.name);
    let ground = 1, room = 1, hasPond = false;
    if (c.isEnclosed) {
        const tiles = c.enclosureTiles;
        if (def.habitat !== 'any') ground = tiles.filter(p => (state.grid[p.y][p.x].terrain || 'meadow') === def.habitat).length / tiles.length;
        room = Math.min(1, tiles.length / def.minPen);
        hasPond = tiles.some(p => state.grid[p.y][p.x].type === 'pond');
    }
    const habitat = c.isEnclosed ? Math.round(100 * Math.min(1, ground / 0.6) * room) : 0;
    return {
        habitat, ground: Math.round(ground * 100), squares: c.enclosureTiles.length, minPen: def.minPen,
        food: Math.round(100 - c.hunger),
        water: Math.round(100 - (c.thirst || 0)),
        hasPond
    };
}

/* =========================================================================
   📦 THE RELOCATE TOOL (v2.39.0)
   Pick up something you've built and set it down somewhere else, for free.
   Step 1: tap the thing (a fence, gate, path, trough, pond, restroom,
           incubator, shop, decoration, pen prop, the Keeper's Cottage or the
           Wildlands Trailhead). Its square glows.
   Step 2: tap an empty square of ground. The thing moves there and
           everything it held comes along (a trough's food, a restroom's dirt).
           Tap the glowing square again to put it back down where it was.
   A Gate can also be dropped onto a Fence: the two swap places, so the pen
   stays closed. The Park Entrance never moves (see placeEntranceAtEdge below).
   Nothing changes on the map until step 2, so a save in between is always safe.
   ========================================================================= */
let relocating = null;           // { x, y } of the square that's picked up, or null

function canRelocate(type) { return MOVABLE_TYPES.includes(type) || isProp(type); }

// Someone standing on the square? (Troughs can go under a creature, like when building.)
function relocateBlocked(x, y, type) {
    if (type === 'food') return false;
    return state.creatures.some(c => c.x === x && c.y === y) || !!nestEggAt(x, y);
}

// Can the thing that's held go on this square? Gives back a reason it can't, or '' if it can.
function relocateProblem(x, y) {
    if (!relocating) return 'Pick something up first.';
    const from = state.grid[relocating.y][relocating.x];
    const tile = state.grid[y][x];
    if (isHomeSquare(x, y)) return "🏡 That's the farmyard. Pick a square in the park.";
    if (tile.type === 'lane') return '🛤️ The Farm Lane has to stay clear for the Keeper.';
    if (tile.type === 'brush') return areaOwnedAt(x, y) ? '🧹 Clear the brush there first.' : "🔒 You don't own that land yet.";
    if (tile.type === 'entrance') return '⛩️ The Park Entrance stays where it is.';
    const gateOnFence = from.type === 'pengate' && tile.type === 'fence';
    if (tile.type !== 'grass' && !gateOnFence) return `🔒 There's a ${buildingName(tile.type)} there. Pick an empty square.`;
    if (relocateBlocked(x, y, from.type)) return "⚠️ Someone's standing there. Pick another square.";
    return '';
}

// One tap with the Relocate tool
function relocateTap(x, y) {
    const tile = state.grid[y][x];
    const nope = (msg, text = '🚫') => { logMessage(msg); spawnFloatingText(x, y, text, '#ef4444'); playSound('error'); };

    // STEP 1: pick something up
    if (!relocating) {
        if (tile.type === 'entrance') return nope('⛩️ The Park Entrance stays on the edge of the park. Everything else can move!', '⛩️ Stays');
        if (tile.type === 'broken') return nope('🧱 Fix this fence with the Fence tool first, then you can move it.');
        if (tile.type === 'incubator' && tile.incubating) return nope("🥚 There's an egg inside! Wait for it to hatch before moving the incubator.", '🥚 Busy');
        if (!canRelocate(tile.type)) {
            const here = state.creatures.find(c => c.x === x && c.y === y && !(c.escaped && !c.sedatedFor));
            if (here) { openCreatureCard(here.id); logMessage('🚚 To move a creature, tap Move on its card.'); return; }
            return nope('📦 Tap something you\'ve built to pick it up.', '📦 ?');
        }
        relocating = { x, y };
        renderTile(x, y);
        playSound('build');
        const name = buildingName(tile.type);
        showRelocateHint();
        logMessage(`📦 Picked up the ${name}. Tap an empty square to set it down${tile.type === 'pengate' ? ' (or tap a fence to swap places with it)' : ''}. Tap it again to put it back.`);
        return;
    }

    // Tapping the glowing square again puts it back
    if (relocating.x === x && relocating.y === y) {
        cancelRelocate();
        logMessage('📦 Put it back where it was.');
        return;
    }

    // STEP 2: set it down
    const problem = relocateProblem(x, y);
    if (problem) return nope(problem);
    moveTile(relocating.x, relocating.y, x, y);
}

/* Move whatever is on square (fx, fy) to square (tx, ty). The old square
   becomes grass (or a fence, when a gate swaps places with one). Free. */
function moveTile(fx, fy, tx, ty) {
    const from = state.grid[fy][fx];
    const to = state.grid[ty][tx];
    const type = from.type;
    const swapWithFence = type === 'pengate' && to.type === 'fence';
    // Everything that belongs to the thing comes along. The ground (terrain) stays with the square.
    Object.assign(to, { type, foodLevel: from.foodLevel || 0, foodKind: from.foodKind || 'fruit', dirt: from.dirt || 0,
                        litter: from.litter || 0, incubating: from.incubating || null });
    Object.assign(from, { type: swapWithFence ? 'fence' : 'grass', foodLevel: 0, dirt: 0, litter: 0, incubating: null });
    relocating = null;
    renderAround(fx, fy);
    renderAround(tx, ty);
    popTile(tx, ty);
    recheckAllEnclosures();
    playSound('build');
    spawnFloatingText(tx, ty, '📦 Moved', '#10b981');
    const name = buildingName(type);
    const nextToPath = getNeighbors(tx, ty).some(n => state.grid[n.y][n.x].type === 'path');
    let msg = `📦 Moved the ${name}${swapWithFence ? ' (the fence took its old spot)' : ''}. Moving is free!`;
    if ((type === 'restroom' || SHOPS[type]) && !nextToPath) msg += ` Guests only use a ${name} right next to a path.`;
    if (DECOR[type] && !decorNearPath(tx, ty)) msg += ` Guests only enjoy decorations within ${DECOR.range} squares of a path.`;
    logMessage(msg);
    showRelocateHint();
    updateUI();
}

function showRelocateHint() {
    if (state.selectedTool !== 'relocate') return;
    const held = relocating && state.grid[relocating.y][relocating.x];
    $('tool-hint').innerHTML = held
        ? `${art('relocate')} Holding the ${buildingName(held.type)} <em>· tap an empty square to set it down · tap it again to put it back</em>`
        : `${art('relocate')} Relocate · free <em>· tap something you've built to pick it up</em>`;
}

// Put the held thing back down (nothing moved, so there's nothing to undo)
function cancelRelocate() {
    if (!relocating) return;
    const { x, y } = relocating;
    relocating = null;
    if (state.grid[y] && state.grid[y][x]) renderTile(x, y);
    showRelocateHint();
}

/* =========================================================================
   ⛩️ THE PARK ENTRANCE ON THE EDGE (v2.39.0)
   The gate lives on the left edge of the map. Parks saved before v2.39 had it
   a few squares in, so when they load we lay a path from the old gate out to
   the edge and put the gate there. The old gate's square becomes path, so
   every path that joined the old gate still leads guests in.
   Usually the path runs straight out along the same row (those squares are
   always yours, see isGateWalk). If something's built in the way, it takes
   the shortest way round over open ground you own. If there's no way out at
   all, the gate stays where it was, so nothing ever breaks.
   Gives back true if the gate moved.
   ========================================================================= */
function placeEntranceAtEdge() {
    const gates = [];
    forEachTileXY((t, x, y) => { if (t.type === 'entrance') gates.push({ x, y }); });
    const onEdge = gates.find(p => p.x === 0);
    const keep = onEdge || gates[0];
    gates.filter(p => p !== keep).forEach(p => { state.grid[p.y][p.x].type = 'path'; });    // only ever one gate
    if (onEdge) { ENTRANCE_POS.x = onEdge.x; ENTRANCE_POS.y = onEdge.y; return false; }

    const old = keep || { ...OLD_ENTRANCE_POS };
    const route = gateWalkRoute(old);
    if (!route) {
        if (keep) { ENTRANCE_POS.x = keep.x; ENTRANCE_POS.y = keep.y; }
        else state.grid[ENTRANCE_POS.y][ENTRANCE_POS.x].type = 'entrance';   // no gate at all (shouldn't happen): a fresh one on the edge
        return false;
    }
    const oldTile = state.grid[old.y][old.x];
    if (keep || ['grass', 'brush', 'path'].includes(oldTile.type)) Object.assign(oldTile, { type: 'path', foodLevel: 0, dirt: 0, incubating: null });
    route.forEach((p, i) => {
        const t = state.grid[p.y][p.x];
        const gate = i === route.length - 1;
        Object.assign(t, { type: gate ? 'entrance' : 'path', foodLevel: 0, dirt: 0, incubating: null, litter: gate ? 0 : (t.type === 'path' ? t.litter || 0 : 0) });
    });
    const end = route[route.length - 1];
    ENTRANCE_POS.x = end.x; ENTRANCE_POS.y = end.y;
    return true;
}

// The shortest walk from the old gate to the left edge of the map, over open ground (or null)
function gateWalkRoute(from) {
    const open = (x, y) => {
        const t = state.grid[y][x];
        if (isLaneSquare(x, y) || isHomeSquare(x, y) || !areaOwnedAt(x, y)) return false;
        if (!['grass', 'brush', 'path'].includes(t.type)) return false;
        return !state.creatures.some(c => c.x === x && c.y === y) && !nestEggAt(x, y) && !state.workers.some(w => w.x === x && w.y === y);
    };
    const cameFrom = new Map([[`${from.x},${from.y}`, null]]);
    const queue = [from];
    while (queue.length) {
        const p = queue.shift();
        if (p.x === 0 && (p.x !== from.x || p.y !== from.y)) {
            const route = [];
            for (let k = `${p.x},${p.y}`; k !== `${from.x},${from.y}`; k = cameFrom.get(k)) {
                const [x, y] = k.split(',').map(Number);
                route.unshift({ x, y });
            }
            return route;
        }
        // Left first, so a clear row gives a straight path
        for (const n of [{ x: p.x - 1, y: p.y }, { x: p.x, y: p.y - 1 }, { x: p.x, y: p.y + 1 }, { x: p.x + 1, y: p.y }]) {
            const k = `${n.x},${n.y}`;
            if (n.x < 0 || n.y < 0 || n.x >= GRID_SIZE.w || n.y >= GRID_SIZE.h || cameFrom.has(k) || !open(n.x, n.y)) continue;
            cameFrom.set(k, `${p.x},${p.y}`);
            queue.push(n);
        }
    }
    return null;
}
