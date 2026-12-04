// utils/localOptions/prompt-meridian.js
//
// Meridian's voice.
//
// WHY — Edwin, 20 November: thirteen more layouts. Meridian is the tenth
// structure and the third of the thirteen. The rule Beacon set on 30
// October still holds and this is the tenth file to inherit it.
//
// WHAT THIS FILE IS NOT
//
// It is not a copy of prompt.js or of the eight voices beside it.
// Everything in prompt.js which is not voice was paid for in measured runs:
// the no-invented-figures rule, the concrete-noun rule, the spelling rule
// that had to be STATED rather than derived after a Texas site came back
// saying "odour" and "grey water", the heading brief that had to stop
// describing the heading it wanted because a description is a slower
// dictation, and the five section jobs.
//
//     A TENTH PROMPT FILE WOULD COPY ALL OF THAT, AND A COPY DRIFTS.
//     THE NEXT FIX LANDS IN ONE OF THE TEN, AND NOBODY EVER FINDS OUT
//     FROM THE NINE THAT MISSED IT.
//
// WHAT MERIDIAN ACTUALLY CHANGES
//
//   length    620-740 words a page. Ledger 780-1000, Beacon 520-700,
//             Anvil 660-840, Quarry 600-760, Harbor 580-720, Atlas
//             700-860, Orchard 560-690, Forge 460-580, Lantern 900-1120.
//   register  COMPARATIVE. Every section explains the thing by setting it
//             against the thing it is nearest to and not quite.
//   weight    carried by the distinction. Ledger leans on the formality
//             of its headings, Beacon on headings carrying the scan, Anvil
//             on verbs, Quarry on the symptom, Harbor on the first clause,
//             Atlas on each block standing alone, Orchard on sounding like
//             a person, Forge on order, Lantern on place. This leans on
//             the reader coming away able to tell two things apart.
//
// THE RANGES OVERLAP NOW AND THAT IS FINE, which is worth saying because
// Forge's suite asserts it is the shortest and Lantern's that it is the
// longest. With twenty layouts coming, "unique extreme" is a property only
// two files can ever have. What every voice must have is a DISTINCT PAIR —
// and that is what this one's suite checks.
//
//     A TEST THAT CAN ONLY PASS FOR TWO OF TWENTY IS A TEST THE OTHER
//     EIGHTEEN WILL BE WRITTEN AROUND.
//
// WHY THE LENGTH IS WHAT IT IS. The measure is 34rem — about sixty
// characters, which is the measure a book uses and the reason a book is
// readable. Long text in a narrow column is a long scroll rather than a
// wall, so this can run longer than Forge comfortably; but it is still one
// column with no other furniture to break it up, so it cannot run to
// Lantern's.
//
//   node test-local-options-meridian.js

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

/** Meridian's length. A narrow measure reads long without looking long. */
const WORDS = { min: 620, max: 740 };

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
 * THE FIRST RULE IS THE ONE THAT MAKES THIS VOICE DIFFERENT FROM THE OTHER
 * NINE. Ledger and Beacon describe a trade in terms of what it IS, Anvil
 * what someone DOES, Quarry what the reader has NOTICED, Harbor the answer
 * arriving first, Atlas each block standing alone, Orchard being said out
 * loud, Forge the order things happen in, Lantern where they happen. This
 * one works by CONTRAST: a thing is explained by what it is next to and
 * not.
 *
 * THE BANNED MOVE IS THE TEETH. "Draw distinctions" produces prose that
 * merely uses the word "whereas". Forbidding the straw man — a contrast
 * with something nobody would have thought anyway — is what actually holds
 * the line, because an easy contrast is what a model reaches for when it
 * has run out of real ones.
 */
const LINES = [
  'HOW THIS PAGE IS WRITTEN — these are in addition to the rules above, '
  + 'and they do not replace any of them:',
  '',
  '- EXPLAIN BY CONTRAST. Each section should make clear what the thing is '
  + 'by setting it beside the nearest thing it is not.',
  '- The thing it is contrasted with must be something a reader could '
  + 'plausibly have confused it with. Never a straw man.',
  '- Do not use these words at all: utilise, leverage, ensure, facilitate, '
  + 'comprehensive, seamless, cutting-edge, state-of-the-art, bespoke, '
  + 'robust, holistic.',
  '- Never say one option is better than another. Say what is different '
  + 'about them and let the reader decide.',
  '- Do not contrast this business with other businesses, ever. Only jobs, '
  + 'materials, methods and situations.',
  '- Say the number of a thing when it is known and write around it when it '
  + 'is not. Never estimate one.',
  '- Paragraphs of three to four sentences.',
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
 */
const HOME = { sub: [15, 24], about: [30, 46] };

/**
 * What Meridian's three home-page paragraphs are about.
 *
 * TEN SETS OF SUBJECTS NOW, AND THEY HAVE TO STAY TEN. Thirty briefs across
 * the set, and the only way a thirty-first is new is by being checked
 * against the thirty — which is how Atlas's first draft was caught
 * repeating Quarry's.
 *
 * ALL THREE ARE A COMPARISON, which is what makes them Meridian's rather
 * than a fourth set of general paragraphs. One is this trade against the
 * trade it is confused with, one is the same job in two different
 * buildings, one is a repair against a replacement. Nothing in the other
 * nine sets is a comparison at all.
 */
const HOME_JOBS = [
  /* WHAT THIS TRADE IS NOT, which is the first question a customer
   * silently has and the one no trade site answers — because answering it
   * means naming work you do not do.
   *
   * THE GUARD IS AGAINST DISPARAGEMENT. The moment this becomes "unlike a
   * handyman, we..." it is a claim about other people's work. So the brief
   * asks for the BOUNDARY and forbids any comparison of competence. */
  'Which nearby kinds of work this trade is most often confused with, and '
  + 'where the line actually falls — what belongs to this trade, what '
  + 'belongs to the other one, and why a job can start as one and turn out '
  + 'to be the other. Do not say this trade is better, more skilled or more '
  + 'qualified than any other, do not criticise any other trade, and do not '
  + 'give a price. Name the towns covered once, in the last sentence, '
  + 'without making them the subject.',

  /* THE SAME JOB IN TWO DIFFERENT BUILDINGS — an age comparison, which is
   * concrete, true everywhere, and something a customer can check against
   * their own house while reading it.
   *
   * THE FENCE: it must not become a verdict on old buildings or new ones.
   * Neither is the better house. */
  'How the same job differs between an older building and a newer one — '
  + 'what is behind the walls in each, what fittings were standard when, '
  + 'what has usually been changed already. Do not say either kind of '
  + 'building is better, easier or more trouble, do not give a price, a '
  + 'range or a timescale, and do not say what any particular reader’s '
  + 'building will be like.',

  /* REPAIR AGAINST REPLACEMENT — the comparison every customer is actually
   * weighing, and the one every trade site turns into a recommendation.
   *
   * AND IT IS ONE SENTENCE AWAY FROM A SALES PARAGRAPH. "Replacing is
   * usually the better value" is the paragraph this must not be. So the
   * brief asks for what SEPARATES the two cases and forbids a
   * recommendation outright. */
  'What separates a job that is worth repairing from one that is usually '
  + 'replaced — the age of the part, what has already been done to it, '
  + 'whether the same thing has come back. Written as the difference '
  + 'between the two situations, not as advice: do not recommend either, '
  + 'do not say which is better value, do not give a price or a lifespan, '
  + 'and do not mention a guarantee or a warranty.',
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
 * AND IT IS THE TENTH SHAPE, CHECKED AGAINST THE OTHER NINE RATHER THAN
 * ASSUMED — because Atlas's first version was Quarry's rule with a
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
 *
 * THE ONE SHAPE LEFT THAT IS ABOUT THE HEADING'S CONTENTS rather than its
 * grammar or its first word — and the only one that suits a voice whose
 * whole rule is that a thing is explained by what it sits beside.
 *
 * AND THE DICTATION IS BANNED BY NAME. The obvious bad output here is
 * "Repairs And Replacements In <town>", which is two nouns and a
 * conjunction doing nothing; requiring two things without forbidding the
 * bare pairing would reproduce it.
 */
const ABOUT_HEADING = 'a heading for this section. It MUST name TWO '
  + 'different things that this trade deals with, and it MUST name the '
  + 'town. It MUST NOT be two bare nouns joined by and with nothing else '
  + 'in it, must not contain the words we or us, must not be the business '
  + 'name on its own, must not be a question, and must not say that either '
  + 'of the two things is better than the other';

/** Meridian's voice, as prompt.js takes it. */
const MERIDIAN_VOICE = {
  key: 'meridian',
  words: WORDS,
  lines: LINES,
  home: HOME,
  homeJobs: HOME_JOBS,
  aboutHeading: ABOUT_HEADING,

  /* MERIDIAN DOES NOT RECITE THE SIX SERVICES, for Beacon's reason.
   *
   * The shared instruction "Name the kinds of work in a sentence" is
   * Ledger's second brief said twice. Here the six are an INDEX in the very
   * next block, each on its own line with a leader and a note — so a
   * sentence listing them in the paragraph above is the same list twice on
   * one screen.
   *
   * The six are still GIVEN to the model — the list below names them, and a
   * page that contradicted them would be worse. It is just not asked to
   * repeat them in prose. */
  namesServices: false,

  /* THE TWO DIVIDERS.
   *
   * Meridian's break is an <hr> with the line centred above a short rule —
   * the quietest divider in the set. Quarry's is a band, Forge's a block of
   * colour, Lantern's a gold stripe; this one is a sentence and a hairline,
   * so it has to be worth stopping for on its own.
   *
   * WRITTEN PER SITE RATHER THAN FIXED. A fixed pair would be identical on
   * every site under one apex domain — and to Google a subdirectory is the
   * same site, so that is one page's worth of boilerplate repeated across
   * all of them, not a coincidence between strangers.
   *
   * AND THEY ASK FOR DIFFERENT THINGS FROM THE OTHER EIGHT PAIRS. Beacon's
   * both ask for a short warm line; Anvil's for a verb then nearness;
   * Quarry's for a place then a time; Harbor's for a person then a thing
   * not done; Atlas's for something sensed then something recorded;
   * Orchard's for something carried then something taken away; Forge's for
   * what is switched off then what is switched back on; Lantern's for the
   * tightest space then something walked past daily. These ask for TWO
   * THINGS OFTEN MISTAKEN FOR EACH OTHER and then for A JOB NEVER WORTH
   * DOING TWICE — both comparisons, which is the pair left.
   *
   * NO EXAMPLE LINE IN EITHER. An example in a prompt comes back in the
   * output. */
  extras: [
    {
      key: 'firstBreak',
      brief: 'a short line, five to nine words, naming two things in this '
        + 'trade that people regularly mistake for one another. No '
        + 'exclamation mark, no superlative, and no claim about being best, '
        + 'fastest, cheapest or guaranteed',
    },
    {
      key: 'secondBreak',
      brief: 'a second short line, five to nine words, about a job in this '
        + 'trade that is never worth doing twice. It must not repeat any '
        + 'noun from the line above. No exclamation mark, no superlative, '
        + 'and no claim about being best, fastest, cheapest or guaranteed',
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
   * AND ONE MORE FLOOR THAT ONLY THIS VOICE NEEDS. The second line is about
   * a job not worth doing twice, which is one word away from a line about
   * other people having done it badly the first time — a claim about
   * another trade, written as a pleasantry. */
  extrasNote: 'THE TWO DIVIDER LINES — firstBreak and secondBreak — ARE '
    + 'EXEMPT FROM THE NO-MARKETING-REGISTER RULE. They are meant to be '
    + 'ordinary things a local business says to a customer. Every other '
    + 'rule still applies to them: no superlative, no guarantee, no promise '
    + 'about how long anything takes, and nothing that blames or compares '
    + 'any other trade or business.',
};

/**
 * THE SAME ARGUMENTS AND THE SAME RETURN as prompt.js — `{ system, user,
 * stance }` — because generate.js calls whichever of the ten the structure
 * named and must not know which it got.
 */
function servicePagePrompt(opts = {}) {
  return buildServicePage({ ...opts, voice: MERIDIAN_VOICE });
}

/** The home page, in Meridian's voice. */
function homePagePrompt(opts = {}) {
  return buildHomePage({ ...opts, voice: MERIDIAN_VOICE });
}

module.exports = {
  /* RE-EXPORTED UNCHANGED, because they are the same sections and the same
   * stances. generate.js imports SECTIONS from the structure's prompt to
   * count the pages it is about to write; a Meridian that exported a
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
  MERIDIAN_VOICE,
  servicePagePrompt,
  homePagePrompt,
};
