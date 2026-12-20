/* =====================================================================
   PEOPLE  (shared builder for the Keeper, Fern and the guests)
   Every person is built by makePerson(st): legs, arms, a torso and a
   head. st holds the paint (skin, shirt, pants...) and the body shape:
     cute:      big head, short body     (like the creatures' cute set)
     realistic: smaller head, longer legs (like the realistic set)
   An "outfit" adds the special bits: hats, hair, braids, backpacks.
   Moves are shared too: a walk where arms swing opposite to the legs,
   and a real running stride (lean forward, long steps, a little hop
   when both feet are off the ground).
   ===================================================================== */

const PERSON_SHAPES = {
    cute: { R: 11, H: 23, S: 35, B: 49, W: 10, legW: 5, armW: 4.6 },
    real: { R: 8.2, H: 17.6, S: 28.6, B: 44, W: 8.6, legW: 4.4, armW: 3.8 },
};

// facing the camera or away: legs lift, arms swing out and back
const PERSON_FACING = {
    Idle: [
        { parts: {} },
        { body: { sy: 1.012 }, parts: { armL: { r: 2 }, armR: { r: -2 } } },
        { body: { sy: 1.012 }, blink: true },
        { parts: { head: { r: 3 } } },
    ],
    Walk: [
        { body: { r: -1.5 }, parts: { legL: { dy: -2.5 }, armL: { r: -10 }, armR: { r: -6 } } },
        { body: { dy: -1 } },
        { body: { r: 1.5 }, parts: { legR: { dy: -2.5 }, armR: { r: 10 }, armL: { r: 6 } } },
        { body: { dy: -1 } },
    ],
    Run: [
        { body: { dy: -1, r: -2 }, parts: { legL: { dy: -4 }, armL: { r: -26 }, armR: { r: -14 } }, fx: [['dust', 44, 61, 0.5]] },
        { body: { dy: -4 }, parts: { legL: { dy: -2 }, legR: { dy: -2 } } },
        { body: { dy: -1, r: 2 }, parts: { legR: { dy: -4 }, armR: { r: 26 }, armL: { r: 14 } }, fx: [['dust', 20, 61, 0.5]] },
        { body: { dy: -4 }, parts: { legL: { dy: -2 }, legR: { dy: -2 } } },
    ],
};
// side view: legs and arms swing from the hip and shoulder
const PERSON_SIDE = {
    Idle: PERSON_FACING.Idle,
    Walk: [
        { parts: { legF: { r: 22 }, legB: { r: -20 }, armF: { r: -18 }, armB: { r: 16 } } },
        { body: { dy: -1 }, parts: { legF: { r: 4 }, legB: { r: -4 } } },
        { parts: { legF: { r: -20 }, legB: { r: 22 }, armF: { r: 16 }, armB: { r: -18 } } },
        { body: { dy: -1 }, parts: { legF: { r: -4 }, legB: { r: 4 } } },
    ],
    // a real stride: lean in, long reach, push off, both feet off the ground
    Run: [
        { body: { r: -8, dy: 0 }, parts: { legF: { r: 36 }, legB: { r: -34 }, armF: { r: -40 }, armB: { r: 36 }, head: { r: 4 } }, fx: [['dust', 44, 61, 0.6]] },
        { body: { r: -9, dy: -4 }, parts: { legF: { r: 12 }, legB: { r: -12, dy: -2 }, armF: { r: -12 }, armB: { r: 10 }, head: { r: 4 } }, fx: [['speed', 54, 32]] },
        { body: { r: -8, dy: 0 }, parts: { legF: { r: -34 }, legB: { r: 36 }, armF: { r: 36 }, armB: { r: -40 }, head: { r: 4 } }, fx: [['dust', 44, 61, 0.6]] },
        { body: { r: -9, dy: -4 }, parts: { legF: { r: -12, dy: -2 }, legB: { r: 12 }, armF: { r: 10 }, armB: { r: -12 }, head: { r: 4 } }, fx: [['speed', 54, 32]] },
    ],
};

function makePerson(st) {
    const L = st.line, P = PERSON_SHAPES[st.shape], o = st.outfit;
    const { R, H, S, B, W } = P;
    const limb = (x1, y1, x2, y2, col, w) => `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="${L}" stroke-width="${w + 2.6}" fill="none" stroke-linecap="round"/>
        <path d="M${x1} ${y1} L${x2} ${y2}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
    const leg = (id, x, col, toe = 0) => ({ id, pivot: [x, B], svg: limb(x, B, x, 55.4, col, P.legW) + `<ellipse cx="${x + toe}" cy="57.6" rx="${toe ? 4 : 3.4}" ry="2.2" fill="${st.shoe}"/>` });
    const arm = (id, x, y, hx, hy, col, kids = '') => ({ id, pivot: [x, y], svg: limb(x, y, hx, hy, col, P.armW) + `<circle cx="${hx}" cy="${hy + 0.6}" r="${P.armW * 0.55}" fill="${st.skin}"/>` + kids });
    const torso = (w) => `<path d="M${32 - w} ${B + 1.5} C${32 - w - 1} ${S + 4} ${32 - w + 3} ${S - 1} 32 ${S - 1} C${32 + w - 3} ${S - 1} ${32 + w + 1} ${S + 4} ${32 + w} ${B + 1.5} Z" fill="${st.shirt}"/>`;
    const eyeShut = (pts) => `<path d="${pts.map(([x, y]) => `M${x - 1.8} ${y} Q${x} ${y + 1.4} ${x + 1.8} ${y}`).join(' ')}" stroke="${L}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
    const ex = st.shape === 'cute' ? 4.2 : 3.2, ey = H + (st.shape === 'cute' ? 1.6 : 1);
    const mouthY = H + (st.shape === 'cute' ? 5.8 : 4.6);
    const g = { L, P, st };   // handed to the outfit so it can draw hats and hair
    const tool = st.tool || { svg: () => '', onlyIn: [] };
    return {
        front: {
            feet: [32, 58], poses: st.facingPoses || PERSON_FACING,
            parts: [
                ...(o.backFront ? [{ id: 'pack', pivot: [32, S], svg: o.backFront(g) }] : []),
                leg('legL', 28.6, st.pants), leg('legR', 35.4, st.pants),
                { id: 'torso', pivot: [32, B], svg: torso(W) + (o.torsoFront ? o.torsoFront(g) : '') },
                arm('armL', 32 - W + 1.6, S + 1.4, 32 - W - 1.6, S + 11.4, st.sleeve),
                arm('armR', 32 + W - 1.6, S + 1.4, 32 + W + 1.6, S + 11.4, st.sleeve),
                { id: 'tool', parent: 'armR', onlyIn: tool.onlyIn, pivot: [32 + W + 1.6, S + 11.4], svg: tool.svg(32 + W + 1.6, S + 11.4, 'front', g) },
                { id: 'head', pivot: [32, H + R], svg: (o.hairBehind ? o.hairBehind(32, g, 'front') : '') + `<circle cx="32" cy="${H}" r="${R}" fill="${st.skin}"/>` + (o.hairFront ? o.hairFront(32, g, 'front') : '') + (o.hat ? o.hat(32, g, 'front') : ''),
                  over: `<path d="M${32 - 2.4} ${mouthY} Q32 ${mouthY + 2} ${32 + 2.4} ${mouthY}" stroke="${L}" stroke-width="1.4" fill="none" stroke-linecap="round"/>${st.faceFront(32, ex, ey, g)}`,
                  eyes: { open: st.eye(32 - ex, ey) + st.eye(32 + ex, ey), shut: eyeShut([[32 - ex, ey], [32 + ex, ey]]) } },
            ],
        },
        side: {
            feet: [32, 58], poses: st.sidePoses || PERSON_SIDE,
            parts: [
                arm('armB', 32, S + 1.4, 32, S + 11.4, st.sleeveFar),
                leg('legB', 32.6, st.pantsFar, -1.4),
                ...(o.backSide ? [{ id: 'pack', pivot: [32, S], svg: o.backSide(g) }] : []),
                { id: 'torso', pivot: [32, B], svg: torso(W * 0.72) + (o.torsoSide ? o.torsoSide(g) : '') },
                leg('legF', 31.2, st.pants, -1.4),
                { id: 'head', pivot: [32, H + R], svg: (o.hairBehind ? o.hairBehind(32, g, 'side') : '') + `<circle cx="32" cy="${H}" r="${R}" fill="${st.skin}"/>` + (o.hairFront ? o.hairFront(32, g, 'side') : '') + (o.hat ? o.hat(32, g, 'side') : ''),
                  over: `<path d="M${32 - R + 0.4} ${H + 1.6} q-1.6 1.4 .4 2.2" stroke="${L}" stroke-width="1.2" fill="none" stroke-linecap="round"/>
                     <path d="M${32 - R + 3} ${mouthY} Q${32 - R + 4.6} ${mouthY + 1.2} ${32 - R + 6} ${mouthY - 0.2}" stroke="${L}" stroke-width="1.3" fill="none" stroke-linecap="round"/>${st.faceSide(32, ex, ey, g)}`,
                  eyes: { open: st.eye(32 - ex - 1.2, ey), shut: eyeShut([[32 - ex - 1.2, ey]]) } },
                arm('armF', 32, S + 1.4, 32, S + 11.4, st.sleeve),
                { id: 'tool', parent: 'armF', onlyIn: tool.onlyIn, pivot: [32, S + 11.4], svg: tool.svg(32, S + 11.4, 'side', g) },
            ],
        },
        back: {
            feet: [32, 58], poses: st.backPoses || st.facingPoses || PERSON_FACING,
            parts: [
                leg('legL', 28.6, st.pants), leg('legR', 35.4, st.pants),
                arm('armR', 32 - W + 1.6, S + 1.4, 32 - W - 1.6, S + 11.4, st.sleeve),
                arm('armL', 32 + W - 1.6, S + 1.4, 32 + W + 1.6, S + 11.4, st.sleeve),
                { id: 'tool', parent: 'armR', onlyIn: tool.onlyIn, pivot: [32 - W - 1.6, S + 11.4], svg: tool.svg(32 - W - 1.6, S + 11.4, 'back', g) },
                { id: 'torso', pivot: [32, B], svg: torso(W) + (o.torsoBack ? o.torsoBack(g) : '') },
                { id: 'head', pivot: [32, H + R], svg: `<circle cx="32" cy="${H}" r="${R}" fill="${st.skin}"/>` + (o.hairBack ? o.hairBack(32, g) : '') + (o.hat ? o.hat(32, g, 'back') : '') },
                ...(o.backBack ? [{ id: 'pack', pivot: [32, S], svg: o.backBack(g) }] : []),
            ],
        },
    };
}
