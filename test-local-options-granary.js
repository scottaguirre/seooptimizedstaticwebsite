// test-local-options-granary.js
//
// The seventeenth structure, and the only symmetrical one.
//
// WHAT THIS SUITE IS GUARDING. All seventeen are served as assets/site.css
// to different sites built by the same code. The failure it exists for is
// not a crash — it is a page that renders perfectly with a stylesheet
// written for one of the other sixteen, where every selector misses,
// nothing throws, and the site goes out as unstyled text.
//
//     A STYLESHEET AND ITS MARKUP ARE ONE CHOICE, NOT TWO.
//
// ⚠ TWO PROPERTIES, AND THE SUITE HAS TO HOLD BOTH, BECAUSE NEITHER IS
// ENOUGH ON ITS OWN:
//
//   symmetry    Sixteen structures are left-aligned, every one of them.
//   silhouette  Every other structure has ONE measure, set once and used
//               everywhere. Here the measure belongs to the section.
//
// MERIDIAN IS THE CLOSE ONE. It is a narrow centred COLUMN with the sides
// left empty — but its text is left-aligned and its measure never
// changes. A centred Meridian with one width would be Meridian with the
// text moved.
//
//     THE WIDTH HAS TO VARY OR THE SHAPE IS JUST AN ALIGNMENT. So the
//     test below counts DISTINCT widths rather than checking that a
//     max-width exists.
//
// AND THREE THINGS ARE DELIBERATELY NOT CENTRED — the header, the hours
// and the form's labels — each for a reason about PAIRING. A fourth,
// the Send button, was left-aligned by accident and is now on the axis:
// the exceptions are for things that belong to something else, and a
// button belongs to the page.
//
//   node test-local-options-granary.js

'use strict';

const assert = require('assert');

const { renderSite } = require('./utils/localOptions/render/renderSite');
const { structureFor, structureKeys } = require('./utils/localOptions/render/structures');
const { STRUCTURES } = require('./utils/localOptions/render/theme');
const { DESIGNS, designsFor, CF_MODE } = require('./utils/localOptions/designs');
const { STRUCTURE_INK } = require('./utils/wordmarkLogo');

const VOICES = {
  ledger: require('./utils/localOptions/prompt'),
  beacon: require('./utils/localOptions/prompt-beacon'),
  anvil: require('./utils/localOptions/prompt-anvil'),
  quarry: require('./utils/localOptions/prompt-quarry'),
  harbor: require('./utils/localOptions/prompt-harbor'),
  atlas: require('./utils/localOptions/prompt-atlas'),
  orchard: require('./utils/localOptions/prompt-orchard'),
  forge: require('./utils/localOptions/prompt-forge'),
  lantern: require('./utils/localOptions/prompt-lantern'),
  meridian: require('./utils/localOptions/prompt-meridian'),
  kiln: require('./utils/localOptions/prompt-kiln'),
  pennant: require('./utils/localOptions/prompt-pennant'),
  cascade: require('./utils/localOptions/prompt-cascade'),
  compass: require('./utils/localOptions/prompt-compass'),
  lattice: require('./utils/localOptions/prompt-lattice'),
  tideline: require('./utils/localOptions/prompt-tideline'),
  granary: require('./utils/localOptions/prompt-granary'),
};

const granaryPrompt = VOICES.granary;
const ledgerPrompt = VOICES.ledger;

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
    sections: [
      { heading: '', paragraphs: ['Opening one at The Chicago Plumber.', 'Opening two.'] },
      { heading: 'A heading', paragraphs: ['A paragraph.'] },
      { heading: 'Another heading', paragraphs: ['More.'] },
    ],
  })),
  home: {
    h1: 'ignored', sub: 'Same-week appointments.',
    title: 'The Chicago Plumber', meta: 'A description.',
    aboutHeading: 'Three places a Chicago stack gives out',
    about: ['First.', 'Second.'],
    firstBreak: 'Chasing the line back to the stack',
    secondBreak: 'Seating a new washer on the tap',
  },
  now: new Date('2026-11-20T00:00:00Z'),
  ...over,
});

const BUILT = {};
for (const key of Object.keys(VOICES)) BUILT[key] = renderSite(SITE({ structure: key }));

const granary = BUILT.granary;
const ledger = BUILT.ledger;

const allOf = files => Object.entries(files)
  .filter(([path]) => path.endsWith('.html') || path.endsWith('.css'))
  .map(([, body]) => String(body)).join('\n');

const CSS_RAW = String(granary['assets/site.css']);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');

const HOME = String(granary['index.html']);
const SERVICE = String(granary['drain-cleaning/index.html']);
const CONTACT = String(granary['contact/index.html']);
const LEGAL = String(granary['privacy-policy/index.html']);
const NOTFOUND = String(granary['404.html']);

/* ANCHORED AT THE START OF A LINE — Lattice's suite learned that a
 * selector is a substring of every selector that ends with it. */
const ruleFor = (selector) => {
  const at = CSS.search(new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\{`));

  if (-1 === at) return '';

  const open = CSS.indexOf('{', at);

  return CSS.slice(CSS.indexOf(selector, at), CSS.indexOf('}', open) + 1);
};

const PAGES = Object.entries(granary)
  .filter(([path]) => path.endsWith('.html'))
  .map(([path, body]) => ({ path, html: String(body) }));

/* ===================================================================== */

section('IT IS A STRUCTURE AT ALL');

test('IT IS REGISTERED IN BOTH HALVES AND OFFERED IN THE THIRD', () => {
  assert.ok(STRUCTURES.granary, 'granary is not in theme.js');
  assert.ok(structureKeys().includes('granary'), 'granary is not in structures.js');

  const parts = structureFor('granary');

  assert.strictEqual(typeof parts.pages.homePage, 'function');
  assert.strictEqual(typeof parts.prompt.servicePagePrompt, 'function');

  const row = DESIGNS.find(d => 'granary' === d.structure);

  assert.ok(row, 'no design names granary');
  assert.strictEqual(row.id, '17');
  assert.deepStrictEqual(row.modes, [CF_MODE]);
  assert.ok(designsFor(CF_MODE).some(d => 'granary' === d.structure));
});

test('AND IT BUILDS THE SAME PAGES AS THE OTHER SIXTEEN', () => {
  const pages = Object.keys(granary).filter(p => p.endsWith('.html')).sort();
  const theirs = Object.keys(ledger).filter(p => p.endsWith('.html')).sort();

  assert.deepStrictEqual(pages, theirs);
});

test('AND THE STYLESHEET SURVIVED ITS OWN COMMENTS', () => {
  assert.ok(!CSS_RAW.includes('`'), 'there is a backtick in the stylesheet');
  assert.match(CSS, /\.granary-sack p\{/, 'the stylesheet stops before its last base rule');
});

test('AND ITS WORDMARK HAS A ROW OF ITS OWN', () => {
  const row = STRUCTURE_INK.granary;

  assert.ok(row, 'granary has no wordmark ink');
  assert.strictEqual(row.backdrop, '#2b2422', 'the backdrop is not the gate');
  assert.strictEqual(row.tile, '#6d1f36');

  /* THE REDS IN THE SET ARE PENNANT'S FLAG RED AND KILN'S TERRACOTTA. */
  assert.notStrictEqual(row.tile, STRUCTURE_INK.pennant.tile);
  assert.notStrictEqual(row.tile, STRUCTURE_INK.kiln.tile);
});

/* ===================================================================== */

section('THE SYMMETRY');

test('THE AXIS IS SET ONCE, ON THE BODY', () => {
  /* Sixteen structures are left-aligned. This is the only one where the
   * axis is the middle, and it is declared in one place so that
   * everything inherits it and the exceptions have to be written down. */
  assert.match(ruleFor('body'), /text-align:center/,
    'the page is not centred, which is the whole structure');

  for (const key of Object.keys(VOICES)) {
    if ('granary' === key) continue;

    const theirs = String(BUILT[key]['assets/site.css']).replace(/\/\*[\s\S]*?\*\//g, '');

    assert.ok(!/body\{[^}]*text-align:center/.test(theirs),
      `${key} is also centred, so granary is not the symmetrical one`);
  }
});

test('⚠ AND THE THREE EXCEPTIONS ARE THERE, EACH FOR A PAIRING', () => {
  /* They are not exceptions to the idea — they are what stops the idea
   * becoming a costume:
   *
   *   the header  both things a visitor reaches for belong at the two
   *               corners their thumbs are nearest
   *   the hours   a day on the left and a time on the right is a pair
   *               the eye reads across
   *   the form    a label centred over a full-width field floats in the
   *               middle of nothing */
  assert.match(ruleFor('.granary-gate__line'), /text-align:left/,
    'the header is centred, so the logo and the number stack in the middle');
  assert.match(ruleFor('.granary-hours'), /text-align:left/,
    'the hours are centred, so every row has a ragged gap of its own width');
  assert.match(ruleFor('.granary-form'), /text-align:left/,
    'the form labels are centred, so none of them belongs to a field');
});

test('⚠ AND THE BUTTON IS BACK ON THE AXIS', () => {
  /* THE FAULT THIS REPLACES. The Send button inherited the form's
   * left-alignment and sat hard against the left margin of a
   * symmetrical page.
   *
   *     THE EXCEPTIONS ARE FOR THINGS THAT BELONG TO SOMETHING ELSE.
   *     A LABEL BELONGS TO A FIELD. A BUTTON BELONGS TO THE PAGE. */
  const btn = ruleFor('.granary-form button');

  assert.match(btn, /display:block/);
  assert.match(btn, /margin:1rem auto 0/,
    'the button is not centred, so the one control on the page is off the axis');
});

/* ===================================================================== */

section('THE SILHOUETTE');

test('⚠ THERE ARE FOUR MEASURES AND THEY ARE ALL DIFFERENT', () => {
  /* THE WIDTH HAS TO VARY OR THE SHAPE IS JUST AN ALIGNMENT. Counting
   * DISTINCT values is the test; checking that a max-width exists would
   * pass a page where all four were 34rem, which is Meridian with the
   * text moved. */
  const root = ruleFor(':root');
  const widths = ['--gr-wide', '--gr-read', '--gr-list', '--gr-pinch']
    .map((name) => {
      const hit = root.match(new RegExp(`${name}:([\\d.]+)rem`));

      assert.ok(hit, `${name} is not declared as a rem value`);

      return Number(hit[1]);
    });

  assert.strictEqual(new Set(widths).size, 4,
    `the four measures are ${widths.join(', ')} — two of them are the same`);

  /* AND THEY ARE IN THE RIGHT ORDER: the services widest, the dividers
   * narrowest, the reading between. */
  const [wide, read, list, pinch] = widths;

  assert.ok(wide > list && list > read && read > pinch,
    `the measures are out of order: wide ${wide}, list ${list}, read ${read}, pinch ${pinch}`);
});

test('AND THE READING MEASURE IS THE NARROWEST PROSE IN THE SET', () => {
  /* Centred paragraphs are slower to read than ragged ones, because the
   * eye has to find a new starting point on every line. The width is not
   * a preference here, it is what makes the alignment survivable. */
  const read = Number(ruleFor(':root').match(/--gr-read:([\d.]+)rem/)[1]);

  assert.ok(read <= 36, `the centred reading measure is ${read}rem, which is too wide to centre`);
});

test('AND EVERY SECTION DECLARES WHICH WIDTH IT WANTS', () => {
  /* The silhouette is the SEQUENCE of widths. A page where every section
   * asked for the same one would render perfectly and be a centred
   * stack. */
  /* ⚠ THE SECTIONS ONLY, NOT EVERY BAY ON THE PAGE. The first version
   * counted all of them — and the header is always wide and the page
   * heading always list, so three distinct widths showed up even when
   * every section in the BODY asked for the same one. A mutant that
   * flattened the services and the address to the reading measure passed
   * it.
   *
   *     THE CHROME IS NOT THE SILHOUETTE. The shape is the sequence of
   *     widths the sections choose, and the furniture around them has
   *     no choice to make. */
  const kinds = [...HOME.matchAll(/<section class="granary-section[^"]*"[^>]*>\s*<div class="granary-bay([^"]*)"/g)]
    .map(m => (m[1].match(/granary-bay--(\w+)/) || [, 'read'])[1]);

  assert.ok(kinds.length >= 4, `the home page has ${kinds.length} sections, too few to have a shape`);
  assert.ok(new Set(kinds).size >= 3,
    `the home page's sections use ${new Set(kinds).size} of the four widths (${kinds.join(', ')}), which is not a silhouette`);
});

test('THE DIVIDER IS THE PINCH, NOT A FULL-BLEED BAND', () => {
  /* Every other structure's divider is full width; here that would be
   * the widest thing on a page whose widest thing is 56rem, and the
   * shape would be a stack again. */
  const sack = ruleFor('.granary-sack p');

  assert.match(sack, /max-width:var\(--gr-pinch\)/,
    'the divider is not at the narrowest measure');
  assert.match(sack, /border-top:2px solid/);
  assert.match(sack, /border-bottom:2px solid/);
  assert.ok(!/background/.test(ruleFor('.granary-sack')),
    'the divider is a full-bleed band, which is every other structure');
});

test('AND THE SILHOUETTE COLLAPSES WHERE THERE IS NO ROOM FOR IT', () => {
  /* There is nothing to vary between when the screen is narrower than
   * the narrowest of them. The centring stays, because centring costs
   * nothing at any width. */
  assert.match(CSS, /@media \(max-width:759px\)\{\s*:root\{--gr-wide:100%;--gr-read:100%;--gr-list:100%;--gr-pinch:100%\}/,
    'the four measures do not collapse on a phone');
});

test('AND THE YARDSTICK IS AN ELEMENT, BECAUSE A BORDER CANNOT BE SHORTER', () => {
  /* A centred line narrower than the heading above it cannot be drawn
   * with a border: a border is as wide as the thing it is on. */
  const y = ruleFor('.granary-yardstick');

  assert.match(y, /width:3rem/);
  assert.match(y, /margin:0 auto/);
  assert.ok(HOME.includes('<div class="granary-yardstick"></div>'),
    'no heading carries a yardstick');
});

/* ===================================================================== */

section('THE VOICE');

test('ITS LENGTH IS ITS OWN AND NO TWO VOICES SHARE ONE', () => {
  assert.strictEqual(granaryPrompt.WORDS.min, 520);
  assert.strictEqual(granaryPrompt.WORDS.max, 640);

  const maxes = [];

  for (const voice of Object.values(VOICES)) {
    const theirs = voice.WORDS || (voice.VOICE && voice.VOICE.words) || null;

    if (theirs) maxes.push(theirs.max);
  }

  assert.ok(maxes.length >= 17, 'a voice is missing its word budget');
  assert.strictEqual(new Set(maxes).size, maxes.length,
    'two voices have the same word budget');
});

test('AND THE HOME PAGE GOT ITS OWN NUMBERS TOO', () => {
  assert.ok(granaryPrompt.HOME, 'the home page has no lengths of its own');
  assert.notDeepStrictEqual(granaryPrompt.HOME, ledgerPrompt.HOME,
    'the home page lengths are Ledger\'s');
});

test('THE THREE HOME BRIEFS ARE ITS OWN AND NOBODY ELSE HAS THEM', () => {
  assert.strictEqual(granaryPrompt.HOME_JOBS.length, 3);

  const mine = granaryPrompt.HOME_JOBS.map(j => j.trim());

  assert.strictEqual(new Set(mine).size, 3, 'two of granary\'s three briefs are the same');

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('granary' === key) continue;

    for (const brief of voice.HOME_JOBS || []) {
      assert.ok(!mine.includes(String(brief).trim()),
        `granary repeats a brief from ${key}`);
    }
  }
});

test('⚠ A SHARE IN WORDS, NEVER A FIGURE', () => {
  /* A page about proportion wants to say "most of", "about half", "the
   * first twenty minutes" — and two of those three are fine while the
   * third is a measurement nobody made.
   *
   *     A FRACTION IS A SHAPE. A FIGURE IS A CLAIM. */
  const lines = granaryPrompt.LINES.join('\n');

  assert.match(lines, /SAY HOW THE WORK DIVIDES UP/);
  assert.match(lines, /Give a share in words/);
  assert.match(lines, /never as a number, a percentage, a fraction in digits, or an amount of time/);

  /* AND THE SHARE IS ABOUT THE WORK, NEVER ABOUT THE BUSINESS. "Most of
   * our work is emergencies" is a proportion and an advertisement. */
  assert.match(lines, /A share is about the work, never about the business/);

  /* AND THE SENTENCE-LENGTH RULE IS THE LAYOUT SPEAKING. */
  assert.match(lines, /set centred/);

  assert.ok(!/for example[,:]? ["“]/i.test(lines), 'the rules carry an example sentence');
});

test('AND THE COST BRIEF DIVIDES WITHOUT PRICING', () => {
  /* The one paragraph every other voice has had to avoid entirely,
   * because it cannot be written without either a figure or a dodge.
   *
   *     SAYING WHICH PART OF A JOB THE MONEY GOES ON IS NOT A PRICE. */
  const third = granaryPrompt.HOME_JOBS[2];

  assert.match(third, /Written as a division, never as an amount/);
  assert.match(third, /do not give any price, range, rate, call-out fee or figure of any kind/);
  assert.match(third, /do not say the work is good value or affordable/);
});

test('⚠ THE ABOUT HEADING NEEDS A NUMBER, AND THE FENCE IS THE POINT', () => {
  /* "Twenty years in Chicago" and "Four hundred boilers a year" both
   * satisfy the shape and both are the kind of claim this product does
   * not make.
   *
   *     A NUMBER THAT COUNTS THE WORK IS A FACT. A NUMBER THAT COUNTS
   *     THE COMPANY IS AN ADVERTISEMENT. */
  const mine = granaryPrompt.ABOUT_HEADING;

  assert.match(mine, /MUST CONTAIN A NUMBER WRITTEN AS A WORD/);
  assert.match(mine, /MUST count something about the work itself/);
  assert.match(mine, /MUST NOT use a digit/);
  assert.match(mine, /MUST NOT count years, customers, jobs done, staff, vans/);

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('granary' === key) continue;

    const theirs = voice.ABOUT_HEADING;

    if (!theirs) continue;

    assert.notStrictEqual(String(theirs).trim(), mine.trim(),
      `granary's about heading is ${key}'s`);
    assert.ok(!/MUST CONTAIN A NUMBER WRITTEN AS A WORD/.test(theirs),
      `${key} also asks for a number`);
  }
});

test('AND THE TWO DIVIDERS ASK FOR THE LONGEST PART AND THE SHORTEST', () => {
  const [first, second] = granaryPrompt.GRANARY_VOICE.extras;

  assert.deepStrictEqual(
    granaryPrompt.GRANARY_VOICE.extras.map(e => e.key),
    ['firstBreak', 'secondBreak']);

  assert.match(first.brief, /takes the longest and that a customer never sees/);
  assert.match(second.brief, /over almost at once/);
  assert.match(second.brief, /must not repeat any noun from the line above/);

  /* ⚠ THE FIRST ONE IS A TRAP AND THE BRIEF SAYS SO. "The part nobody
   * sees" invites "the care we take", which is an adjective wearing a
   * noun's clothes. */
  assert.match(first.brief, /never an attitude or a quality such as care, attention or thoroughness/);
});

test('AND THE DIVIDERS KEEP THE NUMBER RULE', () => {
  /* These two lines are a proportion stated as a pair, which is the one
   * place a figure would slip in looking like information. */
  const note = granaryPrompt.GRANARY_VOICE.extrasNote;

  assert.match(note, /EXEMPT FROM THE NO-MARKETING-REGISTER RULE/);
  assert.match(note, /NOT from the rule against figures/);
});

test('AND IT DOES NOT RECITE THE SIX SERVICES IN A SENTENCE', () => {
  assert.strictEqual(granaryPrompt.GRANARY_VOICE.namesServices, false);
});

test('AND IT EXPORTS THE SAME SECTIONS AND STANCES AS LEDGER', () => {
  assert.deepStrictEqual(granaryPrompt.SECTIONS, ledgerPrompt.SECTIONS);
  assert.deepStrictEqual(granaryPrompt.STANCES, ledgerPrompt.STANCES);
  assert.strictEqual(granaryPrompt.stanceFor, ledgerPrompt.stanceFor);
  assert.strictEqual(granaryPrompt.spellingFor, ledgerPrompt.spellingFor);
});

test('AND BOTH PROMPT BUILDERS RETURN A SYSTEM AND A USER', () => {
  const svc = granaryPrompt.servicePagePrompt({
    business: SITE().business,
    service: { name: 'drain cleaning', slug: 'drain-cleaning' },
    areas: ['Chicago'],
  });

  assert.strictEqual(typeof svc.system, 'string');
  assert.ok(svc.system.includes('SAY HOW THE WORK DIVIDES UP'),
    'the service prompt lost granary\'s own rules');

  const home = granaryPrompt.homePagePrompt({
    business: SITE().business, services: SITE().services, areas: ['Chicago'],
  });

  assert.strictEqual(typeof home.system, 'string');
  assert.strictEqual(typeof home.user, 'string');
});

/* ===================================================================== */

section('THE NAMESPACE');

test('EVERY CLASS IT USES IS ITS OWN', () => {
  const classes = new Set();

  for (const match of allOf(granary).matchAll(/class="([^"]+)"/g)) {
    for (const name of match[1].split(/\s+/)) if (name) classes.add(name);
  }

  for (const name of classes) {
    assert.ok(name.startsWith('granary-'), `${name} is not in granary's namespace`);
  }

  assert.ok(classes.size > 15, 'suspiciously few classes; did the markup render?');
});

test('AND EVERY RULE IN THE STYLESHEET IS TOO', () => {
  const ALLOWED = new Set([
    '*', 'body', 'h1', 'h2', 'h3', 'p', 'a', 'img', ':root', 'h1,h2,h3',
  ]);

  const selectors = CSS.split('}')
    .map(block => block.split('{')[0].trim())
    .filter(Boolean)
    .filter(s => !s.startsWith('@'));

  for (const selector of selectors) {
    if (ALLOWED.has(selector)) continue;

    for (const part of selector.split(',')) {
      assert.ok(/\.granary-/.test(part), `${part.trim()} is not scoped to granary`);
    }
  }
});

test('THE THREE IDS ARE GRANARY\'S OWN AND APPEAR ONCE', () => {
  for (const id of ['floor', 'bins', 'gateway']) {
    const count = (HOME.match(new RegExp(`id="${id}"`, 'g')) || []).length;

    assert.strictEqual(count, 1, `#${id} appears ${count} times on the home page`);
  }

  /* ⚠ "gate" IS THIS STRUCTURE'S HEADER CLASS, so the address id is
   * "gateway". A class and an id are two namespaces and the collision
   * would be harmless, but a reader of the markup would have to work
   * that out and the second word costs nothing. */
  assert.ok(!/id="gate"/.test(HOME));
  assert.match(HOME, /class="granary-gate"/);

  for (const key of Object.keys(VOICES)) {
    if ('granary' === key) continue;

    const theirs = String(BUILT[key]['index.html']);

    for (const id of ['floor', 'bins', 'gateway']) {
      assert.ok(!theirs.includes(`id="${id}"`), `${key} also uses #${id}`);
    }
  }
});

test('AND THE FORM FIELD IDS ARE GRANARY\'S OWN', () => {
  for (const id of ['grn', 'grp', 'gre', 'grm']) {
    assert.ok(CONTACT.includes(`id="${id}"`), `the form has no #${id}`);
    assert.ok(CONTACT.includes(`for="${id}"`), `#${id} has no label`);
  }

  for (const key of Object.keys(VOICES)) {
    if ('granary' === key) continue;

    assert.ok(!String(BUILT[key]['contact/index.html']).includes('id="grm"'),
      `${key} also uses #grm`);
  }
});

/* ===================================================================== */

section('WHAT A STRUCTURE DOES NOT OWN');

test('THE RING, THE SCHEMA AND THE CANONICAL ARE THE SITE\'S, NOT THE LAYOUT\'S', () => {
  assert.match(SERVICE, /rel="canonical" href="https:\/\/the-chicago-plumber\.9-x\.org\/drain-cleaning\/"/);
  assert.match(HOME, /"@type":"Plumber"/,
    'the home page lost its business schema, or the trade stopped narrowing it');
  assert.match(SERVICE, /"@type":"Service"/);
  assert.match(SERVICE, /granary-onward/, 'the service page has no ring');
  assert.match(HOME, /dK3xP9mQ2vR7nL4tY8wZ/, 'the Search Console tag is gone');
});

test('AND THE LEGAL PAGES AND 404 STILL RENDER IN THIS STYLESHEET', () => {
  assert.match(LEGAL, /class="granary-/);
  assert.match(NOTFOUND, /class="granary-/);
  assert.match(LEGAL, /assets\/site\.css/);
  assert.match(NOTFOUND, /assets\/site\.css/);
});

test('AND NOTHING IT RENDERS LEAKS AN HTML COMMENT', () => {
  for (const { path, html } of PAGES) {
    assert.ok(!/<!--(?!\[if)/.test(html), `${path} ships an HTML comment`);
  }
});

/* ===================================================================== */

console.log(`\n  ${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
