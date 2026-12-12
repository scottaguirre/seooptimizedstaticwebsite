// utils/leadScout/demoRows.js
//
// Ticked Lead Scout results into the rows the batch already builds from.
//
//   const csv = csvFor(leads);
//   const { rows, errors } = expand({ csv, domains, designs });
//
//
// ⚠ WHY THIS GOES THROUGH THE CSV PARSER RATHER THAN ROUND IT
//
// Writing a CSV from records we already hold, only to parse it again, looks
// like the long way to a shorter answer. It is the long way, and it is the
// right one.
//
// utils/localOptions/csvBatch.js does not just turn seven columns into a
// submission. It refuses a trade with no photographs, a state code that is
// not a state, a zip that is not five digits, an address cell somebody has
// shifted by one, and — the one that matters most here — two rows that would
// land on the same subdomain, which is a batch that half exists. It reports
// EVERY bad row with its line number rather than stopping at the first, and
// it caps the count.
//
// A second path into the batch would need all of that or would quietly have
// less of it. The second is what actually happens:
//
//     A VALIDATOR THAT ONE CALLER SKIPS IS A VALIDATOR THAT CALLER DOES
//     NOT HAVE.
//
// So this file's whole job is to produce the seven columns honestly, and
// every judgment about whether they are usable stays in the one place that
// has always made it.
//
//
// WHAT A LEAD ALREADY HAS, AND WHAT IT DOES NOT
//
//   trade          lead.trade     the search term
//   city and state lead.city      the search city, typed as "San Antonio, TX"
//   businessName   lead.business
//   phone          lead.phone
//   email          lead.email
//   street         ─┐ both have to come out of lead.address, which arrives
//   zip            ─┘ as one string from the maps result
//
// Six of the seven are a straight copy. The address is the only thing here
// doing any work, and it is doing the least it can.

'use strict';

/* THE COLUMN ORDER AND THE PARSER, BOTH FROM csvBatch.js. Imported rather
 * than copied so this file cannot drift from the thing it feeds. */
const { COLUMNS, expand, HOURS } = require('../localOptions/csvBatch');

/* ⚠ THE SAME TABLE THE BUILDER READS. The preview's Logo column has to
 * agree with what runGeneration will actually do, so the rule lives in one
 * place and both ask it. demoLogo requires sharp lazily, inside the call
 * that rasterises, so this import costs nothing at preview time. */
const { headerIsDark } = require('./demoLogo');

/* THE STATE MAP, from the module that already holds one. */
const { stateAbbreviations } = require('../getFullStateName');

/**
 * A five-digit zip, taken from the END of the address.
 *
 * ANCHORED TO A WORD BOUNDARY AND NOT GREEDY ABOUT IT. "440 Louisiana St"
 * has a number in it, and a pattern that took the first five digits it saw
 * would read a street number as a postcode on any address long enough to
 * have one. Addresses put the zip last, so this reads from the back.
 *
 * ZIP+4 IS TAKEN AS ITS FIRST FIVE. localAddress() wants five digits and a
 * row carrying "78701-1234" would be refused for a postcode that is
 * perfectly correct and merely longer.
 */
function zipFrom(address) {
  const matches = String(address || '').match(/\b(\d{5})(?:-\d{4})?\b/g) || [];

  if (!matches.length) return '';

  return String(matches[matches.length - 1]).slice(0, 5);
}

/**
 * The street line: everything before the first comma.
 *
 * THE FIRST COMMA, NOT A CLEVERER RULE. A maps address is
 * "440 Louisiana St, Houston, TX 77002" and the street is the part before
 * the town. Parsing further — guessing at suites, floors, directions, or
 * which of three commas separates what — is a second address library that
 * would be wrong in ways nobody could predict from the code.
 *
 *     WHERE A GUESS WOULD BE NEEDED, RETURN NOTHING AND LET THE ROW BE
 *     REFUSED BY LINE NUMBER. An empty street is one visible error beside
 *     one business name. A wrong street is a demo posted to that business
 *     with somebody else's address on it.
 *
 * THE DOUBLE COMMA IS HANDLED HERE because it is in the data: addresses
 * like "440 Louisiana St,, Houston" have been seen in real runs, and the
 * first comma would otherwise be followed by an empty town.
 *
 * ⚠ AND THE FIRST SEGMENT IS NOT ALWAYS A STREET — 10 December.
 *
 * A service-area business publishes "San Antonio, TX" and nothing else,
 * which most plumbers and HVAC companies do on purpose. The first comma
 * rule read "San Antonio" as the street, and the page came out saying
 *
 *     San Antonio, San Antonio, TX
 *
 * NOTHING FAILED. It was a finished demo with a wrong address, sent to the
 * business whose address it is — the exact failure the note above is
 * about, arriving through the rule that note defends.
 *
 * It did not bite while a missing street was a refusal: those listings
 * never got this far. Letting them build is what exposed it.
 *
 *     SO THE TOWN IS PASSED IN AND COMPARED. If the first segment IS the
 *     town, there is no street here — which is the honest reading of an
 *     address that names only a town.
 *
 * A STREET GENUINELY NAMED AFTER ITS OWN TOWN loses its street line. That
 * is the right way to be wrong: a missing street is a plainer page, and a
 * doubled one is a page that looks careless about that business.
 */
function streetFrom(address, city = '') {
  const text = String(address || '').replace(/\s+/g, ' ').trim();

  if (!text) return '';

  const first = String(text.split(',')[0] || '').trim();

  if (!first) return '';

  const town = String(city || '').split(',')[0].trim();

  if (town && first.toLowerCase() === town.toLowerCase()) return '';

  return first;
}

/**
 * A scouted phone number, written the way a person writes one.
 *
 * ⚠ THE NUMBER ON THE PAGE CAME OUT "+1469-714-8182".
 *
 * That is Google's data passed straight through — `lead.phone` is a
 * structured field off the Maps listing, not something anybody typed, and
 * the demo printed it verbatim. It dials, so nothing refused it;
 * isDialablePhone() counts digits and deliberately accepts any formatting.
 *
 *     A NUMBER NOBODY WOULD WRITE THAT WAY IS THE FIRST THING THAT READS
 *     AS MACHINE OUTPUT, on a page whose whole job is to look like
 *     somebody made it for this business.
 *
 * ⚠ AND ONLY HERE. The wizard and the CSV batch take what a person typed,
 * and reformatting that is a different and worse bug — the note on
 * isDialablePhone() says so plainly: "rejecting a customer's preferred
 * formatting would be a worse bug than the one this fixes". The difference
 * is the source, not the product: this one is machine data.
 *
 * US TEN-DIGIT ONLY, with a country code dropped if it is there. Anything
 * else comes back trimmed and unchanged rather than mangled — csvBatch
 * refuses an undialable number by line, which is a stated reason, and a
 * guess here would be a wrong number printed on a real business's page.
 */
function phoneFrom(phone) {
  const text = String(phone == null ? '' : phone).trim();
  const digits = text.replace(/\D/g, '');

  const ten = 11 === digits.length && digits.startsWith('1')
    ? digits.slice(1)
    : digits;

  if (10 !== ten.length) return text;

  return `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}`;
}

/** @returns {{street: string, zip: string}} */
function addressParts(address, city = '') {
  return { street: streetFrom(address, city), zip: zipFrom(address) };
}

/* STATE NAME -> CODE, built once from the map getFullStateName.js already
 * holds. Fifty states written out a second time is fifty chances to differ
 * from the first. */
const CODE_OF = Object.fromEntries(
  Object.entries(stateAbbreviations).map(([code, name]) => [name.toLowerCase(), code])
);

/**
 * "City, ST" — the one thing csvBatch.js will accept in that column.
 *
 * ⚠ THE BUG THIS EXISTS FOR, caught the evening this shipped and before a
 * single real run.
 *
 * A lead's `city` is the city the SEARCH was for, stored exactly as
 * DataForSEO wants it typed:
 *
 *     Houston,Texas,United States
 *
 * splitPlace() takes the state off the LAST comma, so that arrives as city
 * "Houston,Texas" and state "UNITED STATES" — and every row of every run
 * would have been refused with
 *
 *     "UNITED STATES" is not a two-letter state code, e.g. TX.
 *
 * The first version of this file passed that column straight through. Its
 * tests all passed, because the fixture said "San Antonio, TX" — a format I
 * wrote down rather than read. The suite proved the mapper worked on data
 * that does not exist.
 *
 *     A FIXTURE IS A CLAIM ABOUT THE REAL DATA. INVENTING ONE TESTS THE
 *     CODE AGAINST THE INVENTION.
 *
 * THE ADDRESS IS PREFERRED OVER THE SEARCH CITY, and that is not only
 * caution. The address is the business's OWN — a firm found by searching
 * "Dallas" may sit in Plano, and the demo should say where they are rather
 * than where we went looking. street and zip already come from there, so
 * taking the town from the same string keeps the four parts consistent.
 *
 * The search city is the fallback, and an unrecognisable one returns '' so
 * the row is refused by line number rather than built with a guess.
 */
function placeFrom({ address = '', city = '' } = {}) {
  return fromAddress(address) || fromSearchCity(city) || '';
}

/** "440 Louisiana St, Houston, TX 77002" -> "Houston, TX" */
function fromAddress(address) {
  const parts = String(address || '').split(',').map(s => s.trim()).filter(Boolean);

  /* THE LAST PART CARRIES THE STATE AND THE ZIP: "TX 77002". Anything
   * shorter than street + town + state is not an address this can read. */
  if (parts.length < 3) return '';

  const tail = parts[parts.length - 1];
  const code = (String(tail).match(/\b([A-Za-z]{2})\b/) || [])[1];

  if (!code) return '';

  const town = parts[parts.length - 2];

  if (!town) return '';

  return `${town}, ${code.toUpperCase()}`;
}

/** "Houston,Texas,United States" -> "Houston, TX" */
function fromSearchCity(city) {
  const parts = String(city || '').split(',').map(s => s.trim()).filter(Boolean);

  if (parts.length < 2) return '';

  const town = parts[0];

  /* THE STATE IS THE SECOND PART, and the third is the country. Reading the
   * LAST part — which is what splitPlace does, correctly, for its own
   * format — is exactly how "United States" became a state code. */
  const named = CODE_OF[String(parts[1]).toLowerCase()];

  if (named) return `${town}, ${named}`;

  /* ALREADY A CODE. Somebody typing "Houston, TX" into the search box is
   * giving the right answer in the wrong format for DataForSEO, and that
   * is not a reason to refuse their demo. */
  if (/^[A-Za-z]{2}$/.test(parts[1])) return `${town}, ${parts[1].toUpperCase()}`;

  return '';
}

/**
 * One cell, quoted the way every spreadsheet writes one.
 *
 * ALWAYS QUOTED, not only when it has to be. A business name with a comma
 * in it — "Smith, Jones & Clark" is a law firm, and this tool finds law
 * firms — would otherwise shift every column after it by one, which the
 * parser reports as a bad email in a cell that holds a town. Quoting
 * everything costs two characters and removes the whole class.
 */
function cell(value) {
  return `"${String(value == null ? '' : value).replace(/"/g, '""')}"`;
}

/**
 * The seven-column CSV for a set of leads, in the order given.
 *
 * NO HEADING ROW. csvBatch.js detects one and skips it, so writing one
 * would be a line that exists only to be thrown away — and a heading it
 * failed to recognise would become a site called "businessName".
 *
 * EVERY LEAD BECOMES A LINE, including one with nothing in it. A lead
 * dropped here is a lead that silently does not get a demo; a lead carried
 * through is a line number beside a stated reason on the preview screen.
 * The second is the one somebody can act on.
 *
 * @param {object[]} leads  Lead documents, already filtered to the ticked ones
 * @returns {string}
 */
function csvFor(leads = []) {
  return (Array.isArray(leads) ? leads : [])
    .map((lead) => {
      /* ⚠ THE PLACE IS WORKED OUT FIRST, because the street needs it.
       * placeFrom() is what decides the town, and streetFrom() has to
       * compare against the same answer — see its note about
       * "San Antonio, San Antonio, TX". */
      const place = placeFrom({ address: lead && lead.address, city: lead && lead.city });

      const { street, zip } = addressParts(lead && lead.address, place);

      const byName = {
        trade: (lead && lead.trade) || '',
        city: place,
        zip,
        businessName: (lead && lead.business) || '',
        street,
        phone: phoneFrom(lead && lead.phone),
        email: (lead && lead.email) || '',
      };

      /* BUILT FROM COLUMNS, so a column added to csvBatch.js shows up here
       * as an empty cell in the right position rather than as a row whose
       * fields have all shifted left. */
      return COLUMNS.map(name => cell(byName[name])).join(',');
    })
    .join('\n');
}

/**
 * Ticked leads into submissions the batch can build.
 *
 *   const { rows, errors } = demoEntries({ leads, domain: '1-1b.com', design: '4' });
 *
 * @param {object[]} leads   the ticked Lead documents, in screen order
 * @param {string}   domain  one pool domain for all of them
 * @param {string}   design  one layout id for all of them — Edwin, 10
 *                           December: *"I dont want the design rotated. I
 *                           want to be able to enter the number"*
 * @param {number}   [limit] a cap below the batch's own, never above it
 * @returns {{rows: object[], errors: object[]}}
 *
 * ONE DOMAIN AND ONE DESIGN, REPEATED. expand() takes a list of each, one
 * per row, because the CSV door pairs them off against a dropdown. Here
 * both answers are the same for the whole batch, so the lists are that
 * answer repeated — which is what "one design for all of them" means, said
 * in the shape the existing function already reads.
 *
 * LONGER THAN THE LEADS, DELIBERATELY. expand() refuses a row when the
 * supply runs out, and the supply running out is not a thing that can
 * happen when every entry is identical. Sizing these to the leads rather
 * than to the rows kept would make a skipped row shorten the supply for
 * every row after it.
 *
 * noindex IS NOT A PARAMETER. Every site this function builds is a demo,
 * and a caller able to ask for an indexable one is a caller able to publish
 * somebody's name, address and phone number into Google by passing the
 * wrong argument. The one case that needs that is a real customer site,
 * which comes through the wizard and never through here.
 */
function demoEntries({ leads = [], domain = '', styleKey = '', services = [], runId = '',
  limit, imagesRoot = null } = {}) {
  const list = Array.isArray(leads) ? leads : [];

  /* THE PAIRING STILL RUNS, AND ITS ENTRY IS THEN REPLACED.
   *
   * expand() is doing the work that matters here — refusing a trade with no
   * photographs, a bad state code, a zip that is not five digits, a shifted
   * column, and two leads that would land on the same subdomain — and it
   * reports every one against its line number. None of that is about which
   * PRODUCT gets built.
   *
   * So the rows come back validated and paired, and only the submission on
   * each row is swapped for a one-page one. Teaching expand() a second
   * product would have put a mode branch through every line of it.
   *
   * `designs` IS FED THE THEME so the pairing has something to hand out. A
   * design sample never reads global[design] — buildOptionsFor is not
   * consulted at all — but expand() refuses a row with no layout left, and
   * a supply of empty strings is a supply that has run out. */
  const out = expand({
    csv: csvFor(list),
    domains: list.map(() => String(domain || '')),
    designs: list.map(() => String(styleKey || '')),
    limit,

    /* ⚠ NO STREET AND NO ZIP IS STILL A DEMO — 10 December.
     *
     * A sample builds its schema from the composed address STRING; only
     * the Local Website Options renderer reads street and ZIP as fields of
     * their own. See the note in utils/localOptions/address.js.
     *
     * THESE ARE ADDRESSES GOOGLE RETURNED, not addresses anybody typed.
     * Service-area businesses — most plumbers, most HVAC companies —
     * publish no street address at all, on purpose, and some listings
     * carry no ZIP. Refusing those refuses a large part of the list this
     * feature exists to work from, and a demo reading "Dallas, TX" shows
     * exactly what that business says about itself.
     *
     * THE CITY AND THE STATE ARE STILL REQUIRED, and a malformed ZIP is
     * still refused. Absent is not the same as wrong, and nothing here
     * invents either one. */
    readsParts: false,

    /* ⚠ THE OTHER PHOTOGRAPH TREE — 11 December.
     *
     * A sample is rendered by runGeneration, which copies its pictures from
     * src/predefined-images/<imageFolderFor(businessType)>/. Local Website
     * Options reads src/predefined-images/local-website-options/<trade>/
     * instead, and expand() was checking that one for every caller.
     *
     * So four San Antonio law firms came back "There are no photographs for
     * lawyer", listing twenty-four trades that are not lawyer — while
     * src/predefined-images/lawyer/ sat there with all eighty-nine of them.
     * The gate was reading the one folder a sample never opens.
     *
     * AND THE SAME WRONG LIST ATE A LEAD. looksLikeHeader() asks whether row
     * one's trade is known, got "no" from that list, and dropped Melissa
     * Ortiz Law Office as if it were column headings — no error, no row,
     * nothing on screen to say a ticked lead had gone. Hence the next line
     * as well. */
    images: 'sample',

    /* ⚠ AND THE SUITE CAN POINT THAT SOMEWHERE ELSE.
     *
     * Until 11 December this function read the real photograph tree and
     * nothing else, so test-lead-demo-rows.js was quietly asserting against
     * whatever folders happened to be on the machine running it. Every one
     * of its fixtures is a plumber, so the whole suite rested on
     * src/predefined-images/plumbing/ existing — and went red, thirteen
     * tests at once, on a checkout where it did not.
     *
     *     A SUITE THAT DEPENDS ON THE CONTENTS OF AN ASSET FOLDER
     *     REPORTS THE FOLDER, NOT THE CODE.
     *
     * Production passes nothing and gets the real tree. */
    root: imagesRoot || null,

    /* THIS CSV IS BUILT BY csvFor() ABOVE. It has never had a header and
     * never can, so nothing here needs to guess — and a guess that can be
     * wrong is precisely what cost the lead. */
    hasHeader: false,
  });

  for (const row of out.rows) {
    /* ⚠ WHICH LEAD THIS ROW CAME FROM.
     *
     * `line` is the CSV line, one-based, and csvFor() writes one line per
     * lead in order — which is also how every error message in this file
     * names a lead. So the same arithmetic that makes "Lead 2" mean
     * something makes this right, and if it is ever wrong both are wrong
     * together rather than one of them silently.
     *
     * THE ID, NOT THE LOGO PATH. The demo screen posts this batch as JSON,
     * so anything in the submission is whatever the browser sent — a file
     * path in there would be a file-read hole. The path is resolved from
     * this id at build time, against the user who owns the job. See
     * utils/leadScout/demoLogo.js. */
    const from = list[row.line - 1];

    row.entry = sampleEntryFor(row, {
      styleKey,
      services: servicesFor(services, row.trade),
      leadId: from && from._id,
      runId: (from && from.run) || runId,
    });

    /* FOR THE PREVIEW TABLE, which says whether each demo will carry the
     * business's own logo or a drawn one. Nobody should spend credits to
     * find that out.
     *
     * ⚠ THE SAME JUDGEMENT THE BUILDER WILL MAKE, not merely "is there a
     * file". An opaque logo on a dark header is a white rectangle, so the
     * builder draws instead — and six of the nine themes are dark. A
     * column that said "theirs" and then drew would be a preview that does
     * not predict the build, which is the one thing this screen exists to
     * avoid. It answers for the design CURRENTLY SELECTED, and changing
     * the design re-previews.
     *
     * STILL NOT A PROMISE: the builder also falls back on a file it cannot
     * read. That is reported afterwards rather than guessed at here. */
    const theirs = from && from.logo
      && (from.logoTransparent || !headerIsDark(styleKey));

    row.logo = theirs ? 'theirs' : 'drawn';

    /* ON THE ROW AS WELL AS IN THE SUBMISSION, so the preview table can
     * show the menu each demo will carry. The whole reason that table
     * exists is that nobody should have to spend credits to find out what a
     * demo says about somebody's business. */
    row.services = row.entry.pages.map(page => page.filename);
  }

  return out;
}

/**
 * The service names for one row's trade.
 *
 * TWO SHAPES ACCEPTED, because there are two callers with two honest needs:
 *
 *   * AN ARRAY — one menu for every row. What a test wants, and what a
 *     single-trade run amounts to anyway.
 *   * AN OBJECT KEYED BY TRADE — `{ plumber: [...], electrician: [...] }`.
 *     What the demo screen has, because `LeadRun.trades` is an array and
 *     one search can cover both.
 *
 *     ⚠ A PLUMBER'S MENU ON AN ELECTRICIAN'S DEMO IS NOT A COSMETIC
 *     DEFECT. THAT DEMO IS SENT TO THE ELECTRICIAN.
 *
 * So a trade with no entry gets NOTHING rather than somebody else's list.
 * The nav comes out bare, which is a plainer page and an honest one.
 */
function servicesFor(services, trade) {
  if (Array.isArray(services)) return services;

  if (!services || 'object' !== typeof services) return [];

  const key = String(trade || '').trim().toLowerCase();

  return Array.isArray(services[key]) ? services[key] : [];
}

/**
 * One demonstration site: ONE page, and nothing else.
 *
 * ⚠ WHY A SAMPLE AND NOT THE ELEVEN-PAGE BUILD — 10 December.
 *
 * The first version of this built Local Website Options sites. Edwin, on
 * seeing one: *"it should be one page design not the whole website spending
 * more credit"*. He is right twice over.
 *
 *   PRICE      a one-page sample is 100 credits; the eleven-page build is
 *              800. Thirteen demos is 1,300 against 10,400 — eight times
 *              the cost of a thing nobody is asked to read past page one.
 *
 *   PRODUCT    the demos are the pitch for a Rank Fast site, and those use
 *              the nine styleKey themes. Local Website Options uses a
 *              different design family entirely, so the demos did not look
 *              like the thing being sold.
 *
 * WHAT A SAMPLE WRITES is index.html and nothing else: no service pages, no
 * contact, no legal pages, no FAQ, no case study, no pricing table.
 *
 * AND THE NAV STILL LISTS THE SERVICES, which is the whole point and is why
 * `pages` is here at all. runGeneration skips BUILDING those pages —
 * `Object.entries(isSample ? {} : pages)` — while buildNavMenu is still
 * handed the list and renders every item, each link returning to the page
 * it is on. Edwin: *"the nav should say the services but the file should be
 * the design/home page file"*. That behaviour already existed; this just
 * gives it something to list.
 */
function sampleEntryFor(row, { styleKey = '', services = [], leadId = '', runId = '' } = {}) {
  return {
    'global[siteMode]': 'sample',
    'global[siteTarget]': 'cloudflare',

    'global[businessType]': row.trade,
    'global[businessName]': row.businessName,

    'global[street]': row.street,
    'global[city]': row.city,
    'global[state]': row.state,
    'global[zip]': row.zip,

    'global[phone]': row.phone,
    'global[email]': row.email,

    /* ⚠ styleKey, NOT design. Two design families, and they do not overlap:
     * global[design] is the numbered Local Website Options layout, and this
     * is the Rank Fast theme. Posting the wrong one does not fail — it falls
     * back, which is how Design 4 once built Design 1. */
    'global[styleKey]': String(styleKey || ''),

    /* ⚠ STILL 'wordmark', EVEN WHEN A REAL LOGO IS GOING TO BE USED.
     *
     * Two reasons, and the second is the one that bites.
     *
     * runGeneration reads `logoSource` to decide whether to DRAW one:
     *
     *     if (!uploadedImages.global.logo && logoSource === 'wordmark')
     *
     * — so a real file, when there is one, simply wins, and when there
     * turns out not to be one the wordmark is drawn instead of the build
     * failing for want of a logo. One value covers both outcomes.
     *
     * ⚠ AND 'upload' IS REFUSED BY THE BATCH ROUTE, for a reason that is
     * still true: uploads are keyed by job id, one batch is one job, so
     * the first site's cleanup takes the third site's logo. A scouted logo
     * is not an upload — it never goes through multer and never lands in
     * the job-upload folder — so it goes AROUND that guard rather than
     * weakening it. Posting 'upload' here would trip it and refuse the
     * whole batch. */
    'global[logoSource]': 'wordmark',
    'global[logoType]': 'wide',

    /* THE LEAD THIS DEMO IS FOR, so the builder can find the logo that was
     * scouted off their site. An ID, never a path — see the note in
     * demoLogo.js about what a browser-supplied path would let somebody
     * read. Empty when there is no lead, which simply means "draw one". */
    ...(leadId ? { 'global[scoutLead]': String(leadId) } : {}),
    ...(runId ? { 'global[scoutRun]': String(runId) } : {}),

    /* THE SAME HOURS AS EVERY OTHER BATCH, imported rather than repeated. */
    ...HOURS,

    /* KEPT OUT OF GOOGLE. Not optional and not a parameter — every site
     * this file builds carries somebody else's name and address. */
    'global[noindex]': 'true',

    /* ⚠ AND THE DOMAIN, WHICH A SAMPLE STILL HAS TO CARRY.
     *
     * The three cloudflare boxes below are the ADDRESS. `global[domain]` is
     * a separate required field, and whether it is required depends on the
     * MODE, not on the destination:
     *
     *   localoptions + cloudflare -> neither `domain` nor `domainId`
     *   anything else             -> `domain`
     *
     * Local Website Options is the exception because its wizard renders no
     * domain box at all. Rank Fast and a sample DO render one — the
     * customer types it — so validateGlobalFields goes on requiring it, and
     * the first batch of one-page demos was refused with "Missing required
     * global fields", naming nothing, because the field it wanted is one
     * this door does not render either.
     *
     *     THE SAME FAULT THE 29 OCTOBER NOTE IN validateGlobalFields IS
     *     ABOUT, FROM THE OTHER SIDE: a door that posts a mode without
     *     posting what that mode requires.
     *
     * THE WHOLE HOSTNAME, not the pool domain. generateRoute and
     * generateBatchRoute both overwrite this with `ready.domain` once
     * checkWant has proved the address — so posting the hostname the site
     * will actually live at is posting the value that ends up there anyway,
     * and nothing in between reads it. checkWant reads the three boxes. */
    'global[domain]': row.address,

    'global[cloudflare][name]': row.businessName,
    'global[cloudflare][domain]': row.domain,
    'global[cloudflare][prefix]': row.prefix,

    /* THE NAV'S SERVICE LIST, AS A REAL ARRAY.
     *
     * NOT `pages[0][filename]` KEYS. generateBatchRoute expands the flat
     * bracket shape for `global` and ONLY for `global` — a flat `pages[...]`
     * key would survive as a string nobody reads, ctx.body.pages would be
     * undefined, and the nav would come out with no services at all. The
     * site would build, publish and look finished. */
    pages: (Array.isArray(services) ? services : [])
      .map(name => ({ filename: String(name || '').trim() }))
      .filter(page => page.filename),
  };
}

module.exports = {
  demoEntries, sampleEntryFor, servicesFor,
  csvFor, addressParts, zipFrom, streetFrom, placeFrom, phoneFrom,
};
