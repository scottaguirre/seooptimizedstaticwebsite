// utils/heroSizes.js
//
// The four sizes a hero image is published at.
//
//   const { HERO_SIZES, heroSize } = require('./heroSizes');
//   heroSize('heroDesktop')   ->  { width: 1250, height: 700 }
//
//
// ⚠ WHY THIS FILE EXISTS, WHICH IS THE SAME REASON utils/logoSizes.js DOES
//
// Its header says it in one line: "a second copy anywhere means the preview
// can disagree with the site". The hero had no such file, and the numbers
// were written out in contentModel.js — so they were also written out, by
// hand, in the WordPress theme generators, and nothing checked that the two
// agreed.
//
//     THE TEMPLATES DECLARE THESE AS THE <img> width AND height.
//
// That is what makes them load-bearing rather than documentation. The
// browser reserves exactly that much space before the file arrives, which is
// what stops the page jumping as images load — and it then draws whatever
// file turns up INTO that space. A hero that is not these dimensions is a
// hero the browser stretches or squashes, and it will look fine to whoever
// uploaded it, because they are looking at their own picture rather than at
// the slot.
//
// So an uploaded hero is resized to these, and the markup goes on declaring
// them. One table, read by the model, by the resizer, and by the test that
// pins the PHP generators to it.
//
//
// THE ASPECT RATIOS ARE NOT ALL THE SAME, AND THAT IS DELIBERATE
//
//   mobile    600 x 350   1.71:1
//   tablet    750 x 400   1.88:1
//   desktop  1250 x 700   1.79:1
//   large    1400 x 700   2.00:1
//
// sectionRendererPhp.js already notes the spread: a phone gets a squarer
// crop because a 2:1 banner on a 600px screen is a letterbox slit. They are
// served through <picture>, so each one is a real alternative rather than
// the same picture scaled — which is why a hero upload is cropped four
// different ways rather than resized once and reused.

'use strict';

/**
 * The published size of each hero variant, by the field name the build uses.
 *
 * ⚠ THE KEYS ARE THE BUILD'S FIELD NAMES, not the model's roles. The build
 * passes `heroMobile`; the model stores `role: 'hero-mobile'`. Both spellings
 * are live and ROLE_FOR below is the one bridge between them, so nothing else
 * has to hold both in its head.
 */
const HERO_SIZES = Object.freeze({
  heroMobile: Object.freeze({ width: 600, height: 350, file: 'hero-mobile.webp' }),
  heroTablet: Object.freeze({ width: 750, height: 400, file: 'hero-tablet.webp' }),
  heroDesktop: Object.freeze({ width: 1250, height: 700, file: 'hero-desktop.webp' }),
  heroLarge: Object.freeze({ width: 1400, height: 700, file: 'hero-large.webp' }),
});

/** Build field name -> the role contentModel.js stores it under. */
const ROLE_FOR = Object.freeze({
  heroMobile: 'hero-mobile',
  heroTablet: 'hero-tablet',
  heroDesktop: 'hero-desktop',
  heroLarge: 'hero-large',
});

/** The role -> the build field, for reading a stored model back. */
const FIELD_FOR = Object.freeze(
  Object.fromEntries(Object.entries(ROLE_FOR).map(([field, role]) => [role, field]))
);

/** The four fields, in the order the templates list them. */
const HERO_FIELDS = Object.freeze(Object.keys(HERO_SIZES));

/**
 * One variant's size.
 *
 * UNKNOWN NAMES GET THE DESKTOP SIZE rather than nothing, because every
 * caller here is about to write a width and a height into markup and `null`
 * there is an <img> with no reserved space at all — the layout shift this
 * table exists to prevent, reached by a typo.
 */
function heroSize(field) {
  return HERO_SIZES[field] || HERO_SIZES.heroDesktop;
}

/**
 * The smallest upload that can fill the largest slot without being blown up.
 *
 * ⚠ ENLARGEMENT IS REFUSED RATHER THAN PERFORMED. A 600px photograph
 * stretched to 1400 is a 600px photograph with soft edges, published as the
 * first thing anybody sees on the site. The logo resizer takes the opposite
 * view — `withoutEnlargement: true`, leave a small mark small — and it is
 * right for a logo, which sits in a corner at 120px and whose box is padded
 * to size either way.
 *
 * A HERO HAS NO SUCH ESCAPE: the slot is 1400 wide and the file has to fill
 * it. So the honest options are to upscale silently or to say no, and saying
 * no is the one that cannot ship a blurry banner nobody chose.
 */
const MIN_UPLOAD = Object.freeze({ width: 1400, height: 700 });

module.exports = { HERO_SIZES, HERO_FIELDS, ROLE_FOR, FIELD_FOR, heroSize, MIN_UPLOAD };
