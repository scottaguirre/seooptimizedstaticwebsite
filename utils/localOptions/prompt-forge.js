// utils/localOptions/prompt-forge.js
//
// Forge's voice.
//
// WHY — Edwin, 20 November: thirteen more layouts, *"different from the 7 we
// already have"*. Forge is the eighth structure and the first of the
// thirteen. The rule Beacon set on 30 October still holds and this is the
// eighth file to inherit it.
//
// WHAT THIS FILE IS NOT
//
// It is not a copy of prompt.js or of the six voices beside it. Everything
// in prompt.js which is not voice was paid for in measured runs: the
// no-invented-figures rule, the concrete-noun rule, the spelling rule that
// had to be STATED rather than derived after a Texas site came back saying
// "odour" and "grey water", the heading brief that had to stop describing
// the heading it wanted because a description is a slower dictation, and
// the five section jobs.
//
//     AN EIGHTH PROMPT FILE WOULD COPY ALL OF THAT, AND A COPY DRIFTS.
//     THE NEXT FIX LANDS IN ONE OF THE EIGHT, AND NOBODY EVER FINDS OUT
//     FROM THE SEVEN THAT MISSED IT.
//
// So this is a VOICE handed to the same builder. The sections are the same
// sections and the rules are the same rules, in one place, for all eight.
//
// WHAT FORGE ACTUALLY CHANGES
//
//   length    460-580 words a page, the shortest of the eight. Ledger runs
//             780-1000, Beacon 520-700, Anvil 660-840, Quarry 600-760,
//             Harbor 580-720, Atlas 700-860, Orchard 560-690.
//   register  SEQUENTIAL. Every section describes things in the order they
//             actually happen, first to last.
//   weight    carried by order. Ledger leans on the formality of its
//             headings, Beacon on headings carrying the scan, Anvil on
//             verbs, Quarry on the symptom, Harbor on the first clause,
//             Atlas on each block standing alone, Orchard on sounding like
//             a person. This leans on the reader always knowing where in
//             the job they are.
//
// WHY THE LENGTH IS THE SHORTEST OF THE EIGHT. Every section is a BAND of
// solid colour running the full width of the window. Four hundred words
// inside one is not a long section, it is a long WALL OF ONE COLOUR — the
// failure mode is bigger here than anywhere else in the set, because the
// thing that makes the structure legible is the reader seeing the next
// colour arrive.
//
//     A STRUCTURE WHOSE RHYTHM IS THE BOUNDARY NEEDS THE BOUNDARIES
//     CLOSE TOGETHER.
//
//   node test-local-options-forge.js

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

/** Forge's length. The shortest of the eight; the header says why. */
const WORDS = { min: 460, max: 580 };

/**
 * The lines added to the system prompt, and nothing else is touched.
 *
 * WRITTEN AS RULES ABOUT SENTENCES, NOT AS AN ADJECTIVE. "Be clear" is the
 * kind of instruction that competes with twenty others and loses — the same
 * failure the spelling line had before it was made explicit. A rule about
 * what a paragraph must OPEN with is checkable by the thing reading it and
 * by the suite.
 *
 * NO EXAMPLE SENTENCES IN HERE. An example in a prompt comes back in the
 * output; that is the lesson the heading brief in prompt.js records, and it
 * applies to voice as much as to headings.
 *
 * THE FIRST RULE IS THE ONE THAT MAKES THIS VOICE DIFFERENT FROM THE OTHER
 * SEVEN. Ledger and Beacon describe a trade in terms of what it IS, Anvil
 * in terms of what someone DOES, Quarry in terms of what the reader has
 * NOTICED, Harbor in terms of the answer arriving first, Atlas in terms of
 * each block standing alone, Orchard in terms of being said out loud. This
 * one is ORDERED: the page always tells the reader what comes next.
 *
 * THE BANNED CONSTRUCTION IS THE TEETH. "Write in order" on its own
 * produces prose that merely mentions time. Forbidding the flashback — a
 * sentence that goes back to something already passed — is what actually
 * holds the line, because doubling back is how a model fills a paragraph
 * when it has run out of sequence.
 */
const LINES = [
  'HOW THIS PAGE IS WRITTEN — these are in addition to the rules above, '
  + 'and they do not replace any of them:',
  '',
  '- IN ORDER. Describe what happens in the order it happens, earliest '
  + 'first, and never go back to a step already described.',
  '- Each paragraph opens by saying where in the job the reader now is.',
  '- Do not use these words at all: utilise, leverage, ensure, facilitate, '
  + 'comprehensive, seamless, cutting-edge, state-of-the-art, bespoke, '
  + 'robust, holistic.',
  '- No numbered or bulleted lists. The order is carried by the sentences, '
  + 'not by markup.',
  '- Name the thing being worked on before naming the tool or the method.',
  '- Say the number of a thing when it is known and write around it when it '
  + 'is not. Never estimate one.',
  '- Paragraphs of two to four sentences.',
  '',
];

/**
 * The home page's own numbers.
 *
 * SEPARATE FROM `WORDS` BECAUSE THE HOME PAGE IS BUILT DIFFERENTLY. The
 * service page is given a LENGTH line in its system prompt; the home page's
 * lengths live in its JSON template, on the sub line and on the three about
 * paragraphs.
 *
 * THIS WAS THE BUG BEACON SHIPPED. Its first version set only the
 * service-page budget, so its home page came out exactly as long as
 * Ledger's — caught by putting the two built pages side by side, not by any
 * test. A setting read in two places has to be passed to both.
 *
 * THE SHORTEST OF THE EIGHT, with the band's reason: three long paragraphs
 * would be three long walls of one colour each.
 */
const HOME = { sub: [12, 20], about: [20, 32] };

/**
 * What Forge's three home-page paragraphs are about.
 *
 * EIGHT SETS OF SUBJECTS NOW, AND THEY HAVE TO STAY EIGHT. Twenty-four
 * briefs across the set, and the only way a twenty-fifth is new is by being
 * checked against the twenty-four — which is how Atlas's first draft was
 * caught repeating Quarry's.
 *
 * ALL THREE ARE ABOUT SEQUENCE, which is what makes them Forge's rather
 * than a third set of general paragraphs. One is the order BEFORE the
 * visit, one is the order DURING it, one is the order of the decision the
 * customer is making. Nothing in the other seven sets is about order at
 * all.
 */
const HOME_JOBS = [
  /* THE WAIT, WHICH NO TRADE SITE DESCRIBES. Every one of the twenty-one
   * existing briefs is about the call, the visit, the work or the finish.
   * The hours between booking and the van arriving are the part the
   * customer spends worrying, and the part nobody writes about.
   *
   * THE GUARD IS AGAINST A PROMISE. "We will be with you within the hour"
   * is the obvious sentence and it is one nobody can keep from a static
   * page. */
  'What to do between making the call and somebody arriving, in order — '
  + 'what is worth turning off, what is worth moving, what is worth '
  + 'finding. Do not promise how quickly anybody arrives, do not promise a '
  + 'same-day or next-day visit, and do not give a price. Name the towns '
  + 'covered once, in the last sentence, without making them the subject.',

  /* THE ORDER OF THE WORK ITSELF, AND WHY LOOKING FIRST IS NOT DELAY.
   * The customer's suspicion is that the first twenty minutes are padding.
   * This answers it by describing the sequence, which is a different
   * paragraph from Orchard's "what it is like while it is happening" —
   * that one is about mess and noise, this one is about ORDER.
   *
   * THE FENCE: no figure of any kind, and no claim that this business is
   * more thorough than anyone else. */
  'The order the work is done in and why it is that order — what gets '
  + 'looked at before anything is touched, what gets tested before anything '
  + 'is replaced, what gets checked last. Explain why doing it in a '
  + 'different order costs more work later. Do not give a price, a range, '
  + 'an hourly rate or a time, and do not say this business is more careful '
  + 'or more thorough than anyone else.',

  /* WHAT THE CUSTOMER DECIDES, AND WHEN — the only brief of the
   * twenty-four that is about the reader's own sequence rather than the
   * trade's.
   *
   * AND IT IS ONE SENTENCE AWAY FROM A SALES PARAGRAPH. "At this point we
   * will advise you that..." is the paragraph this must not be. So the
   * brief asks for the DECISIONS and the moments they arrive at, in the
   * general, and forbids the business recommending anything. */
  'The decisions a customer has to make and the point in the job each one '
  + 'arrives at — what can be settled on the phone, what has to wait until '
  + 'somebody has looked, and what only becomes a question once the work '
  + 'has started. Written as what the reader will be asked, not as what '
  + 'this business recommends: do not recommend any option over another, '
  + 'do not mention a guarantee or a warranty, and do not criticise other '
  + 'trades.',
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
 * AND IT IS THE EIGHTH SHAPE, CHECKED AGAINST THE OTHER SEVEN RATHER THAN
 * ASSUMED — because Atlas's first version was Quarry's rule with a
 * different cap on it, and the table in that file claimed a new shape for a
 * fortnight before a pairwise test caught it.
 *
 *   Ledger   states what the business is
 *   Beacon   names the trade and the town; forbids We, Your, About
 *   Anvil    MUST contain a verb describing work being done
 *   Quarry   MUST NOT contain a verb; five words or fewer
 *   Harbor   MUST address the reader, using the word your
 *   Atlas    MUST BEGIN with the name of the town
 *   Orchard  MUST SPEAK AS THE BUSINESS — we or us
 *   Forge    MUST NAME A POINT IN TIME within the job
 *
 * THE ONE POSITION LEFT, AND THE ONE THAT SUITS THE VOICE. Three of the
 * seven legislate the pronoun, two the presence of a verb, one the first
 * word, one the identity of the speaker. None of them says anything about
 * WHEN — which is the only thing this voice is about.
 *
 * AND THE DICTATION IS BANNED BY NAME. The obvious bad output here is
 * "Before We Start Work in <town>", which is the brief with capitals and
 * the business as the subject; requiring a moment without forbidding that
 * opening would reproduce it.
 */
const ABOUT_HEADING = 'a heading for this section. It MUST name a point in '
  + 'time within a job — before, while, after, or the moment something '
  + 'happens — and it MUST name the town. It MUST NOT begin with the words '
  + 'Before we or When we, must not contain the words we or us at all, must '
  + 'not be the business name on its own, and must not be a question';

/** Forge's voice, as prompt.js takes it. */
const FORGE_VOICE = {
  key: 'forge',
  words: WORDS,
  lines: LINES,
  home: HOME,
  homeJobs: HOME_JOBS,
  aboutHeading: ABOUT_HEADING,

  /* FORGE DOES NOT RECITE THE SIX SERVICES, for Beacon's reason.
   *
   * The shared instruction "Name the kinds of work in a sentence" is
   * Ledger's second brief said twice. Here the six are a NUMBERED RUN in
   * the very next band, each with its own figure, name and line — so a
   * sentence listing them in the paragraph above is the same list twice on
   * one screen.
   *
   * The six are still GIVEN to the model — the list below names them, and a
   * page that contradicted them would be worse. It is just not asked to
   * repeat them in prose. */
  namesServices: false,

  /* THE TWO DIVIDERS.
   *
   * Forge's break is a band of the accent colour filling the window, with
   * nothing else in it. It is the only place on the site where that colour
   * is a background, so it carries more weight than the other structures'
   * breaks and has to earn it in very few words.
   *
   * WRITTEN PER SITE RATHER THAN FIXED. A fixed pair would be identical on
   * every site under one apex domain — and to Google a subdirectory is the
   * same site, so that is one page's worth of boilerplate repeated across
   * all of them, not a coincidence between strangers.
   *
   * AND THEY ASK FOR DIFFERENT THINGS FROM THE OTHER SIX PAIRS. Beacon's
   * both ask for "a short, warm line"; Anvil's for a verb and then for
   * nearness; Quarry's for a place and then a time; Harbor's for a person
   * and then a thing that is not done; Atlas's for something sensed and
   * then something recorded; Orchard's for something carried and then
   * something taken away. These ask for what is SWITCHED OFF and then what
   * is SWITCHED BACK ON — an interruption and its end, which is the pair
   * left and the one that matches a voice about order.
   *
   * NO EXAMPLE LINE IN EITHER. An example in a prompt comes back in the
   * output. */
  extras: [
    {
      key: 'firstBreak',
      brief: 'a short line, five to nine words, naming one ordinary thing '
        + 'in a home that has to be switched off, shut down or turned at '
        + 'the start of this kind of job. No exclamation mark, no '
        + 'superlative, and no claim about being best, fastest, cheapest or '
        + 'guaranteed',
    },
    {
      key: 'secondBreak',
      brief: 'a second short line, five to nine words, about something '
        + 'being turned back on, refilled or started up again at the end of '
        + 'a job. It must not repeat any noun from the line above. No '
        + 'exclamation mark, no superlative, and no claim about being best, '
        + 'fastest, cheapest or guaranteed',
    },
  ],

  /* THE ONE PLACE THE MARKETING-REGISTER RULE IS LIFTED, AND IT HAS TO BE
   * SAID OUT LOUD.
   *
   * The system prompt refuses that register by name, and the dividers are
   * the one thing on the page that is MEANT to be a pleasantry. Without
   * this line the brief and the rules pull opposite ways, and two
   * instructions in opposite directions is how a page ends up with neither
   * — which is a test in Beacon's suite, in Anvil's, in Quarry's, in
   * Harbor's, in Atlas's, in Orchard's and in this one.
   *
   *     AN EXCEPTION THAT IS NOT STATED IS NOT AN EXCEPTION.
   *     IT IS TWO RULES AND A COIN TOSS.
   *
   * THE FLOOR THAT STAYS: no superlative and no guarantee.
   *
   * AND ONE MORE FLOOR THAT ONLY THIS VOICE NEEDS. The second line is about
   * putting something back on, which is one word away from promising that
   * everything always works afterwards — a guarantee about every future
   * visit, written as a pleasantry. */
  extrasNote: 'THE TWO DIVIDER LINES — firstBreak and secondBreak — ARE '
    + 'EXEMPT FROM THE NO-MARKETING-REGISTER RULE. They are meant to be '
    + 'ordinary things a local business says to a customer. Every other '
    + 'rule still applies to them: no superlative, no guarantee, no promise '
    + 'about how long anything takes, and no claim that anything always '
    + 'works afterwards.',
};

/**
 * THE SAME ARGUMENTS AND THE SAME RETURN as prompt.js — `{ system, user,
 * stance }` — because generate.js calls whichever of the eight the structure
 * named and must not know which it got.
 */
function servicePagePrompt(opts = {}) {
  return buildServicePage({ ...opts, voice: FORGE_VOICE });
}

/** The home page, in Forge's voice. */
function homePagePrompt(opts = {}) {
  return buildHomePage({ ...opts, voice: FORGE_VOICE });
}

module.exports = {
  /* RE-EXPORTED UNCHANGED, because they are the same sections and the same
   * stances. generate.js imports SECTIONS from the structure's prompt to
   * count the pages it is about to write; a Forge that exported a different
   * list would be a different product, not a different layout. */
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
  FORGE_VOICE,
  servicePagePrompt,
  homePagePrompt,
};
