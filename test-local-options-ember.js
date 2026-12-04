// test-local-options-ember.js
//
// The eighteenth structure: the only dark page, and the only wrap.
//
// WHAT THIS SUITE IS GUARDING. All eighteen are served as assets/site.css
// to different sites built by the same code. The failure it exists for is
// not a crash — it is a page that renders perfectly with a stylesheet
// written for one of the other seventeen, where every selector misses,
// nothing throws, and the site goes out as unstyled text.
//
//     A STYLESHEET AND ITS MARKUP ARE ONE CHOICE, NOT TWO.
//
// TWO PROPERTIES, AND NEITHER IS ENOUGH ALONE:
//
//   the dark   Ten structures put dark BARS on a light page. This is the
//              only one where the page itself is dark.
//   the float  Seventeen put the photograph above the reading, beside it
//              in a column, or in a panel. This is the only one where
//              the text WRAPS AROUND it.
//
// ⚠ AND THE WRAP IS THE HALF THAT IS HARD TO TEST, because a float
// renders whether or not anything is beside it. `float:left` in the
// stylesheet proves nothing: the picture could be taller than the text,
// or wider than the measure, or in a block with no prose in it, and the
// rule would still be there.
//
//     THE FIRST VERSION OF THIS LAYOUT HAD EXACTLY THAT FAULT. The
//     image carried no height, so it rendered at its file's own
//     aspect — 578 pixels tall beside 210 pixels of writing. The text
//     wrapped for three lines and then stopped, with two thirds of the
//     page empty next to a photograph. float:left was true the whole
//     time.
//
// So the tests below check the CAP and the MEASURE as well as the float,
// and they check that the picture is inside the same block as the prose
// — which is the thing that makes a wrap possible at all.
//
//   node test-local-options-ember.js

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
};

const emberPrompt = VOICES.ember;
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
    aboutHeading: 'What gets found behind a Chicago panel',
    about: ['First.', 'Second.'],
    firstBreak: 'The state of a hidden joint',
    secondBreak: 'A split seam shows at once',
  },
  now: new Date('2026-11-21T00:00:00Z'),
  ...over,
});

const BUILT = {};
for (const key of Object.keys(VOICES)) BUILT[key] = renderSite(SITE({ structure: key }));

const ember = BUILT.ember;
const ledger = BUILT.ledger;

const allOf = files => Object.entries(files)
  .filter(([path]) => path.endsWith('.html') || path.endsWith('.css'))
  .map(([, body]) => String(body)).join('\n');

const CSS_RAW = String(ember['assets/site.css']);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');

const HOME = String(ember['index.html']);
const SERVICE = String(ember['drain-cleaning/index.html']);
const CONTACT = String(ember['contact/index.html']);
const LEGAL = String(ember['privacy-policy/index.html']);
const NOTFOUND = String(ember['404.html']);

/* ANCHORED AT THE START OF A LINE — Lattice's suite learned that a
 * selector is a substring of every selector that ends with it. */
const ruleFor = (selector) => {
  const at = CSS.search(new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\{`));

  if (-1 === at) return '';

  const open = CSS.indexOf('{', at);

  return CSS.slice(CSS.indexOf(selector, at), CSS.indexOf('}', open) + 1);
};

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

const WIDE = queryBody('720px');
const BASE = WIDE ? CSS.replace(WIDE, '') : CSS;

const PAGES = Object.entries(ember)
  .filter(([path]) => path.endsWith('.html'))
  .map(([path, body]) => ({ path, html: String(body) }));

/* WCAG contrast, because a dark page is the one place where "looks fine"
 * and "is readable" come apart most often. */
function lum(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));

  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

function contrast(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);

  return (hi + 0.05) / (lo + 0.05);
}

/* ===================================================================== */

section('IT IS A STRUCTURE AT ALL');

test('IT IS REGISTERED IN BOTH HALVES AND OFFERED IN THE THIRD', () => {
  assert.ok(STRUCTURES.ember, 'ember is not in theme.js');
  assert.ok(structureKeys().includes('ember'), 'ember is not in structures.js');

  const parts = structureFor('ember');

  assert.strictEqual(typeof parts.pages.homePage, 'function');
  assert.strictEqual(typeof parts.prompt.servicePagePrompt, 'function');

  const row = DESIGNS.find(d => 'ember' === d.structure);

  assert.ok(row, 'no design names ember');
  assert.strictEqual(row.id, '18');
  assert.deepStrictEqual(row.modes, [CF_MODE]);
  assert.ok(designsFor(CF_MODE).some(d => 'ember' === d.structure));
});

test('AND IT BUILDS THE SAME PAGES AS THE OTHER SEVENTEEN', () => {
  const pages = Object.keys(ember).filter(p => p.endsWith('.html')).sort();
  const theirs = Object.keys(ledger).filter(p => p.endsWith('.html')).sort();

  assert.deepStrictEqual(pages, theirs);
});

test('AND THE STYLESHEET SURVIVED ITS OWN COMMENTS', () => {
  assert.ok(!CSS_RAW.includes('`'), 'there is a backtick in the stylesheet');
  assert.match(CSS, /\.ember-soot p\{/, 'the stylesheet stops before its last base rule');
  assert.ok(WIDE, 'the min-width:720px query is missing or unbalanced');
});

test('AND ITS WORDMARK HAS A ROW OF ITS OWN', () => {
  const row = STRUCTURE_INK.ember;

  assert.ok(row, 'ember has no wordmark ink');
  assert.strictEqual(row.tile, '#a8325a');

  /* ⚠ THE BACKDROP IS THE PAGE, WHICH NO OTHER ROW'S IS. Seventeen
   * structures land their logo on a bar — a header, a rail, a crest, a
   * gate. This one fills nothing, so its header IS the sheet and the
   * letters land on sand.
   *
   * AND THE INK IS DARK, which is the thing a repalette breaks silently:
   * this row read #ece6e1 while the page was #14110f, and cream letters
   * left on a cream sheet are 1.1:1 and throw nothing. */
  assert.strictEqual(row.backdrop, '#eee0cc');
  assert.ok(contrast(row.ink, row.backdrop) >= 7,
    `the wordmark is ${contrast(row.ink, row.backdrop).toFixed(2)}:1`);

  /* AND IT IS NOT FORGE'S ORANGE. Two layouts in one accent would be the
   * pair a customer cannot tell apart, and "Ember" is exactly the name
   * that invites the mistake. */
  assert.notStrictEqual(row.tile, STRUCTURE_INK.forge.tile);
});

/* ===================================================================== */

section('THE SHEET, AND THE DARK THAT WAS TAKEN OFF IT');

/* RESOLVE A COLOUR THROUGH :root, because every page colour in this
 * project is a custom property and a test that greps for a hex in the
 * body rule finds nothing and reports it as "no background set". That
 * was this suite's first false failure. */
function resolve(css, value) {
  if (!/var\(/.test(value)) return value.trim();

  const name = value.match(/var\((--[\w-]+)\)/);

  if (!name) return value.trim();

  const at = css.search(/(^|\n):root\{/);
  const root = -1 === at ? '' : css.slice(at, css.indexOf('}', at));
  const hit = root.match(new RegExp(`${name[1]}:\\s*([^;}]+)`));

  return hit ? hit[1].trim() : value.trim();
}

function pageOf(key) {
  const css = String(BUILT[key]['assets/site.css']).replace(/\/\*[\s\S]*?\*\//g, '');
  const at = css.search(/(^|\n)body\{/);
  const rule = -1 === at ? '' : css.slice(at, css.indexOf('}', at) + 1);
  const bg = (rule.match(/background:([^;}]+)/) || [])[1];

  return bg ? resolve(css, bg) : '';
}

/* EVERY RULE THAT FILLS SOMETHING, which is the property this structure
 * now owns and therefore the one worth counting rather than describing. */
function fillsOf(key) {
  const css = String(BUILT[key]['assets/site.css']).replace(/\/\*[\s\S]*?\*\//g, '');
  const page = pageOf(key).toLowerCase();
  const found = new Set();

  for (const m of css.matchAll(/(^|\n)([^{@\n][^{]*)\{([^}]*)\}/g)) {
    const selector = m[2].trim();

    if ('body' === selector || ':root' === selector) continue;

    const bg = (m[3].match(/background(?:-color)?:([^;}]+)/) || [])[1];

    if (!bg) continue;

    const value = resolve(css, bg);

    if (/^(none|transparent|inherit|initial)/.test(value)) continue;
    if (value.toLowerCase() === page) continue;

    found.add(selector.split(',')[0].trim());
  }

  return found;
}

function chroma(hex) {
  const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16));

  return Math.max(...c) - Math.min(...c);
}

test('⚠ THE PAGE IS LIGHT, AND IT WAS DARK UNTIL 21 NOVEMBER', () => {
  /* WHAT THIS TEST IS REALLY FOR. This structure was built with a
   * #14110f page and a comment claiming to be the only dark layout in
   * the set. It was not:
   *
   *     ANVIL IS A DARK SITE — ground #11151c, ink #e7ecf3, amber
   *     accent, raised panels — and has been since the third layout.
   *
   * Two near-black pages out of eighteen is the one pairing a visitor
   * spots without looking for it, because the trade, the town and the
   * photographs all differ between sites and dark does not.
   *
   *     A SECOND MECHANISM THAT ANOTHER LAYOUT ALREADY OWNS IS NOT A
   *     SECOND MECHANISM. IT IS A RESEMBLANCE.
   *
   * So the dark came off, and this test is what stops it coming back —
   * here or anywhere else in the set. */
  const mine = pageOf('ember');

  assert.match(mine, /^#[0-9a-f]{6}$/i, `ember's page is ${mine || '(unset)'}`);
  assert.ok(lum(mine) > 0.5, `ember's page is ${mine}, which is dark again`);

  const dark = Object.keys(VOICES).filter(key => {
    const page = pageOf(key);

    return /^#[0-9a-f]{6}$/i.test(page) && lum(page) < 0.2;
  });

  assert.deepStrictEqual(dark, ['anvil'],
    `the dark pages in the set are ${dark.join(', ')} — there should be exactly `
    + 'one, and it should be anvil');
});

test('AND IT IS NOT THE SEVENTEENTH OFF-WHITE EITHER', () => {
  /* The other sixteen light pages run #ecebe5 to #fcfcfd: every one a
   * near-white within a hair of neutral. Being light is not being
   * distinct, so this page is both the darkest of the lights and the
   * only one with real chroma. */
  const mine = pageOf('ember');

  for (const key of Object.keys(VOICES)) {
    if ('ember' === key || 'anvil' === key) continue;

    const theirs = pageOf(key);

    assert.ok(lum(mine) < lum(theirs),
      `${key}'s page is darker than ember's, so ember is not the darkest light`);
    assert.ok(chroma(mine) > chroma(theirs),
      `${key}'s page is as warm as ember's (${theirs} vs ${mine})`);
  }

  assert.ok(chroma(mine) >= 25, `ember's page has a chroma of only ${chroma(mine)}`);
});

test('⚠ AND EVERY INK ON IT CLEARS ITS FLOOR', () => {
  /* A repalette is where contrast quietly dies: the colours change, the
   * ratios are not recomputed, and nothing throws. */
  const root = ruleFor(':root');
  const read = name => (root.match(new RegExp(`${name}:(#[0-9a-f]{6})`, 'i')) || [])[1];

  const page = read('--em-page');
  const ink = read('--em-ink');
  const soft = read('--em-soft');
  const link = read('--em-link');
  const rose = read('--em-rose');
  const rule = read('--em-rule');

  assert.ok(page && ink && soft && link && rose && rule, 'a palette colour is missing');

  assert.ok(contrast(ink, page) >= 7,
    `body ink is ${contrast(ink, page).toFixed(2)}:1`);
  assert.ok(contrast(soft, page) >= 4.5,
    `the soft ink is ${contrast(soft, page).toFixed(2)}:1, which is unreadable`);
  assert.ok(contrast(link, page) >= 4.5,
    `the link is ${contrast(link, page).toFixed(2)}:1`);
  assert.ok(contrast('#ffffff', rose) >= 4.5,
    `white on the rose is ${contrast('#ffffff', rose).toFixed(2)}:1`);

  /* ⚠ AND THE HAIRLINE, WHICH ON THIS STRUCTURE IS NOT DECORATION. Every
   * other layout separates its parts by filling them; here the rules do
   * all of that work, so a rule nobody can see is a band that was never
   * drawn. */
  assert.ok(contrast(rule, page) >= 2.5,
    `the rule is ${contrast(rule, page).toFixed(2)}:1 against the page, which is `
    + 'too faint to be doing this layout\'s structural work');

  /* AND THE DARK PALETTE IS GONE, not merely unused: a leftover
   * --em-raise or --em-pale is the next person's invitation to fill
   * something with it. */
  assert.ok(!/--em-raise|--em-pale/.test(CSS), 'a colour from the dark palette survives');
});

test('⚠ NOTHING IS FILLED BUT THE SKIP LINK AND THE SEND BUTTON', () => {
  /* THE SECOND HALF OF THIS STRUCTURE'S IDENTITY, and the one that
   * replaced the dark. Every other layout in the set fills something —
   * a header slab, a footer slab, a card, a cell, a band, a coloured
   * divider. This one fills two things and both are controls rather
   * than furniture, so the page is one continuous ground. */
  const mine = fillsOf('ember');

  assert.deepStrictEqual([...mine].sort(),
    ['.ember-form button', '.ember-skip:focus'],
    `ember fills ${[...mine].join(', ')}`);

  for (const key of Object.keys(VOICES)) {
    if ('ember' === key) continue;

    assert.ok(fillsOf(key).size > mine.size,
      `${key} fills ${fillsOf(key).size} things and ember fills ${mine.size}, `
      + 'so ember is no longer the unbroken one');
  }
});

test('AND NO SECTION IS SET APART BY COLOUR', () => {
  /* Nine of the seventeen mark one section out by filling it. The moment
   * this one did, it would be a layout with a band in it. */
  /* THE MARKUP, AND THE STYLESHEET WITH ITS COMMENTS STRIPPED — the
   * comment above .ember-draw names both variants it does not have, so a
   * search of the raw file finds them and reports a fault. This suite
   * failed that way too. */
  for (const { path, html } of PAGES) {
    assert.ok(!/ember-draw--/.test(html), `${path} renders a section variant`);
  }

  assert.ok(!/\.ember-draw--/.test(CSS),
    'the stylesheet still has a section variant for somebody to use');
});

test('AND THE FIELDS ARE UNFILLED, WITH THE FOCUS RING STATED', () => {
  const field = ruleFor('.ember-form input,.ember-form textarea');

  assert.ok(field, 'the form fields have no rule');
  assert.match(field, /background:transparent/,
    'a filled input is a hole in the sheet');

  /* ⚠ AND THE RING IS EXPLICIT, because taking a field's fill away is
   * exactly the change that quietly removes the browser's own focus
   * style with it. */
  assert.match(CSS, /\.ember-form input:focus,\.ember-form textarea:focus\{[^}]*outline:/);
});

test('⚠ AND NO PAGE CLAIMS A DARK COLOUR SCHEME, BUT ANVIL STILL DOES', () => {
  /* This file carried color-scheme: dark while the page was dark, and it
   * was right to. Left behind after the repalette it would tell the
   * browser something untrue and hand a sand-coloured sheet a dark
   * scrollbar. */
  for (const { path, html } of PAGES) {
    assert.ok(!/color-scheme/.test(html),
      `${path} still declares a colour scheme and has no dark page to need one`);
  }

  assert.match(String(BUILT.anvil['index.html']), /<meta name="color-scheme" content="dark">/,
    'anvil has lost the line its dark page needs');
});

section('THE WRAP, WHICH float:left ALONE DOES NOT PROVE');

test('THE PICTURE FLOATS, AND ONLY WHERE THERE IS ROOM', () => {
  assert.match(WIDE, /\.ember-spark\{float:left/,
    'the picture does not float on a wide screen');
  assert.ok(!/float:/.test(BASE),
    'the float is in the base rules, so a phone gets a 40% picture beside '
    + 'a twenty-character column');
});

test('⚠ AND IT IS CAPPED, BECAUSE A TALL FLOAT IS NOT A WRAP', () => {
  /* THE FAULT THIS REPLACES. The image carried no height, so it rendered
   * at its file's own aspect — measured at 578 pixels tall beside 210
   * pixels of writing. The text wrapped for three lines and stopped,
   * leaving two thirds of the page empty beside a photograph.
   *
   *     A FLOAT TALLER THAN THE TEXT IT DISPLACES IS NOT A WRAP. IT IS
   *     A PICTURE WITH A COLUMN OF NOTHING NEXT TO IT.
   *
   * float:left was true the whole time, which is why this test looks at
   * the height and not at the float. */
  const img = ruleFor('.ember-spark img');

  assert.match(img, /height:clamp\(/, 'the floated picture has no height, so its file decides');
  assert.match(img, /object-fit:cover/, 'a portrait file will be squashed into the box');

  const max = Number(img.match(/height:clamp\([^,]+,[^,]+,([\d.]+)px\)/)[1]);

  assert.ok(max <= 300, `the picture may be ${max}px tall, which outruns the writing`);
});

test('AND THE WIDTH LEAVES A READABLE COLUMN BESIDE IT', () => {
  /* A float wider than about two fifths leaves a gutter of text three
   * words across, and three-word lines are harder to read than no wrap
   * at all. */
  const draw = Number(ruleFor(':root').match(/--em-draw:(\d+)%/)[1]);

  assert.ok(draw <= 45, `the float takes ${draw}% of the measure`);
  assert.ok(draw >= 25, `the float takes only ${draw}%, which is a thumbnail`);
});

test('⚠ AND THE PICTURE IS IN THE SAME BLOCK AS THE PROSE', () => {
  /* THE THING THAT MAKES A WRAP POSSIBLE AT ALL, and the one a
   * stylesheet cannot enforce. A float in a section of its own has
   * nothing to displace: it is a picture with space after it. */
  const at = HOME.indexOf('ember-spark');
  const sectionStart = HOME.lastIndexOf('<section', at);
  const sectionEnd = HOME.indexOf('</section>', at);
  const block = HOME.slice(sectionStart, sectionEnd);

  assert.ok(at > -1, 'there is no picture on the home page');
  assert.ok((block.match(/<p[\s>]/g) || []).length >= 2,
    'the picture is in a block with fewer than two paragraphs, so there is '
    + 'nothing for the words to close around');

  /* AND AT LEAST TWO OF THEM COME AFTER IT IN THE SOURCE. A float only
   * displaces the lines that FOLLOW it, so a figure written below the
   * paragraphs would float beside whatever came next instead.
   *
   * ⚠ COUNTED AFTER THE FIGURE, NOT COMPARED WITH THE FIRST PARAGRAPH IN
   * THE BLOCK. The first paragraph is the lede, which sits above the
   * picture on purpose, so "is the figure before the first p" is false
   * on correct markup. This suite failed that way on its first run. */
  const after = block.slice(block.indexOf('ember-spark'));

  assert.ok((after.match(/<p[\s>]/g) || []).length >= 2,
    'fewer than two paragraphs follow the picture, so there is nothing for '
    + 'the words to close around');
});

test('AND THE SECTION CLEARS ITS OWN FLOAT', () => {
  /* A floated picture taller than the paragraph beside it hangs out of
   * the bottom of its section and lands in the next one, so the services
   * would start beside the last third of a photograph. */
  assert.match(CSS, /\.ember-draw::after\{content:"";display:block;clear:both\}/,
    'a tall picture will hang into the next section');
});

test('AND THERE IS NO HERO FURNITURE AT ALL', () => {
  /* Seventeen structures introduce their photograph with a figure, a
   * step, a cell, a card, a masthead or a band of its own. The absence
   * is this structure's opening and the reason it is unlike theirs. */
  const chrome = require('./utils/localOptions/render/ember/chrome');

  assert.strictEqual(typeof chrome.spark, 'function');
  assert.ok(!chrome.hero && !chrome.masthead && !chrome.banner && !chrome.plate,
    'ember has grown hero furniture, which is the one thing it does not have');

  /* AND THE H1 IS IN A SECTION, because there is nowhere else for it. */
  assert.match(HOME, /<section class="ember-draw"[^>]*>\s*<div class="ember-hold">\s*\n?\s*<h1>/,
    'the h1 is not inside the first section');
});

/* ===================================================================== */

section('THE VOICE');

test('ITS LENGTH IS ITS OWN AND NO TWO VOICES SHARE ONE', () => {
  assert.strictEqual(emberPrompt.WORDS.min, 750);
  assert.strictEqual(emberPrompt.WORDS.max, 900);

  const maxes = [];

  for (const voice of Object.values(VOICES)) {
    const theirs = voice.WORDS || (voice.VOICE && voice.VOICE.words) || null;

    if (theirs) maxes.push(theirs.max);
  }

  assert.ok(maxes.length >= 18, 'a voice is missing its word budget');
  assert.strictEqual(new Set(maxes).size, maxes.length,
    'two voices have the same word budget');
});

test('AND THE HOME PAGE GOT ITS OWN NUMBERS TOO', () => {
  assert.ok(emberPrompt.HOME, 'the home page has no lengths of its own');
  assert.notDeepStrictEqual(emberPrompt.HOME, ledgerPrompt.HOME,
    'the home page lengths are Ledger\'s');
});

test('THE THREE HOME BRIEFS ARE ITS OWN AND NOBODY ELSE HAS THEM', () => {
  assert.strictEqual(emberPrompt.HOME_JOBS.length, 3);

  const mine = emberPrompt.HOME_JOBS.map(j => j.trim());

  assert.strictEqual(new Set(mine).size, 3, 'two of ember\'s three briefs are the same');

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('ember' === key) continue;

    for (const brief of voice.HOME_JOBS || []) {
      assert.ok(!mine.includes(String(brief).trim()),
        `ember repeats a brief from ${key}`);
    }
  }
});

test('⚠ UNCERTAINTY IN THREE PARTS, NOT A SHRUG', () => {
  /* "It depends" is not honesty, it is a shrug — and a page of shrugs
   * tells a reader less than a page of confident nonsense while feeling
   * more virtuous.
   *
   *     AN HONEST UNCERTAINTY NAMES THE THING THAT IS UNKNOWN, SAYS
   *     WHAT WOULD SETTLE IT, AND SAYS WHAT IS KNOWN ANYWAY. */
  const lines = emberPrompt.LINES.join('\n');

  assert.match(lines, /SAY SO IN THREE PARTS/);
  assert.match(lines, /name the thing that is unknown/);
  assert.match(lines, /say what would settle it/);
  assert.match(lines, /say what is true whatever the answer turns out to be/);

  /* THE SHRUG IS FORBIDDEN BY NAME, because it is what the brief gets
   * back otherwise. */
  assert.match(lines, /Never write that every job is different/);
  assert.match(lines, /An unknown with no name is a shrug/);

  /* AND AN UNKNOWN IS NOT A WORRY. */
  assert.match(lines, /Do not turn an unknown into a worry/);
  assert.match(lines, /never use the words worst, serious, dangerous or nightmare/);

  /* AND WHAT IS KNOWN IS STILL SAID. A page that hedges everything has
   * told the reader nothing. */
  assert.match(lines, /Where something IS known, say it plainly/);

  assert.ok(!/for example[,:]? ["“]/i.test(lines), 'the rules carry an example sentence');
});

test('⚠ AND IT IS NOT COMPASS, WHICH IS THE NEAREST VOICE', () => {
  /* Compass's axis is where the work STOPS: a boundary around what is
   * offered, which the business knows perfectly well. This is about what
   * the business genuinely does not know yet. */
  const mine = emberPrompt.LINES.join('\n').toLowerCase();
  const compass = (VOICES.compass.LINES || []).join('\n').toLowerCase();

  assert.ok(/cannot be known in advance/.test(mine));
  assert.ok(!/cannot be known in advance/.test(compass),
    'compass now asks for unknowns too, so one of the two is redundant');
  assert.ok(!/name one thing it does not/.test(mine),
    'ember has taken compass\'s exclusion rule');
});

test('⚠ THE ABOUT HEADING IS PASSIVE, WHICH IS ANVIL MIRRORED', () => {
  /* Anvil's heading must contain an active verb describing work being
   * done — somebody doing something. This one must be passive: something
   * being done, with the doer left out. The two cannot both be satisfied
   * by one heading.
   *
   * AND IT IS THE RIGHT SHAPE FOR THIS AXIS: the passive is the grammar
   * of a thing whose agent is not yet known. */
  const mine = emberPrompt.ABOUT_HEADING;

  assert.match(mine, /MUST BE IN THE PASSIVE VOICE/);
  assert.match(mine, /with no person doing it named/);

  /* THE WORD "by" IS FORBIDDEN, because "Found by our engineers" is
   * passive in form and names the doer anyway. */
  assert.match(mine, /must not use the word by/);

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('ember' === key) continue;

    const theirs = voice.ABOUT_HEADING;

    if (!theirs) continue;

    assert.notStrictEqual(String(theirs).trim(), mine.trim(),
      `ember's about heading is ${key}'s`);
    assert.ok(!/PASSIVE VOICE/.test(theirs), `${key} also asks for the passive`);
  }

  assert.match(VOICES.anvil.ABOUT_HEADING, /verb/i,
    'anvil no longer asks for an active verb, so the mirror has nothing to '
    + 'reflect');
});

test('AND THE TWO DIVIDERS ASK FOR THE HIDDEN AND THE OBVIOUS', () => {
  const [first, second] = emberPrompt.EMBER_VOICE.extras;

  assert.deepStrictEqual(
    emberPrompt.EMBER_VOICE.extras.map(e => e.key),
    ['firstBreak', 'secondBreak']);

  assert.match(first.brief, /can never be judged from the outside/);
  assert.match(first.brief, /must name the actual thing rather than saying that things are hard to judge/);
  assert.match(second.brief, /obvious the moment anybody looks/);
  assert.match(second.brief, /must not repeat any noun from the line above/);
  assert.match(second.brief, /must not suggest the reader has it/);
});

test('AND THE DIVIDERS ARE EXCUSED THE THREE-PART RULE, IN WRITING', () => {
  /* It cannot be obeyed in nine words. A strapline naming something that
   * cannot be judged from outside has no room to also say what would
   * settle it, and demanding that would produce a line that does
   * neither. */
  const note = emberPrompt.EMBER_VOICE.extrasNote;

  assert.match(note, /EXEMPT FROM THE NO-MARKETING-REGISTER RULE/);
  assert.match(note, /exempt from the rule about saying what would settle an unknown/);
  assert.match(note, /NOT exempt from the rule against turning an unknown into a worry/);
});

test('AND IT DOES NOT RECITE THE SIX SERVICES IN A SENTENCE', () => {
  assert.strictEqual(emberPrompt.EMBER_VOICE.namesServices, false);
});

test('AND IT EXPORTS THE SAME SECTIONS AND STANCES AS LEDGER', () => {
  assert.deepStrictEqual(emberPrompt.SECTIONS, ledgerPrompt.SECTIONS);
  assert.deepStrictEqual(emberPrompt.STANCES, ledgerPrompt.STANCES);
  assert.strictEqual(emberPrompt.stanceFor, ledgerPrompt.stanceFor);
  assert.strictEqual(emberPrompt.spellingFor, ledgerPrompt.spellingFor);
});

test('AND BOTH PROMPT BUILDERS RETURN A SYSTEM AND A USER', () => {
  const svc = emberPrompt.servicePagePrompt({
    business: SITE().business,
    service: { name: 'drain cleaning', slug: 'drain-cleaning' },
    areas: ['Chicago'],
  });

  assert.strictEqual(typeof svc.system, 'string');
  assert.ok(svc.system.includes('SAY SO IN THREE PARTS'),
    'the service prompt lost ember\'s own rules');

  const home = emberPrompt.homePagePrompt({
    business: SITE().business, services: SITE().services, areas: ['Chicago'],
  });

  assert.strictEqual(typeof home.system, 'string');
  assert.strictEqual(typeof home.user, 'string');
});

/* ===================================================================== */

section('THE NAMESPACE');

test('EVERY CLASS IT USES IS ITS OWN', () => {
  const classes = new Set();

  for (const match of allOf(ember).matchAll(/class="([^"]+)"/g)) {
    for (const name of match[1].split(/\s+/)) if (name) classes.add(name);
  }

  for (const name of classes) {
    assert.ok(name.startsWith('ember-'), `${name} is not in ember's namespace`);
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
      assert.ok(/\.ember-/.test(part), `${part.trim()} is not scoped to ember`);
    }
  }
});

test('THE THREE IDS ARE EMBER\'S OWN AND APPEAR ONCE', () => {
  for (const id of ['firebox', 'kindling', 'mantel']) {
    const count = (HOME.match(new RegExp(`id="${id}"`, 'g')) || []).length;

    assert.strictEqual(count, 1, `#${id} appears ${count} times on the home page`);
  }

  /* grate, banked AND chimney ARE CLASSES IN THIS STRUCTURE, so none of
   * them is used as an id. */
  for (const word of ['grate', 'banked', 'chimney']) {
    assert.ok(!new RegExp(`id="${word}"`).test(HOME), `#${word} collides with a class`);
  }

  for (const key of Object.keys(VOICES)) {
    if ('ember' === key) continue;

    const theirs = String(BUILT[key]['index.html']);

    for (const id of ['firebox', 'kindling', 'mantel']) {
      assert.ok(!theirs.includes(`id="${id}"`), `${key} also uses #${id}`);
    }
  }
});

test('AND THE FORM FIELD IDS ARE EMBER\'S OWN', () => {
  for (const id of ['emn', 'emp', 'eme', 'emm']) {
    assert.ok(CONTACT.includes(`id="${id}"`), `the form has no #${id}`);
    assert.ok(CONTACT.includes(`for="${id}"`), `#${id} has no label`);
  }

  for (const key of Object.keys(VOICES)) {
    if ('ember' === key) continue;

    assert.ok(!String(BUILT[key]['contact/index.html']).includes('id="emm"'),
      `${key} also uses #emm`);
  }
});

/* ===================================================================== */

section('WHAT A STRUCTURE DOES NOT OWN');

test('THE RING, THE SCHEMA AND THE CANONICAL ARE THE SITE\'S, NOT THE LAYOUT\'S', () => {
  assert.match(SERVICE, /rel="canonical" href="https:\/\/the-chicago-plumber\.9-x\.org\/drain-cleaning\/"/);
  assert.match(HOME, /"@type":"Plumber"/,
    'the home page lost its business schema, or the trade stopped narrowing it');
  assert.match(SERVICE, /"@type":"Service"/);
  assert.match(SERVICE, /ember-onward/, 'the service page has no ring');
  assert.match(HOME, /dK3xP9mQ2vR7nL4tY8wZ/, 'the Search Console tag is gone');
});

test('AND THE LEGAL PAGES AND 404 STILL RENDER IN THIS STYLESHEET', () => {
  assert.match(LEGAL, /class="ember-/);
  assert.match(NOTFOUND, /class="ember-/);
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
