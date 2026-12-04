// utils/localOptions/prompt-lattice.js
//
// Lattice's voice.
//
// WHY — Edwin, 20 November: thirteen more layouts. Lattice is the
// fifteenth structure and the eighth of the thirteen. The rule Beacon set
// on 30 October still holds and this is the fifteenth file to inherit it.
//
// WHAT THIS FILE IS NOT
//
// It is not a copy of prompt.js or of the fourteen voices beside it.
// Everything in prompt.js which is not voice was paid for in measured
// runs: the no-invented-figures rule, the concrete-noun rule, the spelling
// rule that had to be STATED rather than derived, the heading brief that
// had to stop describing the heading it wanted because a description is a
// slower dictation, and the five section jobs.
//
//     A FIFTEENTH PROMPT FILE WOULD COPY ALL OF THAT, AND A COPY DRIFTS.
//
// WHAT LATTICE ACTUALLY CHANGES
//
//   length    690-850 words a page.
//   register  WOVEN. Nothing general is allowed to stand on its own:
//             every claim is crossed with a particular.
//   weight    carried by the crossings. Ledger leans on the formality of
//             its headings, Beacon on headings carrying the scan, Anvil
//             on verbs, Quarry on the symptom, Harbor on the first
//             clause, Atlas on each block standing alone, Orchard on
//             sounding like a person, Forge on order, Lantern on place,
//             Meridian on the distinction, Kiln on what things are made
//             of, Pennant on reading as a report, Cascade on what follows
//             what, Compass on where the work stops. This leans on never
//             saying a general thing without a particular one beside it.
//
// ⚠ THIS IS A DISCIPLINE RATHER THAN A TOPIC, AND IT IS THE FIRST OF
// THOSE. Thirteen of the fourteen voices change WHAT the page is about;
// Cascade changes how the paragraphs join. This one changes what a
// sentence is allowed to be on its own, which is the thing that separates
// copy somebody wrote about this trade from copy anybody could have
// written about any trade.
//
//     "WE USE QUALITY PARTS" IS TRUE OF EVERY BUSINESS IN THE WORLD AND
//     THEREFORE ABOUT NONE OF THEM. The cure is not a better adjective.
//     It is a brass compression fitting.
//
// AND IT IS NOT COMPASS. Compass's rule is that each section must name
// something the work does NOT cover — a boundary. This one is that no
// general statement may stand alone — a texture. A page can be perfectly
// bounded and still be made entirely of generalities.
//
// AND THE REGISTER IS THE ONE THE LAYOUT ASKS FOR. The page is a weave of
// general and particular in the same way the sheet is a weave of wide
// cells and paired ones; prose that is all one or all the other, set in a
// lattice, is a grid with nothing crossing in it.
//
//   node test-local-options-lattice.js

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

/** Lattice's length. */
const WORDS = { min: 690, max: 850 };

/**
 * The lines added to the system prompt, and nothing else is touched.
 *
 * WRITTEN AS RULES ABOUT SENTENCES, NOT AS AN ADJECTIVE. "Be specific" is
 * the kind of instruction that competes with twenty others and loses — the
 * same failure the spelling line had before it was made explicit.
 *
 * NO EXAMPLE SENTENCES IN HERE. An example in a prompt comes back in the
 * output; that is the lesson the heading brief in prompt.js records.
 *
 * THE CROSSING RULE IS THE TEETH, AND IT IS COUNTABLE. "Give examples"
 * produces one example in the first paragraph and none after it. Naming
 * the unit — every paragraph — is what makes it a rule a reader can check
 * rather than an instruction the model can feel it has satisfied.
 *
 * ⚠ AND THE SECOND RULE IS THE FENCE ROUND THE FIRST, WHICH THIS VOICE
 * NEEDS MORE THAN ANY OTHER. A page told to be specific, and nothing
 * else, invents: a percentage, a number of years, a customer called
 * Margaret in Oak Park. prompt.js already forbids invented figures; this
 * adds the two kinds of particular that are not figures and are just as
 * invented.
 */
const LINES = [
  'HOW THIS PAGE IS WRITTEN — these are in addition to the rules above, '
  + 'and they do not replace any of them:',
  '',
  '- CROSS EVERY GENERAL STATEMENT WITH A PARTICULAR ONE. Each paragraph '
  + 'must name at least one specific thing: a part, a fitting, a room, a '
  + 'tool, a material, a sound, a place in a building.',
  '- The particular must be something true of this kind of work in '
  + 'general. Never invent a customer, a named person, a street, a past '
  + 'job, a date or a measurement.',
  '- Do not describe the work with adjectives that would be true of any '
  + 'business. Quality, professional, reliable, experienced, trusted and '
  + 'friendly are banned outright.',
  '- Do not use these words at all: utilise, leverage, ensure, facilitate, '
  + 'comprehensive, seamless, cutting-edge, state-of-the-art, bespoke, '
  + 'robust, holistic.',
  '- If a sentence would still be true with the name of any other trade '
  + 'put into it, it is not finished.',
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
const HOME = { sub: [16, 25], about: [28, 42] };

/**
 * What Lattice's three home-page paragraphs are about.
 *
 * FIFTEEN SETS OF SUBJECTS NOW, AND THEY HAVE TO STAY FIFTEEN. Forty-five
 * briefs across the set, and the only way a forty-sixth is new is by being
 * checked against the forty-five — which is how Atlas's first draft was
 * caught repeating Quarry's.
 *
 * ALL THREE NAME A CLASS OF PARTICULAR, which is what makes them
 * Lattice's. Not a topic to write about, but a kind of concrete thing the
 * paragraph has to be built out of: what is carried, what is touched,
 * what is left behind.
 */
const HOME_JOBS = [
  /* WHAT IS IN THE VAN, which is the most concrete question that can be
   * asked about a trade and which nothing in forty-five touches. Orchard
   * has a divider about something carried; no brief in the set is about
   * the kit.
   *
   * THE FENCE IS AGAINST A SHOPPING LIST. Fifteen part names in a row is
   * specific and unreadable, which is the failure mode of this voice. */
  'What a van in this trade carries as a matter of course, and what has '
  + 'to be fetched — the few things that are always on board, and the one '
  + 'or two that are not. Name real parts and tools, but write it as '
  + 'prose rather than a list: no more than four or five things named in '
  + 'the whole paragraph. Do not name a brand, do not give a price, and '
  + 'do not say the kit is better than anybody else’s. Name the towns '
  + 'covered once, in the last sentence, without making them the subject.',

  /* WHAT GETS TOUCHED, which is the particular nobody thinks to write
   * down: the surfaces, fixtures and household things a job involves
   * handling. Lantern names where a job happens; this names what is in
   * the hands.
   *
   * AND IT IS ONE SENTENCE FROM "we treat your home with respect", which
   * is the exact adjective-soup this voice exists to prevent. */
  'What a job of this kind involves touching and moving in somebody’s '
  + 'home — the cupboard that has to be emptied, the floor that gets '
  + 'covered, the fitting that comes off first. Written as what the work '
  + 'actually involves: do not say the home is treated with care, '
  + 'respect or as if it were our own, do not promise to leave anything '
  + 'spotless, and do not give a price or a timescale.',

  /* WHAT IS LEFT BEHIND AFTERWARDS — the old part, the packaging, the
   * paperwork, the offcut. The end of a job expressed entirely as
   * objects, which no brief in the set does.
   *
   * THE FENCE: this is one sentence from a disposal promise, which is a
   * service commitment and not this paragraph's to make. */
  'What is left over at the end of a job like this and what becomes of '
  + 'it — the part that came out, the offcut, the packaging, the piece of '
  + 'paper. Written as what the work produces, not as a promise about '
  + 'tidying up: do not promise to remove or recycle anything, do not say '
  + 'the site is left clean, do not mention a price, and do not claim '
  + 'anything about being greener or more careful than anybody else.',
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
 * AND IT IS THE FIFTEENTH SHAPE, CHECKED AGAINST THE OTHER FOURTEEN RATHER
 * THAN ASSUMED — because Atlas's first version was Quarry's rule with a
 * different cap on it, and the table in that file claimed a new shape for a
 * fortnight before a pairwise test caught it.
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
 *
 * ⚠ ATLAS IS THE COLLISION RISK AND IT IS FENCED BY NAME. Atlas's rule is
 * that the heading begins with the town, and "In Chicago, the old lead
 * runs..." begins with a preposition AND with the town one word later —
 * which satisfies both briefs and makes this one Atlas's with an extra
 * word. So the town may not be the first thing after the preposition.
 *
 * AND IT IS THE RIGHT SHAPE FOR THIS AXIS. A preposition cannot start a
 * sentence without something concrete following it: under, behind, after,
 * between, without. The grammar drags a particular in before the heading
 * has finished its second word.
 */
const ABOUT_HEADING = 'a heading for this section that MUST BEGIN WITH A '
  + 'PREPOSITION — a word like under, behind, between, after, without, '
  + 'along, beneath or past — followed by something concrete. It MUST '
  + 'name the town, but the town MUST NOT be the first thing after the '
  + 'preposition. It MUST NOT begin with in or at, must not contain the '
  + 'words we, us or our, must not be the business name on its own, must '
  + 'not be a question, and must not be longer than ten words';

/** Lattice's voice, as prompt.js takes it. */
const LATTICE_VOICE = {
  key: 'lattice',
  words: WORDS,
  lines: LINES,
  home: HOME,
  homeJobs: HOME_JOBS,
  aboutHeading: ABOUT_HEADING,

  /* LATTICE DOES NOT RECITE THE SIX SERVICES, for Beacon's reason.
   *
   * The shared instruction "Name the kinds of work in a sentence" is
   * Ledger's second brief said twice. Here the six are a lattice of their
   * own inside the very next cell, each with its name and its line — so a
   * sentence listing them in the paragraph above is the same list twice
   * on one screen. */
  namesServices: false,

  /* THE TWO DIVIDERS.
   *
   * Lattice's weft is a full-width cell in the blue, inside the weave
   * rather than laid across it — a thread in the sheet, which is why it
   * carries the same hairlines as everything else.
   *
   * WRITTEN PER SITE RATHER THAN FIXED. A fixed pair would be identical on
   * every site under one apex domain — and to Google a subdirectory is the
   * same site, so that is one page's worth of boilerplate repeated across
   * all of them, not a coincidence between strangers.
   *
   * AND THEY ASK FOR DIFFERENT THINGS FROM THE OTHER THIRTEEN PAIRS.
   * Beacon's both ask for a short warm line; Anvil's for a verb then
   * nearness; Quarry's for a place then a time; Harbor's for a person then
   * a thing not done; Atlas's for something sensed then something
   * recorded; Orchard's for something carried then something taken away;
   * Forge's for what is switched off then back on; Lantern's for the
   * tightest space then something walked past daily; Meridian's for two
   * things confused then a job not worth doing twice; Kiln's for something
   * that outlasts the house then something that never lasts; Pennant's for
   * a number counted then a sound listened for; Cascade's for what is done
   * first then what is done last; Compass's for the smallest job worth a
   * visit then a job not done. These ask for THE SMALLEST PART IN THE VAN
   * and then THE LARGEST THING THAT FITS THROUGH A DOOR — two objects at
   * opposite ends of a scale, which is this voice's whole argument in two
   * lines and the pair left.
   *
   * NO EXAMPLE LINE IN EITHER. An example in a prompt comes back in the
   * output. */
  extras: [
    {
      key: 'firstBreak',
      brief: 'a short line, five to nine words, naming the smallest part '
        + 'this trade carries and what it does. It must be a real part '
        + 'with a real name, never a brand. No exclamation mark, no '
        + 'superlative, no price, and no claim about being best, fastest, '
        + 'cheapest or guaranteed',
    },
    {
      key: 'secondBreak',
      brief: 'a second short line, five to nine words, naming the largest '
        + 'thing this trade has to get through an ordinary doorway. It '
        + 'must be a real object, it must not repeat any noun from the '
        + 'line above, and it must not be a vehicle. No exclamation mark, '
        + 'no superlative, and no claim about being best, fastest, '
        + 'cheapest or guaranteed',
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
   * AND THE SECOND HALF IS THIS VOICE'S OWN, inverted from every other
   * one. Elsewhere the dividers are excused a rule; here they are held to
   * it harder than the body is. A nine-word line whose whole job is to
   * name one object cannot be allowed a single general word, because
   * there is no second sentence to cross it with. */
  extrasNote: 'THE TWO DIVIDER LINES — firstBreak and secondBreak — ARE '
    + 'EXEMPT FROM THE NO-MARKETING-REGISTER RULE, but NOT from the rule '
    + 'about naming particulars: each one must name a real object and '
    + 'nothing else. Every other rule still applies to them: no '
    + 'superlative, no guarantee, no promise about how long anything '
    + 'takes, and no number of years, customers or jobs done.',
};

/**
 * THE SAME ARGUMENTS AND THE SAME RETURN as prompt.js — `{ system, user,
 * stance }` — because generate.js calls whichever of the fifteen the
 * structure named and must not know which it got.
 */
function servicePagePrompt(opts = {}) {
  return buildServicePage({ ...opts, voice: LATTICE_VOICE });
}

/** The home page, in Lattice's voice. */
function homePagePrompt(opts = {}) {
  return buildHomePage({ ...opts, voice: LATTICE_VOICE });
}

module.exports = {
  /* RE-EXPORTED UNCHANGED, because they are the same sections and the same
   * stances. generate.js imports SECTIONS from the structure's prompt to
   * count the pages it is about to write; a Lattice that exported a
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
  LATTICE_VOICE,
  servicePagePrompt,
  homePagePrompt,
};
