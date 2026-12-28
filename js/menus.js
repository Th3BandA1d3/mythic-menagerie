/* =========================================================================
   MYTHIC MENAGERIE: SHARED MENU PIECES (v2.30.0)
   Small parts that every menu and pop-up card uses:
     1. the ✕ button in the corner of each card
     2. the settings switches (shown in the main menu AND the ☰ menu)
     3. the slide-in pop-up's waiting line
     4. the "today" message when you tap the clock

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
    'travel-modal':  () => closeTravel()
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

/* ----- 4. Tap the clock: what's today like? ----- */
function showToday() {
    const s = seasonOf(), w = weatherNow();
    const upkeep = state.creatures.reduce((sum, c) => sum + upkeepOf(c), 0) + (state.farm && state.farm.pip ? FARM.pipWage : 0);
    showToast(`Day ${state.day} · ${s.icon} ${s.name}, day ${seasonDay()} of ${SEASON_DAYS} · ${w.icon} ${w.name}: ${w.note} Upkeep at dawn: $${upkeep.toLocaleString()}.`, 4000);
}

// 850 -> "850", 13044 -> "13k", 1250000 -> "1.3M" (for tight spots)
function shortMoney(n) {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 10000) return `${Math.round(n / 1000)}k`;
    return Math.round(n).toLocaleString();
}
