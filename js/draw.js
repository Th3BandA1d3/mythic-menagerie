/* =========================================================================
   MYTHIC MENAGERIE: DRAWING
   Turns the game state into what you see: map squares, paths, fences,
   creatures, guests and robots.

   Loaded by index.html in this order: data, core, draw, park, expeditions,
   homestead, ui. All of them share their names with each other, so any
   file's functions can call any other's once the page has loaded.
   ========================================================================= */

/* =========================================================================
   DRAWING THE MAP
   ========================================================================= */

/* A "hash" turns (x, y) into a big jumbled number. It looks random, but the
   same square always gets the same number, so flowers don't jump around
   every time a square is redrawn. */
function tileHash(x, y) {
    let h = (Math.imul(x + 1, 374761393) + Math.imul(y + 1, 668265263)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
}

function tileTypeAt(x, y) {
    if (x < 0 || y < 0 || x >= GRID_SIZE.w || y >= GRID_SIZE.h) return null;
    return state.grid[y][x].type;
}

/* Which of the 4 neighbours (north/east/south/west) are one of these types?
   This is called "auto-tiling": a square changes its picture based on
   what's next to it, so fences and paths join up. */
function connections(x, y, types) {
    return {
        n: types.includes(tileTypeAt(x, y - 1)),
        e: types.includes(tileTypeAt(x + 1, y)),
        s: types.includes(tileTypeAt(x, y + 1)),
        w: types.includes(tileTypeAt(x - 1, y))
    };
}

function grassDecoration(h, terrain = 'meadow') {
    const roll = (h >>> 4) % 100;
    const left = 5 + ((h >>> 8) % 26);
    const top = 5 + ((h >>> 14) % 26);
    const pos = `style="left:${left}px;top:${top}px"`;
    if (terrain === 'snow') {
        if (roll < 14) return `<i class="deco drift" ${pos}></i>`;
        if (roll < 20) return `<i class="deco icicle" ${pos}></i>`;
        return '';
    }
    if (terrain === 'wild') {            // Wild Meadow: about twice as many flowers
        if (roll < 10) return `<i class="deco flower" ${pos}></i>`;
        if (roll < 16) return `<i class="deco flower pink" ${pos}></i>`;
        if (roll < 20) return `<i class="deco flower blue" ${pos}></i>`;
        if (roll < 40) return `<i class="deco tuft" ${pos}></i>`;
        return '';
    }
    if (terrain === 'sand') {
        if (roll < 12) return `<i class="deco ripple-sand" ${pos}></i>`;
        if (roll < 18) return `<i class="deco pebble" ${pos}></i>`;
        return '';
    }
    if (terrain === 'forest') {
        if (roll < 12) return `<i class="deco leaf" ${pos}></i>`;
        if (roll < 20) return `<i class="deco moss" ${pos}></i>`;
        if (roll < 23) return `<i class="deco toadstool" ${pos}></i>`;
        return '';
    }
    if (terrain === 'shore') {
        if (roll < 10) return `<i class="deco shell" ${pos}></i>`;
        if (roll < 18) return `<i class="deco ripple-sand" ${pos}></i>`;
        return '';
    }
    if (terrain === 'ember') {
        if (roll < 10) return `<i class="deco crack" ${pos}></i>`;
        if (roll < 20) return `<i class="deco rock" ${pos}></i>`;
        return '';
    }
    if (roll < 6)  return `<i class="deco flower" ${pos}></i>`;
    if (roll < 9)  return `<i class="deco flower pink" ${pos}></i>`;
    if (roll < 11) return `<i class="deco flower blue" ${pos}></i>`;
    if (roll < 24) return `<i class="deco tuft" ${pos}></i>`;
    if (roll < 28) return `<i class="deco pebble" ${pos}></i>`;
    if (roll < 31) return `<i class="deco bush" ${pos}></i>`;
    return '';
}

// What covers land you haven't cleared yet, by ground type
function brushCover(h, terrain) {
    const kind = { sand: ['scrub', 'stone'], forest: ['stump', 'fern'], snow: ['boulder', 'boulder'], ember: ['ash', 'ash'], shore: ['drift', 'kelp'] }[terrain] || ['bramble', 'bramble'];
    const a = 3 + ((h >>> 6) % 14), b = 3 + ((h >>> 11) % 12);
    const c = 18 + ((h >>> 16) % 14), d = 16 + ((h >>> 21) % 14);
    return `<i class="cover ${kind[0]}" style="left:${a}px;top:${b}px"></i><i class="cover ${kind[1]} small" style="left:${c}px;top:${d}px"></i>`;
}

function renderGrid() {
    for (let y = 0; y < GRID_SIZE.h; y++) {
        for (let x = 0; x < GRID_SIZE.w; x++) {
            renderTile(x, y);
        }
    }
    updateHabitats();
}

// Redraw a square AND its neighbours (their fences/paths may need to join up with it)
function renderAround(x, y) {
    // Includes the 4 diagonal squares too: a path's curved corners depend on them
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && ny >= 0 && nx < GRID_SIZE.w && ny < GRID_SIZE.h) renderTile(nx, ny);
        }
    }
}

function renderTile(x, y) {
    const tile = state.grid[y][x];
    const el = tileElements[y][x];
    if (!el) return;
    const h = tileHash(x, y);

    if (tile.type !== 'path' && tile.litter) tile.litter = 0;   // building over a path clears its litter
    const terrain = tile.terrain || 'meadow';
    let cls = `tile g${h % 4} ${tile.type}`;
    if (terrain !== 'meadow') cls += ` t-${terrain}`;
    const wild = terrain === 'meadow' && areaOf(x, y) !== 'greenhollow';     // meadow outside the starting area looks wilder
    if (wild) cls += ' wild';
    if (habitatTiles.has(`${x},${y}`) && (tile.type === 'grass' || tile.type === 'food' || DRESSING_TYPES.includes(tile.type))) cls += ' habitat';
    let html = '';
    // Snow/ember/stone textures repeat every 4 squares; shift each square to its
    // own piece of the picture so neighbours join up seamlessly.
    el.style.backgroundPosition = `${-(x % 4) * TILE}px ${-(y % 4) * TILE}px`;

    if (tile.type === 'lane') {
        // 🛤️ the Farm Lane: a worn dirt track with grass down the middle
        const down = isLaneSquare(x, y - 1) || isLaneSquare(x, y + 1), across = isLaneSquare(x - 1, y) || isLaneSquare(x + 1, y);
        cls += down && across ? ' lane-turn' : down ? ' lane-down' : ' lane-across';
    } else if (tile.type === 'grass') {
        html = grassDecoration(h, wild ? 'wild' : terrain);
    } else if (tile.type === 'brush') {
        // Land waiting to be cleared (or bought): brush, rocks, stumps, ash...
        const sign = areaSign(x, y);
        html = brushCover(h, terrain) + sign;
        if (sign) cls += ' has-sign';
        const a = AREAS[areaOf(x, y)];
        if (!areaOwned(areaOf(x, y))) { cls += ' locked'; el.title = `${a.name}: tap to see its deed`; }
        else el.title = `Tap to clear ($${clearCostPer(areaOf(x, y))})`;
    } else if (tile.type === 'broken') {
        html = '<i class="post snapped"></i><i class="splinter s1"></i><i class="splinter s2"></i>';
        el.title = 'Broken fence! Use the Fence tool to repair it.';
    } else if (tile.type === 'fence') {
        const c = connections(x, y, ['fence', 'pengate']);
        html = '<i class="post"></i>' + ['n', 'e', 's', 'w'].filter(d => c[d]).map(d => `<i class="rail ${d}"></i>`).join('');
    } else if (tile.type === 'pengate') {
        // Turn the gate sideways if the fence runs up and down
        const c = connections(x, y, ['fence', 'pengate', 'broken']);
        const vertical = (c.n || c.s) && !(c.e || c.w);
        html = `<span class="pen-gate ${vertical ? 'v' : ''}">${art('gateposts')}${art('gatedoor', 'door')}</span>`;
        el.title = 'Gate: robots walk through it, creatures stay in.';
    } else if (tile.type === 'path') {
        // Paving reaches the edge where it joins another path, and has a grass border elsewhere
        const c = connections(x, y, ['path', 'entrance']);
        html = pathPieces(x, y, c);
        // A lantern on some squares, standing on an open side (never in the walkway)
        if ((x + y) % 3 === 0) {          // every 3rd square, like a real park
            const side = ['n', 's', 'w', 'e'].find(d => !c[d]);
            const spot = { n: 'left:3px;top:-8px', s: 'left:31px;top:24px', w: 'left:-2px;top:10px', e: 'left:36px;top:10px' }[side];
            if (spot) html += `<i class="lamp" style="${spot}"></i>`;
        }
        // Litter: up to 3 little bits of trash, in spots that stay put for this square
        const bits = ['wrapper', 'cup', 'peel'];
        for (let i = 0; i < (tile.litter || 0); i++) {
            const spot = (h >>> (i * 5)) % 16;
            const left = 8 + (spot % 4) * 6, top = 8 + Math.floor(spot / 4) * 6;
            html += `<i class="litter ${bits[(h + i) % 3]}" style="left:${left}px;top:${top}px"></i>`;
        }
        if (tile.litter > 0) el.title = 'Litter! Tap to pick it up, or send a 🧽 Clean robot.';
        else el.removeAttribute('title');
    } else if (tile.type === 'food') {
        const level = Math.max(0, Math.min(100, tile.foodLevel));
        const count = level > 60 ? 3 : level > 30 ? 2 : level > 0 ? 1 : 0;
        const kind = troughKind(tile);
        const food = art(FOODS[kind].art).repeat(count);       // 3, 2 or 1 apples (or drumsticks)
        const sign = level <= 0 ? '<span class="refill-sign">EMPTY</span>' : '';
        html = `<i class="trough"></i><span class="apples">${food}</span>${sign}<span class="food-level"><i style="width:${level}%"></i></span>`;
        if (kind === 'meat') cls += ' meat-trough';
        el.title = level <= 0 ? `Empty ${FOODS[kind].name} trough. Tap to refill.` : `${FOODS[kind].name[0].toUpperCase() + FOODS[kind].name.slice(1)} trough: ${Math.round(level)}% full. Tap to top it up.`;
    } else if (tile.type === 'restroom') {
        // Meter goes green → yellow → red as it gets dirtier. Flies show up when it's filthy.
        const dirt = Math.max(0, Math.min(100, tile.dirt || 0));
        const color = dirt < 35 ? '#34c46e' : dirt < 70 ? '#f2b84b' : '#e5484d';
        const grime = dirt >= 35 ? `<i class="grime" style="opacity:${((dirt - 25) / 75).toFixed(2)}"></i>` : '';
        const flies = dirt >= 70 ? '<span class="fly" style="left:2px;top:4px">🪰</span><span class="fly f2" style="left:20px;top:0">🪰</span>' : '';
        html = `<i class="hut">${art('restroom')}${grime}</i>${flies}<span class="dirt-meter"><i style="width:${Math.max(6, dirt)}%;background:${color}"></i></span>`;
        el.title = `Restroom: ${Math.round(dirt)}% dirty. Tap to clean.`;
    } else if (tile.type === 'pond') {
        const c = connections(x, y, ['pond']);
        const r = 14, g = 3;
        // Round the corners where the pond ends, and reach the edge where it joins more pond
        const radius = `${!c.n && !c.w ? r : 0}px ${!c.n && !c.e ? r : 0}px ${!c.s && !c.e ? r : 0}px ${!c.s && !c.w ? r : 0}px`;
        const inset = `${c.n ? 0 : g}px ${c.e ? 0 : g}px ${c.s ? 0 : g}px ${c.w ? 0 : g}px`;
        const edge = `${c.n ? 0 : 3}px ${c.e ? 0 : 3}px ${c.s ? 0 : 3}px ${c.w ? 0 : 3}px`;      // a muddy bank only where the pond ends
        html = `<i class="water" style="inset:${inset};border-radius:${radius};border-width:${edge}"></i>`;
        if (h % 5 === 0) html += '<i class="lily"></i>';
        if (h % 3 === 0) html += `<i class="ripple" style="animation-delay:-${h % 4}s"></i>`;
        el.title = 'Pond: creatures in this pen drink here.';
    } else if (SHOPS[tile.type]) {
        html = `<span class="decor shop d-${tile.type}">${art(TOOLS[tile.type].art)}</span>`;
        el.title = `${TOOLS[tile.type].name}: guests on the path next to it may buy something`;
    } else if (DECOR[tile.type]) {
        html = `<span class="decor d-${tile.type}">${art(TOOLS[tile.type].art)}</span>`;
        el.title = `${TOOLS[tile.type].name}: guests within ${DECOR.range} squares cheer up`;
    } else if (isProp(tile.type)) {
        html = grassDecoration(h, terrain) + `<span class="decor prop d-${tile.type}">${art(TOOLS[tile.type].art)}</span>`;
        el.title = `${TOOLS[tile.type].name}: a pen prop. ${DRESSING[tile.type].biomes.map(b => BIOMES[b].name).join(' and ')} creatures love it`;
    } else if (tile.type === 'incubator') {
        html = incubatorPieces(tile);
        el.title = incubatorTitle(tile);
    } else if (tile.type === 'cottage') {
        html = `<span class="tent-art cottage-art">${art('cottage')}</span>` + (farmHasRipe() ? '<span class="ripe-flag">🧺</span>' : '');
        el.title = "Keeper's Cottage: tap to tend your farm";
    } else if (tile.type === 'tent') {
        html = `<span class="tent-art">${art('trailhead')}</span>`;      // the "tent" square is now the Wildlands Trailhead (same tile type, so old saves still work)
        el.title = "Wildlands Trailhead: tap to head out exploring";
    } else if (tile.type === 'entrance') {
        html = `<span class="gate">${art('gate')}</span>` + (state.parkOpen ? '' : '<span class="soon-sign">OPENING SOON</span>');
        el.title = 'Park Entrance Gate';
    }

    if (showViewOverlay && !visibleTiles.has(`${x},${y}`)) cls += ' out-of-view';
    if (relocating && relocating.x === x && relocating.y === y) cls += ' relocate-from';   // 📦 picked up with the Relocate tool
    el.className = cls;
    el.innerHTML = html;
}

/* ----- How a path square is drawn -----
   A path is a middle block, plus an "arm" reaching to each side that joins
   another path. Where two arms meet (a corner, T or +), a curved "fillet"
   fills the inside corner, so paths flow around bends instead of making
   sharp square notches. The game still treats every path as one square:
   this is only the picture. */
const PATH_GAP = 5;          // grass showing between the path and the square's edge
const PATH_ROUND = 12;       // how round the outside corners are
const PATH_CURVE = 12;       // how big the curve is where two paths meet

function pathPieces(x, y, c) {
    const g = PATH_GAP, T = TILE;
    // Line the stone picture up with the squares around it (it repeats every 2 squares)
    const stones = (left, top) => `${-((x % 2) * T + left)}px ${-((y % 2) * T + top)}px`;
    const piece = (cls, left, top, w, h, extra = '') =>
        `<i class="${cls}" style="left:${left}px;top:${top}px;width:${w}px;height:${h}px;background-position:${stones(left, top)};${extra}"></i>`;
    const r = PATH_ROUND, m = T - 2 * g;      // m = width of the walkway

    // Middle block: a stone curb on each open side, rounded where two open sides meet
    let html = piece('paving', g, g, m, m,
        `border-width:${c.n ? 0 : 2}px ${c.e ? 0 : 2}px ${c.s ? 0 : 2}px ${c.w ? 0 : 2}px;` +
        `border-radius:${!c.n && !c.w ? r : 0}px ${!c.n && !c.e ? r : 0}px ${!c.s && !c.e ? r : 0}px ${!c.s && !c.w ? r : 0}px`);
    // Arms (1px longer than needed so no hairline shows where they join the middle)
    // Arms keep the curb along their sides, so a straight path has one unbroken edge
    const sides = 'border-width:0 2px', topBottom = 'border-width:2px 0';
    if (c.n) html += piece('paving', g, 0, m, g + 1, sides);
    if (c.s) html += piece('paving', g, T - g - 1, m, g + 1, sides);
    if (c.w) html += piece('paving', 0, g, g + 1, m, topBottom);
    if (c.e) html += piece('paving', T - g - 1, g, g + 1, m, topBottom);

    // Curved inside corners. hx: -1 west / +1 east, vy: -1 north / +1 south
    const R = PATH_CURVE;
    [[1, -1, 'e', 'n'], [-1, -1, 'w', 'n'], [1, 1, 'e', 's'], [-1, 1, 'w', 's']].forEach(([hx, vy, hs, vs]) => {
        if (!c[hs] || !c[vs]) return;
        const diag = tileTypeAt(x + hx, y + vy);
        const cornerL = hx > 0 ? T - g : 0, cornerT = vy < 0 ? 0 : T - g;
        if (diag === 'path' || diag === 'entrance') {
            // Paths on 3 sides of this corner: just pave the little corner (a plaza)
            html += piece('paving', cornerL, cornerT, g, g);
            return;
        }
        // The curve is part of a circle; grass inside it, stones (and a curb) outside
        const cx = hx > 0 ? T - g + R : g - R;
        const cy = vy < 0 ? g - R : T - g + R;
        // The box reaches 1px past the curb into the stones, so no hairline shows at its edge
        const left = hx > 0 ? cx - R - 3 : cx, top = vy < 0 ? cy : cy - R - 3;
        const at = `${hx > 0 ? '100%' : '0'} ${vy < 0 ? '0' : '100%'}`;
        html += piece('fillet', left, top, R + 3, R + 3, `--at:${at};background-position:0 0, ${stones(left, top)}`);
    });
    return html;
}

function popTile(x, y) {
    const el = tileElements[y][x];
    el.classList.remove('pop');
    void el.offsetWidth;            // tiny trick that lets the animation restart
    el.classList.add('pop');
    setTimeout(() => el.classList.remove('pop'), 300);
}

/* =========================================================================
   DRAWING CREATURES, GUESTS & ROBOTS
   Each one is built ONCE, then we only move it and swap small details.
   (Rebuilding them every second restarted their animations.)
   ========================================================================= */
// "picture" is the inner HTML of the sprite (an art() drawing)
function makeEntityEl(id, kind, picture) {
    const el = document.createElement('div');
    el.id = id;
    el.className = `entity ${kind}`;
    el.style.setProperty('--life', (0.8 + Math.random() * 0.45).toFixed(2));   // each one breathes at its own pace
    el.innerHTML = `<i class="shadow"></i><span class="sprite"><span class="face">${picture}</span></span><span class="bubble" style="display:none"></span>`;
    $('entities-layer').appendChild(el);
    return el;
}

// Position is handled every frame by renderEntities(); this just turns the sprite to face its way.
function placeEntity(el, x, y, facing) {
    el.querySelector('.face').classList.toggle('flip', facing === 'right');
}

function setBubble(el, icon) {
    const b = el.querySelector('.bubble');
    if (b.dataset.icon === icon) return;          // unchanged, leave it (no re-pop)
    b.dataset.icon = icon;
    if (BUBBLE_ART[icon]) b.innerHTML = art(BUBBLE_ART[icon]);   // hand-drawn version
    else b.textContent = icon;
    b.style.display = icon ? '' : 'none';
    b.classList.remove('pop');
    void b.offsetWidth;
    b.classList.add('pop');
}

function createCreatureDOM(creature) {
    const def = CREATURES.find(c => c.name === creature.name);
    const el = makeEntityEl(`creature-${creature.id}`, 'creature', '');
    el.classList.add(`c-${def.art}`);
    el.style.setProperty('--size', creatureSize(def));       // how many people tall (js/data.js), CSS does the rest
    if (creature.wild) el.classList.add(creature.golden ? 'golden' : 'wild');   // wild ones get a sandy (or golden) coat
    const sexWord = creature.sex === 'F' ? 'female' : 'male';
    if (creature.bred) el.title = `${creature.nickname}, a park-born ${sexWord} ${creature.name}`;
    else if (creature.nickname) el.title = `${creature.nickname} the ${variantName(creature.name, creature.golden)} (${sexWord})`;
    else el.title = `${creature.name} (${sexWord})`;
    if (creature.bred) el.classList.add('bred');
    el.insertAdjacentHTML('beforeend', `<i class="sex ${creature.sex === 'F' ? 'f' : 'm'}">${creature.sex === 'F' ? '♀' : '♂'}</i>`);
    el.style.setProperty('--egg', def.egg[0]);               // the egg drawing reads these colors
    el.style.setProperty('--spot', def.egg[1]);
    updateCreatureDOM(creature);      // also picks the egg or creature drawing
}

function updateCreatureDOM(creature) {
    const el = $(`creature-${creature.id}`);
    if (!el) return;
    placeEntity(el, creature.x, creature.y, creature.facing);
    const isEgg = creature.hatchIn > 0;
    const def = CREATURES.find(c => c.name === creature.name);
    const face = el.querySelector('.face');
    const wantFace = isEgg ? 'egg' : def.art;
    if (isEgg || !useRig(el, def.art)) {           // hatched creatures are animated sprites (js/rig-sprites.js)
        dropRig(el);
        if (face.dataset.art !== wantFace) {          // only redraw when it changes (egg -> hatched)
            face.dataset.art = wantFace;
            face.innerHTML = art(wantFace);
        }
    }
    el.classList.toggle('egg', isEgg);
    // A púca changes its look every morning (a different color each day)
    face.style.filter = def.shifts && !isEgg ? `hue-rotate(${(state.day * 67 + creature.id * 29) % 360}deg)` : '';
    el.classList.toggle('sedated', creature.sedatedFor > 0);
    el.classList.toggle('loose', !creature.isEnclosed && !isEgg);

    let statusIcon = '❤️';
    if (isEgg) statusIcon = `${creature.hatchIn}s`;
    else if (creature.sedatedFor > 0) statusIcon = '💤';
    else if (creature.escaped) statusIcon = '🚨';
    else if (!creature.isEnclosed) statusIcon = '❗';
    else if ((creature.stress || 0) >= STRESS_RULES.showAt) statusIcon = '😤';
    else if (creature.hunger >= 60) statusIcon = FOODS[dietOf(creature)].icon;   // 🍎 or 🍖
    else if ((creature.thirst || 0) >= 60) statusIcon = '💧';
    else if (creature.comfort === 'cramped') statusIcon = '😣';
    else if (creature.comfort === 'wrongHome') statusIcon = HABITATS[def.habitat].wrongIcon;
    setBubble(el, statusIcon);
}

function createGuestDOM(guest) {
    const look = guest.look;
    const el = makeEntityEl(`guest-${guest.id}`, 'guest', art(`guest-${look.kind}`));
    el.style.cssText = `--skin:${look.skin};--hair:${look.hair};--shirt:${look.shirt};--hat:${look.hat};${guestRigColors(look)}`;
    useRig(el, `guest-${look.kind}`);
    updateGuestWish(guest);
    updateGuestDOM(guest);
}
// A little thought cloud showing the creature a guest hopes to see
function updateGuestWish(guest) {
    const el = $(`guest-${guest.id}`);
    if (!el) return;
    let w = el.querySelector('.wish');
    if (!guest.wish) { if (w) w.remove(); return; }
    if (!w) { w = document.createElement('div'); w.className = 'wish'; el.appendChild(w); }
    const def = CREATURES.find(c => c.name === guest.wish);
    w.innerHTML = def ? art(def.art) : '💭';
    w.title = `Hoping to see a ${guest.wish}`;
}

function updateGuestDOM(guest) {
    const el = $(`guest-${guest.id}`);
    if (!el) return;
    placeEntity(el, guest.x, guest.y, guest.facing);
    // Bubble: a quick reaction (😍, 🤢 ...) first, then a need (🚻), then only strong moods.
    let icon = guest.moodNote;
    if (!icon && guest.bladder >= GUEST_RULES.needRestroomAt && !guest.leaving) icon = '🚻';
    if (!icon && (guest.mood >= 75 || guest.mood < 30)) icon = moodFace(guest.mood);
    setBubble(el, icon || '');
}

function createWorkerDOM(worker) {
    makeEntityEl(`worker-${worker.id}`, 'worker', art('robot'));
    updateWorkerDOM(worker);
}

function updateWorkerDOM(worker) {
    const el = $(`worker-${worker.id}`);
    if (!el) return;
    placeEntity(el, worker.x, worker.y, worker.facing);
    const job = ROBOT_JOBS[worker.job] || ROBOT_JOBS.feed;
    el.style.setProperty('--bot', job.color);       // chest light shows the job
    setBubble(el, job.icon);
}

function removeEntityDOM(domId) {
    const el = $(domId);
    if (el) el.remove();
}

function spawnFloatingText(x, y, text, color) {
    const el = document.createElement('div');
    el.className = 'floating-text';
    el.style.left = `${x * TILE + 4}px`;
    el.style.top = `${y * TILE - 4}px`;
    el.style.color = color;
    el.textContent = text;
    $('entities-layer').appendChild(el);
    setTimeout(() => el.remove(), 1250);
}

function updateUI() {
    refreshViewOverlay();
    $('money').textContent = state.money >= 1000000 ? shortMoney(state.money) : state.money.toLocaleString();
    $('guests').textContent = state.guests.length;
    const avgMood = averageGuestMood();
    $('guest-mood').textContent = avgMood === null ? '👥' : moodFace(avgMood);
    $('rating').textContent = state.rating.toFixed(1);
    $('day').textContent = state.day;
    const season = seasonOf();
    applySeasonLook();          // blossoms, golden leaves or snow (js/seasons.js)
    applyWeatherLook();         // rain, snow, fog... (js/weather.js)
    if ($('season-icon').textContent !== season.icon) {
        $('season-icon').textContent = season.icon;
        $('season-icon').parentElement.title = `Day ${state.day} · ${season.name} (day ${seasonDay()} of ${SEASON_DAYS})`;
    }
    updateEarnedLabel();

    const wc = $('worker-count');
    wc.textContent = state.workers.length;
    wc.classList.toggle('show', state.workers.length > 0);

    const now = Date.now();
    // Average over the last couple of minutes, so a busy moment doesn't look like the
    // whole day (the old 10-second window showed about 3x what you really earn).
    const win = SAFETY_NET.incomeWindow * 1000;
    state.recentIncomeLog = state.recentIncomeLog.filter(entry => now - entry.time <= win);
    const recentTotal = state.recentIncomeLog.reduce((sum, entry) => sum + entry.amount, 0);
    const oldest = state.recentIncomeLog.length ? state.recentIncomeLog[0].time : now;
    const span = Math.max(10, Math.min(SAFETY_NET.incomeWindow, (now - oldest) / 1000));
    $('income-rate').textContent = `+$${Math.round(recentTotal / span).toLocaleString()}/s`;

    const totalUpkeep = state.creatures.reduce((sum, c) => sum + upkeepOf(c), 0) + (state.farm && state.farm.pip ? FARM.pipWage : 0);
    $('daily-upkeep').textContent = shortMoney(totalUpkeep);      // "13k"; tap the clock for the exact number

    // Show red prices on tools you can't afford right now
    document.querySelectorAll('.tool').forEach(btn => {
        btn.classList.toggle('cant-afford', Number(btn.dataset.cost) > state.money);
    });
}

/* ----- The message bar at the top of the map -----
   New messages used to replace the old one right away, so when three things
   happened at once you only saw the last. Now each message stays up for at
   least TOAST_MIN, and the next ones wait in a short line (toastQueue). */
const TOAST_MIN = 1300;          // milliseconds
let toastTimer = null, toastNextTimer = null;
let toastQueue = [];
let toastShownAt = 0;
let toastHold = TOAST_MIN;       // how long the message on screen may not be replaced
function logMessage(msg) {
    const t = $('toast');
    if (toastQueue.includes(msg)) return;                                   // already waiting its turn
    const age = Date.now() - toastShownAt;                                  // how long the current one has been up
    if (t.textContent !== msg && (toastQueue.length || age < toastHold)) {
        toastQueue.push(msg);
        if (toastQueue.length > 5) toastQueue.shift();                      // too many: drop the oldest
        clearTimeout(toastNextTimer);
        toastNextTimer = setTimeout(nextToast, Math.max(0, toastHold - age));
        return;
    }
    showToast(msg);
}
// hold: a longer time for messages you asked for, so there's time to read them
function showToast(msg, hold = TOAST_MIN) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    toastShownAt = Date.now();
    toastHold = hold;
    clearTimeout(toastNextTimer);
    if (toastQueue.length) toastNextTimer = setTimeout(nextToast, hold);
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 4500);
}
function nextToast() {
    if (!toastQueue.length) return;
    showToast(toastQueue.shift());
}
