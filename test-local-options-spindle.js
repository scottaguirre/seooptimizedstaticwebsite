// test-local-options-spindle.js
//
// The twentieth and last structure: the only page with no colour on it,
// and the only one with a hanging indent.
//
// WHAT THIS SUITE IS GUARDING. All twenty are served as assets/site.css
// to different sites built by the same code. The failure it exists for is
// not a crash — it is a page that renders perfectly with a stylesheet
// written for one of the other nineteen, where every selector misses,
// nothing throws, and the site goes out as unstyled text.
//
//     A STYLESHEET AND ITS MARKUP ARE ONE CHOICE, NOT TWO.
//
// TWO PROPERTIES, BOTH COUNTED BEFORE THEY WERE CHOSEN:
//
//   the hang   text-indent is in no other stylesheet in the set.
//   the grey   all nineteen others have a chromatic accent, from
//              Anvil's 96% saturation down to Quarry's olive at 40%.
//              This one is 0%.
//
// ⚠ AND THE SECOND ONE CARRIES AN OBLIGATION THE OTHER NINETEEN DO NOT.
// A page with no hue cannot signal with one, so everything that normally
// does has to carry a second cue — which is WCAG 1.4.1, satisfied
// everywhere else in this set by simply having a colour available.
//
//     A MONOCHROME PAGE IS NOT AN ACCESSIBILITY WIN BY DEFAULT. IT IS
//     A PAGE THAT HAS SPENT ITS ONLY SIGNAL AND HAS TO FIND ANOTHER.
//
// So this suite checks the underlines and the current-page marker as
// hard as it checks the hang, and it checks the hang by the ARITHMETIC
// that makes it work rather than by the presence of a property.
//
//   node test-local-options-spindle.js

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
  ember: require('./utils/localOptions/prompt-ember'),
  thicket: require('./utils/localOptions/prompt-thicket'),
  spindle: require('./utils/localOptions/prompt-spindle'),
};

const spindlePrompt = VOICES.spindle;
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
    ],
  })),
  home: {
    h1: 'ignored', sub: 'Same-week appointments.',
    title: 'The Chicago Plumber', meta: 'A description.',
    aboutHeading: 'Clearing Chicago drains the same way every time',
    about: ['First.', 'Second.'],
    firstBreak: 'The trap comes off every time',
    secondBreak: 'A seal nobody should fit twice',
  },
  now: new Date('2026-11-21T00:00:00Z'),
  ...over,
});

const BUILT = {};
for (const key of Object.keys(VOICES)) BUILT[key] = renderSite(SITE({ structure: key }));

const spindle = BUILT.spindle;
const ledger = BUILT.ledger;

const allOf = files => Object.entries(files)
  .filter(([path]) => path.endsWith('.html') || path.endsWith('.css'))
  .map(([, body]) => String(body)).join('\n');

const CSS_RAW = String(spindle['assets/site.css']);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');

const HOME = String(spindle['index.html']);
const SERVICE = String(spindle['drain-cleaning/index.html']);
const CONTACT = String(spindle['contact/index.html']);
const LEGAL = String(spindle['privacy-policy/index.html']);
const NOTFOUND = String(spindle['404.html']);

/* ANCHORED AT THE START OF A LINE — Lattice's suite learned that a
 * selector is a substring of every selector that ends with it. */
const ruleFor = (selector) => {
  const at = CSS.search(new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\{`));

  if (-1 === at) return '';

  const open = CSS.indexOf('{', at);

  return CSS.slice(CSS.indexOf(selector, at), CSS.indexOf('}', open) + 1);
};

const PAGES = Object.entries(spindle)
  .filter(([path]) => path.endsWith('.html'))
  .map(([path, body]) => ({ path, html: String(body) }));

function lum(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));

  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function contrast(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);

  return (hi + 0.05) / (lo + 0.05);
}

/** The saturation of a hex, 0-100. The whole of this layout's second half. */
function saturation(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16));
  const max = Math.max(...c);

  return max ? Math.round(((max - Math.min(...c)) / max) * 100) : 0;
}

/* ===================================================================== */

section('IT IS A STRUCTURE AT ALL');

test('IT IS REGISTERED IN BOTH HALVES AND OFFERED IN THE THIRD', () => {
  assert.ok(STRUCTURES.spindle, 'spindle is not in theme.js');
  assert.ok(structureKeys().includes('spindle'), 'spindle is not in structures.js');

  const parts = structureFor('spindle');

  assert.strictEqual(typeof parts.pages.homePage, 'function');
  assert.strictEqual(typeof parts.prompt.servicePagePrompt, 'function');

  const row = DESIGNS.find(d => 'spindle' === d.structure);

  assert.ok(row, 'no design names spindle');
  assert.strictEqual(row.id, '20');
  assert.strictEqual(row.imageSet, 'set-20');
  assert.deepStrictEqual(row.modes, [CF_MODE]);
  assert.ok(designsFor(CF_MODE).some(d => 'spindle' === d.structure));

  /* AND THE SET IS TWENTY, which is the number Edwin asked for on 20
   * November and the reason this file exists. */
  assert.strictEqual(structureKeys().length, 20);
  assert.strictEqual(DESIGNS.length, 20);
});

test('AND IT BUILDS THE SAME PAGES AS THE OTHER NINETEEN', () => {
  const pages = Object.keys(spindle).filter(p => p.endsWith('.html')).sort();
  const theirs = Object.keys(ledger).filter(p => p.endsWith('.html')).sort();

  assert.deepStrictEqual(pages, theirs);
});

test('AND THE STYLESHEET SURVIVED ITS OWN COMMENTS', () => {
  assert.ok(!CSS_RAW.includes('`'), 'there is a backtick in the stylesheet');
  assert.match(CSS, /\.spindle-roving p\{/, 'the stylesheet stops before its last base rule');
});

test('AND ITS WORDMARK HAS A ROW OF ITS OWN', () => {
  const row = STRUCTURE_INK.spindle;

  assert.ok(row, 'spindle has no wordmark ink');
  assert.ok(contrast(row.ink, row.backdrop) >= 4.5,
    `the wordmark is ${contrast(row.ink, row.backdrop).toFixed(2)}:1`);

  /* ⚠ AND ITS TILE IS THE ONLY ONE IN THE TABLE WITH NO COLOUR IN IT,
   * which is the same claim the page makes and has to hold in both
   * places: a grey page with a coloured favicon is a structure that gave
   * up at the browser tab. */
  assert.strictEqual(saturation(row.tile), 0,
    `the favicon tile is ${saturation(row.tile)}% saturated on the one layout with no colour`);

  for (const [key, theirs] of Object.entries(STRUCTURE_INK)) {
    if ('spindle' === key || !theirs.tile) continue;

    assert.ok(saturation(theirs.tile) > 0,
      `${key}'s tile has no colour either, so spindle's is not its own`);
  }
});

/* ===================================================================== */

section('THE GREY, AND WHAT A PAGE OWES WHEN IT HAS SPENT ITS ONLY SIGNAL');

test('⚠ THERE IS NO HUE IN THE PALETTE, AND THERE IS IN ALL NINETEEN OTHERS', () => {
  const root = ruleFor(':root');
  const mine = [...root.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})/gi)];

  assert.ok(mine.length >= 6, 'the palette is suspiciously short');

  for (const [, name, hex] of mine) {
    assert.strictEqual(saturation(hex), 0,
      `${name} is ${hex}, which is ${saturation(hex)}% saturated`);
  }

  /* AND NOWHERE ELSE IN THE STYLESHEET EITHER. A palette of greys with
   * one coloured rule hard-coded three hundred lines down is the way
   * this claim actually dies. */
  for (const [, hex] of CSS.matchAll(/(#[0-9a-f]{6})\b/gi)) {
    assert.strictEqual(saturation(hex), 0, `${hex} is a colour, outside the palette`);
  }

  /* AND THE OTHER NINETEEN DO HAVE ONE, or this is not a property worth
   * claiming. */
  for (const key of Object.keys(VOICES)) {
    if ('spindle' === key) continue;

    const theirs = String(BUILT[key]['assets/site.css']).replace(/\/\*[\s\S]*?\*\//g, '');
    const best = Math.max(0, ...[...theirs.matchAll(/#[0-9a-f]{6}\b/gi)]
      .map(m => saturation(m[0])));

    assert.ok(best >= 30,
      `${key}'s most saturated colour is only ${best}%, so spindle is not the grey one`);
  }
});

test('⚠ SO EVERY LINK IS UNDERLINED, IN THE BODY AND IN THE FOOT', () => {
  /* WCAG 1.4.1. Every other structure in this set satisfies it by having
   * a colour available for links; this one has none, so an
   * un-underlined link is a word in the same ink as the sentence round
   * it. */
  const link = ruleFor('a');

  assert.match(link, /text-decoration:underline/, 'the base link rule has no underline');
  assert.match(link, /color:var\(--sp-ink\)/, 'links are a different ink from the text');

  /* AND NOTHING TAKES IT OFF AGAIN IN THE READING. The header and the
   * footer are allowed to: they are solid near-black blocks where a
   * nav item is obviously a nav item, which is a position cue, not a
   * colour one. */
  const stripped = CSS.match(/text-decoration:none/g) || [];
  const allowed = [...CSS.matchAll(/(^|\n)([^{@\n][^{]*)\{[^}]*text-decoration:none/g)]
    .map(m => m[2].trim());

  for (const selector of allowed) {
    assert.ok(/distaff|treadle|bobbin|skip/.test(selector),
      `${selector} removes the underline outside the header and the footer`);
  }

  assert.ok(stripped.length === allowed.length, 'an underline is removed somewhere unparsed');
});

test('⚠ AND THE CURRENT PAGE IS MARKED BY WEIGHT AND A RULE, NOT A TINT', () => {
  /* "The current one is a slightly brighter grey" is WCAG 1.4.1 failing
   * quietly: a reader who cannot tell two greys apart has no second
   * cue. */
  const rule = ruleFor('.spindle-treadle a[aria-current=page]');

  assert.ok(rule, 'the current page is not marked at all');
  assert.match(rule, /font-weight:/, 'the current page is marked by colour alone');
  assert.match(rule, /box-shadow:inset/, 'the current page has no rule under it');

  /* AND THE MARKUP CARRIES aria-current, which is the cue that reaches
   * somebody who sees neither. */
  assert.match(HOME, /<a href="[^"]*" aria-current="page">Home<\/a>/);
  assert.match(SERVICE, /aria-current="page"/);
});

test('AND THE FOCUS RING IS HEAVIER, BECAUSE IT CANNOT BE BRIGHTER', () => {
  const ring = ruleFor('.spindle-form input:focus,.spindle-form textarea:focus');

  assert.ok(ring, 'the fields have no focus rule');

  const width = Number((ring.match(/outline:(\d+)px/) || [])[1]);

  assert.ok(width >= 3, `the focus ring is ${width}px on a page with no accent to tint it`);
  assert.match(ring, /outline-offset:/, 'the ring sits on the border and disappears into it');
});

test('AND THE INKS CLEAR THEIR FLOORS', () => {
  const root = ruleFor(':root');
  const read = name => (root.match(new RegExp(`${name}:(#[0-9a-f]{6})`, 'i')) || [])[1];

  const page = read('--sp-page');
  const ink = read('--sp-ink');
  const soft = read('--sp-soft');
  const deep = read('--sp-deep');
  const deepSoft = read('--sp-deep-soft');
  const panel = read('--sp-panel');

  assert.ok(page && ink && soft && deep && deepSoft && panel, 'a palette colour is missing');
  assert.ok(contrast(ink, page) >= 7, `body ink is ${contrast(ink, page).toFixed(2)}:1`);
  assert.ok(contrast(soft, page) >= 4.5, `the soft ink is ${contrast(soft, page).toFixed(2)}:1`);
  assert.ok(contrast(ink, panel) >= 7, `body ink on the panel is ${contrast(ink, panel).toFixed(2)}:1`);
  assert.ok(contrast('#ffffff', deep) >= 7, `the header ink is ${contrast('#ffffff', deep).toFixed(2)}:1`);
  assert.ok(contrast(deepSoft, deep) >= 4.5,
    `the header's soft ink is ${contrast(deepSoft, deep).toFixed(2)}:1`);
});

/* ===================================================================== */

section('THE HANG, WHICH IS TWO DECLARATIONS OR IT IS NOTHING');

test('⚠ ONE CUSTOM PROPERTY, PADDED ONCE AND NEGATED ONCE', () => {
  /* THE PADDING AND THE INDENT HAVE TO BE THE SAME NUMBER. If they ever
   * stop matching, every heading on the site either overhangs into the
   * gutter or stops hanging at all — and both look like a layout that
   * broke rather than one that was designed.
   *
   *     TWO NUMBERS THAT AGREE TODAY IS TWO NUMBERS THAT DISAGREE
   *     AFTER SOMEBODY TIDIES ONE OF THEM. */
  assert.match(ruleFor('.spindle-column'), /padding-left:var\(--sp-hang\)/,
    'the column is not padded from the hang property');
  assert.match(ruleFor('.spindle-hang'), /text-indent:calc\(var\(--sp-hang\) \* -1\)/,
    'the hanging line is not pulled back by the same property');

  /* AND NEITHER IS A LITERAL. */
  assert.ok(!/padding-left:[\d.]+(rem|px)/.test(ruleFor('.spindle-column')));
  assert.ok(!/text-indent:-[\d.]+(rem|px)/.test(CSS),
    'something hangs by a hard-coded amount');
});

test('AND text-indent IS IN THIS STYLESHEET AND IN NO OTHER', () => {
  assert.match(CSS, /text-indent:/);

  for (const key of Object.keys(VOICES)) {
    if ('spindle' === key) continue;

    assert.ok(!String(BUILT[key]['assets/site.css']).includes('text-indent'),
      `${key} hangs something too, so spindle's mechanism is not its own`);
  }
});

test('⚠ AND EVERY HEADING ON EVERY PAGE HANGS, NOT JUST THE FIRST', () => {
  /* A MECHANISM THAT STOPS BELOW THE FOLD IS A MECHANISM NOBODY
   * BELIEVES. draft() hangs the section heading; the h3s inside a
   * service page's own writing come from prose(), and a page that hangs
   * at the top and goes flush-left halfway down reads as broken.
   *
   * ⚠ INSIDE <main>, AND THE FIRST VERSION OF THIS TEST SAID EVERY
   * HEADING ON THE PAGE. It failed on the footer, and the footer was
   * right: the hang is the reading column's ragged left edge, and the
   * bobbin is a dark three-column block whose h3s are labels above
   * lists. A label hanging out of a column it shares with two others
   * is not the mechanism extended, it is the mechanism misapplied.
   *
   *     THE SCOPE OF A MECHANISM IS PART OF THE MECHANISM. */
  for (const { path, html } of PAGES) {
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));

    assert.ok(main.length > 100, `${path} has no main`);

    for (const m of main.matchAll(/<(h1|h2|h3)([^>]*)>/g)) {
      assert.match(m[2], /class="[^"]*spindle-hang/,
        `${path} has a ${m[1]} in its reading that does not hang: ${m[0]}`);
    }

    /* AND THE FOOTER'S DO NOT, which is the other half of the claim. */
    const foot = html.slice(html.indexOf('<footer'));

    assert.ok(!/spindle-hang/.test(foot),
      `${path} hangs something in the footer, where there is no column to hang out of`);
  }
});

test('AND SO DOES EVERY LIST ITEM IN THE READING', () => {
  /* THE CONTACT PAGE'S READY LIST IS THE ONE NOT BUILT BY ply(), so it
   * is the one that keeps its browser bullets and its browser indent. */
  const ready = CONTACT.match(/<ul class="spindle-ready">[\s\S]*?<\/ul>/);

  assert.ok(ready, 'the contact page has no ready list');

  for (const m of ready[0].matchAll(/<li([^>]*)>/g)) {
    assert.match(m[1], /class="[^"]*spindle-hang/, 'a ready-list item does not hang');
  }

  assert.match(ruleFor('.spindle-ready'), /list-style:none/,
    'the ready list keeps its browser bullets, which fight the hang');

  /* AND THE SERVICES, WHICH DO COME FROM ply(). */
  const ply = HOME.match(/<ul class="spindle-ply">[\s\S]*?<\/ul>/)[0];

  assert.strictEqual((ply.match(/spindle-hang/g) || []).length, 6,
    'not every service heading hangs');
});

test('AND THE HANG IS THERE AT EVERY WIDTH', () => {
  /* UNLIKE THICKET'S TRUNK, WHICH GENUINELY CANNOT WORK ON A PHONE,
   * there is no width at which a hanging indent stops being possible —
   * it just gets smaller. A clamp, not a media query, and no rule in
   * any query turns it off. */
  assert.match(ruleFor(':root'), /--sp-hang:clamp\(/,
    'the hang is a fixed size rather than one that scales');
  assert.ok(!/@media[^{]*\{[^@]*text-indent/.test(CSS),
    'the hang is changed inside a media query');
  assert.ok(!/@media[^{]*\{[^@]*\.spindle-column\{/.test(CSS),
    'the column padding is changed inside a media query');
});

/* ===================================================================== */

section('THE VOICE');

test('ITS LENGTH IS ITS OWN AND NO TWO VOICES SHARE ONE', () => {
  assert.strictEqual(spindlePrompt.WORDS.min, 530);
  assert.strictEqual(spindlePrompt.WORDS.max, 670);

  const maxes = [];

  for (const voice of Object.values(VOICES)) {
    const theirs = voice.WORDS || (voice.VOICE && voice.VOICE.words) || null;

    if (theirs) maxes.push(theirs.max);
  }

  assert.strictEqual(maxes.length, 20, 'a voice is missing its word budget');
  assert.strictEqual(new Set(maxes).size, maxes.length,
    'two voices have the same word budget');
});

test('AND THE HOME PAGE GOT ITS OWN NUMBERS TOO', () => {
  assert.ok(spindlePrompt.HOME, 'the home page has no lengths of its own');

  const seen = [];

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('spindle' === key || !voice.HOME) continue;

    seen.push(JSON.stringify(voice.HOME));
  }

  assert.ok(!seen.includes(JSON.stringify(spindlePrompt.HOME)),
    'spindle\'s home page lengths are another voice\'s');
});

test('THE THREE HOME BRIEFS ARE ITS OWN AND NOBODY ELSE HAS THEM', () => {
  assert.strictEqual(spindlePrompt.HOME_JOBS.length, 3);

  const mine = spindlePrompt.HOME_JOBS.map(j => j.trim());

  assert.strictEqual(new Set(mine).size, 3, 'two of spindle\'s three briefs are the same');

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('spindle' === key) continue;

    for (const brief of voice.HOME_JOBS || []) {
      assert.ok(!mine.includes(String(brief).trim()),
        `spindle repeats a brief from ${key}`);
    }
  }
});

test('⚠ INVARIANCE, WITH THE TEST THAT STOPS IT BEING A PROCESS LIST', () => {
  /* "FIRST WE ASSESS, THEN WE DIAGNOSE, THEN WE REPAIR" IS NOT A
   * ROUTINE. IT IS THE WORD "WORK" IN THREE INSTALMENTS.
   *
   * Ask what is always done and the model returns the generic shape of
   * any job in any trade. The teeth are the requirement that a step
   * named would be WRONG on a neighbouring trade's site. */
  const lines = spindlePrompt.LINES.join('\n');

  assert.match(lines, /SAY WHAT IS DONE EVERY TIME, not what is usually done/);
  assert.match(lines, /EVERY STEP NAMED MUST BE WRONG FOR A DIFFERENT TRADE/);
  assert.match(lines, /roofer/, 'the trade test is abstract, so it will be read as a style note');
  assert.match(lines, /Never write that the job is assessed, diagnosed and then carried out/);
  assert.match(lines, /the word work in instalments/);

  /* AND THE STEP DONE ANYWAY IS WORTH MORE THAN THE ONE DONE
   * SOMETIMES, which is the sentence that makes this voice useful. */
  assert.match(lines, /done even when it turns out to have been unnecessary/);

  /* AND IT MAY NOT BECOME A BOAST, which is what a routine turns into
   * on a trade site without being told. */
  assert.match(lines, /Do not present the routine as a reason this business is better/);

  assert.ok(!/for example[,:]? ["“]/i.test(lines), 'the rules carry an example sentence');
});

test('⚠ AND IT IS NEITHER FORGE NOR THICKET, WHICH ARE THE NEAREST', () => {
  /* Forge names a POINT IN TIME inside one job. Thicket sorts jobs into
   * kinds and names the order causes are ruled out in. This names what
   * is the same ACROSS jobs — the part the sorting never reaches. */
  const mine = spindlePrompt.HOME_JOBS.join('\n');

  assert.match(mine, /recurs on every job, not a stage within one job/,
    'nothing in the briefs fences this off from forge');
  assert.match(mine, /regardless of what the call was about/);

  for (const key of ['forge', 'thicket']) {
    const theirs = (VOICES[key].HOME_JOBS || []).join('\n');

    assert.ok(!/recurs on every job/.test(theirs),
      `${key} now asks for the same thing, so one of the two is redundant`);
  }
});

test('⚠ THE ABOUT HEADING BEGINS WITH AN -ING WORD, FENCED TWO WAYS', () => {
  /* ANVIL must CONTAIN an active verb describing work — which a gerund
   * first would satisfy too, so the difference is POSITION and this
   * brief insists on the first word where Anvil never does.
   *
   * LATTICE must BEGIN WITH A PREPOSITION, and a heading cannot begin
   * with two parts of speech, so those two are exclusive by
   * construction. */
  const mine = spindlePrompt.ABOUT_HEADING;

  assert.match(mine, /MUST BEGIN WITH AN -ING WORD/);
  assert.match(mine, /as the very first word/);
  assert.match(mine, /MUST NOT begin with a preposition/);

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('spindle' === key) continue;

    const theirs = voice.ABOUT_HEADING;

    if (!theirs) continue;

    assert.notStrictEqual(String(theirs).trim(), mine.trim(),
      `spindle's about heading is ${key}'s`);
    assert.ok(!/-ING WORD/.test(theirs), `${key} also asks for a gerund`);
  }

  assert.match(VOICES.lattice.ABOUT_HEADING, /PREPOSITION/,
    'lattice no longer asks for a preposition, so the two are no longer exclusive');
  assert.match(VOICES.anvil.ABOUT_HEADING, /verb/i,
    'anvil no longer asks for a verb, so the position fence guards nothing');
});

test('AND THE TWO DIVIDERS ASK FOR AN ALWAYS AND A NEVER-TWICE', () => {
  const [first, second] = spindlePrompt.SPINDLE_VOICE.extras;

  assert.deepStrictEqual(
    spindlePrompt.SPINDLE_VOICE.extras.map(e => e.key),
    ['firstBreak', 'secondBreak']);

  assert.match(first.brief, /done on every single job in this trade/);
  /* ⚠ A STEP, NOT A TOOL — because Lantern's pair already asks for
   * something carried, and this voice's first home brief is about what
   * is carried in. */
  assert.match(first.brief, /must be a step or an action rather than a tool or an object/);
  assert.match(second.brief, /should never have to be done twice/);
  assert.match(second.brief, /must not repeat any noun from the line above/);
});

test('AND THE DIVIDERS ARE EXCUSED THE TRADE TEST, IN WRITING', () => {
  const note = spindlePrompt.SPINDLE_VOICE.extrasNote;

  assert.match(note, /EXEMPT FROM THE NO-MARKETING-REGISTER RULE/);
  assert.match(note, /exempt from the rule that every step named must be wrong for a different trade/);
  assert.match(note, /NOT exempt from the rule against presenting the routine as a reason/);
});

test('AND IT DOES NOT RECITE THE SIX SERVICES IN A SENTENCE', () => {
  assert.strictEqual(spindlePrompt.SPINDLE_VOICE.namesServices, false);
});

test('AND IT EXPORTS THE SAME SECTIONS AND STANCES AS LEDGER', () => {
  assert.deepStrictEqual(spindlePrompt.SECTIONS, ledgerPrompt.SECTIONS);
  assert.deepStrictEqual(spindlePrompt.STANCES, ledgerPrompt.STANCES);
  assert.strictEqual(spindlePrompt.stanceFor, ledgerPrompt.stanceFor);
  assert.strictEqual(spindlePrompt.spellingFor, ledgerPrompt.spellingFor);
});

test('AND BOTH PROMPT BUILDERS RETURN A SYSTEM AND A USER', () => {
  const svc = spindlePrompt.servicePagePrompt({
    business: SITE().business,
    service: { name: 'drain cleaning', slug: 'drain-cleaning' },
    areas: ['Chicago'],
  });

  assert.strictEqual(typeof svc.system, 'string');
  assert.ok(svc.system.includes('SAY WHAT IS DONE EVERY TIME'),
    'the service prompt lost spindle\'s own rules');

  const home = spindlePrompt.homePagePrompt({
    business: SITE().business, services: SITE().services, areas: ['Chicago'],
  });

  assert.strictEqual(typeof home.system, 'string');
  assert.strictEqual(typeof home.user, 'string');
});

/* ===================================================================== */

section('THE NAMESPACE');

test('EVERY CLASS IT USES IS ITS OWN', () => {
  const classes = new Set();

  for (const match of allOf(spindle).matchAll(/class="([^"]+)"/g)) {
    for (const name of match[1].split(/\s+/)) if (name) classes.add(name);
  }

  for (const name of classes) {
    assert.ok(name.startsWith('spindle-'), `${name} is not in spindle's namespace`);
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
      assert.ok(/\.spindle-/.test(part), `${part.trim()} is not scoped to spindle`);
    }
  }
});

test('AND NOTHING OF ANOTHER STRUCTURE LEAKS IN', () => {
  /* AS A CLASS OR A SELECTOR, NOT AS A SUBSTRING — Forge's accent
   * variable is --fg-ember-ink, and a bare includes() reports that as
   * ember leaking. */
  const built = allOf(spindle);

  for (const [key, structure] of Object.entries(STRUCTURES)) {
    if ('spindle' === key) continue;

    const used = new RegExp(`(?:class="[^"]*|\\.)\\b${structure.prefix}`);

    assert.ok(!used.test(built), `spindle's pages carry ${structure.prefix}`);
  }
});

test('THE THREE IDS ARE SPINDLE\'S OWN AND APPEAR ONCE', () => {
  for (const id of ['shaft', 'whorls', 'reel']) {
    const count = (HOME.match(new RegExp(`id="${id}"`, 'g')) || []).length;

    assert.strictEqual(count, 1, `#${id} appears ${count} times on the home page`);
  }

  for (const word of ['draft', 'skein', 'ply', 'bobbin', 'spool']) {
    assert.ok(!new RegExp(`id="${word}"`).test(HOME), `#${word} collides with a class`);
  }

  for (const key of Object.keys(VOICES)) {
    if ('spindle' === key) continue;

    const theirs = String(BUILT[key]['index.html']);

    for (const id of ['shaft', 'whorls', 'reel']) {
      assert.ok(!theirs.includes(`id="${id}"`), `${key} also uses #${id}`);
    }
  }
});

test('AND THE FORM FIELD IDS ARE SPINDLE\'S OWN', () => {
  for (const id of ['spn', 'spp', 'spe', 'spm']) {
    assert.ok(CONTACT.includes(`id="${id}"`), `the form has no #${id}`);
    assert.ok(CONTACT.includes(`for="${id}"`), `#${id} has no label`);
  }

  for (const key of Object.keys(VOICES)) {
    if ('spindle' === key) continue;

    assert.ok(!String(BUILT[key]['contact/index.html']).includes('id="spm"'),
      `${key} also uses #spm`);
  }
});

/* ===================================================================== */

section('WHAT A STRUCTURE DOES NOT OWN');

test('THE RING, THE SCHEMA AND THE CANONICAL ARE THE SITE\'S, NOT THE LAYOUT\'S', () => {
  assert.match(SERVICE, /rel="canonical" href="https:\/\/the-chicago-plumber\.9-x\.org\/drain-cleaning\/"/);
  assert.match(HOME, /"@type":"Plumber"/,
    'the home page lost its business schema, or the trade stopped narrowing it');
  assert.match(SERVICE, /"@type":"Service"/);
  assert.match(SERVICE, /spindle-onward/, 'the service page has no ring');
  assert.match(HOME, /dK3xP9mQ2vR7nL4tY8wZ/, 'the Search Console tag is gone');
});

test('AND ONE SECTION IS SET APART PER PAGE, NEVER TWO', () => {
  for (const { path, html } of PAGES) {
    const deep = (html.match(/spindle-draft--deep/g) || []).length;

    assert.ok(deep <= 1, `${path} has ${deep} panels, which makes the panel the page`);
  }

  assert.strictEqual((HOME.match(/spindle-draft--deep/g) || []).length, 1,
    'the home page has no panel at all');
});

test('AND THE LEGAL PAGES AND 404 STILL RENDER IN THIS STYLESHEET', () => {
  assert.match(LEGAL, /class="spindle-/);
  assert.match(NOTFOUND, /class="spindle-/);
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
