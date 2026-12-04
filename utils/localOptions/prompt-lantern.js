// utils/localOptions/prompt-lantern.js
//
// Lantern's voice.
//
// WHY — Edwin, 20 November: thirteen more layouts. Lantern is the ninth
// structure and the second of the thirteen. The rule Beacon set on 30
// October still holds and this is the ninth file to inherit it.
//
// WHAT THIS FILE IS NOT
//
// It is not a copy of prompt.js or of the seven voices beside it.
// Everything in prompt.js which is not voice was paid for in measured runs:
// the no-invented-figures rule, the concrete-noun rule, the spelling rule
// that had to be STATED rather than derived after a Texas site came back
// saying "odour" and "grey water", the heading brief that had to stop
// describing the heading it wanted because a description is a slower
// dictation, and the five section jobs.
//
//     A NINTH PROMPT FILE WOULD COPY ALL OF THAT, AND A COPY DRIFTS.
//     THE NEXT FIX LANDS IN ONE OF THE NINE, AND NOBODY EVER FINDS OUT
//     FROM THE EIGHT THAT MISSED IT.
//
// WHAT LANTERN ACTUALLY CHANGES
//
//   length    900-1120 words a page, the longest of the nine. Ledger runs
//             780-1000, Beacon 520-700, Anvil 660-840, Quarry 600-760,
//             Harbor 580-720, Atlas 700-860, Orchard 560-690, Forge
//             460-580.
//   register  SPATIAL. Every paragraph is anchored to a physical place in
//             a building — under the sink, at the meter, in the loft, by
//             the back door.
//   weight    carried by location. Ledger leans on the formality of its
//             headings, Beacon on headings carrying the scan, Anvil on
//             verbs, Quarry on the symptom, Harbor on the first clause,
//             Atlas on each block standing alone, Orchard on sounding like
//             a person, Forge on order. This leans on the reader always
//             knowing WHERE they are being taken.
//
// FORGE AND LANTERN ARE THE PAIR, AND THAT IS DELIBERATE. Forge is time
// and Lantern is place — the two axes a trade page actually moves along,
// one each, rather than two voices quietly sharing one.
//
// WHY THE LENGTH IS THE LONGEST OF THE NINE. A panel is a wide white field
// with a lot of air in it, climbing over the block above. Four hundred
// words in one is a caption floating in space — the opposite of Forge's
// failure and for the same underlying reason, which is that the shape of
// the container decides how much text looks right in it.
//
//     THE STRUCTURE SETS THE LENGTH. A VOICE THAT IGNORES ITS OWN
//     CONTAINER IS A STYLESHEET AND A PROMPT PULLING APART.
//
//   node test-local-options-lantern.js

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

/** Lantern's length. The longest of the nine; the header says why. */
const WORDS = { min: 900, max: 1120 };

/**
 * The lines added to the system prompt, and nothing else is touched.
 *
 * WRITTEN AS RULES ABOUT SENTENCES, NOT AS AN ADJECTIVE. "Be vivid" is the
 * kind of instruction that competes with twenty others and loses — the same
 * failure the spelling line had before it was made explicit. A rule about
 * what a paragraph must NAME is checkable by the thing reading it and by
 * the suite.
 *
 * NO EXAMPLE SENTENCES IN HERE. An example in a prompt comes back in the
 * output; that is the lesson the heading brief in prompt.js records.
 *
 * THE FIRST RULE IS THE ONE THAT MAKES THIS VOICE DIFFERENT FROM THE OTHER
 * EIGHT. Ledger and Beacon describe a trade in terms of what it IS, Anvil
 * what someone DOES, Quarry what the reader has NOTICED, Harbor the answer
 * arriving first, Atlas each block standing alone, Orchard being said out
 * loud, Forge the order things happen in. This one is PLACED: every
 * paragraph happens somewhere you could point at.
 *
 * THE BANNED ABSTRACTION IS THE TEETH. "Write vividly" produces prose that
 * merely adds adjectives. Forbidding the unplaced generality — a sentence
 * about the work that could be about any house — is what actually holds the
 * line, because the generality is what a model reaches for when it has run
 * out of rooms.
 */
const LINES = [
  'HOW THIS PAGE IS WRITTEN — these are in addition to the rules above, '
  + 'and they do not replace any of them:',
  '',
  '- PUT IT SOMEWHERE. Every paragraph must name a physical place in a '
  + 'building or on a property, and the reader should be able to point at '
  + 'it.',
  '- Do not write a sentence about the work that would be true of any '
  + 'house. If it would, name where it happens.',
  '- Do not use these words at all: utilise, leverage, ensure, facilitate, '
  + 'comprehensive, seamless, cutting-edge, state-of-the-art, bespoke, '
  + 'robust, holistic.',
  '- Name the room, the fitting or the part before describing what is done '
  + 'to it.',
  '- Do not open two paragraphs in the same place.',
  '- Say the number of a thing when it is known and write around it when it '
  + 'is not. Never estimate one.',
  '- Paragraphs of three to five sentences.',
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
 * THE LONGEST OF THE NINE, with the panel's reason: three short paragraphs
 * in a wide white field read as a caption.
 */
const HOME = { sub: [18, 28], about: [42, 64] };

/**
 * What Lantern's three home-page paragraphs are about.
 *
 * NINE SETS OF SUBJECTS NOW, AND THEY HAVE TO STAY NINE. Twenty-seven
 * briefs across the set, and the only way a twenty-eighth is new is by
 * being checked against the twenty-seven — which is how Atlas's first draft
 * was caught repeating Quarry's.
 *
 * ALL THREE ARE ABOUT PLACE, which is what makes them Lantern's rather than
 * a third set of general paragraphs. One is where problems start, one is
 * where a tradesman looks that nobody asked about, one is how to describe
 * somewhere you cannot see. Nothing in the other eight sets is about place
 * at all.
 */
const HOME_JOBS = [
  /* WHERE IT USUALLY STARTS, which is a geography lesson about a house and
   * not a sales paragraph. Every one of the twenty-four existing briefs is
   * about time, feeling, cost or order; none is about the building.
   *
   * THE GUARD IS AGAINST DIAGNOSIS AT A DISTANCE. "If it is doing that,
   * it will be the X" is the obvious sentence and it is one nobody can
   * stand behind from a static page. */
  'Where in a house or on a property this kind of problem usually begins, '
  + 'and why those places rather than others — what is behind them, what '
  + 'runs through them, what they are made of. Do not diagnose any '
  + 'particular reader’s problem, do not say what is definitely wrong if '
  + 'something is happening, and do not give a price. Name the towns '
  + 'covered once, in the last sentence, without making them the subject.',

  /* WHAT GETS LOOKED AT THAT NOBODY ASKED ABOUT, and where. The customer
   * assumes a visit is about the one thing they rang about; this is the
   * paragraph that says a building is connected.
   *
   * THE FENCE: it must not become a list of extras to sell. So the brief
   * asks WHERE the looking happens and forbids recommending any of it. */
  'The other places in the same building that get a look while somebody is '
  + 'already there, and why those are connected to the thing that was rung '
  + 'about — which cupboard, which wall, which part of the roof or the '
  + 'yard. Do not suggest any extra work, do not recommend anything, do not '
  + 'say this business always checks any of it, and do not give a price, a '
  + 'range or a timescale.',

  /* HOW TO DESCRIBE SOMEWHERE YOU CANNOT SEE — the only brief of the
   * twenty-seven that teaches the reader a skill they will use on the
   * telephone, five minutes from now.
   *
   * AND IT IS ONE SENTENCE AWAY FROM A SCRIPT. "Tell us the following four
   * things" is the paragraph this must not be: a form in prose. So the
   * brief asks for what is WORTH SAYING and why it helps, in the general,
   * and forbids instructing the reader. */
  'How to describe where something is happening when it cannot be seen — '
  + 'what is worth mentioning about the floor above, the room next door, '
  + 'the wall it backs onto, and why knowing that narrows it down. Written '
  + 'as what helps, not as instructions to follow: do not give the reader a '
  + 'checklist, do not tell them to do anything to the property themselves, '
  + 'do not promise what will be found, and do not mention a guarantee.',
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
 * AND IT IS THE NINTH SHAPE, CHECKED AGAINST THE OTHER EIGHT RATHER THAN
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
 *   Lantern  MUST NAME A PLACE in a building or on a property
 *
 * THE PAIR WITH FORGE, ON PURPOSE. Forge's heading is when and this one is
 * where, which are the two axes left after three voices legislate the
 * pronoun, two the presence of a verb, one the first word and one the
 * identity of the speaker.
 *
 * AND THE DICTATION IS BANNED BY NAME. The obvious bad output here is "In
 * The Loft In <town>" — the brief with capitals and a preposition doing the
 * work; requiring a place without forbidding that opening would reproduce
 * it.
 */
const ABOUT_HEADING = 'a heading for this section. It MUST name a place in '
  + 'a building or on a property — a room, a fitting, a part of the '
  + 'structure or the ground — and it MUST name the town. It MUST NOT begin '
  + 'with the words In, At, Under or Behind, must not be the business name '
  + 'on its own, must not be a question, and must not name a time or a '
  + 'moment';

/** Lantern's voice, as prompt.js takes it. */
const LANTERN_VOICE = {
  key: 'lantern',
  words: WORDS,
  lines: LINES,
  home: HOME,
  homeJobs: HOME_JOBS,
  aboutHeading: ABOUT_HEADING,

  /* LANTERN DOES NOT RECITE THE SIX SERVICES, for Beacon's reason.
   *
   * The shared instruction "Name the kinds of work in a sentence" is
   * Ledger's second brief said twice. Here the six are a RUN OF BARS in the
   * very next panel, each with its name and its line — so a sentence
   * listing them in the paragraph above is the same list twice on one
   * screen.
   *
   * The six are still GIVEN to the model — the list below names them, and a
   * page that contradicted them would be worse. It is just not asked to
   * repeat them in prose. */
  namesServices: false,

  /* THE TWO DIVIDERS.
   *
   * Lantern's break is a band of the accent colour that the NEXT PANEL
   * CLIMBS UNDER rather than over, so it stays visible where everything
   * else on the page is partly covered. It is the one fully exposed thing
   * on the page and has to earn that in very few words.
   *
   * WRITTEN PER SITE RATHER THAN FIXED. A fixed pair would be identical on
   * every site under one apex domain — and to Google a subdirectory is the
   * same site, so that is one page's worth of boilerplate repeated across
   * all of them, not a coincidence between strangers.
   *
   * AND THEY ASK FOR DIFFERENT THINGS FROM THE OTHER SEVEN PAIRS. Beacon's
   * both ask for a short warm line; Anvil's for a verb then nearness;
   * Quarry's for a place then a time; Harbor's for a person then a thing
   * not done; Atlas's for something sensed then something recorded;
   * Orchard's for something carried then something taken away; Forge's for
   * what is switched off then what is switched back on. These ask for the
   * TIGHTEST space the work happens in and then for something WALKED PAST
   * DAILY — two places, which is the pair left and the one that matches a
   * voice about where things are.
   *
   * QUARRY'S FIRST LINE IS ALSO A PLACE, AND THIS IS NOT THAT. Quarry asks
   * for a place in the TOWN; this asks for a place inside the building.
   * The two were put side by side rather than assumed to differ.
   *
   * NO EXAMPLE LINE IN EITHER. An example in a prompt comes back in the
   * output. */
  extras: [
    {
      key: 'firstBreak',
      brief: 'a short line, five to nine words, naming the tightest or most '
        + 'awkward space inside a building that this trade regularly has to '
        + 'work in. No exclamation mark, no superlative, and no claim about '
        + 'being best, fastest, cheapest or guaranteed',
    },
    {
      key: 'secondBreak',
      brief: 'a second short line, five to nine words, naming something in '
        + 'a home that people walk past every day without looking at, which '
        + 'this trade notices. It must not repeat any noun from the line '
        + 'above. No exclamation mark, no superlative, and no claim about '
        + 'being best, fastest, cheapest or guaranteed',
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
   * THE FLOOR THAT STAYS: no superlative and no guarantee.
   *
   * AND ONE MORE FLOOR THAT ONLY THIS VOICE NEEDS. Both lines name places
   * inside somebody's home, which is one word away from a line about going
   * where other trades will not — a claim about everyone else, written as
   * a pleasantry. */
  extrasNote: 'THE TWO DIVIDER LINES — firstBreak and secondBreak — ARE '
    + 'EXEMPT FROM THE NO-MARKETING-REGISTER RULE. They are meant to be '
    + 'ordinary things a local business says to a customer. Every other '
    + 'rule still applies to them: no superlative, no guarantee, no promise '
    + 'about how long anything takes, and nothing that compares this '
    + 'business to any other trade.',
};

/**
 * THE SAME ARGUMENTS AND THE SAME RETURN as prompt.js — `{ system, user,
 * stance }` — because generate.js calls whichever of the nine the structure
 * named and must not know which it got.
 */
function servicePagePrompt(opts = {}) {
  return buildServicePage({ ...opts, voice: LANTERN_VOICE });
}

/** The home page, in Lantern's voice. */
function homePagePrompt(opts = {}) {
  return buildHomePage({ ...opts, voice: LANTERN_VOICE });
}

module.exports = {
  /* RE-EXPORTED UNCHANGED, because they are the same sections and the same
   * stances. generate.js imports SECTIONS from the structure's prompt to
   * count the pages it is about to write; a Lantern that exported a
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
  LANTERN_VOICE,
  servicePagePrompt,
  homePagePrompt,
};
