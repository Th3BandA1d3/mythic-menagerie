/* =========================================================================
   🌍 ONLINE PARKS (v2.35.0): visit a friend's park while you're both online
   -------------------------------------------------------------------------
   How it works, in plain words:
   1. You pick a name from word lists (nobody can type anything rude) and
      flip "Go online". Your name, park name and star rating are put on a
      shared list that every online player can see.
   2. You tap Visit next to someone. Their game asks them "Let them in?".
   3. If they say yes, their game sends a packed-up copy of their map, and
      then, every 2 seconds, where their creatures, guests and Keeper are.
   4. Your game shows that in a visit window. Your own park pauses
      while you're away, and nothing in your save changes.
   5. (v2.36.0) Visitors walk around by tapping the ground, and everyone
      can say friendly phrases picked from a list (see section 11).
   6. When either of you leaves or goes offline, the visit ends.
   Fern's Grove, Fern's own perfect park, lives in js/grove.js.

   The messages travel through Firebase Realtime Database, a free Google
   service that passes small bits of data between phones. The game only
   loads Firebase when you actually go online, so it stays fast for
   everyone else.

   There is also a TEST MODE that needs no account: open the game with
   ?net=local at the end of its address in two tabs of the same browser,
   and the two tabs can see and visit each other.
   ========================================================================= */

/* ----- 1. Your Firebase settings -----
   Firebase gives you a little block of settings called the "web config"
   when you add a web app to your project. Paste it here, between the { }.
   (It is safe to be public: the safety rules in docs/firebase-rules.json
   decide who may read and write what.) Set it to null to switch online
   play off. */
const FIREBASE_CONFIG = {
    apiKey: 'AIzaSyDhbqaDnwJOYZvxA7CPB1ONC-AgtsRRfho',
    authDomain: 'mythic-menagerie-4a644.firebaseapp.com',
    databaseURL: 'https://mythic-menagerie-4a644-default-rtdb.firebaseio.com',
    projectId: 'mythic-menagerie-4a644',
    storageBucket: 'mythic-menagerie-4a644.firebasestorage.app',
    messagingSenderId: '910942423926',
    appId: '1:910942423926:web:14c4c1ddddacdbe60f4857'
};
const FIREBASE_VERSION = '13.5.1';      // the Firebase library version we load from Google

const ONLINE = {
    liveEvery: 2000,        // send creature/guest positions every 2 seconds
    mapEvery: 30000,        // re-send the whole map every 30 seconds (in case you built something)
    heartbeat: 120000,      // refresh your line on the player list every 2 minutes
    staleAfter: 600000,     // hide list lines that haven't been refreshed for 10 minutes
    knockWait: 30000,       // how long a knock waits for an answer
    stickerWait: 6000,      // a short wait between stickers, so nobody spams
    maxVisitors: 3,         // at most 3 visitors at a time
    packVersion: 1          // bump if the packed-park format ever changes
};

/* ----- 2. Names come from lists, never from typing ----- */
const NAME_WORDS = ['Brave', 'Sunny', 'Misty', 'Lucky', 'Jolly', 'Swift', 'Gentle', 'Clever', 'Cosmic', 'Mossy',
    'Starry', 'Cozy', 'Bold', 'Sleepy', 'Sparkly', 'Happy', 'Quiet', 'Wild', 'Golden', 'Frosty'];
const PARK_WORDS = ['Sunny', 'Misty', 'Moonlit', 'Emerald', 'Starfall', 'Willow', 'Thistle', 'Amber', 'Crystal',
    'Maple', 'Ember', 'Frost', 'Coral', 'Honey', 'Velvet', 'Silver'];
const PARK_PLACES = ['Meadows', 'Hollow', 'Grove', 'Glen', 'Vale', 'Gardens', 'Reserve', 'Sanctuary', 'Haven',
    'Park', 'Wilds', 'Springs'];
const nameCreatures = () => CREATURES.map(c => c.name);

// The friendly stickers a visitor can send (nothing else can be sent)
const STICKERS = [['❤️', 'Love it!'], ['⭐', 'Amazing park!'], ['😍', 'So cute!'], ['🐉', 'Cool creatures!'],
    ['👋', 'Hi!'], ['🌸', 'Pretty paths!']];

// Is this a name our lists could have made? (Anything else is ignored.)
function validPlayerName(s) {
    if (typeof s !== 'string' || s.length > 40) return false;
    const m = s.match(/^([A-Za-z]+) (.+) (\d{1,2})$/);
    return !!m && NAME_WORDS.includes(m[1]) && nameCreatures().includes(m[2]) && +m[3] >= 1 && +m[3] <= 99;
}
function validParkName(s) {
    if (typeof s !== 'string' || s.length > 40) return false;
    const m = s.match(/^([A-Za-z]+) ([A-Za-z]+)$/);
    return !!m && PARK_WORDS.includes(m[1]) && PARK_PLACES.includes(m[2]);
}

/* ----- 3. What this phone remembers about online play -----
   Kept apart from the park save on purpose, so it can never harm a save. */
function onlineLoad(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v === null ? fallback : v; } catch (e) { return fallback; }
}
function onlineStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
}
function randomOnlineMe() {
    const pick = list => list[Math.floor(Math.random() * list.length)];
    return { word: pick(NAME_WORDS), creature: pick(['Gnome', 'Jackalope', 'Fairy']), num: 1 + Math.floor(Math.random() * 99),
             park1: pick(PARK_WORDS), park2: pick(PARK_PLACES), visitors: 'ask' };
}
let onlineMe = onlineLoad('mm-online-me', null) || randomOnlineMe();
const myPlayerName = () => `${onlineMe.word} ${onlineMe.creature} ${onlineMe.num}`;
const myParkName = () => `${onlineMe.park1} ${onlineMe.park2}`;

/* ----- 4. Everything the online code is keeping track of ----- */
const online = {
    net: null,              // the connection (Firebase, or the test mode)
    on: false,              // is "Go online" switched on?
    connecting: false,
    me: null,               // this phone's player id
    players: {},            // everyone on the list: { id: { name, park, stars, creatures, open, ver, at } }
    hidden: new Set(onlineLoad('mm-online-hidden', [])),   // players you chose to hide
    stops: [],              // "stop listening" functions to call when going offline
    heartbeatTimer: null,
    // You, as a host
    knocks: {},             // knocks waiting at your gate
    knockShown: null,       // the one knock on screen right now
    knockSeen: new Set(),   // knocks already answered (so they don't pop up twice)
    visitors: {},           // who's in your park right now
    liveTimer: null, mapTimer: null,
    stickerStop: null,
    // You, as a visitor
    knocking: null,         // { host, at, timer } while waiting at someone's gate
    visiting: null,         // { host, name, park } while in someone's park
    visitStops: [],
    lastSticker: 0
};
// visitOpen (declared in core.js) pauses your own park while you're visiting.

/* =========================================================================
   5. TWO WAYS TO CONNECT
   Both give the rest of the code the same few tools:
     start()              -> connects, gives back this phone's player id
     set(path, value)     -> writes a value (null deletes it)
     watch(path, fn)      -> calls fn(value) now and whenever it changes
     dropOnDisconnect(p)  -> delete this path if the phone drops off
     watchConnected(fn)   -> calls fn(true/false) when the connection comes and goes
     stop()               -> disconnects
   ========================================================================= */

// The real one: Firebase Realtime Database
function firebaseNet() {
    let db = null, m = null, uid = null;
    const ref = path => m.ref(db, path);
    return {
        kind: 'firebase',
        async start() {
            if (db) { m.goOnline(db); return uid; }
            const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}/`;
            const [appM, authM, dbM] = await Promise.all([
                import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-database.js')]);
            const app = appM.initializeApp(FIREBASE_CONFIG);
            const cred = await authM.signInAnonymously(authM.getAuth(app));   // no email or password: just a random id
            db = dbM.getDatabase(app);
            m = dbM;
            uid = cred.user.uid;
            return uid;
        },
        set(path, value) { return m.set(ref(path), value).catch(() => {}); },
        watch(path, fn) {
            // If the rules stop letting us read (for example, the host closed the park), treat it as "gone"
            return m.onValue(ref(path), snap => fn(snap.val()), () => fn(null));
        },
        dropOnDisconnect(path) { return m.onDisconnect(ref(path)).remove().catch(() => {}); },
        watchConnected(fn) { return m.onValue(ref('.info/connected'), snap => fn(!!snap.val())); },
        stop() { if (db) m.goOffline(db); }
    };
}

// The test one: tabs in the same browser share a pretend database in localStorage
function localNet() {
    const KEY = 'mm-net-local';
    let uid = null;
    const listeners = [];         // { path, fn, last }
    const dropList = new Set();   // paths to delete when this tab closes
    const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
    const parts = path => path.split('/').filter(Boolean);
    const getAt = (tree, path) => parts(path).reduce((n, k) => (n && typeof n === 'object' ? n[k] : undefined), tree);
    const fire = () => {
        const tree = read();
        listeners.forEach(l => {
            const v = getAt(tree, l.path);
            const s = JSON.stringify(v === undefined ? null : v);
            if (s !== l.last) { l.last = s; l.fn(v === undefined ? null : JSON.parse(s)); }
        });
    };
    const onStorage = e => { if (e.key === KEY) fire(); };
    const onLeave = () => { dropList.forEach(p => write(p, null, true)); };
    function write(path, value, quiet) {
        const tree = read();
        const keys = parts(path);
        let node = tree;
        keys.slice(0, -1).forEach(k => { if (!node[k] || typeof node[k] !== 'object') node[k] = {}; node = node[k]; });
        if (value === null || value === undefined) delete node[keys[keys.length - 1]];
        else node[keys[keys.length - 1]] = JSON.parse(JSON.stringify(value));
        try { localStorage.setItem(KEY, JSON.stringify(tree)); } catch (e) {}
        if (!quiet) fire();
    }
    return {
        kind: 'local',
        async start() {
            try { uid = sessionStorage.getItem('mm-net-uid'); } catch (e) {}
            if (!uid) { uid = 'tab' + Math.random().toString(36).slice(2, 10); try { sessionStorage.setItem('mm-net-uid', uid); } catch (e) {} }
            window.addEventListener('storage', onStorage);
            window.addEventListener('pagehide', onLeave);
            return uid;
        },
        set(path, value) { write(path, value); return Promise.resolve(); },
        watch(path, fn) {
            const l = { path, fn, last: undefined };
            listeners.push(l);
            fire();
            return () => { const i = listeners.indexOf(l); if (i >= 0) listeners.splice(i, 1); };
        },
        dropOnDisconnect(path) { dropList.add(path); return Promise.resolve(); },
        watchConnected(fn) { setTimeout(() => fn(true), 0); return () => {}; },
        stop() {
            onLeave();
            dropList.clear();
            window.removeEventListener('storage', onStorage);
            window.removeEventListener('pagehide', onLeave);
        }
    };
}

function onlineTestMode() { return /[?&]net=local\b/.test(location.search); }
function onlineAvailable() { return onlineTestMode() || !!FIREBASE_CONFIG; }

/* =========================================================================
   6. PACKING A PARK TO SHARE
   The map is 44 x 52 = 2,288 squares. Instead of sending every square's
   full details, we make a short list of the kinds of square used, then
   send each square as a number pointing into that list. Troughs,
   restrooms, litter and incubators send a few extra numbers.
   Money, the pantry and everything else in your save are never sent.
   ========================================================================= */
const BASE_TILE_TYPES = ['grass', 'brush', 'lane', 'fence', 'pengate', 'path', 'food', 'entrance', 'broken',
    'restroom', 'pond', 'incubator', 'cottage', 'tent'];
function knownTileTypes() { return new Set([...BASE_TILE_TYPES, ...Object.keys(TOOLS)]); }

function packPark() {
    const types = [], terrains = [], t = [], g = [], extra = [];
    const index = (list, v) => { let i = list.indexOf(v); if (i < 0) { list.push(v); i = list.length - 1; } return i; };
    for (let y = 0; y < GRID_SIZE.h; y++) for (let x = 0; x < GRID_SIZE.w; x++) {
        const tile = state.grid[y][x];
        const i = y * GRID_SIZE.w + x;
        t.push(index(types, tile.type));
        g.push(index(terrains, tile.terrain || 'meadow'));
        if (tile.type === 'food') extra.push([i, 'f', Math.round(tile.foodLevel || 0), tile.foodKind === 'meat' ? 'meat' : 'fruit']);
        else if (tile.type === 'restroom') extra.push([i, 'r', Math.round(tile.dirt || 0)]);
        else if (tile.type === 'path' && tile.litter) extra.push([i, 'l', tile.litter]);
        else if (tile.type === 'incubator' && tile.incubating) {
            const inc = tile.incubating;
            extra.push([i, 'i', inc.species, Math.round(inc.left), Math.round(inc.total || inc.left)]);
        }
    }
    const hab = [...habitatTiles].map(k => { const [x, y] = k.split(',').map(Number); return y * GRID_SIZE.w + x; });
    return JSON.stringify({ v: ONLINE.packVersion, w: GRID_SIZE.w, h: GRID_SIZE.h, types, terrains, t, g, extra, hab,
        areas: state.areas, open: !!state.parkOpen, stars: Math.round((state.rating || 1) * 10) / 10,
        name: myPlayerName(), park: myParkName() });
}

// Turns a packed park back into squares, checking every value first.
// Anything unexpected and we refuse it, so a broken or tampered message
// can never put strange code on your screen.
function unpackPark(text) {
    let p;
    try { p = JSON.parse(text); } catch (e) { return { problem: 'broken' }; }
    if (!p || p.v !== ONLINE.packVersion) return { problem: 'version' };
    if (p.w !== GRID_SIZE.w || p.h !== GRID_SIZE.h) return { problem: 'version' };
    const count = p.w * p.h;
    const okTypes = knownTileTypes();
    if (!Array.isArray(p.types) || !Array.isArray(p.terrains) || !Array.isArray(p.t) || !Array.isArray(p.g)) return { problem: 'broken' };
    if (p.t.length !== count || p.g.length !== count) return { problem: 'broken' };
    if (!p.types.every(s => okTypes.has(s))) return { problem: 'version' };
    if (!p.terrains.every(s => typeof s === 'string' && /^[a-z]{1,12}$/.test(s))) return { problem: 'broken' };
    const grid = [];
    for (let y = 0; y < p.h; y++) {
        const row = [];
        for (let x = 0; x < p.w; x++) {
            const i = y * p.w + x;
            const type = p.types[p.t[i]], terrain = p.terrains[p.g[i]];
            if (type === undefined || terrain === undefined) return { problem: 'broken' };
            row.push({ type, terrain, foodLevel: 0 });
        }
        grid.push(row);
    }
    const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
    (Array.isArray(p.extra) ? p.extra : []).slice(0, count).forEach(e => {
        if (!Array.isArray(e)) return;
        const i = num(e[0], 0, count - 1), tile = grid[Math.floor(i / p.w)][i % p.w];
        if (e[1] === 'f' && tile.type === 'food') { tile.foodLevel = num(e[2], 0, 100); tile.foodKind = e[3] === 'meat' ? 'meat' : 'fruit'; }
        else if (e[1] === 'r' && tile.type === 'restroom') tile.dirt = num(e[2], 0, 100);
        else if (e[1] === 'l' && tile.type === 'path') tile.litter = num(e[2], 0, 3);
        else if (e[1] === 'i' && tile.type === 'incubator' && CREATURES.some(c => c.name === e[2])) {
            tile.incubating = { species: e[2], left: num(e[3], 0, 99999), total: num(e[4], 1, 99999) };
        }
    });
    const habitat = new Set();
    (Array.isArray(p.hab) ? p.hab : []).slice(0, count).forEach(i => {
        i = Number(i);
        if (Number.isInteger(i) && i >= 0 && i < count) habitat.add(`${i % p.w},${Math.floor(i / p.w)}`);
    });
    const areas = {};
    if (p.areas && typeof p.areas === 'object') Object.keys(p.areas).forEach(k => {
        if (AREAS[k] && (p.areas[k] === 'cleared' || p.areas[k] === 'owned')) areas[k] = p.areas[k];
    });
    return { grid, habitat, areas, parkOpen: !!p.open, stars: num(p.stars, 0, 5),
             name: validPlayerName(p.name) ? p.name : 'A keeper', park: validParkName(p.park) ? p.park : 'A park' };
}

// Where everyone is right now (sent every 2 seconds while you have visitors)
function packLive() {
    const round = v => Math.round(v * 10) / 10;
    const looks = GUEST_LOOKS;
    const at = (list, v) => Math.max(0, list.indexOf(v));
    return JSON.stringify({
        c: state.creatures.slice(0, 300).map(c => [c.id, c.name, round(c.x), round(c.y), c.hatchIn > 0 ? 1 : 0,
            c.wild ? (c.golden ? 2 : 1) : 0]),
        g: state.guests.slice(0, 200).map(gu => [gu.id, round(gu.x), round(gu.y), at(looks.kinds, gu.look.kind),
            at(looks.skin, gu.look.skin), at(looks.hair, gu.look.hair), at(looks.shirt, gu.look.shirt), at(looks.hat, gu.look.hat)]),
        k: keeper ? [round(keeper.x), round(keeper.y)] : null
    });
}

function unpackLive(text) {
    let p;
    try { p = JSON.parse(text); } catch (e) { return null; }
    if (!p || typeof p !== 'object') return null;
    const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
    const W = GRID_SIZE.w - 1, H = GRID_SIZE.h - 1;
    const looks = GUEST_LOOKS;
    const pickFrom = (list, i) => list[num(i, 0, list.length - 1) | 0];
    const creatures = (Array.isArray(p.c) ? p.c : []).slice(0, 300).filter(c => Array.isArray(c))
        .map(c => ({ id: num(c[0], 0, 1e9) | 0, def: CREATURES.find(d => d.name === c[1]), x: num(c[2], 0, W), y: num(c[3], 0, H),
                     egg: c[4] === 1, wild: c[5] === 1 || c[5] === 2, golden: c[5] === 2 }))
        .filter(c => c.def);
    const guests = (Array.isArray(p.g) ? p.g : []).slice(0, 200).filter(g => Array.isArray(g))
        .map(g => ({ id: num(g[0], 0, 1e9) | 0, x: num(g[1], 0, W), y: num(g[2], 0, H),
                     look: { kind: pickFrom(looks.kinds, g[3]), skin: pickFrom(looks.skin, g[4]), hair: pickFrom(looks.hair, g[5]),
                             shirt: pickFrom(looks.shirt, g[6]), hat: pickFrom(looks.hat, g[7]) } }));
    const k = Array.isArray(p.k) ? { x: num(p.k[0], 0, W), y: num(p.k[1], 0, H) } : null;
    return { creatures, guests, keeper: k };
}

/* =========================================================================
   7. GOING ONLINE AND OFFLINE
   ========================================================================= */
async function goOnline() {
    if (online.on || online.connecting || !onlineAvailable()) return;
    online.connecting = true;
    renderOnline();
    try {
        online.net = online.net || (onlineTestMode() ? localNet() : firebaseNet());
        online.me = await online.net.start();
    } catch (e) {
        online.connecting = false;
        renderOnline();
        showToast("🌍 Couldn't go online. Check your internet and try again.");
        return;
    }
    online.connecting = false;
    online.on = true;
    const net = online.net, me = online.me;
    // If this phone drops off (closed, no signal), the server removes you from the list by itself
    online.stops.push(net.watchConnected(connected => {
        if (!connected || !online.on) return;
        net.dropOnDisconnect(`online/${me}`);
        net.dropOnDisconnect(`parks/${me}`);
        net.dropOnDisconnect(`knocks/${me}`);
        writeMyListing();
    }));
    online.stops.push(net.watch('online', list => { online.players = list || {}; renderOnlineList(); }));
    if ($('online-modal').classList.contains('show')) watchGroveCount(true);
    online.stops.push(net.watch(`knocks/${me}`, k => { online.knocks = k || {}; checkKnocks(); }));
    online.stops.push(net.watch(`parks/${me}/visitors`, v => visitorsChanged(v || {})));
    online.heartbeatTimer = setInterval(writeMyListing, ONLINE.heartbeat);
    renderOnline();
    showToast(`🌍 You're online as ${myPlayerName()}`);
}

function goOffline() {
    if (!online.on) return;
    if (online.visiting) leaveVisit(true);
    if (online.knocking) stopKnocking();
    const net = online.net, me = online.me;
    net.set(`online/${me}`, null);
    net.set(`parks/${me}`, null);
    net.set(`knocks/${me}`, null);
    online.stops.forEach(stop => { try { stop(); } catch (e) {} });
    online.stops = [];
    clearInterval(online.heartbeatTimer);
    stopHosting();
    hideKnockCard();
    watchGroveCount(false);
    online.on = false;
    online.players = {};
    online.knocks = {};
    online.visitors = {};
    renderHostPill();
    setTimeout(() => net.stop(), 300);      // give the last "remove me" a moment to go out
    renderOnline();
}

// Your line on the player list
function writeMyListing() {
    if (!online.on) return;
    online.net.set(`online/${online.me}`, {
        name: myPlayerName(), park: myParkName(),
        stars: Math.round((state.rating || 1) * 10) / 10,
        creatures: state.creatures.filter(c => !(c.hatchIn > 0)).length,
        open: onlineMe.visitors !== 'closed',
        ver: GAME_VERSION, at: Date.now()
    });
}

/* =========================================================================
   8. YOU AS A HOST: knocks at your gate, and sending your park to visitors
   ========================================================================= */
function checkKnocks() {
    Object.entries(online.knocks).forEach(([who, k]) => {
        if (online.knockSeen.has(who + ':' + (k && k.at))) return;
        const name = k && validPlayerName(k.name) ? k.name : null;
        if (!name) { answerKnock(who, false, 'no'); return; }                          // not a real name: ignore it
        if (onlineMe.visitors === 'closed') { answerKnock(who, false, 'closed'); return; }
        if (visitOpen) { answerKnock(who, false, 'busy'); return; }                     // you're away visiting someone
        if (Object.keys(online.visitors).length >= ONLINE.maxVisitors) { answerKnock(who, false, 'full'); return; }
        if (online.visitors[who]) { answerKnock(who, true); return; }                   // already inside (came back after a blip)
        if (!online.knockShown) showKnockCard(who, name, k.at);
    });
    // The knock on screen was taken back (they gave up or went offline)
    if (online.knockShown && !online.knocks[online.knockShown.who]) hideKnockCard();
}

function showKnockCard(who, name, at) {
    online.knockShown = { who, name, at };
    const card = $('knock-card');
    card.querySelector('.kn-who').textContent = name;
    card.querySelector('.kn-park').textContent = myParkName();
    card.classList.add('show');
    playSound('coin');
    clearTimeout(online.knockShown.timer);
    online.knockShown.timer = setTimeout(() => knockReply(false), ONLINE.knockWait);
}
function hideKnockCard() {
    if (online.knockShown) clearTimeout(online.knockShown.timer);
    online.knockShown = null;
    $('knock-card').classList.remove('show');
}
// Tapped "Let them in" or "Not now"
function knockReply(yes) {
    const k = online.knockShown;
    if (!k) return;
    hideKnockCard();
    answerKnock(k.who, yes, 'no');
    if (yes) showToast(`👋 ${k.name} is coming to visit!`);
    setTimeout(checkKnocks, 50);      // someone else might be waiting too
}

function answerKnock(who, yes, why) {
    const net = online.net, me = online.me;
    const k = online.knocks[who];
    online.knockSeen.add(who + ':' + (k && k.at));
    if (yes) {
        // Order matters: first let them in and send the park, then tell them, then clear the knock
        net.set(`parks/${me}/visitors/${who}`, true);
        net.set(`parks/${me}/snap`, packPark());
        net.set(`parks/${me}/live`, packLive());
    }
    net.set(`answers/${who}`, { host: me, ok: !!yes, why: yes ? '' : why, at: Date.now() })
        .then(() => net.set(`knocks/${me}/${who}`, null));
}

// Who's in your park changed
function visitorsChanged(v) {
    online.visitors = v;
    const count = Object.keys(v).length;
    if (count && !online.liveTimer) startHosting();
    if (!count && online.liveTimer) stopHosting(true);
    renderHostPill();
}

function startHosting() {
    const net = online.net, me = online.me;
    online.liveTimer = setInterval(() => net.set(`parks/${me}/live`, packLive()), ONLINE.liveEvery);
    online.mapTimer = setInterval(() => net.set(`parks/${me}/snap`, packPark()), ONLINE.mapEvery);
    online.stickerStop = net.watch(`parks/${me}/stickers`, list => {
        Object.entries(list || {}).forEach(([id, s]) => {
            net.set(`parks/${me}/stickers/${id}`, null);       // each sticker shows once
            const sticker = s && STICKERS[s.s];
            const from = s && online.players[s.from];
            if (!sticker) return;
            const name = from && validPlayerName(from.name) ? from.name : 'Your visitor';
            showToast(`${sticker[0]} ${name}: ${sticker[1]}`);
        });
    });
    startHostWalkers();
}

function stopHosting(clean) {
    clearInterval(online.liveTimer); clearInterval(online.mapTimer);
    online.liveTimer = online.mapTimer = null;
    if (online.stickerStop) { online.stickerStop(); online.stickerStop = null; }
    stopHostWalkers();
    if (clean && online.on) {
        online.net.set(`parks/${online.me}/snap`, null);
        online.net.set(`parks/${online.me}/live`, null);
        online.net.set(`parks/${online.me}/walkers`, null);
        online.net.set(`parks/${online.me}/chat`, null);
    }
}

// The little "👀 ... is visiting" pill at the top of your screen
function renderHostPill() {
    const ids = Object.keys(online.visitors);
    const pill = $('host-pill');
    if (!ids.length) { pill.classList.remove('show'); toggleHostChat(false); return; }
    const first = online.players[ids[0]];
    const name = first && validPlayerName(first.name) ? first.name : 'A visitor';
    pill.textContent = (ids.length === 1 ? `👀 ${name} is visiting` : `👀 ${ids.length} visitors in your park`) + '  ·  💬 Say hi';
    pill.classList.add('show');
    if ($('host-chat').classList.contains('show')) renderHostVisitors();
}

/* =========================================================================
   9. YOU AS A VISITOR: knock, wait, then look around
   ========================================================================= */
function visitPlayer(host) {
    if (!online.on || online.knocking || online.visiting) return;
    const p = online.players[host];
    if (!p || !validPlayerName(p.name)) return;
    const net = online.net, me = online.me;
    const at = Date.now();
    online.knocking = { host, at, name: p.name, park: validParkName(p.park) ? p.park : 'their park' };
    net.set(`answers/${me}`, null);
    net.set(`knocks/${host}/${me}`, { name: myPlayerName(), at });
    net.dropOnDisconnect(`knocks/${host}/${me}`);
    online.knocking.stop = net.watch(`answers/${me}`, a => {
        if (!a || a.host !== host || !online.knocking || a.at < at - 60000) return;
        const k = online.knocking;
        stopKnocking();
        net.set(`answers/${me}`, null);
        if (a.ok) openVisit(host, k.name, k.park);
        else showToast({ closed: `🔒 ${k.name} isn't taking visitors right now.`, busy: `🧭 ${k.name} is out visiting someone. Try again soon!`,
                         full: `🎟️ ${k.park} is full right now. Try again soon!` }[a.why] || `🙂 ${k.name} can't have visitors right now.`);
    });
    online.knocking.timer = setTimeout(() => {
        const k = online.knocking;
        stopKnocking();
        if (k) showToast(`⏳ ${k.name} didn't answer. Maybe they're busy!`);
    }, ONLINE.knockWait + 3000);
    renderOnlineList();
}

function stopKnocking() {
    const k = online.knocking;
    if (!k) return;
    clearTimeout(k.timer);
    if (k.stop) k.stop();
    online.net.set(`knocks/${k.host}/${online.me}`, null);
    online.knocking = null;
    renderOnlineList();
}

/* ----- The look-only visit window ----- */
const visitView = { scale: 1, tiles: [], els: {}, from: {}, to: {}, liveAt: 0, frame: 0, snapText: '', park: null };

function openVisit(host, name, park) {
    const net = online.net, me = online.me;
    online.visiting = { host, name, park };
    net.dropOnDisconnect(`parks/${host}/visitors/${me}`);
    $('visit-view').classList.remove('in-grove');
    toggleOnlineModal(false);
    visitOpen = true;                    // pauses your own park (see gameFrame in core.js)
    $('visit-title').textContent = park;
    $('visit-sub').textContent = `${name}'s park`;
    $('visit-note').textContent = 'Connecting…';
    $('visit-view').classList.add('show');
    buildVisitGrid();
    let seenMap = false;
    online.visitStops.push(net.watch(`parks/${host}/snap`, text => {
        if (!online.visiting) return;
        if (!text) {                                          // the host left, went offline or closed the park
            const who = online.visiting.name;
            leaveVisit(true);
            showToast(seenMap ? `🚪 ${who} closed the park gate. Back home you go!` : `🚪 ${who}'s park couldn't be opened.`);
            return;
        }
        if (text === visitView.snapText) return;
        const p = unpackPark(text);
        if (p.problem) {
            const who = online.visiting.name;
            leaveVisit(false);
            showToast(p.problem === 'version' ? `🔄 ${who} has a different version of the game. You both need the newest one to visit.`
                                              : `😕 ${who}'s park didn't arrive properly. Try again?`);
            return;
        }
        visitView.snapText = text;
        visitView.park = p;
        if (!seenMap) centerVisitView(visitStartSpot(p));   // their gate, which may not be where ours is (v2.39.0)
        if (!seenMap) startWalk(`parks/${host}`, visitStartSpot(p), visitWalkable(p));
        seenMap = true;
        drawVisitTiles(p);
        $('visit-stats').textContent = `⭐ ${p.stars.toFixed(1)}`;
        $('visit-note').textContent = '';
    }));
    online.visitStops.push(net.watch(`parks/${host}/live`, text => {
        if (!online.visiting || !text) return;
        const live = unpackLive(text);
        if (live) updateVisitEntities(live);
    }));
    visitView.frame = requestAnimationFrame(visitFrame);
    renderPhraseBar();
}

// Tapped "Go home" (or the visit ended by itself)
function leaveVisit(quiet) {
    if (!online.visiting) return;
    const { host, grove: inGrove } = online.visiting;
    stopWalk();                          // takes you off the map for everyone else first
    if (inGrove) stopGroveScene();
    online.visitStops.forEach(stop => { try { stop(); } catch (e) {} });
    online.visitStops = [];
    if (online.on && !inGrove) online.net.set(`parks/${host}/visitors/${online.me}`, null);
    online.visiting = null;
    cancelAnimationFrame(visitView.frame);
    $('visit-view').classList.remove('show', 'in-grove');
    closeWalkerCard();
    $('visit-log').innerHTML = '';
    $('visit-grid').innerHTML = '';
    $('visit-entities').innerHTML = '';
    visitView.tiles = []; visitView.els = {}; visitView.from = {}; visitView.to = {}; visitView.snapText = ''; visitView.park = null;
    visitOpen = false;                  // your park carries on from where it paused
    if (!quiet) showToast('🏠 Back in your own park');
}

function buildVisitGrid() {
    const world = $('visit-world'), grid = $('visit-grid');
    world.style.setProperty('--cols', GRID_SIZE.w);
    world.style.setProperty('--rows', GRID_SIZE.h);
    grid.innerHTML = '';
    visitView.tiles = [];
    for (let y = 0; y < GRID_SIZE.h; y++) {
        const row = [];
        for (let x = 0; x < GRID_SIZE.w; x++) {
            const el = document.createElement('div');
            el.className = 'tile';
            grid.appendChild(el);
            row.push(el);
        }
        visitView.tiles.push(row);
    }
    setVisitZoom(visitView.scale);
}

/* The game's own drawing code (renderTile) reads your park from a few
   shared names: state, tileElements, habitatTiles and showViewOverlay.
   To draw the friend's park with the very same code, we swap those to the
   friend's copy for a moment, draw every square, then swap straight back.
   It all happens in one go, so your own game never notices. */
function drawVisitTiles(p) {
    const keep = { state, tileElements, habitatTiles, showViewOverlay };
    try {
        state = Object.assign({}, keep.state, { grid: p.grid, areas: p.areas, parkOpen: p.parkOpen, farm: null });
        tileElements = visitView.tiles;
        habitatTiles = p.habitat;
        showViewOverlay = false;
        for (let y = 0; y < GRID_SIZE.h; y++) for (let x = 0; x < GRID_SIZE.w; x++) renderTile(x, y);
    } finally {
        state = keep.state;
        tileElements = keep.tileElements;
        habitatTiles = keep.habitatTiles;
        showViewOverlay = keep.showViewOverlay;
    }
    visitView.tiles.forEach(row => row.forEach(el => el.removeAttribute('title')));   // tap hints don't apply here
}

// Make, move or remove the friend's creatures, guests and Keeper
function updateVisitEntities(live) {
    const layer = $('visit-entities');
    const seen = new Set();
    const place = (key, x, y, make) => {
        seen.add(key);
        let el = visitView.els[key];
        if (!el) {
            el = make();
            layer.appendChild(el);
            visitView.els[key] = el;
            visitView.to[key] = { x, y };
        }
        visitView.from[key] = currentVisitPos(key);
        visitView.to[key] = { x, y };
    };
    live.creatures.forEach(c => place(`c${c.id}`, c.x, c.y, () => visitCreatureEl(c)));
    live.guests.forEach(g => place(`g${g.id}`, g.x, g.y, () => visitGuestEl(g)));
    if (live.keeper) place('keeper', live.keeper.x, live.keeper.y, visitKeeperEl);
    Object.keys(visitView.els).forEach(key => {
        if (seen.has(key)) return;
        visitView.els[key].remove();
        delete visitView.els[key]; delete visitView.from[key]; delete visitView.to[key];
    });
    // Eggs hatch while you watch
    live.creatures.forEach(c => {
        const el = visitView.els[`c${c.id}`];
        if (el && el.classList.contains('egg') !== c.egg) { el.remove(); delete visitView.els[`c${c.id}`]; place(`c${c.id}`, c.x, c.y, () => visitCreatureEl(c)); }
    });
    visitView.liveAt = performance.now();
    const counts = `⭐ ${visitView.park ? visitView.park.stars.toFixed(1) : '?'}  ·  🐾 ${live.creatures.filter(c => !c.egg).length}  ·  🧑 ${live.guests.length}`;
    $('visit-stats').textContent = counts;
}

function visitEntityEl(kind, picture) {
    const el = document.createElement('div');
    el.className = `entity ${kind}`;
    el.style.setProperty('--life', (0.8 + Math.random() * 0.45).toFixed(2));
    el.innerHTML = `<i class="shadow"></i><span class="sprite"><span class="face">${picture}</span></span>`;
    return el;
}
function visitCreatureEl(c) {
    const el = visitEntityEl('creature', '');
    el.classList.add(`c-${c.def.art}`);
    el.style.setProperty('--size', creatureSize(c.def));     // same sizes as in your own park
    if (c.wild) el.classList.add(c.golden ? 'golden' : 'wild');
    el.style.setProperty('--egg', c.def.egg[0]);
    el.style.setProperty('--spot', c.def.egg[1]);
    el.classList.toggle('egg', c.egg);
    if (c.egg || !useRig(el, c.def.art)) el.querySelector('.face').innerHTML = art(c.egg ? 'egg' : c.def.art);
    return el;
}
function visitGuestEl(g) {
    const look = g.look;
    const el = visitEntityEl('guest', art(`guest-${look.kind}`));
    el.style.cssText = `--skin:${look.skin};--hair:${look.hair};--shirt:${look.shirt};--hat:${look.hat};${guestRigColors(look)}`;
    useRig(el, `guest-${look.kind}`);
    return el;
}
function visitKeeperEl() {
    const el = visitEntityEl('keeper', art('keeper'));
    useRig(el, 'keeper');
    el.insertAdjacentHTML('beforeend', '<span class="say"></span>');      // the host's phrases show here
    return el;
}

// Where something is drawn right now, part-way between its last two spots
function currentVisitPos(key) {
    const from = visitView.from[key] || visitView.to[key], to = visitView.to[key];
    if (!to) return { x: 0, y: 0 };
    const k = Math.min(1, (performance.now() - visitView.liveAt) / ONLINE.liveEvery);
    return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
}

// Glides everyone smoothly between updates (about 60 times a second)
function visitFrame() {
    if (!online.visiting) return;
    Object.entries(visitView.els).forEach(([key, el]) => {
        const pos = currentVisitPos(key), to = visitView.to[key], from = visitView.from[key] || to;
        el.style.transform = `translate(${(pos.x * TILE).toFixed(1)}px, ${(pos.y * TILE).toFixed(1)}px)`;
        el.style.zIndex = 10 + Math.round(pos.y);
        if (el.dataset.rig) {
            const moving = performance.now() - visitView.liveAt < ONLINE.liveEvery && (to.x !== from.x || to.y !== from.y);
            rigTick(el, moving ? to.x - from.x : 0, moving ? to.y - from.y : 0, { idleSpecials: true });
        }
    });
    visitView.frame = requestAnimationFrame(visitFrame);
}

/* ----- Zoom and scroll: drag with a finger to look around, + and − to zoom ----- */
function setVisitZoom(scale) {
    const box = $('visit-scroll');
    const midX = (box.scrollLeft + box.clientWidth / 2) / visitView.scale, midY = (box.scrollTop + box.clientHeight / 2) / visitView.scale;
    visitView.scale = Math.max(0.4, Math.min(1.6, scale));
    const w = GRID_SIZE.w * TILE, h = GRID_SIZE.h * TILE;
    $('visit-size').style.width = `${w * visitView.scale}px`;
    $('visit-size').style.height = `${h * visitView.scale}px`;
    $('visit-world').style.transform = `scale(${visitView.scale})`;
    box.scrollLeft = midX * visitView.scale - box.clientWidth / 2;
    box.scrollTop = midY * visitView.scale - box.clientHeight / 2;
}
function zoomVisit(step) { setVisitZoom(visitView.scale * (step > 0 ? 1.25 : 0.8)); }
// Start looking at the park gate, where a real guest would walk in
function centerVisitView(spot) {
    const box = $('visit-scroll'), at = spot || ENTRANCE_POS;
    box.scrollLeft = (at.x + 6) * TILE * visitView.scale - box.clientWidth / 2;
    box.scrollTop = at.y * TILE * visitView.scale - box.clientHeight / 2;
}

/* ----- Stickers (v2.35.0). Since v2.36.0 visitors say phrases instead (section 11),
   but a friend on the older version can still send you a sticker. ----- */
function renderStickerBar() {
    $('visit-stickers').innerHTML = STICKERS.map(([e, words], i) =>
        `<button class="sticker" onclick="sendSticker(${i})" title="${words}">${e}<small>${words}</small></button>`).join('');
}
function sendSticker(i) {
    if (!online.visiting || !STICKERS[i]) return;
    const wait = ONLINE.stickerWait - (Date.now() - online.lastSticker);
    if (wait > 0) { $('visit-note').textContent = '🙂 One sticker at a time!'; return; }
    online.lastSticker = Date.now();
    const id = `${online.me}-${Date.now()}`;
    online.net.set(`parks/${online.visiting.host}/stickers/${id}`, { from: online.me, s: i, at: Date.now() });
    $('visit-note').textContent = `${STICKERS[i][0]} Sent "${STICKERS[i][1]}"`;
    playSound('coin');
    clearTimeout(sendSticker.timer);
    sendSticker.timer = setTimeout(() => { if (online.visiting) $('visit-note').textContent = ''; }, 2500);
}

/* =========================================================================
   10. THE 🌍 ONLINE PARKS CARD
   ========================================================================= */
function toggleOnlineModal(show) {
    $('online-modal').classList.toggle('show', show);
    if (show) { renderOnline(); $('online-modal').querySelector('.card').scrollTop = 0; }
    watchGroveCount(show);
}

// Fills the three name dropdowns and two park dropdowns (once)
function fillOnlinePickers() {
    const opts = (list, pick) => list.map(v => `<option${v === pick ? ' selected' : ''}>${v}</option>`).join('');
    $('on-word').innerHTML = opts(NAME_WORDS, onlineMe.word);
    $('on-creature').innerHTML = opts(nameCreatures(), onlineMe.creature);
    $('on-num').innerHTML = opts(Array.from({ length: 99 }, (_, i) => String(i + 1)), String(onlineMe.num));
    $('on-park1').innerHTML = opts(PARK_WORDS, onlineMe.park1);
    $('on-park2').innerHTML = opts(PARK_PLACES, onlineMe.park2);
    $('on-visitors').value = onlineMe.visitors === 'closed' ? 'closed' : 'ask';
}

// A dropdown changed
function onlinePicked() {
    onlineMe.word = $('on-word').value;
    onlineMe.creature = $('on-creature').value;
    onlineMe.num = +$('on-num').value;
    onlineMe.park1 = $('on-park1').value;
    onlineMe.park2 = $('on-park2').value;
    onlineMe.visitors = $('on-visitors').value === 'closed' ? 'closed' : 'ask';
    onlineStore('mm-online-me', onlineMe);
    $('on-preview').textContent = `${myPlayerName()} of ${myParkName()}`;
    writeMyListing();
}
function onlineDice() {
    const keepVisitors = onlineMe.visitors;
    onlineMe = randomOnlineMe();
    onlineMe.creature = nameCreatures()[Math.floor(Math.random() * nameCreatures().length)];
    onlineMe.visitors = keepVisitors;
    fillOnlinePickers();
    onlinePicked();
}

function onlineSwitch(on) {
    if (on) goOnline(); else goOffline();
}

function renderOnline() {
    if (!$('online-modal')) return;
    fillOnlinePickers();
    $('on-preview').textContent = `${myPlayerName()} of ${myParkName()}`;
    const sw = $('on-switch');
    sw.checked = online.on || online.connecting;
    sw.disabled = !onlineAvailable() || online.connecting;
    $('on-state').textContent = !onlineAvailable() ? 'Online parks are coming soon!'
        : online.connecting ? 'Connecting…' : online.on ? "You're online" : "You're offline";
    $('on-test').style.display = onlineTestMode() ? '' : 'none';
    renderOnlineList();
}

function renderOnlineList() {
    const box = $('on-list');
    if (!box) return;
    if (!online.on) {
        box.innerHTML = `<div class="on-empty">${onlineAvailable() ? 'Go online to see who else is playing.' : 'Online parks are coming soon!'}</div>`;
        return;
    }
    const now = Date.now();
    const rows = Object.entries(online.players)
        .filter(([id, p]) => id !== online.me && p && validPlayerName(p.name) && !online.hidden.has(id) && now - (Number(p.at) || 0) < ONLINE.staleAfter)
        .sort((a, b) => a[1].name.localeCompare(b[1].name));
    const hiddenCount = [...online.hidden].filter(id => online.players[id]).length;
    if (!rows.length) {
        box.innerHTML = '<div class="on-empty">Nobody else is online right now. Check back soon!</div>';
    } else {
        box.innerHTML = '';
        rows.forEach(([id, p]) => {
            const row = document.createElement('div');
            row.className = 'on-row';
            const park = validParkName(p.park) ? p.park : 'A park';
            const stars = Math.max(0, Math.min(5, Number(p.stars) || 0)).toFixed(1);
            const count = Math.max(0, Math.min(999, Number(p.creatures) || 0));
            const knockingHere = online.knocking && online.knocking.host === id;
            row.innerHTML = `<div class="on-who"><b></b><span></span><small>⭐ ${stars} · 🐾 ${count}</small></div>`;
            row.querySelector('b').textContent = p.name;
            row.querySelector('span').textContent = park;
            const visit = document.createElement('button');
            visit.className = 'on-visit';
            if (p.open === false) { visit.textContent = '🔒 Closed'; visit.disabled = true; }
            else if (knockingHere) { visit.textContent = 'Knocking…'; visit.disabled = true; }
            else { visit.textContent = 'Visit'; visit.disabled = !!online.knocking; visit.onclick = () => visitPlayer(id); }
            const hide = document.createElement('button');
            hide.className = 'on-hide';
            hide.textContent = 'Hide';
            hide.title = 'Hide this player from your list';
            hide.onclick = () => { online.hidden.add(id); onlineStore('mm-online-hidden', [...online.hidden]); renderOnlineList(); };
            row.append(visit, hide);
            box.appendChild(row);
        });
    }
    box.prepend(groveListRow());
    if (hiddenCount) {
        const undo = document.createElement('button');
        undo.className = 'on-unhide';
        undo.textContent = `Show ${hiddenCount} hidden player${hiddenCount > 1 ? 's' : ''}`;
        undo.onclick = () => { online.hidden.clear(); onlineStore('mm-online-hidden', []); renderOnlineList(); };
        box.appendChild(undo);
    }
}

/* =========================================================================
   11. WALK AND TALK (v2.36.0)
   -------------------------------------------------------------------------
   In any park you visit (a friend's, or Fern's Grove):
   - Tap the ground and your keeper walks there along paths and grass.
     Your spot is shared about twice a second while you walk, so everyone
     else in that park sees you stroll around.
   - Tap 💬 phrases to say something. Messages are picked from the list
     below, so nobody can type anything mean, share an address or bully
     anyone. Each player has just ONE message spot online, which gets
     replaced by their next one, so nothing piles up.
   - Tap another keeper to mute them: they vanish for you, with their
     messages. The park's owner can also send a visitor home.
   Where it lives online:  parks/<host>/walkers/<player>  and  .../chat/<player>
   (or grove/walkers and grove/chat in Fern's Grove).
   ========================================================================= */

// The phrases anyone can say. The number is what gets sent, so NEVER change the order
// or remove one: only add new ones at the end (and raise the limit in docs/firebase-rules.json).
const PHRASES = [
    '👋 Hi!', '😊 Hello, friend!', '❤️ Love your park!', '⭐ Amazing park!', '😍 So cute!',
    '🐉 Cool creatures!', '🌸 Pretty paths!', '👀 Come look at this!', '➡️ Follow me!', '⏳ Wait for me!',
    '😂 Ha ha!', '😮 Wow!', '👍 Yes!', '🙂 No thanks', '🙏 Thank you!',
    '🎉 Welcome!', '🦄 Which one is your favorite?', '🌿 Hi, Fern!', '👋 Bye! See you soon!'
];
// How Fern answers when you say something close to her in the Grove
const PHRASE_REPLIES_FERN = {
    0: 'Hi there! Welcome to my Grove!', 1: 'Hello, my friend!', 2: 'Thank you! It took me years to get it just right.',
    3: 'Thank you! Your park is lovely too, you know.', 4: 'Aren\u2019t they? I could watch them all day.',
    5: 'My favorite is the one right in front of you.', 6: 'The Hobs sweep them every morning.',
    7: 'Ooh, what did you find?', 8: 'Lead the way!', 9: 'Take your time, I\u2019m not going anywhere.',
    10: 'Ha! You always make me laugh.', 11: 'I know! It still surprises me too.', 14: 'You\u2019re very welcome.',
    15: 'That\u2019s my line!', 16: 'Today? The Kraken. Ask me again tomorrow!', 17: 'Hello, my star pupil!',
    18: 'Come back soon! The creatures will miss you.'
};
const WALK = {
    speed: 3.2,            // squares a second
    sendEvery: 500,        // share your spot at most twice a second while walking
    heartbeat: 25000,      // and once in a while when standing still, so you stay on the map
    staleAfter: 90000,     // a keeper not heard from for 90 seconds is hidden
    sayWait: 2500,         // a short wait between phrases, so nobody floods the chat
    bubbleFor: 5000,       // how long a speech bubble stays up
    maxOthers: 30,         // most other keepers shown at once
    logLines: 5            // lines kept in the little chat log
};

const walk = {
    room: null,            // 'parks/<host>' or 'grove'
    me: null,              // your spot {x, y} (part-way between squares while walking)
    path: [],              // squares still to walk
    canWalk: null,         // (x, y) => can you stand there?
    el: null,              // your keeper on the visit map
    others: {},            // everyone else: { id: { el, from, to, at } }
    seenChat: {},          // the last message seen from each player
    stops: [], lastSent: 0, lastSaid: 0, heartbeat: null, frame: 0, lastFrame: 0
};
const hostWalk = { others: {}, seenChat: {}, stops: [], frame: 0 };

// Every player gets their own outfit colors, worked out from their player id
function walkerLook(id) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
    const L = GUEST_LOOKS, pick = (list, s) => list[Math.abs(h >> s) % list.length];
    return { kind: pick(L.kinds, 1), skin: pick(L.skin, 3), hair: pick(L.hair, 5), shirt: pick(L.shirt, 7), hat: pick(L.hat, 9) };
}
function playerNameOf(id) {
    const p = online.players[id];
    return p && validPlayerName(p.name) ? p.name : 'A keeper';
}

function makeWalkerEl(id, name, mine) {
    const look = walkerLook(id);
    const el = visitEntityEl('guest walker', art(`guest-${look.kind}`));
    el.style.cssText = `--skin:${look.skin};--hair:${look.hair};--shirt:${look.shirt};--hat:${look.hat};${guestRigColors(look)}`;
    useRig(el, `guest-${look.kind}`);
    el.insertAdjacentHTML('beforeend', '<i class="walker-ring"></i><span class="walker-tag"></span><span class="say"></span>');
    el.querySelector('.walker-tag').textContent = mine ? 'You' : name;
    if (mine) el.classList.add('mine');
    else el.addEventListener('click', e => { e.stopPropagation(); openWalkerCard(id); });
    return el;
}

// Show a phrase in someone's speech bubble for a few seconds
function showSay(el, text) {
    if (!el) return;
    let b = el.querySelector('.say');
    if (!b) { b = document.createElement('span'); b.className = 'say'; el.appendChild(b); }
    b.textContent = text;
    b.classList.add('show');
    clearTimeout(b._hide);
    b._hide = setTimeout(() => b.classList.remove('show'), WALK.bubbleFor);
}
function addChatLog(boxId, who, text) {
    const box = $(boxId);
    if (!box) return;
    const line = document.createElement('div');
    line.innerHTML = '<b></b> <span></span>';
    line.querySelector('b').textContent = `${who}:`;
    line.querySelector('span').textContent = text;
    box.appendChild(line);
    while (box.children.length > WALK.logLines) box.firstChild.remove();
    box.scrollTop = box.scrollHeight;
}

// Check a shared spot before using it
function readSpot(w) {
    if (!w || typeof w !== 'object') return null;
    const x = Number(w.x), y = Number(w.y), at = Number(w.at);
    if (!isFinite(x) || !isFinite(y) || !isFinite(at)) return null;
    if (Date.now() - at > WALK.staleAfter) return null;
    return { x: Math.max(0, Math.min(GRID_SIZE.w - 1, x)), y: Math.max(0, Math.min(GRID_SIZE.h - 1, y)) };
}

// Other keepers moved: make, move or remove their figures in a layer
function updateWalkers(list, store, layer, skip) {
    const seen = new Set();
    Object.entries(list || {}).forEach(([id, w]) => {
        if (id === online.me || online.hidden.has(id) || (skip && skip(id))) return;
        if (!store[id] && Object.keys(store).length >= WALK.maxOthers) return;
        const spot = readSpot(w);
        if (!spot) return;
        seen.add(id);
        let o = store[id];
        if (!o || !o.el.isConnected) {
            o = store[id] = { el: makeWalkerEl(id, playerNameOf(id), false), from: spot, to: spot, at: performance.now() };
            layer.appendChild(o.el);
        }
        o.from = walkerPos(o);
        o.to = spot;
        o.at = performance.now();
    });
    Object.keys(store).forEach(id => { if (!seen.has(id)) { store[id].el.remove(); delete store[id]; } });
}
function walkerPos(o) {
    const k = Math.min(1, (performance.now() - o.at) / (WALK.sendEvery * 1.4));
    return { x: o.from.x + (o.to.x - o.from.x) * k, y: o.from.y + (o.to.y - o.from.y) * k };
}
function tickWalkers(store) {
    Object.values(store).forEach(o => {
        const p = walkerPos(o);
        o.el.style.transform = `translate(${(p.x * TILE).toFixed(1)}px, ${(p.y * TILE).toFixed(1)}px)`;
        o.el.style.zIndex = 10 + Math.round(p.y);
        const moving = performance.now() - o.at < WALK.sendEvery * 1.4 && (o.to.x !== o.from.x || o.to.y !== o.from.y);
        rigTick(o.el, moving ? o.to.x - o.from.x : 0, moving ? o.to.y - o.from.y : 0, { idleSpecials: true });
    });
}

/* ----- Typed messages: short, and checked before they're sent AND when they arrive -----
   Players may be kids talking to strangers, so a typed message:
   - is 20 characters at most (the database refuses anything longer),
   - can't hold a link, an email, a handle, a phone number or other long numbers,
   - can't name another chat app (so nobody is asked to go talk somewhere private),
   - can't hold rude words, even with spaces, dots or look-alike numbers in between.
   The same check runs on messages that arrive, in case someone changed their copy of the game. */
const TYPED = { maxLen: 20 };
const CHAT_BLOCK = {
    // rude words: matched anywhere, even squashed together ("f.u c k")
    squashed: ['fuck', 'fuk', 'shit', 'bitch', 'cunt', 'nigg', 'nigga', 'fag', 'slut', 'whore', 'pussy', 'dick', 'penis',
        'vagina', 'boob', 'porn', 'nude', 'naked', 'retard', 'killyourself', 'bastard', 'wank', 'twat'],
    // short words that are only rude on their own ("class" and "hello" are fine)
    words: ['ass', 'asshole', 'damn', 'hell', 'crap', 'piss', 'tit', 'tits', 'cock', 'hoe', 'hoes', 'stfu', 'wtf', 'die', 'kill', 'hate', 'stupid', 'idiot', 'dumb', 'ugly', 'loser', 'shut', 'sex', 'sexy', 'rape', 'cum', 'kys'],
    // other chat apps and personal details
    apps: ['snap', 'insta', 'discord', 'tiktok', 'whatsapp', 'kik', 'telegram', 'facebook', 'roblox', 'youtube', 'twitch',
        'phone', 'address', 'email', 'password', 'dm me', 'text me', 'call me', 'my age', 'how old', 'where do you live', 'school']
};
function chatSquash(text) {
    const look = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i', '|': 'i' };
    return text.toLowerCase().split('').map(c => look[c] || c).join('').replace(/[^a-z]/g, '');
}
// Returns '' when the message is fine, or a short reason when it isn't
function typedProblem(raw) {
    const text = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!text) return 'empty';
    if (text.length > TYPED.maxLen) return 'long';
    const low = text.toLowerCase();
    if (/(https?|www|\.(com|net|org|gg|io|ly|me|co|tv|app|xyz)\b|dot ?com|@|#)/.test(low)) return 'link';
    if ((low.match(/\d/g) || []).length >= 3) return 'number';
    const spaced = ` ${low.replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ')} `;
    if (CHAT_BLOCK.apps.some(w => spaced.includes(` ${w}`))) return 'private';          // at the start of a word: "snapchat" but not "dragonsnap"
    const squashed = chatSquash(text);
    if (CHAT_BLOCK.squashed.some(w => squashed.includes(w))) return 'rude';
    const words = spaced.trim().split(' ').map(w => chatSquash(w));
    if (words.some(w => CHAT_BLOCK.words.includes(w))) return 'rude';
    return '';
}
function typedClean(raw) { return String(raw || '').replace(/\s+/g, ' ').trim(); }
const TYPED_NOTES = {
    long: '✂️ 20 letters at most!', link: '🙂 No links or emails, please.', number: '🙂 No phone numbers or long numbers, please.',
    private: '🙂 Let\u2019s keep chat here in the game, and keep personal details private.', rude: '🙂 Let\u2019s keep it friendly!'
};

// New messages arrived: bubbles and log lines for the ones we haven't shown yet
function chatArrived(list, seenChat, onSay) {
    Object.entries(list || {}).forEach(([id, m]) => {
        if (id === online.me || online.hidden.has(id) || !m) return;
        const at = Number(m.at);
        if (!isFinite(at)) return;
        let text = '', p = -1;
        if (typeof m.t === 'string') {
            if (typedProblem(m.t)) return;                 // checked again here, whoever sent it
            text = typedClean(m.t);
        } else {
            p = Number(m.p);
            if (!Number.isInteger(p) || !PHRASES[p]) return;
            text = PHRASES[p];
        }
        if (at <= (seenChat[id] || 0)) return;
        seenChat[id] = at;
        if (Date.now() - at > 30000) return;              // old news from before you arrived
        onSay(id, text, p);
    });
}

/* ----- You, walking around someone else's park ----- */
function startWalk(room, start, canWalk) {
    stopWalk();
    const net = online.net, me = online.me;
    walk.room = room;
    walk.me = { x: start.x, y: start.y };
    walk.path = [];
    walk.canWalk = canWalk;
    walk.seenChat = {};
    walk.el = makeWalkerEl(me, myPlayerName(), true);
    $('visit-entities').appendChild(walk.el);
    net.dropOnDisconnect(`${room}/walkers/${me}`);
    net.dropOnDisconnect(`${room}/chat/${me}`);
    sendMySpot(true);
    walk.stops.push(net.watch(`${room}/walkers`, list => updateWalkers(list, walk.others, $('visit-entities'))));
    walk.stops.push(net.watch(`${room}/chat`, list => chatArrived(list, walk.seenChat, (id, text) => {
        const isHost = online.visiting && !online.visiting.grove && id === online.visiting.host;
        const who = isHost ? online.visiting.name : playerNameOf(id);
        showSay(isHost ? visitView.els.keeper : walk.others[id] && walk.others[id].el, text);
        addChatLog('visit-log', who, text);
    })));
    walk.heartbeat = setInterval(() => sendMySpot(true), WALK.heartbeat);
    walk.lastFrame = performance.now();
    walk.frame = requestAnimationFrame(walkFrame);
    $('visit-hint').classList.add('show');
    clearTimeout(startWalk.hintTimer);
    startWalk.hintTimer = setTimeout(() => $('visit-hint').classList.remove('show'), 6000);
}

function stopWalk() {
    if (!walk.room) return;
    if (online.on) {
        online.net.set(`${walk.room}/walkers/${online.me}`, null);
        online.net.set(`${walk.room}/chat/${online.me}`, null);
    }
    walk.stops.forEach(stop => { try { stop(); } catch (e) {} });
    walk.stops = [];
    clearInterval(walk.heartbeat);
    cancelAnimationFrame(walk.frame);
    Object.values(walk.others).forEach(o => o.el.remove());
    walk.others = {};
    if (walk.el) walk.el.remove();
    walk.el = null; walk.room = null; walk.me = null; walk.path = [];
    $('visit-hint').classList.remove('show');
}

function sendMySpot(force) {
    if (!walk.room || !online.on) return;
    const now = Date.now();
    if (!force && now - walk.lastSent < WALK.sendEvery) return;
    walk.lastSent = now;
    const r = v => Math.round(v * 10) / 10;
    online.net.set(`${walk.room}/walkers/${online.me}`, { x: r(walk.me.x), y: r(walk.me.y), at: now });
}

// Tapped the ground: find a way there along squares you can walk on
function walkTo(tx, ty) {
    if (!walk.room) return;
    const W = GRID_SIZE.w, H = GRID_SIZE.h;
    const ok = (x, y) => x >= 0 && y >= 0 && x < W && y < H && walk.canWalk(x, y);
    // Tapped a pen, a pond or a shop? Walk to the nearest square you can stand on
    let goal = null;
    for (let r = 0; r <= 4 && !goal; r++) {
        let best = null;
        for (let y = ty - r; y <= ty + r; y++) for (let x = tx - r; x <= tx + r; x++) {
            if (!ok(x, y)) continue;
            const d = Math.hypot(x - tx, y - ty);
            if (!best || d < best.d) best = { x, y, d };
        }
        goal = best;
    }
    if (!goal) return;
    const sx = Math.round(walk.me.x), sy = Math.round(walk.me.y);
    const key = (x, y) => y * W + x;
    const from = new Map([[key(sx, sy), -1]]);
    const queue = [[sx, sy]];
    while (queue.length) {
        const [x, y] = queue.shift();
        if (x === goal.x && y === goal.y) break;
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
            const nx = x + dx, ny = y + dy;
            if (ok(nx, ny) && !from.has(key(nx, ny))) { from.set(key(nx, ny), key(x, y)); queue.push([nx, ny]); }
        });
    }
    if (!from.has(key(goal.x, goal.y))) { $('visit-note').textContent = "🙂 Can't get there from here"; return; }
    const path = [];
    for (let k = key(goal.x, goal.y); k !== -1 && k !== key(sx, sy); k = from.get(k)) path.unshift({ x: k % W, y: Math.floor(k / W) });
    walk.path = path;
    $('visit-hint').classList.remove('show');
    showTapMark(goal.x, goal.y);
}

function showTapMark(x, y) {
    let mark = $('walk-mark');
    if (!mark) { mark = document.createElement('div'); mark.id = 'walk-mark'; $('visit-entities').appendChild(mark); }
    mark.style.transform = `translate(${x * TILE}px, ${y * TILE}px)`;
    mark.classList.remove('pop'); void mark.offsetWidth; mark.classList.add('pop');
}

function walkFrame(now) {
    if (!walk.room) return;
    const dt = Math.min(0.1, (now - walk.lastFrame) / 1000);
    walk.lastFrame = now;
    let dx = 0, dy = 0;
    if (walk.path.length) {
        const next = walk.path[0];
        const ddx = next.x - walk.me.x, ddy = next.y - walk.me.y, dist = Math.hypot(ddx, ddy);
        const step = WALK.speed * dt;
        if (dist <= step) { walk.me = { x: next.x, y: next.y }; walk.path.shift(); }
        else { walk.me = { x: walk.me.x + ddx / dist * step, y: walk.me.y + ddy / dist * step }; }
        dx = ddx; dy = ddy;
        sendMySpot(!walk.path.length);          // always send the spot where you stop
        followMe();
    }
    walk.el.style.transform = `translate(${(walk.me.x * TILE).toFixed(1)}px, ${(walk.me.y * TILE).toFixed(1)}px)`;
    walk.el.style.zIndex = 10 + Math.round(walk.me.y);
    rigTick(walk.el, dx, dy, { idleSpecials: true });
    tickWalkers(walk.others);
    walk.frame = requestAnimationFrame(walkFrame);
}

// Gently scroll the view so you don't walk off the screen
function followMe() {
    const box = $('visit-scroll'), s = visitView.scale;
    const px = (walk.me.x + 0.5) * TILE * s + 20 - box.scrollLeft, py = (walk.me.y + 0.5) * TILE * s + 20 - box.scrollTop;
    if (px < box.clientWidth * 0.25 || px > box.clientWidth * 0.75) box.scrollLeft += (px - box.clientWidth / 2) * 0.06;
    if (py < box.clientHeight * 0.25 || py > box.clientHeight * 0.75) box.scrollTop += (py - box.clientHeight / 2) * 0.06;
}

// Where you start in a friend's park: next to their gate
function visitStartSpot(p) {
    for (let y = 0; y < GRID_SIZE.h; y++) for (let x = 0; x < GRID_SIZE.w; x++) {
        if (p.grid[y][x].type !== 'entrance') continue;
        const near = [[1, 0], [0, 1], [0, -1], [-1, 0]].map(([dx, dy]) => ({ x: x + dx, y: y + dy }))
            .find(s => p.grid[s.y] && p.grid[s.y][s.x] && p.grid[s.y][s.x].type === 'path');
        return near || { x, y };
    }
    return { x: ENTRANCE_POS.x, y: ENTRANCE_POS.y };
}
// In a friend's park you can walk on paths, the gate, the farm lane and open grass (never inside a pen)
function visitWalkable(p) {
    return (x, y) => {
        const t = visitView.park ? visitView.park.grid[y][x].type : p.grid[y][x].type;
        const hab = visitView.park ? visitView.park.habitat : p.habitat;
        return (t === 'path' || t === 'entrance' || t === 'lane' || t === 'grass') && !hab.has(`${x},${y}`);
    };
}

// A tap on the visit map (a tap, not a drag: the browser sends no click after scrolling)
function visitMapTapped(e) {
    if (!walk.room || e.target.closest('.walker:not(.mine)')) return;
    const rect = $('visit-world').getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / (TILE * visitView.scale));
    const y = Math.floor((e.clientY - rect.top) / (TILE * visitView.scale));
    if (x < 0 || y < 0 || x >= GRID_SIZE.w || y >= GRID_SIZE.h) return;
    walkTo(x, y);
}

/* ----- Saying a phrase ----- */
function renderPhraseBar() {
    fillPhrases('visit-phrases', 'sayPhrase');
    $('visit-log').innerHTML = '';
    $('visit-type').value = '';
    typedCount('visit-type');
}
// "12 left" next to the typing box
function typedCount(inputId) {
    const input = $(inputId), left = input && input.parentElement.querySelector('.type-left');
    if (left) left.textContent = TYPED.maxLen - input.value.length;
}
function fillPhrases(boxId, fn) {
    const box = $(boxId);
    box.innerHTML = '';
    PHRASES.forEach((text, i) => {
        if (i === 17 && fn === 'hostSay') return;                  // "Hi, Fern!" is for the Grove
        const b = document.createElement('button');
        b.className = 'phrase';
        b.textContent = text;
        b.onclick = () => window[fn](i);
        box.appendChild(b);
    });
}
function sayPhrase(i) {
    if (!walk.room || !PHRASES[i]) return;
    const wait = WALK.sayWait - (Date.now() - walk.lastSaid);
    if (wait > 0) { $('visit-note').textContent = '🙂 One at a time!'; return; }
    walk.lastSaid = Date.now();
    online.net.set(`${walk.room}/chat/${online.me}`, { p: i, at: Date.now() });
    showSay(walk.el, PHRASES[i]);
    addChatLog('visit-log', 'You', PHRASES[i]);
    $('visit-note').textContent = '';
    if (online.visiting && online.visiting.grove) groveHeard(i);
}
// Send what you typed in a park you're visiting
function sayTyped(e) {
    if (e) e.preventDefault();
    const input = $('visit-type');
    if (!walk.room || !input) return false;
    const problem = typedProblem(input.value);
    if (problem === 'empty') return false;
    if (problem) { $('visit-note').textContent = TYPED_NOTES[problem]; return false; }
    const wait = WALK.sayWait - (Date.now() - walk.lastSaid);
    if (wait > 0) { $('visit-note').textContent = '🙂 One at a time!'; return false; }
    const text = typedClean(input.value);
    walk.lastSaid = Date.now();
    online.net.set(`${walk.room}/chat/${online.me}`, { t: text, at: Date.now() });
    showSay(walk.el, text);
    addChatLog('visit-log', 'You', text);
    $('visit-note').textContent = '';
    input.value = '';
    typedCount('visit-type');
    if (online.visiting && online.visiting.grove && /fern/i.test(text)) groveHeard(17);    // she answers when you say her name
    return false;
}

/* ----- Muting another keeper ----- */
let walkerCardId = null;
function openWalkerCard(id) {
    walkerCardId = id;
    $('walker-card').querySelector('.wc-name').textContent = playerNameOf(id);
    $('walker-card').classList.add('show');
}
function closeWalkerCard() {
    walkerCardId = null;
    $('walker-card').classList.remove('show');
}
function muteWalker() {
    const id = walkerCardId;
    if (!id) return;
    const name = playerNameOf(id);
    online.hidden.add(id);
    onlineStore('mm-online-hidden', [...online.hidden]);
    [walk.others, hostWalk.others].forEach(store => { if (store[id]) { store[id].el.remove(); delete store[id]; } });
    closeWalkerCard();
    renderOnlineList();
    if ($('host-chat').classList.contains('show')) renderHostVisitors();
    showToast(`🔇 ${name} is muted. You won't see them or their messages. You can undo this in 🌍 Online parks.`);
}

/* ----- You, as a host: see your visitors walk around, and talk back ----- */
function startHostWalkers() {
    const net = online.net, me = online.me;
    stopHostWalkers();
    hostWalk.seenChat = {};
    const notVisitor = id => !online.visitors[id];
    hostWalk.stops.push(net.watch(`parks/${me}/walkers`, list => updateWalkers(list, hostWalk.others, $('entities-layer'), notVisitor)));
    hostWalk.stops.push(net.watch(`parks/${me}/chat`, list => chatArrived(list, hostWalk.seenChat, (id, text) => {
        if (notVisitor(id)) return;
        showSay(hostWalk.others[id] && hostWalk.others[id].el, text);
        addChatLog('host-log', playerNameOf(id), text);
        if (!$('host-chat').classList.contains('show')) showToast(`💬 ${playerNameOf(id)}: ${text}`);
    })));
    const tick = () => { tickWalkers(hostWalk.others); hostWalk.frame = requestAnimationFrame(tick); };
    hostWalk.frame = requestAnimationFrame(tick);
}
function stopHostWalkers() {
    hostWalk.stops.forEach(stop => { try { stop(); } catch (e) {} });
    hostWalk.stops = [];
    cancelAnimationFrame(hostWalk.frame);
    Object.values(hostWalk.others).forEach(o => o.el.remove());
    hostWalk.others = {};
}
let hostLastSaid = 0;
function hostSay(i) {
    if (!online.on || !PHRASES[i] || !Object.keys(online.visitors).length) return;
    if (Date.now() - hostLastSaid < WALK.sayWait) return;
    hostLastSaid = Date.now();
    online.net.set(`parks/${online.me}/chat/${online.me}`, { p: i, at: Date.now() });
    showSay($('keeper-el'), PHRASES[i]);
    addChatLog('host-log', 'You', PHRASES[i]);
}
// As a host: send what you typed to your visitors
function hostTyped(e) {
    if (e) e.preventDefault();
    const input = $('host-type'), note = $('host-note');
    if (!input || !online.on || !Object.keys(online.visitors).length) return false;
    const problem = typedProblem(input.value);
    if (problem === 'empty') return false;
    if (problem) { note.textContent = TYPED_NOTES[problem]; return false; }
    if (Date.now() - hostLastSaid < WALK.sayWait) { note.textContent = '🙂 One at a time!'; return false; }
    const text = typedClean(input.value);
    hostLastSaid = Date.now();
    online.net.set(`parks/${online.me}/chat/${online.me}`, { t: text, at: Date.now() });
    showSay($('keeper-el'), text);
    addChatLog('host-log', 'You', text);
    note.textContent = '';
    input.value = '';
    typedCount('host-type');
    return false;
}
function toggleHostChat(show) {
    const box = $('host-chat');
    if (!box) return;
    box.classList.toggle('show', !!show);
    if (show) { fillPhrases('host-phrases', 'hostSay'); renderHostVisitors(); $('host-note').textContent = ''; }
}
function renderHostVisitors() {
    const box = $('hc-visitors');
    box.innerHTML = '';
    Object.keys(online.visitors).forEach(id => {
        const row = document.createElement('div');
        row.className = 'hc-row';
        row.innerHTML = '<b></b>';
        row.querySelector('b').textContent = playerNameOf(id);
        const mute = document.createElement('button');
        mute.textContent = online.hidden.has(id) ? '🔇 Muted' : '🔇 Mute';
        mute.disabled = online.hidden.has(id);
        mute.onclick = () => { walkerCardId = id; muteWalker(); };
        const home = document.createElement('button');
        home.textContent = '🚪 Send home';
        home.onclick = () => sendVisitorHome(id);
        row.append(mute, home);
        box.appendChild(row);
    });
}
// The host ends one visit: the visitor's game sees the gate close and goes home
function sendVisitorHome(id) {
    const name = playerNameOf(id);
    online.net.set(`parks/${online.me}/walkers/${id}`, null);
    online.net.set(`parks/${online.me}/chat/${id}`, null);
    online.net.set(`parks/${online.me}/visitors/${id}`, null);
    showToast(`🚪 ${name} was sent home.`);
}

/* =========================================================================
   12. FERN'S GROVE IN THE LIST (the park itself is in js/grove.js)
   ========================================================================= */
let groveCountStop = null;
online.groveCount = 0;
function watchGroveCount(on) {
    if (groveCountStop) { groveCountStop(); groveCountStop = null; }
    if (!on || !online.on) return;
    groveCountStop = online.net.watch(`${GROVE.room}/walkers`, list => {
        online.groveCount = Object.values(list || {}).filter(readSpot).length;
        renderOnlineList();
    });
}

function groveListRow() {
    const g = buildGrove();
    const row = document.createElement('div');
    row.className = 'on-row grove-row';
    const here = online.groveCount ? ` · 🧑 ${online.groveCount} here` : '';
    row.innerHTML = `<div class="on-who"><b></b><span></span><small>⭐ ${GROVE.stars.toFixed(1)} · 🐾 ${g.creatureCount}${here}</small></div>`;
    row.querySelector('b').textContent = `🌿 ${GROVE.name}`;
    row.querySelector('span').textContent = groveOpenForMe() ? `${GROVE.owner}'s perfect park` : `${GROVE.owner}'s perfect park. Reach ${GROVE.stars} stars to visit!`;
    const visit = document.createElement('button');
    visit.className = 'on-visit';
    if (!groveOpenForMe()) { visit.textContent = `🔒 ⭐ ${GROVE.stars}`; visit.disabled = true; }
    else { visit.textContent = 'Visit'; visit.disabled = !!online.knocking; visit.onclick = openGroveVisit; }
    row.append(visit);
    return row;
}

function openGroveVisit() {
    if (!online.on || online.knocking || online.visiting || !groveOpenForMe()) return;
    const g = buildGrove();
    online.visiting = { host: GROVE.room, grove: true, name: GROVE.owner, park: GROVE.name };
    toggleOnlineModal(false);
    visitOpen = true;                    // pauses your own park, just like visiting a friend
    $('visit-title').textContent = GROVE.name;
    $('visit-sub').textContent = `${GROVE.owner}'s perfect park`;
    $('visit-note').textContent = '';
    $('visit-stats').textContent = `⭐ ${GROVE.stars.toFixed(1)}  ·  🐾 ${g.creatureCount}  ·  🧑 ${GROVE.guests}`;
    $('visit-view').classList.add('show', 'in-grove');
    buildVisitGrid();
    visitView.park = g;
    drawGroveTiles(g);
    centerVisitView(g.entrance);
    startGroveScene();
    startWalk(GROVE.room, { x: g.entrance.x + 1, y: g.entrance.y }, (x, y) => g.walkable.has(`${x},${y}`));
    renderPhraseBar();
    fernSays(`Welcome to ${GROVE.name}! Come and find me.`);
}

// Taps on the visit map walk you around (set up once)
document.addEventListener('DOMContentLoaded', () => { const s = $('visit-scroll'); if (s) s.addEventListener('click', visitMapTapped); });
if (document.readyState !== 'loading') { const s = $('visit-scroll'); if (s) s.addEventListener('click', visitMapTapped); }
