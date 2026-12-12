// test-lead-demo-rows.js
//
// Ticked Lead Scout results into batch rows.
//
//   node test-lead-demo-rows.js
//
//
// WHAT THIS GUARDS
//
// Not the batch — csvBatch.js has its own suite and has had one for weeks.
// This guards the ONE new judgement: that six fields copy across honestly
// and the seventh, the address, is split without guessing.
//
//     A DEMO IS SENT TO THE BUSINESS WHOSE DETAILS ARE ON IT.
//
// That is what makes a wrong street different in kind from a wrong street
// anywhere else in this codebase. Nobody else will ever read most generated
// pages closely; the owner of this one reads it first, and an address that
// is nearly theirs is worse than no address, because it reads as carelessness
// about them specifically.
//
// SO THE RULE THROUGHOUT IS: where a guess would be needed, return nothing.
// An empty cell is refused by csvBatch.js beside a line number and a reason,
// which is a thing somebody can fix in ten seconds. A confident wrong answer
// is a thing nobody looks at twice.

'use strict';

const assert = require('assert');

const fs = require('fs');
const os = require('os');
const path = require('path');

const { demoEntries: buildEntries, csvFor, addressParts, zipFrom, streetFrom, placeFrom, phoneFrom }
  = require('./utils/leadScout/demoRows');
const { expand, COLUMNS } = require('./utils/localOptions/csvBatch');

/* ======================================================================
 * ⚠ A PHOTOGRAPH TREE OF THIS SUITE'S OWN — 11 December
 *
 * THIS FILE USED TO ASSERT AGAINST WHATEVER WAS IN src/predefined-images/.
 *
 * demoEntries() refuses a lead whose business type has no photographs, and
 * until today it could only ever look in the real asset folder. Every
 * fixture here is a plumber, so thirteen of these tests were resting on
 * src/predefined-images/plumbing/ being present — and all thirteen went red
 * at once on a checkout where the assets had not been copied.
 *
 *     A SUITE THAT READS AN ASSET FOLDER IS REPORTING THE FOLDER.
 *     RED MEANS "THE PICTURES ARE ELSEWHERE", WHICH IS THE ONE
 *     ANSWER NOBODY WANTS FROM A TEST RUN.
 *
 * And the failure is the worst shape: not one test about photographs, but
 * every test in the file that happens to build a row, each reporting
 * something else — a missing domain, an undefined entry, a lost phone
 * number. Thirteen wrong diagnoses of one absent directory.
 *
 * DIRECTORIES, NOT IMAGES. sampleFolderFor() asks exactly one question —
 * are aboutUs and page1..page10 all there — so that is what this builds.
 * Whether the .webp files inside are right is copyAllPredefinedImages's
 * business and test-business-shape.js checks the real tree for it.
 *
 * THROWN AWAY AT THE END OF THE RUN, not per test. A per-test cleanup
 * already raced a file stream once in this codebase and threw an unhandled
 * ENOENT; there is nothing to be gained by taking that again.
 * ==================================================================== */

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'demo-rows-'));

const SETS = ['aboutUs', ...Array.from({ length: 10 }, (_, i) => `page${i + 1}`)];

for (const folder of ['plumbing', 'lawyer']) {
  for (const set of SETS) {
    fs.mkdirSync(path.join(TMP, folder, set), { recursive: true });
  }
}

process.on('exit', () => {
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (err) { /* going anyway */ }
});

/* EVERY CALL IN THIS FILE GETS THE FIXTURE TREE, and a test that wants a
 * different one passes `imagesRoot` itself — the spread below leaves that
 * open rather than overriding it. */
const demoEntries = (opts = {}) => buildEntries({ imagesRoot: TMP, ...opts });

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(name) { console.log(`\n${name}\n`); }

/* ⚠ THE CITY AS LEAD SCOUT ACTUALLY STORES IT.
 *
 * The first version of this suite used "San Antonio, TX" — a format I wrote
 * down rather than read. Every test passed, and the mapper would have
 * refused every row of every real run, because a lead carries the city the
 * SEARCH was for, typed the way DataForSEO wants it.
 *
 *     A FIXTURE IS A CLAIM ABOUT THE REAL DATA.
 *     INVENTING ONE TESTS THE CODE AGAINST THE INVENTION.
 *
 * This is the string the form's own placeholder tells people to type. */
const CITY = 'San Antonio,Texas,United States';

function lead(extra = {}) {
  return Object.assign({
    trade: 'plumbing',
    city: CITY,
    business: 'Alamo Plumbing',
    address: '440 Louisiana St, San Antonio, TX 78205',
    phone: '210-555-0100',
    email: 'hello@alamoplumbing.com',
  }, extra);
}

/** The pool and layout lists the batch is handed, one per row. */
const supply = (n, value) => Array.from({ length: n }, () => value);

/* ===================================================================== */

section('THE ADDRESS, WHICH IS THE ONLY FIELD DOING ANY WORK');

test('⚠ A STREET NUMBER IS NOT A POSTCODE', () => {
  /* THE BUG THIS EXISTS FOR, caught while writing the parser rather than
   * after. "12345 Ranch Road" begins with five digits. A pattern that took
   * the FIRST five-digit group it saw would file that building number as
   * the postcode, pass every validation — it is five digits — and build a
   * site that tells the business it is in the wrong place.
   *
   * Addresses put the zip last, so this reads from the back. */
  assert.strictEqual(zipFrom('12345 Ranch Road, Austin, TX 78701'), '78701');
  assert.strictEqual(zipFrom('440 Louisiana St, San Antonio, TX 78205'), '78205');
});

test('ZIP+4 IS TAKEN AS ITS FIRST FIVE', () => {
  /* localAddress() wants exactly five digits. A row carrying 78209-1234
   * would be refused for a postcode that is correct and merely longer. */
  assert.strictEqual(zipFrom('12 Oak Ave, San Antonio, TX 78209-1234'), '78209');
});

test('AND NO POSTCODE AT ALL IS AN EMPTY STRING, NOT A GUESS', () => {
  assert.strictEqual(zipFrom(''), '');
  assert.strictEqual(zipFrom('Somewhere in Texas'), '');
  assert.strictEqual(zipFrom(null), '');
});

test('THE STREET IS EVERYTHING BEFORE THE FIRST COMMA', () => {
  assert.strictEqual(streetFrom('440 Louisiana St, San Antonio, TX 78205'), '440 Louisiana St');
  assert.strictEqual(streetFrom('12 Oak Ave Suite 3, San Antonio, TX 78209'), '12 Oak Ave Suite 3');
});

test('THE DOUBLE COMMA IS IN THE REAL DATA', () => {
  /* "440 Louisiana St,, Houston" has been seen in a live run. Splitting on
   * the first comma gives the street and leaves the empty one behind, which
   * is the correct answer and happens to be the simple one. */
  assert.strictEqual(streetFrom('440 Louisiana St,, San Antonio, TX 78205'), '440 Louisiana St');
});

test('AND AN ABSENT ADDRESS PRODUCES TWO EMPTY CELLS', () => {
  assert.deepStrictEqual(addressParts(''), { street: '', zip: '' });
  assert.deepStrictEqual(addressParts(undefined), { street: '', zip: '' });
});

/* ===================================================================== */

section('⚠ THE CITY, WHICH IS WHERE THIS NEARLY SHIPPED BROKEN');

test('⚠ THE DATAFORSEO FORM BECOMES "City, ST"', () => {
  /* THE BUG, CAUGHT THE EVENING THIS SHIPPED AND BEFORE A REAL RUN.
   *
   * A lead's city is the city the SEARCH was for, stored as DataForSEO
   * wants it typed. splitPlace() takes the state off the LAST comma, so
   * passing it straight through gave state "UNITED STATES" and would have
   * refused every row of every run:
   *
   *     "UNITED STATES" is not a two-letter state code, e.g. TX.
   *
   * The suite was green throughout, because its fixture said
   * "San Antonio, TX" — a format nobody had read. */
  assert.strictEqual(placeFrom({ city: 'Houston,Texas,United States' }), 'Houston, TX');
  assert.strictEqual(placeFrom({ city: 'San Antonio,Texas,United States' }), 'San Antonio, TX');
});

test('AND THE BUSINESS OWN ADDRESS WINS OVER THE SEARCH CITY', () => {
  /* A firm found by searching Dallas may sit in Plano, and the demo should
   * say where they are rather than where we went looking. street and zip
   * already come from the address, so the town comes from the same string
   * and the four parts cannot disagree. */
  assert.strictEqual(
    placeFrom({ address: '1 Elm St, Plano, TX 75024', city: 'Dallas,Texas,United States' }),
    'Plano, TX');
});

test('AND A CITY ALREADY IN THE RIGHT FORM IS LEFT ALONE', () => {
  /* Somebody typing "Houston, TX" into the search box is giving the right
   * answer in the wrong format for DataForSEO. Not a reason to refuse. */
  assert.strictEqual(placeFrom({ city: 'Houston, TX' }), 'Houston, TX');
});

test('AND ONE THAT CANNOT BE READ IS EMPTY, NOT A GUESS', () => {
  /* Refused by line number with a stated reason beats a demo built in a
   * state somebody inferred. */
  assert.strictEqual(placeFrom({ city: 'Houston' }), '');
  assert.strictEqual(placeFrom({}), '');
  assert.strictEqual(placeFrom({ city: 'Somewhere,Nowhere,United States' }), '');
});

/* ===================================================================== */

section('THE SEVEN COLUMNS');

test('⚠ IN THE ORDER csvBatch.js READS THEM', () => {
  /* BUILT FROM COLUMNS, NOT TYPED OUT. Two lists of seven field names in
   * two files is one rename away from every cell being one position out —
   * and the symptom of that is an error about a bad email, reported
   * against a cell holding a town. */
  const line = csvFor([lead()]).split('\n')[0];
  const cells = line.split('","').map(c => c.replace(/^"|"$/g, ''));

  assert.strictEqual(cells.length, COLUMNS.length,
    `the row has ${cells.length} cells and csvBatch.js reads ${COLUMNS.length}`);

  const byName = Object.fromEntries(COLUMNS.map((name, i) => [name, cells[i]]));

  assert.strictEqual(byName.trade, 'plumbing');
  /* ⚠ NOT THE RAW CITY. The lead carries the DataForSEO form; the column
   * takes "City, ST". placeFrom() is the whole reason this row builds at
   * all — see the note on it in demoRows.js. */
  assert.strictEqual(byName.city, 'San Antonio, TX');
  assert.strictEqual(byName.zip, '78205');
  assert.strictEqual(byName.businessName, 'Alamo Plumbing');
  assert.strictEqual(byName.street, '440 Louisiana St');
  /* ⚠ FORMATTED, NOT RAW — the fixture's "210-555-0100" is a scouted
   * number and the column carries what the page will print. See the note
   * on phoneFrom(). */
  assert.strictEqual(byName.phone, '(210) 555-0100');
  assert.strictEqual(byName.email, 'hello@alamoplumbing.com');
});

test('⚠ A COMMA IN A BUSINESS NAME DOES NOT SHIFT THE ROW', () => {
  /* "Smith, Jones & Clark" is a law firm, and this tool finds law firms.
   * Unquoted, that one comma moves every column after it by one. */
  const csv = csvFor([lead({ business: 'Smith, Jones & Clark' })]);
  const { rows, errors } = expand({ csv, domains: supply(1, '1-1b.com'), designs: supply(1, '4') });

  assert.deepStrictEqual(errors, [], 'the row was refused');
  assert.strictEqual(rows[0].businessName, 'Smith, Jones & Clark');
  assert.strictEqual(rows[0].zip, '78205', 'the columns shifted');
  assert.strictEqual(rows[0].prefix, 'smith-jones-clark');
});

test('AND A QUOTE IN ONE DOES NOT END THE CELL', () => {
  const csv = csvFor([lead({ business: 'The "Best" Plumber' })]);
  const { rows, errors } = expand({ csv, domains: supply(1, '1-1b.com'), designs: supply(1, '4') });

  assert.deepStrictEqual(errors, []);
  assert.strictEqual(rows[0].businessName, 'The "Best" Plumber');
});

test('NO HEADING ROW IS WRITTEN', () => {
  /* csvBatch.js detects a heading and skips it, so one here would be a line
   * that exists to be discarded — and a heading it did NOT recognise would
   * become a site called "businessName". */
  const csv = csvFor([lead(), lead({ business: 'Second Plumbing' })]);

  assert.strictEqual(csv.split('\n').length, 2);
  assert.ok(!csv.includes('businessName'), 'a heading row was written');
});

/* ===================================================================== */

section('⚠ AND THE BATCH DOES THE JUDGING, NOT THIS FILE');

test('EVERY LEAD BECOMES A LINE, INCLUDING A USELESS ONE', () => {
  /* THE DECISION THIS TEST PINS. A lead with no address could be dropped
   * here, and the batch would then build two sites from three ticks with
   * nothing saying why. Carried through, it is a line number and a stated
   * reason on the preview screen.
   *
   *     A LEAD SILENTLY NOT BUILT IS WORSE THAN A LEAD REFUSED OUT LOUD. */
  const leads = [lead(), lead({ business: 'No Address Co', address: '' }), lead({ business: 'Third Co' })];
  const csv = csvFor(leads);

  assert.strictEqual(csv.split('\n').length, 3, 'a lead was dropped before the batch saw it');

  const { rows, errors } = expand({ csv, domains: supply(3, '1-1b.com'), designs: supply(3, '4') });

  assert.strictEqual(rows.length, 2, 'the unusable row was built anyway');
  assert.strictEqual(errors.length, 1);
  assert.strictEqual(errors[0].line, 2, 'the error does not name the line it came from');
  assert.match(errors[0].reason, /ZIP/i);
});

test('TWO LEADS THAT WOULD SHARE AN ADDRESS ARE CAUGHT BY THE BATCH', () => {
  /* Two branches of one firm, scouted in one run, make the same subdomain.
   * The route would accept the first and refuse the second — a batch that
   * half exists. csvBatch.js already refuses the pair, and this asserts
   * that going through it rather than round it is what buys that. */
  const csv = csvFor([lead(), lead()]);
  const { rows, errors } = expand({ csv, domains: supply(2, '1-1b.com'), designs: supply(2, '4') });

  assert.strictEqual(rows.length, 1);
  assert.strictEqual(errors.length, 1);
  assert.match(errors[0].reason, /same address/i);
});

test('⚠ AND A WHOLE RUN TURNS INTO BUILDABLE SUBMISSIONS', () => {
  /* END TO END, because every assertion above could pass over a CSV the
   * batch cannot actually use. This one checks the thing that will be
   * built: the submission body, with the design that was asked for. */
  const leads = [
    lead(),
    lead({ business: 'Second Plumbing', address: '9 Elm St, San Antonio, TX 78212' }),
  ];

  const { rows, errors } = expand({
    csv: csvFor(leads),
    domains: supply(2, '1-1b.com'),
    designs: supply(2, '4'),
  });

  assert.deepStrictEqual(errors, []);
  assert.strictEqual(rows.length, 2);

  for (const row of rows) {
    assert.strictEqual(row.entry['global[siteMode]'], 'localoptions');
    assert.strictEqual(row.entry['global[siteTarget]'], 'cloudflare');
    assert.strictEqual(row.entry['global[design]'], '4',
      'the chosen design did not reach the submission');
    assert.strictEqual(row.entry['global[cloudflare][domain]'], '1-1b.com');
  }

  assert.strictEqual(rows[0].address, 'alamo-plumbing.1-1b.com');
  assert.strictEqual(rows[1].address, 'second-plumbing.1-1b.com');
});

test('AND ONE DESIGN FOR THE WHOLE BATCH IS WHAT ONE DESIGN MEANS', () => {
  /* Edwin, 10 December: *"I dont want the design rotated. I want to be able
   * to enter the number of the design"*. The batch takes a design per row,
   * so one number for the batch is the same number repeated — asserted
   * because "they are all the same" is exactly the property a later change
   * to rotation would break silently. */
  const leads = [lead(), lead({ business: 'B Co', address: '9 Elm St, San Antonio, TX 78212' }),
    lead({ business: 'C Co', address: '3 Ash Rd, San Antonio, TX 78213' })];

  const { rows } = expand({
    csv: csvFor(leads),
    domains: supply(3, '1-1b.com'),
    designs: supply(3, '7'),
  });

  assert.strictEqual(rows.length, 3);
  assert.deepStrictEqual(rows.map(r => r.design), ['7', '7', '7']);
});

/* ===================================================================== */

section('⚠ demoEntries — THE WHOLE STEP, IN ONE CALL');

test('EVERY DEMO CARRIES noindex', () => {
  /* THE REASON THE FLAG EXISTS. A demo carries a real business's name,
   * address and phone on a domain they do not own. Thirteen of those
   * indexed is a different thing from thirteen private mockups, and the
   * business did not ask for any of it.
   *
   * ASSERTED ON EVERY ROW. One demo missing the flag is that business's
   * details in Google just as surely as all of them. */
  const { rows, errors } = demoEntries({
    leads: [lead(), lead({ business: 'Second Plumbing', address: '9 Elm St, San Antonio, TX 78212' })],
    domain: '1-1b.com',
    styleKey: 'style4',
  });

  assert.deepStrictEqual(errors, []);
  assert.strictEqual(rows.length, 2);

  for (const row of rows) {
    assert.strictEqual(row.entry['global[noindex]'], 'true',
      `${row.businessName} would be published indexable`);
  }
});

test('⚠ AND AN ORDINARY CSV BATCH DOES NOT', () => {
  /* THE HALF THAT PROTECTS PAYING CUSTOMERS, and the reason noindex is an
   * argument to expand() rather than a column in the file. A customer's
   * site quietly built noindex is a site that never ranks, with no symptom
   * at all until somebody asks why there is no traffic. */
  const { rows } = expand({
    csv: csvFor([lead()]),
    domains: supply(1, '1-1b.com'),
    designs: supply(1, '4'),
  });

  assert.ok(!('global[noindex]' in rows[0].entry),
    'the CSV door is building noindexed sites for customers');
});

test('A BAD LEAD DOES NOT SHORTEN THE SUPPLY FOR THE ONES AFTER IT', () => {
  /* expand() refuses a row when the domain or design list runs out, and
   * the lists are sized to the LEADS rather than to the rows kept — so a
   * lead refused in the middle must not cost the last one its domain.
   *
   * Sized to the rows instead, a batch of three with one bad address would
   * build one site and report two failures, the second of them about a
   * supply that is only short because of the first. */
  /* ⚠ THE BAD ONE IS A NAME THAT MAKES NO ADDRESS, not a missing street.
   *
   * It was `address: ''` until 10 December, when a missing street and a
   * missing ZIP stopped being refusals for this product — so the "bad"
   * lead built, the test went red, and it went red for the right reason.
   * The point it guards is about SUPPLY, not about which fault came
   * first, so it needs a fault that is still one. */
  const { rows, errors } = demoEntries({
    leads: [
      lead(),
      lead({ business: '!!!', address: '9 Elm St, San Antonio, TX 78212' }),
      lead({ business: 'Third Co', address: '3 Ash Rd, San Antonio, TX 78213' }),
    ],
    domain: '1-1b.com',
    styleKey: 'style4',
  });

  assert.strictEqual(rows.length, 2, 'the lead after the bad one lost its domain');
  assert.strictEqual(errors.length, 1, 'a second error was invented by the first');
  assert.strictEqual(errors[0].line, 2);
  assert.strictEqual(rows[1].address, 'third-co.1-1b.com');
});

test('AND ONE DOMAIN AND ONE DESIGN REACH EVERY ROW', () => {
  const { rows } = demoEntries({
    leads: [
      lead(),
      lead({ business: 'B Co', address: '9 Elm St, San Antonio, TX 78212' }),
      lead({ business: 'C Co', address: '3 Ash Rd, San Antonio, TX 78213' }),
    ],
    domain: '1-1b.com',
    styleKey: 'style7',
  });

  assert.strictEqual(rows.length, 3);
  assert.deepStrictEqual(rows.map(r => r.design), ['style7', 'style7', 'style7']);
  assert.deepStrictEqual(
    rows.map(r => r.entry['global[styleKey]']),
    ['style7', 'style7', 'style7']
  );
  assert.deepStrictEqual(
    rows.map(r => r.entry['global[cloudflare][domain]']),
    ['1-1b.com', '1-1b.com', '1-1b.com']
  );
});

/* ===================================================================== */

section('⚠ THE OPENING HOURS, AS THE PAGE WILL SHOW THEM');

/* THE RENDERED STRINGS, NOT THE POSTED VALUES, and the difference is the
 * whole point of this section.
 *
 * formatTime() accepts HH:MM and nothing else, and hoursFrom() treats a day
 * whose time will not parse as CLOSED — deliberately, because "Closed"
 * cannot mislead somebody into driving over. So writing "9am" instead of
 * "09:00" produces a site that is shut seven days a week, with no error
 * anywhere and nothing in the submission that looks wrong.
 *
 *     A TEST THAT CHECKS WHAT WAS POSTED CANNOT SEE THAT.
 *     IT PASSES ON A SITE THAT IS CLOSED EVERY DAY.
 *
 * These helpers are the real ones, imported rather than re-implemented, so
 * this follows the same path the build does. */
const { formatTime, ORDER, LONG } = require('./utils/formatDaysAndHoursForDisplay');

/** `global[hours][monday][open]` -> nested, the way generateBatchRoute does. */
function nested(entry) {
  const out = {};

  for (const key of Object.keys(entry)) {
    if (!key.startsWith('global[')) continue;

    const path = (key.match(/\[([^\]]*)\]/g) || []).map(s => s.slice(1, -1));
    let node = out;

    path.forEach((part, i) => {
      if (i === path.length - 1) node[part] = entry[key];
      else node = (node[part] = node[part] || {});
    });
  }

  return out;
}

/** hoursFrom(), as runLocalOptions.js defines it. */
function asShown(global) {
  const truthy = v => true === v || 'true' === v || 'on' === v || '1' === v;
  const hours = global.hours || {};

  return ORDER.map((key) => {
    const day = hours[key] || {};
    if (truthy(day.closed)) return `${LONG[key]}: Closed`;

    const open = formatTime(day.open);
    const close = formatTime(day.close);
    if (!open || !close) return `${LONG[key]}: Closed`;

    return `${LONG[key]}: ${open} – ${close}`;
  });
}

test('⚠ MON-FRI 9 TO 5, CLOSED SATURDAY AND SUNDAY', () => {
  /* Edwin, 10 December: *"fixed hours mon - fri 9am - 5pm. close sat and
   * sun"*. Every batch site said "Open 24 hours" before today. */
  const { rows } = expand({
    csv: csvFor([lead()]),
    domains: supply(1, '1-1b.com'),
    designs: supply(1, '4'),
  });

  assert.deepStrictEqual(asShown(nested(rows[0].entry)), [
    'Monday: 9:00 AM – 5:00 PM',
    'Tuesday: 9:00 AM – 5:00 PM',
    'Wednesday: 9:00 AM – 5:00 PM',
    'Thursday: 9:00 AM – 5:00 PM',
    'Friday: 9:00 AM – 5:00 PM',
    'Saturday: Closed',
    'Sunday: Closed',
  ]);
});

test('AND NOTHING STILL CLAIMS 24 HOURS', () => {
  /* is24Hours short-circuits hoursFrom() before it looks at a single day,
   * so one left-behind key would silently outrank all fourteen above. */
  const { rows } = expand({
    csv: csvFor([lead()]),
    domains: supply(1, '1-1b.com'),
    designs: supply(1, '4'),
  });

  assert.ok(!('global[is24Hours]' in rows[0].entry),
    'is24Hours is still posted, and it overrides every day that follows it');
});

/* ===================================================================== *
 *  ⚠ THE PRODUCT A DEMO IS
 *
 *  The first version of this feature built eleven-page Local Website
 *  Options sites: the wrong design family and eight times the price.
 *  Edwin, 10 December — *"it should be one page design not the whole
 *  website spending more credit"* and *"the nav should say the services
 *  but the file should be the design/home page file, so it should only
 *  write one file to spend only 100 credits"*.
 *
 *      NOTHING ABOUT A BUILT DEMO SAYS WHICH DOOR IT CAME FROM.
 *
 *  Both products publish a finished site to a real address. The one that
 *  cost 800 and the one that cost 100 look equally done, which is why the
 *  difference is asserted here rather than left to be noticed on a bill.
 * ===================================================================== */

test('⚠ A DEMO IS A ONE-PAGE SAMPLE, NOT AN ELEVEN-PAGE SITE', () => {
  const { rows } = demoEntries({
    leads: [lead()],
    domain: '1-1b.com',
    styleKey: 'style5',
    services: ['Water Heater Repair', 'Drain Cleaning'],
  });

  const entry = rows[0].entry;

  assert.strictEqual(entry['global[siteMode]'], 'sample',
    'the demo is not posted as a sample — this is the 800-credit product');

  /* AND THE PAGE COUNT COMES FROM THE APP, NOT FROM THIS TEST. */
  const { pagesToBuild } = require('./utils/seoPresets');

  assert.strictEqual(pagesToBuild(entry['global[siteMode]'], entry.pages), 1,
    'the build would write more than one file');
});

test('AND IT CARRIES THE RANK FAST THEME, NOT A NUMBERED DESIGN', () => {
  /* THE EXACT FAULT EDWIN FOUND, on nci-plumbing.1-1o.com. Posting
   * global[design] to a sample does not fail — nothing reads it, the
   * styleKey falls back, and the site builds in the wrong theme and
   * looks finished. */
  const { rows } = demoEntries({
    leads: [lead()],
    domain: '1-1b.com',
    styleKey: 'style5',
  });

  assert.strictEqual(rows[0].entry['global[styleKey]'], 'style5');
  assert.ok(!('global[design]' in rows[0].entry),
    'global[design] is still posted — two design families, and this is the wrong one');
});

test('AND THE SERVICES REACH THE NAV AS A REAL ARRAY', () => {
  /* ⚠ NOT FLAT BRACKET KEYS. generateBatchRoute.globalOf() expands the
   * flat shape for `global` and for nothing else, so `pages[0][filename]`
   * would survive as a string nobody reads: ctx.body.pages undefined, and
   * a nav with no services on a site that published without complaint. */
  const { rows } = demoEntries({
    leads: [lead()],
    domain: '1-1b.com',
    styleKey: 'style5',
    services: ['Water Heater Repair', 'Drain Cleaning', '   '],
  });

  const entry = rows[0].entry;

  assert.ok(Array.isArray(entry.pages), 'pages is not an array');
  assert.deepStrictEqual(entry.pages, [
    { filename: 'Water Heater Repair' },
    { filename: 'Drain Cleaning' },
  ], 'the blank service became a nav item with no name');

  assert.deepStrictEqual(Object.keys(entry).filter(key => key.startsWith('pages[')), [],
    'a flat pages[...] key is being posted, and nothing on the far side reads it');
});

test('⚠ AND THE SUBMISSION PASSES THE CHECK THE BATCH ROUTE RUNS ON IT', () => {
  /* THE FIRST BATCH OF ONE-PAGE DEMOS WAS REFUSED, and the message named
   * no field: "Site 1: Missing required global fields."
   *
   * validateGlobalFields requires `global[domain]` of every mode EXCEPT
   * Local Website Options — which is exempt because its wizard renders no
   * domain box. A sample's wizard does render one, so the rule still
   * applies, and this door rendered one no more than the other did.
   *
   *     A DOOR THAT POSTS A MODE MUST POST WHAT THAT MODE REQUIRES.
   *
   * ASSERTED THROUGH THE REAL CHECKER, not against a list of keys copied
   * out of it. A list copied out is a list that agrees with yesterday's
   * version of the rule — and the rule has three copies already, which is
   * what its own note is about. The two lines before it are what
   * generateBatchRoute.vetOne does to the body first. */
  const { validateGlobalFields } = require('./utils/helpers');
  const { localAddress } = require('./utils/localOptions/address');

  const { rows } = demoEntries({
    leads: [lead()],
    domain: '1-1b.com',
    styleKey: 'style5',
    services: ['Water Heater Repair'],
  });

  /* THE FLAT KEYS EXPANDED, the way express would have. */
  const global = {};

  for (const [key, value] of Object.entries(rows[0].entry)) {
    const found = key.match(/^global\[([^\]]+)\](.*)$/);

    if (!found) continue;

    if (!found[2]) { global[found[1]] = value; continue; }

    /* global[hours][monday][open] and global[cloudflare][prefix]. */
    const rest = found[2].match(/\[([^\]]+)\]/g).map(p => p.slice(1, -1));
    let node = global[found[1]] = global[found[1]] || {};

    while (rest.length > 1) node = node[rest[0]] = node[rest.shift()] || {};

    node[rest[0]] = value;
  }

  const addr = localAddress(global);

  assert.ok(addr.ok, `the address would be refused: ${addr.error}`);

  global.address = addr.address;
  global.location = addr.location;

  const valid = validateGlobalFields(global, {
    siteMode: global.siteMode,
    siteTarget: 'cloudflare',
  });

  assert.ok(valid.ok,
    `the batch route would refuse this demo: ${valid.error} `
    + `(${(valid.fields || []).map(f => f.name).join(', ')})`);
});

test('⚠ A LEAD WITH NO ZIP IS STILL WORTH A DEMO', () => {
  /* THE FAULT EDWIN HIT ON THE FIRST REAL RUN: "Lead 2: \"\" is not a
   * 5-digit ZIP code". The lead was fine; the ZIP was missing from what
   * Google returned about it.
   *
   * A ONE-PAGE SAMPLE DOES NOT READ THE ZIP. buildSchema.js takes the
   * composed address STRING and digs the ZIP out of it, falling back to
   * "" — while `business.zip` is read only under utils/localOptions/
   * render/, which a sample never reaches.
   *
   *     SO THE REFUSAL WAS THE OTHER PRODUCT'S RULE, APPLIED TO THIS ONE
   *     BECAUSE THEY SHARE A VALIDATOR.
   *
   * AND IT REFUSED THE WRONG BUSINESSES. The listing with holes in it is
   * the listing whose owner most needs a better website. */
  const { rows, errors } = demoEntries({
    leads: [lead({ business: 'No Zip Co', address: '900 Main St, San Antonio, TX' })],
    domain: '1-1b.com',
    styleKey: 'style5',
  });

  assert.deepStrictEqual(errors, [], 'a lead with no ZIP was refused');
  assert.strictEqual(rows.length, 1);
  assert.strictEqual(rows[0].zip, '', 'a ZIP was invented for somebody\'s real address');

  /* AND THE REST OF THE ADDRESS SURVIVED INTACT. The demo is sent to this
   * business — a street that lost a word is worse than a missing ZIP. */
  assert.strictEqual(rows[0].street, '900 Main St');
  assert.strictEqual(rows[0].city, 'San Antonio');
  assert.strictEqual(rows[0].state, 'TX');
});

test('⚠ AND A SERVICE-AREA BUSINESS WITH NO STREET IS STILL WORTH A DEMO', () => {
  /* MOST PLUMBERS DO NOT PUBLISH A STREET ADDRESS, and not by accident:
   * a service-area business hides it on Google on purpose. Refusing those
   * refuses most of the list this feature works from — and the demo shows
   * "San Antonio, TX", which is exactly what that business says about
   * itself.
   *
   * Edwin chose this on 10 December, over refusing them and over flagging
   * them.
   *
   *     ⚠ AND NOTHING IS INVENTED TO FILL THE GAP. A guessed street on
   *     somebody's real listing is worse than no street: the owner of
   *     that address is the first person who reads the page. */
  const { rows, errors } = demoEntries({
    leads: [lead({ business: 'No Street Co', address: 'San Antonio, TX' })],
    domain: '1-1b.com',
    styleKey: 'style5',
  });

  assert.deepStrictEqual(errors, [], 'a service-area business was refused');
  assert.strictEqual(rows.length, 1);
  assert.strictEqual(rows[0].street, '', 'a street was invented');

  /* THE CITY AND THE STATE ARE STILL THERE, and they are the two no
   * product can do without — `location` is composed from exactly those,
   * and buildSchema reads addressLocality and addressRegion off it. */
  assert.strictEqual(rows[0].city, 'San Antonio');
  assert.strictEqual(rows[0].state, 'TX');
});

test('⚠ BUT A LEAD WITH NO TOWN AT ALL IS STILL REFUSED', () => {
  /* THE LINE HAS TO STOP SOMEWHERE, and it stops at the two parts every
   * product reads. A demo with no town is a page that says nothing about
   * where the business is — and `location` would be empty, which
   * buildSchema turns into an addressLocality of "". */
  const { rows, errors } = demoEntries({
    leads: [lead({ business: 'Nowhere Co', address: '', city: '' })],
    domain: '1-1b.com',
    styleKey: 'style5',
  });

  assert.strictEqual(rows.length, 0, 'a demo was built with no town on it');
  assert.strictEqual(errors.length, 1);
});

test('⚠ AND THE TOWN IS NEVER READ AS THE STREET', () => {
  /* "San Antonio, TX" IS A WHOLE ADDRESS for a service-area business, and
   * the first-comma rule read its town as a street:
   *
   *     San Antonio, San Antonio, TX
   *
   * A finished demo with a wrong address, sent to the business whose
   * address it is. It could not happen while a missing street was a
   * refusal — those listings never reached the builder. Letting them
   * build is what exposed it, which is why this test is here and not in
   * the batch of tests that came with streetFrom(). */
  assert.strictEqual(streetFrom('San Antonio, TX', 'San Antonio, TX'), '');
  assert.strictEqual(streetFrom('Dallas, TX 75201', 'Dallas, TX'), '');

  /* AND A REAL STREET IS UNTOUCHED, including the double comma that is in
   * the real data. */
  assert.strictEqual(
    streetFrom('400 N Ervay St Apt 106, Dallas, TX 75201', 'Dallas, TX'),
    '400 N Ervay St Apt 106');
  assert.strictEqual(
    streetFrom('440 Louisiana St,, Houston, TX', 'Houston, TX'),
    '440 Louisiana St');

  /* AND THE WHOLE ROW AGREES, not just the helper. */
  const { rows } = demoEntries({
    leads: [lead({ business: 'Area Co', address: 'San Antonio, TX' })],
    domain: '1-1b.com',
    styleKey: 'style5',
  });

  assert.strictEqual(rows[0].street, '');
  assert.ok(!/San Antonio,\s*San Antonio/i.test(
    [rows[0].street, rows[0].city, rows[0].state].filter(Boolean).join(', ')),
    'the demo would print the town twice');
});

test('AND A HALF-WRITTEN ZIP IS DROPPED, NOT SMUGGLED INTO THE STREET', () => {
  /* "12 Oak St, San Antonio, TX 782" — zipFrom() reads from the BACK and
   * takes only a five-digit match, so the stray digits become no ZIP at
   * all rather than part of the state or the street.
   *
   *     A WRONG ADDRESS ON A DEMO IS WORSE THAN A SHORT ONE. The owner of
   *     that address is the first person who reads it. */
  const { rows, errors } = demoEntries({
    leads: [lead({ business: 'Part Zip Co', address: '12 Oak St, San Antonio, TX 782' })],
    domain: '1-1b.com',
    styleKey: 'style5',
  });

  assert.deepStrictEqual(errors, []);
  assert.strictEqual(rows[0].zip, '');
  assert.strictEqual(rows[0].street, '12 Oak St', 'the stray digits reached the street');
  assert.strictEqual(rows[0].state, 'TX', 'the stray digits reached the state');
  assert.ok(!/782\b/.test(rows[0].entry['global[domain]'] || ''),
    'the stray digits reached the address the site publishes to');
});

test('⚠ THE PHONE IS WRITTEN THE WAY A PERSON WRITES ONE', () => {
  /* THE NUMBER ON THE FIRST REAL DEMO READ "+1469-714-8182".
   *
   * `lead.phone` is a structured field off the Google Maps listing, not
   * something anybody typed, and it was printed verbatim. It dials, so
   * nothing refused it — isDialablePhone() counts digits and deliberately
   * accepts any formatting.
   *
   *     A NUMBER NOBODY WOULD WRITE THAT WAY IS THE FIRST THING THAT
   *     READS AS MACHINE OUTPUT, on a page whose whole job is to look
   *     like somebody made it for this business.
   *
   * ⚠ AND ONLY FOR SCOUTED NUMBERS. The wizard and the CSV batch take what
   * a person typed, and the note on isDialablePhone() is explicit that
   * reformatting that would be the worse bug. The difference is the
   * source, not the product. */
  for (const [raw, want] of [
    ['+1469-714-8182', '(469) 714-8182'],
    ['+14697148182', '(469) 714-8182'],
    ['4697148182', '(469) 714-8182'],
    ['469.714.8182', '(469) 714-8182'],
    ['+1 469 714 8182', '(469) 714-8182'],
    ['(469) 714-8182', '(469) 714-8182'],
  ]) {
    assert.strictEqual(phoneFrom(raw), want, `${raw} came out wrong`);
  }

  /* ANYTHING THAT IS NOT A US NUMBER COMES BACK UNTOUCHED, not mangled
   * into one. csvBatch refuses an undialable number by line number with a
   * stated reason, which is a thing somebody can act on — a guess here is
   * a wrong number printed on a real business's page. */
  for (const odd of ['12345', '', '+44 20 7946 0958']) {
    assert.strictEqual(phoneFrom(odd), String(odd).trim(),
      `${odd} was reshaped into something it is not`);
  }

  assert.strictEqual(phoneFrom(null), '');

  /* AND THE ROW CARRIES THE FORMATTED ONE, not just the helper. */
  const { rows } = demoEntries({
    leads: [lead({ phone: '+1469-714-8182' })],
    domain: '1-1b.com',
    styleKey: 'style5',
  });

  assert.strictEqual(rows[0].phone, '(469) 714-8182');
  assert.strictEqual(rows[0].entry['global[phone]'], '(469) 714-8182',
    'the raw number reached the submission');
});

test('AND A DEMO STILL COSTS 100 CREDITS, NOT 800', () => {
  /* THE WHOLE POINT, PRICED. Thirteen demos: 1,300 against 10,400. */
  const { checkCredits } = require('./utils/helpers');
  const { rows } = demoEntries({ leads: [lead()], domain: '1-1b.com', styleKey: 'style5' });

  const user = { credits: 100000 };
  const quoted = checkCredits(user, {}, { siteMode: rows[0].entry['global[siteMode]'] });

  assert.strictEqual(quoted.totalCost, 100,
    `a demo is being priced at ${quoted.totalCost}`);
});

/* ===================================================================== */

section('⚠ THE FOUR SAN ANTONIO LAW FIRMS');

/* 11 December. Four leads ticked, and the screen said:
 *
 *     3 leads cannot be built
 *     Lead 2: There are no photographs for "lawyer". This builder can make
 *     air-conditioning, appliance-repair, chiropractor, ...
 *
 * src/predefined-images/lawyer/ had been added that morning with all
 * eighty-nine photographs in it. Two faults, one cause:
 *
 *   1  expand() checked the Local Website Options tree, which a sample
 *      never reads, and listed its trades in the refusal.
 *   2  looksLikeHeader() asked the same wrong list whether "lawyer" was a
 *      trade, got no, and dropped lead 1 as column headings — no error,
 *      no row, nothing on screen to say a ticked lead had gone.
 *
 * FOUR TICKED, THREE REFUSED, ONE SILENTLY MISSING. The arithmetic on the
 * screen was the only sign of the second one. */

const LAW_FIRMS = [
  { business: 'Melissa Ortiz Law Office', address: '814 W Hildebrand Ave, San Antonio, TX 78212' },
  { business: 'Paul A. Torres - Torres Law Firm', address: '408 Dwyer Ave, San Antonio, TX 78204' },
  { business: 'Mark Stevens Law Offices', address: '106 S St Marys St Ste 430, San Antonio, TX 78205' },
  { business: 'Khattar Law, PC.', address: '1616 San Pedro Ave, San Antonio, TX 78212' },
].map(one => lead({ ...one, trade: 'lawyer' }));

test('⚠ ALL FOUR BUILD, AND NONE OF THEM IS EATEN AS A HEADER', () => {
  const { rows, errors } = demoEntries({
    leads: LAW_FIRMS,
    domain: '1-1b.com',
    styleKey: 'style4',
  });

  assert.deepStrictEqual(errors, [], 'a law firm was refused');

  /* ⚠ THE COUNT IS THE POINT. A suite that only checked `errors` would have
   * passed on the day this broke, because the lost lead produced none. */
  assert.strictEqual(rows.length, 4,
    `${LAW_FIRMS.length} leads ticked and ${rows.length} rows came back`);

  assert.deepStrictEqual(
    rows.map(r => r.businessName),
    LAW_FIRMS.map(l => l.business),
    'the rows are not the leads, in order');
});

test('AND THE FIRST LEAD SURVIVES EVEN WHEN ITS TRADE IS UNBUILDABLE', () => {
  /* The general shape, not the one trade. A lead whose business type has no
   * photographs must be REPORTED against its line — never swallowed — or
   * the screen's own count is the only clue anything went missing. */
  const unbuildable = LAW_FIRMS.map(l => ({ ...l, trade: 'welder' }));

  const { rows, errors } = demoEntries({
    leads: unbuildable,
    domain: '1-1b.com',
    styleKey: 'style4',
  });

  assert.strictEqual(rows.length, 0);
  assert.strictEqual(errors.length, 4,
    'a ticked lead disappeared instead of being refused with a reason');
  assert.ok(errors.some(e => 1 === e.line), 'lead 1 produced no error of its own');
});

test('AND THE REFUSAL NAMES TYPES A PERSON WOULD RECOGNISE', () => {
  /* The old message listed folder slugs from the other tree. What somebody
   * reading this screen needs is the business types this builder can make,
   * spelled the way the wizard spells them. */
  const { errors } = demoEntries({
    leads: [lead({ trade: 'welder' })],
    domain: '1-1b.com',
    styleKey: 'style4',
  });

  assert.match(errors[0].reason, /no photographs for "welder"/);
  assert.ok(!/local-website-options/.test(errors[0].reason));
});

/* ===================================================================== */

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
