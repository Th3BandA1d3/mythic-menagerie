/* =========================================================================
   MYTHIC MENAGERIE: CORE
   The heart of the game: game state, sound, starting a park, the game loop,
   the camera, touch and mouse input, and saving and loading.

   Loaded by index.html in this order: data, core, draw, park, expeditions,
   homestead, ui. All of them share their names with each other, so any
   file's functions can call any other's once the page has loaded.
   ========================================================================= */

/* =========================================================================
   GAME CONFIGURATION & STATE
   ========================================================================= */
/* The game's lists and numbers (creatures, tools, prices, crops, places to
   explore) now live in js/data.js, which loads before this script. */

/* ----- Trough helpers ----- */
// What a creature eats: 'meat' or 'fruit'
function dietOf(creature) {
    const def = CREATURES.find(c => c.name === creature.name);
    return (def && def.diet) || 'fruit';
}
// What's in a trough (old saves only had fruit)
function troughKind(tile) {
    return tile.foodKind === 'meat' ? 'meat' : 'fruit';
}
// Is there food this creature can eat on this square?
function hasFoodFor(tile, kind) {
    return tile.type === 'food' && tile.foodLevel > 0 && troughKind(tile) === kind;
}
/* What it costs to fill a trough back to 100%. Topping up a half-full trough
   costs half price. Switching to the other food throws the old food out, so full price. */
function refillPrice(tile, kind) {
    const full = TOOLS[FOODS[kind].tool].cost;
    if (troughKind(tile) !== kind) return full;
    return Math.max(5, Math.ceil(full * (100 - tile.foodLevel) / 100));
}
// Fill a trough with food (who = 'player' or 'robot'). Returns false if you can't afford it.
function fillTrough(x, y, kind, who) {
    const filled = fillTroughFood(x, y, kind, who);
    if (filled) mucking(x, y);
    return filled;
}
// Pen chores make compost for the farm: 1 for every COMPOST.refillsPer trough refills
function mucking(x, y) {
    const f = state.farm;
    if (!f) return;
    f.muck = (f.muck || 0) + 1;
    if (f.muck >= COMPOST.refillsPer) {
        f.muck = 0;
        f.compost = (f.compost || 0) + 1;
        spawnFloatingText(x, y - 0.5, '🟫 +1 compost', '#92400e');
    }
}
function fillTroughFood(x, y, kind, who) {
    const tile = state.grid[y][x];
    // Homegrown food from the pantry first: free!
    let crop = kind === 'meat' ? 'melon' : 'berry';
    // Frostroot fills a fruit trough once the Moonberries run out
    if (kind === 'fruit' && state.farm && !(state.farm.pantry.berry > 0) && state.farm.pantry.frostroot > 0) crop = 'frostroot';
    // ...and Dewdrop Peas after that (v2.27.2)
    if (kind === 'fruit' && state.farm && !(state.farm.pantry[crop] > 0) && state.farm.pantry.dewpea > 0) crop = 'dewpea';
    // Cooked food works too: Savory Bites fill a meat trough once the Meatmelons run out
    if (kind === 'meat' && state.farm && !(state.farm.pantry.melon > 0) && state.farm.pantry.savoryBites > 0) crop = 'savoryBites';
    if (state.farm && state.farm.pantry[crop] > 0) {
        state.farm.pantry[crop]--;
        tile.foodLevel = 100;
        tile.foodKind = kind;
        renderTile(x, y);
        popTile(x, y);
        spawnFloatingText(x, y, `🧺 ${CROPS[crop].icon} Homegrown`, '#16a34a');
        noteLink('farmPark');
        return true;
    }
    const price = refillPrice(tile, kind);
    if (state.money < price) return false;
    state.money -= price;
    tile.foodLevel = 100;
    tile.foodKind = kind;
    renderTile(x, y);
    popTile(x, y);
    const icon = FOODS[kind].icon;
    spawnFloatingText(x, y, who === 'robot' ? `🤖${icon} Refilled` : `${icon} -$${price}`, '#d97706');
    return true;
}

/* ----- Drawing helpers -----
   art('gnome') gives back a little <svg> that "stamps" the gnome drawing.
   uiIcon('play') does the same for the white HUD button icons. */
function art(key, extra = '') {
    return `<svg class="art ${extra}"><use href="#art-${key}"/></svg>`;
}
function uiIcon(key) {
    return `<svg class="ui"><use href="#ui-${key}"/></svg>`;
}
function randomGuestLook() {
    const pick = list => list[Math.floor(Math.random() * list.length)];
    return { kind: pick(GUEST_LOOKS.kinds), skin: pick(GUEST_LOOKS.skin), hair: pick(GUEST_LOOKS.hair),
             shirt: pick(GUEST_LOOKS.shirt), hat: pick(GUEST_LOOKS.hat) };
}

// Core Game State
let state = {
    money: 1500,       // a new park: enough for a pen, a path and a few expeditions
    day: 1,
    dayTimer: 0,
    dayDuration: 15 * 60, // seconds per in-game day (15 real minutes)
    selectedTool: 'fence',
    inputMode: 'work',  // 'work' = taps walk the Keeper (every park opens like this),
                        // 'build' = one finger builds, 'move' = one finger slides the map,
                        // 'remodel' = like build, but allowed to replace what's already there
    gameSpeed: 1,      // 0 = paused, 1 = normal, 2 = fast
    soundEnabled: true,
    grid: [],          // 2D array of { type: 'grass'|'fence'|'path'|'food'|'entrance', foodLevel: number }
    creatures: [],
    guests: [],
    workers: [],
    enclosedSpeciesEver: new Set(),
    workerUnlocked: false,
    totalEarned: 0,    // every dollar ever earned (tickets, tips...), spending doesn't lower it
    recentIncomeLog: [],
    rating: 1.0,
    recentMoods: [],   // moods of the last guests who went home (feeds the park rating)
    unlockedCreatures: new Set(),   // creatures you're allowed to buy (catch one in the wild first)
    caughtSpecies: new Set(),       // species you've befriended on an expedition
    catchCount: {},                 // how many of each species you've caught: { Jackalope: 2 }
    farm: null,                     // the Keeper's Cottage farm (see KEEPER'S COTTAGE); made by newFarm()
    carrier: [],                    // caught creatures waiting to be let out: { species, nickname, golden }
    nestEggs: [],                   // rare captive-bred eggs lying in pens: { id, species, sex, x, y }
    explorer: { xp: 0, trips: 0, lantern: false, tripCost: 0 },
    parkOpen: false,                // guests only come once they can see a creature
    totalGuests: 0,    // every guest who ever bought a ticket
    areas: { greenhollow: 'cleared', homestead: 'cleared', lane: 'cleared' },   // park areas you own (see js/areas.js)
    biomes: {},                     // 🎨 areas whose ground you changed: { areaKey: 'snow' }
    stardust: 0,                    // ✨ found while clearing land
    events: { criticDay: null, reviews: [], buzzUntil: 0 },   // 📰 park events (see js/events.js)
    finds: { bones: 0, skeleton: false, starbloom: false, orb: 0, title: 0 },   // ✨ hidden finds (see js/finds.js)
    story: { at: 0, done: {}, sent: [], unread: true },   // 📜 Fern's lessons (see js/story.js)
    requests: null,    // 📌 Fern's request board (made by board() in js/requests.js)
    tour: { active: true, done: [], exploreDone: false, tripBase: 0 },  // Fern's guided tour (see FERN'S GUIDED TOUR)
    unlockLog: {},     // the in-game day each thing unlocked: { 'creature:Fairy': 6 } (see UNLOCK LOG)
    journal: { seen: {}, friends: {}, loop: {}, study: {}, clues: {} },  // the field journal (see js/journal.js)
    baitBag: { carrot: 0, honey: 0 }                // lures the Keeper carries (see BAIT BAG in js/homestead.js)
};

let nextEntityId = 1;
let visitOpen = false;   // 🌍 true while you're looking around a friend's park (js/online.js): your own park pauses
let tileElements = [];
let habitatTiles = new Set();   // "x,y" keys of squares inside a closed pen
let audioCtx = null;

const $ = (id) => document.getElementById(id);

/* =========================================================================
   WEB AUDIO SYNTHESIZER (Retro Gentle Chimes - No external assets)
   ========================================================================= */
function playSound(type) {
    if (!state.soundEnabled) return;
    try {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') audioCtx.resume();

        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        const now = audioCtx.currentTime;

        if (type === 'build') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(320, now);
            osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
            osc.start(now);
            osc.stop(now + 0.09);
        } else if (type === 'creature') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.setValueAtTime(554.37, now + 0.07);
            osc.frequency.setValueAtTime(659.25, now + 0.14);
            gain.gain.setValueAtTime(0.09, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
            osc.start(now);
            osc.stop(now + 0.25);
        } else if (type === 'coin') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(987.77, now);
            osc.frequency.setValueAtTime(1318.51, now + 0.06);
            gain.gain.setValueAtTime(0.06, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
            osc.start(now);
            osc.stop(now + 0.2);
        } else if (type === 'clear') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(220, now);
            osc.frequency.exponentialRampToValueAtTime(110, now + 0.1);
            gain.gain.setValueAtTime(0.06, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
            osc.start(now);
            osc.stop(now + 0.11);
        } else if (type === 'error') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(150, now);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
            osc.start(now);
            osc.stop(now + 0.12);
        } else if (type === 'alarm') {
            osc.type = 'square';
            osc.frequency.setValueAtTime(660, now);
            osc.frequency.setValueAtTime(440, now + 0.18);
            osc.frequency.setValueAtTime(660, now + 0.36);
            osc.frequency.setValueAtTime(440, now + 0.54);
            gain.gain.setValueAtTime(0.06, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
            osc.start(now);
            osc.stop(now + 0.75);
        } else if (type === 'unlock') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(523.25, now);
            osc.frequency.setValueAtTime(659.25, now + 0.09);
            osc.frequency.setValueAtTime(783.99, now + 0.18);
            osc.frequency.setValueAtTime(1046.50, now + 0.27);
            gain.gain.setValueAtTime(0.11, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
            osc.start(now);
            osc.stop(now + 0.45);
        }
    } catch (e) {
        // Ignore audio errors (browsers block sound until the first tap)
    }
}

/* A random name from the list that none of your creatures (or the carrier) already has.
   If every name is taken, adds a number: "Clover 2". */
function freshName(list) {
    const used = new Set([...state.creatures, ...(state.carrier || [])].map(c => c.nickname).filter(Boolean));
    const free = list.filter(n => !used.has(n));
    if (free.length) return free[rnd(free.length)];
    const base = list[rnd(list.length)];
    let k = 2;
    while (used.has(`${base} ${k}`)) k++;
    return `${base} ${k}`;
}

function earnMoney(amount) {
    if (amount <= 0) return;
    state.money += amount;
    state.totalEarned += amount;
    state.recentIncomeLog.push({ time: Date.now(), amount });
    if (!state.workerUnlocked) checkWorkerUnlock();     // did that push us past the robot goal?
}

/* =========================================================================
   INITIALIZATION & STARTER PARK LAYOUT
   ========================================================================= */
function init() {
    buildGrid(FULL_MAP);
    buildToolbar();

    // Try to load a saved park. If there isn't one, set up a fresh starter park.
    const loaded = loadGame();
    refreshFindTools();          // the Thunderjaw button unlocks once all 6 bones are home
    updateGiftTags();            // 🎁 free decorations saved from the request board
    updateStoryButton();         // 📜 Fern's lessons (hidden during the tour)
    if (!loaded) {
        // Starter gate & a short path so the player sees how guests enter
        // (the gate is on the left edge of the map, and the path runs in to the starting meadow)
        state.grid[ENTRANCE_POS.y][ENTRANCE_POS.x].type = 'entrance';
        for (let x = ENTRANCE_POS.x + 1; x <= OLD_ENTRANCE_POS.x + 2; x++) state.grid[ENTRANCE_POS.y][x].type = 'path';
    }
    ensureTent();       // every park has a Wildlands Trailhead (older saves get one too)
    ensureCottage();    // ...and a Keeper's Cottage
    if (!state.farm) state.farm = newFarm();
    ensureYard(state.farm);
    renderFarm();       // 🏡 draw the farmyard on the park map
    createKeeper();     // ... and a Keeper (that's you!)

    renderGrid();
    recheckAllEnclosures();
    rehomeAfterPenRule();   // v2.24.0: only fences make pens now
    /* The robot unlock is normally checked the moment you fence in a NEW species.
       Parks saved back when the rule needed 5 species (Dragon included) already
       had all 4 starters fenced, so that moment never comes again.
       Checking once at startup unlocks robots for them. */
    checkWorkerUnlock();
    setupInput();
    setupAutosave();
    initialView();
    updateUnlockTrackerUI();
    updateRobotUI();
    updateCreatureButtons();
    updateGoalPill();
    updateCatchPill();
    applySpeedUI();
    setTool('fence');
    setInputMode('work', true);     // nothing gets built until you pick a tool
    addCardCloseButtons();      // the ✕ on every pop-up card (js/menus.js)
    updateUI();
    if (loaded) {
        logMessage(`👋 Welcome back, Keeper! Your park is just how you left it (Day ${state.day}).`);
        if (entranceJustMoved) setTimeout(() => logMessage('⛩️ Your Park Entrance moved to the edge of the park, with a path in to where it used to be. Tap 📦 Relocate to rearrange your park for free.'), 1800);
    } else if (!(state.tour && state.tour.active)) {      // Fern does the welcoming when she's here
        logMessage("Welcome! Build a pen with a gate, then tap the 🧭 Wildlands Trailhead by the entrance to find your first creature.");
    }

    // Show the version everywhere it appears
    document.querySelectorAll('.game-version').forEach(el => el.textContent = GAME_VERSION);
    try { if (sessionStorage.getItem('mm-dev-ok') === '1') document.body.classList.add('dev-on'); } catch (e) {}

    /* Open on the main menu. The one exception: right after "New Park"
       reloaded the page, go straight into the fresh park. */
    hasSave = loaded;
    let skipMenu = false;
    try { skipMenu = sessionStorage.getItem('mm-skip-menu') === '1'; sessionStorage.removeItem('mm-skip-menu'); } catch (e) {}
    if (skipMenu) showHelpFirstTime();
    else openMainMenu(true);

    startFern();        // Fern's guided tour (hidden while the main menu is open)

    // Start the game loop. The browser calls gameFrame about 60 times a second.
    requestAnimationFrame(gameFrame);
}

/* Makes (or re-makes) the map at a given size. Squares that already exist
   keep everything on them; new squares start as empty ground. */
function buildGrid(size) {
    GRID_SIZE = { ...size };
    const world = $('world');
    world.style.setProperty('--cols', size.w);     // tells the CSS how many columns/rows to draw
    world.style.setProperty('--rows', size.h);

    const oldGrid = state.grid;
    const gridDiv = $('grid');
    gridDiv.innerHTML = '';
    tileElements = [];
    state.grid = [];

    for (let y = 0; y < size.h; y++) {
        state.grid[y] = [];
        tileElements[y] = [];
        for (let x = 0; x < size.w; x++) {
            const old = oldGrid[y] && oldGrid[y][x];
            // New squares are open grass in land you own, and brush everywhere else
            state.grid[y][x] = old || { type: isLaneSquare(x, y) ? 'lane' : areaOwnedAt(x, y) && !isHomeSquare(x, y) ? 'grass' : 'brush', foodLevel: 0, dirt: 0, terrain: terrainFor(x, y) };
            const tile = document.createElement('div');
            tile.className = 'tile';
            gridDiv.appendChild(tile);
            tileElements[y][x] = tile;
        }
    }
}

/* What kind of ground a square has: each park area has its own
   (meadow, sand, forest, snow, embers or shore). See AREAS in js/data.js. */
function terrainFor(x, y) {
    return areaTerrain(areaOf(x, y));
}

/* Builds every button in the bottom dock from the TOOLS and CREATURES lists,
   plus the side icons (TOOL_GROUPS in js/data.js) that pick which group shows.
   Adding a creature to CREATURES automatically gives it a button.

   How the grouped menu works: ALL the tool buttons are made once, and each
   one remembers its group in data-group. Opening a group just hides the
   buttons from the other groups (see showToolGroup below). */
let openToolGroup = 'pens';      // which group the bottom bar shows right now
let toolsTucked = false;         // true = the bottom bar is tucked away for more map

function toolGroupOf(tool) {
    if (CREATURES.some(c => c.name === tool)) return 'creatures';
    const g = TOOL_GROUPS.find(g => Array.isArray(g.tools) && g.tools.includes(tool));
    return g ? g.id : null;      // Clear has no group
}

function buildToolbar() {
    const bar = $('toolbar');
    bar.innerHTML = '';

    const addButton = ({ id, icon, name, price, cost, group, extra = '' }) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = `tool-${id}`;
        btn.className = `tool ${extra}`;
        btn.dataset.cost = cost;
        btn.dataset.group = group;
        btn.innerHTML = `
            <span class="ico">${icon}</span>
            <span class="name">${name}</span>
            <span class="price">${price}</span>`;
        btn.addEventListener('click', () => setTool(id));
        bar.appendChild(btn);
        return btn;
    };

    TOOL_GROUPS.forEach(g => {
        // A little name tag at the start of each group, so you know where you are
        bar.insertAdjacentHTML('beforeend', `<div class="tool-group-label" data-group="${g.id}"><span>${g.name}</span></div>`);
        if (g.tools === 'creatures') {
            CREATURES.forEach(c => {
                const btn = addButton({ id: c.name, icon: art(c.art), name: c.name, price: `$${c.cost.toLocaleString()}`, cost: c.cost, group: g.id });
                btn.insertAdjacentHTML('beforeend', `<span class="lock-tag">${art('lock')}</span>`);
            });
            return;
        }
        g.tools.forEach(id => {
            const t = TOOLS[id];
            if (id === 'worker') {
                const robot = addButton({ id, icon: art('robot'), name: 'Robot', price: '$10k', cost: t.cost, group: g.id, extra: 'magic locked' });
                robot.insertAdjacentHTML('beforeend', `<span class="lock" id="worker-lock">${art('lock')}</span><span class="badge" id="worker-count">0</span>`);
                return;
            }
            const btn = addButton({ id, icon: art(t.art), name: t.name, price: t.cost ? `$${t.cost.toLocaleString()}` : '🎁 Gift', cost: t.cost, group: g.id });
            if (id === 'thunderjaw' || id === 'fernstatue') btn.insertAdjacentHTML('beforeend', `<span class="lock-tag">${art('lock')}</span>`);
        });
    });
    refreshFindTools();

    // The side icons: one per group, then Clear at the bottom
    const rail = $('tool-rail');
    rail.innerHTML = TOOL_GROUPS.map(g => `
        <button type="button" class="rail-btn" id="group-${g.id}" data-group="${g.id}" title="${g.name}" aria-label="${g.name}">
            ${art(g.art)}<span class="new-dot"></span>
        </button>`).join('') + `
        <button type="button" class="rail-btn rail-relocate" id="tool-relocate" title="Relocate: pick something up and put it somewhere else (free)" aria-label="Relocate">${art('relocate')}</button>
        <button type="button" class="rail-btn rail-clear" id="tool-clear" title="Clear: remove things (50% refund)" aria-label="Clear">${art('clear')}</button>`;
    rail.querySelectorAll('[data-group]').forEach(btn => btn.addEventListener('click', () => tapToolGroup(btn.dataset.group)));
    $('tool-clear').addEventListener('click', () => setTool('clear'));
    $('tool-relocate').addEventListener('click', () => setTool('relocate'));
    showToolGroup(openToolGroup);
}

/* Tapping a side icon: open that group, or tuck the bar away if it's already open */
function tapToolGroup(id) {
    if (id === openToolGroup && !toolsTucked) {
        toolsTucked = true;
        updateToolRail();
        return;
    }
    showToolGroup(id);
    const bar = $('toolbar');
    const active = bar.querySelector('.tool.active:not([hidden])');
    if (active) scrollToolbarTo(active, true); else bar.scrollLeft = 0;
}

function showToolGroup(id) {
    openToolGroup = id;
    toolsTucked = false;
    $('toolbar').querySelectorAll('[data-group]').forEach(el => el.hidden = el.dataset.group !== id);
    $(`group-${id}`)?.classList.remove('has-new');      // you've seen what's new in here
    updateToolRail();
}

function updateToolRail() {
    $('dock').classList.toggle('tucked', toolsTucked);
    document.querySelectorAll('#tool-rail [data-group]').forEach(btn => {
        btn.classList.toggle('open', btn.dataset.group === openToolGroup && !toolsTucked);
        btn.classList.toggle('holds-tool', btn.dataset.group === toolGroupOf(state.selectedTool));
    });
    $('tool-clear')?.classList.toggle('active', state.selectedTool === 'clear');
    $('tool-relocate')?.classList.toggle('active', state.selectedTool === 'relocate');
}

// Put a little dot on a side icon when something new appears in that group
function markToolGroupNew(id) {
    if (id === openToolGroup && !toolsTucked) return;
    $(`group-${id}`)?.classList.add('has-new');
}

/* =========================================================================
   GAME LOOP
   The browser calls gameFrame() right before it draws each frame
   (usually 60 times a second). Each frame we:
     1. work out how much time passed,
     2. run a "simulation step" once per game second (creatures pick their
        next square, guests walk, money comes in),
     3. draw everyone partway between their old and new square.
   Step 3 is called "interpolation" and is what makes movement smooth:
   the rules still think in whole squares, but the eye sees a glide.
   ========================================================================= */
const STEP_SECONDS = 1;          // how often creatures/guests decide their next move
let lastFrameTime = null;
let stepClock = 0;               // time since the last simulation step

function gameFrame(now) {
    if (lastFrameTime === null) lastFrameTime = now;
    // Seconds since the last frame. Capped, so coming back to a hidden tab
    // doesn't make the whole park teleport.
    const realDt = Math.min(0.25, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (!menuOpen) state.playSeconds = (state.playSeconds || 0) + realDt;   // ⏱️ real play time, for the pacing report
    const gameDt = (menuOpen || expeditionOpen || thanksShowing || visitOpen) ? 0 : realDt * state.gameSpeed;   // the farm screen does NOT pause: crops keep growing   // 0 when paused or in the menu, double at 2x
    state.dayTimer += gameDt;
    stepClock += gameDt;

    while (stepClock >= STEP_SECONDS) {
        stepClock -= STEP_SECONDS;
        simulationStep();
    }
    if (state.dayTimer >= state.dayDuration) {
        advanceDay();
    }

    // The Keeper walks in real time (even while the park is paused), just not in menus
    updateKeeper((menuOpen || expeditionOpen || thanksShowing || visitOpen) ? 0 : realDt * (state.gameSpeed >= 2 ? 1.5 : 1));
    if (!visitOpen) {                     // while you're visiting, your own park is hidden: don't spend the phone's effort drawing it
        renderEntities(stepClock / STEP_SECONDS);
        renderKeeper();
    }
    updateKeeperFollow((menuOpen || expeditionOpen || thanksShowing || visitOpen) ? 0 : realDt);   // 🎥 camera gently follows the Keeper
    updateDayVisuals();
    requestAnimationFrame(gameFrame);
}

function simulationStep() {
    // Remember where everyone starts this step, so we can glide them from here
    [...state.creatures, ...state.guests, ...state.workers].forEach(e => {
        e.fromX = e.x;
        e.fromY = e.y;
    });
    updateCreatures();
    tickIncubators();
    tickFarm();
    updateWorkers();
    updateGuests();
    markMoving();
    maybeSpawnGuest();
    tickEvents();
    tickStudy();
    tickBond();
    tickMastery();
    checkFarmMastery();
    updateRobotStatuses();
    checkCreatureUnlocks();
    tickStory();
    tickRequests();        // 📌 new requests each morning (js/requests.js)
    checkLandGoal();
    calculateParkRating();
    updateUI();
}

/* Adds the "moving" class to anyone who changed square this step,
   which switches their animation from breathing to hopping/walking. */
function markMoving() {
    const mark = (list, prefix) => list.forEach(e => {
        const el = document.getElementById(`${prefix}-${e.id}`);
        if (el) el.classList.toggle('moving', e.x !== e.fromX || e.y !== e.fromY);
    });
    mark(state.creatures, 'creature');
    mark(state.workers, 'worker');
    mark(state.guests, 'guest');
}

/* Smoothstep: starts slow, speeds up, slows down. Feels like an animal
   taking a step. Guests use straight-line (linear) motion instead,
   so they stroll at a steady pace. */
function easeInOut(t) { return t * t * (3 - 2 * t); }

function renderEntities(t) {
    const draw = (list, prefix, ease) => list.forEach(e => {
        const el = document.getElementById(`${prefix}-${e.id}`);
        if (!el) return;
        const k = ease(t);
        let fx = e.fromX ?? e.x, fy = e.fromY ?? e.y;
        let tx = e.x, ty = e.y, kk = k;
        if (e.midX !== undefined) {
            // Fast robots take two steps a second: first half to the middle square, second half on
            if (k < 0.5) { tx = e.midX; ty = e.midY; kk = k * 2; }
            else { fx = e.midX; fy = e.midY; kk = (k - 0.5) * 2; }
        }
        const x = fx + (tx - fx) * kk;
        const y = fy + (ty - fy) * kk;
        el.style.transform = `translate(${(x * TILE).toFixed(1)}px, ${(y * TILE).toFixed(1)}px)`;
        el.style.zIndex = 10 + Math.round(y);   // lower on the map = drawn in front
        if (el.dataset.rig) {                     // animated sprite: which way, and walking or standing?
            const going = tx !== fx || ty !== fy;
            rigTick(el, going ? tx - fx : 0, going ? ty - fy : 0, prefix === 'guest'
                ? { special: !!(e.moodNote && e.noteHappy), idleSpecials: true }
                : { run: !!e.escaped, still: e.sedatedFor > 0, idleSpecials: true });
        }
    });
    draw(state.creatures, 'creature', easeInOut);
    draw(state.workers, 'worker', easeInOut);
    draw(state.guests, 'guest', t => t);
}

function advanceDay() {
    state.dayTimer = 0;
    state.day++;

    const totalUpkeep = state.creatures.reduce((sum, c) => sum + upkeepOf(c), 0) + (state.farm && state.farm.pip ? FARM.pipWage : 0);
    if (totalUpkeep > 0) {
        const short = totalUpkeep > state.money;
        state.money = Math.max(0, state.money - totalUpkeep);
        spawnFloatingText(ENTRANCE_POS.x + 1, ENTRANCE_POS.y, `-$${totalUpkeep.toLocaleString()} Upkeep`, '#f43f5e');
        if (short) logMessage(`⚠️ Upkeep ($${totalUpkeep.toLocaleString()}) was more than you had! Grow Moonberries on the farm for free food, or sell a creature you have twice.`);
        safetyNet();
    }

    playSound('coin');
    logMessage(`🌅 Day ${state.day} began! Daily creature upkeep: $${totalUpkeep.toLocaleString()}.`);
    checkSeasonChange();
    weatherNewDay();       // roll today's weather (js/weather.js)
    festivalNewDay();      // the last day of a season is a festival (js/seasons.js)
    farmNewDay();          // a few weeds sprout on the farmyard
    eventsNewDay();        // a heads-up when the critic is coming
    tickRequests();        // 📌 Fern pins up three new requests
    tryBreeding();
    updateUI();
    saveGame(false);
}

/* Fern's helping hand: if dawn upkeep left you nearly broke, she sends a little
   money so you can still buy food (at most once every SAFETY_NET.everyDays days). */
function safetyNet() {
    if (state.money >= SAFETY_NET.grantBelow || !state.creatures.length) return;
    if (state.lastGrantDay && state.day - state.lastGrantDay < SAFETY_NET.everyDays) return;
    state.lastGrantDay = state.day;
    state.money += SAFETY_NET.grant;
    logMessage(`💌 Fern sent $${SAFETY_NET.grant} so your creatures can eat today. Tip: Moonberries from the farm fill fruit troughs for free!`);
    spawnFloatingText(ENTRANCE_POS.x + 1, ENTRANCE_POS.y - 1, `💌 +$${SAFETY_NET.grant} from Fern`, '#16a34a');
}

let lastNightLook = null;
/* Fills the day ring and tints the park orange at dusk, blue at night. */
function updateDayVisuals() {
    const p = Math.min(1, state.dayTimer / state.dayDuration);
    $('day-ring').style.setProperty('--p', (p * 100).toFixed(1));

    // In-game clock: the day runs from 6:00 AM to midnight, shown in 15-minute steps
    const minutes = Math.floor((6 * 60 + p * 18 * 60) / 15) * 15;
    const hour24 = Math.floor(minutes / 60) % 24;
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    const clockText = `${hour12}:${String(minutes % 60).padStart(2, '0')} ${hour24 < 12 ? 'AM' : 'PM'}`;
    const clockEl = $('clock');
    if (clockEl.textContent !== clockText) clockEl.textContent = clockText;

    let color = 'rgba(0,0,0,0)';
    if (p > 0.6 && p <= 0.8) {
        const k = (p - 0.6) / 0.2;                            // 0 → 1 during dusk
        color = `rgba(255, 130, 50, ${(0.18 * k).toFixed(3)})`;
    } else if (p > 0.8) {
        const k = (p - 0.8) / 0.2;                            // 0 → 1 during night
        color = `rgba(${Math.round(255 - 225 * k)}, ${Math.round(130 - 90 * k)}, ${Math.round(50 + 70 * k)}, ${(0.18 + 0.24 * k).toFixed(3)})`;
    }
    $('sky').style.backgroundColor = color;
    // Lanterns switch on from early evening ("night" class only changes twice a day)
    const night = p > 0.72;
    if (night !== lastNightLook) { lastNightLook = night; $('world').classList.toggle('night', night); }
}

/* =========================================================================
   CAMERA: MOVING & ZOOMING THE MAP
   We never scroll the page. Instead we keep three numbers - how far the
   map is shifted (tx, ty) and how big it is (scale) - and apply them as
   one CSS transform. This is how most 2D game cameras work.
   ========================================================================= */
const view = { scale: 1, tx: 0, ty: 0, minScale: 0.4, maxScale: 2.5 };
// Map size in pixels (functions, because the map can grow)
const worldW = () => GRID_SIZE.w * TILE;
const worldH = () => GRID_SIZE.h * TILE;

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function viewportRect() { return $('viewport').getBoundingClientRect(); }

// Keep at least part of the park on screen so you can't lose it
function clampView() {
    const r = viewportRect();
    const w = worldW() * view.scale, h = worldH() * view.scale;
    const pad = 24;
    view.tx = w <= r.width  ? clamp(view.tx, pad, r.width - w - pad > pad ? r.width - w - pad : pad) : clamp(view.tx, r.width - w - pad, pad);
    view.ty = h <= r.height ? clamp(view.ty, pad, r.height - h - pad > pad ? r.height - h - pad : pad) : clamp(view.ty, r.height - h - pad, pad);
}

function applyView() {
    clampView();
    $('world').style.transform = `translate(${view.tx}px, ${view.ty}px) scale(${view.scale})`;
    if (typeof updateHomeBar === 'function') updateHomeBar();     // 🏡 the farm bar shows while the farmyard is on screen
}

function fitScale() {
    const r = viewportRect();
    return Math.min((r.width - 48) / worldW(), (r.height - 48) / worldH());
}

// Zoom so the whole park fits, centred
function fitView() {
    stopGlide();
    const r = viewportRect();
    view.scale = clamp(fitScale(), view.minScale, view.maxScale);
    view.tx = (r.width - worldW() * view.scale) / 2;
    view.ty = (r.height - worldH() * view.scale) / 2;
    applyView();
}

// First view: big enough to tap squares easily, starting near the gate
function initialView() {
    const r = viewportRect();
    const fit = fitScale();
    view.minScale = Math.min(0.5, fit);
    view.scale = clamp(Math.max(fit, 0.85), view.minScale, 1.4);
    const w = worldW() * view.scale;
    view.tx = w <= r.width ? (r.width - w) / 2 : 24;
    view.ty = r.height / 2 - (ENTRANCE_POS.y + 0.5) * TILE * view.scale;
    applyView();
}

// Zoom while keeping the point under (clientX, clientY) in the same spot
function zoomAt(clientX, clientY, newScale) {
    stopGlide();
    const r = viewportRect();
    const px = clientX - r.left, py = clientY - r.top;
    const worldX = (px - view.tx) / view.scale;
    const worldY = (py - view.ty) / view.scale;
    view.scale = clamp(newScale, view.minScale, view.maxScale);
    view.tx = px - worldX * view.scale;
    view.ty = py - worldY * view.scale;
    applyView();
}

function zoomBy(factor) {
    const r = viewportRect();
    zoomAt(r.left + r.width / 2, r.top + r.height / 2, view.scale * factor);
}

/* ----- Gliding the camera -----
   When the GAME moves the camera (Fern showing you something, 📍 Find on a
   robot) it used to jump there in one frame, which made the whole park
   seem to leap around. Now it glides there over about half a second.
   If you touch the map while it's gliding, the glide stops: you're in charge. */
let glide = null;
function glideView(tx, ty, ms = 550) {
    stopGlide();
    const from = { tx: view.tx, ty: view.ty };
    // Work out where clampView would stop us, so the glide ends exactly there (no bump at the end)
    view.tx = tx; view.ty = ty; clampView();
    const to = { tx: view.tx, ty: view.ty };
    view.tx = from.tx; view.ty = from.ty;
    if (Math.hypot(to.tx - from.tx, to.ty - from.ty) < 2) return;
    const start = performance.now();
    const step = (now) => {
        if (!glide) return;
        const k = easeInOut(Math.min(1, (now - start) / ms));
        view.tx = from.tx + (to.tx - from.tx) * k;
        view.ty = from.ty + (to.ty - from.ty) * k;
        applyView();
        glide = k < 1 ? requestAnimationFrame(step) : null;
    };
    glide = requestAnimationFrame(step);
}
function stopGlide() {
    if (glide) cancelAnimationFrame(glide);
    glide = null;
    keeperFollow = false;        // any other camera move (your finger, a zoom, Fern) takes over from following
}

/* ----- Following the Keeper -----
   When you send the Keeper somewhere, the camera calmly follows them.
   To keep it gentle on the eyes (no headaches!) it:
   - only moves once the Keeper walks out of a calm box in the middle of
     the screen, so short walks don't move the camera at all,
   - eases in and out (never snaps), and has a top speed,
   - stops the moment you touch, drag or zoom the map: you're in charge. */
let keeperFollow = false;
const FOLLOW = {
    box: 0.38,         // the calm box: the middle of the screen (38% in from each side, clear of the side buttons)
    ease: 5,           // how quickly the camera catches up (lower = lazier, but the Keeper drifts further out)
    maxSpeed: 600      // top speed in screen pixels per second
};
// You can turn following off in the main menu (saved on this device only)
let cameraFollowOn = true;
try { cameraFollowOn = localStorage.getItem('mm-camera-follow') !== 'off'; } catch (e) {}
function startKeeperFollow() { if (cameraFollowOn) keeperFollow = true; }
function toggleCameraFollow() {
    cameraFollowOn = !cameraFollowOn;
    if (!cameraFollowOn) keeperFollow = false;
    try { localStorage.setItem('mm-camera-follow', cameraFollowOn ? 'on' : 'off'); } catch (e) {}
    playSound('build');
    updateMenuFollow();
}
function updateMenuFollow() {
    renderSettings();          // js/menus.js
}

function updateKeeperFollow(dt) {
    if (!keeperFollow || !keeper || glide || dt <= 0) return;
    // Done walking (and not busy with a chore)? Then stop following.
    if (!keeper.route.length && !(keeper.working > 0)) { keeperFollow = false; return; }
    const r = viewportRect();
    // Where the Keeper is right now, in screen pixels (centre of their square)
    const next = keeper.route[0];
    const k = next ? keeper.t : 0;
    const wx = (keeper.x + ((next ? next.x : keeper.x) - keeper.x) * k + 0.5) * TILE;
    const wy = (keeper.y + ((next ? next.y : keeper.y) - keeper.y) * k + 0.5) * TILE;
    const sx = view.tx + wx * view.scale, sy = view.ty + wy * view.scale;
    // How far outside the calm box are they? (0 if inside)
    const outside = (v, size) => {
        const lo = size * FOLLOW.box, hi = size * (1 - FOLLOW.box);
        return v < lo ? v - lo : v > hi ? v - hi : 0;
    };
    const dx = outside(sx, r.width), dy = outside(sy, r.height);
    if (!dx && !dy) return;
    // Move part of the way there this frame, but never faster than the top speed
    const part = 1 - Math.exp(-FOLLOW.ease * dt);
    let mx = dx * part, my = dy * part;
    const len = Math.hypot(mx, my), cap = FOLLOW.maxSpeed * dt;
    if (len > cap) { mx *= cap / len; my *= cap / len; }
    view.tx -= mx; view.ty -= my;
    applyView();
}

/* Slide the tool bar (only the tool bar!) so a tool button is in view.
   The browser's own scrollIntoView() also scrolls the whole page when it
   thinks that helps, which can shove the game up or down on phones. */
function scrollToolbarTo(btn, center) {
    const bar = $('toolbar');
    if (!bar || !btn) return;
    const b = bar.getBoundingClientRect(), r = btn.getBoundingClientRect();
    let left = bar.scrollLeft;
    if (center) left += (r.left + r.width / 2) - (b.left + b.width / 2);
    else if (r.left < b.left) left += r.left - b.left - 12;
    else if (r.right > b.right) left += r.right - b.right + 12;
    else return;                 // already fully visible: don't move anything
    bar.scrollTo({ left, behavior: 'smooth' });
}

// Which map square is under this screen point? (null if off the map)
function screenToTile(clientX, clientY) {
    const r = viewportRect();
    const x = Math.floor((clientX - r.left - view.tx) / view.scale / TILE);
    const y = Math.floor((clientY - r.top - view.ty) / view.scale / TILE);
    if (x < 0 || y < 0 || x >= GRID_SIZE.w || y >= GRID_SIZE.h) return null;
    return { x, y };
}

/* =========================================================================
   TOUCH & MOUSE INPUT
   One set of "pointer" events covers mouse, finger and stylus.
   - 1 finger in Build mode  → build / paint
   - 1 finger in Move mode   → slide the map
   - 2 fingers               → slide + pinch zoom (any mode)
   - mouse wheel             → zoom; right-drag or Space+drag → slide
   ========================================================================= */
const pointers = new Map();   // every finger currently touching: id → {x, y}
let gesture = null;           // what the current touch is doing
let spaceHeld = false;
const TAP_DELAY_MS = 110;     // wait this long before building, in case a 2nd finger lands
const DRAG_THRESHOLD = 8;     // pixels a finger must move before it counts as a drag

function setupInput() {
    const vp = $('viewport');
    vp.addEventListener('pointerdown', onPointerDown);
    vp.addEventListener('pointermove', onPointerMove);
    vp.addEventListener('pointerup', onPointerUp);
    vp.addEventListener('pointercancel', onPointerCancel);
    vp.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !gesture) hideGhost(); });
    vp.addEventListener('contextmenu', (e) => e.preventDefault());
    vp.addEventListener('wheel', (e) => {
        e.preventDefault();
        zoomAt(e.clientX, e.clientY, view.scale * Math.exp(-e.deltaY * 0.0015));
    }, { passive: false });

    window.addEventListener('keydown', (e) => {
        if (e.code === 'Space') { spaceHeld = true; e.preventDefault(); }
    });
    window.addEventListener('keyup', (e) => { if (e.code === 'Space') spaceHeld = false; });
    window.addEventListener('resize', () => applyView());
    stopPageZoom();
}

/* ---------------------------------------------------------------------
   STOP THE BROWSER ZOOMING THE WHOLE PAGE
   Phones zoom the page when you tap twice quickly. CSS (touch-action)
   asks them not to, but iPhone Safari doesn't always listen, so we
   also step in with JavaScript. The map's own pinch zoom is separate:
   it is drawn by the game, so it keeps working.
   --------------------------------------------------------------------- */
function stopPageZoom() {
    let lastTouchEnd = 0;
    // Where each finger first touched down, so we can tell a tap from a swipe
    let touchStart = null;
    document.addEventListener('touchstart', (e) => {
        const t = e.touches[0];
        touchStart = (e.touches.length === 1 && t) ? { x: t.clientX, y: t.clientY } : null;
    }, { passive: true });
    document.addEventListener('touchend', (e) => {
        const now = Date.now();
        // A swipe (like scrolling the tool bar) is not a tap. Without this check,
        // two quick swipes counted as a "double tap" and pressed whatever button
        // was under your finger, which made the tool bar jump to that tool.
        const t0 = e.changedTouches[0];
        const swiped = !touchStart || !t0 || Math.hypot(t0.clientX - touchStart.x, t0.clientY - touchStart.y) > 10;
        const quickSecondTap = now - lastTouchEnd < 350;
        lastTouchEnd = swiped ? 0 : now;
        if (swiped || !quickSecondTap || e.touches.length > 0) return;   // not a double tap (or still pinching)
        if (e.target.closest('input, textarea, select')) return;  // let text boxes work normally
        e.preventDefault();             // "browser, don't zoom!"
        // preventDefault also swallows the button's click, so press it ourselves.
        // (The map listens to pointer events instead, so it doesn't need this.)
        if (!e.target.closest('#viewport') || e.target.closest('.map-ui')) {
            const t = e.changedTouches[0];
            e.target.dispatchEvent(new MouseEvent('click', {
                bubbles: true, cancelable: true, clientX: t.clientX, clientY: t.clientY,
            }));
        }
    }, { passive: false });
    // Mouse double-click and Safari's two-finger page zoom.
    document.addEventListener('dblclick', (e) => e.preventDefault());
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    document.addEventListener('gesturechange', (e) => e.preventDefault());
}

function onPointerDown(e) {
    if (e.target.closest('.map-ui')) return;       // let the floating buttons work normally
    // "Capture" makes this finger keep reporting to the map even if it slides
    // over creatures or off the edge. (Touch already does this on its own,
    // which is exactly why the old per-square listeners couldn't paint.)
    stopGlide();                                    // touching the map takes the camera back from any glide
    try { $('viewport').setPointerCapture(e.pointerId); } catch (err) {}
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 2) { startPinch(); return; }
    if (pointers.size > 2) return;

    const wantsPan = state.inputMode === 'move' || e.button === 1 || e.button === 2 || spaceHeld;
    if (state.inputMode === 'work' && !wantsPan) {
        // Work mode: a tap moves the Keeper, a drag slides the map
        gesture = { type: 'work', id: e.pointerId, sx: e.clientX, sy: e.clientY, stx: view.tx, sty: view.ty };
        return;
    }
    if (wantsPan) {
        gesture = { type: 'pan', id: e.pointerId, sx: e.clientX, sy: e.clientY, stx: view.tx, sty: view.ty };
        $('viewport').classList.add('dragging');
        hideGhost();
    } else {
        startPaint(e);
    }
}

function onPointerMove(e) {
    if (!pointers.has(e.pointerId)) {
        // Mouse just hovering: show where you'd build
        if (e.pointerType === 'mouse' && state.inputMode !== 'move' && state.inputMode !== 'work') showGhost(screenToTile(e.clientX, e.clientY));
        return;
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!gesture) return;

    if (gesture.type === 'work' && e.pointerId === gesture.id
        && Math.hypot(e.clientX - gesture.sx, e.clientY - gesture.sy) > DRAG_THRESHOLD) {
        gesture.type = 'pan';          // it's a drag after all: slide the map
        // Count the slide from HERE, so the map doesn't leap the first few pixels at once
        gesture.sx = e.clientX; gesture.sy = e.clientY;
        gesture.stx = view.tx; gesture.sty = view.ty;
        $('viewport').classList.add('dragging');
    }
    if (gesture.type === 'pinch') {
        updatePinch();
    } else if (gesture.type === 'pan' && e.pointerId === gesture.id) {
        view.tx = gesture.stx + (e.clientX - gesture.sx);
        view.ty = gesture.sty + (e.clientY - gesture.sy);
        applyView();
    } else if (gesture.type === 'paint' && e.pointerId === gesture.id) {
        continuePaint(e);
    }
}

function onPointerUp(e) {
    pointers.delete(e.pointerId);
    if (!gesture) return;

    if (gesture.type === 'paint' && e.pointerId === gesture.id) {
        if (!gesture.committed) commitPaintStart();   // it was a quick tap
        gesture = null;
        if (e.pointerType !== 'mouse') setTimeout(hideGhost, 250);
    } else if (gesture.type === 'pan' && e.pointerId === gesture.id) {
        gesture = null;
    } else if (gesture.type === 'work' && e.pointerId === gesture.id) {
        gesture = null;
        const t = screenToTile(e.clientX, e.clientY);
        if (t) keeperTapTile(t.x, t.y);
    } else if (gesture.type === 'pinch' || gesture.type === 'none') {
        // After a pinch, wait until ALL fingers lift before doing anything else
        gesture = pointers.size === 0 ? null : { type: 'none' };
    }
    if (!gesture) $('viewport').classList.remove('dragging');
}

// The browser can cancel a touch (e.g. a phone call or a system gesture).
// Reset cleanly so the game never gets stuck "still drawing".
function onPointerCancel(e) {
    pointers.delete(e.pointerId);
    if (gesture && gesture.type === 'paint' && gesture.timer) clearTimeout(gesture.timer);
    gesture = pointers.size === 0 ? null : { type: 'none' };
    $('viewport').classList.remove('dragging');
    hideGhost();
}

/* ----- Painting (building with one finger) ----- */
function startPaint(e) {
    const tile = screenToTile(e.clientX, e.clientY);
    gesture = {
        type: 'paint', id: e.pointerId,
        sx: e.clientX, sy: e.clientY,
        startTile: tile, lastTile: null,
        committed: false, timer: null
    };
    showGhost(tile);
    // Mouse clicks build straight away. Fingers wait a moment, because this
    // might be the first finger of a two-finger pinch.
    if (e.pointerType === 'mouse') commitPaintStart();
    else gesture.timer = setTimeout(commitPaintStart, TAP_DELAY_MS);
}

function commitPaintStart() {
    if (!gesture || gesture.type !== 'paint' || gesture.committed) return;
    gesture.committed = true;
    clearTimeout(gesture.timer);
    const t = gesture.startTile;
    if (t) {
        handleTileInteract(t.x, t.y, { dragging: false });
        gesture.lastTile = t;
    }
}

function continuePaint(e) {
    const tile = screenToTile(e.clientX, e.clientY);
    showGhost(tile);

    if (!gesture.committed) {
        const moved = Math.hypot(e.clientX - gesture.sx, e.clientY - gesture.sy);
        if (moved < DRAG_THRESHOLD) return;
        commitPaintStart();
    }
    if (!PAINT_TOOLS.includes(state.selectedTool) || !tile) return;

    const last = gesture.lastTile;
    if (!last) {
        handleTileInteract(tile.x, tile.y, { dragging: true });
    } else if (tile.x !== last.x || tile.y !== last.y) {
        // A fast swipe can skip squares, so fill in every square between
        // the last one and this one. Fences need no gaps!
        stepsBetween(last, tile).forEach(p => handleTileInteract(p.x, p.y, { dragging: true }));
    }
    gesture.lastTile = tile;
}

/* Squares from a to b (not including a), moving only up/down/left/right,
   so a diagonal swipe still makes a solid fence with no corner gaps. */
function stepsBetween(a, b) {
    const out = [];
    let x = a.x, y = a.y;
    const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
    const sx = Math.sign(b.x - a.x), sy = Math.sign(b.y - a.y);
    while (x !== b.x || y !== b.y) {
        const progressX = dx === 0 ? Infinity : (Math.abs(x - a.x) + 0.5) / dx;
        const progressY = dy === 0 ? Infinity : (Math.abs(y - a.y) + 0.5) / dy;
        if (progressX <= progressY) x += sx; else y += sy;
        out.push({ x, y });
    }
    return out;
}

/* ----- Pinch: two fingers slide and zoom together ----- */
function twoFingers() {
    const [a, b] = [...pointers.values()];
    return { a, b, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dist: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
}

function startPinch() {
    // If the first finger hasn't built yet, cancel that build
    if (gesture && gesture.type === 'paint' && !gesture.committed) clearTimeout(gesture.timer);
    const f = twoFingers();
    gesture = { type: 'pinch', startDist: f.dist, startMid: f.mid, startScale: view.scale, stx: view.tx, sty: view.ty };
    hideGhost();
}

function updatePinch() {
    if (pointers.size < 2) return;
    const g = gesture, f = twoFingers(), r = viewportRect();
    // The map point that was under the fingers at the start...
    const worldX = (g.startMid.x - r.left - g.stx) / g.startScale;
    const worldY = (g.startMid.y - r.top - g.sty) / g.startScale;
    // ...stays under the fingers as they move and spread.
    view.scale = clamp(g.startScale * f.dist / g.startDist, view.minScale, view.maxScale);
    view.tx = (f.mid.x - r.left) - worldX * view.scale;
    view.ty = (f.mid.y - r.top) - worldY * view.scale;
    applyView();
}

/* ----- Build preview outline ----- */
function showGhost(tile) {
    const g = $('ghost');
    if (!tile) { g.classList.remove('show'); return; }
    g.style.transform = `translate(${tile.x * TILE}px, ${tile.y * TILE}px)`;
    g.classList.add('show');
    // Red outline = you can't build here (too expensive, the gate, or protected outside Remodel)
    const type = state.grid[tile.y][tile.x].type;
    const tool = state.selectedTool;
    if (tool === 'relocate') {       // 📦 red where the thing can't be picked up (or can't go)
        g.classList.toggle('bad', relocating ? !!relocateProblem(tile.x, tile.y) && !(relocating.x === tile.x && relocating.y === tile.y)
                                             : !canRelocate(type));
        return;
    }
    const protectedSquare = TOOLS[tool] && tool !== 'clear' && tool !== 'worker' && type !== 'grass' && type !== tool
        && !(type === 'broken' && tool === 'fence') && !(tool === 'pengate' && (type === 'fence' || type === 'broken'))
        && !(type === 'food' && tool === 'meat')
        && state.inputMode !== 'remodel';
    g.classList.toggle('bad', costOfTool(tool) > state.money || type === 'entrance' || protectedSquare);
}

function hideGhost() { $('ghost').classList.remove('show'); }

// quiet = true: the game switched by itself, so don't pop up a message about it
function setInputMode(mode, quiet = false) {
    const was = state.inputMode;
    state.inputMode = mode;
    $('mode-build').classList.toggle('active', mode === 'build');
    $('mode-move').classList.toggle('active', mode === 'move');
    $('mode-remodel').classList.toggle('active', mode === 'remodel');
    $('mode-work').classList.toggle('active', mode === 'work');
    $('viewport').classList.toggle('mode-move', mode === 'move');
    $('viewport').classList.toggle('mode-work', mode === 'work');
    $('toolbar').classList.toggle('resting', mode === 'work');     // tools fade while you work (tap one to build again)
    $('ghost').classList.toggle('remodel', mode === 'remodel');
    if (mode === 'move' || mode === 'work') { hideGhost(); cancelRelocate(); }
    if (mode === 'work' && was !== 'work') {
        $('tool-hint').innerHTML = `${art('keeper')} Work <em>· tap to walk · pick a tool to build</em>`;
        if (!quiet) logMessage('🧹 Work: tap anywhere to walk your Keeper. Tap a trough, restroom or litter and the Keeper goes and does it.');
    } else if (was === 'work' && mode !== 'work') {
        setTool(state.selectedTool);      // put the tool hint back
    }
    if (mode === 'remodel' && was !== 'remodel') {
        logMessage('🔁 Remodel: you can now build over fences, paths and buildings (50% refund on what you replace).');
    } else if (mode === 'build' && was === 'remodel') {
        logMessage('🔨 Build: existing fences, paths and buildings are protected again.');
    }
}

/* =========================================================================
   SAVING & LOADING
   localStorage is a small storage box the browser keeps for each website.
   It only holds text, so we turn the park into text with JSON.stringify
   ("JSON" is a text format for lists and objects) and turn it back with
   JSON.parse. Saves stay on this device and this browser only.
   ========================================================================= */
let lastSaveTime = null;
let entranceJustMoved = false;   // true when this load moved an older park's gate out to the map edge (v2.39.0)
let resettingPark = false;     // true while starting a new park, so nothing re-saves the old one

function saveGame(manual = false) {
    if (resettingPark) return;
    // Only the things we need to rebuild the park. Guests aren't saved:
    // they're visitors, and new ones arrive when you come back.
    logUnlocks();      // note anything that unlocked since the last save
    updateJournal();   // and anything new for the field journal
    const data = {
        version: SAVE_VERSION,
        savedAt: Date.now(),
        money: state.money,
        day: state.day,
        dayTimer: state.dayTimer,
        gameSpeed: state.gameSpeed,
        soundEnabled: state.soundEnabled,
        workerUnlocked: state.workerUnlocked,
        totalEarned: Math.floor(state.totalEarned),
        enclosedSpeciesEver: [...state.enclosedSpeciesEver],   // a Set can't be saved directly, so make it a list
        recentMoods: state.recentMoods,
        unlockedCreatures: [...state.unlockedCreatures],
        totalGuests: state.totalGuests,
        areas: state.areas,
        biomes: state.biomes,
        stardust: state.stardust,
        events: state.events,
        finds: state.finds,
        story: state.story,
        requests: state.requests || undefined,
        parkOpen: state.parkOpen,
        keeper: keeperSaveData(),
        caughtSpecies: [...state.caughtSpecies],
        catchCount: state.catchCount,
        farm: state.farm,
        carrier: state.carrier,
        explorer: state.explorer,
        tour: state.tour,
        unlockLog: state.unlockLog,
        journal: state.journal,
        baitBag: state.baitBag,
        nextEntityId,
        grid: state.grid.map(row => row.map(t => ({ type: t.type, foodLevel: t.foodLevel || 0, foodKind: t.foodKind === 'meat' ? 'meat' : undefined, dirt: t.dirt || 0, litter: t.litter || undefined, terrain: t.terrain || 'meadow', incubating: t.incubating || undefined }))),
        creatures: [...state.creatures, ...(keeper && keeper.holding ? [keeper.holding] : [])].map(c => ({
            id: c.id, name: c.name, x: c.x, y: c.y, facing: c.facing, hunger: c.hunger, thirst: Math.round(c.thirst || 0),
            hatchIn: c.hatchIn || 0, stress: c.stress || 0, escaped: !!c.escaped, home: c.home || null, sedatedFor: c.sedatedFor || 0,
            wild: c.wild || undefined, nickname: c.nickname || undefined, golden: c.golden || undefined,
            sex: c.sex, bred: c.bred || undefined, trait: c.trait || undefined,
            bond: c.bond ? Math.round(c.bond * 10) / 10 : undefined
        })),
        starId: state.starId || undefined,
        mastery: state.mastery,
        luck: state.luck,
        weather: state.weather || undefined,
        playSeconds: Math.round(state.playSeconds || 0),
        lastGrantDay: state.lastGrantDay || undefined,
        penRule: state.penRule || undefined,
        nestEggs: state.nestEggs,
        workers: state.workers.map(w => ({ id: w.id, name: w.name, job: w.job, x: w.x, y: w.y, facing: w.facing, upgrades: w.upgrades || {} }))
    };
    try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
        lastSaveTime = data.savedAt;
        updateSaveNote();
        flashSaved();
        if (manual) {
            logMessage('💾 Park saved!');
            playSound('coin');
        }
    } catch (e) {
        // Private browsing or a full storage box can refuse to save
        if (manual) logMessage("⚠️ Couldn't save. Is private browsing on?");
    }
}

/* ----- Upgrading old saves -----
   Every save remembers its SAVE_VERSION. When the game loads an older one,
   it runs each upgrade step in order (1 -> 2, then 2 -> 3, ...) until the
   save matches today's shape. Each step only adds or reshapes fields, so
   nobody loses anything. To change a saved field's shape later:
     1. add 1 to SAVE_VERSION
     2. add a step here that turns the old shape into the new one */
const SAVE_UPGRADES = {
    // 1 -> 2: adds the unlock log. loadGame() fills it in for old parks.
    1: data => { data.unlockLog = null; },
    // 2 -> 3: the farm gets a beehive and honey in the pantry
    2: data => {
        if (data.farm) {
            data.farm.hive = data.farm.hive || false;
            data.farm.pantry = { honey: 0, ...(data.farm.pantry || {}) };
        }
    },
    // 3 -> 4: adds the field journal. loadGame() fills it in from what the park already has.
    3: data => { data.journal = null; },
    // 4 -> 5: adds the Keeper's bait bag, empty
    4: data => { data.baitBag = { carrot: 0, honey: 0 }; },
    // 5 -> 6: befriended and park-born creatures get a personality trait
    5: data => {
        (data.creatures || []).forEach(c => { if ((c.wild || c.bred) && !c.trait) c.trait = randomTrait(); });
        (data.carrier || []).forEach(c => { if (!c.trait) c.trait = randomTrait(); });
    },
    // 6 -> 7: park areas. A park that had the new land keeps every square it had,
    // now called Sandy Hollow, Mossglen Grove, Frostpeak and Cinder Flats.
    6: data => {
        data.areas = data.mapExpanded
            ? { greenhollow: 'cleared', sandy: 'cleared', grove: 'cleared', frostpeak: 'cleared', cinder: 'cleared' }
            : { greenhollow: 'cleared' };
    },
    // 7 -> 8: expansions. The map grew a ring of new land on every side, so
    // everything on the old map moves MAP_SHIFT squares right and down.
    7: data => shiftSaveMap(data, MAP_SHIFT.x, MAP_SHIFT.y)
};

/* Move everything in a saved park dx squares right and dy squares down.
   The map gets bigger to make room; the new squares are left empty (null),
   and loadGame() fills them in as fresh land. Everything that remembers a
   square on the park map moves with it: creatures (and the spot they call
   home), the Keeper, nest eggs and robots. The farm has its own map, so it stays. */
function shiftSaveMap(data, dx, dy) {
    if (!Array.isArray(data.grid)) return;
    const grid = [];
    for (let y = 0; y < FULL_MAP.h; y++) grid.push(new Array(FULL_MAP.w).fill(null));
    data.grid.forEach((row, y) => row.forEach((t, x) => {
        if (y + dy < FULL_MAP.h && x + dx < FULL_MAP.w) grid[y + dy][x + dx] = t;
    }));
    data.grid = grid;
    const move = p => { if (p && typeof p.x === 'number' && typeof p.y === 'number') { p.x += dx; p.y += dy; } };
    (data.creatures || []).forEach(c => { move(c); move(c.home); });
    move(data.keeper);
    (data.nestEggs || []).forEach(move);
    (data.workers || []).forEach(move);
}

function upgradeSave(data) {
    if (!data || typeof data !== 'object') return data;
    let v = data.version || 1;
    while (v < SAVE_VERSION) {
        if (SAVE_UPGRADES[v]) SAVE_UPGRADES[v](data);
        v++;
    }
    data.version = v;
    return data;
}

/* ----- UNLOCK LOG -----
   Writes down the in-game day each thing first unlocks. It changes nothing
   in play: it's for tuning the pace later ("the Fairy took 9 days, the
   Unicorn 31"). See it in the dev menu. */
function currentUnlocks() {
    const keys = [...state.unlockedCreatures].map(n => `creature:${n}`);
    if (state.workerUnlocked) keys.push('robots');
    Object.keys(state.areas).forEach(k => { if (!STARTING_AREAS.includes(k)) keys.push(`area:${k}`); });
    for (let r = 2; r <= explorerRank(); r++) keys.push(`explorerRank:${r}`);
    if (state.farm) for (let r = 2; r <= farmRank(); r++) keys.push(`farmRank:${r}`);          // ⏱️ more to measure (js/pacing.js)
    if (state.story) STORY.forEach((l, i) => { if (state.story.sent[i] !== undefined) keys.push(`lesson:${l.key}`); });
    if (state.mastery) Object.keys(state.mastery.prized || {}).forEach(id => keys.push(`mastery:${id}`));
    return keys;
}
// A lesson's letter already knows its day; mastery prizes too
function knownUnlockDay(k) {
    if (k.startsWith('lesson:')) { const i = STORY.findIndex(l => `lesson:${l.key}` === k); return i === -1 ? undefined : state.story.sent[i]; }
    if (k.startsWith('mastery:')) return state.mastery.prized[k.slice(8)];
    return undefined;
}

function logUnlocks(day = state.day) {
    if (!state.unlockLog) state.unlockLog = {};
    currentUnlocks().forEach(k => { if (!(k in state.unlockLog)) state.unlockLog[k] = knownUnlockDay(k) ?? day; });
}

// Returns true if a saved park was found and loaded
function loadGame() {
    let data;
    try {
        const text = localStorage.getItem(SAVE_KEY);
        if (!text) return false;
        data = JSON.parse(text);
    } catch (e) {
        return false;
    }
    data = upgradeSave(data);
    // Ignore broken saves (no map, or a map bigger than the game's)
    if (!data || !Array.isArray(data.grid) || !Array.isArray(data.grid[0])
        || data.grid.length > FULL_MAP.h || data.grid[0].length > FULL_MAP.w) {
        return false;
    }
    // Park areas first, so the fresh map knows which land is yours (older, smaller maps fit in its top-left)
    state.areas = { ...newAreas(), ...(data.areas || {}) };
    state.biomes = data.biomes && typeof data.biomes === 'object' ? data.biomes : {};   // new in v2.28.0
    state.stardust = data.stardust || 0;
    state.grid = [];
    buildGrid(FULL_MAP);
    state.totalGuests = data.totalGuests || 0;
    // Expeditions are new. Parks from before them are already open, and keep what they had.
    state.parkOpen = data.parkOpen ?? true;
    state.keeper = data.keeper || null;
    state.caughtSpecies = new Set(data.caughtSpecies || []);
    // Older saves didn't count catches: every species you'd caught counts as 1
    state.farm = data.farm ? { ...newFarm(), ...data.farm } : newFarm();
    if (data.farm && !data.farm.yard) state.farm.yard = null;     // an older farm: lay out a fresh farmyard around its beds
    ensureYard(state.farm);
    state.farm.pantry = { ...newFarm().pantry, ...state.farm.pantry };   // any crop added later starts at 0
    state.farm.xp = state.farm.xp || 0;                                    // farm rank arrived in v2.9.3
    state.farm.quality = state.farm.quality || { fine: {}, prize: {} };
    state.catchCount = data.catchCount || Object.fromEntries([...state.caughtSpecies].map(n => [n, 1]));
    state.carrier = Array.isArray(data.carrier) ? data.carrier : [];
    state.explorer = { xp: 0, trips: 0, lantern: false, tripCost: 0, ...(data.explorer || {}) };
    // Fern's tour is new too. Older parks skip it (it can be replayed from Help).
    const t = data.tour;
    state.tour = t && Array.isArray(t.done)
        ? { active: !!t.active, done: t.done, exploreDone: !!t.exploreDone, tripBase: t.tripBase || 0, replay: !!t.replay, finished: !!t.finished }
        : { active: false, done: [], exploreDone: false, tripBase: 0, finished: true };

    state.money = data.money ?? state.money;
    state.day = data.day ?? 1;
    state.dayTimer = data.dayTimer ?? 0;
    state.gameSpeed = data.gameSpeed === 2 ? 2 : 1;   // never come back to a paused park
    state.soundEnabled = data.soundEnabled ?? true;
    // Older saves had one job for all robots (data.robotJob); use it as each robot's starting job
    const oldSharedJob = data.robotJob === 'clean' ? 'clean' : 'feed';
    state.workerUnlocked = !!data.workerUnlocked;
    /* totalEarned is new. Older saves didn't count it, so the money you have
       right now is used as a fair starting guess. */
    state.totalEarned = data.totalEarned ?? Math.max(0, data.money || 0);
    state.enclosedSpeciesEver = new Set(data.enclosedSpeciesEver || []);
    state.recentMoods = data.recentMoods || [];
    lastSaveTime = data.savedAt || null;

    data.grid.forEach((row, y) => row.forEach((t, x) => {
        if (!t) return;      // a square that didn't exist in an older save keeps its fresh land
        // foodKind is new: troughs in older saves were all fruit
        state.grid[y][x] = { type: t.type, foodLevel: t.foodLevel || 0, foodKind: t.foodKind === 'meat' ? 'meat' : 'fruit', dirt: t.dirt || 0, litter: t.litter || 0, terrain: t.terrain || terrainFor(x, y), incubating: t.incubating || null };
    }));
    coverUnownedLand();
    fenceOffHomestead();      // the farmyard's park squares are never park land
    layFarmLane();            // ...and the Farm Lane is always there

    (data.creatures || []).forEach(saved => {
        const def = CREATURES.find(c => c.name === saved.name);
        if (!def) return;   // a creature that no longer exists in the game
        const creature = {
            id: saved.id, name: def.name, emoji: def.emoji, appeal: wildAppeal(def, saved), upkeep: def.upkeep,
            wild: !!saved.wild, nickname: saved.nickname || null, golden: !!saved.golden, bred: !!saved.bred,
            sex: saved.sex === 'F' || saved.sex === 'M' ? saved.sex : randomSex(),   // older saves: pick one now
            trait: TRAITS[saved.trait] ? saved.trait : null,
            x: saved.x, y: saved.y, facing: saved.facing || 'left', hunger: saved.hunger ?? 15, thirst: saved.thirst ?? 0,
            hatchIn: saved.hatchIn || 0, stress: saved.stress || 0, escaped: !!saved.escaped,
            home: saved.home || null, sedatedFor: saved.sedatedFor || 0,
            bond: Number(saved.bond) || 0,           // 💞 bond points (js/bond.js); older saves start at 0
            isEnclosed: false, enclosureTiles: []
        };
        state.creatures.push(creature);
        createCreatureDOM(creature);
    });

    state.nestEggs = (Array.isArray(data.nestEggs) ? data.nestEggs : []).filter(e => CREATURES.some(c => c.name === e.species));
    state.nestEggs.forEach(createNestEggDOM);

    (data.workers || []).forEach(saved => {
        const worker = {
            id: saved.id, x: saved.x, y: saved.y, facing: saved.facing || 'left', task: 'Patrolling', cooldown: 0,
            job: ROBOT_JOBS[saved.job] ? saved.job : oldSharedJob,
            name: saved.name || pickRobotName(),
            upgrades: saved.upgrades || {}      // older saves had no upgrades
        };
        state.workers.push(worker);
        createWorkerDOM(worker);
    });

    /* Robots now also need $30,000 earned in total. A park that unlocked them under
       the old rule but never bought one goes back to locked until it meets the new
       goal. Anyone who already owns a robot keeps it, and keeps the unlock. */
    if (state.workerUnlocked && state.workers.length === 0 && robotGoalsMissing().length > 0) {
        state.workerUnlocked = false;
    }

    /* Which creatures can you buy? Older saves didn't track this, so we unlock
       every species you already own or have ever fenced in. Nobody loses a creature. */
    state.unlockedCreatures = new Set(data.unlockedCreatures || ['Gnome']);
    // The game closed in the middle of an expedition: give the supplies money back
    if (state.explorer.tripCost > 0) {
        const refund = state.explorer.tripCost;
        state.money += refund;
        state.explorer.tripCost = 0;
        setTimeout(() => logMessage(`🏕️ Your last expedition was cut short, so the supplies ($${refund}) were refunded.`), 1200);
    }
    state.creatures.forEach(c => state.unlockedCreatures.add(c.name));
    state.enclosedSpeciesEver.forEach(name => state.unlockedCreatures.add(name));

    /* The unlock log is new in save version 2. Older parks unlocked things
       before anyone was counting, so those are logged as day 0 ("before the log"). */
    if (data.unlockLog && typeof data.unlockLog === 'object') {
        state.unlockLog = data.unlockLog;
    } else {
        state.unlockLog = {};
        logUnlocks(0);
    }
    /* The field journal is new in save version 4. Older parks fill it in from what
       they already have, as day 0, quietly (no pop-ups for old news). */
    const j = data.journal;
    state.journal = j && typeof j === 'object'
        ? { seen: j.seen || {}, friends: j.friends || {}, loop: j.loop || {}, study: j.study || {}, clues: j.clues || {} }
        : { seen: {}, friends: {}, loop: {}, study: {}, clues: {} };
    updateJournal(j ? state.day : 0, true);
    state.baitBag = { carrot: 0, honey: 0, ...(data.baitBag || {}) };
    state.events = data.events && typeof data.events === 'object' ? { ...newEvents(), ...data.events } : newEvents();
    state.finds = data.finds && typeof data.finds === 'object' ? { ...newFinds(), ...data.finds } : newFinds();
    state.story = data.story && typeof data.story === 'object' ? { ...newStory(), ...data.story } : newStory();
    state.requests = loadBoard(data.requests);
    state.starId = data.starId || null;
    state.mastery = data.mastery && typeof data.mastery === 'object' ? { ...newMastery(), ...data.mastery } : newMastery();
    state.luck = { golden: 0, bone: 0, ...(data.luck || {}) };
    state.weather = WEATHER[data.weather] ? data.weather : 'sunny';
    state.playSeconds = Number(data.playSeconds) || 0;
    state.lastGrantDay = Number(data.lastGrantDay) || 0;
    state.penRule = data.penRule || 0;

    // ⛩️ v2.39.0: the Park Entrance belongs on the edge of the map (older parks get theirs moved)
    entranceJustMoved = placeEntranceAtEdge();

    // Make sure new things never reuse an old id
    const maxId = Math.max(0, ...state.creatures.map(c => c.id), ...state.workers.map(w => w.id), ...state.nestEggs.map(e => e.id));
    nextEntityId = Math.max(data.nextEntityId || 1, maxId + 1);

    // Parks saved before ponds existed: creatures now get thirsty
    let hasPond = false;
    forEachTile(t => { if (t.type === 'pond') hasPond = true; });
    if (!hasPond && state.creatures.some(c => !(c.hatchIn > 0))) {
        setTimeout(() => logMessage('💧 New: creatures get thirsty! Paint a 💧 Pond inside each pen so they can drink.'), 2200);
    }

    // Parks saved before meat existed: remind the keeper their fierce creatures changed diet
    const meatEaters = [...new Set(state.creatures.filter(c => dietOf(c) === 'meat').map(c => c.name))];
    let hasMeat = false;
    forEachTile(t => { if (t.type === 'food' && troughKind(t) === 'meat') hasMeat = true; });
    if (meatEaters.length && !hasMeat) {
        setTimeout(() => logMessage(`🍖 New: ${meatEaters.join(', ')} now only eat${meatEaters.length > 1 ? '' : 's'} meat! Put a 🍖 Meat trough in their pens.`), 1500);
    }
    return true;
}

function setupAutosave() {
    // Save every few seconds while playing...
    setInterval(() => saveGame(false), AUTOSAVE_SECONDS * 1000);
    // ...and the moment the game is hidden. Phones can close a tab in the
    // background without warning, so "hidden" is the last safe moment to save.
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') saveGame(false);
    });
    window.addEventListener('pagehide', () => saveGame(false));
}

// Flash the 💾 button green for a moment so you can see it saved
function flashSaved() {
    const btn = $('btn-park');
    btn.classList.add('saved');
    setTimeout(() => btn.classList.remove('saved'), 700);
}

function updateSaveNote() {
    if (!lastSaveTime) { $('save-note').textContent = 'Not saved yet'; return; }
    const secs = Math.round((Date.now() - lastSaveTime) / 1000);
    const when = secs < 5 ? 'just now' : secs < 60 ? `${secs} seconds ago` : secs < 5400 ? `${Math.round(secs / 60)} min ago`
        : secs < 129600 ? `${Math.round(secs / 3600)} hours ago` : `${Math.round(secs / 86400)} days ago`;
    $('save-note').textContent = `✅ Last saved ${when}`;
}

function toggleParkModal(show) {
    $('park-modal').classList.toggle('show', show);
    if (show) {
        renderSettings();
        $('park-modal').querySelector('.card').scrollTop = 0;
        $('sum-day').textContent = state.day;
        $('sum-money').textContent = `$${state.money >= 10000 ? Math.round(state.money / 1000) + 'k' : state.money.toLocaleString()}`;
        $('sum-creatures').textContent = state.creatures.length;
        renderGoals();
        updateSaveNote();
    }
    resetNewParkButton();
}

/* Starting over erases the save, so the button asks twice.
   (We use our own "tap again" button instead of the browser's confirm() popup,
   which looks out of place and can freeze the game on some phones.) */
let newParkTimer = null;
function startNewPark() {
    const btn = $('btn-new-park');
    if (!btn.classList.contains('confirm')) {
        btn.classList.add('confirm');
        btn.textContent = '⚠️ Tap again to erase this park';
        clearTimeout(newParkTimer);
        newParkTimer = setTimeout(resetNewParkButton, 4000);
        return;
    }
    resettingPark = true;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    location.reload();      // reload the page = a fresh park
}

function resetNewParkButton() {
    clearTimeout(newParkTimer);
    const btn = $('btn-new-park');
    btn.classList.remove('confirm');
    btn.textContent = '🌱 Start a new park';
}
