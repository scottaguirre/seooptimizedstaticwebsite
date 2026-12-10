// test-theme-tokens.js
//
// The nine design stylesheets' palette tokens, checked against each other.
//
//   node test-theme-tokens.js
//
//
// ⚠ WHY THIS EXISTS — 9 December
//
// Several themes keep a colour twice: once as a hex, and once as bare RGB
// channels so a rule can use it at partial opacity.
//
//     --brand:      #5629ba;
//     --brand-rgb:  86, 41, 186;      /* the same colour, written again */
//     ...
//     --faq-rule:   rgba(var(--brand-rgb), .30);
//
// style5.css carries a comment warning about exactly the failure this
// arrangement invites:
//
//     *"all three had the channels written out by hand as literal numbers.
//     That is a repalette which silently leaves three hairlines behind in
//     the OLD brand colour."*
//
// Edwin then asked for --brand to go #5629ba -> #3c0da2. I changed the hex,
// did not change the channels, and left --faq-rule and --price-rule drawing
// in the old purple — the precise fault described in the comment, committed
// by the person who wrote the comment, one month later.
//
//     A WARNING IN A COMMENT IS NOT A GUARD. It has no reader at the moment
//     it matters, which is the moment somebody edits the line above it.
//
// Nothing could have caught it downstream. Two hairlines at 25% and 30%
// opacity in a slightly wrong purple is not something a screenshot review
// finds, and no page is broken — it is just quietly the wrong colour.
//
//
// WHAT THIS GUARDS, AND WHAT IT DELIBERATELY DOES NOT
//
// It guards one property: a colour written twice in one file must agree with
// itself. That is mechanical and has exactly one right answer.
//
// It does NOT check that any particular colour is correct, or readable, or
// consistent between designs. Those are aesthetic decisions, and CLAUDE.md
// is explicit that style2.css-style6.css are deliberate choices not to be
// second-guessed. This test has no opinion about which purple; it only
// insists that both copies of it say the same thing.

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(name) { console.log(`\n${name}\n`); }

const THEME_DIR = path.join(__dirname, 'src', 'css', 'themes');

/* COMMENTS STRIPPED FIRST. Every one of these files explains its palette at
 * length, and the old hex values are quoted in those explanations on
 * purpose — the history is the point. A scan that read the prose would fail
 * on a file that is correct. */
function declarations(file) {
  return fs.readFileSync(path.join(THEME_DIR, file), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, ' ');
}

function themeFiles() {
  return fs.readdirSync(THEME_DIR)
    .filter(f => f.endsWith('.css') && !f.startsWith('bootstrap'))
    .sort();
}

/** Every `--name: #rrggbb;` in a file, as { name: 'rrggbb' }. */
function hexTokens(css) {
  const out = {};
  for (const [, name, hex] of css.matchAll(/--([a-z0-9-]+)\s*:\s*#([0-9a-fA-F]{6})\s*;/g)) {
    out[name] = hex.toLowerCase();
  }
  return out;
}

/**
 * Every `--name-rgb: r, g, b;` in a file.
 *
 * LITERAL CHANNELS ONLY. `--scrim-rgb: var(--navy-deep-rgb);` is already
 * pointing at another token, which is the arrangement this test wants —
 * there is no second copy of anything to drift.
 */
function rgbTokens(css) {
  const out = {};
  for (const [, name, r, g, b] of
    css.matchAll(/--([a-z0-9-]+)-rgb\s*:\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*;/g)) {
    out[name] = [Number(r), Number(g), Number(b)];
  }
  return out;
}

function channelsOf(hex) {
  return [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16));
}

/* ===================================================================== */

section('⚠ A COLOUR WRITTEN TWICE AGREES WITH ITSELF');

test('EVERY --x-rgb MATCHES ITS --x, IN ALL NINE THEMES', () => {
  const drifted = [];

  for (const file of themeFiles()) {
    const css = declarations(file);
    const hexes = hexTokens(css);
    const rgbs = rgbTokens(css);

    for (const [name, got] of Object.entries(rgbs)) {
      const hex = hexes[name];

      /* A channel token whose hex partner does not exist is not drift, and
       * not necessarily wrong — it may be a colour that only ever appears at
       * partial opacity. It is reported separately below. */
      if (!hex) continue;

      const want = channelsOf(hex);

      if (want.join() !== got.join()) {
        drifted.push(
          `${file}: --${name}-rgb is ${got.join(', ')} `
          + `but --${name} is #${hex} (${want.join(', ')})`);
      }
    }
  }

  assert.deepStrictEqual(drifted, [],
    'a colour is written twice in one stylesheet and the copies disagree.\n\n'
    + drifted.join('\n')
    + '\n\nThe hex was changed and the channels were not, so every '
    + 'rgba(var(--x-rgb), …) rule is still drawing the old colour. Update the '
    + 'channels to match the hex.');
});

test('AND A CHANNEL TOKEN WITH NO HEX PARTNER IS NAMED, NOT ASSUMED', () => {
  /* NOT A FAILURE. `--foo-rgb` with no `--foo` is legitimate: a colour used
   * only at partial opacity needs no hex form. This exists so that such a
   * token is a deliberate choice somebody can see, rather than a typo in a
   * name that quietly exempts itself from the check above — which is how a
   * guard stops guarding. */
  const orphans = [];

  for (const file of themeFiles()) {
    const css = declarations(file);
    const hexes = hexTokens(css);

    for (const name of Object.keys(rgbTokens(css))) {
      if (!hexes[name]) orphans.push(`${file}: --${name}-rgb`);
    }
  }

  /* The list is printed, and the assertion is only that it has not GROWN
   * unexpectedly — a name that is merely unpaired must not be mistaken for
   * one that is checked. */
  if (orphans.length) console.log(`        unpaired, by design: ${orphans.join('; ')}`);

  assert.ok(orphans.length <= 4,
    `${orphans.length} channel tokens have no hex partner, which is more than `
    + `this file was written against — check whether one is a misspelling `
    + `that is silently skipping the agreement test:\n${orphans.join('\n')}`);
});

test('AND EVERY THEME WAS ACTUALLY READ', () => {
  /* THE TEST THAT CHECKS THE TEST. Both assertions above pass trivially over
   * an empty file list — a renamed folder or a changed extension would make
   * this suite green and blind, which is the failure mode of every sweep. */
  const files = themeFiles();

  assert.ok(files.length >= 9,
    `only ${files.length} theme stylesheets were found in src/css/themes `
    + `(expected at least 9) — the sweep above checked almost nothing`);

  /* AND THAT AT LEAST ONE PAIR EXISTS TO CHECK. If the channel-token pattern
   * is ever dropped from every theme, this suite has no subject left and
   * should say so rather than reporting success. */
  const pairs = files.reduce((n, file) => {
    const css = declarations(file);
    const hexes = hexTokens(css);
    return n + Object.keys(rgbTokens(css)).filter(name => hexes[name]).length;
  }, 0);

  assert.ok(pairs >= 4,
    `only ${pairs} hex/channel pairs were found across all themes — if the `
    + `pattern is gone this suite is obsolete, and if it is not, the regexes `
    + `above have stopped matching it`);

  console.log(`        ${files.length} themes, ${pairs} hex/channel pairs checked`);
});

/* ===================================================================== */

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
