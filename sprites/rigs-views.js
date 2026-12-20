/* =====================================================================
   FOUR DIRECTIONS
   Every creature can face 4 ways:  down (toward you), left, right, up (away).
     - left  = the side view
     - right = the side view flipped like a mirror (no new drawing needed!)
     - down  = a FRONT view drawing
     - up    = a BACK view drawing
   Each creature keeps its drawings in   RIGS[key].views = { front, side, back }.
   A view has its own parts and poses, but the same moves (Idle, Walk, Run, Special).
   ===================================================================== */

// Front and back views share one set of moves: no turning sideways, just
// bobbing, squashing and feet taking turns.
const GNOME_FACING_POSES = {
    Idle: [
        { body: { sy: 1.0 } },
        { body: { sy: 1.025, sx: 0.99 }, parts: { head: { dy: -0.6 }, hat: { r: -2 }, armFront: { r: -3 }, armBack: { r: 3 } } },
        { body: { sy: 1.03, sx: 0.985 }, parts: { head: { dy: -0.8 }, hat: { r: -3 }, armFront: { r: -4 }, armBack: { r: 4 } }, blink: true },
        { body: { sy: 1.01 }, parts: { head: { dy: -0.3 }, hat: { r: -1 } } },
    ],
    Walk: [
        { body: { r: -3 },   parts: { footL: { dy: -3 }, armFront: { r: 14 }, armBack: { r: 6 }, hat: { r: 3 } } },
        { body: { dy: -1.5 } },
        { body: { r: 3 },    parts: { footR: { dy: -3 }, armFront: { r: -6 }, armBack: { r: -14 }, hat: { r: -3 } } },
        { body: { dy: -1.5 } },
    ],
    Run: [
        { body: { r: -5, sy: 0.97 }, parts: { footL: { dy: -5, sy: 0.8 }, armFront: { r: 30 }, armBack: { r: 10 }, hat: { r: 6 } }, fx: [['dust', 40, 61, 0.6]] },
        { body: { dy: -4, sy: 1.05 }, parts: { footL: { dy: -2 }, footR: { dy: -2 }, armFront: { r: 10 }, armBack: { r: -10 } } },
        { body: { r: 5, sy: 0.97 },  parts: { footR: { dy: -5, sy: 0.8 }, armFront: { r: -10 }, armBack: { r: -30 }, hat: { r: -6 } }, fx: [['dust', 14, 61, 0.6]] },
        { body: { dy: -4, sy: 1.05 }, parts: { footL: { dy: -2 }, footR: { dy: -2 }, armFront: { r: 10 }, armBack: { r: -10 } } },
    ],
    // Dig, seen from the front or back: crouch over the hole, fling dirt, pop up with a sprout
    Dig: [
        { body: { sy: 0.9, sx: 1.04 }, parts: { head: { dy: 3 }, armFront: { r: -20 }, armBack: { r: 20 } }, fx: [['hole', 52, 62]] },
        { body: { sy: 0.86, sx: 1.06, r: 4 }, parts: { head: { dy: 4 }, hat: { r: 6 }, armFront: { r: 20 }, armBack: { r: 30 } }, fx: [['hole', 52, 62], ['dirt', 0.3]] },
        { body: { sy: 0.94, r: -3 }, parts: { head: { dy: 2 }, hat: { r: -4 }, armFront: { r: -30 }, armBack: { r: -10 } }, fx: [['hole', 52, 62], ['dirt', 1]] },
        { body: { dy: -3, sy: 1.05, sx: 0.97 }, parts: { armFront: { r: -12 }, armBack: { r: -30 } }, blink: true, fx: [['sprout', 54, 62], ['sparkle', 58, 44, '#ffe66d'], ['sparkle', 48, 40, '#ffe66d', 0.7]] },
    ],
};

const JACK_FACING_POSES = {
    Idle: [
        { body: { sy: 1.0 } },
        { body: { sy: 1.02 }, parts: { head: { r: 3, dy: -0.4 }, earR: { r: 8 } } },
        { body: { sy: 1.02 }, parts: { head: { r: 1, dy: -0.4 } }, blink: true },
        { body: { sy: 1.005 }, parts: { head: { r: -3 }, earL: { r: -6 } } },
    ],
    Walk: [
        { body: { dy: 0 },             parts: { legL: { dy: -2.5 }, head: { r: -2 } } },
        { body: { dy: -3, sy: 1.03 },  parts: { legL: { dy: -1 }, legR: { dy: -1 }, haunchL: { dy: -1 }, haunchR: { dy: -1 }, earL: { r: -4 }, earR: { r: 4 } } },
        { body: { dy: 0 },             parts: { legR: { dy: -2.5 }, head: { r: 2 } } },
        { body: { dy: 0, sy: 0.97 } },
    ],
    Run: [
        { body: { sy: 0.9, sx: 1.06 },  parts: { head: { dy: 2 }, earL: { r: -10 }, earR: { r: 10 } }, fx: [['dust', 44, 61, 0.7]] },
        { body: { dy: -7, sy: 1.1, sx: 0.94 }, parts: { legL: { dy: -3 }, legR: { dy: -3 }, haunchL: { dy: 2 }, haunchR: { dy: 2 }, earL: { r: -18 }, earR: { r: 18 } } },
        { body: { dy: -4, sy: 1.04 }, parts: { legL: { dy: -1 }, legR: { dy: -1 }, earL: { r: -12 }, earR: { r: 12 } } },
        { body: { sy: 0.94, sx: 1.04 }, parts: { earL: { r: -8 }, earR: { r: 8 } }, fx: [['dust', 12, 61, 0.8]] },
    ],
    Jump: [
        { body: { sy: 0.84, sx: 1.08 }, parts: { head: { dy: 3 } }, blink: true },
        { body: { dy: -10, sy: 1.12, sx: 0.92 }, parts: { legL: { dy: -2 }, legR: { dy: -2 }, haunchL: { dy: 3 }, haunchR: { dy: 3 }, earL: { r: -14 }, earR: { r: 14 } }, fx: [['dust', 32, 62, 1]] },
        { body: { dy: -16 }, parts: { legL: { dy: -3 }, legR: { dy: -3 }, earL: { r: -20 }, earR: { r: 20 } }, fx: [['sparkle', 8, 6, '#ffe66d'], ['sparkle', 56, 10, '#ffffff', 0.7]] },
        { body: { dy: -2, sy: 0.92, sx: 1.05 }, parts: { earL: { r: -6 }, earR: { r: 6 } }, fx: [['dust', 14, 62, 0.8], ['dust', 46, 62, 0.8]] },
    ],
};

const L = '#2b2140';           // cute outline
const RL = '#3a2416';          // realistic fur outline
const RG = '#2c1d18';          // realistic gnome outline

/* ================= GNOME (cute) ================= */
// The gnome's game drawing was already a FRONT view, so it becomes "front".
RIGS.gnome.views = {
    front: { feet: RIGS.gnome.feet, parts: RIGS.gnome.parts, poses: { ...GNOME_FACING_POSES } },
    // side view, facing left: profile nose, one eye, the hat flops backward
    side: {
        feet: [32, 61],
        parts: [
            { id: 'footR', pivot: [38, 58], svg: `<ellipse cx="38" cy="58" rx="7" ry="4" fill="url(#v-6b4226)"/>` },
            { id: 'body', pivot: [32, 57], svg: `
                <path d="M20 57 C19 45 24 39 33 39 C42 39 46 45 45 57 Z" fill="url(#v-3d7be0)"/>
                <rect x="20.5" y="48" width="24" height="4" fill="url(#v-f2b84b)"/>` },
            { id: 'footL', pivot: [25, 58], svg: `<ellipse cx="25" cy="58.5" rx="7.5" ry="4" fill="url(#v-6b4226)"/>` },
            { id: 'head', pivot: [32, 42], svg: `
                <ellipse cx="38.5" cy="33" rx="2.6" ry="3.4" fill="url(#v-ffd2ad)"/>
                <circle cx="31" cy="33" r="11" fill="url(#v-ffd2ad)"/>
                <path d="M20.5 34 C18 43 22 52 28 54 C34 51 37 44 37 37 C33 39.5 27 38.5 20.5 34 Z" fill="url(#v-ffffff)"/>
                <circle cx="20.6" cy="35.2" r="3.6" fill="url(#v-ff8f86)"/>`,
              eyes: { open: `<circle cx="25.5" cy="31.6" r="1.9" fill="${L}"/>`,
                      shut: `<path d="M23.6 32 Q25.5 33.5 27.4 32" stroke="${L}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
            { id: 'hat', pivot: [32, 28], parent: 'head', svg: `
                <path d="M17.5 28.5 C20 18 34 8 54 4.5 C48 12 45.5 20 46 28.5 C37 31 27 31 17.5 28.5 Z" fill="url(#v-e5484d)"/>`,
              shine: `<path d="M23 23 C27 16 34 11 42 8.5" stroke="#fff" stroke-opacity=".5" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
        ],
        poses: RIGS.gnome.poses,                  // the moves made earlier work for the side view
    },
    // back view: hat, white hair, little ears and the edges of the beard
    back: {
        feet: [32, 61],
        parts: [
            { id: 'footL', pivot: [24, 58], svg: `<ellipse cx="24" cy="58" rx="7" ry="4" fill="url(#v-6b4226)"/>` },
            { id: 'footR', pivot: [40, 58], svg: `<ellipse cx="40" cy="58" rx="7" ry="4" fill="url(#v-6b4226)"/>` },
            { id: 'body', pivot: [32, 57], svg: `
                <path d="M17 57 C16 44 22 38 32 38 C42 38 48 44 47 57 Z" fill="url(#v-3d7be0)"/>
                <rect x="17.4" y="48" width="29.2" height="4" fill="url(#v-f2b84b)"/>` },
            { id: 'head', pivot: [32, 42], svg: `
                <path d="M21.5 37 C19 42 20.5 47 24 48.5 L26 41 Z" fill="url(#v-ffffff)"/>
                <path d="M42.5 37 C45 42 43.5 47 40 48.5 L38 41 Z" fill="url(#v-ffffff)"/>
                <ellipse cx="20.6" cy="33" rx="2.4" ry="3.2" fill="url(#v-ffd2ad)"/>
                <ellipse cx="43.4" cy="33" rx="2.4" ry="3.2" fill="url(#v-ffd2ad)"/>
                <path d="M21 29 C21 38.5 26 43 32 43 C38 43 43 38.5 43 29 Z" fill="url(#v-ffffff)"/>`,
              over: `<path d="M27 32 q1 5 2 8 M32 32 v9 M37 32 q-1 5 -2 8" stroke="#c9c2cf" stroke-width="1" fill="none" stroke-linecap="round"/>` },
            { id: 'hat', pivot: [32, 28], parent: 'head', svg: `
                <path d="M16 27 C20 16 30 6 46 2 C41 10 44 19 48 27 C38 30 26 30 16 27 Z" fill="url(#v-e5484d)"/>`,
              shine: `<path d="M42 10 C43 15 44.5 20 46 24" stroke="#fff" stroke-opacity=".35" stroke-width="2.5" fill="none" stroke-linecap="round"/>` },
        ],
        poses: GNOME_FACING_POSES,
    },
};

/* ================= GNOME (realistic) ================= */
const gr = RIGS['gnome-real'];
gr.views = {
    front: { feet: gr.feet, parts: gr.parts, poses: { ...GNOME_FACING_POSES } },
    side: {
        feet: [32, 61],
        parts: [
            { id: 'armBack', pivot: [36, 43], svg: `
                <path d="M34 42 C38.5 44 39.6 49 38 53 L34.4 52.6 C35.4 49.6 34.6 47 32.6 45.4 Z" fill="#244880"/>
                <circle cx="36" cy="54.4" r="2.6" fill="url(#r-skin)"/>` },
            { id: 'footR', pivot: [38, 58], svg: `
                <path d="M30.5 61.4 C30.2 58 32.6 56 37 55.6 C40.6 55.4 43.6 56.6 44 59.6 L44 61.4 Z" fill="#4e301b"/>` },
            { id: 'body', pivot: [32, 57], svg: `
                <path d="M20 57.5 C19 45.5 24 39.5 33 39.5 C42 39.5 46 45.5 45 57.5 C39 58.6 26 58.6 20 57.5 Z" fill="url(#r-tunic)"/>
                <path d="M20.3 50 C27 51.4 38 51.4 45 50 L45.2 53 C38 54.4 27 54.4 20.2 53 Z" fill="#4a2e1b"/>`,
              over: `<path d="M28 44 q-1 6 0 12 M39 44 q1 6 0 12" stroke="#1d3a6a" stroke-width=".9" fill="none" opacity=".6"/>` },
            { id: 'footL', pivot: [25, 58], svg: `
                <path d="M17.5 61.4 C17.2 58 19.6 56 24 55.6 C27.6 55.4 30.6 56.6 31 59.6 L31 61.4 Z" fill="url(#r-boot)"/>
                <path d="M17.5 61.4 H31" stroke-width="1.4"/>` },
            { id: 'head', pivot: [32, 42], svg: `
                <ellipse cx="37.6" cy="33" rx="2.3" ry="3.1" fill="url(#r-skin)"/>
                <circle cx="31" cy="33" r="10" fill="url(#r-skin)"/>
                <path d="M21 34.5 C18.6 44 22 53.5 28 55.5 C34.4 52.6 37 45 36.6 37.4 C33 40 27 39.4 21 34.5 Z" fill="url(#r-beard)"/>
                <ellipse cx="21" cy="35.6" rx="3.4" ry="3.1" fill="url(#r-nose)"/>`,
              over: `
                <path d="M24 42 q0 5 3 10 M28 41 q1 5 1.5 11 M32.4 40.6 q0.6 4 0 9" stroke="#bdb8b2" stroke-width=".8" fill="none" stroke-linecap="round"/>
                <circle cx="20.2" cy="34.6" r=".9" fill="#fff" opacity=".7"/>
                <ellipse cx="27" cy="36.4" rx="2" ry="1.2" fill="#ec8f86" opacity=".45"/>
                <path d="M23 29.4 q2.4 -1.8 4.8 -0.2" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
              eyes: { open: `<ellipse cx="25.4" cy="32.4" rx="1.4" ry="1.8" fill="${RG}"/><circle cx="24.9" cy="31.8" r=".55" fill="#fff"/>`,
                      shut: `<path d="M23.8 32.8 Q25.4 34 27 32.8" stroke="${RG}" stroke-width="1.2" fill="none" stroke-linecap="round"/>` } },
            { id: 'hat', pivot: [32, 28], parent: 'head', svg: `
                <path d="M17.5 28.5 C20 18 34 8 54 4.5 C48 12 45.5 20 46 28.5 C37 31 27 31 17.5 28.5 Z" fill="url(#r-hat)"/>
                <path d="M17.5 28.5 C27 31 37 31 46 28.5 L45.8 26 C37 28.2 27.4 28.2 18.2 26 Z" fill="#8e2223"/>`,
              shine: `<path d="M23 23.4 C27 16.6 34 11.6 42 8.6" stroke="#fff" stroke-opacity=".4" stroke-width="2" fill="none" stroke-linecap="round"/>` },
            { id: 'armFront', pivot: [30, 43], svg: `
                <path d="M32 42 C27 43.6 25.4 48.6 26.6 53 L30.4 52.8 C29.8 49.6 31 47 33.4 45.4 Z" fill="url(#r-tunic)"/>
                <circle cx="28.4" cy="54.6" r="2.7" fill="url(#r-skin)"/>` },
            { id: 'trowel', parent: 'armFront', onlyIn: ['Dig'], pivot: [28.4, 54.6], svg: `
                <path d="M28.4 54.6 L22 58.4" stroke-width="3.2"/><path d="M28.4 54.6 L22 58.4" stroke="#8a5a35" stroke-width="1.6"/>
                <path d="M22.4 57.4 C19 57.4 15.6 59.6 14.6 62.2 C17.8 63 21.6 61.8 23.4 59.4 Z" fill="url(#r-steel)"/>` },
        ],
        poses: gr.poses,
    },
    back: {
        feet: [32, 61],
        parts: [
            { id: 'footL', pivot: [24, 58], svg: `<path d="M16.5 61 C16 57.6 18.6 55.4 23 55.2 C27.6 55 30.6 56.8 30.8 59.6 L30.8 61.4 Z" fill="url(#r-boot)"/>` },
            { id: 'footR', pivot: [40, 58], svg: `<path d="M33 61 C32.8 57.6 35.6 55.4 40 55.2 C44.4 55 47.4 56.8 47.6 59.6 L47.6 61.4 Z" fill="url(#r-boot)"/>` },
            { id: 'armFront', pivot: [41, 43], svg: `
                <path d="M40.5 42 C45.5 43 48.4 47.5 48.2 52.6 L44.4 53.4 C44 49.6 42.6 47.2 40 45.6 Z" fill="url(#r-tunic)"/>
                <circle cx="46.4" cy="54.6" r="2.7" fill="url(#r-skin)"/>` },
            { id: 'armBack', pivot: [23, 43], svg: `
                <path d="M23.5 42 C18.5 43 15.6 47.5 15.8 52.6 L19.6 53.4 C20 49.6 21.4 47.2 24 45.6 Z" fill="url(#r-tunic)"/>
                <circle cx="17.6" cy="54.6" r="2.7" fill="url(#r-skin)"/>` },
            { id: 'body', pivot: [32, 57], svg: `
                <path d="M18 57.5 C17 46 22 39.5 32 39.5 C42 39.5 47 46 46 57.5 C40 58.6 24 58.6 18 57.5 Z" fill="url(#r-tunic)"/>
                <path d="M18.6 50 C26 51.6 38 51.6 45.4 50 L45.6 53 C38 54.6 26 54.6 18.4 53 Z" fill="#4a2e1b"/>`,
              over: `<path d="M32 42 v8 M26 44 q-1 5 0 6 M38 44 q1 5 0 6" stroke="#1d3a6a" stroke-width=".9" fill="none" opacity=".6"/>` },
            { id: 'head', pivot: [32, 42], svg: `
                <path d="M21.6 37 C19.4 42 21 47 24.4 48.4 L26 41 Z" fill="url(#r-beard)"/>
                <path d="M42.4 37 C44.6 42 43 47 39.6 48.4 L38 41 Z" fill="url(#r-beard)"/>
                <ellipse cx="21.4" cy="33" rx="2.2" ry="3" fill="url(#r-skin)"/>
                <ellipse cx="42.6" cy="33" rx="2.2" ry="3" fill="url(#r-skin)"/>
                <path d="M22 29 C22 38 26.5 42.5 32 42.5 C37.5 42.5 42 38 42 29 Z" fill="url(#r-beard)"/>`,
              over: `<path d="M27 32 q1 5 2 8 M32 32 v9 M37 32 q-1 5 -2 8 M24.5 31 q0.4 4 2 7 M39.5 31 q-0.4 4 -2 7" stroke="#bdb8b2" stroke-width=".8" fill="none" stroke-linecap="round"/>` },
            { id: 'hat', pivot: [32, 28], parent: 'head', svg: `
                <path d="M18 28.5 C21 18 30 8 45 2.5 C41.5 10 43.5 19 47 28.5 C37.5 31.2 27 31.2 18 28.5 Z" fill="url(#r-hat)"/>
                <path d="M18 28.5 C27 31.2 37.5 31.2 47 28.5 L46.6 26 C37 28.4 27.4 28.4 18.6 26 Z" fill="#8e2223"/>`,
              shine: `<path d="M42 10 C42.6 15 44 20 45.4 24" stroke="#fff" stroke-opacity=".3" stroke-width="2" fill="none" stroke-linecap="round"/>` },
        ],
        poses: GNOME_FACING_POSES,
    },
};

/* ================= JACKALOPE (cute) ================= */
const JC_ANTLERS = `
    <path d="M26 24 L21 13 M21 13 L15 11 M21 13 L20 5 M38 24 L43 13 M43 13 L49 11 M43 13 L44 5" stroke="${L}" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M26 24 L21 13 M21 13 L15 11 M21 13 L20 5 M38 24 L43 13 M43 13 L49 11 M43 13 L44 5" stroke="#f4e2bd" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const jc = RIGS.jackalope;
jc.views = {
    side: jc,
    front: {
        feet: [32, 61],
        parts: [
            { id: 'haunchL', pivot: [21, 55], svg: `<ellipse cx="21" cy="55" rx="5.5" ry="5" fill="url(#v-b5804b)"/>` },
            { id: 'haunchR', pivot: [43, 55], svg: `<ellipse cx="43" cy="55" rx="5.5" ry="5" fill="url(#v-b5804b)"/>` },
            { id: 'body', pivot: [32, 52], svg: `
                <ellipse cx="32" cy="47" rx="12.5" ry="11.5" fill="url(#v-c8945e)"/>
                <ellipse cx="32" cy="49" rx="6.5" ry="7.5" fill="url(#v-f3dcc0)" stroke="none"/>` },
            { id: 'legL', pivot: [27, 55], svg: `<ellipse cx="27" cy="57.5" rx="4.5" ry="3" fill="url(#v-f3dcc0)"/>` },
            { id: 'legR', pivot: [37, 55], svg: `<ellipse cx="37" cy="57.5" rx="4.5" ry="3" fill="url(#v-f3dcc0)"/>` },
            { id: 'head', pivot: [32, 40], under: JC_ANTLERS, svg: `
                <circle cx="32" cy="31" r="11.5" fill="url(#v-c8945e)"/>
                <ellipse cx="32" cy="36.5" rx="5.6" ry="4" fill="url(#v-f3dcc0)"/>`,
              over: `<ellipse cx="32" cy="34" rx="2.2" ry="1.6" fill="#ff7b9c"/>
                     <circle cx="23.5" cy="34.5" r="2.4" fill="#ff9fb0" opacity=".6"/><circle cx="40.5" cy="34.5" r="2.4" fill="#ff9fb0" opacity=".6"/>`,
              eyes: { open: `<circle cx="26.5" cy="29.5" r="2.6" fill="${L}"/><circle cx="25.7" cy="28.6" r="1" fill="#fff"/>
                             <circle cx="37.5" cy="29.5" r="2.6" fill="${L}"/><circle cx="36.7" cy="28.6" r="1" fill="#fff"/>`,
                      shut: `<path d="M24 30 Q26.5 32 29 30 M35 30 Q37.5 32 40 30" stroke="${L}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` } },
            { id: 'earL', parent: 'head', behind: true, pivot: [28, 22], svg: `
                <ellipse cx="27" cy="13" rx="4.4" ry="10.5" transform="rotate(-14 27 13)" fill="url(#v-c8945e)"/>`,
              over: `<ellipse cx="27" cy="13" rx="1.8" ry="7" transform="rotate(-14 27 13)" fill="#ffb3c1"/>` },
            { id: 'earR', parent: 'head', behind: true, pivot: [36, 22], svg: `
                <ellipse cx="37" cy="13" rx="4.4" ry="10.5" transform="rotate(14 37 13)" fill="url(#v-c8945e)"/>`,
              over: `<ellipse cx="37" cy="13" rx="1.8" ry="7" transform="rotate(14 37 13)" fill="#ffb3c1"/>` },
        ],
        poses: JACK_FACING_POSES,
    },
    back: {
        feet: [32, 61],
        parts: [
            { id: 'legL', pivot: [27, 55], svg: `<ellipse cx="27" cy="58" rx="4.5" ry="3" fill="url(#v-f3dcc0)"/>` },
            { id: 'legR', pivot: [37, 55], svg: `<ellipse cx="37" cy="58" rx="4.5" ry="3" fill="url(#v-f3dcc0)"/>` },
            { id: 'haunchL', pivot: [21, 55], svg: `<ellipse cx="21" cy="55" rx="5.5" ry="5" fill="url(#v-b5804b)"/>` },
            { id: 'haunchR', pivot: [43, 55], svg: `<ellipse cx="43" cy="55" rx="5.5" ry="5" fill="url(#v-b5804b)"/>` },
            { id: 'body', pivot: [32, 52], svg: `
                <ellipse cx="32" cy="47" rx="12.5" ry="11.5" fill="url(#v-c8945e)"/>
                <circle cx="32" cy="53" r="5.5" fill="url(#v-ffffff)"/>` },
            { id: 'head', pivot: [32, 40], under: JC_ANTLERS, svg: `
                <circle cx="32" cy="31" r="11.5" fill="url(#v-c8945e)"/>` },
            { id: 'earL', parent: 'head', pivot: [28, 22], svg: `
                <ellipse cx="27" cy="13" rx="4.4" ry="10.5" transform="rotate(-14 27 13)" fill="url(#v-b5804b)"/>` },
            { id: 'earR', parent: 'head', pivot: [36, 22], svg: `
                <ellipse cx="37" cy="13" rx="4.4" ry="10.5" transform="rotate(14 37 13)" fill="url(#v-b5804b)"/>` },
        ],
        poses: JACK_FACING_POSES,
    },
};

/* ================= JACKALOPE (realistic) ================= */
// Same moves as the cute one, but when it pushes off, the back legs stretch long
// (seen from the front or back, a kicked-out leg looks taller and thinner).
const JR_FACING_POSES = JSON.parse(JSON.stringify(JACK_FACING_POSES));
const kick = { dy: 4, sy: 1.35, sx: 0.85 };
[JR_FACING_POSES.Run[1], JR_FACING_POSES.Jump[1], JR_FACING_POSES.Jump[2]].forEach(f => {
    f.parts.haunchL = { ...kick, r: 8 };
    f.parts.haunchR = { ...kick, r: -8 };
});
const JR_ANTLERS = `
    <path d="M27 23 C24.5 17 22.5 12 19.5 7 M22.2 13.6 L16 11.6 M20.8 9.4 L22 3.4 M37 23 C39.5 17 41.5 12 44.5 7 M41.8 13.6 L48 11.6 M43.2 9.4 L42 3.4"
          stroke="${RL}" stroke-width="4.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M27 23 C24.5 17 22.5 12 19.5 7 M22.2 13.6 L16 11.6 M20.8 9.4 L22 3.4 M37 23 C39.5 17 41.5 12 44.5 7 M41.8 13.6 L48 11.6 M43.2 9.4 L42 3.4"
          stroke="url(#r-antler)" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const jr = RIGS['jackalope-real'];
jr.views = {
    side: jr,
    front: {
        feet: [32, 61],
        parts: [
            { id: 'haunchL', pivot: [21, 54], svg: `
                <ellipse cx="19.6" cy="59.6" rx="4.4" ry="2.2" fill="url(#r-cream)"/>
                <ellipse cx="21.4" cy="52.4" rx="6" ry="7" fill="url(#r-fur)"/>` },
            { id: 'haunchR', pivot: [43, 54], svg: `
                <ellipse cx="44.4" cy="59.6" rx="4.4" ry="2.2" fill="url(#r-cream)"/>
                <ellipse cx="42.6" cy="52.4" rx="6" ry="7" fill="url(#r-fur)"/>` },
            { id: 'body', pivot: [32, 52], svg: `
                <path d="M20.5 46 C20.5 38 25.5 34.5 32 34.5 C38.5 34.5 43.5 38 43.5 46 C43.5 54 39 59 32 59 C25 59 20.5 54 20.5 46 Z" fill="url(#r-fur)"/>
                <path d="M26 44 C26 39.6 28.6 38 32 38 C35.4 38 38 39.6 38 44 C38 50 36 56 32 57 C28 56 26 50 26 44 Z" fill="url(#r-cream)" stroke="none"/>`,
              over: `<path d="M29 46 q1 1.2 0 2.4 M35 46 q-1 1.2 0 2.4 M32 51 v2" stroke="#c9ad85" stroke-width=".9" fill="none" stroke-linecap="round"/>` },
            { id: 'legL', pivot: [28.5, 46], svg: `
                <path d="M26.6 46 L30.6 46 L30 58.4 L26.8 58.4 Z" fill="url(#r-fur)"/>
                <ellipse cx="28.4" cy="59.4" rx="3.2" ry="1.9" fill="url(#r-cream)"/>` },
            { id: 'legR', pivot: [35.5, 46], svg: `
                <path d="M33.4 46 L37.4 46 L37.2 58.4 L34 58.4 Z" fill="url(#r-fur)"/>
                <ellipse cx="35.6" cy="59.4" rx="3.2" ry="1.9" fill="url(#r-cream)"/>` },
            { id: 'head', pivot: [32, 40], under: JR_ANTLERS, svg: `
                <path d="M21.5 30 C21.5 23.5 26 20.5 32 20.5 C38 20.5 42.5 23.5 42.5 30 C42.5 36.5 38 41 32 41 C26 41 21.5 36.5 21.5 30 Z" fill="url(#r-fur)"/>
                <path d="M27 35.4 C27 32.4 29.2 31 32 31 C34.8 31 37 32.4 37 35.4 C37 38.6 34.6 40.2 32 40.2 C29.4 40.2 27 38.6 27 35.4 Z" fill="url(#r-cream)" stroke="none"/>`,
              over: `
                <path d="M30.6 33 C30.8 32 33.2 32 33.4 33 C33.2 34.2 32.4 34.8 32 34.8 C31.6 34.8 30.8 34.2 30.6 33 Z" fill="url(#r-nose)" stroke="${RL}" stroke-width=".8"/>
                <path d="M32 34.8 v1.4 M32 36.2 q-1.4 1 -2.6 0.4 M32 36.2 q1.4 1 2.6 0.4" stroke="${RL}" stroke-width=".8" fill="none" stroke-linecap="round"/>
                <path d="M29 35 L21 33.4 M29 36 L21.6 37.6 M35 35 L43 33.4 M35 36 L42.4 37.6" stroke="#fff" stroke-opacity=".75" stroke-width=".55" stroke-linecap="round"/>
                <path d="M25 24.4 C28 22 36 22 39 24.4" stroke="#fff" stroke-opacity=".35" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
              eyes: { open: `<ellipse cx="25.6" cy="29" rx="2.5" ry="3" fill="url(#r-eye)" stroke="${RL}" stroke-width=".9"/><circle cx="24.8" cy="28" r=".9" fill="#fff"/>
                             <ellipse cx="38.4" cy="29" rx="2.5" ry="3" fill="url(#r-eye)" stroke="${RL}" stroke-width=".9"/><circle cx="37.6" cy="28" r=".9" fill="#fff"/>`,
                      shut: `<path d="M23.4 29.4 Q25.6 31.2 27.8 29.4 M36.2 29.4 Q38.4 31.2 40.6 29.4" stroke="${RL}" stroke-width="1.2" fill="none" stroke-linecap="round"/>` } },
            { id: 'earL', parent: 'head', behind: true, pivot: [28, 22], svg: `
                <path d="M26 23 C23 15 22.6 6 25.6 1.6 C29.4 3 30.6 13 30 22.4 Z" fill="url(#r-fur)"/>
                <path d="M26.8 19.6 C25.2 13.6 25.2 7.6 26.4 4.6 C28.4 6.4 28.8 13.4 28.6 19.6 Z" fill="url(#r-ear)" stroke="none"/>` },
            { id: 'earR', parent: 'head', behind: true, pivot: [36, 22], svg: `
                <path d="M38 23 C41 15 41.4 6 38.4 1.6 C34.6 3 33.4 13 34 22.4 Z" fill="url(#r-fur)"/>
                <path d="M37.2 19.6 C38.8 13.6 38.8 7.6 37.6 4.6 C35.6 6.4 35.2 13.4 35.4 19.6 Z" fill="url(#r-ear)" stroke="none"/>` },
        ],
        poses: JR_FACING_POSES,
    },
    back: {
        feet: [32, 61],
        parts: [
            { id: 'legL', pivot: [28.5, 46], svg: `<ellipse cx="28.4" cy="59.4" rx="3.2" ry="1.9" fill="url(#r-cream)"/>` },
            { id: 'legR', pivot: [35.5, 46], svg: `<ellipse cx="35.6" cy="59.4" rx="3.2" ry="1.9" fill="url(#r-cream)"/>` },
            { id: 'haunchL', pivot: [21, 54], svg: `
                <ellipse cx="19.6" cy="59.6" rx="4.4" ry="2.2" fill="url(#r-cream)"/>
                <ellipse cx="21.4" cy="52.4" rx="6" ry="7" fill="url(#r-fur)"/>` },
            { id: 'haunchR', pivot: [43, 54], svg: `
                <ellipse cx="44.4" cy="59.6" rx="4.4" ry="2.2" fill="url(#r-cream)"/>
                <ellipse cx="42.6" cy="52.4" rx="6" ry="7" fill="url(#r-fur)"/>` },
            { id: 'body', pivot: [32, 52], svg: `
                <path d="M20.5 46 C20.5 38 25.5 34.5 32 34.5 C38.5 34.5 43.5 38 43.5 46 C43.5 54 39 59 32 59 C25 59 20.5 54 20.5 46 Z" fill="url(#r-fur)"/>
                <path d="M28 52.5 C25.5 49 28 46 31 47 C32 45 36 45.4 36.4 48 C39 49 38.6 53.6 35.4 54.4 C33.6 56.2 29.4 55.8 28 52.5 Z" fill="url(#r-tail)"/>`,
              over: `<path d="M25 40 q3 -2 6 -1 M33 39 q3 -1 6 1 M24 45 q2 -1 4 0 M37 45 q2 -1 4 0" stroke="#7d5233" stroke-width="1" fill="none" stroke-linecap="round" opacity=".75"/>` },
            { id: 'head', pivot: [32, 40], under: JR_ANTLERS, svg: `
                <path d="M21.5 30 C21.5 23.5 26 20.5 32 20.5 C38 20.5 42.5 23.5 42.5 30 C42.5 36.5 38 41 32 41 C26 41 21.5 36.5 21.5 30 Z" fill="url(#r-fur)"/>`,
              over: `<path d="M28 27 q4 -2 8 0 M27 33 q5 2 10 0" stroke="#7d5233" stroke-width="1" fill="none" stroke-linecap="round" opacity=".6"/>` },
            { id: 'earL', parent: 'head', pivot: [28, 22], svg: `
                <path d="M26 23 C23 15 22.6 6 25.6 1.6 C29.4 3 30.6 13 30 22.4 Z" fill="url(#r-furfar)"/>` },
            { id: 'earR', parent: 'head', pivot: [36, 22], svg: `
                <path d="M38 23 C41 15 41.4 6 38.4 1.6 C34.6 3 33.4 13 34 22.4 Z" fill="url(#r-furfar)"/>` },
        ],
        poses: JR_FACING_POSES,
    },
};
