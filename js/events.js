/* =========================================================================
   PARK EVENTS 📰
   Special days that shake up the park. The first one is the visiting critic
   from The Griffin Gazette:

   - Once your park is open, a critic is booked a couple of days ahead
     (then every EVENTS.criticEvery days). The log warns you the day before.
   - On the day, mid-morning, the critic walks in like a guest (with a gold
     ring and a notebook). Everything that cheers guests up counts.
   - When they leave, they write a review: 1 to 5 stars from their mood,
     how many different happy species you show, and your star rating.
   - 3+ stars wins prize money; 4+ stars also brings "buzz": more guests
     for a few days. A low score never costs anything, just advice.

   state.events = { criticDay, reviews: [{ day, stars, prize }], buzzUntil }
   ========================================================================= */
let criticOut = false;       // the critic is in the park right now (not saved: a reload just books a new visit)

function newEvents() { return { criticDay: null, reviews: [], buzzUntil: 0 }; }

// Called every simulation step (from simulationStep in core.js)
function tickEvents() {
    const ev = state.events;
    if (!ev || !state.parkOpen) return;
    if (!ev.criticDay) { ev.criticDay = state.day + EVENTS.firstCriticIn; return; }
    if (state.day > ev.criticDay && !criticOut) {        // missed it (game closed?): book the next one
        ev.criticDay = state.day + 1;
        return;
    }
    if (state.day === ev.criticDay && !criticOut && !ev.reviews.some(r => r.day === state.day)
        && state.dayTimer / state.dayDuration >= EVENTS.criticArrives) {
        spawnCritic();
    }
}

// The day before (and the morning of) the visit, give the player a heads-up
function eventsNewDay() {
    const ev = state.events;
    if (!ev || !ev.criticDay) return;
    if (state.day === ev.criticDay - 1) logMessage('📰 A critic from The Griffin Gazette visits tomorrow! Tidy up, feed everyone and make the park shine.');
    if (state.day === ev.criticDay) logMessage('📰 The Griffin Gazette critic visits this morning!');
}

function spawnCritic() {
    const startPath = getNeighbors(ENTRANCE_POS.x, ENTRANCE_POS.y).find(p => state.grid[p.y][p.x].type === 'path');
    if (!startPath) return;
    const g = makeGuest(startPath);
    g.critic = true;
    g.wish = null;
    g.mood = GUEST_RULES.startMood;
    g.maxSteps = EVENTS.criticSteps;
    g.look = { kind: 'b', skin: '#f6c9a0', hair: '#2b2140', shirt: '#2b2140', hat: '#c9a227' };
    removeEntityDOM(`guest-${g.id}`);
    createGuestDOM(g);
    $(`guest-${g.id}`)?.classList.add('critic');
    criticOut = true;
    spawnFloatingText(ENTRANCE_POS.x, ENTRANCE_POS.y, '📰 Critic!', '#c9a227');
    logMessage('📰 The critic has arrived, notebook in hand. Every happy moment counts!');
    playSound('creature');
}

// Called from finishVisit when the critic leaves
function reviewPark(guest) {
    criticOut = false;
    const ev = state.events;
    const species = parkSpecies().filter(n => state.creatures.some(c => c.name === n && c.hunger < 70 && (c.thirst || 0) < 70 && c.comfort === 'ok'));
    const parts = {
        visit: (guest.mood / 100) * 2.5,
        variety: Math.min(1, species.length / EVENTS.varietyFor) * 1.0,
        rating: (state.rating / 5) * 1.5
    };
    const stars = clamp(Math.round(parts.visit + parts.variety + parts.rating), 1, 5);
    const prize = EVENTS.criticPrize[stars];
    if (prize) earnMoney(prize);
    if (stars >= EVENTS.buzzAt) ev.buzzUntil = state.day + EVENTS.buzzDays;
    ev.reviews.push({ day: state.day, stars, prize });
    if (ev.reviews.length > 10) ev.reviews.shift();
    ev.criticDay = state.day + EVENTS.criticEvery;
    showReview(stars, prize, parts, species, guest);
    logMessage(`📰 Review: ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}${prize ? ` and a $${prize.toLocaleString()} prize` : ''}. Next critic: day ${ev.criticDay}.`);
    saveGame(false);
}

function showReview(stars, prize, parts, species, guest) {
    const best = state.creatures.filter(c => c.isEnclosed && !(c.hatchIn > 0)).sort((a, b) => creatureAppeal(b) - creatureAppeal(a))[0];
    const lines = {
        5: `An absolute triumph. I could have watched the ${best ? best.name : 'creatures'} all day. Book your tickets now!`,
        4: `A delightful day out. The ${best ? best.name : 'creatures'} stole the show, and the paths were a pleasure.`,
        3: `A pleasant park with real promise. The ${best ? best.name : 'creatures'} was charming.`,
        2: 'Some lovely moments, but the visit felt a little thin.',
        1: 'I left early. This park needs some love.'
    };
    const advice = stars < 4 ? (ratingTips()[0] || ['💡', 'More happy creatures to see, and a few decorations, would help.']) : null;
    const row = (label, val, max) => `<div class="rv-row"><span>${label}</span><i><b style="width:${Math.round(100 * val / max)}%"></b></i></div>`;
    $('review-body').innerHTML = `
        <div class="rv-paper">The Griffin Gazette</div>
        <div class="rv-date">Day ${state.day} · Park review</div>
        <div class="rv-stars">${'★'.repeat(stars)}<span>${'☆'.repeat(5 - stars)}</span></div>
        <blockquote>“${lines[stars]}”</blockquote>
        ${row('😊 Their visit', parts.visit, 2.5)}
        ${row(`🐾 Happy species (${Math.min(species.length, EVENTS.varietyFor)}/${EVENTS.varietyFor})`, parts.variety, 1)}
        ${row('⭐ Your rating', parts.rating, 1.5)}
        ${prize ? `<div class="rv-prize">🏆 Prize: <b>$${prize.toLocaleString()}</b>${stars >= EVENTS.buzzAt ? `<br>📣 Buzz! More guests for ${EVENTS.buzzDays} days.` : ''}</div>` : ''}
        ${advice ? `<div class="rv-tip">${advice[0]} ${advice[1]}</div>` : ''}
        <div class="rv-next">Next visit: day ${state.events.criticDay}</div>`;
    $('review-ok').textContent = stars >= 3 ? 'Great!' : 'Thanks for the tips';
    $('review-modal').classList.add('show');
    playSound(stars >= 3 ? 'coin' : 'click');
}
function closeReview() { $('review-modal').classList.remove('show'); }

// More guests while the park has buzz from a great review
function buzzMultiplier() { return state.events && state.day <= state.events.buzzUntil ? EVENTS.buzzSpawn : 1; }

function devCritic() {
    if (!state.parkOpen) { devDone('📰 Open the park first (it needs a creature).'); return; }
    state.events.criticDay = state.day;
    state.events.reviews = state.events.reviews.filter(r => r.day !== state.day);
    if (state.dayTimer / state.dayDuration < EVENTS.criticArrives) state.dayTimer = Math.ceil(state.dayDuration * EVENTS.criticArrives);
    if (!criticOut) spawnCritic();
    toggleDevMenu(false);
    devDone('📰 The critic is on the way in');
}
