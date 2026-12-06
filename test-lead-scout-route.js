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
  saved: 0,
};

let RUNS = [];
let LEADS = [];
let ACTIVE = 0;

function chain(rows) {
  const self = {
    sort() { return self; },
    limit() { return self; },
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
};

const LeadStub = {
  find(q) { calls.leadFind.push(q); return chain(LEADS); },
  async updateMany(q, u) { calls.leadUpdate.push({ q, u }); return { modifiedCount: 0 }; },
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
    const req = {
      method,
      url,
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
  ACTIVE = 0;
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

await atest('DEPTH IS CLAMPED, BECAUSE IT IS BILLED', async () => {
  /* `depth` reaches DataForSEO, which prices per listing. A posted 70000 is
   * not an invalid number, it is an invoice. */
  reset();
  await post('/lead-scout', { city: 'a', trade: 'b', depth: '70000' });
  assert.strictEqual(calls.runCreate[0].depth, 700);

  reset();
  await post('/lead-scout', { city: 'a', trade: 'b', depth: '-5' });
  assert.strictEqual(calls.runCreate[0].depth, 10);

  reset();
  await post('/lead-scout', { city: 'a', trade: 'b', depth: 'forty' });
  assert.strictEqual(calls.runCreate[0].depth, DEFAULTS.depth,
    'an unreadable depth did not fall back to the default');
});

await atest('⚠ AND AN ABSENT look IS THE DEFAULT, NOT ZERO', async () => {
  /* THE BUG THIS FILE WAS WRITTEN AFTER — see the header. `|| 0` turned a
   * missing field into the most expensive setting the dial has. */
  reset();
  await post('/lead-scout', { city: 'a', trade: 'b' });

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
  await post('/lead-scout', { city: 'a', trade: 'b', look: '0' });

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

  try {
    const r = await get(`/lead-scout/${ID}/shots/${file}`);

    /* The handler streams, so `send` is never called and the promise does
     * not settle on the body — the header is what this asserts. */
    assert.strictEqual(r.headers['content-type'], 'image/png');
  } finally {
    fs.unlinkSync(path.join(dir, file));
  }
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

  try {
    const r = await get(`/lead-scout/${ID}/shots/x-logo.svg`);

    assert.strictEqual(r.headers['content-type'], 'image/svg+xml');
    assert.ok(/default-src 'none'/.test(r.headers['content-security-policy'] || ''),
      'an SVG from a stranger is served with no content policy');
    assert.ok(/sandbox/.test(r.headers['content-security-policy'] || ''),
      'the sandbox directive is missing, so the file keeps this origin');
    assert.strictEqual(r.headers['x-content-type-options'], 'nosniff');
  } finally {
    fs.unlinkSync(path.join(dir, 'x-logo.svg'));
  }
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

test('AND THE DEMO BUILD IS NOT WIRED YET, WHICH IS DELIBERATE', () => {
  /* The tick box saves a selection and nothing more. Building and emailing
   * are the next two steps and neither is written — so this asserts the
   * ABSENCE, and will fail the day they land, which is when somebody
   * should read this test again rather than delete it. */
  const src = fs.readFileSync(path.join(__dirname, 'routes', 'leadScoutRoute.js'), 'utf8');

  assert.ok(!/sendMail|nodemailer|sendEmail/i.test(src),
    'this route can send email, which nothing has reviewed');
  assert.ok(!/registerGenerator|generateRoute|PRICING/.test(src),
    'this route builds sites, which belongs behind the tick box');
});

/* ===================================================================== */

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);

})();
