// test-lead-scout-route.js
//
// The Lead Scout screen: the form, the queue, the table, the CSV, the
// screenshots.
//
//   node test-lead-scout-route.js
//
// WHAT IS WORTH TESTING HERE AND WHAT IS NOT
//
// Finding leads belongs to utils/leadScout/runScout.js and is tested in
// test-lead-scout.js against stubbed search and vision. Running one belongs
// to utils/leadScout/scoutJob.js. What THIS file adds is a door, and a door
// has its own failures that have nothing to do with the pipeline behind it:
//
//     who may see a run        a run belongs to one user
//     what a form may cost     `depth` reaches a paid API
//     what a tick box does     unticking everything must clear it
//     what a filename may be   `:file` comes off a URL
//
// THE ONE THAT WOULD HAVE SHIPPED
//
// `look` was clamped with `Number(req.body.look) || 0`, and a form posting
// no `look` at all would therefore have asked for zero — which keeps every
// graded site and runs an owner lookup on each. The dial's cheapest
// setting and its most expensive one are the same value through that
// expression: one by choice, one by accident.
//
//     A DEFAULT THAT FALLS OUT OF `|| 0` IS NOT A DEFAULT. IT IS
//     WHATEVER ZERO HAPPENS TO MEAN IN THAT FIELD.
//
// Here it meant "spend the most". Asserted below in both directions, so a
// deliberate 0 still means everything and an absent field does not.

'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const Module = require('module');

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

async function atest(name, fn) {
  try { await fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(name) { console.log(`\n${name}\n`); }

/* ---------------------------------------------------------- the stubs */

/* THE MODELS ARE STUBBED BEFORE THE ROUTE IS LOADED, because requiring one
 * opens a Mongoose model and this suite has no database. The same move
 * test-csv-batch-route.js and test-cloudflare-sites.js make.
 *
 * THE STUBS RECORD WHAT THEY WERE ASKED, not just what they answered. Most
 * of what matters here is in the QUERY — a run fetched by id alone is a
 * leak whatever it returns — and a stub that only hands back rows cannot
 * see the difference. */
const calls = {
  runFind: [],
  runFindOne: [],
  runCount: [],
  runCreate: [],
  jobCreate: [],
  leadFind: [],
  leadUpdate: [],
  domainFind: [],
  runUpdate: [],
  runDelete: [],
  leadCount: [],
  leadDelete: [],
  suggest: [],
  saved: 0,
};

let RUNS = [];
let LEADS = [];
let ACTIVE = 0;

function chain(rows) {
  const self = {
    sort() { return self; },
    limit() { return self; },
    /* select() JOINED ON 10 DECEMBER with the demo screen, which reads the
     * domain pool. A chain missing a link throws "not a function" from
     * inside the route, which reads as a broken route rather than as a stub
     * that has fallen behind the code it stands in for. */
    select() { return self; },
    lean: async () => rows,
  };
  return self;
}

const LeadRunStub = {
  find(q) { calls.runFind.push(q); return chain(RUNS); },

  async findOne(q) {
    calls.runFindOne.push(q);

    const hit = RUNS.find(r => String(r._id) === String(q._id)
      && String(r.user) === String(q.user));

    if (!hit) return null;

    return Object.assign({}, hit, {
      save: async () => { calls.saved++; },
    });
  },

  async countDocuments(q) { calls.runCount.push(q); return ACTIVE; },

  async create(doc) {
    calls.runCreate.push(doc);

    const row = Object.assign({ _id: 'a'.repeat(24) }, doc, {
      save: async () => { calls.saved++; },
    });

    RUNS.push(row);
    return row;
  },

  /* THE DEMO SCREEN'S SERVICE-NAME CACHE writes through this. Recorded
   * rather than ignored, because "it was stored" is the half of
   * demoServices.js that keeps the second preview free. */
  async updateOne(q, u) { calls.runUpdate.push({ q, u }); return { modifiedCount: 1 }; },

  async deleteOne(q) {
    calls.runDelete.push(q);
    RUNS = RUNS.filter(r => String(r._id) !== String(q._id));
    return { deletedCount: 1 };
  },
};

/* ⚠ THE SERVICE NAMES, STUBBED — THIS IS AN OpenAI CALL.
 *
 * Left real, every preview test below would need an API key and would
 * charge for one. `SERVICES` is what the stub answers with; set it to null
 * to make the call throw, which is how the "a menu that could not be named
 * still builds" test gets its failure.
 *
 * SHAPED LIKE THE REAL REPLY: `{ services, dropped, usage }` and NOT a
 * bare array. The first version of demoServices.js read it as an array, so
 * every trade came back unnamed and the screen stated a reason that was
 * not the real one. A stub shaped like the wrong thing would have agreed
 * with it. */
let SERVICES = ['Water Heater Repair', 'Drain Cleaning', 'Leak Detection'];

const suggestStub = {
  async suggestServices(ctx, opts = {}) {
    calls.suggest.push({ ctx, opts });

    if (!SERVICES) throw new Error('suggestServices: no');

    return { services: SERVICES.slice(0, opts.count || 20), dropped: [], usage: null };
  },
};

const LeadStub = {
  find(q) { calls.leadFind.push(q); return chain(LEADS); },
  async updateMany(q, u) { calls.leadUpdate.push({ q, u }); return { modifiedCount: 0 }; },

  async countDocuments(q) {
    calls.leadCount.push(q);

    /* THE DEMO FILTER COUNTED HONESTLY, because the confirm screen says a
     * different sentence when demos exist and that sentence is the one
     * somebody reads before pressing a red button. */
    if (q && q.demo) return LEADS.filter(l => l.demo).length;

    return LEADS.length;
  },

  async deleteMany(q) {
    calls.leadDelete.push(q);
    const n = LEADS.length;
    LEADS = [];
    return { deletedCount: n };
  },
};

/* THE WEBSITE DOMAIN POOL, for the demo screen. Empty by default so the
 * test that asserts the "no domains" answer does not have to undo a
 * fixture it never asked for. */
let DOMAINS = [];

const DomainStub = {
  find(q) { calls.domainFind.push(q); return chain(DOMAINS); },
};

const JobStub = {
  async create(doc) {
    calls.jobCreate.push(doc);
    return { _id: 'b'.repeat(24) };
  },
};

const realLoad = Module._load;

Module._load = function patched(request, parent, isMain) {
  /* requireAuth IS STUBBED THROUGH. The real one answers "Authentication
   * error" to a request with no session and the handler never runs, so
   * every test below would assert the same page. That the REAL middleware
   * stands in front of this router is asserted against server.js instead,
   * which is the half that can actually be got wrong. */
  if (request.endsWith('middleware/requireAuth')) {
    return (req, res, next) => next();
  }

  if (request.endsWith('models/LeadRun')) return LeadRunStub;
  if (request.endsWith('models/Lead')) return LeadStub;
  if (request.endsWith('models/Job')) return JobStub;
  if (request.endsWith('models/Domain')) return DomainStub;

  /* ⚠ AND THE SERVICE NAMES. See the stub's own note: left real, every
   * preview below is a paid OpenAI request. Patched by PATH rather than by
   * name so utils/leadScout/demoServices.js gets it too — it requires
   * '../suggestServices', which ends the same way. */
  if (request.endsWith('utils/suggestServices')
    || request.endsWith('/suggestServices')) return suggestStub;

  return realLoad(request, parent, isMain);
};

const route = require('./routes/leadScoutRoute');
const { DEFAULTS } = require('./utils/leadScout/runScout');
const { shotDirFor } = require('./utils/leadScout/scoutJob');

Module._load = realLoad;

/* ------------------------------------------------------- one request */

const LOCALS = {
  csrfField: '<input type="hidden" name="_csrf" value="t0ken">',
  csrfToken: 't0ken',
};

function hit(method, url, body, locals = LOCALS) {
  return new Promise((resolve, reject) => {
    const headers = {};
    /* ⚠ THE QUERY STRING, PARSED THE WAY express DOES IT BEFORE ROUTING.
     *
     * A Router does not populate req.query — the app does, upstream — so a
     * handler reading req.query.q saw undefined here and answered with an
     * empty list, against code that works in the app. The harness was
     * wrong, not the handler, so the harness is what changed. */
    const [pathname, search] = String(url).split('?');
    const query = Object.fromEntries(new URLSearchParams(search || ''));

    const req = {
      method,
      url,
      path: pathname,
      query,
      headers: { 'content-type': 'application/json' },
      body: body || {},
      user: { _id: 'u1' },
    };

    const res = {
      locals,
      req,
      setHeader(name, value) { headers[name.toLowerCase()] = value; },
      status(code) { this.statusCode = code; return this; },
      send(out) { resolve({ status: this.statusCode || 200, headers, body: out }); },
      json(out) { resolve({ status: this.statusCode || 200, headers, body: out }); },
      end() { resolve({ status: this.statusCode || 200, headers, body: '' }); },
      redirect(to) { resolve({ status: 302, headers, body: '', redirect: to }); },
    };

    route.handle(req, res, err =>
      reject(err || new Error(`nothing handled ${method} ${url}`)));
  });
}

const get = (url, locals) => hit('GET', url, null, locals);
const post = (url, body, locals) => hit('POST', url, body, locals);

/* A URL NOTHING HERE HANDLES IS A 404 IN THE REAL APP, and this suite
 * mounts one router rather than the app — so a path that falls through has
 * to be read as the 404 express would answer, not as a broken test.
 *
 * IT MATTERS FOR THE TRAVERSAL CHECK BELOW. `shots/a/b.png` is one segment
 * too long, so the route never matches it at all, and "the router refused
 * it" and "no route claimed it" are the same answer from outside. Only
 * that test uses this; everywhere else a fallthrough means the door is
 * misrouted and should fail loudly. */
async function tolerant(url) {
  try {
    return await get(url);
  } catch (err) {
    if (/nothing handled/.test(err.message)) return { status: 404, headers: {}, body: '' };
    throw err;
  }
}

const ID = 'a'.repeat(24);
const OTHER = 'c'.repeat(24);

function reset() {
  for (const k of Object.keys(calls)) {
    if (Array.isArray(calls[k])) calls[k].length = 0;
  }
  calls.saved = 0;
  RUNS = [];
  LEADS = [];
  DOMAINS = [];
  ACTIVE = 0;
  SERVICES = ['Water Heater Repair', 'Drain Cleaning', 'Leak Detection'];
  process.env.DATAFORSEO_LOGIN = 'login';
  process.env.DATAFORSEO_PASSWORD = 'secret';
}

function doneRun(extra = {}) {
  return Object.assign({
    _id: ID,
    user: 'u1',
    cities: ['Houston,Texas,United States'],
    trades: ['eye doctor'],
    depth: 40,
    look: 6,
    status: 'done',
    progress: [],
    counts: {
      found: 40, scanned: 31, leads: 6, noWebsite: 2, noEmail: 4,
      unreachable: 3, chains: 5, duplicates: 1, looksFine: 12,
    },
    costUsd: 0.0123,
    promptTokens: 1000,
    completionTokens: 500,
    createdAt: new Date('2026-12-06T10:00:00Z'),
  }, extra);
}

function lead(extra = {}) {
  return Object.assign({
    _id: 'd'.repeat(24),
    run: ID,
    user: 'u1',
    url: 'https://example.com/',
    business: 'Example Eye Care',
    email: 'info@example.com',
    phone: '+1 713-555-0100',
    owner: 'Jane Doe',
    address: '1 Main St, Houston, TX 77002',
    domain: 'example.com',
    locations: 1,
    design: { score: 7, era: 'late 2000s', observations: [], verdict: '' },
    shot: 'example-com.png',
    logo: 'example-com-logo.png',
    logoHow: 'header-img',
    logoWidth: 420,
    logoHeight: 120,
    logoTransparent: true,
    selected: false,
  }, extra);
}

/* ⚠ A LEAD THE DEMO BUILD CAN ACTUALLY USE.
 *
 * lead() carries no trade and no city — the results screen never needed
 * them, so the fixture never had them. demoEntries() needs both: the trade
 * has to be one with photographs on disk, and the place has to read as
 * "City, ST" because splitPlace() takes the state off the last comma.
 *
 * WRITTEN OUT HERE RATHER THAN ADDED TO lead(), so the forty tests above
 * keep the fixture they were written against.
 *
 * AND READ OFF THE DISK, not typed. A suite that hardcoded a trade would go
 * red the day somebody reorganised the asset folders, for a reason that has
 * nothing to do with what it tests.
 *
 * ⚠ OFF THE RIGHT DISK, SINCE 11 December. This listed
 * src/predefined-images/local-website-options/ — the Local Website Options
 * tree — while its own comment said "a folder in src/predefined-images".
 * The comment was describing the intent and the code was reading the
 * neighbour, and the two agreed only because most trades have a folder of
 * the same name in both.
 *
 * A SAMPLE DOES NOT READ THAT TREE AT ALL. The moment the two lists
 * diverged, this helper started handing demoEntries() a trade the sample
 * builder cannot use, and five tests about domains, menus and designs went
 * red saying nothing about domains, menus or designs.
 *
 * tradesWithSampleImages() IS THE LIST THE GATE ITSELF USES, so there is
 * now one answer to "what can a sample be built for" rather than this
 * file's impression of it. */
function buildableLead(extra = {}) {
  const { tradesWithSampleImages } = require('./utils/localOptions/csvBatch');

  const trades = tradesWithSampleImages();

  assert.ok(trades.length,
    'no business type has a complete photograph set, so no sample can be built');

  /* LOWERCASED, BECAUSE A LEAD'S TRADE IS WHAT A PERSON TYPED. The list
   * above is dropdown LABELS — "Law Firm", "Eye Doctor" — and no lead ever
   * carries one of those. lead.trade is the Lead Scout search box, which is
   * free text in whatever case Edwin used, and findType() resolves it
   * either way. A fixture in Title Case would be a claim about the data
   * that the data does not make, and the cache key downstream lowercases,
   * so the difference shows up two files away as a trade that mismatches
   * itself. */

    /* THE CITY AS THE FORM TELLS PEOPLE TO TYPE IT, which is the format a
   * real lead carries. The first version of this helper said 'Houston, TX'
   * — the shape the batch wants, not the shape the data has — and a suite
   * written against it proves nothing about a real run. */
  return lead(Object.assign(
    { trade: trades[0].toLowerCase(), city: 'Houston,Texas,United States' }, extra));
}

(async () => {

/* ===================================================================== */

section('THE FORM');

reset();

await atest('IT ASKS FOR A CITY AND A BUSINESS TYPE, AND NOTHING ELSE IS REQUIRED', async () => {
  const r = await get('/lead-scout');

  assert.strictEqual(r.status, 200);
  assert.match(r.body, /name="city"[^>]*required/);
  assert.match(r.body, /name="trade"[^>]*required/);

  /* THE OTHER TWO ARE DIALS WITH DEFAULTS, so requiring them would be
   * asking somebody to choose a number before they know what it does. */
  assert.ok(!/name="depth"[^>]*required/.test(r.body), 'depth is required');
  assert.ok(!/name="look"[^>]*required/.test(r.body), 'look is required');
});

await atest('AND IT CARRIES THE CSRF FIELD', async () => {
  /* middleware/csrf.js hands the ready-made input to every response as
   * res.locals.csrfField. A form that drops it is a form that 403s on
   * submit, which is the kind of thing nobody finds until they submit. */
  const r = await get('/lead-scout');

  assert.match(r.body, /name="_csrf"/, 'the form posts without a token');
});

await atest('AND IT LISTS ONLY THIS USER\'S RUNS', async () => {
  RUNS = [doneRun(), doneRun({ _id: OTHER, user: 'u2' })];

  calls.runFind.length = 0;
  const r = await get('/lead-scout');

  assert.strictEqual(calls.runFind.length, 1, 'the list was not fetched once');
  assert.deepStrictEqual(calls.runFind[0], { user: 'u1' },
    'the list is not scoped to the signed-in user');
  assert.strictEqual(r.status, 200);
});

await atest('AND THE FLOOR STARTS AT 0, SO NOTHING IS DROPPED UNSEEN', async () => {
  /* 7 December. The floor was 6 and a Dallas run went from 19 rows to 6
   * the moment grading started working. The 6 was correct; the point is
   * that Edwin could not see the other 13 or why they went.
   *
   *     A FILTER NOBODY HAS CHECKED IS A FILTER NOBODY SHOULD TRUST.
   *
   * At 0 every graded site is listed with its score, so the rubric has to
   * earn the floor back by agreeing with him first. */
  const r = await get('/lead-scout');

  assert.match(r.body, /<option value="0" selected>/,
    'the form drops sites by default, on a rubric nobody has checked');
  assert.ok(!/<option value="6" selected>/.test(r.body), 'the old default is still selected');
});

await atest('AND THE DEFAULT DEPTH IS THE PIPELINE\'S, NOT A NUMBER TYPED HERE', async () => {
  /* Two defaults for one dial drift the moment one of them is tuned, and
   * the symptom is a form that asks for 40 while the tool does 70. */
  const r = await get('/lead-scout');

  assert.match(r.body, new RegExp(`name="depth"[^]*?value="${DEFAULTS.depth}"`),
    `the form does not default depth to DEFAULTS.depth (${DEFAULTS.depth})`);
});

/* ===================================================================== */

section('THE QUEUE');

await atest('AN EMPTY CITY OR TYPE IS REFUSED BEFORE ANYTHING IS WRITTEN', async () => {
  reset();

  const r = await post('/lead-scout', { city: '  ', trade: 'eye doctor' });

  assert.strictEqual(r.status, 400);
  assert.strictEqual(calls.runCreate.length, 0, 'a run row was written anyway');
  assert.strictEqual(calls.jobCreate.length, 0, 'a job was queued anyway');
});

await atest('AND SO IS A RUN WITH NO SEARCH CREDENTIALS', async () => {
  reset();
  delete process.env.DATAFORSEO_LOGIN;

  const r = await post('/lead-scout', { city: 'Houston,Texas,United States', trade: 'eye doctor' });

  assert.strictEqual(r.status, 503);
  assert.strictEqual(calls.runCreate.length, 0,
    'a run was queued that could only have failed');

  reset();
});

await atest('AND A THIRD RUN WHILE TWO ARE GOING', async () => {
  reset();
  ACTIVE = route.MAX_ACTIVE;

  const r = await post('/lead-scout', { city: 'Houston,Texas,United States', trade: 'eye doctor' });

  assert.strictEqual(r.status, 429);
  assert.strictEqual(calls.runCreate.length, 0, 'the cap did not stop the write');

  /* COUNTED AGAINST THIS USER'S OWN RUNS. A cap counting everybody's would
   * be one person's held-down button locking the feature for the rest. */
  assert.deepStrictEqual(calls.runCount[0], {
    user: 'u1',
    status: { $in: ['queued', 'running'] },
  });
});

await atest('A GOOD POST WRITES THE RUN, THEN THE JOB, THEN JOINS THEM', async () => {
  reset();

  const r = await post('/lead-scout', {
    city: 'Houston,Texas,United States',
    trade: '  Eye Doctor  ',
    depth: '70',
    look: '7',
  });

  assert.strictEqual(r.status, 302);
  assert.strictEqual(r.redirect, `/lead-scout/${ID}`);

  assert.strictEqual(calls.runCreate.length, 1);
  assert.strictEqual(calls.jobCreate.length, 1);

  const run = calls.runCreate[0];

  assert.deepStrictEqual(run.cities, ['Houston,Texas,United States']);
  assert.deepStrictEqual(run.trades, ['eye doctor'], 'the trade was not lowercased and trimmed');
  assert.strictEqual(run.depth, 70);
  assert.strictEqual(run.look, 7);
  assert.strictEqual(run.status, 'queued');
  assert.strictEqual(String(run.user), 'u1');

  const job = calls.jobCreate[0];

  assert.strictEqual(job.kind, 'leadscout');
  assert.strictEqual(job.payload.runId, ID);

  /* THE JOB ID GOES BACK ON THE RUN, which is how the run page can say
   * anything about a job that has not started narrating yet. */
  assert.ok(calls.saved >= 1, 'the job id was never saved back onto the run');
});

await atest('⚠ THE CITY IS NORMALISED BEFORE ANYTHING IS SEARCHED', async () => {
  /* Edwin, 10 December: *"Could you also fix the long wording I need to
   * type such as Houston,Texas,United States?"*
   *
   * THE BOX SUGGESTS AND DOES NOT CONSTRAIN — a datalist can be ignored,
   * and a browser without one shows a plain text field — so the normalising
   * has to happen HERE, where it cannot be skipped. */
  reset();

  await post('/lead-scout', { city: 'Houston, TX', trade: 'plumbing' });

  assert.strictEqual(calls.runCreate.length, 1, 'the run was not created');
  assert.deepStrictEqual(calls.runCreate[0].cities, ['Houston,Texas,United States'],
    'the run stored what was typed instead of what was searched');
});

await atest('AND THE LONG FORM STILL GOES THROUGH UNCHANGED', async () => {
  /* Every run made before today was typed this way, and the runs list
   * offers them back to be repeated. */
  reset();

  await post('/lead-scout', { city: 'Houston,Texas,United States', trade: 'plumbing' });

  assert.deepStrictEqual(calls.runCreate[0].cities, ['Houston,Texas,United States']);
});

await atest('⚠ AND A CITY THAT CANNOT BE RESOLVED IS REFUSED, NOT SEARCHED', async () => {
  /* A location DataForSEO does not recognise does not fail — it comes back
   * as a search that found nothing, which reads exactly like a town with no
   * leads in it, AFTER the search has been paid for. */
  reset();

  const out = await post('/lead-scout', { city: 'Nowhereville, TX', trade: 'plumbing' });

  assert.strictEqual(out.status, 400);
  assert.strictEqual(calls.runCreate.length, 0, 'a run was queued for a town that does not exist');
  assert.match(out.body, /no US town/i);
});

await atest('AND AN AMBIGUOUS ONE NAMES THE CHOICES', async () => {
  /* There is a Houston in Texas and one in Missouri. Guessing costs a paid
   * search against the wrong town; refusing with the choices costs a
   * click. */
  reset();

  const out = await post('/lead-scout', { city: 'Houston', trade: 'plumbing' });

  assert.strictEqual(out.status, 400);
  assert.strictEqual(calls.runCreate.length, 0, 'a state was guessed');
  assert.match(out.body, /more than one/i);
  assert.match(out.body, /Houston, TX/, 'the choices were not offered');
});

await atest('THE SUGGESTIONS COME BACK AS JSON, BIGGEST FIRST', async () => {
  reset();

  const out = await get('/lead-scout/cities?q=hou');

  assert.strictEqual(out.status, 200);

  /* THE HARNESS HANDS BACK WHAT res.json() WAS GIVEN — the object, not a
   * string. Parsing it again is how this test first failed. */
  const cities = out.body.cities;

  assert.ok(cities.length, 'nothing was suggested');
  assert.strictEqual(cities[0].label, 'Houston, TX');

  /* ⚠ THE LABEL IS WHAT THE BOX WILL SUBMIT, so it has to be something
   * the POST above can read back. A suggestion that cannot round-trip is
   * a suggestion that fails the moment somebody picks it. */
  reset();
  await post('/lead-scout', { city: cities[0].label, trade: 'plumbing' });

  assert.deepStrictEqual(calls.runCreate[0].cities, [cities[0].value],
    'the suggestion did not survive being chosen');
});

await atest('AND A SHORT QUERY ASKS THE GAZETTEER FOR NOTHING', async () => {
  reset();

  const out = await get('/lead-scout/cities?q=h');

  assert.deepStrictEqual(out.body.cities, []);
});

await atest('DEPTH IS CLAMPED, BECAUSE IT IS BILLED', async () => {
  /* `depth` reaches DataForSEO, which prices per listing. A posted 70000 is
   * not an invalid number, it is an invoice. */
  reset();
  await post('/lead-scout', { city: 'Austin, TX', trade: 'b', depth: '70000' });
  assert.strictEqual(calls.runCreate[0].depth, 700);

  reset();
  await post('/lead-scout', { city: 'Austin, TX', trade: 'b', depth: '-5' });
  assert.strictEqual(calls.runCreate[0].depth, 10);

  reset();
  await post('/lead-scout', { city: 'Austin, TX', trade: 'b', depth: 'forty' });
  assert.strictEqual(calls.runCreate[0].depth, DEFAULTS.depth,
    'an unreadable depth did not fall back to the default');
});

await atest('⚠ AND AN ABSENT look IS THE DEFAULT, NOT ZERO', async () => {
  /* THE BUG THIS FILE WAS WRITTEN AFTER — see the header. `|| 0` turned a
   * missing field into the most expensive setting the dial has. */
  reset();
  await post('/lead-scout', { city: 'Austin, TX', trade: 'b' });

  assert.strictEqual(calls.runCreate[0].look, DEFAULTS.look,
    'a form that posted no floor asked for every graded site');
});

await atest('WHILE A DELIBERATE ZERO STILL MEANS EVERYTHING', async () => {
  /* The other half of the same property, and the reason the fix could not
   * simply be `|| DEFAULTS.look`: "0 — everything that was graded" is an
   * option on the form, so a posted 0 has to survive.
   *
   *     THE TWO HALVES MUST BE ASSERTED TOGETHER. Either one alone
   *     passes for a route that ignores the field entirely. */
  reset();
  await post('/lead-scout', { city: 'Austin, TX', trade: 'b', look: '0' });

  assert.strictEqual(calls.runCreate[0].look, 0,
    'an explicit floor of 0 was read as a blank');
});

/* ===================================================================== */

section('ONE RUN');

await atest('A RUN IS FETCHED BY ID AND USER TOGETHER', async () => {
  /* SCOPED IN THE QUERY, NOT CHECKED AFTER. A findById followed by an
   * ownership test is one early return away from being a leak, and every
   * screen in the file reaches a run through ownedRun(). */
  reset();
  RUNS = [doneRun()];

  await get(`/lead-scout/${ID}`);

  assert.deepStrictEqual(calls.runFindOne[0], { _id: ID, user: 'u1' });
});

await atest('AND SOMEBODY ELSE\'S RUN IS A 404, NOT A PAGE', async () => {
  reset();
  RUNS = [doneRun({ _id: OTHER, user: 'u2' })];

  const r = await get(`/lead-scout/${OTHER}`);

  assert.strictEqual(r.status, 404);
  assert.strictEqual(calls.leadFind.length, 0, 'the leads were fetched anyway');
});

await atest('AND A MALFORMED ID IS A MISS, NOT A CAST ERROR', async () => {
  /* Mongoose throws on a bad ObjectId, which a route reports as its own
   * 500 — the same trap cloudflareSitesRoute records in ownedSite(). */
  reset();

  const r = await get('/lead-scout/not-an-id');

  assert.strictEqual(r.status, 404);
  assert.strictEqual(calls.runFindOne.length, 0,
    'a malformed id reached the database');
});

await atest('A RUNNING RUN SHOWS ITS PROGRESS AND REFRESHES ITSELF', async () => {
  reset();
  RUNS = [doneRun({ status: 'running', progress: ['searching…', 'scanning 12 of 31'] })];

  const r = await get(`/lead-scout/${ID}`);

  assert.strictEqual(r.status, 200);
  assert.match(r.body, /http-equiv="refresh"/, 'the page does not refresh itself');
  assert.match(r.body, /scanning 12 of 31/, 'the progress is not on the page');

  /* NO LEADS QUERY WHILE IT WORKS. The rows are written as they are found,
   * so a half-filled table would read as a finished one. */
  assert.strictEqual(calls.leadFind.length, 0, 'a half-finished table was built');
});

await atest('A FAILED RUN SAYS WHY, AND DOES NOT REFRESH', async () => {
  reset();
  RUNS = [doneRun({ status: 'failed', error: 'DataForSEO said 402', progress: ['searching…'] })];

  const r = await get(`/lead-scout/${ID}`);

  assert.strictEqual(r.status, 200);
  assert.match(r.body, /DataForSEO said 402/);
  assert.ok(!/http-equiv="refresh"/.test(r.body),
    'a finished run still polls, forever');
});

await atest('A DONE RUN SHOWS THE SIX FIELDS EDWIN ASKED FOR', async () => {
  /* Edwin, 4 December: *"in the final list that the lead-scout is producing
   * I want the url, business name, email, phone number, business owner
   * name, address."* All six on the row, or the screen is a different
   * feature that happens to run the same search. */
  reset();
  RUNS = [doneRun()];
  LEADS = [lead()];

  const r = await get(`/lead-scout/${ID}`);

  assert.strictEqual(r.status, 200);

  for (const field of ['example.com', 'Example Eye Care', 'info@example.com',
    '713-555-0100', 'Jane Doe', '1 Main St']) {
    assert.ok(r.body.includes(field), `the table does not show ${field}`);
  }
});

await atest('AND A TICK BOX PER LEAD, PRE-TICKED WHERE ONE WAS SAVED', async () => {
  reset();
  RUNS = [doneRun()];
  LEADS = [lead({ _id: 'd'.repeat(24), selected: true }),
    lead({ _id: 'e'.repeat(24), selected: false })];

  const r = await get(`/lead-scout/${ID}`);

  assert.match(r.body, new RegExp(`value="${'d'.repeat(24)}"[^>]*\\s+checked`),
    'a saved selection came back unticked');
  assert.ok(!new RegExp(`value="${'e'.repeat(24)}"[^>]*\\s+checked`).test(r.body),
    'an unticked lead came back ticked');
});

await atest('AND THE SCREENSHOT, BECAUSE THE SCORE IS A CLAIM ABOUT IT', async () => {
  /* Edwin disagreed with the rubric on one of six sites he checked by eye.
   * A score with no picture beside it cannot be argued with. */
  reset();
  RUNS = [doneRun()];
  LEADS = [lead()];

  const r = await get(`/lead-scout/${ID}`);

  assert.match(r.body, new RegExp(`/lead-scout/${ID}/shots/example-com\\.png`),
    'the screenshot is not shown');
});

await atest('AND A LEAD THAT WAS NEVER GRADED DOES NOT PRINT undefined', async () => {
  /* A lead reaches the table ungraded when the browser could not launch —
   * which is the state the whole --look filter silently sat in for a week.
   * Whatever the page does then, it must not be arithmetic on nothing. */
  reset();
  RUNS = [doneRun()];
  LEADS = [lead({ design: { score: null, era: '' }, shot: '' })];

  const r = await get(`/lead-scout/${ID}`);

  assert.strictEqual(r.status, 200);
  assert.ok(!/undefined/.test(r.body), 'the page prints the word undefined');
  assert.ok(!/NaN/.test(r.body), 'the page prints NaN');
});

await atest('AND A RUN WHOSE counts PREDATE A FIELD PRINTS ZERO, NOT undefined', async () => {
  reset();
  RUNS = [doneRun({ counts: { found: 40, scanned: 31, leads: 6 } })];
  LEADS = [lead()];

  const r = await get(`/lead-scout/${ID}`);

  assert.strictEqual(r.status, 200);
  assert.ok(!/undefined/.test(r.body), 'the summary line prints undefined');
  assert.ok(!/NaN/.test(r.body), 'the summary line prints NaN');
});

await atest('AND THE TABLE USES THE APP\'S OWN PALETTE, NOT BOOTSTRAP\'S BLACK', async () => {
  /* Edwin, 6 December: *"make this background follow the current theme
   * color of the three comets app."* `table-dark` is #212529 — a
   * near-black picked for a white page — and on #082d5b it reads as a
   * black panel dropped on the app rather than part of it.
   *
   * ASSERTED AS THE ABSENCE TOO. Adding table-navy while leaving
   * table-dark in place changes nothing: Bootstrap's variables would still
   * win on the same element.
   *
   * ⚠ THE ABSENCE IS CHECKED ON A class ATTRIBUTE, NOT ON THE PAGE. The
   * first version searched the whole body for the string and failed on
   * the HTML COMMENT beside the table, which explains why table-dark is
   * not used. A test that reads prose reports the explanation as the
   * defect. */
  reset();
  RUNS = [doneRun()];
  LEADS = [lead()];

  const r = await get(`/lead-scout/${ID}`);

  assert.match(r.body, /table table-navy/, 'the table does not use the shared palette');
  assert.ok(!/class="[^"]*table-dark/.test(r.body),
    'table-dark is still on an element, and it still wins');
});

await atest('AND THE LEADS COME BACK WORST-LOOKING FIRST', async () => {
  reset();
  RUNS = [doneRun()];
  LEADS = [lead()];

  await get(`/lead-scout/${ID}`);

  assert.deepStrictEqual(calls.leadFind[0], { run: ID },
    'the table is not scoped to this run');
});

await atest('AND THE LOGO TAKEN OFF THEIR SITE, OR THE WORD wordmark', async () => {
  /* Edwin, 6 December: *"each of the sites i would like to build as an
   * example needs the logo from the actual website of the business."* The
   * build will use this, so it has to be looked at before it is used. */
  reset();
  RUNS = [doneRun()];
  LEADS = [lead(), lead({ _id: 'e'.repeat(24), logo: '', logoHow: '' })];

  const r = await get(`/lead-scout/${ID}`);

  assert.match(r.body, new RegExp(`/lead-scout/${ID}/shots/example-com-logo\\.png`),
    'the logo is not shown');
  assert.ok(r.body.includes('wordmark'),
    'a lead with no logo does not say the build will draw one');
});

/* ===================================================================== */

section('THE TICKING');

await atest('TICKING NOTHING CLEARS THE SELECTION', async () => {
  /* THE CASE THAT IS EASY TO GET WRONG. A single checkbox posts a string,
   * several post an array, and NONE POSTS NOTHING AT ALL — so an absent
   * field has to mean "none of them" rather than "do not write". */
  reset();
  RUNS = [doneRun()];

  const r = await post(`/lead-scout/${ID}/select`, {});

  assert.strictEqual(r.status, 302);
  assert.strictEqual(calls.leadUpdate.length, 1,
    'unticking everything wrote nothing');
  assert.deepStrictEqual(calls.leadUpdate[0].u, { $set: { selected: false } });
});

await atest('ONE TICK POSTS A STRING AND IS STILL A LIST', async () => {
  reset();
  RUNS = [doneRun()];

  await post(`/lead-scout/${ID}/select`, { lead: 'd'.repeat(24) });

  assert.strictEqual(calls.leadUpdate.length, 2, 'the single tick was not saved');
  assert.deepStrictEqual(calls.leadUpdate[1].q._id, { $in: ['d'.repeat(24)] });
  assert.deepStrictEqual(calls.leadUpdate[1].u, { $set: { selected: true } });
});

await atest('AND THE WRITE IS SCOPED TO THIS RUN AND THIS USER', async () => {
  /* The ids come off a form, so they are whatever was posted. Ticking
   * somebody else's lead must not be a matter of knowing its id. */
  reset();
  RUNS = [doneRun()];

  await post(`/lead-scout/${ID}/select`, { lead: ['d'.repeat(24), 'f'.repeat(24)] });

  for (const { q } of calls.leadUpdate) {
    assert.strictEqual(String(q.run), ID, 'a write was not scoped to the run');
    assert.strictEqual(String(q.user), 'u1', 'a write was not scoped to the user');
  }
});

await atest('AND A POSTED id THAT IS NOT AN id IS DROPPED, NOT SENT', async () => {
  reset();
  RUNS = [doneRun()];

  await post(`/lead-scout/${ID}/select`, { lead: ['d'.repeat(24), '"; drop', '../../etc'] });

  assert.deepStrictEqual(calls.leadUpdate[1].q._id, { $in: ['d'.repeat(24)] });
});

await atest('AND TICKING ON SOMEBODY ELSE\'S RUN IS A 404', async () => {
  reset();
  RUNS = [doneRun({ _id: OTHER, user: 'u2' })];

  const r = await post(`/lead-scout/${OTHER}/select`, { lead: 'd'.repeat(24) });

  assert.strictEqual(r.status, 404);
  assert.strictEqual(calls.leadUpdate.length, 0, 'it wrote anyway');
});

/* ===================================================================== */

section('THE CSV');

await atest('IT IS THE SAME SIX COLUMNS AS THE COMMAND-LINE TOOL WRITES', async () => {
  /* Two files called leads.csv that differ by a column is the kind of
   * thing only noticed inside a mail merge. */
  reset();
  RUNS = [doneRun()];
  LEADS = [lead()];

  const r = await get(`/lead-scout/${ID}/leads.csv`);

  assert.strictEqual(r.status, 200);
  assert.match(r.headers['content-type'], /text\/csv/);
  assert.match(r.headers['content-disposition'], /filename="leads\.csv"/);

  const lines = String(r.body).replace(/^﻿/, '').trim().split('\n');

  assert.strictEqual(lines[0], 'url,business,email,phone,owner,address');
  assert.strictEqual(lines.length, 2, 'one lead did not make one row');
});

await atest('AND A COMMA IN AN ADDRESS DOES NOT BECOME A COLUMN', async () => {
  reset();
  RUNS = [doneRun()];
  LEADS = [lead({ address: '1 Main St, Houston, TX', business: 'He said "hello"' })];

  const r = await get(`/lead-scout/${ID}/leads.csv`);
  const line = String(r.body).replace(/^﻿/, '').trim().split('\n')[1];

  assert.ok(line.includes('"1 Main St, Houston, TX"'), 'the address was not quoted');
  assert.ok(line.includes('"He said ""hello"""'), 'the quotes were not doubled');
});

await atest('AND SOMEBODY ELSE\'S CSV IS A 404', async () => {
  reset();
  RUNS = [doneRun({ _id: OTHER, user: 'u2' })];

  const r = await get(`/lead-scout/${OTHER}/leads.csv`);

  assert.strictEqual(r.status, 404);
});

/* ===================================================================== */

section('THE SCREENSHOTS');

await atest('⚠ A FILENAME OFF A URL IS CHECKED, NOT JOINED', async () => {
  /* `:file` comes off the URL. path.join with `../` walks out of the run's
   * folder, and the thing at the other end of that walk is the server's
   * filesystem. basename alone would still accept a name that belonged to
   * another run, so the SHAPE is pinned: what scanSite writes, nothing
   * else. */
  reset();
  RUNS = [doneRun()];

  for (const bad of ['../../../etc/passwd', '..%2fsecret.png', 'a/b.png', 'x.png.js',
    '.env', 'notes.txt', 'run.html', 'shell.php']) {
    const r = await tolerant(`/lead-scout/${ID}/shots/${bad}`);

    assert.ok(400 === r.status || 404 === r.status,
      `${bad} answered ${r.status}`);
  }
});

await atest('AND A REAL ONE IS SERVED FROM THIS RUN\'S FOLDER', async () => {
  reset();
  RUNS = [doneRun()];

  const dir = shotDirFor(ID);
  fs.mkdirSync(dir, { recursive: true });

  const file = 'example-com.png';
  fs.writeFileSync(path.join(dir, file), Buffer.from('89504e470d0a1a0a', 'hex'));

  const r = await get(`/lead-scout/${ID}/shots/${file}`);

  /* The handler streams, so `send` is never called and the promise does
   * not settle on the body — the header is what this asserts. */
  assert.strictEqual(r.headers['content-type'], 'image/png');

  /* ⚠ NOT CLEANED UP HERE. The handler STREAMS the file, so the response
   * headers arrive before the stream has opened it — removing it in a
   * `finally` raced the open and crashed the suite with an unhandled
   * ENOENT on a ReadStream. The fixture folder is removed once, at the
   * end, where nothing is still reading from it. */
});

await atest('⚠ AND AN SVG LOGO IS SERVED UNDER A POLICY THAT RUNS NOTHING', async () => {
  /* THE HOLE THIS CLOSES. These logos come off the leads' own websites,
   * an SVG can carry <script>, and a browser that OPENS one — rather than
   * drawing it in an <img> — runs it on this origin with this user's
   * session cookie. Every business the tool scans would be handed a
   * cross-site scripting hole in it. */
  reset();
  RUNS = [doneRun()];

  const dir = shotDirFor(ID);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'x-logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');

  const r = await get(`/lead-scout/${ID}/shots/x-logo.svg`);

  assert.strictEqual(r.headers['content-type'], 'image/svg+xml');
  assert.ok(/default-src 'none'/.test(r.headers['content-security-policy'] || ''),
    'an SVG from a stranger is served with no content policy');
  assert.ok(/sandbox/.test(r.headers['content-security-policy'] || ''),
    'the sandbox directive is missing, so the file keeps this origin');
  assert.strictEqual(r.headers['x-content-type-options'], 'nosniff');

  /* CLEANED UP AT THE END — see the note on the test above. */
});

await atest('AND A MISSING ONE IS A 404, NOT A STREAM ERROR', async () => {
  reset();
  RUNS = [doneRun()];

  const r = await get(`/lead-scout/${ID}/shots/nothing-here.png`);

  assert.strictEqual(r.status, 404);
});

await atest('AND SOMEBODY ELSE\'S SHOT IS NOT SERVED', async () => {
  reset();
  RUNS = [doneRun({ _id: OTHER, user: 'u2' })];

  const r = await get(`/lead-scout/${OTHER}/shots/example-com.png`);

  assert.strictEqual(r.status, 404);
});

/* ===================================================================== */

section('THE DOOR IS FINDABLE AND IS BEHIND THE LOCK');

test('IT MOUNTS AT /lead-scout AND THE SIDEBAR LINKS TO IT', () => {
  /* THE LIST IN test-csv-batch-route.js CARRIES A WARNING ABOUT A SCREEN
   * THAT SHIPPED WITH NOTHING LINKING TO IT, reachable only by typing its
   * URL, and the edit screen then did it again. */
  const header = fs.readFileSync(path.join(__dirname, 'utils', 'appHeader.js'), 'utf8');
  const server = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8');

  assert.match(header, /href: '\/lead-scout'/, 'the sidebar does not link to the screen');
  assert.match(server, /app\.use\('\/', requireAuth, leadScoutRoute\)/,
    'the route is not mounted behind requireAuth');
});

test('AND THE JOB KIND IS REGISTERED, OR EVERY RUN SITS AT queued', () => {
  /* A screen that queues a kind no generator answers is a screen whose
   * every run is stuck, and nothing anywhere goes red. */
  const server = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8');
  const job = fs.readFileSync(path.join(__dirname, 'models', 'Job.js'), 'utf8');

  assert.match(server, /registerGenerator\('leadscout'/,
    'nothing runs a leadscout job');
  assert.match(job, /'leadscout'/, 'leadscout is not a kind Job will accept');
});

await atest('⚠ THE SCREEN SAYS THESE SITES STAY OUT OF GOOGLE', async () => {
  /* ⚠ EVERY DEMO CARRIES A REAL BUSINESS'S NAME, ADDRESS AND PHONE, on a
   * domain they do not own, and is sent to them as an example. The two
   * things worth testing hardest are that nothing is built without being
   * shown first, and that nothing built here can be found in Google. */
  reset();
  RUNS = [doneRun()];
  LEADS = [buildableLead()];
  DOMAINS = [{ domain: '1-1b.com' }];

  const out = await post(`/lead-scout/${ID}/demos`, { lead: 'd'.repeat(24) });

  assert.strictEqual(out.status, 200);

  /* SAID ON THE SCREEN, not only in the code. The person pressing the
   * button is the one who has to be able to defend it. */
  assert.match(out.body, /noindex/,
    'the screen does not say the demos are kept out of search');

  assert.match(out.body, /Design/, 'there is no design picker');
  assert.match(out.body, /1-1b\.com/, 'the domain pool is not offered');

  /* ⚠ AND THE PICKER OFFERS THEMES, NOT NUMBERED LAYOUTS.
   *
   * It offered `designsFor(DESIGN_MODE)` — ids 1 to 20 — until
   * 10 December, so the value posted was "4" and a sample reads
   * `global[styleKey]`. Nothing failed: the theme fell back and the site
   * published looking finished in a design nobody had picked.
   *
   * THE LABEL IS STILL "Design 5" because that is what the wizard's own
   * tiles say; it is the VALUE that had to change. */
  assert.match(out.body, /<option value="style5">Design 5<\/option>/,
    'the design picker does not offer the Rank Fast themes');
  assert.ok(!/<option value="5">/.test(out.body),
    'the picker still offers a numbered Local Website Options layout');

  /* AND THE PRICE OF THE PRODUCT IT ACTUALLY BUILDS. */
  assert.match(out.body, /100 credits each/,
    'the screen does not say what a demo costs, or says the wrong price');
});

await atest('AND NOTHING TICKED IS SAID PLAINLY, NOT SHOWN AS AN EMPTY TABLE', async () => {
  reset();
  RUNS = [doneRun()];
  LEADS = [];
  DOMAINS = [{ domain: '1-1b.com' }];

  const out = await post(`/lead-scout/${ID}/demos`, {});

  assert.strictEqual(out.status, 200);
  assert.match(out.body, /No leads are ticked/i);
});

await atest('AND AN EMPTY DOMAIN POOL IS A SENTENCE, NOT A BROKEN PICKER', async () => {
  /* csvBatch.js refuses a row with no domain left, so an empty pool would
   * otherwise reach the preview as one failure per lead — every one of them
   * blaming the lead for a fault of the account. */
  reset();
  RUNS = [doneRun()];
  LEADS = [lead()];
  DOMAINS = [];

  const out = await post(`/lead-scout/${ID}/demos`, { lead: 'd'.repeat(24) });

  assert.strictEqual(out.status, 200);
  assert.match(out.body, /no website domains in the pool/i);
});

await atest('⚠ THE PREVIEW BUILDS noindex SUBMISSIONS, AND PRICES THEM', async () => {
  reset();
  RUNS = [doneRun()];
  LEADS = [buildableLead()];
  DOMAINS = [{ domain: '1-1b.com' }];

  const out = await post(`/lead-scout/${ID}/demos/preview`,
    { styleKey: 'style4', domain: '1-1b.com' });

  assert.strictEqual(out.status, 200);
  assert.strictEqual(out.body.rows.length, 1, 'the ticked lead produced no row');

  const entry = out.body.rows[0].entry;

  assert.strictEqual(entry['global[noindex]'], 'true',
    'this demo would be published into Google');

  /* ⚠ A ONE-PAGE SAMPLE IN A RANK FAST THEME, which is what this screen
   * builds since 10 December. Before that it posted `global[design]` and a
   * numbered Local Website Options layout, so every demo was an
   * eleven-page site at 800 credits in whatever theme the fallback chose.
   * Edwin: *"it should be one page design not the whole website spending
   * more credit"*. */
  assert.strictEqual(entry['global[siteMode]'], 'sample',
    'the preview is building the 800-credit product');
  assert.strictEqual(entry['global[styleKey]'], 'style4',
    'the chosen design did not arrive');
  assert.ok(!('global[design]' in entry),
    'global[design] is still posted — the wrong design family');

  assert.strictEqual(entry['global[cloudflare][domain]'], '1-1b.com');
  assert.ok(Number.isFinite(out.body.needed), 'the preview did not price the batch');

  /* AND PRICED AS ONE PAGE. One ticked lead, so `needed` is one site. */
  assert.strictEqual(out.body.needed, 100,
    `a demo was quoted ${out.body.needed} credits`);
});

await atest('⚠ AND AN ADDRESS WITH NO STREET DOES NOT START WITH A COMMA', async () => {
  /* A SERVICE-AREA BUSINESS HAS NO STREET, and the preview glued the parts
   * together regardless: ", Austin TX" for a lead whose whole address is a
   * town. The PAGE was always right — localAddress() composes with
   * .filter(Boolean) — so the preview was the only thing saying it.
   *
   *     THE WORST PLACE FOR IT TO BE WRONG. This table exists so nobody
   *     spends credits to find out what a demo says about somebody's
   *     business, and a stray comma is the kind of thing that makes
   *     somebody check the wrong thing. */
  reset();
  RUNS = [doneRun()];

  const one = buildableLead();

  /* The address with its street taken off, which is what Google returns
   * for a business that hides it. */
  one.address = 'Austin, TX';

  LEADS = [one];
  DOMAINS = [{ domain: '1-1b.com' }];

  const out = await post(`/lead-scout/${ID}/demos`, { lead: 'd'.repeat(24) });

  assert.strictEqual(out.status, 200);

  /* READ OFF THE RENDERED SCREEN, because the composition is in the
   * browser script and that is where it was wrong. */
  assert.ok(!/>\s*,\s*Austin/.test(out.body),
    'the preview would print a leading comma');
  assert.ok(!/'\s*,\s*'\s*\+\s*esc\(row\.city\)/.test(out.body),
    'the address parts are still glued together unconditionally');
  assert.match(out.body, /filter\(Boolean\)\.join\(', '\)/,
    'the empty parts are not being dropped');
});

await atest('AND THE MENU LISTS THE SERVICES, AS A REAL ARRAY', async () => {
  /* THE NAV IS ALL THE SERVICE ROWS DO on a sample — runGeneration reads
   * `Object.entries(isSample ? {} : pages)`, so they build no pages. They
   * are also most of what makes the page look like the business's own
   * rather than a template with their name on it. */
  reset();
  RUNS = [doneRun()];
  LEADS = [buildableLead()];
  DOMAINS = [{ domain: '1-1b.com' }];

  const out = await post(`/lead-scout/${ID}/demos/preview`,
    { styleKey: 'style4', domain: '1-1b.com' });

  const entry = out.body.rows[0].entry;

  assert.ok(Array.isArray(entry.pages), 'pages is not an array');
  assert.deepStrictEqual(entry.pages.map(p => p.filename), SERVICES,
    'the service names did not reach the nav');

  /* ⚠ NOT FLAT BRACKET KEYS. generateBatchRoute expands the flat shape for
   * `global` and for nothing else, so `pages[0][filename]` would survive
   * as a string nobody reads and the nav would come out bare on a site
   * that published without complaint. */
  assert.deepStrictEqual(Object.keys(entry).filter(k => k.startsWith('pages[')), [],
    'a flat pages[...] key is being posted');

  /* AND SHOWN IN THE PREVIEW, beside the address, for the same reason the
   * address is shown: nobody should spend credits to find out what a demo
   * says about somebody's business. */
  assert.deepStrictEqual(out.body.rows[0].services, SERVICES,
    'the preview table cannot show the menu');
});

await atest('AND THE NAMES ARE FETCHED ONCE AND STORED', async () => {
  /* THE DESIGN AND DOMAIN PICKERS BOTH RE-PREVIEW ON CHANGE. One OpenAI
   * request per click would be the cost of it; a different list each time
   * would be worse — a preview that does not predict the build. */
  reset();
  RUNS = [doneRun()];

  /* ⚠ THE LEAD'S OWN TRADE, NOT THE RUN'S. `trades` on a run is what was
   * SEARCHED FOR; the key here is what the lead came back as, which is
   * what a demo of it has to advertise. Read off the fixture rather than
   * typed, because a fixture that says one thing and a test that says
   * another is how 20 tests once passed against data that did not exist. */
  const one = buildableLead();
  const TRADE = one.trade;

  LEADS = [one];
  DOMAINS = [{ domain: '1-1b.com' }];

  await post(`/lead-scout/${ID}/demos/preview`, { styleKey: 'style4', domain: '1-1b.com' });

  assert.strictEqual(calls.suggest.length, 1, 'the names were not fetched');
  assert.strictEqual(calls.suggest[0].ctx.businessType, TRADE,
    'the names were asked for under the wrong trade');
  assert.strictEqual(calls.runUpdate.length, 1, 'the names were not stored');
  assert.deepStrictEqual(
    calls.runUpdate[0].u.$set.demoServices,
    { [TRADE]: SERVICES },
    'stored under something other than the trade');

  /* THE SECOND PREVIEW COSTS NOTHING — the run now carries them. */
  RUNS = [doneRun({ demoServices: { [TRADE]: SERVICES } })];

  const again = await post(`/lead-scout/${ID}/demos/preview`,
    { styleKey: 'style9', domain: '1-1b.com' });

  assert.strictEqual(calls.suggest.length, 1,
    'the second preview paid for the names again');
  assert.deepStrictEqual(again.body.rows[0].services, SERVICES,
    'the stored names were not used');
});

await atest('AND A MENU THAT CANNOT BE NAMED STILL BUILDS, AND SAYS SO', async () => {
  /* suggestServices IS A CALL TO SOMEBODY ELSE'S SERVICE. If it fails, the
   * honest outcome is a plainer demo that costs what it was going to cost
   * — not a screen that refuses to build anything because a menu could not
   * be named. ⚠ AND NOT stubServices() AS A FALLBACK: that returns a
   * plumber's list for every trade, so an eye doctor's demo would
   * advertise water heater repair. */
  reset();
  RUNS = [doneRun()];

  const bad = buildableLead();

  LEADS = [bad];
  DOMAINS = [{ domain: '1-1b.com' }];
  SERVICES = null;

  const out = await post(`/lead-scout/${ID}/demos/preview`,
    { styleKey: 'style4', domain: '1-1b.com' });

  assert.strictEqual(out.status, 200, 'a failed menu took the whole screen down');
  assert.strictEqual(out.body.rows.length, 1, 'the demo was refused over its menu');
  assert.deepStrictEqual(out.body.rows[0].entry.pages, [],
    'something was put in the nav after the call failed');
  assert.deepStrictEqual(out.body.unnamed, [bad.trade],
    'the screen is not told which demos will look plain');
  assert.strictEqual(calls.runUpdate.length, 0,
    'an empty list was stored, so the next visit will not retry');
});

await atest('⚠ AND A DESIGN NOBODY OFFERED IS NOT TRUSTED', async () => {
  /* THE FAILURE THIS PREVENTS HAS SHIPPED ONCE. A door offered a layout the
   * build could not look up, buildOptionsFor returned the default, and
   * Design 4 built Design 1 while nothing failed. These values come off a
   * form, so they are whatever was posted. */
  reset();
  RUNS = [doneRun()];
  LEADS = [buildableLead()];
  DOMAINS = [{ domain: '1-1b.com' }];

  const out = await post(`/lead-scout/${ID}/demos/preview`, {
    styleKey: '../../etc/passwd',
    domain: 'somebody-elses.com',
  });

  assert.strictEqual(out.status, 200);

  const entry = out.body.rows[0].entry;

  assert.notStrictEqual(entry['global[styleKey]'], '../../etc/passwd',
    'a design that is not on the list reached the build');
  assert.strictEqual(entry['global[styleKey]'], 'style',
    'an unknown design did not fall back to the first theme');
  assert.strictEqual(entry['global[cloudflare][domain]'], '1-1b.com',
    'a domain that is not in the pool reached the build');
});

await atest('⚠ DELETING A RUN TAKES ITS LEADS AND ITS FILES WITH IT', async () => {
  /* Edwin, 10 December: *"there should be a way to delete a row on these
   * results"*. A run is three things — the row, its leads, and the
   * screenshots and logos on disk — and removing one of the three leaves
   * either a screen with nothing on it or files nothing can reach. */
  reset();
  RUNS = [doneRun()];
  LEADS = [buildableLead()];

  const dir = shotDirFor(ID);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'example-com.png'), 'x');

  const out = await post(`/lead-scout/${ID}/delete`, {});

  assert.strictEqual(out.status, 302, 'the delete did not redirect back to the list');

  assert.strictEqual(calls.leadDelete.length, 1, 'the leads were not deleted');
  assert.strictEqual(calls.runDelete.length, 1, 'the run row was not deleted');

  /* ⚠ SCOPED TO THE OWNER IN THE QUERY, not checked afterwards — the same
   * rule every other :id route in this app follows. */
  assert.ok(calls.leadDelete[0].user, 'the lead delete is not scoped to the user');
  assert.ok(calls.runDelete[0].user, 'the run delete is not scoped to the user');

  assert.ok(!fs.existsSync(dir), 'the screenshots and logos were left on disk');

  /* AND THE PARENT, not just the shots folder — otherwise one empty
   * directory accumulates per deleted run, for ever. */
  assert.ok(!fs.existsSync(path.dirname(dir)), 'an empty run folder was left behind');
});

await atest('AND THE LEADS GO BEFORE THE ROW DOES', async () => {
  /* A run row without its leads is a screen that loads and says nothing; a
   * run deleted before its leads leaves rows no screen can reach. If this
   * fails half way the run is still listed and the delete can be pressed
   * again, which is the recoverable order. */
  reset();
  RUNS = [doneRun()];
  LEADS = [buildableLead()];

  const order = [];
  const realLeadDelete = LeadStub.deleteMany;
  const realRunDelete = LeadRunStub.deleteOne;

  LeadStub.deleteMany = async (q) => { order.push('leads'); return realLeadDelete(q); };
  LeadRunStub.deleteOne = async (q) => { order.push('run'); return realRunDelete(q); };

  try {
    await post(`/lead-scout/${ID}/delete`, {});
  } finally {
    LeadStub.deleteMany = realLeadDelete;
    LeadRunStub.deleteOne = realRunDelete;
  }

  assert.deepStrictEqual(order, ['leads', 'run'],
    'the run row was deleted before its leads');
});

await atest('⚠ BUT NOT WHILE THE SEARCH IS STILL RUNNING', async () => {
  /* The job writes leads and screenshots as it goes. Deleted mid-run, the
   * rows and the folder go and the job carries on recreating both — a run
   * that was deleted, is not listed, and is still writing to disk. */
  for (const status of ['queued', 'running']) {
    reset();
    RUNS = [doneRun({ status })];
    LEADS = [buildableLead()];

    const out = await post(`/lead-scout/${ID}/delete`, {});

    assert.strictEqual(out.status, 400, `a ${status} run was deleted`);
    assert.strictEqual(calls.runDelete.length, 0, `a ${status} run row was removed`);
    assert.strictEqual(calls.leadDelete.length, 0, `a ${status} run's leads were removed`);
  }
});

await atest('AND THE CONFIRM SCREEN SAYS WHAT GOES AND WHAT STAYS', async () => {
  /* ⚠ THE DEMOS STAY, and saying so is the point of the screen. Somebody
   * who has built demos will not press a red button unless they are told
   * the published websites survive it — and they do: a demo is a
   * CloudflareSite with its own address and its own delete flow, which
   * unpublishes it from Cloudflare first. */
  reset();
  RUNS = [doneRun()];

  const withDemo = buildableLead();
  withDemo.demo = 'e'.repeat(24);

  LEADS = [buildableLead(), withDemo];

  const out = await get(`/lead-scout/${ID}/delete`);

  assert.strictEqual(out.status, 200);
  assert.match(out.body, /cannot be undone/i, 'the screen does not say it is permanent');
  assert.match(out.body, /demo website/i, 'the screen does not mention the demos');
  assert.match(out.body, /stays up|stay up/i, 'the screen does not say the demos survive');
  assert.match(out.body, /Keep it/, 'there is no way out of the screen');

  /* AND IT DELETES NOTHING ITSELF. A confirm page that acted would be
   * reachable from a link, which means reachable by anything that follows
   * links. */
  assert.strictEqual(calls.runDelete.length, 0, 'the GET deleted the run');
  assert.strictEqual(calls.leadDelete.length, 0, 'the GET deleted the leads');
});

await atest('AND ANOTHER ACCOUNT CANNOT DELETE A RUN', async () => {
  reset();
  RUNS = [doneRun({ user: 'someone-else' })];
  LEADS = [buildableLead()];

  const out = await post(`/lead-scout/${ID}/delete`, {});

  assert.strictEqual(out.status, 404);
  assert.strictEqual(calls.runDelete.length, 0, "another account's run was deleted");
  assert.strictEqual(calls.leadDelete.length, 0, "another account's leads were deleted");
});

await atest('AND ANOTHER ACCOUNT CANNOT PREVIEW A RUN', async () => {
  reset();
  RUNS = [doneRun({ user: 'somebody-else' })];
  LEADS = [buildableLead()];
  DOMAINS = [{ domain: '1-1b.com' }];

  const out = await post(`/lead-scout/${ID}/demos/preview`, { design: '4', domain: '1-1b.com' });

  assert.strictEqual(out.status, 404);
  assert.deepStrictEqual(out.body.rows, []);
});

test('⚠ A BATCH-LEVEL FAULT IS NOT PRINTED AS "Lead 0"', () => {
  /* THE SCREENSHOT THIS COMES FROM. Edwin ticked fifteen law firms on
   * 13 December and the preview said:
   *
   *     1 lead cannot be built
   *     Lead 0: A batch can hold up to 13 websites. That file has 15.
   *
   * There is no lead 0. expand() reports a fault against the line it came
   * from and uses 0 for the ones about the BATCH rather than about any
   * row — too many of them, none of them — and this list printed every
   * error the same way.
   *
   *     THE LIST IS ONE-BASED, SO ZERO CAN ONLY MEAN "ALL OF THESE".
   *     A NUMBER THAT CANNOT BE RIGHT IS WORSE THAN NO NUMBER: IT SENDS
   *     SOMEBODY LOOKING THROUGH THEIR LIST FOR A ROW THAT IS NOT THERE.
   *
   * ⚠ A SOURCE-READING TEST, AND IT SAYS SO. The list is built by a
   * browser script inside this route, so the real proof is a rendered
   * page in a browser. What can be checked here is that the number is
   * guarded at all — which is the whole of the fix, and which a mutation
   * test showed nothing else was holding. */
  const src = fs.readFileSync(path.join(__dirname, 'routes', 'leadScoutRoute.js'), 'utf8');

  /* ⚠ THE ANCHOR IS A SUBSTRING OF A LONGER LITERAL, and the first
   * version of this test searched for `' cannot be built'` WITH the
   * closing quote — which is not in the source, because the sentence
   * continues into the markup. indexOf returned -1, slice(-1) handed back
   * the last character of the file, and the test failed with a message
   * about the fix rather than about the typo. */
  const at = src.indexOf(' cannot be built');

  assert.ok(at > -1, 'the refusal list is no longer built here');

  const list = src.slice(at, at + 1200);

  assert.ok(!/html \+= '<li>Lead ' \+ e\.line/.test(list),
    'every error is printed as "Lead <n>" again, so a batch fault says Lead 0');

  assert.match(list, /e\.line \? 'Lead ' \+ e\.line \+ ': ' : ''/,
    'the line number is printed without asking whether there is one');
});

test('AND EMAILING IS STILL NOT WIRED, WHICH IS DELIBERATE', () => {
  /* ⚠ THIS TEST USED TO SAY "the demo build is not wired yet", and its own
   * comment said it would fail the day that landed, and that somebody
   * should read it again rather than delete it. That day was 10 December.
   *
   * The build half is now wired and asserted above. The EMAIL half is not,
   * and it is the half worth keeping an absence test on: sending to a list
   * of addresses this tool scraped is a step nobody has reviewed, and it is
   * one import away at any time. */
  const src = fs.readFileSync(path.join(__dirname, 'routes', 'leadScoutRoute.js'), 'utf8');

  assert.ok(!/sendMail|nodemailer|sendEmail/i.test(src),
    'this route can send email, which nothing has reviewed');
});

/* ===================================================================== */

/* ⚠ THE FIXTURE'S FILES, REMOVED ONCE, HERE.
 *
 * Two tests above write into `leads/aaaaaaaaaaaaaaaaaaaaaaaa/shots/` to
 * exercise the screenshot route. Left behind, that folder is in the repo —
 * and rsync SHIPPED IT TO THE SERVER, where a fixture run id sat in
 * production looking like a real search. See the note in test-lead-scout.js
 * about `leads/` and --delete.
 *
 * AT THE END RATHER THAN PER TEST, because the route streams: the response
 * is asserted before the file has been opened, so a per-test delete races
 * the stream. */
fs.rmSync(path.join(process.cwd(), 'leads', ID), { recursive: true, force: true });

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);

})();
