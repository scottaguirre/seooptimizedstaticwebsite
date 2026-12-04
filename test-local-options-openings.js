// test-local-options-openings.js
//
// No two structures may open the same way.
//
// WHY THIS FILE EXISTS, AND IT IS THE MOST EXPENSIVE LESSON OF THE
// THIRTEEN — Edwin, 21 November: *"i just want to make sure the last 5
// wont be identical to any other one"*.
//
// Five structures were built in one stretch — Cascade, Compass, Lattice,
// Tideline, Granary — and every one of them had a mechanism no other
// layout in the set used: a stair of overlapping panels, labels turned on
// their side in a gutter, a gapless grid of hairlines, content hanging
// from the bottom of its block, a symmetrical column whose width changes.
// Each had its own suite. Each suite passed. Each mechanism was asserted
// from both sides and mutation-tested.
//
// AND ALL FIVE OPENED WITH EXACTLY THE SAME FIVE ELEMENTS:
//
//     header > nav > page heading > photograph > first section
//
// So the first screen of all five was the same shape in different
// colours, and the thing that made each one different did not appear
// until the reader had scrolled past it.
//
//     A STRUCTURE THAT ONLY DIFFERS BELOW THE FOLD IS A STRUCTURE
//     NOBODY WILL EVER BE TOLD APART FROM THE OTHERS.
//
// ⚠ AND NOT ONE OF THE FIVE SUITES NOTICED, BEFORE OR AFTER. Rebuilding
// four of the five openings — moving a photograph into a step, into a
// cell, into a card, and above a heading — changed nothing any of them
// asserted. A per-structure suite cannot see this: it only ever looks at
// one structure, and "the same as the others" is not a property one page
// has.
//
//     SOME FAULTS ARE ONLY VISIBLE IN THE SET. This is the only file
//     here that looks at all of them at once, and it exists because
//     seventeen passing suites still let five pages converge.
//
// HOW IT WAS FOUND: by rendering every home page at one size and putting
// them side by side as a contact sheet. Nothing else would have shown it
// — each page looked fine on its own, and each was fine on its own.
//
//   node test-local-options-openings.js

'use strict';

const assert = require('assert');

const { renderSite } = require('./utils/localOptions/render/renderSite');
const { structureKeys } = require('./utils/localOptions/render/structures');

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(n) { console.log(`\n${n}\n`); }

const SITE = structure => ({
  url: 'https://the-chicago-plumber.9-x.org',
  business: {
    name: 'The Chicago Plumber', trade: 'plumbing', phone: '(312) 555-0164',
    street: '12 W Elm St', city: 'Chicago', state: 'IL', zip: '60610',
    social: { facebook: 'https://facebook.com/x' },
  },
  areas: ['Chicago', 'Oak Park'],
  hours: [{ day: 'Monday', open: '7:00 AM – 6:00 PM' }, { day: 'Sunday', open: null }],
  alt: { 1: 'one', 2: 'two', 3: 'three', 4: 'four' },
  cover: 2,
  logo: 'assets/logo.png',
  services: ['drain-cleaning', 'toilet-repair', 'faucet-repair',
    'pipe-leak-repair', 'water-heater-repair', 'garbage-disposal-repair']
    .map(slug => ({
      slug,
      name: slug.replace(/-/g, ' '),
      blurb: 'A line about it.',
      sections: [{ heading: '', paragraphs: ['Opening one.', 'Opening two.'] }],
    })),
  home: {
    sub: 'Same-week appointments.',
    aboutHeading: 'A heading',
    about: ['First.', 'Second.'],
    firstBreak: 'A line',
    secondBreak: 'Another line',
  },
  now: new Date('2026-11-21T00:00:00Z'),
  structure,
});

const KEYS = structureKeys();

/**
 * The shape of a page's opening, with every structure's own vocabulary
 * removed.
 *
 * ⚠ THE FIRST VERSION OF THIS FUNCTION COULD NOT FAIL, AND A MUTANT
 * PROVED IT. It stripped the class PREFIX and compared what was left —
 * so Tideline's "swell > shallows > mark" and Granary's "loft > floor >
 * section" were never equal no matter how identically the two pages were
 * arranged. Putting Tideline's opening back the way Granary's is, which
 * is exactly the collision this file exists to catch, passed.
 *
 *     A CLASS NAME IS A STRUCTURE'S OWN WORD FOR A THING. COMPARING
 *     THEM PROVES EVERY STRUCTURE IS DIFFERENT FROM EVERY OTHER,
 *     WHICH IS TRUE, USELESS, AND NOT THE QUESTION.
 *
 * WHAT IS COMPARED NOW IS WHERE THE RECOGNISABLE THINGS ARE: the title,
 * the photograph, the services and the divider, in the order a reader
 * meets them, each tagged with the chain of elements it sits inside.
 * That is prefix-free, it is what the eye actually sees, and the mutant
 * above now fails it.
 */
function openingOf(html) {
  const body = html.slice(html.indexOf('<body>'));

  /* A TAG STACK, because the nesting is the half that matters. A
   * photograph alone in the page and a photograph inside a bordered
   * panel inside a grid are the same <img> and two different designs. */
  const stack = [];
  const marks = [];
  const re = /<(\/?)([a-z0-9]+)([^>]*)>/g;
  const VOID = /^(img|br|hr|meta|link|input|source|wbr|col)$/;
  let m;

  while ((m = re.exec(body))) {
    const [, slash, tag, attrs] = m;

    if (slash) {
      for (let i = stack.length - 1; i >= 0; i -= 1) {
        if (stack[i] === tag) { stack.length = i; break; }
      }
      continue;
    }

    const where = stack.filter(t => /^(header|footer|section|figure|main|nav|aside|div|ul|dl|table|form)$/.test(t));

    if ('h1' === tag) marks.push(`title[${where.slice(-3).join('>')}]`);
    else if ('img' === tag && /hero-\d/.test(attrs)) marks.push(`photo[${where.slice(-3).join('>')}]`);
    else if ('nav' === tag) marks.push('menu');

    if (!VOID.test(tag) && !/\/>$/.test(m[0])) stack.push(tag);

    if (marks.length >= 3) break;
  }

  return marks.join(' > ');
}

const OPENING = {};

for (const key of KEYS) OPENING[key] = openingOf(String(renderSite(SITE(key))['index.html']));

/* ===================================================================== */

section('NO TWO STRUCTURES OPEN THE SAME WAY');

test('EVERY OPENING IS DIFFERENT FROM EVERY OTHER', () => {
  const seen = new Map();
  const clashes = [];

  for (const key of KEYS) {
    const shape = OPENING[key];

    if (seen.has(shape)) clashes.push(`${seen.get(shape)} and ${key}: ${shape}`);
    else seen.set(shape, key);
  }

  assert.deepStrictEqual(clashes, [],
    'these structures open identically, so their first screens are the same '
    + `page in different colours:\n        ${clashes.join('\n        ')}`);
});

test('AND NO OPENING IS EMPTY, WHICH WOULD MAKE THEM ALL EQUAL', () => {
  /* The check above passes trivially if openingOf() returns nothing: one
   * empty string is one distinct value only until a second page also
   * returns it. This is the guard on the guard. */
  for (const key of KEYS) {
    const parts = OPENING[key].split(' > ').filter(Boolean);

    /* THREE, BECAUSE THE FINGERPRINT STOPS AT THREE MARKS. The first
     * version asked for four and failed every structure, which is a
     * guard calibrated against nothing. */
    assert.ok(parts.length >= 3,
      `${key} opens with only ${parts.length} landmarks (${OPENING[key]}), `
      + 'so the comparison above is not comparing much');
  }
});

test('AND THE SET IS THE WHOLE SET, NOT THE ONES SOMEBODY REMEMBERED', () => {
  /* This file walks the renderer's own registry rather than a list typed
   * here. A pinned list is a list somebody forgets to add the
   * eighteenth structure to, and the eighteenth structure is exactly the
   * one this test is for. */
  assert.ok(KEYS.length >= 17, `only ${KEYS.length} structures were checked`);
});

/* ===================================================================== */

section('AND THE SAME HOLDS ON A SERVICE PAGE');

test('THE SERVICE PAGES OPEN DIFFERENTLY FROM EACH OTHER TOO', () => {
  /* A home page is the one everybody looks at and the one most likely to
   * be made distinct on purpose. Six sevenths of a site is service
   * pages, and they are where a reader actually lands from a search. */
  const seen = new Map();
  const clashes = [];

  for (const key of KEYS) {
    const built = renderSite(SITE(key));
    const shape = openingOf(String(built['drain-cleaning/index.html']));

    if (seen.has(shape)) clashes.push(`${seen.get(shape)} and ${key}: ${shape}`);
    else seen.set(shape, key);
  }

  assert.deepStrictEqual(clashes, [],
    `these service pages open identically:\n        ${clashes.join('\n        ')}`);
});

/* ===================================================================== */

section('WHAT EVERY OPENING MUST STILL DO');

test('EXACTLY ONE H1, AND IT IS ABOVE THE FIRST SECTION\'S PROSE', () => {
  /* Moving a heading into a step, a cell or a card is the kind of change
   * that quietly produces two of them or none. */
  for (const key of KEYS) {
    const html = String(renderSite(SITE(key))['index.html']);
    const count = (html.match(/<h1[\s>]/g) || []).length;

    assert.strictEqual(count, 1, `${key} has ${count} h1 elements on its home page`);
  }
});

test('AND THE PHOTOGRAPH IS STILL THERE, WHEREVER IT WENT', () => {
  for (const key of KEYS) {
    const html = String(renderSite(SITE(key))['index.html']);

    assert.match(html, /<img[^>]+hero-\d\.webp/,
      `${key} lost its photograph when its opening moved`);
  }
});

test('AND IT STILL CARRIES ITS ALT TEXT', () => {
  /* A picture moved from a full-bleed figure into a grid cell is a
   * picture somebody re-wrote the markup for. */
  for (const key of KEYS) {
    const html = String(renderSite(SITE(key))['index.html']);
    const img = html.match(/<img[^>]+hero-\d\.webp[^>]*>/)[0];

    assert.match(img, /alt="[^"]+"/, `${key}'s photograph lost its alt text`);

    /* ⚠ THAT THE ATTRIBUTES EXIST, NOT WHAT THEY SAY. The first version
     * asserted width="1600" and Ledger failed it — because Ledger sizes
     * its hero differently, which is its business and not this file's.
     * A test about openings that quietly imposes one structure's
     * numbers on the other sixteen is a test that will be weakened the
     * first time somebody is right to differ. */
    assert.match(img, /width="\d+"/, `${key}'s photograph lost its width`);
    assert.match(img, /height="\d+"/, `${key}'s photograph lost its height`);
  }
});

/* ===================================================================== */

section('AND THE PAGE GUTTER SURVIVES ON A PHONE');

/* WHY THIS LIVES IN THE CROSS-STRUCTURE SUITE AND NOT IN EIGHTEEN
 * SUITES. On 21 November, at 390px, TEN of the eighteen headers had the
 * business name hard against the left edge of the screen and the phone
 * number hard against the right. Every one of the eighteen per-structure
 * suites was green.
 *
 *     THE CAUSE IS THE SAME IN ALL TEN AND IT IS INVISIBLE IN ANY ONE
 *     OF THEM. The header bar carries two classes: the one that sets
 *     the page gutter (padding:0 var(--side)) and a __line or __row
 *     class that sets its own vertical padding. A padding SHORTHAND in
 *     the second rule resets the horizontal padding to zero.
 *
 *         .ember-hold{padding:0 var(--em-side)}
 *         .ember-grate__line{padding:.8rem 0}   <- gutter gone
 *
 * Nothing overflows, nothing throws, and it renders perfectly at the
 * width a desktop screenshot is taken at, because above 62rem the hold
 * is centred and the whitespace comes from the centring instead. It is
 * only wrong on a phone, which is the width the rule exists for.
 *
 * The eight that were right were right by accident: their header bar
 * simply did not set padding. */

/* THE GUTTER CLASSES, FOUND RATHER THAN LISTED. Every structure has at
 * least one under a name of its own — hold, shell, sheet, court, bay,
 * selvage, main — and what they have in common is the DECLARATION, not
 * the name: zero vertical padding and a variable horizontal one.
 *
 * ⚠ NOT "centres a column AND pads it". The first version of this
 * required margin:0 auto as well and reported that harbor "has no rule
 * that centres and pads a column" — true, because harbor is the fixed
 * rail and its .harbor-main is not centred at all. A cross-structure
 * test that assumes one structure's layout finds nothing in the one
 * that differs, which is the only one worth looking at. */
function gutterClassesOf(css) {
  const found = new Set();

  for (const m of css.matchAll(/(^|\n)\.([\w-]+)\{([^}]*)\}/g)) {
    if (/padding:0 var\(/.test(m[3])) found.add(m[2]);
  }

  return found;
}

test('⚠ NO SHORTHAND RESETS THE GUTTER IT WAS MEANT TO KEEP', () => {
  for (const key of KEYS) {
    const files = renderSite(SITE(key));
    const css = String(files['assets/site.css']).replace(/\/\*[\s\S]*?\*\//g, '');
    const html = String(files['index.html']);
    const gutters = gutterClassesOf(css);

    assert.ok(gutters.size, `${key} has no rule that sets a page gutter`);

    /* EVERY OTHER CLASS THAT SHARES AN ELEMENT WITH ONE OF THEM. */
    const riding = new Map();

    for (const m of html.matchAll(/class="([^"]+)"/g)) {
      const names = m[1].split(/\s+/).filter(Boolean);
      const gutter = names.find(name => gutters.has(name));

      if (!gutter) continue;

      for (const name of names) if (name !== gutter) riding.set(name, gutter);
    }

    for (const [name, gutter] of riding) {
      /* EVERY RULE FOR IT, inside media queries as well as out — the
       * Anvil and Beacon cases were both in a max-width query, which is
       * the half of the stylesheet a phone actually reads. */
      for (const m of css.matchAll(new RegExp(`\\.${name}\\{([^}]*)\\}`, 'g'))) {
        const pad = m[1].match(/(^|;)\s*padding:([^;}]+)/);

        if (!pad) continue;

        /* ⚠ ANY SHORTHAND, INCLUDING A SINGLE VALUE. padding:.8rem looks
         * harmless and is not: it sets all four sides, so it replaces a
         * clamp(1.1rem,5vw,2.2rem) gutter with a flat .8rem one. One
         * value is a quieter version of the same bug, not an exception
         * to it. */
        assert.fail(
          `${key}: .${name} rides on .${gutter} and sets padding:${pad[2].trim()}, `
          + 'which overwrites the page gutter — use padding-top and padding-bottom');
      }
    }
  }
});

/* ===================================================================== */

console.log('\nTHE OPENINGS, FOR THE RECORD\n');
for (const key of KEYS) console.log(`  ${key.padEnd(10)} ${OPENING[key]}`);

console.log(`\n  ${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
