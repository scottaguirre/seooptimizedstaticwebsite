// utils/localOptions/prompt-tideline.js
//
// Tideline's voice.
//
// WHY — Edwin, 20 November: thirteen more layouts. Tideline is the
// sixteenth structure and the ninth of the thirteen. The rule Beacon set
// on 30 October still holds and this is the sixteenth file to inherit it.
//
// WHAT THIS FILE IS NOT
//
// It is not a copy of prompt.js or of the fifteen voices beside it.
// Everything in prompt.js which is not voice was paid for in measured
// runs: the no-invented-figures rule, the concrete-noun rule, the spelling
// rule that had to be STATED rather than derived, the heading brief that
// had to stop describing the heading it wanted because a description is a
// slower dictation, and the five section jobs.
//
//     A SIXTEENTH PROMPT FILE WOULD COPY ALL OF THAT, AND A COPY DRIFTS.
//
// WHAT TIDELINE ACTUALLY CHANGES
//
//   length    710-880 words a page.
//   register  THRESHOLDS. The page is about the points at which one
//             answer becomes another: where a repair becomes a
//             replacement, where a small job becomes a large one, where
//             a thing that could wait stops being able to.
//   weight    carried by the line between two answers, not by either of
//             them.
//
// ⚠ IT IS NOT MERIDIAN AND IT IS NOT COMPASS, AND BOTH ARE CLOSE ENOUGH TO
// SAY SO.
//
//   meridian  two things a customer confuses, held apart. WHICH OF THESE
//             TWO IS IT.
//   compass   where this business's work stops. HOW FAR DOES THIS GO.
//   tideline  the point at which one answer turns into the other. WHEN
//             DOES THIS STOP BEING THAT.
//
// Meridian's two things stay two things. Compass's edge is around the
// business. This one is a line inside the JOB, and it moves.
//
// AND THE REGISTER IS THE ONE THE LAYOUT ASKS FOR. Every section on this
// structure rests on a rule with air above it — the page is literally a
// series of lines where one state ends and another begins.
//
//   node test-local-options-tideline.js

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

/** Tideline's length. */
const WORDS = { min: 710, max: 880 };

/**
 * The lines added to the system prompt, and nothing else is touched.
 *
 * WRITTEN AS RULES ABOUT SENTENCES, NOT AS AN ADJECTIVE. "Be nuanced" is
 * the kind of instruction that competes with twenty others and loses.
 *
 * NO EXAMPLE SENTENCES IN HERE. An example in a prompt comes back in the
 * output; that is the lesson the heading brief in prompt.js records.
 *
 * ⚠ THE FENCE IS THE IMPORTANT HALF AND IT IS UNUSUAL. A page about the
 * point where a repair becomes a replacement is one sentence from telling
 * somebody their boiler needs replacing — which is a diagnosis of a thing
 * nobody has looked at, made by a web page. The threshold may be
 * DESCRIBED. It may never be APPLIED to the reader.
 */
const LINES = [
  'HOW THIS PAGE IS WRITTEN — these are in addition to the rules above, '
  + 'and they do not replace any of them:',
  '',
  '- WRITE ABOUT THE POINT WHERE ONE ANSWER BECOMES ANOTHER. Each section '
  + 'should name a line of that kind and say what sits on each side of '
  + 'it.',
  '- Describe the line. Never place the reader on one side of it. Do not '
  + 'tell them what their own situation needs, and do not say what will '
  + 'happen in their house.',
  '- Do not use these words at all: utilise, leverage, ensure, facilitate, '
  + 'comprehensive, seamless, cutting-edge, state-of-the-art, bespoke, '
  + 'robust, holistic.',
  '- Where the line is genuinely a judgement, say that it is a judgement '
  + 'and say what it is made on. Do not pretend it is a rule.',
  '- No urgency. Do not say a decision cannot wait, and do not use the '
  + 'words urgent, emergency or immediately.',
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
const HOME = { sub: [17, 26], about: [30, 44] };

/**
 * What Tideline's three home-page paragraphs are about.
 *
 * SIXTEEN SETS OF SUBJECTS NOW, AND THEY HAVE TO STAY SIXTEEN. Forty-eight
 * briefs across the set, and the only way a forty-ninth is new is by being
 * checked against the forty-eight — which is how Atlas's first draft was
 * caught repeating Quarry's.
 *
 * ALL THREE ARE A LINE RATHER THAN A SUBJECT, which is what makes them
 * Tideline's: repair against replacement, one visit against two, wait
 * against do not wait. Each is a threshold somebody in the trade actually
 * has to judge.
 */
const HOME_JOBS = [
  /* REPAIR AGAINST REPLACEMENT, which is the threshold every trade has
   * and which no brief in forty-eight touches. Meridian holds two things
   * apart; this is the moment one becomes the other.
   *
   * ⚠ AND IT IS ONE SENTENCE FROM "yours probably needs replacing",
   * which is a diagnosis made by a web page about a thing nobody has
   * looked at. Forbidden by name. */
  'The point at which repairing something in this trade stops making '
  + 'sense and replacing it starts to — what is weighed, and by whom. '
  + 'Describe the judgement without making it: do not say what any '
  + 'particular reader should do, do not say anything about the age at '
  + 'which things should be replaced as if it were a rule, and do not '
  + 'give a price. Name the towns covered once, in the last sentence, '
  + 'without making them the subject.',

  /* ONE VISIT AGAINST TWO, which is the threshold a customer notices and
   * nobody writes down.
   *
   * THE FENCE IS A PROMISE ABOUT TIME. A paragraph about what makes a job
   * take two visits will offer to do it in one unless told not to. */
  'What decides whether a job of this kind is finished in one visit or '
  + 'needs a second — access, what is found, what has to be ordered. Do '
  + 'not promise that anything will be done in one visit, do not say how '
  + 'long a visit takes, do not say how quickly anybody can return, and '
  + 'do not give a price.',

  /* WHAT CAN WAIT AND WHAT CANNOT — the most useful threshold on the page
   * and the most dangerous, which is why its fence is the longest in the
   * set.
   *
   *     A PAGE THAT FRIGHTENS SOMEBODY INTO CALLING HAS SOLD
   *     SOMETHING, AND THIS PRODUCT DOES NOT DO THAT. */
  'What tends to be able to wait in this trade and what tends not to, and '
  + 'what the difference usually turns on. Written as an account of how '
  + 'the trade thinks about it, not as advice: do not tell the reader '
  + 'anything is urgent, do not use the words urgent, emergency or '
  + 'immediately, do not describe a worst case, do not say what waiting '
  + 'costs, and do not mention a price or an out-of-hours charge.',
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
 * AND IT IS THE SIXTEENTH SHAPE, CHECKED AGAINST THE OTHER FIFTEEN RATHER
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
 *   Tideline  MUST END WITH THE NAME OF THE TOWN
 *
 * ⚠ ATLAS IS THE MIRROR AND THAT IS THE WHOLE IDEA. Atlas begins with the
 * town so the page can be read down one edge; this ends with it, so every
 * heading arrives at the same place — which is what a tide mark does.
 *
 * AND THE TWO CANNOT BOTH BE SATISFIED unless the heading is the town and
 * nothing else, which the length floor prevents.
 */
const ABOUT_HEADING = 'a heading for this section that MUST END WITH THE '
  + 'NAME OF THE TOWN, with no word after it of any kind, not even a '
  + 'state, an abbreviation or a full stop. It MUST be at least four '
  + 'words long. It MUST NOT begin with the town, must not contain the '
  + 'words we, us or our, must not be the business name with a place '
  + 'after it, must not be a question, and must not be longer than ten '
  + 'words';

/** Tideline's voice, as prompt.js takes it. */
const TIDELINE_VOICE = {
  key: 'tideline',
  words: WORDS,
  lines: LINES,
  home: HOME,
  homeJobs: HOME_JOBS,
  aboutHeading: ABOUT_HEADING,

  /* TIDELINE DOES NOT RECITE THE SIX SERVICES, for Beacon's reason.
   *
   * The shared instruction "Name the kinds of work in a sentence" is
   * Ledger's second brief said twice. Here the six are six lines of their
   * own in the very next mark — so a sentence listing them in the
   * paragraph above is the same list twice on one screen. */
  namesServices: false,

  /* THE TWO DIVIDERS.
   *
   * Tideline's slack is a band of indigo with no rule under it — the one
   * thing on the page the tide did not leave, which is what makes the
   * marks either side of it read as marks.
   *
   * WRITTEN PER SITE RATHER THAN FIXED. A fixed pair would be identical on
   * every site under one apex domain — and to Google a subdirectory is the
   * same site, so that is one page's worth of boilerplate repeated across
   * all of them, not a coincidence between strangers.
   *
   * AND THEY ASK FOR DIFFERENT THINGS FROM THE OTHER FOURTEEN PAIRS. The
   * ones before this asked for: a warm line twice; a verb then nearness;
   * a place then a time; a person then a thing not done; something sensed
   * then something recorded; something carried then something taken away;
   * what is switched off then back on; the tightest space then something
   * walked past daily; two things confused then a job not worth doing
   * twice; something that outlasts the house then something that never
   * lasts; a number counted then a sound listened for; what is done first
   * then what is done last; the smallest job worth a visit then a job not
   * done; the smallest part then the largest object. These ask for A
   * THING THAT IS ALWAYS WORTH FIXING and then A THING THAT IS NEVER
   * WORTH FIXING TWICE — the two ends of this voice's own line, and the
   * pair left.
   *
   * NO EXAMPLE LINE IN EITHER. An example in a prompt comes back in the
   * output. */
  extras: [
    {
      key: 'firstBreak',
      brief: 'a short line, five to nine words, naming one thing in this '
        + 'trade that is nearly always worth repairing rather than '
        + 'replacing. It must name the actual thing. No exclamation mark, '
        + 'no superlative, no price, and no claim about being best, '
        + 'fastest, cheapest or guaranteed',
    },
    {
      key: 'secondBreak',
      brief: 'a second short line, five to nine words, naming one thing in '
        + 'this trade that is not worth repairing a second time. It must '
        + 'not repeat any noun from the line above, must not name a brand, '
        + 'and must not say or imply that the reader’s own one needs '
        + 'replacing. No exclamation mark, no superlative, and no claim '
        + 'about being best, fastest, cheapest or guaranteed',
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
   * AND THE SECOND HALF IS THIS VOICE'S OWN AND IS NOT LIFTED AT ALL. The
   * body rule that forbids placing the reader on one side of a line
   * applies to these two lines with full force, because a nine-word
   * strapline naming a thing not worth fixing twice is exactly where a
   * diagnosis would hide. */
  extrasNote: 'THE TWO DIVIDER LINES — firstBreak and secondBreak — ARE '
    + 'EXEMPT FROM THE NO-MARKETING-REGISTER RULE, but NOT from the rule '
    + 'against placing the reader on one side of a line: neither may say '
    + 'or imply anything about the reader’s own situation. Every other '
    + 'rule still applies to them: no superlative, no guarantee, no '
    + 'promise about how long anything takes, and no number of years, '
    + 'customers or jobs done.',
};

/**
 * THE SAME ARGUMENTS AND THE SAME RETURN as prompt.js — `{ system, user,
 * stance }` — because generate.js calls whichever of the sixteen the
 * structure named and must not know which it got.
 */
function servicePagePrompt(opts = {}) {
  return buildServicePage({ ...opts, voice: TIDELINE_VOICE });
}

/** The home page, in Tideline's voice. */
function homePagePrompt(opts = {}) {
  return buildHomePage({ ...opts, voice: TIDELINE_VOICE });
}

module.exports = {
  /* RE-EXPORTED UNCHANGED, because they are the same sections and the same
   * stances. generate.js imports SECTIONS from the structure's prompt to
   * count the pages it is about to write; a Tideline that exported a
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
  TIDELINE_VOICE,
  servicePagePrompt,
  homePagePrompt,
};
