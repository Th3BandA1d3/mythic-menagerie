/* The style guide (STYLE-GUIDE.md) as numbers, so check-style.js can test every creature.
   Change a rule here and in STYLE-GUIDE.md together. */
const STYLE_RULES = {
    cute: {
        outlines: ['#2b2140'],
        stroke: [2, 2.5],              // allowed outline widths (min, max)
        fillPrefix: 'url(#v-',          // shaded colors come from index.html
        height: [48, 62],               // the Idle pose's longer side (height, or width for low wide creatures), in 64-grid units
        feetY: [58, 63],                // where the lowest point sits
    },
    realistic: {
        outlines: ['#3a2416', '#2c1d18', '#3a2238', '#2c2416', '#1f3550', '#2a1712', '#123c3a'],   // add a new warm dark here when a creature needs one
        stroke: [1.4, 1.9],
        fillPrefix: 'url(#r-',
        height: [48, 62],
        feetY: [58, 63],
    },
    moves: ['Idle', 'Walk', 'Run'],     // plus each creature's own special
    views: ['front', 'side', 'back'],
    framesPerMove: 4,
};

// Adult sizes, in PEOPLE tall (1 = a guest). The game uses these now: keep them the same as
// CREATURE_SIZES in js/data.js (that table is the one the game reads). Age scales are still planned.
const CREATURE_SIZE = {
    gnome: 0.5, fairy: 0.5, mushling: 0.5, wisp: 0.5, skink: 0.5, shellsprite: 0.5, hob: 0.5, kappa: 0.5,
    jackalope: 0.75, cinderbeetle: 0.75, frostling: 0.75, imp: 0.75, miragefox: 0.75,
    dryad: 1.0, selkie: 1.0, puca: 1.0, phoenix: 1.0, moonmoth: 1.0, barghest: 1.0,
    unicorn: 1.6, yeti: 1.6, centaur: 1.6,
    snowlion: 1.6, griffin: 1.6, kelpie: 1.6, sphinx: 1.6, golem: 1.6, pegasus: 1.6,
    dragon: 3, kraken: 3,
};
const AGE_SCALE = { baby: 0.3, child: 0.5, teen: 0.75, adult: 1.0 };

if (typeof module !== 'undefined') module.exports = { STYLE_RULES, CREATURE_SIZE, AGE_SCALE };
