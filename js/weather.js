/* =========================================================================
   WEATHER  (v2.27.1)
   Every morning the game rolls today's weather. Which kinds can happen
   depends on the season (WEATHER_ODDS in js/data.js): rain in spring,
   heat waves in summer, fog in autumn, snow in winter...
   What each kind DOES is also in js/data.js (WEATHER). This file:
     - rolls the weather at dawn (weatherNewDay)
     - answers questions the rest of the game asks, like "how many guests
       come today?" (weatherGuests) or "is it raining on the farm?"
     - draws it: rain, snow, fog, lightning, a rainbow (applyWeatherLook)
   ========================================================================= */

function weatherKey() { return WEATHER[state.weather] ? state.weather : 'sunny'; }
function weatherNow() { return WEATHER[weatherKey()]; }

// Pick one weather from the season's odds, like spinning a prize wheel:
// a bigger number = a bigger slice of the wheel.
function rollWeather() {
    if (state.day <= WEATHER_RULES.calmDays) return 'sunny';
    if ((state.weather === 'rain' || state.weather === 'storm') && Math.random() < WEATHER_RULES.rainbowChance) return 'rainbow';
    const odds = WEATHER_ODDS[seasonOf().key];
    let spin = Math.random() * Object.values(odds).reduce((a, b) => a + b, 0);
    for (const [key, slice] of Object.entries(odds)) {
        spin -= slice;
        if (spin <= 0) return key;
    }
    return 'sunny';
}

// Called at dawn by advanceDay() (js/core.js)
function weatherNewDay() {
    state.weather = rollWeather();
    const w = weatherNow();
    const loved = weatherLovedSpecies();
    logMessage(`${w.icon} Today's weather: ${w.name}. ${w.note}${loved.length ? ` ${loved.join(', ')} love it (+${Math.round(WEATHER_RULES.lovedAppeal * 100)}% appeal today).` : ''}`);
    applyWeatherLook();
}

/* ----- What the weather changes (each is used in one spot of the game) ----- */
function weatherGuests() { return weatherNow().guests || 1; }        // maybeSpawnGuest (js/park.js)
function weatherMood() { return weatherNow().mood || 0; }            // makeGuest (js/park.js)
function weatherThirst() { return weatherNow().thirst || 1; }        // creature thirst (js/park.js)
function weatherNoise() { return weatherNow().noise || 1; }          // makeNoise (js/wildlands.js)
function weatherHear() { return weatherNow().hear || 0; }            // canHear (js/wildlands.js)

// Does this creature love today's weather? (Selkies love rain, Yetis love snow...)
function weatherLoves(c) {
    const loves = weatherNow().loves;
    const def = CREATURES.find(d => d.name === c.name);
    return !!(loves && def && loves.includes(def.habitat));
}
function weatherAppeal(c) { return weatherLoves(c) ? WEATHER_RULES.lovedAppeal : 0; }   // creatureAppeal (js/park.js)
function weatherLovedSpecies() {
    return [...new Set(state.creatures.filter(c => !(c.hatchIn > 0) && weatherLoves(c)).map(c => c.name))];
}
function weatherCardNote(c) {
    if (!weatherLoves(c)) return '';
    const w = weatherNow();
    return `<div class="cc-note season-note in">${w.icon} <b>${w.name}!</b> ${plural(c.name)} love this weather: +${Math.round(WEATHER_RULES.lovedAppeal * 100)}% appeal today.</div>`;
}

// Rain waters every planted field square on the farm (called by tickFarm each game second)
function rainWatersFarm(f) {
    if (!weatherNow().waters || !f || !f.beds) return false;
    let any = false;
    f.beds.forEach(b => { if (b.crop && !b.watered) { b.watered = true; any = true; } });
    return any;
}

/* ----- The look -----
   Same trick as the seasons: a class like "weather-rain" goes on the park
   (#world) and on the Wildlands view. css/style.css draws the rest. */
let weatherLookKey = null;
function applyWeatherLook() {
    const key = weatherKey();
    const world = $('world');
    if (!world) return;
    const icon = $('weather-icon');
    if (icon && icon.textContent !== weatherNow().icon) {
        icon.textContent = weatherNow().icon;
        icon.title = `${weatherNow().name}: ${weatherNow().note}`;
    }
    const wv = $('wild-view');
    if (wv && !wv.classList.contains(`weather-${key}`)) {
        Object.keys(WEATHER).forEach(k => wv.classList.remove(`weather-${k}`));
        wv.classList.add(`weather-${key}`);
    }
    if (key === weatherLookKey) return;
    if (weatherLookKey) world.classList.remove(`weather-${weatherLookKey}`);
    world.classList.add(`weather-${key}`);
    weatherLookKey = key;
    let fx = $('weather-fx');
    if (!fx) {
        fx = document.createElement('div');
        fx.id = 'weather-fx';
        world.appendChild(fx);
    }
    // Snowfall gets 40 flakes; rain is drawn with stripes in CSS, so it needs no pieces
    let html = '';
    if (key === 'snow') {
        for (let i = 0; i < 40; i++) {
            const dur = 9 + (i * 7) % 8;
            html += `<i style="left:${(i * 29 + 7) % 100}%;--dur:${dur}s;--delay:${-((i * 11) % dur)}s;--sway:${10 + (i * 13) % 30}px;--size:${3 + (i % 3) * 1.5}px"></i>`;
        }
    }
    if (key === 'rainbow') html = '<b class="rainbow-arc"></b>';
    fx.innerHTML = html;
}

/* ----- Dev menu: try each weather ----- */
function devNextWeather() {
    const keys = Object.keys(WEATHER);
    state.weather = keys[(keys.indexOf(weatherKey()) + 1) % keys.length];
    applyWeatherLook();
    devDone(`${weatherNow().icon} Weather: ${weatherNow().name}`);
}
