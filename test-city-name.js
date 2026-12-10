// test-city-name.js
//
// "Houston, TX" -> "Houston,Texas,United States".
//
//   node test-city-name.js
//
//
// WHAT THIS GUARDS
//
// Edwin, 10 December: *"Could you also fix the long wording I need to type
// such as Houston,Texas,United States?"*
//
// That string is DataForSEO's, and it is exact: the state and the country
// written out in full, commas with no spaces. Nothing about it is
// guessable, and it was retyped for every search.
//
//     ⚠ AND GETTING IT WRONG DOES NOT FAIL. A location DataForSEO does not
//     recognise comes back as a search that found nothing — which reads
//     exactly like a town with no leads in it, after the search has been
//     paid for.
//
// So the two halves worth testing are: every shape a person might type
// arrives at the same string, and a city that cannot be resolved is refused
// BEFORE the money is spent rather than returned as an empty list.
//
// AND THE SHAPE THAT ALREADY WORKED STILL WORKS. Every run made before
// today was typed the long way, and the runs list offers them back to be
// repeated.

'use strict';

const assert = require('assert');

const { toLocationName, suggestCities, stateFrom, alreadyExact }
  = require('./utils/leadScout/cityName');

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(t) { console.log(`\n${t}\n`); }

const HOUSTON = 'Houston,Texas,United States';

/* ===================================================================== */

section('EVERY SHAPE A PERSON TYPES ARRIVES AT ONE STRING');

test('"Houston, TX" and its neighbours', () => {
  for (const typed of [
    'Houston, TX',
    'Houston,TX',
    'houston tx',
    'HOUSTON, tx',
    '  Houston ,  TX  ',
    'Houston, Texas',
    'houston, texas',
  ]) {
    const out = toLocationName(typed);

    assert.ok(out.ok, `${typed} was refused: ${out.why}`);
    assert.strictEqual(out.location, HOUSTON, `${typed} resolved wrong`);
  }
});

test('⚠ AND THE LONG FORM STILL WORKS, UNCHANGED', () => {
  /* EVERY RUN MADE BEFORE TODAY WAS TYPED THIS WAY, and the runs list
   * offers them back to be repeated. A normaliser that could not read its
   * own output would break the one input that was already correct. */
  const out = toLocationName(HOUSTON);

  assert.ok(out.ok, out.why);
  assert.strictEqual(out.location, HOUSTON);

  /* AND WITH THE CODE WHERE THE FULL NAME BELONGS — which LOOKS right and
   * is not what the API reads. */
  assert.strictEqual(toLocationName('Houston,TX,United States').location, HOUSTON);
});

test('⚠ AND THE LONG FORM IS THE WAY PAST THIS GAZETTEER', () => {
  /* THE REASON alreadyExact() EXISTS, and the only thing that depends on
   * it — mutation testing found that every other long-form case resolves
   * identically through the ordinary comma parsing, so without this the
   * shortcut could be deleted and nothing would notice.
   *
   * GeoNames and DataForSEO are two different lists. A town DataForSEO
   * accepts and cities1000 has never heard of would otherwise be refused
   * here — this tool telling somebody their real town does not exist.
   *
   *     SO THE EXACT STRING IS ALWAYS HONOURED, WHATEVER THIS FILE
   *     THINKS IT KNOWS. The gazetteer is for convenience; it is not an
   *     authority over the API.
   */
  const made_up = 'Nowhereville,Texas,United States';

  const out = toLocationName(made_up);

  assert.ok(out.ok, 'the long form was refused by the gazetteer');
  assert.strictEqual(out.location, made_up);

  /* AND THE SAME TOWN WITHOUT THE LONG FORM IS STILL REFUSED, because
   * then there is nothing to go on but the gazetteer. */
  assert.strictEqual(toLocationName('Nowhereville, TX').ok, false);
});

test('a name the gazetteer spells differently', () => {
  /* "Ft. Worth" is how people write it; "Fort Worth" is what GeoNames
   * holds. normalisePlaceName() in nearbyPlaces.js already knew this, which
   * is why that function is borrowed rather than reinvented. */
  assert.strictEqual(toLocationName('Ft. Worth, TX').location,
    'Fort Worth,Texas,United States');
  /* ⚠ AND THE NAME THAT COMES BACK IS THE GAZETTEER'S, NOT THE ONE
   * TYPED. GeoNames holds "St. Louis", so "Saint Louis, MO" and
   * "St. Louis, MO" both resolve to "St. Louis" — one spelling for the
   * same place, whichever way in.
   *
   * ⚠ WHICH IS A BET ON DataForSEO SPELLING IT THE SAME WAY, and that is
   * not something this suite can check without calling them. It is the
   * best available answer rather than a verified one: the long form is
   * still accepted untouched, so a town whose two gazetteers disagree can
   * always be typed exactly. */
  assert.strictEqual(toLocationName('St. Louis, MO').location,
    'St. Louis,Missouri,United States');
  assert.strictEqual(toLocationName('Saint Louis, MO').location,
    'St. Louis,Missouri,United States');
});

test('and a town whose name is only in one state needs no state', () => {
  const out = toLocationName('Tuscaloosa');

  assert.ok(out.ok, out.why);
  assert.match(out.location, /^Tuscaloosa,Alabama,United States$/);
});

/* ===================================================================== */

section('⚠ WHAT IT REFUSES RATHER THAN GUESSES');

test('a bare city that several states have', () => {
  /* THE COST OF GUESSING IS NOT A TYPO. It is a paid DataForSEO search
   * against the wrong town, returning real businesses that are of no use
   * — and nothing about the result would say so. */
  const out = toLocationName('Houston');

  assert.strictEqual(out.ok, false, 'a state was guessed');
  assert.match(out.why, /more than one/i);

  /* AND THE CHOICES ARE OFFERED, BIGGEST FIRST, so the answer is one
   * click away rather than a refusal with nothing after it. */
  assert.ok(out.choices.length > 1);
  assert.strictEqual(out.choices[0], 'Houston, TX',
    'the biggest Houston is not offered first');
});

test('Springfield, which is the hard case', () => {
  const out = toLocationName('Springfield');

  assert.strictEqual(out.ok, false);
  assert.ok(out.choices.length > 2, 'only one Springfield was found');
});

test('a town that does not exist', () => {
  const out = toLocationName('Nowhereville, TX');

  assert.strictEqual(out.ok, false);
  assert.match(out.why, /no US town/i);
});

test('a state that does not exist', () => {
  const out = toLocationName('Austin, ZZ');

  assert.strictEqual(out.ok, false);
  assert.match(out.why, /not a US state/i);
});

test('a real town in the wrong state', () => {
  const out = toLocationName('Austin, Maine');

  assert.strictEqual(out.ok, false);
  assert.match(out.why, /no Austin in Maine/i);

  /* AND IT SAYS WHERE THE TOWN ACTUALLY IS. */
  assert.ok(out.choices.some(c => c.endsWith(', TX')),
    'the real Austin was not offered');
});

test('nothing at all', () => {
  for (const empty of ['', '   ', null, undefined]) {
    assert.strictEqual(toLocationName(empty).ok, false);
  }
});

/* ===================================================================== */

section('THE PIECES');

test('a state code or a state name, and nothing else', () => {
  assert.strictEqual(stateFrom('TX'), 'Texas');
  assert.strictEqual(stateFrom('tx'), 'Texas');
  assert.strictEqual(stateFrom('Texas'), 'Texas');
  assert.strictEqual(stateFrom('texas'), 'Texas');
  assert.strictEqual(stateFrom('ZZ'), '');
  assert.strictEqual(stateFrom(''), '');

  /* ⚠ DC IS NOT IN THIS APP'S TABLE, which is a fact worth pinning rather
   * than discovering. getFullStateName.js holds the fifty states; the note
   * on the US set in helpers.js records where the two lists part company. */
  assert.strictEqual(stateFrom('DC'), '');
});

test('alreadyExact only accepts the real shape', () => {
  assert.strictEqual(alreadyExact(HOUSTON), HOUSTON);
  assert.strictEqual(alreadyExact('Houston, TX'), '');
  assert.strictEqual(alreadyExact('Houston,Texas,Canada'), '');
  assert.strictEqual(alreadyExact('Houston,Texas'), '');
});

/* ===================================================================== */

section('THE SUGGESTIONS BEHIND THE BOX');

test('⚠ BIGGEST FIRST ACROSS THE WHOLE LIST', () => {
  /* Somebody typing "hou" wants Houston TX, not Houghton MI. Sorted
   * across every matching name rather than within each one, which is the
   * difference between a useful list and an alphabetical one. */
  const out = suggestCities('hou', 5);

  assert.ok(out.length, 'nothing was suggested');
  assert.strictEqual(out[0].label, 'Houston, TX');

  const pops = out.map(c => c.population);
  assert.deepStrictEqual(pops, [...pops].sort((a, b) => b - a));
});

test('and the label is what a person types, the value what the API reads', () => {
  const [first] = suggestCities('san antonio', 1);

  assert.strictEqual(first.label, 'San Antonio, TX');
  assert.strictEqual(first.value, 'San Antonio,Texas,United States');

  /* ⚠ AND THE LABEL ROUND-TRIPS. The box submits the LABEL — a datalist
   * option puts its value in the field and the field is what posts — so a
   * suggestion that cannot be read back by toLocationName() is a
   * suggestion that fails when it is chosen. */
  const back = toLocationName(first.label);

  assert.ok(back.ok, `the suggestion did not round-trip: ${back.why}`);
  assert.strictEqual(back.location, first.value);
});

test('every suggestion round-trips, not just the first', () => {
  for (const q of ['dal', 'phoe', 'new y', 'chic', 'seatt']) {
    for (const c of suggestCities(q, 5)) {
      const back = toLocationName(c.label);

      assert.ok(back.ok, `${c.label} does not round-trip: ${back.why}`);
      assert.strictEqual(back.location, c.value, `${c.label} resolved elsewhere`);
    }
  }
});

test('a short query suggests nothing, rather than everything', () => {
  assert.deepStrictEqual(suggestCities('h'), []);
  assert.deepStrictEqual(suggestCities(''), []);
});

test('and the list is capped', () => {
  assert.ok(suggestCities('a', 8).length <= 8);
  assert.ok(suggestCities('sa', 3).length <= 3);
});

/* ===================================================================== */

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
