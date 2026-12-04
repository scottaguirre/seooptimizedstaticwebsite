// test-local-options-compass.js
//
// The fourteenth structure, and the only one whose headings are not
// horizontal.
//
// WHAT THIS SUITE IS GUARDING. All fourteen are served as assets/site.css
// to different sites built by the same code. The failure it exists for is
// not a crash — it is a page that renders perfectly with a stylesheet
// written for one of the other thirteen, where every selector misses,
// nothing throws, and the site goes out as unstyled text.
//
//     A STYLESHEET AND ITS MARKUP ARE ONE CHOICE, NOT TWO.
//
// AND WHAT IS NEW WITH THE FOURTEENTH:
//
//   the gutter  Every section is a grid: a 2.6rem column holding the
//               section's label turned on its side, and the content
//               beside it with the full measure. Atlas is the close one
//               and the difference is a measurement — it also puts its
//               headings beside the prose, and spends a whole column of
//               the page doing it.
//   the tag     <dfn>, and only one. The free tags after thirteen
//               structures were mark, data, dfn, q and blockquote; q and
//               blockquote need a quotation this product will not invent,
//               and mark and data have no job on a trade page.
//   the voice   BOUNDED — every claim is given its edge, and the About
//               heading MUST BE A QUESTION, which is the one shape nine
//               of the thirteen forbid by name.
//
// ⚠ THREE OF THE TESTS BELOW EXIST BECAUSE OF FAULTS FOUND BEFORE A TEST
// WAS WRITTEN. Written down here so they cannot come back:
//
//   1  THE GRID WAS ON THE CARD, whose only child is its hold — so it had
//      exactly one item in it and the gutter never existed. Caught by
//      reading the markup back, before the first screenshot.
//   2  THE RULE BESIDE THE LABEL DID NOT STRETCH. align-self:stretch with
//      height:100% — and an explicit height turns stretch off. Measured
//      at 49 pixels of rule beside a 283-pixel section, while this file's
//      own comment claimed the gutter was as tall as the section.
//   3  THE DIVIDER IGNORED THE GUTTER. Its text landed at 147 while every
//      heading on the page started at 211, which reads as a band that
//      missed rather than as a decision.
//
//     ALL THREE RENDERED AND NONE THREW. Two of them were only visible
//     as numbers. A STRUCTURE IS A THING YOU HAVE TO MEASURE, AND THEN
//     WRITE DOWN WHAT THE NUMBERS SAID.
//
//   node test-local-options-compass.js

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
};

const compassPrompt = VOICES.compass;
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
    aboutHeading: 'Where does the work stop in a Chicago two-flat?',
    about: ['First.', 'Second.'],
    firstBreak: 'One washer on one dripping tap',
    secondBreak: 'No excavation beyond the property line',
  },
  now: new Date('2026-11-20T00:00:00Z'),
  ...over,
});

const BUILT = {};
for (const key of Object.keys(VOICES)) BUILT[key] = renderSite(SITE({ structure: key }));

const compass = BUILT.compass;
const ledger = BUILT.ledger;

const allOf = files => Object.entries(files)
  .filter(([path]) => path.endsWith('.html') || path.endsWith('.css'))
  .map(([, body]) => String(body)).join('\n');

/* THE STYLESHEET WITHOUT ITS COMMENTS — the rules a suite forbids are
 * quoted in the comments explaining their removal, so a raw search matches
 * the account of the bug rather than the bug. Lantern's suite learned this
 * the hard way and every suite since has inherited the line. */
const CSS_RAW = String(compass['assets/site.css']);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');

const HOME = String(compass['index.html']);
const SERVICE = String(compass['drain-cleaning/index.html']);
const CONTACT = String(compass['contact/index.html']);
const LEGAL = String(compass['privacy-policy/index.html']);
const NOTFOUND = String(compass['404.html']);

const ruleFor = (selector) => {
  const at = CSS.indexOf(`${selector}{`);

  return -1 === at ? '' : CSS.slice(at, CSS.indexOf('}', at) + 1);
};

/* THE BODY OF THE ONE MIN-WIDTH QUERY. Taking it as a string rather than
 * trusting a selector to appear "somewhere" is the only way to tell "a
 * gutter above 820px" from "a gutter always". */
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

const WIDE = queryBody('820px');
const BASE = WIDE ? CSS.replace(WIDE, '') : CSS;

/* ===================================================================== */

section('IT IS A STRUCTURE AT ALL');

test('IT IS REGISTERED IN BOTH HALVES AND OFFERED IN THE THIRD', () => {
  assert.ok(STRUCTURES.compass, 'compass is not in theme.js');
  assert.ok(structureKeys().includes('compass'), 'compass is not in structures.js');

  const parts = structureFor('compass');

  assert.strictEqual(typeof parts.pages.homePage, 'function');
  assert.strictEqual(typeof parts.prompt.servicePagePrompt, 'function');

  const row = DESIGNS.find(d => 'compass' === d.structure);

  assert.ok(row, 'no design names compass');
  assert.strictEqual(row.id, '14');
  assert.deepStrictEqual(row.modes, [CF_MODE]);
  assert.ok(designsFor(CF_MODE).some(d => 'compass' === d.structure));
});

test('AND IT BUILDS THE SAME PAGES AS THE OTHER THIRTEEN', () => {
  const pages = Object.keys(compass).filter(p => p.endsWith('.html')).sort();
  const theirs = Object.keys(ledger).filter(p => p.endsWith('.html')).sort();

  assert.deepStrictEqual(pages, theirs);
});

test('AND THE STYLESHEET SURVIVED ITS OWN COMMENTS', () => {
  assert.ok(!CSS_RAW.includes('`'), 'there is a backtick in the stylesheet');
  assert.match(CSS, /\.compass-onward a:hover\{/,
    'the stylesheet stops before its last base rule');
  assert.ok(WIDE, 'the min-width:820px query is missing or unbalanced');
});

test('AND ITS WORDMARK HAS A ROW OF ITS OWN', () => {
  const row = STRUCTURE_INK.compass;

  assert.ok(row, 'compass has no wordmark ink');
  assert.strictEqual(row.backdrop, '#2a1f33', 'the backdrop is not the rose');
  assert.strictEqual(row.tile, '#6b2d5c');
});

/* ===================================================================== */

section('THE GUTTER, WHICH IS THE WHOLE STRUCTURE');

test('⚠ THE GRID IS ON THE HOLD, NOT ON THE CARD', () => {
  /* THE FAULT THIS REPLACES, caught by reading the markup back before the
   * first screenshot. A card's only child is its hold — the thing that
   * centres the content at 66rem and carries the side padding — so a grid
   * on the card had exactly one item in it and the gutter never existed.
   *
   *     A GRID WITH ONE CHILD IS A DIV. It renders, it throws nothing,
   *     and every column you wrote is a column of one thing. */
  assert.match(WIDE, /\.compass-card \.compass-hold\{display:grid;/,
    'the grid is not on the hold');
  assert.ok(!/\.compass-card\{display:grid/.test(CSS),
    'the grid is on the card, whose only child is the hold');

  /* AND THE MARKUP KEEPS ITS SIDE OF THAT. */
  assert.match(HOME, /<section class="compass-card"[^>]*>\s*<div class="compass-hold">/,
    'a card no longer wraps its contents in a hold');
});

test('THE GUTTER IS ONE FIXED TRACK AND EVERYTHING ELSE IS IN THE OTHER', () => {
  const grid = ruleFor('.compass-card .compass-hold');

  assert.match(grid, /grid-template-columns:var\(--cp-gutter\) 1fr/,
    'the gutter is not a fixed track beside a flexible one');
  assert.match(WIDE, /\.compass-card \.compass-hold > \*\{grid-column:2\}/,
    'the content is not pushed out of the gutter');
  assert.match(WIDE, /> \.compass-mark\{grid-column:1;grid-row:1 \/ -1;/,
    'the label does not span the section it labels');

  /* FIXED, NOT AUTO, AND THAT IS THE POINT. An unlabelled card on a page
   * of labelled ones has to line up with them, not close the gap and sit
   * 2.6rem to the left of everything else. */
  assert.match(ruleFor(':root'), /--cp-gutter:[\d.]+rem/, 'the gutter has no width');
});

test('THE LABEL IS TURNED, AND IT TAKES BOTH DECLARATIONS TO TURN IT', () => {
  /* vertical-rl alone runs the text downward, which is the Japanese
   * convention and reads as upside down in a Latin script. The pair is
   * the standard way to set a vertical label in English, and the rotation
   * is not optional decoration. */
  const mark = WIDE.slice(WIDE.indexOf('> .compass-mark{'));
  const rule = mark.slice(0, mark.indexOf('}') + 1);

  assert.match(rule, /writing-mode:vertical-rl/, 'the label is not turned');
  assert.match(rule, /transform:rotate\(180deg\)/,
    'the label is turned but reads downward, which is upside down in English');
});

test('⚠ THE RULE STRETCHES, AND IT IS NOT A BORDER ON THE LABEL', () => {
  /* THE FAULT THIS REPLACES. The first version set align-self:stretch and
   * height:100% on the rotated label and put the rule on it as a
   * border-right — and AN EXPLICIT HEIGHT TURNS STRETCH OFF, so the 100%
   * resolved against a row the content had already sized and came back as
   * the label's own height.
   *
   * MEASURED: 49 pixels of rule beside a 283-pixel section, while the
   * stylesheet's own comment said the gutter was as tall as the section
   * it labels.
   *
   *     NO SCREENSHOT SETTLES THIS. A short rule beside a small label
   *     looks like a tick mark somebody meant.
   *
   * An absolutely positioned pseudo-element pinned top to bottom needs no
   * alignment to agree with it. */
  assert.ok(!/\.compass-mark\{[^}]*border-right/.test(CSS),
    'the rule is a border on the label, so it is only as tall as the label');
  assert.ok(!/\.compass-mark\{[^}]*height:100%/.test(CSS),
    'the label has an explicit height, which turns its own stretch off');

  const spine = ruleFor('.compass-card .compass-hold::before');

  assert.ok(spine, 'the gutter has no rule');
  assert.match(spine, /position:absolute/);
  assert.match(spine, /top:0;bottom:0/, 'the rule is not pinned top to bottom');
  assert.match(spine, /left:calc\(var\(--cp-side\) \+ var\(--cp-gutter\)/,
    'the rule is not placed at the edge of the gutter track');
});

test('⚠ THE DIVIDER LINES UP WITH THE READING, NOT WITH THE GUTTER', () => {
  /* THE FAULT THIS REPLACES. The bearing is outside the grid on purpose —
   * a line across the chart rather than a section of it — but its text
   * was landing at 147 while every heading on the page started at 211.
   * Sixty-four pixels out reads as a band that missed, not as a decision. */
  assert.match(WIDE, /\.compass-bearing \.compass-hold\{padding-left:calc\(var\(--cp-side\)/,
    'the divider does not clear the gutter, so its text is out of line');

  /* AND IT IS STILL OUTSIDE THE GRID. A divider given a gutter of its own
   * would be a section with no name in it. */
  assert.ok(!/compass-bearing[^{]*\{[^}]*display:grid/.test(CSS),
    'the divider has become a card');
  /* ⚠ AND THIS CHECK LOOKS INSIDE THE DIVIDER ONLY. Its first version
   * searched 200 characters after the opening tag, which runs straight
   * past the closing </div> and into the next card — whose label is
   * exactly what it then reported. A window is not a scope. */
  const bar = HOME.slice(HOME.indexOf('<div class="compass-bearing">'));

  assert.ok(!/compass-mark/.test(bar.slice(0, bar.indexOf('</div>'))),
    'the divider carries a gutter label');
});

test('THE GUTTER IS A WIDE-SCREEN IDEA AND THE BASE IS FLAT', () => {
  /* A 2.6rem gutter on a 390px screen spends a seventh of the width on a
   * label, and vertical type in a short column wraps into two vertical
   * lines. Mobile first is not a preference here: the base is the version
   * most people see and it has to be the one that was designed. */
  assert.ok(!/writing-mode/.test(BASE),
    'the label is turned in the base rules, so a phone gets it too');
  assert.ok(!/grid-template-columns:var\(--cp-gutter\)/.test(BASE),
    'the gutter is in the base rules');

  /* AND THE FLAT VERSION IS A DESIGNED THING, not an absence. */
  const flat = ruleFor('.compass-mark');

  assert.match(flat, /display:block/);
  assert.match(flat, /text-transform:uppercase/);
  assert.match(flat, /margin:0 0 \.4rem/, 'the flat label does not sit above its section');
});

test('EVERY CARD CARRIES A LABEL, BECAUSE IT IS THE ONLY NAME IT HAS', () => {
  /* There is no heading above anything on this structure. A page of
   * labelled sections with one blank gutter reads as a label that failed
   * to load rather than as a section that did not need one. */
  for (const [path, body] of Object.entries(compass)) {
    if (!path.endsWith('.html')) continue;

    const html = String(body);
    const cards = (html.match(/<section class="compass-card/g) || []).length;
    const marks = (html.match(/<span class="compass-mark">/g) || []).length;

    assert.ok(cards > 0, `${path} has no cards`);
    assert.strictEqual(marks, cards, `${path} has ${cards} cards and ${marks} labels`);
  }
});

test('AND THE LABEL COMES FIRST IN THE SOURCE, NOT JUST IN THE GRID', () => {
  /* Grid placement does not care about source order, so a label written
   * after the heading would still be drawn in column one — and a reader
   * using a screen reader, or reading with styles off, would meet the
   * section's name after its heading rather than before it.
   *
   *     SOURCE ORDER IS THE ORDER IT IS READ IN. The grid only decides
   *     where it is drawn. */
  const at = HOME.indexOf('<span class="compass-mark">');
  const h2 = HOME.indexOf('<h2>', at - 400);

  assert.ok(at > -1, 'there is no label on the home page');
  assert.ok(h2 > at, 'the heading is written before the label it belongs to');
});

/* ===================================================================== */

section('THE ONE TAG');

test('THE SERVICES ARE A DEFINITION LIST AND EACH NAME IS A <dfn>', () => {
  /* A name and what it means is a definition list. Twelve structures
   * render the six as tiles, rows, blocks or tabs — boxes containing two
   * bits of text — and leave the relationship between those two bits to
   * the stylesheet. Here it is in the markup. */
  assert.match(HOME, /<dl class="compass-points">/, 'the services are not a definition list');
  assert.strictEqual((HOME.match(/<dfn>/g) || []).length, 6,
    'there is not one defined term per service');
  assert.strictEqual((HOME.match(/<dt>/g) || []).length, 6);
  assert.strictEqual((HOME.match(/<dd>/g) || []).length, 6);

  /* THE dfn IS INSIDE THE dt, which is the pattern the tag is for: the
   * defining instance of the term, with its definition in the dd beside
   * it. A dfn in the dd would be marking the definition as the term. */
  assert.match(HOME, /<dt><dfn>|<dt><dfn><a /,
    'the defined term is not inside its own dt');
});

test('AND NO OTHER STRUCTURE USES <dfn>', () => {
  for (const key of Object.keys(VOICES)) {
    if ('compass' === key) continue;

    assert.ok(!/<dfn/.test(String(BUILT[key]['index.html'])), `${key} also uses dfn`);
  }
});

test('AND THE HOURS ARE NOT A SECOND DEFINITION LIST', () => {
  /* The services are a dl because a name and its meaning is a definition.
   * A day and the hours it is open is a row of data, and marking both the
   * same way would make the dl mean nothing in particular.
   *
   *     A TAG USED FOR EVERYTHING MEANS NOTHING. The services list earns
   *     <dl> by not being the only thing wearing it. */
  assert.match(HOME, /<table class="compass-needle">/,
    'the hours are not a table');
  assert.strictEqual((HOME.match(/<dl /g) || []).length, 1,
    'there is more than one definition list on the page');
});

test('AND THE PAIR IS WRAPPED, SO A NAME CANNOT LEAVE ITS LINE', () => {
  /* The wrapping div is allowed inside a dl and is what lets one pair be
   * one box. Without it the dt and the dd are separate grid items and the
   * name parts company with its line at the first column break. */
  assert.match(HOME, /<div class="compass-point">\s*<dt>/,
    'the term and its definition are not wrapped together');
  assert.match(ruleFor('.compass-points'), /display:grid/);
});

/* ===================================================================== */

section('THE VOICE');

test('ITS LENGTH IS ITS OWN AND NO TWO VOICES SHARE ONE', () => {
  assert.strictEqual(compassPrompt.WORDS.min, 650);
  assert.strictEqual(compassPrompt.WORDS.max, 800);

  const maxes = [];

  for (const voice of Object.values(VOICES)) {
    const theirs = voice.WORDS || (voice.VOICE && voice.VOICE.words) || null;

    if (theirs) maxes.push(theirs.max);
  }

  assert.ok(maxes.length >= 14, 'a voice is missing its word budget');
  assert.strictEqual(new Set(maxes).size, maxes.length,
    'two voices have the same word budget');
});

test('AND THE HOME PAGE GOT ITS OWN NUMBERS TOO', () => {
  /* BEACON SHIPPED THIS BUG. Its first version set only the service-page
   * budget, so its home page came out exactly as long as Ledger's. */
  assert.ok(compassPrompt.HOME, 'the home page has no lengths of its own');
  assert.notDeepStrictEqual(compassPrompt.HOME, ledgerPrompt.HOME,
    'the home page lengths are Ledger\'s');
});

test('THE THREE HOME BRIEFS ARE ITS OWN AND NOBODY ELSE HAS THEM', () => {
  /* FORTY-TWO BRIEFS ACROSS THE SET NOW, and the only way a forty-third
   * is new is by being checked against the forty-two. */
  assert.strictEqual(compassPrompt.HOME_JOBS.length, 3);

  const mine = compassPrompt.HOME_JOBS.map(j => j.trim());

  assert.strictEqual(new Set(mine).size, 3, 'two of compass\'s three briefs are the same');

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('compass' === key) continue;

    for (const brief of voice.HOME_JOBS || []) {
      assert.ok(!mine.includes(String(brief).trim()),
        `compass repeats a brief from ${key}`);
    }
  }
});

test('⚠ AND THE COVERAGE BRIEF REFUSES TO SAY "ANYWHERE"', () => {
  /* "We cover anywhere" is the exact sentence this voice exists to
   * prevent, and a brief about how far the work reaches will produce it
   * unless told not to. */
  const second = compassPrompt.HOME_JOBS[1];

  assert.match(second, /do not say the business covers everywhere or any distance/i);
  assert.match(second, /do not promise to travel to a place that was not listed/i);
});

test('⚠ THE ABOUT HEADING MUST BE A QUESTION, AND IT IS THE ONLY ONE', () => {
  /* THE CLEANEST DISTINCTION IN THE WHOLE TABLE. Nine of the thirteen
   * voices above this one forbid a question BY NAME, and the other four
   * never produce one. The shape is not merely unused: it is the one
   * shape every other voice was explicitly told to avoid.
   *
   *     THE SET HAD THIRTEEN WAYS OF NOT ASKING. THE FOURTEENTH ASKS. */
  const mine = compassPrompt.ABOUT_HEADING;

  assert.match(mine, /A DIRECT QUESTION ending in a question mark/);

  let forbidden = 0;

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('compass' === key) continue;

    const theirs = voice.ABOUT_HEADING;

    if (!theirs) continue;

    assert.ok(!/MUST BE A|A DIRECT QUESTION/.test(theirs) || !/question/i.test(theirs)
      || /not be a question/i.test(theirs),
    `${key} also asks for a question`);

    if (/must not be a question/i.test(theirs)) forbidden += 1;
  }

  assert.ok(forbidden >= 9,
    `only ${forbidden} other voices forbid a question; the claim that this shape is unused is weaker than it looks`);
});

test('AND IT FORBIDS THE QUESTION THAT IS REALLY AN ADVERTISEMENT', () => {
  /* "Looking for a plumber in Chicago?" is a question in form and an
   * advertisement in fact, and it is what this brief gets back unless it
   * forbids it by name. */
  const mine = compassPrompt.ABOUT_HEADING;

  assert.match(mine, /must not ask whether the reader is looking for, needs, wants or is searching for anything/i);
  assert.match(mine, /MUST NOT be a question whose answer is obviously yes/);
  assert.match(mine, /not be longer than twelve words/);
});

test('THE EDGE RULE IS THE TEETH, AND THE FALSE-LIMIT FENCE IS THE OTHER HALF', () => {
  /* "Say what is included" produces a list of everything, which is what
   * the page would have said anyway. Requiring each section to name one
   * thing it does NOT cover is what makes the boundary real.
   *
   * ⚠ AND WITHOUT THE SECOND RULE the model satisfies the first with "we
   * don't cut corners" — a boast wearing a limit's clothes. */
  const lines = compassPrompt.LINES.join('\n');

  assert.match(lines, /GIVE EVERY CLAIM ITS EDGE/);
  assert.match(lines, /name one thing it does not/);
  assert.match(lines, /Never write a false limit like not cutting corners/);
  assert.match(lines, /Do not say the business handles everything, anything, any job/);

  /* AND THE BANNED-WORD LIST CARRIES THE TWO THIS VOICE ADDS. */
  assert.match(lines, /full-service, one-stop/);

  /* NO EXAMPLE SENTENCES. An example in a prompt comes back in the
   * output. */
  assert.ok(!/for example[,:]? ["“]/i.test(lines), 'the rules carry an example sentence');
});

test('⚠ AND IT IS NOT MERIDIAN, WHICH IS THE NEAREST VOICE', () => {
  /* Meridian's axis is the DISTINCTION — two things a customer confuses,
   * held apart. This one is the EDGE of a single thing: how far it goes.
   *
   *     WHICH OF THESE TWO IS IT, versus HOW FAR DOES THIS ONE GO.
   *
   * The two briefs are checked against each other rather than assumed
   * different, because Atlas's first version was Quarry's rule with a
   * different cap on it. */
  const mine = compassPrompt.LINES.join('\n').toLowerCase();
  const meridian = (VOICES.meridian.LINES || []).join('\n').toLowerCase();

  assert.ok(/name one thing it does not/.test(mine));
  assert.ok(!/name one thing it does not/.test(meridian),
    'meridian now asks for an exclusion too, so one of the two is redundant');
});

test('AND THE TWO DIVIDERS ASK FOR THE SMALLEST JOB AND A JOB NOT DONE', () => {
  const [first, second] = compassPrompt.COMPASS_VOICE.extras;

  assert.deepStrictEqual(
    compassPrompt.COMPASS_VOICE.extras.map(e => e.key),
    ['firstBreak', 'secondBreak']);

  assert.match(first.brief, /smallest job in this trade that is still worth a visit/);
  assert.match(second.brief, /work people often ask this trade for that it does not do/);
  assert.match(second.brief, /never a false limit like not cutting corners/);
  assert.match(second.brief, /must not repeat any noun from the line above/);

  /* ⚠ THE SECOND IS THE ONLY DIVIDER IN THE SET ALLOWED TO BE A NEGATIVE,
   * and that is deliberate. On any other structure a band across the page
   * saying what is not done would be a strange thing to put there; on
   * this one it is the structure's whole argument in nine words. */
  assert.match(second.brief, /Do not apologise for it, do not recommend anybody else/);
});

test('AND THE DIVIDERS ARE EXEMPT FROM BOTH RULES, IN WRITING', () => {
  /*     AN EXCEPTION THAT IS NOT STATED IS NOT AN EXCEPTION.
   *     IT IS TWO RULES AND A COIN TOSS. */
  const note = compassPrompt.COMPASS_VOICE.extrasNote;

  assert.match(note, /EXEMPT FROM THE NO-MARKETING-REGISTER RULE/);
  assert.match(note, /itself an exclusion, so it does not also have to name one/);
});

test('AND IT DOES NOT RECITE THE SIX SERVICES IN A SENTENCE', () => {
  assert.strictEqual(compassPrompt.COMPASS_VOICE.namesServices, false);
});

test('AND IT EXPORTS THE SAME SECTIONS AND STANCES AS LEDGER', () => {
  assert.deepStrictEqual(compassPrompt.SECTIONS, ledgerPrompt.SECTIONS);
  assert.deepStrictEqual(compassPrompt.STANCES, ledgerPrompt.STANCES);
  assert.strictEqual(compassPrompt.stanceFor, ledgerPrompt.stanceFor);
  assert.strictEqual(compassPrompt.spellingFor, ledgerPrompt.spellingFor);
});

test('AND BOTH PROMPT BUILDERS RETURN A SYSTEM AND A USER', () => {
  const svc = compassPrompt.servicePagePrompt({
    business: SITE().business,
    service: { name: 'drain cleaning', slug: 'drain-cleaning' },
    areas: ['Chicago'],
  });

  assert.strictEqual(typeof svc.system, 'string');
  assert.strictEqual(typeof svc.user, 'string');
  assert.ok(svc.system.includes('GIVE EVERY CLAIM ITS EDGE'),
    'the service prompt lost compass\'s own rules');

  const home = compassPrompt.homePagePrompt({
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

  for (const match of allOf(compass).matchAll(/class="([^"]+)"/g)) {
    for (const name of match[1].split(/\s+/)) if (name) classes.add(name);
  }

  for (const name of classes) {
    assert.ok(name.startsWith('compass-'), `${name} is not in compass's namespace`);
  }

  assert.ok(classes.size > 15, 'suspiciously few classes; did the markup render?');
});

test('AND EVERY RULE IN THE STYLESHEET IS TOO', () => {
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
      assert.ok(/\.compass-/.test(part), `${part.trim()} is not scoped to compass`);
    }
  }
});

test('THE THREE IDS ARE COMPASS\'S OWN AND APPEAR ONCE', () => {
  for (const id of ['rose', 'cardinals', 'waypoint']) {
    const count = (HOME.match(new RegExp(`id="${id}"`, 'g')) || []).length;

    assert.strictEqual(count, 1, `#${id} appears ${count} times on the home page`);
  }

  /* ⚠ "bearing" IS MERIDIAN'S ID AND IT IS A COMPASS WORD, which is the
   * kind of collision a chart-maker's vocabulary walks into. It is used
   * here as a CLASS, which is namespaced and therefore free. */
  assert.ok(!/id="bearing"/.test(HOME), 'compass has taken meridian\'s id');
  assert.match(HOME, /class="compass-bearing"/);

  for (const key of Object.keys(VOICES)) {
    if ('compass' === key) continue;

    const theirs = String(BUILT[key]['index.html']);

    for (const id of ['rose', 'cardinals', 'waypoint']) {
      assert.ok(!theirs.includes(`id="${id}"`), `${key} also uses #${id}`);
    }
  }
});

test('AND THE FORM FIELD IDS ARE COMPASS\'S OWN', () => {
  /* Ledger n/p/e/m, Beacon bn/..., Anvil an/..., Quarry qn/..., Harbor
   * hn/..., Atlas mn/..., Orchard on/..., Forge fn/..., Lantern ln/...,
   * Meridian mdn/..., Kiln kn/..., Pennant pn/..., Cascade cn/.... */
  for (const id of ['csn', 'csp', 'cse', 'csm']) {
    assert.ok(CONTACT.includes(`id="${id}"`), `the form has no #${id}`);
    assert.ok(CONTACT.includes(`for="${id}"`), `#${id} has no label`);
  }

  for (const key of Object.keys(VOICES)) {
    if ('compass' === key) continue;

    assert.ok(!String(BUILT[key]['contact/index.html']).includes('id="csm"'),
      `${key} also uses #csm`);
  }
});

test('AND IT DOES NOT GROUP ITS FORM FIELDS, BECAUSE CASCADE DOES', () => {
  /* Cascade claims fieldset and legend and is right to. A second
   * structure doing the same thing is a second structure with Cascade's
   * markup, which is the one thing a fourteenth layout may not be. */
  assert.ok(!/<fieldset/.test(CONTACT), 'compass has taken cascade\'s tags');
});

/* ===================================================================== */

section('WHAT A STRUCTURE DOES NOT OWN');

test('THE RING, THE SCHEMA AND THE CANONICAL ARE THE SITE\'S, NOT THE LAYOUT\'S', () => {
  assert.match(SERVICE, /rel="canonical" href="https:\/\/the-chicago-plumber\.9-x\.org\/drain-cleaning\/"/);
  assert.match(HOME, /"@type":"Plumber"/,
    'the home page lost its business schema, or the trade stopped narrowing it');
  assert.match(SERVICE, /"@type":"Service"/);
  assert.match(SERVICE, /compass-onward/, 'the service page has no ring');
  assert.match(HOME, /dK3xP9mQ2vR7nL4tY8wZ/, 'the Search Console tag is gone');
});

test('AND THE LEGAL PAGES AND 404 STILL RENDER IN THIS STYLESHEET', () => {
  assert.match(LEGAL, /class="compass-/);
  assert.match(NOTFOUND, /class="compass-/);
  assert.match(LEGAL, /assets\/site\.css/);
  assert.match(NOTFOUND, /assets\/site\.css/);
});

test('AND NOTHING IT RENDERS LEAKS AN HTML COMMENT', () => {
  for (const [path, body] of Object.entries(compass)) {
    if (!path.endsWith('.html')) continue;

    assert.ok(!/<!--(?!\[if)/.test(String(body)), `${path} ships an HTML comment`);
  }
});

/* ===================================================================== */

console.log(`\n  ${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
