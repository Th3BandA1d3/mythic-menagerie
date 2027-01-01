/* =========================================================================
   MYTHIC MENAGERIE: SHARED MENU PIECES (v2.30.0)
   Small parts that every menu and pop-up card uses:
     1. the ✕ button in the corner of each card
     2. the settings switches (shown in the main menu AND the ☰ menu)
     3. the slide-in pop-up's waiting line
     4. the Today card when you tap the clock
     5. the calm first tour: buttons appear as Fern needs them

   Writing these once and reusing them keeps every screen looking the same,
   and a fix here fixes all of them.
   ========================================================================= */

/* ----- 1. A ✕ on every card -----
   Each entry says: this window closes by calling this function. */
const CARD_CLOSERS = {
    'help-modal':    () => toggleHelpModal(false),
    'park-modal':    () => toggleParkModal(false),
    'rating-modal':  () => toggleRatingModal(false),
    'animals-modal': () => closeAnimalsMenu(),
    'story-modal':   () => closeStory(),
    'journal-modal': () => closeJournal(),
    'robot-modal':   () => toggleRobotModal(false),
    'travel-modal':  () => closeTravel(),
    'today-modal':   () => toggleToday(false),
    'settings-modal': () => toggleSettingsModal(false)
};

function addCardCloseButtons() {
    Object.entries(CARD_CLOSERS).forEach(([id, close]) => {
        const btn = document.createElement('button');
        btn.className = 'card-x';
        btn.textContent = '✕';
        btn.setAttribute('aria-label', 'Close');
        btn.addEventListener('click', close);
        $(id).querySelector('.card').prepend(btn);
    });
}

// The same button as text, for cards that rebuild themselves (like the area card)
function cardX(onclick) {
    return `<button class="card-x" onclick="${onclick}" aria-label="Close">✕</button>`;
}

/* ----- 2. Settings switches -----
   To add a setting, add a line here: it shows up in both menus. */
const SETTINGS = [
    { name: 'Sound', tap: 'toggleSound()',
      icon: () => state.soundEnabled ? '🔊' : '🔇', value: () => state.soundEnabled ? 'On' : 'Off' },
    { name: 'Art', tap: 'toggleArtStyle()',
      icon: () => '🎨', value: () => artStyle === 'real' ? 'Realistic' : 'Cute' },
    { name: 'Follow Keeper', tap: 'toggleCameraFollow()',
      icon: () => '🎥', value: () => cameraFollowOn ? 'On' : 'Off' }
];

function renderSettings() {
    const html = SETTINGS.map(s => `<button class="menu-tile ${s.value() === 'Off' ? 'off' : ''}" onclick="${s.tap}">
        <span class="e">${s.icon()}</span>${s.name}<small>${s.value()}</small></button>`).join('');
    document.querySelectorAll('.tile-row.settings').forEach(row => { row.innerHTML = html; });
}

// The main menu's ⚙️ tile opens this small window with the same switches
function toggleSettingsModal(show) {
    $('settings-modal').classList.toggle('show', show);
    if (show) renderSettings();
}

/* ----- 3. The slide-in pop-up (#link-pop) -----
   Used for "🔗 Wild friends join the park!" and Fern's lesson news. They wait
   their turn, and they wait until no other window is open, so a pop-up never
   covers a trip result or a letter you're reading. */
const POP_SECONDS = 5;
let popQueue = [];
let popHideTimer = null;

function queuePop(html) {
    if (!popQueue.includes(html)) popQueue.push(html);
    showNextPop();
}

function somethingOpen() {
    return menuOpen || expeditionOpen || farmOpen || thanksShowing || !!document.querySelector('[id$="-modal"].show, #season-banner.show');
}

function showNextPop() {
    const el = $('link-pop');
    if (!popQueue.length || el.classList.contains('show') || somethingOpen()) return;
    el.innerHTML = popQueue.shift();
    el.classList.add('show');
    clearTimeout(popHideTimer);
    popHideTimer = setTimeout(() => el.classList.remove('show'), POP_SECONDS * 1000);
}
setInterval(showNextPop, 500);      // is anyone waiting, and is it a good moment?

/* ----- 4. Tap the clock: what's today like, and how fast is the game? ----- */
function showToday() { toggleToday(true); }
function toggleToday(show) {
    $('today-modal').classList.toggle('show', show);
    if (show) renderToday();
}
function renderToday() {
    const s = seasonOf(), w = weatherNow();
    const upkeep = state.creatures.reduce((sum, c) => sum + upkeepOf(c), 0) + (state.farm && state.farm.pip ? FARM.pipWage : 0);
    const row = (icon, title, text) => `<div class="goal"><span class="e">${icon}</span><div><b>${title}</b>${text}</div></div>`;
    const speeds = [[0, 'Pause'], [1, 'Normal'], [2, 'Fast']];
    $('today-title').textContent = `Day ${state.day}`;
    $('today-body').innerHTML = `<h3>Game speed</h3>
        <div class="tile-row three">${speeds.map(([n, name]) => `<button class="menu-tile ${state.gameSpeed === n ? 'chosen' : ''}" onclick="setSpeed(${n})"><span class="e">${['⏸️', '▶️', '⏩'][n]}</span>${name}</button>`).join('')}</div>
        <h3>Today</h3>
        ${row(s.icon, `${s.name}, day ${seasonDay()} of ${SEASON_DAYS}`, s.guestNote || s.note || '')}
        ${row(w.icon, w.name, w.note)}
        ${row('💰', `Upkeep: $${upkeep.toLocaleString()}`, 'Paid once a day, at dawn.')}`;
}
function setSpeed(n) {
    state.gameSpeed = n;
    applySpeedUI();
    playSound('build');
    renderToday();
}

/* ----- 5. A calm first tour 🌿 -----
   A brand-new player used to see every button in the game at once. While
   Fern gives her first tour, this works out how far along they are and puts
   it on #app as data-tour="welcome" (or controls, build, explore, care).
   css/style.css hides whatever isn't needed yet. Tucking Fern away, ending
   the tour, or replaying it later shows everything as normal. */
const TOUR_TOOLS = [['path', 'path'], ['fence', 'fence'], ['gate', 'pengate'], ['trough', 'food']];    // [Fern's step, the tool it needs]

function tourStage() {
    const t = state.tour;
    if (!t || !t.active || t.replay || fernCollapsed) return '';
    if (!t.done.includes('welcome')) return 'welcome';
    if (!t.done.includes('controls')) return 'controls';
    if (!fernChapterDone('build')) return 'build';
    // Waved off "go explore"? Fern goes quiet until the trip, so give all the buttons back
    if (!fernChapterDone('explore')) return t.done.includes('tent') && !expeditionOpen ? '' : 'explore';
    return 'care';
}

function calmScreen() {
    const app = $('app'), stage = tourStage();
    if ((app.dataset.tour || '') !== stage) {
        if (stage) app.dataset.tour = stage; else delete app.dataset.tour;
        applyView();                 // the map may have just changed size
        if (stage === 'explore') setInputMode('work', true);     // pen finished: put the tools down and go exploring
    }
    // While building, a tool appears when Fern gets to it
    const early = ['controls', 'build', 'explore'].includes(stage);
    const next = TOUR_TOOLS.findIndex(([step]) => !state.tour || !state.tour.done.includes(step));
    const ready = TOUR_TOOLS.slice(0, next === -1 ? TOUR_TOOLS.length : next + 1).map(([, tool]) => `tool-${tool}`);
    document.querySelectorAll('#toolbar .tool').forEach(b => b.classList.toggle('not-yet', early && !ready.includes(b.id)));
    // Holding a tool Fern hasn't shown yet? Then a stray tap shouldn't build with it.
    const held = $(`tool-${state.selectedTool}`);
    app.classList.toggle('tour-wait', early && ['build', 'remodel'].includes(state.inputMode) && !!held && held.classList.contains('not-yet'));
}

// 850 -> "850", 13044 -> "13k", 1250000 -> "1.3M" (for tight spots)
function shortMoney(n) {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 10000) return `${Math.round(n / 1000)}k`;
    return Math.round(n).toLocaleString();
}
