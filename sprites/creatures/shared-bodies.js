/* =====================================================================
   SHARED BODIES  (used by several creatures)
   Drawing a new creature from scratch is slow, so the parts that many
   creatures share live here:
     fluffPath()     a cloud shape with bumpy edges: manes, ruffs, fluffy tails
     shagPath()      a shaggy outline with pointed tufts: ruffs, bushy tails
     featherWing()   a bird wing made of separate feathers (Griffin, Pegasus...)
     makeCat()       a big four-legged cat. Each creature brings its own
                     head, tail, paint and extras (Snow Lion, Griffin, Sphinx).
     CAT_SIDE / CAT_FACING   the moves every big cat shares: Idle, Walk, Run
     frond()         one wavy ribbon of seaweed (or hair, or flame)
     makeHorse()     a horse without a horn: each creature brings its own mane,
                     tail, ears and paint (Kelpie, Pegasus)
   This file must load BEFORE the creatures that use it.
   ===================================================================== */

// A bumpy cloud outline: n bumps around an ellipse. turn = where the first bump starts (degrees).
function fluffPath(cx, cy, rx, ry, n, turn = 0) {
    const pts = [...Array(n)].map((_, i) => {
        const a = (turn + i * 360 / n) * Math.PI / 180;
        return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
    });
    const f = (v) => v.toFixed(1);
    return `M${f(pts[0][0])} ${f(pts[0][1])} ` + pts.map((p, i) => {
        const q = pts[(i + 1) % n];
        const bump = Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.56;      // radius of each bump
        return `A${f(bump)} ${f(bump)} 0 0 1 ${f(q[0])} ${f(q[1])}`;
    }).join(' ') + ' Z';
}

// A shaggy outline: n pointed tufts around an ellipse. depth = how far the points stick out,
// lean = how much each point sweeps to one side (like combed fur).
function shagPath(cx, cy, rx, ry, n, depth = 3, turn = 0, lean = 0.3) {
    const at = (i, grow) => {
        const a = (turn + i * 360 / n) * Math.PI / 180;
        return `${(cx + Math.cos(a) * (rx + grow)).toFixed(1)} ${(cy + Math.sin(a) * (ry + grow)).toFixed(1)}`;
    };
    return `M${at(0, 0)} ` + [...Array(n)].map((_, i) => `Q${at(i + 0.3 + lean, depth * 0.35)} ${at(i + 0.5 + lean, depth)} Q${at(i + 0.75 + lean * 0.5, depth * 0.3)} ${at(i + 1, 0)}`).join(' ') + ' Z';
}

/* One bird wing growing from (x, y), pointing up and to the right.
   o: { s: size, flip: true = point left, n: how many feathers, feather, covert: colors, line2: feather line color } */
function featherWing(x, y, o) {
    const n = o.n || 5;
    const wrist = [11, -15];                                  // where the wing bends
    let feathers = '';
    // Draw from the body outward, so the long outer feathers sit on top.
    for (let i = n - 1; i >= 0; i--) {
        const t = i / (n - 1);                                // 0 = outermost feather, 1 = next to the body
        const bx = wrist[0] * (1 - t * 0.85), by = wrist[1] * (1 - t * 0.85);
        const ang = -62 + t * 72, len = 19 - t * 5, w = o.fat || 3.4;
        feathers += `<path transform="translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${ang.toFixed(0)})"
            d="M-2 ${-w * 0.7} C${len * 0.5} ${-w * 1.25} ${len} ${-w} ${len} 0 C${len} ${w} ${len * 0.5} ${w * 1.1} -2 ${w * 0.7} Z" fill="${o.feather}"/>`;
        if (o.line2) feathers += `<path transform="translate(${bx.toFixed(1)} ${by.toFixed(1)}) rotate(${ang.toFixed(0)})" d="M4 0 H${(len - 2).toFixed(1)}" stroke="${o.line2}" stroke-width=".6" fill="none"/>`;
    }
    // The short soft feathers (coverts) hide where the long ones begin.
    const covert = `<path d="M-3 3 C-4 -6 2 -18 11 -19.5 C16 -19.5 16.5 -15 14.6 -12.6 C15 -9.6 12.6 -8 11 -7.6 C10.6 -4.4 8 -3 6 -2.6 C5 1 1 4 -3 3 Z" fill="${o.covert}"/>`
        + (o.line2 ? `<path d="M10.6 -15.4 q2.2 .6 2.6 2.6 M7 -13 q2.4 .8 3 3.4 M4 -8.6 q2.2 1 2.4 3.4 M.6 -4 q1.6 1 1.6 3" stroke="${o.line2}" stroke-width=".7" fill="none"/>` : '');
    const s = o.s || 1;
    return `<g transform="translate(${x} ${y}) scale(${o.flip ? -s : s} ${s})">${feathers}${covert}</g>`;
}

/* ---------- moves ----------
   Side legs: legFN front near, legFF front far, legBN back near, legBF back far.
   A creature without a wing simply ignores the wing lines. */
const CAT_SIDE = {
    Idle: [
        { parts: {} },
        { body: { sy: 1.012 }, parts: { tail: { r: 5 }, head: { dy: -0.4 }, wing: { r: 3 }, wingFar: { r: 2 } } },
        { body: { sy: 1.012 }, parts: { tail: { r: 9 }, head: { dy: -0.4 }, wing: { r: 5 }, wingFar: { r: 4 } }, blink: true },
        { parts: { tail: { r: 3 }, head: { r: 3 }, wing: { r: 2 } } },
    ],
    // Big cats prowl: diagonal legs step together and the head stays low and steady.
    Walk: [
        { parts: { legFN: { r: 16 }, legBF: { r: 12 }, legFF: { r: -13 }, legBN: { r: -13 }, tail: { r: 6 }, head: { dy: 0.6 } } },
        { body: { dy: -1 }, parts: { legFF: { dy: -1.5, r: 2 }, legBN: { dy: -1.5, r: 2 }, wing: { r: 3 } } },
        { parts: { legFN: { r: -13 }, legBF: { r: -13 }, legFF: { r: 16 }, legBN: { r: 12 }, tail: { r: -4 }, head: { dy: 0.6 } } },
        { body: { dy: -1 }, parts: { legFN: { dy: -1.5, r: 2 }, legBF: { dy: -1.5, r: 2 }, wing: { r: 3 } } },
    ],
    /* A real big-cat gallop. The back is a spring: stretch out in the air, land on the
       front paws, bunch up so the back paws swing past them, then push off again.
       The two legs of a pair are always a little apart, never exactly together. */
    Run: [
        { body: { dy: -6, r: 2, sx: 1.06, sy: 0.96 }, parts: { legFN: { r: 44 }, legFF: { r: 32 }, legBN: { r: -42 }, legBF: { r: -30 }, tail: { r: 26 }, head: { r: -4 } }, fx: [['speed', 70, 46]] },
        { body: { dy: -1, r: -4 }, parts: { legFN: { r: 8 }, legFF: { r: 24 }, legBN: { r: -30, dy: -2 }, legBF: { r: -16, dy: -2 }, tail: { r: 18 }, head: { r: 3 } }, fx: [['dust', 20, 61, 0.7]] },
        { body: { dy: -4, sx: 0.92, sy: 1.04 }, parts: { legFN: { r: -30 }, legFF: { r: -20 }, legBN: { r: 34 }, legBF: { r: 24 }, tail: { r: 8 }, head: { r: 4 } } },
        { body: { dy: -1, r: 5 }, parts: { legFN: { r: 14, dy: -2 }, legFF: { r: -4, dy: -2 }, legBN: { r: 6 }, legBF: { r: -10 }, tail: { r: 16 }, head: { r: -3 } }, fx: [['dust', 54, 61, 0.9]] },
    ],
};
const CAT_FACING = {
    Idle: [
        { parts: {} },
        { body: { sy: 1.012 }, parts: { tail: { r: 5 }, head: { dy: -0.4 }, wingL: { r: -3 }, wingR: { r: 3 } } },
        { body: { sy: 1.012 }, parts: { tail: { r: 9 }, head: { dy: -0.4 }, wingL: { r: -5 }, wingR: { r: 5 } }, blink: true },
        { parts: { tail: { r: 3 }, head: { r: 3 } } },
    ],
    Walk: [
        { body: { r: -2 }, parts: { legL: { dy: -2.6 }, backR: { dy: -1.6 }, head: { r: 2 }, tail: { r: 6 } } },
        { body: { dy: -1 } },
        { body: { r: 2 }, parts: { legR: { dy: -2.6 }, backL: { dy: -1.6 }, head: { r: -2 }, tail: { r: -4 } } },
        { body: { dy: -1 } },
    ],
    Run: [
        { body: { dy: -6, sy: 1.03 }, parts: { legL: { dy: -3.4 }, legR: { dy: -2 }, backL: { dy: -1 }, backR: { dy: -1.6 }, tail: { r: 12 }, head: { dy: -1 } } },
        { body: { dy: -1, sy: 0.97 }, parts: { legR: { dy: -1.6 }, backL: { dy: -3 }, backR: { dy: -2.4 }, tail: { r: 8 }, head: { dy: 1.4 } }, fx: [['dust', 48, 61, 0.7]] },
        { body: { dy: -4, sx: 0.96, sy: 1.02 }, parts: { legL: { dy: -2 }, legR: { dy: -3 }, backL: { dy: 1 }, backR: { dy: 1 }, tail: { r: 3 } } },
        { body: { dy: -1, sy: 0.96, sx: 1.03 }, parts: { legL: { dy: -3 }, legR: { dy: -3 }, tail: { r: 8 }, head: { dy: 0.6 } }, fx: [['dust', 14, 61, 0.8]] },
    ],
};

/* ---------- the big cat ----------
   st (the "paint and extras" a creature brings):
     line, real           outline color, realistic or cute
     coat, far            fur colors (far = the legs on the far side, a bit darker)
     pawTone              color of the paws
     foreleg(id, x, top, fill, view)   optional: different front legs (the Griffin's talons)
     head.side / front / back          lists of parts; the first has id 'head'
     tail.side / front / back          one part each, id 'tail'
     wings.side / front / back         optional lists of parts
     shag.side / front / back          optional outlined tufts added to the body shape
     over.side / front / back          extra markings drawn on the body
     moves.side / front / back         finished move lists */
function makeCat(st) {
    const toes = (x, y) => st.real
        ? `<path d="M${x - 1.6} ${y - 0.4} v1.8 M${x + 1} ${y - 0.4} v1.8" stroke="${st.line}" stroke-width=".7" stroke-linecap="round"/>` : '';
    // side view: the paw points forward (left)
    const sideFront = (id, x, top, fill) => st.foreleg ? st.foreleg(id, x, top, fill, 'side') : ({ id, pivot: [x, top + 3],
        svg: `<path d="M${x - 3.6} ${top + 3} C${x - 3.6} ${top - 2} ${x + 3.8} ${top - 2} ${x + 3.8} ${top + 3} L${x + 2.8} 57 H${x - 2.8} Z" fill="${fill}"/>
              <ellipse cx="${x - 1.4}" cy="57.2" rx="4.8" ry="2.7" fill="${st.pawTone}"/>`, over: toes(x - 2.4, 57.4) });
    // back leg: a round thigh, then the hock bends backward like a real cat's
    const sideBack = (id, x, top, fill) => ({ id, pivot: [x, top + 4],
        svg: `<ellipse cx="${x - 1.6}" cy="57.2" rx="4.8" ry="2.7" fill="${st.pawTone}"/>
              <path d="M${x - 6} ${top + 5} C${x - 6.4} ${top - 2} ${x + 6} ${top - 3} ${x + 6} ${top + 5} C${x + 6} ${top + 8} ${x + 4.4} 51 ${x + 4} 52.4 L${x + 2.2} 57.4 H${x - 2.4} L${x - 1.4} 52 C${x - 3.6} 51 ${x - 5.8} ${top + 9} ${x - 6} ${top + 5} Z" fill="${fill}"/>`, over: toes(x - 3, 57.4) });
    const faceLeg = (id, x, top, fill) => st.foreleg ? st.foreleg(id, x, top, fill, 'front') : hindFace(id, x, top, fill);
    const hindFace = (id, x, top, fill) => ({ id, pivot: [x, top + 2],
        svg: `<path d="M${x - 3.6} ${top + 2} C${x - 3.6} ${top - 2} ${x + 3.6} ${top - 2} ${x + 3.6} ${top + 2} L${x + 3} 57 H${x - 3} Z" fill="${fill}"/>
              <ellipse cx="${x}" cy="57.2" rx="4.4" ry="2.7" fill="${st.pawTone}"/>`, over: toes(x + 0.2, 57.6) });
    const wings = st.wings || { side: [], sideFar: [], front: [], back: [] };
    const over = st.over || {}, shag = st.shag || {};
    return {
        side: {
            feet: [34, 59], poses: st.moves.side,
            parts: [
                ...wings.sideFar, st.tail.side,
                sideFront('legFF', 29.5, 44, st.far), sideBack('legBF', 42, 43, st.far),
                { id: 'body', pivot: [36, 54], svg: `<path d="M20 40 C21 33 28 32 36 33.4 C46 32 53 35 53 43 C53 50 46 52 38 51 C30 52.6 20 51 20 40 Z" fill="${st.coat}"/>${shag.side || ''}`, over: over.side || '' },
                sideBack('legBN', 47, 42, st.coat), sideFront('legFN', 24, 44, st.coat),
                ...wings.side, ...st.head.side,
            ],
        },
        front: {
            feet: [32, 59], poses: st.moves.front,
            parts: [
                ...wings.front, st.tail.front,
                hindFace('backL', 21.6, 49, st.far), hindFace('backR', 42.4, 49, st.far),
                { id: 'body', pivot: [32, 54], svg: `<path d="M20.6 47 C20.6 37 25 34 32 34 C39 34 43.4 37 43.4 47 C43.4 53 39 54 32 54 C25 54 20.6 53 20.6 47 Z" fill="${st.coat}"/>${shag.front || ''}`, over: over.front || '' },
                faceLeg('legL', 27.2, 45, st.coat), faceLeg('legR', 36.8, 45, st.coat),
                ...st.head.front,
            ],
        },
        back: {
            feet: [32, 59], poses: st.moves.back,
            parts: [
                faceLeg('legL', 27, 47, st.far), faceLeg('legR', 37, 47, st.far),
                ...st.head.back,
                { id: 'body', pivot: [32, 54], svg: `<path d="M20 47 C20 37 25 33.6 32 33.6 C39 33.6 44 37 44 47 C44 53 39 54.4 32 54.4 C25 54.4 20 53 20 47 Z" fill="${st.coat}"/>${shag.back || ''}`, over: over.back || '' },
                hindFace('backL', 25, 46, st.coat), hindFace('backR', 39, 46, st.coat),
                ...wings.back, st.tail.back,
            ],
        },
    };
}

/* ---------- a wavy ribbon ----------
   Hangs from (x, y). rot 0 = straight down, minus = swings right, plus = swings left. */
function frond(x, y, rot, len, w, fill, rib = '') {
    const l = len, d = `M${-w * 0.5} 0 C${-w * 1.5} ${l * 0.25} ${w * 0.3} ${l * 0.4} ${-w * 0.6} ${l * 0.68} C${-w * 0.8} ${l * 0.84} ${-w * 0.1} ${l * 0.95} ${w * 0.5} ${l}
        C${w * 1.3} ${l * 0.85} ${w * 1.2} ${l * 0.7} ${w * 0.9} ${l * 0.6} C${w * 0.5} ${l * 0.4} ${w * 1.6} ${l * 0.25} ${w * 0.6} 0 Z`;
    return `<g transform="translate(${x} ${y}) rotate(${rot})"><path d="${d}" fill="${fill}"/>`
        + (rib ? `<path d="M0 ${l * 0.1} C${-w * 0.4} ${l * 0.3} ${w * 0.8} ${l * 0.45} ${w * 0.1} ${l * 0.7}" stroke="${rib}" stroke-width=".8" fill="none"/>` : '') + '</g>';
}

/* ---------- the horse ----------
   Uses the same leg names as the Puca and Unicorn, so it can borrow their moves.
   st: line, real, coat, far, muzzle, hoof, eye(x, y), moves {side, front, back}
       mane / tail .side .front .back     svg for each view
       earShape(flip)                     one ear, drawn upward from (0, 0)
       fetlock(x, y, dir)                 optional tuft or fin above a hoof (dir 1 = points right)
       face / over .side .front .back     extra markings
       wings .side .sideFar .front .back  optional lists of parts */
function makeHorse(st) {
    const L = st.line;
    const shut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 2.2} ${y} Q${x} ${y + 1.8} ${x + 2.2} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.4" fill="none" stroke-linecap="round"/>`;
    const fet = st.fetlock || (() => '');
    const leg = (id, x, top, fill, dir = 1) => ({ id, pivot: [x, top + 2], svg: st.real
        ? fet(x + dir * 1.6, 53.4, dir) + `<path d="M${x - 3} ${top} L${x + 3} ${top} C${x + 2.4} ${top + 5} ${x + 1.7} 51 ${x + 1.8} 55.4 L${x - 1.8} 55.4 C${x - 1.7} 51 ${x - 2.4} ${top + 5} ${x - 3} ${top} Z" fill="${fill}"/><path d="M${x - 2.2} 55 H${x + 2.2} L${x + 2.9} 58.6 H${x - 2.9} Z" fill="${st.hoof}"/>`
        : fet(x + dir * 2.4, 53, dir) + `<rect x="${x - 3.1}" y="${top}" width="6.2" height="${58.4 - top}" rx="2.8" fill="${fill}"/><path d="M${x - 3.1} 54.6 h6.2 v1.4 q0 2.4 -2.6 2.4 h-1 q-2.6 0 -2.6 -2.4 Z" fill="${st.hoof}"/>` });
    const ear = (x, y, r, flip) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${flip ? -1 : 1} 1)">${st.earShape}</g>`;
    const wings = st.wings || { side: [], sideFar: [], front: [], back: [] };
    const over = st.over || {}, face = st.face || {};
    return {
        side: {
            feet: [32, 58], poses: st.moves.side,
            parts: [
                ...wings.sideFar,
                { id: 'tail', pivot: [51, 38], svg: st.tail.side },
                leg('legFF', 31.6, 46, st.far), leg('legBF', 42, 45, st.far),
                { id: 'body', pivot: [36, 50], svg: `<path d="M22.6 31 C27 27 34 27 36.4 32 C41 34 47 31.6 51 35 C55 39 54 48 48 49.6 C41 51 34 50 28 49.6 C21 48.6 20 38 22.6 31 Z" fill="${st.coat}"/>`, over: over.side || '' },
                leg('legFN', 26, 45, st.coat), leg('legBN', 47.4, 44, st.coat),
                ...wings.side,
                { id: 'head', pivot: [28, 34], svg: `<path d="M12 23.6 C16 16.6 21.6 13 27 14.6 C33 17 35.4 26 36 34.6 C33 40 26 40 23.6 36 C23 33.6 22.4 32.6 21 32 C18 34.4 14.6 35.6 11.6 35.2 C6.8 34.6 6.4 29 12 23.6 Z" fill="${st.coat}"/>
                    <path d="M12 26 C15.8 26.4 17.6 30.6 15.8 34.4 C14 35.4 12.6 35.4 11.6 35.2 C6.8 34.6 6.4 29.6 12 26 Z" fill="${st.muzzle}"/>`,
                  over: `<ellipse cx="10.4" cy="29.8" rx="1.1" ry=".9" fill="${L}"/><path d="M9.6 32.8 Q11.6 33.8 13.4 32.6" stroke="${L}" stroke-width="1" fill="none" stroke-linecap="round"/>${face.side || ''}`,
                  eyes: { open: st.eye(20.4, 23), shut: shut([[20.4, 23.4]]) } },
                { id: 'mane', parent: 'head', pivot: [28, 18], svg: st.mane.side },
                { id: 'ear', parent: 'head', pivot: [25, 16], svg: ear(25, 16.4, 12) },
            ],
        },
        front: {
            feet: [32, 58], poses: st.moves.front,
            parts: [
                ...wings.front,
                { id: 'tail', pivot: [44, 38], svg: st.tail.front },
                leg('backL', 23, 46, st.far, -1), leg('backR', 41, 46, st.far),
                { id: 'body', pivot: [32, 52], svg: `<ellipse cx="32" cy="42" rx="13" ry="9.6" fill="${st.coat}"/>`, over: over.front || '' },
                leg('legL', 27, 45, st.coat, -1), leg('legR', 37, 45, st.coat),
                { id: 'head', pivot: [32, 38], svg: `<path d="M23 17.4 C23 10 41 10 41 17.4 C41 22 39 25 38.6 29 H25.4 C25 25 23 22 23 17.4 Z" fill="${st.coat}"/>
                    <ellipse cx="32" cy="31" rx="7" ry="5" fill="${st.muzzle}"/>`,
                  over: `<ellipse cx="29.2" cy="30.6" rx="1" ry="1.2" fill="${L}"/><ellipse cx="34.8" cy="30.6" rx="1" ry="1.2" fill="${L}"/><path d="M29.8 33.4 Q32 34.8 34.2 33.4" stroke="${L}" stroke-width="1" fill="none" stroke-linecap="round"/>${face.front || ''}`,
                  eyes: { open: st.eye(26.8, 20.6) + st.eye(37.2, 20.6), shut: shut([[26.8, 21], [37.2, 21]]) } },
                { id: 'earL', parent: 'head', behind: true, pivot: [26, 13], svg: ear(26, 14, -14, true) },
                { id: 'earR', parent: 'head', behind: true, pivot: [38, 13], svg: ear(38, 14, 14) },
                { id: 'maneBack', parent: 'head', behind: true, pivot: [32, 14], svg: st.mane.frontBehind || '' },
                { id: 'mane', parent: 'head', pivot: [32, 12], svg: st.mane.front },
            ],
        },
        back: {
            feet: [32, 58], poses: st.moves.back,
            parts: [
                leg('legL', 25, 46, st.far, -1), leg('legR', 39, 46, st.far),
                { id: 'head', pivot: [32, 36], svg: `<path d="M24 19 L21.6 38 L42.4 38 L40 19 Z" fill="${st.coat}"/><ellipse cx="32" cy="17.6" rx="9.4" ry="8" fill="${st.coat}"/>` },
                { id: 'earL', parent: 'head', behind: true, pivot: [26, 13], svg: ear(26, 13.4, -14, true) },
                { id: 'earR', parent: 'head', behind: true, pivot: [38, 13], svg: ear(38, 13.4, 14) },
                { id: 'mane', parent: 'head', pivot: [32, 12], svg: st.mane.back },
                leg('backL', 26.6, 45, st.coat, -1), leg('backR', 37.4, 45, st.coat),
                { id: 'body', pivot: [32, 52], svg: `<ellipse cx="32" cy="42" rx="13" ry="10" fill="${st.coat}"/>`, over: over.back || '' },
                ...wings.back,
                { id: 'tail', pivot: [32, 36], svg: st.tail.back },
            ],
        },
    };
}
