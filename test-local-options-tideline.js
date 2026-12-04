// test-local-options-tideline.js
//
// The sixteenth structure, and the only one whose content hangs from the
// bottom.
//
// WHAT THIS SUITE IS GUARDING. All sixteen are served as assets/site.css
// to different sites built by the same code. The failure it exists for is
// not a crash — it is a page that renders perfectly with a stylesheet
// written for one of the other fifteen, where every selector misses,
// nothing throws, and the site goes out as unstyled text.
//
//     A STYLESHEET AND ITS MARKUP ARE ONE CHOICE, NOT TWO.
//
// ⚠ TWO OF THE TESTS BELOW EXIST BECAUSE OF FAULTS THAT ONLY A RULER
// FOUND. Both pages rendered, neither threw, and one of them looked
// deliberate:
//
//   1  THE BOTTOM ALIGNMENT NEVER FIRED. min-height was 12rem and every
//      section on the home page measured 348 to 437 pixels, so flex-end
//      had nothing to push and the air above was 2.2rem of padding. The
//      stylesheet's own comment called the flex "the whole structure".
//
//          A PROPERTY THAT ONLY APPEARS WHEN A SECTION IS SHORT, ON A
//          PAGE WHERE NO SECTION IS EVER SHORT, IS NOT A PROPERTY.
//
//   2  EVERY SECTION HAD A DIFFERENT LEFT EDGE. The holds measured 1056,
//      994, 512 and 397 pixels wide, each centred on its own section —
//      because an auto margin on the cross axis cancels stretch, so a
//      flex item with margin:0 auto is sized to its content and centred.
//      The screenshot showed a ragged page and explained nothing.
//
// WHAT IS NEW WITH THE SIXTEENTH: fifteen structures are top-aligned,
// every one of them. A band fills downward, a card fills downward, a cell
// fills downward, a step fills downward. Here a section leaves its space
// at the TOP and rests on a heavy rule.
//
//   node test-local-options-tideline.js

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
};

const tidelinePrompt = VOICES.tideline;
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
    aboutHeading: 'Where a patch stops holding in Chicago',
    about: ['First.', 'Second.'],
    firstBreak: 'A seized stop tap is worth saving',
    secondBreak: 'Never rebuild the same cartridge twice',
  },
  now: new Date('2026-11-20T00:00:00Z'),
  ...over,
});

const BUILT = {};
for (const key of Object.keys(VOICES)) BUILT[key] = renderSite(SITE({ structure: key }));

const tideline = BUILT.tideline;
const ledger = BUILT.ledger;

const allOf = files => Object.entries(files)
  .filter(([path]) => path.endsWith('.html') || path.endsWith('.css'))
  .map(([, body]) => String(body)).join('\n');

const CSS_RAW = String(tideline['assets/site.css']);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');

const HOME = String(tideline['index.html']);
const SERVICE = String(tideline['drain-cleaning/index.html']);
const CONTACT = String(tideline['contact/index.html']);
const LEGAL = String(tideline['privacy-policy/index.html']);
const NOTFOUND = String(tideline['404.html']);

/* ANCHORED AT THE START OF A LINE — Lattice's suite learned that a
 * selector is a substring of every selector that ends with it. */
const ruleFor = (selector) => {
  const at = CSS.search(new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\{`));

  if (-1 === at) return '';

  const open = CSS.indexOf('{', at);

  return CSS.slice(CSS.indexOf(selector, at), CSS.indexOf('}', open) + 1);
};

const PAGES = Object.entries(tideline)
  .filter(([path]) => path.endsWith('.html'))
  .map(([path, body]) => ({ path, html: String(body) }));

/* ===================================================================== */

section('IT IS A STRUCTURE AT ALL');

test('IT IS REGISTERED IN BOTH HALVES AND OFFERED IN THE THIRD', () => {
  assert.ok(STRUCTURES.tideline, 'tideline is not in theme.js');
  assert.ok(structureKeys().includes('tideline'), 'tideline is not in structures.js');

  const parts = structureFor('tideline');

  assert.strictEqual(typeof parts.pages.homePage, 'function');
  assert.strictEqual(typeof parts.prompt.servicePagePrompt, 'function');

  const row = DESIGNS.find(d => 'tideline' === d.structure);

  assert.ok(row, 'no design names tideline');
  assert.strictEqual(row.id, '16');
  assert.deepStrictEqual(row.modes, [CF_MODE]);
  assert.ok(designsFor(CF_MODE).some(d => 'tideline' === d.structure));
});

test('AND IT BUILDS THE SAME PAGES AS THE OTHER FIFTEEN', () => {
  const pages = Object.keys(tideline).filter(p => p.endsWith('.html')).sort();
  const theirs = Object.keys(ledger).filter(p => p.endsWith('.html')).sort();

  assert.deepStrictEqual(pages, theirs);
});

test('AND THE STYLESHEET SURVIVED ITS OWN COMMENTS', () => {
  assert.ok(!CSS_RAW.includes('`'), 'there is a backtick in the stylesheet');
  assert.match(CSS, /\.tideline-slack p\{/, 'the stylesheet stops before its last base rule');
});

test('AND ITS WORDMARK HAS A ROW OF ITS OWN', () => {
  const row = STRUCTURE_INK.tideline;

  assert.ok(row, 'tideline has no wordmark ink');
  assert.strictEqual(row.backdrop, '#1f2238', 'the backdrop is not the strand');
  assert.strictEqual(row.tile, '#3b3f9e');

  /* THE BLUES IN THE SET ARE BEACON'S DARK NAVY SURFACE AND LATTICE'S
   * BRIGHT MID-BLUE. An indigo is neither, and the table should not drift
   * into either of them. */
  assert.notStrictEqual(row.tile, STRUCTURE_INK.beacon.tile);
  assert.notStrictEqual(row.tile, STRUCTURE_INK.lattice.tile);
});

/* ===================================================================== */

section('THE TIDE MARK, WHICH IS TWO MECHANISMS AND NOT ONE');

test('⚠ THE AIR IS ASYMMETRIC PADDING, BECAUSE THAT IS WHAT ALWAYS FIRES', () => {
  /* THE FAULT THIS REPLACES. The first version put 2.2rem above and
   * 1.2rem below and leaned on flex-end for the rest — and flex-end never
   * fired, because every section on the home page measured 348 to 437
   * pixels against a 192-pixel min-height.
   *
   *     A PROPERTY THAT ONLY APPEARS WHEN A SECTION IS SHORT, ON A PAGE
   *     WHERE NO SECTION IS EVER SHORT, IS NOT A PROPERTY.
   *
   * THE RATIO IS THE TEST. Any pair of numbers renders; only a large one
   * puts visible air above the writing. */
  const mark = ruleFor('.tideline-mark');
  const pad = mark.match(/padding:clamp\(([\d.]+)rem,[^)]+\) 0 ([\d.]+)rem/);

  assert.ok(pad, 'the mark has no padding this test can read');

  const above = Number(pad[1]);
  const below = Number(pad[2]);

  assert.ok(above / below >= 2.5,
    `the padding is ${above}rem above and ${below}rem below, which is not a tide mark`);
});

test('AND THE FLEX IS STILL THERE, FOR THE PAGES WHERE A SECTION IS SHORT', () => {
  /* It is not decoration either. A 404, a short legal section or a trade
   * with one thin paragraph DOES fall under the min-height, and on those
   * pages flex-end is the only thing holding the writing down on its
   * rule. Two mechanisms, two cases, both named. */
  const mark = ruleFor('.tideline-mark');

  assert.match(mark, /display:flex/);
  assert.match(mark, /flex-direction:column/,
    'justify-content on a row would push sideways, not down');
  assert.match(mark, /justify-content:flex-end/);
  assert.match(mark, /min-height:var\(--td-reach\)/,
    'without a min-height there is never any space to push into');
});

test('AND THE SERVICES ARE WHERE THE FLEX CAN BE SEEN WORKING', () => {
  /* A name and one line is genuinely shorter than 4.6rem, so each service
   * really does sit down on its own rule with air above it — the page's
   * move at one tenth the size, and the only place on an ordinary page
   * where the mechanism is visible. */
  const item = ruleFor('.tideline-catch li');

  assert.match(item, /justify-content:flex-end/);
  assert.match(item, /min-height:4\.6rem/);
  assert.match(item, /border-bottom:1px solid/, 'a service has no line to sit on');
});

test('⚠ AND EVERY SECTION STARTS AT THE SAME LEFT EDGE', () => {
  /* THE FAULT THIS REPLACES, and it is the one a screenshot showed
   * without explaining. The holds measured 1056, 994, 512 and 397 pixels
   * wide, each centred on its own section, because AN AUTO MARGIN ON THE
   * CROSS AXIS CANCELS STRETCH: a flex item with margin:0 auto is sized
   * to its content and centred.
   *
   *     THE RULE THAT CENTRES A BLOCK IS THE RULE THAT STOPS A FLEX
   *     ITEM FILLING ITS LINE.
   *
   * width:100% gives the auto margins no free space to absorb. */
  assert.match(CSS, /\.tideline-swell > \.tideline-hold,\s*\n?\.tideline-mark > \.tideline-hold\{width:100%\}/,
    'the holds inside the flex sections have no width, so each shrinks to its content');
});

test('THE PAGE HEADING SITS ON A MARK TOO', () => {
  /* The structure is that writing rests on a line. An h1 exempted from
   * that starts the page one section late and reads as a masthead from
   * some other layout. */
  const swell = ruleFor('.tideline-swell');

  assert.match(swell, /border-bottom:var\(--td-mark\) solid/);
  assert.match(swell, /justify-content:flex-end/);
});

test('AND THE DIVIDER IS THE ONE THING WITH NO RULE UNDER IT', () => {
  /* That is what makes the marks either side of it read as marks. A
   * divider given a tide line of its own would be a seventh section. */
  const slack = ruleFor('.tideline-slack');

  assert.ok(slack, 'there is no divider');
  assert.ok(!/border-bottom/.test(slack), 'the divider has a rule of its own');
  assert.ok(!/border/.test(slack), 'the divider has a border of some kind');
});

test('AND THE LAST BLOCK IN A MARK HAS NO TRAILING MARGIN', () => {
  /* A trailing margin under the final paragraph would float the writing a
   * few pixels above its own rule, which is the one thing this structure
   * cannot afford. */
  assert.match(CSS, /\.tideline-mark > :last-child\{margin-bottom:0\}/,
    'the last paragraph floats above the line it is meant to rest on');
});

test('EVERY PAGE ENDS ON THE DEEP MARK', () => {
  /* A page that ended on a pale rule would stop rather than finish. The
   * last mark on every page is the deep one and the footer carries on
   * from it. */
  for (const { path, html } of PAGES) {
    const marks = html.match(/<section class="tideline-mark[^"]*"/g) || [];

    assert.ok(marks.length, `${path} has no marks`);
    assert.ok(marks[marks.length - 1].includes('tideline-mark--deep'),
      `${path} ends on a pale rule`);
  }
});

/* ===================================================================== */

section('THE VOICE');

test('ITS LENGTH IS ITS OWN AND NO TWO VOICES SHARE ONE', () => {
  assert.strictEqual(tidelinePrompt.WORDS.min, 710);
  assert.strictEqual(tidelinePrompt.WORDS.max, 880);

  const maxes = [];

  for (const voice of Object.values(VOICES)) {
    const theirs = voice.WORDS || (voice.VOICE && voice.VOICE.words) || null;

    if (theirs) maxes.push(theirs.max);
  }

  assert.ok(maxes.length >= 16, 'a voice is missing its word budget');
  assert.strictEqual(new Set(maxes).size, maxes.length,
    'two voices have the same word budget');
});

test('AND THE HOME PAGE GOT ITS OWN NUMBERS TOO', () => {
  assert.ok(tidelinePrompt.HOME, 'the home page has no lengths of its own');
  assert.notDeepStrictEqual(tidelinePrompt.HOME, ledgerPrompt.HOME,
    'the home page lengths are Ledger\'s');
});

test('THE THREE HOME BRIEFS ARE ITS OWN AND NOBODY ELSE HAS THEM', () => {
  assert.strictEqual(tidelinePrompt.HOME_JOBS.length, 3);

  const mine = tidelinePrompt.HOME_JOBS.map(j => j.trim());

  assert.strictEqual(new Set(mine).size, 3, 'two of tideline\'s three briefs are the same');

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('tideline' === key) continue;

    for (const brief of voice.HOME_JOBS || []) {
      assert.ok(!mine.includes(String(brief).trim()),
        `tideline repeats a brief from ${key}`);
    }
  }
});

test('⚠ THE THRESHOLD MAY BE DESCRIBED AND NEVER APPLIED', () => {
  /* A page about the point where a repair becomes a replacement is one
   * sentence from telling somebody their boiler needs replacing — which
   * is a diagnosis of a thing nobody has looked at, made by a web page.
   *
   *     DESCRIBE THE LINE. NEVER PLACE THE READER ON ONE SIDE OF IT. */
  const lines = tidelinePrompt.LINES.join('\n');

  assert.match(lines, /WRITE ABOUT THE POINT WHERE ONE ANSWER BECOMES ANOTHER/);
  assert.match(lines, /Describe the line\. Never place the reader on one side of it/);
  assert.match(lines, /Do not tell them what their own situation needs/);
  assert.match(lines, /No urgency/);
  assert.match(lines, /do not use the words urgent, emergency or immediately/i);

  assert.ok(!/for example[,:]? ["“]/i.test(lines), 'the rules carry an example sentence');
});

test('⚠ AND IT IS NEITHER MERIDIAN NOR COMPASS', () => {
  /*   meridian  two things a customer confuses, held apart
   *   compass   where this business's work stops
   *   tideline  the point at which one answer turns into the other
   *
   * Meridian's two things stay two things. Compass's edge is around the
   * business. This one is a line inside the JOB, and it moves. */
  const mine = tidelinePrompt.LINES.join('\n').toLowerCase();

  assert.ok(/point where one answer becomes another/.test(mine));
  assert.ok(!/name one thing it does not/.test(mine),
    'tideline has taken compass\'s exclusion rule');

  for (const key of ['meridian', 'compass']) {
    const theirs = (VOICES[key].LINES || []).join('\n').toLowerCase();

    assert.ok(!/point where one answer becomes another/.test(theirs),
      `${key} now asks for a threshold too, so one of the two is redundant`);
  }
});

test('⚠ THE ABOUT HEADING ENDS WITH THE TOWN, WHICH IS ATLAS MIRRORED', () => {
  /* Atlas begins with the town so the page can be read down one edge;
   * this ends with it, so every heading arrives at the same place — which
   * is what a tide mark does. The two cannot both be satisfied unless the
   * heading is the town and nothing else, which the length floor
   * prevents. */
  const mine = tidelinePrompt.ABOUT_HEADING;

  assert.match(mine, /MUST END WITH THE NAME OF THE TOWN/);
  assert.match(mine, /with no word after it of any kind/);
  assert.match(mine, /MUST be at least four words long/);
  assert.match(mine, /MUST NOT begin with the town/);

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('tideline' === key) continue;

    const theirs = voice.ABOUT_HEADING;

    if (!theirs) continue;

    assert.notStrictEqual(String(theirs).trim(), mine.trim(),
      `tideline's about heading is ${key}'s`);
    assert.ok(!/MUST END WITH THE NAME OF THE TOWN/.test(theirs),
      `${key} also ends with the town`);
  }
});

test('AND THE TWO DIVIDERS ASK FOR WHAT IS WORTH FIXING AND WHAT IS NOT', () => {
  const [first, second] = tidelinePrompt.TIDELINE_VOICE.extras;

  assert.deepStrictEqual(
    tidelinePrompt.TIDELINE_VOICE.extras.map(e => e.key),
    ['firstBreak', 'secondBreak']);

  assert.match(first.brief, /nearly always worth repairing rather than replacing/);
  assert.match(second.brief, /not worth repairing a second time/);
  assert.match(second.brief, /must not repeat any noun from the line above/);

  /* ⚠ AND THE SECOND ONE CARRIES THE BODY RULE WITH IT, because a
   * nine-word strapline naming a thing not worth fixing twice is exactly
   * where a diagnosis would hide. */
  assert.match(second.brief, /must not say or imply that the reader’s own one needs replacing/);
});

test('AND THE DIVIDERS ARE EXEMPT FROM ONE RULE AND HELD TO THE OTHER', () => {
  const note = tidelinePrompt.TIDELINE_VOICE.extrasNote;

  assert.match(note, /EXEMPT FROM THE NO-MARKETING-REGISTER RULE/);
  assert.match(note, /NOT from the rule against placing the reader on one side of a line/);
});

test('AND IT DOES NOT RECITE THE SIX SERVICES IN A SENTENCE', () => {
  assert.strictEqual(tidelinePrompt.TIDELINE_VOICE.namesServices, false);
});

test('AND IT EXPORTS THE SAME SECTIONS AND STANCES AS LEDGER', () => {
  assert.deepStrictEqual(tidelinePrompt.SECTIONS, ledgerPrompt.SECTIONS);
  assert.deepStrictEqual(tidelinePrompt.STANCES, ledgerPrompt.STANCES);
  assert.strictEqual(tidelinePrompt.stanceFor, ledgerPrompt.stanceFor);
  assert.strictEqual(tidelinePrompt.spellingFor, ledgerPrompt.spellingFor);
});

test('AND BOTH PROMPT BUILDERS RETURN A SYSTEM AND A USER', () => {
  const svc = tidelinePrompt.servicePagePrompt({
    business: SITE().business,
    service: { name: 'drain cleaning', slug: 'drain-cleaning' },
    areas: ['Chicago'],
  });

  assert.strictEqual(typeof svc.system, 'string');
  assert.ok(svc.system.includes('WRITE ABOUT THE POINT WHERE ONE ANSWER BECOMES ANOTHER'),
    'the service prompt lost tideline\'s own rules');

  const home = tidelinePrompt.homePagePrompt({
    business: SITE().business, services: SITE().services, areas: ['Chicago'],
  });

  assert.strictEqual(typeof home.system, 'string');
  assert.strictEqual(typeof home.user, 'string');
});

/* ===================================================================== */

section('THE NAMESPACE');

test('EVERY CLASS IT USES IS ITS OWN', () => {
  const classes = new Set();

  for (const match of allOf(tideline).matchAll(/class="([^"]+)"/g)) {
    for (const name of match[1].split(/\s+/)) if (name) classes.add(name);
  }

  for (const name of classes) {
    assert.ok(name.startsWith('tideline-'), `${name} is not in tideline's namespace`);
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
      assert.ok(/\.tideline-/.test(part), `${part.trim()} is not scoped to tideline`);
    }
  }
});

test('THE THREE IDS ARE TIDELINE\'S OWN AND APPEAR ONCE', () => {
  for (const id of ['shore', 'haul', 'berth']) {
    const count = (HOME.match(new RegExp(`id="${id}"`, 'g')) || []).length;

    assert.strictEqual(count, 1, `#${id} appears ${count} times on the home page`);
  }

  /* ⚠ "reach" IS HARBOR'S ID AND IT IS A SHORE WORD, which is the kind of
   * collision a coastal vocabulary walks into. It is used here as a
   * custom property, which is namespaced and therefore free. */
  assert.ok(!/id="reach"/.test(HOME), 'tideline has taken harbor\'s id');
  assert.match(CSS, /--td-reach:/);

  for (const key of Object.keys(VOICES)) {
    if ('tideline' === key) continue;

    const theirs = String(BUILT[key]['index.html']);

    for (const id of ['shore', 'haul', 'berth']) {
      assert.ok(!theirs.includes(`id="${id}"`), `${key} also uses #${id}`);
    }
  }
});

test('AND THE FORM FIELD IDS ARE TIDELINE\'S OWN', () => {
  for (const id of ['tdn', 'tdp', 'tde', 'tdm']) {
    assert.ok(CONTACT.includes(`id="${id}"`), `the form has no #${id}`);
    assert.ok(CONTACT.includes(`for="${id}"`), `#${id} has no label`);
  }

  for (const key of Object.keys(VOICES)) {
    if ('tideline' === key) continue;

    assert.ok(!String(BUILT[key]['contact/index.html']).includes('id="tdm"'),
      `${key} also uses #tdm`);
  }
});

/* ===================================================================== */

section('WHAT A STRUCTURE DOES NOT OWN');

test('THE RING, THE SCHEMA AND THE CANONICAL ARE THE SITE\'S, NOT THE LAYOUT\'S', () => {
  assert.match(SERVICE, /rel="canonical" href="https:\/\/the-chicago-plumber\.9-x\.org\/drain-cleaning\/"/);
  assert.match(HOME, /"@type":"Plumber"/,
    'the home page lost its business schema, or the trade stopped narrowing it');
  assert.match(SERVICE, /"@type":"Service"/);
  assert.match(SERVICE, /tideline-onward/, 'the service page has no ring');
  assert.match(HOME, /dK3xP9mQ2vR7nL4tY8wZ/, 'the Search Console tag is gone');
});

test('AND THE LEGAL PAGES AND 404 STILL RENDER IN THIS STYLESHEET', () => {
  assert.match(LEGAL, /class="tideline-/);
  assert.match(NOTFOUND, /class="tideline-/);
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
