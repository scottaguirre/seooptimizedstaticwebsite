// utils/localOptions/prompt-pennant.js
//
// Pennant's voice.
//
// WHY — Edwin, 20 November: thirteen more layouts. Pennant is the twelfth
// structure and the fifth of the thirteen. The rule Beacon set on 30
// October still holds and this is the twelfth file to inherit it.
//
// WHAT THIS FILE IS NOT
//
// It is not a copy of prompt.js or of the ten voices beside it. Everything
// in prompt.js which is not voice was paid for in measured runs: the
// no-invented-figures rule, the concrete-noun rule, the spelling rule that
// had to be STATED rather than derived, the heading brief that had to stop
// describing the heading it wanted because a description is a slower
// dictation, and the five section jobs.
//
//     A TWELFTH PROMPT FILE WOULD COPY ALL OF THAT, AND A COPY DRIFTS.
//
// WHAT PENNANT ACTUALLY CHANGES
//
//   length    540-660 words a page.
//   register  REPORTED. Every section is written the way a local paper
//             would cover the trade — what happens, to whom, where — with
//             the business as the source rather than the subject.
//   weight    carried by the account. Ledger leans on the formality of its
//             headings, Beacon on headings carrying the scan, Anvil on
//             verbs, Quarry on the symptom, Harbor on the first clause,
//             Atlas on each block standing alone, Orchard on sounding like
//             a person, Forge on order, Lantern on place, Meridian on the
//             distinction, Kiln on what things are made of. This leans on
//             the page reading as a report rather than as a pitch.
//
// WHY THE LENGTH IS SHORT. The prose is set in TWO COLUMNS, and a column is
// about half the measure of every other structure here. A long paragraph in
// a narrow column is a long paragraph twice over — the reader meets it at
// the bottom of one column and again at the top of the next.
//
//     THE STRUCTURE SETS THE LENGTH. A VOICE THAT IGNORES ITS OWN
//     CONTAINER IS A STYLESHEET AND A PROMPT PULLING APART.
//
// AND THE REGISTER IS THE ONE THE LAYOUT ASKS FOR. A poster masthead over
// two columns looks like a front page; a pitch set in a front page reads as
// an advertorial, which is the one thing a newspaper shape makes obvious.
//
//   node test-local-options-pennant.js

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

/** Pennant's length. Short, because the measure is half the usual. */
const WORDS = { min: 540, max: 660 };

/**
 * The lines added to the system prompt, and nothing else is touched.
 *
 * WRITTEN AS RULES ABOUT SENTENCES, NOT AS AN ADJECTIVE. "Be factual" is
 * the kind of instruction that competes with twenty others and loses — the
 * same failure the spelling line had before it was made explicit.
 *
 * NO EXAMPLE SENTENCES IN HERE. An example in a prompt comes back in the
 * output; that is the lesson the heading brief in prompt.js records.
 *
 * THE FIRST RULE IS THE ONE THAT MAKES THIS VOICE DIFFERENT FROM THE OTHER
 * ELEVEN. Ledger and Beacon describe a trade in terms of what it IS, Anvil
 * what someone DOES, Quarry what the reader has NOTICED, Harbor the answer
 * first, Atlas each block standing alone, Orchard being said out loud,
 * Forge the order, Lantern the place, Meridian the distinction, Kiln the
 * material. This one is REPORTED: the page describes the trade from the
 * outside, the way somebody writing about it would.
 *
 * THE BANNED PRONOUN IS THE TEETH. "Write like a reporter" produces prose
 * that still says "we" in every third sentence, and "we" is what turns a
 * report back into a pitch. Forbidding the first person outright is what
 * actually holds the line — and Beacon, Anvil, Atlas and Forge all forbid
 * it in their HEADINGS, so this is the first voice to forbid it in the
 * body.
 */
const LINES = [
  'HOW THIS PAGE IS WRITTEN — these are in addition to the rules above, '
  + 'and they do not replace any of them:',
  '',
  '- REPORT IT. Write about the trade and the work from the outside, the '
  + 'way somebody covering it would, rather than as the business talking '
  + 'about itself.',
  '- Do not use the words we, us or our anywhere on the page.',
  '- Do not use these words at all: utilise, leverage, ensure, facilitate, '
  + 'comprehensive, seamless, cutting-edge, state-of-the-art, bespoke, '
  + 'robust, holistic.',
  '- No sentence may tell the reader what to do or what to feel.',
  '- Attribute anything that is a judgement rather than a fact: say who '
  + 'would say it, or do not write it.',
  '- Say the number of a thing when it is known and write around it when '
  + 'it is not. Never estimate one.',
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
const HOME = { sub: [13, 21], about: [22, 34] };

/**
 * What Pennant's three home-page paragraphs are about.
 *
 * TWELVE SETS OF SUBJECTS NOW, AND THEY HAVE TO STAY TWELVE. Thirty-six
 * briefs across the set, and the only way a thirty-seventh is new is by
 * being checked against the thirty-six — which is how Atlas's first draft
 * was caught repeating Quarry's.
 *
 * ALL THREE ARE REPORTED RATHER THAN OFFERED, which is what makes them
 * Pennant's. They are about the trade in the town, not about the business:
 * when the calls come, who else is involved, what has changed. Nothing in
 * the other eleven sets is written from outside the business.
 */
const HOME_JOBS = [
  /* WHEN THE CALLS COME, which is a fact about the trade and the season
   * rather than about anybody's company. Quarry's first brief is about
   * what the READER noticed; Forge's is about the wait before a visit.
   * This is about the YEAR.
   *
   * THE GUARD IS AGAINST AN IMPLIED PROMISE. "Busiest in winter" is a
   * fact; "so call early" is an instruction, and this voice may not give
   * one. */
  'When in the year this trade gets busiest in a place like this, and what '
  + 'drives it — the weather, the season, the age of the housing. Written '
  + 'as an account of the trade, not as advice: do not tell the reader to '
  + 'do anything, do not promise availability, and do not give a price. '
  + 'Name the towns covered once, in the last sentence, without making '
  + 'them the subject.',

  /* WHO ELSE TURNS UP, which no other brief in thirty-six touches. A job
   * is rarely one trade, and a page that says so sounds like it was
   * written by somebody who has been on site.
   *
   * THE FENCE: naming other trades is one sentence from ranking them. */
  'Which other trades or people typically end up involved in a job like '
  + 'this, and at what point — who is called in, who has to be told, who '
  + 'signs anything off. Do not say this trade is more important than any '
  + 'other, do not criticise any other trade, do not recommend anybody, '
  + 'and do not give a price or a timescale.',

  /* WHAT HAS CHANGED IN THE TRADE, reported rather than boasted. Kiln's
   * second brief is about how materials age; this is about how the WORK
   * has changed — tools, rules, expectations.
   *
   * AND IT IS ONE SENTENCE FROM "which is why we invested in". So the
   * brief forbids the business appearing in it at all. */
  'What has changed in this trade over the last couple of decades — the '
  + 'tools, the rules, what a customer now expects as standard. Written as '
  + 'an account of the trade: do not mention this business at all in this '
  + 'paragraph, do not claim anything about its equipment or training, do '
  + 'not say the old way was worse, and do not mention a guarantee.',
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
 * AND IT IS THE TWELFTH SHAPE, CHECKED AGAINST THE OTHER ELEVEN RATHER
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
 *   Pennant   MUST READ AS A HEADLINE — no verb in the past tense, no
 *             article, and it must state a situation rather than name a
 *             topic
 *
 * THE ONE SHAPE A NEWSPAPER FRONT PAGE ASKS FOR, and the only one left
 * that is about the heading's REGISTER rather than its contents or its
 * grammar. Headline style — dropping "the" and "a", present tense for
 * things that have happened — is instantly recognisable and nothing else
 * in the set uses it.
 *
 * AND THE DICTATION IS BANNED BY NAME. The obvious bad output is a topic
 * with the articles stripped out — "Plumbing Services Chicago" — which is
 * a label, not a headline, and is also the worst kind of SEO heading.
 */
const ABOUT_HEADING = 'a heading for this section, written in newspaper '
  + 'headline style. It MUST state a situation rather than name a topic, '
  + 'MUST name the town, MUST use the present tense, and MUST NOT contain '
  + 'the words a, an or the. It MUST NOT be a list of services with the '
  + 'articles removed, must not contain the words we, us or our, must not '
  + 'be the business name on its own, and must not be a question';

/** Pennant's voice, as prompt.js takes it. */
const PENNANT_VOICE = {
  key: 'pennant',
  words: WORDS,
  lines: LINES,
  home: HOME,
  homeJobs: HOME_JOBS,
  aboutHeading: ABOUT_HEADING,

  /* PENNANT DOES NOT RECITE THE SIX SERVICES, for Beacon's reason.
   *
   * The shared instruction "Name the kinds of work in a sentence" is
   * Ledger's second brief said twice. Here the six are a STRIP OF TABS in
   * the very next split, each with its name and its line — so a sentence
   * listing them in the paragraph above is the same list twice on one
   * screen. */
  namesServices: false,

  /* THE TWO DIVIDERS.
   *
   * Pennant's break is a band of flag red, set in uppercase across the
   * page — the loudest divider in the set and the only one that is
   * typographically a headline itself. It has to read as a strapline
   * rather than as a sentence.
   *
   * WRITTEN PER SITE RATHER THAN FIXED. A fixed pair would be identical on
   * every site under one apex domain — and to Google a subdirectory is the
   * same site, so that is one page's worth of boilerplate repeated across
   * all of them, not a coincidence between strangers.
   *
   * AND THEY ASK FOR DIFFERENT THINGS FROM THE OTHER TEN PAIRS. Beacon's
   * both ask for a short warm line; Anvil's for a verb then nearness;
   * Quarry's for a place then a time; Harbor's for a person then a thing
   * not done; Atlas's for something sensed then something recorded;
   * Orchard's for something carried then something taken away; Forge's for
   * what is switched off then back on; Lantern's for the tightest space
   * then something walked past daily; Meridian's for two things confused
   * then a job not worth doing twice; Kiln's for something that outlasts
   * the house then something that never lasts. These ask for A NUMBER THIS
   * TRADE COUNTS and then A SOUND THIS TRADE LISTENS FOR — a measure and a
   * signal, which is the pair left.
   *
   * THE NUMBER IS A COUNTED THING, NOT A CLAIM. "Four fittings on a
   * standard trap" is a fact about the work; "twenty years of experience"
   * is a boast with a number in it, and the brief forbids it by name —
   * the no-invented-figures rule would catch an untrue one, and this
   * catches a true one that is still advertising.
   *
   * NO EXAMPLE LINE IN EITHER. An example in a prompt comes back in the
   * output. */
  extras: [
    {
      key: 'firstBreak',
      brief: 'a short line, five to nine words, naming something in this '
        + 'trade that is always counted — a number of parts, turns, joints '
        + 'or fittings in an ordinary job. It must NOT be a number of '
        + 'years, customers, jobs done or staff. No exclamation mark, no '
        + 'superlative, and no claim about being best, fastest, cheapest '
        + 'or guaranteed',
    },
    {
      key: 'secondBreak',
      brief: 'a second short line, five to nine words, naming a sound this '
        + 'trade listens for. It must not repeat any noun from the line '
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
   * AND ONE MORE FLOOR THAT ONLY THIS VOICE NEEDS. The dividers are the
   * ONLY place on a Pennant page where the no-first-person rule is also
   * relaxed, because a strapline that may not say "we" cannot be a thing
   * a local business says. It is relaxed for two lines and nowhere else,
   * and that has to be written down or the body rule reads as absolute
   * and the dividers come back stilted. */
  extrasNote: 'THE TWO DIVIDER LINES — firstBreak and secondBreak — ARE '
    + 'EXEMPT FROM THE NO-MARKETING-REGISTER RULE, and they are the only '
    + 'place on this page where the words we, us and our are allowed. '
    + 'Every other rule still applies to them: no superlative, no '
    + 'guarantee, no promise about how long anything takes, and no number '
    + 'of years, customers or jobs done.',
};

/**
 * THE SAME ARGUMENTS AND THE SAME RETURN as prompt.js — `{ system, user,
 * stance }` — because generate.js calls whichever of the twelve the
 * structure named and must not know which it got.
 */
function servicePagePrompt(opts = {}) {
  return buildServicePage({ ...opts, voice: PENNANT_VOICE });
}

/** The home page, in Pennant's voice. */
function homePagePrompt(opts = {}) {
  return buildHomePage({ ...opts, voice: PENNANT_VOICE });
}

module.exports = {
  /* RE-EXPORTED UNCHANGED, because they are the same sections and the same
   * stances. generate.js imports SECTIONS from the structure's prompt to
   * count the pages it is about to write; a Pennant that exported a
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
  PENNANT_VOICE,
  servicePagePrompt,
  homePagePrompt,
};
