// test-lead-scout-job.js
//
// The job that runs a search and writes what it found.
//
//   node test-lead-scout-job.js
//
// WHY THIS FILE EXISTS, AND WHY IT DID NOT UNTIL NOW
//
// scoutJob.js is the only part of Lead Scout that WRITES. The pipeline
// returns an object, the route renders one, the models describe one — this
// is where a run becomes rows in a database that a person then ticks and
// acts on. It had no suite, and the gap was invisible because everything
// either side of it had one.
//
//
// ⚠ THE THING IT WAS WRITTEN FOR: A JOB CAN RUN TWICE
//
// `pm2 restart` — every deploy — kills a job mid-run. jobRunner's stale
// sweep then requeues it, correctly: a job left 'running' by a killed
// process would otherwise sit there forever.
//
// A search has no resume point, so the requeue starts the city over. Killed
// anywhere before the insert, that is merely slow. Killed in the gap
// between the insert and `status = 'done'`, it is not — the second attempt
// inserts every lead again, and the screen shows 38 rows for 19 businesses
// with two tick boxes each.
//
//     A RETRY THAT IS NOT IDEMPOTENT IS NOT A RETRY. IT IS THE SAME WORK
//     DONE TWICE AND BOTH RESULTS KEPT.
//
// Nothing would have gone red. The run says 'done', the table is full, and
// the duplicates are real leads — just each one twice.

'use strict';

const assert = require('assert');
const Module = require('module');
const path = require('path');

let passed = 0, failed = 0;

async function atest(name, fn) {
  try { await fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(name) { console.log(`\n${name}\n`); }

/* ---------------------------------------------------------- the stubs */

const db = {
  leads: [],          // every Lead row currently "stored"
  deleted: [],        // every deleteMany query, in order
  inserts: 0,         // how many times insertMany was called
  saves: [],          // a snapshot of the run at each save()
};

let RUN = null;
let SCOUT = null;     // what the stubbed runScout does

const LeadRunStub = {
  async findById(id) {
    if (!RUN || String(RUN._id) !== String(id)) return null;

    RUN.save = async function save() {
      db.saves.push({ status: this.status, counts: this.counts, error: this.error });
    };
    return RUN;
  },
};

const LeadStub = {
  async deleteMany(q) {
    db.deleted.push(q);

    const before = db.leads.length;
    db.leads = db.leads.filter(l => String(l.run) !== String(q.run));

    return { deletedCount: before - db.leads.length };
  },

  async insertMany(rows) {
    db.inserts++;
    db.leads.push(...rows);
    return rows;
  },
};

const realLoad = Module._load;

Module._load = function patched(request, parent, isMain) {
  if (request.endsWith('models/LeadRun')) return LeadRunStub;
  if (request.endsWith('models/Lead')) return LeadStub;

  /* THE PIPELINE IS STUBBED, NOT RUN. What this file is about is what
   * happens to the result — searching a real city here would cost money
   * and prove nothing about the writing. */
  if (request.endsWith('leadScout/runScout') || request.endsWith('./runScout')) {
    return {
      runScout: async (opts) => SCOUT(opts),
      DEFAULTS: { cities: [], trades: [], depth: 40, look: 6 },
      TRADES: ['eye doctor'],
    };
  }

  return realLoad(request, parent, isMain);
};

const { scoutForJob, shotDirFor } = require('./utils/leadScout/scoutJob');

Module._load = realLoad;

/* ------------------------------------------------------- the fixtures */

const ID = 'a'.repeat(24);

function reset() {
  db.leads = [];
  db.deleted = [];
  db.inserts = 0;
  db.saves = [];

  RUN = {
    _id: ID,
    user: 'u1',
    cities: ['Houston,Texas,United States'],
    trades: ['eye doctor'],
    depth: 40,
    look: 6,
    status: 'queued',
    progress: [],
    counts: {},
  };

  SCOUT = async () => result();
}

/** What a finished pipeline hands back. */
function result(leads = [found()]) {
  return {
    leads,
    noSite: [],
    audit: [],
    /* ⚠ THE SHAPE runScout ACTUALLY RETURNS, read off scoutJob.js rather
     * than guessed. The first version of this fixture invented
     * `stats.noEmail` and `stats.chains`; the real names are
     * `dropped.noEmail`, `chainsDropped`, `collapsed` and `lookedFine`,
     * and every test here failed on `reading 'noEmail' of undefined`.
     *
     *     A FIXTURE THAT GUESSES THE SHAPE IS TESTING THE GUESS. */
    stats: {
      found: 40,
      scanned: 31,
      dropped: { noEmail: 4, unreachable: 3 },
      chainsDropped: 5,
      collapsed: 1,
      lookedFine: 12,
      costUsd: 0.002,
      promptTokens: 100,
      completionTokens: 50,
    },
  };
}

function found(extra = {}) {
  return Object.assign({
    url: 'http://example.com',
    finalUrl: 'https://example.com/',
    title: 'Example Eye Care',
    email: 'info@example.com',
    phone: '+1 713-555-0100',
    owner: 'Jane Doe',
    address: '1 Main St, Houston, TX',
    domain: 'example.com',
    trade: 'eye doctor',
    city: 'Houston,Texas,United States',
    score: 12,
    max: 20,
    reasons: [{ says: 'no viewport tag' }, { says: 'tables for layout' }],
    design: { score: 7, era: 'late 2000s', observations: ['x'], verdict: 'dated' },
    shot: '/leads/aaa/shots/example-com-1234.png',
    logo: '/leads/aaa/shots/example-com-1234-logo.png',
    logoHow: 'header-img',
    logoWidth: 420,
    logoHeight: 120,
    logoTransparent: true,
    auditRow: { live: 'reference' },
  }, extra);
}

const job = () => ({ _id: 'b'.repeat(24), payload: { runId: ID } });

(async () => {

/* ===================================================================== */

section('A RUN THAT FINISHES');

await atest('IT WRITES THE LEADS AND MARKS THE RUN done', async () => {
  reset();
  await scoutForJob(job());

  assert.strictEqual(db.inserts, 1);
  assert.strictEqual(db.leads.length, 1);
  assert.strictEqual(RUN.status, 'done');
  assert.strictEqual(db.leads[0].business, 'Example Eye Care');
  assert.strictEqual(db.leads[0].url, 'https://example.com/');
});

await atest('AND STORES FILENAMES, NOT PATHS', async () => {
  /* A stored path that can begin with ../ is a path the results page will
   * later be asked to serve. The folder is known at read time. */
  reset();
  await scoutForJob(job());

  assert.strictEqual(db.leads[0].shot, 'example-com-1234.png');
  assert.strictEqual(db.leads[0].logo, 'example-com-1234-logo.png');
  assert.ok(!db.leads[0].shot.includes('/'), 'a separator survived into the column');
});

await atest('AND STRIPS auditRow, WHICH IS A LIVE REFERENCE', async () => {
  reset();
  await scoutForJob(job());

  assert.strictEqual(db.leads[0].auditRow, undefined,
    'a reference into the audit array was written to the database');
});

await atest('AND THE REASONS ARE SENTENCES, NOT OBJECTS', async () => {
  reset();
  await scoutForJob(job());

  assert.deepStrictEqual(db.leads[0].reasons, ['no viewport tag', 'tables for layout']);
});

/* ===================================================================== */

section('⚠ A RUN THAT IS KILLED AND REQUEUED');

await atest('THE SECOND ATTEMPT DOES NOT DOUBLE THE LEADS', async () => {
  /* THE FAILURE THIS FILE WAS WRITTEN FOR. Deploy mid-run, the stale sweep
   * requeues, and without the clear every lead is inserted twice — two
   * rows per business, two tick boxes, two demo sites, two emails. */
  reset();
  await scoutForJob(job());
  assert.strictEqual(db.leads.length, 1, 'setup: the first run wrote one lead');

  // the same job, run again, exactly as the requeue would
  await scoutForJob(job());

  assert.strictEqual(db.leads.length, 1,
    `the requeue left ${db.leads.length} rows for one business`);
});

await atest('AND IT CLEARS BEFORE IT SEARCHES, NOT AFTER', async () => {
  /* THE ORDER IS THE WHOLE GUARANTEE. Clearing after the search, or just
   * before the insert, leaves a window where a second kill drops the
   * first attempt's rows and never writes its own — a run that reports
   * 'done' over an empty table. Starting is the one moment the answer is
   * unambiguous: whatever is there belongs to an attempt that did not
   * finish. */
  reset();

  let clearedBeforeSearch = false;
  SCOUT = async () => {
    clearedBeforeSearch = db.deleted.length > 0;
    return result();
  };

  await scoutForJob(job());

  assert.ok(clearedBeforeSearch, 'the search ran before the old rows were cleared');
});

await atest('AND THE CLEAR IS SCOPED TO THIS RUN', async () => {
  /* Every other run's leads are somebody's saved selection. */
  reset();
  db.leads.push({ run: 'z'.repeat(24), business: "Someone else's lead" });

  await scoutForJob(job());

  assert.deepStrictEqual(db.deleted[0], { run: ID });
  assert.ok(db.leads.some(l => String(l.run) === 'z'.repeat(24)),
    "another run's leads were deleted");
});

await atest('AND A RUN THAT FOUND NOTHING STILL CLEARS', async () => {
  /* `insertMany` is skipped when there is nothing to insert, and the
   * clear must not be skipped with it — otherwise a requeued run that
   * now finds nothing leaves the first attempt's rows standing under a
   * summary line that says zero. */
  reset();
  await scoutForJob(job());
  assert.strictEqual(db.leads.length, 1);

  SCOUT = async () => result([]);
  await scoutForJob(job());

  assert.strictEqual(db.leads.length, 0,
    "a run that found nothing left the previous attempt's leads on the screen");
});

/* ===================================================================== */

section('A RUN THAT FAILS');

await atest('THE RUN IS MARKED failed AND THE ERROR RE-THROWN', async () => {
  /* Re-thrown because jobRunner owns what a failed job means — retries,
   * the job row, the heartbeat. Swallowing it here would leave a job
   * reported as successful over a run reported as failed. */
  reset();
  SCOUT = async () => { throw new Error('DataForSEO said 402'); };

  await assert.rejects(() => scoutForJob(job()), /402/);

  assert.strictEqual(RUN.status, 'failed');
  assert.match(RUN.error, /402/);
  assert.strictEqual(db.inserts, 0, 'it wrote leads for a run that failed');
});

await atest('AND A RUN DELETED WHILE QUEUED FAILS THE JOB, NOT THE PROCESS', async () => {
  reset();
  RUN = null;

  await assert.rejects(() => scoutForJob(job()), /no longer exists/);
});

/* ===================================================================== */

section('WHERE THE FILES GO');

await atest('ONE FOLDER PER RUN, NEVER SHARED', async () => {
  const a = shotDirFor('a'.repeat(24));
  const b = shotDirFor('b'.repeat(24));

  assert.notStrictEqual(a, b);
  assert.ok(a.endsWith(path.join('a'.repeat(24), 'shots')));
});

/* ===================================================================== */

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);

})();
