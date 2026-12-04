// utils/localOptions/prompt-granary.js
//
// Granary's voice.
//
// WHY — Edwin, 20 November: thirteen more layouts. Granary is the
// seventeenth structure and the tenth of the thirteen. The rule Beacon
// set on 30 October still holds and this is the seventeenth file to
// inherit it.
//
// WHAT THIS FILE IS NOT
//
// It is not a copy of prompt.js or of the sixteen voices beside it.
// Everything in prompt.js which is not voice was paid for in measured
// runs: the no-invented-figures rule, the concrete-noun rule, the spelling
// rule that had to be STATED rather than derived, the heading brief that
// had to stop describing the heading it wanted because a description is a
// slower dictation, and the five section jobs.
//
//     A SEVENTEENTH PROMPT FILE WOULD COPY ALL OF THAT, AND A COPY
//     DRIFTS.
//
// WHAT GRANARY ACTUALLY CHANGES
//
//   length    520-640 words a page, which is the second shortest in the
//             set and is set by the layout rather than by taste: the
//             prose is CENTRED, and centred paragraphs are slower to
//             read than ragged ones because the eye has to find a new
//             starting point on every line.
//   register  PROPORTION. The page says how a job divides up — which
//             part of it is the long part, which part is the fiddly
//             part, what the bulk of the time actually goes on.
//   weight    carried by the share rather than the list. Every other
//             voice can say what a job involves; this one has to say how
//             much of it each thing is.
//
// ⚠ AND IT IS THE ONE VOICE WHERE A NUMBER IS WANTED, WHICH MAKES THE
// no-invented-figures RULE IN prompt.js MORE IMPORTANT RATHER THAN LESS.
// A page about proportion wants to say "most of", "about half", "the
// first twenty minutes" — and two of those three are fine while the
// third is a measurement nobody made.
//
//     A FRACTION IS A SHAPE. A FIGURE IS A CLAIM. The rules below let
//     the page have the first and never the second.
//
// AND THE REGISTER IS THE ONE THE LAYOUT ASKS FOR. The page is a
// silhouette of widths — wide, narrow, narrowest — and a voice about
// proportion is the same idea in sentences.
//
//   node test-local-options-granary.js

'use strict';

const {
  SECTIONS,
  STANCES,
  stanceFor,
  placeOf,
  spellingFor,
  servicePagePrompt: buildServicePage,
  homePagePrompt: buildHomePage,
} = require('./prompt');

/** Granary's length. */
const WORDS = { min: 520, max: 640 };

/**
 * The lines added to the system prompt, and nothing else is touched.
 *
 * WRITTEN AS RULES ABOUT SENTENCES, NOT AS AN ADJECTIVE. "Be balanced" is
 * the kind of instruction that competes with twenty others and loses.
 *
 * NO EXAMPLE SENTENCES IN HERE. An example in a prompt comes back in the
 * output; that is the lesson the heading brief in prompt.js records.
 *
 * ⚠ THE PROPORTION RULE AND THE NUMBER RULE ARE ONE RULE IN TWO PARTS,
 * and neither works alone. "Say how the job divides up" produces
 * percentages; "do not invent figures" produces a page that never
 * mentions proportion at all. The pair asks for a share in WORDS and
 * forbids it in digits.
 */
const LINES = [
  'HOW THIS PAGE IS WRITTEN — these are in addition to the rules above, '
  + 'and they do not replace any of them:',
  '',
  '- SAY HOW THE WORK DIVIDES UP. Each section should make clear which '
  + 'part of a job is the long part, the fiddly part or the part most of '
  + 'the effort goes on.',
  '- Give a share in words — most of, about half, the smaller part, '
  + 'nearly all — and never as a number, a percentage, a fraction in '
  + 'digits, or an amount of time.',
  '- Do not use these words at all: utilise, leverage, ensure, facilitate, '
  + 'comprehensive, seamless, cutting-edge, state-of-the-art, bespoke, '
  + 'robust, holistic.',
  '- A share is about the work, never about the business. Do not say how '
  + 'much of this firm’s work is anything, and do not say how many jobs '
  + 'of any kind it does.',
  '- Keep sentences short. The reading on this page is set centred, and a '
  + 'long sentence is harder to follow down the middle than along an '
  + 'edge.',
  '- Paragraphs of two to three sentences.',
  '',
];

/**
 * The home page's own numbers.
 *
 * SEPARATE FROM `WORDS` BECAUSE THE HOME PAGE IS BUILT DIFFERENTLY. The
 * service page is given a LENGTH line in its system prompt; the home
 * page's lengths live in its JSON template.
 *
 * THIS WAS THE BUG BEACON SHIPPED. Its first version set only the
 * service-page budget, so its home page came out exactly as long as
 * Ledger's — caught by putting the two built pages side by side, not by
 * any test. A setting read in two places has to be passed to both.
 */
const HOME = { sub: [12, 20], about: [20, 32] };

/**
 * What Granary's three home-page paragraphs are about.
 *
 * SEVENTEEN SETS OF SUBJECTS NOW, AND THEY HAVE TO STAY SEVENTEEN.
 * Fifty-one briefs across the set, and the only way a fifty-second is new
 * is by being checked against the fifty-one — which is how Atlas's first
 * draft was caught repeating Quarry's.
 *
 * ALL THREE ARE A DIVISION RATHER THAN A SUBJECT, which is what makes
 * them Granary's: where the time goes, where the difficulty is, where the
 * cost sits. Three different things to divide, and the third is the one
 * every other voice has had to stay away from.
 */
const HOME_JOBS = [
  /* WHERE THE TIME GOES, which is a proportion of a job and which no
   * brief in fifty-one touches. Forge is about the ORDER of the work;
   * this is about the SHARE of it.
   *
   * THE FENCE IS THE CLOCK. A paragraph about where the time goes will
   * put a number of minutes on it unless told not to. */
  'Which part of a job in this trade takes most of the time, and which '
  + 'part people assume is the long one and is not. Give the shares in '
  + 'words rather than numbers: do not say how many minutes or hours '
  + 'anything takes, do not promise anything will be quick, and do not '
  + 'give a price. Name the towns covered once, in the last sentence, '
  + 'without making them the subject.',

  /* WHERE THE DIFFICULTY IS, which is a different division from the
   * first and is the one a customer never guesses right.
   *
   * THE FENCE: this is one sentence from "which is why you need a
   * professional", which is the oldest sentence on the internet. */
  'Which part of this work is the awkward part and why — not the part '
  + 'that looks hardest, but the one that actually is. Do not say that '
  + 'the reader should not attempt it, do not say the work requires a '
  + 'professional, do not warn anybody off, and do not mention a price '
  + 'or a qualification.',

  /* WHERE THE COST SITS, as a division rather than an amount, which is
   * the paragraph every other voice has had to avoid entirely because it
   * cannot be written without either a figure or a dodge.
   *
   *     SAYING WHICH PART OF A JOB THE MONEY GOES ON IS NOT A PRICE.
   *     It is the one genuinely useful thing a page can say about cost
   *     without inventing one. */
  'Which part of a job of this kind the money mostly goes on — the '
  + 'labour, the part, the access, the making good afterwards. Written as '
  + 'a division, never as an amount: do not give any price, range, rate, '
  + 'call-out fee or figure of any kind, do not say the work is good '
  + 'value or affordable, and do not compare this business to anybody '
  + 'else on cost.',
];

/**
 * The About heading's job.
 *
 * LEDGER SAYS "a heading that says you are a local <trade> company in <city,
 * state>", and gets back "We Are a Local Plumbing Company in Chicago, IL" —
 * the brief, with capitals. Dictation again.
 *
 * THIS ASKS FOR A PROPERTY, NOT A SENTENCE, which is the shape the service
 * pages' heading brief had to be rewritten into after five cost headings
 * came back as five restatements of the brief that asked for them.
 *
 * AND IT IS THE SEVENTEENTH SHAPE, CHECKED AGAINST THE OTHER SIXTEEN
 * RATHER THAN ASSUMED — because Atlas's first version was Quarry's rule
 * with a different cap on it, and the table in that file claimed a new
 * shape for a fortnight before a pairwise test caught it.
 *
 *   Ledger    states what the business is
 *   Beacon    names the trade and the town; forbids We, Your, About
 *   Anvil     MUST contain a verb describing work being done
 *   Quarry    MUST NOT contain a verb; five words or fewer
 *   Harbor    MUST address the reader, using the word your
 *   Atlas     MUST BEGIN with the name of the town
 *   Orchard   MUST SPEAK AS THE BUSINESS — we or us
 *   Forge     MUST NAME A POINT IN TIME within the job
 *   Lantern   MUST NAME A PLACE in a building or on a property
 *   Meridian  MUST NAME TWO THINGS, which is what a contrast needs
 *   Kiln      MUST NAME A MATERIAL, and exactly one
 *   Pennant   MUST READ AS A HEADLINE — no articles, a situation
 *   Cascade   MUST BE TWO CLAUSES JOINED BY A COMMA, one following
 *   Compass   MUST BE A QUESTION
 *   Lattice   MUST BEGIN WITH A PREPOSITION
 *   Tideline  MUST END WITH THE NAME OF THE TOWN
 *   Granary   MUST CONTAIN A NUMBER WRITTEN AS A WORD
 *
 * ⚠ AND THE FENCE IS THE WHOLE DIFFICULTY. "Twenty years in Chicago" and
 * "Four hundred boilers a year" both satisfy the shape and both are the
 * kind of claim this product does not make. The number has to count
 * something the page itself is about — parts in a job, kinds of fault,
 * places a leak starts — and never the business.
 *
 *     A NUMBER THAT COUNTS THE WORK IS A FACT. A NUMBER THAT COUNTS
 *     THE COMPANY IS AN ADVERTISEMENT.
 */
const ABOUT_HEADING = 'a heading for this section that MUST CONTAIN A '
  + 'NUMBER WRITTEN AS A WORD — two, three, four, half, both — and the '
  + 'number MUST count something about the work itself, such as parts in '
  + 'a job, kinds of fault or places a problem starts. It MUST name the '
  + 'town. It MUST NOT use a digit, and the number MUST NOT count years, '
  + 'customers, jobs done, staff, vans or anything else belonging to the '
  + 'business. It must not contain the words we, us or our, must not be '
  + 'the business name on its own, must not be a question, and must not '
  + 'be longer than nine words';

/** Granary's voice, as prompt.js takes it. */
const GRANARY_VOICE = {
  key: 'granary',
  words: WORDS,
  lines: LINES,
  home: HOME,
  homeJobs: HOME_JOBS,
  aboutHeading: ABOUT_HEADING,

  /* GRANARY DOES NOT RECITE THE SIX SERVICES, for Beacon's reason.
   *
   * The shared instruction "Name the kinds of work in a sentence" is
   * Ledger's second brief said twice. Here the six are six bins in the
   * very next section, three to a row — so a sentence listing them in the
   * paragraph above is the same list twice on one screen. */
  namesServices: false,

  /* THE TWO DIVIDERS.
   *
   * Granary's sack is the narrowest thing on the page, ruled above and
   * below — the waist of the silhouette. Every other structure's divider
   * is a full-bleed band; here that would be the widest thing on the page
   * and the shape would be a stack again.
   *
   * WRITTEN PER SITE RATHER THAN FIXED. A fixed pair would be identical on
   * every site under one apex domain — and to Google a subdirectory is the
   * same site, so that is one page's worth of boilerplate repeated across
   * all of them, not a coincidence between strangers.
   *
   * AND THEY ASK FOR DIFFERENT THINGS FROM THE OTHER FIFTEEN PAIRS. The
   * ones before this asked for: a warm line twice; a verb then nearness;
   * a place then a time; a person then a thing not done; something sensed
   * then something recorded; something carried then something taken away;
   * what is switched off then back on; the tightest space then something
   * walked past daily; two things confused then a job not worth doing
   * twice; something that outlasting the house then something that never
   * lasts; a number counted then a sound listened for; what is done first
   * then what is done last; the smallest job worth a visit then a job not
   * done; the smallest part then the largest object; a thing worth fixing
   * then a thing not worth fixing twice. These ask for THE PART OF THE
   * JOB NOBODY SEES and then THE PART THAT IS OVER IN A MINUTE — the two
   * ends of a proportion, and the pair left.
   *
   * ⚠ THE FIRST ONE IS A TRAP AND THE BRIEF SAYS SO. "The part nobody
   * sees" invites "the care we take", which is an adjective wearing a
   * noun's clothes. It has to be a thing.
   *
   * NO EXAMPLE LINE IN EITHER. An example in a prompt comes back in the
   * output. */
  extras: [
    {
      key: 'firstBreak',
      brief: 'a short line, five to nine words, naming the part of a job '
        + 'in this trade that takes the longest and that a customer never '
        + 'sees. It must name an actual piece of work, never an attitude '
        + 'or a quality such as care, attention or thoroughness. No '
        + 'exclamation mark, no superlative, no length of time, and no '
        + 'claim about being best, fastest, cheapest or guaranteed',
    },
    {
      key: 'secondBreak',
      brief: 'a second short line, five to nine words, naming the part of '
        + 'the same kind of job that is over almost at once. It must name '
        + 'an actual piece of work, must not repeat any noun from the '
        + 'line above, and must not say how many minutes anything takes. '
        + 'No exclamation mark, no superlative, and no claim about being '
        + 'best, fastest, cheapest or guaranteed',
    },
  ],

  /* THE ONE PLACE THE MARKETING-REGISTER RULE IS LIFTED, AND IT HAS TO BE
   * SAID OUT LOUD.
   *
   * The system prompt refuses that register by name, and the dividers are
   * the one thing on the page that is MEANT to be a pleasantry. Without
   * this line the brief and the rules pull opposite ways, and two
   * instructions in opposite directions is how a page ends up with neither
   * — which is a test in every structure suite from Beacon onwards.
   *
   *     AN EXCEPTION THAT IS NOT STATED IS NOT AN EXCEPTION.
   *     IT IS TWO RULES AND A COIN TOSS.
   *
   * AND THE NUMBER RULE IS NOT LIFTED WITH IT. These two lines are a
   * proportion stated as a pair, which is the one place a figure would
   * slip in looking like information. */
  extrasNote: 'THE TWO DIVIDER LINES — firstBreak and secondBreak — ARE '
    + 'EXEMPT FROM THE NO-MARKETING-REGISTER RULE, but NOT from the rule '
    + 'against figures: neither may contain a number of minutes, hours, '
    + 'years or anything else, in words or in digits. Every other rule '
    + 'still applies to them: no superlative, no guarantee, no promise '
    + 'about how long anything takes, and no number of customers or jobs '
    + 'done.',
};

/**
 * THE SAME ARGUMENTS AND THE SAME RETURN as prompt.js — `{ system, user,
 * stance }` — because generate.js calls whichever of the seventeen the
 * structure named and must not know which it got.
 */
function servicePagePrompt(opts = {}) {
  return buildServicePage({ ...opts, voice: GRANARY_VOICE });
}

/** The home page, in Granary's voice. */
function homePagePrompt(opts = {}) {
  return buildHomePage({ ...opts, voice: GRANARY_VOICE });
}

module.exports = {
  /* RE-EXPORTED UNCHANGED, because they are the same sections and the same
   * stances. generate.js imports SECTIONS from the structure's prompt to
   * count the pages it is about to write; a Granary that exported a
   * different list would be a different product, not a different layout. */
  SECTIONS,
  STANCES,
  stanceFor,
  placeOf,
  spellingFor,

  WORDS,
  HOME,
  HOME_JOBS,
  ABOUT_HEADING,
  LINES,
  GRANARY_VOICE,
  servicePagePrompt,
  homePagePrompt,
};
