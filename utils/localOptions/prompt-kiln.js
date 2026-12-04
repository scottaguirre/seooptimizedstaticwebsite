// utils/localOptions/prompt-kiln.js
//
// Kiln's voice.
//
// WHY — Edwin, 20 November: thirteen more layouts. Kiln is the eleventh
// structure and the fourth of the thirteen. The rule Beacon set on 30
// October still holds and this is the eleventh file to inherit it.
//
// WHAT THIS FILE IS NOT
//
// It is not a copy of prompt.js or of the nine voices beside it. Everything
// in prompt.js which is not voice was paid for in measured runs: the
// no-invented-figures rule, the concrete-noun rule, the spelling rule that
// had to be STATED rather than derived, the heading brief that had to stop
// describing the heading it wanted because a description is a slower
// dictation, and the five section jobs.
//
//     AN ELEVENTH PROMPT FILE WOULD COPY ALL OF THAT, AND A COPY DRIFTS.
//
// WHAT KILN ACTUALLY CHANGES
//
//   length    700-820 words a page.
//   register  MATERIAL. Every section is anchored to what things are made
//             of — copper, cast iron, plastic, plaster, tile, brick.
//   weight    carried by the substance. Ledger leans on the formality of
//             its headings, Beacon on headings carrying the scan, Anvil on
//             verbs, Quarry on the symptom, Harbor on the first clause,
//             Atlas on each block standing alone, Orchard on sounding like
//             a person, Forge on order, Lantern on place, Meridian on the
//             distinction. This leans on the reader learning what their
//             house is made of.
//
// FORGE IS TIME, LANTERN IS PLACE, MERIDIAN IS CONTRAST, KILN IS MATTER.
// Four voices on four different axes, which is what keeps them from
// collapsing into "a trade page, slightly reworded".
//
// WHY THE LENGTH IS WHAT IT IS. A block in the bond is a fixed-size object
// with a visible edge, like Orchard's card — but the PROSE is not in the
// blocks, only the six service names are. So the page's reading is an
// ordinary column and can run to a normal length; it is the wall that is
// short, and the wall is not written by the model.
//
//   node test-local-options-kiln.js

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

/** Kiln's length. */
const WORDS = { min: 700, max: 820 };

/**
 * The lines added to the system prompt, and nothing else is touched.
 *
 * WRITTEN AS RULES ABOUT SENTENCES, NOT AS AN ADJECTIVE. "Be concrete" is
 * the kind of instruction that competes with twenty others and loses — the
 * same failure the spelling line had before it was made explicit.
 *
 * NO EXAMPLE SENTENCES IN HERE. An example in a prompt comes back in the
 * output; that is the lesson the heading brief in prompt.js records.
 *
 * THE FIRST RULE IS THE ONE THAT MAKES THIS VOICE DIFFERENT FROM THE OTHER
 * TEN. Ledger and Beacon describe a trade in terms of what it IS, Anvil
 * what someone DOES, Quarry what the reader has NOTICED, Harbor the answer
 * arriving first, Atlas each block standing alone, Orchard being said out
 * loud, Forge the order, Lantern the place, Meridian the distinction. This
 * one is MATERIAL: everything is made of something, and saying what is
 * what makes a trade page sound like it was written by somebody who has
 * had their hands on it.
 *
 * THE BANNED SHORTCUT IS THE TEETH. "Be specific about materials" produces
 * prose that names a material once per page. Requiring it in EVERY
 * paragraph, and forbidding the catch-all words that let a model avoid
 * choosing, is what actually moves it.
 */
const LINES = [
  'HOW THIS PAGE IS WRITTEN — these are in addition to the rules above, '
  + 'and they do not replace any of them:',
  '',
  '- NAME THE MATERIAL. Every paragraph must say what something is made '
  + 'of — the metal, the plastic, the stone, the timber, the fabric.',
  '- Do not use these words at all: utilise, leverage, ensure, facilitate, '
  + 'comprehensive, seamless, cutting-edge, state-of-the-art, bespoke, '
  + 'robust, holistic.',
  '- Do not write unit, system, component, element, solution or material '
  + 'as a noun. Name the actual thing instead.',
  '- Say how a material behaves — what it does over years, what it does '
  + 'in cold, what it does when it is wet — rather than calling it good '
  + 'or bad.',
  '- Never say one material is better than another. Say what each one '
  + 'does differently.',
  '- Say the number of a thing when it is known and write around it when '
  + 'it is not. Never estimate one.',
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
const HOME = { sub: [16, 26], about: [34, 50] };

/**
 * What Kiln's three home-page paragraphs are about.
 *
 * ELEVEN SETS OF SUBJECTS NOW, AND THEY HAVE TO STAY ELEVEN. Thirty-three
 * briefs across the set, and the only way a thirty-fourth is new is by
 * being checked against the thirty-three — which is how Atlas's first draft
 * was caught repeating Quarry's.
 *
 * ALL THREE ARE ABOUT WHAT THINGS ARE MADE OF, which is what makes them
 * Kiln's. Nothing in the other ten sets is about material at all.
 */
const HOME_JOBS = [
  /* WHAT IS BEHIND THE WALL IN THIS PART OF THE WORLD — material, and
   * local, which is the combination no other brief has. Housing stock
   * differs by region and era, and a page that knows that sounds like a
   * local trade rather than a national one.
   *
   * THE GUARD IS AGAINST A SURVEY. "Your house will have X" is a
   * statement about a building nobody has seen. */
  'What the fittings and pipework in houses around here are typically made '
  + 'of, and how that has changed between the eras of building in the area '
  + '— what went in when, and what tends to be found behind a wall now. Do '
  + 'not say what any particular reader’s house has, do not diagnose '
  + 'anything, and do not give a price. Name the towns covered once, in the '
  + 'last sentence, without making them the subject.',

  /* HOW A MATERIAL FAILS, which is the honest version of "signs you need
   * our help" and is a different paragraph from Quarry's symptom brief:
   * that one is about what the READER has noticed, this is about what the
   * SUBSTANCE does.
   *
   * THE FENCE: no timescales. "Copper lasts fifty years" is a figure
   * nobody can stand behind from a static page. */
  'How the common materials in this trade behave as they age — what metal '
  + 'does that plastic does not, what happens at a joint between two '
  + 'different materials, what cold or damp does to each. Do not say how '
  + 'many years anything lasts, do not say which material is better, do '
  + 'not give a price or a range, and do not recommend replacing anything.',

  /* WHAT GETS CARRIED IN AND WHAT GETS CARRIED OUT — the material of the
   * WORK rather than of the building, which is the third face of the same
   * idea and belongs to nobody else.
   *
   * AND IT IS ONE SENTENCE FROM A BOAST. "We carry every part" is the
   * paragraph this must not be, so the brief asks what is GENERALLY true
   * of the trade and forbids claims about this business. */
  'What a job in this trade actually brings into a house and takes out of '
  + 'it — the parts, the offcuts, the old fittings, the packaging. Written '
  + 'as what the work involves, not as what this business always does: do '
  + 'not claim this business carries anything in particular, do not say it '
  + 'is tidier or better equipped than anyone else, do not mention a '
  + 'guarantee, and do not give a price.',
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
 * AND IT IS THE ELEVENTH SHAPE, CHECKED AGAINST THE OTHER TEN RATHER THAN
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
 *   Kiln      MUST NAME A MATERIAL
 *
 * AND THE DICTATION IS BANNED BY NAME. The obvious bad output here is
 * "Copper And Plastic In <town>", which is Meridian's shape wearing a
 * material — so this one forbids naming two.
 */
const ABOUT_HEADING = 'a heading for this section. It MUST name exactly '
  + 'one material — a metal, a plastic, a stone, a timber or a fabric — '
  + 'and it MUST name the town. It MUST NOT name two materials, must not '
  + 'contain the words we or us, must not be the business name on its own, '
  + 'must not be a question, and must not say the material is good, bad or '
  + 'better than anything else';

/** Kiln's voice, as prompt.js takes it. */
const KILN_VOICE = {
  key: 'kiln',
  words: WORDS,
  lines: LINES,
  home: HOME,
  homeJobs: HOME_JOBS,
  aboutHeading: ABOUT_HEADING,

  /* KILN DOES NOT RECITE THE SIX SERVICES, for Beacon's reason.
   *
   * The shared instruction "Name the kinds of work in a sentence" is
   * Ledger's second brief said twice. Here the six are a WALL of blocks in
   * the very next slab, each with its name and its line — so a sentence
   * listing them in the paragraph above is the same list twice on one
   * screen.
   *
   * The six are still GIVEN to the model — the list below names them, and a
   * page that contradicted them would be worse. */
  namesServices: false,

  /* THE TWO DIVIDERS.
   *
   * Kiln's break is a band of ash across the page between two slabs. It is
   * the only dark thing between the lintel and the hearth, so it reads as
   * a course of something different in the middle of the wall.
   *
   * WRITTEN PER SITE RATHER THAN FIXED. A fixed pair would be identical on
   * every site under one apex domain — and to Google a subdirectory is the
   * same site, so that is one page's worth of boilerplate repeated across
   * all of them, not a coincidence between strangers.
   *
   * AND THEY ASK FOR DIFFERENT THINGS FROM THE OTHER NINE PAIRS. Beacon's
   * both ask for a short warm line; Anvil's for a verb then nearness;
   * Quarry's for a place then a time; Harbor's for a person then a thing
   * not done; Atlas's for something sensed then something recorded;
   * Orchard's for something carried then something taken away; Forge's for
   * what is switched off then what is switched back on; Lantern's for the
   * tightest space then something walked past daily; Meridian's for two
   * things confused then a job not worth doing twice. These ask for
   * SOMETHING THAT OUTLASTS THE HOUSE and then SOMETHING THAT NEVER LASTS
   * — two materials, which is the pair left.
   *
   * NO EXAMPLE LINE IN EITHER. An example in a prompt comes back in the
   * output. */
  extras: [
    {
      key: 'firstBreak',
      brief: 'a short line, five to nine words, naming something in this '
        + 'trade that tends to outlast the building it is in. No '
        + 'exclamation mark, no superlative, and no claim about being best, '
        + 'fastest, cheapest or guaranteed',
    },
    {
      key: 'secondBreak',
      brief: 'a second short line, five to nine words, naming something in '
        + 'this trade that never lasts and always has to be done again. It '
        + 'must not repeat any noun from the line above. No exclamation '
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
   * AND ONE MORE FLOOR THAT ONLY THIS VOICE NEEDS. The second line is
   * about something that never lasts, which is one word away from a line
   * about other people's work failing — a claim about another trade,
   * written as a pleasantry. */
  extrasNote: 'THE TWO DIVIDER LINES — firstBreak and secondBreak — ARE '
    + 'EXEMPT FROM THE NO-MARKETING-REGISTER RULE. They are meant to be '
    + 'ordinary things a local business says to a customer. Every other '
    + 'rule still applies to them: no superlative, no guarantee, no promise '
    + 'about how long anything takes, and nothing that blames another '
    + 'trade for anything failing.',
};

/**
 * THE SAME ARGUMENTS AND THE SAME RETURN as prompt.js — `{ system, user,
 * stance }` — because generate.js calls whichever of the eleven the
 * structure named and must not know which it got.
 */
function servicePagePrompt(opts = {}) {
  return buildServicePage({ ...opts, voice: KILN_VOICE });
}

/** The home page, in Kiln's voice. */
function homePagePrompt(opts = {}) {
  return buildHomePage({ ...opts, voice: KILN_VOICE });
}

module.exports = {
  /* RE-EXPORTED UNCHANGED, because they are the same sections and the same
   * stances. generate.js imports SECTIONS from the structure's prompt to
   * count the pages it is about to write; a Kiln that exported a different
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
  KILN_VOICE,
  servicePagePrompt,
  homePagePrompt,
};
