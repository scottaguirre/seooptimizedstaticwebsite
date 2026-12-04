// test-local-options-forge.js
//
// The eighth structure, and the first whose unit is a colour.
//
// WHAT THIS SUITE IS GUARDING. All eight are served as assets/site.css to
// different sites built by the same code. The failure it exists for is not a
// crash — it is a page that renders perfectly with a stylesheet written for
// one of the other seven, where every selector misses, nothing throws, and
// the site goes out as unstyled text.
//
//     A STYLESHEET AND ITS MARKUP ARE ONE CHOICE, NOT TWO.
//
// Eight structures collide fifty-six ways. The isolation tests are a loop
// over every ordered pair, which is why this file did not have to add
// fourteen more assertions by hand.
//
// AND WHAT IS NEW WITH THE EIGHTH: THE PAGE IS PAINTED, AND THE PAINT IS
// COUNTED.
//
// Every section is a band of solid colour running the full width of the
// window, and three tints cycle so no two touching bands match. The tint
// depends on how many bands came before it, so pages.js COUNTS — and that
// counter is the one thing in the structure that can go wrong in a way
// nothing throws over.
//
//   the cycle    Two touching bands in the same colour is not a crash. It
//                is two sections that read as one, on a site nobody is
//                looking at yet.
//   the reset    renderSite() builds eleven pages in one pass and
//                test-site-batch.js builds three whole sites in one
//                process. A counter that outlived a page would have page
//                two opening on whatever colour page one stopped at.
//
// AND TWO FAULTS THIS FILE WAS WRITTEN AFTER, BOTH FOUND BY LOOKING:
//
//   the icons    foot() emits bare svg elements with a viewBox. Unsized,
//                an svg is as wide as its container — two social icons the
//                width of the footer column and eight hundred pixels tall.
//                The first draft had the CLASS and not the rule.
//   the plate    a figure carries a default margin of about 1em 40px, so
//                the one element this structure promises runs to the edge
//                of the window shipped with a white gutter down each side.
//
//     BOTH RENDERED. NEITHER THREW. A STRUCTURE IS A THING YOU HAVE
//     TO LOOK AT, AND THEN WRITE DOWN WHAT YOU SAW.
//
//   node test-local-options-forge.js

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
     * marks up the first mention and writes nothing of its own, so a
     * fixture whose prose never names the business would make that test
     * pass against a page with no link in it. */
    sections: [
      { heading: '', paragraphs: ['Opening one at The Chicago Plumber.', 'Opening two.'] },
      { heading: 'A heading', paragraphs: ['A paragraph.'] },
      { heading: 'Another heading', paragraphs: ['More.'] },
    ],
  })),
  home: {
    h1: 'ignored', sub: 'Same-week appointments.',
    title: 'The Chicago Plumber', meta: 'A description.',
    aboutHeading: 'Before anyone lifts a floorboard in Chicago',
    about: ['First.', 'Second.'],
    firstBreak: 'The stopcock under the kitchen sink',
    secondBreak: 'The boiler comes back on last',
  },
  now: new Date('2026-11-20T00:00:00Z'),
  ...over,
});

const forge = renderSite(SITE({ structure: 'forge' }));
const orchard = renderSite(SITE({ structure: 'orchard' }));
const atlas = renderSite(SITE({ structure: 'atlas' }));
const harbor = renderSite(SITE({ structure: 'harbor' }));
const quarry = renderSite(SITE({ structure: 'quarry' }));
const anvil = renderSite(SITE({ structure: 'anvil' }));
const beacon = renderSite(SITE({ structure: 'beacon' }));
const ledger = renderSite(SITE({ structure: 'ledger' }));

const BUILT = { ledger, beacon, anvil, quarry, harbor, atlas, orchard, forge };

const allOf = files => Object.entries(files)
  .filter(([path]) => path.endsWith('.html') || path.endsWith('.css'))
  .map(([, body]) => String(body)).join('\n');

const CSS = String(forge['assets/site.css']);
const HOME = String(forge['index.html']);
const SERVICE = String(forge['drain-cleaning/index.html']);
const CONTACT = String(forge['contact/index.html']);
const LEGAL = String(forge['privacy-policy/index.html']);
const NOTFOUND = String(forge['404.html']);

/** The tint of every band on a page, in order. */
const tintsIn = html =>
  [...html.matchAll(/class="forge-band forge-band--([a-z]+)"/g)].map(m => m[1]);

/* ===================================================================== */

section('IT IS A STRUCTURE AT ALL');

test('IT IS REGISTERED, AND REGISTERED IN BOTH HALVES', () => {
  /* ⚠ THE TWO HALVES ARE SEPARATE FILES AND A STRUCTURE CAN BE IN ONE.
   * theme.js holds the stylesheet, structures.js joins it to the page
   * builders and the prompt. Quarry was in theme.js and out of
   * structures.js for an hour, which renders a site with Ledger's markup
   * and Quarry's CSS — every selector missing, nothing thrown. */
  assert.ok(STRUCTURES.forge, 'forge is not in theme.js');
  assert.ok(structureKeys().includes('forge'), 'forge is not in structures.js');

  const parts = structureFor('forge');

  assert.strictEqual(typeof parts.pages.homePage, 'function');
  assert.strictEqual(typeof parts.prompt.servicePagePrompt, 'function');
  assert.ok(parts.css.length > 2000, 'forge has no stylesheet of its own');
});

test('AND IT IS OFFERED, WHICH IS A DIFFERENT FILE AGAIN', () => {
  /* Being registered is being buildable. Being OFFERED is a row in
   * designs.js — and a layout nothing offers is a layout nobody picks. */
  const row = DESIGNS.find(d => 'forge' === d.structure);

  assert.ok(row, 'no design names forge');
  assert.strictEqual(row.id, '8');
  assert.deepStrictEqual(row.modes, [CF_MODE],
    'forge is offered somewhere other than the Cloudflare door');
  assert.ok(designsFor(CF_MODE).some(d => 'forge' === d.structure),
    'the Cloudflare door does not list forge');
});

test('AND IT BUILDS THE SAME PAGES AS THE OTHER SEVEN', () => {
  /* ⚠ ASSERTED AGAINST LEDGER, NOT AGAINST A NUMBER I TYPED. The first
   * version of this said 11, because "the eleven pages" is what every
   * comment in this codebase calls them — and the eleven are the INDEXED
   * ones. The 404 is a twelfth file and is not a page anybody counts.
   *
   *     A NUMBER COPIED OUT OF A COMMENT IS A NUMBER NOBODY COUNTED.
   *
   * Comparing the two key sets catches a structure that drops a page AND a
   * structure that invents one, and it cannot be wrong about the total. */
  const pages = Object.keys(forge).filter(p => p.endsWith('.html'));
  const theirs = Object.keys(ledger).filter(p => p.endsWith('.html'));

  assert.deepStrictEqual(pages.sort(), theirs.sort(),
    'forge does not build the same set of pages as ledger');
  assert.strictEqual(pages.length, 12,
    `forge built ${pages.length} html files — eleven pages and the 404`);
  assert.ok(forge['index.html']);
  assert.ok(forge['404.html']);
  assert.ok(forge['contact/index.html']);
  for (const slug of SLUGS) assert.ok(forge[`${slug}/index.html`], `${slug} is missing`);
});

/* ===================================================================== */

section('THE BAND, WHICH IS THE WHOLE STRUCTURE');

test('EVERY SECTION IS A BAND', () => {
  assert.ok(tintsIn(HOME).length >= 4, 'the home page has almost no bands');
  assert.ok(tintsIn(SERVICE).length >= 4, 'a service page has almost no bands');
});

test('AND NO TWO TOUCHING BANDS SHARE A COLOUR', () => {
  /* ⚠ THE FAILURE THE WHOLE STRUCTURE TURNS ON. Two bands in one colour is
   * not a crash — it is two sections that read as one, and the only person
   * who would ever notice is a customer. */
  for (const [name, html] of Object.entries({ HOME, SERVICE, CONTACT, LEGAL })) {
    const tints = tintsIn(html);

    for (let i = 1; i < tints.length; i += 1) {
      assert.notStrictEqual(tints[i], tints[i - 1],
        `${name} has two touching ${tints[i]} bands at position ${i}`);
    }
  }
});

test('AND THE CYCLE IS THREE, NOT TWO', () => {
  /* Two colours alternating is a stripe pattern, which reads as a table
   * rather than as a page. The rotation has to actually use all three. */
  const seen = new Set(tintsIn(HOME).concat(tintsIn(SERVICE), tintsIn(CONTACT)));

  for (const tint of ['a', 'b', 'c']) {
    assert.ok(seen.has(tint), `tint ${tint} is never used, so the cycle is shorter than three`);
  }
});

test('AND IRON IS ASKED FOR BY NAME, NEVER CYCLED INTO', () => {
  /* A fourth colour in the rotation would make the page a flag. Iron is for
   * the one block a page wants to shout with — the services on the home
   * page, the ring at the foot of the others. */
  const { TINTS } = require('./utils/localOptions/render/forge/chrome');

  assert.deepStrictEqual(TINTS, ['a', 'b', 'c'], 'iron is in the rotation');
  assert.ok(HOME.includes('forge-band--iron'), 'nothing on the home page is iron');
});

test('AND THE COUNT RESETS ON EVERY PAGE', () => {
  /* ⚠ A COUNTER THAT OUTLIVES A PAGE IS A SITE THAT RENDERS DIFFERENTLY ON
   * THE SECOND RUN. renderSite builds eleven pages in one pass; if the
   * cycling were module-level, page two would open on whatever colour page
   * one stopped at — and the eleven pages would differ from one build to
   * the next depending only on their order. */
  for (const [name, html] of Object.entries({ HOME, SERVICE, CONTACT, LEGAL })) {
    assert.strictEqual(tintsIn(html)[0], 'a',
      `${name} does not open on the first tint, so the counter leaked`);
  }
});

test('AND A SECOND WHOLE SITE IS BYTE-FOR-BYTE THE FIRST', () => {
  /* The batch builds thirteen sites in one process. Anything remembered
   * between renders would show up here and nowhere else. */
  const again = renderSite(SITE({ structure: 'forge' }));

  for (const path of Object.keys(forge)) {
    assert.strictEqual(String(again[path]), String(forge[path]),
      `${path} differs on the second render`);
  }
});

test('AND AN UNKNOWN TINT FALLS BACK RATHER THAN RENDERING A DEAD CLASS', () => {
  /* `forge-band--q` is not a CSS error. It is a band with no background at
   * all — which on this structure is an invisible section rather than an
   * odd-looking one. */
  const { band } = require('./utils/localOptions/render/forge/chrome');

  assert.match(band({ tint: 'q', body: 'x' }), /forge-band--a/);
  assert.match(band({ body: 'x' }), /forge-band--a/);
  assert.match(band({ tint: 'iron', body: 'x' }), /forge-band--iron/);
});

/* ===================================================================== */

section('THE TWO FAULTS FOUND BY LOOKING AT IT');

test('THE PHOTOGRAPH RUNS TO THE EDGE, WHICH MEANS margin:0', () => {
  /* ⚠ A figure carries a default margin of about 1em 40px in every browser.
   * The one element this structure promises runs to the edge of the window
   * shipped its first preview with a white gutter down both sides — visible
   * there and nowhere else on the page, because everything else is a band
   * that paints its own background. */
  assert.match(CSS, /\.forge-plate\{[^}]*margin:0/,
    'the plate has no margin reset, so the full-bleed photograph is inset');

  /* AND IT IS OUTSIDE THE MEASURE. A full-bleed picture inside .forge-hold
   * is a column with a picture in it. */
  assert.ok(!/<div class="forge-hold">\s*<figure class="forge-plate"/.test(HOME),
    'the plate is inside the measure, so it cannot run to the edge');
});

test('AND THE SOCIAL ICONS HAVE A SIZE', () => {
  /* ⚠ foot() emits bare svg elements with a viewBox and no width. An
   * unsized svg is as wide as its container: two icons the width of the
   * footer column and about eight hundred pixels tall. The first draft of
   * the stylesheet carried the CLASS and not the rule. */
  assert.match(CSS, /\.forge-marks svg\{[^}]*width:\s*\d/,
    'the social icons have no width, so they fill the footer column');
  assert.match(CSS, /\.forge-marks svg\{[^}]*height:\s*\d/,
    'the social icons have no height');
  assert.ok(HOME.includes('forge-marks'), 'nothing in the page uses the class');
});

/* ===================================================================== */

section('NOTHING OF ANOTHER STRUCTURE LEAKS IN');

test('EVERY CLASS AND EVERY PROPERTY IS FORGE\'S OWN', () => {
  /* THE LOOP, NOT FOURTEEN ASSERTIONS. Eight structures collide fifty-six
   * ways and a hand-written pair is a pair somebody forgets. */
  const built = allOf(forge);

  for (const [key, structure] of Object.entries(STRUCTURES)) {
    if ('forge' === key) continue;

    /* ⚠ AS A CLASS OR A SELECTOR, NOT AS A SUBSTRING. A bare
     * includes() reported that this structure carries ember- — because
     * Forge's accent variable is --fg-ember-ink, and "ember-" is inside
     * it. A prefix that is a word inside another structure's variable
     * name is a false positive that gets a real test deleted. */
    const used = new RegExp(`(?:class="[^"]*|\\.)\\b${structure.prefix}`);

    assert.ok(!used.test(built),
      `forge's pages carry ${structure.prefix}, which belongs to ${key}`);
  }

  for (const vars of ['--lg-', '--bn-', '--av-', '--qy-', '--hb-', '--at-', '--oc-']) {
    assert.ok(!built.includes(vars), `forge's stylesheet reads ${vars}`);
  }
});

test('AND NO OTHER STRUCTURE PICKS UP FORGE\'S', () => {
  /* The other direction, which is the one that ships quietly: a rule added
   * to Forge's block that happens to be named like somebody else's. */
  for (const [key, files] of Object.entries(BUILT)) {
    if ('forge' === key) continue;

    assert.ok(!allOf(files).includes('forge-'),
      `${key} carries forge- classes`);
    assert.ok(!allOf(files).includes('--fg-'),
      `${key} reads forge's custom properties`);
  }
});

test('AND ITS THREE SECTION IDS ARE NOT ANOTHER STRUCTURE\'S', () => {
  /* ⚠ CHECKED AGAINST THE RENDERED HTML, NOT AGAINST WHAT A MODULE
   * EXPORTS. Ledger exports nothing and writes its ids inline, which is how
   * Quarry's WHERE_ID came to be Ledger's for three weeks. */
  const { MAIN_ID, TRADES_ID, WHERE_ID } = require('./utils/localOptions/render/forge/chrome');

  for (const id of [MAIN_ID, TRADES_ID, WHERE_ID]) {
    for (const [key, files] of Object.entries(BUILT)) {
      if ('forge' === key) continue;

      assert.ok(!allOf(files).includes(`id="${id}"`),
        `forge's id "${id}" is already ${key}'s`);
    }
  }
});

test('AND THE CONTACT FORM\'S FIELD IDS ARE ITS OWN', () => {
  for (const id of ['fn', 'fp', 'fe', 'fm']) {
    assert.ok(CONTACT.includes(`id="${id}"`), `the form has no ${id} field`);

    for (const [key, files] of Object.entries(BUILT)) {
      if ('forge' === key) continue;

      assert.ok(!allOf(files).includes(`id="${id}"`),
        `forge's field id "${id}" is already ${key}'s`);
    }
  }
});

/* ===================================================================== */

section('THE SERVICES, AS A NUMBERED RUN');

test('THE RUN IS AN ORDERED LIST AND THE NUMERALS ARE NOT TYPED IN', () => {
  /* The figures are decoration — they carry no meaning a screen reader
   * needs — so they are a CSS counter rather than a span per item. An
   * ordered list is what makes that honest markup rather than a trick. */
  assert.match(HOME, /<ol class="forge-steps">/, 'the services are not an ordered list');
  assert.match(CSS, /\.forge-steps\{[^}]*counter-reset/, 'nothing counts the steps');
  assert.match(CSS, /\.forge-steps li::before\{[^}]*counter\(/,
    'the numerals are not drawn by the counter');
});

test('AND ALL SIX SERVICES ARE IN IT', () => {
  for (const slug of SLUGS) {
    assert.ok(HOME.includes(`${slug}/`), `${slug} is missing from the home page`);
  }
});

test('AND THE HOME PAGE LINKS ONLY TWO OF THEM IN ITS BODY', () => {
  /* HOME_BODY_LINKS is 2 — Edwin, 30 October: "could you make only the home
   * page to link to only 2 services instead of 3?". The run still NAMES all
   * six; the cap is on how many are links. */
  const { HOME_BODY_LINKS } = require('./utils/localOptions/render/shape');
  const run = HOME.slice(HOME.indexOf('forge-steps'), HOME.indexOf('</ol>'));
  const links = (run.match(/<a href="/g) || []).length;

  assert.strictEqual(links, HOME_BODY_LINKS,
    `the run links ${links} services and the cap is ${HOME_BODY_LINKS}`);
});

/* ===================================================================== */

section('THE HOURS, AND THE CONTRADICTION THEY USED TO CARRY');

test('A 24-HOUR SITE IS NOT OFFERED A MESSAGE SERVICE', () => {
  /* ⚠ Edwin, 19 November. A site that says it is open 24 hours and then
   * offers to take a message outside opening hours is arguing with itself
   * on the same screen. */
  const { ALL_DAY } = require('./utils/localOptions/render/common');
  const always = renderSite(SITE({
    structure: 'forge',
    hours: SITE().hours.map(h => ({ ...h, open: ALL_DAY })),
  }));

  assert.ok(!String(always['index.html']).includes('Outside these hours'),
    'an always-open site still offers to take a message out of hours');

  /* AND THE NOTE IS STILL THERE WHEN IT IS TRUE. A fix that removes the
   * sentence from every site is not a fix. */
  assert.ok(HOME.includes('Outside these hours'),
    'a site with real opening hours lost the note');
});

test('AND THE LITERAL IS ASSERTED, NOT THE CONSTANT', () => {
  /* ⚠ A CONSTANT THAT APPEARS IN STORED DATA IS A FORMAT. ALL_DAY is
   * written into stored opening-hours rows, so a test importing it at both
   * ends passes however it is edited — and the rows already on disk would
   * stop matching. */
  const { ALL_DAY } = require('./utils/localOptions/render/common');

  assert.strictEqual(ALL_DAY, 'Open 24 hours');
});

/* ===================================================================== */

section('THE PAGE ITSELF');

test('EVERY PAGE CARRIES THE STYLESHEET, THE ICON AND A CANONICAL', () => {
  for (const [path, body] of Object.entries(forge)) {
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
  /* A relative path that is not re-based is correct at the root and wrong
   * everywhere else. Ledger shipped that for a day. */
  assert.match(SERVICE, /href="\.\.\/assets\/site\.css"/,
    'a service page links the stylesheet as if it were at the root');
});

test('AND THE LEGAL PAGES CARRY NO PHOTOGRAPH AND NO SCHEMA', () => {
  assert.ok(!LEGAL.includes('forge-plate'), 'a privacy policy has a hero photograph');
  assert.ok(!LEGAL.includes('application/ld+json'),
    'a privacy policy is marked up as a business');
});

test('AND THE FIRST MENTION OF THE BUSINESS LINKS HOME', () => {
  const prose = SERVICE.slice(SERVICE.indexOf('forge-lede'));

  assert.match(prose, /<a href="\.\.\/">The Chicago Plumber<\/a>/,
    'the first mention on a service page is not linked home');
});

/* ===================================================================== */

section('THE VOICE, WHICH IS THE OTHER HALF OF A STRUCTURE');

const VOICES = {
  ledger: ledgerPrompt, beacon: beaconPrompt, anvil: anvilPrompt,
  quarry: quarryPrompt, harbor: harborPrompt, atlas: atlasPrompt,
  orchard: orchardPrompt, forge: forgePrompt,
};

test('FORGE IS THE SHORTEST OF THE EIGHT, AND DELIBERATELY', () => {
  /* Every section is a band of solid colour. Four hundred words inside one
   * is a long wall of one colour, and the thing that makes the structure
   * legible is the reader seeing the next colour arrive. */
  for (const [key, mod] of Object.entries(VOICES)) {
    if ('forge' === key) continue;

    assert.ok(forgePrompt.WORDS.max < mod.WORDS.max,
      `forge runs up to ${forgePrompt.WORDS.max} words and ${key} up to ${mod.WORDS.max}`);
  }
});

test('AND ITS HOME-PAGE BUDGET IS SET TOO, WHICH BEACON FORGOT', () => {
  /* ⚠ Beacon's first version set only the service-page budget, so its home
   * page came out exactly as long as Ledger's — caught by putting the two
   * built pages side by side, not by any test. A setting read in two places
   * has to be passed to both. */
  assert.notDeepStrictEqual(forgePrompt.HOME, ledgerPrompt.HOME,
    'forge uses Ledger\'s home-page lengths');
  assert.ok(forgePrompt.HOME.about[1] <= orchardPrompt.HOME.about[1],
    'forge\'s about paragraphs are not the shortest, which the bands need');
});

test('AND ITS ABOUT HEADING ASKS FOR SOMETHING NO OTHER VOICE ASKS FOR', () => {
  /* ⚠ ATLAS'S FIRST VERSION WAS QUARRY'S RULE WITH A DIFFERENT CAP ON IT,
   * and the table in that file claimed a new shape for a fortnight before a
   * pairwise test caught it. */
  for (const [key, mod] of Object.entries(VOICES)) {
    if ('forge' === key) continue;

    assert.notStrictEqual(forgePrompt.ABOUT_HEADING, mod.ABOUT_HEADING,
      `forge's about heading is ${key}'s, word for word`);
  }

  /* AND IT IS ABOUT TIME, WHICH IS THE ONE POSITION LEFT. Three of the
   * seven legislate the pronoun, two the presence of a verb, one the first
   * word, one the identity of the speaker. */
  assert.match(forgePrompt.ABOUT_HEADING, /point in time/);

  /* AND IT BANS THE DICTATION BY NAME. The obvious bad output is "Before We
   * Start Work in <town>" — the brief with capitals. */
  assert.match(forgePrompt.ABOUT_HEADING, /Before we/);
});

test('AND NOT ONE OF ITS THREE HOME BRIEFS IS ANOTHER VOICE\'S', () => {
  /* Twenty-four briefs across the set now, and the only way a
   * twenty-fifth is new is by being checked against the twenty-four. */
  const others = Object.entries(VOICES)
    .filter(([key]) => 'forge' !== key)
    .flatMap(([, mod]) => mod.HOME_JOBS || []);

  assert.strictEqual(forgePrompt.HOME_JOBS.length, 3);

  for (const brief of forgePrompt.HOME_JOBS) {
    assert.ok(!others.includes(brief), 'a home brief is copied from another voice');
  }
});

test('AND ITS TWO DIVIDER BRIEFS ASK FOR DIFFERENT THINGS FROM EACH OTHER', () => {
  /* The second must not repeat a noun from the first, and the brief has to
   * SAY so — Beacon's pair both asked for "a short, warm line" and got two
   * lines about the same thing. */
  const [first, second] = forgePrompt.FORGE_VOICE.extras;

  assert.strictEqual(first.key, 'firstBreak');
  assert.strictEqual(second.key, 'secondBreak');
  assert.match(second.brief, /must not repeat any noun/);
  assert.notStrictEqual(first.brief, second.brief);
});

test('AND THE MARKETING EXEMPTION IS STATED, NOT ASSUMED', () => {
  /* ⚠ AN EXCEPTION THAT IS NOT STATED IS NOT AN EXCEPTION. IT IS TWO RULES
   * AND A COIN TOSS. The system prompt refuses that register by name and
   * the dividers are the one thing meant to be a pleasantry. */
  assert.match(forgePrompt.FORGE_VOICE.extrasNote, /EXEMPT/);
  assert.match(forgePrompt.FORGE_VOICE.extrasNote, /no superlative/);
});

test('AND IT RE-EXPORTS THE SECTIONS RATHER THAN INVENTING ITS OWN', () => {
  /* generate.js imports SECTIONS from the structure's prompt to count the
   * pages it is about to write. A Forge that exported a different list
   * would be a different product, not a different layout. */
  assert.strictEqual(forgePrompt.SECTIONS, ledgerPrompt.SECTIONS);
  assert.strictEqual(forgePrompt.STANCES, ledgerPrompt.STANCES);
});

test('AND ITS VOICE LINES ARE NOT ANOTHER VOICE\'S', () => {
  for (const [key, mod] of Object.entries(VOICES)) {
    if ('forge' === key) continue;

    assert.notDeepStrictEqual(forgePrompt.LINES, mod.LINES,
      `forge's added prompt lines are ${key}'s`);
  }

  /* AND THE RULE THAT MAKES IT FORGE IS IN THERE. */
  assert.ok(forgePrompt.LINES.some(l => /IN ORDER/.test(l)),
    'the sequential rule is missing, so this is a voice with no idea');
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
