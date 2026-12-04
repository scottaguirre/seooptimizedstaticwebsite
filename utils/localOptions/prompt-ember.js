// utils/localOptions/prompt-ember.js
//
// Ember's voice.
//
// WHY — Edwin, 20 November: thirteen more layouts. Ember is the
// eighteenth structure and the eleventh of the thirteen. The rule Beacon
// set on 30 October still holds and this is the eighteenth file to
// inherit it.
//
// WHAT THIS FILE IS NOT
//
// It is not a copy of prompt.js or of the seventeen voices beside it.
// Everything in prompt.js which is not voice was paid for in measured
// runs: the no-invented-figures rule, the concrete-noun rule, the
// spelling rule that had to be STATED rather than derived, the heading
// brief that had to stop describing the heading it wanted because a
// description is a slower dictation, and the five section jobs.
//
//     AN EIGHTEENTH PROMPT FILE WOULD COPY ALL OF THAT, AND A COPY
//     DRIFTS.
//
// WHAT EMBER ACTUALLY CHANGES
//
//   length    750-900 words a page.
//   register  UNCERTAIN, HONESTLY. The page says what cannot be known
//             until somebody has opened the thing up, and says it
//             plainly instead of writing round it.
//   weight    carried by what the page admits. Every other voice tells
//             the reader something; this one is the only one whose job
//             includes telling them what nobody can tell them yet.
//
// ⚠ THIS IS THE AXIS MOST LIKELY TO PRODUCE A WORSE PAGE IF IT IS DONE
// BADLY, AND THAT IS WHY IT IS WORTH HAVING. "It depends" is not honesty,
// it is a shrug — and a page of shrugs tells a reader less than a page of
// confident nonsense while feeling more virtuous.
//
//     AN HONEST UNCERTAINTY NAMES THE THING THAT IS UNKNOWN, SAYS WHAT
//     WOULD SETTLE IT, AND SAYS WHAT IS KNOWN ANYWAY. A dishonest one
//     says "every job is different" and stops.
//
// So the rules below do not ask for hedging. They ask for a NAMED
// unknown, the thing that resolves it, and — in the same paragraph —
// whatever is true regardless.
//
// AND IT IS NOT COMPASS. Compass's axis is where the work STOPS: a
// boundary around what is offered, which is a thing the business knows
// perfectly well. This is about what the business genuinely does not know
// yet, which is a different sentence and a harder one.
//
// AND THE REGISTER IS THE ONE THE LAYOUT ASKS FOR. The page is dark and
// the words close around the picture rather than sitting under it; a
// voice full of confident claims, set on that page, reads as a brochure
// printed on black.
//
//   node test-local-options-ember.js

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

/** Ember's length. */
const WORDS = { min: 750, max: 900 };

/**
 * The lines added to the system prompt, and nothing else is touched.
 *
 * WRITTEN AS RULES ABOUT SENTENCES, NOT AS AN ADJECTIVE. "Be honest" is
 * the kind of instruction that competes with twenty others and loses.
 *
 * NO EXAMPLE SENTENCES IN HERE. An example in a prompt comes back in the
 * output; that is the lesson the heading brief in prompt.js records.
 *
 * ⚠ THE THREE-PART RULE IS THE TEETH AND IT HAS TO BE THREE PARTS. Ask
 * for uncertainty and you get "every job is different". Ask for the
 * unknown, what settles it, and what is true anyway, and you get a
 * paragraph that is more useful than a confident one would have been.
 */
const LINES = [
  'HOW THIS PAGE IS WRITTEN — these are in addition to the rules above, '
  + 'and they do not replace any of them:',
  '',
  '- WHERE SOMETHING CANNOT BE KNOWN IN ADVANCE, SAY SO IN THREE PARTS: '
  + 'name the thing that is unknown, say what would settle it, and say '
  + 'what is true whatever the answer turns out to be.',
  '- Never write that every job is different, that it depends, or that '
  + 'no two are the same, and stop there. An unknown with no name is a '
  + 'shrug.',
  '- Do not use these words at all: utilise, leverage, ensure, '
  + 'facilitate, comprehensive, seamless, cutting-edge, state-of-the-art, '
  + 'bespoke, robust, holistic.',
  '- Do not turn an unknown into a worry. Say what is not yet known '
  + 'without suggesting it is likely to be bad, and never use the words '
  + 'worst, serious, dangerous or nightmare.',
  '- Where something IS known, say it plainly. A page that hedges '
  + 'everything has told the reader nothing.',
  '- Paragraphs of three to four sentences.',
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
const HOME = { sub: [18, 28], about: [32, 46] };

/**
 * What Ember's three home-page paragraphs are about.
 *
 * EIGHTEEN SETS OF SUBJECTS NOW, AND THEY HAVE TO STAY EIGHTEEN.
 * Fifty-four briefs across the set, and the only way a fifty-fifth is new
 * is by being checked against the fifty-four — which is how Atlas's first
 * draft was caught repeating Quarry's.
 *
 * ALL THREE ARE AN UNKNOWN WITH A NAME, which is what makes them
 * Ember's: what the first visit is for, what two identical-looking jobs
 * turn out to be, and what the trade is often wrong about before it
 * looks.
 */
const HOME_JOBS = [
  /* WHAT A FIRST VISIT IS ACTUALLY FOR, which is the most honest thing a
   * trade page can say and which nothing in fifty-four touches.
   *
   * THE FENCE IS THE PRICE OF THE VISIT. A paragraph about what a first
   * visit is for will say whether it is free unless told not to, and
   * that is a commercial term this product does not set. */
  'What the first visit in this trade is genuinely for, and what can and '
  + 'cannot be told before it — what gets looked at, what gets opened, '
  + 'what stays unknown until it is. Do not say whether a visit is free '
  + 'or chargeable, do not give any price or call-out fee, do not promise '
  + 'how long it takes, and do not say anything is likely to be serious. '
  + 'Name the towns covered once, in the last sentence, without making '
  + 'them the subject.',

  /* TWO JOBS THAT LOOK THE SAME AND ARE NOT, which is the uncertainty a
   * customer actually experiences.
   *
   * ⚠ AND IT IS ONE SENTENCE FROM MERIDIAN, which holds two things
   * apart on purpose. The difference is the direction: Meridian
   * distinguishes two things the customer can tell apart once it is
   * explained; this is about two that look identical and stay that way
   * until somebody opens them. The brief says so. */
  'Two jobs in this trade that look identical from the outside and turn '
  + 'out to be different work — not two things a customer confuses, but '
  + 'two that genuinely cannot be told apart until somebody has looked. '
  + 'Say what finally distinguishes them. Do not say which is more '
  + 'common, do not say which is worse, do not give a price for either, '
  + 'and do not suggest the reader’s own is one or the other.',

  /* WHAT THE TRADE ITSELF GUESSES WRONG, which is the most disarming
   * paragraph available to a trade site and the one no other voice could
   * carry.
   *
   * THE FENCE: this must not become a boast about being more careful
   * than other people, which is the exact shape it collapses into. */
  'Something people in this trade often expect to find and then do not, '
  + 'or the other way round — a first guess that turns out wrong often '
  + 'enough to be worth mentioning. Written as a fact about the work, not '
  + 'as a claim about this business: do not say this business guesses '
  + 'better, is more careful or checks more thoroughly than anybody else, '
  + 'do not criticise any other trade, and do not mention a price or a '
  + 'guarantee.',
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
 * AND IT IS THE EIGHTEENTH SHAPE, CHECKED AGAINST THE OTHER SEVENTEEN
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
 *   Ember     MUST BE IN THE PASSIVE VOICE
 *
 * ⚠ ANVIL IS THE MIRROR AND THAT IS THE POINT. Anvil's heading must
 * contain an active verb describing work being done — somebody doing
 * something. This one must be passive: something being done, with the
 * doer left out. The two cannot both be satisfied by one heading, which
 * is the cleanest kind of difference there is.
 *
 * AND IT IS THE RIGHT SHAPE FOR THIS AXIS. The passive is the grammar of
 * a thing whose agent is not yet known, which is what this whole voice is
 * about.
 */
const ABOUT_HEADING = 'a heading for this section that MUST BE IN THE '
  + 'PASSIVE VOICE — something being done or found, with no person doing '
  + 'it named. It MUST name the town. It MUST NOT contain the words we, '
  + 'us or our, must not be the business name on its own, must not be a '
  + 'question, must not use the word by, and must not be longer than ten '
  + 'words';

/** Ember's voice, as prompt.js takes it. */
const EMBER_VOICE = {
  key: 'ember',
  words: WORDS,
  lines: LINES,
  home: HOME,
  homeJobs: HOME_JOBS,
  aboutHeading: ABOUT_HEADING,

  /* EMBER DOES NOT RECITE THE SIX SERVICES, for Beacon's reason.
   *
   * The shared instruction "Name the kinds of work in a sentence" is
   * Ledger's second brief said twice. Here the six are six panels in the
   * very next section — so a sentence listing them in the paragraph
   * above is the same list twice on one screen. */
  namesServices: false,

  /* THE TWO DIVIDERS.
   *
   * Ember's soot is a band of banked rose across a dark page, the one
   * fully saturated thing on it.
   *
   * WRITTEN PER SITE RATHER THAN FIXED. A fixed pair would be identical on
   * every site under one apex domain — and to Google a subdirectory is the
   * same site, so that is one page's worth of boilerplate repeated across
   * all of them, not a coincidence between strangers.
   *
   * AND THEY ASK FOR DIFFERENT THINGS FROM THE OTHER SIXTEEN PAIRS. The
   * ones before this asked for: a warm line twice; a verb then nearness;
   * a place then a time; a person then a thing not done; something sensed
   * then something recorded; something carried then something taken away;
   * what is switched off then back on; the tightest space then something
   * walked past daily; two things confused then a job not worth doing
   * twice; something that outlasts the house then something that never
   * lasts; a number counted then a sound listened for; what is done first
   * then what is done last; the smallest job worth a visit then a job not
   * done; the smallest part then the largest object; a thing worth fixing
   * then a thing not worth fixing twice; the longest part of a job then
   * the shortest. These ask for SOMETHING THAT IS NEVER OBVIOUS FROM THE
   * OUTSIDE and then SOMETHING THAT ALWAYS IS — the two sides of this
   * voice's own question, and the pair left.
   *
   * NO EXAMPLE LINE IN EITHER. An example in a prompt comes back in the
   * output. */
  extras: [
    {
      key: 'firstBreak',
      brief: 'a short line, five to nine words, naming one thing in this '
        + 'trade that can never be judged from the outside. It must name '
        + 'the actual thing rather than saying that things are hard to '
        + 'judge. No exclamation mark, no superlative, no price, and no '
        + 'claim about being best, fastest, cheapest or guaranteed',
    },
    {
      key: 'secondBreak',
      brief: 'a second short line, five to nine words, naming one thing '
        + 'in this trade that is obvious the moment anybody looks. It '
        + 'must not repeat any noun from the line above, and it must not '
        + 'suggest the reader has it. No exclamation mark, no '
        + 'superlative, and no claim about being best, fastest, cheapest '
        + 'or guaranteed',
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
   * AND THE THREE-PART RULE IS LIFTED TOO, BECAUSE IT CANNOT BE OBEYED IN
   * NINE WORDS. A strapline naming something that cannot be judged from
   * outside has no room to also say what would settle it; demanding that
   * would produce a line that does neither. */
  extrasNote: 'THE TWO DIVIDER LINES — firstBreak and secondBreak — ARE '
    + 'EXEMPT FROM THE NO-MARKETING-REGISTER RULE, and they are also '
    + 'exempt from the rule about saying what would settle an unknown, '
    + 'which cannot be done in nine words. They are NOT exempt from the '
    + 'rule against turning an unknown into a worry. Every other rule '
    + 'still applies: no superlative, no guarantee, no promise about how '
    + 'long anything takes, and no number of years, customers or jobs '
    + 'done.',
};

/**
 * THE SAME ARGUMENTS AND THE SAME RETURN as prompt.js — `{ system, user,
 * stance }` — because generate.js calls whichever of the eighteen the
 * structure named and must not know which it got.
 */
function servicePagePrompt(opts = {}) {
  return buildServicePage({ ...opts, voice: EMBER_VOICE });
}

/** The home page, in Ember's voice. */
function homePagePrompt(opts = {}) {
  return buildHomePage({ ...opts, voice: EMBER_VOICE });
}

module.exports = {
  /* RE-EXPORTED UNCHANGED, because they are the same sections and the same
   * stances. generate.js imports SECTIONS from the structure's prompt to
   * count the pages it is about to write; an Ember that exported a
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
  EMBER_VOICE,
  servicePagePrompt,
  homePagePrompt,
};
