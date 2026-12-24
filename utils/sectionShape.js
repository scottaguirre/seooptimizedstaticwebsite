// utils/sectionShape.js
//
// Is this what the page generators promised to return?
//
//   const { badSection } = require('./sectionShape');
//   const bad = badSection(parsed);
//   if (bad) throw new Error(`Malformed section: ${bad}`);
//
//
// ⚠ WHAT THIS EXISTS FOR, AND IT COST A SIX-MINUTE BUILD
//
// generatePagesContent and generateLocationPagesContent both checked that
// `section1` existed, had a heading and had paragraphs — and checked nothing
// at all about section2 onward. So a reply like
//
//     { section1: { heading, paragraphs }, section2: { heading: "Nearby" } }
//
// was accepted as success, handed on, and crashed four functions later:
//
//     TypeError: Cannot read properties of undefined (reading 'map')
//         at injectPagesInterlinks (injectPagesInterlinks.js:193)
//         at buildLocationPages (buildLocationPages.js:318)
//
// 24 December, 15 of 22 pages written, six minutes in, credits already
// taken. A fortnight earlier the same loop threw on `.replace` instead of
// `.map` because a paragraph inside a valid array was null — the sibling of
// this, from the same cause.
//
//     THE POINT IS WHERE THE FAILURE LANDS, NOT WHETHER IT HAPPENS.
//
// A model will sometimes return the wrong shape; that is not a bug anybody
// can fix. Caught at the generator, the caller RETRIES and usually gets a
// clean reply on the second ask. Caught in the renderer, there is nothing to
// do but throw away the whole site.
//
//
// ⚠ ONE MODULE, NOT A COPY IN EACH GENERATOR
//
// The first version of this fix pasted the same function into both files.
// Two copies of a rule is the thing half the comments in this codebase are
// about — the one that gets fixed and the one that does not. It is also what
// made this bug possible: the "check section1" rule was written twice, and
// both copies were half a rule.
//
// Requiring it from here costs the generators one line each and gives the
// test suite something it can load WITHOUT an OpenAI client, a prompt
// builder and the node_modules behind them. test-generators-parse.js records
// why that matters: coverage that cannot be run where the edit is made is
// coverage nobody has.

'use strict';

/**
 * The first thing wrong with a parsed page-content reply, or '' if nothing.
 *
 * A SENTENCE, NOT A BOOLEAN. It goes into the thrown message and from there
 * into logs/pages-content-failed.json, so "section3 has no paragraphs array"
 * is the difference between knowing what the model did and guessing.
 *
 * @param {object} parsed  the object the model's JSON parsed to
 * @returns {string}       '' when every section is usable
 */
function badSection(parsed) {
  if (!parsed || 'object' !== typeof parsed) return 'the reply is not an object';

  for (const [key, section] of Object.entries(parsed)) {
    if (!section || 'object' !== typeof section || Array.isArray(section)) {
      return `${key} is not a section`;
    }

    /* ⚠ THE ARRAY ITSELF. This is the shape that crashed: a section with a
     * heading and no paragraphs at all. */
    if (!Array.isArray(section.paragraphs)) {
      return `${key} has no paragraphs array`;
    }

    /* ⚠ AND WHAT IS IN IT. A null or undefined entry inside an otherwise
     * valid array is the sibling bug — same loop, same cause, different
     * property. Checking only the array would leave half the hole open. */
    const at = section.paragraphs.findIndex(p => 'string' !== typeof p);

    if (-1 !== at) return `${key} paragraph ${at + 1} is not text`;
  }

  return '';
}

module.exports = { badSection };
