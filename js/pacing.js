/* =========================================================================
   MYTHIC MENAGERIE: THE 100-HOUR PACING PASS ⏱️
   The design doc's goal: unlocking everything takes 100+ hours, in four
   acts, with something new about every hour. Two tools help tune that:

   1. MEASURE IT. The unlock log (js/core.js) now also writes down Fern's
      lessons, farm ranks and mastery, and the game counts real play time
      (state.playSeconds). The dev menu's ⏱️ Pacing report compares each
      unlock's day with the day the design doc's acts aim for (PACE_TARGETS
      in js/data.js), so it's easy to see what comes too early or too late.

   2. LUCK HAS A FLOOR. Rare things get a little likelier every time you
      miss, so nobody hunts forever:
        - rare (golden) variants: +2% per befriend without one
        - ancient bones: +10% per Dunes or Cinder trip without one
      Both reset when you get one. (The Keeper's Orb already had a floor.)

   Loaded by index.html after mastery.js and before ui.js.
   state.luck = { golden: 0, bone: 0 }   misses since the last find
   ========================================================================= */

function luck() { if (!state.luck) state.luck = { golden: 0, bone: 0 }; return state.luck; }

// The chance of a rare variant on this befriend (mastery doubles the base)
function goldenOdds(destKey) {
    return Math.min(LUCK.goldenMax, rareChance(destKey) + luck().golden * LUCK.goldenStep);
}
function noteGolden(got) { luck().golden = got ? 0 : luck().golden + 1; }
// The chance an ancient bone is hidden on this trip
function boneOdds() {
    return Math.min(LUCK.boneMax, FINDS.boneChance + luck().bone * LUCK.boneStep);
}
function noteBone(got) { luck().bone = got ? 0 : luck().bone + 1; }

/* ----- Play time ----- */
function playHours() { return (state.playSeconds || 0) / 3600; }
function fmtPlay(sec) {
    const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
    return h ? `${h} h ${m} min` : `${m} min`;
}

/* ----- The ⏱️ pacing report (dev menu) ----- */
function pacingRows() {
    logUnlocks();
    const log = state.unlockLog || {};
    return Object.entries(PACE_TARGETS).map(([key, target]) => {
        const day = log[key];
        const late = day === undefined && state.day > target;        // not yet, and already past its target
        return { key, target, day, diff: day === undefined ? null : day - target, late };
    });
}
function renderPacing() {
    const rows = pacingRows();
    const logged = rows.filter(r => r.day !== undefined && r.day > 0);
    const early = logged.filter(r => r.diff < -PACE_SLACK(r.target)).length;
    const lateN = logged.filter(r => r.diff > PACE_SLACK(r.target)).length + rows.filter(r => r.late).length;
    const act = PACE_ACTS.find(a => state.day <= a.to) || PACE_ACTS[PACE_ACTS.length - 1];
    const name = k => k.replace(/^creature:/, '').replace(/^area:/, '🏞️ ').replace(/^explorerRank:/, '🧭 rank ').replace(/^lesson:/, '📜 ').replace(/^farmRank:/, '🌾 rank ');
    const cell = r => {
        if (r.day === undefined) return `<span class="${r.late ? 'pace-late' : 'pace-wait'}">${r.late ? `not yet (aim: day ${r.target})` : `aim: day ${r.target}`}</span>`;
        if (r.day === 0) return '<span class="pace-wait">before the log</span>';
        const slack = PACE_SLACK(r.target);
        const cls = r.diff < -slack ? 'pace-early' : r.diff > slack ? 'pace-late' : 'pace-ok';
        return `<span class="${cls}">day ${r.day} (aim ${r.target}, ${r.diff >= 0 ? '+' : ''}${r.diff})</span>`;
    };
    return `<div class="pace-head">⏱️ <b>Pacing report</b> · day ${state.day} · ${fmtPlay(state.playSeconds || 0)} played · Act ${act.n}: ${act.name}<br>
        <span class="pace-early">${early} early</span> · <span class="pace-late">${lateN} late</span> · luck floors: rare +${Math.round(luck().golden * LUCK.goldenStep * 100)}%, bones +${Math.round(luck().bone * LUCK.boneStep * 100)}%</div>
        <div class="pace-list">${rows.map(r => `<div><b>${name(r.key)}</b>${cell(r)}</div>`).join('')}</div>`;
}
function togglePacing() {
    const el = $('dev-pacing');
    if (!el) return;
    const open = el.style.display !== 'block';
    el.style.display = open ? 'block' : 'none';
    if (open) el.innerHTML = renderPacing();
}
