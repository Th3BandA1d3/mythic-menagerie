/* =========================================================================
   MYTHIC MENAGERIE: FERN'S LESSONS 📜 (the story)
   Fern runs a magic academy, and the Keeper was her star pupil. She sends
   her lessons one at a time, like assignments back at school. Each lesson
   (STORY in js/data.js) has a few simple tasks. When they are all done,
   her letter arrives with a reward and a little more of her own story.

   Loaded by index.html after finds.js and before ui.js.

   HOW IT REMEMBERS THINGS
   state.story is saved with the park:
     at:    2          the lesson you're on (an index into STORY)
     done:  { open: 4 } the in-game day each task was first ticked off
     sent:  [3, 9]     the day each lesson's letter arrived
     unread: true      the 📌 button shows a dot until you look

   Every second, tickStory() checks the tasks of the current lesson. Tasks
   are just questions about the park ("is the rating 1.5 yet?"), so an older
   park that already did them gets the letters one after another.
   ========================================================================= */

function newStory() { return { at: 0, done: {}, sent: [], unread: true }; }
function story() { if (!state.story) state.story = newStory(); return state.story; }

let storyOpen = false;
let fernTab = 'requests';     // which page of Fern's window is open: 'requests' (js/requests.js) or 'lessons'
let thanksShowing = false;  // the thank-you scene pauses the park, like the menu (v2.24.0)
let letterShowing = null;     // the lesson whose letter is on screen (an index), or null

// Every task, as a question about the park. Each gives back [now, goal].
const friendCount = () => Object.keys(state.journal.friends).length;
let decorCache = { at: 0, n: 0 };
function decorCount() {
    if (Date.now() - decorCache.at < 2000) return decorCache.n;      // counting tiles every second is wasteful
    let n = 0;
    forEachTile(t => { if (DECOR_TYPES.includes(t.type)) n++; });
    decorCache = { at: Date.now(), n };
    return n;
}
const STORY_CHECKS = {
    open:      () => [state.parkOpen ? 1 : 0, 1],
    friends2:  () => [state.caughtSpecies.size, 2],
    stars15:   () => [state.rating, 1.5],
    farm2:     () => [farmRank(), 2],
    hive:      () => [state.farm && state.farm.hive ? 1 : 0, 1],
    rank3:     () => [explorerRank(), 3],
    area1:     () => [AREA_ORDER.filter(k => state.areas[k] === 'cleared').length, 1],
    friends8:  () => [friendCount(), 8],
    decor:     () => [decorCount(), 1],
    rank6:     () => [explorerRank(), 6],
    critic3:   () => [Math.max(0, ...state.events.reviews.map(r => r.stars)), 3],
    study1:    () => [CREATURES.filter(d => studyDone(d.name)).length, 1],
    stars35:   () => [state.rating, 3.5],
    friends14: () => [friendCount(), 14],
    cinder:    () => [areaOwned('cinder') ? 1 : 0, 1],
    alljournal: () => [friendCount(), CREATURES.length],
    allloop:   () => [LOOP_LINKS.filter(l => state.journal.loop[l.key] !== undefined).length, LOOP_LINKS.length]
};
function taskState(task) {
    const check = STORY_CHECKS[task.id];
    const [now, goal] = check ? check() : [0, 1];
    return { now, goal, met: story().done[task.id] !== undefined || now >= goal };
}
// "3/8", "⭐ 1.2/1.5" or nothing, for the lesson card
function taskProgress(task, t) {
    if (t.met || t.goal === 1) return '';
    if (task.id.startsWith('stars')) return `⭐ ${t.now.toFixed(1)}/${t.goal.toFixed(1)}`;
    return `${Math.floor(t.now)}/${t.goal}`;
}
function currentLesson() { return STORY[story().at] || null; }
function lessonFinished(key) {
    const i = STORY.findIndex(l => l.key === key);
    return i !== -1 && story().sent[i] !== undefined;
}

/* ----- Every second ----- */
function tickStory() {
    if (state.tour && state.tour.active) return;          // Fern is still showing them around
    if (letterShowing !== null) return;                     // one letter at a time
    const S = story(), L = currentLesson();
    if (!L) return;
    let newlyDone = null;
    L.tasks.forEach(task => {
        if (S.done[task.id] !== undefined) return;
        if (taskState(task).met) { S.done[task.id] = state.day; newlyDone = task; }
    });
    if (L.tasks.every(task => S.done[task.id] !== undefined)) {
        finishLesson();
    } else if (newlyDone) {
        storyPop('✅', `Lesson task done: ${newlyDone.text}`, `${L.tasks.filter(t => S.done[t.id] !== undefined).length} of ${L.tasks.length} for "${L.title}". Tap 📌 to see the rest.`);
        playSound('coin');
    }
    updateStoryButton();
}

// All tasks done: pay the reward, then show Fern's letter (when nothing else is on screen)
function finishLesson() {
    const S = story(), i = S.at, L = STORY[i];
    S.sent[i] = state.day;
    S.at = i + 1;
    S.unread = true;
    earnMoney(L.reward);
    logMessage(`📜 Lesson complete: "${L.title}"! Fern sent a letter and $${L.reward.toLocaleString()}.`);
    playSound('unlock');
    noteLessonDone(L.key);
    showLetter(i);
    saveGame(false);
}
// Later lessons hook in here (the legends)
function noteLessonDone(key) {
    checkCreatureUnlocks();
    legendHome(key);         // 🐉 js/legends.js
}

/* ----- A little slide-in card (shares the Loop link pop-up) ----- */
function storyPop(icon, title, text) {
    queuePop(`<div class="lp-icons">${icon}</div><div><b>${title}</b><small>${text}</small></div>`);
}

/* ----- Fern's letter ----- */
function showLetter(i) {
    const L = STORY[i];
    if (!L) return;
    letterShowing = i;
    $('link-pop').classList.remove('show');      // the little pop-up would cover the letter
    const next = STORY[i + 1];
    $('letter-body').innerHTML = `
        <div class="lt-head"><span class="lt-fern">${art('fern')}</span>
            <div><div class="lt-from">A letter from Fern</div><div class="lt-title">Lesson ${i + 1}: ${L.title}</div></div></div>
        ${L.hero ? `<div class="lt-hero">${L.hero()}</div>` : ''}
        <div class="lt-paper">${L.letter.map(p => `<p>${p}</p>`).join('')}<p class="lt-sign">Fern 🌿</p></div>
        <div class="rv-prize">🎁 Enclosed: <b>$${L.reward.toLocaleString()}</b>${L.prize ? ` and ${L.prize}` : ''}</div>
        <div class="rv-next">${next ? `📜 Next lesson: <b>${next.title}</b>` : (i === STORY.length - 1 ? '🌟 That was Fern\'s last lesson. Thank you, Keeper!' : '📜 Fern is writing your next lesson...')}</div>`;
    $('letter-modal').classList.add('show');
}
function closeLetter() {
    $('letter-modal').classList.remove('show');
    const L = STORY[letterShowing];
    letterShowing = null;
    updateStoryButton();
    if (L && L.after) L.after();       // the last lesson: the thank-you scene
}

/* ----- Fern's window: the 📌 requests page and the 📜 lessons page -----
   With no tab named, it opens on whichever page has something new. */
function openStory(tab) {
    storyOpen = true;
    $('link-pop').classList.remove('show');
    fernTab = tab || (boardOpen() && (board().unread || !story().unread) ? 'requests' : 'lessons');
    showFernTab(fernTab);
    $('story-modal').classList.add('show');
}
function showFernTab(tab) {
    fernTab = tab;
    if (tab === 'requests') board().unread = false; else story().unread = false;
    renderStory();
    $('story-body').scrollTop = 0;
    updateStoryButton();
}
function closeStory() {
    storyOpen = false;
    $('story-modal').classList.remove('show');
}
function renderStory() {
    ['requests', 'lessons'].forEach(t => {
        $(`ftab-${t}`).classList.toggle('chosen', t === fernTab);
        $(`ftab-${t}`).classList.toggle('dot', t !== fernTab && (t === 'requests' ? boardOpen() && board().unread : story().unread));
    });
    if (fernTab === 'requests') { $('story-body').innerHTML = renderRequests(); return; }
    const S = story(), L = currentLesson();
    let html = '';
    if (L) {
        html += `<div class="st-lesson">
            <div class="lt-head"><span class="lt-fern">${art('fern')}</span>
                <div><div class="lt-from">Lesson ${S.at + 1} of ${STORY.length}</div><div class="lt-title">${L.title}</div></div></div>
            <div class="st-intro">${L.intro}</div>
            ${L.tasks.map(task => {
                const t = taskState(task);
                return `<div class="st-task ${t.met ? 'done' : ''}"><span>${t.met ? '✅' : '⬜'}</span><div>${task.text}</div><small>${taskProgress(task, t)}</small></div>`;
            }).join('')}
            <div class="st-reward">🎁 Reward: $${L.reward.toLocaleString()}${L.prize ? ` and ${L.prize}` : ''}, and a letter from Fern</div>
        </div>`;
    } else if (lessonFinished('journal')) {
        html += `<div class="st-lesson st-done"><div class="lt-title">🏅 ${GRAND_TITLE}</div>
            <div class="st-intro">You've finished every one of Fern's lessons. The sanctuary is whole again, and it's yours. Keep building!</div>
            <button class="big-btn secondary" onclick="closeStory(); showThanks()">🎬 Watch the thank-you scene again</button></div>`;
    } else {
        html += `<div class="st-lesson"><div class="st-intro">🌿 You've finished every lesson Fern has written so far. She's working on the next one!</div></div>`;
    }
    const past = STORY.map((l, i) => ({ l, i })).filter(({ i }) => S.sent[i] !== undefined);
    if (past.length) {
        html += `<div class="j-biome">✉️ Fern's letters</div>` + past.reverse().map(({ l, i }) =>
            `<button class="st-old" onclick="closeStory(); showLetter(${i})"><span>✉️</span><div><b>Lesson ${i + 1}: ${l.title}</b><small>Arrived on day ${S.sent[i]}</small></div></button>`).join('');
    }
    $('story-body').innerHTML = html;
}

// The 📌 button on the map: a dot when there's something new to read
function updateStoryButton() {
    refreshFernStatue();
    const btn = $('btn-story');
    if (!btn) return;
    const show = !(state.tour && state.tour.active);
    btn.style.display = show ? '' : 'none';
    btn.classList.toggle('dot', show && (story().unread || (boardOpen() && board().unread)));
}

// For the Goals list in the Park menu
function storyGoalRow() {
    const L = currentLesson();
    if (!L || (state.tour && state.tour.active)) return '';
    const left = L.tasks.filter(t => !taskState(t).met);
    return `<div class="goal" onclick="toggleParkModal(false); openStory('lessons')"><span class="e">📜</span><div><b>Fern's lesson: ${L.title}</b>${left.length ? left.map(t => t.text).join(' · ') : 'All done! Her letter is on the way.'}</div></div>`;
}

/* ----- The very end: the thank-you scene 🎬 -----
   A night sky, Fern, and every creature you befriended parading past,
   with a few numbers from your whole game. */
const GRAND_TITLE = 'Grand Keeper of the Sanctuary';
function showThanks() {
    story().thanks = true;
    thanksShowing = true;
    const friends = CREATURES.filter(d => journalStatus(d.name) === 'friend');
    const parade = friends.map((d, i) =>
        `<span class="th-walker" style="--d:${(i * 1.1).toFixed(1)}s;--y:${(i % 3) * 18}px">${art(d.art)}</span>`).join('');
    const stats = [
        ['📅', `${state.day} days`, 'at the sanctuary'],
        ['👥', state.totalGuests.toLocaleString(), 'guests welcomed'],
        ['🧭', state.explorer.trips.toLocaleString(), 'trips into the Wildlands'],
        ['💚', `${friends.length} of ${CREATURES.length}`, 'kinds of creature befriended']
    ];
    $('thanks-scene').innerHTML = `
        <div class="th-stars"></div>
        <div class="th-inner">
            <div class="th-fern">${art('fern')}</div>
            <div class="th-line" style="--t:.4s">Thank you, Keeper.</div>
            <div class="th-sub" style="--t:1.6s">The sanctuary is whole again, and every creature in the valley has come home.</div>
            <div class="th-title" style="--t:2.8s">🏅 ${GRAND_TITLE}</div>
            <div class="th-stats" style="--t:3.8s">${stats.map(([i, n, t]) => `<div><span>${i}</span><b>${n}</b><small>${t}</small></div>`).join('')}</div>
            <div class="th-credit" style="--t:5s">Mythic Menagerie · made with care<br>Starring ${['Fern', state.farm && state.farm.pip ? 'Pip' : '', state.workers.length ? 'the robots' : ''].filter(Boolean).join(', ')}, ${friends.length} kinds of creature and you</div>
            <button class="big-btn th-btn" style="--t:6s" onclick="closeThanks()">🌿 Back to my park</button>
        </div>
        <div class="th-parade">${parade}</div>`;
    $('thanks-scene').classList.add('show');
    playSound('unlock');
    saveGame(false);
}
function closeThanks() {
    thanksShowing = false;
    $('thanks-scene').classList.remove('show');
    $('thanks-scene').innerHTML = '';
}

/* ----- The golden Statue of Fern: a gift for finishing every lesson ----- */
function fernStatueBlocked() {
    if (!lessonFinished('journal')) return '🔒 The Statue of Fern is a gift for finishing all of Fern\'s lessons (📌).';
    let built = false;
    forEachTile(t => { if (t.type === 'fernstatue') built = true; });
    return built ? '🌿 There\'s already a Statue of Fern in your park. One Fern is plenty!' : '';
}
function refreshFernStatue() {
    const btn = $('tool-fernstatue');
    if (btn) btn.classList.toggle('locked', !lessonFinished('journal'));
}

/* ----- Dev menu ----- */
function devStoryNext() {
    const L = currentLesson();
    toggleDevMenu(false);
    if (!L) { devDone('📜 No more lessons'); return; }
    L.tasks.forEach(t => { if (story().done[t.id] === undefined) story().done[t.id] = state.day; });
    finishLesson();
    devDone(`📜 Finished lesson "${L.title}"`);
}
