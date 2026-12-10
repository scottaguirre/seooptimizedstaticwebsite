// utils/leadScout/cityName.js
//
// "Houston, TX" -> "Houston,Texas,United States".
//
//   const got = toLocationName('houston tx');
//   if (got.ok) search(got.location);
//
//
// WHY THIS EXISTS
//
// Edwin, 10 December: *"Could you also fix the long wording I need to type
// such as Houston,Texas,United States?"*
//
// That string is DataForSEO's `location_name`, and it is exact: the city,
// the state written out IN FULL, the country written out in full, separated
// by commas with no spaces. Nothing about it is guessable, it is retyped for
// every search, and getting it wrong does not fail loudly — a location
// DataForSEO does not recognise comes back as a search that found nothing,
// which reads exactly like a city with no leads in it.
//
//     THE FORMAT IS THE API'S. IT SHOULD NOT ALSO BE THE PERSON'S.
//
//
// ⚠ WHAT IT WILL NOT DO: GUESS A STATE
//
// There are towns called Houston in Texas and in Missouri, Springfields in
// most of the country, and a Paris in Texas. A bare city name is genuinely
// ambiguous, and the cost of choosing wrongly is not a typo — it is a paid
// DataForSEO search against the wrong town, returning a list of real
// businesses that are of no use to anybody.
//
//     WHERE A GUESS WOULD BE NEEDED, SAY SO AND OFFER THE CHOICES.
//
// So a name that exists in one state resolves, and a name that exists in
// several comes back with those states named. The same rule demoRows.js
// follows about addresses, for the same reason.
//
//
// THE GAZETTEER IS THE ONE ALREADY HERE
//
// utils/nearbyPlaces.js loads `all-the-cities` — the GeoNames cities1000
// export — filters it to US towns and keeps name, state and population. A
// second copy of that would be a second answer to "is this a real town",
// and the one that drifts is always the copy.

'use strict';

const { normalisePlaceName } = require('../nearbyPlaces');
const { stateAbbreviations } = require('../getFullStateName');

/** "United States", as DataForSEO writes it. */
const COUNTRY = 'United States';

/* FULL NAME -> CODE, from the table that already holds the pairs. */
const CODE_OF = Object.fromEntries(
  Object.entries(stateAbbreviations).map(([code, name]) => [name.toLowerCase(), code])
);

/**
 * Every US town, by normalised name.
 *
 * BUILT ONCE AND KEPT, like usPlaces() in nearbyPlaces.js and for the same
 * reason: the dataset is a few megabytes, and a process that never resolves
 * a city should not pay for it. Required lazily for the same reason.
 */
let byName = null;

function index() {
  if (byName) return byName;

  const all = require('all-the-cities');

  byName = new Map();

  for (const place of all) {
    if ('US' !== place.country) continue;

    const key = normalisePlaceName(place.name);

    if (!key) continue;

    if (!byName.has(key)) byName.set(key, []);

    byName.get(key).push({
      name: place.name,
      state: place.adminCode,
      population: place.population || 0,
    });
  }

  /* BIGGEST FIRST, so "Houston" offers Texas before Missouri and a
   * suggestion list is in the order somebody expects. */
  for (const list of byName.values()) {
    list.sort((a, b) => b.population - a.population);
  }

  return byName;
}

/** `TX` or `Texas` -> `Texas`. Anything else -> ''. */
function stateFrom(text) {
  const raw = String(text || '').trim();

  if (!raw) return '';

  const code = raw.toUpperCase();

  if (stateAbbreviations[code]) return stateAbbreviations[code];

  const full = CODE_OF[raw.toLowerCase()];

  return full ? stateAbbreviations[full] : '';
}

/** The DataForSEO string for a town and a state. */
function locationFor(city, stateFull) {
  return `${city},${stateFull},${COUNTRY}`;
}

/**
 * Is this already what DataForSEO wants?
 *
 * ⚠ PASSED THROUGH UNTOUCHED WHEN IT IS. Every run made before today was
 * typed in this format, and the runs list offers them back to be repeated.
 * A normaliser that rewrote its own output — or refused a string the API
 * accepts because this gazetteer has not heard of the town — would break
 * the one input that was already correct.
 */
function alreadyExact(text) {
  const parts = String(text || '').split(',').map(p => p.trim());

  if (3 !== parts.length) return '';

  const [city, state, country] = parts;

  if (!city || !state) return '';
  if (COUNTRY.toLowerCase() !== country.toLowerCase()) return '';

  /* THE STATE SPELLED OUT, because that is what the API reads. "Houston,TX,
   * United States" looks right and is not. */
  const full = stateFrom(state);

  return full ? locationFor(city, full) : '';
}

/**
 * Turn whatever somebody typed into a DataForSEO location.
 *
 * Accepts "Houston, TX", "Houston TX", "houston, texas", "Houston" where
 * that is unambiguous, and the exact string itself.
 *
 * @returns {{ok: true, location: string, label: string}}
 *        | {{ok: false, why: string, choices: string[]}}
 */
function toLocationName(input) {
  const text = String(input || '').replace(/\s+/g, ' ').trim();

  if (!text) return { ok: false, why: 'Type a city.', choices: [] };

  const exact = alreadyExact(text);

  if (exact) {
    const [city, state] = exact.split(',');
    return { ok: true, location: exact, label: `${city}, ${CODE_OF[state.toLowerCase()] || state}` };
  }

  /* "City, ST" and "City ST" — a comma if there is one, otherwise the last
   * word, which is how a state code is usually typed. */
  let city = text;
  let state = '';

  if (text.includes(',')) {
    const parts = text.split(',').map(p => p.trim()).filter(Boolean);

    city = parts[0];
    state = parts[1] || '';

    /* "Houston, Texas, United States" with an unknown country, or anything
     * with more parts than this understands. The country is dropped rather
     * than refused: somebody pasting a full string that failed alreadyExact
     * meant the first two parts. */
    if (parts.length > 2 && !stateFrom(state)) state = parts[parts.length - 1];

  } else {
    const words = text.split(' ');
    const last = words[words.length - 1];

    if (words.length > 1 && stateFrom(last)) {
      state = last;
      city = words.slice(0, -1).join(' ');
    }
  }

  const matches = index().get(normalisePlaceName(city)) || [];

  if (!matches.length) {
    return {
      ok: false,
      why: `There is no US town called "${city}" in the gazetteer. Check the spelling.`,
      choices: [],
    };
  }

  if (state) {
    const full = stateFrom(state);

    if (!full) {
      return { ok: false, why: `"${state}" is not a US state.`, choices: [] };
    }

    const code = CODE_OF[full.toLowerCase()];
    const hit = matches.find(m => m.state === code);

    if (!hit) {
      return {
        ok: false,
        why: `There is no ${city} in ${full}.`,
        choices: matches.slice(0, 5).map(m => `${m.name}, ${m.state}`),
      };
    }

    return { ok: true, location: locationFor(hit.name, full), label: `${hit.name}, ${hit.state}` };
  }

  /* ⚠ NO STATE, AND MORE THAN ONE TOWN WEARS THE NAME. Not guessed — see
   * the header. The biggest is usually meant and "usually" is not good
   * enough for something that spends money on the answer. */
  if (matches.length > 1) {
    return {
      ok: false,
      why: `There is more than one ${city}. Which state?`,
      choices: matches.slice(0, 5).map(m => `${m.name}, ${m.state}`),
    };
  }

  const only = matches[0];
  const full = stateAbbreviations[only.state];

  if (!full) {
    /* A territory, or a state code this app's table does not carry. */
    return {
      ok: false,
      why: `${only.name} is in ${only.state}, which this tool does not cover.`,
      choices: [],
    };
  }

  return { ok: true, location: locationFor(only.name, full), label: `${only.name}, ${only.state}` };
}

/**
 * Towns whose name starts with what has been typed, biggest first.
 *
 * FOR THE BOX'S SUGGESTION LIST. `label` is what somebody reads and types;
 * `value` is what the API wants. The box submits the label and the server
 * runs it back through toLocationName(), so a suggestion that was ignored
 * and a suggestion that was picked take the same path.
 */
function suggestCities(query, limit = 8) {
  const wanted = normalisePlaceName(query);

  if (wanted.length < 2) return [];

  const out = [];

  for (const [key, places] of index()) {
    if (!key.startsWith(wanted)) continue;

    for (const place of places) {
      if (!stateAbbreviations[place.state]) continue;

      out.push({
        label: `${place.name}, ${place.state}`,
        value: locationFor(place.name, stateAbbreviations[place.state]),
        population: place.population,
      });
    }
  }

  /* BIGGEST FIRST ACROSS THE WHOLE LIST, not within each name — somebody
   * typing "hou" wants Houston TX before Houghton MI. */
  out.sort((a, b) => b.population - a.population);

  return out.slice(0, Math.max(1, Number(limit) || 8));
}

module.exports = { toLocationName, suggestCities, stateFrom, alreadyExact, COUNTRY };
