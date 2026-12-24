// test-section-guards.js
//
// A malformed section from the model must not end a build.
//
//   node test-section-guards.js
//
//
// THE TWO BUILDS THIS EXISTS FOR
//
// Both were one bad reply out of a dozen, both killed an entire site after
// the credits had been taken, and both landed four functions away from the
// thing that was actually wrong.
//
//   15 December   TypeError: Cannot read properties of undefined
//                 (reading 'replace')   at generateReview.js:34
//                 — a reply with no colon in it, parsed by split().
//
//   24 December   TypeError: Cannot read properties of undefined
//                 (reading 'map')       at injectPagesInterlinks.js:193
//                                       at buildLocationPages.js:318
//                 — a section with a heading and no paragraphs array.
//                 Six minutes in, 15 of 22 pages written.
//
//     A MODEL WILL SOMETIMES RETURN THE WRONG SHAPE. THAT IS NOT A BUG
//     ANYBODY CAN FIX. WHERE THE FAILURE LANDS IS.
//
// Caught at the generator, the caller retries and usually gets a clean reply
// on the second ask. Caught in the renderer, there is nothing to do but
// throw the whole site away.
//
//
// WHY THIS SUITE LOADS ALMOST NOTHING
//
// test-generators-parse.js records the lesson: test-wp-canonical.js had real
// coverage of a real bug and could only be run on the machine that ran
// deploy.sh, because it pulled in a chain of modules. Coverage that cannot
// run where the edit is made is coverage nobody has.
//
// So the shape rule lives in utils/sectionShape.js, which requires nothing,
// and the guard it backs up lives in injectPagesInterlinks.js, which needs
// four small local modules and no network.

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const { badSection } = require('./utils/sectionShape');
const { injectPagesInterlinks } = require('./utils/injectPagesInterlinks');

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(name) { console.log(`\n${name}\n`); }

const GLOBALS = {
  businessType: 'Plumbing',
  businessName: 'Acme Plumbing',
  location: 'Austin, TX',
};

/** Run the injector the way buildLocationPages does. */
const inject = sections => injectPagesInterlinks(
  GLOBALS, [], { slug: 'round-rock' }, [], sections, 'Austin, TX');

/* ===================================================================== */

section('THE SHAPE RULE');

test('⚠ A SECTION WITH NO paragraphs ARRAY IS NAMED', () => {
  /* THE 24 DECEMBER CRASH, as the model actually returned it. */
  const reply = {
    section1: { heading: 'About', paragraphs: ['a', 'b'] },
    section2: { heading: 'Nearby' },
  };

  assert.strictEqual(badSection(reply), 'section2 has no paragraphs array');
});

test('⚠ AND A PARAGRAPH THAT IS NOT TEXT IS NAMED, WITH ITS POSITION', () => {
  /* The sibling: a valid array with a hole in it, which threw on .replace
   * rather than .map. Checking only the array would have left half the
   * hole open. */
  assert.strictEqual(
    badSection({ section1: { heading: 'h', paragraphs: ['a', null, 'c'] } }),
    'section1 paragraph 2 is not text');

  assert.match(badSection({ s: { paragraphs: ['a', undefined] } }), /paragraph 2/);
  assert.match(badSection({ s: { paragraphs: [{ text: 'a' }] } }), /paragraph 1/);
});

test('AND THE MESSAGE IS A SENTENCE, BECAUSE IT GOES IN A LOG', () => {
  /* It reaches logs/pages-content-failed.json alongside the raw reply. A
   * boolean there is the difference between knowing what the model did and
   * guessing at it a week later. */
  const why = badSection({ section4: { heading: 'x' } });

  assert.ok(why.includes('section4'), `"${why}" does not name the section`);
  assert.ok(why.length > 10, `"${why}" is not a sentence`);
});

test('a good reply passes, and so does an empty one', () => {
  assert.strictEqual(badSection({ s1: { heading: 'h', paragraphs: [] } }), '');
  assert.strictEqual(badSection({ s1: { heading: 'h', paragraphs: ['a'] } }), '');

  /* EMPTY IS NOT THIS FUNCTION'S PROBLEM. The callers already refuse a
   * reply with no section1 — see their own check, which runs first. Failing
   * {} here would report "malformed" for a reply that is merely absent. */
  assert.strictEqual(badSection({}), '');
});

test('and a reply that is not an object at all is refused', () => {
  for (const junk of [null, undefined, 'text', 42]) {
    assert.strictEqual(badSection(junk), 'the reply is not an object',
      `${JSON.stringify(junk)} was accepted`);
  }

  assert.strictEqual(badSection({ s1: [] }), 's1 is not a section');
  assert.strictEqual(badSection({ s1: 'oops' }), 's1 is not a section');
});

section('⚠ AND THE RENDERER SURVIVES IT ANYWAY');

test('⚠ injectPagesInterlinks DOES NOT THROW ON THE 24 DECEMBER SHAPE', () => {
  /* ⚠ BOTH GUARDS, NOT ONE. The generator check above would have stopped
   * this reply before it ever got here — but a pure text transform should
   * not be able to end a build whatever it is handed, and the next
   * malformed shape will not be one anybody predicted.
   *
   * MUTATION CHECK: remove the Array.isArray guard in that file and this
   * throws the exact TypeError from the log. */
  const sections = {
    section1: { heading: 'About', paragraphs: ['one', 'two'] },
    section2: { heading: 'Nearby' },
  };

  const out = inject(sections);

  assert.ok(out, 'the injector returned nothing');
  assert.deepStrictEqual(out.section1.paragraphs, ['one', 'two']);
});

test('⚠ AND THE BAD SECTION IS LEFT AS IT CAME, NOT BLANKED', () => {
  /* Writing `paragraphs: []` back would throw away a heading the renderer
   * can still use. Skipping leaves the decision where it belongs. */
  const sections = { section2: { heading: 'Nearby' } };

  const out = inject(sections);

  assert.deepStrictEqual(out.section2, { heading: 'Nearby' },
    'the injector rewrote a section it could not process');
});

test('⚠ AND A NULL PARAGRAPH BECOMES EMPTY TEXT, NOT A CRASH', () => {
  /* stripMarkdownLinks() called .replace() straight on its argument. The
   * 15 December build died on exactly that, one function along. */
  const out = inject({ section1: { heading: 'h', paragraphs: ['ok', null, undefined] } });

  assert.deepStrictEqual(out.section1.paragraphs, ['ok', '', '']);
});

test('AND IT STILL DOES ITS ACTUAL JOB', () => {
  /* A guard that returns early on everything is a guard that passes this
   * file and renders empty pages. */
  const out = inject({
    section1: { heading: 'h', paragraphs: ['see [our page](http://x.com/y) today'] },
  });

  assert.strictEqual(out.section1.paragraphs[0], 'see our page today',
    'the markdown link was not stripped');
});

section('THE WIRING, SO THE RULE IS ACTUALLY REACHED');

test('⚠ BOTH GENERATORS CALL IT, AND NEITHER KEEPS ITS OWN COPY', () => {
  /* ⚠ THE FIRST VERSION OF THIS FIX PASTED THE FUNCTION INTO BOTH FILES.
   *
   * Two copies of a rule is what made the original bug possible: "check
   * that section1 has paragraphs" was written twice, and both copies were
   * half a rule. Pasting a second one in to fix it would have been the same
   * mistake with a longer comment. */
  for (const file of ['generatePagesContent.js', 'generateLocationPagesContent.js']) {
    const src = fs.readFileSync(path.join(__dirname, 'utils', file), 'utf8');

    assert.match(src, /require\('\.\/sectionShape'\)/,
      `${file} does not use the shared shape rule`);

    assert.match(src, /badSection\(parsed\)/,
      `${file} imports the rule and never calls it`);

    assert.ok(!/function badSection/.test(src),
      `${file} has grown its own copy of badSection`);
  }
});

test('AND THE FAILURE IS THROWN, SO THE RETRY RUNS', () => {
  /* Returning instead of throwing would skip the catch, and with it the one
   * retry — which is the entire reason for checking here rather than later.
   * Asserted on the source because reaching the real call needs an OpenAI
   * client; see this file's header on why that trade is deliberate. */
  for (const file of ['generatePagesContent.js', 'generateLocationPagesContent.js']) {
    const src = fs.readFileSync(path.join(__dirname, 'utils', file), 'utf8');

    assert.match(src, /if \(bad\) throw new Error/,
      `${file} does not throw on a malformed section, so nothing retries`);

    /* ⚠ THE WINDOW IS 1200, NOT 400. The first version used 400 and failed
     * on generatePagesContent, where a four-line comment sits between the
     * two — a test that reported "no longer retries" about a file that
     * plainly does. A source-reading assertion with a tight span is an
     * assertion about formatting wearing the clothes of one about
     * behaviour. */
    assert.match(src, /attempt < 2[\s\S]{0,1200}attempt \+ 1/,
      `${file} no longer retries, so throwing here loses the build instead of saving it`);
  }
});

/* ===================================================================== */

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
