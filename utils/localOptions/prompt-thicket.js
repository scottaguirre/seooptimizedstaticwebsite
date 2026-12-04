// utils/localOptions/prompt-thicket.js
//
// Thicket's voice.
//
// WHY — Edwin, 20 November: thirteen more layouts. Thicket is the
// nineteenth structure and the twelfth of the thirteen. The rule Beacon
// set on 30 October still holds and this is the nineteenth file to
// inherit it.
//
// WHAT THIS FILE IS NOT
//
// It is not a copy of prompt.js or of the eighteen voices beside it.
// Everything in prompt.js which is not voice was paid for in measured
// runs: the no-invented-figures rule, the concrete-noun rule, the
// spelling rule that had to be STATED rather than derived, the heading
// brief that had to stop describing the heading it wanted because a
// description is a slower dictation, and the five section jobs.
//
//     A NINETEENTH PROMPT FILE WOULD COPY ALL OF THAT, AND A COPY
//     DRIFTS.
//
// WHAT THICKET ACTUALLY CHANGES
//
//   length    560-710 words a page.
//   register  SORTING. One word on a price list covers several different
//             pieces of work. This voice separates them and says what
//             puts a particular job in one kind rather than another.
//   weight    carried by the TEST, not by the list. A page that names
//             four kinds and does not say what sorts them has given the
//             reader four new words and no way to use any of them.
//
// ⚠ AND THE FAILURE MODE IS A LIST, WHICH LOOKS LIKE SUCCESS.
//
//     "THERE ARE SEVERAL TYPES OF DRAIN BLOCKAGE" IS NOT A
//     CLASSIFICATION. IT IS AN ANNOUNCEMENT THAT ONE EXISTS.
//
// Ask for kinds and the model returns a tidy list of three nouns and
// moves on. The rules below therefore ask for three things at once: the
// kinds, the test that sorts them, and which one the reader is most
// likely to have — because a taxonomy a reader cannot place themselves in
// is a taxonomy written for somebody else.
//
// AND IT IS NOT MERIDIAN AND IT IS NOT EMBER, WHICH ARE THE TWO NEAREST.
//
//   Meridian  holds TWO things apart: a contrast, and the reader can
//             tell which is which once it is explained.
//   Ember     names two jobs that look identical and CANNOT be told
//             apart until somebody has opened them.
//   Thicket   sorts THREE OR MORE into kinds, and the whole value is the
//             rule that does the sorting.
//
// Two is a contrast. Three with a test is a classification. The briefs
// below say three or more out loud, because "several" comes back as two.
//
// AND THE REGISTER IS THE ONE THE LAYOUT ASKS FOR. The page is a tall
// trunk of a photograph beside a narrow column of reading, which is a
// shape that suits a page working through a set one kind at a time and
// suits a page of sweeping claims not at all.
//
//   node test-local-options-thicket.js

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

/** Thicket's length. */
const WORDS = { min: 560, max: 710 };

/**
 * The lines added to the system prompt, and nothing else is touched.
 *
 * WRITTEN AS RULES ABOUT SENTENCES, NOT AS AN ADJECTIVE. "Be organised"
 * is the kind of instruction that competes with twenty others and loses.
 *
 * NO EXAMPLE SENTENCES IN HERE. An example in a prompt comes back in the
 * output; that is the lesson the heading brief in prompt.js records.
 *
 * ⚠ THE SORTING RULE IS THE TEETH AND IT HAS TO NAME THE TEST. Ask for
 * kinds and you get a list of nouns. Ask for the kinds AND what puts a
 * job in one of them, and the paragraph has to contain something the
 * reader can actually apply to their own house.
 */
const LINES = [
  'HOW THIS PAGE IS WRITTEN — these are in addition to the rules above, '
  + 'and they do not replace any of them:',
  '',
  '- WHERE ONE WORD COVERS SEVERAL DIFFERENT PIECES OF WORK, SORT THEM: '
  + 'name three or more kinds, and say what puts a particular job in one '
  + 'kind rather than another.',
  '- Never write that there are several types, various kinds or a number '
  + 'of different causes and leave it there. A set with no members named '
  + 'is a list that was not written.',
  '- A kind that is named must be distinguishable from the others by '
  + 'something a reader could notice or be told. Do not separate kinds by '
  + 'how serious they are.',
  '- Do not use these words at all: utilise, leverage, ensure, '
  + 'facilitate, comprehensive, seamless, cutting-edge, state-of-the-art, '
  + 'bespoke, robust, holistic.',
  '- Two is a contrast, not a classification. Where only two kinds exist, '
  + 'say so plainly and spend the paragraph on the test that tells them '
  + 'apart.',
  '- Do not rank the kinds by cost and do not say which is dearest.',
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
const HOME = { sub: [15, 25], about: [29, 43] };

/**
 * What Thicket's three home-page paragraphs are about.
 *
 * NINETEEN SETS OF SUBJECTS NOW, AND THEY HAVE TO STAY NINETEEN.
 * Fifty-seven briefs across the set, and the only way a fifty-eighth is
 * new is by being checked against the fifty-seven — which is how Atlas's
 * first draft was caught repeating Quarry's.
 *
 * ALL THREE ARE A SET WITH A TEST, which is what makes them Thicket's:
 * one word that covers several jobs, the order causes are ruled out in,
 * and which jobs are really the same job under two names.
 */
const HOME_JOBS = [
  /* ONE WORD, SEVERAL JOBS. The classification a customer meets first,
   * because it is the word they typed into a search box.
   *
   * THE FENCE IS PRICE AND SEVERITY. A paragraph sorting jobs into kinds
   * will rank them by cost or by how bad they are unless told not to,
   * and both turn a taxonomy into a sales ladder. */
  'One word customers use for this trade that actually covers three or '
  + 'more different pieces of work, and what puts a given job in one of '
  + 'them rather than another. Name the kinds and name the thing that '
  + 'sorts them — something a reader could notice or be told, not how '
  + 'serious it is. Do not rank them by price, do not give any figure, '
  + 'and do not say which the reader probably has. Name the towns covered '
  + 'once, in the last sentence, without making them the subject.',

  /* THE ORDER OF ELIMINATION, which is how a trade actually classifies
   * and which nothing in fifty-seven describes.
   *
   * ⚠ AND IT IS NOT COMPASS. Compass's exclusions are about work this
   * business does not take on — a boundary around the offer. This is
   * about ruling out CAUSES during a job, which is a method and not a
   * policy. The brief says so, because the two collapse into each other
   * at the first opportunity. */
  'The order things get ruled out in on a typical call in this trade — '
  + 'what is checked first because it is quickest to eliminate, and what '
  + 'is left to last because getting at it costs the most time. This is '
  + 'about ruling out possible causes during a job: do not write about '
  + 'work the business does not offer or does not take on. Do not '
  + 'estimate how long any step takes, do not give a price, and do not '
  + 'say the reader should try any of it.',

  /* WHICH TWO NAMES ARE ONE JOB, the inverse of sorting and the paragraph
   * that saves a customer the most trouble.
   *
   * THE FENCE: this must not become a complaint about what other trades
   * or other customers call things. */
  'Two or more things in this trade that are asked for under different '
  + 'names and turn out to be the same piece of work, and one that sounds '
  + 'like a single job and is really two. Say what makes them the same or '
  + 'separate. Do not say anyone is using the wrong word, do not '
  + 'criticise other trades or other customers, do not mention price, and '
  + 'do not promise either is quick.',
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
 * AND IT IS THE NINETEENTH SHAPE, CHECKED AGAINST THE OTHER EIGHTEEN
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
 *
 * ⚠ CASCADE IS THE ONE IT HAS TO BE FENCED AGAINST, not Ledger. Cascade
 * asks for two clauses joined by a COMMA, which is the same shape of
 * requirement one mark along. A colon is not a comma, and the halves do
 * different jobs: Cascade's second clause FOLLOWS FROM the first, and
 * this one's second half SORTS the first. The brief says what each half
 * is for rather than only naming the punctuation, because a rule that
 * only names a mark gets a comma sentence with a colon in it.
 *
 * AND IT IS THE RIGHT SHAPE FOR THIS AXIS. A colon is the punctuation of
 * a set and its members, which is what this whole voice is about.
 */
const ABOUT_HEADING = 'a heading for this section that MUST CONTAIN A '
  + 'COLON, with a group or a kind of work named before it and what '
  + 'separates or sorts that group named after it. It MUST name the town '
  + 'on one side of the colon or the other. Both halves must be able to '
  + 'stand on their own. It MUST NOT be a question, must not be two full '
  + 'sentences, must not use a comma to join two clauses, must not be the '
  + 'business name on its own, and must not be longer than eleven words';

/** Thicket's voice, as prompt.js takes it. */
const THICKET_VOICE = {
  key: 'thicket',
  words: WORDS,
  lines: LINES,
  home: HOME,
  homeJobs: HOME_JOBS,
  aboutHeading: ABOUT_HEADING,

  /* THICKET DOES NOT RECITE THE SIX SERVICES, for Beacon's reason.
   *
   * The shared instruction "Name the kinds of work in a sentence" is
   * Ledger's second brief said twice. Here the six are six boxes in the
   * very next section — so a sentence listing them in the paragraph
   * above is the same list twice on one screen.
   *
   * ⚠ AND ON THIS VOICE IT WOULD BE WORSE THAN ELSEWHERE. A page whose
   * whole job is sorting work into kinds, opening with a flat list of
   * six service names, teaches the reader that the sorting is cosmetic. */
  namesServices: false,

  /* THE TWO DIVIDERS.
   *
   * Thicket's spinney is a band of bottle green across the page.
   *
   * WRITTEN PER SITE RATHER THAN FIXED. A fixed pair would be identical on
   * every site under one apex domain — and to Google a subdirectory is the
   * same site, so that is one page's worth of boilerplate repeated across
   * all of them, not a coincidence between strangers.
   *
   * AND THEY ASK FOR DIFFERENT THINGS FROM THE OTHER SEVENTEEN PAIRS. The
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
   * always obvious. These ask for A WORD THAT MEANS TWO JOBS and then THE
   * ONE QUESTION THAT SORTS THEM — the two halves of this voice, and the
   * pair left.
   *
   * NO EXAMPLE LINE IN EITHER. An example in a prompt comes back in the
   * output. */
  extras: [
    {
      key: 'firstBreak',
      brief: 'a short line, five to nine words, naming one word used in '
        + 'this trade that means more than one job. It must be the word '
        + 'itself rather than a remark about words being confusing. No '
        + 'exclamation mark, no superlative, no price, and no claim about '
        + 'being best, fastest, cheapest or guaranteed',
    },
    {
      key: 'secondBreak',
      brief: 'a second short line, five to nine words, giving the one '
        + 'question that tells two similar jobs in this trade apart. It '
        + 'must be answerable by someone standing in their own house, it '
        + 'must not repeat any noun from the line above, and it must not '
        + 'tell the reader to call. No exclamation mark, no superlative, '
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
   * AND THE SORTING RULE IS LIFTED TOO, BECAUSE IT CANNOT BE OBEYED IN
   * NINE WORDS. A line naming one word that means two jobs has no room to
   * also name three kinds and the test between them; demanding that would
   * produce a line that does neither. */
  extrasNote: 'THE TWO DIVIDER LINES — firstBreak and secondBreak — ARE '
    + 'EXEMPT FROM THE NO-MARKETING-REGISTER RULE, and they are also '
    + 'exempt from the rule about naming three or more kinds, which '
    + 'cannot be done in nine words. They are NOT exempt from the rule '
    + 'against separating kinds by how serious they are. Every other rule '
    + 'still applies: no superlative, no guarantee, no promise about how '
    + 'long anything takes, and no number of years, customers or jobs '
    + 'done.',
};

/**
 * THE SAME ARGUMENTS AND THE SAME RETURN as prompt.js — `{ system, user,
 * stance }` — because generate.js calls whichever of the nineteen the
 * structure named and must not know which it got.
 */
function servicePagePrompt(opts = {}) {
  return buildServicePage({ ...opts, voice: THICKET_VOICE });
}

/** The home page, in Thicket's voice. */
function homePagePrompt(opts = {}) {
  return buildHomePage({ ...opts, voice: THICKET_VOICE });
}

module.exports = {
  /* RE-EXPORTED UNCHANGED, because they are the same sections and the same
   * stances. generate.js imports SECTIONS from the structure's prompt to
   * count the pages it is about to write; a Thicket that exported a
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
  THICKET_VOICE,
  servicePagePrompt,
  homePagePrompt,
};
