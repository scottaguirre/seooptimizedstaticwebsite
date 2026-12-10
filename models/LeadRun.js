// models/LeadRun.js
//
// One Lead Scout search: a city, a trade, and what came back.
//
//     Houston + eye doctor   ->   36 sites scanned, 4 worth emailing
//
// WHY A ROW AND NOT A FILE. The command-line version writes leads.html and
// two CSVs into a folder on Edwin's Mac, which is right for one person at a
// terminal and useless for a screen. A run takes minutes, so the page that
// starts it cannot be the page that shows it: the browser has to come back
// later, and something has to be there when it does.
//
// WHAT IT HOLDS AND WHAT IT DOES NOT. This row is the SEARCH — the question
// asked, the job running it, the counts, the cost. The businesses it found
// are Lead rows pointing back at it. A run with 36 scanned and 4 leads is
// one LeadRun and four Leads, not a document with an array in it: the leads
// are ticked, built and emailed individually, and an array is the wrong
// shape for anything you select from.
//
//
// THE COUNTS ARE STORED, NOT COUNTED
//
// `scanned`, `noEmail`, `unreachable` and the rest describe listings that
// produced NO Lead row — a chain, a duplicate, a practice with a contact
// form instead of an address. Counting the Leads can never recover them,
// and they are the numbers that answer "why only four?".
//
//     A SUMMARY THAT CAN BE DERIVED FROM THE ROWS IS A CACHE.
//     THIS ONE CANNOT BE, SO IT IS DATA.

const mongoose = require('mongoose');

const leadRunSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },

  /* WHAT WAS ASKED, KEPT VERBATIM.
   *
   * Not for display — the screen could render the leads without it — but
   * because a run is repeatable and a second run of the same search should
   * be recognisable as one. It is also the only record of the DEPTH and the
   * LOOK FLOOR a given list was produced under, and a list of four leads
   * means something different at --look 6 than at --look 8. */
  cities: { type: [String], default: [] },
  trades: { type: [String], default: [] },
  depth: { type: Number, default: 40 },
  look: { type: Number, default: 6 },

  /* THE NAV'S SERVICE NAMES FOR A DEMO BUILD, KEYED BY TRADE.
   *
   *     { plumber: ['Water Heater Repair', 'Drain Cleaning', ...] }
   *
   * ⚠ STORED BECAUSE THE DEMO SCREEN RE-PREVIEWS ON EVERY CHANGE.
   *
   * The names come from one suggestServices() call, which is one OpenAI
   * request. The design picker and the domain picker both re-price the
   * preview as soon as they change, so a screen that fetched the names
   * again each time would spend a request per click — and would return a
   * slightly different nav each time, which is a preview that does not
   * predict the build.
   *
   * KEYED BY TRADE, NOT ONE LIST PER RUN, because `trades` above is an
   * array: one search can cover plumbers and electricians, and a plumber's
   * nav on an electrician's demo is the kind of wrong that is noticed by
   * the only person who matters — the business it was sent to.
   *
   * Mixed rather than a Map: it is read whole, written whole, and never
   * queried by key. Default {} so a run from before this field reads as
   * "nothing fetched yet" rather than undefined. */
  demoServices: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },

  /* 'queued' until the runner picks it up; 'running' while it works;
   * then 'done' or 'failed'. NOT the Job's own status — that row is
   * deleted or aged out, and this one has to outlive it. */
  status: {
    type: String,
    enum: ['queued', 'running', 'done', 'failed'],
    default: 'queued',
    index: true,
  },

  /** The Job doing the work, while there is one. */
  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },

  /* THE RUNNING NARRATION, so the screen has something to show for the
   * minutes it takes. The pipeline already narrates to a console; the job
   * passes writers that append here instead.
   *
   * CAPPED IN THE ROUTE, NOT HERE. A 700-site run would otherwise grow a
   * document past Mongo's 16MB limit, and the failure would be the save at
   * the END of a run that had already cost money. */
  progress: { type: [String], default: [] },

  /** Why it failed, when it did. Shown to the person who started it. */
  error: { type: String, default: '' },

  /* THE COUNTS. See the note at the top: these describe listings that left
   * no Lead row behind, so they cannot be recovered by counting leads. */
  counts: {
    found: { type: Number, default: 0 },
    scanned: { type: Number, default: 0 },
    leads: { type: Number, default: 0 },
    noWebsite: { type: Number, default: 0 },
    noEmail: { type: Number, default: 0 },
    unreachable: { type: Number, default: 0 },
    chains: { type: Number, default: 0 },
    duplicates: { type: Number, default: 0 },
    looksFine: { type: Number, default: 0 },
  },

  /* WHAT IT COST, in the two currencies it spends.
   *
   * DataForSEO bills in dollars and reports the exact figure per search;
   * the vision and owner passes bill in tokens. Both are recorded because
   * the pricing for this feature has to come from somewhere, and a guess
   * at the cost of a run is how a feature loses money per use. */
  costUsd: { type: Number, default: 0 },
  promptTokens: { type: Number, default: 0 },
  completionTokens: { type: Number, default: 0 },

  startedAt: { type: Date },
  finishedAt: { type: Date },
}, { timestamps: true });

/* THE LIST SCREEN'S ONLY QUERY: this user's runs, newest first. */
leadRunSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.models.LeadRun
  || mongoose.model('LeadRun', leadRunSchema);
