/* =========================================================================
   MYTHIC MENAGERIE: MENUS AND HELP
   The main menu, help, dev menu, speed and sound buttons, Fern's tour
   and the animals menu.

   Loaded by index.html in this order: data, core, draw, park, expeditions,
   homestead, ui. All of them share their names with each other, so any
   file's functions can call any other's once the page has loaded.
   ========================================================================= */

/* =========================================================================
   MAIN MENU
   The menu covers the park when the game opens. While it's open the park
   is on hold (gameFrame sees menuOpen and stops the clock).
   ========================================================================= */
let menuOpen = false;
let hasSave = false;            // set in init(): did we load a saved park?

function openMainMenu(atStartup = false) {
    // Close any pop-up windows first so the menu is on top
    ['park-modal', 'robot-modal', 'rating-modal'].forEach(id => $(id).classList.remove('show'));
    menuOpen = true;
    if (!atStartup) {
        // Coming back from the park: save it, so "Continue" brings you right back
        saveGame(false);
        try { hasSave = !!localStorage.getItem(SAVE_KEY); } catch (e) {}
    }
    renderMainMenu();
    $('main-menu').classList.add('show');
}

function closeMainMenu() {
    menuOpen = false;
    $('main-menu').classList.remove('show');
    lastFrameTime = null;      // so the clock doesn't jump forward by the time spent in the menu
    setInputMode('work', true);     // new game or Continue: start by walking around, not building
}

function renderMainMenu() {
    const cont = $('menu-continue');
    cont.style.display = hasSave ? '' : 'none';
    if (hasSave) {
        const money = state.money >= 10000 ? `$${Math.round(state.money / 1000)}k` : `$${state.money.toLocaleString()}`;
        const n = state.creatures.length;
        $('menu-continue-info').textContent = `Day ${state.day} · ${money} · ${n} creature${n === 1 ? '' : 's'} · ⭐ ${state.rating.toFixed(1)}`;
    }
    // No save yet? Then "New Park" is the big main button.
    const btn = $('menu-new');
    btn.classList.toggle('secondary', hasSave);
    resetMenuNewButton();
    updateMenuSound();
}

function updateMenuSound() {
    renderSettings();          // sound, art style and camera switches (js/menus.js)
}

function menuContinue() {
    playSound('build');
    closeMainMenu();
}

/* New Park: if there's a saved park, it asks twice (it erases the save).
   After erasing we reload the page, and a note in sessionStorage tells
   the reloaded page to skip the menu and go straight into the new park. */
let menuNewTimer = null;
function menuNewPark() {
    if (!hasSave) {                       // the fresh park is already waiting under the menu
        playSound('build');
        closeMainMenu();
        showHelpFirstTime();
        return;
    }
    const btn = $('menu-new');
    if (!btn.classList.contains('confirm')) {
        btn.classList.add('confirm', 'danger-btn');
        btn.textContent = '⚠️ Tap again to erase your park';
        clearTimeout(menuNewTimer);
        menuNewTimer = setTimeout(resetMenuNewButton, 4000);
        return;
    }
    resettingPark = true;
    try {
        localStorage.removeItem(SAVE_KEY);
        sessionStorage.setItem('mm-skip-menu', '1');
    } catch (e) {}
    location.reload();
}

function resetMenuNewButton() {
    clearTimeout(menuNewTimer);
    const btn = $('menu-new');
    btn.classList.remove('confirm', 'danger-btn');
    btn.textContent = hasSave ? '🌱 New Park' : '🌱 Start your park';
}

function showHelpFirstTime() {
    if (state.tour && state.tour.active) return;     // Fern is showing them around instead
    let seenHelp = false;
    try { seenHelp = localStorage.getItem('mm-seen-help') === '1'; } catch (e) {}
    if (!seenHelp) toggleHelpModal(true);
}

/* =========================================================================
   HELP TABS
   ========================================================================= */
function showHelpPage(page) {
    document.querySelectorAll('#help-tabs button').forEach(b => b.classList.toggle('active', b.dataset.page === page));
    document.querySelectorAll('.help-page').forEach(p => p.classList.toggle('active', p.id === `help-${page}`));
    if (page === 'creatures') renderHelpCreatures();
}

// One card per creature, built from the CREATURES list
function renderHelpCreatures() {
    $('help-creature-list').innerHTML = CREATURES.map(def => {
        const unlocked = state.unlockedCreatures.has(def.name);
        const tags = [
            `$${def.cost.toLocaleString()}`,
            `${def.minPen}+ squares`,
            GROUND_NAMES[def.habitat] || def.habitat,
            def.diet === 'meat' ? '🍖 Meat' : '🍎 Fruit',
            `🥚 ${def.hatch}s`,
            `-$${def.upkeep.toLocaleString()}/day`
        ];
        if (def.strong) tags.push('💪 Can break out');
        const status = unlocked ? '<div class="status ok">✅ Unlocked</div>'
            : `<div class="status">🔒 Needs ${requirementText(def)}</div>`;
        return `<div class="creature-card ${unlocked ? '' : 'locked'}">
            <div class="pic">${art(def.art)}</div>
            <div><b>${def.name}</b>
                <div class="tags">${tags.map(t => `<span>${t}</span>`).join('')}</div>
                ${status}
            </div></div>`;
    }).join('');
}

/* =========================================================================
   DEV MENU
   Tap the version on the main menu 7 times, then type the passcode.
   Once unlocked it stays unlocked until you close the browser tab
   (sessionStorage forgets when the tab closes; localStorage never does).
   ========================================================================= */
let versionTaps = 0;
let versionTapTimer = null;
let devStarsOverride = null;    // a number while the dev menu is holding the rating, else null

function tapVersion() {
    versionTaps++;
    clearTimeout(versionTapTimer);
    versionTapTimer = setTimeout(() => { versionTaps = 0; $('version-hint').classList.remove('show'); }, 1500);
    const left = DEV_TAPS_NEEDED - versionTaps;
    const hint = $('version-hint');
    if (left > 0 && versionTaps >= 3) {
        hint.textContent = `${left} more tap${left === 1 ? '' : 's'}...`;
        hint.classList.add('show');
    }
    if (left <= 0) {
        versionTaps = 0;
        hint.classList.remove('show');
        let ok = false;
        try { ok = sessionStorage.getItem('mm-dev-ok') === '1'; } catch (e) {}
        if (ok) toggleDevMenu(true);
        else openPasscode();
    }
}

function openPasscode() {
    $('passcode-input').value = '';
    $('passcode-error').textContent = '';
    $('passcode-modal').classList.add('show');
    setTimeout(() => $('passcode-input').focus(), 50);
}

function closePasscode() {
    $('passcode-modal').classList.remove('show');
}

// Turns text into its SHA-256 fingerprint (64 hex characters)
async function sha256(text) {
    const bytes = new TextEncoder().encode(text);
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(hash)].map(b => b.toString(16).padStart(2, '0')).join('');
}

async function submitPasscode() {
    const typed = $('passcode-input').value;
    if (!window.crypto || !crypto.subtle) {
        // Browsers only allow this on https:// or localhost (not a file opened from disk)
        $('passcode-error').textContent = 'Open the online version to use the dev menu.';
        return;
    }
    const match = (await sha256(DEV_PASSCODE_SALT + typed)) === DEV_PASSCODE_HASH;
    if (!match) {
        const card = $('passcode-modal').querySelector('.card');
        card.classList.remove('shake');
        void card.offsetWidth;            // restarts the shake animation
        card.classList.add('shake');
        $('passcode-error').textContent = 'Nope! Try again.';
        $('passcode-input').value = '';
        playSound('error');
        return;
    }
    try { sessionStorage.setItem('mm-dev-ok', '1'); } catch (e) {}
    closePasscode();
    playSound('unlock');
    toggleDevMenu(true);
}

function toggleDevMenu(show) {
    $('dev-modal').classList.toggle('show', show);
    if (show) {
        document.body.classList.add('dev-on');
        updateDevButtons();
        renderUnlockLog();
    }
}

// The unlock log (see UNLOCK LOG), oldest first. Day 0 = before the log existed.
function renderUnlockLog() {
    logUnlocks();
    const rows = Object.entries(state.unlockLog).sort((a, b) => a[1] - b[1]);
    $('dev-unlock-log').innerHTML = rows.length
        ? '📜 <b>Unlock log</b> (in-game day): ' + rows.map(([k, d]) => `${k.replace(/^\w+:/, m => m === 'creature:' ? '' : m)} <b>${d === 0 ? 'before log' : 'day ' + d}</b>`).join(' · ')
        : '📜 Unlock log: nothing unlocked yet.';
}

function devLock() {
    try { sessionStorage.removeItem('mm-dev-ok'); } catch (e) {}
    devStars(null);
    document.body.classList.remove('dev-on');
    toggleDevMenu(false);
    logMessage('🔒 Dev menu locked.');
}

// Light up the buttons that match the current speed and star setting
function updateDevButtons() {
    document.querySelectorAll('#dev-speed button').forEach(b => b.classList.toggle('on', Number(b.dataset.speed) === state.gameSpeed));
    const want = devStarsOverride === null ? 'auto' : String(devStarsOverride);
    document.querySelectorAll('#dev-stars button').forEach(b => b.classList.toggle('on', b.dataset.stars === want));
}

// Every dev action ends with this: redraw, save, and say what happened
function devDone(msg) {
    updateUI();
    updateGoalPill();
    updateDevButtons();
    if (msg) logMessage(`🛠️ ${msg}`);
    playSound('coin');
    saveGame(false);
    hasSave = true;
}

function devMoney(amount) {
    state.money = Math.max(0, state.money + amount);
    devDone(amount >= 0 ? `+$${amount.toLocaleString()}` : 'Money set to $0');
}

function devStars(stars) {
    devStarsOverride = stars;
    calculateParkRating();
    checkCreatureUnlocks();
    devDone(stars === null ? 'Rating back to normal' : `Rating held at ⭐ ${stars}`);
}

function devGuests(n) {
    state.totalGuests += n;
    checkCreatureUnlocks();
    devDone(`+${n} guests counted (${state.totalGuests} total)`);
}

function devUnlockCreatures() {
    CREATURES.forEach(def => state.unlockedCreatures.add(def.name));
    updateCreatureButtons();
    devDone(ownsNewLand() ? 'All creatures unlocked' : 'All creatures unlocked (buy land for snow, embers, sand and forest)');
}

function devUnlockRobots() {
    STARTER_CREATURES.forEach(c => state.enclosedSpeciesEver.add(c.name));
    state.totalEarned = Math.max(state.totalEarned, ROBOT_UNLOCK_EARNINGS);
    checkWorkerUnlock();
    updateUnlockTrackerUI();
    devDone('Robots unlocked');
}

function devUnlockLand() {
    devOpenAllLand();      // see js/areas.js
}

function devSpeed(speed) {
    state.gameSpeed = speed;
    applySpeedUI();
    devDone(speed === 0 ? 'Paused' : `Speed ${speed}x`);
}

function devSkipDay() {
    advanceDay();
    devDone();
}

// Jump to the first morning of the next season
function devNextSeason() {
    const target = state.day + (SEASON_DAYS - seasonDay()) + 1;
    state.day = target - 1;
    advanceDay();
    renderFarm();
    devDone(`${seasonOf().icon} It's ${seasonOf().name} (day ${state.day})`);
}

function devNight() {
    state.dayTimer = Math.max(state.dayTimer, state.dayDuration * 0.82);
    devDone('Jumped to night');
}

function devFeedAll() {
    state.creatures.forEach(c => { c.hunger = 0; c.thirst = 0; c.stress = 0; });
    devDone('Every creature is fed and calm');
}

function devStarveAll() {
    state.creatures.forEach(c => { if (!(c.hatchIn > 0)) c.hunger = 95; });
    devDone('Every creature is starving');
}

function devHatchAll() {
    let n = 0;
    state.creatures.forEach(c => {
        if (c.hatchIn > 0) { c.hatchIn = 0; hatchCreature(c); n++; }
    });
    devDone(`Hatched ${n} egg${n === 1 ? '' : 's'}`);
}

function devRecaptureAll() {
    const loose = state.creatures.filter(c => c.escaped);
    loose.forEach(c => captureCreature(c, 'robot'));     // 'robot' = free, no fee
    devDone(`Recaptured ${loose.length}`);
}

function devCleanAll() {
    forEachTileXY((t, x, y) => {
        if (t.type === 'restroom' && t.dirt > 0) { t.dirt = 0; renderTile(x, y); }
        if (t.litter > 0) { t.litter = 0; renderTile(x, y); }
    });
    devDone('All restrooms sparkling, litter gone');
}

function devRefillAll() {
    forEachTileXY((t, x, y) => { if (t.type === 'food') { t.foodLevel = 100; renderTile(x, y); } });
    devDone('All troughs full');
}

function devFixFences() {
    forEachTileXY((t, x, y) => { if (t.type === 'broken') t.type = 'fence'; });
    renderGrid();
    recheckAllEnclosures();
    devDone('All fences repaired');
}

function forEachTileXY(fn) {
    state.grid.forEach((row, y) => row.forEach((t, x) => fn(t, x, y)));
}

let devResetTimer = null;
function devResetSave() {
    const btn = $('dev-reset');
    if (!btn.classList.contains('confirm')) {
        btn.classList.add('confirm');
        btn.textContent = '⚠️ Tap again';
        clearTimeout(devResetTimer);
        devResetTimer = setTimeout(() => { btn.classList.remove('confirm'); btn.textContent = '🗑️ Erase save'; }, 4000);
        return;
    }
    resettingPark = true;
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    location.reload();      // comes back to the main menu with a fresh park
}

/* =========================================================================
   CONTROLS & UTILITIES
   ========================================================================= */
function toggleSpeed() {
    state.gameSpeed = state.gameSpeed >= 2 ? 0 : state.gameSpeed + 1;   // 5x/10x (dev menu) go back to paused
    applySpeedUI();
}

function applySpeedUI() {
    const labels = [['pause', 'Paused'], ['play', '1x'], ['fast', '2x']];
    const [icon, label] = labels[state.gameSpeed] || ['fast', `${state.gameSpeed}x`];   // dev speeds: 5x, 10x
    $('speed-icon').innerHTML = uiIcon(icon);
    $('speed-label').textContent = label;
    $('stat-day').classList.toggle('paused', state.gameSpeed === 0);
}

function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    updateMenuSound();
}

function toggleHelpModal(show) {
    $('help-modal').classList.toggle('show', show);
    if (show) {
        renderHelpCreatures();
        $('help-modal').querySelector('.card').scrollTop = 0;
    }
    if (!show) {
        try { localStorage.setItem('mm-seen-help', '1'); } catch (e) {}
    }
}

function getNeighbors(x, y) {
    const res = [];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < GRID_SIZE.w && ny >= 0 && ny < GRID_SIZE.h) {
            res.push({ x: nx, y: ny });
        }
    }
    return res;
}

function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

/* =========================================================================
   FERN'S GUIDED TOUR 🌿
   Fern runs a magic academy, and the Keeper was her star pupil in creature
   care. She has trusted them with an old sanctuary that's been closed for
   years, and walks them through the basics.

   HOW IT WORKS
   - FERN_STEPS (below) is the script: one entry per thing Fern says.
   - Steps are grouped into 3 chapters: build → explore → care.
   - Every quarter second fernTick() asks "which step should be showing
     right now?" and redraws Fern's card if it changed.
   - A step finishes in one of two ways:
       next: '...'    you tap Fern's button (for explanations)
       goal: () => …  the game checks the park, e.g. "is there a closed pen?"
   - Progress lives in state.tour and saves with the park, so closing the
     game mid-tour picks up where you left off.

   EDITING STEPS
   Each step can have:
     id       a short unique name (saved, so don't rename old ones)
     chapter  'build', 'explore' or 'care'
     screen   where it shows: 'park', 'tent', 'desert', 'encounter',
              'naming', 'desert-home' or 'result'
     say      what Fern says (text, or a function that returns text)
     target   the button/square to ring: a CSS selector, a function that
              returns an element, or nothing
     marks    a function returning map squares to draw dashed outlines on
     goal     a function that's true once the player has done the step
     cheer    what Fern says when the goal is reached
   When the walking Keeper arrives, the 'feed' and 'clean' steps are the
   ones to update (look for "KEEPER" below).
   ========================================================================= */
const FERN_CHAPTERS = {
    build:   { label: '🔨 Build' },
    explore: { label: '🧭 Explore' },
    care:    { label: '💚 Care' }
};

/* Where Fern suggests building in a brand-new park. The starter path runs
   right from the gate at (5,12); the pen sits just above it, so guests on the
   path can see inside. Squares are { x, y } with (0,0) at the top-left.
   (These are the old v2.27 squares moved by MAP_SHIFT, see js/data.js.) */
const FERN_PLAN = {
    path: [8, 9, 10, 11, 12, 13].map(x => ({ x, y: 12 })),
    pen: { left: 8, top: 7, right: 12, bottom: 11 },     // the fence outline (3 x 3 inside = 9 squares)
    gate: { x: 10, y: 11 },                             // middle of the bottom fence, right on the path
    trough: { x: 11, y: 8 },
    restroom: { x: 9, y: 13 }
};

// Is this the tool you're building with right now? (In Work mode your hands are free.)
const inHand = tool => state.selectedTool === tool && ['build', 'remodel'].includes(state.inputMode);
const isTouch = () => window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
const toolSel = tool => `#tool-${tool}`;

// Point at a tool button until it's picked, then at nothing (the map marks take over)
function toolOrMap(tool) {
    return () => inHand(tool) ? null : $(`tool-${tool}`);
}

const FERN_STEPS = [
    /* ----- Chapter 1: build a path and a pen ----- */
    {
        id: 'welcome', chapter: 'build', screen: 'park',
        say: () => state.tour.replay
            ? "Back for a refresher? Happy to help! I'll walk you through the basics again. If you've already done a step, just tap <b>Next</b>."
            : "Welcome, my star pupil! I'm trusting you with this old sanctuary. It's been closed for years, so let's get it ready for its first magical resident.",
        next: 'Show me around!', alt: { label: 'Skip the tour', action: () => fernSkip() }
    },
    {
        id: 'controls', chapter: 'build', screen: 'park', target: '.mode-toggle',
        say: () => isTouch()
            ? "You start in 🧹 <b>Work</b>: <b>tap</b> to walk your Keeper, <b>drag</b> to slide the map, <b>pinch</b> to zoom. Pick a tool and you're in 🔨 <b>Build</b>, where one finger builds."
            : "You start in 🧹 <b>Work</b>: <b>click</b> to walk your Keeper, <b>drag</b> to slide the map, <b>scroll</b> to zoom. Pick a tool and you're in 🔨 <b>Build</b>, where a click builds and <b>right-drag</b> slides.",
        next: 'Got it'
    },
    {
        id: 'path', chapter: 'build', screen: 'park', target: toolOrMap('path'),
        say: () => !inHand('path')
            ? "Guests come in through the ⛩️ <b>gate</b> and follow paths. Pick the <b>Path</b> tool down below."
            : `Now ${isTouch() ? 'drag your finger' : 'drag'} along the glowing squares to lay a path. Each square is $5. <small>(${fernCount('path')}/6 squares)</small>`,
        marks: () => fernPlanMarks(FERN_PLAN.path, 'path'),
        goal: () => fernCount('path') >= 6,
        frame: () => FERN_PLAN.path,
        cheer: 'Lovely path! Guests can stroll right in.'
    },
    {
        id: 'fence', chapter: 'build', screen: 'park', target: toolOrMap('fence'),
        say: () => !inHand('fence')
            ? "Next, a pen! Creatures need a fence <b>all the way around</b>. Pick the <b>Fence</b> tool."
            : 'Paint fence over every glowing square. A pen only works when it\'s <b>fully closed</b>. Made a mistake? The shovel on the left clears it. Tap 🧹 to stop building.',
        marks: () => fernPlanMarks(fernPenRing(), 'fence', ['pengate']),
        goal: () => fernPens().some(p => p.length >= 6),
        frame: () => fernPenRing().concat(FERN_PLAN.path),
        cheer: 'Snug and fully closed. Perfect pen!'
    },
    {
        id: 'gate', chapter: 'build', screen: 'park', target: toolOrMap('pengate'),
        say: () => !inHand('pengate')
            ? 'Every pen needs a <b>gate</b> so keepers and robots can get in to feed and clean. Pick the <b>Gate</b> tool.'
            : 'Tap a fence square to turn it into a gate. The glowing one opens right onto your path. (Creatures can\'t open gates, don\'t worry!)',
        marks: () => { const g = fernGateSpot(); return g ? [{ ...g, kind: 'gate' }] : []; },
        goal: () => fernPenGates().length > 0,
        frame: () => { const g = fernGateSpot(); return g ? [g] : null; },
        cheer: 'A gate! Now you can get in and out.'
    },
    {
        id: 'trough', chapter: 'build', screen: 'park', target: toolOrMap('food'),
        say: () => !inHand('food')
            ? 'A hungry creature is a grumpy creature. Pick <b>Food</b> 🍎. It\'s a fruit trough, and jackalopes love fruit.'
            : 'Tap a square <b>inside</b> the pen to set the trough down.',
        marks: () => { const t = fernTroughSpot(); return t ? [{ ...t, kind: 'spot' }] : []; },
        goal: () => fernPens().some(p => p.some(t => state.grid[t.y][t.x].type === 'food')),
        frame: () => { const t = fernTroughSpot(); return t ? [t] : null; },
        cheer: 'Fruit is served! Your pen is ready for a guest of honor.'
    },

    /* ----- Chapter 2: go on an expedition and befriend a jackalope ----- */
    {
        id: 'tent', chapter: 'explore', screen: 'park',
        target: () => fernTentTile(),
        say: () => state.explorer.trips > state.tour.tripBase
            ? "No jackalope last time? It happens to every explorer! Tap the 🧭 <b>Wildlands Trailhead</b> to try again. Tip: take a couple of carrots."
            : "Now the fun part! A wild <b>jackalope</b> lives out in the Whispering Dunes. Tap the 🧭 <b>Wildlands Trailhead</b> by the gate to head out and find it.",
        alt: () => state.creatures.length ? { label: 'Skip this part', action: () => { state.tour.exploreDone = true; fernTick(true); } } : null,
        frame: () => { const t = fernTentPos(); return t ? [t] : null; }
    },
    {
        id: 'pack', chapter: 'explore', screen: 'tent', target: '#exp-body button[onclick="setOff()"]',
        say: '<b>Pack your bag</b> here. 💧 Water lets you walk (1 sip per step, 2 on dunes). 🥕 Carrots win a jackalope\'s trust fast, and you can also drop one on the ground as bait. The amounts already set are a good start. Tap <b>Set off</b> when you\'re ready!'
    },
    {
        id: 'tracks', chapter: 'explore', screen: 'desert', target: '#desert',
        say: () => isTouch()
            ? 'Welcome to the <b>Whispering Dunes</b>, Zone 1 of the Wildlands! <b>Drag the round stick</b> to walk, or <b>tap a square</b> you can see. Follow the 🐾 <b>paw prints</b>: darker ones are fresher. Watch your 💧 water!'
            : 'Welcome to the <b>Whispering Dunes</b>, Zone 1 of the Wildlands! Use the <b>arrow keys</b> (or drag the round stick) to walk, or <b>click a square</b> you can see. Follow the 🐾 <b>paw prints</b>: darker ones are fresher. Watch your 💧 water!',
        next: 'Got it!'
    },
    {
        id: 'sneak', chapter: 'explore', screen: 'desert', target: '.wild-side',
        say: () => `Jackalopes have big ears! Every step fills the 🔊 <b>Noise</b> meter. When you get close, ${isTouch() ? 'tap' : 'press <b>C</b> or click'} <b>🤫 Sneak</b> to creep quietly. Or <b>drop a 🥕 bait</b>, step back, and let it come to you: a full tummy makes it calmer. Then <b>walk up next to it</b> to say hello.`,
        next: "Let's find it!"
    },
    {
        id: 'befriend', chapter: 'explore', screen: 'encounter', target: '.enc-actions',
        say: 'There it is! Fill its 💛 <b>Trust</b> before its 💨 <b>Nerve</b> runs out. Start with its 🧩 <b>puzzle</b>. Then mix 🥕 carrots, 🤫 sitting still and 🎵 humming, because it gets bored of repeats. When trust is high, <b>Reach out</b>!'
    },
    {
        id: 'name', chapter: 'explore', screen: 'naming', target: '#catch-name',
        say: 'It trusts you! 💛 Give your new friend a name (or keep mine), then pop it in the carrier.'
    },
    {
        id: 'home', chapter: 'explore', screen: 'desert-home', target: '#exp-home',
        say: () => `${exp && exp.caught ? exp.caught.nickname : 'Your jackalope'} is snug in the carrier. Tap <b>Head home</b> whenever you're ready. You can grab treasure on the way if you have water left.`
    },
    {
        id: 'result', chapter: 'explore', screen: 'result', target: '#exp-body .big-btn',
        say: () => state.carrier.length
            ? "Welcome back, explorer! Let's take your new friend to its pen."
            : "No luck this time, but anything you found was sold and the dunes aren't going anywhere. Let's head back."
    },

    /* ----- Chapter 3: settle the creature in and look after it ----- */
    {
        id: 'place', chapter: 'care', screen: 'park',
        target: () => placingCatch ? null : state.carrier.length ? $('catch-pill') : fernTentTile(),
        say: () => !state.carrier.length
            ? state.creatures.length
                ? 'Creatures always go <b>inside a pen</b>. Befriend new ones in the Wildlands (🧭 trailhead). Once you have caught 3 of a kind you can also buy them from the shop at the bottom (shop creatures arrive as eggs).'
                : "Your carrier is empty. Tap the 🧭 <b>Wildlands Trailhead</b> to find a creature."
            : placingCatch
                ? `Now tap a square <b>inside your pen</b> to let ${state.carrier[0].nickname} out.`
                : `Tap <b>Place ${state.carrier[0].nickname}</b> at the top of the map.`,
        marks: () => placingCatch ? fernPens().filter(p => p.length >= 6).flat()
            .filter(t => state.grid[t.y][t.x].type === 'grass').map(t => ({ ...t, kind: 'spot' })) : [],
        goal: () => state.creatures.length > 0,
        frame: () => placingCatch ? (fernPens().find(p => p.length >= 6) || null) : null,
        cheer: () => { const c = state.creatures.find(c => c.nickname) || state.creatures[0]; return `Look at ${c.nickname || 'it'} go! Welcome home, little one.`; }
    },
    {
        id: 'feed', chapter: 'care', screen: 'park', target: () => fernTroughTile(),
        say: 'See the little explorer with the sun hat? That\'s <b>you</b>, the Keeper! Creatures eat from their trough by themselves, but troughs slowly empty. <b>Tap a trough</b> and your Keeper walks over and refills it. The Keeper can\'t climb fences, so every pen needs a 🚪 <b>Gate</b>.',
        next: 'Will do',
        frame: () => { const t = fernTroughTile(); return t ? [fernTileXY(t)] : null; }
    },
    {
        id: 'open', chapter: 'care', screen: 'park', target: '#btn-view',
        say: () => state.parkOpen
            ? 'Your park is <b>open</b>! 🎉 Guests can only see creatures within 3 squares of a path (2 at night). Tap 👁️ any time to see what they can see.'
            : 'Guests only come once they can <b>see</b> a creature from a path: 3 squares away by day, 2 at night. Tap 👁️ to see what they see. Your gates open as soon as a creature is in view!',
        goal: () => state.parkOpen,
        cheer: 'Grand opening! 🎉 Here come your first guests!'
    },
    {
        id: 'restroom', chapter: 'care', screen: 'park', target: toolOrMap('restroom'),
        say: () => !inHand('restroom')
            ? 'Guests will need a restroom! Pick <b>Restroom</b> 🚻 ($150).'
            : 'Put it <b>right next to a path</b>, or guests can\'t reach it.',
        marks: () => { const r = fernRestroomSpot(); return r ? [{ ...r, kind: 'spot' }] : []; },
        goal: () => fernCount('restroom') > 0,
        frame: () => { const r = fernRestroomSpot(); return r ? [r] : null; },
        cheer: 'Ahh, much better. Your guests thank you!'
    },
    {
        id: 'clean', chapter: 'care', screen: 'park', target: '#mode-work',
        say: 'Every visit makes a restroom a little dirtier, and guests sometimes drop litter on paths. <b>Tap a restroom or litter</b> and your Keeper goes and cleans it. In 🧹 <b>Work</b> mode, a tap walks the Keeper anywhere. Later on, Robot Workers can do these chores for you.',
        next: 'Got it'
    },
    {
        id: 'rating', chapter: 'care', screen: 'park', target: '#hud .stat.tappable',
        say: 'This is your ⭐ <b>rating</b>. Happy creatures, happy guests and tidy facilities push it up. Tap it to see what\'s helping or hurting. A higher rating unlocks new creatures, like <b>Fairies</b> and <b>Unicorns</b>!',
        next: 'Next'
    },
    {
        id: 'finish', chapter: 'care', screen: 'park', target: '#hud .hud-buttons button:last-child',
        say: "That's the tour! Tap the <b>☰ menu</b> any time for your goals, settings and <b>❓ Help</b>. You can replay my tour from Help too. Now go make this the most magical park around. I'll be cheering you on! 🌿",
        next: 'Thanks, Fern!'
    }
];

/* ----- Tour progress -----
   state.tour = { active, done: [step ids], exploreDone, tripBase, replay }
   It's saved with the park. Parks from before Fern arrived load with
   active: false, so she never interrupts an old save. */
function freshTour(replay = false) {
    return { active: true, done: [], exploreDone: false, tripBase: state.explorer.trips, replay };
}

let fernStepId = null;          // the step on screen now
let fernStartedDone = false;    // was the goal already met when the step appeared?
let fernCheering = null;        // { id, until } while Fern celebrates a finished goal
let fernCollapsed = false;
let fernLastHtml = '';
let fernFramed = null;          // the step we last moved the camera for

function fernScreen() {
    if (menuOpen) return 'menu';
    if (!expeditionOpen) return 'park';
    if (!exp) return 'tent';
    if (exp.phase === 'encounter') return 'encounter';
    if (exp.phase === 'naming') return 'naming';
    if (exp.phase === 'result') return 'result';
    return exp.caught ? 'desert-home' : 'desert';
}

function fernStepDone(step) {
    return state.tour.done.includes(step.id);
}

// Is a whole chapter finished?
function fernChapterDone(ch) {
    if (ch === 'explore') {
        // Done once you're home from a trip with a creature (or the park already has some and you skipped it)
        if (state.tour.exploreDone) return true;
        const caught = state.explorer.trips > state.tour.tripBase && (state.carrier.length > 0 || state.creatures.length > 0);
        if (caught && !expeditionOpen) { state.tour.exploreDone = true; return true; }
        return false;
    }
    return FERN_STEPS.filter(s => s.chapter === ch).every(fernStepDone);
}

/* Which step should be showing right now?
   1. Find the first chapter that isn't finished.
   2. Show its first unfinished step for the screen you're on.
   3. Visiting the tent early? Then Fern jumps ahead to the explore tips. */
function fernCurrentStep() {
    const screen = fernScreen();
    if (screen === 'menu') return null;
    const chapters = Object.keys(FERN_CHAPTERS);
    const active = chapters.find(ch => !fernChapterDone(ch));
    if (!active) return null;
    const pick = ch => FERN_STEPS.find(s => s.chapter === ch && s.screen === screen && !fernStepDone(s));
    let step = pick(active);
    if (!step && screen !== 'park') {
        for (const ch of chapters.slice(chapters.indexOf(active) + 1)) {
            step = pick(ch);
            if (step) break;
        }
    }
    // In the park, a chapter's steps go in order: don't jump past an unfinished one
    if (step && screen === 'park') {
        const firstUndone = FERN_STEPS.find(s => s.chapter === active && !fernStepDone(s));
        if (firstUndone && firstUndone.screen !== 'park') return null;
    }
    return step || null;
}

const fernText = v => typeof v === 'function' ? v() : v;

function fernTick(force = false) {
    const tour = state.tour;
    calmScreen();              // hide what a new player doesn't need yet (js/menus.js)
    if (!tour || !tour.active) { fernHide(); return; }
    if (Object.keys(FERN_CHAPTERS).every(fernChapterDone)) { fernFinish(); return; }

    // Celebrating a finished step? Keep the cheer on screen for a moment.
    if (fernCheering) {
        if (Date.now() < fernCheering.until) return;
        if (!tour.done.includes(fernCheering.id)) tour.done.push(fernCheering.id);
        fernCheering = null;
        saveGame(false);
        force = true;
    }

    const step = fernCurrentStep();
    if (!step) { fernHide(); return; }
    if (step.id !== fernStepId) {
        fernStepId = step.id;
        fernStartedDone = !!(step.goal && step.goal());
        fernCollapsed = false;
        fernFramed = null;
        force = true;
        const t = fernTargetEl(step);
        if (t && t.closest && t.closest('#toolbar')) scrollToolbarTo(t, true);
    }

    // Did the player just do what Fern asked?
    if (step.goal && !fernStartedDone && step.goal()) {
        fernCheering = { id: step.id, until: Date.now() + 1800 };
        playSound('coin');
        fernRender(step, fernText(step.cheer) || 'Nice work!');
        return;
    }
    fernRender(step, null, force);
    fernFrameCamera(step);
}

function fernRender(step, cheer, force = false) {
    const card = $('tour-card');
    const ch = FERN_CHAPTERS[step.chapter];
    const parkSteps = FERN_STEPS.filter(s => s.chapter === step.chapter);
    const num = parkSteps.indexOf(step) + 1;
    let buttons = '';
    if (!cheer) {
        if (step.next) buttons += `<button class="t-next" onclick="fernNext()">${step.next}</button>`;
        else if (step.goal && fernStartedDone) buttons += `${state.tour.replay ? '<span class="done-tag">✓ Already done</span>' : ''}<button class="t-next" onclick="fernNext()">Next</button>`;
        else if (!step.goal) buttons += '<button class="t-alt" onclick="fernCollapse()">Got it</button>';   // hides Fern until the next step
        const alt = fernText(step.alt);
        if (alt) buttons += `<button class="t-alt" onclick="fernAlt()">${alt.label}</button>`;
        if (step.id !== 'welcome') buttons += '<button class="t-skip" onclick="fernSkip()">End tour</button>';
    }
    const html = `
        <div class="fern-face"><svg class="art"><use href="#art-fern"/></svg></div>
        <div>
            <div class="who"><b>Fern</b><span class="role">Your Teacher</span>
                <span class="fern-chip">${ch.label} · ${num}/${parkSteps.length}</span>
                <button class="min-btn" onclick="fernCollapse()" title="Hide Fern for now" aria-label="Hide Fern">–</button></div>
            <div class="say ${cheer ? 'cheer' : ''}">${cheer || fernText(step.say)}</div>
            <div class="tour-btns">${buttons}</div>
        </div>`;
    if (html !== fernLastHtml || force) {
        if (html !== fernLastHtml) card.innerHTML = html;
        fernLastHtml = html;
    }
    if (fernCollapsed) {
        card.classList.remove('show');
        $('tour-mini').classList.add('show');
    } else {
        card.classList.add('show');
        $('tour-mini').classList.remove('show');
    }
    fernDrawMarks(cheer ? [] : (step.marks ? step.marks() : []));
}

function fernHide() {
    fernStepId = null;
    fernLastHtml = '';
    $('tour-card').classList.remove('show');
    $('tour-mini').classList.remove('show');
    $('tour-ring').classList.remove('show');
    fernDrawMarks([]);
}

/* ----- Buttons on Fern's card ----- */
function fernNext() {
    const step = FERN_STEPS.find(s => s.id === fernStepId);
    if (!step) return;
    playSound('build');
    if (!state.tour.done.includes(step.id)) state.tour.done.push(step.id);
    if (step.id === 'finish') { fernFinish(); return; }
    saveGame(false);
    fernTick(true);
}
function fernAlt() {
    const step = FERN_STEPS.find(s => s.id === fernStepId);
    const alt = step && fernText(step.alt);
    if (alt) alt.action();
}
function fernSkip() {
    state.tour.active = false;
    fernHide();
    saveGame(false);
    logMessage("🌿 Fern: Have fun! You can replay my tour from Help ❓ any time.");
}
function fernFinish() {
    state.tour.active = false;
    state.tour.finished = true;
    fernHide();
    saveGame(false);
    playSound('unlock');
    logMessage('🌿 Tour complete! Fern believes in you.');
}
function fernCollapse() {
    fernCollapsed = true;
    fernTick(true);
}
function fernExpand() {
    fernCollapsed = false;
    playSound('build');
    fernTick(true);
}
// From Help or the main menu: start the tour again on this park
function fernReplay() {
    toggleHelpModal(false);
    if (menuOpen) closeMainMenu();
    state.tour = freshTour(true);
    fernStepId = null;
    fernCheering = null;
    fernTick(true);
    saveGame(false);
}

/* ----- Ring and card position (runs every frame while Fern is talking) ----- */
function fernTargetEl(step) {
    const t = typeof step.target === 'function' ? step.target() : step.target;
    if (!t) return null;
    const el = typeof t === 'string' ? document.querySelector(t) : t;
    // A tool from a group that isn't open: point at that group's side icon instead
    if (el && el.closest && el.closest('#toolbar') && (el.hidden || toolsTucked)) return $(`group-${el.dataset.group}`) || el;
    return el;
}

let fernSpace = 0;              // how far Fern's card pushes the Wildlands screens down
// The height of the notch / clock area at the top of the phone (0 on a computer)
function safeTop() { return parseFloat(getComputedStyle($('hud')).getPropertyValue('scroll-margin-top')) || 0; }
function safeBottom() { return parseFloat(getComputedStyle($('hud')).getPropertyValue('scroll-margin-bottom')) || 0; }
function fernPlace() {
    const card = $('tour-card'), ring = $('tour-ring'), mini = $('tour-mini');
    const step = fernStepId && !fernCheering ? FERN_STEPS.find(s => s.id === fernStepId) : null;
    const el = step && !fernCollapsed ? fernTargetEl(step) : null;
    let rect = null;
    if (el && el.getClientRects().length) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.bottom > 0 && r.top < window.innerHeight) rect = r;
    }
    if (rect) {
        const pad = 5;
        ring.style.left = `${rect.left - pad}px`;
        ring.style.top = `${rect.top - pad}px`;
        ring.style.width = `${rect.width + pad * 2}px`;
        ring.style.height = `${rect.height + pad * 2}px`;
        ring.classList.add('show');
    } else {
        ring.classList.remove('show');
    }

    /* Where should the card go? In the park it sits at the bottom of the map
       (above the tool dock). If what Fern points at is down there, she moves up. */
    const inPark = !expeditionOpen;
    const map = viewportRect();
    // Tools hidden? Then the map reaches the bottom of the phone: stay above the Home bar
    const floor = window.innerHeight - safeBottom();
    const area = inPark ? { top: map.top, bottom: Math.min(map.bottom, floor) } : { top: 0, bottom: floor };
    const h = card.offsetHeight || 140;
    let top = area.bottom - h - 8;
    let space = 0;
    // Judge by where it would be if the page weren't already pushed down for her. Otherwise, on a
    // small phone, the push moves it off screen, she lets go, it slides back, and round it goes.
    // (The packing screen's "Set off" bar sticks to the bottom of the phone, so the push doesn't move it.)
    const pushed = el && el.closest('.set-off-bar') ? 0 : fernSpace;
    const spot = rect || (fernSpace && el && el.getClientRects().length ? el.getBoundingClientRect() : null);
    if (spot && spot.bottom - pushed > top - 6 && spot.top - pushed < area.bottom) {
        if (inPark) top = area.top + 8;
        else if (['desert', 'desert-home'].includes(fernScreen())) top = 8 + (parseFloat(getComputedStyle($('expedition')).paddingTop) || 0);
        else {
            // On the packing and meeting screens, slide the page down so she doesn't cover its top
            top = 8 + safeTop();
            if (step) space = h + 8;
        }
    }
    if (space !== fernSpace) {
        fernSpace = space;
        $('expedition').style.setProperty('--fern-space', `${space}px`);
    }
    card.style.top = `${Math.round(top)}px`;
    mini.style.top = `${Math.round(inPark ? area.top + 48 : 10)}px`;
    mini.style.right = '10px';
}

// Move the camera so the squares Fern talks about are in view (once per step)
function fernFrameCamera(step) {
    if (fernFramed === step.id || fernScreen() !== 'park' || !step.frame) return;
    const tiles = step.frame();
    if (!tiles || !tiles.length) return;
    fernFramed = step.id;
    fernPlace();               // her card may have just changed size: measure where it really is
    const xs = tiles.map(t => t.x), ys = tiles.map(t => t.y);
    const cx = (Math.min(...xs) + Math.max(...xs) + 1) / 2, cy = (Math.min(...ys) + Math.max(...ys) + 1) / 2;
    const r = viewportRect();
    // Aim between the top of the map and the top of Fern's card
    const cardTop = $('tour-card').getBoundingClientRect().top - r.top;
    const aimY = Math.max(60, (cardTop > 80 ? cardTop : r.height) / 2);
    const sx = r.width / 2 - cx * TILE * view.scale, sy = aimY - cy * TILE * view.scale;
    // Only move if those squares are actually hidden or under the card
    const left = Math.min(...xs) * TILE * view.scale + view.tx, right = (Math.max(...xs) + 1) * TILE * view.scale + view.tx;
    const top = Math.min(...ys) * TILE * view.scale + view.ty, bottom = (Math.max(...ys) + 1) * TILE * view.scale + view.ty;
    const visible = left >= 0 && right <= r.width && top >= 40 && bottom <= (cardTop > 80 ? cardTop : r.height);
    if (visible) return;
    glideView(sx, sy);
}

/* ----- Dashed "build here" squares on the map ----- */
let fernMarksKey = '';
function fernDrawMarks(marks) {
    const key = marks.map(m => `${m.x},${m.y},${m.kind || ''}`).join('|');
    if (key === fernMarksKey) return;
    fernMarksKey = key;
    $('tour-marks').innerHTML = marks.map(m =>
        `<div class="tour-mark ${m.kind || ''}" style="left:${m.x * TILE}px;top:${m.y * TILE}px"></div>`).join('');
}

/* Squares from the plan that still need building. If something else is in
   the way (an older park), Fern doesn't draw a plan at all: she just points
   at the tool and lets you build wherever you like. */
function fernPlanMarks(tiles, type, alsoOk = []) {
    const onMap = tiles.filter(t => t.x < GRID_SIZE.w && t.y < GRID_SIZE.h);
    const blocked = onMap.some(t => {
        const tt = state.grid[t.y][t.x].type;
        return tt !== 'grass' && tt !== type && !alsoOk.includes(tt);
    });
    if (blocked) return [];
    return onMap.filter(t => state.grid[t.y][t.x].type === 'grass').map(t => ({ ...t, kind: type }));
}

function fernPenRing() {
    const { left, top, right, bottom } = FERN_PLAN.pen;
    const ring = [];
    for (let x = left; x <= right; x++) { ring.push({ x, y: top }); ring.push({ x, y: bottom }); }
    for (let y = top + 1; y < bottom; y++) { ring.push({ x: left, y }); ring.push({ x: right, y }); }
    return ring;
}

/* ----- Looking at the park ----- */
function fernCount(type) {
    let n = 0;
    forEachTile(t => { if (t.type === type) n++; });
    return n;
}

// Every closed pen on the map, as lists of squares (the same rules a creature's pen uses)
function fernPens() {
    const seen = new Set(), pens = [];
    for (let y = 0; y < GRID_SIZE.h; y++) for (let x = 0; x < GRID_SIZE.w; x++) {
        if (seen.has(`${x},${y}`) || WALL_TYPES.includes(state.grid[y][x].type)) continue;
        const area = [], queue = [{ x, y }];
        let open = false;
        seen.add(`${x},${y}`);
        while (queue.length) {
            const p = queue.shift();
            area.push(p);
            if (p.x === 0 || p.y === 0 || p.x === GRID_SIZE.w - 1 || p.y === GRID_SIZE.h - 1) open = true;
            for (const n of getNeighbors(p.x, p.y)) {
                const k = `${n.x},${n.y}`;
                if (OPEN_WALLS.includes(state.grid[n.y][n.x].type)) open = true;
                if (seen.has(k) || WALL_TYPES.includes(state.grid[n.y][n.x].type)) continue;
                seen.add(k);
                queue.push(n);
            }
        }
        if (!open && area.length <= 75) pens.push(area);
    }
    return pens;
}

// Gates that open into a closed pen
function fernPenGates() {
    const inPen = new Set(fernPens().flat().map(t => `${t.x},${t.y}`));
    const gates = [];
    forEachTileXY((t, x, y) => {
        if (t.type === 'pengate' && getNeighbors(x, y).some(n => inPen.has(`${n.x},${n.y}`))) gates.push({ x, y });
    });
    return gates;
}

// The best fence square for a gate: on a pen's edge, next to a path if possible
function fernGateSpot() {
    const g = FERN_PLAN.gate;
    const pens = fernPens().filter(p => p.length >= 6);
    const inPen = new Set(pens.flat().map(t => `${t.x},${t.y}`));
    if (state.grid[g.y] && state.grid[g.y][g.x] && state.grid[g.y][g.x].type === 'fence' && getNeighbors(g.x, g.y).some(n => inPen.has(`${n.x},${n.y}`))) return g;
    let best = null, bestScore = -1;
    forEachTileXY((t, x, y) => {
        if (t.type !== 'fence') return;
        const nb = getNeighbors(x, y);
        if (!nb.some(n => inPen.has(`${n.x},${n.y}`))) return;
        const score = (nb.some(n => state.grid[n.y][n.x].type === 'path') ? 100 : 0) - Math.abs(x - ENTRANCE_POS.x) - Math.abs(y - ENTRANCE_POS.y) * 0.5;
        if (score > bestScore) { bestScore = score; best = { x, y }; }
    });
    return best;
}

// An empty square inside a pen for the trough (the plan's spot if it's free)
function fernTroughSpot() {
    const pens = fernPens().filter(p => p.length >= 6);
    if (!pens.length) return null;
    const p = FERN_PLAN.trough;
    if (pens.some(pen => pen.some(t => t.x === p.x && t.y === p.y)) && state.grid[p.y][p.x].type === 'grass') return p;
    const pen = pens[0];
    return pen.find(t => state.grid[t.y][t.x].type === 'grass' && !state.creatures.some(c => c.x === t.x && c.y === t.y)) || null;
}

// An empty square right next to a path, for the restroom
function fernRestroomSpot() {
    if (fernCount('restroom')) return null;
    const p = FERN_PLAN.restroom;
    const okSpot = (x, y) => state.grid[y][x].type === 'grass' && !habitatTiles.has(`${x},${y}`)
        && getNeighbors(x, y).some(n => state.grid[n.y][n.x].type === 'path');
    if (okSpot(p.x, p.y)) return p;
    let found = null;
    forEachTileXY((t, x, y) => { if (!found && x > 1 && okSpot(x, y)) found = { x, y }; });
    return found;
}

function fernTentPos() {
    let pos = null;
    forEachTileXY((t, x, y) => { if (!pos && t.type === 'tent') pos = { x, y }; });
    return pos;
}
function fernTileXY(el) {
    for (let y = 0; y < GRID_SIZE.h; y++) { const x = tileElements[y].indexOf(el); if (x >= 0) return { x, y }; }
    return { x: 0, y: 0 };
}
function fernTentTile() {
    const p = fernTentPos();
    return p ? tileElements[p.y][p.x] : null;
}
function fernTroughTile() {
    let pos = null;
    forEachTileXY((t, x, y) => { if (!pos && t.type === 'food' && habitatTiles.has(`${x},${y}`)) pos = { x, y }; });
    if (!pos) forEachTileXY((t, x, y) => { if (!pos && t.type === 'food') pos = { x, y }; });
    return pos ? tileElements[pos.y][pos.x] : null;
}
function fernRestroomTile() {
    let pos = null;
    forEachTileXY((t, x, y) => { if (!pos && t.type === 'restroom') pos = { x, y }; });
    return pos ? tileElements[pos.y][pos.x] : null;
}

function startFern() {
    setInterval(fernTick, 250);
    const frame = () => {
        if (state.tour && state.tour.active && fernStepId) fernPlace();
        requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    // Turned the phone? Then Fern may need to show her squares again. (Only when
    // the WIDTH changes: the address bar sliding in and out changes the height
    // all the time, and used to yank the camera back to Fern's squares.)
    let lastWidth = window.innerWidth;
    window.addEventListener('resize', () => {
        if (Math.abs(window.innerWidth - lastWidth) < 40) return;
        lastWidth = window.innerWidth;
        fernFramed = null;
    });
    fernTick(true);
}

/* =========================================================================
   ANIMALS MENU 🐾
   The 🐾 button in the top bar lists every animal in the park with its
   comfort, mood and appeal. Tap a row to open that animal's card; the
   ‹ › arrows on the card step through the same list.
   ========================================================================= */
// The list order: grouped by species (in shop order), then by name
function animalOrder() {
    const rank = name => CREATURES.findIndex(d => d.name === name);
    return [...state.creatures]
        .sort((a, b) => rank(a.name) - rank(b.name) || (a.nickname || a.name).localeCompare(b.nickname || b.name) || a.id - b.id)
        .map(c => c.id);
}

function overallComfort(c) {
    const s = comfortScores(c);
    return Math.round((s.habitat + s.food + s.water) / 3);
}

// The one most important thing wrong with an animal (or '' if it's fine)
function animalAlert(c) {
    if (c.hatchIn > 0) return '';
    if (c.escaped) return '🚨';
    if (!c.isEnclosed) return '❗';
    if (c.hunger >= 60) return FOODS[dietOf(c)].icon;
    if ((c.thirst || 0) >= 60) return '💧';
    if (c.comfort === 'cramped') return '😣';
    if (c.comfort === 'wrongHome') return '😟';
    return '';
}

let animalsOpen = false;
let needyOnly = false;          // is the "needs help" filter on?
function toggleNeedyFilter() {
    needyOnly = !needyOnly;
    renderAnimalsMenu();
    $('animals-list').scrollTop = 0;
}
function openAnimalsMenu() {
    animalsOpen = true;
    renderAnimalsMenu();
    $('animals-modal').classList.add('show');
    $('animals-list').scrollTop = 0;
}

function closeAnimalsMenu() {
    animalsOpen = false;
    $('animals-modal').classList.remove('show');
}

function renderAnimalsMenu() {
    $('journal-progress').textContent = journalProgressText();
    $('animals-levels').innerHTML = levelBadge(false);
    const list = animalOrder().map(id => state.creatures.find(c => c.id === id));
    const hatched = list.filter(c => !(c.hatchIn > 0));
    const appeal = hatched.reduce((n, c) => n + creatureAppeal(c), 0);
    const upkeep = list.reduce((n, c) => n + upkeepOf(c), 0);
    const needy = list.filter(c => animalAlert(c) && !(c.hatchIn > 0)).length;
    $('animals-summary').innerHTML = list.length
        ? `${list.length} animal${list.length === 1 ? '' : 's'} · ⭐ ${appeal} appeal · $${upkeep.toLocaleString()}/day upkeep`
        : '';
    // "🚨 5 need help": tap it to see only those (tap again for everyone)
    if (!needy) needyOnly = false;
    const nb = $('animals-needy');
    nb.style.display = needy ? '' : 'none';
    nb.classList.toggle('on', needyOnly);
    nb.innerHTML = needyOnly ? `Showing ${needy} that need${needy === 1 ? 's' : ''} help<small>Show all</small>` : `🚨 ${needy} need${needy === 1 ? 's' : ''} help<small>Show only ${needy === 1 ? 'it' : 'them'}</small>`;
    if (!list.length) {
        $('animals-list').innerHTML = `<div class="animals-empty">No animals yet! Tap the 🧭 Wildlands Trailhead to head out and befriend one.</div>`;
        return;
    }
    const shown = needyOnly ? list.filter(c => animalAlert(c) && !(c.hatchIn > 0)) : list;
    $('animals-list').innerHTML = shown.map(c => {
        const def = CREATURES.find(d => d.name === c.name);
        const isEgg = c.hatchIn > 0;
        const comfort = isEgg ? null : overallComfort(c);
        const color = comfort === null ? '#b9a98a' : comfort >= 70 ? '#34c46e' : comfort >= 40 ? '#e0a92e' : '#e5484d';
        const sex = c.sex === 'F' ? '<span class="f">♀</span>' : '<span class="m">♂</span>';
        const kind = c.bred ? `Park-born ${c.name}` : c.wild ? variantName(c.name, c.golden) : c.name;
        return `<button class="animal-row" onclick="openCreatureCard(${c.id})">
            <span class="pic" style="--egg:${def.egg[0]};--spot:${def.egg[1]}">${art(isEgg ? 'egg' : def.art)}</span>
            <span class="who"><b>${c.nickname || c.name}</b> ${sex}<small>${isEgg ? `Egg · hatches in ${c.hatchIn}s` : kind}</small></span>
            <span class="nums"><span class="alert">${animalAlert(c)}</span><span class="pill" style="background:${color}">${comfort === null ? '🥚' : comfort + '%'}</span><br>⭐ ${creatureAppeal(c)} ${bondTag(c)}</span>
        </button>`;
    }).join('');
}

// ‹ and › on a creature's card
function stepCreatureCard(dir) {
    const order = animalOrder();
    if (order.length < 2) return;
    const at = order.indexOf(cardCreatureId);
    const next = order[(at + dir + order.length) % order.length];
    cardCreatureId = next;
    resetSellButton();
    renderCreatureCard();
}

// Keep the list fresh while it's open
setInterval(() => { if (animalsOpen) renderAnimalsMenu(); }, 1000);
