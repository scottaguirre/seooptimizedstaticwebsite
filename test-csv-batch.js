// test-csv-batch.js
//
// A CSV of businesses plus one filled-in form into the batch
// /api/generate-batch already takes.
//
//   node test-csv-batch.js
//
//
// THE ROW THIS FILE EXISTS TO STOP
//
// Edwin gave the columns as "category/trade, business name, address, phone"
// on 19 November. The first one is why any of this validates.
//
// Only three trades have photographs for this mode. A build for any other
// one DOES NOT FAIL — it logs `localOptions.heroesMissing ... found: 0` and
// publishes a site with four missing heroes, after the credits are spent.
//
//     A ROW THAT WOULD PRODUCE A BROKEN SITE HAS TO BE REFUSED
//     BEFORE IT IS QUEUED, BECAUSE AFTERWARDS NOTHING WILL.
//
// Almost every test below is a way that could fail quietly.

'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const B = require('./utils/localOptions/csvBatch');

/* THE ROUTE'S OWN READERS, not a copy of what they are believed to read.
 * An entry is only a submission if the functions generateBatchRoute calls
 * can find what they need in it, and the keys are bracket-notation strings
 * — the kind of thing a test asserting `entry['global[siteTarget]']` keeps
 * agreeing with itself about while the route sees nothing. */
const { siteTargetOf, wantedAddress } = require('./utils/cloudflareSites/wanted');

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(name) { console.log(`\n${name}\n`); }

const temps = [];

/* A photograph tree with whatever trades a test needs, so none of these
 * depend on what happens to be in src/ on the day they run. */
function imagesRoot(trades = { plumbing: 2, 'air-conditioning': 7 }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'csvbatch-'));
  temps.push(root);

  for (const [trade, sets] of Object.entries(trades)) {
    for (let n = 1; n <= sets; n += 1) {
      const dir = path.join(root, trade, `set-${n}`);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'hero-1.webp'), 'x');
    }
  }

  return root;
}

/* ONE VALID ROW, VARIED ONE CELL AT A TIME. Seven columns is enough that a
 * test writing them all out would be mostly punctuation, and a typo in the
 * sixth cell of a test about the second one is a failure nobody can read. */
function row(over = {}) {
  const cells = {
    trade: 'plumbing',
    city: '"Austin, TX"',
    zip: '78701',
    businessName: 'Leander Plumbing',
    street: '1 Main St',
    phone: '(512) 555-0100',
    email: 'owner@example.com',
    ...over,
  };

  return B.COLUMNS.map(name => cells[name]).join(',');
}

const file = (...rows) => rows.join('\n') + '\n';

const DOMAINS = ['u-sites.com', 'my-sites.net', '3-ro.com', '2-r2.com', '1b-0.com',
  '1-1o.com', '1-1b.com'];

const DESIGNS = ['ledger', 'beacon', 'anvil', 'quarry', 'harbor', 'atlas', 'orchard'];

function run(csv, over = {}) {
  return B.expand({
    csv,
    domains: DOMAINS,
    designs: DESIGNS,
    root: imagesRoot(),
    ...over,
  });
}

const line = (out, n) => out.errors.find(e => e.line === n);

/** n copies of one value, for the domain and layout pools. */
const supplyOf = (n, value) => Array.from({ length: n }, () => value);

/* ===================================================================== */

section('THE TRADE COLUMN, WHICH IS THE WHOLE REASON FOR THE PREVIEW');

test('A TRADE WITH NO PHOTOGRAPHS IS REFUSED, NOT QUEUED', () => {
  /* THE ONE THAT COSTS MONEY. heroFiles() logs and returns for an unknown
   * trade; nothing downstream refuses the build, because by then it is just
   * a build with some files absent. */
  const out = run(file(row({ trade: 'roofing' })));

  assert.strictEqual(out.rows.length, 0, 'a trade with no images was queued');
  assert.match(out.errors[0].reason, /no photographs for "roofing"/);
});

test('AND THE REFUSAL NAMES THE ONES THAT WOULD WORK', () => {
  /* "Unknown trade" sends somebody looking for a spelling mistake when the
   * real answer is that this mode has photographs for three trades and
   * theirs is not one of them. */
  const out = run(file(row({ trade: 'roofing' })));

  assert.match(out.errors[0].reason, /air-conditioning/);
  assert.match(out.errors[0].reason, /plumbing/);
});

test('AND THE LIST COMES OFF THE DISK, SO ADDING A FOLDER ADDS A TRADE', () => {
  /* A HARD-CODED ARRAY WOULD BE A SECOND PLACE THAT DECIDES WHAT IS
   * BUILDABLE, wrong the first time a folder is added — and adding a folder
   * is exactly how this list is meant to grow. */
  const root = imagesRoot({ plumbing: 1, roofing: 1 });

  assert.deepStrictEqual(B.tradesWithImages(root), ['plumbing', 'roofing']);

  const out = run(file(row({ trade: 'roofing' })), { root });

  assert.strictEqual(out.errors.length, 0, out.errors[0] && out.errors[0].reason);
  assert.strictEqual(out.rows[0].trade, 'roofing');
});

test('AND A FOLDER WITH NO PHOTOGRAPHS IN IT IS NOT A TRADE', () => {
  /* There are empty folders in the real tree — painter, paving, doctor. A
   * name is not an image, and a site built from one is the broken site this
   * file exists to stop. */
  const root = imagesRoot({ plumbing: 1 });
  fs.mkdirSync(path.join(root, 'painter'), { recursive: true });

  assert.deepStrictEqual(B.tradesWithImages(root), ['plumbing'],
    'an empty folder was offered as a buildable trade');
});

/* ===================================================================== */

section('THE HEADER ROW, WHICH NOBODY SHOULD HAVE TO DECLARE');

test('THE HEADINGS EXPLAIN THE CELL, THE FIELD NAMES DO NOT HAVE TO', () => {
  /* Edwin, 20 November: *"should the second column read 'city + St'?"* It
   * should. One list was doing two jobs — the field order the parser reads
   * positionally, and the label printed on the screen and in the template —
   * so the heading over a cell that must hold "Austin, TX" read `city`.
   *
   *     A FIELD NAME IS FOR THE CODE AND A HEADING IS FOR THE
   *     PERSON FILLING IT IN. THEY AGREE UNTIL ONE OF THEM
   *     HAS SOMETHING TO EXPLAIN. */
  assert.strictEqual(B.HEADINGS.length, B.COLUMNS.length,
    'a heading was added without a field, or a field without a heading — '
    + 'every column after it is now shifted');

  assert.match(B.HEADINGS[1], /state/i,
    'the city heading does not say it needs the state');

  /* NO COMMAS. These are joined with commas to make the template's first
   * line, and a heading containing one would need quoting — a heading row
   * that is itself a CSV puzzle. */
  for (const heading of B.HEADINGS) {
    assert.ok(!heading.includes(','), `"${heading}" would break the template line`);
    assert.ok(!heading.includes('"'), `"${heading}" would break the template line`);
  }
});

test('AND A FILE WITH THOSE HEADINGS IS STILL READ AS A HEADER', () => {
  /* THE END-TO-END OF THE SPLIT. The headings changed; the detection must
   * not care, because it works off "cell one is not a trade" and not off a
   * list of words it recognises. */
  const out = run(file(B.HEADINGS.join(','), row()));

  assert.strictEqual(out.header, true, 'the template headings were read as a business');
  assert.strictEqual(out.errors.length, 0, out.errors[0] && out.errors[0].reason);
  assert.strictEqual(out.rows.length, 1);
});

test('A HEADING ROW IS RECOGNISED BY NOT BEING A TRADE', () => {
  /* ASKED OF THE DATA, NOT OF THE USER. "Does your CSV have a header?" is a
   * question with a wrong answer available, and the file already says: a
   * heading names a column, and a column name is not a trade. */
  const out = run(file(B.COLUMNS.join(','), row()));

  assert.strictEqual(out.header, true);
  assert.strictEqual(out.rows.length, 1);
  assert.strictEqual(out.rows[0].businessName, 'Leander Plumbing');
});

test('AND A FILE WITH NO HEADING IS READ FROM THE FIRST LINE', () => {
  const out = run(file(row()));

  assert.strictEqual(out.header, false);
  assert.strictEqual(out.rows.length, 1);
});

test('AND A LONE BAD ROW IS A BAD ROW, NOT A HEADING', () => {
  /* Treating it as a heading would answer "no rows found" for a file that
   * plainly has one, and hide the actual mistake. */
  const out = run(file(row({ trade: 'roofing' })));

  assert.strictEqual(out.header, false);
  assert.match(out.errors[0].reason, /no photographs/);
});

test('AND THE LINE NUMBERS ARE THE ONES THE SPREADSHEET SHOWS', () => {
  /* Somebody fixing a file is looking at row numbers in Excel. An off-by-one
   * sends them to the row above the mistake, which is the one that looks
   * fine. */
  const out = run(file(B.COLUMNS.join(','), row({ businessName: 'A Plumbing' }), row({ trade: 'roofing' })));

  assert.strictEqual(out.rows[0].line, 2, 'the first business is not on line 2');
  assert.strictEqual(out.errors[0].line, 3, 'the bad row is not reported on line 3');
});

/* ===================================================================== */

section('PARSING A FILE A SPREADSHEET WROTE');

test('A QUOTED COMMA STAYS INSIDE ITS CELL', () => {
  const out = run(file(row({ businessName: '"Cool Air, Inc"' })));

  assert.strictEqual(out.rows[0].businessName, 'Cool Air, Inc');
  assert.strictEqual(out.rows[0].street, '1 Main St');
});

test('AND A DOUBLED QUOTE IS ONE QUOTE', () => {
  /* Every spreadsheet writes a literal quote this way. Reading it as the
   * end of the field turns the rest of the row into columns nobody asked
   * for. */
  const out = run(file(row({ businessName: '"The ""Big"" Plumber"' })));

  assert.strictEqual(out.rows[0].businessName, 'The "Big" Plumber');
});

test('AND A BYTE ORDER MARK DOES NOT BREAK THE FIRST TRADE', () => {
  /* Excel writes one and nothing shows it. Left in place it rides along
   * inside the first cell, so the first row's trade stops matching a folder
   * name for no visible reason — which is the worst kind of bad row,
   * because the file looks right. */
  const out = run('\uFEFF' + file(row()));

  assert.strictEqual(out.errors.length, 0, out.errors[0] && out.errors[0].reason);
  assert.strictEqual(out.rows[0].trade, 'plumbing');
});

test('AND \\r\\n IS ONE LINE ENDING, NOT TWO', () => {
  /* Counting it as two gives every row a blank one after it, and the line
   * numbers this reports stop matching the ones the spreadsheet shows. */
  const out = run([row({ businessName: 'A Plumbing' }), row({ businessName: 'B Plumbing' }), ''].join('\r\n'));

  assert.strictEqual(out.rows.length, 2);
  assert.strictEqual(out.rows[1].line, 2);
});

test('AND BLANK LINES ARE NOT ROWS', () => {
  const out = run(file(row({ businessName: 'A Plumbing' }), '', '', row({ businessName: 'B Plumbing' })));

  assert.strictEqual(out.rows.length, 2);
  assert.strictEqual(out.errors.length, 0, out.errors[0] && out.errors[0].reason);
});

/* ===================================================================== */

section('THE PAIRING EDWIN CHOSE: ROW N TAKES DOMAIN N AND LAYOUT N');

test('EACH ROW TAKES THE NEXT DOMAIN AND THE NEXT LAYOUT', () => {
  const out = run(file(row({ businessName: 'A Plumbing' }), row({ businessName: 'B Plumbing' }), row({ businessName: 'C Plumbing' })));

  assert.deepStrictEqual(out.rows.map(r => r.domain), DOMAINS.slice(0, 3));
  assert.deepStrictEqual(out.rows.map(r => r.design), DESIGNS.slice(0, 3));
});

test('AND A REFUSED ROW DOES NOT CONSUME A DOMAIN', () => {
  /* THE SUBTLE ONE. If the counter were the row index rather than the
   * number ACCEPTED, a bad row in the middle would leave a gap — the fourth
   * business would land on the fourth domain while three sites were built,
   * and the pairing shown in the preview would not be the one somebody
   * reading down the file expects. */
  const out = run(file(row({ businessName: 'A Plumbing' }), row({ trade: 'roofing', businessName: 'Skipped' }), row({ businessName: 'C Plumbing' })));

  assert.strictEqual(out.rows.length, 2);
  assert.strictEqual(out.rows[1].domain, DOMAINS[1],
    'a refused row left a hole in the domain list');
  assert.strictEqual(out.rows[1].design, DESIGNS[1]);
});

test('AND RUNNING OUT OF DOMAINS IS SAID, NOT WRAPPED AROUND', () => {
  /* Wrapping would give two sites the same address, and the second would be
   * refused by the route after the first had been accepted — a batch that
   * half exists. */
  const out = run(file(row({ businessName: 'A Plumbing' }), row({ businessName: 'B Plumbing' })), { domains: ['only-one.com'] });

  assert.strictEqual(out.rows.length, 1);
  assert.match(line(out, 2).reason, /no domain left/);
});

test('AND RUNNING OUT OF LAYOUTS IS SAID TOO', () => {
  const out = run(file(row({ businessName: 'A Plumbing' }), row({ businessName: 'B Plumbing' })), { designs: ['ledger'] });

  assert.strictEqual(out.rows.length, 1);
  assert.match(line(out, 2).reason, /no layout left/);
});

/* ===================================================================== */

section('THE ADDRESS, WHICH IS THE ONE THING THAT CANNOT BE FIXED AFTER');

test('THE PREFIX IS WHAT THE WIZARD WOULD HAVE DERIVED', () => {
  /* THE SAME FOUR OPERATIONS IN THE SAME ORDER as the `slug` closure in
   * renderCloudflareFields(). A CSV row and a typed one must produce the
   * same address, or the preview shows a prefix the wizard would not have
   * offered. */
  assert.strictEqual(B.prefixFrom('Cold Air Conditioning Austin'),
    'cold-air-conditioning-austin');
  assert.strictEqual(B.prefixFrom('  A & B  Plumbing!! '), 'a-b-plumbing');
  assert.strictEqual(B.prefixFrom('---'), '');
});

test('AND normalisePrefix IS STILL THE JUDGE, SO www IS REFUSED', () => {
  /* On a pool domain `www` is the one prefix that cannot be had: the apex
   * site is served from it. This file must not learn that rule a second
   * time — it asks the module that owns it. */
  const out = run(file(row({ businessName: 'WWW' })));

  assert.strictEqual(out.rows.length, 0);
  assert.match(out.errors[0].reason, /www/);
});

test('AND A NAME THAT SLUGS TO NOTHING IS REFUSED', () => {
  const out = run(file(row({ businessName: '"!!! ???"' })));

  assert.strictEqual(out.rows.length, 0);
  assert.match(out.errors[0].reason, /usable address/);
});

test('AND NO BUSINESS NAME CAN REACH THE APEX', () => {
  /* WHY THIS TEST EXISTS — 3 December.
   *
   * normalisePrefix() now returns '@' for the apex, so there is a prefix
   * whose hostname is the pool domain itself, with every other site on that
   * domain sitting underneath it. A batch row must never be able to produce
   * it: seven rows go out at once, unattended, and the one that landed on
   * the apex would replace the domain's front door for all six others.
   *
   *     THE GUARD IS prefixFrom(), WHICH REPLACES EVERY CHARACTER THAT IS
   *     NOT A LETTER OR A DIGIT. "@" cannot survive it.
   *
   * That is a property of a regex somebody could widen in good faith — to
   * keep an ampersand, or a dot in a domain-shaped name — so it is asserted
   * rather than assumed. It is also WHY the apex is spelled "@" and not "":
   * an empty prefix already means "refused", which is what these names get. */
  for (const name of ['@', '"@@@"', '"@ @"', '"Acme @ Austin"']) {
    assert.notStrictEqual(B.prefixFrom(name.replace(/"/g, '')), '@',
      `${name} slugged to the apex`);
  }

  const out = run(file(row({ businessName: '@' })));

  assert.strictEqual(out.rows.length, 0, 'a row claimed the apex');
  assert.match(out.errors[0].reason, /usable address/);
});

test('AND A BATCH ROW\'S ADDRESS IS STILL prefix.domain', () => {
  /* hostFor() COMPOSES IT NOW, which is one function away from the apex
   * rule. The batch derives a real prefix every time, so this is the same
   * string it always was — and that is the thing to pin, because the way
   * this breaks is hostFor() learning to treat something the batch produces
   * as the apex. */
  const out = run(file(row()));

  assert.strictEqual(out.rows.length, 1);
  assert.strictEqual(out.rows[0].prefix, 'leander-plumbing');
  assert.strictEqual(out.rows[0].address, `leander-plumbing.${DOMAINS[0]}`);

  /* AND THE SUBMISSION CARRIES NO apex FIELD, so checkWant() cannot read one
   * off a batch entry whatever is in the template that was uploaded with
   * it. */
  assert.strictEqual(wantedAddress(out.rows[0].entry).apex, '');
});

test('AND TWO ROWS CANNOT CLAIM ONE ADDRESS', () => {
  /* The route would refuse the second after accepting the first, which is a
   * batch that half exists — and the names differ by punctuation the slug
   * throws away, so the file looks fine. */
  const out = run(file(row(), row({ businessName: '"Leander Plumbing!"' })));

  assert.strictEqual(out.rows.length, 1);
  assert.match(line(out, 2).reason, /same address as row 1/);
});

/* ===================================================================== */

section('THE THREE COLUMNS THE SERVER REQUIRES AND EDWIN DID NOT LIST');

test('A CITY CELL IS A TOWN AND A STATE, SPLIT ON THE LAST COMMA', () => {
  /* localAddress() wants them apart and people write them together. The
   * LAST comma, not the first — "Lake Forest Park, WA" is one town. */
  const out = run(file(row({ city: '"Lake Forest Park, WA"' })));

  assert.strictEqual(out.errors.length, 0, out.errors[0] && out.errors[0].reason);
  assert.strictEqual(out.rows[0].city, 'Lake Forest Park');
  assert.strictEqual(out.rows[0].state, 'WA');

  /* THE LAST COMMA, AND A MUTANT MADE ME SAY SO. Splitting on the FIRST
   * one passed every test above, because a town and a state have exactly
   * one comma between them and the two are then the same character.
   *
   * They differ the moment a locality carries its own, and the rule has to
   * be decided rather than inherited from whichever index was typed:
   * EVERYTHING BEFORE THE LAST COMMA IS THE PLACE, the last part is the
   * state. Splitting first would hand "Shoreline, WA" to the state check
   * and refuse a row that is perfectly well formed.
   *
   *     A CHOICE THAT ONLY SHOWS ON INPUT NOBODY HAS TYPED YET
   *     IS STILL A CHOICE. THE TEST IS WHERE IT IS WRITTEN DOWN. */
  assert.deepStrictEqual(B.splitPlace('Lake Forest Park, Shoreline, WA'),
    { city: 'Lake Forest Park, Shoreline', state: 'WA' });
});

test('AND THE STATE IS UPPERCASED, LIKE localAddress DOES', () => {
  /* It uppercases before it checks the code. A preview showing `tx` beside
   * a build that stored `TX` is a difference somebody would try to
   * explain. */
  assert.strictEqual(run(file(row({ city: '"Austin, tx"' }))).rows[0].state, 'TX');
});

test('AND A CITY WITH NO STATE IS REFUSED, WITH THE SHAPE SPELLED OUT', () => {
  const out = run(file(row({ city: 'Austin' })));

  assert.strictEqual(out.rows.length, 0);
  assert.match(out.errors[0].reason, /Austin, TX/);
});

test('AND A STATE THAT IS NOT TWO LETTERS IS REFUSED', () => {
  const out = run(file(row({ city: '"Austin, Texas"' })));

  assert.strictEqual(out.rows.length, 0);
  assert.match(out.errors[0].reason, /two-letter state code/);
});

test('A ZIP IS FIVE DIGITS, AND A SHORT ONE IS CAUGHT HERE NOT BY THE ROUTE', () => {
  /* The route would catch it, against a field name, in a batch of seven
   * with no line numbers on screen.
   *
   * ⚠ A BLANK AND A FOUR-DIGIT ONE USED TO READ THE SAME HERE, and since
   * 10 December they do not — see the test below. BOTH ARE STILL REFUSED
   * ON THIS DOOR, which is what this one says. */
  for (const bad of ['787', '', '7870A', '78701-1234']) {
    const out = run(file(row({ zip: bad })));

    assert.strictEqual(out.rows.length, 0, `${bad} was accepted as a ZIP`);
    assert.match(out.errors[0].reason, /ZIP/);
  }

  assert.strictEqual(run(file(row({ zip: '78701' }))).rows.length, 1);
});

test('⚠ AND A BLANK ONE IS A DIFFERENT PROBLEM FROM A WRONG ONE', () => {
  /* THE ZIP IS REQUIRED BY THE RENDERER, NOT BY THE ADDRESS.
   *
   * Local Website Options reads it as its own field — render/schema.js
   * writes `postalCode` from it and five chrome.js files print it — so a
   * site here without one carries a PostalAddress with a hole in it and a
   * footer address that stops mid-line. THAT IS WHY THIS DOOR STILL
   * REQUIRES IT, and why `readsParts` defaults to true.
   *
   * A one-page sample reads the composed address STRING instead, and
   * buildSchema.js digs the ZIP out of it with a regex that falls back to
   * "". Lead Scout demos are built from addresses Google returned, and
   * some listings have no ZIP — refusing those refuses the businesses
   * whose listings are the worst, which is the list that feature works
   * from.
   *
   *     ⚠ ABSENT IS NOT THE SAME AS WRONG, AND NEITHER ONE IS EVER
   *     INVENTED.
   *
   * So a wrong ZIP is refused whatever the product. Only a MISSING one
   * depends on who is asking. */
  const blank = run(file(row({ zip: '' })), { readsParts: false });

  assert.strictEqual(blank.rows.length, 1,
    'a demo was refused for a ZIP its build does not read');
  assert.strictEqual(blank.rows[0].zip, '',
    'something was put in the ZIP that the address did not have');

  /* AND THE ADDRESS IS STILL RIGHT, just shorter. */
  assert.ok(!/undefined|null/.test(blank.rows[0].entry['global[zip]'] || ''),
    'the blank ZIP reached the submission as a word');

  for (const wrong of ['787', '7870A']) {
    const out = run(file(row({ zip: wrong })), { readsParts: false });

    assert.strictEqual(out.rows.length, 0, `${wrong} was accepted as a ZIP`);
    assert.match(out.errors[0].reason, /5-digit ZIP/,
      'a malformed ZIP stopped being reported as malformed');
  }
});

test('AN EMAIL IS REQUIRED, BECAUSE validateGlobalFields REQUIRES ONE', () => {
  /* Edwin's columns did not include it and the server will not build
   * without it. A file that passed this screen and was then refused row by
   * row by the route is the failure this whole preview exists to stop. */
  const out = run(file(row({ email: '' })));

  assert.strictEqual(out.rows.length, 0);
  assert.match(out.errors[0].reason, /contact page/);
});

test('AND A CELL WITH NO @ IN IT IS A SHIFTED COLUMN, CAUGHT EARLY', () => {
  /* DELIBERATELY LOOSE. This is not the place to litigate what an address
   * is — the route and the mail server both have opinions — but a phone
   * number in the email column means somebody dropped a cell, and that is
   * worth catching while the line number is still on screen. */
  const out = run(file(row({ email: '(512) 555-0100' })));

  assert.strictEqual(out.rows.length, 0);
  assert.match(out.errors[0].reason, /not an email address/);
});

test('AND THE MISSING-CELL MESSAGES NAME THE COLUMN, NOT "INVALID ROW"', () => {
  const cases = [
    [{ businessName: '' }, /business name/i],
    [{ street: '' }, /street/i],
    [{ phone: '' }, /phone/i],
  ];

  for (const [over, pattern] of cases) {
    const out = run(file(row(over)));

    assert.strictEqual(out.rows.length, 0, JSON.stringify(over) + ' was accepted');
    assert.match(out.errors[0].reason, pattern);
  }
});

section('WHAT EACH ROW BECOMES');

test('THE ENTRY IS A COMPLETE SUBMISSION, NOT A PATCH OVER A FORM', () => {
  /* THERE IS NO FORM BEHIND THIS DOOR. Edwin, 20 November: a sidebar row,
   * a screen that takes a file, and a button. So every value the build
   * needs is either a column or a default written here. */
  const out = run(file(row()));
  const entry = out.rows[0].entry;

  /* THE DEFAULTS THIS DOOR SETS, which no form asks for. */
  assert.strictEqual(entry['global[siteMode]'], 'localoptions');
  assert.strictEqual(entry['global[logoSource]'], 'wordmark');

  /* ⚠ THE HOURS CHANGED ON 10 DECEMBER, and this line is where the old
   * answer was written down.
   *
   * It was `is24Hours: 'true'` — every batch site said "Open 24 hours".
   * Edwin: *"fixed hours mon - fri 9am - 5pm. close sat and sun"*. Plausible
   * for an emergency plumber; nonsense for the law firms and recording
   * studios this door now builds, and worse on a demonstration site sent TO
   * the business, where a detail that is obviously untrue about them is the
   * first thing they read.
   *
   * is24Hours MUST BE ABSENT, not merely false. hoursFrom() checks it
   * before it looks at a single day, so one left-behind key would silently
   * outrank all fourteen values below it. */
  assert.ok(!('global[is24Hours]' in entry),
    'is24Hours is still posted, and it overrides every day that follows it');

  assert.strictEqual(entry['global[hours][monday][open]'], '09:00');
  assert.strictEqual(entry['global[hours][friday][close]'], '17:00');
  assert.strictEqual(entry['global[hours][saturday][closed]'], 'true');
  assert.strictEqual(entry['global[hours][sunday][closed]'], 'true');

  /* THE SEVEN COLUMNS, AND THE ADDRESS IN FOUR PARTS. generateBatchRoute
   * calls localAddress(global) and composes `address` and `location`
   * itself — doing it here would be a second copy of that formatting. */
  assert.strictEqual(entry['global[businessName]'], 'Leander Plumbing');
  assert.strictEqual(entry['global[businessType]'], 'plumbing');
  assert.strictEqual(entry['global[street]'], '1 Main St');
  assert.strictEqual(entry['global[city]'], 'Austin');
  assert.strictEqual(entry['global[state]'], 'TX');
  assert.strictEqual(entry['global[zip]'], '78701');
  assert.strictEqual(entry['global[phone]'], '(512) 555-0100');
  assert.strictEqual(entry['global[email]'], 'owner@example.com');

  assert.ok(!('global[address]' in entry), 'the composed address was written here too');
  assert.ok(!('global[location]' in entry), 'the composed location was written here too');
});

test('AND IT CARRIES THE ADDRESS AND THE LAYOUT THE PAIRING CHOSE', () => {
  /* THE FLAT `global[...]` SHAPE, which is what FormData produces in the
   * browser and what generateBatchRoute reads. Anything else would be a
   * second format to keep in step with the first. */
  const out = run(file(row()));
  const entry = out.rows[0].entry;

  assert.strictEqual(entry['global[cloudflare][domain]'], DOMAINS[0]);
  assert.strictEqual(entry['global[cloudflare][prefix]'], 'leander-plumbing');
  assert.strictEqual(entry['global[design]'], DESIGNS[0]);
});

test('AND THE ROUTE CAN SEE WHERE IT IS ADDRESSED', () => {
  /* ⚠ THIS IS THE ONE THAT SHIPPED BROKEN, 20 November.
   *
   * Seven rows parsed, seven domains paired, seven layouts assigned, the
   * preview table correct to the last cell — and vetOne() answered
   *
   *     Site 1 is not addressed to Cloudflare.
   *
   * Because CLOUDFLARE IS A DESTINATION, NOT A MODE. The entry said
   * `siteMode: localoptions` and said nothing at all about where the site
   * went, and those are two separate questions that vetOne asks one after
   * the other. Passing the first tells you nothing about the second.
   *
   * Asked through siteTargetOf() rather than by reading the key, because
   * the key is a bracket-notation string and the failure mode is a
   * spelling the route does not share. */
  const entry = run(file(row())).rows[0].entry;

  assert.strictEqual(siteTargetOf(entry), 'cloudflare',
    'the route reads no destination out of this entry');
});

test('AND checkWant() HAS ALL THREE OF THE FIELDS IT REFUSES WITHOUT', () => {
  /* checkWant() is `if (!name || !prefix) return badName` — so an entry
   * carrying the subdomain and the domain but no NAME is refused for a
   * field the CSV never mentions, with a message about a box this screen
   * does not have.
   *
   *     A FIELD WITH NO COLUMN STILL HAS TO BE WRITTEN BY SOMEBODY. */
  const want = wantedAddress(run(file(row())).rows[0].entry);

  assert.strictEqual(want.name, 'Leander Plumbing');
  assert.strictEqual(want.prefix, 'leander-plumbing');
  assert.strictEqual(want.domain, DOMAINS[0]);
});

test('AND NO TWO ROWS SHARE AN ENTRY OBJECT', () => {
  /* Each one is built fresh. An entryFor that returned a shared object, or
   * wrote into one, would give every site in the batch the last row's
   * business name — seven builds of one business on seven domains, each
   * reported as a success. */
  const out = run(file(
    row({ businessName: 'A Plumbing' }),
    row({ businessName: 'B Plumbing' })));

  assert.strictEqual(out.rows.length, 2, out.errors[0] && out.errors[0].reason);

  assert.notStrictEqual(out.rows[0].entry, out.rows[1].entry, 'both rows are one object');

  assert.strictEqual(out.rows[0].entry['global[businessName]'], 'A Plumbing');
  assert.strictEqual(out.rows[1].entry['global[businessName]'], 'B Plumbing');
});

/* ===================================================================== */

section('THE LIMITS');

test('A FILE WITH NO ROWS SAYS SO', () => {
  assert.match(run('').errors[0].reason, /no rows/);
  assert.match(run('\n\n').errors[0].reason, /no rows/);
});

test('AND MORE ROWS THAN THE ROUTE ACCEPTS IS REFUSED HERE', () => {
  /* A CSV that parsed twelve rows cleanly and was then refused by the route
   * would be a file this screen said was fine and the next one did not. */
  const many = Array.from({ length: B.MAX_ROWS + 1 },
    (_, i) => row({ businessName: `Business ${i}` })).join('\n');

  const out = run(many);

  assert.strictEqual(out.rows.length, 0);
  assert.match(out.errors[0].reason, new RegExp(`up to ${B.MAX_ROWS}`));
});

test('AND THAT NUMBER IS THE ROUTE\'S OWN', () => {
  /* NOT IMPORTED FROM IT — that module pulls in Express, the Job model and
   * a Mongo connection, and this suite runs in a tenth of a second. So the
   * two are asserted to agree instead, which is the cheap half of the same
   * guarantee.
   *
   * ⚠ BOTH NUMBERS NOW, because there are two caps — 13 December. A design
   * sample is one page and 100 credits, so it gets 25; a Local Website
   * Options build is eleven pages and 800, so it keeps 13. EITHER of them
   * drifting is the same defect it always was: a screen that accepts a
   * batch the route then refuses, which is somebody told their batch is
   * fine on one page and impossible on the next. */
  const route = fs.readFileSync(
    path.join(__dirname, 'routes', 'generateBatchRoute.js'), 'utf8');

  const sites = /const MAX_SITES = (\d+);/.exec(route);
  const samples = /const MAX_SAMPLES = (\d+);/.exec(route);

  assert.ok(sites, 'generateBatchRoute no longer declares MAX_SITES');
  assert.strictEqual(Number(sites[1]), B.MAX_ROWS,
    'the CSV screen and the route disagree about how many sites a batch holds');

  assert.ok(samples, 'generateBatchRoute no longer declares MAX_SAMPLES');
  assert.strictEqual(Number(samples[1]), B.MAX_SAMPLE_ROWS,
    'the demo screen and the route disagree about how many samples a batch holds');

  /* AND THE SAMPLE CAP IS THE LARGER ONE. If it ever stops being, the
   * reasoning in both files is wrong rather than the numbers. */
  assert.ok(B.MAX_SAMPLE_ROWS > B.MAX_ROWS,
    'samples are capped no higher than full sites, which is not why this exists');
});

test('⚠ A DEMO BATCH GETS THE SAMPLE CAP, NOT THE CSV ONE', () => {
  /* THE BUG THIS FIXES. Edwin ticked fifteen law firms on the Lead Scout
   * demo screen and was refused:
   *
   *     Lead 0: A batch can hold up to 13 websites. That file has 15.
   *
   * Thirteen was sized against hour-long Local Website Options runs, and
   * the demo door inherited it because expand() had one ceiling for every
   * caller. */
  const fifteen = Array.from({ length: 15 },
    (_, i) => row({ trade: 'lawyer', businessName: `Firm ${i}` }));

  const asSample = B.expand({
    csv: file(...fifteen),
    domains: supplyOf(15, 'd.com'),
    designs: supplyOf(15, 'style'),
    images: 'sample',
    root: sampleRoot(),
    hasHeader: false,
  });

  assert.deepStrictEqual(asSample.errors, [], 'fifteen samples were refused');
  assert.strictEqual(asSample.rows.length, 15);

  /* AND THE CSV DOOR STILL STOPS AT THIRTEEN. The fix is a second ceiling,
   * not a raised one — the guard on the heavy product is the whole reason
   * any of this exists. */
  const asCsv = B.expand({
    csv: file(...Array.from({ length: 15 }, (_, i) => row({ businessName: `Firm ${i}` }))),
    domains: supplyOf(15, 'd.com'),
    designs: supplyOf(15, 'style'),
    root: imagesRoot(),
    hasHeader: false,
  });

  assert.ok(asCsv.errors.length, 'the CSV door accepted fifteen full sites');
  assert.match(asCsv.errors[0].reason, new RegExp(`up to ${B.MAX_ROWS}`));
});

test('⚠ AND A BATCH-LEVEL FAULT SAYS WHAT THE SCREEN IS LOOKING AT', () => {
  /* "That file has 15" on a screen with no file. Edwin ticked leads; the
   * sentence sent him looking for a spreadsheet he never had.
   *
   *     A MESSAGE THAT NAMES THE WRONG THING IS WORSE THAN A VAGUE ONE.
   *     IT IS CONFIDENT, AND IT IS ABOUT SOMETHING THAT DOES NOT EXIST. */
  const tooMany = n => Array.from({ length: n },
    (_, i) => row({ trade: 'lawyer', businessName: `Firm ${i}` }));

  const sampleOut = B.expand({
    csv: file(...tooMany(B.MAX_SAMPLE_ROWS + 1)),
    domains: supplyOf(40, 'd.com'),
    designs: supplyOf(40, 'style'),
    images: 'sample',
    root: sampleRoot(),
    hasHeader: false,
  });

  assert.match(sampleOut.errors[0].reason, /You ticked \d+ leads\./);
  assert.ok(!/file/i.test(sampleOut.errors[0].reason),
    'the demo door still talks about a file');

  const csvOut = B.expand({
    csv: file(...Array.from({ length: B.MAX_ROWS + 1 }, (_, i) => row({ businessName: `F${i}` }))),
    domains: supplyOf(40, 'd.com'),
    designs: supplyOf(40, 'style'),
    root: imagesRoot(),
    hasHeader: false,
  });

  assert.match(csvOut.errors[0].reason, /That file has \d+\./,
    'the CSV door stopped talking about a file');

  /* BOTH CARRY LINE 0, which is what tells a caller this is about the
   * batch and not about a row. The Lead Scout screen printed it as
   * "Lead 0" until 13 December, and there is no lead 0. */
  assert.strictEqual(sampleOut.errors[0].line, 0);
  assert.strictEqual(csvOut.errors[0].line, 0);
});

test('AND AN EMPTY DEMO BATCH DOES NOT MENTION A FILE EITHER', () => {
  const out = B.expand({
    csv: '',
    domains: supplyOf(5, 'd.com'),
    designs: supplyOf(5, 'style'),
    images: 'sample',
    root: sampleRoot(),
    hasHeader: false,
  });

  assert.match(out.errors[0].reason, /No leads were ticked\./);
});

/* ===================================================================== */

section('⚠ TWO PHOTOGRAPH LIBRARIES, AND THE RIGHT ONE PER CALLER');

/* A wizard-shaped tree: a folder per business type holding aboutUs and
 * page1..page10, which is what a sample copies from. Nothing like the
 * set-N tree imagesRoot() above builds for Local Website Options. */
function sampleRoot(folders = ['lawyer']) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'csvsample-'));
  temps.push(root);

  const sets = ['aboutUs', ...Array.from({ length: 10 }, (_, i) => `page${i + 1}`)];

  for (const folder of folders) {
    for (const set of sets) fs.mkdirSync(path.join(root, folder, set), { recursive: true });
  }

  return root;
}

test('⚠ A SAMPLE IS CHECKED AGAINST THE TREE A SAMPLE READS', () => {
  /* 11 December. Four San Antonio law firms were ticked on the Lead Scout
   * demo screen and three came back:
   *
   *     There are no photographs for "lawyer". This builder can make
   *     air-conditioning, appliance-repair, chiropractor, ...
   *
   * src/predefined-images/lawyer/ had been added that morning with all
   * eighty-nine photographs. The list in the refusal is the Local Website
   * Options tree — the one folder a sample never opens — because expand()
   * knew about one library and was now serving two products.
   *
   * THE REFUSAL WAS TRUE OF A TREE NOBODY HAD ASKED ABOUT. */
  const out = B.expand({
    csv: file(row({ trade: 'lawyer', businessName: 'Ortiz Law' })),
    domains: DOMAINS,
    designs: DESIGNS,
    images: 'sample',
    root: sampleRoot(),
  });

  assert.deepStrictEqual(out.errors, [], 'a lawyer was refused by the sample door');
  assert.strictEqual(out.rows.length, 1);
});

test('AND THE LOCAL OPTIONS DOOR STILL READS ITS OWN', () => {
  /* THE OTHER HALF, because the fix is a switch and a switch can be thrown
   * the wrong way for everybody. Local Website Options has no `lawyer`
   * folder and must go on saying so. */
  const out = run(file(row({ trade: 'lawyer' })));

  assert.ok(line(out, 1), 'Local Options accepted a trade it has no set-N folders for');
  assert.match(line(out, 1).reason, /no photographs for "lawyer"/);
});

test('AND A REFUSAL LISTS THE TREE THAT REFUSED IT', () => {
  /* The message and the check come off one object for this reason: a list
   * from the other library is a sentence that sends somebody to fix a file
   * that was never wrong. */
  const out = B.expand({
    csv: file(row({ trade: 'welder' })),
    domains: DOMAINS,
    designs: DESIGNS,
    images: 'sample',
    root: sampleRoot(['lawyer']),
  });

  const reason = line(out, 1).reason;

  assert.match(reason, /no photographs for "welder"/);
  assert.match(reason, /Law Firm/, 'the sample door offered the Local Options trade list');
  assert.ok(!/air-conditioning/.test(reason), 'a set-N trade was offered by the sample door');
});

test('⚠ AND AN INCOMPLETE FOLDER IS NOT A BUSINESS TYPE', () => {
  /* copyAllPredefinedImages cycles page1..page10 and buildAboutUsPage wants
   * aboutUs. A folder missing one of them builds ten good pages and one
   * blank — which is the quiet half-failure this door exists to refuse
   * before the credits go, not after. */
  const root = sampleRoot(['lawyer']);

  fs.rmSync(path.join(root, 'lawyer', 'page7'), { recursive: true, force: true });

  const out = B.expand({
    csv: file(row({ trade: 'lawyer' })),
    domains: DOMAINS,
    designs: DESIGNS,
    images: 'sample',
    root,
  });

  assert.ok(line(out, 1), 'a folder with ten of its eleven sets passed as complete');
});

test('AND AN ALIAS RESOLVES, BECAUSE THE TRADE IS FREE TEXT', () => {
  /* lead.trade is whatever was typed into the Lead Scout search box. The
   * sample door goes through imageFolderFor(), so "attorney" and "law
   * office" find the Law Firm folder — slugifying would have accepted
   * "lawyer" and refused "attorney" with nothing on screen to say why. */
  for (const typed of ['attorney', 'law office', 'Law Firm']) {
    const out = B.expand({
      csv: file(row({ trade: typed })),
      domains: DOMAINS,
      designs: DESIGNS,
      images: 'sample',
      root: sampleRoot(),
    });

    assert.deepStrictEqual(out.errors, [], `"${typed}" was refused`);
  }
});

section('⚠ THE HEADER GUESS, AND WHO IS ALLOWED TO SKIP IT');

test('⚠ A WRONG TRADE LIST EATS THE FIRST ROW WITH NO ERROR', () => {
  /* THE SECOND, QUIETER HALF OF THE SAME BUG. looksLikeHeader() reasons
   * that a column name is not a buildable trade — so the moment the list of
   * buildable trades is the wrong list, row one is taken for headings and
   * dropped. On 11 December that lost Melissa Ortiz Law Office: four leads
   * ticked, three refused with a reason, one simply gone.
   *
   * THIS TEST IS THAT SHAPE, NOT A REGRESSION OF IT. The heuristic is still
   * right for a file somebody pasted; what it must never do is swallow a
   * row in silence for a caller that knows there is no header. */
  const csv = file(row({ trade: 'lawyer' }), row({ trade: 'lawyer', businessName: 'Torres Law' }));

  const guessed = run(csv);                       // Local Options: lawyer unknown

  assert.strictEqual(guessed.header, true, 'the heuristic no longer reads row one as headings');
  assert.strictEqual(guessed.rows.length + guessed.errors.length, 1,
    'both rows survived, so this test is no longer about anything');
});

test('AND A CALLER THAT BUILT THE CSV SAYS SO INSTEAD OF GUESSING', () => {
  /* demoRows.js generates its CSV line by line and passes hasHeader: false.
   * A fact beats a heuristic, and this is the line that makes the lost lead
   * impossible rather than merely unlikely. */
  const csv = file(row({ trade: 'lawyer' }), row({ trade: 'lawyer', businessName: 'Torres Law' }));

  const told = B.expand({
    csv,
    domains: DOMAINS,
    designs: DESIGNS,
    root: imagesRoot(),
    hasHeader: false,
  });

  assert.strictEqual(told.header, false);
  assert.strictEqual(told.errors.length, 2,
    'a row went missing instead of being reported');
  assert.ok(told.errors.every(e => /no photographs/.test(e.reason)));
});

test('AND hasHeader: true SKIPS ONE EVEN WHEN IT LOOKS BUILDABLE', () => {
  /* The other direction. Not a case anything uses today, and it is here so
   * the flag means what it says rather than "false or guess". */
  const out = B.expand({
    csv: file(row(), row({ businessName: 'Second Plumbing' })),
    domains: DOMAINS,
    designs: DESIGNS,
    root: imagesRoot(),
    hasHeader: true,
  });

  assert.strictEqual(out.header, true);
  assert.strictEqual(out.rows.length, 1, 'the declared header was still parsed as a business');
  assert.strictEqual(out.rows[0].businessName, 'Second Plumbing');
});

/* ===================================================================== */

for (const dir of temps) {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* best effort */ }
}

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
