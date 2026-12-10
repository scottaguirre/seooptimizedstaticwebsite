// utils/legalLinks.js
//
// Where the footer legal links point — and, since Design 7, the one other
// in-site page a template links to by name.
//
// A one-page design sample has no legal pages — it is a mock shown to a
// prospective client, never published — so the links return to the sample
// rather than 404ing. The anchor text stays, because the point is showing
// what the finished site would look like.
//
// THE CONTACT PAGE JOINED THIS MAP RATHER THAN GETTING ITS OWN FUNCTION, and
// the reason is the sample rule above. Design 7's hero has a "Book
// Appointment" button that points at contact.html, and a design sample has no
// contact page either — so the button needed exactly the behaviour these
// three already had, at the same four call sites, resolved at the same
// moment. A second function would have been a second place to remember the
// sample fallback, and the one that got forgotten would 404 only on a mock
// shown to a prospective client, which is the worst page on the site to break.
//
//     THE NAME OF THIS FILE IS NOW SLIGHTLY WRONG. That is the cost, and it
//     is smaller than the duplication it bought off.
//
//
// ⚠ AND IT WRITES URLs, WHICH MAKES IT WRITER NUMBER FIVE — 9 December.
//
// The .html fix at the top of utils/pageHref.js was built around "the four
// places that tell Google a page exists". There were more than four. This
// file writes a link into the footer of EVERY page and, since Design 7, the
// hero's Book Appointment button — and it did it from the string literals
// below, past the flag entirely.
//
// So the first build after the fix went out with an extensionless nav and a
// `.html` footer on every page, which is the failure the comment in
// pageHref.js about four writers drifting describes, except that the fifth
// never read the flag to begin with.
//
//     THE SLUG IS THE FILE ON DISK. THE HREF IS NOT THE SLUG.
//
// privacy-policy.html is still what gets written into the folder; what goes
// in the href is whatever urlFile() says this site's URLs look like. Those
// are two different questions and this file used one answer for both.

const { urlFile } = require('./pageHref');

const LEGAL_SLUGS = {
    LEGAL_PRIVACY:       'privacy-policy.html',
    LEGAL_TERMS:         'terms-of-use.html',
    LEGAL_ACCESSIBILITY: 'accessibility.html',

    // Not legal. See the note above.
    CONTACT_PAGE:        'contact.html',
  };

  /**
   * @param {string} html
   * @param {object} globalValues
   * @param {string} basePath  '' for root pages
   */
  function fillLegalLinks(html, globalValues = {}, basePath = '') {
    const isSample = globalValues.siteMode === 'sample';

    return Object.entries(LEGAL_SLUGS).reduce((out, [token, slug]) => {
      /* basePath STAYS OUTSIDE urlFile(). It is a directory prefix — '../'
       * from a nested page — and urlFile strips a leading './' and takes the
       * extension off the END, so handing it the whole joined path would
       * work today and quietly mangle the first prefix that is not './'. */
      const href = isSample ? './' : `${basePath}${urlFile(slug, globalValues)}`;
      return out.replace(new RegExp(`{{${token}}}`, 'g'), href);
    }, html);
  }

  module.exports = { fillLegalLinks, LEGAL_SLUGS };
