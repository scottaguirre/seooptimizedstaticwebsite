// models/Job.js
//
// A generation job.
//
// Generation used to run inside the HTTP request. A one-page site took 59
// seconds; a hundred pages is closer to a hundred minutes. Browsers abandon
// a request after a few minutes and proxies usually cut it at 30-60 seconds,
// so large sites could not work at all — and a failure at page 73 threw away
// the 72 pages already written.
//
// The job record makes the work outlive the request: the route saves one and
// returns immediately, the runner picks it up, and progress is polled.
//
// It also survives a restart. `completedPages` records what has already been
// written, so a worker that dies mid-job resumes rather than starting over.

const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },

  status: {
    type: String,
    enum: ['queued', 'running', 'completed', 'failed', 'cancelled'],
    default: 'queued',
    index: true,
  },

  /**
   * What kind of work this is. Decides which generator the runner hands it to.
   *
   *   'site'    the wizard's full site build (the original, and the only one
   *             that existed when this model was written)
   *   'blog'    one Interlink Engine post
   *   'build'   webpack + zip for download
   *   'siteedit' re-render the build in dist/user_<id> from its own edited
   *              words, after the Rank Fast edit screen saved them. Charges
   *              nothing: every sentence comes from the stored model.
   *
   *   'cfedit'  re-render a published Cloudflare website from its stored
   *             words and deploy it again
   *
   * Defaults to 'site' so every row written before this field existed keeps
   * running exactly as it did. Do NOT make this required: a migration that
   * missed a queued job would leave it unclaimable forever.
   *
   * ⚠️ A KIND ADDED ANYWHERE ELSE MUST BE ADDED HERE TOO. The enum below is
   * the trap this file has already sprung once — see the note on siteMode,
   * where 'rankfast' was added to the wizard, the pricing and the normaliser
   * and not to the enum, so every Rank Fast build failed at Job.create()
   * AFTER the customer had been charged and told it was starting.
   *
   * The failure is identical for a kind: Job.create throws a ValidationError
   * the enqueuing route reports as its own generic 500, with nothing
   * anywhere saying which field was wrong.
   */
  kind: {
    type: String,
    /* 'sitebatch' — several websites from one submission, built one after
     * another. ONE job rather than several, deliberately: every Local
     * Website Options build wipes and refills dist/user_<id>, and
     * generationLimiter allows three jobs at once, so three queued site jobs
     * for one user would run together and the second would wipe the first's
     * folder half way through. See utils/batchGenerator.js.
     *
     * IT IS IN DIST_KINDS IN routes/generateRoute.js TOO, for the same
     * reason: it owns the build folder for its whole run, so it must not
     * overlap with a 'site' or a 'build'. */
    /* 'leadscout' — one Lead Scout search: a city and a trade in, a
     * LeadRun row and its Leads out. A JOB rather than a request because a
     * run is minutes of fetching, screenshotting and grading, and nothing
     * useful can be returned to a browser that is still waiting.
     *
     * IT OWNS NO BUILD FOLDER, unlike every kind above it, so it is NOT in
     * DIST_KINDS and may run alongside a site build. It writes screenshots
     * into its own run folder and rows into Mongo; dist/user_<id> is never
     * touched. */
    enum: ['site', 'blog', 'build', 'cfedit', 'siteedit', 'sitebatch', 'leadscout'],
    default: 'site',
    index: true,
  },

  /**
   * Which kind of site this build produces.
   *
   *   'lead'          Rank GBPs — the full optimised site
   *   'rankfast'      Rank Fast — the newer formats and interlink ring
   *   'sample'        a one-page design sample
   *   'localoptions'  Local Website Options — a fixed eleven-page static
   *                   site, its own renderer, published to GitHub Pages
   *
   * 'rankfast' was added to the wizard, to utils/pricing.js and to
   * normalizeSiteMode() but never here, so every Rank Fast generation failed
   * at Job.create() with "`rankfast` is not a valid enum value" — after the
   * credit check had passed and the customer had been told it was starting.
   *
   * Whatever normalizeSiteMode() accepts, this must accept. They are two
   * halves of one list.
   */
  siteMode: {
    type: String,
    enum: ['lead', 'rankfast', 'sample', 'localoptions'],
    default: 'lead',
  },

  // Everything the generator needs, captured at enqueue time.
  //
  // Mixed because the wizard's shape changes as features are added, and a
  // strict schema here would mean a migration every time. The route has
  // already validated it before this point.
  payload: { type: mongoose.Schema.Types.Mixed, required: true },

  // Uploaded logo and favicon, MOVED out of multer's temp directory before
  // the request ends. Multer cleans those up when the response is sent, so
  // a job running afterwards would find nothing there.
  // Keyed by MULTER FIELDNAME, e.g. 'global[logo]' — not by a friendly name.
  //
  // Mixed rather than a declared shape: Mongoose silently drops keys that a
  // strict sub-schema does not list, so declaring { logo, favicon } stored
  // nothing at all and every job failed with "The logo could not be
  // processed". The generator matches these names with a regex, so they have
  // to survive exactly as multer produced them.
  uploads: {
    type: mongoose.Schema.Types.Mixed,
    default: {},
  },

  progress: {
    total: { type: Number, default: 0 },
    done: { type: Number, default: 0 },
    // What is happening right now, e.g. "Water Heater Repair"
    current: { type: String, default: '' },
    stage: { type: String, default: 'queued' },
  },

  // Pages already written. On resume the runner skips these rather than
  // regenerating them — which would waste both time and API spend.
  completedPages: [{ type: String }],

  // Pages that could not be generated. The job still completes; the user
  // gets a shorter site and a clear list of what is missing.
  skippedPages: [{
    page: String,
    reason: String,
  }],

  creditsCharged: { type: Number, default: 0 },

  /**
   * What the job produced, for kinds whose output is data rather than files.
   *
   * A site build writes HTML to disk and has nothing to put here. A blog post
   * IS the result, and it has to survive the request that asked for it: the
   * WordPress plugin polls, takes the post, publishes it, and confirms. If
   * publishing fails and it polls again, it must get back the SAME post —
   * regenerating would mean a second OpenAI call and a second charge for one
   * slot the customer already paid for.
   */
  result: { type: mongoose.Schema.Types.Mixed },

  error: {
    message: String,
    stack: String,
  },

  // Updated while the job runs. A record whose heartbeat has gone stale was
  // interrupted by a crash or a deploy, and can be requeued — without this a
  // killed worker leaves jobs marked 'running' forever.
  heartbeatAt: { type: Date },

  startedAt: { type: Date },
  finishedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
});

// The runner's main query: oldest queued job first, of a kind it can run.
jobSchema.index({ status: 1, kind: 1, createdAt: 1 });

// "What is this user's latest job" — for the progress page.
jobSchema.index({ user: 1, createdAt: -1 });

/** Seconds since the last heartbeat, or null when never started. */
jobSchema.methods.secondsSinceHeartbeat = function () {
  if (!this.heartbeatAt) return null;
  return Math.round((Date.now() - this.heartbeatAt.getTime()) / 1000);
};

module.exports = mongoose.model('Job', jobSchema);