/* =========================================================================
   MYTHIC MENAGERIE: CREATURE PUZZLES 🧩
   Every wild creature has its own way of making friends. Two parts:

   1. LIKES AND DISLIKES. Each creature loves one of the everyday actions
      (offer food, sit still, hum) and may dislike another. The journal
      writes these down the first time you find out.
   2. ITS OWN PUZZLE. One special button in each meeting starts a tiny game.
      Solve it for a big jump in trust. It gets a little harder the first
      few times you solve it. A miss only makes the creature more nervous.

   There are four kinds of puzzle, and each creature picks one and dresses
   it up its own way:
     tune    watch a short pattern, then tap it back
     spot    find the real one (swap: true = they also change places)
     creep   step closer only while it isn't looking
     gift    read its body language and choose what it wants

   TO ADD A CREATURE: add one entry to PUZZLES below. That's all. A wild
   creature with no entry still works; it just has no puzzle or likes yet.

   Loaded by index.html after legends.js and before bond.js.
   Saved in state.journal.clues = { Fairy: { hum: 1, sit: 1, solved: 2 } }
   (which likes you've found out, and how often you've solved its puzzle).
   ========================================================================= */

const PUZZLE_RULES = {
    trust: 45, nerve: -20,      // solving the puzzle
    missNerve: 15,              // each miss
    tries: 3,                   // tries in one meeting
    likeMult: 1.5,              // its favorite action earns this much more trust
    dislikeMult: 0.5,           // the one it dislikes earns less...
    dislikeNerve: 8,            // ...and makes it more nervous
    // Doing the same thing again and again works less each time in a row
    repeat: [1, 0.5, 0.25, 0],
    repeatFood: [1, 0.75, 0.5]  // food keeps working better, because it costs you something
};

/* likes / dislikes: 'carrot' (offer whatever food this zone uses), 'sit' or 'hum'. null = none.
   title = the puzzle button, clue = Fern's hint under it, how = the instructions, win = when it works.
   tune:  pads, four of [icon, color]
   spot:  pic (what they all look like), n (how many to start with), tell (a class in style.css, .tell-...),
          hiding (for tell 'peek': the creature that peeks out)
   creep: safe / watch, what you see while it's safe to move, and while it's looking, and step (words on the button, if not "Step closer")
   gift:  pairs, at least four of [what it does, icon, the right answer]. Wrong answers come from the other pairs. */
const PUZZLES = {
    'Jackalope': {
        likes: 'sit', dislikes: null, kind: 'creep',
        title: 'Hop closer', clue: 'Move while it nibbles. Freeze when its ears go up!',
        how: 'Take a step while it nibbles. Freeze when its ears go up.',
        safe: ['🌿', 'Nibbling grass...'], watch: ['👂', 'Ears up! Freeze!'],
        win: 'You get so close that its whiskers tickle your hand'
    },
    'Glassback Skink': {
        likes: 'sit', dislikes: 'hum', kind: 'creep',
        title: 'Share its warm rock', clue: 'It shuts its eyes to enjoy the sun. That\'s your chance.',
        how: 'Shuffle closer while its eyes are shut.',
        safe: ['😌', 'Eyes shut, enjoying the sun...'], watch: ['👁️', 'Peeking at you! Freeze!'],
        win: 'You sit down on the warm rock together, and it leans on your boot'
    },
    'Mirage Fox': {
        likes: 'sit', dislikes: 'carrot', kind: 'spot', swap: true,
        title: 'Find the real fox', clue: 'A mirage has no shadow. Keep your eyes on the fox that does.',
        how: 'Only the real fox has a shadow. Watch it, then tap it after they swap places.',
        pic: () => art('miragefox'), n: 3, tell: 'shadow',
        win: 'The mirages pop like bubbles, and the real fox grins at you'
    },
    'Fairy': {
        likes: 'hum', dislikes: 'sit', kind: 'tune',
        title: 'Learn its tune', clue: 'Fairies can\'t resist a tune, if you can remember it.',
        how: 'Listen to the fairy\'s tune, then tap it back.',
        pads: [['🌸', '#f7a8cf'], ['🍃', '#8fd49a'], ['⭐', '#f6d365'], ['💧', '#93c9f5']],
        win: 'It loops the loop and sings the last note with you'
    },
    'Mushling': {
        likes: 'carrot', dislikes: null, kind: 'spot',
        title: 'Hide and seek', clue: 'One of those mushrooms is only pretending. Watch for a wobble.',
        how: 'One of these is the Mushling. Watch for the one that wobbles, then tap it.',
        pic: () => '🍄', n: 4, tell: 'wobble',
        win: 'You found it! It giggles so hard its cap falls over its eyes'
    },
    'Wisp': {
        likes: 'hum', dislikes: 'sit', kind: 'tune',
        title: 'Follow the lights', clue: 'It blinks in patterns. Blink the same pattern back.',
        how: 'Watch the lights, then tap the same pattern.',
        pads: [['🔵', '#8fc4f7'], ['🟢', '#93dba4'], ['🟡', '#f7dc7a'], ['🟣', '#c9a8f2']],
        win: 'It glows its very brightest and circles your head'
    },
    'Dryad': {
        likes: 'sit', dislikes: null, kind: 'spot',
        title: 'Which tree smiled?', clue: 'One of those trees is not a tree. Watch the leaves.',
        how: 'One of these trees is the Dryad. Watch for rustling leaves, then tap it.',
        pic: () => art('tree'), n: 4, tell: 'rustle',
        win: 'It steps out of the row of trees and bows, dropping a flower in your hand'
    },
    'Hob': {
        likes: 'carrot', dislikes: 'sit', kind: 'gift',
        title: 'Help it tidy up', clue: 'A hob loves a helper. See what the job needs.',
        how: 'What does the hob need for this job?',
        pairs: [
            ['It frowns at a puddle of spilled milk.', '🧽', 'A sponge'],
            ['It points its broom at a pile of leaves.', '🧺', 'A leaf basket'],
            ['It holds up a sock with a big hole in it.', '🧵', 'Needle and thread'],
            ['It rattles a gate that\'s hanging loose.', '🔨', 'A hammer'],
            ['It squints into a dark, dusty corner.', '🕯️', 'A candle'],
            ['It sighs at a wilted flower in a pot.', '💧', 'Some water']
        ],
        win: 'It looks at the spotless hedgerow, nods, and shakes your hand'
    },
    'Púca': {
        likes: 'sit', dislikes: 'hum', kind: 'spot', swap: true,
        title: 'Guess its shape', clue: 'It never looks the same twice. Learn its eyes, not its coat.',
        how: 'The púca has golden eyes. Watch it, then tap it after everyone changes shape.',
        pic: () => '🐴', shapes: ['🐴', '🐐', '🐇', '🐕', '🐈'], n: 3, tell: 'goldeyes',
        win: 'It turns back into a pony, very impressed'
    },
    'Frostling': {
        likes: 'hum', dislikes: 'sit', kind: 'gift',
        title: 'Play along', clue: 'It wants to play! Work out which game.',
        how: 'It wants to play. What do you do?',
        pairs: [
            ['It packs a snowball and wiggles its eyebrows.', '⚪', 'Throw one back'],
            ['It flops on its back and waves its arms.', '👼', 'Make a snow angel'],
            ['It stacks one snowball on top of another.', '🥕', 'Find a carrot nose'],
            ['It sits at the top of a hill and pats the snow behind it.', '🛷', 'Slide down together'],
            ['It covers its eyes and starts to count.', '🌲', 'Go and hide'],
            ['It sticks out its tongue at the sky.', '❄️', 'Catch a snowflake']
        ],
        win: 'It giggles so much that it snows a little'
    },
    'Yeti': {
        likes: 'carrot', dislikes: 'hum', kind: 'gift',
        title: 'Pack it a picnic', clue: 'Big, gentle, and always hungry. But hungry for what?',
        how: 'What would the yeti like most right now?',
        pairs: [
            ['It hugs itself and shivers.', '🍲', 'Hot soup'],
            ['It fans its face with a huge paw.', '🍧', 'Shaved ice'],
            ['It taps its teeth together: crunch, crunch.', '🥜', 'A bag of nuts'],
            ['It draws a big round cake in the snow.', '🎂', 'A slice of cake'],
            ['It coughs and points at its dry throat.', '🫖', 'A pot of tea'],
            ['It buzzes like a bee and licks its lips.', '🍯', 'A jar of honey']
        ],
        win: 'It rubs its tummy, burps like thunder, and offers you the last bite'
    },
    'Cinder Beetle': {
        likes: 'sit', dislikes: 'hum', kind: 'tune',
        title: 'Tap the glow', clue: 'Its shell glows in a rhythm. Tap it back on the warm stones.',
        how: 'Watch its shell glow, then tap the same pattern on the stones.',
        pads: [['🔥', '#f79a6b'], ['🪨', '#c9beb2'], ['💥', '#f6c65b'], ['🌋', '#e58a94']],
        win: 'Its whole shell lights up like a lantern'
    },
    'Imp': {
        likes: 'carrot', dislikes: 'sit', kind: 'gift',
        title: 'Out-prank it', clue: 'Never get cross with an imp. Join in.',
        how: 'The imp is up to something. What do you do?',
        pairs: [
            ['It hides your hat behind its back.', '🎩', 'Pull out a second hat'],
            ['It makes a truly awful face at you.', '🤪', 'Make a worse one'],
            ['It jumps out and shouts "BOO!"', '😱', 'Pretend to faint'],
            ['It tells you your shoelace is undone.', '👟', 'Check your bare feet'],
            ['It juggles three hot coals to show off.', '👏', 'Clap and cheer'],
            ['It draws a mustache on a lava rock.', '🖍️', 'Add some eyebrows']
        ],
        win: 'It falls off its rock laughing. You\'re officially fun'
    },
    'Shellsprite': {
        likes: 'hum', dislikes: null, kind: 'tune',
        title: 'Hum with its shell', clue: 'Hold its shell to your ear. It hums, and it hopes you\'ll hum back.',
        how: 'Listen to the shell\'s song, then tap it back.',
        pads: [['🐚', '#f7b8c4'], ['🌊', '#93c9f5'], ['🫧', '#b5e6e8'], ['🪸', '#f5a58a']],
        win: 'Its shell rings like a tiny bell'
    },
    'Selkie': {
        likes: 'hum', dislikes: 'sit', kind: 'creep',
        title: 'Meet it halfway', clue: 'Walk down the beach as each wave slides out, never as one rolls in.',
        how: 'Step forward while the wave slides out. Stop when one rolls in.',
        safe: ['🏖️', 'The wave slides out...'], watch: ['🌊', 'A wave rolls in! Wait!'],
        win: 'You meet right where the sand turns wet, and it rests its chin on your knee'
    },
    /* ----- The ten creatures from v2.31.0 ----- */
    'Moonmoth': {
        likes: 'sit', dislikes: null, kind: 'spot',
        title: 'Which moon fluttered?', clue: 'Put out your lantern and wait. One of those moons is a wing.',
        how: 'One of these moons is the Moonmoth. Watch for a flutter, then tap it.',
        pic: () => '🌕', n: 4, tell: 'wobble',
        win: 'It floats down and lands on your sleeve, soft as a sigh'
    },
    'Barghest': {
        likes: 'carrot', dislikes: 'sit', kind: 'gift',
        title: 'Be its best friend', clue: 'It\'s a big scary dog. But mostly, it\'s a dog.',
        how: 'What does the barghest want?',
        pairs: [
            ['It drops a stick on your boot and stares at it.', '🪵', 'Throw the stick'],
            ['It rolls over with all four paws in the air.', '🤚', 'A belly rub'],
            ['It carries over its bowl and turns it upside down.', '🍖', 'Some dinner'],
            ['It tips back its head and waits for you to join in.', '🌕', 'Howl at the moon'],
            ['It pants, with its tongue hanging right out.', '💧', 'A cool drink'],
            ['It yawns and walks in circles on one spot.', '🛏️', 'A soft blanket']
        ],
        win: 'Its tail wags so hard that it knocks over a small tree'
    },
    'Sphinx': {
        likes: 'sit', dislikes: null, kind: 'gift',
        title: 'Answer its riddles', clue: 'Think it through. It loves a clever answer.',
        how: 'Can you answer the sphinx?',
        pairs: [
            ['"What has hands, but can\'t clap?"', '🕰️', 'A clock'],
            ['"What gets wetter the more it dries you?"', '🛁', 'A towel'],
            ['"What has teeth, but never bites?"', '🪮', 'A comb'],
            ['"What has a neck, but no head?"', '🍾', 'A bottle'],
            ['"What goes up, but never comes down?"', '🎂', 'Your age'],
            ['"What has keys, but opens no doors?"', '🎹', 'A piano']
        ],
        win: 'It laughs a deep, dusty laugh and says you may pass. You weren\'t going anywhere, but it\'s nice to know'
    },
    'Griffin': {
        likes: 'sit', dislikes: 'hum', kind: 'creep',
        title: 'Bow to it', clue: 'Good manners: bow when it nods, hold still when it stares.',
        how: 'Bow while the griffin nods. Hold still while it stares.',
        step: '🙇 Bow',
        safe: ['🪶', 'It dips its head...'], watch: ['🦅', 'It\'s staring! Hold still!'],
        win: 'It bows back, very low. You have a friend for life'
    },
    'Pegasus': {
        likes: 'hum', dislikes: 'sit', kind: 'creep',
        title: 'Go for a ride', clue: 'Hold on to the mane when the wind blows, and don\'t look down.',
        how: 'Fly higher while the sky is calm. Hold on when the wind blows.',
        step: '☁️ Fly higher',
        safe: ['🌤️', 'Calm sky...'], watch: ['🌬️', 'A big gust! Hold on!'],
        win: 'You burst out above the clouds, and it whinnies with joy'
    },
    'Snow Lion': {
        likes: 'carrot', dislikes: 'sit', kind: 'tune',
        title: 'Say good morning', clue: 'It says hello with roars and purrs. Say it back the same way.',
        how: 'Listen to its hello, then say it back.',
        pads: [['🦁', '#f2c078'], ['😽', '#f7b8c4'], ['💨', '#bcd3e8'], ['❄️', '#93c9f5']],
        win: 'You roar together, and a little cloud moves out of the way'
    },
    'Crystal Golem': {
        likes: 'hum', dislikes: null, kind: 'spot',
        title: 'Which rock is it?', clue: 'One of those boulders is holding its breath. It can\'t do it for long.',
        how: 'One of these rocks is the Golem. Watch for the one that moves, then tap it.',
        pic: () => '🪨', n: 4, tell: 'wobble',
        win: 'It stands up, delighted, and shows you the flower on its shoulder'
    },
    'Kappa': {
        likes: 'carrot', dislikes: null, kind: 'tune',
        title: 'Bow back politely', clue: 'Copy its bows exactly. It takes manners very seriously.',
        how: 'Watch how the kappa bows, then copy it.',
        pads: [['👈', '#a8dba0'], ['👉', '#93c9f5'], ['🙇', '#f6d365'], ['👏', '#f7b8c4']],
        win: 'It gives you its very best bow and doesn\'t spill a single drop'
    },
    'Kelpie': {
        likes: 'hum', dislikes: 'sit', kind: 'spot', swap: true,
        title: 'Find it in the waves', clue: 'It ducks under a wave and grins. Follow that wave.',
        how: 'The kelpie is hiding under one wave. Watch it, then tap it after the waves move.',
        pic: () => '🌊', hiding: () => art('kelpie'), n: 3, tell: 'peek',
        win: 'It pops up with a splash. You\'re soaked, and it\'s very pleased'
    },
    'Phoenix': {
        likes: 'hum', dislikes: null, kind: 'spot', swap: true,
        title: 'Wait for it to return', clue: 'Don\'t cry when it burns out. Watch which flame it\'s hiding in.',
        how: 'The phoenix is hiding in one flame. Watch it, then tap it after the flames move.',
        pic: () => '🔥', hiding: () => art('phoenix'), n: 3, tell: 'peek',
        win: 'It bursts out of the flame, brand new, and sings you a hello'
    },
    // The legends' puzzle is their feast (js/legends.js), but they have favorites too
    'Dragon': { likes: 'carrot', dislikes: null },
    'Kraken': { likes: 'hum', dislikes: null }
};

/* ----- What you've learned (saved in the journal) ----- */
function cluesFor(name) {
    if (!state.journal.clues) state.journal.clues = {};
    return state.journal.clues[name] || (state.journal.clues[name] = {});
}
function puzzleSolves(name) { return cluesFor(name).solved || 0; }
// 0, 1 or 2: a little harder after your 1st and 3rd solve
function puzzleLevel(name) { const n = puzzleSolves(name); return n >= 3 ? 2 : n >= 1 ? 1 : 0; }

const ACTION_WORDS = { carrot: 'being offered food', sit: 'company that sits still', hum: 'a hummed tune' };

/* ----- Likes, dislikes and repeats -----
   encAct() (js/expeditions.js) asks this before it adds any trust.
   Gives back: mult (how well it works), nerve (extra), and note (what to tell the player). */
function actionTaste(e, name, action) {
    const list = action === 'carrot' ? PUZZLE_RULES.repeatFood : PUZZLE_RULES.repeat;
    e.streak = e.last === action ? (e.streak || 0) + 1 : 0;
    e.last = action;
    const again = list[Math.min(e.streak, list.length - 1)];
    let mult = again, nerve = 0, note = '';
    const P = PUZZLES[name];
    if (P && (P.likes === action || P.dislikes === action)) {
        const loves = P.likes === action;
        mult *= loves ? PUZZLE_RULES.likeMult : PUZZLE_RULES.dislikeMult;
        if (!loves) nerve = PUZZLE_RULES.dislikeNerve;
        const known = cluesFor(name);
        if (!known[action]) {
            known[action] = 1;
            note = loves ? ` <i>📖 New in your journal: it loves ${ACTION_WORDS[action]}!</i>` : ` <i>📖 New in your journal: it doesn't like ${ACTION_WORDS[action]}.</i>`;
        }
    }
    if (e.streak > 0) note += again > 0 ? ' <i>It\'s getting used to that. Try something different.</i>' : ' <i>It\'s bored of that now. Do something else!</i>';
    return { mult, nerve, note };
}
// The small print on an action button, once you know how it feels about it
function tasteTag(name, action, usual) {
    const P = PUZZLES[name];
    if (!P || !cluesFor(name)[action]) return usual;
    return P.likes === action ? '💛 It loves this' : P.dislikes === action ? '💢 Not a fan' : usual;
}

/* ----- The puzzle button in a meeting ----- */
function puzzleButton() {
    const e = exp.enc, P = PUZZLES[exp.D.species];
    if (!P || !P.kind) return '';
    const left = PUZZLE_RULES.tries - (e.tries || 0);
    const why = e.solved ? 'Solved! It had a wonderful time' : left <= 0 ? 'It\'s tired of this game for now'
        : e.fierce ? 'It\'s too upset to play. Calm it first' : P.clue;
    return `<button class="puzzle-btn" onclick="startPuzzle()" ${e.solved || left <= 0 || e.fierce ? 'disabled' : ''}>🧩 ${P.title}<small>${why}</small></button>`;
}

/* ----- Playing -----
   e.puzzle holds the game in progress. renderEncounter() shows puzzlePanel()
   instead of the action buttons while it's there. */
function startPuzzle() {
    const e = exp && exp.enc, P = e && PUZZLES[exp.D.species];
    if (!P || !P.kind || e.puzzle || e.solved || e.fierce || (e.tries || 0) >= PUZZLE_RULES.tries) return;
    const g = e.puzzle = { P, kind: P.kind, level: puzzleLevel(exp.D.species), open: false };
    PUZZLE_KINDS[g.kind].setup(g);
    renderEncounter('');
    PUZZLE_KINDS[g.kind].play(g);
    $('puzzle').scrollIntoView({ block: 'nearest' });
}
function puzzlePanel(g) {
    return `<div class="puzzle" id="puzzle">
        <div class="pz-how">🧩 ${g.P.how}</div>
        <div class="pz-play" id="pz-play">${PUZZLE_KINDS[g.kind].html(g)}</div>
        <div class="pz-say" id="pz-say">&nbsp;</div>
        <button class="pz-quit" onclick="quitPuzzle()">Stop playing</button>
    </div>`;
}
const puzzleOn = g => !!(exp && exp.phase === 'encounter' && exp.enc && exp.enc.puzzle === g && !g.over);
// setTimeout, but only if this same puzzle is still being played
function pzLater(g, ms, fn) { setTimeout(() => { if (puzzleOn(g)) fn(); }, ms); }
function pzSay(text) { const el = $('pz-say'); if (el) el.innerHTML = text; }
function pzShuffle(list) {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}

// Finished: show how it went for a moment, then back to the meeting
function endPuzzle(g, won, say) {
    if (!puzzleOn(g)) return;
    g.over = true;
    pzSay(say || (won ? '✨ Yes!' : '💨 Oops!'));
    $('puzzle').classList.add(won ? 'won' : 'lost');
    playSound(won ? 'unlock' : 'error');
    const e = exp.enc, d = exp;
    setTimeout(() => {
        if (exp !== d || d.enc !== e || e.puzzle !== g) return;
        const trustBefore = e.trust;
        e.puzzle = null;
        e.last = null;
        if (won) {
            const first = !puzzleSolves(d.D.species);
            cluesFor(d.D.species).solved = puzzleSolves(d.D.species) + 1;
            e.solved = true;
            noteRequest('puzzle');      // 📌
            e.trust += PUZZLE_RULES.trust; e.nerve += PUZZLE_RULES.nerve;
            e.msg = `🧩 ${g.P.win}. <b>+${PUZZLE_RULES.trust} trust</b>${first ? ' <i>📖 Its puzzle is in your journal now!</i>' : ''}`;
        } else {
            e.tries = (e.tries || 0) + 1;
            e.nerve += PUZZLE_RULES.missNerve;
            const left = PUZZLE_RULES.tries - e.tries;
            e.msg = `🧩 Not quite. <b>+${PUZZLE_RULES.missNerve} nerve</b> ${left > 0 ? `You can try ${left} more time${left === 1 ? '' : 's'}.` : 'It\'s tired of this game for now.'}`;
        }
        settleEncounter(trustBefore, won ? '' : 'shake');
    }, won ? 900 : 1100);
}
// Stopping costs one try, but doesn't upset it
function quitPuzzle() {
    const e = exp && exp.enc, g = e && e.puzzle;
    if (!g || g.over) return;
    g.over = true;
    e.puzzle = null;
    e.tries = (e.tries || 0) + 1;
    e.msg = '🧩 You stop playing. It doesn\'t mind.';
    renderEncounter('');
}

/* ----- The four kinds of puzzle -----
   setup: choose this round's secret    html: what it looks like    play: start it going */
const PUZZLE_KINDS = {
    tune: {
        setup(g) { g.seq = Array.from({ length: 3 + g.level }, () => rnd(4)); g.at = 0; g.replays = 1; },
        html: g => `<div class="pz-pads">${g.P.pads.map(([icon, color], i) => `<button data-pad="${i}" style="--pad:${color}" onclick="tapPad(${i})" aria-label="Pad ${i + 1}">${icon}</button>`).join('')}</div>`,
        play(g) {
            g.open = false; g.at = 0;
            pzSay('👀 Watch...');
            g.seq.forEach((pad, i) => pzLater(g, 700 + i * 650, () => lightPad(pad)));
            pzLater(g, 700 + g.seq.length * 650, () => {
                g.open = true;
                pzSay(`👉 Your turn! ${g.replays ? '<button class="pz-again" onclick="replayTune()">🔁 Show me again</button>' : ''}`);
            });
        }
    },
    spot: {
        setup(g) {
            g.n = g.P.n + g.level;
            g.real = rnd(g.n);
            g.slot = Array.from({ length: g.n }, (_, i) => i);      // which place each one stands in
            g.shape = Array.from({ length: g.n }, (_, i) => i);
        },
        html: g => `<div class="pz-row">${g.slot.map((s, i) => `<button class="pz-one" data-one="${i}" style="left:${(s + 0.5) * 100 / g.n}%;width:${Math.min(76, 330 / g.n)}px" onclick="tapSpot(${i})" aria-label="Number ${s + 1}"><span class="pz-pic">${spotPic(g, i)}</span>${g.P.hiding && i === g.real ? `<span class="pz-hiding">${g.P.hiding()}</span>` : ''}</button>`).join('')}</div>`,
        play(g) {
            const one = i => document.querySelector(`[data-one="${i}"]`);
            const tell = on => one(g.real).classList.toggle(`tell-${g.P.tell}`, on);
            const ready = () => { g.open = true; pzSay('👉 Which one is it?'); };
            pzSay('👀 Watch closely...');
            if (!g.P.swap) {                       // two quick tells, at times you can't guess
                const ms = 750 - g.level * 130, first = 800 + rnd(900), second = first + ms + 600 + rnd(900);
                [first, second].forEach(at => { pzLater(g, at, () => tell(true)); pzLater(g, at + ms, () => tell(false)); });
                pzLater(g, second + ms + 250, ready);
                return;
            }
            const swaps = 3 + g.level, beat = 720 - g.level * 90;
            pzLater(g, 350, () => tell(true));
            pzLater(g, 2000, () => tell(false));
            for (let k = 0; k < swaps; k++) pzLater(g, 2500 + k * beat, () => {
                // The first swap always moves the real one, so just remembering its place never works
                const a = k === 0 ? g.real : rnd(g.n), b = (a + 1 + rnd(g.n - 1)) % g.n;
                [g.slot[a], g.slot[b]] = [g.slot[b], g.slot[a]];
                [a, b].forEach(i => {
                    one(i).style.left = `${(g.slot[i] + 0.5) * 100 / g.n}%`;
                    one(i).setAttribute('aria-label', `Number ${g.slot[i] + 1}`);
                    if (g.P.shapes) { g.shape[i]++; one(i).firstElementChild.innerHTML = spotPic(g, i); }
                });
                playSound('build');
            });
            pzLater(g, 2500 + swaps * beat + 200, ready);
        }
    },
    creep: {
        setup(g) { g.need = 3 + (g.level > 1 ? 1 : 0); g.steps = 0; g.safe = false; g.stepped = false; },
        html: g => `<div class="pz-look" id="pz-look"></div><div class="pz-dots" id="pz-dots">${'<i></i>'.repeat(g.need)}💛</div>
            <button class="pz-step" onclick="tapStep()">${g.P.step || '👣 Step closer'}</button>`,
        play(g) {
            const turn = safe => {
                g.safe = safe; g.stepped = false; g.since = Date.now();
                const [icon, text] = safe ? g.P.safe : g.P.watch;
                $('pz-look').className = `pz-look ${safe ? 'safe' : 'watch'}`;
                $('pz-look').innerHTML = `<span>${icon}</span>${text}`;
                pzLater(g, safe ? 1500 - g.level * 200 + rnd(900) : 1000 + rnd(1100), () => turn(!safe));
            };
            pzSay('Once each time it\'s safe.');
            turn(false);
        }
    },
    gift: {
        setup(g) { g.need = 2 + (g.level > 1 ? 1 : 0); g.right = 0; g.deck = pzShuffle(g.P.pairs); dealGift(g); },
        html: g => giftHtml(g),
        play(g) { g.open = true; pzSay(`Get ${g.need} right.`); }
    }
};

/* tune */
const PAD_NOTES = [523.25, 659.25, 783.99, 1046.5];      // C, E, G and high C: they sound nice in any order
function playNote(freq) {
    if (!state.soundEnabled) return;
    try {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const osc = audioCtx.createOscillator(), gain = audioCtx.createGain(), now = audioCtx.currentTime;
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
        osc.start(now); osc.stop(now + 0.45);
    } catch (e) { /* no sound on this device: the lights are enough */ }
}
function lightPad(i) {
    const el = document.querySelector(`[data-pad="${i}"]`);
    if (!el) return;
    playNote(PAD_NOTES[i]);
    el.classList.add('lit');
    setTimeout(() => el.classList.remove('lit'), 380);
}
function tapPad(i) {
    const g = exp && exp.enc && exp.enc.puzzle;
    if (!g || g.kind !== 'tune' || !g.open || g.over) return;
    lightPad(i);
    if (i !== g.seq[g.at]) { endPuzzle(g, false, '🎵 That wasn\'t it.'); return; }
    g.at++;
    if (g.at >= g.seq.length) endPuzzle(g, true);
    else pzSay(`🎵 ${g.at} of ${g.seq.length}`);
}
function replayTune() {
    const g = exp && exp.enc && exp.enc.puzzle;
    if (!g || !g.open || g.over || !g.replays) return;
    g.replays--;
    PUZZLE_KINDS.tune.play(g);
}

/* spot */
function spotPic(g, i) { return g.P.shapes ? g.P.shapes[g.shape[i] % g.P.shapes.length] : g.P.pic(); }
function tapSpot(i) {
    const g = exp && exp.enc && exp.enc.puzzle;
    if (!g || g.kind !== 'spot' || !g.open || g.over) return;
    g.open = false;
    document.querySelector(`[data-one="${g.real}"]`).classList.add('real', `tell-${g.P.tell}`);
    endPuzzle(g, i === g.real, i === g.real ? '✨ Found it!' : '👆 It was this one!');
}

/* creep */
function tapStep() {
    const g = exp && exp.enc && exp.enc.puzzle;
    if (!g || g.kind !== 'creep' || g.over) return;
    if (!g.safe) {
        if (Date.now() - g.since < 300) return;      // it only just looked up: that's not your fault
        endPuzzle(g, false, '👀 It saw you move!');
        return;
    }
    if (g.stepped) return;                            // one step each time
    g.stepped = true;
    g.steps++;
    $('pz-dots').children[g.steps - 1].classList.add('on');
    playSound('build');
    if (g.steps >= g.need) endPuzzle(g, true);
    else pzSay('👣 Good! Now wait for the next chance.');
}

/* gift */
function dealGift(g) {
    const card = g.deck.pop();
    g.card = card;
    g.choices = pzShuffle([card, ...pzShuffle(g.P.pairs.filter(p => p !== card)).slice(0, 2)]);
}
function giftHtml(g) {
    return `<div class="pz-ask">${g.card[0]}</div><div class="pz-gifts">${g.choices.map((c, i) => `<button onclick="tapGift(${i})"><span>${c[1]}</span>${c[2]}</button>`).join('')}</div>`;
}
function tapGift(i) {
    const g = exp && exp.enc && exp.enc.puzzle;
    if (!g || g.kind !== 'gift' || g.over || !g.open) return;
    if (g.choices[i] !== g.card) { endPuzzle(g, false, `It wanted: ${g.card[1]} ${g.card[2]}`); return; }
    g.right++;
    if (g.right >= g.need) { endPuzzle(g, true); return; }
    playSound('coin');
    dealGift(g);
    $('pz-play').innerHTML = giftHtml(g);
    pzSay(`✨ Yes! ${g.right} of ${g.need}. And now?`);
}

/* ----- The journal page ----- */
function puzzleNote(name) {
    const P = PUZZLES[name];
    if (!P) return '';
    const known = cluesFor(name);
    const words = { carrot: '🍽️ Food', sit: '🤫 Sitting still', hum: '🎵 Humming' };
    const chip = (icon, label, key) => !key ? '' : known[key] ? `<span>${icon} ${label}: ${words[key]}</span>` : `<span class="unknown">${icon} ${label}: ???</span>`;
    const n = puzzleSolves(name);
    const puzzle = !P.kind ? '' : n ? `<span class="solved">🧩 ${P.title}: solved${n > 1 ? ` ${n} times` : ''}</span>` : '<span class="unknown">🧩 Puzzle: ???</span>';
    return `<div class="j-needs j-clues">${chip('💛', 'Loves', P.likes)}${chip('💢', 'Dislikes', P.dislikes)}${puzzle}</div>`;
}
function puzzleProgressText() {
    const all = Object.keys(PUZZLES).filter(n => PUZZLES[n].kind);
    return `🧩 ${all.filter(n => puzzleSolves(n)).length} of ${all.length} puzzles solved`;
}
