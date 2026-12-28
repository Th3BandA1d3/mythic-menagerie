/* =========================================================================
   MYTHIC MENAGERIE: FERN'S REQUEST BOARD 📌
   Every morning Fern pins up three small requests from people in the valley:
   one for the park, one for the farm and one for the Wildlands. Do the ones
   you like. Missing one costs nothing, and new ones come the next morning.

   HOW IT WORKS (in four steps)
     1. REQUESTS (below) is a list of templates with blanks, like
        "I need {n} {crop} by tonight."
     2. Each morning newRequests() picks one template for each part of the
        game. The template's fill() looks at YOUR park and gives back
        something you can really do today, or null for "not today".
     3. While you play, the rest of the game calls noteRequest('see', ...)
        when something happens. If a request was waiting for that, it counts.
     4. When it's done you collect the reward: Fern's quick seeds, a free
        decoration, or a clue that leads you to a creature you haven't befriended.

   TO ADD A REQUEST: add one entry to REQUESTS. If it waits for something
   new to happen, also call noteRequest('yourkey', ...) at that spot.

   Loaded by index.html after puzzles.js and before bond.js.
   state.requests is saved with the park:
     day:   62     the last day these requests are up
     list:  [...]  today's three requests and how far along they are
     seeds: { berry: 4 }      free quick seeds waiting to be planted
     decor: { bench: 2 }      free decorations waiting to be placed
     clue:  { species, zone } a creature waiting for you, or null
     total: 12     requests finished in this park
     salt:  a number that makes every park's requests different
   ========================================================================= */

const REQUEST_RULES = {
    seedPack: 4,           // free seeds in a packet
    seedBoost: 2,          // Fern's seeds grow this many times as fast
    stardust: 3,           // the reward instead of a clue, when there's no one left to find
    lateDay: 0.5,          // a first board put up after this much of the day also stays up tomorrow
    // Free decorations: [tool, how many, how often it turns up]
    decor: [['flowers', 4, 3], ['bench', 2, 3], ['lamppost', 2, 3], ['statue', 1, 1]]
};

/* One entry per kind of request.
   part: 'park', 'farm' or 'wild' (one of each every morning)
   from: who might be asking: [picture, name, what they say]. Words in {curly} brackets are blanks.
   fill: (pick) => the blanks, or null if it can't be done today. pick(list) chooses one thing at random.
   task: the plain to-do line under what they say
   go:   what the button does while you're working on it (optional) */
const REQUESTS = {
    /* ----- The park ----- */
    see: {
        part: 'park',
        from: [['🎒', 'Miss Quill', 'My class has never seen a {species}. Could they visit a happy one?'],
               ['👵', 'Granny Thimble', 'I met a {species} once, as a girl. I would love to see one again.'],
               ['📷', 'Finch the photographer', 'One good picture of a happy {species}. That is all I ask!']],
        fill: pick => { const s = pick(showableSpecies(GUEST_RULES.viewRange)); return s && { species: s, n: 3 }; },
        task: r => `${r.n} guests see a happy ${r.species}`
    },
    seeLate: {
        part: 'park',
        from: [['🎨', 'Marigold the painter', 'The light is perfect after sunset. May I paint your {species}?'],
               ['🔭', 'Orrin the stargazer', 'A {species} under the first stars. Can you picture it?']],
        fill: pick => { const s = pick(showableSpecies(GUEST_RULES.viewRangeNight)); return s && { species: s, n: 1 }; },
        task: r => `A guest sees a happy ${r.species} at dusk or night`
    },
    delight: {
        part: 'park',
        from: [['🎩', 'Mayor Puddlewick', 'People keep telling me about your park. Send a few more home smiling!'],
               ['🚌', 'Dottie the coach driver', 'A happy bus is a singing bus. Give me passengers with big smiles.']],
        fill: () => {
            const moods = state.recentMoods, happy = moods.filter(m => m >= 80).length / (moods.length || 1);
            return moods.length >= 5 && happy >= 0.2 ? { n: clamp(Math.round(happy * 8), 2, 6) } : null;
        },
        task: r => `${r.n} guests go home delighted 😄`
    },
    decorate: {
        part: 'park',
        from: [['🌼', 'The Garden Club', 'We walked past your park today. It could use a little more color!'],
               ['🐝', 'Bertie the beekeeper', 'My bees asked for flowers near your paths. Well, they buzzed it.']],
        fill: () => state.money >= TOOLS.flowers.cost * 6 || giftsLeft('flowers') >= 3 ? { n: 3 } : null,
        task: r => `Plant ${r.n} 🌷 flower beds near a path`,
        go: ['🌷 Plant', () => setTool('flowers')]
    },
    /* ----- The farm ----- */
    crop: {
        part: 'farm',
        from: [['🧑‍🍳', 'Bramble the baker', 'I have a big order and an empty shelf. I need {n} {crop}!'],
               ['🏘️', 'The village', 'Our supper table is a bit bare. Could you spare {n} {crop}?'],
               ['🍵', 'Old Tobias', 'My famous soup needs {n} {crop}. The secret is, that is all of it.']],
        fill: pick => {
            const crop = pick(givableCrops());
            return crop && { crop, n: CROPS[crop].yield ? CROPS[crop].yield * 2 : 3 };
        },
        task: r => `Bring ${r.n} ${CROPS[r.crop].icon} ${CROPS[r.crop].name} from your pantry`,
        have: r => state.farm.pantry[r.crop] || 0,      // counts what's in the pantry right now
        give: r => { state.farm.pantry[r.crop] -= r.n; syncQuality(); },
        go: ['🏡 Farm', () => goToHomestead()]
    },
    tidy: {
        part: 'farm',
        from: [['🦔', 'A very polite hedgehog', 'Excuse me. The farmyard is rather full of things to trip over.'],
               ['🧑‍🌾', 'Pip\'s cousin Clover', 'I bet you can\'t clear {n} squares of that farmyard in one day!']],
        fill: () => state.farm.yard && state.farm.yard.flat().filter(c => DEBRIS[c]).length >= 5 ? { n: 5 } : null,
        task: r => `Clear ${r.n} weeds, rocks, logs or stumps from the farmyard`,
        go: ['🏡 Farm', () => goToHomestead()]
    },
    sow: {
        part: 'farm',
        from: [['🐦', 'A hopeful robin', 'I do love watching a field wake up. Will you plant some {crop} today?'],
               ['👨‍🌾', 'Farmer Dell', 'It is good weather for {crop}. Get {n} squares in the ground!']],
        fill: pick => {
            const f = state.farm, room = f.beds.filter(b => !b.crop || bedRipe(b)).length + maxFields() - f.beds.length;
            const crop = room >= 3 && pick(Object.keys(CROPS).filter(k => cropUnlocked(k) && state.money >= CROPS[k].seed * 3));
            return crop && { crop, n: 3 };
        },
        task: r => `Plant ${r.n} squares of ${CROPS[r.crop].icon} ${CROPS[r.crop].name}`,
        go: ['🏡 Farm', r => { goToHomestead(); setFarmMode('tend'); chooseSeed(r.crop); }]
    },
    /* ----- The Wildlands ----- */
    treasure: {
        part: 'wild',
        from: [['🏺', 'Professor Mosswick', 'The museum has an empty case. Bring home {n} treasures from {zone}?'],
               ['💍', 'Juniper the jeweler', 'Nothing sparkles like the finds from {zone}. I need {n}!']],
        fill: pick => ({ zone: pick(openZones()), n: 2 }),
        task: r => `Bring home ${r.n} treasures from ${DESTINATIONS[r.zone].icon} ${DESTINATIONS[r.zone].name}`,
        go: ['🧭 Set off', r => goExplore(r)]
    },
    befriend: {
        part: 'wild',
        from: [['🌿', 'Fern', 'I keep hearing rustling out in {zone}. Go and make a friend for me.'],
               ['📚', 'Hazel the librarian', 'I am writing a book about {zone}. Could you befriend someone who lives there?']],
        fill: pick => ({ zone: pick(openZones()), n: 1 }),
        task: r => `Befriend a creature in ${DESTINATIONS[r.zone].icon} ${DESTINATIONS[r.zone].name}`,
        go: ['🧭 Set off', r => goExplore(r)]
    },
    puzzle: {
        part: 'wild',
        from: [['🧩', 'Tilly, age seven', 'Do creatures really play games? Play one and tell me EVERYTHING.'],
               ['🌿', 'Fern', 'A creature that plays with you will trust you. Show me you remember how.']],
        fill: () => ({ n: 1 }),
        task: () => 'Solve a creature\'s 🧩 puzzle in the Wildlands',
        go: ['🧭 Set off', r => goExplore(r)]
    },
    together: {
        part: 'wild',
        from: [['💌', 'A letter with a paw print', 'We want to see the world too! Signed, everyone in the pens.'],
               ['🥾', 'Barnaby the rambler', 'Never hike alone, I say. Take one of your creatures along!']],
        fill: () => companionChoices().length ? { n: 1 } : null,
        task: () => 'Go on a trip with one of your creatures as a companion',
        go: ['🧭 Set off', r => goExplore(r)]
    }
};
const REQUEST_PARTS = { park: '🏞️ Park', farm: '🏡 Farm', wild: '🧭 Wildlands' };

/* ----- What can this park do today? (used by fill) ----- */
// Creatures that are happy to be seen, and that guests on a path can see from this far away
function showableSpecies(range) {
    const seen = computeVisibleTiles(range);
    return [...new Set(state.creatures.filter(c => c.isEnclosed && !(c.hatchIn > 0) && !c.escaped && c.comfort === 'ok'
        && (c.enclosureTiles || []).some(p => seen.has(`${p.x},${p.y}`))).map(c => c.name))];
}
// Crops you can grow right now, or already have enough of
function givableCrops() {
    const beds = state.farm.beds.length;
    return Object.keys(CROPS).filter(k => {
        const c = CROPS[k];
        if (c.bloom || c.cooked) return false;
        if (c.fromHive) return state.farm.pantry[k] >= 3;
        return state.farm.pantry[k] >= c.yield * 2 || (cropUnlocked(k) && beds >= 2 && state.money >= c.seed * 2);
    });
}
function openZones() { return Object.keys(DESTINATIONS).filter(k => explorerRank() >= DESTINATIONS[k].rank); }
function goExplore(r) {
    if (r.zone) packing.dest = r.zone;      // the right zone is already picked when the screen opens
    openExpedition();
}

/* ----- The board ----- */
function newBoard() {
    return { day: 0, list: [], seeds: {}, decor: {}, clue: null, total: 0, unread: false, salt: Math.floor(Date.now() % 1000000) };
}
function board() { if (!state.requests) state.requests = newBoard(); return state.requests; }
// A loaded board. Requests this version doesn't know (or that name something it doesn't have) are dropped.
function loadBoard(data) {
    const B = data && typeof data === 'object' ? { ...newBoard(), ...data } : newBoard();
    B.list = (Array.isArray(B.list) ? B.list : []).filter(r => r && REQUESTS[r.kind] && r.reward
        && (!r.crop || CROPS[r.crop]) && (!r.zone || DESTINATIONS[r.zone]));
    if (B.clue && !DESTINATIONS[B.clue.zone]) B.clue = null;
    return B;
}
// The board goes up once Fern's tour is over and the park has guests
function boardOpen() { return !!state.farm && state.parkOpen && !(state.tour && state.tour.active); }

// Every second, and at dawn: is it time for new requests?
function tickRequests() {
    if (!boardOpen()) return;
    const B = board();
    if (B.list.length && state.day <= B.day) {
        // Enough crops in the pantry now? Say so once.
        const ready = B.list.find(r => !r.told && requestReady(r));
        if (ready) {
            ready.told = true;
            B.unread = true;
            storyPop(ready.icon, 'Ready to hand over!', `You have what ${ready.who} needs. Tap 📌 to give it.`);
            updateStoryButton();
            if (requestsShowing()) renderStory();
        }
        return;
    }
    // Anything finished but not collected yet is delivered for you
    B.list.forEach(r => { if (r.done && !r.paid) payRequest(r); });
    const first = !B.day;
    const late = first && state.dayTimer / state.dayDuration > REQUEST_RULES.lateDay;
    B.list = newRequests(B.list.map(r => r.kind));
    B.day = state.day + (late ? 1 : 0);
    B.unread = true;
    storyPop('📌', first ? 'Fern put up a request board!' : 'New requests on Fern\'s board',
        `${B.list.map(r => r.icon).join(' ')} Tap 📌 on the map to read them.`);
    updateStoryButton();
}

/* Three new requests. It uses its own dice (yardDice, from homestead.js), rolled
   from the day and the park's salt. That way the park's other dice rolls don't change. */
function newRequests(yesterday = []) {
    const B = board();
    const dice = yardDice(state.day * 7349 + B.salt);
    const pick = list => list.length ? list[Math.floor(dice() * list.length)] : null;
    const shuffle = list => {
        const a = [...list];
        for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
        return a;
    };
    const list = [];
    // Try the kinds in a random order (yesterday's go last) until one fits what you have
    const addOne = kinds => {
        const order = shuffle(kinds);
        order.sort((a, b) => yesterday.includes(a) - yesterday.includes(b));
        for (const kind of order) {
            if (list.some(r => r.kind === kind)) continue;
            const blanks = REQUESTS[kind].fill(pick);
            if (!blanks) continue;
            const [icon, who, say] = pick(REQUESTS[kind].from);
            list.push({ kind, ...blanks, icon, who, say: fillBlanks(say, blanks), have: 0, done: false, paid: false });
            return;
        }
    };
    const kinds = Object.keys(REQUESTS);
    Object.keys(REQUEST_PARTS).forEach(part => addOne(kinds.filter(k => REQUESTS[k].part === part)));
    while (list.length < 3) {                      // one part had nothing today: fill the gap with something else
        const before = list.length;
        addOne(kinds);
        if (list.length === before) break;
    }
    // One of each kind of reward, dealt out like cards
    const rewards = shuffle(['seeds', 'decor', 'clue']);
    list.forEach((r, i) => { r.reward = makeReward(rewards[i], pick); });
    return list;
}
// "I need {n} {crop}!" + { n: 6, crop: 'berry' } -> "I need 6 Moonberries!"
function fillBlanks(text, blanks) {
    return text.replace(/\{(\w+)\}/g, (_, key) => {
        if (key === 'crop') return CROPS[blanks.crop].name;
        if (key === 'zone') return `the ${DESTINATIONS[blanks.zone].name}`;
        return blanks[key];
    });
}

/* ----- Rewards ----- */
function makeReward(type, pick) {
    if (type === 'seeds') {
        const crop = pick(Object.keys(CROPS).filter(cropUnlocked));
        if (crop) return { type, crop, n: REQUEST_RULES.seedPack };
        type = 'decor';
    }
    if (type === 'clue') {
        const species = !board().clue && pick(rarestToFind().slice(0, 3));
        return species ? { type, species, zone: wildHome(species) } : { type: 'stardust', n: REQUEST_RULES.stardust };
    }
    const bag = REQUEST_RULES.decor.flatMap(d => Array(d[2]).fill(d));      // likelier things go in the bag more times
    const [tool, n] = pick(bag);
    return { type: 'decor', tool, n };
}
// Creatures you could meet at your explorer rank but haven't befriended, rarest first
function rarestToFind() {
    return openZones().flatMap(z => rosterOf(z))
        .filter(r => explorerRank() >= r.rank && journalStatus(r.species) !== 'friend')
        .sort((a, b) => a.weight - b.weight || b.rank - a.rank)
        .map(r => r.species);
}
function rewardText(w) {
    if (w.type === 'seeds') return `${CROPS[w.crop].icon} ${w.n} quick seeds (${CROPS[w.crop].name})`;
    if (w.type === 'decor') return `${TOOLS[w.tool].icon} ${w.n} free ${decorName(w.tool, w.n)}`;
    if (w.type === 'clue') return '🔎 A clue to a creature you haven\'t befriended';
    return `✨ ${w.n} stardust`;
}
function decorName(tool, n) { return tool === 'flowers' ? 'flower beds' : plural(TOOLS[tool].name.toLowerCase(), n); }

function payRequest(r) {
    const B = board(), w = r.reward;
    if (r.paid) return;
    r.paid = true;
    B.total++;
    let say;
    if (w.type === 'seeds') {
        B.seeds[w.crop] = (B.seeds[w.crop] || 0) + w.n;
        say = `${w.n} free seeds (${CROPS[w.crop].name}). They grow ${REQUEST_RULES.seedBoost}x as fast!`;
    } else if (w.type === 'decor') {
        B.decor[w.tool] = (B.decor[w.tool] || 0) + w.n;
        updateGiftTags();
        say = `${w.n} free ${decorName(w.tool, w.n)}. Find them under 🌷 Decorations.`;
    } else if (w.type === 'clue') {
        B.clue = { species: w.species, zone: w.zone };
        const P = PUZZLES[w.species];
        if (P && P.likes) cluesFor(w.species)[P.likes] = 1;      // the clue also says what it loves
        say = clueText();
    } else {
        state.stardust = (state.stardust || 0) + w.n;
        say = `${w.n} ✨ stardust.`;
    }
    logMessage(`${r.icon} ${r.who} says thank you! ${say}`);
    return say;
}

/* ----- Something happened: does it count? -----
   Called from all over the game. info is whatever that kind needs to check. */
function noteRequest(kind, info = {}, amount = 1) {
    const B = state.requests;
    if (!B) return;
    B.list.forEach(r => {
        if (r.kind !== kind || r.done || amount <= 0) return;
        if (r.species && r.species !== info.species) return;
        if (r.zone && r.zone !== info.zone) return;
        if (r.crop && r.crop !== info.crop) return;
        r.have = Math.min(r.n, r.have + amount);
        if (r.have >= r.n) finishRequest(r);
    });
    if (requestsShowing()) renderStory();
}
// A guest looked at a happy creature (each guest counts once per kind of creature)
function noteSeen(guest, c) {
    if (!guest.showed) guest.showed = new Set();
    if (guest.showed.has(c.name)) return;
    guest.showed.add(c.name);
    noteRequest('see', { species: c.name });
    if (wildTime() !== 'day') noteRequest('seeLate', { species: c.name });      // dusk or night
}
function finishRequest(r) {
    r.done = true;
    board().unread = true;
    storyPop(r.icon, 'Request done!', `${r.who} is delighted. Tap 📌 to collect: ${rewardText(r.reward)}.`);
    playSound('coin');
    updateStoryButton();
}

/* ----- Using the rewards ----- */
function giftsLeft(tool) { return (state.requests && state.requests.decor[tool]) || 0; }
function seedsLeft(crop) { return (state.requests && state.requests.seeds[crop]) || 0; }
function seedPrice(crop) { return seedsLeft(crop) ? 0 : CROPS[crop].seed; }      // used by plantBed and Pip
function useGift(tool) {
    if (!giftsLeft(tool)) return;
    board().decor[tool]--;
    updateGiftTags();
    if (state.selectedTool === tool) setTool(tool);      // refresh the price in the hint line
}
// "🎁 2 free" instead of the price on the build buttons
function updateGiftTags() {
    REQUEST_RULES.decor.forEach(([tool]) => {
        const btn = $(`tool-${tool}`), n = giftsLeft(tool);
        if (!btn) return;
        btn.dataset.cost = costOfTool(tool);
        btn.classList.toggle('gifted', n > 0);
        btn.querySelector('.price').textContent = n ? `🎁 ${n} free` : `$${TOOLS[tool].cost.toLocaleString()}`;
    });
}

/* ----- 🔎 The clue: that creature is waiting on your next trip to its zone ----- */
function clueFor(zone) {
    const c = state.requests && state.requests.clue;
    return c && c.zone === zone ? c.species : null;
}
function clueText() {
    const c = board().clue, D = DESTINATIONS[c.zone], P = PUZZLES[c.species];
    return `A ${c.species} was seen in ${D.icon} ${D.name}.${P && P.likes ? ` It loves ${ACTION_WORDS[P.likes]}.` : ''} It will be there on your next trip.`;
}
function clueNote(zone) {      // on the packing screen
    const s = clueFor(zone);
    return s ? `<span class="exp-legend ready">🔎 Fern's clue: a ${s} is waiting for you here!</span>` : '';
}
function clueMet(species) {    // you met it: the clue is used up
    const B = state.requests;
    if (B && B.clue && B.clue.species === species) B.clue = null;
}

/* ----- The board page (one of the two tabs in Fern's window, see js/story.js) ----- */
function requestsShowing() { return storyOpen && fernTab === 'requests'; }
function requestReady(r) { return !r.done && REQUESTS[r.kind].have && REQUESTS[r.kind].have(r) >= r.n; }

function renderRequests() {
    if (!boardOpen()) return '<div class="st-lesson"><div class="st-intro">🌿 The board goes up once your park is open. Come back when you have guests!</div></div>';
    const B = board();
    const notes = B.list.map((r, i) => {
        const R = REQUESTS[r.kind], have = Math.min(r.n, r.done ? r.n : R.have ? R.have(r) : r.have);
        const btn = r.paid ? '<span class="rq-done">✓ Thank you!</span>'
            : r.done ? `<button class="rq-btn collect" onclick="collectRequest(${i})">🎁 Collect</button>`
            : requestReady(r) ? `<button class="rq-btn collect" onclick="giveRequest(${i})">🧺 Hand over</button>`
            : R.go ? `<button class="rq-btn" onclick="goRequest(${i})">${R.go[0]}</button>` : '';
        return `<div class="rq-note n${i} ${r.paid ? 'paid' : ''}">
            <div class="rq-head"><span class="rq-face">${r.icon}</span><div><b>${r.who}</b><small>${REQUEST_PARTS[R.part]}</small></div></div>
            <p>“${r.say}”</p>
            <div class="rq-task">${R.task(r)}${r.n > 1 ? ` <b>${have}/${r.n}</b>` : ''}</div>
            ${r.n > 1 ? `<i class="rq-bar"><b style="width:${Math.round(100 * have / r.n)}%"></b></i>` : ''}
            <div class="rq-foot"><span class="rq-gift">${rewardText(r.reward)}</span>${btn}</div></div>`;
    }).join('');
    const when = B.day > state.day ? 'tomorrow night' : 'tonight';
    return `<div class="rq-top">Do the ones you like. They're up until ${when}, and skipping one is fine.</div>
        <div class="rq-board">${notes}</div>${giftShelf()}
        ${B.total ? `<div class="rq-total">💚 ${B.total} request${B.total === 1 ? '' : 's'} finished so far</div>` : ''}`;
}
// Rewards you have but haven't used yet
function giftShelf() {
    const B = board(), rows = [];
    Object.entries(B.seeds).forEach(([k, n]) => { if (n > 0) rows.push([CROPS[k].icon, `${n} quick seeds (${CROPS[k].name})`, `Free, and they grow ${REQUEST_RULES.seedBoost}x as fast`, `useSeeds('${k}')`, 'Plant']); });
    Object.entries(B.decor).forEach(([k, n]) => { if (n > 0) rows.push([TOOLS[k].icon, `${n} free ${decorName(k, n)}`, 'Place near a path to cheer up guests', `closeStory(); setTool('${k}')`, 'Place']); });
    if (B.clue) rows.push(['🔎', `Clue: ${B.clue.species}`, clueText(), `closeStory(); goExplore({ zone: '${B.clue.zone}' })`, 'Go']);
    return rows.length ? `<div class="j-biome">🎁 Ready to use</div>${rows.map(([icon, name, note, tap, label]) =>
        `<div class="rq-item"><span>${icon}</span><div><b>${name}</b><small>${note}</small></div><button class="mini-btn" onclick="${tap}">${label}</button></div>`).join('')}` : '';
}
function useSeeds(crop) {
    closeStory();
    goToHomestead();
    if (cropUnlocked(crop)) { setFarmMode('tend'); chooseSeed(crop); farmToast(`${CROPS[crop].icon} Fern's seeds are ready. Tap an empty field square to plant them.`); }
    else chooseSeed(crop);      // out of season: this says when it can be planted
}
function goRequest(i) {
    const r = board().list[i];
    if (!r) return;
    closeStory();
    REQUESTS[r.kind].go[1](r);
}
function giveRequest(i) {
    const r = board().list[i];
    if (!r || !requestReady(r)) return;
    REQUESTS[r.kind].give(r);
    r.have = r.n;
    r.done = true;
    renderFarm();
    collectRequest(i);
}
function collectRequest(i) {
    const r = board().list[i];
    if (!r || !r.done || r.paid) return;
    payRequest(r);
    playSound('unlock');
    renderStory();
    updateUI();
    updateStoryButton();
    saveGame(false);
}
// For the Goals list in the ☰ menu
function requestGoalRow() {
    if (!boardOpen() || !board().list.length) return '';
    const left = board().list.filter(r => !r.paid);
    if (!left.length) return '';
    return `<div class="goal" onclick="toggleParkModal(false); openStory('requests')"><span class="e">📌</span><div><b>Fern's requests: ${3 - left.length} of 3 done today</b>${left.map(r => REQUESTS[r.kind].task(r)).join(' · ')}</div></div>`;
}

/* ----- Dev menu ----- */
function devNewRequests() {
    if (!boardOpen()) { devDone('📌 Open the park and finish the tour first'); return; }
    const B = board();
    B.salt += 101;               // new dice
    B.list = newRequests(B.list.map(r => r.kind));
    B.day = state.day;
    B.unread = true;
    toggleDevMenu(false);
    openStory('requests');
    devDone('📌 Three new requests');
}
function devFinishRequests() {
    if (!boardOpen()) { devDone('📌 Open the park and finish the tour first'); return; }
    board().list.forEach(r => { if (!r.done) { r.have = r.n; r.done = true; } });
    toggleDevMenu(false);
    openStory('requests');
    devDone('📌 Requests done: collect them');
}
