/* =====================================================================
   REALISTIC VERSIONS  (the unlockable "updated graphics" style)

   Same idea as rigs.js (paper-puppet parts + poses), but each creature is
   drawn with more natural shapes: real legs and paws, fur and cloth
   shading, thinner warm outlines, shiny eyes. The cute versions in
   rigs.js stay exactly as they were.

   Colors like url(#r-fur) are soft gradients defined in RIG_DEFS (rigs.js).
   ===================================================================== */

const FUR_LINE = '#3a2416';      // warm dark brown outline, softer than the cute purple-black

RIGS['jackalope-real'] = {
    name: 'Jackalope', style: 'Realistic', color: '#6e4a2c', special: 'Jump',
    outline: FUR_LINE, stroke: 1.7,
    feet: [38, 61],
    parts: [
        // fluffy cotton tail
        { id: 'tail', pivot: [56, 46], svg: `
            <path d="M54 41 C57 38 62 40 62 44 C63 47 60 50 57 49.5 C54 50 52 47 53 44 Z" fill="url(#r-tail)"/>` },
        // the far front leg (darker, because it's in shadow behind the body)
        { id: 'legFar', pivot: [29, 46], svg: `
            <path d="M27 45 L31.5 45 L30.5 58 L26.5 58 Z" fill="url(#r-furfar)"/>
            <ellipse cx="28.2" cy="59.2" rx="3.6" ry="1.9" fill="url(#r-furfar)"/>` },
        { id: 'body', pivot: [38, 50], svg: `
            <path d="M20 43 C19 35 28 31.5 38 32.5 C48 33 56 37 58 45 C59.5 52 55 58.5 48 59 L28 59 C22 58 20 50 20 43 Z" fill="url(#r-fur)"/>
            <path d="M21 45 C21.5 39 26.5 37 30 40.5 C32 46 31 54 28.5 58 C23.5 57 20.5 51 21 45 Z" fill="url(#r-cream)" stroke="none"/>`,
          over: `<g stroke="#7d5233" stroke-width="1" fill="none" stroke-linecap="round" opacity=".75">
                    <path d="M35 35.5 q2.5 -1.2 5 0.2 M43 36.5 q2.5 -0.8 4.5 1.2 M49.5 40 q1.8 0.4 3 2.4 M33 39 q2 -0.8 3.6 0.2"/></g>
                 <path d="M27 35 C33 32.5 42 32.5 49 35" stroke="#fff" stroke-opacity=".35" stroke-width="1.6" fill="none" stroke-linecap="round"/>` },
        // big back leg: the thigh...
        { id: 'haunch', pivot: [49, 50], svg: `
            <path d="M39 53 C38 45 43.5 40.5 50 41 C56.5 41.5 59.5 48 57.5 54 C56.2 57.5 52.5 58.6 48 58.2 C43 57.8 39.4 56.4 39 53 Z" fill="url(#r-fur)"/>`,
          over: `<path d="M44 45 q3 -2.5 7 -1.2 M46 49 q2.5 -1.2 5 0" stroke="#7d5233" stroke-width="1" fill="none" stroke-linecap="round" opacity=".7"/>` },
        // ...and the long hare foot, hinged at the heel (the "hock"), tucked behind the thigh.
        // Sitting, it lies flat with toes pointing forward. Turning it around the heel swings
        // the toes down and back, so the leg stretches out behind like a real rabbit's kick.
        { id: 'hindFoot', parent: 'haunch', behind: true, pivot: [55, 58.5], svg: `
            <path d="M37 60 C36.5 57 40 56 46 56.4 L55 56.8 C57.5 57.2 57.5 60.6 55 61 L38.5 61.4 C37.5 61.4 37 61 37 60 Z" fill="url(#r-cream)"/>
            <path d="M44 56.6 L55.4 56.9 C57 57.2 57.6 58.4 57.2 59.4 L44 59 Z" fill="url(#r-fur)" stroke="none"/>`,
          over: `<path d="M38.2 60.6 v-1.6 M40 61 v-1.8" stroke="${FUR_LINE}" stroke-width=".8" stroke-linecap="round"/>` },
        // the near front leg
        { id: 'legNear', pivot: [24, 46], svg: `
            <path d="M21.5 45 L26.5 45 L25.5 58.6 L21 58.6 Z" fill="url(#r-fur)"/>
            <ellipse cx="22.6" cy="59.7" rx="4.2" ry="2" fill="url(#r-cream)"/>`,
          over: `<path d="M21.6 60 v-1.4 M23.4 60.2 v-1.5" stroke="${FUR_LINE}" stroke-width=".8" stroke-linecap="round"/>` },
        // the head (ears and antlers are its children, so they move with it)
        { id: 'head', pivot: [22, 38], svg: `
            <path d="M9.5 31 C9.5 24.5 15.5 20 22.5 20.5 C29 21 32.5 26 32 31.5 C31.5 37.5 26.5 41 21 41 C16.5 41 13.5 39.4 11.5 37.6 C8.4 36.4 7.6 33.4 9.5 31 Z" fill="url(#r-fur)"/>
            <path d="M8.6 34 C8.8 31 11.4 30 14 30.6 C17 31.3 17.6 35 16 37.4 C14 39.6 10.2 38.6 8.6 34 Z" fill="url(#r-cream)" stroke="none"/>`,
          over: `
            <path d="M24 37 q3 -1 5.5 -4" stroke="#7d5233" stroke-width="1" fill="none" stroke-linecap="round" opacity=".7"/>
            <path d="M8.2 32.2 C8.6 31 10.4 30.8 10.8 32.1 C10.6 33.3 9.2 33.9 8.2 32.2 Z" fill="url(#r-nose)" stroke="${FUR_LINE}" stroke-width=".8"/>
            <path d="M9.6 33.6 q0.4 1.6 2.2 1.8" stroke="${FUR_LINE}" stroke-width=".8" fill="none" stroke-linecap="round"/>
            <path d="M11 33 L3 31.5 M11 34 L3.5 35 M11.4 34.8 L5 38" stroke="#fff" stroke-opacity=".75" stroke-width=".55" stroke-linecap="round"/>
            <ellipse cx="25" cy="35.5" rx="2.8" ry="1.8" fill="#ec8f86" opacity=".35"/>
            <path d="M14 24 C17 21.5 22 21 26 22.5" stroke="#fff" stroke-opacity=".35" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
          eyes: {
            open: `<ellipse cx="19.2" cy="28.4" rx="3" ry="3.4" fill="url(#r-eye)" stroke="${FUR_LINE}" stroke-width=".9"/>
                   <circle cx="18.2" cy="27.2" r="1.1" fill="#fff"/><circle cx="20.3" cy="30" r=".45" fill="#fff" opacity=".8"/>`,
            shut: `<path d="M16.4 28.8 Q19.2 31 22 28.8" stroke="${FUR_LINE}" stroke-width="1.2" fill="none" stroke-linecap="round"/>` } },
        // these sit BEHIND the head
        { id: 'earBack', parent: 'head', behind: true, pivot: [31, 23], svg: `
            <path d="M28 22.5 C31 13.5 37 6.5 43 5.2 C44.5 9 39.5 16.5 32.5 23.5 Z" fill="url(#r-furfar)"/>` },
        { id: 'antlers', parent: 'head', behind: true, pivot: [20, 21],
          under: `
            <path d="M17.5 22 C16 16 15 10.5 13 5 M15.4 12.5 L9.6 9.2 M14.2 7.4 L16.4 2.2 M23 21 C24 15 26.4 9.6 25.4 4 M24.8 13.4 L29.6 10.2 M25.6 7.4 L22.4 3"
                  stroke="${FUR_LINE}" stroke-width="4.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M17.5 22 C16 16 15 10.5 13 5 M15.4 12.5 L9.6 9.2 M14.2 7.4 L16.4 2.2 M23 21 C24 15 26.4 9.6 25.4 4 M24.8 13.4 L29.6 10.2 M25.6 7.4 L22.4 3"
                  stroke="url(#r-antler)" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M16.6 19 L16.1 17 M24 18 L24.4 16" stroke="#a88a62" stroke-width=".8" stroke-linecap="round"/>`,
          svg: `` },
        { id: 'earFront', parent: 'head', behind: true, pivot: [27, 22], svg: `
            <path d="M23.5 22.5 C24.5 13 29.5 4.2 36 2.2 C38.4 6.2 34.4 15.4 29.4 23.4 Z" fill="url(#r-fur)"/>
            <path d="M26.6 19.6 C27.6 13 31 7.4 34.6 5 C35.2 8.8 32.2 15 29 19.8 Z" fill="url(#r-ear)" stroke="none"/>` },
    ],
    poses: {
        // Idle: breathing, nose twitch, an ear flick and a blink.
        Idle: [
            { body: { sy: 1.0 } },
            { body: { sy: 1.015 }, parts: { head: { r: 2, dy: -0.4 }, earFront: { r: -6 } } },
            { body: { sy: 1.02 }, parts: { head: { r: 1, dy: -0.4 } }, blink: true },
            { body: { sy: 1.005 }, parts: { head: { r: -2 }, tail: { dy: -0.8 } } },
        ],
        // Walk: front legs take turns reaching forward, the back leg pushes.
        Walk: [
            { body: { dy: 0 },          parts: { legNear: { r: 16 }, legFar: { r: -10 }, haunch: { dx: 1.5, r: 4 }, head: { r: -2 } } },
            { body: { dy: -2.5, r: 3 }, parts: { legNear: { r: 4, dy: -1.5 }, legFar: { r: 4 }, haunch: { dx: 2, r: -6 }, hindFoot: { r: -30 }, head: { r: 1 }, earFront: { r: 4 } } },
            { body: { dy: -0.5, r: -1 },parts: { legNear: { r: -10 }, legFar: { r: 16 }, haunch: { dx: -1, r: -3 } } },
            { body: { dy: 0, sy: 0.98 },parts: { legNear: { r: -4 }, legFar: { r: 6, dy: -1.5 }, haunch: { dx: -2.5, r: -7 }, head: { r: -1 } } },
        ],
        // Run: gather (feet bunched up under the body), then the back legs kick out
        // straight behind while the front legs reach forward, like a real hare's bound.
        Run: [
            { body: { sx: 0.94, sy: 1.03 }, parts: { legNear: { r: -28, dx: 4 }, legFar: { r: -20, dx: 3 }, haunch: { dx: -6, r: 10 }, hindFoot: { r: 12 }, earFront: { r: 10 }, earBack: { r: 10 } }, fx: [['dust', 58, 60, 0.7]] },
            { body: { dy: -6, sx: 1.1, sy: 0.93, r: -5 }, parts: { legNear: { r: 50, dx: -2 }, legFar: { r: 40, dx: -1 }, haunch: { dx: 5, r: -28 }, hindFoot: { r: -145 }, earFront: { r: 22 }, earBack: { r: 22 }, head: { r: -4 } }, fx: [['speed', 66, 28]] },
            { body: { dy: -4, sx: 1.05, sy: 0.97, r: 3 }, parts: { legNear: { r: 20 }, legFar: { r: 14 }, haunch: { dx: 2, r: -16 }, hindFoot: { r: -115 }, earFront: { r: 16 }, earBack: { r: 16 } }, fx: [['speed', 66, 28]] },
            { body: { sx: 0.96, sy: 1.02 }, parts: { legNear: { r: -12, dx: 2 }, legFar: { r: -6, dx: 1 }, haunch: { dx: -4, r: 6 }, hindFoot: { r: 6 }, earFront: { r: 8 }, earBack: { r: 8 } }, fx: [['dust', 58, 60, 1]] },
        ],
        // Jump: crouch, then the back legs straighten and push off, fully stretched at the
        // top of the leap, and swing forward again to land.
        Jump: [
            { body: { sy: 0.88, sx: 1.05 }, parts: { haunch: { dx: -2, r: 6 }, hindFoot: { r: 6 }, head: { dy: 2, r: -4 }, earFront: { r: 8 } }, blink: true },
            { body: { dy: -10, r: 18, sy: 1.06, sx: 0.96 }, parts: { haunch: { dx: 3, r: -22 }, hindFoot: { r: -120 }, legNear: { r: 30 }, legFar: { r: 22 }, earFront: { r: 18 }, earBack: { r: 18 } }, fx: [['dust', 50, 61, 1]] },
            { body: { dy: -16, r: -4, sx: 1.08, sy: 0.95 }, parts: { haunch: { dx: 5, r: -30 }, hindFoot: { r: -140 }, legNear: { r: 45 }, legFar: { r: 36 }, tail: { dy: -2 }, earFront: { r: 24 }, earBack: { r: 24 } }, fx: [['sparkle', 4, 2, '#ffe66d'], ['sparkle', 52, 4, '#ffffff', 0.7]] },
            { body: { dy: -3, r: -14 }, parts: { legNear: { r: -14 }, legFar: { r: -8 }, haunch: { dx: 1, r: 8 }, hindFoot: { r: -40 }, earFront: { r: 6 } }, fx: [['dust', 14, 62, 0.8]] },
        ],
    },
};

RIGS['gnome-real'] = {
    name: 'Gnome', style: 'Realistic', color: '#9e2a25', special: 'Dig',
    outline: '#2c1d18', stroke: 1.7,
    feet: [32, 61],
    parts: [
        { id: 'armBack', pivot: [42, 43], svg: `
            <path d="M40.5 42 C45.5 43 48.4 47.5 48.2 52.6 L44.4 53.4 C44 49.6 42.6 47.2 40 45.6 Z" fill="#244880"/>
            <circle cx="46.4" cy="54.6" r="2.7" fill="url(#r-skin)"/>` },
        { id: 'footL', pivot: [24, 58], svg: `
            <path d="M16.5 61 C16 57.6 18.6 55.4 23 55.2 C27.6 55 30.6 56.8 30.8 59.6 L30.8 61.4 Z" fill="url(#r-boot)"/>
            <path d="M16.4 61.4 H31" stroke-width="1.4"/>` },
        { id: 'footR', pivot: [40, 58], svg: `
            <path d="M33 61 C32.8 57.6 35.6 55.4 40 55.2 C44.4 55 47.4 56.8 47.6 59.6 L47.6 61.4 Z" fill="url(#r-boot)"/>
            <path d="M33 61.4 H47.6" stroke-width="1.4"/>` },
        { id: 'body', pivot: [32, 57], svg: `
            <path d="M18 57.5 C17 46 22 39.5 32 39.5 C42 39.5 47 46 46 57.5 C40 58.6 24 58.6 18 57.5 Z" fill="url(#r-tunic)"/>
            <path d="M18.6 50 C26 51.6 38 51.6 45.4 50 L45.6 53 C38 54.6 26 54.6 18.4 53 Z" fill="#4a2e1b"/>
            <rect x="29" y="49.6" width="6" height="5" rx="1" fill="#e6b84a"/>`,
          over: `<path d="M24 44 q-1 6 0 12 M40 44 q1 6 0 12" stroke="#1d3a6a" stroke-width=".9" fill="none" opacity=".6"/>
                 <rect x="30.6" y="51" width="2.8" height="2.2" rx=".4" fill="#4a2e1b"/>` },
        { id: 'head', pivot: [32, 42], svg: `
            <ellipse cx="21.6" cy="33" rx="2.2" ry="3" fill="url(#r-skin)"/>
            <ellipse cx="42.4" cy="33" rx="2.2" ry="3" fill="url(#r-skin)"/>
            <circle cx="32" cy="33" r="10" fill="url(#r-skin)"/>
            <path d="M21.5 34 C21 46 25.5 55 32 55.5 C38.5 55 43 46 42.5 34 C39.5 38.5 36 40 32 40 C28 40 24.5 38.5 21.5 34 Z" fill="url(#r-beard)"/>
            <path d="M24.6 40.4 C27 37.4 30 37.4 32 39.6 C34 37.4 37 37.4 39.4 40.4 C37 42.6 34.4 42.4 32 41.4 C29.6 42.4 27 42.6 24.6 40.4 Z" fill="url(#r-beard)"/>
            <ellipse cx="32" cy="36.6" rx="3.4" ry="3.1" fill="url(#r-nose)"/>`,
          over: `
            <path d="M27 45 q1 4 3 7 M32 44 v8 M37 45 q-1 4 -3 7 M24.5 41 q0 4 2 7 M39.5 41 q0 4 -2 7" stroke="#bdb8b2" stroke-width=".8" fill="none" stroke-linecap="round"/>
            <circle cx="31" cy="35.4" r="1" fill="#fff" opacity=".7"/>
            <ellipse cx="25.6" cy="36" rx="2.2" ry="1.3" fill="#ec8f86" opacity=".45"/>
            <ellipse cx="38.4" cy="36" rx="2.2" ry="1.3" fill="#ec8f86" opacity=".45"/>
            <path d="M24.6 29.6 q2.6 -2 5 -0.4 M34.4 29.2 q2.4 -1.6 5 0.4" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>
            <path d="M24.6 29.6 q2.6 -2 5 -0.4 M34.4 29.2 q2.4 -1.6 5 0.4" stroke="#bdb8b2" stroke-width=".5" fill="none" stroke-linecap="round"/>`,
          eyes: {
            open: `<ellipse cx="27.4" cy="32.4" rx="1.5" ry="1.8" fill="#2c1d18"/><circle cx="26.9" cy="31.8" r=".55" fill="#fff"/>
                   <ellipse cx="36.6" cy="32.4" rx="1.5" ry="1.8" fill="#2c1d18"/><circle cx="36.1" cy="31.8" r=".55" fill="#fff"/>`,
            shut: `<path d="M25.8 32.8 Q27.4 34 29 32.8 M35 32.8 Q36.6 34 38.2 32.8" stroke="#2c1d18" stroke-width="1.2" fill="none" stroke-linecap="round"/>` } },
        // the pointy hat, with a darker side and a soft fold near the tip
        { id: 'hat', pivot: [32, 28], parent: 'head', svg: `
            <path d="M18 28.5 C21 18 30 8 45 2.5 C41.5 10 43.5 19 47 28.5 C37.5 31.2 27 31.2 18 28.5 Z" fill="url(#r-hat)"/>
            <path d="M18 28.5 C27 31.2 37.5 31.2 47 28.5 L46.6 26 C37 28.4 27.4 28.4 18.6 26 Z" fill="#8e2223"/>`,
          shine: `<path d="M23 23.6 C25.6 17 31 11.6 38 7.8" stroke="#fff" stroke-opacity=".4" stroke-width="2" fill="none" stroke-linecap="round"/>
                  <path d="M40.6 9.4 q1.2 2.6 4 3.4" stroke="#6e1717" stroke-width=".9" fill="none" opacity=".7"/>` },
        // the near arm (in front of the beard)
        { id: 'armFront', pivot: [23, 43], svg: `
            <path d="M23.5 42 C18.5 43 15.6 47.5 15.8 52.6 L19.6 53.4 C20 49.6 21.4 47.2 24 45.6 Z" fill="url(#r-tunic)"/>
            <circle cx="17.6" cy="54.6" r="2.8" fill="url(#r-skin)"/>` },
        // a little garden trowel, only shown while digging
        { id: 'trowel', parent: 'armFront', onlyIn: ['Dig'], pivot: [17.6, 54.6], svg: `
            <path d="M17.6 54.6 L12.6 58.4" stroke-width="3.2"/><path d="M17.6 54.6 L12.6 58.4" stroke="#8a5a35" stroke-width="1.6"/>
            <path d="M12.8 57.4 C9.6 57.4 6.6 59.6 5.8 62.2 C8.8 63 12.4 61.8 14 59.4 Z" fill="url(#r-steel)"/>` },
    ],
    poses: {
        Idle: [
            { body: { sy: 1.0 } },
            { body: { sy: 1.02, sx: 0.99 }, parts: { head: { dy: -0.5 }, hat: { r: -2 }, armFront: { r: -3 }, armBack: { r: 3 } } },
            { body: { sy: 1.025, sx: 0.985 }, parts: { head: { dy: -0.7 }, hat: { r: -3 }, armFront: { r: -4 }, armBack: { r: 4 } }, blink: true },
            { body: { sy: 1.01 }, parts: { head: { dy: -0.3 }, hat: { r: -1 }, armFront: { r: -1 } } },
        ],
        // Walk: arms swing opposite to the feet, like people do.
        Walk: [
            { body: { r: -3 }, parts: { footL: { dx: -5, dy: -3, r: -14 }, footR: { dx: 3 }, armFront: { r: 18 }, armBack: { r: -14 }, hat: { r: 3 } } },
            { body: { dy: -1.5 }, parts: { footL: { dx: -1 }, footR: { dx: 1, dy: -1 }, armFront: { r: 4 }, armBack: { r: -2 }, hat: { r: 1 } } },
            { body: { r: 3 }, parts: { footR: { dx: -5, dy: -3, r: -14 }, footL: { dx: 3 }, armFront: { r: -16 }, armBack: { r: 16 }, hat: { r: -2 } } },
            { body: { dy: -1.5 }, parts: { footR: { dx: -1 }, footL: { dx: 1, dy: -1 }, armFront: { r: -4 }, armBack: { r: 2 }, hat: { r: 1 } } },
        ],
        Run: [
            { body: { r: -9 }, parts: { footL: { dx: -6, dy: -4, r: -20 }, footR: { dx: 5, dy: -1, r: 15 }, armFront: { r: 40 }, armBack: { r: -35 }, hat: { r: 8 } }, fx: [['dust', 50, 60, 0.6]] },
            { body: { r: -10, dy: -4, sy: 1.04 }, parts: { footL: { dx: -2, dy: -2 }, footR: { dx: 1, dy: -3 }, armFront: { r: 10 }, armBack: { r: -8 }, hat: { r: 12 } }, fx: [['dust', 56, 58, 1]] },
            { body: { r: -9 }, parts: { footR: { dx: -6, dy: -4, r: -20 }, footL: { dx: 5, dy: -1, r: 15 }, armFront: { r: -35 }, armBack: { r: 40 }, hat: { r: 8 } }, fx: [['dust', 50, 60, 0.6]] },
            { body: { r: -10, dy: -4, sy: 1.04 }, parts: { footR: { dx: -2, dy: -2 }, footL: { dx: 1, dy: -3 }, armFront: { r: -8 }, armBack: { r: 10 }, hat: { r: 12 } }, fx: [['dust', 56, 58, 1]] },
        ],
        // Dig: trowel in hand, scoops dirt back over the shoulder, then shows off a sprout.
        Dig: [
            { body: { r: -14, sy: 0.94 }, parts: { head: { dy: 1 }, hat: { r: 6 }, armFront: { r: 25 } }, fx: [['hole', 6, 61]] },
            { body: { r: -20, sy: 0.9 },  parts: { head: { dy: 2 }, hat: { r: 10 }, footR: { dy: -2 }, armFront: { r: 40 } }, fx: [['hole', 6, 61], ['dirt', 0.3]] },
            { body: { r: -8, sy: 0.96 },  parts: { hat: { r: 4 }, armFront: { r: -30 } }, fx: [['hole', 6, 61], ['dirt', 1]] },
            { body: { dy: -3, sy: 1.05, sx: 0.97 }, parts: { head: { dy: -1 }, hat: { r: -6 }, armFront: { r: -15 }, armBack: { r: -25 } }, blink: true, fx: [['sprout', 6, 61], ['sparkle', 4, 42, '#ffe66d'], ['sparkle', 17, 38, '#ffe66d', 0.7]] },
        ],
    },
};
