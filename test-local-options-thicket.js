// test-local-options-thicket.js
//
// The nineteenth structure: the only portrait photograph, and the only
// layout placed by name.
//
// WHAT THIS SUITE IS GUARDING. All nineteen are served as assets/site.css
// to different sites built by the same code. The failure it exists for is
// not a crash — it is a page that renders perfectly with a stylesheet
// written for one of the other eighteen, where every selector misses,
// nothing throws, and the site goes out as unstyled text.
//
//     A STYLESHEET AND ITS MARKUP ARE ONE CHOICE, NOT TWO.
//
// TWO PROPERTIES, AND BOTH WERE PICKED BY MEASURING. After eighteen
// layouts "something different" is not a thing anybody can judge by
// looking, so neither of these was chosen and then justified:
//
//   the bole   EVERY ONE OF THE EIGHTEEN IS LANDSCAPE. Measured at
//              1180px on 21 November: widest Granary and Tideline at
//              3.93:1, narrowest Beacon at 1.50:1. This one is a trunk.
//   the plot   grid-template-areas is in no other stylesheet in the set.
//              All nineteen use grid; the other eighteen place children
//              by source order or column number.
//
// ⚠ AND THE HARD ONE TO TEST IS THE TRUNK, because "is it portrait" is a
// question about rendered pixels and this suite does not open a browser.
// What it CAN check is the thing that makes it portrait whatever the
// content does: the column is narrower than the floor the trunk is given,
// so even at its shortest the picture is taller than it is wide. A test
// that asserted float:left, or that a figure exists, would pass on a
// layout with a square thumbnail in it.
//
//   node test-local-options-thicket.js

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
};

const thicketPrompt = VOICES.thicket;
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
    aboutHeading: 'Blocked drains in Chicago: what the water does next',
    about: ['First.', 'Second.'],
    firstBreak: 'One word, two different jobs',
    secondBreak: 'Does it back up when the washer drains',
  },
  now: new Date('2026-11-21T00:00:00Z'),
  ...over,
});

const BUILT = {};
for (const key of Object.keys(VOICES)) BUILT[key] = renderSite(SITE({ structure: key }));

const thicket = BUILT.thicket;
const ledger = BUILT.ledger;

const allOf = files => Object.entries(files)
  .filter(([path]) => path.endsWith('.html') || path.endsWith('.css'))
  .map(([, body]) => String(body)).join('\n');

const CSS_RAW = String(thicket['assets/site.css']);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');

const HOME = String(thicket['index.html']);
const SERVICE = String(thicket['drain-cleaning/index.html']);
const CONTACT = String(thicket['contact/index.html']);
const LEGAL = String(thicket['privacy-policy/index.html']);
const NOTFOUND = String(thicket['404.html']);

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

const WIDE = queryBody('820px');
const BASE = WIDE ? CSS.replace(WIDE, '') : CSS;

const PAGES = Object.entries(thicket)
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

/** `17rem` / `272px` -> pixels, so two lengths can be compared. */
function px(value) {
  const hit = String(value).trim().match(/^([\d.]+)(rem|px)$/);

  if (!hit) return NaN;

  return 'rem' === hit[2] ? Number(hit[1]) * 16 : Number(hit[1]);
}

/* ===================================================================== */

section('IT IS A STRUCTURE AT ALL');

test('IT IS REGISTERED IN BOTH HALVES AND OFFERED IN THE THIRD', () => {
  assert.ok(STRUCTURES.thicket, 'thicket is not in theme.js');
  assert.ok(structureKeys().includes('thicket'), 'thicket is not in structures.js');

  const parts = structureFor('thicket');

  assert.strictEqual(typeof parts.pages.homePage, 'function');
  assert.strictEqual(typeof parts.prompt.servicePagePrompt, 'function');

  const row = DESIGNS.find(d => 'thicket' === d.structure);

  assert.ok(row, 'no design names thicket');
  assert.strictEqual(row.id, '19');
  assert.strictEqual(row.imageSet, 'set-19');
  assert.deepStrictEqual(row.modes, [CF_MODE]);
  assert.ok(designsFor(CF_MODE).some(d => 'thicket' === d.structure));
});

test('AND IT BUILDS THE SAME PAGES AS THE OTHER EIGHTEEN', () => {
  const pages = Object.keys(thicket).filter(p => p.endsWith('.html')).sort();
  const theirs = Object.keys(ledger).filter(p => p.endsWith('.html')).sort();

  assert.deepStrictEqual(pages, theirs);
});

test('AND THE STYLESHEET SURVIVED ITS OWN COMMENTS', () => {
  assert.ok(!CSS_RAW.includes('`'), 'there is a backtick in the stylesheet');
  assert.match(CSS, /\.thicket-spinney p\{/, 'the stylesheet stops before its last base rule');
  assert.ok(WIDE, 'the min-width:820px query is missing or unbalanced');
});

test('AND ITS WORDMARK HAS A ROW OF ITS OWN', () => {
  const row = STRUCTURE_INK.thicket;

  assert.ok(row, 'thicket has no wordmark ink');
  assert.strictEqual(row.backdrop, '#1f5c3d');
  assert.ok(contrast(row.ink, row.backdrop) >= 4.5,
    `the wordmark is ${contrast(row.ink, row.backdrop).toFixed(2)}:1`);

  /* AND IT IS NOT ORCHARD'S GREEN. Orchard is the other green in the set,
   * and two layouts in one green would be the pair a customer cannot
   * tell apart. */
  assert.notStrictEqual(row.tile, STRUCTURE_INK.orchard.tile);
});

/* ===================================================================== */

section('THE TRUNK, WHICH IS NOT PROVED BY A FIGURE EXISTING');

test('⚠ IT IS PORTRAIT BY ARITHMETIC, NOT BY HOPE', () => {
  /* THE ONLY PART OF THIS A STATIC SUITE CAN REALLY SETTLE, and it is
   * the part that matters: the trunk's column is narrower than the
   * SHORTEST it is allowed to be, so the picture is taller than it is
   * wide whatever the writing beside it does.
   *
   *     A FIGURE IN A GRID IS NOT A TRUNK. A FIGURE NARROWER THAN ITS
   *     OWN min-height IS. */
  const root = ruleFor(':root');
  const read = name => (root.match(new RegExp(`${name}:([^;}]+)`)) || [])[1];

  const wide = px(read('--tk-bole'));
  const floor = px(read('--tk-reach'));
  const ceiling = px(read('--tk-crop'));

  assert.ok(wide && floor && ceiling, 'the trunk has no width, floor or ceiling');
  assert.ok(floor > wide,
    `the trunk is ${wide}px wide and may be as short as ${floor}px, which is landscape`);
  assert.ok(floor / wide >= 1.2,
    `at its shortest the trunk is ${(floor / wide).toFixed(2)}:1, which is barely portrait`);

  /* ⚠ AND THE CEILING IS WHAT KEEPS IT A PHOTOGRAPH. The hero files are
   * 1600x900 landscape. A box 272px wide and 900px tall throws away
   * almost all of the picture and keeps whatever happens to be in the
   * middle. */
  assert.ok(ceiling > floor, 'the ceiling is below the floor, so one of them never applies');
  assert.ok(ceiling / wide <= 2.6,
    `the trunk may reach ${(ceiling / wide).toFixed(2)}:1, at which point the crop `
    + 'has thrown away most of the photograph');
});

test('AND IT STRETCHES, WHICH MEANS IT MUST NOT BE GIVEN A HEIGHT', () => {
  /* AN EXPLICIT HEIGHT TURNS align-self:stretch OFF — stretch only
   * applies while the cross size is auto. That is how Compass's gutter
   * rule came to be 49px tall beside a 283px card. */
  const bole = (WIDE.match(/\.thicket-plot > \.thicket-bole\{[^}]*\}/) || [''])[0];

  assert.ok(bole, 'the trunk has no rule in the wide query');
  assert.ok(!/(^|;)height:/.test(bole),
    'the trunk has an explicit height, which turns off the stretch that makes it tall');
  assert.match(bole, /align-self:stretch/);
  assert.match(bole, /min-height:var\(--tk-reach\)/);
  assert.match(bole, /max-height:var\(--tk-crop\)/);
  assert.match(bole, /overflow:hidden/, 'without this the image escapes the capped box');

  /* AND THE IMAGE FILLS IT. A stretched figure with an auto-height image
   * in it is a tall box with a short picture at the top. */
  assert.match(WIDE, /\.thicket-plot > \.thicket-bole img\{[^}]*height:100%/);
});

test('AND IT IS CROPPED RATHER THAN SQUASHED', () => {
  const img = ruleFor('.thicket-bole img');

  assert.match(img, /object-fit:cover/, 'a landscape file will be squashed into a trunk');
  assert.match(img, /object-position:center/,
    'the crop keeps a corner of the photograph rather than the middle of it');
});

test('AND THE FILE IS STILL DESCRIBED AS THE FILE', () => {
  /* ⚠ THE width AND height ATTRIBUTES ARE 1600x900 AND MUST STAY. They
   * reserve the right shape while the image loads; the stylesheet then
   * crops it. Writing 900x1600 to "match" the look would describe a file
   * that does not exist and reserve a space nothing ever fills. */
  const img = HOME.match(/<img[^>]+hero-\d\.webp[^>]*>/)[0];

  assert.match(img, /width="1600"/);
  assert.match(img, /height="900"/);
  assert.match(img, /alt="[^"]+"/);
});

/* ===================================================================== */

section('THE PLOT: PLACED BY NAME, AND ONLY WHERE THERE IS A TRUNK');

test('⚠ grid-template-areas IS IN THIS STYLESHEET AND IN NO OTHER', () => {
  assert.match(WIDE, /grid-template-areas:/, 'the named grid is not in the wide query');

  for (const key of Object.keys(VOICES)) {
    if ('thicket' === key) continue;

    assert.ok(!String(BUILT[key]['assets/site.css']).includes('grid-template-areas'),
      `${key} also places its children by name, so thicket's mechanism is not its own`);
  }
});

test('⚠ AND THE TEMPLATE IS RECTANGULAR, WHICH IS NOT A STYLE POINT', () => {
  /* A grid-template-areas string whose rows name different numbers of
   * cells is INVALID, and an invalid declaration is dropped in silence —
   * leaving a single column that looks like a layout somebody had not
   * written yet. Nothing throws and nothing logs. */
  const hit = WIDE.match(/grid-template-areas:\s*([^;]+);/);

  assert.ok(hit, 'the areas declaration is not terminated');

  const rows = hit[1].match(/"[^"]*"/g) || [];

  assert.ok(rows.length >= 2, 'the template has fewer than two rows');

  const counts = rows.map(r => r.replace(/"/g, '').trim().split(/\s+/).length);

  assert.strictEqual(new Set(counts).size, 1,
    `the rows name ${counts.join(', ')} cells, so the declaration is invalid and dropped`);

  /* AND EVERY NAME IT USES IS PLACED. An area named in the template with
   * nothing assigned to it is a reserved column of nothing. */
  const named = new Set(rows.join(' ').replace(/"/g, '').trim().split(/\s+/).filter(n => '.' !== n));

  for (const name of named) {
    assert.ok(new RegExp(`grid-area:${name}\\b`).test(WIDE),
      `the area "${name}" is reserved and nothing is put in it`);
  }

  /* AND THE COLUMN COUNT MATCHES THE TEMPLATE. */
  const cols = (WIDE.match(/\.thicket-plot\{[^}]*grid-template-columns:([^;]+);/) || [])[1];

  assert.ok(cols, 'the plot has no columns');
  assert.strictEqual(cols.trim().split(/\s+/).length, counts[0],
    'the template names a different number of cells from the columns declared');
});

test('⚠ AND A SECTION WITH NO PICTURE IS NOT A PLOT', () => {
  /* THE AREA TEMPLATE RESERVES A 17REM COLUMN FOR THE TRUNK. A section
   * with no photograph carrying that class is writing with a
   * seventeen-rem strip of nothing down its left — which renders
   * perfectly and looks like a mistake nobody made on purpose.
   *
   *     A GRID AREA WITH NOTHING IN IT IS STILL A COLUMN. */
  for (const { path, html } of PAGES) {
    for (const m of html.matchAll(/<div class="thicket-loam thicket-plot">([\s\S]*?)<\/section>/g)) {
      assert.ok(m[1].includes('thicket-bole'),
        `${path} has a plot with no trunk in it`);
    }

    /* AND THE OTHER WAY ROUND: a trunk outside a plot is a picture in a
     * column that was never created. */
    for (const m of html.matchAll(/<section class="thicket-stand[^"]*"[^>]*>\s*<div class="([^"]+)"/g)) {
      const body = html.slice(html.indexOf(m[0]));
      const end = body.indexOf('</section>');

      if (body.slice(0, end).includes('thicket-bole')) {
        assert.ok(m[1].includes('thicket-plot'),
          `${path} has a trunk in a section that is not a plot`);
      }
    }
  }
});

test('⚠ AND THE MARKUP ORDER IS NOT THE SCREEN ORDER, ON PURPOSE', () => {
  /* THE WHOLE REASON FOR NAMING AREAS. The HTML reads heading, picture,
   * prose — the order it should be read in. The screen shows the trunk
   * down the left of all three.
   *
   * It is safe HERE and only here because the thing that moves is a
   * photograph: nothing in the bole is focusable, so no keyboard user is
   * ever sent backwards. */
  const crown = HOME.indexOf('thicket-crown');
  const bole = HOME.indexOf('thicket-bole');
  const read = HOME.indexOf('thicket-read');

  assert.ok(crown > -1 && bole > -1 && read > -1, 'the opening section is not built');
  assert.ok(crown < bole && bole < read,
    'the markup does not read heading, picture, prose');

  /* AND THE TRUNK IS IN THE FIRST COLUMN WHILE THE WRITING IS IN THE
   * SECOND, which is what makes the two orders differ at all. */
  const rows = (WIDE.match(/grid-template-areas:\s*([^;]+);/)[1].match(/"[^"]*"/g) || [])
    .map(r => r.replace(/"/g, '').trim().split(/\s+/));

  for (const row of rows) {
    assert.strictEqual(row[0], 'bole', 'the trunk is not the first column of every row');
  }

  assert.ok(rows.some(r => r.includes('crown')) && rows.some(r => r.includes('read')),
    'the trunk does not stand beside both the heading and the reading');

  /* AND NOTHING FOCUSABLE IS MOVED. The moment a link goes in the bole,
   * the tab order stops matching the screen. */
  const fig = HOME.slice(bole, HOME.indexOf('</figure>', bole));

  assert.ok(!/<(a|button|input|select|textarea)[\s>]/.test(fig),
    'there is something focusable in the trunk, so the tab order no longer '
    + 'matches what is on the screen');
});

test('AND THE PLOT ARRIVES IN THE QUERY, NOT IN THE BASE RULES', () => {
  /* MOBILE FIRST. A 17rem trunk beside a phone's measure leaves about
   * eighteen characters a line. */
  assert.ok(!/grid-template-areas/.test(BASE),
    'the named grid is in the base rules, so a phone gets the two columns');
  assert.ok(!/--tk-bole\)/.test(BASE.replace(/:root\{[^}]*\}/, '')),
    'the trunk column is sized outside the query');
  assert.match(ruleFor('.thicket-bole img'), /height:clamp\(/,
    'on a phone the picture has no height of its own');
});

/* ===================================================================== */

section('THE PAGE IT ALL SITS ON');

test('THE INKS CLEAR THEIR FLOORS', () => {
  const root = ruleFor(':root');
  const read = name => (root.match(new RegExp(`${name}:(#[0-9a-f]{6})`, 'i')) || [])[1];

  const page = read('--tk-page');
  const ink = read('--tk-ink');
  const soft = read('--tk-soft');
  const deep = read('--tk-deep');
  const panel = read('--tk-panel');

  assert.ok(page && ink && soft && deep && panel, 'a palette colour is missing');
  assert.ok(contrast(ink, page) >= 7, `body ink is ${contrast(ink, page).toFixed(2)}:1`);
  assert.ok(contrast(soft, page) >= 4.5, `the soft ink is ${contrast(soft, page).toFixed(2)}:1`);
  assert.ok(contrast(deep, page) >= 4.5, `a link is ${contrast(deep, page).toFixed(2)}:1`);
  assert.ok(contrast('#ffffff', deep) >= 4.5,
    `white on the green is ${contrast('#ffffff', deep).toFixed(2)}:1`);

  /* THE DEEP PANEL IS A SECOND GROUND and the body ink has to carry on
   * it too, which is the check a panel added later never gets. */
  assert.ok(contrast(ink, panel) >= 7,
    `body ink on the panel is ${contrast(ink, panel).toFixed(2)}:1`);
});

test('⚠ AND IT DOES NOT TAKE THE PROPERTY EMBER OWNS', () => {
  /* Ember is the one page in the set with real colour in it — sand, the
   * darkest and the only chromatic ground of the nineteen — and its
   * suite asserts exactly that against every other structure. A second
   * tinted page would take a property another layout already owns, which
   * is the mistake Ember was repaletted to undo. */
  const mine = ruleFor(':root').match(/--tk-page:(#[0-9a-f]{6})/i)[1];
  const chroma = (hex) => {
    const c = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16));

    return Math.max(...c) - Math.min(...c);
  };

  const emberCss = String(BUILT.ember['assets/site.css']);
  const theirs = emberCss.match(/--em-page:(#[0-9a-f]{6})/i)[1];

  assert.ok(lum(mine) > lum(theirs), 'thicket\'s page is as dark as ember\'s');
  assert.ok(chroma(mine) < chroma(theirs),
    `thicket's page has ${chroma(mine)} points of chroma against ember's `
    + `${chroma(theirs)}, so the two read as the same idea`);
  assert.ok(chroma(mine) <= 12, `thicket's page is a tint, not a near-white`);
});

test('AND ONE SECTION IS SET APART PER PAGE, NEVER TWO', () => {
  for (const { path, html } of PAGES) {
    const deep = (html.match(/thicket-stand--deep/g) || []).length;

    assert.ok(deep <= 1, `${path} has ${deep} panels, which makes the panel the page`);
  }

  assert.strictEqual((HOME.match(/thicket-stand--deep/g) || []).length, 1,
    'the home page has no panel at all');
});

/* ===================================================================== */

section('THE VOICE');

test('ITS LENGTH IS ITS OWN AND NO TWO VOICES SHARE ONE', () => {
  assert.strictEqual(thicketPrompt.WORDS.min, 560);
  assert.strictEqual(thicketPrompt.WORDS.max, 710);

  const maxes = [];

  for (const voice of Object.values(VOICES)) {
    const theirs = voice.WORDS || (voice.VOICE && voice.VOICE.words) || null;

    if (theirs) maxes.push(theirs.max);
  }

  assert.ok(maxes.length >= 19, 'a voice is missing its word budget');
  assert.strictEqual(new Set(maxes).size, maxes.length,
    'two voices have the same word budget');
});

test('AND THE HOME PAGE GOT ITS OWN NUMBERS TOO', () => {
  assert.ok(thicketPrompt.HOME, 'the home page has no lengths of its own');
  assert.notDeepStrictEqual(thicketPrompt.HOME, ledgerPrompt.HOME,
    'the home page lengths are Ledger\'s');

  /* AND NOT ANY OTHER VOICE'S EITHER. Beacon's bug was the home page
   * budget nobody set; this is the one where it is set to somebody
   * else's. */
  const seen = [];

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('thicket' === key || !voice.HOME) continue;

    seen.push(JSON.stringify(voice.HOME));
  }

  assert.ok(!seen.includes(JSON.stringify(thicketPrompt.HOME)),
    'thicket\'s home page lengths are another voice\'s');
});

test('THE THREE HOME BRIEFS ARE ITS OWN AND NOBODY ELSE HAS THEM', () => {
  assert.strictEqual(thicketPrompt.HOME_JOBS.length, 3);

  const mine = thicketPrompt.HOME_JOBS.map(j => j.trim());

  assert.strictEqual(new Set(mine).size, 3, 'two of thicket\'s three briefs are the same');

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('thicket' === key) continue;

    for (const brief of voice.HOME_JOBS || []) {
      assert.ok(!mine.includes(String(brief).trim()),
        `thicket repeats a brief from ${key}`);
    }
  }
});

test('⚠ SORTING, WITH THE TEST AND NOT ONLY THE LIST', () => {
  /* "THERE ARE SEVERAL TYPES OF BLOCKAGE" IS NOT A CLASSIFICATION. IT IS
   * AN ANNOUNCEMENT THAT ONE EXISTS.
   *
   * Ask for kinds and the model returns three nouns and moves on. The
   * rules have to ask for the kinds AND the thing that sorts them, or
   * the page gives the reader new words and no way to use any. */
  const lines = thicketPrompt.LINES.join('\n');

  assert.match(lines, /SORT THEM/);
  assert.match(lines, /name three or more kinds/);
  assert.match(lines, /what puts a particular job in one kind rather than another/);

  /* THE EMPTY LIST IS FORBIDDEN BY NAME, because it is what the brief
   * gets back otherwise. */
  assert.match(lines, /Never write that there are several types/);
  assert.match(lines, /A set with no members named/);

  /* AND THE KINDS MAY NOT BE SORTED BY HOW BAD THEY ARE, which is the
   * axis a trade page slides into and which turns a taxonomy into a
   * sales ladder. */
  assert.match(lines, /Do not separate kinds by\s*how serious they are/);
  assert.match(lines, /Do not rank the kinds by cost/);

  /* AND TWO IS NOT A CLASSIFICATION — said out loud, because "several"
   * comes back as two. */
  assert.match(lines, /Two is a contrast, not a classification/);

  assert.ok(!/for example[,:]? ["“]/i.test(lines), 'the rules carry an example sentence');
});

test('⚠ AND IT IS NEITHER MERIDIAN NOR EMBER, WHICH ARE THE NEAREST', () => {
  /* Meridian holds TWO things apart and the reader can tell which is
   * which once it is explained. Ember names two that CANNOT be told
   * apart until somebody opens them. This sorts THREE OR MORE, and the
   * value is the rule that does the sorting. */
  const mine = thicketPrompt.HOME_JOBS.join('\n').toLowerCase();

  assert.ok(/three or more/.test(mine), 'the briefs do not insist on three');

  for (const key of ['meridian', 'ember']) {
    const theirs = (VOICES[key].HOME_JOBS || []).join('\n').toLowerCase();

    assert.ok(!/three or more/.test(theirs),
      `${key} now asks for three or more as well, so one of the two is redundant`);
  }

  /* AND IT IS NOT COMPASS. Compass's exclusions are a boundary around
   * what the business takes on; thicket's elimination brief is about
   * ruling out causes during a job, and says so because the two collapse
   * into each other at the first opportunity. */
  assert.match(thicketPrompt.HOME_JOBS[1],
    /do not write about work the business does not offer or does not take on/);
});

test('⚠ THE ABOUT HEADING IS A COLON, FENCED AGAINST CASCADE\'S COMMA', () => {
  /* Cascade asks for two clauses joined by a COMMA, which is the same
   * shape of requirement one mark along. A rule that only names a mark
   * gets a comma sentence with a colon dropped into it, so this one says
   * what each half is FOR: a group before, what sorts it after. */
  const mine = thicketPrompt.ABOUT_HEADING;

  assert.match(mine, /MUST CONTAIN A COLON/);
  assert.match(mine, /a group or a kind of work named before it/);
  assert.match(mine, /what separates or sorts that group named after it/);
  assert.match(mine, /must not use a comma to join two clauses/);
  assert.match(mine, /Both halves must be able to stand on their own/);

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('thicket' === key) continue;

    const theirs = voice.ABOUT_HEADING;

    if (!theirs) continue;

    assert.notStrictEqual(String(theirs).trim(), mine.trim(),
      `thicket's about heading is ${key}'s`);
    assert.ok(!/COLON/.test(theirs), `${key} also asks for a colon`);
  }

  assert.match(VOICES.cascade.ABOUT_HEADING, /COMMA/,
    'cascade no longer asks for a comma, so the fence guards nothing');
});

test('AND THE TWO DIVIDERS ASK FOR A WORD AND THEN A QUESTION', () => {
  const [first, second] = thicketPrompt.THICKET_VOICE.extras;

  assert.deepStrictEqual(
    thicketPrompt.THICKET_VOICE.extras.map(e => e.key),
    ['firstBreak', 'secondBreak']);

  assert.match(first.brief, /naming one word used in this trade that means more than one job/);
  assert.match(first.brief, /must be the word itself rather than a remark about words being confusing/);
  assert.match(second.brief, /the one question that tells two similar jobs in this trade apart/);
  assert.match(second.brief, /answerable by someone standing in their own house/);
  assert.match(second.brief, /must not repeat any noun from the line above/);
});

test('AND THE DIVIDERS ARE EXCUSED THE SORTING RULE, IN WRITING', () => {
  /* It cannot be obeyed in nine words. A line naming one word that means
   * two jobs has no room to also name three kinds and the test between
   * them, and demanding it would produce a line that does neither. */
  const note = thicketPrompt.THICKET_VOICE.extrasNote;

  assert.match(note, /EXEMPT FROM THE NO-MARKETING-REGISTER RULE/);
  assert.match(note, /exempt from the rule about naming three or more kinds/);
  assert.match(note, /NOT exempt from the rule against separating kinds by how serious they are/);
});

test('AND IT DOES NOT RECITE THE SIX SERVICES IN A SENTENCE', () => {
  assert.strictEqual(thicketPrompt.THICKET_VOICE.namesServices, false);
});

test('AND IT EXPORTS THE SAME SECTIONS AND STANCES AS LEDGER', () => {
  assert.deepStrictEqual(thicketPrompt.SECTIONS, ledgerPrompt.SECTIONS);
  assert.deepStrictEqual(thicketPrompt.STANCES, ledgerPrompt.STANCES);
  assert.strictEqual(thicketPrompt.stanceFor, ledgerPrompt.stanceFor);
  assert.strictEqual(thicketPrompt.spellingFor, ledgerPrompt.spellingFor);
});

test('AND BOTH PROMPT BUILDERS RETURN A SYSTEM AND A USER', () => {
  const svc = thicketPrompt.servicePagePrompt({
    business: SITE().business,
    service: { name: 'drain cleaning', slug: 'drain-cleaning' },
    areas: ['Chicago'],
  });

  assert.strictEqual(typeof svc.system, 'string');
  assert.ok(svc.system.includes('SORT THEM'), 'the service prompt lost thicket\'s own rules');

  const home = thicketPrompt.homePagePrompt({
    business: SITE().business, services: SITE().services, areas: ['Chicago'],
  });

  assert.strictEqual(typeof home.system, 'string');
  assert.strictEqual(typeof home.user, 'string');
});

/* ===================================================================== */

section('THE NAMESPACE');

test('EVERY CLASS IT USES IS ITS OWN', () => {
  const classes = new Set();

  for (const match of allOf(thicket).matchAll(/class="([^"]+)"/g)) {
    for (const name of match[1].split(/\s+/)) if (name) classes.add(name);
  }

  for (const name of classes) {
    assert.ok(name.startsWith('thicket-'), `${name} is not in thicket's namespace`);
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
      assert.ok(/\.thicket-/.test(part), `${part.trim()} is not scoped to thicket`);
    }
  }
});

test('AND NOTHING OF ANOTHER STRUCTURE LEAKS IN', () => {
  /* ⚠ AS A CLASS OR A SELECTOR, NOT AS A SUBSTRING. A bare includes()
   * reports that a structure carries ember- because Forge's accent
   * variable is --fg-ember-ink. A prefix that is a word inside another
   * structure's variable name is a false positive that gets a real test
   * deleted. */
  const built = allOf(thicket);

  for (const [key, structure] of Object.entries(STRUCTURES)) {
    if ('thicket' === key) continue;

    const used = new RegExp(`(?:class="[^"]*|\\.)\\b${structure.prefix}`);

    assert.ok(!used.test(built), `thicket's pages carry ${structure.prefix}`);
  }
});

test('THE THREE IDS ARE THICKET\'S OWN AND APPEAR ONCE', () => {
  for (const id of ['copse', 'stems', 'clearing']) {
    const count = (HOME.match(new RegExp(`id="${id}"`, 'g')) || []).length;

    assert.strictEqual(count, 1, `#${id} appears ${count} times on the home page`);
  }

  /* grove, plot AND hedge ARE CLASSES — here or in another structure —
   * so none of them is used as an id. */
  for (const word of ['grove', 'plot', 'hedge', 'bole']) {
    assert.ok(!new RegExp(`id="${word}"`).test(HOME), `#${word} collides with a class`);
  }

  for (const key of Object.keys(VOICES)) {
    if ('thicket' === key) continue;

    const theirs = String(BUILT[key]['index.html']);

    for (const id of ['copse', 'stems', 'clearing']) {
      assert.ok(!theirs.includes(`id="${id}"`), `${key} also uses #${id}`);
    }
  }
});

test('AND THE FORM FIELD IDS ARE THICKET\'S OWN', () => {
  for (const id of ['tkn', 'tkp', 'tke', 'tkm']) {
    assert.ok(CONTACT.includes(`id="${id}"`), `the form has no #${id}`);
    assert.ok(CONTACT.includes(`for="${id}"`), `#${id} has no label`);
  }

  for (const key of Object.keys(VOICES)) {
    if ('thicket' === key) continue;

    assert.ok(!String(BUILT[key]['contact/index.html']).includes('id="tkm"'),
      `${key} also uses #tkm`);
  }
});

/* ===================================================================== */

section('WHAT A STRUCTURE DOES NOT OWN');

test('THE RING, THE SCHEMA AND THE CANONICAL ARE THE SITE\'S, NOT THE LAYOUT\'S', () => {
  assert.match(SERVICE, /rel="canonical" href="https:\/\/the-chicago-plumber\.9-x\.org\/drain-cleaning\/"/);
  assert.match(HOME, /"@type":"Plumber"/,
    'the home page lost its business schema, or the trade stopped narrowing it');
  assert.match(SERVICE, /"@type":"Service"/);
  assert.match(SERVICE, /thicket-onward/, 'the service page has no ring');
  assert.match(HOME, /dK3xP9mQ2vR7nL4tY8wZ/, 'the Search Console tag is gone');
});

test('AND THE LEGAL PAGES AND 404 STILL RENDER IN THIS STYLESHEET', () => {
  assert.match(LEGAL, /class="thicket-/);
  assert.match(NOTFOUND, /class="thicket-/);
  assert.match(LEGAL, /assets\/site\.css/);
  assert.match(NOTFOUND, /assets\/site\.css/);

  /* AND NEITHER IS A PLOT. They carry no photograph, so a plot class on
   * either would be a reserved column of nothing. */
  assert.ok(!LEGAL.includes('thicket-plot'), 'a legal page reserves a column for a trunk');
  assert.ok(!NOTFOUND.includes('thicket-plot'), 'the 404 reserves a column for a trunk');
});

test('AND NOTHING IT RENDERS LEAKS AN HTML COMMENT', () => {
  for (const { path, html } of PAGES) {
    assert.ok(!/<!--(?!\[if)/.test(html), `${path} ships an HTML comment`);
  }
});

/* ===================================================================== */

console.log(`\n  ${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
