// test-local-options-lattice.js
//
// The fifteenth structure, and the only one with no gaps in it.
//
// WHAT THIS SUITE IS GUARDING. All fifteen are served as assets/site.css
// to different sites built by the same code. The failure it exists for is
// not a crash — it is a page that renders perfectly with a stylesheet
// written for one of the other fourteen, where every selector misses,
// nothing throws, and the site goes out as unstyled text.
//
//     A STYLESHEET AND ITS MARKUP ARE ONE CHOICE, NOT TWO.
//
// AND WHAT IS NEW WITH THE FIFTEENTH:
//
//   the weave   The page is one sheet. Cells butt against each other and
//               the only thing between them is a hairline they share.
//               Fourteen structures separate their blocks with space,
//               however they arrange them; this one puts a line. Kiln is
//               the close one and the difference is the mortar.
//   the labels  Every cell is a labelled region. Not polish: here the
//               separation between sections is a DRAWN LINE, which is
//               nothing at all to somebody not looking at the screen.
//   the voice   WOVEN — no general statement may stand on its own, and
//               the About heading must begin with a preposition.
//
// ⚠ THE HARDEST THING TO TEST HERE IS AN ABSENCE. "There is no gap" and
// "the lines are all one pixel" are properties of what the stylesheet does
// NOT say, and a suite that only checks what it does say would pass a
// lattice with a 1rem gap in it.
//
//     SO THE BORDER SPLIT IS ASSERTED FROM BOTH SIDES: that the cell
//     draws its top and left, AND that nothing draws the other two.
//
// NO NEW TAG, DELIBERATELY. After fourteen structures the unused elements
// are mark, data, q and blockquote; q and blockquote need a quotation this
// product will not invent, and mark and data have no job on a trade page.
// Pennant claimed three and one was an alibi. A tag hunt produces alibis;
// a problem produces solutions, and this layout's own problem is that its
// boundaries are invisible to a screen reader.
//
//   node test-local-options-lattice.js

'use strict';

const assert = require('assert');

const { renderSite } = require('./utils/localOptions/render/renderSite');
const { structureFor, structureKeys } = require('./utils/localOptions/render/structures');
const { STRUCTURES } = require('./utils/localOptions/render/theme');
const { DESIGNS, designsFor, CF_MODE } = require('./utils/localOptions/designs');
const { STRUCTURE_INK } = require('./utils/wordmarkLogo');
const { headingId } = require('./utils/localOptions/render/lattice/chrome');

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
};

const latticePrompt = VOICES.lattice;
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
    aboutHeading: 'Behind the kitchen panel in Chicago',
    about: ['First.', 'Second.'],
    firstBreak: 'A fibre washer, flat and black',
    secondBreak: 'A forty gallon tank, on a trolley',
  },
  now: new Date('2026-11-20T00:00:00Z'),
  ...over,
});

const BUILT = {};
for (const key of Object.keys(VOICES)) BUILT[key] = renderSite(SITE({ structure: key }));

const lattice = BUILT.lattice;
const ledger = BUILT.ledger;

const allOf = files => Object.entries(files)
  .filter(([path]) => path.endsWith('.html') || path.endsWith('.css'))
  .map(([, body]) => String(body)).join('\n');

/* THE STYLESHEET WITHOUT ITS COMMENTS — the rules a suite forbids are
 * quoted in the comments explaining their removal, so a raw search matches
 * the account of the bug rather than the bug. Lantern's suite learned this
 * the hard way and every suite since has inherited the line. */
const CSS_RAW = String(lattice['assets/site.css']);
const CSS = CSS_RAW.replace(/\/\*[\s\S]*?\*\//g, '');

const HOME = String(lattice['index.html']);
const SERVICE = String(lattice['drain-cleaning/index.html']);
const CONTACT = String(lattice['contact/index.html']);
const LEGAL = String(lattice['privacy-policy/index.html']);
const NOTFOUND = String(lattice['404.html']);

/* ⚠ ANCHORED AT THE START OF A LINE, AND THE OTHER SUITES' VERSION IS
 * NOT. A plain indexOf for `.lattice-mesh li{` matches inside
 * `.lattice-cell--deep .lattice-mesh li{`, which comes earlier in the
 * stylesheet — so the test read the dark variant's one-property override
 * and reported that the base rule had no borders.
 *
 *     A SELECTOR IS A SUBSTRING OF EVERY SELECTOR THAT ENDS WITH IT.
 *
 * Found by a failing test whose code was right and whose lookup was not. */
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

const WIDE = queryBody('800px');
const BASE = WIDE ? CSS.replace(WIDE, '') : CSS;

/** Every page as { path, html }, legal and 404 included. */
const PAGES = Object.entries(lattice)
  .filter(([path]) => path.endsWith('.html'))
  .map(([path, body]) => ({ path, html: String(body) }));

/* ===================================================================== */

section('IT IS A STRUCTURE AT ALL');

test('IT IS REGISTERED IN BOTH HALVES AND OFFERED IN THE THIRD', () => {
  assert.ok(STRUCTURES.lattice, 'lattice is not in theme.js');
  assert.ok(structureKeys().includes('lattice'), 'lattice is not in structures.js');

  const parts = structureFor('lattice');

  assert.strictEqual(typeof parts.pages.homePage, 'function');
  assert.strictEqual(typeof parts.prompt.servicePagePrompt, 'function');

  const row = DESIGNS.find(d => 'lattice' === d.structure);

  assert.ok(row, 'no design names lattice');
  assert.strictEqual(row.id, '15');
  assert.deepStrictEqual(row.modes, [CF_MODE]);
  assert.ok(designsFor(CF_MODE).some(d => 'lattice' === d.structure));
});

test('AND IT BUILDS THE SAME PAGES AS THE OTHER FOURTEEN', () => {
  const pages = Object.keys(lattice).filter(p => p.endsWith('.html')).sort();
  const theirs = Object.keys(ledger).filter(p => p.endsWith('.html')).sort();

  assert.deepStrictEqual(pages, theirs);
});

test('AND THE STYLESHEET SURVIVED ITS OWN COMMENTS', () => {
  assert.ok(!CSS_RAW.includes('`'), 'there is a backtick in the stylesheet');
  assert.match(CSS, /\.lattice-weft p\{/, 'the stylesheet stops before its last base rule');
  assert.ok(WIDE, 'the min-width:800px query is missing or unbalanced');
});

test('AND ITS WORDMARK HAS A ROW OF ITS OWN', () => {
  const row = STRUCTURE_INK.lattice;

  assert.ok(row, 'lattice has no wordmark ink');
  assert.strictEqual(row.backdrop, '#1b2733', 'the backdrop is not the selvage');
  assert.strictEqual(row.tile, '#1f5fbf');

  /* ⚠ IT IS NOT BEACON'S NAVY AND THE TABLE SHOULD NOT DRIFT INTO IT.
   * Beacon's #1e3a5f is a dark SURFACE that light ink sits on; this is a
   * bright accent that white sits on. Two blues, two jobs. */
  assert.notStrictEqual(row.tile, STRUCTURE_INK.beacon.tile,
    'lattice has taken beacon\'s blue');
});

/* ===================================================================== */

section('THE WEAVE, WHICH IS AN ABSENCE AS MUCH AS A PRESENCE');

test('⚠ THERE IS NO GAP ANYWHERE IN THE SHEET', () => {
  /* THE PROPERTY THAT MAKES THIS A FIFTEENTH LAYOUT IS THE ABSENCE OF
   * SOMETHING. Fourteen structures put air between their blocks; this one
   * puts a line.
   *
   * AN ABSENCE IS THE HARDEST THING TO TEST, and a suite that only
   * checked what the stylesheet DOES say would pass a lattice with a 1rem
   * gap in it. */
  const sheet = ruleFor('.lattice-sheet');

  assert.ok(sheet, 'there is no sheet');
  assert.match(sheet, /display:grid/);
  assert.ok(!/gap:/.test(sheet), 'the sheet has a gap, so the cells do not touch');
  assert.ok(!/gap:/.test(WIDE.slice(WIDE.indexOf('.lattice-sheet'),
    WIDE.indexOf('}', WIDE.indexOf('.lattice-sheet')))),
  'the sheet gains a gap on a wide screen');

  const cell = ruleFor('.lattice-cell');

  assert.ok(!/margin/.test(cell), 'a cell has a margin, so the cells do not touch');
});

test('⚠ EVERY LINE IN THE PAGE BELONGS TO EXACTLY ONE ELEMENT', () => {
  /* THE SPLIT IS THE WHOLE TRICK. If both neighbours drew a border, every
   * internal line would be two pixels and every edge line one, which
   * reads as a rendering fault rather than a design. border-collapse
   * would fix it and only exists for tables.
   *
   *     EVERY CELL DRAWS ITS TOP AND ITS LEFT. THE SHEET DRAWS ITS OWN
   *     RIGHT AND BOTTOM.
   *
   * ASSERTED FROM BOTH SIDES, because the half that matters is the half
   * nobody writes down: that the cell does NOT draw the other two. */
  const sheet = ruleFor('.lattice-sheet');
  const cell = ruleFor('.lattice-cell');

  assert.match(sheet, /border-right:1px solid var\(--lt-rule\)/);
  assert.match(sheet, /border-bottom:1px solid var\(--lt-rule\)/);
  assert.ok(!/border-top/.test(sheet), 'the sheet draws a top line as well as the cells');
  assert.ok(!/border-left/.test(sheet), 'the sheet draws a left line as well as the cells');

  assert.match(cell, /border-top:1px solid var\(--lt-rule\)/);
  assert.match(cell, /border-left:1px solid var\(--lt-rule\)/);
  assert.ok(!/border-right/.test(cell), 'a cell draws its right line, doubling every seam');
  assert.ok(!/border-bottom/.test(cell), 'a cell draws its bottom line, doubling every seam');
});

test('AND THE MESH REPEATS THE SAME SPLIT ONE LEVEL DOWN', () => {
  /* Kiln repeats its bond in the services and is right to. A structure
   * whose one idea appears once is a decoration on a stack of bands. */
  const mesh = ruleFor('.lattice-mesh');
  const item = ruleFor('.lattice-mesh li');

  assert.match(mesh, /border-right:1px solid/);
  assert.match(mesh, /border-bottom:1px solid/);
  assert.match(item, /border-top:1px solid/);
  assert.match(item, /border-left:1px solid/);
  assert.ok(!/border-right/.test(item), 'a mesh item doubles its seam');
  assert.ok(!/gap:/.test(mesh), 'the mesh has a gap, so it is a grid of tiles rather than a lattice');
});

test('⚠ EVERY PAGE HAS EXACTLY ONE SHEET', () => {
  /* THE SHEET IS NOT A WRAPPER. IT IS HALF OF EVERY LINE IN THE PAGE.
   * Two sheets would each draw an outer edge in the middle of the lattice
   * — a doubled line across the page at the seam, and a cell below it
   * that does not line up with the column above. */
  for (const { path, html } of PAGES) {
    const sheets = (html.match(/class="lattice-sheet"/g) || []).length;

    assert.strictEqual(sheets, 1, `${path} has ${sheets} sheets`);
  }
});

test('THE WEAVE IS A WIDE-SCREEN IDEA AND THE BASE IS ONE COLUMN', () => {
  /* Two cells to a row on a 390px screen is two columns of about 170px,
   * which is eight words a line. Below the breakpoint the lattice is a
   * ladder — still gapless, still hairlines, one column. */
  assert.match(ruleFor('.lattice-sheet'), /grid-template-columns:1fr\}/,
    'the base sheet is not one column');
  assert.match(WIDE, /\.lattice-sheet\{grid-template-columns:1fr 1fr\}/,
    'the weave never becomes two columns');
  assert.ok(!/grid-column:1 \/ -1/.test(BASE),
    'the spans are in the base rules, where there is only one column to span');
});

test('⚠ NO PAGE LEAVES A LONE NARROW CELL', () => {
  /* A row with one cell in it has an empty half with no line down its
   * middle, which on a drawn grid reads as a missing square rather than
   * as space. So narrow cells are added in pairs or not at all — which is
   * why the contact page's ring is wide and the service page's is not.
   *
   * THE COUNT IS THE TEST, because a lone cell renders perfectly: it is
   * simply half a page of white with a line round three sides of it. */
  for (const { path, html } of PAGES) {
    const cells = html.match(/<section class="lattice-cell[^"]*"/g) || [];
    const narrow = cells.filter(c => !c.includes('lattice-cell--wide')).length;

    assert.strictEqual(narrow % 2, 0,
      `${path} has ${narrow} narrow cells, so one of them sits alone in its row`);
  }
});

/* ===================================================================== */

section('THE LABELLED REGIONS, WHICH ARE THIS LAYOUT\'S OWN PROBLEM');

test('EVERY CELL WITH A HEADING POINTS AT IT', () => {
  /* Everywhere else a section is announced by its heading and separated
   * from the next by space. Here the separation is a drawn line, which is
   * nothing at all to somebody not looking at the screen: without a name
   * the cells run together into one undifferentiated region. */
  for (const { path, html } of PAGES) {
    const cells = html.match(/<section class="lattice-cell[\s\S]*?<\/section>/g) || [];

    for (const html2 of cells) {
      const h2 = html2.match(/<h2 id="([^"]+)">/);
      const label = html2.match(/aria-labelledby="([^"]+)"/);

      if (h2) {
        assert.ok(label, `${path}: a cell has a heading and no label`);
        assert.strictEqual(label[1], h2[1],
          `${path}: a cell points at ${label[1]} but its heading is ${h2[1]}`);
      } else {
        /* ⚠ AND A CELL WITH NO HEADING GETS NEITHER. An aria-labelledby
         * pointing at an id that is not there is worse than no label: the
         * region is announced as unnamed, which is what it would have
         * been anyway, with an attribute claiming otherwise. */
        assert.ok(!label, `${path}: a cell with no heading carries a label anyway`);
      }
    }
  }
});

test('AND IT POINTS RATHER THAN COPYING THE WORDS', () => {
  /* Not aria-label with the text copied in: two copies of the same words
   * drift, and the one a screen reader uses is the one nobody
   * proofreads.
   *
   *     POINT AT THE WORDS THAT ARE ALREADY ON THE PAGE. */
  assert.ok(!/aria-label="(?!Main|Facebook|Instagram|Twitter|LinkedIn|YouTube)/.test(HOME),
    'a cell names itself with copied text instead of pointing at its heading');
});

test('AND EVERY HEADING ID RESOLVES, EXACTLY ONCE', () => {
  for (const { path, html } of PAGES) {
    const ids = (html.match(/ id="([^"]+)"/g) || []).map(s => s.slice(5, -1));
    const dupes = ids.filter((v, i) => ids.indexOf(v) !== i);

    assert.deepStrictEqual(dupes, [], `${path} has duplicate ids: ${dupes.join(', ')}`);

    /* ⚠ 17, NOT 18. `aria-labelledby="` is seventeen characters, and
     * slicing one further cut the l off every id so that every one of
     * them pointed at nothing. The test failed loudly, which is the only
     * reason this is a footnote rather than a shipped claim. */
    for (const want of (html.match(/aria-labelledby="([^"]+)"/g) || [])
      .map(s => s.slice(17, -1))) {
      assert.ok(ids.includes(want), `${path}: aria-labelledby="${want}" points at nothing`);
    }
  }
});

test('AND THE IDS ARE PREFIXED, BECAUSE THEY SHARE A SPACE', () => {
  /* These land in the same id space as the skip target and the in-page
   * anchors and as anything the legal copy might carry. `lt-hours` cannot
   * collide with anything; `hours` eventually will. */
  assert.strictEqual(headingId('When we are open'), 'lt-when-we-are-open');
  assert.strictEqual(headingId('  Where to find us  '), 'lt-where-to-find-us');
  assert.strictEqual(headingId(''), '');
  assert.strictEqual(headingId(null), '');

  /* AND IT IS NOT A COUNTER. A counter would renumber every cell below
   * any section that becomes conditional, and the ids would be stable
   * only until somebody edited the page order. */
  assert.strictEqual(headingId('Send a message'), headingId('Send a message'));
});

/* ===================================================================== */

section('THE VOICE');

test('ITS LENGTH IS ITS OWN AND NO TWO VOICES SHARE ONE', () => {
  assert.strictEqual(latticePrompt.WORDS.min, 690);
  assert.strictEqual(latticePrompt.WORDS.max, 850);

  const maxes = [];

  for (const voice of Object.values(VOICES)) {
    const theirs = voice.WORDS || (voice.VOICE && voice.VOICE.words) || null;

    if (theirs) maxes.push(theirs.max);
  }

  assert.ok(maxes.length >= 15, 'a voice is missing its word budget');
  assert.strictEqual(new Set(maxes).size, maxes.length,
    'two voices have the same word budget');
});

test('AND THE HOME PAGE GOT ITS OWN NUMBERS TOO', () => {
  assert.ok(latticePrompt.HOME, 'the home page has no lengths of its own');
  assert.notDeepStrictEqual(latticePrompt.HOME, ledgerPrompt.HOME,
    'the home page lengths are Ledger\'s');
});

test('THE THREE HOME BRIEFS ARE ITS OWN AND NOBODY ELSE HAS THEM', () => {
  /* FORTY-FIVE BRIEFS ACROSS THE SET NOW, and the only way a forty-sixth
   * is new is by being checked against the forty-five. */
  assert.strictEqual(latticePrompt.HOME_JOBS.length, 3);

  const mine = latticePrompt.HOME_JOBS.map(j => j.trim());

  assert.strictEqual(new Set(mine).size, 3, 'two of lattice\'s three briefs are the same');

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('lattice' === key) continue;

    for (const brief of voice.HOME_JOBS || []) {
      assert.ok(!mine.includes(String(brief).trim()),
        `lattice repeats a brief from ${key}`);
    }
  }
});

test('⚠ THE CROSSING RULE IS COUNTABLE, AND THE INVENTION FENCE IS WITH IT', () => {
  /* "Give examples" produces one example in the first paragraph and none
   * after it. Naming the unit — every paragraph — is what makes it a rule
   * a reader can check.
   *
   * ⚠ AND THE FENCE MATTERS MORE HERE THAN IN ANY OTHER VOICE. A page
   * told to be specific, and nothing else, invents: a percentage, a
   * number of years, a customer called Margaret in Oak Park. prompt.js
   * already forbids invented figures; this adds the kinds of particular
   * that are not figures and are just as invented. */
  const lines = latticePrompt.LINES.join('\n');

  assert.match(lines, /CROSS EVERY GENERAL STATEMENT WITH A PARTICULAR ONE/);
  assert.match(lines, /Each paragraph must name at least one specific thing/);
  assert.match(lines, /Never invent a customer, a named person, a street, a past job, a date or a measurement/);

  /* THE BANNED ADJECTIVES ARE THE ONES TRUE OF EVERY BUSINESS IN THE
   * WORLD, which is what makes them about none of them. */
  assert.match(lines, /Quality, professional, reliable, experienced, trusted and friendly are banned/);

  /* AND THE TEST A WRITER CAN APPLY WITHOUT ASKING ANYBODY. */
  assert.match(lines, /would still be true with the name of any other trade put into it/);

  assert.ok(!/for example[,:]? ["“]/i.test(lines), 'the rules carry an example sentence');
});

test('⚠ AND IT IS NOT COMPASS, WHICH IS THE NEAREST DISCIPLINE', () => {
  /* Compass's rule is that each section must name something the work does
   * NOT cover — a boundary. This one is that no general statement may
   * stand alone — a texture. A page can be perfectly bounded and still be
   * made entirely of generalities. */
  const mine = latticePrompt.LINES.join('\n').toLowerCase();
  const compass = (VOICES.compass.LINES || []).join('\n').toLowerCase();

  assert.ok(/name at least one specific thing/.test(mine));
  assert.ok(!/name at least one specific thing/.test(compass),
    'compass now asks for particulars too, so one of the two is redundant');
  assert.ok(!/name one thing it does not/.test(mine),
    'lattice has taken compass\'s exclusion rule');
});

test('⚠ THE ABOUT HEADING BEGINS WITH A PREPOSITION, AND ATLAS IS FENCED OFF', () => {
  /* A preposition cannot start a sentence without something concrete
   * following it: under, behind, after, between, without. The grammar
   * drags a particular in before the heading has finished its second
   * word, which is why this shape belongs to this voice.
   *
   * ⚠ ATLAS IS THE COLLISION AND IT IS NAMED. Atlas's rule is that the
   * heading BEGINS WITH THE TOWN, and "In Chicago, the old lead runs..."
   * begins with a preposition and with the town one word later — which
   * satisfies both briefs and makes this one Atlas's with an extra word. */
  const mine = latticePrompt.ABOUT_HEADING;

  assert.match(mine, /MUST BEGIN WITH A PREPOSITION/);
  assert.match(mine, /the town MUST NOT be the first thing after the preposition/);
  assert.match(mine, /MUST NOT begin with in or at/);

  for (const [key, voice] of Object.entries(VOICES)) {
    if ('lattice' === key) continue;

    const theirs = voice.ABOUT_HEADING;

    if (!theirs) continue;

    assert.notStrictEqual(String(theirs).trim(), mine.trim(),
      `lattice's about heading is ${key}'s`);
    assert.ok(!/BEGIN WITH A PREPOSITION/.test(theirs),
      `${key} also asks for a preposition`);
  }
});

test('AND THE TWO DIVIDERS ASK FOR THE SMALLEST PART AND THE LARGEST OBJECT', () => {
  const [first, second] = latticePrompt.LATTICE_VOICE.extras;

  assert.deepStrictEqual(
    latticePrompt.LATTICE_VOICE.extras.map(e => e.key),
    ['firstBreak', 'secondBreak']);

  assert.match(first.brief, /smallest part this trade carries/);
  assert.match(first.brief, /never a brand/);
  assert.match(second.brief, /largest thing this trade has to get through an ordinary doorway/);
  assert.match(second.brief, /must not be a vehicle/);
  assert.match(second.brief, /must not repeat any noun from the line above/);
});

test('⚠ AND THE DIVIDERS ARE HELD HARDER, NOT EXCUSED', () => {
  /* Every other voice excuses its dividers a rule. This one holds them to
   * it more tightly than the body: a nine-word line whose whole job is to
   * name one object cannot be allowed a single general word, because
   * there is no second sentence to cross it with. */
  const note = latticePrompt.LATTICE_VOICE.extrasNote;

  assert.match(note, /EXEMPT FROM THE NO-MARKETING-REGISTER RULE/);
  assert.match(note, /but NOT from the rule about naming particulars/);
  assert.match(note, /must name a real object and nothing else/);
});

test('AND IT DOES NOT RECITE THE SIX SERVICES IN A SENTENCE', () => {
  assert.strictEqual(latticePrompt.LATTICE_VOICE.namesServices, false);
});

test('AND IT EXPORTS THE SAME SECTIONS AND STANCES AS LEDGER', () => {
  assert.deepStrictEqual(latticePrompt.SECTIONS, ledgerPrompt.SECTIONS);
  assert.deepStrictEqual(latticePrompt.STANCES, ledgerPrompt.STANCES);
  assert.strictEqual(latticePrompt.stanceFor, ledgerPrompt.stanceFor);
  assert.strictEqual(latticePrompt.spellingFor, ledgerPrompt.spellingFor);
});

test('AND BOTH PROMPT BUILDERS RETURN A SYSTEM AND A USER', () => {
  const svc = latticePrompt.servicePagePrompt({
    business: SITE().business,
    service: { name: 'drain cleaning', slug: 'drain-cleaning' },
    areas: ['Chicago'],
  });

  assert.strictEqual(typeof svc.system, 'string');
  assert.strictEqual(typeof svc.user, 'string');
  assert.ok(svc.system.includes('CROSS EVERY GENERAL STATEMENT'),
    'the service prompt lost lattice\'s own rules');

  const home = latticePrompt.homePagePrompt({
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

  for (const match of allOf(lattice).matchAll(/class="([^"]+)"/g)) {
    for (const name of match[1].split(/\s+/)) if (name) classes.add(name);
  }

  for (const name of classes) {
    assert.ok(name.startsWith('lattice-'), `${name} is not in lattice's namespace`);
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
      assert.ok(/\.lattice-/.test(part), `${part.trim()} is not scoped to lattice`);
    }
  }
});

test('THE THREE IDS ARE LATTICE\'S OWN AND APPEAR ONCE', () => {
  for (const id of ['warp', 'mesh', 'plot']) {
    const count = (HOME.match(new RegExp(`id="${id}"`, 'g')) || []).length;

    assert.strictEqual(count, 1, `#${id} appears ${count} times on the home page`);
  }

  for (const key of Object.keys(VOICES)) {
    if ('lattice' === key) continue;

    const theirs = String(BUILT[key]['index.html']);

    for (const id of ['warp', 'mesh', 'plot']) {
      assert.ok(!theirs.includes(`id="${id}"`), `${key} also uses #${id}`);
    }
  }
});

test('AND THE FORM FIELD IDS ARE LATTICE\'S OWN', () => {
  for (const id of ['lan', 'lap', 'lae', 'lam']) {
    assert.ok(CONTACT.includes(`id="${id}"`), `the form has no #${id}`);
    assert.ok(CONTACT.includes(`for="${id}"`), `#${id} has no label`);
  }

  for (const key of Object.keys(VOICES)) {
    if ('lattice' === key) continue;

    assert.ok(!String(BUILT[key]['contact/index.html']).includes('id="lam"'),
      `${key} also uses #lam`);
  }
});

test('AND IT DOES NOT GROUP ITS FORM FIELDS, BECAUSE CASCADE DOES', () => {
  assert.ok(!/<fieldset/.test(CONTACT), 'lattice has taken cascade\'s tags');
});

/* ===================================================================== */

section('WHAT A STRUCTURE DOES NOT OWN');

test('THE RING, THE SCHEMA AND THE CANONICAL ARE THE SITE\'S, NOT THE LAYOUT\'S', () => {
  assert.match(SERVICE, /rel="canonical" href="https:\/\/the-chicago-plumber\.9-x\.org\/drain-cleaning\/"/);
  assert.match(HOME, /"@type":"Plumber"/,
    'the home page lost its business schema, or the trade stopped narrowing it');
  assert.match(SERVICE, /"@type":"Service"/);
  assert.match(SERVICE, /lattice-onward/, 'the service page has no ring');
  assert.match(HOME, /dK3xP9mQ2vR7nL4tY8wZ/, 'the Search Console tag is gone');
});

test('AND THE LEGAL PAGES AND 404 STILL RENDER IN THIS STYLESHEET', () => {
  assert.match(LEGAL, /class="lattice-/);
  assert.match(NOTFOUND, /class="lattice-/);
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
