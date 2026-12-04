// utils/localOptions/prompt-spindle.js
//
// Spindle's voice. The twentieth and last.
//
// WHY — Edwin, 20 November: thirteen more layouts. Spindle is the
// twentieth structure and the last of the thirteen. The rule Beacon set
// on 30 October still holds and this is the twentieth file to inherit
// it.
//
// WHAT THIS FILE IS NOT
//
// It is not a copy of prompt.js or of the nineteen voices beside it.
// Everything in prompt.js which is not voice was paid for in measured
// runs: the no-invented-figures rule, the concrete-noun rule, the
// spelling rule that had to be STATED rather than derived, the heading
// brief that had to stop describing the heading it wanted because a
// description is a slower dictation, and the five section jobs.
//
//     A TWENTIETH PROMPT FILE WOULD COPY ALL OF THAT, AND A COPY
//     DRIFTS.
//
// WHAT SPINDLE ACTUALLY CHANGES
//
//   length    530-670 words a page.
//   register  INVARIANCE. What is done the same way on every single
//             job of this kind, no matter whose house it is or what
//             turns out to be wrong.
//   weight    carried by the fact that it is ALWAYS. Every other voice
//             says what happens; this one says what happens every
//             time, including the times it turns out not to have been
//             needed.
//
// ⚠ AND THE FAILURE MODE IS A PROCESS LIST, WHICH LOOKS PROFESSIONAL.
//
//     "FIRST WE ASSESS, THEN WE DIAGNOSE, THEN WE REPAIR" IS NOT A
//     ROUTINE. IT IS THE WORD "WORK" IN THREE INSTALMENTS.
//
// Ask what is always done and the model returns the generic shape of
// any job in any trade. The rules below therefore ask for things that
// would be WRONG for a neighbouring trade: a specific check, a specific
// thing carried in, a specific thing done last. A routine that would
// read identically on a roofer's site and an electrician's is not this
// trade's routine.
//
// AND IT IS NOT FORGE AND IT IS NOT THICKET, WHICH ARE THE TWO NEAREST.
//
//   Forge     names a POINT IN TIME inside one job — the moment
//             something changes.
//   Thicket   sorts jobs into kinds, and one of its briefs is the
//             order causes are ruled out in.
//   Spindle   names what is the same ACROSS jobs, the part the sorting
//             never reaches.
//
// Forge is within a job. Thicket is between kinds of job. This one is
// what survives both, and the briefs say so rather than relying on
// anybody noticing.
//
// AND THE REGISTER IS THE ONE THE LAYOUT ASKS FOR. The page has no
// colour on it and one repeating indent down the left: a form that
// repeats, holding a voice about what repeats.
//
//   node test-local-options-spindle.js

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

/** Spindle's length. */
const WORDS = { min: 530, max: 670 };

/**
 * The lines added to the system prompt, and nothing else is touched.
 *
 * WRITTEN AS RULES ABOUT SENTENCES, NOT AS AN ADJECTIVE. "Be consistent"
 * is the kind of instruction that competes with twenty others and loses.
 *
 * NO EXAMPLE SENTENCES IN HERE. An example in a prompt comes back in the
 * output; that is the lesson the heading brief in prompt.js records.
 *
 * ⚠ THE TRADE TEST IS THE TEETH. Ask what is always done and you get
 * assess-diagnose-repair, which is true of every trade and therefore
 * says nothing. Requiring that the step would be WRONG on a neighbouring
 * trade's site forces something real.
 */
const LINES = [
  'HOW THIS PAGE IS WRITTEN — these are in addition to the rules above, '
  + 'and they do not replace any of them:',
  '',
  '- SAY WHAT IS DONE EVERY TIME, not what is usually done. Name steps '
  + 'that happen on every job of this kind whatever turns out to be '
  + 'wrong.',
  '- EVERY STEP NAMED MUST BE WRONG FOR A DIFFERENT TRADE. If the same '
  + 'sentence could sit on a roofer\'s page and an electrician\'s, it '
  + 'describes work in general and not this work.',
  '- Never write that the job is assessed, diagnosed and then carried '
  + 'out, or any other three words that mean start, middle and end. That '
  + 'is the word work in instalments.',
  '- Do not use these words at all: utilise, leverage, ensure, '
  + 'facilitate, comprehensive, seamless, cutting-edge, state-of-the-art, '
  + 'bespoke, robust, holistic.',
  '- A step that is done even when it turns out to have been unnecessary '
  + 'is worth more than one that is only done sometimes. Say which are '
  + 'which.',
  '- Do not present the routine as a reason this business is better than '
  + 'others, and do not say anybody else skips it.',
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
const HOME = { sub: [14, 23], about: [26, 39] };

/**
 * What Spindle's three home-page paragraphs are about.
 *
 * TWENTY SETS OF SUBJECTS NOW, AND THEY HAVE TO STAY TWENTY. Sixty
 * briefs across the set, and the only way a sixty-first is new is by
 * being checked against the sixty — which is how Atlas's first draft was
 * caught repeating Quarry's.
 *
 * ALL THREE ARE AN INVARIANT, which is what makes them Spindle's: what
 * is carried to every job, what is done even when it proves unnecessary,
 * and what is always done last.
 */
const HOME_JOBS = [
  /* WHAT COMES THROUGH THE DOOR EVERY TIME. The most concrete invariant
   * available and one nothing in sixty touches.
   *
   * THE FENCE IS EQUIPMENT-AS-BOAST. A paragraph about what is carried
   * in becomes a list of brand names and "the latest" unless told
   * otherwise. */
  'What is carried in to every job of this kind regardless of what the '
  + 'call was about, and what each of those things is actually for. '
  + 'Write about the work, not the kit: do not name any brand, do not '
  + 'say anything is the latest, the best or professional-grade, and do '
  + 'not say other people turn up without it. Name the towns covered '
  + 'once, in the last sentence, without making them the subject.',

  /* THE CHECK MADE EVEN WHEN IT IS OBVIOUSLY UNNECESSARY, which is the
   * single most trust-building sentence a trade page can contain and
   * which no other voice in the set is shaped to produce.
   *
   * ⚠ AND IT IS NOT FORGE. Forge names a point in time inside one job —
   * the moment something changes. This is a step that recurs across all
   * of them and is defined by being done anyway. The brief says so. */
  'One check or step that is made on every job of this kind even when it '
  + 'is plainly not needed that day, and the reason it is still made. It '
  + 'must be something that recurs on every job, not a stage within one '
  + 'job. Do not say this business is more thorough than anybody else, '
  + 'do not criticise other trades, do not describe what happens when it '
  + 'is skipped as a disaster, and do not mention a price or a '
  + 'guarantee.',

  /* HOW A JOB IS LEFT, which is the invariant a customer actually sees
   * and the one trades mention least.
   *
   * THE FENCE: "we tidy up" is a promise about service, not a routine,
   * and it is what this brief returns unless the specifics are
   * demanded. */
  'What is always done at the end of a job of this kind before anybody '
  + 'leaves — what gets tested, what gets shown to whoever is there, '
  + 'what gets taken away. Name the specific things rather than saying '
  + 'the place is left tidy. Do not promise how long anything takes, do '
  + 'not offer or imply any guarantee or warranty, do not mention a '
  + 'price, and do not say other people leave a mess.',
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
 * AND IT IS THE TWENTIETH SHAPE, CHECKED AGAINST THE OTHER NINETEEN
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
 *   Thicket   MUST CONTAIN A COLON, a group then what sorts it
 *   Spindle   MUST BEGIN WITH AN -ING WORD naming the work
 *
 * ⚠ ANVIL AND LATTICE ARE THE TWO IT HAS TO BE FENCED AGAINST, and they
 * are fenced differently.
 *
 *   Anvil    must CONTAIN an active verb describing work being done.
 *            A gerund first satisfies Anvil too — so the difference is
 *            POSITION, and this brief insists on the first word while
 *            Anvil never does.
 *   Lattice  must BEGIN WITH A PREPOSITION. A heading cannot begin with
 *            two different parts of speech, so the two are exclusive by
 *            construction and no extra fence is needed.
 *
 * AND IT IS THE RIGHT SHAPE FOR THIS AXIS. A gerund is the form of an
 * action going on rather than one that happened, which is the difference
 * between a routine and an anecdote.
 */
const ABOUT_HEADING = 'a heading for this section that MUST BEGIN WITH AN '
  + '-ING WORD naming the work itself, as the very first word. It MUST '
  + 'name the town. It MUST NOT begin with a preposition, must not be a '
  + 'question, must not contain the words we, us or our, must not be the '
  + 'business name on its own, and must not be longer than ten words';

/** Spindle's voice, as prompt.js takes it. */
const SPINDLE_VOICE = {
  key: 'spindle',
  words: WORDS,
  lines: LINES,
  home: HOME,
  homeJobs: HOME_JOBS,
  aboutHeading: ABOUT_HEADING,

  /* SPINDLE DOES NOT RECITE THE SIX SERVICES, for Beacon's reason.
   *
   * The shared instruction "Name the kinds of work in a sentence" is
   * Ledger's second brief said twice. Here the six are listed in the
   * very next section — so a sentence listing them in the paragraph
   * above is the same list twice on one screen. */
  namesServices: false,

  /* THE TWO DIVIDERS.
   *
   * Spindle's roving is a line of full-weight ink between two rules —
   * not a band, because this is the structure with no colour to fill one
   * with.
   *
   * WRITTEN PER SITE RATHER THAN FIXED. A fixed pair would be identical on
   * every site under one apex domain — and to Google a subdirectory is the
   * same site, so that is one page's worth of boilerplate repeated across
   * all of them, not a coincidence between strangers.
   *
   * AND THEY ASK FOR DIFFERENT THINGS FROM THE OTHER EIGHTEEN PAIRS. The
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
   * the shortest; something never obvious from the outside then something
   * always obvious; a word that means two jobs then the question that
   * sorts them. These ask for SOMETHING DONE ON EVERY SINGLE JOB and then
   * SOMETHING NEVER DONE TWICE — the two ends of this voice, and the pair
   * left.
   *
   * ⚠ THE SIXTH PAIR IN THAT LIST IS THE ONE TO WATCH: "something
   * carried then something taken away" is Lantern's, and this voice's
   * first home brief is about what is carried in. The DIVIDERS therefore
   * do not ask for that, which is why the first one here is about a step
   * rather than an object.
   *
   * NO EXAMPLE LINE IN EITHER. An example in a prompt comes back in the
   * output. */
  extras: [
    {
      key: 'firstBreak',
      brief: 'a short line, five to nine words, naming one thing that is '
        + 'done on every single job in this trade. It must be a step or '
        + 'an action rather than a tool or an object. No exclamation '
        + 'mark, no superlative, no price, and no claim about being '
        + 'best, fastest, cheapest or guaranteed',
    },
    {
      key: 'secondBreak',
      brief: 'a second short line, five to nine words, naming one thing '
        + 'in this trade that should never have to be done twice. It '
        + 'must not repeat any noun from the line above, and it must not '
        + 'suggest anybody else does it twice. No exclamation mark, no '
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
   * AND THE TRADE TEST IS LIFTED TOO, BECAUSE IT CANNOT BE MET IN NINE
   * WORDS. A strapline naming one thing done on every job has no room to
   * also be unmistakably this trade and not the one next door, and
   * demanding it would produce a line that is neither short nor
   * specific. */
  extrasNote: 'THE TWO DIVIDER LINES — firstBreak and secondBreak — ARE '
    + 'EXEMPT FROM THE NO-MARKETING-REGISTER RULE, and they are also '
    + 'exempt from the rule that every step named must be wrong for a '
    + 'different trade, which cannot be met in nine words. They are NOT '
    + 'exempt from the rule against presenting the routine as a reason '
    + 'this business is better than others. Every other rule still '
    + 'applies: no superlative, no guarantee, no promise about how long '
    + 'anything takes, and no number of years, customers or jobs done.',
};

/**
 * THE SAME ARGUMENTS AND THE SAME RETURN as prompt.js — `{ system, user,
 * stance }` — because generate.js calls whichever of the twenty the
 * structure named and must not know which it got.
 */
function servicePagePrompt(opts = {}) {
  return buildServicePage({ ...opts, voice: SPINDLE_VOICE });
}

/** The home page, in Spindle's voice. */
function homePagePrompt(opts = {}) {
  return buildHomePage({ ...opts, voice: SPINDLE_VOICE });
}

module.exports = {
  /* RE-EXPORTED UNCHANGED, because they are the same sections and the same
   * stances. generate.js imports SECTIONS from the structure's prompt to
   * count the pages it is about to write; a Spindle that exported a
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
  SPINDLE_VOICE,
  servicePagePrompt,
  homePagePrompt,
};
