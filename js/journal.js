/* =========================================================================
   MYTHIC MENAGERIE: THE FIELD JOURNAL 📖
   A book of every creature you've seen or befriended, plus the Loop page,
   which lights up each way the park, the farm and exploring help each other.

   Loaded by index.html after homestead.js and before ui.js. Open it from the
   📖 Field journal button in the 🐾 animals menu.

   HOW IT REMEMBERS THINGS
   state.journal is saved with the park:
     seen:    { Jackalope: 3 }    the in-game day you first saw each species
     friends: { Jackalope: 3 }    the day you first befriended or kept one
     loop:    { farmPark: 5 }     the day each Loop link first happened
   Day 0 means "before the journal existed" (older saves).

   A few things are noticed the moment they happen (markSeen, noteLink).
   Everything else is checked by updateJournal(), which runs on every save,
   so the journal can never miss something that's true about your park.
   ========================================================================= */

let journalOpen = false;
let journalPage = 'creatures';

function journalStatus(name) {
    if (state.journal.friends[name] !== undefined) return 'friend';
    if (state.journal.seen[name] !== undefined) return 'seen';
    return 'unknown';
}

// You saw one (on a trip). Writes the day, once.
function markSeen(name) {
    if (state.journal.seen[name] === undefined) state.journal.seen[name] = state.day;
}

/* One of the Loop links just happened. The first time, it lights up in the
   journal and a message says so. quiet = no message (for old saves). */
function noteLink(key, day = state.day, quiet = false) {
    if (state.journal.loop[key] !== undefined) return;
    state.journal.loop[key] = day;
    const link = LOOP_LINKS.find(l => l.key === key);
    if (!quiet && link) {
        showLinkPop(link);
        playSound('unlock');
    }
}

/* A link pop-up: a little card that slides in when one part of the game
   helps another for the first time (farm -> park, park -> Wildlands...). */
function showLinkPop(link) {
    queuePop(`<div class="lp-icons">${link.from}<i>➜</i>${link.to}</div>
        <div><b>🔗 ${link.title}!</b><small>${link.text} It's on the Loop page of your 📖 Journal.</small></div>`);
}

// Look at the park and write down anything new. Runs on every save.
function updateJournal(day = state.day, quiet = false) {
    const j = state.journal;
    CREATURES.forEach(def => {
        const n = def.name;
        const kept = state.creatures.some(c => c.name === n && !(c.hatchIn > 0));
        if (state.caughtSpecies.has(n) || state.enclosedSpeciesEver.has(n) || kept) {
            if (j.friends[n] === undefined) j.friends[n] = day;
        }
        // Befriended counts as seen, and so does a species the shop sells
        if (j.friends[n] !== undefined || state.unlockedCreatures.has(n)) {
            if (j.seen[n] === undefined) j.seen[n] = day;
        }
    });
    // The Loop links we can tell from the park itself
    const f = state.farm;
    if (explorerRank() >= 2) noteLink('wildFarm', day, quiet);
    if (state.creatures.some(c => c.wild)) noteLink('wildPark', day, quiet);
    if (state.explorer.trips >= 1) noteLink('parkWild', day, quiet);
    if (f && (f.beds.length > FARM.startBeds || f.pip || f.hive)) noteLink('parkFarm', day, quiet);
}

/* ----- The journal window ----- */
function openJournal() {
    updateJournal();
    journalOpen = true;
    renderJournal();
    $('journal-modal').classList.add('show');
    $('journal-body').scrollTop = 0;
}

function closeJournal() {
    journalOpen = false;
    $('journal-modal').classList.remove('show');
}

function journalTab(page) {
    journalPage = page;
    renderJournal();
    $('journal-body').scrollTop = 0;
}

// "4 of 8 befriended" under the button in the animals menu
function journalProgressText() {
    const friends = CREATURES.filter(d => journalStatus(d.name) === 'friend').length;
    return `${friends} of ${CREATURES.length} befriended`;
}

function baitName(key) {
    if (CROPS[key]) return `${CROPS[key].icon} ${CROPS[key].name}`;
    return BAIT_NAMES[key] || key;
}

// One creature's page. Unknown = a dark silhouette; seen = its name and Fern's
// note; befriended = everything you need to look after it.
function journalEntry(def) {
    const st = journalStatus(def.name);
    const pic = `<span class="pic">${art(def.art, st === 'unknown' ? 'silhouette' : '')}</span>`;
    if (st === 'unknown') {
        return `<div class="journal-entry unknown">${pic}
            <div><b>???</b><small>Not seen yet. Something lives out here...</small></div>
            <span class="j-tier">${TIER_NAMES[def.tier] || ''}</span></div>`;
    }
    const needs = st === 'friend'
        ? `<div class="j-needs">
                <span>📏 Pen ${def.minPen}+ squares</span>
                <span>${(HABITATS[def.habitat] || HABITATS.any).icon} ${def.habitat === 'any' ? 'Any ground' : HABITATS[def.habitat].name[0].toUpperCase() + HABITATS[def.habitat].name.slice(1)}</span>
                <span>${FOODS[def.diet || 'fruit'].icon} Eats ${def.diet || 'fruit'}</span>
                <span>💝 Loves ${baitName(def.favoriteBait)}</span>
           </div>`
        : `<div class="j-hint">Befriend one to learn what it needs.</div>`;
    const pts = Math.floor(studyPoints(def.name));
    const study = pts ? `<div class="j-study ${studyDone(def.name) ? 'done' : ''}"><span>📖 ${studyDone(def.name) ? `Studied: upkeep -${Math.round(STUDY.upkeepCut * 100)}%` : `Study ${pts}/${STUDY.full}`}</span><i><b style="width:${Math.min(100, Math.round(100 * pts / STUDY.full))}%"></b></i></div>` : '';
    const when = st === 'friend' ? state.journal.friends[def.name] : state.journal.seen[def.name];
    const badge = st === 'friend' ? '💚 Befriended' : '👀 Seen';
    return `<div class="journal-entry ${st} ${speciesMaxBond(def.name) ? 'gold' : ''}">${pic}
        <div><b>${def.name}</b> <span class="j-badge">${badge}${when ? ` · day ${when}` : ''}</span>
            <small class="j-lore">${def.lore || ''}</small>${needs}${puzzleNote(def.name)}${study}</div>
        <span class="j-tier">${TIER_NAMES[def.tier] || ''}</span></div>`;
}

function renderCreaturePages() {
    const seen = CREATURES.filter(d => journalStatus(d.name) !== 'unknown').length;
    let html = `<div class="cc-sub">${journalProgressText()} · ${seen} seen · ${puzzleProgressText()} · more creatures are waiting to be discovered</div>`;
    // One button per home, so you can jump down the list instead of scrolling
    const homes = Object.entries(BIOMES).filter(([key]) => CREATURES.some(d => d.biome === key));
    html += `<div class="j-jump">${homes.map(([key, b]) => `<button onclick="jumpToBiome('${key}')" aria-label="${b.name}" title="${b.name}">${b.icon}</button>`).join('')}</div>`;
    Object.entries(BIOMES).forEach(([key, b]) => {
        const list = CREATURES.filter(d => d.biome === key);
        if (!list.length) return;
        html += `<div class="j-biome" id="jb-${key}">${b.icon} ${b.name}</div>` + list.map(journalEntry).join('');
    });
    return html;
}

// Scrolls only the journal's own list (scrollIntoView() would move the whole page on iPhones)
function jumpToBiome(key) {
    const body = $('journal-body'), row = body.querySelector('.j-jump');
    body.scrollTop += $(`jb-${key}`).getBoundingClientRect().top - row.getBoundingClientRect().bottom;
}

function renderLoopPage() {
    const lit = LOOP_LINKS.filter(l => state.journal.loop[l.key] !== undefined).length;
    let html = `<div class="cc-sub">Your 🏞️ park, 🏡 farm and 🧭 exploring all help each other. Each link lights up the first time it happens. <b>${lit} of ${LOOP_LINKS.length}</b> found.</div>`;
    html += LOOP_LINKS.map(l => {
        const day = state.journal.loop[l.key];
        const on = day !== undefined;
        return `<div class="loop-link ${on ? 'on' : ''}">
            <span class="loop-icons">${l.from}<i>→</i>${l.to}</span>
            <div><b>${l.title}</b><small>${on ? `${l.text}${day ? ` · day ${day}` : ''}` : `Not yet. ${l.hint}`}</small></div>
            <span class="loop-check">${on ? '✨' : '○'}</span></div>`;
    }).join('');
    return html;
}

function renderJournal() {
    const golden = typeof lessonFinished === 'function' && lessonFinished('journal');      // 🏅 every creature, every link
    $('journal-modal').classList.toggle('golden', golden);
    $('journal-modal').querySelector('h2').textContent = golden ? '📖 Field Journal 🏅' : '📖 Field Journal';
    $('jtab-creatures').classList.toggle('chosen', journalPage === 'creatures');
    $('jtab-loop').classList.toggle('chosen', journalPage === 'loop');
    $('jtab-mastery').classList.toggle('chosen', journalPage === 'mastery');
    $('journal-body').innerHTML = journalPage === 'loop' ? renderLoopPage() : journalPage === 'mastery' ? renderMasteryPage() : renderCreaturePages();
}
