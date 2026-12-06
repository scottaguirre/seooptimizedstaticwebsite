// utils/leadScout/scoutJob.js
//
// One Lead Scout search, run in the background.
//
//   jobRunner.registerGenerator('leadscout', scoutForJob);
//
//
// WHY A JOB
//
// The same reason editSiteJob and rebuildJob are jobs, and the note in the
// first of those records how it was learned: nginx closes a proxied
// connection after sixty seconds. A search over seventy listings fetches
// each site, screenshots the ones that answer, and sends the survivors to a
// vision model — minutes, not seconds. In a request handler every search
// would end in a 504 while the work carried on behind it with nobody left
// to tell.
//
//
// IT WRITES AS IT GOES, NOT AT THE END
//
// The pipeline narrates — "searching: eye doctor in Houston", "[14/36]
// …", "8/10 smileaustin.com (c. 2011)". On a terminal that scrolls past.
// Here each line is appended to the LeadRun so the screen has something
// true to show for the minutes it takes.
//
//     A PROGRESS BAR THAT IS NOT FED BY THE WORK IS A GUESS.
//     These lines are the work.
//
// THROTTLED, because a scan line per site would otherwise be a database
// write per site. See FLUSH_MS.
//
//
// WHAT IT COSTS, AND WHY NOTHING IS CHARGED YET
//
// A run spends real money — DataForSEO per search, plus vision and owner
// tokens — and the row records both. It does NOT take credits, because the
// pricing for this feature has not been decided and a number invented here
// would be the number nobody later remembers choosing. The figures land on
// the LeadRun so that decision can be made from data rather than a guess.

'use strict';

const path = require('path');

const { log } = require('../logger');
const { runScout } = require('./runScout');

const LeadRun = require('../../models/LeadRun');
const Lead = require('../../models/Lead');

/* HOW OFTEN THE NARRATION REACHES MONGO. A seventy-site run produces a few
 * hundred lines; written one at a time that is a few hundred updates to the
 * same document, every one of them re-sending the whole array. */
const FLUSH_MS = 1500;

/* AND HOW MUCH OF IT IS KEPT. A document has a 16MB ceiling, and the way to
 * hit it is a run that logs more than it finds. Trimming from the FRONT: the
 * useful end of a progress log is the end. */
const MAX_LINES = 400;

/** Where a run's screenshots go. One folder per run, never shared. */
function shotDirFor(runId) {
  return path.join(process.cwd(), 'leads', String(runId), 'shots');
}

/**
 * @param {object} job                 the Job row
 * @param {object} job.payload
 * @param {string} job.payload.runId   the LeadRun this is for
 */
async function scoutForJob(job) {
  const runId = job && job.payload && job.payload.runId;

  if (!runId) throw new Error('leadscout job has no runId in its payload');

  const run = await LeadRun.findById(runId);

  /* A RUN DELETED BETWEEN QUEUEING AND RUNNING FAILS THE JOB, NOT THE
   * PROCESS. Someone can delete a run from the list while it is queued, and
   * the runner must report that rather than throw on a null. */
  if (!run) throw new Error(`LeadRun ${runId} no longer exists`);

  run.status = 'running';
  run.startedAt = new Date();
  run.progress = [];
  await run.save();

  /* ⚠ ANY LEADS THIS RUN ALREADY HAS ARE DELETED BEFORE IT STARTS AGAIN.
   *
   * A JOB CAN RUN TWICE, and nothing about this file gets to assume
   * otherwise. `pm2 restart` — a deploy — kills a job mid-run, and
   * jobRunner's stale sweep correctly requeues it, because a job left
   * 'running' by a killed process would otherwise sit there forever.
   *
   * A search has no resume point, so the requeue starts the city over.
   * Killed anywhere BEFORE the insertMany below, that is merely slow.
   * Killed in the gap between the insert and `run.status = 'done'`, it is
   * not: the second attempt inserts every lead again and the screen shows
   * 38 rows for 19 businesses, each one twice, with two tick boxes that
   * would build two demo sites and send two emails.
   *
   *     A RETRY THAT IS NOT IDEMPOTENT IS NOT A RETRY. IT IS THE SAME
   *     WORK DONE TWICE AND BOTH RESULTS KEPT.
   *
   * Deleting here rather than guarding the insert, because this is the
   * one moment the answer is unambiguous: the run is starting, so
   * whatever rows it left behind belong to an attempt that did not
   * finish. At insert time the same question needs a reason to prefer one
   * copy over the other.
   *
   * SCOPED TO THIS RUN. Every other run's leads are somebody's saved
   * selection. */
  const left = await Lead.deleteMany({ run: run._id });

  if (left.deletedCount) {
    log.info('leadScout.resumed', {
      runId: String(run._id),
      discarded: left.deletedCount,
    });
  }

  /* ---- the narration ----
   *
   * `write` IS A PARTIAL LINE. The pipeline uses it for "[14/36] domain …"
   * and finishes the line later with `line`. Rejoining them here keeps the
   * screen reading the way the terminal does, rather than showing a column
   * of half sentences. */
  const buffer = [];
  let partial = '';
  let lastFlush = 0;
  let pending = null;

  const flush = async (force = false) => {
    if (!buffer.length) return;

    const now = Date.now();
    if (!force && now - lastFlush < FLUSH_MS) return;

    lastFlush = now;

    const lines = buffer.splice(0, buffer.length);

    await LeadRun.updateOne(
      { _id: run._id },
      {
        $push: { progress: { $each: lines, $slice: -MAX_LINES } },
      }
    ).catch(() => { /* a lost progress line must never fail a run */ });
  };

  const line = (text = '') => {
    buffer.push(`${partial}${text}`);
    partial = '';

    if (!pending) {
      pending = setTimeout(() => { pending = null; flush(); }, FLUSH_MS);
      if (pending.unref) pending.unref();
    }
  };

  const write = (text = '') => { partial += text; };

  let out;

  try {
    out = await runScout({
      cities: run.cities,
      trades: run.trades,
      depth: run.depth,
      look: run.look,
      shotDir: shotDirFor(run._id),
      line,
      write,
    });
  } catch (err) {
    if (pending) clearTimeout(pending);
    await flush(true);

    run.status = 'failed';
    run.error = err.message;
    run.finishedAt = new Date();
    await run.save();

    log.error('leadScout.failed', err, { runId: String(run._id) });

    throw err;
  }

  if (pending) clearTimeout(pending);
  await flush(true);

  /* ---- the leads ----
   *
   * insertMany IN ONE CALL, in the order runScout sorted them — worst
   * looking first — so the screen's index matches the list it was given.
   *
   * `auditRow` IS STRIPPED. It is a live reference into the audit array,
   * used by the pipeline to amend an outcome in place, and writing it to
   * Mongo would store a copy of a row that is about to be written again
   * under a different name. */
  const rows = out.leads.map(l => ({
    run: run._id,
    user: run.user,

    url: l.finalUrl || l.url || '',
    business: l.title || '',
    email: l.email || '',
    phone: l.phone || '',
    owner: l.owner || '',
    address: l.address || '',

    emailPage: l.emailPage || '',
    emailHow: l.how || '',

    trade: l.trade || '',
    city: l.city || '',
    domain: l.domain || '',

    rating: (null === l.rating || undefined === l.rating) ? null : l.rating,
    votes: (null === l.votes || undefined === l.votes) ? null : l.votes,
    locations: l.locations || 1,

    design: {
      score: l.design ? l.design.score : null,
      era: l.design ? l.design.era : '',
      observations: (l.design && l.design.observations) || [],
      verdict: (l.design && l.design.verdict) || '',
    },

    score: l.score || 0,
    max: l.max || 0,
    /* THE REASONS AS SENTENCES, not as the objects scoreSite returns. They
     * are shown to a person and pasted into an email; the ids and weights
     * behind them are of no use once the run is over. */
    reasons: (l.reasons || []).map(r => (r && r.says) || '').filter(Boolean),

    /* THE FILENAME, NOT A RELATIVE PATH — and a test is why.
     *
     * This was `path.relative(shotDirFor(run._id), l.shot)`, which is
     * correct exactly as long as the screenshot really sits in this run's
     * folder. Handed a path from anywhere else it produces the difference
     * between the two — in the first run of this, seven `../` segments and
     * an absolute-ish tail.
     *
     *     A STORED PATH THAT CAN BEGIN WITH ../ IS A PATH THE RESULTS PAGE
     *     WILL LATER BE ASKED TO SERVE.
     *
     * The folder is already known at read time, so the filename is the
     * whole of what this column needs to hold, and a basename cannot climb
     * out of anywhere. */
    shot: l.shot ? path.basename(l.shot) : '',

    /* THE LOGO, BY BASENAME, for the reason written above `shot`. It lands
     * in the same folder, so one rule covers both and the route that
     * serves them needs no second case. */
    logo: l.logo ? path.basename(l.logo) : '',
    logoHow: l.logoHow || '',
    logoWidth: Number(l.logoWidth || 0),
    logoHeight: Number(l.logoHeight || 0),
    logoTransparent: Boolean(l.logoTransparent),
  }));

  if (rows.length) await Lead.insertMany(rows);

  const s = out.stats;

  run.status = 'done';
  run.finishedAt = new Date();
  run.counts = {
    found: s.found,
    scanned: s.scanned,
    leads: rows.length,
    noWebsite: out.noSite.length,
    noEmail: s.dropped.noEmail,
    unreachable: s.dropped.unreachable,
    chains: s.chainsDropped,
    duplicates: s.collapsed,
    looksFine: s.lookedFine,
  };
  run.costUsd = s.costUsd;
  run.promptTokens = s.promptTokens;
  run.completionTokens = s.completionTokens;

  await run.save();

  log.info('leadScout.done', {
    runId: String(run._id),
    leads: rows.length,
    scanned: s.scanned,
    costUsd: s.costUsd,
  });

  /* WHAT THE RUNNER RECORDS ON THE JOB. Credits are zero by design — see
   * the note at the top — and the runner writes whatever is returned, so a
   * hard zero here is a statement rather than an omission. */
  return {
    creditsCharged: 0,
    leads: rows.length,
    scanned: s.scanned,
    costUsd: s.costUsd,
  };
}

module.exports = { scoutForJob, shotDirFor, FLUSH_MS, MAX_LINES };
