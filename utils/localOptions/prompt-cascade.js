// utils/localOptions/prompt-cascade.js
//
// Cascade's voice.
//
// WHY — Edwin, 20 November: thirteen more layouts. Cascade is the
// thirteenth structure and the sixth of the thirteen. The rule Beacon set
// on 30 October still holds and this is the thirteenth file to inherit it.
//
// WHAT THIS FILE IS NOT
//
// It is not a copy of prompt.js or of the twelve voices beside it.
// Everything in prompt.js which is not voice was paid for in measured
// runs: the no-invented-figures rule, the concrete-noun rule, the spelling
// rule that had to be STATED rather than derived, the heading brief that
// had to stop describing the heading it wanted because a description is a
// slower dictation, and the five section jobs.
//
//     A THIRTEENTH PROMPT FILE WOULD COPY ALL OF THAT, AND A COPY DRIFTS.
//
// WHAT CASCADE ACTUALLY CHANGES
//
//   length    630-780 words a page.
//   register  SEQUENTIAL. Each paragraph follows from the one before it,
//             and says so. The page is a chain rather than a list.
//   weight    carried by the joins. Ledger leans on the formality of its
//             headings, Beacon on headings carrying the scan, Anvil on
//             verbs, Quarry on the symptom, Harbor on the first clause,
//             Atlas on each block standing alone, Orchard on sounding
//             like a person, Forge on order, Lantern on place, Meridian on
//             the distinction, Kiln on what things are made of, Pennant on
//             reading as a report. This leans on what follows what.
//
// ⚠ ATLAS IS THE OPPOSITE OF THIS ONE AND THAT IS THE POINT. Atlas's rule
// is that every block must stand alone, because its headings sit in the
// margin and a reader can enter anywhere. Cascade's is that every block
// must NOT: each one picks up where the last ended. The two cannot both be
// right for one structure, and they are right for different ones.
//
// ⚠ AND FORGE IS THE NEAR ONE. Forge's axis is ORDER — the order the work
// happens in, the hour before the first visit. Cascade's is CONSEQUENCE:
// not what comes next in the diary, but what follows FROM the thing before
// it. A page can be in the right order and still be a list; this one has
// to be a chain.
//
//     ORDER IS WHERE THINGS SIT. CONSEQUENCE IS WHY THE NEXT ONE IS
//     THERE AT ALL.
//
// AND THE REGISTER IS THE ONE THE LAYOUT ASKS FOR. The sections descend a
// flight of steps, each one starting further along than the last and
// overlapping it. Prose that could be read in any order, set on a stair,
// is a stair with nothing going down it.
//
//   node test-local-options-cascade.js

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

/** Cascade's length. */
const WORDS = { min: 630, max: 780 };

/**
 * The lines added to the system prompt, and nothing else is touched.
 *
 * WRITTEN AS RULES ABOUT SENTENCES, NOT AS AN ADJECTIVE. "Be logical" is
 * the kind of instruction that competes with twenty others and loses — the
 * same failure the spelling line had before it was made explicit.
 *
 * NO EXAMPLE SENTENCES IN HERE. An example in a prompt comes back in the
 * output; that is the lesson the heading brief in prompt.js records.
 *
 * THE JOIN RULE IS THE TEETH. "Write it as a chain" produces the same
 * disconnected paragraphs with a few thens scattered in. Requiring the
 * FIRST SENTENCE of each paragraph to refer to the paragraph before it is
 * what actually makes the page one thing — and it is checkable by a reader,
 * which an adjective is not.
 *
 * AND THE BAN ON CONNECTIVE WORDS AS A SUBSTITUTE IS THE OTHER HALF.
 * Without it the model satisfies the join rule by opening every paragraph
 * with "Additionally" and nothing is actually joined.
 */
const LINES = [
  'HOW THIS PAGE IS WRITTEN — these are in addition to the rules above, '
  + 'and they do not replace any of them:',
  '',
  '- EACH PARAGRAPH FOLLOWS FROM THE ONE BEFORE IT. The first sentence of '
  + 'every paragraph after the first must refer to something in the '
  + 'paragraph above it — the thing just described, what it leads to, or '
  + 'what it rules out.',
  '- Do not open a paragraph with Additionally, Furthermore, Moreover, '
  + 'In addition, Also, Finally or Overall. A word that announces a join '
  + 'is not a join.',
  '- Do not use these words at all: utilise, leverage, ensure, facilitate, '
  + 'comprehensive, seamless, cutting-edge, state-of-the-art, bespoke, '
  + 'robust, holistic.',
  '- No paragraph may be movable: if two paragraphs could swap places '
  + 'without the page reading oddly, they are not joined yet.',
  '- Say what one thing leads to, not that it is important.',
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
const HOME = { sub: [15, 24], about: [26, 40] };

/**
 * What Cascade's three home-page paragraphs are about.
 *
 * THIRTEEN SETS OF SUBJECTS NOW, AND THEY HAVE TO STAY THIRTEEN.
 * Thirty-nine briefs across the set, and the only way a fortieth is new is
 * by being checked against the thirty-nine — which is how Atlas's first
 * draft was caught repeating Quarry's.
 *
 * THE THREE ARE A CHAIN, WHICH IS WHAT MAKES THEM CASCADE'S. Before,
 * during, after — but about CONSEQUENCE rather than the clock, which is
 * what keeps them clear of Forge. Each one is a thing that leads to
 * another thing.
 */
const HOME_JOBS = [
  /* ONE FAULT LEADING TO ANOTHER, which is the purest version of this
   * voice's axis and which nothing in thirty-nine touches.
   *
   * ⚠ THE GUARD IS AGAINST FEAR-SELLING, AND IT IS NOT OPTIONAL. "What
   * happens if you leave it" is one sentence away from a page that
   * frightens somebody into calling, and this product does not do that.
   * So: no urgency, no instruction to act, no cost of waiting, no
   * worst case. An account of how the thing behaves, not a warning
   * about it. */
  'How one small fault in this trade tends to lead to another — what the '
  + 'first thing does to the second, and why the two turn up together. '
  + 'Written as an account of how it behaves, not as a warning: do not '
  + 'tell the reader to act, do not say what waiting costs, do not '
  + 'describe a worst case, do not use the words urgent or emergency, and '
  + 'do not give a price. Name the towns covered once, in the last '
  + 'sentence, without making them the subject.',

  /* ONE JOB UNCOVERING THE NEXT, which is the middle of the chain and is
   * about the work rather than the fault. Nothing in the set is about
   * what a job REVEALS.
   *
   * THE FENCE: "we find things others miss" is one sentence away, and it
   * is a claim about other people's work. */
  'What a job of this kind often turns up once it is opened up, and what '
  + 'that leads to — the thing behind the thing, and why it was not '
  + 'visible before. Do not claim this business finds things others miss, '
  + 'do not criticise any other trade or company, do not say how often '
  + 'this happens as a figure, do not say it will or will not happen on '
  + 'any particular job, and do not give a price.',

  /* WHAT FOLLOWS THE WORK, which is the end of the chain and the one
   * stretch of a job no brief in the set covers. Kiln's second is how
   * materials age; this is what the OWNER is left with — what settles,
   * what is checked later, what stops being a question.
   *
   * AND IT IS ONE SENTENCE FROM A GUARANTEE, so the brief says so. */
  'What follows once the work is finished — what settles, what gets '
  + 'looked at again later, what stops being a question. Written as what '
  + 'generally happens next, not as what this business promises: do not '
  + 'mention a guarantee, a warranty or a callback policy, do not say how '
  + 'long anything will last, do not say the problem will not return, and '
  + 'do not mention a price or a payment.',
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
 * AND IT IS THE THIRTEENTH SHAPE, CHECKED AGAINST THE OTHER TWELVE RATHER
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
 *   Cascade   MUST BE TWO CLAUSES JOINED BY A COMMA, the second
 *             following from the first
 *
 * THE ONLY SHAPE IN THE SET THAT IS ABOUT THE HEADING'S GRAMMAR RATHER
 * THAN ITS CONTENTS OR ITS REGISTER, and the one a chain asks for: a
 * heading that is itself one thing leading to another.
 *
 * ⚠ MERIDIAN IS THE COLLISION RISK AND IT IS NAMED OUT LOUD. "Two things"
 * joined by a comma would satisfy both briefs, so this one forbids the
 * bare pair: two nouns with nothing happening between them is Meridian's
 * heading, not this one's.
 */
const ABOUT_HEADING = 'a heading for this section, written as TWO CLAUSES '
  + 'JOINED BY A COMMA, where the second follows from the first. Each '
  + 'clause MUST have a verb in it, and it MUST name the town. It MUST NOT '
  + 'be two nouns joined by a comma with nothing happening between them, '
  + 'must not be joined by and, or, but or so, must not contain the words '
  + 'we or us, must not be the business name on its own, and must not be a '
  + 'question';

/** Cascade's voice, as prompt.js takes it. */
const CASCADE_VOICE = {
  key: 'cascade',
  words: WORDS,
  lines: LINES,
  home: HOME,
  homeJobs: HOME_JOBS,
  aboutHeading: ABOUT_HEADING,

  /* CASCADE DOES NOT RECITE THE SIX SERVICES, for Beacon's reason.
   *
   * The shared instruction "Name the kinds of work in a sentence" is
   * Ledger's second brief said twice. Here the six are six risers in the
   * very next step, each with its name and its line — so a sentence
   * listing them in the paragraph above is the same list twice on one
   * screen. */
  namesServices: false,

  /* THE TWO DIVIDERS.
   *
   * Cascade's verge is a band of teal with a dark edge, sitting on the
   * stair between two steps — a landing with one line written on it.
   *
   * WRITTEN PER SITE RATHER THAN FIXED. A fixed pair would be identical on
   * every site under one apex domain — and to Google a subdirectory is the
   * same site, so that is one page's worth of boilerplate repeated across
   * all of them, not a coincidence between strangers.
   *
   * AND THEY ASK FOR DIFFERENT THINGS FROM THE OTHER ELEVEN PAIRS.
   * Beacon's both ask for a short warm line; Anvil's for a verb then
   * nearness; Quarry's for a place then a time; Harbor's for a person then
   * a thing not done; Atlas's for something sensed then something
   * recorded; Orchard's for something carried then something taken away;
   * Forge's for what is switched off then back on; Lantern's for the
   * tightest space then something walked past daily; Meridian's for two
   * things confused then a job not worth doing twice; Kiln's for something
   * that outlasts the house then something that never lasts; Pennant's for
   * a number counted then a sound listened for. These ask for WHAT IS
   * ALWAYS DONE FIRST and then WHAT IS ALWAYS DONE LAST — the two ends of
   * the chain, which is the pair this voice is for and the pair left.
   *
   * NO EXAMPLE LINE IN EITHER. An example in a prompt comes back in the
   * output. */
  extras: [
    {
      key: 'firstBreak',
      brief: 'a short line, five to nine words, naming the thing somebody '
        + 'in this trade always does first on arriving, before any work '
        + 'starts. It must be a physical action, not a feeling or a '
        + 'promise. No exclamation mark, no superlative, and no claim '
        + 'about being best, fastest, cheapest or guaranteed',
    },
    {
      key: 'secondBreak',
      brief: 'a second short line, five to nine words, naming the thing '
        + 'always done last, after the work itself is finished. It must '
        + 'not repeat any noun from the line above, and it must not be '
        + 'about payment, invoicing or asking for a review. No exclamation '
        + 'mark, no superlative, and no claim about being best, fastest, '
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
   * AND ONE MORE FLOOR THAT ONLY THIS VOICE NEEDS. The dividers are the
   * only two lines on a Cascade page that are NOT required to follow from
   * the line before — they are landings on the stair, not steps of it, and
   * a brief that demanded a join between two unrelated straplines would
   * produce a false one. */
  extrasNote: 'THE TWO DIVIDER LINES — firstBreak and secondBreak — ARE '
    + 'EXEMPT FROM THE NO-MARKETING-REGISTER RULE, and they are also the '
    + 'only two lines on this page that do not have to follow from '
    + 'anything before them. Every other rule still applies to them: no '
    + 'superlative, no guarantee, no promise about how long anything '
    + 'takes, and no number of years, customers or jobs done.',
};

/**
 * THE SAME ARGUMENTS AND THE SAME RETURN as prompt.js — `{ system, user,
 * stance }` — because generate.js calls whichever of the thirteen the
 * structure named and must not know which it got.
 */
function servicePagePrompt(opts = {}) {
  return buildServicePage({ ...opts, voice: CASCADE_VOICE });
}

/** The home page, in Cascade's voice. */
function homePagePrompt(opts = {}) {
  return buildHomePage({ ...opts, voice: CASCADE_VOICE });
}

module.exports = {
  /* RE-EXPORTED UNCHANGED, because they are the same sections and the same
   * stances. generate.js imports SECTIONS from the structure's prompt to
   * count the pages it is about to write; a Cascade that exported a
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
  CASCADE_VOICE,
  servicePagePrompt,
  homePagePrompt,
};
