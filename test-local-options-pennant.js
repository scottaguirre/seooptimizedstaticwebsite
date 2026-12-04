// test-local-options-pennant.js
//
// The twelfth structure, and the only one that sets its prose in columns.
//
// WHAT THIS SUITE IS GUARDING. All twelve are served as assets/site.css to
// different sites built by the same code. The failure it exists for is not
// a crash — it is a page that renders perfectly with a stylesheet written
// for one of the other eleven, where every selector misses, nothing throws,
// and the site goes out as unstyled text.
//
//     A STYLESHEET AND ITS MARKUP ARE ONE CHOICE, NOT TWO.
//
// AND WHAT IS NEW WITH THE TWELFTH:
//
//   the flow    Two columns. Harbor and Atlas put a fixed rail BESIDE the
//               reading, but the reading itself is one column; Meridian
//               narrows that column and leaves the sides empty. This is
//               the only structure where a paragraph can end at the foot
//               of the screen and carry on at the top.
//   the tags    abbr, wbr and tfoot, and all three are solutions to the
//               narrow measure rather than decoration. A tag chosen only
//               to be different is worse markup wearing a disguise.
//   the voice   REPORTED, and it is the only one of the twelve that
//               forbids the first person in the BODY rather than only in
//               the headings.
//
// ⚠ THREE OF THE TESTS BELOW EXIST BECAUSE OF FAULTS THE SCREENSHOTS
// FOUND AND NOTHING ELSE WOULD HAVE. Written down here so they cannot come
// back:
//
//   1  prose() gave each SECTION its own pair of columns. Five sections of
//      one paragraph each rendered as five separately balanced blocks two
//      lines tall, each with a full-height column rule beside three lines
//      of text. That is not a story in columns. It is five paragraphs each
//      broken in half.
//   2  The structure printed "What we do", "When we are open", "Where to
//      find us" and "leave a message and we will come back to you" — on
//      the one layout whose prompt forbids the words we, us and our. The
//      renderer was overruling the brief in the place the reader looks
//      first.
//   3  width:100% on the hours table and the form meant 100% OF THE SHEET,
//      because this structure has no card to sit in. A 1043-pixel-wide
//      "Your name" field, and "Mon" eleven hundred pixels from "7:00 AM".
//
//     ALL THREE RENDERED. NONE THREW. NO TEST IN ELEVEN SUITES WOULD HAVE
//     CALLED ANY OF THEM WRONG. A STRUCTURE IS A THING YOU HAVE TO LOOK
//     AT, AND THEN WRITE DOWN WHAT YOU SAW.
//
//   node test-local-options-pennant.js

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
};

const pennantPrompt = VOICES.pennant;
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
    aboutHeading: 'Winter opens the oldest joints in Chicago',
    about: ['First.', 'Second.'],
    firstBreak: 'Four fittings on an ordinary trap',
    secondBreak: 'A hiss behind the wall',
  },
  now: new Date('2026-11-20T00:00:00Z'),
  ...over,
});

const BUILT = {};
for (const key of Object.keys(VOICES)) BUILT[key] = renderSite(SITE({ structure: key }));

const pennant = BUILT.pennant;
const ledger = BUILT.ledger;

const allOf = files => Object.entries(files)
  .filter(([path]) => path.endsWith('.html') || path.endsWith('.css'))
  .map(([, body]) => String(body)).join('\n');

/* THE STYLESHEET WITHOUT ITS COMMENTS — the rules a suite forbids are
 * quoted in the comments explaining their removal, so a raw search matches
 * the account of the bug rather than the bug. Lantern's suite learned this
 * the hard way and every suite since has inherited the line. */
const CSS_RAW = String(pennant['assets/site.css']);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');

const HOME = String(pennant['index.html']);
const SERVICE = String(pennant['drain-cleaning/index.html']);
const CONTACT = String(pennant['contact/index.html']);
const LEGAL = String(pennant['privacy-policy/index.html']);
const NOTFOUND = String(pennant['404.html']);

const ruleFor = (selector) => {
  const at = CSS.indexOf(`${selector}{`);

  return -1 === at ? '' : CSS.slice(at, CSS.indexOf('}', at) + 1);
};

/* THE BODY OF THE ONE MIN-WIDTH QUERY, which is where every rule that
 * needs room to exist has to live. Taking it as a string rather than
 * trusting a selector to appear "somewhere" is the only way to tell "two
 * columns above 900px" from "two columns always". */
function queryBody(minWidth) {
  const head = `@media (min-width:${minWidth})`;
  const at = CSS.indexOf(head);

  if (-1 === at) return '';

  const open = CSS.indexOf('{', at);
  let depth = 0;

  for (let i = open; i < CSS.length; i += 1) {
    if ('{' === CSS[i]) depth += 1;
    if ('}' === CSS[i]) {
      depth -= 1;
      if (0 === depth) return CSS.slice(open + 1, i);
    }
  }

  return '';
}

const WIDE = queryBody('900px');

/* THE STYLESHEET WITH THE WIDE QUERY TAKEN OUT, so "is this rule in the
 * base" is a question with an answer. */
const BASE = WIDE ? CSS.replace(WIDE, '') : CSS;

/* ===================================================================== */

section('IT IS A STRUCTURE AT ALL');

test('IT IS REGISTERED IN BOTH HALVES AND OFFERED IN THE THIRD', () => {
  assert.ok(STRUCTURES.pennant, 'pennant is not in theme.js');
  assert.ok(structureKeys().includes('pennant'), 'pennant is not in structures.js');

  const parts = structureFor('pennant');

  assert.strictEqual(typeof parts.pages.homePage, 'function');
  assert.strictEqual(typeof parts.prompt.servicePagePrompt, 'function');

  const row = DESIGNS.find(d => 'pennant' === d.structure);

  assert.ok(row, 'no design names pennant');
  assert.strictEqual(row.id, '12');
  assert.deepStrictEqual(row.modes, [CF_MODE]);
  assert.ok(designsFor(CF_MODE).some(d => 'pennant' === d.structure));
});

test('AND IT BUILDS THE SAME PAGES AS THE OTHER ELEVEN', () => {
  const pages = Object.keys(pennant).filter(p => p.endsWith('.html')).sort();
  const theirs = Object.keys(ledger).filter(p => p.endsWith('.html')).sort();

  assert.deepStrictEqual(pages, theirs);
});

test('AND THE STYLESHEET SURVIVED ITS OWN COMMENTS', () => {
  /* A backtick inside a CSS comment ends the template literal. Eight times
   * in this project, twice on 20 November. */
  assert.ok(!CSS_RAW.includes('`'), 'there is a backtick in the stylesheet');
  assert.match(CSS, /\.pennant-onward a:hover\{/,
    'the stylesheet stops before its last base rule');
  assert.ok(WIDE, 'the min-width:900px query is missing or unbalanced');
});

test('AND ITS WORDMARK HAS A ROW OF ITS OWN', () => {
  /* A STRUCTURE WITH NO ROW FALLS BACK TO #111111 — not a crash, just a
   * wordmark in the wrong ink on every site this layout ever builds.
   * Forge's row exists because adding the eighth structure turned
   * test-wordmark-logo.js red. */
  const row = STRUCTURE_INK.pennant;

  assert.ok(row, 'pennant has no wordmark ink');
  assert.strictEqual(row.backdrop, '#152a4a', 'the backdrop is not the crest');
  assert.strictEqual(row.tile, '#c0243a');
});

/* ===================================================================== */

section('THE COLUMNS, WHICH ARE THE WHOLE STRUCTURE');

test('THE PROSE IS SET IN TWO COLUMNS AND NO OTHER STRUCTURE IS', () => {
  assert.match(WIDE, /\.pennant-flow\{[^}]*column-count:2/,
    'the flow is not two columns above 900px');

  /* AND THE OTHER ELEVEN DO NOT HAVE IT. This is the claim that makes
   * Pennant a twelfth layout rather than a rearrangement of one of them,
   * so it is asserted against their actual stylesheets. */
  for (const key of Object.keys(VOICES)) {
    if ('pennant' === key) continue;

    const sheet = String(BUILT[key]['assets/site.css'])
      .replace(/\/\*[\s\S]*?\*\//g, '');

    assert.ok(!/column-count/.test(sheet), `${key} also sets column-count`);
  }
});

test('TWO, NEVER THREE, AND ONLY WHERE THERE IS ROOM', () => {
  /* Three columns at this measure is a newspaper and unreadable on a
   * laptop; one column below 900px is a hyphenation machine. Both halves
   * are the same decision and both are asserted. */
  assert.ok(!/column-count:[34]/.test(CSS), 'something asks for three columns');
  assert.ok(!/column-count/.test(BASE),
    'the columns are in the base rules, so a phone gets them too');
});

test('⚠ AND THE ONE-COLUMN SIDE HAS A MEASURE OF ITS OWN', () => {
  /* THE FAULT THIS REPLACES: the columns arrive at 900px and nothing held
   * the single column below it, so between about 760px and 900px the
   * prose ran the full 70rem sheet — a hundred and ten characters a line,
   * twice a readable measure and the exact thing this layout exists to
   * avoid.
   *
   *     A BREAKPOINT THAT TURNS A FEATURE ON DOES NOT SET THE RULES FOR
   *     THE SIDE IT IS OFF ON. */
  assert.match(ruleFor('.pennant-flow'), /max-width:\d/,
    'the one-column flow has no measure');

  /* AND IT IS LIFTED THE MOMENT THERE ARE TWO COLUMNS TO DIVIDE INSTEAD.
   * Leaving the cap on would make the pair half the width of the sheet. */
  assert.match(WIDE, /\.pennant-flow\{[^}]*max-width:none/,
    'the measure is not lifted when the columns arrive');
});

test('⚠ ONE FLOW FOR THE WHOLE STORY, NOT ONE PER SECTION', () => {
  /* THE FAULT THIS REPLACES, AND IT IS THE ONE A SCREENSHOT FOUND. Every
   * structure before this maps each section to its own band, and every
   * one of them is right to. Copying that here gave each SECTION its own
   * pair of columns — and a section is one or two paragraphs, so the
   * service page rendered as a stack of separately balanced blocks two
   * lines tall, each with a full-height column rule standing beside three
   * lines of text.
   *
   * THE SERVICE PAGE HAS THREE SECTIONS IN THE FIXTURE AND MUST HAVE ONE
   * FLOW FOR THEM. The count is the test; a rule about the CSS cannot say
   * this, because both versions use the same class. */
  const flows = (SERVICE.match(/class="pennant-flow"/g) || []).length;

  assert.strictEqual(flows, 1,
    `the service page has ${flows} flows; the story is one`);

  /* AND THE SECTION HEADINGS ARE INSIDE IT. Three sections, two of which
   * have a heading in the fixture, and both must be sub-headings in the
   * text rather than headings above a band. */
  const inside = SERVICE.slice(
    SERVICE.indexOf('class="pennant-flow"'),
    SERVICE.indexOf('</div>', SERVICE.indexOf('class="pennant-flow"')));

  assert.ok(inside.includes('pennant-subhead'),
    'the story has no sub-headings inside the columns');
  assert.strictEqual((SERVICE.match(/pennant-subhead/g) || []).length, 2,
    'the fixture has two section headings and the page should show two');
});

test('A SUB-HEADING IS HELD AGAINST ITS FIRST PARAGRAPH', () => {
  /* A sub-heading at the foot of column one with its paragraph at the top
   * of column two is the single thing a two-column setting must never do,
   * and break-after is the only thing that stops it. */
  const rule = ruleFor('.pennant-flow .pennant-subhead');

  assert.ok(rule, 'the sub-heading has no rule of its own');
  assert.match(rule, /break-after:avoid/, 'a sub-heading may be left at a column foot');
  assert.match(rule, /margin:[^;}]*\d/, 'the sub-heading has no margin of its own');
});

test('AND THE SUB-HEADING RULE OUT-SPECIFIES THE ONE ABOVE IT', () => {
  /* ⚠ LANTERN SHIPPED THIS EXACT BUG. .pennant-split h2 is (0,1,1) and
   * sets a SHORTHAND margin, which is four properties — one of them the
   * margin-top the sub-heading needs. A bare .pennant-subhead is (0,1,0)
   * and loses to it silently.
   *
   * THE SELECTOR IS THE TEST, because the outcome is a heading jammed
   * against the paragraph before it, which renders fine and throws
   * nothing. */
  assert.ok(CSS.includes('.pennant-flow .pennant-subhead{'),
    'the sub-heading is selected by one class and will lose to .pennant-split h2');
});

test('THE SECTION HEADING AND THE KICKER STAY OUT OF THE COLUMNS', () => {
  /* The story's sub-headings belong in the flow. The heading WITH THE
   * KICKER does not: stranded at the foot of column one it would leave
   * its whole section in column two, which is a heading describing
   * nothing. */
  const at = HOME.indexOf('class="pennant-flow"');
  const before = HOME.slice(0, at);

  assert.ok(before.includes('pennant-split__kicker'), 'the kicker is inside the flow');
  assert.ok(before.includes('<h2>'), 'the section heading is inside the flow');
});

test('AND NOTHING THAT IS NOT PROSE IS EVER IN A FLOW', () => {
  /* A column rule through a table splits a row; through a form it puts
   * the Send button in a different column from the field above it;
   * through the tabs it cuts a tab in half. Every one of these is a
   * separate block and none may be in the flow. */
  const flowed = (html, needle) => {
    const at = html.indexOf(needle);

    if (-1 === at) return false;

    const open = html.lastIndexOf('<div class="pennant-flow">', at);

    if (-1 === open) return false;

    return html.indexOf('</div>', open) > at;
  };

  assert.ok(!flowed(HOME, 'pennant-tabs'), 'the services strip is in a column flow');
  assert.ok(!flowed(HOME, 'pennant-clock'), 'the hours table is in a column flow');
  assert.ok(!flowed(HOME, 'pennant-locale'), 'the map is in a column flow');
  assert.ok(!flowed(CONTACT, 'pennant-slip'), 'the form is in a column flow');
  assert.ok(!flowed(SERVICE, 'pennant-onward'), 'the ring is in a column flow');
});

/* ===================================================================== */

section('THE MEASURES, BECAUSE THERE IS NO CARD TO SIT IN');

test('⚠ THE HOURS TABLE AND THE FORM ARE BOTH CAPPED', () => {
  /* THE FAULT THIS REPLACES. Eleven structures set the hours inside a
   * card, a column or a rail that is already narrow, so width:100% means
   * thirty-odd rem. Pennant has no card: a non-flow block sits directly
   * on a 70rem sheet.
   *
   * MEASURED, NOT READ: a 1043-pixel-wide "Your name" field, and "Mon"
   * eleven hundred pixels from "7:00 AM". The two are one fault. */
  assert.match(ruleFor('.pennant-clock'), /max-width:\d/,
    'the hours table will run the full sheet');
  assert.match(ruleFor('.pennant-slip'), /max-width:\d/,
    'the form fields will run the full sheet');

  /* AND THE SHEET IS WIDER THAN BOTH, which is what makes the caps do
   * something. A cap of 70rem on a 70rem sheet is a comment. */
  assert.match(ruleFor(':root'), /--pn-hold:70rem/);
});

test('THE MAP IS NOT CAPPED, AND THAT IS DELIBERATE', () => {
  /* A map is a picture, not a measure. Capping it at the form's width
   * would make the one full-bleed thing on the page into a thumbnail. */
  assert.ok(!/max-width/.test(ruleFor('.pennant-locale')),
    'the map has been capped like the form');
  assert.match(ruleFor('.pennant-locale'), /width:100%/);
});

/* ===================================================================== */

section('THE THREE TAGS NO OTHER STRUCTURE USES');

test('abbr CARRIES THE THREE-LETTER DAY WITH THE WORD IN ITS TITLE', () => {
  /* The hours column is about twelve characters wide, so the days are
   * abbreviated. AN ABBREVIATION WITHOUT ITS EXPANSION IS A GUESS a
   * screen reader has to make. */
  assert.match(HOME, /<abbr title="Wednesday">Wed<\/abbr>/);
  assert.match(HOME, /<abbr title="Sunday">Sun<\/abbr>/);

  for (const day of ['Monday', 'Friday', 'Saturday']) {
    assert.ok(HOME.includes(`<abbr title="${day}">${day.slice(0, 3)}</abbr>`),
      `${day} is not abbreviated with its full word`);
  }
});

test('⚠ wbr GIVES A HYPHENATED SERVICE NAME SOMEWHERE TO BREAK', () => {
  /* ⚠ THE FIRST VERSION OF THIS TEST ASSERTED THE WRONG STRING AND THAT
   * IS HOW THE FAULT WAS FOUND. It looked for garbage-<wbr>disposal in
   * the ordinary fixture and failed — because that hyphenated string is
   * the SLUG, and what a tab prints is service.name, which generate.js
   * takes from the model and which reads "garbage disposal repair", with
   * spaces a browser breaks on happily.
   *
   *     chrome.js JUSTIFIED THE TAG FROM A FIELD THE TEMPLATE DOES NOT
   *     PRINT. A tag justified that way is a tag chosen to be different,
   *     which this structure's own header calls worse markup in a
   *     disguise.
   *
   * SO THE TEST USES A NAME THE MODEL ACTUALLY RETURNS. "Air-conditioning
   * repair", "Re-piping" and "24-hour emergency service" are all real
   * service names, and a browser will not break inside their hyphens. */
  const hyphenated = renderSite(SITE({
    structure: 'pennant',
    services: [{
      slug: 'air-conditioning-repair', name: 'Air-conditioning repair',
      blurb: 'A line about it.', h1: 'A heading', title: 'A title',
      meta: 'A description.', sections: [],
    }],
  }));

  assert.match(String(hyphenated['index.html']), /Air-<wbr>conditioning repair/,
    'a hyphenated service name has no break opportunity');

  /* AND IT LEAVES AN ORDINARY NAME ALONE. A <wbr> after every word would
   * be noise in the markup and would do nothing a space does not. */
  assert.ok(!HOME.includes('<wbr>'),
    'wbr is being inserted into names that already break on spaces');

  /* AND THE ESCAPE COMES FIRST. Splitting on the hyphen and then escaping
   * would turn the tags this function just inserted into &lt;wbr&gt;. */
  const { breakable } = require('./utils/localOptions/render/pennant/chrome');

  assert.strictEqual(breakable('a<b-c'), 'a&lt;b-<wbr>c');
  assert.strictEqual(breakable(''), '');
  assert.strictEqual(breakable(null), '');
});

test('AND THE CASE wbr CANNOT HELP WITH IS COVERED TOO', () => {
  /* A single long unhyphenated word has no break opportunity at all, and
   * <wbr> cannot give it one. A business name is customer data and the h1
   * is 9vw display type, so there is no measure that fits every name. */
  assert.match(ruleFor('.pennant-tab h3'), /overflow-wrap:break-word/,
    'a long service word can walk out of its tab');
  assert.match(ruleFor('h1'), /overflow-wrap:break-word/,
    'a long business name can walk off the masthead');
});

test('tfoot MAKES THE NOTE A FOOTER ROW OF ITS OWN TABLE', () => {
  /* Eleven structures put this note outside the table, in a paragraph
   * that happens to follow one. This is the only table in the set with a
   * foot, and it is the right markup for a note about the rows above. */
  assert.match(HOME, /<tfoot><tr><td colspan="2">/);
  assert.ok(HOME.indexOf('<tfoot>') > HOME.indexOf('</tbody>'),
    'the foot is before the body it describes');
});

test('AND THE NOTE DISAPPEARS WHEN THE ANSWER IS ALWAYS', () => {
  /* 19 November, Edwin. A site that says it is open 24 hours and then
   * offers to take a message outside opening hours is arguing with itself
   * on the same screen. */
  const always = renderSite(SITE({
    structure: 'pennant',
    hours: [
      { day: 'Monday', open: 'Open 24 hours' },
      { day: 'Tuesday', open: 'Open 24 hours' },
      { day: 'Wednesday', open: 'Open 24 hours' },
      { day: 'Thursday', open: 'Open 24 hours' },
      { day: 'Friday', open: 'Open 24 hours' },
      { day: 'Saturday', open: 'Open 24 hours' },
      { day: 'Sunday', open: 'Open 24 hours' },
    ],
  }));

  assert.ok(!String(always['index.html']).includes('<tfoot>'),
    'a site open all week still offers to take a message out of hours');
});

/* ===================================================================== */

section('⚠ NOT ONE FIRST PERSON ANYWHERE THE STRUCTURE WRITES');

test('THE RENDERER KEEPS THE RULE ITS OWN PROMPT SETS', () => {
  /* THE FAULT THIS REPLACES, AND IT IS THE ONE THAT MATTERS MOST. The
   * prompt forbids the words we, us and our anywhere on the page, because
   * this voice is REPORTED. The markup then printed "What we do", "When
   * we are open", "Where to find us" and "leave a message and we will
   * come back to you" — three of them on the home page, above the copy.
   *
   *     A RULE THE PROMPT ENFORCES AND THE TEMPLATE BREAKS IS NOT A
   *     RULE. IT IS A STYLE THE COPY HAPPENS TO FOLLOW.
   *
   * ELEVEN STRUCTURES SAY ALL FOUR OF THOSE AND ALL ELEVEN ARE RIGHT TO,
   * which is why this test belongs to this suite alone.
   *
   * THE FIXTURE'S OWN WORDS ARE TAKEN OUT FIRST. The copy is the model's
   * job and the prompt's problem; what is on trial here is the text the
   * STRUCTURE puts on the page by itself. */
  const fixture = [
    'Opening one at The Chicago Plumber.', 'Opening two.', 'A paragraph.', 'More.',
    'First.', 'Second.', 'A line about it.', 'Same-week appointments.',
    'Four fittings on an ordinary trap', 'A hiss behind the wall',
  ];

  for (const [path, body] of Object.entries(pennant)) {
    if (!path.endsWith('.html')) continue;

    /* The legal pages are shared boilerplate written once for all twelve
     * structures and are not this layout's to rewrite. */
    if (path.startsWith('privacy-policy/') || path.startsWith('terms-of-use/')
      || path.startsWith('accessibility/')) continue;

    let text = String(body)
      .replace(/<script[\s\S]*?<\/script>/g, '')
      .replace(/<[^>]+>/g, ' ');

    for (const line of fixture) text = text.split(line).join(' ');

    const found = text.match(/(^|[^\w-])(we|us|our|ours|we're|we'll|we've)([^\w-]|$)/i);

    assert.ok(!found, `${path} says "${found && found[0].trim()}"`);
  }
});

test('AND THE SECTION HEADINGS DO NOT RESTATE THEIR KICKERS', () => {
  /* The other trap in rewriting those three. Services/Services,
   * Hours/Hours and Address/Address is the same word twice at two sizes,
   * which is how Beacon's services list ended up on the page twice. */
  const pairs = [...HOME.matchAll(
    /<span class="pennant-split__kicker">([^<]*)<\/span>\s*<h2>([^<]*)<\/h2>/g)];

  assert.ok(pairs.length >= 3, 'the home page has fewer kicker-and-heading pairs than expected');

  for (const [, kicker, heading] of pairs) {
    assert.notStrictEqual(kicker.trim().toLowerCase(), heading.trim().toLowerCase(),
      `"${kicker}" is also the heading under it`);
  }
});

/* ===================================================================== */

section('THE VOICE');

test('IT IS SHORT, BECAUSE THE MEASURE IS HALF — AND IT IS ITS OWN', () => {
  /* A long paragraph in a narrow column is a long paragraph twice over —
   * the reader meets it at the foot of one column and again at the top of
   * the next. THE STRUCTURE SETS THE LENGTH.
   *
   * ⚠ THIS TEST USED TO CLAIM PENNANT WAS THE SHORTEST OF THE TWELVE AND
   * THAT WAS SIMPLY FALSE: Forge is 460-580. Two layouts can both be
   * short for different reasons, and a suite that asserts a record
   * instead of a property goes red the next time somebody is shorter.
   *
   *     ASSERT THE REASON, NOT THE RANKING.
   *
   * The reason is the measure, so what is asserted is that the budget is
   * in the short half of the set and that no two voices share one. */
  assert.strictEqual(pennantPrompt.WORDS.min, 540);
  assert.strictEqual(pennantPrompt.WORDS.max, 660);

  const budgets = [];

  for (const [key, voice] of Object.entries(VOICES)) {
    const theirs = voice.WORDS || (voice.VOICE && voice.VOICE.words) || null;

    if (theirs) budgets.push([key, theirs.max]);
  }

  assert.ok(budgets.length >= 12, 'a voice is missing its word budget');

  /* NO TWO VOICES SHARE A BUDGET. Two voices with the same numbers are
   * one voice with two names, whatever their other rules say. */
  const maxes = budgets.map(([, max]) => max);

  assert.strictEqual(new Set(maxes).size, maxes.length,
    'two voices have the same word budget');

  const sorted = [...maxes].sort((a, b) => a - b);
  const middle = sorted[Math.floor(sorted.length / 2)];

  assert.ok(pennantPrompt.WORDS.max < middle,
    'pennant is not in the short half, which is the only reason it is short');
});

test('AND THE HOME PAGE GOT ITS OWN NUMBERS TOO', () => {
  /* BEACON SHIPPED THIS BUG. Its first version set only the service-page
   * budget, so its home page came out exactly as long as Ledger's. A
   * setting read in two places has to be passed to both. */
  assert.ok(pennantPrompt.HOME, 'the home page has no lengths of its own');
  assert.notDeepStrictEqual(pennantPrompt.HOME, ledgerPrompt.HOME,
    'the home page lengths are Ledger\'s');
});

test('THE THREE HOME BRIEFS ARE ITS OWN AND NOBODY ELSE HAS THEM', () => {
  /* THIRTY-SIX BRIEFS ACROSS THE SET NOW, and the only way a
   * thirty-seventh is new is by being checked against the thirty-six —
   * which is how Atlas's first draft was caught repeating Quarry's. */
  assert.strictEqual(pennantPrompt.HOME_JOBS.length, 3);

  const mine = pennantPrompt.HOME_JOBS.map(j => j.trim());

  assert.strictEqual(new Set(mine).size, 3, 'two of pennant\'s three briefs are the same');

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('pennant' === key) continue;

    const theirs = voice.HOME_JOBS || [];

    for (const brief of theirs) {
      assert.ok(!mine.includes(String(brief).trim()),
        `pennant repeats a brief from ${key}`);
    }
  }
});

test('AND THE ABOUT HEADING ASKS FOR A SHAPE NO OTHER VOICE ASKS FOR', () => {
  /* Ledger states what the business is; Beacon the trade and the town;
   * Anvil demands a verb; Quarry forbids one; Harbor addresses the
   * reader; Atlas begins with the town; Orchard speaks as the business;
   * Forge names a point in time; Lantern a place; Meridian two things;
   * Kiln one material. Pennant is the only one about the heading's
   * REGISTER — it must read as a headline. */
  const mine = pennantPrompt.ABOUT_HEADING;

  assert.match(mine, /headline/i, 'the heading brief does not ask for headline style');
  assert.match(mine, /present tense/i);
  assert.match(mine, /MUST NOT contain the words a, an or the/);

  /* AND IT FORBIDS THE OBVIOUS BAD OUTPUT BY NAME: a topic with the
   * articles stripped out, which is a label rather than a headline and
   * also the worst kind of SEO heading. */
  assert.match(mine, /list of services with the articles removed/i);

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('pennant' === key) continue;

    const theirs = voice.ABOUT_HEADING;

    if (!theirs) continue;

    assert.notStrictEqual(String(theirs).trim(), mine.trim(),
      `pennant's about heading is ${key}'s`);
    assert.ok(!/headline/i.test(theirs), `${key} also asks for a headline`);
  }
});

test('THE BODY RULES BAN THE FIRST PERSON, AND THAT IS THE TEETH', () => {
  /* "Write like a reporter" produces prose that still says "we" in every
   * third sentence, and "we" is what turns a report back into a pitch.
   * Beacon, Anvil, Atlas and Forge all forbid it in their HEADINGS; this
   * is the first voice to forbid it in the body. */
  const lines = pennantPrompt.LINES.join('\n');

  assert.match(lines, /Do not use the words we, us or our anywhere on the page/);
  assert.match(lines, /REPORT IT/);

  /* NO EXAMPLE SENTENCES. An example in a prompt comes back in the
   * output, which is the fault prompt.js's heading brief records. */
  assert.ok(!/for example[,:]? ["“]/i.test(lines), 'the rules carry an example sentence');
});

test('AND THE TWO DIVIDERS ARE EXEMPT, IN WRITING', () => {
  /* The system prompt refuses the marketing register by name, and the
   * dividers are the one thing on the page meant to be a pleasantry. Two
   * instructions in opposite directions is how a page ends up with
   * neither.
   *
   *     AN EXCEPTION THAT IS NOT STATED IS NOT AN EXCEPTION.
   *     IT IS TWO RULES AND A COIN TOSS. */
  const keys = pennantPrompt.PENNANT_VOICE.extras.map(e => e.key);

  assert.deepStrictEqual(keys, ['firstBreak', 'secondBreak']);

  const note = pennantPrompt.PENNANT_VOICE.extrasNote;

  assert.match(note, /EXEMPT FROM THE NO-MARKETING-REGISTER RULE/);

  /* AND THE SECOND FLOOR ONLY THIS VOICE NEEDS. A strapline that may not
   * say "we" cannot be a thing a local business says, so the body ban is
   * lifted for these two lines and nowhere else — which has to be written
   * down or the body rule reads as absolute. */
  assert.match(note, /only place on this page where the words we, us and our are allowed/);
});

test('THE DIVIDER BRIEFS ASK FOR A NUMBER AND A SOUND', () => {
  /* The pair left after ten others. A measure and a signal.
   *
   * THE NUMBER IS A COUNTED THING, NOT A CLAIM: the
   * no-invented-figures rule would catch an untrue "twenty years of
   * experience", and this catches a true one that is still advertising. */
  const [first, second] = pennantPrompt.PENNANT_VOICE.extras;

  assert.match(first.brief, /always counted/);
  assert.match(first.brief, /must NOT be a number of years, customers, jobs done or staff/i);
  assert.match(second.brief, /sound this trade listens for/);
  assert.match(second.brief, /must not repeat any noun from the line above/);
});

test('AND IT DOES NOT RECITE THE SIX SERVICES IN A SENTENCE', () => {
  /* Beacon's reason. The six are a strip of tabs in the very next split,
   * each with its name and its line, so a sentence listing them in the
   * paragraph above is the same list twice on one screen. */
  assert.strictEqual(pennantPrompt.PENNANT_VOICE.namesServices, false);
});

test('AND IT EXPORTS THE SAME SECTIONS AND STANCES AS LEDGER', () => {
  /* generate.js imports SECTIONS from the structure's prompt to count the
   * pages it is about to write. A Pennant that exported a different list
   * would be a different product, not a different layout. */
  assert.deepStrictEqual(pennantPrompt.SECTIONS, ledgerPrompt.SECTIONS);
  assert.deepStrictEqual(pennantPrompt.STANCES, ledgerPrompt.STANCES);
  assert.strictEqual(pennantPrompt.stanceFor, ledgerPrompt.stanceFor);
  assert.strictEqual(pennantPrompt.spellingFor, ledgerPrompt.spellingFor);
});

test('AND BOTH PROMPT BUILDERS RETURN A SYSTEM AND A USER', () => {
  const svc = pennantPrompt.servicePagePrompt({
    business: SITE().business,
    service: { name: 'drain cleaning', slug: 'drain-cleaning' },
    areas: ['Chicago'],
  });

  assert.strictEqual(typeof svc.system, 'string');
  assert.strictEqual(typeof svc.user, 'string');
  assert.ok(svc.system.includes('Do not use the words we, us or our'),
    'the service prompt lost pennant\'s own rules');

  const home = pennantPrompt.homePagePrompt({
    business: SITE().business,
    services: SITE().services,
    areas: ['Chicago'],
  });

  assert.strictEqual(typeof home.system, 'string');
  assert.strictEqual(typeof home.user, 'string');
});

/* ===================================================================== */

section('THE NAMESPACE');

test('EVERY CLASS IT USES IS ITS OWN', () => {
  const classes = new Set();

  for (const match of allOf(pennant).matchAll(/class="([^"]+)"/g)) {
    for (const name of match[1].split(/\s+/)) if (name) classes.add(name);
  }

  for (const name of classes) {
    assert.ok(name.startsWith('pennant-'),
      `${name} is not in pennant's namespace`);
  }

  assert.ok(classes.size > 15, 'suspiciously few classes; did the markup render?');
});

test('AND EVERY RULE IN THE STYLESHEET IS TOO', () => {
  /* A stylesheet that styles a bare h2 or a bare table is a stylesheet
   * that will fight the next structure if the two are ever served
   * together. The element rules at the top are the deliberate exception
   * and are listed rather than allowed by shape. */
  const ALLOWED = new Set([
    '*', 'body', 'h1', 'h2', 'h3', 'p', 'a', 'img', ':root',
    'h1,h2,h3',
  ]);

  const selectors = BASE.split('}')
    .map(block => block.split('{')[0].trim())
    .filter(Boolean)
    .filter(s => !s.startsWith('@'));

  for (const selector of selectors) {
    if (ALLOWED.has(selector)) continue;

    for (const part of selector.split(',')) {
      assert.ok(/\.pennant-/.test(part),
        `${part.trim()} is not scoped to pennant`);
    }
  }
});

test('THE THREE IDS ARE PENNANT\'S OWN AND APPEAR ONCE', () => {
  for (const id of ['front', 'lineup', 'postmark']) {
    const count = (HOME.match(new RegExp(`id="${id}"`, 'g')) || []).length;

    assert.strictEqual(count, 1, `#${id} appears ${count} times on the home page`);
  }

  /* AND NO OTHER STRUCTURE USES THEM. Ids are what the skip link and the
   * in-page anchors point at; two structures sharing one is a link that
   * works on eleven sites and silently does not on the twelfth. */
  for (const key of Object.keys(VOICES)) {
    if ('pennant' === key) continue;

    const theirs = String(BUILT[key]['index.html']);

    for (const id of ['front', 'lineup', 'postmark']) {
      assert.ok(!theirs.includes(`id="${id}"`), `${key} also uses #${id}`);
    }
  }
});

test('AND THE FORM FIELD IDS ARE PENNANT\'S OWN', () => {
  /* Ledger n/p/e/m, Beacon bn/..., Anvil an/..., Quarry qn/..., Harbor
   * hn/..., Atlas mn/..., Orchard on/..., Forge fn/..., Lantern ln/...,
   * Meridian mdn/..., Kiln kn/.... */
  for (const id of ['pn', 'pp', 'pe', 'pm']) {
    assert.ok(CONTACT.includes(`id="${id}"`), `the form has no #${id}`);
    assert.ok(CONTACT.includes(`for="${id}"`), `#${id} has no label`);
  }

  for (const key of Object.keys(VOICES)) {
    if ('pennant' === key) continue;

    const theirs = String(BUILT[key]['contact/index.html']);

    assert.ok(!theirs.includes('id="pm"'), `${key} also uses #pm`);
  }
});

/* ===================================================================== */

section('WHAT A STRUCTURE DOES NOT OWN');

test('THE RING, THE SCHEMA AND THE CANONICAL ARE THE SITE\'S, NOT THE LAYOUT\'S', () => {
  /* Everything a structure does not own is a rule about the SITE. A
   * structure that re-decided any of them would not be a twelfth layout;
   * it would be a second product wearing the first one's wizard. */
  assert.match(SERVICE, /rel="canonical" href="https:\/\/the-chicago-plumber\.9-x\.org\/drain-cleaning\/"/);

  /* ⚠ THE HOME PAGE'S @type IS NOT "LocalBusiness" AND THIS TEST USED TO
   * SAY IT WAS. schema.js narrows the type by trade — a plumber is
   * "Plumber" — and LocalBusiness is only the fallback for a trade with
   * no narrower type. Asserting the fallback asserts that the narrowing
   * is broken.
   *
   *     READ THE CODE BEFORE DESCRIBING WHAT IT DOES. The fault was in
   *     the test, and a test that is wrong about the product is worse
   *     than no test: it has to be weakened to pass, and then it is
   *     guarding nothing. */
  assert.match(HOME, /"@type":"Plumber"/,
    'the home page lost its business schema, or the trade stopped narrowing it');
  assert.match(SERVICE, /"@type":"Service"/);
  assert.match(SERVICE, /pennant-onward/, 'the service page has no ring');
  assert.match(HOME, /dK3xP9mQ2vR7nL4tY8wZ/, 'the Search Console tag is gone');
});

test('AND THE LEGAL PAGES AND 404 STILL RENDER IN THIS STYLESHEET', () => {
  assert.match(LEGAL, /class="pennant-/);
  assert.match(NOTFOUND, /class="pennant-/);
  assert.match(LEGAL, /assets\/site\.css/);
  assert.match(NOTFOUND, /assets\/site\.css/);
});

test('AND NOTHING IT RENDERS LEAKS AN HTML COMMENT', () => {
  /* It happened once, on a live domain, complete with a quoted old
   * draft. */
  for (const [path, body] of Object.entries(pennant)) {
    if (!path.endsWith('.html')) continue;

    assert.ok(!/<!--(?!\[if)/.test(String(body)), `${path} ships an HTML comment`);
  }
});

/* ===================================================================== */

console.log(`\n  ${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
