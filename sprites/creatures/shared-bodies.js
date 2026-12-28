/* =====================================================================
   SHARED BODIES  (used by several creatures)
   Drawing a new creature from scratch is slow, so the parts that many
   creatures share live here:
     fluffPath()     a cloud shape with bumpy edges: manes, ruffs, fluffy tails
     featherWing()   a bird wing made of separate feathers (Griffin, Pegasus...)
     makeCat()       a big four-legged cat. Each creature brings its own
                     head, tail, paint and extras (Snow Lion, Griffin, Sphinx).
     CAT_SIDE / CAT_FACING   the moves every big cat shares: Idle, Walk, Run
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
    const over = st.over || {};
    return {
        side: {
            feet: [34, 59], poses: st.moves.side,
            parts: [
                ...wings.sideFar, st.tail.side,
                sideFront('legFF', 29.5, 44, st.far), sideBack('legBF', 42, 43, st.far),
                { id: 'body', pivot: [36, 54], svg: `<path d="M20 40 C21 33 28 32 36 33.4 C46 32 53 35 53 43 C53 50 46 52 38 51 C30 52.6 20 51 20 40 Z" fill="${st.coat}"/>`, over: over.side || '' },
                sideBack('legBN', 47, 42, st.coat), sideFront('legFN', 24, 44, st.coat),
                ...wings.side, ...st.head.side,
            ],
        },
        front: {
            feet: [32, 59], poses: st.moves.front,
            parts: [
                ...wings.front, st.tail.front,
                hindFace('backL', 21.6, 49, st.far), hindFace('backR', 42.4, 49, st.far),
                { id: 'body', pivot: [32, 54], svg: `<path d="M20.6 47 C20.6 37 25 34 32 34 C39 34 43.4 37 43.4 47 C43.4 53 39 54 32 54 C25 54 20.6 53 20.6 47 Z" fill="${st.coat}"/>`, over: over.front || '' },
                faceLeg('legL', 27.2, 45, st.coat), faceLeg('legR', 36.8, 45, st.coat),
                ...st.head.front,
            ],
        },
        back: {
            feet: [32, 59], poses: st.moves.back,
            parts: [
                faceLeg('legL', 27, 47, st.far), faceLeg('legR', 37, 47, st.far),
                ...st.head.back,
                { id: 'body', pivot: [32, 54], svg: `<path d="M20 47 C20 37 25 33.6 32 33.6 C39 33.6 44 37 44 47 C44 53 39 54.4 32 54.4 C25 54.4 20 53 20 47 Z" fill="${st.coat}"/>`, over: over.back || '' },
                hindFace('backL', 25, 46, st.coat), hindFace('backR', 39, 46, st.coat),
                ...wings.back, st.tail.back,
            ],
        },
    };
}
