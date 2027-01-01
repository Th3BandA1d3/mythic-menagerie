# Mythic Menagerie 🦄

A cozy park-builder game for phones and computers. You fence in magical creatures (gnomes, jackalopes, fairies, unicorns, dragons), lay down paths for guests, and grow your park's rating.

## Play it

Open `index.html` in any modern browser. You don't need to install anything.

## Controls

| On a phone | On a computer |
| --- | --- |
| One finger builds. Drag to paint fences and paths. | Click to build. Drag to paint. |
| **🔁 Remodel** mode (bottom left) lets you build over existing things. | Same. |
| Two fingers move the map. Pinch to zoom. | Scroll wheel zooms. |
| **Move** mode (bottom left) slides the map with one finger. | Right-drag or Space + drag moves the map. |
| **🧹 Work** mode (on whenever you open your park) walks your **Keeper**: tap anywhere to walk, or tap a trough, restroom or litter to send the Keeper to do the chore. | Same. |

## Park life

- **Guests** buy a 🎟️ ticket at the gate, stroll your paths, and react to what they see. The face in the top bar shows their average mood. Happy guests tip more, buy 🎁 souvenirs, and raise your ⭐ rating.
- **Restrooms ($150)** must sit right next to a path. Every visit makes them a little dirtier (watch the meter). Tap one to clean it, or tap **🤖 Robots** at the bottom of the screen and set a robot to **🧽 Clean**. Each robot has its own name and job.
- **Saving** is automatic (every 20 seconds and whenever you leave). Tap **☰** to save now or start a new park. The same menu has your goals, journal, help and settings. Saves live in your browser on this device.

## Growing your park

- **Fern, the head ranger,** gives every new park a guided tour: building a path, a fenced pen with a gate and a trough, the desert expedition, letting your jackalope out, and looking after it. She highlights each button and draws glowing squares where to build. Tap **–** to tuck her away, **End tour** to stop, or replay the tour any time from **❓ Help** or the main menu. Parks saved before Fern arrived don't get the tour automatically.
- A new park starts with **$1,500**, no creatures and no guests. Guests start coming once they can see a creature from a path (the gate shows **Opening soon** until then).
- Your first creature comes from an **expedition**. Tap the 🏕️ **Explorer's Tent** next to the gate, pack water and carrots, and explore the **Whispering Dunes**: follow paw tracks to the right burrow, then win the jackalope's 💛 trust before its 💨 nerve runs out. Wild creatures get +25% appeal (rare Golden-Antler ones +50%) and you get to name them.
- Your first catch unlocks **Gnomes** and **Jackalopes** in the shop. Other creatures **unlock** as your ⭐ rating and total guests grow (tap a locked 🔒 creature to see what it needs, or check **Next goals** in the ☰ menu).
- **Creature sizes (v2.38.0):** creatures are drawn next to people at their real size. The smallest (Gnome, Fairy, Wisp...) stand half as tall as a guest, and Dragons and the Kraken tower at three people tall. To change one, edit `CREATURE_SIZES` in `js/data.js`.
- Every creature needs a **big enough pen** (Gnome 4 squares ... Dragon 20). A cramped creature shows 😣 and guests won't be impressed.
- Reach **⭐ 3.5 and $20,000** and the map grows into new land: ❄️ **Frostpeak** (Yetis), 🔥 **Cinder Flats** (Imps) and 🌾 **Wild Meadow** (Centaurs need a 20-square pen).

- **30 creatures** live in the Wildlands. Each zone has its own, and rarer ones (Moonmoth, Sphinx, Griffin, Snow Lion, Phoenix, Pegasus...) appear as your Explorer rank grows. Befriend 3 of a kind and the shop sells it too.

- **📌 Fern's request board:** every morning three people in the valley ask for something small, one each for the park, the farm and the Wildlands. Rewards are quick-growing seeds, free decorations, or a clue that leads you to a creature you haven't befriended. Skipping one costs nothing. To add a request, add one entry to `REQUESTS` in `js/requests.js`.

## Running a real park

- **Eggs:** new creatures arrive as 🥚 eggs and hatch after a short wait (8 seconds for a Gnome, up to 50 for a Centaur).
- **Breakouts:** big creatures (Unicorn, Dragon, Imp, Yeti, Centaur) get 😤 stressed when they're starving or their pen is wrong. If it lasts too long they smash a fence! An alarm sounds, and guests run for the exit. Tap the escaped creature to recapture it (costs 10% of its price), then fix the fence with the Fence tool. Or set a robot to **🛡️ Ranger** and it handles both for free.
- **Rating breakdown:** tap the ⭐ to see your rating split into Creatures, Guests, Facilities and Safety, with tips.
- **📦 Relocate (v2.39.0):** the box button on the left side (above 🧹 Clear) moves things for free. Tap something you've built to pick it up (its square glows), then tap an empty square to set it down. It works on fences, gates, paths, troughs (the food comes too), ponds, restrooms, incubators (when empty), shops, decorations, pen props, the 🏡 Keeper's Cottage and the 🧭 Wildlands Trailhead. Drop a gate onto a fence and they swap places, so the pen stays closed. Tap the glowing square again to put it back. Creatures still move from their card.
- **⛩️ The Park Entrance** sits on the left edge of the map and can't be moved or removed. Parks saved before v2.39.0 get their gate moved out to the edge when they load, with a path from the edge to where the gate used to be.
- **Remodel:** in normal 🔨 Build mode you can only build on empty ground, so dragging a path can't wipe out a fence. Switch to **🔁 Remodel** (bottom left) to replace things (you get half the old price back).

## 🌍 Online parks (v2.37.0)

Open ☰ and tap **🌍 Online parks** to pick a name from word lists, flip **Go online**, and see everyone else who's playing. Tap **Visit** and the other player is asked "Let them in?". If they say yes, you walk around their park as it runs: tap a path square and your Keeper walks there, and everyone in the park sees you move. Send friendly preset phrases from the bar at the bottom, or type a short message (20 letters at most). Typed messages are checked on both phones: no links, emails, phone numbers, other chat apps or rude words. Tap another visitor to mute them. The host sees visitors walking in their park, can answer with phrases from **💬 Say hi**, and can **Send home** anyone. Your own park pauses while you're away. Nothing in either save changes.

- **🌿 Fern's Grove:** once your park reaches ⭐ 5, Fern's perfect park opens at the top of the online list. It has every creature, a busy crowd of guests, and Fern herself walking the paths. She waves when you come near and answers when you say hi. Everyone visiting the Grove at the same time can see each other and chat.

- The connection uses **Firebase Realtime Database** (free Spark plan). Paste your project's web config into `FIREBASE_CONFIG` at the top of `js/online.js`, and paste `docs/firebase-rules.json` into the database's Rules tab. Until then, online play shows as "coming soon".
- **Test mode, no account needed:** add `?net=local` to the end of the game's address and open it in two tabs of the same browser. The tabs can see and visit each other.

## How it's built

Everything is in one file, `index.html`:

- **HTML**: the layout (top bar, map, tool dock)
- **CSS** (the style section): colors, tile art, animations
- **JavaScript** (the script section): the game rules, creature and guest behavior, and touch controls
