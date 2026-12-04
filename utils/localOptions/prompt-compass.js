// utils/localOptions/prompt-compass.js
//
// Compass's voice.
//
// WHY — Edwin, 20 November: thirteen more layouts. Compass is the
// fourteenth structure and the seventh of the thirteen. The rule Beacon
// set on 30 October still holds and this is the fourteenth file to inherit
// it.
//
// WHAT THIS FILE IS NOT
//
// It is not a copy of prompt.js or of the thirteen voices beside it.
// Everything in prompt.js which is not voice was paid for in measured
// runs: the no-invented-figures rule, the concrete-noun rule, the spelling
// rule that had to be STATED rather than derived, the heading brief that
// had to stop describing the heading it wanted because a description is a
// slower dictation, and the five section jobs.
//
//     A FOURTEENTH PROMPT FILE WOULD COPY ALL OF THAT, AND A COPY DRIFTS.
//
// WHAT COMPASS ACTUALLY CHANGES
//
//   length    650-800 words a page.
//   register  BOUNDED. Every claim is given its edge: what the work
//             covers, and where it stops.
//   weight    carried by the limits. Ledger leans on the formality of its
//             headings, Beacon on headings carrying the scan, Anvil on
//             verbs, Quarry on the symptom, Harbor on the first clause,
//             Atlas on each block standing alone, Orchard on sounding like
//             a person, Forge on order, Lantern on place, Meridian on the
//             distinction, Kiln on what things are made of, Pennant on
//             reading as a report, Cascade on what follows what. This
//             leans on where the work ends.
//
// ⚠ THE AXIS IS THE OPPOSITE OF EVERY MARKETING INSTINCT THERE IS, and
// that is why it is worth having. A trade site's default failure is to
// imply it does everything; the pages that actually earn a call are the
// ones that say what a job is NOT, because a reader can only trust a
// boundary they were told about.
//
// AND IT IS NOT MERIDIAN. Meridian's axis is the DISTINCTION — two things
// a customer confuses, held apart. This one is the EDGE of a single thing:
// how far it goes. One is about telling two jobs apart, the other about
// where one job stops.
//
//     WHICH OF THESE TWO IS IT, versus HOW FAR DOES THIS ONE GO.
//
// AND THE REGISTER IS THE ONE THE LAYOUT ASKS FOR. A compass is an
// instrument for knowing where you are and where a thing lies; a page set
// against a gutter of bearings, claiming everything, is a chart with no
// coastline on it.
//
//   node test-local-options-compass.js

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

/** Compass's length. */
const WORDS = { min: 650, max: 800 };

/**
 * The lines added to the system prompt, and nothing else is touched.
 *
 * WRITTEN AS RULES ABOUT SENTENCES, NOT AS AN ADJECTIVE. "Be precise" is
 * the kind of instruction that competes with twenty others and loses — the
 * same failure the spelling line had before it was made explicit.
 *
 * NO EXAMPLE SENTENCES IN HERE. An example in a prompt comes back in the
 * output; that is the lesson the heading brief in prompt.js records.
 *
 * THE EDGE RULE IS THE TEETH. "Say what is included" produces a list of
 * everything, which is what the page would have said anyway. Requiring
 * each section to name one thing it does NOT cover is what makes the
 * boundary real — and it is checkable by a reader, which an adjective is
 * not.
 *
 * ⚠ AND THE SECOND RULE IS THE FENCE ROUND THE FIRST. A page told to name
 * what it does not do, and nothing else, writes "we don't cut corners" —
 * a boast wearing a limit's clothes. The exclusion has to be a real kind
 * of work that a real reader might have wanted.
 */
const LINES = [
  'HOW THIS PAGE IS WRITTEN — these are in addition to the rules above, '
  + 'and they do not replace any of them:',
  '',
  '- GIVE EVERY CLAIM ITS EDGE. Each section must say what the work '
  + 'covers and, somewhere in it, name one thing it does not.',
  '- An exclusion must be a real kind of work somebody might have wanted '
  + 'done. Never write a false limit like not cutting corners or not '
  + 'rushing, which is a boast with the word not in it.',
  '- Do not say the business handles everything, anything, any job or all '
  + 'types of work.',
  '- Do not use these words at all: utilise, leverage, ensure, facilitate, '
  + 'comprehensive, seamless, cutting-edge, state-of-the-art, bespoke, '
  + 'robust, holistic, full-service, one-stop.',
  '- Where something is outside the work, say so plainly and move on. Do '
  + 'not apologise for it, do not explain it at length, and do not '
  + 'recommend anybody else.',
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
const HOME = { sub: [14, 23], about: [24, 38] };

/**
 * What Compass's three home-page paragraphs are about.
 *
 * FOURTEEN SETS OF SUBJECTS NOW, AND THEY HAVE TO STAY FOURTEEN.
 * Forty-two briefs across the set, and the only way a forty-third is new
 * is by being checked against the forty-two — which is how Atlas's first
 * draft was caught repeating Quarry's.
 *
 * ALL THREE ARE ABOUT AN EDGE, which is what makes them Compass's. Where
 * the work stops in a building, where it stops on a map, and where it
 * stops in a job. Nothing in the set is about a limit.
 */
const HOME_JOBS = [
  /* WHERE THE WORK STOPS IN A BUILDING, which is a boundary rather than a
   * place and is what keeps it clear of Lantern. Lantern's briefs are
   * about WHERE a job happens; this is about the point past which it is
   * somebody else's.
   *
   * THE GUARD IS AGAINST A DISCLAIMER. A paragraph about limits can turn
   * into terms and conditions in one sentence, and nobody reads those on
   * a home page. */
  'Where this trade’s work stops inside a building and something else '
  + 'begins — the fitting, the meter, the wall, the point past which it '
  + 'belongs to a utility, a landlord or another trade. Written as plain '
  + 'description, not as a disclaimer: do not use the words liability, '
  + 'responsibility, policy or terms, do not blame anybody for what is on '
  + 'the other side of that line, and do not give a price. Name the towns '
  + 'covered once, in the last sentence, without making them the subject.',

  /* WHERE THE WORK STOPS ON A MAP, which every structure gestures at with
   * its list of towns and none of them has ever made the subject of a
   * paragraph.
   *
   * ⚠ AND THE FENCE IS THE ONE THIS PRODUCT NEEDS MOST. "We cover
   * anywhere" is the exact sentence this voice exists to prevent, and a
   * brief about coverage will produce it unless told not to. */
  'How far the work reaches and what decides it — distance, traffic, the '
  + 'size of the job, whether a return visit is likely. Do not say the '
  + 'business covers everywhere or any distance, do not promise to travel '
  + 'to a place that was not listed, do not state a mileage or a '
  + 'travelling charge, and do not say how quickly anybody can get '
  + 'anywhere.',

  /* WHERE THE WORK STOPS IN A JOB — the part of the problem this trade
   * does not take on, and why. The most useful of the three to an actual
   * customer and the one most likely to turn into criticism of other
   * trades, so that is fenced by name. */
  'What this trade hands on rather than doing itself once a job reaches a '
  + 'certain point — the specialist, the inspection, the piece of work '
  + 'that needs a different licence or a different machine. Written as '
  + 'where the work ends, not as what anybody else is like: do not '
  + 'criticise or praise any other trade or company, do not recommend '
  + 'anybody by name, do not say this business could do it if it wanted '
  + 'to, and do not mention a price or a guarantee.',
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
 * AND IT IS THE FOURTEENTH SHAPE, CHECKED AGAINST THE OTHER THIRTEEN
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
 *
 * ⚠ AND THE LAST ONE IS THE CLEANEST DISTINCTION IN THE WHOLE TABLE,
 * because nine of the thirteen above it forbid a question BY NAME and the
 * other four never produce one. The shape is not merely unused; it is the
 * one shape every other voice was explicitly told to avoid.
 *
 *     THE SET HAD THIRTEEN WAYS OF NOT ASKING. THE FOURTEENTH ASKS.
 *
 * AND IT IS THE RIGHT ONE FOR THIS AXIS. A page about where the work stops
 * is answering a question the reader already has, and a heading that asks
 * it out loud is the only kind that cannot be mistaken for a slogan.
 *
 * THE FENCE IS AGAINST THE EMPTY QUESTION. "Looking for a plumber in
 * Chicago?" is a question in form and an advertisement in fact, and it is
 * what this brief gets back unless it forbids it.
 */
const ABOUT_HEADING = 'a heading for this section, written as A DIRECT '
  + 'QUESTION ending in a question mark — a question a customer would '
  + 'actually type or ask on the phone. It MUST name the town. It MUST NOT '
  + 'be a question whose answer is obviously yes, must not ask whether the '
  + 'reader is looking for, needs, wants or is searching for anything, '
  + 'must not contain the words we, us or our, must not be the business '
  + 'name with a question mark after it, and must not be longer than '
  + 'twelve words';

/** Compass's voice, as prompt.js takes it. */
const COMPASS_VOICE = {
  key: 'compass',
  words: WORDS,
  lines: LINES,
  home: HOME,
  homeJobs: HOME_JOBS,
  aboutHeading: ABOUT_HEADING,

  /* COMPASS DOES NOT RECITE THE SIX SERVICES, for Beacon's reason.
   *
   * The shared instruction "Name the kinds of work in a sentence" is
   * Ledger's second brief said twice. Here the six are a definition list
   * in the very next card, each with its name and its meaning — so a
   * sentence listing them in the paragraph above is the same list twice on
   * one screen. */
  namesServices: false,

  /* THE TWO DIVIDERS.
   *
   * Compass's bearing is a band of plum across the full width, outside the
   * gutter grid — a line drawn across the chart rather than a section of
   * it.
   *
   * WRITTEN PER SITE RATHER THAN FIXED. A fixed pair would be identical on
   * every site under one apex domain — and to Google a subdirectory is the
   * same site, so that is one page's worth of boilerplate repeated across
   * all of them, not a coincidence between strangers.
   *
   * AND THEY ASK FOR DIFFERENT THINGS FROM THE OTHER TWELVE PAIRS.
   * Beacon's both ask for a short warm line; Anvil's for a verb then
   * nearness; Quarry's for a place then a time; Harbor's for a person then
   * a thing not done; Atlas's for something sensed then something
   * recorded; Orchard's for something carried then something taken away;
   * Forge's for what is switched off then back on; Lantern's for the
   * tightest space then something walked past daily; Meridian's for two
   * things confused then a job not worth doing twice; Kiln's for something
   * that outlasts the house then something that never lasts; Pennant's for
   * a number counted then a sound listened for; Cascade's for what is done
   * first then what is done last. These ask for THE SMALLEST JOB WORTH A
   * VISIT and then THE THING MOST OFTEN ASKED FOR THAT IS NOT DONE — both
   * ends of the boundary, which is the pair this voice is for and the pair
   * left.
   *
   * ⚠ THE SECOND ONE IS THE ONLY DIVIDER IN THE SET THAT IS ALLOWED TO BE
   * A NEGATIVE, and that is deliberate rather than an oversight. On every
   * other structure a band across the page saying what is not done would
   * be a strange thing to put there. On this one it is the structure's
   * whole argument in nine words.
   *
   * NO EXAMPLE LINE IN EITHER. An example in a prompt comes back in the
   * output. */
  extras: [
    {
      key: 'firstBreak',
      brief: 'a short line, five to nine words, naming the smallest job in '
        + 'this trade that is still worth a visit. It must name an actual '
        + 'job, not a feeling about small jobs. No exclamation mark, no '
        + 'superlative, no price, and no claim about being best, fastest, '
        + 'cheapest or guaranteed',
    },
    {
      key: 'secondBreak',
      brief: 'a second short line, five to nine words, naming one kind of '
        + 'work people often ask this trade for that it does not do. It '
        + 'must be a real kind of work, never a false limit like not '
        + 'cutting corners, and it must not repeat any noun from the line '
        + 'above. Do not apologise for it, do not recommend anybody else, '
        + 'and no exclamation mark or superlative',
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
   * AND THE SECOND HALF IS THIS VOICE'S OWN. The body rule says to name an
   * exclusion inside each section; the second divider IS an exclusion and
   * nothing else, so it is excused that rule rather than made to carry a
   * limit inside a limit. */
  extrasNote: 'THE TWO DIVIDER LINES — firstBreak and secondBreak — ARE '
    + 'EXEMPT FROM THE NO-MARKETING-REGISTER RULE, and the second one is '
    + 'itself an exclusion, so it does not also have to name one. Every '
    + 'other rule still applies to them: no superlative, no guarantee, no '
    + 'promise about how long anything takes, and no number of years, '
    + 'customers or jobs done.',
};

/**
 * THE SAME ARGUMENTS AND THE SAME RETURN as prompt.js — `{ system, user,
 * stance }` — because generate.js calls whichever of the fourteen the
 * structure named and must not know which it got.
 */
function servicePagePrompt(opts = {}) {
  return buildServicePage({ ...opts, voice: COMPASS_VOICE });
}

/** The home page, in Compass's voice. */
function homePagePrompt(opts = {}) {
  return buildHomePage({ ...opts, voice: COMPASS_VOICE });
}

module.exports = {
  /* RE-EXPORTED UNCHANGED, because they are the same sections and the same
   * stances. generate.js imports SECTIONS from the structure's prompt to
   * count the pages it is about to write; a Compass that exported a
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
  COMPASS_VOICE,
  servicePagePrompt,
  homePagePrompt,
};
