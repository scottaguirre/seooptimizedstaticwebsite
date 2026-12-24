// utils/localOptions/csvBatch.js
//
// Turn one filled-in wizard form plus a CSV of businesses into the batch
// /api/generate-batch already accepts.
//
//   expand({ csv, template, domains, designs })
//     -> { rows: [...], errors: [...] }
//
//
// WHAT THIS IS NOT
//
// It is not a batch builder. routes/generateBatchRoute.js validates and
// enqueues, utils/batchGenerator.js builds them one after another in a
// single job, and both existed before this file. The repetition this
// removes is at the KEYBOARD: today a seven-site batch means filling the
// same form seven times, changing three fields each pass.
//
//     THE SHAPE IT PRODUCES IS THE SHAPE THAT ROUTE ALREADY TAKES —
//     a flat `global[...]` entry per site, exactly as the browser's
//     FormData capture produces. Anything else would be a second
//     format to keep in step with the first.
//
//
// THE REASON THE PREVIEW IS A GUARD AND NOT A COURTESY
//
// Edwin, 19 November, gave the columns as "category/trade, business name,
// address, phone". The first one is why this file validates at all.
//
// Only three trades have photographs for this mode — air-conditioning,
// plumbing and lemon-law. A build for any other one DOES NOT FAIL. It logs
//
//     localOptions.heroesMissing   trade: roofing   found: 0
//
// and carries on, publishing a site with four missing hero images after the
// credits are spent. Nothing downstream refuses it, because by then it is
// just a build with some files absent.
//
//     A ROW THAT WOULD PRODUCE A BROKEN SITE HAS TO BE REFUSED
//     BEFORE IT IS QUEUED, BECAUSE AFTERWARDS NOTHING WILL.
//
// So every row is checked here, the caller shows what it got, and a batch
// is only sent once somebody has seen the pairing.

'use strict';

const fs = require('fs');
const path = require('path');

const { normalisePrefix, hostFor } = require('../dnsLabel');

/** Where the per-trade photograph folders live. */
const IMAGES_ROOT = path.join(
  __dirname, '..', '..', 'src', 'predefined-images', 'local-website-options');

/**
 * The most rows one CSV may carry.
 *
 * THIRTEEN, BECAUSE THAT IS generateBatchRoute's MAX_SITES. A CSV that
 * parsed fourteen rows cleanly and was then refused by the route would be a
 * file this screen said was fine and the next one did not.
 *
 * RAISED FROM TEN ON 20 NOVEMBER with the route's, for the thirteen-trade
 * door. THE TWO NUMBERS MOVE TOGETHER OR NOT AT ALL — the test below pins
 * them to each other rather than to a literal, so a future change to one
 * fails loudly instead of refusing files on the second screen.
 *
 * NOT IMPORTED FROM THE ROUTE, deliberately: that module pulls in Express,
 * the Job model and a Mongo connection, and this one is a pure function
 * with a suite that runs in a tenth of a second. test-csv-batch.js asserts
 * the two numbers agree.
 */
const MAX_ROWS = 13;

/**
 * And the most a batch of design samples may carry.
 *
 * ⚠ MIRRORS generateBatchRoute.MAX_SAMPLES, for the reason the note above
 * gives about MAX_ROWS: a screen that accepts fifteen and a route that
 * refuses them is a batch somebody is told is fine and can never build.
 * test-csv-batch.js asserts the two numbers agree.
 *
 * BIGGER THAN THIRTEEN BECAUSE A SAMPLE IS ONE PAGE. The thirteen was
 * sized against full Local Website Options builds — 800 credits and about
 * an hour for a run of them. A sample is 100 credits and skips the service
 * pages, the FAQ, pricing, the case study, the location pages, contact and
 * the legal pages. The route's own note carries the full reasoning.
 */
const MAX_SAMPLE_ROWS = 25;

/**
 * The seven columns, in order.
 *
 * Edwin gave five on 19 November — "category/trade, business name, address,
 * phone" plus a city — and the other two are the server's, not a
 * preference. validateGlobalFields() requires `email`, and localAddress()
 * requires street, city, state AND zip, with the zip checked as five
 * digits. A file without them would be refused row by row by the route
 * after this screen had said it was fine.
 *
 * CITY AND STATE SHARE A CELL because that is how somebody writes a place:
 * `Austin, TX`. The zip does not join them — Edwin's call, 20 November —
 * so there is one split to get wrong rather than two.
 */
const COLUMNS = ['trade', 'city', 'zip', 'businessName', 'street', 'phone', 'email'];

/**
 * What the template and the screen CALL those columns.
 *
 * SPLIT FROM COLUMNS ON 20 NOVEMBER, and Edwin's question is why: *"should
 * the second column read 'city + St'?"*
 *
 * It should, and the reason the heading was wrong is that one list was
 * doing two jobs. COLUMNS is the FIELD ORDER — what cell(1) means — and it
 * was also being printed as the heading, so the label for a cell that must
 * contain "Austin, TX" read `city`. Somebody reading that types `Austin`
 * and has the row refused by a screen that told them what to put there.
 *
 *     A FIELD NAME IS FOR THE CODE AND A HEADING IS FOR THE
 *     PERSON FILLING IT IN. THEY AGREE UNTIL ONE OF THEM
 *     HAS SOMETHING TO EXPLAIN.
 *
 * `businessName` was the same fault, more quietly: nobody types a camelCase
 * heading into a spreadsheet, they just wonder whether it matters.
 *
 * NO COMMAS IN ANY OF THEM. These are joined with commas to make the
 * template's first line, and a heading containing one would need quoting —
 * a heading row that is itself a CSV puzzle. "city and state", not
 * "city, state".
 *
 * test-csv-batch.js asserts the two lists stay the same length, because a
 * heading added without a field, or the reverse, would silently shift every
 * column after it.
 */
const HEADINGS = [
  'trade',
  'city and state',
  'zip',
  'business name',
  'address',
  'phone',
  'email',
];

/** `Austin, TX` -> { city: 'Austin', state: 'TX' }; anything else -> nulls. */
function splitPlace(cell) {
  const text = clean(cell);
  const at = text.lastIndexOf(',');

  if (at < 0) return { city: '', state: '' };

  return {
    city: clean(text.slice(0, at)),
    /* UPPERCASED HERE because localAddress() does the same before it checks
     * the code, and a preview showing `tx` beside a build that stored `TX`
     * is a difference somebody would try to explain. */
    state: clean(text.slice(at + 1)).toUpperCase(),
  };
}

/* FIVE DIGITS, THE SAME SHAPE localAddress() ENFORCES. Checked here so the
 * row is refused beside its line number rather than by the route, which
 * reports against a field name in a batch nobody can see. */
const ZIP = /^\d{5}$/;

/* DELIBERATELY LOOSE. This is not the place to litigate what an address
 * is — the route and the mail server both have opinions — but a cell with
 * no @ in it is a column somebody has shifted, and that is worth catching
 * while the line number is still on screen. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Which trades this mode can actually build.
 *
 * READ FROM DISK, NOT LISTED. A hard-coded array would be a second place
 * that decides what is buildable, wrong the first time a folder is added —
 * and adding a folder is exactly how this list is meant to grow.
 *
 * A FOLDER WITH NO PHOTOGRAPHS IN IT IS NOT A TRADE. There are empty ones
 * in the tree, and a name is not an image.
 */
function tradesWithImages(root = IMAGES_ROOT) {
  let entries;

  try {
    entries = fs.readdirSync(root, { withFileTypes: true });
  } catch (err) {
    return [];
  }

  return entries
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .filter((name) => {
      try {
        return fs.readdirSync(path.join(root, name))
          .some(child => /^set-\d+$/.test(child));
      } catch (err) {
        return false;
      }
    })
    .sort();
}

/* ======================================================================
 * THE SECOND PHOTOGRAPH LIBRARY — 11 December
 *
 * THIS FILE KNEW ABOUT ONE TREE, AND expand() NOW SERVES TWO PRODUCTS.
 *
 *   src/predefined-images/local-website-options/<trade>/set-N/
 *       Local Website Options. Numbered sets per trade, so two sites in
 *       one trade do not share photographs. tradesWithImages() above.
 *
 *   src/predefined-images/<folder>/{aboutUs,page1..page10}/
 *       The wizard, Rank Fast, and the Lead Scout one-page samples. One
 *       folder per business type, resolved through imageFolderFor().
 *
 * WHAT IT COST TO LEARN THAT. The Lead Scout demo screen reuses expand()
 * — deliberately; the note in demoRows.js explains why — so it was also
 * reusing the Local Options trade gate. Four San Antonio law firms were
 * ticked on 11 December and the screen said:
 *
 *     3 leads cannot be built
 *     Lead 2: There are no photographs for "lawyer". This builder can
 *     make air-conditioning, appliance-repair, chiropractor, ...
 *
 * EVERY WORD OF WHICH WAS TRUE OF THE WRONG TREE. src/predefined-images/
 * lawyer/ had been added that morning with all eighty-nine photographs,
 * and a sample would have built correctly from it. The gate was reading
 * the one folder the sample never opens.
 *
 * AND THE FOURTH LEAD GOT NO ERROR AT ALL. looksLikeHeader() asks whether
 * the first row's trade is a known trade, and "lawyer" was not one — by
 * this same wrong list — so row one was taken for column headings and
 * dropped. Four ticked, three refused, one silently gone.
 *
 *     A LIST THAT ANSWERS BOTH "IS THIS BUILDABLE" AND "IS THIS A
 *     HEADER" TURNS ONE WRONG ANSWER INTO TWO SYMPTOMS, AND ONLY
 *     ONE OF THEM IS VISIBLE.
 *
 * So the library is chosen by the caller, exactly as `readsParts` is, and
 * both questions are asked of the same one.
 * ==================================================================== */

/** Where the per-business-type photograph folders live. */
const SAMPLE_IMAGES_ROOT = path.join(__dirname, '..', '..', 'src', 'predefined-images');

/* The folders copyAllPredefinedImages and buildAboutUsPage go looking for.
 * ALL ELEVEN, because the page index cycles 0-9 over page1..page10 and the
 * About page is its own set — a type with ten of them builds ten good pages
 * and one blank, which is the outcome this file exists to refuse before the
 * credits are spent rather than after. */
const SAMPLE_SETS = ['aboutUs', ...Array.from({ length: 10 }, (_, i) => `page${i + 1}`)];

/**
 * The folder a typed trade resolves to, if its photographs are all there.
 *
 * THROUGH imageFolderFor(), NOT slugify(). The trade is free text Edwin
 * typed into the Lead Scout form — "lawyer", "eye doctor", "law office" —
 * and businessShape.js is already the thing that knows those are aliases of
 * Law Firm and Eye Doctor. Slugifying here would refuse "attorney" while
 * "lawyer" worked, for no reason visible from the screen.
 *
 * Returns '' for a type that resolves to no folder OR to an incomplete one,
 * so the caller has one thing to test rather than two.
 */
function sampleFolderFor(trade, root = SAMPLE_IMAGES_ROOT) {
  const { imageFolderFor } = require('../businessShape');

  const folder = imageFolderFor(String(trade == null ? '' : trade).trim());

  if (!folder) return '';

  const complete = SAMPLE_SETS.every((set) => {
    try { return fs.statSync(path.join(root, folder, set)).isDirectory(); }
    catch (err) { return false; }
  });

  return complete ? folder : '';
}

/**
 * The business types a sample can be built for, as a person would say them.
 *
 * THE DROPDOWN LABELS, NOT THE FOLDER SLUGS. This list goes into a refusal
 * a human reads, and "Dentist, Eye Doctor, Law Firm" is an answer while
 * "dentist, eye-doctor, law-firm" is a directory listing. The Local Options
 * message prints slugs because over there the slug IS what goes in the cell.
 */
function tradesWithSampleImages(root = SAMPLE_IMAGES_ROOT) {
  const { DROPDOWN_TYPES } = require('../businessShape');

  return DROPDOWN_TYPES
    .map(entry => entry.label)
    .filter(label => sampleFolderFor(label, root))
    .sort();
}

/**
 * Which photographs a row is checked against.
 *
 * ONE OBJECT ANSWERING BOTH QUESTIONS — is this trade buildable, and what
 * do we say when it is not — so a refusal can never describe a different
 * tree from the one that refused it.
 */
function libraryFor(which, root) {
  if ('sample' === which) {
    const names = tradesWithSampleImages(root || SAMPLE_IMAGES_ROOT);

    return {
      knows: trade => !!sampleFolderFor(trade, root || SAMPLE_IMAGES_ROOT),
      refuse: trade => `There are no photographs for "${trade}". `
        + `This builder can make ${names.join(', ')}.`,
    };
  }

  const names = tradesWithImages(root || IMAGES_ROOT);

  return {
    knows: trade => names.includes(String(trade || '').trim().toLowerCase()),
    refuse: trade => `There are no photographs for "${trade}". `
      + `This builder can make ${names.join(', ')}.`,
  };
}

/**
 * A CSV into rows of cells.
 *
 * WRITTEN HERE RATHER THAN SHARED WITH utils/blog/csvTopics.js, and the
 * reason is in that file: csvToTopicLines() returns JOINED STRINGS, not
 * cells, and its own source is emitted verbatim into a page by
 * browserSource(). Splitting a cell parser out of it would change what that
 * page receives, to save a dozen lines here.
 *
 * THE BOM IS STRIPPED. Excel writes one and nothing shows it; left in
 * place it would ride along inside the first cell, so the first row's trade
 * would stop matching a folder name for no visible reason.
 *
 * AND IT IS BELT AND BRACES — A MUTANT PROVED IT. Removing this line
 * changed no test, because U+FEFF IS WHITESPACE TO String.trim(), and every
 * cell reaches the rules through clean(). The strip is kept because it is
 * one call and the alternative is a correctness argument that depends on a
 * trim three functions away, but nothing here is relying on it today.
 *
 *     SAYING A LINE IS DEFENSIVE IS HONEST. CLAIMING A TEST
 *     COVERS IT WHEN AN EQUIVALENT MUTANT SURVIVES IS NOT.
 */
function parseRows(text) {
  const s = String(text == null ? '' : text).replace(/^﻿/, '');

  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < s.length; i += 1) {
    const ch = s.charAt(i);

    if (quoted) {
      /* "" INSIDE A QUOTED FIELD IS ONE QUOTE, which is how every
       * spreadsheet writes a literal one. Reading it as the end of the
       * field turns the rest of the row into columns nobody asked for. */
      if ('"' === ch) {
        if ('"' === s.charAt(i + 1)) { cell += '"'; i += 1; } else { quoted = false; }
      } else {
        cell += ch;           // a newline in here belongs to the field
      }
      continue;
    }

    if ('"' === ch) { quoted = true; continue; }
    if (',' === ch) { row.push(cell); cell = ''; continue; }

    if ('\n' === ch || '\r' === ch) {
      /* \r\n IS ONE LINE ENDING. Counting it as two would give every row a
       * blank one after it, and the line numbers this reports would stop
       * matching the ones the spreadsheet shows.
       *
       * ALSO BELT AND BRACES TODAY, and a mutant said so: the empty rows it
       * would produce are dropped by the filter at the end of this
       * function, so skipping the \n changes nothing observable. Kept for
       * the same reason as the BOM — it is one character of lookahead, and
       * the filter is not where line endings should be decided. */
      if ('\r' === ch && '\n' === s.charAt(i + 1)) i += 1;

      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      continue;
    }

    cell += ch;
  }

  row.push(cell);
  rows.push(row);

  /* A ROW OF NOTHING IS NOT A ROW. A file ending in a newline produces one,
   * and so does a blank line somebody left in the middle. */
  return rows.filter(cells => cells.some(c => String(c).trim()));
}

/* DECLARED ABOVE ITS FIRST CALLER'S DEFINITION BUT BELOW NOTHING THAT RUNS
 * AT LOAD. splitPlace() is a function declaration and hoists; this is a
 * const and does not, so the order matters only if something called
 * splitPlace() while this module was still being evaluated. Nothing does. */
const clean = (value) => String(value == null ? '' : value).trim();

/**
 * The slug the wizard would have derived from a typed business name.
 *
 * THE SAME FOUR OPERATIONS, IN THE SAME ORDER, as the `slug` closure in
 * renderCloudflareFields(). A CSV row and a typed one must produce the same
 * address, or the preview shows a prefix the wizard would not have offered.
 *
 * normalisePrefix() IS STILL THE JUDGE. This produces a candidate; that
 * function decides whether it is a DNS label — it is the one that refuses
 * `www`, and nothing here should learn that rule a second time.
 */
function prefixFrom(businessName) {
  return clean(businessName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 63);
}

/**
 * Whether the first parsed row is column headings rather than a business.
 *
 * ASKED OF THE DATA, NOT OF THE USER. "Does your CSV have a header?" is a
 * question with a wrong answer available, and the file already says: a
 * heading row names a column, and a column name is not a trade this app can
 * build. So a first row whose trade cell is not a known trade is a header —
 * and a one-row file whose trade is unknown is a bad row, which the caller
 * reports as such rather than silently swallowing as a heading.
 *
 * ⚠ THAT REASONING HOLDS FOR A FILE SOMEBODY PASTED AND FOR NOTHING ELSE.
 * It rests on "a column name is not a buildable trade", so the moment the
 * list of buildable trades is the WRONG list, a real business becomes a
 * heading and vanishes with no error at all — which is what happened to the
 * first of four law firms on 11 December. A caller that GENERATES the CSV
 * itself knows there is no header and says so outright: expand() takes
 * `hasHeader`, and demoRows.js passes false rather than letting a heuristic
 * decide something it already knows.
 *
 * `known` IS AN ARRAY OF TRADE SLUGS OR A PREDICATE. The predicate is how
 * the sample library asks the question, since it resolves aliases through
 * imageFolderFor() rather than matching a folder name exactly.
 */
function looksLikeHeader(rows, known) {
  if (!rows.length) return false;

  const first = clean(rows[0][0]);

  const knows = 'function' === typeof known
    ? known
    : trade => (known || []).includes(String(trade || '').trim().toLowerCase());

  if (knows(first)) return false;

  /* ONLY WHEN THERE IS SOMETHING UNDERNEATH IT. A single unknown row is a
   * mistake worth reporting, not a header with no body — and treating it as
   * a header would produce "no rows found" for a file that plainly has
   * one. */
  return rows.length > 1;
}

/**
 * One wizard submission, built from the template and this row.
 *
 * THE TEMPLATE IS COPIED AND FOUR KEYS ARE OVERWRITTEN. Everything else —
 * the city, the hours, the service areas, the legal ticks, the logo choice
 * — is whatever was on the form when the CSV was uploaded, which is the
 * whole point: those are the answers that do not change between the seven.
 */
/**
 * The opening hours every batch site gets, as form fields.
 *
 * Mon–Fri 9am–5pm, closed Saturday and Sunday. Edwin's, 10 December.
 *
 * ⚠ 24-HOUR TIMES, AND THAT IS NOT A STYLE CHOICE. formatTime() accepts
 * HH:MM and nothing else; it renders the "9:00 AM" the page shows. Writing
 * "9am" here reaches a parser that refuses it — and hoursFrom() treats a
 * day whose time will not parse as CLOSED, deliberately, because "Closed"
 * cannot mislead somebody into driving over.
 *
 * So the failure mode of getting this wrong is a site that is closed every
 * day of the week, built without a single error. The test asserts the
 * rendered strings rather than these values for exactly that reason.
 *
 * ONE SET FOR EVERY SITE IN THE BATCH, which is what Edwin asked for: there
 * is no form behind this screen to collect seven days of times per row, and
 * each recipient only ever sees their own demo.
 */
const OPEN_FROM = '09:00';
const OPEN_UNTIL = '17:00';
const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'];
const WEEKEND = ['saturday', 'sunday'];

const HOURS = Object.assign(
  {},
  ...WEEKDAYS.map(day => ({
    [`global[hours][${day}][open]`]: OPEN_FROM,
    [`global[hours][${day}][close]`]: OPEN_UNTIL,
  })),
  /* CLOSED IS A VALUE, NOT AN ABSENCE. hoursFrom() reads `closed` first and
   * only then looks at the times; a weekend day left out entirely would
   * reach the "blank time" branch and land on Closed by accident rather
   * than on purpose. The two look identical on the page and differ the day
   * somebody changes that branch. */
  ...WEEKEND.map(day => ({ [`global[hours][${day}][closed]`]: 'true' })),
);

/**
 * @param {object} row
 * @param {object} [opts]
 * @param {boolean} [opts.noindex]  keep this site out of Google
 *
 * `noindex` IS AN ARGUMENT AND NOT A COLUMN, which is the difference
 * between the two doors this file now serves. The CSV screen builds sites
 * for customers who want to be found; the Lead Scout screen builds
 * demonstrations carrying a real business's details on a domain they do not
 * own. That is a property of WHY the batch was started, not of any row in
 * it, and a column would invite half a batch of each.
 */
function entryFor(row, { noindex = false } = {}) {
  return {
    /* ⚠ ONLY ON A DEMO, AND ABSENT OTHERWISE — 10 December.
     *
     * Written as a field rather than left to the route because the entry IS
     * the submission: runLocalOptions reads global.noindex and nothing else
     * decides this. A demo whose flag was applied somewhere downstream would
     * be a demo that indexes the moment somebody rebuilds it from its own
     * stored payload.
     *
     * ABSENT, NOT 'false'. Every build that has ever run carried no such
     * key, and the reader is a strict `=== true` test for exactly that
     * reason — see the note in utils/runLocalOptions.js. Writing 'false'
     * here would work today and would be the first thing to break the day
     * somebody reaches for keptOn() out of habit. */
    ...(noindex ? { 'global[noindex]': 'true' } : {}),

    /* THE MODE, FIRST AND EXPLICITLY. This screen has no step 1 and no
     * cards to pick from — it builds Local Website Options sites and
     * nothing else — so the value that every other door gets from a radio
     * button is written here. validateGlobalFields() reads it to decide
     * which address fields to demand. */
    'global[siteMode]': 'localoptions',

    /* THE DESTINATION, AND IT IS NOT IMPLIED BY THE MODE.
     *
     * Cloudflare is a DESTINATION, not a mode. /cloudflare-sites/new locks
     * no mode at all, and a Local Website Options build carrying no
     * siteTarget is a perfectly legal build that stays in the build folder
     * and publishes nowhere. So the mode being right says NOTHING about
     * where the site goes, and vetOne() asks the two questions separately
     * because they are two questions.
     *
     * Leaving this out is what answered
     *
     *     Site 1 is not addressed to Cloudflare.
     *
     * on a batch whose mode check had just passed — the symptom pointing
     * at the line above the one at fault.
     *
     *     THE WIZARD POSTS THIS FROM A HIDDEN INPUT IT WRITES ON STEP 1.
     *     There is no form behind this screen to write it, so it is
     *     written here. */
    'global[siteTarget]': 'cloudflare',

    'global[businessType]': row.trade,
    'global[businessName]': row.businessName,

    /* THE FOUR PARTS, NOT THE COMPOSED STRINGS. generateBatchRoute calls
     * localAddress(global) and writes `address` and `location` back itself
     * — composing them here would be a second copy of that formatting,
     * and the first one is the one the build actually stores. */
    'global[street]': row.street,
    'global[city]': row.city,
    'global[state]': row.state,
    'global[zip]': row.zip,

    'global[phone]': row.phone,
    'global[email]': row.email,

    /* THE DEFAULTS EDWIN SET FOR THIS DOOR, 20 November. There is no form
     * to carry them: a batch screen that asked for a logo style and an
     * opening-hours table would be the wizard again, which is the thing
     * this exists instead of.
     *
     * NO SERVICE AREAS, and that is a decision rather than an omission —
     * "each website is just for one city". renderSite draws no town list
     * and writes no areaServed when the list is empty, which was checked
     * rather than assumed. */
    /* ⚠ OPENING HOURS — 10 December, Edwin: *"fixed hours mon - fri 9am -
     * 5pm. close sat and sun"*.
     *
     * It was `is24Hours: 'true'` until today, so every batch site said
     * "Open 24 hours". Plausible for an emergency plumber, nonsense for the
     * law firms and recording studios this now builds — and on a
     * demonstration site sent TO the business, a detail that is obviously
     * untrue about them is the first thing they read.
     *
     *     ON A DEMO, A WRONG FACT ABOUT THE BUSINESS IS NOT A
     *     PLACEHOLDER. IT IS THE REASON THEY STOP READING.
     *
     * WRITTEN AS THE FORM WRITES IT, which is why this is a spread of
     * keyed entries rather than a tidy object. hoursFrom() in
     * runLocalOptions.js reads global.hours[day].open|close|closed, and the
     * wizard posts exactly these names — so a batch submission is
     * indistinguishable from one somebody filled in by hand. A shape
     * invented here would be a second thing hoursFrom has to understand. */
    ...HOURS,

    'global[logoSource]': 'wordmark',
    'global[logoType]': 'wide',

    'global[design]': row.design,

    /* THE REVIEW STEP'S THREE FIELDS, ALL THREE.
     *
     * checkWant() refuses with `badName` unless it has BOTH a name and a
     * subdomain — `if (!name || !prefix)` — so a batch carrying the prefix
     * alone is refused before anybody is charged, for a field the CSV
     * never mentions.
     *
     * The business name is the name: it is what the wizard's owner types
     * into that box, and it is what the My Websites list shows. */
    'global[cloudflare][name]': row.businessName,
    'global[cloudflare][domain]': row.domain,
    'global[cloudflare][prefix]': row.prefix,
  };
}

/**
 * A CSV into a batch of complete wizard submissions.
 *
 * @param {string} csv         the uploaded file's text
 * @param {string[]} domains   the pool, in the order the picker lists them
 * @param {string[]} designs   the layouts, in the order the picker lists them
 * @returns {{rows: object[], errors: object[], header: boolean}}
 *
 * EVERY BAD ROW IS REPORTED, NOT THE FIRST ONE. Somebody who pasted a
 * spreadsheet wants to fix the file once, and a parser that stops at the
 * first fault makes that seven round trips.
 *
 * AND A BATCH WITH ANY BAD ROW IS NOT BUILT — that is the caller's rule,
 * stated here because it is the reason this returns both lists rather than
 * throwing on the first problem.
 */
function expand({ csv, domains = [], designs = [], root = null, limit,
  noindex = false, readsParts = true, images = 'localOptions',
  hasHeader = null } = {}) {
  /* THE DOOR'S OWN CAP, NEVER ABOVE THE ROUTE'S — 20 November.
   *
   * Two screens now share this parser: one that says seven and one that
   * says thirteen. The number on the door has to be the number it builds,
   * or the seven-site screen quietly accepts a ninth row and spends 800
   * credits on a site nobody asked it for.
   *
   *     A CAP THAT CAN BE RAISED BY ITS CALLER IS NOT A CAP.
   *
   * So a caller may ask for FEWER than MAX_ROWS and never for more: the
   * guard against a hand-crafted POST stays where it is, and a door is only
   * ever allowed to be stricter than the route behind it. A missing,
   * nonsense or oversized `limit` falls back to MAX_ROWS rather than
   * refusing — this is a cap, not a required argument. */
  /* ⚠ THE CEILING DEPENDS ON WHAT IS BEING BUILT — 13 December.
   *
   * It was MAX_ROWS for every caller, so the demo screen inherited a cap
   * sized for hour-long Local Website Options runs and refused fifteen
   * one-page samples. A caller may still ask for FEWER and never for more;
   * what changed is which "more" applies to it. */
  const ceiling = 'sample' === images ? MAX_SAMPLE_ROWS : MAX_ROWS;

  const asked = Number(limit);
  const cap = Number.isFinite(asked) && asked > 0 ? Math.min(asked, ceiling) : ceiling;

  /* WHICH PHOTOGRAPHS, AND THEN EVERY QUESTION ASKED OF THAT ONE ANSWER.
   * See THE SECOND PHOTOGRAPH LIBRARY above: the gate and the header
   * heuristic reading different lists is how a lead disappeared. */
  const library = libraryFor(images, root);

  const parsed = parseRows(csv);

  /* A CALLER THAT BUILT THE CSV SAYS SO. `hasHeader: false` is not an
   * optimisation — it is the difference between a fact and a guess, and the
   * guess is only as good as the trade list behind it. */
  const header = null === hasHeader
    ? looksLikeHeader(parsed, library.knows)
    : !!hasHeader;

  const body = header ? parsed.slice(1) : parsed;

  const rows = [];
  const errors = [];
  const taken = new Map();

  /* ⚠ THE WORDS DEPEND ON THE DOOR, BECAUSE ONE OF THEM HAS NO FILE.
   *
   * These two sentences said "That file" to everybody. On the CSV screen
   * that is exactly right — somebody pasted or uploaded one. On the Lead
   * Scout demo screen there is no file at all: Edwin ticked fifteen leads
   * and was told *"That file has 15"*, which sends somebody looking for a
   * spreadsheet they never had.
   *
   *     A MESSAGE THAT NAMES THE WRONG THING IS WORSE THAN A VAGUE ONE.
   *     IT IS CONFIDENT, AND IT IS ABOUT SOMETHING THAT DOES NOT EXIST.
   *
   * `images` already says which product is asking — it is the same switch
   * that picks the photograph library — so it picks the nouns too rather
   * than a second flag meaning nearly the same thing. */
  const sample = 'sample' === images;

  if (!body.length) {
    errors.push({
      line: 0,
      reason: sample ? 'No leads were ticked.' : 'That file has no rows in it.',
    });
    return { rows, errors, header };
  }

  if (body.length > cap) {
    errors.push({
      line: 0,
      reason: `A batch can hold up to ${cap} websites. `
        + `${sample ? 'You ticked' : 'That file has'} ${body.length}`
        + `${sample ? ' leads.' : '.'}`,
    });
    return { rows, errors, header };
  }

  for (const [i, cells] of body.entries()) {
    /* THE LINE THE SPREADSHEET SHOWS, not the index in the array. Somebody
     * fixing a file is looking at row numbers in Excel, and an off-by-one
     * here sends them to the row above the mistake. */
    const line = i + 1 + (header ? 1 : 0);

    const cell = (n) => clean(cells[n]);

    const trade = cell(0);
    const place = splitPlace(cell(1));
    const zip = cell(2);
    const businessName = cell(3);
    const street = cell(4);
    const phone = cell(5);
    const email = cell(6);

    const fault = (reason) => errors.push({ line, reason });

    if (!trade) { fault('No trade in the first column.'); continue; }

    if (!library.knows(trade)) {
      /* NAMED, AND THE ALTERNATIVES LISTED. "Unknown trade" sends somebody
       * looking for a spelling mistake when the real answer is that this
       * mode has photographs for some trades and theirs is not one. The
       * library writes its own refusal so the list cannot come from a
       * different tree than the check did. */
      fault(library.refuse(trade));
      continue;
    }

    if (!place.city || !place.state) {
      fault(`"${cell(1)}" is not a town and a state. Write it as "Austin, TX".`);
      continue;
    }

    if (2 !== place.state.length) {
      fault(`"${place.state}" is not a two-letter state code, e.g. TX.`);
      continue;
    }

    /* ⚠ BLANK AND FOUR-DIGIT USED TO READ THE SAME HERE, AND SINCE
     * 10 DECEMBER THEY DO NOT.
     *
     * The street and the ZIP are required by the RENDERER, not by the
     * address: render/schema.js writes `streetAddress` and `postalCode`
     * from `business.street` and `business.zip` and five chrome.js files
     * print them, so a Local Website Options site without one carries a
     * PostalAddress with a hole in it. A one-page sample reads none of
     * that — buildSchema.js works from the composed address STRING. See
     * the note in utils/localOptions/address.js, which is where this rule
     * is explained once.
     *
     * WHICH MATTERS BECAUSE OF WHOSE ADDRESSES THESE ARE. Lead Scout demos
     * are built from what Google returned, and service-area businesses —
     * most plumbers, most HVAC companies — publish no street address on
     * purpose. Refusing those refuses a large part of the list this
     * feature works from.
     *
     *     ⚠ AND THE ANSWER IS NEVER TO INVENT ONE. A demo is sent to the
     *     business whose address is printed on it.
     *
     * A MALFORMED ZIP IS STILL REFUSED IN BOTH PRODUCTS. Optional means
     * "may be absent", not "may be four digits" — the two cases now read
     * differently because they are different. */
    if (zip && !ZIP.test(zip)) {
      fault(`"${zip}" is not a 5-digit ZIP code, e.g. 78729.`);
      continue;
    }

    if (!zip && readsParts) {
      fault('This row has no ZIP code, and e.g. 78729 is required here.');
      continue;
    }

    if (!businessName) { fault('No business name.'); continue; }

    if (!street && readsParts) { fault('No street address.'); continue; }
    if (!phone) { fault('No phone number.'); continue; }

    if (!EMAIL.test(email)) {
      fault(`"${email}" is not an email address. Every website needs one `
        + 'for its contact page.');
      continue;
    }

    const prefix = normalisePrefix(prefixFrom(businessName));

    if (!prefix) {
      fault(`"${businessName}" does not make a usable address. `
        + 'It needs letters or digits in it, and cannot be "www".');
      continue;
    }

    if (taken.has(prefix)) {
      /* TWO ROWS, ONE ADDRESS. The route would refuse the second one after
       * the first had been accepted, which is a batch that half exists. */
      fault(`"${businessName}" makes the same address as row ${taken.get(prefix)}: ${prefix}.`);
      continue;
    }

    const domain = domains[rows.length];

    if (!domain) {
      fault(`There is no domain left for this row — the list has ${domains.length}.`);
      continue;
    }

    const design = designs[rows.length];

    if (!design) {
      fault(`There is no layout left for this row — there are ${designs.length}.`);
      continue;
    }

    taken.set(prefix, line);

    const row = {
      line,
      trade: trade.toLowerCase(),
      businessName,
      street,
      city: place.city,
      state: place.state,
      zip,
      phone,
      email,
      prefix,
      domain,
      design,
      /* hostFor(), NOT A SECOND COMPOSER. The batch always derives a real
       * prefix from the business name, so this is the same string it was —
       * but the apex rule now lives in one function and this file cannot
       * fall behind it. */
      address: hostFor(prefix, domain),
    };

    /* THE ONE PROPERTY OF THE WHOLE BATCH, handed to every row. See the
     * note on entryFor: this is about why the batch was started, not about
     * anything in the row. */
    row.entry = entryFor(row, { noindex });

    rows.push(row);
  }

  return { rows, errors, header };
}

module.exports = {
  expand,
  MAX_SAMPLE_ROWS,
  parseRows,
  prefixFrom,
  looksLikeHeader,
  tradesWithImages,

  /* THE SAMPLE LIBRARY — see THE SECOND PHOTOGRAPH LIBRARY above. Exported
   * so the suite can check the two trees apart, and so the demo screen can
   * say what it is able to build without asking this module to build it. */
  tradesWithSampleImages,
  sampleFolderFor,
  libraryFor,
  splitPlace,
  entryFor,

  /* THE OPENING HOURS, EXPORTED SINCE 10 DECEMBER. The one-page demo entry
   * in utils/leadScout/demoRows.js is a different submission shape with the
   * same hours, and two copies of fourteen keyed fields is one copy that
   * changes when Edwin asks for different hours and one that does not. */
  HOURS,
  COLUMNS,
  HEADINGS,
  MAX_ROWS,
  IMAGES_ROOT,
};
