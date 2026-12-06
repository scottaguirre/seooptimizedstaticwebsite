// models/Lead.js
//
// One business worth writing to, found by a Lead Scout run.
//
// THE SIX FIELDS EDWIN ASKED FOR — 5 December: *"the url, business name,
// email, phone number, business owner name, address"*. They are `url`,
// `business`, `email`, `phone`, `owner` and `address` below, named for what
// he called them rather than for where they came from.
//
// WHERE EACH ONE COMES FROM, because they are not equally trustworthy:
//
//   business, phone, address, rating   structured fields from Google Maps
//   url                                the site Maps lists, after redirects
//   email                              pattern-matched off their own page
//   owner                              a model reading their About page,
//                                      and ONLY when the name it returned
//                                      appears verbatim there — see
//                                      utils/leadScout/findOwner.js
//
// So `owner` is empty far more often than the others, and an empty one
// means "not found", never "no owner". Nothing should infer a person from
// a business name to fill it.
//
//
// WHY THE DESIGN SCORE IS ON THE ROW
//
// It is the reason this business is here at all — the markup score found
// nothing wrong with any of them. Storing it means the screen can show WHY
// a site qualified, and it means the floor can be re-judged later: a run
// kept at --look 6 can be re-read at 7 without searching again.
//
// `observations` is the model's three-to-five visual notes. They are the
// part worth reading when the number looks wrong, and they are also the
// raw material for the email — the one thing in this row written in
// sentences.
//
//
// `selected` IS THE TICK BOX
//
// The screen lists leads with a checkbox; ticking one marks it for a demo
// site. It lives here rather than in a session so a half-finished selection
// survives closing the tab, which on a list of forty is the difference
// between a feature and an annoyance.

const mongoose = require('mongoose');

const leadSchema = new mongoose.Schema({
  run: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LeadRun',
    required: true,
    index: true,
  },

  /* THE OWNER OF THE ROW, DUPLICATED FROM THE RUN. Every query on this
   * collection is "this person's leads", and reaching through `run` to
   * check would be a populate on every one of them. */
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },

  // ---- the six ----
  url: { type: String, default: '' },
  business: { type: String, default: '' },
  email: { type: String, default: '' },
  phone: { type: String, default: '' },
  owner: { type: String, default: '' },
  address: { type: String, default: '' },

  /** Which page the address was on, so it can be checked before writing. */
  emailPage: { type: String, default: '' },

  /** 'mailto' or 'text' — a list that is all 'text' is worth spot-checking. */
  emailHow: { type: String, default: '' },

  // ---- what the search was ----
  trade: { type: String, default: '' },
  city: { type: String, default: '' },
  domain: { type: String, default: '' },

  rating: { type: Number, default: null },
  votes: { type: Number, default: null },

  /* HOW MANY MAPS LISTINGS SHARE THIS SITE. A three-location practice is
   * one lead, and a lead worth more than a one-room one. */
  locations: { type: Number, default: 1 },

  // ---- why it qualified ----
  design: {
    score: { type: Number, default: null },
    era: { type: String, default: '' },
    observations: { type: [String], default: [] },
    verdict: { type: String, default: '' },
  },

  /** The markup score, kept as the evidence paragraph for the email. */
  score: { type: Number, default: 0 },
  max: { type: Number, default: 0 },
  reasons: { type: [String], default: [] },

  /** Path to the phone screenshot, relative to the run's folder. */
  shot: { type: String, default: '' },

  /* THE BUSINESS'S OWN LOGO, lifted off their website — 6 December.
   * Edwin: *"each of the sites i would like to build as an example needs
   * the logo from the actual website of the business."*
   *
   * A FILENAME IN THE RUN'S FOLDER, like `shot` above and for the same
   * reason — see the note in utils/leadScout/scoutJob.js about what a
   * basename cannot do that a path can.
   *
   * EMPTY IS A NORMAL ANSWER, not a failure to record. Roughly half of
   * these sites have no logo worth taking, and the build already draws a
   * wordmark from the business name when none is supplied. An empty
   * string here means "draw one", which is a decision, not a gap.
   *
   * `logoHow` is which of the four places it came from, kept because the
   * only way to know whether this is worth its complexity is to see where
   * the hits actually come from. `logoTransparent` is kept for the
   * white-box problem: a logo saved on white, dropped on a dark header,
   * is a white rectangle — and nothing uses this yet. */
  logo: { type: String, default: '' },
  logoHow: { type: String, default: '' },
  logoWidth: { type: Number, default: 0 },
  logoHeight: { type: Number, default: 0 },
  logoTransparent: { type: Boolean, default: false },

  // ---- what happens next ----
  selected: { type: Boolean, default: false },

  /* THE DEMO BUILT FOR THIS LEAD, once one is. Null until then.
   *
   * A reference rather than a URL string: the demo is a real generated
   * site with its own row, its own expiry and its own published address,
   * and copying the address here would be a second place for it to be
   * wrong after a republish. */
  demo: { type: mongoose.Schema.Types.ObjectId, ref: 'CloudflareSite', default: null },

  emailedAt: { type: Date, default: null },
}, { timestamps: true });

/* THE RESULTS SCREEN: one run's leads, worst-looking first — which is the
 * order runScout already sorted them into, so the index matches the page. */
leadSchema.index({ run: 1, 'design.score': -1 });

/* AND THE TICKED ONES, for the build step. */
leadSchema.index({ user: 1, selected: 1 });

module.exports = mongoose.models.Lead || mongoose.model('Lead', leadSchema);
