/* =========================================================================
   ANIMATED SPRITES (the "paper puppet" drawings from the sprites/ folder)

   The sprites/ files (rigs.js, creatures/*.js, people/*.js) know how to draw
   every creature and person in 4 directions doing 4 moves:
     Idle, Walk, Run and a Special (Dig, Fire, Cheer, Feed ...).
   Each move has 4 frames, like the pages of a flip book.

   How the game uses them:
   1. The first time a frame is needed, drawFrame() writes its SVG once and we
      keep it in a hidden <defs> box with an id like  "rs-gnome-Walk-Left-2".
   2. Every animation frame, rigTick() works out which way each one is going
      and what it's doing, then just points its <use> at the right frame id.
      Swapping one id is very cheap, so 100+ animals stay smooth.
   ========================================================================= */

const RIG_VIEWBOX = '0 0 64 64';           // same grid as the old art (jumps can poke outside it)
const RIG_SPECIAL_CHANCE = 0.0025;         // per animation frame, an idle creature shows off (~every 7 s)

// 'cute' or 'real' (the Realistic look). Saved on this device, not in the park save.
let artStyle = 'cute';
try { artStyle = localStorage.getItem('mm-art-style') === 'real' ? 'real' : 'cute'; } catch (e) {}

let rigDefsBox = null;
const rigMade = new Set();                 // frame ids already written

function rigSetup() {
    if (rigDefsBox || typeof RIGS === 'undefined') return;
    // The Realistic colors (url(#r-...)) live in RIG_DEFS; the cute ones are already in index.html.
    const holder = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    holder.setAttribute('width', '0'); holder.setAttribute('height', '0');
    holder.setAttribute('aria-hidden', 'true');
    holder.style.position = 'absolute';
    holder.innerHTML = `<defs>${RIG_DEFS}</defs><defs id="rig-frames"></defs>`;
    document.body.prepend(holder);
    rigDefsBox = holder.querySelector('#rig-frames');
}

/* Menus, eggs, the journal and the Wildlands draw creatures with <use href="#art-gnome">.
   The first 20 have a hand-made <symbol> in index.html. Newer creatures don't need one:
   this makes it from the first Idle frame of their sprite. */
function rigMakeSymbols() {
    if (typeof RIGS === 'undefined') return;
    rigSetup();
    const box = rigDefsBox.parentNode;
    Object.keys(RIGS).filter(k => !k.endsWith('-real') && !document.getElementById(`art-${k}`)).forEach(k => {
        const s = document.createElementNS('http://www.w3.org/2000/svg', 'symbol');
        s.id = `art-${k}`;
        s.setAttribute('viewBox', '-2 -2 68 68');       // a little room for wing tips
        s.innerHTML = drawFrame(k, 'Idle', 0, 'Down');
        box.appendChild(s);
    });
}
rigMakeSymbols();

// Which drawing to use: 'gnome' or 'gnome-real' (falls back to cute if a realistic one is missing)
function rigKey(base) {
    if (typeof RIGS === 'undefined' || !RIGS[base]) return null;
    return artStyle === 'real' && RIGS[`${base}-real`] ? `${base}-real` : base;
}

// Make sure one frame exists, and give back its id
function rigFrameId(key, pose, dir, frame) {
    const id = `rs-${key}-${pose}-${dir}-${frame}`;
    if (!rigMade.has(id)) {
        rigSetup();
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.id = id;
        g.innerHTML = drawFrame(key, pose, frame, dir);
        rigDefsBox.appendChild(g);
        rigMade.add(id);
    }
    return id;
}

// Turn an entity's picture into a sprite (once). base = 'gnome', 'guest-a', 'keeper' ...
function useRig(el, base) {
    if (!el || !rigKey(base)) return false;
    el.dataset.rig = base;
    el.classList.add('rigged');
    const face = el.querySelector('.face');
    if (!face.querySelector('svg.rig')) {
        face.innerHTML = `<svg class="art rig" viewBox="${RIG_VIEWBOX}"><use/></svg>`;
        face.dataset.art = 'rig';
    }
    return true;
}
function dropRig(el) {
    if (!el) return;
    delete el.dataset.rig;
    el.classList.remove('rigged');
}

/* Called every animation frame for one sprite.
   dx, dy = which way it is stepping (0, 0 = standing still)
   opts.run = hurrying, opts.special = doing its special move, opts.still = frozen (asleep) */
function rigTick(el, dx, dy, opts = {}) {
    const base = el && el.dataset.rig;
    if (!base) return;
    const key = rigKey(base);
    if (!key) return;
    const rig = RIGS[key];
    const moving = dx !== 0 || dy !== 0;
    // Direction: the bigger of the two steps wins. Standing still keeps the last one.
    if (moving) el._rigDir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'Left' : 'Right') : (dy < 0 ? 'Up' : 'Down');
    const dir = el._rigDir || 'Down';

    const now = performance.now();
    let pose = moving ? (opts.run ? 'Run' : 'Walk') : 'Idle';
    // A special move plays its 4 frames once, then goes back to normal
    if (!moving && !opts.still) {
        if (opts.special && !el._specialUntil) el._specialUntil = now + 4000 / ROW_FPS.Special;
        if (opts.idleSpecials && !el._specialUntil && Math.random() < RIG_SPECIAL_CHANCE) el._specialUntil = now + 4000 / ROW_FPS.Special;
    } else el._specialUntil = 0;
    if (el._specialUntil) {
        if (now < el._specialUntil) pose = rig.special;
        else if (!opts.special) el._specialUntil = 0;              // done
        else el._specialUntil = now + 4000 / ROW_FPS.Special;      // still busy (Keeper at work): loop it
    }
    const fps = ROW_FPS[pose === rig.special ? 'Special' : pose] || 6;
    const frame = opts.still ? 0 : Math.floor((now / 1000) * fps + (el._rigPhase ??= Math.random() * 4)) % 4;

    const id = rigFrameId(key, pose, dir, frame);
    if (el._rigFrame === id) return;
    el._rigFrame = id;
    const use = el.querySelector('svg.rig use');
    if (use) use.setAttribute('href', `#${id}`);
}

/* ----- Cute / Realistic switch (main menu) ----- */
function toggleArtStyle() {
    artStyle = artStyle === 'real' ? 'cute' : 'real';
    try { localStorage.setItem('mm-art-style', artStyle); } catch (e) {}
    document.querySelectorAll('.rigged').forEach(el => { el._rigFrame = null; });   // redraw on the next frame
    updateMenuArtStyle();
}
function updateMenuArtStyle() {
    const b = document.getElementById('menu-art');
    if (b) b.textContent = artStyle === 'real' ? '🎨 Art: Realistic' : '🎨 Art: Cute';
}

// Guests pick random colors; the sleeves need plain colors too (a slightly darker one for the far arm)
function guestRigColors(look) {
    return `--sleeve:${look.shirt};--sleeve-far:color-mix(in srgb, ${look.shirt} 78%, #000)`;
}
