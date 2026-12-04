// test-local-options-cascade.js
//
// The thirteenth structure, and the only one that descends.
//
// WHAT THIS SUITE IS GUARDING. All thirteen are served as assets/site.css
// to different sites built by the same code. The failure it exists for is
// not a crash — it is a page that renders perfectly with a stylesheet
// written for one of the other twelve, where every selector misses,
// nothing throws, and the site goes out as unstyled text.
//
//     A STYLESHEET AND ITS MARKUP ARE ONE CHOICE, NOT TWO.
//
// AND WHAT IS NEW WITH THE THIRTEENTH:
//
//   the stair  Each section starts further from the left than the one
//              above it and rides UP over its bottom edge, with a spine
//              down the left of the flight. Lantern is the close one and
//              the difference is real: its panels step down over one
//              photograph on the first screen and never overlap each
//              other; this is the whole page, and they do.
//   the tags   fieldset and legend, and only two. Pennant claimed three
//              and one of them was an alibi.
//   the voice  SEQUENTIAL — each paragraph follows from the one before.
//              Atlas's rule is the exact opposite and is right for Atlas.
//
// ⚠ THREE OF THE TESTS BELOW EXIST BECAUSE OF FAULTS THAT WERE MEASURED,
// NOT SEEN. Written down here so they cannot come back:
//
//   1  THE OVERLAP DID NOT HAPPEN. The rule said calc(gap - lap), which
//      is a smaller gap, not an overlap. Measured at +16px between the
//      last two panels: the one word in this structure's name was the one
//      thing it did not do.
//   2  THE VERGES STOLE PLACES ON THE STAIR. The indent counted
//      nth-child, and a verge is a child, so About sat at tread 0,
//      Services at 2, Hours at 4 and Address at 4 — three panels and the
//      flight already out of stair. chrome.js said the steps "count past
//      it" and nothing made that true.
//   3  THE SPINE WAS AGAINST THE WINDOW EDGE. left:0 on a full-bleed
//      flight put it 144 pixels from the first panel on a 1280 screen.
//
//     LOOKING WOULD NOT HAVE CAUGHT ANY OF THE THREE. The page rendered,
//     nothing threw, and a 2px hairline in #d2dadd on #f5f6f5 is
//     invisible wherever it is. WHAT CAUGHT THEM WAS READING THE
//     NUMBERS BACK OUT OF A BROWSER AND PUTTING THEM BESIDE WHAT THE
//     COMMENTS CLAIMED.
//
//   node test-local-options-cascade.js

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
};

const cascadePrompt = VOICES.cascade;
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
    aboutHeading: 'Frost lifts the joint, the line starts weeping in Chicago',
    about: ['First.', 'Second.'],
    firstBreak: 'Boots off at the door first',
    secondBreak: 'The run is flushed through twice',
  },
  now: new Date('2026-11-20T00:00:00Z'),
  ...over,
});

const BUILT = {};
for (const key of Object.keys(VOICES)) BUILT[key] = renderSite(SITE({ structure: key }));

const cascade = BUILT.cascade;
const ledger = BUILT.ledger;

const allOf = files => Object.entries(files)
  .filter(([path]) => path.endsWith('.html') || path.endsWith('.css'))
  .map(([, body]) => String(body)).join('\n');

/* THE STYLESHEET WITHOUT ITS COMMENTS — the rules a suite forbids are
 * quoted in the comments explaining their removal, so a raw search matches
 * the account of the bug rather than the bug. Lantern's suite learned this
 * the hard way and every suite since has inherited the line. */
const CSS_RAW = String(cascade['assets/site.css']);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');

const HOME = String(cascade['index.html']);
const SERVICE = String(cascade['drain-cleaning/index.html']);
const CONTACT = String(cascade['contact/index.html']);
const LEGAL = String(cascade['privacy-policy/index.html']);
const NOTFOUND = String(cascade['404.html']);

const ruleFor = (selector) => {
  const at = CSS.indexOf(`${selector}{`);

  return -1 === at ? '' : CSS.slice(at, CSS.indexOf('}', at) + 1);
};

/* THE BODY OF THE ONE MIN-WIDTH QUERY, which is where every rule that
 * needs room to exist has to live. Taking it as a string rather than
 * trusting a selector to appear "somewhere" is the only way to tell "a
 * stair above 860px" from "a stair always". */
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

const WIDE = queryBody('860px');

/* THE STYLESHEET WITH THE WIDE QUERY TAKEN OUT, so "is this rule in the
 * base" is a question with an answer. */
const BASE = WIDE ? CSS.replace(WIDE, '') : CSS;

/* ===================================================================== */

section('IT IS A STRUCTURE AT ALL');

test('IT IS REGISTERED IN BOTH HALVES AND OFFERED IN THE THIRD', () => {
  assert.ok(STRUCTURES.cascade, 'cascade is not in theme.js');
  assert.ok(structureKeys().includes('cascade'), 'cascade is not in structures.js');

  const parts = structureFor('cascade');

  assert.strictEqual(typeof parts.pages.homePage, 'function');
  assert.strictEqual(typeof parts.prompt.servicePagePrompt, 'function');

  const row = DESIGNS.find(d => 'cascade' === d.structure);

  assert.ok(row, 'no design names cascade');
  assert.strictEqual(row.id, '13');
  assert.deepStrictEqual(row.modes, [CF_MODE]);
  assert.ok(designsFor(CF_MODE).some(d => 'cascade' === d.structure));
});

test('AND IT BUILDS THE SAME PAGES AS THE OTHER TWELVE', () => {
  const pages = Object.keys(cascade).filter(p => p.endsWith('.html')).sort();
  const theirs = Object.keys(ledger).filter(p => p.endsWith('.html')).sort();

  assert.deepStrictEqual(pages, theirs);
});

test('AND THE STYLESHEET SURVIVED ITS OWN COMMENTS', () => {
  /* A backtick inside a CSS comment ends the template literal. Eight times
   * in this project, twice on 20 November. */
  assert.ok(!CSS_RAW.includes('`'), 'there is a backtick in the stylesheet');
  assert.match(CSS, /\.cascade-onward a:hover\{/,
    'the stylesheet stops before its last base rule');
  assert.ok(WIDE, 'the min-width:860px query is missing or unbalanced');
});

test('AND ITS WORDMARK HAS A ROW OF ITS OWN', () => {
  /* A STRUCTURE WITH NO ROW FALLS BACK TO #111111 — not a crash, just a
   * wordmark in the wrong ink on every site this layout ever builds.
   * Forge's row exists because adding the eighth structure turned
   * test-wordmark-logo.js red. */
  const row = STRUCTURE_INK.cascade;

  assert.ok(row, 'cascade has no wordmark ink');
  assert.strictEqual(row.backdrop, '#14323a', 'the backdrop is not the brink');
  assert.strictEqual(row.tile, '#0b7a8c');
});

/* ===================================================================== */

section('THE STAIR, WHICH IS THE WHOLE STRUCTURE');

test('⚠ THE LAP IS A NEGATIVE MARGIN AND THE PANELS ACTUALLY OVERLAP', () => {
  /* THE FAULT THIS REPLACES. The rule said:
   *
   *     margin-top: calc(var(--cd-gap) - var(--cd-lap))
   *
   * which is a SMALLER GAP. Measured in a browser at +16px between the
   * last two panels — so nothing overlapped anything, and the one word in
   * this structure's name was the one thing it did not do.
   *
   *     A SUBTRACTION THAT STAYS POSITIVE IS NOT AN OVERLAP.
   *
   * The test is the sign, because both versions render and neither
   * throws. */
  const lap = ruleFor('.cascade-step + .cascade-step');

  assert.ok(lap, 'nothing joins one step to the next');
  assert.match(lap, /margin-top:calc\(var\(--cd-lap\) \* -1\)/,
    'the lap is not a negative margin, so the panels do not overlap');

  /* AND THE VARIABLE IS POSITIVE, because the sign lives in the rule. A
   * negative --cd-lap with a negative multiplier is a positive gap
   * wearing the right selector. */
  const root = ruleFor(':root');

  assert.match(root, /--cd-lap:\s*\.?\d/, 'no lap is declared');
  assert.ok(!/--cd-lap:\s*-/.test(root), 'the lap variable is itself negative');
});

test('AND IT IS SMALLER THAN THE PANEL IT RIDES UP OVER', () => {
  /* A panel that laps further than the panel below has bottom padding
   * covers a line of type rather than white space. 0.9 against 1.3 leaves
   * four tenths of a rem clear, and the two numbers have to be compared
   * rather than trusted. */
  const lapRem = Number((ruleFor(':root').match(/--cd-lap:(\d*\.?\d+)rem/) || [])[1]);
  const pad = ruleFor('.cascade-step').match(/padding:(\d*\.?\d+)rem\s+(\d*\.?\d+)rem/);

  assert.ok(lapRem > 0, 'the lap is not a rem value this test can read');
  assert.ok(pad, 'the step has no padding this test can read');
  assert.ok(lapRem < Number(pad[1]),
    `the lap (${lapRem}rem) is not smaller than the panel's padding (${pad[1]}rem)`);
});

test('⚠ THE TREADS COUNT PANELS, NOT CHILDREN', () => {
  /* THE FAULT THIS REPLACES, AND IT IS THE ONE A COMMENT LIED ABOUT. The
   * indent was nth-child, and a verge is a child, so the two landings took
   * places two and four: About at tread 0, Services at 2, Hours at 4,
   * Address at 4. Three panels and the stair had run out.
   *
   * chrome.js SAID THE STEPS "COUNT PAST IT". Nothing made that true, and
   * a comment describing behaviour the selector does not have is the most
   * expensive kind of wrong — it stops the next person checking.
   *
   * A STEP IS A <section> AND A VERGE IS A <div>, which is what makes
   * nth-of-type the fix rather than a workaround. */
  assert.ok(!/\.cascade-step:nth-child/.test(CSS),
    'the treads count children, so the dividers take places on the stair');
  assert.match(WIDE, /\.cascade-step:nth-of-type\(2\)\{margin-left:var\(--cd-step\)\}/,
    'the second panel has no tread of its own');

  /* AND THE MARKUP KEEPS ITS SIDE OF THAT BARGAIN. nth-of-type only skips
   * the verges while they are a different element from the steps. */
  assert.match(HOME, /<section class="cascade-step"/, 'a step is not a section');
  assert.match(HOME, /<div class="cascade-verge">/, 'a verge is not a div');
});

test('AND THE TREADS STOP, BECAUSE A FLIGHT REACHES A LANDING', () => {
  /* Pages here carry four to six panels. Without a cap the last one walks
   * off the hold; with a smaller step that fits them all, the first four
   * are invisible. */
  assert.match(WIDE, /\.cascade-step:nth-of-type\(n\+5\)\{margin-left:calc\(var\(--cd-step\) \* 4\)\}/,
    'the indent never stops climbing');
});

test('⚠ THE SPINE IS ON THE HOLD, NOT ON THE FULL-BLEED FLIGHT', () => {
  /* THE FAULT THIS REPLACES. .cascade-flight is full-bleed, so left:0 on
   * it put the spine against the window edge — measured at 144 pixels
   * from the first panel on a 1280 screen. Not a thing steps hang off: a
   * hairline somebody left at the side of the page.
   *
   *     NO SCREENSHOT WOULD HAVE SHOWN THIS. 2px of #d2dadd on #f5f6f5
   *     is invisible wherever it is. Reading left:0px back out of a
   *     browser and putting it beside the panel's 144 is what showed it.
   *
   * The hold carries the side padding, so the spine can be placed against
   * the panel edge rather than the window. */
  assert.ok(!/\.cascade-flight::before/.test(CSS),
    'the spine is still drawn on the full-bleed flight');
  assert.match(CSS, /\.cascade-flight \.cascade-hold::before\{/,
    'the flight has no spine');
  assert.match(ruleFor('.cascade-flight .cascade-hold::before'),
    /left:calc\(var\(--cd-side\)/,
    'the spine is not placed from the side padding, so it is not beside the panels');

  /* AND IT IS DRAWN ONCE FOR THE FLIGHT RATHER THAN PER PANEL. A line per
   * panel restarts at every gap and reads as a column of dashes. */
  assert.ok(!/\.cascade-step::before/.test(CSS),
    'every panel draws its own piece of spine');
});

test('THE STAIR IS A WIDE-SCREEN IDEA AND THE BASE IS FLAT', () => {
  /* Four treads of indent on a 390px screen leaves a 90-pixel column,
   * which is a hyphenation machine rather than a layout. Mobile first is
   * not a preference here, it is the only readable version. */
  assert.ok(!/nth-of-type/.test(BASE),
    'the treads are in the base rules, so a phone gets the stair too');
  assert.ok(!/--cd-lap\) \* -1/.test(BASE),
    'the overlap is in the base rules, so panels collide on a phone');
  assert.match(ruleFor('.cascade-step'), /margin:0 0 var\(--cd-gap\)/,
    'a phone has no plain gap between panels');
});

test('⚠ EVERY PAGE HAS EXACTLY ONE FLIGHT', () => {
  /* THE RISK THIS GUARDS, which is the whole reason flight() exists as a
   * wrapper rather than as decoration: the treads are nth-of-type, so
   * what a panel is a child OF decides where it sits. Two flights on one
   * page would both begin at zero and the descent would restart halfway
   * down — which renders perfectly and throws nothing.
   *
   *     A COUNTER THAT RESTARTS IS NOT A COUNTER. */
  for (const [path, body] of Object.entries(cascade)) {
    if (!path.endsWith('.html')) continue;

    const flights = (String(body).match(/class="cascade-flight"/g) || []).length;

    assert.strictEqual(flights, 1, `${path} has ${flights} flights`);
  }
});

test('AND EVERY PANEL AND LANDING IS A DIRECT CHILD OF ITS HOLD', () => {
  /* The other half of the same rule. A step wrapped in a div of its own
   * would be child number one for ever, and every panel on the page would
   * sit at the same indent. */
  const inner = (html) => {
    const at = html.indexOf('<div class="cascade-flight">');
    const open = html.indexOf('<div class="cascade-hold">', at);

    return html.slice(open + '<div class="cascade-hold">'.length);
  };

  for (const html of [HOME, SERVICE, CONTACT, LEGAL]) {
    const body = inner(html);
    const firstStep = body.indexOf('<section class="cascade-step');
    const between = body.slice(0, firstStep);

    assert.ok(!/<div/.test(between),
      'something wraps the first panel, so the treads will all be the same');
  }
});

/* ===================================================================== */

section('THE TWO TAGS NO OTHER STRUCTURE USES');

test('THE FORM IS TWO FIELDSETS AND EACH HAS A LEGEND', () => {
  /* The form asks two different kinds of question — who you are, and what
   * is happening — and twelve structures ship it as a flat run of labels
   * with nothing saying where one group ends.
   *
   * A LEGEND IS WHAT NAMES A GROUP OF FIELDS. A heading dropped inside a
   * form looks the same and groups nothing. */
  const sets = (CONTACT.match(/<fieldset>/g) || []).length;

  assert.strictEqual(sets, 2, `the form has ${sets} fieldsets`);
  assert.strictEqual((CONTACT.match(/<legend>/g) || []).length, 2,
    'a fieldset has no legend, which is a group with no name');

  /* AND EVERY FIELD IS INSIDE ONE. A fieldset that holds three of the
   * four inputs is markup that looks right and groups wrongly. */
  const form = CONTACT.slice(CONTACT.indexOf('<form'), CONTACT.indexOf('</form>'));
  const outside = form.split('</fieldset>').pop();

  assert.ok(!/<input|<textarea/.test(outside),
    'a field sits outside both fieldsets');
});

test('AND NO OTHER STRUCTURE HAS THEM', () => {
  /* The claim that makes these Cascade's rather than everyone's. Asserted
   * against the other twelve's rendered contact pages, not against what
   * their files say. */
  for (const key of Object.keys(VOICES)) {
    if ('cascade' === key) continue;

    const theirs = String(BUILT[key]['contact/index.html']);

    assert.ok(!/<fieldset/.test(theirs), `${key} also uses a fieldset`);
    assert.ok(!/<legend/.test(theirs), `${key} also uses a legend`);
  }
});

test('AND THE DEFAULT FIELDSET CHROME IS CLEARED ON PURPOSE', () => {
  /* A fieldset carries a border, padding and margin that no layout here
   * wants. Clearing them deliberately is the difference between choosing
   * the tag and being surprised by it. */
  const rule = ruleFor('.cascade-slip fieldset');

  assert.ok(rule, 'the fieldset has no rule of its own');
  assert.match(rule, /border:0/);
  assert.match(rule, /min-width:0/,
    'without min-width:0 a fieldset refuses to shrink below its content');
});

/* ===================================================================== */

section('THE VOICE');

test('ITS LENGTH IS ITS OWN AND NO TWO VOICES SHARE ONE', () => {
  /* ASSERT THE PROPERTY, NOT THE RANKING — Pennant's suite claimed to be
   * the shortest of twelve and Forge simply was shorter. Two voices with
   * the same numbers are one voice with two names, whatever their other
   * rules say. */
  assert.strictEqual(cascadePrompt.WORDS.min, 630);
  assert.strictEqual(cascadePrompt.WORDS.max, 780);

  const maxes = [];

  for (const voice of Object.values(VOICES)) {
    const theirs = voice.WORDS || (voice.VOICE && voice.VOICE.words) || null;

    if (theirs) maxes.push(theirs.max);
  }

  assert.ok(maxes.length >= 13, 'a voice is missing its word budget');
  assert.strictEqual(new Set(maxes).size, maxes.length,
    'two voices have the same word budget');
});

test('AND THE HOME PAGE GOT ITS OWN NUMBERS TOO', () => {
  /* BEACON SHIPPED THIS BUG. Its first version set only the service-page
   * budget, so its home page came out exactly as long as Ledger's. A
   * setting read in two places has to be passed to both. */
  assert.ok(cascadePrompt.HOME, 'the home page has no lengths of its own');
  assert.notDeepStrictEqual(cascadePrompt.HOME, ledgerPrompt.HOME,
    'the home page lengths are Ledger\'s');
});

test('THE THREE HOME BRIEFS ARE ITS OWN AND NOBODY ELSE HAS THEM', () => {
  /* THIRTY-NINE BRIEFS ACROSS THE SET NOW, and the only way a fortieth is
   * new is by being checked against the thirty-nine — which is how
   * Atlas's first draft was caught repeating Quarry's. */
  assert.strictEqual(cascadePrompt.HOME_JOBS.length, 3);

  const mine = cascadePrompt.HOME_JOBS.map(j => j.trim());

  assert.strictEqual(new Set(mine).size, 3, 'two of cascade\'s three briefs are the same');

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('cascade' === key) continue;

    for (const brief of voice.HOME_JOBS || []) {
      assert.ok(!mine.includes(String(brief).trim()),
        `cascade repeats a brief from ${key}`);
    }
  }
});

test('⚠ AND THE FIRST BRIEF REFUSES TO FRIGHTEN ANYBODY', () => {
  /* "How one fault leads to another" is one sentence from a page that
   * scares somebody into calling, and this product does not do that. The
   * fence is in the brief by name rather than left to taste, because
   * taste is what a prompt has least of. */
  const first = cascadePrompt.HOME_JOBS[0];

  assert.match(first, /do not tell the reader to act/i);
  assert.match(first, /do not say what waiting costs/i);
  assert.match(first, /do not describe a worst case/i);
  assert.match(first, /do not use the words urgent or emergency/i);
});

test('AND THE ABOUT HEADING ASKS FOR A SHAPE NO OTHER VOICE ASKS FOR', () => {
  /* Ledger states what the business is; Beacon the trade and the town;
   * Anvil demands a verb; Quarry forbids one; Harbor addresses the
   * reader; Atlas begins with the town; Orchard speaks as the business;
   * Forge names a point in time; Lantern a place; Meridian two things;
   * Kiln one material; Pennant reads as a headline. Cascade is the only
   * one about the heading's GRAMMAR: two clauses, the second following
   * from the first. */
  const mine = cascadePrompt.ABOUT_HEADING;

  assert.match(mine, /TWO CLAUSES JOINED BY A COMMA/);
  assert.match(mine, /Each clause MUST have a verb in it/);

  /* ⚠ MERIDIAN IS THE COLLISION AND IT IS FENCED BY NAME. Two nouns with
   * a comma between them would satisfy both briefs, so the bare pair is
   * forbidden here — otherwise this is Meridian's heading with different
   * punctuation. */
  assert.match(mine, /MUST NOT be two nouns joined by a comma/);

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('cascade' === key) continue;

    const theirs = voice.ABOUT_HEADING;

    if (!theirs) continue;

    assert.notStrictEqual(String(theirs).trim(), mine.trim(),
      `cascade's about heading is ${key}'s`);
    assert.ok(!/TWO CLAUSES/.test(theirs), `${key} also asks for two clauses`);
  }
});

test('THE JOIN RULE IS THE TEETH, AND THE CONNECTIVE BAN IS THE OTHER HALF', () => {
  /* "Write it as a chain" produces the same disconnected paragraphs with a
   * few thens scattered in. Requiring the FIRST SENTENCE of each paragraph
   * to refer to the one above is what actually joins the page — and
   * without the second rule the model satisfies the first by opening
   * every paragraph with "Additionally" and nothing is joined at all. */
  const lines = cascadePrompt.LINES.join('\n');

  assert.match(lines, /EACH PARAGRAPH FOLLOWS FROM THE ONE BEFORE IT/);
  assert.match(lines, /first sentence of every paragraph after the first must refer/i);
  assert.match(lines, /Additionally, Furthermore, Moreover/);
  assert.match(lines, /No paragraph may be movable/);

  /* NO EXAMPLE SENTENCES. An example in a prompt comes back in the
   * output, which is the fault prompt.js's heading brief records. */
  assert.ok(!/for example[,:]? ["“]/i.test(lines), 'the rules carry an example sentence');
});

test('⚠ AND IT IS THE OPPOSITE OF ATLAS, WHICH IS THE POINT', () => {
  /* Atlas's rule is that every block must stand alone, because its
   * headings sit in the margin and a reader can enter anywhere. Cascade's
   * is that every block must NOT. The two cannot both be right for one
   * structure, and this asserts they did not quietly become the same
   * instruction. */
  const mine = cascadePrompt.LINES.join('\n').toLowerCase();
  const atlas = (VOICES.atlas.LINES || []).join('\n').toLowerCase();

  assert.ok(/follows from the one before/.test(mine));
  assert.ok(!/follows from the one before/.test(atlas),
    'atlas now asks for the same joins, so one of the two is redundant');
});

test('AND THE TWO DIVIDERS ASK FOR A FIRST AND A LAST', () => {
  /* The two ends of the chain, which is the pair this voice is for and
   * the pair left after eleven others. */
  const [first, second] = cascadePrompt.CASCADE_VOICE.extras;

  assert.deepStrictEqual(
    cascadePrompt.CASCADE_VOICE.extras.map(e => e.key),
    ['firstBreak', 'secondBreak']);

  assert.match(first.brief, /always does first on arriving/);
  assert.match(first.brief, /physical action, not a feeling or a promise/);
  assert.match(second.brief, /always done last/);
  assert.match(second.brief, /must not repeat any noun from the line above/);

  /* AND THE LAST LINE MAY NOT BE ABOUT MONEY. "We send the invoice" is
   * the true answer to "what is done last" and the wrong thing to put on
   * a band across the page. */
  assert.match(second.brief, /not be about payment, invoicing or asking for a review/);
});

test('AND THE DIVIDERS ARE EXEMPT FROM BOTH RULES, IN WRITING', () => {
  /* The system prompt refuses the marketing register by name, and the
   * dividers are the one thing on the page meant to be a pleasantry. Two
   * instructions in opposite directions is how a page ends up with
   * neither.
   *
   *     AN EXCEPTION THAT IS NOT STATED IS NOT AN EXCEPTION.
   *     IT IS TWO RULES AND A COIN TOSS.
   *
   * AND THE SECOND EXEMPTION IS THIS VOICE'S OWN: a brief demanding that
   * two unrelated straplines follow from each other would produce a false
   * join, so they are excused the join rule as well. */
  const note = cascadePrompt.CASCADE_VOICE.extrasNote;

  assert.match(note, /EXEMPT FROM THE NO-MARKETING-REGISTER RULE/);
  assert.match(note, /do not have to follow from anything before them/);
});

test('AND IT DOES NOT RECITE THE SIX SERVICES IN A SENTENCE', () => {
  /* Beacon's reason. The six are six risers in the very next step, each
   * with its name and its line, so a sentence listing them in the
   * paragraph above is the same list twice on one screen. */
  assert.strictEqual(cascadePrompt.CASCADE_VOICE.namesServices, false);
});

test('AND IT EXPORTS THE SAME SECTIONS AND STANCES AS LEDGER', () => {
  /* generate.js imports SECTIONS from the structure's prompt to count the
   * pages it is about to write. A Cascade that exported a different list
   * would be a different product, not a different layout. */
  assert.deepStrictEqual(cascadePrompt.SECTIONS, ledgerPrompt.SECTIONS);
  assert.deepStrictEqual(cascadePrompt.STANCES, ledgerPrompt.STANCES);
  assert.strictEqual(cascadePrompt.stanceFor, ledgerPrompt.stanceFor);
  assert.strictEqual(cascadePrompt.spellingFor, ledgerPrompt.spellingFor);
});

test('AND BOTH PROMPT BUILDERS RETURN A SYSTEM AND A USER', () => {
  const svc = cascadePrompt.servicePagePrompt({
    business: SITE().business,
    service: { name: 'drain cleaning', slug: 'drain-cleaning' },
    areas: ['Chicago'],
  });

  assert.strictEqual(typeof svc.system, 'string');
  assert.strictEqual(typeof svc.user, 'string');
  assert.ok(svc.system.includes('EACH PARAGRAPH FOLLOWS FROM THE ONE BEFORE IT'),
    'the service prompt lost cascade\'s own rules');

  const home = cascadePrompt.homePagePrompt({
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

  for (const match of allOf(cascade).matchAll(/class="([^"]+)"/g)) {
    for (const name of match[1].split(/\s+/)) if (name) classes.add(name);
  }

  for (const name of classes) {
    assert.ok(name.startsWith('cascade-'), `${name} is not in cascade's namespace`);
  }

  assert.ok(classes.size > 15, 'suspiciously few classes; did the markup render?');
});

test('AND EVERY RULE IN THE STYLESHEET IS TOO', () => {
  /* A stylesheet that styles a bare h2 or a bare table is a stylesheet
   * that will fight the next structure if the two are ever served
   * together. The element rules at the top are the deliberate exception
   * and are listed rather than allowed by shape. */
  const ALLOWED = new Set([
    '*', 'body', 'h1', 'h2', 'h3', 'p', 'a', 'img', ':root', 'h1,h2,h3',
  ]);

  const selectors = BASE.split('}')
    .map(block => block.split('{')[0].trim())
    .filter(Boolean)
    .filter(s => !s.startsWith('@'));

  for (const selector of selectors) {
    if (ALLOWED.has(selector)) continue;

    for (const part of selector.split(',')) {
      assert.ok(/\.cascade-/.test(part), `${part.trim()} is not scoped to cascade`);
    }
  }
});

test('THE THREE IDS ARE CASCADE\'S OWN AND APPEAR ONCE', () => {
  for (const id of ['brink', 'flight', 'landing']) {
    const count = (HOME.match(new RegExp(`id="${id}"`, 'g')) || []).length;

    assert.strictEqual(count, 1, `#${id} appears ${count} times on the home page`);
  }

  /* AND NO OTHER STRUCTURE USES THEM. Ids are what the skip link and the
   * in-page anchors point at; two structures sharing one is a link that
   * works on twelve sites and silently does not on the thirteenth. */
  for (const key of Object.keys(VOICES)) {
    if ('cascade' === key) continue;

    const theirs = String(BUILT[key]['index.html']);

    for (const id of ['brink', 'flight', 'landing']) {
      assert.ok(!theirs.includes(`id="${id}"`), `${key} also uses #${id}`);
    }
  }
});

test('AND THE FORM FIELD IDS ARE CASCADE\'S OWN', () => {
  /* Ledger n/p/e/m, Beacon bn/..., Anvil an/..., Quarry qn/..., Harbor
   * hn/..., Atlas mn/..., Orchard on/..., Forge fn/..., Lantern ln/...,
   * Meridian mdn/..., Kiln kn/..., Pennant pn/.... */
  for (const id of ['cn', 'cp', 'ce', 'cm']) {
    assert.ok(CONTACT.includes(`id="${id}"`), `the form has no #${id}`);
    assert.ok(CONTACT.includes(`for="${id}"`), `#${id} has no label`);
  }

  for (const key of Object.keys(VOICES)) {
    if ('cascade' === key) continue;

    assert.ok(!String(BUILT[key]['contact/index.html']).includes('id="cm"'),
      `${key} also uses #cm`);
  }
});

/* ===================================================================== */

section('WHAT A STRUCTURE DOES NOT OWN');

test('THE RING, THE SCHEMA AND THE CANONICAL ARE THE SITE\'S, NOT THE LAYOUT\'S', () => {
  /* Everything a structure does not own is a rule about the SITE. A
   * structure that re-decided any of them would not be a thirteenth
   * layout; it would be a second product wearing the first one's wizard. */
  assert.match(SERVICE, /rel="canonical" href="https:\/\/the-chicago-plumber\.9-x\.org\/drain-cleaning\/"/);

  /* THE HOME PAGE'S @type IS NARROWED BY TRADE — a plumber is "Plumber",
   * and LocalBusiness is only the fallback for a trade with no narrower
   * type. Pennant's suite asserted the fallback and was asserting that
   * the narrowing was broken. */
  assert.match(HOME, /"@type":"Plumber"/,
    'the home page lost its business schema, or the trade stopped narrowing it');
  assert.match(SERVICE, /"@type":"Service"/);
  assert.match(SERVICE, /cascade-onward/, 'the service page has no ring');
  assert.match(HOME, /dK3xP9mQ2vR7nL4tY8wZ/, 'the Search Console tag is gone');
});

test('AND THE LEGAL PAGES AND 404 STILL RENDER IN THIS STYLESHEET', () => {
  assert.match(LEGAL, /class="cascade-/);
  assert.match(NOTFOUND, /class="cascade-/);
  assert.match(LEGAL, /assets\/site\.css/);
  assert.match(NOTFOUND, /assets\/site\.css/);

  /* AND THE 404 IS STILL A FLIGHT OF ONE. A page with a single panel is
   * the shortest stair there is and must not throw on the way. */
  assert.match(NOTFOUND, /class="cascade-flight"/);
});

test('AND NOTHING IT RENDERS LEAKS AN HTML COMMENT', () => {
  /* It happened once, on a live domain, complete with a quoted old
   * draft. */
  for (const [path, body] of Object.entries(cascade)) {
    if (!path.endsWith('.html')) continue;

    assert.ok(!/<!--(?!\[if)/.test(String(body)), `${path} ships an HTML comment`);
  }
});

/* ===================================================================== */

console.log(`\n  ${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
