// test-local-options-meridian.js
//
// The tenth structure, and the first that is a column rather than a page.
//
// WHAT THIS SUITE IS GUARDING. All ten are served as assets/site.css to
// different sites built by the same code. The failure it exists for is not
// a crash — it is a page that renders perfectly with a stylesheet written
// for one of the other nine, where every selector misses, nothing throws,
// and the site goes out as unstyled text.
//
//     A STYLESHEET AND ITS MARKUP ARE ONE CHOICE, NOT TWO.
//
// AND WHAT IS NEW WITH THE TENTH: IT LEAVES THE SIDES EMPTY.
//
// Every one of the nine fills the window. This one puts a 34rem measure on
// the centre line and wastes the rest, which is the first thing a reader
// notices and the whole of why it reads as a different kind of site.
//
// TWO FAULTS THIS FILE WAS WRITTEN AFTER, AND A THIRD IN THE BUILD:
//
//   the headings  `.meridian-block > h2` was written before block() grew
//                 its .meridian-leaf wrapper, so the heading became a
//                 GRANDCHILD and every section heading on every page
//                 silently stopped being centred — while the lede beneath
//                 it still was. Nothing threw. The page looked
//                 half-finished in one direction only.
//   the leaders   The note sat to the right of the dots with nowrap and an
//                 ellipsis, which is how a contents page sets a page
//                 NUMBER. A service blurb is eight words, so in a 34rem
//                 column all six came out cut off mid-sentence.
//   the backtick  A backtick inside a CSS comment, quoting the selector
//                 the comment was about, ended the template literal and
//                 took theme.js down with "block is not defined". The
//                 eighth time in this project.
//
//     TWO OF THE THREE WERE A SELECTOR THAT HAD STOPPED MATCHING.
//     A RULE THAT MISSES IS NOT AN ERROR IN ANY TOOL.
//
//   node test-local-options-meridian.js

'use strict';

const assert = require('assert');

const { renderSite } = require('./utils/localOptions/render/renderSite');
const { structureFor, structureKeys } = require('./utils/localOptions/render/structures');
const { STRUCTURES } = require('./utils/localOptions/render/theme');
const { DESIGNS, designsFor, CF_MODE } = require('./utils/localOptions/designs');

const VOICE_MODULES = {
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
};

const meridianPrompt = VOICE_MODULES.meridian;
const ledgerPrompt = VOICE_MODULES.ledger;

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
    blurb: 'A line about it that runs on for a while, as a real one does.',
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
    aboutHeading: 'Blockages and replacements in Chicago',
    about: ['First.', 'Second.'],
    firstBreak: 'A slow drain and a blocked one',
    secondBreak: 'Rodding a line that needs relining',
  },
  now: new Date('2026-11-20T00:00:00Z'),
  ...over,
});

const BUILT = {};
for (const key of Object.keys(VOICE_MODULES)) {
  BUILT[key] = renderSite(SITE({ structure: key }));
}

const meridian = BUILT.meridian;
const ledger = BUILT.ledger;

const allOf = files => Object.entries(files)
  .filter(([path]) => path.endsWith('.html') || path.endsWith('.css'))
  .map(([, body]) => String(body)).join('\n');

/* ⚠ THE STYLESHEET WITHOUT ITS COMMENTS. The rules this suite forbids are
 * quoted in the comments explaining why they were removed, so a test that
 * searches the raw file matches the ACCOUNT of the bug rather than the bug.
 * test-local-options-lantern.js learned this the same night. */
const CSS_RAW = String(meridian['assets/site.css']);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');

const HOME = String(meridian['index.html']);
const SERVICE = String(meridian['drain-cleaning/index.html']);
const CONTACT = String(meridian['contact/index.html']);
const LEGAL = String(meridian['privacy-policy/index.html']);
const NOTFOUND = String(meridian['404.html']);

const ruleFor = (selector) => {
  const at = CSS.indexOf(`${selector}{`);

  return -1 === at ? '' : CSS.slice(at, CSS.indexOf('}', at) + 1);
};

/* ===================================================================== */

section('IT IS A STRUCTURE AT ALL');

test('IT IS REGISTERED IN BOTH HALVES AND OFFERED IN THE THIRD', () => {
  assert.ok(STRUCTURES.meridian, 'meridian is not in theme.js');
  assert.ok(structureKeys().includes('meridian'), 'meridian is not in structures.js');

  const parts = structureFor('meridian');

  assert.strictEqual(typeof parts.pages.homePage, 'function');
  assert.strictEqual(typeof parts.prompt.servicePagePrompt, 'function');

  const row = DESIGNS.find(d => 'meridian' === d.structure);

  assert.ok(row, 'no design names meridian');
  assert.strictEqual(row.id, '10');
  assert.deepStrictEqual(row.modes, [CF_MODE]);
  assert.ok(designsFor(CF_MODE).some(d => 'meridian' === d.structure));
});

test('AND IT BUILDS THE SAME PAGES AS THE OTHER NINE', () => {
  const pages = Object.keys(meridian).filter(p => p.endsWith('.html')).sort();
  const theirs = Object.keys(ledger).filter(p => p.endsWith('.html')).sort();

  assert.deepStrictEqual(pages, theirs);
});

test('AND THE WHOLE STYLESHEET SURVIVED ITS OWN COMMENTS', () => {
  /* ⚠ A BACKTICK INSIDE A CSS COMMENT, quoting the selector the comment
   * was about, ended the template literal and took theme.js down with
   * "block is not defined". The eighth time in this project; the second
   * time on 20 November.
   *
   *     node --check CATCHES IT, AND ONLY IF SOMEBODY RUNS IT. This
   *     asserts the stylesheet is whole from the other end. */
  assert.ok(!CSS_RAW.includes('`'),
    'there is a backtick in the stylesheet, which ends the template literal');
  assert.ok(CSS_RAW.length > 3000, 'the stylesheet is truncated');
  assert.match(CSS, /\.meridian-colophon\{/,
    'the stylesheet stops before its last rule, so it was cut short');
});

/* ===================================================================== */

section('THE COLUMN, WHICH IS THE WHOLE STRUCTURE');

test('EVERYTHING IS INSIDE ONE NARROW MEASURE', () => {
  assert.match(ruleFor('.meridian-leaf'), /max-width:var\(--md-measure\)/,
    'there is no measure');
  assert.match(CSS, /--md-measure:\s*34rem/, 'the measure is not the narrow one');

  /* AND EVERY SECTION USES IT. A block that forgot the wrapper would be
   * full-width on a page whose whole idea is that nothing is. */
  const blocks = (HOME.match(/<section class="meridian-block/g) || []).length;
  const leaves = (HOME.match(/<div class="meridian-leaf">/g) || []).length;

  assert.ok(blocks >= 4, 'the home page has almost no blocks');
  assert.ok(leaves >= blocks, 'a block is missing its measure');
});

test('AND THE HEADINGS ARE CENTRED, WHICH IS A GRANDCHILD SELECTOR', () => {
  /* ⚠ THE FAULT. `.meridian-block > h2` was written before block() grew
   * its wrapper. The heading became a grandchild, the rule stopped
   * matching, and every section heading on every page silently stopped
   * being centred while the lede beneath it still was.
   *
   *     A RULE THAT MISSES IS NOT AN ERROR IN ANY TOOL. */
  assert.ok(!/\.meridian-block > h2/.test(CSS),
    'the heading rule is a direct-child selector and the heading is a grandchild');
  assert.match(CSS, /\.meridian-block \.meridian-leaf > h2\{[^}]*text-align:center/,
    'the section headings are not centred');
});

test('AND THE PHOTOGRAPH IS INSET, NOT BLED', () => {
  /* Quarry and Forge give it a full-width band, Lantern the whole window.
   * This one gives it 34rem and a caption, like a plate in a book. */
  /* ⚠ ASSERTED AS NESTING, NOT AS "A LEAF APPEARS SOMEWHERE ABOVE".
   * The first version searched backwards for the nearest .meridian-leaf
   * and found the one belonging to the masthead — so taking the wrapper
   * off the plate entirely, which bleeds the photograph to the window and
   * destroys the structure's whole idea, left this test green.
   *
   *     ON A PAGE WHERE EVERY SECTION IS WRAPPED, "THERE IS A WRAPPER
   *     EARLIER IN THE DOCUMENT" IS TRUE OF EVERYTHING. */
  const main = HOME.slice(HOME.indexOf('<main'));

  assert.ok(main.includes('<figure class="meridian-cut">'), 'there is no plate');
  assert.match(main, /<div class="meridian-leaf">\s*<figure class="meridian-cut">/,
    'the photograph is not wrapped in the measure, so it bleeds to the window');
  assert.match(main, /<figcaption>/, 'the plate has no caption');
});

test('AND THERE IS NO COUNTER ANYWHERE IN THE STRUCTURE', () => {
  /* ⚠ FORGE CYCLES TINTS AND ORCHARD ALTERNATES SIDES, so both carry a
   * counter that must not escape a page. This structure's rhythm is the
   * measure, which never changes — so the safest state is the one there is
   * none of, and that is a property worth asserting rather than assuming. */
  const fs = require('fs');
  const path = require('path');
  const dir = path.join(__dirname, 'utils', 'localOptions', 'render', 'meridian');

  for (const file of ['chrome.js', 'pages.js']) {
    const src = fs.readFileSync(path.join(dir, file), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');

    assert.ok(!/\blet\s+\w+\s*=\s*0\b/.test(src),
      `${file} declares a counter, which can leak between pages`);
  }
});

test('AND A SECOND WHOLE SITE IS BYTE-FOR-BYTE THE FIRST', () => {
  const again = renderSite(SITE({ structure: 'meridian' }));

  for (const path of Object.keys(meridian)) {
    assert.strictEqual(String(again[path]), String(meridian[path]),
      `${path} differs on the second render`);
  }
});

/* ===================================================================== */

section('THE INDEX, AND THE LEADER THAT POINTED AT A SENTENCE');

test('THE SERVICES ARE AN INDEX WITH DOTTED LEADERS', () => {
  assert.match(HOME, /<ul class="meridian-index">/, 'the services are not an index');
  assert.match(ruleFor('.meridian-entry__lead'), /border-bottom:1px dotted/,
    'there is no leader');
});

test('AND THE LEADER IS A BORDER, NOT TYPED FULL STOPS', () => {
  /* Typed leaders break the moment a name wraps, and six service names of
   * unknown length are exactly the case where one will. */
  assert.ok(!/\.\.\.\./.test(HOME), 'the leaders are typed full stops');
  assert.match(HOME, /meridian-entry__lead" aria-hidden="true"/,
    'the leader is not hidden from a screen reader');
});

test('AND THE NOTE IS NOT TRUNCATED, BECAUSE IT IS A SENTENCE', () => {
  /* ⚠ THE FAULT. The note sat to the right of the dots with nowrap and an
   * ellipsis — which is how a contents page sets a page NUMBER, three
   * characters wide. A service blurb is eight words, so in a 34rem column
   * every one of the six came out cut off mid-sentence.
   *
   *     A LEADER POINTS AT SOMETHING SHORT. IF THE THING ON THE RIGHT
   *     IS A SENTENCE, THE LEADER IS THE WRONG SHAPE. */
  const said = ruleFor('.meridian-entry__said');

  assert.ok(!/text-overflow:\s*ellipsis/.test(said),
    'the service note is truncated with an ellipsis');
  assert.ok(!/white-space:\s*nowrap/.test(said),
    'the service note cannot wrap, so it will be cut off');

  /* AND IT IS OUTSIDE THE FLEX ROW, which is what lets it wrap at all.
   *
   * ⚠ ASSERTED BY NESTING, NOT BY PROXIMITY. The first version looked for
   * the two class names within eighty characters of each other — which
   * they are either way, because the row closes in between. Distance is
   * not containment, and a test that confuses them passes for the layout
   * it was written to catch. */
  const entryAt = HOME.indexOf('<span class="meridian-entry">');
  const saidAt = HOME.indexOf('meridian-entry__said', entryAt);
  const between = HOME.slice(HOME.indexOf('meridian-entry__lead', entryAt), saidAt);

  assert.ok((between.match(/<\/span>/g) || []).length >= 2,
    'the note is still inside the leader row, so it cannot wrap');
  assert.match(said, /display:block/,
    'the note is still a flex item on the baseline');
});

test('AND ALL SIX ARE THERE WITH ONLY TWO LINKED IN THE BODY', () => {
  const { HOME_BODY_LINKS } = require('./utils/localOptions/render/shape');
  const from = HOME.indexOf('meridian-index');
  const run = HOME.slice(from, HOME.indexOf('</ul>', from));

  for (const slug of SLUGS) {
    assert.ok(HOME.includes(slug.replace(/-/g, ' ')), `${slug} is missing`);
  }

  assert.strictEqual((run.match(/<a href="/g) || []).length, HOME_BODY_LINKS);
});

/* ===================================================================== */

section('THE TAGS, WHICH ARE NOT THE OTHER NINE\'S');

test('IT USES THREE ELEMENTS NO OTHER STRUCTURE USES', () => {
  /* ⚠ EDWIN, 20 November: *"vary the tags so when google sees the html it
   * wont look like they all are a copy of each other."* Each one is used
   * because it is right here, not for the sake of being different. */
  /* ⚠ figcaption, NOT small — CORRECTED BY THE TEST ITSELF. The first
   * version claimed <small>, and Lantern's crown already uses one for the
   * word "Call" above the phone number. Meridian's genuinely exclusive
   * three are hgroup, hr and figcaption: it is the only structure that
   * captions its photograph, because it is the only one that sets it as a
   * plate in a column.
   *
   *     A CLAIM OF EXCLUSIVITY IS CHECKABLE, SO IT SHOULD BE CHECKED
   *     RATHER THAN WRITTEN DOWN AND BELIEVED. */
  for (const tag of ['<hgroup', '<hr ', '<figcaption']) {
    assert.ok(allOf(meridian).includes(tag), `meridian does not use ${tag}`);

    for (const [key, files] of Object.entries(BUILT)) {
      if ('meridian' === key) continue;

      assert.ok(!allOf(files).includes(tag),
        `${tag} is not meridian's own — ${key} uses it too`);
    }
  }
});

test('AND THE DIVIDER IS AN hr WITH ITS TEXT IN THE MARKUP', () => {
  /* An hr is a void element, so the line is `content: attr(data-line)` —
   * which reads the DOCUMENT. A string typed into the stylesheet would be
   * one line of copy identical on every site this builds. */
  assert.match(HOME, /<hr class="meridian-rule" data-line="/,
    'the divider is not an hr carrying its own line');
  assert.match(ruleFor('.meridian-rule::before'), /content:attr\(data-line\)/,
    'the divider line is not read from the markup');
  assert.ok(HOME.includes('data-line="A slow drain and a blocked one"'),
    'the divider line from the copy is not in the page');
});

test('AND ITS CLASS VOCABULARY IS NOT THE OTHER NINE\'S NOUNS', () => {
  /* ⚠ A NEW PREFIX ON THE SAME WORDS IS ONE FILE WITH FIND-AND-REPLACE RUN
   * OVER IT. This one is a printer's vocabulary: brow, stamp, ways, leaf,
   * cut, block, index, almanac, chart, note, colophon. */
  for (const word of ['-bar"', '-plate', '-row', '-grid', '-foot', '-pane', '-crown', '-glass']) {
    assert.ok(!HOME.includes(`meridian${word}`),
      `meridian reuses "${word}", so its markup reads as a rename`);
  }

  for (const own of ['meridian-brow', 'meridian-leaf', 'meridian-index', 'meridian-colophon']) {
    assert.ok(HOME.includes(own), `${own} is missing`);
  }
});

/* ===================================================================== */

section('NOTHING OF ANOTHER STRUCTURE LEAKS IN');

test('EVERY CLASS AND EVERY PROPERTY IS MERIDIAN\'S OWN', () => {
  const built = allOf(meridian);

  for (const [key, structure] of Object.entries(STRUCTURES)) {
    if ('meridian' === key) continue;

    /* ⚠ AS A CLASS OR A SELECTOR, NOT AS A SUBSTRING. A bare
     * includes() reported that this structure carries ember- — because
     * Forge's accent variable is --fg-ember-ink, and "ember-" is inside
     * it. A prefix that is a word inside another structure's variable
     * name is a false positive that gets a real test deleted. */
    const used = new RegExp(`(?:class="[^"]*|\\.)\\b${structure.prefix}`);

    assert.ok(!used.test(built),
      `meridian's pages carry ${structure.prefix}, which belongs to ${key}`);
  }

  for (const vars of ['--lg-', '--bn-', '--av-', '--qy-', '--hb-', '--at-', '--oc-', '--fg-', '--ln-']) {
    assert.ok(!built.includes(vars), `meridian's stylesheet reads ${vars}`);
  }
});

test('AND NO OTHER STRUCTURE PICKS UP MERIDIAN\'S', () => {
  for (const [key, files] of Object.entries(BUILT)) {
    if ('meridian' === key) continue;

    assert.ok(!allOf(files).includes('meridian-'), `${key} carries meridian- classes`);
    assert.ok(!allOf(files).includes('--md-'), `${key} reads meridian's properties`);
  }
});

test('AND ITS IDS AND FIELD IDS ARE ITS OWN', () => {
  const { MAIN_ID, TRADES_ID, WHERE_ID } = require('./utils/localOptions/render/meridian/chrome');

  for (const id of [MAIN_ID, TRADES_ID, WHERE_ID, 'mdn', 'mdp', 'mde', 'mdm']) {
    for (const [key, files] of Object.entries(BUILT)) {
      if ('meridian' === key) continue;

      assert.ok(!allOf(files).includes(`id="${id}"`),
        `meridian's id "${id}" is already ${key}'s`);
    }
  }

  /* ⚠ THREE LETTERS, because every two-letter pair starting with m is
   * already Atlas's. A near-miss nobody notices is the whole failure. */
  for (const id of ['mdn', 'mdp', 'mde', 'mdm']) {
    assert.ok(CONTACT.includes(`id="${id}"`), `the form has no ${id} field`);
  }
});

/* ===================================================================== */

section('THE PAGE ITSELF');

test('EVERY PAGE CARRIES THE STYLESHEET, THE ICON AND A CANONICAL', () => {
  for (const [path, body] of Object.entries(meridian)) {
    if (!path.endsWith('.html')) continue;

    const html = String(body);

    assert.match(html, /rel="stylesheet"/, `${path} has no stylesheet`);
    assert.match(html, /rel="icon"/, `${path} has no favicon`);
    assert.match(html, /rel="canonical"/, `${path} has no canonical`);
    assert.match(html, /google-site-verification/, `${path} lost the Search Console tag`);
  }
});

test('AND THE TITLE IN THE HEAD IS THE PAGE TITLE, NOT THE MASTHEAD', () => {
  /* ⚠ chrome.js HAS A FUNCTION CALLED title() AND document() TAKES AN
   * ARGUMENT CALLED title. The destructure renames one of them, and
   * getting that wrong puts the masthead markup in the <title> element or
   * leaves it empty. */
  assert.match(HOME, /<title>The Chicago Plumber<\/title>/,
    'the head title is wrong, which is the title()/title collision');
  assert.match(SERVICE, /<title>A title<\/title>/);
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
  assert.ok(!LEGAL.includes('meridian-cut'), 'a privacy policy has a hero photograph');
  assert.ok(!LEGAL.includes('application/ld+json'),
    'a privacy policy is marked up as a business');
});

test('AND THE FIRST MENTION OF THE BUSINESS LINKS HOME', () => {
  assert.match(SERVICE, /<a href="\.\.\/">The Chicago Plumber<\/a>/,
    'the first mention on a service page is not linked home');
});

test('AND A 24-HOUR SITE IS NOT OFFERED A MESSAGE SERVICE', () => {
  const { ALL_DAY } = require('./utils/localOptions/render/common');
  const always = renderSite(SITE({
    structure: 'meridian',
    hours: SITE().hours.map(h => ({ ...h, open: ALL_DAY })),
  }));

  assert.ok(!String(always['index.html']).includes('Outside these hours'));
  assert.ok(HOME.includes('Outside these hours'),
    'a site with real opening hours lost the note');
  assert.strictEqual(ALL_DAY, 'Open 24 hours');
});

/* ===================================================================== */

section('THE VOICE, WHICH IS THE OTHER HALF OF A STRUCTURE');

test('ITS LENGTH IS A DISTINCT PAIR, WHICH IS THE PROPERTY THAT SCALES', () => {
  /* ⚠ FORGE'S SUITE ASSERTS IT IS THE SHORTEST AND LANTERN'S THAT IT IS
   * THE LONGEST. With twenty layouts coming, "unique extreme" is a
   * property only two files can ever have — and a test that can only pass
   * for two of twenty is a test the other eighteen get written around.
   *
   * What every voice must have is a DISTINCT PAIR. */
  const mine = `${meridianPrompt.WORDS.min}-${meridianPrompt.WORDS.max}`;

  for (const [key, mod] of Object.entries(VOICE_MODULES)) {
    if ('meridian' === key) continue;

    assert.notStrictEqual(mine, `${mod.WORDS.min}-${mod.WORDS.max}`,
      `meridian's length is ${key}'s, exactly`);
  }
});

test('AND ITS HOME-PAGE BUDGET IS SET TOO, WHICH BEACON FORGOT', () => {
  /* Beacon's first version set only the service-page budget, so its home
   * page came out exactly as long as Ledger's. A setting read in two
   * places has to be passed to both. */
  assert.notDeepStrictEqual(meridianPrompt.HOME, ledgerPrompt.HOME);
});

test('AND ITS ABOUT HEADING ASKS FOR TWO THINGS, WHICH NO OTHER DOES', () => {
  for (const [key, mod] of Object.entries(VOICE_MODULES)) {
    if ('meridian' === key) continue;

    assert.notStrictEqual(meridianPrompt.ABOUT_HEADING, mod.ABOUT_HEADING,
      `meridian's about heading is ${key}'s, word for word`);
  }

  assert.match(meridianPrompt.ABOUT_HEADING, /name TWO/);

  /* AND THE DICTATION IS BANNED BY NAME. The obvious bad output is two
   * bare nouns joined by "and", which is the brief doing nothing. */
  assert.match(meridianPrompt.ABOUT_HEADING, /two bare nouns joined by and/);
});

test('AND NOT ONE OF ITS THREE HOME BRIEFS IS ANOTHER VOICE\'S', () => {
  const others = Object.entries(VOICE_MODULES)
    .filter(([key]) => 'meridian' !== key)
    .flatMap(([, mod]) => mod.HOME_JOBS || []);

  assert.strictEqual(meridianPrompt.HOME_JOBS.length, 3);

  for (const brief of meridianPrompt.HOME_JOBS) {
    assert.ok(!others.includes(brief), 'a home brief is copied from another voice');
  }
});

test('AND ITS COMPARATIVE RULE FORBIDS THE STRAW MAN AND THE RIVAL', () => {
  /* ⚠ A VOICE BUILT ON CONTRAST IS ONE SENTENCE FROM DISPARAGEMENT. Two
   * floors, both stated: the thing contrasted must be plausible, and the
   * contrast is never with another business. */
  const lines = meridianPrompt.LINES.join(' ');

  assert.ok(/EXPLAIN BY CONTRAST/.test(lines),
    'the comparative rule is missing, so this is a voice with no idea');
  assert.match(lines, /straw man/i);
  assert.match(lines, /Do not contrast this business with other businesses/);
});

test('AND ITS TWO DIVIDER BRIEFS DIFFER FROM EACH OTHER AND THE REST', () => {
  const [first, second] = meridianPrompt.MERIDIAN_VOICE.extras;

  assert.strictEqual(first.key, 'firstBreak');
  assert.strictEqual(second.key, 'secondBreak');
  assert.match(second.brief, /must not repeat any noun/);
  assert.notStrictEqual(first.brief, second.brief);

  for (const [key, mod] of Object.entries(VOICE_MODULES)) {
    if ('meridian' === key) continue;

    const voice = Object.values(mod).find(v => v && v.extras);

    for (const one of (voice || {}).extras || []) {
      assert.notStrictEqual(first.brief, one.brief, `the first break is ${key}'s`);
      assert.notStrictEqual(second.brief, one.brief, `the second break is ${key}'s`);
    }
  }
});

test('AND THE MARKETING EXEMPTION IS STATED, NOT ASSUMED', () => {
  assert.match(meridianPrompt.MERIDIAN_VOICE.extrasNote, /EXEMPT/);
  assert.match(meridianPrompt.MERIDIAN_VOICE.extrasNote, /no superlative/);
});

test('AND IT RE-EXPORTS THE SECTIONS RATHER THAN INVENTING ITS OWN', () => {
  assert.strictEqual(meridianPrompt.SECTIONS, ledgerPrompt.SECTIONS);
  assert.strictEqual(meridianPrompt.STANCES, ledgerPrompt.STANCES);
});

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
