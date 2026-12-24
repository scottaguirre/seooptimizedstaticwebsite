// Alt text sets for: lawyer
//
// Index 0 is reserved for the About Us page (it carries the extra 'section8-1' key).
// Indexes 1-10 are the rotation used by content pages.
//
//
// ⚠ WRITTEN FROM THE PHOTOGRAPHS, ONE AT A TIME
//
// Every line below was written after looking at the file it describes. That
// is the only way this file can be worth having: alt text is a CLAIM about
// what a picture shows, read aloud to somebody who cannot see it and read by
// Google as a description of the page. Text that does not match the image is
// not a small inaccuracy — it is a false statement, made to the two audiences
// least able to check it.
//
// So no line here is a guess from the filename or a reuse of the lemon-law
// set. Where a photograph is of an empty room, the line says so rather than
// inventing a person in it.
//
//
// WHAT THESE PHOTOGRAPHS ACTUALLY ARE
//
// A general law practice, not a lemon law firm: courthouses, courtrooms,
// conference rooms, case files, an attorney at a desk, client meetings,
// mediation and arbitration tables, estate-planning and compliance documents.
// That is the set the `Law Firm` entry in utils/businessShape.js had been
// waiting for — its note said the moment general photographs existed, that
// entry would point at them instead of borrowing the lemon-car ones.
//
//
// NO NAMES, NO CLAIMS, NO PLACES
//
// These are stock photographs used on many sites, so a line must not say
// anything that would be false on the next one. "a lawyer" and not a name,
// "a courthouse" and not which courthouse, and nothing about outcomes — a
// line reading "a lawyer celebrating a win" on a law firm's page is a
// past-results claim, which is the exact thing businessShape.js refuses to
// let this shape make anywhere else.

module.exports = [
  // 0 — About Us
  {
    /* ⚠ THE HERO AND section8-1 ARE BOTH "A LAWYER AT HIS DESK", AND BOTH
     * ARE ON THE ABOUT PAGE — noted 11 December, still true on the 13th
     * after the hero was replaced a second time.
     *
     * Both are a smiling attorney seated at a desk with his hands clasped
     * and law books behind him. Describing them the same way would put one
     * sentence on the page twice, which to a screen reader sounds like the
     * page repeating itself and to Google reads as boilerplate.
     *
     * SO EACH LINE LEANS ON WHAT IS ACTUALLY IN ITS OWN FRAME. The hero has
     * the city skyline through a floor-to-ceiling window and the scales and
     * gavel on the credenza behind him; section8-1 is a close portrait with
     * a bookshelf and no window at all. Neither invents anything to achieve
     * the difference — which is the only way this file is worth having.
     *
     * ⚠ THE PREVIOUS TWO HEROES ARE STILL ON DISK, in aboutUs/hero-1/ and
     * aboutUs/hero-2/. Nothing reads them: the build opens aboutUs/hero/ by
     * exact name. They are kept copies, not alternatives, and this line
     * describes aboutUs/hero/ alone. */
    'hero-mobile': 'a smiling lawyer sitting at his desk with the city skyline through the window behind him, beside brass scales of justice and a gavel',
    'section2-1': 'three lawyers standing together with their arms folded in a glass-walled office',
    'section2-2': 'a lawyer going through a document with a couple seated across his desk',
    'section4-1': 'a sunlit courthouse corridor with a courtroom door and a US flag',
    'section4-2': 'the witness stand and judge\'s bench in an empty wood-panelled courtroom',
    'section8-1': 'a smiling attorney at his desk in front of a shelf of law books',
  },

  // 1
  {
    'hero-mobile': 'a lawyer working at a laptop between two case management screens',
    'section2-1': 'labelled exhibit binders and a notepad on a counsel table in a courtroom',
    'section2-2': 'an empty courtroom with wooden benches, the bench and a US flag',
    'section4-1': 'a lawyer at a desk of screens showing a legal case management system',
    'section4-2': 'a lawyer reviewing digital evidence files on two monitors beside a case file',
  },

  // 2
  {
    'hero-mobile': 'a smiling lawyer at his desk with a laptop and a webcam set up for a video call',
    'section2-1': 'a laptop, tablet and phone on a desk showing legal case files',
    'section2-2': 'a lawyer reading an encrypted confidential legal memorandum on screen',
    'section4-1': 'a lawyer reviewing a case list and a court filing on two monitors',
    'section4-2': 'two groups of people meeting across a boardroom table under a mediation and negotiation sign',
  },

  // 3
  {
    'hero-mobile': 'a lawyer reading a tablet at his desk beside a stack of case files',
    'section2-1': 'an empty boardroom set for a mediation with agreement folders and a presentation screen',
    'section2-2': 'a lawyer talking across a conference table to people seated opposite in a mediation room',
    'section4-1': 'a conference room laid out for a meeting with plaintiff and defendant folders',
    'section4-2': 'a handwritten negotiation strategy notebook beside a settlement agreement and law books',
  },

  // 4
  {
    'hero-mobile': 'a lawyer writing at his desk beside brass scales of justice and a wall of law books',
    'section2-1': 'a lawyer in discussion with colleagues around a round table of settlement folders',
    'section2-2': 'an empty meeting room with a round table set with settlement and legal counsel folders',
    'section4-1': 'a boardroom set for arbitration with claimant, respondent and arbitrator nameplates',
    'section4-2': 'four colleagues reviewing charts and notes around a conference table',
  },

  // 5
  {
    'hero-mobile': 'a smiling lawyer seated at a desk in an office lined with law books',
    'section2-1': 'a settlement agreement and coffee on a boardroom table overlooking the city',
    'section2-2': 'an empty round meeting table set with notepads under a mediation sign',
    'section4-1': 'contract folders and law books laid out on a boardroom table',
    'section4-2': 'a stamped and filed court document beside a complaint on a desk',
  },

  // 6
  {
    'hero-mobile': 'a lawyer shaking hands with a client across his desk',
    'section2-1': 'a marked-up purchase and sale agreement beside a laptop and a contract revisions checklist',
    'section2-2': 'an open drawer of labelled confidential legal case files',
    'section4-1': 'compliance binders and a corporate compliance programme document on a desk',
    'section4-2': 'a last will and testament beside estate planning folders and law books',
  },

  // 7
  {
    'hero-mobile': 'a lawyer standing beside his desk in an office lined with law books',
    'section2-1': 'an annotated law textbook with highlighted passages, notes and reading glasses',
    'section2-2': 'a lawyer at his desk reading a document beside photographs laid out as evidence',
    'section4-1': 'a lawyer reading case documents across two monitors in a law office',
    'section4-2': 'a tabbed case file open on a desk beside highlighted documents and handwritten notes',
  },

  // 8
  {
    'hero-mobile': 'a lawyer writing at his desk in a traditional wood-panelled office',
    'section2-1': 'a lawyer taking notes from open reference volumes in a law library',
    'section2-2': 'a law office desk with a statue of justice, a notepad and a laptop',
    'section4-1': 'a law library with floor-to-ceiling shelves and an open book on the table',
    'section4-2': 'brass scales of justice on a desk in front of a shelf of law books',
  },

  // 9
  {
    'hero-mobile': 'a team of five lawyers standing together in their office',
    'section2-1': 'a smiling client talking with her lawyer across his desk',
    'section2-2': 'a lawyer shaking hands with a client across a desk',
    'section4-1': 'a wooden gavel on a desk in front of law books and scales of justice',
    'section4-2': 'a client signing a document while her lawyer points to the page',
  },

  // 10
  {
    'hero-mobile': 'a lawyer carrying a briefcase down the steps of a courthouse',
    'section2-1': 'a lawyer examining photographic evidence laid out across a conference table',
    'section2-2': 'a lawyer explaining a document to a client across his desk',
    'section4-1': 'a lawyer reading a document at his desk beside scales of justice',
    'section4-2': 'a lawyer taking notes while talking with a client across his desk',
  },
];
