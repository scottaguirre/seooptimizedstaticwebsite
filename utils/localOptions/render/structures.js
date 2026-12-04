// utils/localOptions/render/structures.js
//
// Which markup, which stylesheet and which prompts go together.
//
// THE ONLY FILE THAT KNOWS ABOUT BOTH HALVES. theme.js holds the
// stylesheets; ledger's pages.js and each structure's own pages.js hold the
// markup. They
// cannot be joined in theme.js, because chrome.js imports CSS_PATH from it —
// theme -> pages -> chrome -> theme is a require cycle, and Node resolves
// one by handing somebody a half-built module rather than by failing.
//
//     A CYCLE DOES NOT THROW. IT HANDS YOU AN EMPTY OBJECT
//     AND LETS YOU FIND OUT AT RENDER TIME.
//
// So the seam is here, and renderSite.js asks this file rather than knowing
// any structure's name.
//
// WHAT A STRUCTURE OWNS, AND WHAT IT DOES NOT
//
//   owns      the stylesheet, every class and id, the page builders, the
//             prompts the model is given
//   does not  the ring, the three-link body cap, the hero rotation, the
//             schema, the canonical, the Search Console tags, the legal
//             copy, which services exist, what a page is called
//
// Everything in the second column is a rule about the SITE. A structure that
// re-decided any of them would not be a second layout; it would be a second
// product wearing the first one's wizard.

'use strict';

const { STRUCTURES, DEFAULT_STRUCTURE, CSS_PATH } = require('./theme');

const ledgerPages = require('./pages');
const beaconPages = require('./beacon/pages');
const anvilPages = require('./anvil/pages');
const quarryPages = require('./quarry/pages');
const harborPages = require('./harbor/pages');
const atlasPages = require('./atlas/pages');
const orchardPages = require('./orchard/pages');
const forgePages = require('./forge/pages');
const lanternPages = require('./lantern/pages');
const meridianPages = require('./meridian/pages');
const kilnPages = require('./kiln/pages');
const pennantPages = require('./pennant/pages');
const cascadePages = require('./cascade/pages');
const compassPages = require('./compass/pages');
const latticePages = require('./lattice/pages');
const tidelinePages = require('./tideline/pages');
const granaryPages = require('./granary/pages');
const emberPages = require('./ember/pages');
const thicketPages = require('./thicket/pages');
const spindlePages = require('./spindle/pages');

const ledgerPrompt = require('../prompt');
const beaconPrompt = require('../prompt-beacon');
const anvilPrompt = require('../prompt-anvil');
const quarryPrompt = require('../prompt-quarry');
const harborPrompt = require('../prompt-harbor');
const atlasPrompt = require('../prompt-atlas');
const orchardPrompt = require('../prompt-orchard');
const forgePrompt = require('../prompt-forge');
const lanternPrompt = require('../prompt-lantern');
const meridianPrompt = require('../prompt-meridian');
const kilnPrompt = require('../prompt-kiln');
const pennantPrompt = require('../prompt-pennant');
const cascadePrompt = require('../prompt-cascade');
const compassPrompt = require('../prompt-compass');
const latticePrompt = require('../prompt-lattice');
const tidelinePrompt = require('../prompt-tideline');
const granaryPrompt = require('../prompt-granary');
const emberPrompt = require('../prompt-ember');
const thicketPrompt = require('../prompt-thicket');
const spindlePrompt = require('../prompt-spindle');

/** key -> the page builders and the prompts that belong to that stylesheet. */
const PARTS = {
  ledger: { pages: ledgerPages, prompt: ledgerPrompt },
  beacon: { pages: beaconPages, prompt: beaconPrompt },
  anvil: { pages: anvilPages, prompt: anvilPrompt },
  /* QUARRY IS REGISTERED AND NOT YET OFFERED, and those are two different
   * files on purpose. Being in here means `structure: 'quarry'` builds a
   * Quarry site — which is what makes it testable at all. What a human may
   * PICK is decided in designs.js, where Quarry's row is tagged to a mode
   * that has no wizard behind it yet.
   *
   *     A STRUCTURE NOBODY CAN RENDER IS A STRUCTURE NOBODY CAN TEST.
   *     SO IT IS REGISTERED FIRST AND OFFERED LAST. */
  quarry: { pages: quarryPages, prompt: quarryPrompt },

  /* HARBOR — the second of the five, and the first that is not a stack of
   * bands. Registered the same way and for the same reason: a structure
   * nobody can render is a structure nobody can test. What a human may
   * PICK is decided in designs.js. */
  harbor: { pages: harborPages, prompt: harborPrompt },

  /* ATLAS — the third of the five, and the first whose headings are not
   * above anything. Registered the same way and for the same reason: a
   * structure nobody can render is a structure nobody can test. What a
   * human may PICK is decided in designs.js. */
  atlas: { pages: atlasPages, prompt: atlasPrompt },

  /* ORCHARD — the fourth of the five, and the first that does not run
   * straight down the middle. Registered the same way and for the same
   * reason: a structure nobody can render is a structure nobody can test.
   * What a human may PICK is decided in designs.js. */
  orchard: { pages: orchardPages, prompt: orchardPrompt },

  /* FORGE — the eighth, and the first of the thirteen Edwin asked for on 20
   * November. Registered the same way and for the same reason: a structure
   * nobody can render is a structure nobody can test. What a human may PICK
   * is decided in designs.js, where its row is tagged to the Cloudflare
   * mode like the four above it. */
  forge: { pages: forgePages, prompt: forgePrompt },

  /* LANTERN — the ninth, and the second of the thirteen. */
  lantern: { pages: lanternPages, prompt: lanternPrompt },

  /* MERIDIAN — the tenth, and the third of the thirteen. */
  meridian: { pages: meridianPages, prompt: meridianPrompt },

  /* KILN — the eleventh, and the fourth of the thirteen. */
  kiln: { pages: kilnPages, prompt: kilnPrompt },

  /* PENNANT — the twelfth, and the fifth of the thirteen. The only one
   * whose prose is set in two columns, which is a reading shape rather
   * than a page shape and is why it is not a rearrangement of any of the
   * eleven above it. */
  pennant: { pages: pennantPages, prompt: pennantPrompt },

  /* CASCADE — the thirteenth, and the sixth of the thirteen. The only one
   * that descends: each section starts further along the stair than the
   * one above it and rides up over its bottom edge. */
  cascade: { pages: cascadePages, prompt: cascadePrompt },

  /* COMPASS — the fourteenth, and the seventh of the thirteen. The only
   * one whose section labels are not horizontal: each sits turned on its
   * side in a 2.6rem gutter, so the prose keeps the full measure. */
  compass: { pages: compassPages, prompt: compassPrompt },

  /* LATTICE — the fifteenth, and the eighth of the thirteen. The only one
   * with no gaps in it: the cells touch and a single hairline belongs to
   * both of them, so the page is a drawn grid rather than a column of
   * objects on a background. */
  lattice: { pages: latticePages, prompt: latticePrompt },

  /* TIDELINE — the sixteenth, and the ninth of the thirteen. The only
   * one whose content hangs from the bottom: every section rests on a
   * heavy rule with air above it, where fifteen structures fill
   * downward from the top. */
  tideline: { pages: tidelinePages, prompt: tidelinePrompt },

  /* GRANARY — the seventeenth, and the tenth of the thirteen. The only
   * symmetrical one, and the only one whose measure changes from section
   * to section: the page swells and pinches down the middle. */
  granary: { pages: granaryPages, prompt: granaryPrompt },

  /* EMBER — the eighteenth, and the eleventh of the thirteen. The only
   * one whose PAGE is dark rather than its bars, and the only one where
   * the writing wraps around the photograph instead of starting under
   * it. */
  ember: { pages: emberPages, prompt: emberPrompt },

  /* THICKET — the nineteenth, and the twelfth of the thirteen. The only
   * one whose photograph is a tall vertical trunk rather than a
   * landscape band, and the only one laid out by named grid areas, so
   * the markup reads heading, picture, prose while the screen shows the
   * trunk down the left of all three. */
  thicket: { pages: thicketPages, prompt: thicketPrompt },

  /* SPINDLE — the twentieth and last. The only page in the set with no
   * colour on it at all, and the only one with a hanging indent: every
   * heading, tag and list item pulls its first line back to the true
   * left margin while the reading stays indented. */
  spindle: { pages: spindlePages, prompt: spindlePrompt },
};

/**
 * Everything one structure is, never undefined.
 *
 * FALLS BACK RATHER THAN THROWS, which is the opposite of what
 * normalizeSiteMode() does with a bad mode, on purpose. An unknown MODE must
 * not quietly build a different product; an unknown STRUCTURE is a cosmetic
 * choice, and refusing to build a paid-for site over a typo in a layout name
 * would be the worse failure.
 *
 * THE PARTS ARE LOOKED UP BY THE RESOLVED KEY, not by the string that came
 * in. `structureFor('beocn')` returns Ledger, and this has to return
 * LEDGER's pages with it — a stylesheet from one structure and markup from
 * another renders a page where every selector misses and nothing throws.
 */
function structureFor(key) {
  const theme = STRUCTURES[String(key || '').trim().toLowerCase()]
    || STRUCTURES[DEFAULT_STRUCTURE];

  const parts = PARTS[theme.key] || PARTS[DEFAULT_STRUCTURE];

  return { ...theme, ...parts };
}

/** The keys a wizard may offer, in the order they were built. */
function structureKeys() {
  return Object.keys(STRUCTURES).filter(key => PARTS[key]);
}

module.exports = { structureFor, structureKeys, PARTS, CSS_PATH, DEFAULT_STRUCTURE };
