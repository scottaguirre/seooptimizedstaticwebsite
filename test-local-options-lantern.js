// test-local-options-lantern.js
//
// The ninth structure, and the first where the photograph is the page.
//
// WHAT THIS SUITE IS GUARDING. All nine are served as assets/site.css to
// different sites built by the same code. The failure it exists for is not a
// crash — it is a page that renders perfectly with a stylesheet written for
// one of the other eight, where every selector misses, nothing throws, and
// the site goes out as unstyled text.
//
//     A STYLESHEET AND ITS MARKUP ARE ONE CHOICE, NOT TWO.
//
// AND WHAT IS NEW WITH THE NINTH, IN THREE PARTS:
//
//   the order   The picture is the first thing in <main> and the H1 lives
//               inside the first PANEL, on it. Eight structures open with a
//               masthead band and put the photograph underneath. There is
//               no masthead function in this structure at all, and the
//               page order is the first thing a reader meets.
//   the climb   Every panel rises into whatever is above it. Nothing else
//               in the set overlaps anything.
//   the tags    picture, article, address and time — four elements no
//               other structure uses. Edwin, 20 November: *"use different
//               css classes and vary the tags so when google sees the html
//               it wont look like they all are a copy of each other."*
//
// THREE FAULTS THIS FILE WAS WRITTEN AFTER, ALL THREE FOUND BY LOOKING AT
// THE RENDERED PAGE AND NONE OF THEM A CRASH:
//
//   the climb   `.lantern-pane:first-of-type{margin-top:0}`, written for
//               the no-photograph case, is 0,1,1 against `.lantern-first`
//               at 0,1,0. The reset won every time and NOTHING ON THE PAGE
//               OVERLAPPED ANYTHING — the entire structure, silently
//               absent, rendering as an ordinary stack.
//   the measure The pane centred its children with `> *`, and
//               `.lantern-pane h2` is 0,1,1 against that 0,1,0. Its
//               shorthand `margin:0 0 .9rem` set margin-left and
//               margin-right to zero, so every heading sat hard against
//               the padding while the paragraphs beside it were centred.
//   the divider Only the panes climbed, so the pane after a divider rose
//               under it and its top edge stuck out above — a strip of
//               colour nobody put there.
//
//     TWO OF THE THREE WERE A SPECIFICITY FIGHT THE FEATURE LOST.
//     A RULE WRITTEN FOR AN EDGE CASE OUTRANKING THE RULE THAT IS THE
//     POINT IS NOT VISIBLE FROM EITHER RULE ON ITS OWN.
//
//   node test-local-options-lantern.js

'use strict';

const assert = require('assert');

const { renderSite } = require('./utils/localOptions/render/renderSite');
const { structureFor, structureKeys } = require('./utils/localOptions/render/structures');
const { STRUCTURES } = require('./utils/localOptions/render/theme');
const { DESIGNS, designsFor, CF_MODE } = require('./utils/localOptions/designs');

const ledgerPrompt = require('./utils/localOptions/prompt');
const beaconPrompt = require('./utils/localOptions/prompt-beacon');
const anvilPrompt = require('./utils/localOptions/prompt-anvil');
const quarryPrompt = require('./utils/localOptions/prompt-quarry');
const harborPrompt = require('./utils/localOptions/prompt-harbor');
const atlasPrompt = require('./utils/localOptions/prompt-atlas');
const orchardPrompt = require('./utils/localOptions/prompt-orchard');
const forgePrompt = require('./utils/localOptions/prompt-forge');
const lanternPrompt = require('./utils/localOptions/prompt-lantern');

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(n) { console.log(`\n${n}\n`); }

const SLUGS = [
  'drain-cleaning', 'toilet-repair', 'faucet-repair',
  'pipe-leak-repair', 'water-heater-repair', 'garbage-disposal-repair',
];

const SITE = (over = {}) => ({
  url: 'https://the-chicago-plumber.9-x.org',
  business: {
    name: 'The Chicago Plumber', trade: 'plumbing', phone: '(312) 555-0164',
    street: '12 W Elm St', city: 'Chicago', state: 'IL', zip: '60610',
    social: { facebook: 'https://facebook.com/x' },
  },
  areas: ['Chicago', 'Oak Park'],
  hours: [
    { day: 'Monday', open: '7:00 AM – 6:00 PM' },
    { day: 'Tuesday', open: '7:00 AM – 6:00 PM' },
    { day: 'Wednesday', open: '7:00 AM – 6:00 PM' },
    { day: 'Thursday', open: '7:00 AM – 6:00 PM' },
    { day: 'Friday', open: '7:00 AM – 5:00 PM' },
    { day: 'Saturday', open: '9:00 AM – 2:00 PM' },
    { day: 'Sunday', open: null },
  ],
  alt: { 1: 'one', 2: 'two', 3: 'three', 4: 'four' },
  cover: 2,
  logo: 'assets/logo.png',
  verification: ['dK3xP9mQ2vR7nL4tY8wZ'],
  services: SLUGS.map(slug => ({
    slug,
    name: slug.replace(/-/g, ' '),
    blurb: 'A line about it.',
    h1: 'A heading',
    title: 'A title',
    meta: 'A description.',
    /* THE FIRST PARAGRAPH NAMES THE BUSINESS, DELIBERATELY. linkHome()
     * marks up the first mention and writes nothing of its own. */
    sections: [
      { heading: '', paragraphs: ['Opening one at The Chicago Plumber.', 'Opening two.'] },
      { heading: 'A heading', paragraphs: ['A paragraph.'] },
      { heading: 'Another heading', paragraphs: ['More.'] },
    ],
  })),
  home: {
    h1: 'ignored', sub: 'Same-week appointments.',
    title: 'The Chicago Plumber', meta: 'A description.',
    aboutHeading: 'The cupboard under the stairs in Chicago',
    about: ['First.', 'Second.'],
    firstBreak: 'The crawlspace under a back extension',
    secondBreak: 'The stopcock behind a kitchen kickboard',
  },
  now: new Date('2026-11-20T00:00:00Z'),
  ...over,
});

const lantern = renderSite(SITE({ structure: 'lantern' }));
const forge = renderSite(SITE({ structure: 'forge' }));
const orchard = renderSite(SITE({ structure: 'orchard' }));
const atlas = renderSite(SITE({ structure: 'atlas' }));
const harbor = renderSite(SITE({ structure: 'harbor' }));
const quarry = renderSite(SITE({ structure: 'quarry' }));
const anvil = renderSite(SITE({ structure: 'anvil' }));
const beacon = renderSite(SITE({ structure: 'beacon' }));
const ledger = renderSite(SITE({ structure: 'ledger' }));

const BUILT = { ledger, beacon, anvil, quarry, harbor, atlas, orchard, forge, lantern };

const allOf = files => Object.entries(files)
  .filter(([path]) => path.endsWith('.html') || path.endsWith('.css'))
  .map(([, body]) => String(body)).join('\n');

/* ⚠ THE STYLESHEET WITHOUT ITS COMMENTS, AND THAT IS NOT TIDINESS.
 *
 * The rules this suite forbids are QUOTED IN THE COMMENTS THAT EXPLAIN WHY
 * THEY WERE REMOVED — `.lantern-pane:first-of-type` and `.lantern-pane > *`
 * both appear in theme.js as prose. Two tests below went red against a
 * stylesheet that was already correct, matching the account of the bug
 * rather than the bug.
 *
 *     A TEST THAT SEARCHES SOURCE IS SEARCHING THE COMMENTS TOO.
 *     test-app-header.js learned this on 17 November, when /wizard/
 *     matched a CSS comment shipped on every page.
 *
 * `CSS_RAW` is kept for the tests that want the whole file. */
const CSS_RAW = String(lantern['assets/site.css']);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');
const HOME = String(lantern['index.html']);
const SERVICE = String(lantern['drain-cleaning/index.html']);
const CONTACT = String(lantern['contact/index.html']);
const LEGAL = String(lantern['privacy-policy/index.html']);
const NOTFOUND = String(lantern['404.html']);

/** The rule block for one selector, so a test can read what it sets. */
const ruleFor = (selector) => {
  const at = CSS.indexOf(`${selector}{`);

  return -1 === at ? '' : CSS.slice(at, CSS.indexOf('}', at) + 1);
};

/* ===================================================================== */

section('IT IS A STRUCTURE AT ALL');

test('IT IS REGISTERED IN BOTH HALVES AND OFFERED IN THE THIRD', () => {
  /* ⚠ THREE SEPARATE FILES AND A STRUCTURE CAN BE IN ONE. theme.js holds
   * the stylesheet, structures.js joins it to the page builders and the
   * prompt, designs.js decides whether anybody may pick it. Quarry was in
   * theme.js and out of structures.js for an hour, which renders a site
   * with Ledger's markup and Quarry's CSS. */
  assert.ok(STRUCTURES.lantern, 'lantern is not in theme.js');
  assert.ok(structureKeys().includes('lantern'), 'lantern is not in structures.js');

  const parts = structureFor('lantern');

  assert.strictEqual(typeof parts.pages.homePage, 'function');
  assert.strictEqual(typeof parts.prompt.servicePagePrompt, 'function');

  const row = DESIGNS.find(d => 'lantern' === d.structure);

  assert.ok(row, 'no design names lantern');
  assert.strictEqual(row.id, '9');
  assert.deepStrictEqual(row.modes, [CF_MODE]);
  assert.ok(designsFor(CF_MODE).some(d => 'lantern' === d.structure));
});

test('AND IT BUILDS THE SAME PAGES AS THE OTHER EIGHT', () => {
  /* ASSERTED AGAINST LEDGER, NOT AGAINST A NUMBER I TYPED. */
  const pages = Object.keys(lantern).filter(p => p.endsWith('.html')).sort();
  const theirs = Object.keys(ledger).filter(p => p.endsWith('.html')).sort();

  assert.deepStrictEqual(pages, theirs);
});

/* ===================================================================== */

section('THE PAGE ORDER, WHICH IS THE FIRST THING A READER MEETS');

test('THE PHOTOGRAPH IS THE FIRST THING IN MAIN, NOT A MASTHEAD', () => {
  /* ⚠ EIGHT STRUCTURES OPEN WITH A BAND CARRYING THE H1 AND PUT THE
   * PICTURE UNDERNEATH. This one opens with the picture and the H1 arrives
   * inside the first panel, on it. That is the layout, not a detail of it. */
  const main = HOME.slice(HOME.indexOf('<main'));

  const picture = main.indexOf('<picture');
  const h1 = main.indexOf('<h1>');

  assert.notStrictEqual(picture, -1, 'the home page has no photograph at the top');
  assert.ok(picture < h1, 'the H1 comes before the photograph, which is a masthead');
});

test('AND THE H1 IS INSIDE A PANEL, NOT IN A BAND OF ITS OWN', () => {
  const main = HOME.slice(HOME.indexOf('<main'));
  const panel = main.indexOf('<article class="lantern-pane');
  const h1 = main.indexOf('<h1>');

  assert.ok(panel < h1, 'the H1 is not inside a panel');
});

test('AND THERE IS NO MASTHEAD FUNCTION TO CALL', () => {
  /* A structure that still exported one would be a structure somebody
   * could quietly put back, and the page order is the feature. */
  const chrome = require('./utils/localOptions/render/lantern/chrome');

  assert.strictEqual(chrome.masthead, undefined,
    'lantern exports a masthead, so its page order is one edit from the other eight');
});

/* ===================================================================== */

section('THE CLIMB, AND THE SPECIFICITY FIGHT IT LOST');

test('EVERY PANEL CLIMBS', () => {
  /* ⚠ THE WHOLE STRUCTURE. The first draft gave the climb to a class and
   * then cancelled it with a `:first-of-type` written for the
   * no-photograph case — 0,1,1 against 0,1,0 — so nothing on the page
   * overlapped anything and it rendered as an ordinary stack. */
  const pane = ruleFor('.lantern-pane');

  assert.match(pane, /margin:\s*calc\(var\(--ln-climb\)\s*\*\s*-1\)/,
    'the panes do not climb, so the structure is an ordinary stack');
});

test('AND THE FIRST THING IN MAIN DOES NOT', () => {
  /* A legal page has no photograph, so its first panel would climb over
   * the menu. Driven by POSITION rather than by a class, because the class
   * version is what lost the specificity fight. */
  assert.match(CSS, /main > \.lantern-pane:first-child\{[^}]*margin-top:0/,
    'a page with no photograph pulls its first panel over the menu');
});

test('AND NOTHING CANCELS THE CLIMB FOR EVERY PANE', () => {
  /* ⚠ THE EXACT RULE THAT BROKE IT, NAMED. `:first-of-type` matches the
   * first article in ANY parent, which is every panel that opens a page —
   * and it outranks a plain class. */
  assert.ok(!/\.lantern-pane:first-of-type/.test(CSS),
    'the climb is cancelled by a :first-of-type that outranks it');
});

test('AND THE DIVIDER CLIMBS, SO THE PANEL AFTER IT DOES NOT', () => {
  /* ⚠ With only the panes climbing, the pane after a divider rose 90px
   * UNDER it — and the divider is about 60px tall, so the pane's top edge
   * stuck out above it as a strip of colour nobody put there.
   *
   * IN A STRUCTURE WHERE EVERYTHING OVERLAPS, THE ONE ELEMENT THAT DOES
   * NOT IS THE ONE THAT LOOKS BROKEN. */
  assert.match(ruleFor('.lantern-flare'), /margin:\s*calc\(var\(--ln-climb\)\s*\*\s*-1\)/,
    'the divider does not climb');
  assert.match(CSS, /\.lantern-flare \+ \.lantern-pane\{[^}]*margin-top:0/,
    'the panel after a divider climbs under it and shows its top edge');
});

test('AND THE MEASURE IS AN ELEMENT, NOT A RULE ON THE CHILDREN', () => {
  /* ⚠ THE SECOND SPECIFICITY FIGHT. The pane centred its children with
   * `> *`, and `.lantern-pane h2` is 0,1,1 against that 0,1,0 — its
   * shorthand `margin:0 0 .9rem` set margin-left and margin-right to zero,
   * so every heading sat against the padding while the paragraphs beside
   * it were centred.
   *
   *     A SHORTHAND margin IS FOUR PROPERTIES, AND ONE OF THEM WAS
   *     CARRYING THE LAYOUT. */
  assert.ok(!/\.lantern-pane > \*/.test(CSS),
    'the measure is a rule on the children, which any heading rule outranks');
  assert.match(ruleFor('.lantern-well'), /max-width/, 'there is no measure element');
  assert.ok(HOME.includes('lantern-well'), 'the panes do not use the measure element');
});

/* ===================================================================== */

section('THE TAGS, WHICH ARE NOT THE OTHER EIGHT\'S');

test('IT USES FOUR ELEMENTS NO OTHER STRUCTURE USES', () => {
  /* ⚠ EDWIN, 20 November: *"vary the tags so when google sees the html it
   * wont look like they all are a copy of each other."*
   *
   * AND EACH ONE IS USED BECAUSE IT IS RIGHT HERE, not for the sake of
   * being different. A tag chosen only to differ is worse markup wearing a
   * disguise. */
  /* ⚠ <address> WAS IN THIS LIST AND CAME OUT ON 20 November, when
   * Meridian used one too. That is not a regression and the list is what
   * was wrong: the note on post() in Lantern's chrome.js says the element
   * "should have been made eight layouts ago", and a good choice that no
   * other layout may copy is a good choice held hostage by a test.
   *
   *     EXCLUSIVITY IS FOR THE TAGS THAT CARRY A STRUCTURE'S IDEA.
   *     IT IS NOT A RULE ABOUT CORRECT MARKUP, WHICH EVERYONE SHOULD
   *     BE FREE TO USE.
   *
   * Lantern's three remaining are the ones that ARE its idea: the picture
   * is the page, each panel is an article, the hours are times. */
  for (const tag of ['<picture', '<article', '<time']) {
    assert.ok(HOME.includes(tag) || CONTACT.includes(tag),
      `lantern does not use ${tag}>`);

    for (const [key, files] of Object.entries(BUILT)) {
      if ('lantern' === key) continue;

      assert.ok(!allOf(files).includes(tag),
        `${tag}> is not lantern's own — ${key} uses it too`);
    }
  }

  /* AND <address> IS STILL USED, just no longer claimed. */
  assert.ok(CONTACT.includes('<address') || HOME.includes('<address'),
    'lantern stopped marking its postal address up as an address');
});

test('AND ITS CLASS VOCABULARY IS NOT THE OTHER EIGHT\'S NOUNS', () => {
  /* ⚠ A NEW PREFIX ON THE SAME WORDS IS ONE FILE WITH FIND-AND-REPLACE RUN
   * OVER IT. Eight structures all say bar, plate, row, grid, foot. This one
   * says crown, glass, pane, bars, base — and a reader comparing two
   * stylesheets should not be able to line them up noun for noun. */
  for (const word of ['-bar"', '-plate', '-row', '-grid', '-foot', '-mark"', '-nav']) {
    assert.ok(!HOME.includes(`lantern${word}`),
      `lantern reuses the shared noun "${word}", so its markup reads as a rename`);
  }

  for (const own of ['lantern-crown', 'lantern-glass', 'lantern-pane', 'lantern-base']) {
    assert.ok(HOME.includes(own), `${own} is missing`);
  }
});

test('AND time CARRIES NO datetime, WHICH WOULD BE FALSE', () => {
  /* A <time datetime> has to carry a valid date or duration. "7:00 AM –
   * 6:00 PM" is a range of wall-clock times on no particular day, so a
   * datetime attribute here would tell a parser something untrue — which
   * is worse than telling it nothing. */
  assert.match(HOME, /<time>/, 'the hours are not marked up as times');
  assert.ok(!/<time datetime/.test(HOME),
    'a datetime attribute was invented for a time range that has no date');
});

/* ===================================================================== */

section('NOTHING OF ANOTHER STRUCTURE LEAKS IN');

test('EVERY CLASS AND EVERY PROPERTY IS LANTERN\'S OWN', () => {
  /* THE LOOP, NOT SIXTEEN ASSERTIONS. Nine structures collide
   * seventy-two ways and a hand-written pair is a pair somebody forgets. */
  const built = allOf(lantern);

  for (const [key, structure] of Object.entries(STRUCTURES)) {
    if ('lantern' === key) continue;

    /* ⚠ AS A CLASS OR A SELECTOR, NOT AS A SUBSTRING. A bare
     * includes() reported that this structure carries ember- — because
     * Forge's accent variable is --fg-ember-ink, and "ember-" is inside
     * it. A prefix that is a word inside another structure's variable
     * name is a false positive that gets a real test deleted. */
    const used = new RegExp(`(?:class="[^"]*|\\.)\\b${structure.prefix}`);

    assert.ok(!used.test(built),
      `lantern's pages carry ${structure.prefix}, which belongs to ${key}`);
  }

  for (const vars of ['--lg-', '--bn-', '--av-', '--qy-', '--hb-', '--at-', '--oc-', '--fg-']) {
    assert.ok(!built.includes(vars), `lantern's stylesheet reads ${vars}`);
  }
});

test('AND NO OTHER STRUCTURE PICKS UP LANTERN\'S', () => {
  for (const [key, files] of Object.entries(BUILT)) {
    if ('lantern' === key) continue;

    assert.ok(!allOf(files).includes('lantern-'), `${key} carries lantern- classes`);
    assert.ok(!allOf(files).includes('--ln-'), `${key} reads lantern's properties`);
  }
});

test('AND ITS IDS AND FIELD IDS ARE ITS OWN', () => {
  /* ⚠ CHECKED AGAINST THE RENDERED HTML, NOT AGAINST WHAT A MODULE
   * EXPORTS. Ledger exports nothing and writes its ids inline, which is how
   * Quarry's WHERE_ID came to be Ledger's for three weeks. */
  const { MAIN_ID, TRADES_ID, WHERE_ID } = require('./utils/localOptions/render/lantern/chrome');

  for (const id of [MAIN_ID, TRADES_ID, WHERE_ID, 'ln', 'lp', 'le', 'lm']) {
    for (const [key, files] of Object.entries(BUILT)) {
      if ('lantern' === key) continue;

      assert.ok(!allOf(files).includes(`id="${id}"`),
        `lantern's id "${id}" is already ${key}'s`);
    }
  }

  for (const id of ['ln', 'lp', 'le', 'lm']) {
    assert.ok(CONTACT.includes(`id="${id}"`), `the form has no ${id} field`);
  }
});

/* ===================================================================== */

section('THE SERVICES, AS THIN BARS');

test('THE BARS ARE A PLAIN LIST WITH NO NUMBERS', () => {
  /* What keeps it clear of Orchard's numbered grid and Forge's numbered
   * run: the rule between rows is the only ornament. */
  assert.match(HOME, /<ul class="lantern-bars">/, 'the services are not a plain list');
  assert.ok(!/lantern-bars[\s\S]{0,400}counter/.test(CSS), 'the bars are numbered');
  assert.ok(!/<ol class="lantern-bars"/.test(HOME), 'the bars are an ordered list');
});

test('AND ALL SIX ARE THERE WITH ONLY TWO LINKED IN THE BODY', () => {
  /* HOME_BODY_LINKS is 2 — Edwin, 30 October. The run still NAMES all six;
   * the cap is on how many are links. */
  const { HOME_BODY_LINKS } = require('./utils/localOptions/render/shape');
  const run = HOME.slice(HOME.indexOf('lantern-bars'), HOME.indexOf('</ul>', HOME.indexOf('lantern-bars')));

  for (const slug of SLUGS) {
    assert.ok(HOME.includes(slug.replace(/-/g, ' ')), `${slug} is missing`);
  }

  assert.strictEqual((run.match(/<a href="/g) || []).length, HOME_BODY_LINKS);
});

/* ===================================================================== */

section('THE PAGE ITSELF');

test('EVERY PAGE CARRIES THE STYLESHEET, THE ICON AND A CANONICAL', () => {
  for (const [path, body] of Object.entries(lantern)) {
    if (!path.endsWith('.html')) continue;

    const html = String(body);

    assert.match(html, /rel="stylesheet"/, `${path} has no stylesheet`);
    assert.match(html, /rel="icon"/, `${path} has no favicon`);
    assert.match(html, /rel="canonical"/, `${path} has no canonical`);
    assert.match(html, /google-site-verification/, `${path} lost the Search Console tag`);
  }
});

test('AND THE 404 IS NOINDEX AND LINKS ABSOLUTELY', () => {
  assert.match(NOTFOUND, /<meta name="robots" content="noindex">/);
  assert.ok(!NOTFOUND.includes('href="../'),
    'the 404 climbs with ../, from a URL that never existed');
});

test('AND A DEEP PAGE RE-BASES ITS ASSETS', () => {
  assert.match(SERVICE, /href="\.\.\/assets\/site\.css"/,
    'a service page links the stylesheet as if it were at the root');
});

test('AND THE LEGAL PAGES CARRY NO PHOTOGRAPH AND NO SCHEMA', () => {
  assert.ok(!LEGAL.includes('<picture'), 'a privacy policy has a hero photograph');
  assert.ok(!LEGAL.includes('application/ld+json'),
    'a privacy policy is marked up as a business');
});

test('AND THE FIRST MENTION OF THE BUSINESS LINKS HOME', () => {
  assert.match(SERVICE, /<a href="\.\.\/">The Chicago Plumber<\/a>/,
    'the first mention on a service page is not linked home');
});

test('AND A 24-HOUR SITE IS NOT OFFERED A MESSAGE SERVICE', () => {
  /* Edwin, 19 November. A site that says it is open 24 hours and then
   * offers to take a message outside opening hours is arguing with itself
   * on the same screen. */
  const { ALL_DAY } = require('./utils/localOptions/render/common');
  const always = renderSite(SITE({
    structure: 'lantern',
    hours: SITE().hours.map(h => ({ ...h, open: ALL_DAY })),
  }));

  assert.ok(!String(always['index.html']).includes('Outside these hours'));
  assert.ok(HOME.includes('Outside these hours'),
    'a site with real opening hours lost the note');
  assert.strictEqual(ALL_DAY, 'Open 24 hours');
});

test('AND A SECOND WHOLE SITE IS BYTE-FOR-BYTE THE FIRST', () => {
  const again = renderSite(SITE({ structure: 'lantern' }));

  for (const path of Object.keys(lantern)) {
    assert.strictEqual(String(again[path]), String(lantern[path]),
      `${path} differs on the second render`);
  }
});

/* ===================================================================== */

section('THE VOICE, WHICH IS THE OTHER HALF OF A STRUCTURE');

const VOICES = {
  ledger: ledgerPrompt, beacon: beaconPrompt, anvil: anvilPrompt,
  quarry: quarryPrompt, harbor: harborPrompt, atlas: atlasPrompt,
  orchard: orchardPrompt, forge: forgePrompt, lantern: lanternPrompt,
};

test('LANTERN IS THE LONGEST OF THE NINE, AND FORGE THE SHORTEST', () => {
  /* A panel is a wide white field with a lot of air in it. Four hundred
   * words in one is a caption floating in space — the opposite of Forge's
   * failure and for the same underlying reason: the shape of the container
   * decides how much text looks right in it. */
  for (const [key, mod] of Object.entries(VOICES)) {
    if ('lantern' === key) continue;

    assert.ok(lanternPrompt.WORDS.max > mod.WORDS.max,
      `lantern runs to ${lanternPrompt.WORDS.max} words and ${key} to ${mod.WORDS.max}`);
  }
});

test('AND ITS HOME-PAGE BUDGET IS SET TOO, WHICH BEACON FORGOT', () => {
  assert.notDeepStrictEqual(lanternPrompt.HOME, ledgerPrompt.HOME);
  assert.ok(lanternPrompt.HOME.about[1] > forgePrompt.HOME.about[1],
    'lantern\'s about paragraphs are not longer than forge\'s');
});

test('AND ITS ABOUT HEADING ASKS FOR A PLACE, WHICH NO OTHER VOICE DOES', () => {
  /* ⚠ ATLAS'S FIRST VERSION WAS QUARRY'S RULE WITH A DIFFERENT CAP ON IT,
   * and the table in that file claimed a new shape for a fortnight before a
   * pairwise test caught it. */
  for (const [key, mod] of Object.entries(VOICES)) {
    if ('lantern' === key) continue;

    assert.notStrictEqual(lanternPrompt.ABOUT_HEADING, mod.ABOUT_HEADING,
      `lantern's about heading is ${key}'s, word for word`);
  }

  assert.match(lanternPrompt.ABOUT_HEADING, /name a place/);

  /* AND IT IS THE PAIR WITH FORGE, ON PURPOSE: that one is when, this one
   * is where. So it has to forbid a time, or the two collapse. */
  assert.match(lanternPrompt.ABOUT_HEADING, /must not name a time/);
  assert.match(forgePrompt.ABOUT_HEADING, /point in time/);
});

test('AND NOT ONE OF ITS THREE HOME BRIEFS IS ANOTHER VOICE\'S', () => {
  const others = Object.entries(VOICES)
    .filter(([key]) => 'lantern' !== key)
    .flatMap(([, mod]) => mod.HOME_JOBS || []);

  assert.strictEqual(lanternPrompt.HOME_JOBS.length, 3);

  for (const brief of lanternPrompt.HOME_JOBS) {
    assert.ok(!others.includes(brief), 'a home brief is copied from another voice');
  }
});

test('AND ITS TWO DIVIDER BRIEFS DIFFER FROM EACH OTHER AND FROM QUARRY\'S', () => {
  /* QUARRY'S FIRST LINE IS ALSO A PLACE, and the two were put side by side
   * rather than assumed to differ: Quarry asks for a place in the TOWN,
   * this asks for a place inside the building. */
  const [first, second] = lanternPrompt.LANTERN_VOICE.extras;

  assert.strictEqual(first.key, 'firstBreak');
  assert.strictEqual(second.key, 'secondBreak');
  assert.match(second.brief, /must not repeat any noun/);
  assert.notStrictEqual(first.brief, second.brief);

  for (const [key, mod] of Object.entries(VOICES)) {
    if ('lantern' === key) continue;

    const theirs = (mod[`${key.toUpperCase()}_VOICE`] || {}).extras || [];

    for (const one of theirs) {
      assert.notStrictEqual(first.brief, one.brief, `lantern's first break is ${key}'s`);
      assert.notStrictEqual(second.brief, one.brief, `lantern's second break is ${key}'s`);
    }
  }
});

test('AND THE MARKETING EXEMPTION IS STATED, NOT ASSUMED', () => {
  assert.match(lanternPrompt.LANTERN_VOICE.extrasNote, /EXEMPT/);
  assert.match(lanternPrompt.LANTERN_VOICE.extrasNote, /no superlative/);
});

test('AND IT RE-EXPORTS THE SECTIONS RATHER THAN INVENTING ITS OWN', () => {
  assert.strictEqual(lanternPrompt.SECTIONS, ledgerPrompt.SECTIONS);
  assert.strictEqual(lanternPrompt.STANCES, ledgerPrompt.STANCES);
});

test('AND ITS VOICE LINES ARE NOT ANOTHER VOICE\'S', () => {
  for (const [key, mod] of Object.entries(VOICES)) {
    if ('lantern' === key) continue;

    assert.notDeepStrictEqual(lanternPrompt.LINES, mod.LINES,
      `lantern's added prompt lines are ${key}'s`);
  }

  assert.ok(lanternPrompt.LINES.some(l => /PUT IT SOMEWHERE/.test(l)),
    'the spatial rule is missing, so this is a voice with no idea');
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
