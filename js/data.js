/* =========================================================================
   MYTHIC MENAGERIE DATA
   The game's lists and numbers: creatures, tools, prices, crops, places to
   explore and balance rules. No game logic lives here, just data, so this is
   the place to tune the game: change one number at a time and play-test.

   index.html loads this file BEFORE the main game script, so everything
   here is ready when the game starts. (Names made with "const" at the top
   of a plain <script> file are shared with every script on the page.)
   ========================================================================= */

/* ----- GAME SETTINGS: map size, tools, prices, rules, saving, version, creatures ----- */

const TILE = 40;                         // pixel size of a square before zooming (matches --tile in CSS)
// Older parks were 20 x 15 (SMALL_MAP), then 32 x 22 once the "new land" opened (BIG_MAP),
// then 32 x 29 split into park areas (OLD_FULL_MAP, v2.11 to v2.27).
// In v2.28 a ring of expansion land was added all around the outside, so the map
// grew to 44 x 40 and every old square moved MAP_SHIFT squares right and down.
const SMALL_MAP = { w: 20, h: 15 };
const BIG_MAP = { w: 32, h: 22 };
const OLD_FULL_MAP = { w: 32, h: 29 };
const MAP_SHIFT = { x: 5, y: 5 };        // how far the old map moved (the width of the new ring on the left and top)
const FULL_MAP = { w: 44, h: 52 };       // 5 new columns on the left, 7 on the right; 5 new rows on top, 6 at the bottom,
                                         // and (v2.29) 12 more rows at the very bottom for the Homestead valley
// v2.29: the Homestead farmyard sits on the park map. Its top-left square is here,
// and it covers HOMESTEAD.w x HOMESTEAD.h squares (see js/homestead.js)
const HOME_ORIGIN = { x: 14, y: 40 };
// 🛤️ The Farm Lane (v2.29.0): a dirt track from the park down to the farmyard, always yours.
// It runs down column x 4 (just left of the old map) from beside the gate, then right along
// row y 43 into the farmyard's path. Only the Keeper (and robots) use it; guests stay on paths.
const LANE = { x: 4, top: 13, row: 43, end: { x: 13, y: 43 } };
let GRID_SIZE = { ...FULL_MAP };
// A square on the pre-v2.28 map, moved to where it is now
const shiftPos = p => ({ x: p.x + MAP_SHIFT.x, y: p.y + MAP_SHIFT.y });

/* ----- Park areas (see js/areas.js) -----
   stars/deed = what you need to buy it, clear = the total cost of clearing all its brush
   next  = you must own one of these first (areas join up like puzzle pieces)
   sign  = the square its signpost stands on
   parent = (expansions only) the area this is an expansion of. You must own it first.
   The map (x across, y down):
             x 0-4 | x 5-14  x 15-24 | x 25-36                | x 37-43
     y 0-4   Greenhollow Heights     | Frostpeak Ridge ------------------
     y 5-19  Green-| Greenhollow     | Frostpeak (top) /      | Frostpeak Ridge
             hollow| (the start)     | Cinder Flats (below)   |----------
     y 20-26 Fields| Sandy  | Moss-  |                        | Cinder Caldera
             Sunbaked Rise   glen    |                        |----------
     y 27-33 Wild  | Wild Meadow     | Saltglass Shore        | Saltglass Reach
     y 34-39 Meadow South | Deepwood | Saltglass Reach ------------------
     y 40-51 Lanternfield | 🏡 The Homestead farmyard (x 14-29) | Orchard Hill  */
const AREAS = {
    greenhollow: { name: 'Greenhollow Meadow', icon: '🌳', terrain: 'meadow', stars: 0, deed: 0, clear: 0, next: [], sign: { x: -1, y: -1 },
                   cover: 'brush', good: 'the starters, Unicorns and Centaurs' },
    sandy:      { name: 'Sandy Hollow', icon: '🏜️', terrain: 'sand', stars: 2.0, deed: 3000, clear: 2000, next: ['greenhollow'], sign: { x: 9, y: 23 },
                  cover: 'dry scrub and rocks', good: 'Dunes creatures' },
    grove:      { name: 'Mossglen Grove', icon: '🍄', terrain: 'forest', stars: 2.5, deed: 5000, clear: 3000, next: ['greenhollow'], sign: { x: 19, y: 23 },
                  cover: 'old stumps and ferns', good: 'Woods creatures' },
    wildmeadow: { name: 'Wild Meadow', icon: '🌾', terrain: 'meadow', stars: 3.0, deed: 8000, clear: 4000, next: ['sandy', 'grove'], sign: { x: 14, y: 30 },
                  cover: 'tall brambles', good: 'big meadow pens and Centaurs' },
    frostpeak:  { name: 'Frostpeak Slopes', icon: '❄️', terrain: 'snow', stars: 3.0, deed: 10000, clear: 6000, next: ['greenhollow'], sign: { x: 30, y: 9 },
                  cover: 'snowy boulders', good: 'Yetis and snow creatures' },
    cinder:     { name: 'Cinder Flats', icon: '🔥', terrain: 'ember', stars: 3.5, deed: 15000, clear: 8000, next: ['greenhollow'], sign: { x: 30, y: 21 },
                  cover: 'heaps of ash', good: 'Imps, fire creatures, and one day a Dragon' },
    saltglass:  { name: 'Saltglass Shore', icon: '🌊', terrain: 'shore', stars: 4.0, deed: 25000, clear: 15000, next: ['cinder', 'wildmeadow'], sign: { x: 30, y: 30 },
                  cover: 'driftwood and kelp', good: 'sea creatures' },

    /* Expansions (v2.28): the outer ring. Each one makes an area bigger, with the same ground. */
    hollownorth: { name: 'Greenhollow Heights', icon: '⛰️', parent: 'greenhollow', terrain: 'meadow', stars: 1.5, deed: 2000, clear: 1500, next: ['greenhollow'], sign: { x: 12, y: 2 },
                   cover: 'gorse and hilltop stones', good: 'more pens for your starters' },
    hollowwest:  { name: 'Greenhollow Fields', icon: '🌼', parent: 'greenhollow', terrain: 'meadow', stars: 1.5, deed: 2000, clear: 1200, next: ['greenhollow'], sign: { x: 2, y: 16 },
                   cover: 'thistles and hedgerows', good: 'more pens for your starters' },
    sandywest:   { name: 'Sunbaked Rise', icon: '🌵', parent: 'sandy', terrain: 'sand', stars: 2.5, deed: 3500, clear: 1200, next: ['sandy'], sign: { x: 2, y: 23 },
                   cover: 'dry scrub and rocks', good: 'more Dunes creatures' },
    meadowsouth: { name: 'Wild Meadow South', icon: '🌻', parent: 'wildmeadow', terrain: 'meadow', stars: 3.0, deed: 6000, clear: 3000, next: ['wildmeadow'], sign: { x: 9, y: 36 },
                   cover: 'tall brambles', good: 'roomy meadow pens' },
    deepwood:    { name: 'Mossglen Deepwood', icon: '🌲', parent: 'grove', terrain: 'forest', stars: 3.0, deed: 6000, clear: 2500, next: ['wildmeadow'], sign: { x: 19, y: 36 },
                   cover: 'old stumps and ferns', good: 'more Woods creatures' },
    frostridge:  { name: 'Frostpeak Ridge', icon: '🏔️', parent: 'frostpeak', terrain: 'snow', stars: 3.5, deed: 12000, clear: 6000, next: ['frostpeak'], sign: { x: 31, y: 2 },
                   cover: 'snowy boulders', good: 'more snow creatures' },
    caldera:     { name: 'Cinder Caldera', icon: '🌋', parent: 'cinder', terrain: 'ember', stars: 4.0, deed: 14000, clear: 6000, next: ['cinder'], sign: { x: 40, y: 21 },
                   cover: 'heaps of ash', good: 'more fire creatures' },
    // The Homestead valley (v2.29): the farmyard itself is always yours; the land on each side can be bought
    homestead:   { name: 'The Homestead', icon: '🏡', terrain: 'meadow', stars: 0, deed: 0, clear: 0, next: [], sign: { x: -1, y: -1 },
                   cover: 'weeds', good: 'crops, fruit trees and your cottage' },
    lane:        { name: 'Farm Lane', icon: '🛤️', terrain: 'meadow', stars: 0, deed: 0, clear: 0, next: [], sign: { x: -1, y: -1 },
                   cover: 'weeds', good: 'walking between the park and the farm' },
    lanternfield: { name: 'Lanternfield Pasture', icon: '🏮', parent: 'homestead', terrain: 'meadow', stars: 2.0, deed: 4000, clear: 2500, next: ['homestead'], sign: { x: 7, y: 45 },
                   cover: 'long grass and old fence posts', good: 'pens beside your farm' },
    orchardhill: { name: 'Orchard Hill', icon: '🍎', parent: 'homestead', terrain: 'meadow', stars: 2.5, deed: 5000, clear: 3000, next: ['homestead'], sign: { x: 36, y: 45 },
                   cover: 'wild apple scrub', good: 'pens beside your farm' },
    saltreach:   { name: 'Saltglass Reach', icon: '🐚', parent: 'saltglass', terrain: 'shore', stars: 4.5, deed: 20000, clear: 9000, next: ['saltglass'], sign: { x: 40, y: 32 },
                   cover: 'driftwood and kelp', good: 'big lagoons for sea creatures' }
};
const AREA_ORDER = ['sandy', 'grove', 'wildmeadow', 'frostpeak', 'cinder', 'saltglass',              // cheapest first
                    'hollowwest', 'hollownorth', 'lanternfield', 'orchardhill', 'sandywest', 'meadowsouth', 'deepwood', 'frostridge', 'caldera', 'saltreach'];
const AREA_CLEARING = { stardustChance: 0.08 };
// 🎨 Change an area's ground for a fee (v2.28.0): perSquare x the area's squares, never less than min
const BIOME_CHANGE = {
    perSquare: 20, min: 1000,
    grounds: ['meadow', 'sand', 'forest', 'snow', 'ember', 'shore'],
    good: { meadow: 'meadow creatures', sand: 'Dunes creatures', forest: 'Woods creatures',
            snow: 'snow creatures', ember: 'fire creatures', shore: 'sea creatures' }
};    // about 1 cleared square in 12 turns up stardust
// Robots unlock when all 4 starter species are fenced in AND you've earned this much
// in total (every dollar ever earned counts, even if you've spent it since).
const ROBOT_UNLOCK_EARNINGS = 30000;
/* ⛩️ The Park Entrance sits on the left edge of the map (v2.39.0), the same row
   as before. A short path, the "gate walk", runs from it to where the gate used
   to be (OLD_ENTRANCE_POS). The gate walk's squares are always yours (see areaOf
   in js/areas.js). The entrance can't be moved or removed. Older parks have
   their gate moved out to the edge when they load (placeEntranceAtEdge in js/park.js),
   and ENTRANCE_POS is updated to wherever the gate really is. */
const OLD_ENTRANCE_POS = shiftPos({ x: 0, y: 7 });  // where the gate stood from v2.28 to v2.38
const ENTRANCE_POS = { x: 0, y: OLD_ENTRANCE_POS.y }; // x and y get updated when a park loads

const TOOLS = {
    fence:  { name: 'Fence',        cost: 10,    icon: '🧱', art: 'fence' },
    pengate: { name: 'Gate',         cost: 40,    icon: '🚪', art: 'pengate' },   // a door in a fence that only robots use
    path:   { name: 'Path',         cost: 5,     icon: '🛤️', art: 'path' },
    food:   { name: 'Food',         cost: 25,    icon: '🍎', art: 'food' },
    meat:   { name: 'Meat',         cost: 40,    icon: '🍖', art: 'meat' },     // also a trough, but full of meat
    pond:   { name: 'Pond',         cost: 30,    icon: '💧', art: 'pond' },     // drinking water (paint several squares for a bigger pond)
    restroom: { name: 'Restroom',   cost: 150,   icon: '🚻', art: 'restroom' },
    incubator: { name: 'Incubator', cost: 400,   icon: '🥚', art: 'incubator' },   // keeps captive-bred eggs warm
    snackcart: { name: 'Snack cart', cost: 300,  icon: '🍦', art: 'snackcart' },   // shops: put next to a path (see SHOPS)
    souvenir:  { name: 'Gift stand', cost: 500,  icon: '🎁', art: 'giftstand' },
    farmstand: { name: 'Farm stand', cost: 400,  icon: '🧺', art: 'farmstand' },
    flowers: { name: 'Flowers',     cost: 40,    icon: '🌷', art: 'flowerbed' },   // decorations: guests walking past cheer up (see DECOR)
    bench:   { name: 'Bench',       cost: 70,    icon: '🪑', art: 'bench' },
    lamppost: { name: 'Lamp',       cost: 90,    icon: '🏮', art: 'lamppost' },
    statue:  { name: 'Statue',      cost: 450,   icon: '🗿', art: 'statue' },
    thunderjaw: { name: 'Thunderjaw', cost: 1500, icon: '🦖', art: 'thunderjaw' },
    fernstatue: { name: 'Statue of Fern', cost: 0, icon: '🌿', art: 'fernstatue' },   // a gift: finish all of Fern's lessons (js/story.js)   // needs all 6 ancient bones (js/finds.js)
    // Pen props (habitat dressing): put them INSIDE a pen. Creatures from the right biome love them (see DRESSING)
    hollowlog:  { name: 'Hollow log',    cost: 50, icon: '🪵', art: 'log' },
    shroomring: { name: 'Mushroom ring', cost: 80, icon: '🍄', art: 'shroomring' },
    sunrock:    { name: 'Basking rock',  cost: 60, icon: '🪨', art: 'rock' },
    snowpine:   { name: 'Snowy pine',    cost: 90, icon: '🌲', art: 'snowpine' },
    lavarock:   { name: 'Lava rock',     cost: 90, icon: '🌋', art: 'lavarock' },
    bigshell:   { name: 'Giant shell',   cost: 90, icon: '🐚', art: 'bigshell' },
    clear:  { name: 'Clear',        cost: 0,     icon: '🧹', art: 'clear' },
    relocate: { name: 'Relocate',   cost: 0,     icon: '📦', art: 'relocate' },   // pick something up and set it down somewhere else, free (v2.39.0)
    worker: { name: 'Robot',        cost: 10000, icon: '🤖', art: 'robot' }
};

// Tools you can drag your finger to "paint" with. Everything else is tap-to-place.
const PAINT_TOOLS = ['fence', 'path', 'pond', 'clear', 'flowers'];

// Decorations: a guest on a path within `range` squares cheers up once per visit for each kind.
// Lamps cheer guests up more at night. Decorations block walking (like a restroom).
const DECOR = {
    range: 2,
    flowers:  { mood: 3, note: '🌷', say: 'Ooh, pretty flowers!' },
    bench:    { mood: 5, note: '😌', say: 'A bench! My feet needed that.' },
    lamppost: { mood: 3, night: 7, note: '✨', say: 'The lamps make it so cozy at night.' },
    statue:   { mood: 9, note: '📸', say: 'Quick, take my picture with the statue!' },
    thunderjaw: { mood: 14, note: '🦖', say: 'Look at the size of those teeth!' },
    fernstatue: { mood: 15, note: '🌿', say: 'That\'s Fern! She brought this whole place back.' }
};
const DECOR_TYPES = ['flowers', 'bench', 'lamppost', 'statue', 'thunderjaw', 'fernstatue'];

// Hidden finds ✨ (see js/finds.js)
const FINDS = {
    boneZones: ['dunes', 'cinder'], boneChance: 0.35, bonesNeeded: 6,
    litterStardust: 0.02,            // about 1 in 50 litter piles sparkles
    starbloomCost: 50, starbloomBoost: 1.2, starbloomRange: 3,
    orbBase: 0.01, orbRamp: 0.0015, orbSureBy: 80,    // chance per farmyard clear, rising; certain by the 80th
    title: 'Keeper of Wonders'
};

// Habitat dressing: each prop KIND in a pen that a creature's biome loves adds
// `bonus` to its appeal (tips and stars), up to `maxKinds` kinds.
const DRESSING = {
    bonus: 0.10, maxKinds: 2,
    hollowlog:  { biomes: ['meadow', 'woods'] },
    shroomring: { biomes: ['woods', 'meadow'] },
    sunrock:    { biomes: ['dunes', 'cinder'] },
    snowpine:   { biomes: ['frostpeak'] },
    lavarock:   { biomes: ['cinder'] },
    bigshell:   { biomes: ['coast'] }
};
const DRESSING_TYPES = ['hollowlog', 'shroomring', 'sunrock', 'snowpine', 'lavarock', 'bigshell'];
// Shops next to a path: a guest walking right past may buy something, once per shop kind per visit.
// price: base + perStar x your star rating.  Snacks cheer guests up but make litter.
// The farm stand sells crops from your pantry at `markup` x their sell price (nothing in the pantry = no sale).
const SHOPS = {
    snackcart: { chance: 0.35, base: 4,  perStar: 1.5, mood: 4, note: '🍦', litter: 0.4 },
    souvenir:  { chance: 0.40, base: 10, perStar: 4,   minMood: 55, note: '🎁' },
    farmstand: { chance: 0.40, markup: 1.5, note: '🧺', sells: ['berry', 'carrot', 'melon', 'oats', 'honey', 'frostroot', 'soy', 'dewpea', 'lanternfruit'] }
};
const SHOP_TYPES = ['snackcart', 'souvenir', 'farmstand'];
// 🧰 Build menu groups. Each one gets an icon on the left side of the map;
// tapping it shows only that group's tools in the bottom bar (tap it again to tuck the bar away).
// tools: 'creatures' means "every creature in CREATURES". Clear isn't in a group: it has its own side button.
const TOOL_GROUPS = [
    { id: 'pens',      name: 'Paths & pens', art: 'fence',     tools: ['path', 'fence', 'pengate', 'pond', 'food', 'meat'] },
    { id: 'creatures', name: 'Creatures',    art: 'jackalope', tools: 'creatures' },
    { id: 'guests',    name: 'Guest stops',  art: 'snackcart', tools: ['restroom', ...SHOP_TYPES] },
    { id: 'decor',     name: 'Decorations',  art: 'flowerbed', tools: DECOR_TYPES },
    { id: 'props',     name: 'Pen props',    art: 'log',       tools: DRESSING_TYPES },
    { id: 'care',      name: 'Care',         art: 'incubator', tools: ['incubator', 'worker'] }
];
// Compost: every few trough refills (pen chores) make 1 compost. Planting uses 1 automatically: that crop grows faster.
const COMPOST = { refillsPer: 3, growBoost: 1.25 };
// 📦 Things the Relocate tool can pick up (plus every shop, decoration and pen prop).
// The Park Entrance is missing on purpose: it always stays on the edge of the park.
const MOVABLE_TYPES = ['fence', 'pengate', 'path', 'food', 'pond', 'restroom', 'incubator', 'tent', 'cottage'];
// Anything that sits on a square and blocks walking: shops, decorations and pen props
function isProp(type) { return !!(SHOPS[type] || DECOR[type] || (DRESSING[type] && type !== 'bonus' && type !== 'maxKinds')); }

// Tile types that block creatures (and stop the "is this pen closed?" flood fill)
// ('brush' isn't a wall: a pen that reaches brush isn't closed, like the old map edge)
const WALL_TYPES = ['fence', 'pengate', 'path', 'entrance', 'restroom', 'tent', 'incubator', 'cottage'];
// Walls that guests walk on: a patch of grass boxed in by these is NOT a pen (v2.24.0).
// Before, the plaza between paths counted as a pen, so escaped creatures "lived" there.
const OPEN_WALLS = ['path', 'entrance'];

/* ----- Guest & restroom balance -----
   Tweak these numbers to make the park easier or harder. */
/* ----- Money & stars balance (v2.5) -----
   Tuned so a starter park makes roughly $800-1,200 profit a day, and the
   new land arrives after a couple of hours of play, not 30 minutes. */
const ECONOMY = {
    ticketBase: 4,          // ticket price = ticketBase + ticketPerStar x stars
    ticketPerStar: 2,
    spawnBase: 0.06,        // chance each second that a guest arrives...
    spawnPerStar: 0.025,    // ...plus this much per star
    tipRate: 0.12,          // tip = appeal x tipRate (x mood and robot bonuses)
    tipMin: 1,
    // Stars from creatures: happy appeal counts with diminishing returns, plus variety
    appealStars: 1.6,       // the most stars appeal alone can give
    appealScale: 250,       // how much happy appeal it takes to get most of the way there
    varietyStar: 0.2,       // each different species that's happy adds this
    varietyMax: 1.5
};

// Guest wishes 💭: some guests arrive hoping to see one creature.
// Show them a happy one and they tip big. Wishing for one you don't have yet
// is a hint about where to look in the Wildlands (never a penalty).
const WISHES = {
    chance: 0.25,          // share of guests who arrive with a wish
    ownedShare: 0.65,      // how often the wish is for a creature already in your park
    tipMult: 3,            // a granted wish pays this many times the normal tip
    mood: 15,              // ...and cheers the guest up this much
    hintEveryMs: 60000     // at most one "a guest hoped to see..." hint a minute
};

// Park events 📰 (see js/events.js). The visiting critic:
const EVENTS = {
    firstCriticIn: 2,          // days after the park opens
    criticEvery: 7,            // days between visits
    criticArrives: 0.25,       // how far through the day they walk in (0.25 = mid-morning)
    criticSteps: 45,           // how long they stay (a normal guest: 18-32)
    varietyFor: 5,             // happy species for full marks on variety
    criticPrize: [0, 0, 0, 800, 2500, 6000],   // prize money by stars (index = stars)
    buzzAt: 4, buzzDays: 3, buzzSpawn: 1.3     // 4+ stars: 30% more guests for 3 days
};

const GUEST_RULES = {
    startMood: 60,          // 0 = furious, 100 = delighted
    needRestroomAt: 60,     // bladder level when a guest starts looking for a restroom
    happyCreature: +10,     // seeing a fed, fenced-in creature
    hungryCreature: -4,     // seeing a creature that's starving
    looseCreature: -25,     // seeing an escaped creature!
    cleanRestroom: +8,      // restroom under 35% dirty
    messyRestroom: -6,      // 35-70% dirty
    filthyRestroom: -22,    // over 70% dirty
    filthySmell: -2,        // each second spent walking right past a filthy restroom
    noRestroom: -1.5,       // each second a guest is desperate with nowhere to go
    bored: -0.5,            // each second after 15 seconds without seeing a creature
    leaveWhenMoodBelow: 15, // guests this grumpy storm out early
    viewRange: 3,           // how many squares away a guest can see a creature in daylight
    viewRangeNight: 2,      // ...and after dark, when it's harder to see
};

/* ----- Food -----
   Every trough holds one kind of food. Plant-eaters want fruit, and the fierce
   creatures (Yeti, Imp, Dragon) only eat meat. An empty trough stays where it is
   until you (or a Feed robot) refill it. */
const FOODS = {
    fruit: { tool: 'food', name: 'fruit', icon: '🍎', art: 'apple' },
    meat:  { tool: 'meat', name: 'meat',  icon: '🍖', art: 'drumstick' }
};
const TROUGH_LOW = 40;      // Feed robots top up troughs below this % when they're not busy
const RESTROOM_DIRT_PER_USE = 2;     // 35 visits takes a restroom from spotless to filthy (70%)
const AUTOSAVE_SECONDS = 20;

// The three robot jobs: what the switch says, and the bubble over the robot's head
const ROBOT_JOBS = {
    feed:   { label: '🍎 Feed',   icon: '🍎', color: '#ff6b5a' },   // color = the robot's chest light
    clean:  { label: '🧽 Clean',  icon: '🧽', color: '#3ab7ff' },
    ranger: { label: '🛡️ Ranger', icon: '🛡️', color: '#f2b84b' },
    // Only robots with the Multitask upgrade get this button (needs = which upgrade)
    multi:  { label: '🔀 Both',   icon: '🔀', color: '#9b6bff', needs: 'multi' }
};

/* ----- Robot upgrades -----
   Bought one robot at a time in the 🤖 Robots panel. Each one is a one-time cost. */
const ROBOT_UPGRADES = {
    fast:  { name: '⚡ Turbo Wheels', cost: 3000, what: 'moves 2 squares a second instead of 1' },
    multi: { name: '🔀 Multitask',    cost: 6000, what: 'unlocks the 🔀 Both job: feeds AND cleans' }
};

/* ----- Litter -----
   Guests sometimes drop trash on paths. Walking through it makes them grumpy,
   and it pulls down the Facilities part of the ⭐ rating. Tap it, or let a
   🧽 Clean robot pick it up. */
const LITTER_RULES = {
    dropChance: 0.015,      // chance each second that a guest drops something
    grumpyDropChance: 0.04, // ...when their mood is under 40 (grumpy guests care less)
    maxPerSquare: 3,        // a path square can hold at most this many pieces
    walkThrough: -2,        // mood change for each second spent on a littered square
    ratingPerPiece: 0.04,   // how much each piece lowers the Facilities rating...
    ratingMax: 0.4          // ...up to this much at most
};

/* ----- Breakouts -----
   Strong creatures build up "stress" (0-100) when they're starving or uncomfortable.
   At 100 they smash a fence and escape! */
const STRESS_RULES = {
    starving: 2.5,      // per second while hunger is 90 or more
    uncomfortable: 1,   // per second while the pen is cramped or the wrong ground
    calm: -3,           // per second when everything is fine
    showAt: 60,         // a 😤 bubble warns you from here
    sedateSeconds: 45,  // how long a recaptured creature dozes (time to fix the fence!)
    captureFee: 0.1     // recapturing by hand costs 10% of the creature's price
};

// Each robot gets a name so you can tell them apart in the Robots panel
const ROBOT_NAMES = ['Bolt', 'Sprocket', 'Gizmo', 'Widget', 'Rivet', 'Pixel', 'Cog', 'Zap', 'Dynamo', 'Beep'];
const SAVE_KEY = 'mythic-menagerie-save-v1';   // never rename: it would lose everyone's park
/* SAVE_VERSION is the "shape" of the save. When a saved field has to change
   shape, add 1 here and add a step to SAVE_UPGRADES (see SAVING & LOADING). */
const SAVE_VERSION = 8;

/* ----- Version & dev menu -----
   GAME_VERSION shows at the bottom of the main menu. Bump it when you release,
   and bump the matching ?v= numbers on the css/js links in index.html too.
   The dev menu opens when you tap the version 7 times and type the passcode.
   The passcode itself is NOT in this file (anyone can read a website's code).
   We keep a SHA-256 "fingerprint" of SALT + passcode instead: the game
   fingerprints what you type and checks that the two match.
   To change the passcode, run this in a terminal and paste the result below:
       printf '%s' 'mythic-menagerie:NEWCODE' | sha256sum
   (A short code could still be guessed by a determined person, so this is
   a lock for curious players, not real security.) */
const GAME_VERSION = 'v2.39.0';
const DEV_TAPS_NEEDED = 7;
const DEV_PASSCODE_SALT = 'mythic-menagerie:';
const DEV_PASSCODE_HASH = 'f2bec920ee5c03df84ff860ee941bee40a80d104a48395678b33643d4f826ef1';

/* Every creature in the game.
   upkeep  = dollars charged once per in-game day (at dawn)
   minPen  = how many squares its pen needs (counting the creature's own square)
   habitat = the ground it needs: 'any', 'snow' or 'ember' (and 'meadow' = normal grass)
   unlock  = what you need before you can buy one (null = available from the start)
             stars: park rating, guests: total visitors ever, area: a park area you must own
   hatch   = seconds its egg takes to hatch
   strong  = true if it's big enough to smash a fence when stressed
   art     = which drawing to use: a sprite in sprites/creatures/ (older creatures also have a
             <symbol id="art-..."> in index.html; newer ones get theirs made by js/rig-sprites.js)
   egg     = [shell color, spot color] for its egg
   emoji   = still used in little text messages
   diet    = 'meat' for meat-eaters (everyone else eats fruit)

   New in v2.6.3, for the field journal and the Wildlands (the game doesn't use them yet):
   biome          = where it lives in the wild: 'meadow', 'dunes', 'woods', 'frostpeak', 'cinder' or 'coast'
   tier           = when players meet it: 'starter', 'early', 'mid', 'late' or 'legend'
   favoriteBait   = the food that calms it best (a crop or recipe key)
   activeAt       = when it's out in the wild: 'any', 'day', 'dusk' or 'night'
   companionSkill = how it helps calm a fierce creature when it comes along (null = none yet)
   lore           = Fern's line for its journal page */
const CATCHES_TO_BUY = 3;    // catch this many of a wild species before the shop sells it

const CREATURES = [
    { name: 'Gnome',     cost: 600,  emoji: '🧙', art: 'gnome',     egg: ['#fff3d6', '#e5484d'], appeal: 12,  upkeep: 170,  minPen: 4,  habitat: 'any', unlock: { firstCatch: true }, hatch: 8, strong: false,
      biome: 'meadow', tier: 'starter', favoriteBait: 'berry', activeAt: 'day', companionSkill: 'shareFood', lore: 'Fern says: a gnome will weed your whole garden for one ripe moonberry.' },
    { name: 'Jackalope', cost: 900,  emoji: '🐇', art: 'jackalope', egg: ['#f3dcc0', '#b5804b'], appeal: 18,  upkeep: 270,  minPen: 6,  habitat: 'any', unlock: { caught: 'Jackalope', count: CATCHES_TO_BUY }, hatch: 10, strong: false,
      biome: 'dunes', tier: 'starter', favoriteBait: 'carrot', activeAt: 'any', companionSkill: 'decoy', lore: 'Fern says: sit still, and its curiosity does the rest.' },
    { name: 'Fairy',     cost: 1500,  emoji: '🧚', art: 'fairy',     egg: ['#ffe6f5', '#ff7ac8'], appeal: 30,  upkeep: 405,  minPen: 6,  habitat: 'any', unlock: { caught: 'Fairy', count: CATCHES_TO_BUY }, hatch: 15, strong: false,
      biome: 'woods', tier: 'starter', favoriteBait: 'honey', activeAt: 'any', companionSkill: 'lullaby', lore: 'Fern says: hum softly. Fairies can\'t resist a tune.' },
    // Early creatures (v2.12.0): befriend 3 in the Wildlands before the shop sells them
    { name: 'Glassback Skink', cost: 1100, emoji: '🦎', art: 'skink', egg: ['#f6dca8', '#6fd6e8'], appeal: 22, upkeep: 300, minPen: 6, habitat: 'sand', unlock: { caught: 'Glassback Skink', count: CATCHES_TO_BUY }, hatch: 12, strong: false,
      biome: 'dunes', tier: 'early', favoriteBait: 'carrot', activeAt: 'day', companionSkill: null, lore: 'Fern says: it basks on warm stones. Its back glows like a window at sunset.' },
    { name: 'Mushling', cost: 1000, emoji: '🍄', art: 'mushling', egg: ['#fff1dc', '#e5484d'], appeal: 20, upkeep: 280, minPen: 4, habitat: 'forest', unlock: { caught: 'Mushling', count: CATCHES_TO_BUY }, hatch: 12, strong: false,
      biome: 'woods', tier: 'early', favoriteBait: 'honey', activeAt: 'any', companionSkill: null, lore: 'Fern says: if you trip over a mushroom that says "oof", say sorry.' },
    { name: 'Wisp', cost: 1300, emoji: '✨', art: 'wisp', egg: ['#d9fff6', '#3fbfb0'], appeal: 26, upkeep: 350, minPen: 6, habitat: 'forest', unlock: { caught: 'Wisp', count: CATCHES_TO_BUY }, hatch: 14, strong: false,
      biome: 'woods', tier: 'early', favoriteBait: 'honey', activeAt: 'dusk', companionSkill: null, lore: 'Fern says: wisps only come out at dusk. Follow the light, but never too fast.' },
    // Mid creatures (v2.12.1): Explorer rank 4, and rarer than the zone's own species
    { name: 'Mirage Fox', cost: 2600, emoji: '🦊', art: 'miragefox', egg: ['#f8d9a8', '#c9b3ff'], appeal: 45, upkeep: 600, minPen: 8, habitat: 'sand', unlock: { caught: 'Mirage Fox', count: CATCHES_TO_BUY }, hatch: 20, strong: false, diet: 'meat',
      biome: 'dunes', tier: 'mid', favoriteBait: 'savoryBites', activeAt: 'dusk', companionSkill: null, lore: 'Fern says: if you see two foxes, look again. One of them is its tail.' },
    { name: 'Dryad', cost: 3200, emoji: '🌳', art: 'dryad', egg: ['#e4f0c0', '#5fb84a'], appeal: 55, upkeep: 700, minPen: 10, habitat: 'forest', unlock: { caught: 'Dryad', count: CATCHES_TO_BUY }, hatch: 22, strong: false,
      biome: 'woods', tier: 'mid', favoriteBait: 'honey', activeAt: 'day', companionSkill: null, lore: 'Fern says: a dryad remembers every tree you ever planted. Plant a few.' },
    // Frostpeak (v2.13.0)
    { name: 'Frostling', cost: 1400, emoji: '⛄', art: 'frostling', egg: ['#eaf6ff', '#8fd3ff'], appeal: 28, upkeep: 380, minPen: 6, habitat: 'snow', unlock: { caught: 'Frostling', count: CATCHES_TO_BUY }, hatch: 14, strong: false,
      biome: 'frostpeak', tier: 'early', favoriteBait: 'frostroot', activeAt: 'any', companionSkill: 'chill', lore: 'Fern says: frostlings giggle when it snows. If you hear giggling in July, check the freezer.' },
    // Cinder Flats (v2.13.1)
    { name: 'Cinder Beetle', cost: 1500, emoji: '🪲', art: 'cinderbeetle', egg: ['#4a3b45', '#ff8a3d'], appeal: 30, upkeep: 400, minPen: 6, habitat: 'ember', unlock: { caught: 'Cinder Beetle', count: CATCHES_TO_BUY }, hatch: 14, strong: false,
      biome: 'cinder', tier: 'early', favoriteBait: 'savoryBites', activeAt: 'night', companionSkill: 'emberGlow', lore: 'Fern says: warm your hands on a cinder beetle on a cold night. It likes the company.' },
    // Saltglass Coast (v2.14.0). habitat 'water' = a lagoon pen: a pen that's mostly Pond squares
    { name: 'Shellsprite', cost: 1600, emoji: '🐚', art: 'shellsprite', egg: ['#ffe0e8', '#7fd0ff'], appeal: 32, upkeep: 420, minPen: 6, habitat: 'shore', unlock: { caught: 'Shellsprite', count: CATCHES_TO_BUY }, hatch: 15, strong: false,
      biome: 'coast', tier: 'early', favoriteBait: 'berry', activeAt: 'any', companionSkill: 'bubbles', lore: 'Fern says: hold a shellsprite\'s shell to your ear. It hums back.' },
    { name: 'Selkie', cost: 3500, emoji: '🦭', art: 'selkie', egg: ['#d4dbe6', '#5ec4d6'], appeal: 60, upkeep: 750, minPen: 10, habitat: 'water', unlock: { caught: 'Selkie', count: CATCHES_TO_BUY }, hatch: 24, strong: false, diet: 'meat',
      biome: 'coast', tier: 'mid', favoriteBait: 'berry', activeAt: 'dusk', companionSkill: null, lore: 'Fern says: a selkie trusts you on the beach, never in the deep. Meet it halfway.' },
    // Meadow (v2.15.0)
    { name: 'Hob', cost: 1200, emoji: '🧹', art: 'hob', egg: ['#f0d6bf', '#6aa84f'], appeal: 24, upkeep: 320, minPen: 4, habitat: 'meadow', unlock: { caught: 'Hob', count: CATCHES_TO_BUY }, hatch: 12, strong: false,
      biome: 'meadow', tier: 'early', favoriteBait: 'oats', activeAt: 'day', companionSkill: 'tidyUp', tidies: true, lore: 'Fern says: leave a hob a crust of bread and you\'ll wake to a swept floor.' },
    { name: 'Púca', cost: 2800, emoji: '🐴', art: 'puca', egg: ['#5b4a7a', '#ffd34d'], appeal: 50, upkeep: 650, minPen: 10, habitat: 'meadow', unlock: { caught: 'Púca', count: CATCHES_TO_BUY }, hatch: 20, strong: true,
      biome: 'meadow', tier: 'mid', favoriteBait: 'oats', activeAt: 'night', companionSkill: null, shifts: true, lore: 'Fern says: a púca never looks the same twice. Learn its eyes, not its coat.' },
    { name: 'Unicorn',   cost: 1500,  emoji: '🦄', art: 'unicorn',   egg: ['#ffffff', '#b48cff'], appeal: 65,  upkeep: 845, minPen: 12, habitat: 'any', unlock: { stars: 2.5, guests: 120 }, hatch: 25, strong: true,
      biome: 'meadow', tier: 'mid', favoriteBait: 'oats', activeAt: 'day', companionSkill: 'soothingGlow', lore: 'Fern says: proud as a queen. Give it room, or it will make its own.' },
    // New-land creatures
    { name: 'Imp',       cost: 5000, emoji: '😈', art: 'imp',       egg: ['#ffd0c4', '#6c3bb8'], appeal: 110, upkeep: 1350, minPen: 6,  habitat: 'ember',  unlock: { area: 'cinder' }, hatch: 30, strong: true, diet: 'meat',
      biome: 'cinder', tier: 'mid', favoriteBait: 'savoryBites', activeAt: 'night', companionSkill: null, lore: 'Fern says: count your spoons after an imp visits.' },
    { name: 'Yeti',      cost: 7500, emoji: '🦍', art: 'yeti',      egg: ['#eef5ff', '#8fb8e8'], appeal: 160, upkeep: 2025, minPen: 12, habitat: 'snow',   unlock: { area: 'frostpeak' }, hatch: 40, strong: true, diet: 'meat',
      biome: 'frostpeak', tier: 'mid', favoriteBait: 'savoryBites', activeAt: 'any', companionSkill: 'guard', lore: 'Fern says: big, gentle, and always hungry.' },
    { name: 'Centaur',   cost: 11000, emoji: '🏇', art: 'centaur',   egg: ['#f0d6bf', '#9c5a2e'], appeal: 220, upkeep: 2700, minPen: 20, habitat: 'meadow', unlock: { area: 'wildmeadow' }, hatch: 50, strong: true,
      biome: 'meadow', tier: 'late', favoriteBait: 'oats', activeAt: 'day', companionSkill: null, lore: 'Fern says: a centaur needs room to run, and an audience to run for.' },
    // Ten new friends (v2.31.0): one or two for every zone, for explorers of rank 5 and up
    { name: 'Moonmoth', cost: 2400, emoji: '🦋', art: 'moonmoth', egg: ['#ece4ff', '#f6d365'], appeal: 42, upkeep: 560, minPen: 6, habitat: 'forest', unlock: { caught: 'Moonmoth', count: CATCHES_TO_BUY }, hatch: 18, strong: false,
      biome: 'woods', tier: 'mid', favoriteBait: 'honey', activeAt: 'night', companionSkill: 'soothingGlow', lore: 'Fern says: put out your lantern and wait. The moonmoth is the one light that comes to you.' },
    { name: 'Sphinx', cost: 6000, emoji: '🦁', art: 'sphinx', egg: ['#f6dca8', '#3d7be0'], appeal: 130, upkeep: 1600, minPen: 12, habitat: 'sand', unlock: { caught: 'Sphinx', count: CATCHES_TO_BUY }, hatch: 36, strong: true, diet: 'meat',
      biome: 'dunes', tier: 'late', favoriteBait: 'savoryBites', activeAt: 'day', companionSkill: null, lore: 'Fern says: it asks everyone the same riddle. The trick is to laugh at the answer.' },
    { name: 'Barghest', cost: 3800, emoji: '🐺', art: 'barghest', egg: ['#4a4658', '#ff9f43'], appeal: 72, upkeep: 900, minPen: 10, habitat: 'forest', unlock: { caught: 'Barghest', count: CATCHES_TO_BUY }, hatch: 26, strong: true, diet: 'meat',
      biome: 'woods', tier: 'mid', favoriteBait: 'savoryBites', activeAt: 'night', companionSkill: null, lore: 'Fern says: people run from the big black dog of the woods. Nobody ever stops to throw it a stick.' },
    { name: 'Griffin', cost: 8500, emoji: '🦅', art: 'griffin', egg: ['#fff3d6', '#9c5a2e'], appeal: 175, upkeep: 2200, minPen: 16, habitat: 'meadow', unlock: { caught: 'Griffin', count: CATCHES_TO_BUY }, hatch: 44, strong: true, diet: 'meat',
      biome: 'meadow', tier: 'late', favoriteBait: 'savoryBites', activeAt: 'day', companionSkill: null, lore: 'Fern says: bow first. If the griffin bows back, you have a friend for life. And a newspaper, apparently.' },
    { name: 'Snow Lion', cost: 6500, emoji: '🐯', art: 'snowlion', egg: ['#ffffff', '#5ec4d6'], appeal: 140, upkeep: 1750, minPen: 12, habitat: 'snow', unlock: { caught: 'Snow Lion', count: CATCHES_TO_BUY }, hatch: 38, strong: true, diet: 'meat',
      biome: 'frostpeak', tier: 'late', favoriteBait: 'savoryBites', activeAt: 'day', companionSkill: 'guard', lore: 'Fern says: its roar can move a cloud. It mostly uses it to say good morning.' },
    { name: 'Crystal Golem', cost: 9000, emoji: '💎', art: 'golem', egg: ['#c9c4cc', '#b49bff'], appeal: 185, upkeep: 2200, minPen: 12, habitat: 'snow', unlock: { caught: 'Crystal Golem', count: CATCHES_TO_BUY }, hatch: 46, strong: true,
      biome: 'frostpeak', tier: 'late', favoriteBait: 'frostroot', activeAt: 'any', companionSkill: null, lore: 'Fern says: I once sat down on a nice warm boulder for my lunch. It very politely asked for a sandwich.' },
    { name: 'Kappa', cost: 3000, emoji: '🐢', art: 'kappa', egg: ['#dff5c8', '#5fb84a'], appeal: 54, upkeep: 680, minPen: 6, habitat: 'shore', unlock: { caught: 'Kappa', count: CATCHES_TO_BUY }, hatch: 22, strong: false,
      biome: 'coast', tier: 'mid', favoriteBait: 'dewpea', activeAt: 'any', companionSkill: null, lore: 'Fern says: bow to a kappa and it always bows back. Mind the water on its head!' },
    { name: 'Phoenix', cost: 12000, emoji: '🐦', art: 'phoenix', egg: ['#ffd98a', '#e5484d'], appeal: 235, upkeep: 2700, minPen: 12, habitat: 'ember', unlock: { caught: 'Phoenix', count: CATCHES_TO_BUY }, hatch: 52, strong: false,
      biome: 'cinder', tier: 'late', favoriteBait: 'lanternfruit', activeAt: 'day', companionSkill: 'emberGlow', lore: 'Fern says: do not cry when a phoenix burns out. Count to three, and say hello again.' },
    { name: 'Pegasus', cost: 10000, emoji: '🐎', art: 'pegasus', egg: ['#e2f3ff', '#ffd34d'], appeal: 205, upkeep: 2500, minPen: 16, habitat: 'meadow', unlock: { caught: 'Pegasus', count: CATCHES_TO_BUY }, hatch: 48, strong: true,
      biome: 'meadow', tier: 'late', favoriteBait: 'oats', activeAt: 'day', companionSkill: null, lore: 'Fern says: never saddle a pegasus. Ask nicely, hold on to the mane, and do not look down.' },
    { name: 'Kelpie', cost: 7000, emoji: '🌊', art: 'kelpie', egg: ['#c8f0ea', '#2b8a7a'], appeal: 150, upkeep: 1900, minPen: 12, habitat: 'water', unlock: { caught: 'Kelpie', count: CATCHES_TO_BUY }, hatch: 40, strong: true,
      biome: 'coast', tier: 'late', favoriteBait: 'berry', activeAt: 'dusk', companionSkill: null, lore: 'Fern says: a kelpie will offer you a ride. Say yes only if you brought a towel.' },
    // A legend: the shop sells Dragons only after Fern's lesson "The Dragon's Return" (js/legends.js).
    // Parks that unlocked it the old way (Cinder Flats, 4 stars, 600 guests) keep it.
    { name: 'Dragon',    cost: 20000, emoji: '🐉', art: 'dragon',    egg: ['#d9f7e3', '#3fbf6b'], appeal: 320, upkeep: 1800, minPen: 20, habitat: 'any', unlock: { quest: 'dragon' }, hatch: 60, strong: true, diet: 'meat',
      biome: 'cinder', tier: 'legend', favoriteBait: 'dragonsFeast', activeAt: 'any', companionSkill: null, lore: 'Fern says: the old dragon will only come home to a sanctuary it trusts.' },
    // The legend of the sea (v2.21.2): Fern's lesson "The Kraken's Song". Lives in a lagoon pen.
    { name: 'Kraken',    cost: 24000, emoji: '🐙', art: 'kraken',    egg: ['#e3dcff', '#7b5cd6'], appeal: 340, upkeep: 1900, minPen: 20, habitat: 'water', unlock: { quest: 'kraken' }, hatch: 60, strong: true, diet: 'meat',
      biome: 'coast', tier: 'legend', favoriteBait: 'deepseaFeast', activeAt: 'night', companionSkill: null, lore: 'Fern says: on still nights the kraken sings the whole lagoon to sleep. Hum along, softly.' }
];
/* ----- CREATURE SIZES (v2.38.0) -----
   How tall each creature stands, measured in PEOPLE: 1 = as tall as a guest or the Keeper.
   Trevor's rule: the smallest creatures are half a person tall, and dragons are 3 people tall.
   Everyone else fits in between. To make a creature bigger or smaller, change its number here
   (the key is its art name from the list above). Missing creatures are drawn 1 person tall. */
const SIZE_TIERS = { tiny: 0.5, small: 0.75, medium: 1, large: 1.6, huge: 3 };
const CREATURE_SIZES = {
    // Tiny: half a person
    gnome: SIZE_TIERS.tiny, fairy: SIZE_TIERS.tiny, mushling: SIZE_TIERS.tiny, wisp: SIZE_TIERS.tiny,
    skink: SIZE_TIERS.tiny, shellsprite: SIZE_TIERS.tiny, hob: SIZE_TIERS.tiny, kappa: SIZE_TIERS.tiny,
    // Small: about a child
    jackalope: SIZE_TIERS.small, cinderbeetle: SIZE_TIERS.small, frostling: SIZE_TIERS.small,
    imp: SIZE_TIERS.small, miragefox: SIZE_TIERS.small,
    // Medium: about a person
    dryad: SIZE_TIERS.medium, selkie: SIZE_TIERS.medium, puca: SIZE_TIERS.medium,
    phoenix: SIZE_TIERS.medium, moonmoth: SIZE_TIERS.medium, barghest: SIZE_TIERS.medium,
    // Large: bigger than a person, about a horse
    unicorn: SIZE_TIERS.large, yeti: SIZE_TIERS.large, centaur: SIZE_TIERS.large, snowlion: SIZE_TIERS.large,
    griffin: SIZE_TIERS.large, kelpie: SIZE_TIERS.large, sphinx: SIZE_TIERS.large, golem: SIZE_TIERS.large,
    pegasus: SIZE_TIERS.large,
    // Huge: three people tall
    dragon: SIZE_TIERS.huge, kraken: SIZE_TIERS.huge,
};
// A creature's size in people (def = its entry in CREATURES)
function creatureSize(def) {
    return (def && CREATURE_SIZES[def.art]) || 1;
}

// The four starter species must all be enclosed to unlock Robot Workers
const STARTER_CREATURES = CREATURES.filter(c => ['Gnome', 'Jackalope', 'Fairy', 'Unicorn'].includes(c.name));

/* ----- HOW THINGS LOOK: status bubbles, guest outfits, ground types ----- */

// Status bubbles that have a hand-drawn version (others stay as emoji)
const BUBBLE_ART = { '❤️': 'heart', '🍎': 'apple', '🍖': 'drumstick', '🛡️': 'shield', '🧽': 'sponge' };

// Guests are drawn from 3 body shapes and these color lists, so every visitor looks a bit different
const GUEST_LOOKS = {
    kinds: ['a', 'b', 'c'],
    skin:  ['#ffe0c7', '#f6c9a0', '#e0a77a', '#c68a5c', '#8d5a3b', '#6b4329'],
    hair:  ['#2b2140', '#5a3520', '#8a5a2b', '#e0b84a', '#c8553d', '#d9d4cc'],
    shirt: ['#4cc38a', '#ff7ac8', '#3d7be0', '#f2b84b', '#e5484d', '#7c5cff', '#2bb3b1', '#ff9f43'],
    hat:   ['#3d7be0', '#e5484d', '#f2b84b', '#2fa866', '#7c5cff']
};

/* What each Wildlands zone calls its rescue, its treasure and itself on the trip
   result screen (v2.24.0: every zone used to say "camel caravan" and "dunes"). */
const ZONE_WORDS = {
    dunes:  { rescueIcon: '🐫', rescue: 'A friendly camel caravan', place: 'dunes',   glass: 'Desert glass' },
    woods:  { rescueIcon: '🦡', rescue: 'A kindly old badger',       place: 'woods',   glass: 'Glowing crystal' },
    snow:   { rescueIcon: '🛷', rescue: 'A sled team of snow goats', place: 'slopes',  glass: 'Ice crystal' },
    ember:  { rescueIcon: '🛺', rescue: 'A ranger on a fireproof cart', place: 'flats', glass: 'Fire opal' },
    coast:  { rescueIcon: '⛵', rescue: 'A passing fishing boat',    place: 'coast',   glass: 'Sea glass' },
    meadow: { rescueIcon: '🐴', rescue: 'A farmer with a hay wagon', place: 'meadows', glass: 'Dewdrop gem' }
};
function zoneWords(D) { return ZONE_WORDS[(D && D.theme) || 'dunes'] || ZONE_WORDS.dunes; }

const HABITATS = {
    any:    { icon: '🌿', name: 'any ground' },
    meadow: { icon: '🌿', name: 'grass', wrongIcon: '😖' },
    snow:   { icon: '❄️', name: 'snow', wrongIcon: '🥵' },
    ember:  { icon: '🔥', name: 'embers', wrongIcon: '🥶' },
    sand:   { icon: '🏜️', name: 'sand', wrongIcon: '😖' },
    forest: { icon: '🍄', name: 'forest floor', wrongIcon: '😖' },
    shore:  { icon: '🌊', name: 'shore', wrongIcon: '😖' },
    water:  { icon: '💧', name: 'a lagoon (a pen that\'s mostly Pond)', wrongIcon: '🐟' }
};

const GROUND_NAMES = { any: '🌿 Any ground', meadow: '🌾 Meadow', snow: '❄️ Snow', ember: '🔥 Embers', sand: '🏜️ Sand', forest: '🍄 Forest', shore: '🌊 Shore', water: '💧 Lagoon' };

/* ----- EXPEDITIONS: trip prices and the places you can explore ----- */

const EXPEDITION = {
    waterPrice: 6,  maxWater: 30, startWater: 22,     // 1 water per step (2 on a dune)
    carrotPrice: 12, maxCarrots: 5, startCarrots: 2,
    lanternPrice: 60,
    mapW: 13, mapH: 19,         // a Wildlands zone, in squares (you see 9 x 11 at a time)
    viewCols: 9, viewRows: 11,
    hideSpots: 4,               // burrows / mushroom rings where the creature naps
    oases: 2,
    oasisWater: 8,              // an oasis refills this much, once
    glassValue: 40,             // desert glass sells for this
    fossilValue: 150,           // a museum buys fossils for this
    wildBonus: 0.25,            // wild-caught creatures: +25% appeal
    goldenBonus: 0.5,           // Golden-Antler: +50% appeal
    goldenChance: 0.1,          // 1 in 10
    maxBolts: 2,                // a creature can run off twice; the third time it's gone for the day
    trackFade: 0.0015,          // how fast tracks fade each creature tick (a fresh track lasts about 2.5 minutes)
    wildTickMs: 250,            // creatures think 4 times a second
    wanderEvery: 4,             // a wandering creature takes a step every 4 ticks (1 second)
    // Noise: every step makes some, sneaking makes much less, and it fades while you're quiet
    noiseStep: 10,              // a normal step on sand or grass
    noiseLoud: 20,             // a normal step on dunes or brambles (crunchy!)
    sneakNoise: 0.2,            // sneaking makes only 1/5 of the noise...
    sneakStepMs: 330,           // ...but you walk slower (a normal step takes 190-200 ms)
    noiseFade: 3,              // noise drops this much each creature tick (12 a second)
    hearRange: 4,               // an awake creature hears you this many squares away
    hearAsleep: 2,              // a napping one only hears you when you're very close
    noiseAlert: 60,             // at this much noise it looks up (❗)
    noiseNerve: 0.35,           // the noise you arrive with adds to its starting nerve (full = +35)
    // Bait: set a lure from your pack on the ground and let the creature come to it
    maxBaitOut: 2,              // how many can be on the ground at once
    baitSmell: 6,               // an awake creature smells bait this many squares away
    baitEatTicks: 16,           // eating takes 4 seconds (it hears less while it munches)
    baitCalm: 15,               // each bait it eats: -15 starting nerve...
    baitCalmMax: 30,            // ...up to -30
    xpTrip: 10, xpCatch: 30, xpTreasure: 5, xpPerRank: 100
};

/* Personality traits. Every creature you befriend in the Wildlands (or that
   hatches in your park) has one. You can spot it in the wild before you meet,
   and it stays with the creature in your park (shown on its card).
     wild: how it changes the creature out in the Wildlands
     appeal / hunger: multipliers once it lives in your park */
const TRAITS = {
    shy:     { name: 'Shy',     icon: '🙈', appeal: 0.92, hunger: 0.9,  wild: 'hears you 1 square farther',
               spot: 'It keeps glancing around. A <b>shy</b> one: sneak extra carefully.',
               park: 'A little less showy for guests, and eats a bit less.' },
    greedy:  { name: 'Greedy',  icon: '🍽️', appeal: 1.06, hunger: 1.25, wild: 'smells bait 3 squares farther',
               spot: 'It\'s sniffing every bush. A <b>greedy</b> one: it\'ll smell bait from far away.',
               park: 'Guests love watching it eat, but it empties troughs faster.' },
    showoff: { name: 'Showoff', icon: '✨', appeal: 1.12, hunger: 1.1,  wild: 'hardly ever naps',
               spot: 'It\'s prancing about. A <b>showoff</b>: it hardly ever naps.',
               park: 'Loves an audience: extra appeal, and a bit hungrier from all that prancing.' },
    sleepy:  { name: 'Sleepy',  icon: '💤', appeal: 0.95, hunger: 0.8,  wild: 'naps a lot (a napping creature is calmer)',
               spot: 'It yawns a big yawn. A <b>sleepy</b> one: it naps a lot.',
               park: 'Naps a lot, so there\'s less to see, but it barely eats.' }
};
const TRAIT_KEYS = Object.keys(TRAITS);
const randomTrait = () => TRAIT_KEYS[Math.floor(Math.random() * TRAIT_KEYS.length)];

/* Wildlands time of day follows the park clock (the park pauses while you're
   out, so a trip happens at the time you left). A creature whose activeAt
   doesn't match the time sleeps much more. */
const WILD_TIMES = {
    day:   { icon: '☀️', name: 'Daytime', note: 'Day creatures are out and about.' },
    dusk:  { icon: '🌇', name: 'Dusk',    note: 'Day and dusk creatures are both about.' },
    night: { icon: '🌙', name: 'Night',   note: 'Day creatures are asleep; night creatures are out.' }
};
const ACTIVE_TIMES = { any: ['day', 'dusk', 'night'], day: ['day', 'dusk'], dusk: ['dusk', 'night'], night: ['night'] };

const TENT_POS = shiftPos({ x: 0, y: 5 });            // next to the park entrance

/* Places you can explore. They all use the same map maker and encounter;
   each one swaps the pictures, words and a few numbers.
   Map squares inside the code keep their desert names (sand, dune, cactus,
   rock, oasis, burrow); "tiles" says what each one looks like here. */
const DESTINATIONS = {
    dunes: {
        name: 'Whispering Dunes', icon: '🏜️', species: 'Jackalope', art: 'jackalope', rank: 1, zone: 1,
        blurb: 'A wild jackalope roams the dunes. Follow its tracks, walk up to it, then win its trust.',
        tiles: { sand: 'Sand', dune: 'Dune', cactus: 'cactus', rock: 'rock', oasis: 'oasis', burrow: 'burrow' },
        trail: 'paw', rotateTrail: true,
        lure: { name: 'Carrots', one: 'carrot', art: 'carrot', note: 'jackalopes love them', pantry: 'carrot' },   // pantry: which farm crop pays for this lure
        variant: { wild: 'Dune', rare: 'Golden-Antler' },
        names: ['Dusty', 'Sage', 'Biscuit', 'Mesa', 'Pip', 'Juniper', 'Pebble', 'Sandy', 'Clover', 'Mirage', 'Tumble', 'Nugget', 'Cinnamon', 'Scout'],
        nerveStart: 15, humChance: 1,
        hum: 'Its ears swivel toward your tune', flee: 'hops back into the burrow',
        place: 'dunes', boltTrail: 'bolted across the dunes. Follow the fresh tracks',
        words: {
            start: '🐾 Find the jackalope\'s tracks. Darker tracks are fresher. Spot it, then walk up next to it.',
            spot: '👀 There it is! Walk up next to the jackalope to say hello.',
            asleep: '💤 It\'s napping by its burrow. A sleepy jackalope is a calmer jackalope.',
            track: '🐾 Tracks! Follow the way the toes point.', trackFresh: '🐾 These tracks are really fresh. It\'s close!',
            water: '🌴 An oasis! You refill your water',
            gone: '💨 The jackalope has gone for today. Head home and try again tomorrow.',
            appear: 'A twitchy nose and two little antlers turn your way...',
            block: { cactus: '🌵 Ouch! Cacti', rock: '🪨 Rocks' }, fog: '🌫️ Too foggy to see. Walk closer first.',
            treasure: '✨ Desert glass! It sparkles like a jewel.', fossil: '🦴 A fossil! A museum will pay well for this.',
            lowWater: 'Find the oasis or head home soon.'
        },
        moods: {
            curious:  { icon: '👂', text: '<b>Ears up.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Nose twitching.</b> It can smell your carrots!' },
            nervous:  { icon: '💢', text: '<b>Thump, thump!</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    woods: {
        name: 'Mossglen Woods', icon: '🌲', species: 'Fairy', art: 'fairy', rank: 2, zone: 2, theme: 'woods',
        blurb: 'A shy fairy flits between the trees. Follow the glowing lights it leaves behind. Fairies spook easily!',
        tiles: { sand: 'Moss', dune: 'Brambles', cactus: 'tree', rock: 'stump', oasis: 'spring', burrow: 'shroomring' },
        trail: 'glow', rotateTrail: false,
        lure: { name: 'Honey drops', one: 'honey drop', art: 'honey', note: 'fairies can\'t resist them', pantry: 'honey' },   // the beehive on the farm makes these
        variant: { wild: 'Moss', rare: 'Moonlit' },
        names: ['Willow', 'Bramble', 'Twinkle', 'Dewdrop', 'Thistle', 'Lumen', 'Briar', 'Sorrel', 'Glimmer', 'Acorn', 'Petal', 'Wisp'],
        nerveStart: 30, humChance: 1.15,         // fairies start more nervous, but love music
        hum: 'It twirls along to your tune', flee: 'zips behind a mushroom',
        place: 'trees', boltTrail: 'flew off between the trees. Follow the bright lights',
        words: {
            start: '✨ Look for glowing lights between the trees. Brighter lights mean the fairy passed by recently.',
            spot: '👀 A tiny glow between the trees... the fairy! Walk up next to it.',
            asleep: '💤 It\'s dozing in a mushroom ring. Tiptoe over.',
            track: '✨ Fairy lights! Follow them to the fairy.', trackFresh: '✨ These lights are really bright. It\'s close!',
            water: '💧 A clear spring! You refill your water',
            gone: '✨ The fairy has flown off for today. Head home and try again tomorrow.',
            appear: 'A tiny glow flickers... and two little wings flutter as it turns to look at you.',
            block: { cactus: '🌳 A big tree', rock: '🪵 A mossy stump' }, fog: '🌫️ Too misty to see. Walk closer first.',
            treasure: '✨ A glowing crystal! It hums softly.', fossil: '🦴 An ancient fossil in the roots!',
            lowWater: 'Find the spring or head home soon.'
        },
        moods: {
            curious:  { icon: '✨', text: '<b>Wings fluttering.</b> It\'s curious about you.' },
            sniffing: { icon: '🍯', text: '<b>It\'s buzzing</b> around your honey drops!' },
            nervous:  { icon: '💢', text: '<b>Flicker, flicker!</b> It\'s nervous. Don\'t rush it.' }
        }
    }
};

const JACKALOPE_NAMES = ['Dusty', 'Sage', 'Biscuit', 'Mesa', 'Pip', 'Juniper', 'Pebble', 'Sandy', 'Clover', 'Mirage', 'Tumble', 'Nugget', 'Cinnamon', 'Scout'];

/* ----- THE KEEPER, BREEDING, SELLING AND WATER ----- */

const KEEPER_RULES = {
    pathSpeed: 4,          // squares per second on a path
    grassSpeed: 2.8,       // squares per second everywhere else
    laneSpeed: 9,          // 🛤️ the Keeper jogs down the Farm Lane (it's a long way!)
    workSeconds: 0.7       // how long a chore takes
};

const BREEDING = {
    chancePerDay: 0.08,      // 8% per happy pair, per day: very rare on purpose
    incubateBase: 60,        // seconds in the incubator, plus...
    incubatePerHatch: 3,     // ...3x the species' normal hatch time (Gnome ~1.5 min, Dragon ~4 min)
    bredBonus: 0.15,         // park-born creatures have +15% appeal
    names: ['Bean', 'Sprout', 'Button', 'Pudding', 'Tiny', 'Nibbles', 'Poppy', 'Waffle', 'Mochi', 'Pip', 'Dot', 'Acorn', 'Twig', 'Bramble', 'Hazel', 'Sunny']
};

const SELL_RULES = { shop: 0.5, wild: 0.25, golden: 0.6, bred: 0.75, egg: 0.4 };

/* ----- FEEDING (v2.24.0 playtest fix) -----
   Before: hunger +3/s and every bite took 25% of a trough, so a busy pen
   needed a refill tap every few seconds. Now a trough lasts about 5x longer. */
const FEEDING = {
    hungerPerSecond: 1.5,   // was 3
    bite: 45,               // hunger one meal takes away
    biteFood: 10            // % of a trough one meal uses (was 25)
};

/* ----- MONEY SAFETY NET (v2.24.0 playtest fix) -----
   A park that befriends lots of creatures could end up broke at dawn, unable to
   buy food, with starving creatures breaking out. Now: a warning when upkeep
   is more than you have, and Fern sends a small grant if you're broke. */
const SAFETY_NET = {
    grantBelow: 150,        // after dawn upkeep, money under this...
    grant: 600,             // ...gets topped up by this much from Fern
    everyDays: 3,           // at most once every 3 days
    bondCut: 0.25,          // bond-5 creatures cost 25% less upkeep (they help out)
    incomeWindow: 120       // seconds of income the top bar averages over
};

const WATER_RULES = {
    thirstPerSecond: 2,     // a bit slower than hunger
    drink: 60               // how much one drink takes away
};

/* ----- THE KEEPER'S COTTAGE FARM: crops and farm prices ----- */

/* Crops grow in garden beds. Extra fields:
   needsLand    = only grows once you own a park area past Greenhollow
   explorerRank = only grows from this Explorer rank (exploring brings home new seeds)
   bloom        = a flower: it isn't picked. Once grown it blooms for this many
                  seconds, feeding the beehive, then wilts and the bed is free again
   fromHive     = not planted at all: the beehive makes it (it just lives in the pantry) */
const CROPS = {
    carrot: { name: 'Carrots',     icon: '🥕', art: 'carrot',    seed: 5,  grow: 240, yield: 3, sell: 4,  use: 'Desert expedition lures' },
    berry:  { name: 'Moonberries', icon: '🫐', art: 'moonberry', seed: 8,  grow: 360, yield: 3, sell: 6,  use: 'Fills a fruit trough' },
    melon:  { name: 'Meatmelons',  icon: '🍈', art: 'meatmelon', seed: 15, grow: 600, yield: 2, sell: 14, use: 'Fills a meat trough', needsLand: true },
    flower: { name: 'Starflowers', icon: '🌸', art: 'starflower', seed: 6,  grow: 180, yield: 0, sell: 0,  use: 'Bees turn blooms into honey', explorerRank: 2, bloom: 900 },
    honey:  { name: 'Honey drops', icon: '🍯', art: 'honey',      seed: 0,  grow: 0,   yield: 0, sell: 5,  use: 'Mossglen Woods lures', fromHive: true },
    soy:    { name: 'Soybeans',    icon: '🫘', art: 'soy',        seed: 10, grow: 420, yield: 3, sell: 5,  use: 'Cook them into Savory Bites', explorerRank: 3 },
    oats:   { name: 'Golden Oats', icon: '🌾', art: 'oats',       seed: 12, grow: 480, yield: 3, sell: 9,  use: 'Unicorns and Centaurs love them', seasons: ['summer', 'autumn'] },
    frostroot: { name: 'Frostroot', icon: '❄️', art: 'frostroot', seed: 9, grow: 300, yield: 3, sell: 10, use: 'Fills a fruit trough · grows fine in the cold', seasons: ['winter'], coldHardy: true },
    dewpea: { name: 'Dewdrop Peas', icon: '🫛', art: 'dewpea', seed: 6, grow: 200, yield: 4, sell: 6, use: 'Fills a fruit trough · a quick spring crop', seasons: ['spring'] },
    lanternfruit: { name: 'Lanternfruit', icon: '🏮', art: 'lanternfruit', seed: 20, grow: 720, yield: 2, sell: 32, use: 'A glowing autumn gourd · sells for a lot', seasons: ['autumn'] },
    savoryBites: { name: 'Savory Bites', icon: '🍢', art: 'savory', seed: 0, grow: 0, yield: 0, sell: 24, use: 'Fills a meat trough · wild Imps and Yetis love them', cooked: true }
};

/* Seasons: every SEASON_DAYS in-game days the season changes (spring,
   summer, autumn, winter, then spring again). Each one changes how fast
   crops grow, and some seeds can only be planted in their seasons (a crop
   that's already planted keeps growing when its season ends). */
const SEASON_DAYS = 30;
/* guests = how many visitors come (1 = normal, 1.25 = 25% more)
   loves  = which creature homes (biomes) love this season: those creatures
            are "in season" and get SEASON_RULES.lovedAppeal more appeal */
const SEASONS = [
    { key: 'spring', name: 'Spring', icon: '🌸', grow: 1.15, guests: 1.05, loves: ['meadow'],
      note: 'Crops grow 15% faster.', guestNote: 'Families are out for the blossoms.',
      fern: 'Fern: "Spring! Plant Dewdrop Peas while the dew lasts. They grow in a flash."' },
    { key: 'summer', name: 'Summer', icon: '☀️', grow: 1,    guests: 1.25, loves: ['dunes', 'coast'],
      note: 'Golden Oats can be planted.', guestNote: 'School is out: the busiest season!',
      fern: 'Fern: "Summer crowds! Keep the paths clean and the ponds full."' },
    { key: 'autumn', name: 'Autumn', icon: '🍂', grow: 1,    guests: 1,    loves: ['woods', 'cinder'],
      note: 'Last chance for Golden Oats.', guestNote: 'Leaf-peepers stroll the paths.',
      fern: 'Fern: "Autumn already? Try Lanternfruit. It glows, and it sells for a small fortune."' },
    { key: 'winter', name: 'Winter', icon: '❄️', grow: 0.75, guests: 0.8,  loves: ['frostpeak'],
      note: 'Crops grow 25% slower, except Frostroot.', guestNote: 'Fewer guests brave the cold.',
      fern: 'Fern: "Bundle up! Frostroot is the only seed that loves the cold."' }
];
// A festival on the last day of every season: more guests, and happier ones
const FESTIVALS = {
    spring: { name: 'Blossom Fair',         icon: '🌸', note: 'Flower crowns and petal confetti!' },
    summer: { name: 'Midsummer Star Night', icon: '🎆', note: 'Fireworks over the park tonight!' },
    autumn: { name: 'Lantern Harvest Fair', icon: '🏮', note: 'Paper lanterns and Lanternfruit pie!' },
    winter: { name: 'Frostglow Festival',   icon: '❄️', note: 'Ice sculptures and cocoa for everyone!' }
};
const FESTIVAL_RULES = { guests: 1.5, mood: 10 };   // 50% more guests, and they arrive happier

const SEASON_RULES = {
    lovedAppeal: 0.15,     // a creature in its favorite season: +15% appeal
    wildWeight: 2          // ...and it turns up twice as often on trips
};

/* Weather: rolled each morning (js/weather.js). Each kind can change:
   guests   = how many visitors come (1 = normal)
   mood     = how happy new guests are when they arrive (+10 = happier)
   loves    = ground types (habitats) whose creatures love this weather: +WEATHER_RULES.lovedAppeal
   waters   = true: it waters every planted field square for you
   thirst   = how fast creatures get thirsty (1.5 = 50% faster)
   noise    = in the Wildlands: how loud your steps are (0.6 = 40% quieter)
   hear     = in the Wildlands: change to how far creatures hear you (-1 = closer) */
const WEATHER = {
    sunny:   { name: 'Sunny',      icon: '☀️', guests: 1,    mood: 0,   note: 'A lovely day for the park.' },
    cloudy:  { name: 'Cloudy',     icon: '☁️', guests: 1,    mood: 0,   note: 'Gray skies, but nobody minds.' },
    rain:    { name: 'Rain',       icon: '🌧️', guests: 0.8,  mood: -3,  loves: ['water', 'shore'], waters: true, noise: 0.6,
               note: 'Fields get watered for free. Fewer guests, and out come the umbrellas. Rain hides your footsteps in the Wildlands.' },
    storm:   { name: 'Thunderstorm', icon: '⛈️', guests: 0.5, mood: -6, loves: ['water', 'shore'], waters: true, noise: 0.5,
               note: 'Half the guests stay home. Fields get watered, and thunder covers your footsteps in the Wildlands.' },
    snow:    { name: 'Snowfall',   icon: '🌨️', guests: 0.85, mood: 3,   loves: ['snow'],
               note: 'Snow creatures love it! Guests come bundled up for snowball fights.' },
    fog:     { name: 'Fog',        icon: '🌫️', guests: 0.9,  mood: 0,   hear: -1,
               note: 'Wild creatures hear you from less far away. A good day for a trip.' },
    heat:    { name: 'Heat wave',  icon: '🥵', guests: 0.9,  mood: -2,  loves: ['ember', 'sand'], thirst: 1.5,
               note: 'Creatures get thirsty faster: check the ponds! Ember and sand creatures bask happily.' },
    rainbow: { name: 'Rainbow',    icon: '🌈', guests: 1.25, mood: 10,
               note: 'A rainbow after the rain! Extra guests come, and they arrive happy.' }
};
// The chance (out of 100) of each weather, by season
const WEATHER_ODDS = {
    spring: { sunny: 40, cloudy: 25, rain: 30, storm: 5 },
    summer: { sunny: 50, cloudy: 15, rain: 10, storm: 10, heat: 15 },
    autumn: { sunny: 30, cloudy: 30, rain: 20, storm: 5, fog: 15 },
    winter: { sunny: 25, cloudy: 30, snow: 35, fog: 10 }
};
const WEATHER_RULES = {
    calmDays: 3,           // the first days of a new park are always sunny
    rainbowChance: 0.4,    // after a rainy day, 40% chance of a rainbow
    lovedAppeal: 0.10      // a creature on its favorite ground gets +10% appeal in its favorite weather
};

// The cooking pot at the Cottage: soybeans in, Savory Bites out
const POT = {
    price: 250,
    explorerRank: 3,          // you pick up the recipe at Explorer rank 3
    soyIn: 3,                 // 3 soybeans...
    bitesOut: 2,              // ...make 2 Savory Bites
    cookSeconds: 90           // in 1.5 game minutes
};

const FARM = {
    startBeds: 6,
    maxBeds: 12,
    bedPrice: n => 100 + n * 50,       // the 7th bed costs $400, the 8th $450...
    pipWage: 120,                      // Pip's pay, every dawn
    pipHireCost: 200,
    pipEvery: 3,                       // Pip does one job every 3 game seconds
    // Farm rank: every crop you bring in earns farm XP. Rank 2 takes 40 XP,
    // rank 3 another 80, rank 4 another 120... (40 x the rank you're leaving)
    xpStep: 40,
    xpCook: 2,                         // XP for each Savory Bite cooked
    // Crop quality: the higher your farm rank, the more Fine and Prize crops
    fineChance: 0.12,                  // +12% Fine chance per rank above 1...
    fineMax: 0.45,                     // ...up to 45%
    prizeChance: 0.04,                 // +4% Prize chance per rank above 1...
    prizeMax: 0.2,                     // ...up to 20%
    fineSell: 2,                       // a Fine crop sells for 2x
    prizeSell: 4                       // a Prize crop sells for 4x
};

/* The Homestead map: a walkable farmyard, 16 squares wide and 12 tall.
   The Keeper walks to whatever you tap, then uses it (see js/homestead.js). */
const HOMESTEAD = {
    w: 16, h: 12,                        // v2.16.0: a bigger farmyard (it scrolls sideways on a phone)
    cottage: [{ x: 1, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 2 }],
    door: { x: 2, y: 3 },                // where the Keeper starts
    chest: { x: 4, y: 2 },               // the bait bag lives in this chest
    pot: { x: 6, y: 2 },
    hive: { x: 9, y: 2 },
    pond: [{ x: 13, y: 1 }, { x: 14, y: 1 }, { x: 12, y: 2 }, { x: 13, y: 2 }, { x: 14, y: 2 }],
    path: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(x => ({ x, y: 3 })),     // x 0-1 (v2.29) meet the Farm Lane
    // Where the first field squares go (and where an older farm's beds move to)
    oldBeds: [4, 5, 6, 7, 8, 9].map(x => ({ x, y: 5 })).concat([4, 5, 6, 7, 8, 9].map(x => ({ x, y: 7 }))),
    cellPx: 38,                          // size of one farmyard square, in pixels
    stepMs: 170,
    maxJobs: 12,                         // v2.35.0: how many taps the Keeper's to-do list holds
    jobPauseMs: 160                      // a short breath between two jobs, so the tool swing shows
};

/* Digging fields and clearing the farmyard (v2.16.0)
   cover = how much of a new farmyard starts covered by each kind of debris */
const FIELD = {
    startSoil: 12, soilPerRank: 4, maxSoil: 40,   // field squares you can dig: 12, +4 per farm rank, up to 40
    weedsPerDay: 3,                               // weeds that sprout on open grass each morning
    logChance: 0.6,                               // chance a fallen branch (🪵 2 wood) turns up each morning
    rockChance: 0.3,                              // chance a rock (2 stone) turns up each morning
    maxWeeds: 24,                                 // ...but they stop spreading once this many are around
    cover: { weed: 0.26, rock: 0.08, stump: 0.05, log: 0.04 }
};
const DEBRIS = {
    weed:  { name: 'weeds', art: 'weed',  tool: '🌾', verb: 'You scythe', gives: 'fiber', amount: 1 },
    rock:  { name: 'rock',  art: 'stone', tool: '⛏️', verb: 'You break',  gives: 'stone', amount: 2 },
    stump: { name: 'stump', art: 'stump', tool: '🪓', verb: 'You chop',   gives: 'wood',  amount: 3 },
    log:   { name: 'log',   art: 'log',   tool: '🪓', verb: 'You chop',   gives: 'wood',  amount: 2 }
};
// Things you can build in the farmyard from what you clear (🔨 Build mode)
// walk: you can walk over it.  Tap a built thing in Build mode to pick it back up (full refund).
const CRAFTS = {
    stonepath: { name: 'Stone path',     icon: '🪨', art: null,        cost: { stone: 1 },           walk: true,
                 tip: 'A tidy walkway. Weeds never grow on it.' },
    fence:     { name: 'Fence',          icon: '🪵', art: 'fence',     cost: { wood: 1 },
                 tip: 'Mark out your fields and paths.' },
    scarecrow: { name: 'Scarecrow',      icon: '🧑‍🌾', art: 'scarecrow', cost: { wood: 3, fiber: 4 },
                 tip: 'Crops within 3 squares grow 15% faster.' },
    tree:      { name: 'Moonberry tree', icon: '🌳', art: 'fruittree', cost: { wood: 4, fiber: 2 },
                 tip: 'Grows for 3 mornings, then drops a moonberry every morning (not in winter). Tap it to pick.' },
    starbloom: { name: 'Starbloom',      icon: '🌟', art: 'starbloom', cost: { stardust: 50 },
                 tip: 'A night flower that glows. Crops within 3 squares grow 20% faster.' },
    pond:      { name: 'Pond',           icon: '💧', art: null,        cost: { stone: 4 },
                 tip: 'Fields planted within 2 squares of any pond get watered for you.' },
    greenhouse: { name: 'Greenhouse',    icon: '🏡', art: 'greenhouse', cost: { wood: 12, stone: 10, fiber: 8 },
                 tip: 'Plant any seed in any season. Fields within 3 squares skip the winter slowdown. Unlocks at farm mastery 5.' }
};
const FARM_BUILD = {
    scarecrowRange: 3, scarecrowBoost: 1.15,
    pondRange: 2,
    treeGrowDays: 3, treeMaxFruit: 3
};

const RESOURCES = {
    wood:  { icon: '🪵', name: 'Wood' },
    stone: { icon: '🪨', name: 'Stone' },
    fiber: { icon: '🌿', name: 'Fiber' }
};

// The travel map's three stops
const TRAVEL_STOPS = [
    { key: 'park',      icon: '🏞️', name: 'Your Park',            note: 'Pens, guests and robots' },
    { key: 'homestead', icon: '🏡', name: 'The Homestead',         note: 'Fields, pantry, hive and pot' },
    { key: 'wildlands', icon: '🧭', name: 'The Wildlands',         note: 'Trailhead to the zones' }
];

// The three levels shown together: park, explorer, farm. They're "in harmony"
// when none is more than HARMONY.gap ahead of the others.
const HARMONY = { gap: 1, tipMult: 1.10, trustBonus: 3 };   // in harmony: 10% more tips, +3 trust each time you earn trust

// Keeper styles: when one part is `lead` levels ahead of the lowest, you're leaning into it and get its perk
const STYLES = {
    lead: 2,
    host:   { pillar: 'park', icon: '🎪', name: 'Host',   perk: 'guests tip 10% more',          tipMult: 1.10 },
    ranger: { pillar: 'wild', icon: '🧭', name: 'Ranger', perk: 'the noise meter fills 15% slower', noiseMult: 0.85 },
    grower: { pillar: 'farm', icon: '🌾', name: 'Grower', perk: 'crops grow 10% faster',        growMult: 1.10 }
};

// Creature study 📖: happy creatures in your park slowly fill their species' journal page
// (faster with the Keeper standing close by). A full page cuts that species' upkeep and adds
// its souvenirs to gift stands.
const STUDY = {
    full: 100,              // points for a full page
    passive: 1 / 60,        // points per second for each happy creature (1 a minute)
    keeperNear: 0.25,       // extra points per second while the Keeper is within keeperRange (15 a minute)
    keeperRange: 2,
    upkeepCut: 0.20,        // a full page: 20% less upkeep for that species
    giftBonus: 3            // ...and +$3 per full page on every gift stand sale
};

/* ----- Bond levels 💞 (js/bond.js) -----
   Each creature's bond with the Keeper, 1 to 5. Points come from happy
   seconds in a good pen, the Keeper standing close, and companion trips.
   A park day is 900 seconds, so bond 5 takes about 18 happy days on its
   own, or a lot less with the Keeper's company. */
const BOND = {
    levels: [0, 300, 900, 2000, 4000],   // points needed for bond 1, 2, 3, 4, 5
    passive: 0.25,          // points a second while happy in a pen
    keeperNear: 1,          // extra points a second with the Keeper within keeperRange
    keeperRange: 2,
    trip: 60,               // coming along on a Wildlands trip
    skill: 30,              // using its companion skill
    appealPer: 0.04,        // +4% appeal for each level above 1
    skillPer: 0.125,        // companion skill +12.5% per level above 1 (bond 5 = +50%)
    goldenEgg: 0.25,        // a pen with a bond-5 parent: 1 in 4 eggs hatch golden
    goldenBred: 0.25,       // a golden park-born baby: +25% more appeal
    starAppeal: 0.25        // the 🌟 Star Attraction: +25% appeal
};

/* ----- Mastery 🏅 (js/mastery.js) -----
   Zones, park areas and the farm each go from 1 to 5, with a reward at 5. */
const MASTERY = {
    zone: {
        levels: [0, 12, 30, 50, 70],    // points for mastery 1..5 (most a zone can give is 80)
        perTrip: 2, tripsMax: 10,       // up to 20 points from trips
        perTreasure: 2, treasureMax: 10, // up to 20 from treasure
        species: 25,                    // up to 25 for befriending every species there
        explore: 15,                    // up to 15 for seeing a whole map in one trip
        rareMult: 2,                    // mastery 5: rare variants twice as likely
        prize: 5000                     // ...and a one-time prize
    },
    area: {
        levels: [0, 150, 500, 1200, 2500],
        perCreature: 0.02,              // points a second for each happy creature living there
        perTip: 0.25,                   // points each time a guest tips one of them
        ticketBonus: 0.05               // each level-5 area: tickets +5%
    },
    farm: {
        ranks: [1, 3, 5, 7, 9],         // farm rank for mastery 1..5
        greenhouseRange: 3              // fields this close to the Greenhouse skip the winter slowdown
    }
};

/* ----- The 100-hour pacing pass ⏱️ (js/pacing.js) -----
   LUCK: rare things get likelier each time you miss ("luck has a floor").
   PACE_TARGETS: the in-game day the design doc's four acts aim for, for each
   unlock. At 15 minutes a day, 4 days is about an hour of play, so day 400
   is about 100 hours. The dev menu's Pacing report compares your real days
   with these. Change one number at a time when tuning! */
const LUCK = {
    goldenStep: 0.02, goldenMax: 0.5,    // rare variants: +2% for every befriend without one
    boneStep: 0.10, boneMax: 0.9         // ancient bones: +10% for every Dunes/Cinder trip without one
};
const PACE_ACTS = [
    { n: 1, name: 'A little sanctuary', to: 40 },
    { n: 2, name: 'New land', to: 140 },
    { n: 3, name: 'Far shores', to: 280 },
    { n: 4, name: 'Legends', to: 400 },
    { n: 5, name: 'After the finale', to: Infinity }
];
const PACE_TARGETS = {
    // Act 1: days 1 to 40
    'creature:Gnome': 1, 'creature:Jackalope': 3, 'lesson:gates': 5, 'explorerRank:2': 6, 'creature:Fairy': 8,
    'explorerRank:3': 14, 'farmRank:2': 14, 'lesson:roots': 20, 'creature:Unicorn': 28, 'robots': 38, 'area:sandy': 40,
    // Act 2: days 40 to 140
    'creature:Glassback Skink': 44, 'creature:Mushling': 46, 'creature:Wisp': 50, 'explorerRank:4': 52, 'area:grove': 55,
    'lesson:room': 60, 'creature:Hob': 62, 'creature:Mirage Fox': 70, 'explorerRank:5': 72, 'creature:Dryad': 76,
    'creature:Púca': 82, 'area:wildmeadow': 85, 'creature:Centaur': 92, 'area:frostpeak': 95, 'explorerRank:6': 98,
    'creature:Frostling': 100, 'lesson:wider': 110, 'creature:Yeti': 112, 'area:cinder': 120, 'creature:Cinder Beetle': 124,
    'explorerRank:7': 128, 'creature:Imp': 136,
    // Act 3: days 140 to 280
    'area:saltglass': 150, 'explorerRank:8': 160, 'creature:Shellsprite': 168, 'lesson:promises': 200,
    'explorerRank:9': 205, 'creature:Selkie': 215,
    // the ten new friends of v2.31.0 are spread over acts 2 and 3
    'creature:Moonmoth': 90, 'creature:Sphinx': 116, 'creature:Barghest': 138, 'creature:Griffin': 145, 'creature:Snow Lion': 155,
    'creature:Crystal Golem': 175, 'creature:Kappa': 185, 'creature:Phoenix': 225, 'creature:Pegasus': 240, 'creature:Kelpie': 265, 'explorerRank:10': 250,
    // Act 4: days 280 to 400
    'lesson:dragon': 300, 'creature:Dragon': 300, 'lesson:kraken': 350, 'creature:Kraken': 350, 'lesson:journal': 400
};
const PACE_SLACK = target => Math.max(3, Math.round(target * 0.2));   // within 20% (or 3 days) counts as on time

/* ----- THE FIELD JOURNAL: wild places, bait names and the Loop page ----- */

// Where creatures live in the wild (a creature's "biome" field points here)
/* Zone 3 (v2.13.0). Added to DESTINATIONS after it's made, so the list above stays readable. */
DESTINATIONS.frostpeak = {
    name: 'Frostpeak Slopes', icon: '❄️', species: 'Frostling', art: 'frostling', rank: 5, zone: 3, theme: 'snow',
    blurb: 'A giggling frostling plays in the snowdrifts. Its little tracks are easy to follow, if the wind doesn\'t fill them in.',
    tiles: { sand: 'Snow', dune: 'Snowdrift', cactus: 'snowpine', rock: 'iceblock', oasis: 'hotspring', burrow: 'icecave' },
    trail: 'paw', rotateTrail: true,
    lure: { name: 'Frostroot', one: 'frostroot', art: 'frostroot', note: 'cold creatures love its crunch', pantry: 'frostroot' },
    variant: { wild: 'Drift', rare: 'Aurora' },
    names: ['Flurry', 'Sleet', 'Nippy', 'Crystal', 'Frosty', 'Icicle', 'Snowdrop', 'Brrr', 'Glacier', 'Puff'],
    nerveStart: 20, humChance: 1.1,
    hum: 'It giggles and spins in the snow', flee: 'dives into a snowdrift',
    place: 'snowy pines', boltTrail: 'dashed off across the snow. Follow the fresh tracks',
    words: {
        start: '🐾 Little round prints in the snow. Darker prints are fresher. Find the frostling!',
        spot: '👀 A snowball with a face... a Frostling! Walk up next to it.',
        asleep: '💤 It\'s napping in its ice cave, snoring tiny snowflakes.',
        track: '🐾 Tracks in the snow! Follow the way they point.', trackFresh: '🐾 These tracks are crisp and fresh. It\'s close!',
        water: '♨️ A hot spring! You warm up and refill your water',
        gone: '❄️ The frostling has gone for today. Head home and try again tomorrow.',
        appear: 'A round little snow sprite peeks over a drift, its ice crown sparkling...',
        block: { cactus: '🌲 A snowy pine', rock: '🧊 A block of ice' }, fog: '🌨️ Too snowy to see. Walk closer first.',
        treasure: '✨ An ice crystal! It never melts.', fossil: '🦴 A mammoth tusk, frozen in the ice!',
        lowWater: 'Find the hot spring or head home soon.'
    },
    moods: {
        curious:  { icon: '❓', text: '<b>Crown sparkling.</b> It\'s curious about you.' },
        sniffing: { icon: '👃', text: '<b>Sniffing the air.</b> It smells your frostroot!' },
        nervous:  { icon: '💢', text: '<b>Shivering snowflakes.</b> It\'s nervous. Don\'t rush it.' }
    }
};

/* Zone 4 (v2.13.1): the first zone with a FIERCE creature, the Imp. */
DESTINATIONS.cinder = {
    name: 'Cinder Flats', icon: '🔥', species: 'Cinder Beetle', art: 'cinderbeetle', rank: 6, zone: 4, theme: 'ember',
    blurb: 'Glowing beetles crawl between the warm rocks. And somewhere out here, the imps are causing trouble...',
    tiles: { sand: 'Ash', dune: 'Cinders', cactus: 'obsidian', rock: 'lavarock', oasis: 'hotspring', burrow: 'ashvent' },
    trail: 'paw', rotateTrail: true,
    lure: { name: 'Savory Bites', one: 'savory bite', art: 'savory', note: 'cooked in the Cottage pot', pantry: 'savoryBites' },
    variant: { wild: 'Ember', rare: 'Molten' },
    names: ['Cinder', 'Sizzle', 'Coal', 'Flint', 'Spark', 'Ash', 'Magma', 'Scorch', 'Toasty', 'Smudge'],
    nerveStart: 22, humChance: 0.9,
    hum: 'Its shell glows brighter in time with your tune', flee: 'burrows into the warm ash',
    place: 'ash clouds', boltTrail: 'scuttled off across the cinders. Follow the fresh tracks',
    words: {
        start: '🐾 Tiny glowing footprints in the ash. Follow them to the beetle.',
        spot: '👀 A shiny shell with glowing cracks... a Cinder Beetle! Walk up next to it.',
        asleep: '💤 It\'s dozing by a warm vent, glowing softly.',
        track: '🐾 Glowing tracks! Follow the way they point.', trackFresh: '🐾 These tracks are still warm. It\'s close!',
        water: '♨️ A warm spring! You refill your water',
        gone: '🔥 It has gone for today. Head home and try again tomorrow.',
        appear: 'A round beetle with a glowing shell trundles up and peers at you...',
        block: { cactus: '🗡️ Sharp obsidian', rock: '🌋 Hot lava rock' }, fog: '🌫️ Too smoky to see. Walk closer first.',
        treasure: '✨ A fire opal! It flickers inside.', fossil: '🦴 A fossil, baked hard in the ash!',
        lowWater: 'Find the warm spring or head home soon. It\'s thirsty out here!'
    },
    moods: {
        curious:  { icon: '❓', text: '<b>Feelers waving.</b> It\'s curious about you.' },
        sniffing: { icon: '👃', text: '<b>Feelers twitching.</b> It smells your Savory Bites!' },
        nervous:  { icon: '💢', text: '<b>Clicking loudly.</b> It\'s nervous. Don\'t rush it.' }
    }
};

/* Zone 5 (v2.14.0) */
DESTINATIONS.coast = {
    name: 'Saltglass Coast', icon: '🌊', species: 'Shellsprite', art: 'shellsprite', rank: 8, zone: 5, theme: 'coast',
    blurb: 'Tiny shellsprites scuttle along the beach. At dusk, the selkies come ashore to watch the sunset.',
    tiles: { sand: 'Beach', dune: 'Wet sand', cactus: 'palm', rock: 'rock', oasis: 'spring', burrow: 'bigshell' },
    trail: 'paw', rotateTrail: true,
    lure: { name: 'Moonberries', one: 'moonberry', art: 'moonberry', note: 'sea creatures love sweet things', pantry: 'berry' },
    variant: { wild: 'Tide', rare: 'Pearl' },
    names: ['Coral', 'Pearl', 'Nautilus', 'Scallop', 'Bubbles', 'Marina', 'Conch', 'Sandy', 'Tidal', 'Kelpy'],
    nerveStart: 22, humChance: 1.15,
    hum: 'Its shell hums back, in tune', flee: 'pulls into its shell and rolls away',
    place: 'waves', boltTrail: 'scuttled off along the beach. Follow the fresh tracks',
    words: {
        start: '🐾 Tiny scuttle-marks in the sand, wiggling between the shells. Follow them!',
        spot: '👀 A shell that\'s walking by itself... a Shellsprite! Walk up next to it.',
        asleep: '💤 It\'s tucked up inside its shell. You can hear it snoring softly.',
        track: '🐾 Scuttle-marks! Follow the way they point.', trackFresh: '🐾 The waves haven\'t washed these away yet. It\'s close!',
        water: '💧 A freshwater spring! You refill your water',
        gone: '🌊 It has gone for today. Head home and try again tomorrow.',
        appear: 'A pink shell turns around, and a tiny blue face peeks out at you...',
        block: { cactus: '🌴 A palm tree', rock: '🪨 Sea rocks' }, fog: '🌫️ Too much sea mist to see. Walk closer first.',
        treasure: '✨ Sea glass! Smooth and shiny.', fossil: '🦴 An ancient shell fossil!',
        lowWater: 'Find the spring or head home soon. Sea water won\'t do!'
    },
    moods: {
        curious:  { icon: '❓', text: '<b>Peeking out.</b> It\'s curious about you.' },
        sniffing: { icon: '👃', text: '<b>Waving its little hands.</b> It smells your moonberries!' },
        nervous:  { icon: '💢', text: '<b>Half inside its shell.</b> It\'s nervous. Don\'t rush it.' }
    }
};

/* Zone 3 (v2.15.0): the meadows past the park fence. Zones are numbered by the rank they open at. */
DESTINATIONS.meadow = {
    name: 'Rolling Meadows', icon: '🌾', species: 'Hob', art: 'hob', rank: 4, zone: 3, theme: 'meadow',
    blurb: 'A busy little hob tidies up the hedgerows. And on moonlit nights, a shy púca grazes in the long grass.',
    tiles: { sand: 'Grass', dune: 'Tall grass', cactus: 'tree', rock: 'rock', oasis: 'spring', burrow: 'burrow' },
    trail: 'paw', rotateTrail: true,
    lure: { name: 'Golden Oats', one: 'oat bundle', art: 'oats', note: 'meadow creatures love them', pantry: 'oats' },
    variant: { wild: 'Hedgerow', rare: 'Hearth' },
    names: ['Tuck', 'Bramble', 'Nettle', 'Pippin', 'Dusty', 'Moss', 'Hazel', 'Crumb', 'Wick', 'Bodkin'],
    nerveStart: 18, humChance: 1.05,
    hum: 'It taps its broom along with your tune', flee: 'ducks under a hedge',
    place: 'hedgerows', boltTrail: 'scurried off through the grass. Follow the fresh tracks',
    words: {
        start: '🐾 Little footprints, and the grass has been swept flat in neat lines. A hob lives here!',
        spot: '👀 Someone small is sweeping a path through the meadow... a Hob! Walk up next to it.',
        asleep: '💤 It\'s napping in a burrow it keeps spotless.',
        track: '🐾 Tracks! Follow the way they point.', trackFresh: '🐾 The swept grass hasn\'t sprung back yet. It\'s close!',
        water: '💧 A clear spring! You refill your water',
        gone: '🌾 It has gone home for today. Try again tomorrow.',
        appear: 'A little hob leans on its broom and looks you up and down...',
        block: { cactus: '🌳 A big oak', rock: '🪨 A boulder' }, fog: '🌫️ Too misty to see. Walk closer first.',
        treasure: '✨ A lost silver button! Shiny.', fossil: '🦴 An old fossil in the soil!',
        lowWater: 'Find the spring or head home soon.'
    },
    moods: {
        curious:  { icon: '❓', text: '<b>Leaning on its broom.</b> It\'s curious about you.' },
        sniffing: { icon: '👃', text: '<b>Sniffing.</b> It smells your oats!' },
        nervous:  { icon: '💢', text: '<b>Gripping its broom.</b> It\'s nervous. Don\'t rush it.' }
    }
};
DESTINATIONS.frostpeak.zone = 4;
DESTINATIONS.cinder.zone = 5;
DESTINATIONS.coast.zone = 6;

/* Fierce creatures won't trust you past FIERCE.trustCap, and can't be reached,
   until a companion has used its skill on them. No fighting, ever. */
const FIERCE = { trustCap: 30 };

/* ----- Companions (v2.13.0) -----
   One of your creatures can come along on a trip. Once per meeting, tap its
   button and it uses its skill. A fierce creature only calms down once a
   companion has helped (see the Imp, coming next). */
const COMPANION_SKILLS = {
    shareFood:    { name: 'Share a snack',  icon: '🍓', trust: 20, nerve: 0,   text: 'shares a snack with it' },
    decoy:        { name: 'Play decoy',     icon: '🐇', trust: 0,  nerve: -25, text: 'hops around and takes its mind off you' },
    lullaby:      { name: 'Lullaby',        icon: '🎶', trust: 5,  nerve: -30, text: 'sings it a soft lullaby', mood: 'curious' },
    soothingGlow: { name: 'Soothing glow',  icon: '🌟', trust: 10, nerve: -40, text: 'glows gently, and everyone calms down' },
    guard:        { name: 'Stand guard',    icon: '🛡️', trust: 15, nerve: -20, text: 'stands close by, big and calm' },
    chill:        { name: 'Cool breeze',    icon: '❄️', trust: 10, nerve: -25, text: 'puffs a cool, calming breeze' },
    bubbles:      { name: 'Bubble show',    icon: '🫧', trust: 10, nerve: -25, text: 'blows a stream of shiny bubbles' },
    tidyUp:       { name: 'Tidy up',        icon: '🧹', trust: 15, nerve: -15, text: 'sweeps a neat little circle, and the wild one looks impressed' },
    emberGlow:    { name: 'Warm glow',      icon: '🔥', trust: 15, nerve: -15, text: 'glows warm and friendly, like a campfire' }
};

/* ----- Who else lives in each Wildlands zone -----
   Every trip meets ONE creature. The zone's own species (DESTINATIONS.species)
   is the most common; these can turn up instead once your Explorer rank is
   high enough. weight = how often (the zone's own species counts 3).
   Anything left out is borrowed from the zone (lure, map, the rest of the words). */
const WILD_SPECIES = {
    'Glassback Skink': {
        dest: 'dunes', rank: 2, weight: 2,
        names: ['Prism', 'Shard', 'Glint', 'Sunny', 'Quartz', 'Ember', 'Pane', 'Opal', 'Sliver', 'Topaz'],
        variant: { wild: 'Sunstone', rare: 'Prism' },
        nerveStart: 20, humChance: 0.85,
        hum: 'It bobs its little head to your tune', flee: 'skitters under a rock',
        words: {
            start: '🐾 Look for thin, wiggly tail marks between the paw prints. A skink is basking somewhere.',
            spot: '👀 A flash of colored glass on a warm rock... a Glassback Skink! Walk up next to it.',
            asleep: '💤 It\'s dozing in the sun. Its crystal back is glowing softly.',
            appear: 'A little lizard lifts its head. Sunlight shines right through the crystals on its back...'
        },
        moods: {
            curious:  { icon: '👀', text: '<b>Head tilted.</b> It\'s curious about you.' },
            sniffing: { icon: '👅', text: '<b>Tongue flicking.</b> It can taste your carrots in the air!' },
            nervous:  { icon: '💢', text: '<b>Tail twitching.</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Mushling': {
        dest: 'woods', rank: 2, weight: 2,
        names: ['Button', 'Morel', 'Truffle', 'Puffball', 'Chanterelle', 'Spore', 'Toadie', 'Shiitake', 'Bean', 'Crumble'],
        variant: { wild: 'Forest', rare: 'Glowcap' },
        nerveStart: 18, humChance: 1,
        hum: 'Its cap wobbles happily to your tune', flee: 'pops down into the moss',
        words: {
            start: '✨ Little round prints lead between the trees. Something small and bouncy came this way.',
            spot: '👀 That mushroom just waved at you... a Mushling! Walk up next to it.',
            asleep: '💤 It\'s napping in a mushroom ring, pretending to be a normal mushroom.',
            appear: 'A little red cap pops up out of the moss and blinks at you...'
        },
        moods: {
            curious:  { icon: '❓', text: '<b>Cap tilted.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Sniff sniff.</b> It can smell your honey!' },
            nervous:  { icon: '💢', text: '<b>Shivering.</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Mirage Fox': {
        dest: 'dunes', rank: 4, weight: 1,
        names: ['Haze', 'Shimmer', 'Dune', 'Saffron', 'Ghost', 'Ochre', 'Flicker', 'Sirocco', 'Amber', 'Riddle'],
        variant: { wild: 'Desert', rare: 'Twilight' },
        nerveStart: 40, humChance: 0.8,
        hum: 'Its big ears turn to catch every note', flee: 'shimmers and vanishes, then reappears farther off',
        words: {
            start: '🐾 Small, neat paw prints... and sometimes two sets that don\'t quite match. A Mirage Fox is about.',
            spot: '👀 Is that a fox, or the heat haze? It\'s a Mirage Fox! Walk up next to it.',
            asleep: '💤 It\'s curled up with its shimmering tail over its nose.',
            appear: 'A sandy fox watches you with clever golden eyes. Its tail tip wavers like a mirage...'
        },
        moods: {
            curious:  { icon: '👂', text: '<b>Ears forward.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Nose up.</b> It smells your carrots, and it\'s thinking about it.' },
            nervous:  { icon: '💢', text: '<b>Tail flicking.</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Dryad': {
        dest: 'woods', rank: 4, weight: 1,
        names: ['Hazel', 'Rowan', 'Aspen', 'Laurel', 'Myrtle', 'Ivy', 'Linden', 'Fern', 'Alder', 'Birch'],
        variant: { wild: 'Grove', rare: 'Blossom' },
        nerveStart: 30, humChance: 1.1,
        hum: 'Its leaves rustle along with your tune', flee: 'steps back into a tree trunk',
        words: {
            start: '✨ Flowers are blooming in a line between the trees, as if someone walked by. Follow them.',
            spot: '👀 One of those trees just smiled... a Dryad! Walk up next to it.',
            asleep: '💤 It\'s standing very still, pretending to be a sapling.',
            appear: 'A small figure with leafy hair steps out from behind an oak and tilts its head...'
        },
        moods: {
            curious:  { icon: '🌿', text: '<b>Leaves perked up.</b> It\'s curious about you.' },
            sniffing: { icon: '🍯', text: '<b>Leaning closer.</b> It would like your honey.' },
            nervous:  { icon: '🍂', text: '<b>Dropping leaves.</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Yeti': {
        dest: 'frostpeak', rank: 6, weight: 1,
        names: ['Bigfoot', 'Avalanche', 'Snowy', 'Boulder', 'Fluffy', 'Tundra', 'Blizzard', 'Huggs', 'Everest', 'Moss'],
        variant: { wild: 'Mountain', rare: 'Silverback' },
        nerveStart: 35, humChance: 0.9,
        hum: 'It sways and hums along, very low', flee: 'stomps off behind the pines',
        words: {
            start: '🐾 Enormous footprints in the snow! Something big lives up here.',
            spot: '👀 A huge furry shape among the pines... a Yeti! Walk up next to it.',
            asleep: '💤 It\'s snoring in its ice cave. The icicles shake with every snore.',
            appear: 'A huge, shaggy yeti looks down at you. It doesn\'t look angry. Mostly hungry...'
        },
        moods: {
            curious:  { icon: '❓', text: '<b>Head tilted.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Big sniff.</b> It smells your frostroot!' },
            nervous:  { icon: '💢', text: '<b>Growling softly.</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Imp': {
        dest: 'cinder', rank: 7, weight: 1, fierce: true,
        names: ['Mischief', 'Rascal', 'Pepper', 'Gremlin', 'Scamp', 'Jinx', 'Smirk', 'Rumble', 'Snicker', 'Hex'],
        variant: { wild: 'Ash', rare: 'Hellfire' },
        nerveStart: 45, humChance: 0.6,
        hum: 'It snorts, but its tail starts swishing to the beat', flee: 'cackles and leaps behind a lava rock',
        words: {
            start: '🐾 Little hoof prints and scorch marks... and was that a giggle? An imp is near.',
            spot: '👀 Two horns and a wicked grin... an Imp! Walk up next to it. Carefully.',
            asleep: '💤 It\'s napping in a warm vent. Even asleep, it looks like it\'s planning something.',
            appear: 'An imp hops onto a rock, puffs up and hisses! It\'s fierce. You\'ll need a companion to calm it.'
        },
        moods: {
            curious:  { icon: '😏', text: '<b>Grinning.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Sniffing.</b> It wants your Savory Bites. Badly.' },
            nervous:  { icon: '💢', text: '<b>Hissing!</b> It\'s upset. Don\'t rush it.' }
        }
    },
    // Ten new friends (v2.31.0)
    'Moonmoth': {
        dest: 'woods', rank: 5, weight: 1,
        names: ['Luna', 'Lace', 'Velvet', 'Dusty', 'Crescent', 'Silk', 'Halo', 'Tansy', 'Pearl', 'Nocturne'],
        variant: { wild: 'Silver', rare: 'Full Moon' },
        nerveStart: 36, humChance: 1.2,
        hum: 'Its feathery antennae sway to your tune', flee: 'flutters up into the dark branches',
        words: {
            start: '✨ A trail of silvery dust sparkles between the trees. Something with big soft wings flew low here.',
            spot: '👀 Two glowing moons on a pair of wings... a Moonmoth! Walk up next to it.',
            asleep: '💤 It\'s asleep with its wings folded, like a big lilac leaf.',
            appear: 'A huge, fluffy moth lands without a sound and tilts its feathery antennae at you...'
        },
        moods: {
            curious:  { icon: '🌙', text: '<b>Wings glowing.</b> It\'s curious about you.' },
            sniffing: { icon: '🍯', text: '<b>Antennae twitching.</b> It can smell your honey!' },
            nervous:  { icon: '💢', text: '<b>Wings trembling.</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Sphinx': {
        dest: 'dunes', rank: 6, weight: 1,
        names: ['Cleo', 'Enigma', 'Ozzy', 'Amun', 'Nefi', 'Ramses', 'Question', 'Pharaoh', 'Isis', 'Topaz'],
        variant: { wild: 'Desert', rare: 'Golden' },
        nerveStart: 32, humChance: 0.8,
        hum: 'It nods along, as if the tune were a clever answer', flee: 'stalks off behind a dune, tail held high',
        words: {
            start: '🐾 Big, tidy lion prints in the sand, set down very carefully. Someone important walked here.',
            spot: '👀 A lion in a striped headdress, sitting very straight... a Sphinx! Walk up next to it.',
            asleep: '💤 It\'s napping like a statue. Only its tail tip moves.',
            appear: 'A proud sphinx looks you over as if you were a crossword puzzle...'
        },
        moods: {
            curious:  { icon: '❔', text: '<b>One eyebrow up.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Pretending not to look.</b> It has noticed your carrots.' },
            nervous:  { icon: '💢', text: '<b>Tail thumping the sand.</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Barghest': {
        dest: 'woods', rank: 7, weight: 1, fierce: true,
        names: ['Grim', 'Soot', 'Midnight', 'Bramble', 'Howler', 'Shade', 'Cinders', 'Fang', 'Biscuit', 'Raven'],
        variant: { wild: 'Moor', rare: 'Ghostlight' },
        nerveStart: 45, humChance: 0.8,
        hum: 'It tips back its head and joins in with a soft howl', flee: 'melts away into the shadows',
        words: {
            start: '✨ Huge dog prints between the trees, each one a little scorched. A barghest is prowling tonight.',
            spot: '👀 Two orange eyes in the dark... a Barghest! Walk up next to it. Slowly.',
            asleep: '💤 It\'s curled up asleep, one paw twitching. It must be chasing something.',
            appear: 'A great black dog steps out of the shadows and growls! It\'s fierce. You\'ll need a companion to calm it.'
        },
        moods: {
            curious:  { icon: '🐾', text: '<b>Tail giving one small wag.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Nose working.</b> Even scary dogs like honey.' },
            nervous:  { icon: '💢', text: '<b>Growling!</b> It\'s upset. Don\'t rush it.' }
        }
    },
    'Griffin': {
        dest: 'meadow', rank: 7, weight: 1,
        names: ['Talon', 'Gale', 'Marigold', 'Baron', 'Swift', 'Aurelia', 'Crest', 'Gazette', 'Rook', 'Saffron'],
        variant: { wild: 'Highland', rare: 'Royal' },
        nerveStart: 38, humChance: 0.85,
        hum: 'It ruffles its feathers in time with your tune', flee: 'leaps into the air and glides off over the hedges',
        words: {
            start: '🐾 Eagle claws in front, lion paws behind. Only one creature leaves tracks like that!',
            spot: '👀 Golden wings above the tall grass... a Griffin! Walk up next to it.',
            asleep: '💤 It\'s dozing with its beak tucked under one wing.',
            appear: 'A griffin folds its great wings and stares straight at you. It seems to be waiting for good manners...'
        },
        moods: {
            curious:  { icon: '🪶', text: '<b>Head tilted like an owl.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Beak lifted.</b> It smells your oats.' },
            nervous:  { icon: '💢', text: '<b>Feathers all puffed up!</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Snow Lion': {
        dest: 'frostpeak', rank: 7, weight: 1,
        names: ['Tashi', 'Pema', 'Roary', 'Tundra', 'Frostmane', 'Summit', 'Jade', 'Sherpa', 'Snowpaw', 'Everest'],
        variant: { wild: 'Peak', rare: 'Turquoise' },
        nerveStart: 36, humChance: 1,
        hum: 'It purrs along, and little snowflakes dance around it', flee: 'bounds away from peak to peak',
        words: {
            start: '🐾 Wide, round paw prints, with a huge leap between each one. A snow lion is out playing.',
            spot: '👀 A curly turquoise mane against the snow... a Snow Lion! Walk up next to it.',
            asleep: '💤 It\'s asleep in its ice cave, wrapped in its own fluffy tail.',
            appear: 'A snow lion shakes the frost from its mane and gives a cheerful little roar...'
        },
        moods: {
            curious:  { icon: '❄️', text: '<b>Mane fluffed up.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Sniffing the cold air.</b> It smells your frostroot!' },
            nervous:  { icon: '💢', text: '<b>Ears flat.</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Crystal Golem': {
        dest: 'frostpeak', rank: 8, weight: 1,
        names: ['Boulder', 'Geode', 'Pebble', 'Quartz', 'Amethyst', 'Rocky', 'Flint', 'Gemma', 'Opal', 'Cobble'],
        variant: { wild: 'Mountain', rare: 'Diamond' },
        nerveStart: 20, humChance: 1.15,
        hum: 'Its crystals ring softly, like glasses at a party', flee: 'sits down and turns into a very ordinary boulder',
        words: {
            start: '🐾 Deep, square footprints, and a sparkle in each one. Something very heavy came past.',
            spot: '👀 That boulder has a smile... a Crystal Golem! Walk up next to it.',
            asleep: '💤 It\'s sound asleep in its ice cave. A flower is growing on its shoulder.',
            appear: 'A boulder slowly stands up, brushes off the snow and blinks two kind eyes at you...'
        },
        moods: {
            curious:  { icon: '💎', text: '<b>Crystals glowing.</b> It\'s curious about you.' },
            sniffing: { icon: '🪨', text: '<b>Leaning closer, very slowly.</b> It would like your frostroot.' },
            nervous:  { icon: '💢', text: '<b>Creaking and grinding.</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Kappa': {
        dest: 'coast', rank: 8, weight: 1,
        names: ['Kyu', 'Puddle', 'Taro', 'Splash', 'Lily', 'Ripple', 'Sumo', 'Mizu', 'Pickle', 'Pond'],
        variant: { wild: 'River', rare: 'Jade' },
        nerveStart: 30, humChance: 0.95,
        hum: 'It claps its webbed hands along, carefully, so nothing spills', flee: 'plops back into a rock pool',
        words: {
            start: '🐾 Webbed footprints, with a drip of water next to every step. A kappa is taking a stroll.',
            spot: '👀 A little green face with a bowl of water on its head... a Kappa! Walk up next to it.',
            asleep: '💤 It\'s asleep sitting up, so its water doesn\'t spill.',
            appear: 'A kappa waddles out of a rock pool, stops, and gives you a small, very polite bow...'
        },
        moods: {
            curious:  { icon: '💧', text: '<b>Standing on tiptoe.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Beak clicking.</b> It would love your moonberries.' },
            nervous:  { icon: '💢', text: '<b>Its water is wobbling!</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Phoenix': {
        dest: 'cinder', rank: 9, weight: 0.5,
        names: ['Ember', 'Blaze', 'Sol', 'Ash', 'Scarlet', 'Sunny', 'Cinder', 'Dawn', 'Flare', 'Rosie'],
        variant: { wild: 'Ember', rare: 'Sunrise' },
        nerveStart: 40, humChance: 1.1,
        hum: 'It sings the next line back to you', flee: 'bursts into sparks and lands farther away',
        words: {
            start: '🐾 Bird tracks with tiny flames still flickering in them. They\'re warm, but they don\'t burn.',
            spot: '👀 A bird as bright as a sunrise... a Phoenix! Walk up next to it.',
            asleep: '💤 It\'s asleep on a warm vent, glowing like the last coal of a campfire.',
            appear: 'A bird made of sunset colors lands in front of you, and the ash turns warm and golden...'
        },
        moods: {
            curious:  { icon: '✨', text: '<b>Tail feathers glowing.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Hopping closer.</b> It wants a taste of your Savory Bites.' },
            nervous:  { icon: '💢', text: '<b>Sparks flying!</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Pegasus': {
        dest: 'meadow', rank: 9, weight: 1,
        names: ['Zephyr', 'Cirrus', 'Breeze', 'Nimbus', 'Skye', 'Feather', 'Comet', 'Aurora', 'Bolt', 'Cloudy'],
        variant: { wild: 'Sky', rare: 'Golden' },
        nerveStart: 42, humChance: 1.1,
        hum: 'Its wings lift a little with every high note', flee: 'gallops three steps and takes off into the clouds',
        words: {
            start: '🐾 Hoofprints that stop in the middle of the field. Then, much farther on, they start again...',
            spot: '👀 White wings and a golden mohawk... a Pegasus! Walk up next to it.',
            asleep: '💤 It\'s dozing with one wing over its nose, like a blanket.',
            appear: 'A winged horse trots down out of a low cloud and shakes its golden mohawk at you...'
        },
        moods: {
            curious:  { icon: '☁️', text: '<b>Wings half open.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Ears forward.</b> It smells your oats.' },
            nervous:  { icon: '💢', text: '<b>Stamping and flapping.</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Kelpie': {
        dest: 'coast', rank: 10, weight: 1,
        names: ['Loch', 'Morag', 'Brook', 'Tide', 'Kelpy', 'Eddy', 'Fergus', 'Willow', 'Current', 'Skye'],
        variant: { wild: 'Loch', rare: 'Deepwater' },
        nerveStart: 44, humChance: 1.15,
        hum: 'It tosses its dripping mane in time with your song', flee: 'dives into the surf with a splash',
        words: {
            start: '🐾 Wet hoofprints going round and round along the beach. They smell of seaweed.',
            spot: '👀 A horse with seaweed for a mane, standing in the shallows... a Kelpie! Walk up next to it.',
            asleep: '💤 It\'s asleep in the shallows, with only its nose above the water.',
            appear: 'A sea-green horse rises out of the waves, dripping, and looks at you with a very cheeky smile...'
        },
        moods: {
            curious:  { icon: '🌊', text: '<b>Pawing at the water.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Nostrils wide.</b> It smells your moonberries.' },
            nervous:  { icon: '💢', text: '<b>Backing into the waves.</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    // 🐉 A legend: only met through Fern's lesson, with a Dragon's Feast in the pack (js/legends.js)
    'Dragon': {
        dest: 'cinder', rank: 6, weight: 0, legend: true, fierce: true,
        names: ['Ashmantle'],
        variant: { wild: 'Elder', rare: 'Ember-crowned' },
        nerveStart: 30, humChance: 0.8,
        hum: 'She rumbles along, so deep the ground hums', flee: 'spreads her great wings and glides off over the cinders',
        place: 'smoke over the Cinder Flats', boltTrail: 'glided off over the cinders. Follow the scorched tracks',
        words: {
            start: '🔥 Enormous clawed footprints, and the ash is still warm. Something huge walked here not long ago.',
            spot: '👀 A great old dragon is curled on the warm rocks... Ashmantle! Walk up next to her.',
            asleep: '💤 She\'s dozing on a warm rock. Every snore puffs a little smoke ring.',
            gone: '🔥 Ashmantle has flown off for today. Come back tomorrow with another feast.',
            appear: 'An enormous old dragon lifts her head and looks at you with eyes like embers. She\'s wary... but she can smell the feast in your pack.'
        },
        moods: {
            curious:  { icon: '🔥', text: '<b>Eyes glowing softly.</b> She\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Nostrils flaring.</b> She smells the feast!' },
            nervous:  { icon: '💨', text: '<b>Smoke curling from her nose.</b> Don\'t rush her.' }
        }
    },
    // 🐙 The legend of the sea: only met through Fern's lesson, with a Deepsea Feast in the pack
    'Kraken': {
        dest: 'coast', rank: 8, weight: 0, legend: true, fierce: true,
        names: ['Brinewhisper'],
        variant: { wild: 'Deep', rare: 'Abyssal' },
        nerveStart: 30, humChance: 1.3,
        hum: 'She hums the tune right back to you, in harmony', flee: 'slips under the waves without a ripple',
        place: 'deep water', boltTrail: 'slid back into the sea. Follow the wet trail along the beach',
        words: {
            start: '🌊 Long, curling marks in the wet sand, as wide as a cart. Something huge came out of the sea tonight.',
            spot: '👀 Great curling arms in the shallows, and two gentle eyes... Brinewhisper! Walk up next to her.',
            asleep: '💤 She\'s floating half asleep at the water\'s edge, humming in her dreams.',
            gone: '🌊 Brinewhisper has sunk back into the deep for today. Come back tomorrow with another feast.',
            appear: 'A huge, gentle kraken rises from the shallows and studies you with eyes as big as dinner plates. She\'s wary... but she smells the feast.'
        },
        moods: {
            curious:  { icon: '🎵', text: '<b>Humming softly.</b> She\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Arms reaching closer.</b> She smells the feast!' },
            nervous:  { icon: '💧', text: '<b>Sinking lower in the water.</b> Don\'t rush her.' }
        }
    },
    'Selkie': {
        dest: 'coast', rank: 9, weight: 1,
        names: ['Marlow', 'Skerry', 'Nessa', 'Rona', 'Finn', 'Brine', 'Murdo', 'Isla', 'Tamsin', 'Wave'],
        variant: { wild: 'Grey', rare: 'Silver' },
        nerveStart: 38, humChance: 1.2,
        hum: 'It closes its eyes and sways to your song', flee: 'slips back into the waves',
        words: {
            start: '🐾 Long flipper marks lead up the beach from the water. A selkie came ashore!',
            spot: '👀 Big dark eyes watching from the sand... a Selkie! Walk up next to it.',
            asleep: '💤 It\'s sunning itself on the sand, fast asleep.',
            appear: 'A sleek grey seal lifts its head and studies you with enormous, gentle eyes...'
        },
        moods: {
            curious:  { icon: '👀', text: '<b>Big eyes, head up.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Whiskers twitching.</b> It smells your moonberries.' },
            nervous:  { icon: '💢', text: '<b>Edging toward the water.</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Púca': {
        dest: 'meadow', rank: 5, weight: 1,
        names: ['Shadow', 'Thistle', 'Moonbeam', 'Riddle', 'Mist', 'Puzzle', 'Dusk', 'Sloe', 'Changeling', 'Wisp'],
        variant: { wild: 'Hill', rare: 'Starlit' },
        nerveStart: 42, humChance: 1.1,
        hum: 'Its starry mane glimmers in time with your tune', flee: 'turns into a hare and bounds away',
        words: {
            start: '🐾 Hoofprints... then hare prints... then hoofprints again. Something tricky lives here.',
            spot: '👀 A dusky pony with golden eyes, half hidden in the grass... a Púca! Walk up next to it.',
            asleep: '💤 It\'s dozing in the long grass, its mane full of tiny stars.',
            appear: 'A shy, shaggy pony watches you with golden eyes. For a moment it looked like a goat...'
        },
        moods: {
            curious:  { icon: '✨', text: '<b>Mane sparkling.</b> It\'s curious about you.' },
            sniffing: { icon: '👃', text: '<b>Ears forward.</b> It smells your oats.' },
            nervous:  { icon: '💢', text: '<b>Flickering shapes!</b> It\'s nervous. Don\'t rush it.' }
        }
    },
    'Wisp': {
        dest: 'woods', rank: 3, weight: 2,
        names: ['Flicker', 'Glow', 'Lumi', 'Candle', 'Ember', 'Shimmer', 'Halo', 'Twinkle', 'Beacon', 'Spark'],
        variant: { wild: 'Will-o\'', rare: 'Starlit' },
        nerveStart: 35, humChance: 1.25,
        hum: 'It flickers brighter with your tune', flee: 'blinks out and reappears behind a tree',
        words: {
            start: '✨ Follow the floating lights. Wisps drift out at dusk.',
            spot: '👀 A soft teal light bobbing between the trees... a Wisp! Walk up next to it.',
            asleep: '💤 It\'s glowing very dimly. A sleepy wisp is a calm wisp.',
            appear: 'A little flame drifts toward you, flickering shyly...'
        },
        moods: {
            curious:  { icon: '💡', text: '<b>Glowing brightly.</b> It\'s curious about you.' },
            sniffing: { icon: '🍯', text: '<b>Drifting closer.</b> It wants your honey!' },
            nervous:  { icon: '💢', text: '<b>Flickering fast.</b> It\'s nervous. Don\'t rush it.' }
        }
    }
};

const BIOMES = {
    meadow:    { name: 'Greenhollow Meadow', icon: '🌾' },
    dunes:     { name: 'Whispering Dunes',   icon: '🏜️' },
    woods:     { name: 'Mossglen Woods',     icon: '🌲' },
    frostpeak: { name: 'Frostpeak',          icon: '❄️' },
    cinder:    { name: 'Cinder Flats',       icon: '🔥' },
    coast:     { name: 'Saltglass Coast',    icon: '🌊' }
};

// Names for a creature's favoriteBait. Crops use CROPS; these are the ones coming later.
const BAIT_NAMES = {
    dragonsFeast: '🍖 Dragon\'s Feast (a legend recipe)',
    deepseaFeast: '🐚 Deepsea Feast (a legend recipe)'
};

const TIER_NAMES = { starter: 'Starter', early: 'Early', mid: 'Mid', late: 'Late', legend: 'Legend' };

/* The Loop page: the six ways the park, the farm and exploring help each other.
   Each one lights up in the journal the first time it happens in your game. */
/* ----- Fern's lessons 📜 (js/story.js) -----
   Fern writes her star pupil a lesson at a time, like assignments back at
   the academy. Each lesson has a few simple tasks; finish them all and her
   letter arrives with a reward, and a little more of her own story.
   The task checks live in js/story.js (STORY_CHECKS), keyed by task id. */
const STORY = [
    { key: 'gates', title: 'Open the Gates', reward: 500,
      intro: 'Your first real assignment, Keeper. An empty sanctuary is just a garden with a fence. Fill it, and let people in.',
      tasks: [
          { id: 'open',    text: 'Open the park to guests' },
          { id: 'friends2', text: 'Befriend 2 kinds of creature in the Wildlands' },
          { id: 'stars15', text: 'Reach a ⭐ 1.5 park rating' }
      ],
      letter: ['Top marks! I knew you would be good at this.',
          'I have a confession. I didn\'t pick this sanctuary at random. I grew up here. My grandmother was its Keeper, and I spent every summer of my childhood mucking out pens and getting nibbled by gnomes.',
          'Seeing the gates open again made this old teacher cry into her tea. Don\'t tell anyone.'] },
    { key: 'roots', title: 'Roots and Honey', reward: 1000,
      intro: 'A Keeper who only looks after the park soon runs out of carrots. Tend the farm, keep bees, and walk a little farther into the wild.',
      tasks: [
          { id: 'farm2', text: 'Reach farm rank 2 at the Homestead' },
          { id: 'hive',  text: 'Set up a beehive at the Homestead' },
          { id: 'rank3', text: 'Reach Explorer rank 3' }
      ],
      letter: ['Wonderful work. The farm looks like it did when I was small.',
          'Grandmother had a hive just where yours is. She swore the bees could tell a good Keeper from a bad one. They never stung her once. They stung me constantly.',
          'Park, farm and wild: each one helps the other two. That is the whole secret of this place, and now you know it too.'] },
    { key: 'room', title: 'Room to Grow', reward: 2500,
      intro: 'The sanctuary used to be much bigger. The old land is still out there under the brambles. Win it back, and make the place beautiful.',
      tasks: [
          { id: 'area1',    text: 'Buy and clear one of the old park areas' },
          { id: 'friends8', text: 'Befriend 8 kinds of creature (📖 journal)' },
          { id: 'decor',    text: 'Put up a decoration for your guests' }
      ],
      letter: ['Look at it! Paths where there were brambles, and guests on benches.',
          'You should know why the sanctuary closed. The year I left for the academy, a great storm came in off the sea. The fences broke, the creatures scattered, and Grandmother was too old to start again. The gates stayed shut for thirty years.',
          'Most of the creatures found their own way home to the wild. You have been meeting their great-great-grandchildren.'] },
    { key: 'wider', title: 'The Wider World', reward: 5000,
      intro: 'A good Keeper knows every corner of the wild, every creature in the park, and what the newspapers say about both.',
      tasks: [
          { id: 'rank6',  text: 'Reach Explorer rank 6 (the Cinder Flats)' },
          { id: 'critic3', text: 'Get a review of 3 stars or more from the critic' },
          { id: 'study1', text: 'Fully study one kind of creature (📖)' }
      ],
      letter: ['Three stars in the Griffin Gazette! I have it pinned on my office door.',
          'Now I can tell you about the two who never came back. Ashmantle, the old dragon, who slept on the warm rocks of the Cinder Flats and let me ride on her tail. And Old Brinewhisper, the kraken, who sang in the lagoon at night so the whole sanctuary could sleep.',
          'Legends don\'t come home to just anyone. They come home to a place they trust.'] },
    { key: 'promises', title: 'Old Promises', reward: 8000,
      intro: 'If the legends are ever to return, the sanctuary has to be the best it has ever been. Grandmother\'s park had a 3.5-star sign by the gate. Beat it.',
      tasks: [
          { id: 'stars35',   text: 'Reach a ⭐ 3.5 park rating' },
          { id: 'friends14', text: 'Befriend 14 kinds of creature (📖 journal)' },
          { id: 'cinder',    text: 'Own the Cinder Flats park area' }
      ],
      letter: ['Keeper, sit down. I have news.',
          'A fisherman in the village saw a great dark shape gliding over the Cinder Flats last night, with wings wider than a barn. I think Ashmantle is watching the sanctuary.',
          'You have kept every promise I made to this place. Your next lesson is the hardest one I will ever set you.'] },
    { key: 'dragon', title: 'The Dragon\'s Return', reward: 10000, prize: 'Ashmantle, home at last',
      hero: () => art('dragon'),
      intro: 'Ashmantle will only come down to a sanctuary she trusts. Make the park shine, build her a roost, cook the feast she loved, then go and meet her in the Cinder Flats.',
      tasks: [
          { id: 'stars40',   text: 'Reach a ⭐ 4.0 park rating' },
          { id: 'guests600', text: 'Welcome 600 guests in total' },
          { id: 'roost',     text: 'Build a Dragon\'s Roost: a closed pen of 24+ squares with a 🌋 Lava rock and a meat trough' },
          { id: 'dfeast',    text: 'Cook a 🍖 Dragon\'s Feast in the Homestead pot' },
          { id: 'dragon',    text: 'Bring the feast to the 🔥 Cinder Flats and win the Dragon\'s trust' }
      ],
      letter: ['I watched the whole thing from the hill with my old telescope. You walked right up to the oldest dragon in the world holding a plate of dinner. Grandmother would have fainted.',
          'Ashmantle is home. When she curls up on the warm rocks of your roost, every creature in the valley will know the sanctuary is truly alive again. Expect crowds: word travels fast when a dragon comes back.',
          'There is one more who never came home. On quiet nights I still think I can hear her singing.'] },
    { key: 'kraken', title: 'The Kraken\'s Song', reward: 15000, prize: 'Brinewhisper, home in your lagoon',
      hero: () => art('kraken'),
      intro: 'Old Brinewhisper sang in the lagoon every night of my childhood. To call her home you\'ll need a friend from the sea, a lagoon worthy of her, and a feast from the deep.',
      tasks: [
          { id: 'selkie', text: 'Befriend a Selkie on the 🌊 Saltglass Coast' },
          { id: 'lagoon', text: 'Build a Great Lagoon: a closed pen of 24+ squares, at least half 💧 Pond, with a 🐚 Big shell' },
          { id: 'kfeast', text: 'Cook a 🐚 Deepsea Feast in the Homestead pot' },
          { id: 'kraken', text: 'Bring the feast to the 🌊 Saltglass Coast and win the Kraken\'s trust' }
      ],
      letter: ['Keeper, I\'m writing this by the open window. I can hear her. The whole valley can hear her.',
          'Brinewhisper is singing in your lagoon, the same old song she sang when I was six. I had forgotten the second verse. I don\'t think I will forget it again.',
          'Grandmother used to say a sanctuary is only finished when every creature in the valley has a page in the Keeper\'s journal. She never managed it. Neither did I. I have a feeling you might.'] },
    { key: 'journal', title: 'The Finished Journal', reward: 25000, prize: 'a golden Statue of Fern for the park (in the build bar, free)',
      hero: () => art('fernstatue'), after: () => { if (!story().thanks) showThanks(); },
      intro: 'Your final lesson, and the one I never finished myself: a page in the journal for every creature in the valley, and a sanctuary where every part helps every other.',
      tasks: [
          { id: 'alljournal', text: 'Befriend every kind of creature in the valley (📖 journal)' },
          { id: 'allloop',    text: 'Light up every link on the 🔗 Loop page of the journal' }
      ],
      letter: ['Keeper, I have read your journal from cover to cover. Twice. Every creature in the valley, every one of them a friend.',
          'You have done what Grandmother dreamed of and what I never could. The sanctuary is whole again, and it is yours now. Truly yours. I\'m enclosing your title: Grand Keeper of the Sanctuary.',
          'I\'m coming to visit next week. Please put the kettle on, and ask Ashmantle not to sit on my hat this time.'] }
];
/* ----- The legends 🐉 (js/legends.js) -----
   The Dragon (and later the Kraken) can't be bought or met by chance. Fern's
   lesson for each one asks for a top park, a special home and a feast cooked
   at the Homestead. With all that ready, the next trip to its zone (with the
   feast in your pack) meets the legend itself. */
const LEGENDS = {
    Dragon: { lesson: 'dragon', dest: 'cinder', feast: 'dragonsFeast', home: 'roost', buzzDays: 7 },
    Kraken: { lesson: 'kraken', dest: 'coast', feast: 'deepseaFeast', home: 'lagoon', buzzDays: 7 }
};
// Legend recipes, cooked at the Homestead pot. Kept in state.farm.feasts.
const FEASTS = {
    dragonsFeast: { name: 'Dragon\'s Feast', icon: '🍖', art: 'dragonfeast', lesson: 'dragon',
        needs: { savoryBites: 3, melon: 2, honey: 2 }, trust: 40, nerve: -30,
        say: 'slow-roasted Savory Bites and Meatmelons, glazed with honey' },
    deepseaFeast: { name: 'Deepsea Feast', icon: '🐚', art: 'deepseafeast', lesson: 'kraken',
        needs: { berry: 4, honey: 3, savoryBites: 2 }, trust: 40, nerve: -30,
        say: 'moonberries and Savory Bites in honey, served in a giant shell' }
};
// Special homes: a closed pen of `size`+ squares with this prop and trough inside
const LEGEND_HOMES = {
    roost: { name: 'Dragon\'s Roost', icon: '🌋', size: 24, prop: 'lavarock', trough: 'meat' },
    lagoon: { name: 'Great Lagoon', icon: '🐚', size: 24, prop: 'bigshell', pondShare: 0.5 }      // no trough: a kraken fishes for itself
};

const LOOP_LINKS = [
    { key: 'wildFarm', from: '🧭', to: '🏡', title: 'Exploring grows the farm',  text: 'Explorer rank 2 brings home Starflower seeds and beekeeping.', hint: 'Reach Explorer rank 2.' },
    { key: 'wildPark', from: '🧭', to: '🏞️', title: 'Wild friends join the park', text: 'A creature you befriended in the wild moved into your park.', hint: 'Befriend a creature on a trip and let it out in a pen.' },
    { key: 'parkWild', from: '🏞️', to: '🧭', title: 'The park pays for trips',     text: 'Park money bought supplies for an expedition.', hint: 'Head out from the Wildlands Trailhead.' },
    { key: 'parkFarm', from: '🏞️', to: '🏡', title: 'The park builds the farm',    text: 'Park money bought a bed, a beehive or Pip\'s help.', hint: 'Buy a garden bed, the beehive or hire Pip.' },
    { key: 'farmPark', from: '🏡', to: '🏞️', title: 'The farm feeds the park',     text: 'Homegrown food filled a trough for free.', hint: 'Refill a trough with moonberries or meatmelons from the pantry.' },
    { key: 'farmWild', from: '🏡', to: '🧭', title: 'The farm packs your bait',    text: 'Lures from the pantry went along on a trip.', hint: 'Grow carrots or honey, then go on a trip.' }
];

/* The Keeper's bait bag: lures from the pantry ride along on every trip, and
   any that aren't used come back in the bag. Later, in the Wildlands, the
   Keeper places bait from this bag on the map. */
const BAIT_BAG = {
    size: 10,                      // how many lures fit in the bag, all kinds together
    kinds: ['carrot', 'honey', 'frostroot', 'savoryBites', 'berry', 'oats']     // pantry foods that count as bait
};

/* The beehive turns blooming Starflowers into honey drops for Woods trips.
   Each blooming bed adds to the hive; Fairies living in your park make the
   bees busier (the park helping the farm). */
const HIVE = {
    price: 300,
    explorerRank: 2,          // you learn beekeeping on the way to Mossglen Woods
    secondsPerHoney: 120,     // one honey drop every 2 game minutes per blooming bed...
    maxBlooms: 3,             // ...counting up to 3 blooming beds
    fairyBoost: 0.25,         // each Fairy in a closed pen: +25% faster...
    maxFairyBoost: 1,         // ...up to twice as fast
    maxHoney: 20              // the hive stops when the pantry holds this many
};
