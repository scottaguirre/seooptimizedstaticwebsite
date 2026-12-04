// test-local-options-kiln.js
//
// The eleventh structure, and the first laid in a bond.
//
// WHAT THIS SUITE IS GUARDING. All eleven are served as assets/site.css to
// different sites built by the same code. The failure it exists for is not
// a crash — it is a page that renders perfectly with a stylesheet written
// for one of the other ten, where every selector misses, nothing throws,
// and the site goes out as unstyled text.
//
//     A STYLESHEET AND ITS MARKUP ARE ONE CHOICE, NOT TWO.
//
// AND WHAT IS NEW WITH THE ELEVENTH, IN TWO PARTS:
//
//   the bond   The services are equal blocks and every second row is half
//              a block out of step. Beacon's tiles, Orchard's grid and
//              Forge's run are all grids, whose defining property is that
//              their columns line up. A bond is a grid that deliberately
//              does not.
//   the table  Four structures set seven days and seven times as a table
//              and not one has a caption, a thead or a colgroup. This one
//              does — the only page in the set whose one piece of tabular
//              data is marked up properly rather than as rows in a box.
//
// THE BOND IS FIVE COLUMNS, AND THE OBVIOUS VERSION IS WRONG. Two equal
// columns with a 50% left margin on alternate rows pushes the right-hand
// block half a block off the page: either it overflows, or the wall clips
// it and the structure eats its own text. Five tracks with blocks spanning
// two leaves exactly one track of air per row, and THAT is the half block.
//
//     THE AIR HAS TO BE IN THE GRID, NOT PAST THE END OF IT.
//
//   node test-local-options-kiln.js

'use strict';

const assert = require('assert');

const { renderSite } = require('./utils/localOptions/render/renderSite');
const { structureFor, structureKeys } = require('./utils/localOptions/render/structures');
const { STRUCTURES } = require('./utils/localOptions/render/theme');
const { DESIGNS, designsFor, CF_MODE } = require('./utils/localOptions/designs');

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
};

const kilnPrompt = VOICES.kiln;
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
    aboutHeading: 'Cast iron under Chicago',
    about: ['First.', 'Second.'],
    firstBreak: 'Lead pipe older than the house',
    secondBreak: 'A wax seal lasts one lifting',
  },
  now: new Date('2026-11-20T00:00:00Z'),
  ...over,
});

const BUILT = {};
for (const key of Object.keys(VOICES)) BUILT[key] = renderSite(SITE({ structure: key }));

const kiln = BUILT.kiln;
const ledger = BUILT.ledger;

const allOf = files => Object.entries(files)
  .filter(([path]) => path.endsWith('.html') || path.endsWith('.css'))
  .map(([, body]) => String(body)).join('\n');

/* THE STYLESHEET WITHOUT ITS COMMENTS — the rules a suite forbids are
 * quoted in the comments explaining their removal, so a raw search matches
 * the account of the bug rather than the bug. Lantern's suite learned this. */
const CSS_RAW = String(kiln['assets/site.css']);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');

const HOME = String(kiln['index.html']);
const SERVICE = String(kiln['drain-cleaning/index.html']);
const CONTACT = String(kiln['contact/index.html']);
const LEGAL = String(kiln['privacy-policy/index.html']);
const NOTFOUND = String(kiln['404.html']);

const ruleFor = (selector) => {
  const at = CSS.indexOf(`${selector}{`);

  return -1 === at ? '' : CSS.slice(at, CSS.indexOf('}', at) + 1);
};

/* ===================================================================== */

section('IT IS A STRUCTURE AT ALL');

test('IT IS REGISTERED IN BOTH HALVES AND OFFERED IN THE THIRD', () => {
  assert.ok(STRUCTURES.kiln, 'kiln is not in theme.js');
  assert.ok(structureKeys().includes('kiln'), 'kiln is not in structures.js');

  const parts = structureFor('kiln');

  assert.strictEqual(typeof parts.pages.homePage, 'function');
  assert.strictEqual(typeof parts.prompt.servicePagePrompt, 'function');

  const row = DESIGNS.find(d => 'kiln' === d.structure);

  assert.ok(row, 'no design names kiln');
  assert.strictEqual(row.id, '11');
  assert.deepStrictEqual(row.modes, [CF_MODE]);
  assert.ok(designsFor(CF_MODE).some(d => 'kiln' === d.structure));
});

test('AND IT BUILDS THE SAME PAGES AS THE OTHER TEN', () => {
  const pages = Object.keys(kiln).filter(p => p.endsWith('.html')).sort();
  const theirs = Object.keys(ledger).filter(p => p.endsWith('.html')).sort();

  assert.deepStrictEqual(pages, theirs);
});

test('AND THE STYLESHEET SURVIVED ITS OWN COMMENTS', () => {
  /* A backtick inside a CSS comment ends the template literal. Eight times
   * in this project, twice on 20 November. */
  assert.ok(!CSS_RAW.includes('`'), 'there is a backtick in the stylesheet');
  assert.match(CSS, /\.kiln-hearth\{/, 'the stylesheet stops before its last rule');
});

/* ===================================================================== */

section('THE BOND, WHICH IS THE WHOLE STRUCTURE');

test('THE WALL IS FIVE TRACKS AND THE BLOCKS SPAN TWO', () => {
  /* ⚠ THE OBVIOUS VERSION IS WRONG AND THIS IS WHY THE NUMBER IS FIVE.
   * Two equal columns with a 50% margin on alternate rows pushes the
   * right-hand block half a block off the page. Five tracks with blocks
   * spanning two leaves exactly ONE TRACK OF AIR per row, and that single
   * track is the half block.
   *
   *     THE AIR HAS TO BE IN THE GRID, NOT PAST THE END OF IT. */
  assert.match(CSS, /\.kiln-wall\{grid-template-columns:repeat\(5,1fr\)/,
    'the wall is not five tracks, so the bond has nowhere to put its air');
  assert.match(CSS, /\.kiln-brick\{grid-column:span 2\}/,
    'the blocks do not span two tracks');
});

test('AND EVERY SECOND ROW STARTS ONE TRACK OVER', () => {
  assert.match(CSS, /\.kiln-brick:nth-child\(4n\+3\)\{grid-column:2 \/ span 2\}/,
    'nothing is offset, so the wall is a grid');
});

test('AND THE OFFSET IS A FORMULA, NOT A LIST OF SIX', () => {
  /* Six services today is not a promise about six for ever. A rule naming
   * :nth-child(3) and :nth-child(4) would be correct now and silently
   * wrong the first time the count changed. */
  assert.ok(!/nth-child\(3\)/.test(CSS), 'the bond names a specific block');
  assert.ok(!/nth-child\(4\)[^n]/.test(CSS), 'the bond names a specific block');
});

test('AND NOTHING CLIPS THE WALL, WHICH WOULD EAT THE TEXT', () => {
  /* The version that offsets past the end of the grid has to hide the
   * overhang, and the overhang is a block with a service name in it. */
  assert.ok(!/\.kiln-wall\{[^}]*overflow:hidden/.test(CSS),
    'the wall clips its own blocks');
});

test('AND THE RENDERER NUMBERS NOTHING, SO THE PATTERN HAS ONE HOME', () => {
  /* ⚠ A renderer that numbered the blocks itself would be a second home
   * for the bond, and the two would disagree the first time the count
   * changed. There is also no counter anywhere in this structure. */
  const fs = require('fs');
  const path = require('path');
  const dir = path.join(__dirname, 'utils', 'localOptions', 'render', 'kiln');

  for (const file of ['chrome.js', 'pages.js']) {
    const src = fs.readFileSync(path.join(dir, file), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');

    assert.ok(!/\blet\s+\w+\s*=\s*0\b/.test(src), `${file} declares a counter`);
    assert.ok(!/nth|offset|bond/i.test(src), `${file} knows about the bond`);
  }

  /* AND EVERY BLOCK IS THE SAME MARKUP. */
  const bricks = HOME.match(/<li class="kiln-brick">/g) || [];

  assert.strictEqual(bricks.length, 6, 'the blocks are not all the same markup');
});

test('AND A SECOND WHOLE SITE IS BYTE-FOR-BYTE THE FIRST', () => {
  const again = renderSite(SITE({ structure: 'kiln' }));

  for (const path of Object.keys(kiln)) {
    assert.strictEqual(String(again[path]), String(kiln[path]),
      `${path} differs on the second render`);
  }
});

/* ===================================================================== */

section('THE TABLE, MARKED UP AS A TABLE');

test('THE HOURS HAVE A CAPTION, A THEAD AND A COLGROUP', () => {
  /* ⚠ FOUR STRUCTURES SET THIS DATA AS A TABLE AND NONE HAS ANY OF THE
   * THREE. They are what the elements are for, and this is the one page in
   * the set whose one piece of tabular data is marked up properly. */
  for (const tag of ['<caption>', '<colgroup>', '<thead>']) {
    assert.ok(HOME.includes(tag), `the hours table has no ${tag}`);

    for (const [key, files] of Object.entries(BUILT)) {
      if ('kiln' === key) continue;

      assert.ok(!allOf(files).includes(tag),
        `${tag} is not kiln's own — ${key} uses it too`);
    }
  }
});

test('AND THE CAPTION IS NOT THE HEADING SAID TWICE', () => {
  /* The slab above already says "When we are open" in an h2. The caption
   * says what the TABLE is, which is what a screen reader announces on
   * entering one. They are allowed to differ, and here they do. */
  assert.ok(HOME.includes('<h2>When we are open</h2>'), 'the slab lost its heading');
  assert.ok(HOME.includes('<caption>Opening hours</caption>'),
    'the table has no caption of its own');
});

test('AND THE DAYS ARE ROW HEADINGS, NOT CELLS', () => {
  assert.match(HOME, /<th scope="row">Monday<\/th>/,
    'the day is a cell rather than the row\'s heading');
  assert.match(HOME, /<th scope="col">Day<\/th>/,
    'the column headings are not headings');
});

test('AND A 24-HOUR SITE IS NOT OFFERED A MESSAGE SERVICE', () => {
  const { ALL_DAY } = require('./utils/localOptions/render/common');
  const always = renderSite(SITE({
    structure: 'kiln',
    hours: SITE().hours.map(h => ({ ...h, open: ALL_DAY })),
  }));

  assert.ok(!String(always['index.html']).includes('Outside these hours'));
  assert.ok(HOME.includes('Outside these hours'),
    'a site with real opening hours lost the note');
  assert.strictEqual(ALL_DAY, 'Open 24 hours');
});

/* ===================================================================== */

section('NOTHING OF ANOTHER STRUCTURE LEAKS IN');

test('EVERY CLASS AND EVERY PROPERTY IS KILN\'S OWN', () => {
  const built = allOf(kiln);

  for (const [key, structure] of Object.entries(STRUCTURES)) {
    if ('kiln' === key) continue;

    /* ⚠ AS A CLASS OR A SELECTOR, NOT AS A SUBSTRING. A bare
     * includes() reported that this structure carries ember- — because
     * Forge's accent variable is --fg-ember-ink, and "ember-" is inside
     * it. A prefix that is a word inside another structure's variable
     * name is a false positive that gets a real test deleted. */
    const used = new RegExp(`(?:class="[^"]*|\\.)\\b${structure.prefix}`);

    assert.ok(!used.test(built),
      `kiln's pages carry ${structure.prefix}, which belongs to ${key}`);
  }

  for (const vars of ['--lg-', '--bn-', '--av-', '--qy-', '--hb-', '--at-',
    '--oc-', '--fg-', '--ln-', '--md-']) {
    assert.ok(!built.includes(vars), `kiln's stylesheet reads ${vars}`);
  }
});

test('AND NO OTHER STRUCTURE PICKS UP KILN\'S', () => {
  for (const [key, files] of Object.entries(BUILT)) {
    if ('kiln' === key) continue;

    assert.ok(!allOf(files).includes('kiln-'), `${key} carries kiln- classes`);
    assert.ok(!allOf(files).includes('--kl-'), `${key} reads kiln's properties`);
  }
});

test('AND ITS IDS AND FIELD IDS ARE ITS OWN', () => {
  const { MAIN_ID, TRADES_ID, WHERE_ID } = require('./utils/localOptions/render/kiln/chrome');

  for (const id of [MAIN_ID, TRADES_ID, WHERE_ID, 'kn', 'kp', 'ke', 'km']) {
    for (const [key, files] of Object.entries(BUILT)) {
      if ('kiln' === key) continue;

      assert.ok(!allOf(files).includes(`id="${id}"`),
        `kiln's id "${id}" is already ${key}'s`);
    }
  }

  for (const id of ['kn', 'kp', 'ke', 'km']) {
    assert.ok(CONTACT.includes(`id="${id}"`), `the form has no ${id} field`);
  }
});

test('AND ITS CLASS VOCABULARY IS NOT THE OTHER TEN\'S NOUNS', () => {
  /* ⚠ A NEW PREFIX ON THE SAME WORDS IS ONE FILE WITH FIND-AND-REPLACE RUN
   * OVER IT. This one is a bricklayer's: rim, seal, routes, court, lintel,
   * face, slab, wall, brick, tally, scorch, ground, order, hearth. */
  for (const word of ['-bar"', '-plate', '-row', '-grid', '-foot', '-pane',
    '-crown', '-glass', '-leaf', '-index']) {
    assert.ok(!HOME.includes(`kiln${word}`),
      `kiln reuses "${word}", so its markup reads as a rename`);
  }

  for (const own of ['kiln-rim', 'kiln-lintel', 'kiln-wall', 'kiln-brick', 'kiln-hearth']) {
    assert.ok(HOME.includes(own), `${own} is missing`);
  }
});

/* ===================================================================== */

section('THE PAGE ITSELF');

test('EVERY PAGE CARRIES THE STYLESHEET, THE ICON AND A CANONICAL', () => {
  for (const [path, body] of Object.entries(kiln)) {
    if (!path.endsWith('.html')) continue;

    const html = String(body);

    assert.match(html, /rel="stylesheet"/, `${path} has no stylesheet`);
    assert.match(html, /rel="icon"/, `${path} has no favicon`);
    assert.match(html, /rel="canonical"/, `${path} has no canonical`);
    assert.match(html, /google-site-verification/, `${path} lost the Search Console tag`);
  }
});

test('AND ALL SIX SERVICES ARE IN THE WALL, TWO OF THEM LINKED', () => {
  const { HOME_BODY_LINKS } = require('./utils/localOptions/render/shape');
  const from = HOME.indexOf('kiln-wall');
  const run = HOME.slice(from, HOME.indexOf('</ul>', from));

  for (const slug of SLUGS) {
    assert.ok(HOME.includes(slug.replace(/-/g, ' ')), `${slug} is missing`);
  }

  assert.strictEqual((run.match(/<a href="/g) || []).length, HOME_BODY_LINKS);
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
  assert.ok(!LEGAL.includes('kiln-face'), 'a privacy policy has a hero photograph');
  assert.ok(!LEGAL.includes('application/ld+json'),
    'a privacy policy is marked up as a business');
});

test('AND THE FIRST MENTION OF THE BUSINESS LINKS HOME', () => {
  assert.match(SERVICE, /<a href="\.\.\/">The Chicago Plumber<\/a>/,
    'the first mention on a service page is not linked home');
});

/* ===================================================================== */

section('THE VOICE, WHICH IS THE OTHER HALF OF A STRUCTURE');

test('ITS LENGTH IS A DISTINCT PAIR', () => {
  const mine = `${kilnPrompt.WORDS.min}-${kilnPrompt.WORDS.max}`;

  for (const [key, mod] of Object.entries(VOICES)) {
    if ('kiln' === key) continue;

    assert.notStrictEqual(mine, `${mod.WORDS.min}-${mod.WORDS.max}`,
      `kiln's length is ${key}'s, exactly`);
  }
});

test('AND ITS HOME-PAGE BUDGET IS SET TOO, WHICH BEACON FORGOT', () => {
  assert.notDeepStrictEqual(kilnPrompt.HOME, ledgerPrompt.HOME);
});

test('AND ITS ABOUT HEADING ASKS FOR A MATERIAL, AND ONLY ONE', () => {
  for (const [key, mod] of Object.entries(VOICES)) {
    if ('kiln' === key) continue;

    assert.notStrictEqual(kilnPrompt.ABOUT_HEADING, mod.ABOUT_HEADING,
      `kiln's about heading is ${key}'s, word for word`);
  }

  assert.match(kilnPrompt.ABOUT_HEADING, /name exactly\s+one material/);

  /* ⚠ AND IT FORBIDS TWO, which is what keeps it clear of Meridian. "Copper
   * And Plastic In <town>" is Meridian's shape wearing a material. */
  assert.match(kilnPrompt.ABOUT_HEADING, /MUST NOT name two materials/);
  assert.match(VOICES.meridian.ABOUT_HEADING, /name TWO/);
});

test('AND ITS MATERIAL RULE FORBIDS THE CATCH-ALL NOUNS', () => {
  /* ⚠ "Be specific about materials" produces prose that names a material
   * once per page. Requiring it in EVERY paragraph, and banning the words
   * that let a model avoid choosing, is what actually moves it. */
  const lines = kilnPrompt.LINES.join(' ');

  assert.match(lines, /NAME THE MATERIAL/);
  assert.match(lines, /unit, system, component, element, solution or material/);
  assert.match(lines, /Never say one material is better/);
});

test('AND NOT ONE OF ITS THREE HOME BRIEFS IS ANOTHER VOICE\'S', () => {
  const others = Object.entries(VOICES)
    .filter(([key]) => 'kiln' !== key)
    .flatMap(([, mod]) => mod.HOME_JOBS || []);

  assert.strictEqual(kilnPrompt.HOME_JOBS.length, 3);

  for (const brief of kilnPrompt.HOME_JOBS) {
    assert.ok(!others.includes(brief), 'a home brief is copied from another voice');
  }
});

test('AND ITS TWO DIVIDER BRIEFS DIFFER FROM EACH OTHER AND THE REST', () => {
  const [first, second] = kilnPrompt.KILN_VOICE.extras;

  assert.strictEqual(first.key, 'firstBreak');
  assert.strictEqual(second.key, 'secondBreak');
  assert.match(second.brief, /must not repeat any noun/);
  assert.notStrictEqual(first.brief, second.brief);

  for (const [key, mod] of Object.entries(VOICES)) {
    if ('kiln' === key) continue;

    const voice = Object.values(mod).find(v => v && v.extras);

    for (const one of (voice || {}).extras || []) {
      assert.notStrictEqual(first.brief, one.brief, `the first break is ${key}'s`);
      assert.notStrictEqual(second.brief, one.brief, `the second break is ${key}'s`);
    }
  }
});

test('AND THE MARKETING EXEMPTION IS STATED, NOT ASSUMED', () => {
  assert.match(kilnPrompt.KILN_VOICE.extrasNote, /EXEMPT/);
  assert.match(kilnPrompt.KILN_VOICE.extrasNote, /no superlative/);
});

test('AND IT RE-EXPORTS THE SECTIONS RATHER THAN INVENTING ITS OWN', () => {
  assert.strictEqual(kilnPrompt.SECTIONS, ledgerPrompt.SECTIONS);
  assert.strictEqual(kilnPrompt.STANCES, ledgerPrompt.STANCES);
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
