// altText/recording-studio.js
//
// Added 8 December with the photographs Edwin shot for the trade.
//
// SET 0 WAS WRITTEN BY LOOKING AT THE PICTURES. Every line below it
// describes what is actually in that file: the hero really is a singer in a
// booth with the control room behind the glass, section8-1 really is a rack
// of compressors and equalizers. Alt text guessed from a filename is a
// description of the filename.
//
//
// ⚠ SETS 1 TO 10 ARE PROVISIONAL, AND THE REASON IS WORTH READING
//
// Only `aboutUs` exists in src/predefined-images/recording-studio today.
// There is no page1 through page10, so the ten rotation sets describe
// photographs that have not been taken.
//
// They are filled with set 0's descriptions rather than left out, because
// altText/index.js warns when a file does not hold exactly 11 sets and
// buildAltText() then ships alt="" on every service page — silently, in a
// build log nobody reads.
//
//     A PROVISIONAL DESCRIPTION CANNOT REACH A REAL PAGE WHILE THE
//     PHOTOGRAPH IT DESCRIBES DOES NOT EXIST.
//
// That is what makes this safe rather than sloppy: a service page with no
// page1..page10 folder has no images at all, so there is nothing for a
// wrong description to be attached to. One-Page Design builds one page, the
// home page, from `aboutUs` — set 0 — so it is correct today.
//
// WHOEVER ADDS page1..page10 MUST REWRITE SETS 1-10 AGAINST THE REAL
// PHOTOGRAPHS. The moment those folders exist, these lines start describing
// pictures they have never seen, and nothing goes red.

/* The About Us / home page set. Written from the files themselves. */
const ABOUT = {
  'hero-mobile': 'a singer wearing headphones performing into a large-diaphragm condenser microphone in a vocal booth, with the control room visible through the glass behind her',

  'section2-1': 'a guitarist wearing headphones playing an electric guitar through a combo amplifier in a studio live room',

  'section2-2': 'a pianist wearing headphones playing a grand piano in a studio live room, with a microphone positioned over the open lid',

  'section4-1': 'a studio control room with a mixing console, studio monitors and a session open on screen, looking through the window into the live room',

  'section4-2': 'a studio live room with a drum kit, a grand piano and electric guitars on stands, set on a patterned rug under wood acoustic panelling',

  'section8-1': 'a rack of outboard studio compressors and equalizers with illuminated VU meters',

  'section8-2': 'two glass-fronted isolation booths with acoustic foam, a microphone and a stool in each',
};

/* Sets 1-10, the service and location page rotation. See the warning above:
 * these stand in until page1..page10 photographs exist. */
const ROTATION = Array.from({ length: 10 }, () => ({ ...ABOUT }));

module.exports = [ABOUT, ...ROTATION];
