// utils/injectPagesInterlinks.js
//
// ⚠ THIS FILE WRITES URLs INTO BODY COPY, AND IT WAS MISSED — 9 December.
//
// Its sibling injectIndexInterlinks.js was fixed with the rest of the .html
// change; this one was not, because the fix was scoped to "the four writers"
// and nobody counted. The result on the live site: the nav pointed at
// /stump-grinding-san-antonio-tx and the sentence in the paragraph below it
// pointed at /stump-grinding-san-antonio-tx.html, which Cloudflare 308s.
//
// Two files doing the same job and only one of them reading the flag is
// exactly the drift utils/sectionToggle.js exists because of — and here it
// cost a second rebuild and re-upload to find.
const { slugify } = require('./slugify');
const { urlFile } = require('./pageHref');
const { appendSentence } = require('./injectIndexInterlinks');
const { businessShape } = require('./businessShape');

/**
 * How the appended contact sentence ends.
 *
 * The trades wording — "for a free, no-obligation quote" — was applied to
 * every business type. A quote is not what someone books with a dentist, and
 * on an attorney's page "free" is a fee claim.
 */
const CONTACT_TAIL = {
  home: 'for a free, no-obligation quote.',
  medical: 'to ask a question or book an appointment.',
  professional: 'to arrange an initial consultation.',
  project: 'to talk through your project.',
  generic: 'to talk through what you need.',
};

function contactTailFor(businessType) {
  return CONTACT_TAIL[businessShape(businessType)] || CONTACT_TAIL.generic;
}

function stripMarkdownLinks(paragraph) {
  /* ⚠ COERCED, BECAUSE THE INPUT IS WHATEVER THE MODEL RETURNED.
   *
   * This was `paragraph.replace(...)` on the bare argument, and a paragraph
   * that came back null or undefined threw
   *
   *     Cannot read properties of undefined (reading 'replace')
   *
   * from inside the page loop, with nothing above it to catch it — so one
   * malformed entry in one section of one page killed an entire build after
   * the credits had been taken.
   *
   * THE SAME SHAPE AS THE 'map' CRASH BELOW, AND FOUND LOOKING FOR IT.
   * Both come from this file trusting a structure no one validated. */
  return String(paragraph == null ? '' : paragraph)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
}

/** Escape a string for use inside a RegExp. */
function escapeRe(value) {
  return String(value || '').replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
}

// Build a regex that matches either the hyphenated slug or the spaced form
function makeLooseSlugRegex(slug) {
  // Escape all regex meta-chars, then make '-' match hyphen or space
  const escaped = slug
    .replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')
    .replace(/\\-/g, '[-\\s]');
  return new RegExp(`(^|\\s)(${escaped})(?=\\s|\\.|,|$)`, 'i');
}

/**
 * Targets arrive in one of two shapes.
 *
 *   'water-heater-repair'                       the classic ring
 *   { slug, href?, anchor? }                    the Rank Fast ring
 *
 * The classic ring lets this file work out the anchor and href from the slug,
 * which is right when every link of a given type looks the same. Rank Fast
 * needs the SAME target rendered differently depending on where it sits — the
 * home link is the business name on the first page and a naked URL on the
 * rest — so those entries carry their own.
 *
 * A string is normalised to { slug } and behaves exactly as it always has.
 * De-duplicated by slug, first occurrence wins.
 */
function normaliseTargets(list = []) {
  const seen = new Set();
  const out = [];

  for (const item of (list || [])) {
    // Field by field, NOT a spread — an unknown key on a caller's object has
    // no business reaching the injector. That means every field this file
    // reads must be listed here: `anchorType` was added with the home-anchor
    // plan and dropped silently at first, which made the whole plan a no-op
    // while every other part of it looked correctly wired up.
    const entry = (item && typeof item === 'object')
      ? {
          slug: String(item.slug || ''),
          href: item.href,
          anchor: item.anchor,
          anchorType: item.anchorType,
        }
      : { slug: String(item || '') };

    if (!entry.slug || seen.has(entry.slug)) continue;
    seen.add(entry.slug);
    out.push(entry);
  }

  return out;
}

/** True when the anchor text is itself a URL, which reads differently in prose. */
function isUrlAnchor(text) {
  return /^https?:\/\//i.test(String(text || ''));
}

/**
 * The sentence appended when a link's anchor phrase is not already in the copy.
 *
 * MOST HOME LINKS LAND HERE, so this wording is not an edge case — it is what
 * a visitor actually reads on most pages of the site.
 *
 * The home anchors are now planned across three buckets (see
 * utils/homeAnchorPool.js), and they are three different parts of speech:
 *
 *   exact        a proper noun    "Emergency Plumber Round Rock"
 *   semantic     a noun phrase    "emergency plumbers in Round Rock"
 *   descriptive  a verb phrase    "see everything we do"
 *
 * One template cannot carry all three. The old single sentence — "Learn more
 * about our company X." — gives "Learn more about our company see everything
 * we do." the moment the anchor stops being a business name.
 *
 * A note on `our` in the semantic case: it is what makes the sentence work
 * without an article. "Learn more about emergency plumber in Round Rock" is
 * missing an "an", and which article depends on the phrase; "our emergency
 * plumber in Round Rock" needs none and is right for singular, plural and mass
 * nouns alike. It also matches the house pattern already used for service
 * links further down this file.
 *
 * @param {string} [anchorType]  'exact' | 'semantic' | 'descriptive'. Absent
 *        for the classic ring and for any caller that predates the plan, which
 *        is why the business-name shape is the default rather than a branch.
 */
function homeFallbackSentence(href, anchorText, anchorType) {
  const link = `<a href="${href}">${anchorText}</a>`;

  // Kept for safety rather than need: naked URLs are 0% of the plan now. A
  // stored build record or a hand-edited map could still carry one, and
  // "Learn more about https://www.example.com." reads like a bug.
  if (isUrlAnchor(anchorText)) return `Visit ${link} to see everything we do.`;

  switch (anchorType) {
    // A verb phrase, written to complete this sentence exactly.
    case 'descriptive':
      return `You can also ${link}.`;

    // A noun phrase describing the service.
    case 'semantic':
      return `Learn more about our ${link}.`;

    // A proper noun. No "our" — it is a name, not a thing the business owns.
    case 'exact':
      return `Learn more about ${link}.`;

    default:
      return `Learn more about our company ${link}.`;
  }
}

/**
 * @param {object} [options]
 * @param {string} [options.homeAnchor]  text to link to the home page instead
 *        of the business name. The contact page uses "our plumbing company",
 *        because repeating the business name there and linking it competes
 *        with the page's actual job. An anchor carried on the target itself
 *        outranks this.
 */
function injectPagesInterlinks(
   globalValues,
   pages,
   page,
   pagesInterlinks,
   sections,
   mainLocation,
   options = {}
){

  const usedSlugs = new Set();
  const usedAnchorTexts = new Set();
  let totalLinksInjected = 0;

  // Resolved once: it cannot vary between paragraphs of the same page.
  const contactTail = contactTailFor(globalValues && globalValues.businessType);

  const uniqueInterlinks = normaliseTargets(pagesInterlinks);
  const MAX_BACKLINKS = Math.min(3, uniqueInterlinks.length);

  // Determine current page identity (service or location)
  const currentServiceSlug = page && page.filename ? slugify(page.filename).replace(/\.html$/i, '') : null;
  const currentLocationSlug = page && page.slug ? slugify(page.slug) : null;


  for (const key in sections) {
    const section = sections[key];

    /* ⚠ A SECTION THE MODEL SENT BACK WRONG IS SKIPPED, NOT FATAL —
     * 24 December.
     *
     * This read `section.paragraphs.map(...)` on whatever was under the key,
     * and on 24 December a location page came back with a section that had
     * no `paragraphs` array at all:
     *
     *     TypeError: Cannot read properties of undefined (reading 'map')
     *         at injectPagesInterlinks (injectPagesInterlinks.js:193)
     *         at buildLocationPages (buildLocationPages.js:318)
     *
     * Six minutes in, 15 of 22 pages written, whole build lost.
     *
     * ⚠ THE VALIDATOR LET IT THROUGH ON PURPOSE-ISH. generateLocationPages-
     * Content checks `section1` has a heading and paragraphs, and checks
     * nothing about section2 onward. Its own closing comment already records
     * half of this lesson — "An empty object looks like success to the
     * caller, which then dereferences sections that are not there and
     * crashes the entire generation — one bad location page took the whole
     * site with it" — and it guarded the whole-object case while leaving the
     * per-section one open.
     *
     *     THE VALIDATOR IS TIGHTENED TOO, SO A BAD SECTION IS CAUGHT WHERE
     *     THERE IS A RETRY. This guard is the second line: a pure text
     *     transform should not be able to end a build, whatever it is
     *     handed. One of the two would have been enough to stop the crash;
     *     both is what stops the NEXT shape of malformed section.
     *
     * SKIPPED, NOT DEFAULTED TO EMPTY. Writing `[]` back would replace a
     * section that may still have a usable heading with a blank one. Leaving
     * it exactly as it came lets the renderer decide, which is the half of
     * this it already knows how to do. */
    if (!section || !Array.isArray(section.paragraphs)) continue;

    section.paragraphs = section.paragraphs.map((paragraph, i) => {
      if (totalLinksInjected >= MAX_BACKLINKS) return stripMarkdownLinks(paragraph);

      paragraph = stripMarkdownLinks(paragraph);
      const originalParagraph = paragraph;

      // Only inject into paragraph 0 of each section (your prompt constraint)
      if (i === 0) {
        for (const entry of uniqueInterlinks) {
          const slug = entry.slug;
          const normalizedSlug = slugify(slug);
          if (usedSlugs.has(normalizedSlug)) continue;

          // ----- Special case: index (About/Home) -----
          if (slug === 'index') {
            // Precedence: the anchor carried on the target, then the caller's
            // override, then the business name. Rank Fast sets the first;
            // the contact page sets the second; everything else falls through
            // to the third, as before.
            const homeAnchorText = entry.anchor || options.homeAnchor || globalValues.businessName;

            // href likewise: Rank Fast links home by absolute URL, everything
            // else by './' as it always has.
            const homeHref = entry.href || './';

            // Escape it: a business name can contain regex metacharacters —
            // "A+ Plumbing" would otherwise build a broken pattern.
            const regex = new RegExp(`(^|\\s)(${escapeRe(homeAnchorText)})(?=\\s|\\.|,|$)`, 'i');

            if (regex.test(paragraph)) {
              paragraph = paragraph.replace(regex, (match, leadingSpace, matchedText) => {
                return `${leadingSpace}<a href="${homeHref}">${matchedText}</a>`;
              });
            } else {
              // Fallback: append a short line carrying the link.
              // A sentence, not a <p> — see appendSentence.
              //
              // entry.anchorType comes from the home-anchor plan in
              // buildRankFastLinks. It is undefined for the classic ring,
              // which falls through to the original wording.
              paragraph = `${appendSentence(originalParagraph)} ${homeFallbackSentence(homeHref, homeAnchorText, entry.anchorType)}`;
            }

            usedSlugs.add(normalizedSlug);
            usedAnchorTexts.add(String(homeAnchorText).toLowerCase());
            totalLinksInjected++;
            break;
          }

          // ----- Special case: contact -----
          //
          // "for a free, no-obligation quote" is a trades sentence. On a
          // dental practice or a law firm it is a fee claim nobody made, so
          // the tail follows the shape like everything else on the page.
          //
          // Contact is neither a service page nor a location. Without this it
          // falls through to the location branch below and produces
          // location-contact.html, which does not exist.
          if (slug === 'contact') {
            /* entry.href ARRIVES ALREADY RESOLVED from buildRankFastLinks,
             * which reads the same flag. Only the fallback is ours. */
            const contactHref = entry.href || urlFile('contact.html', globalValues);

            if (entry.anchor) {
              // An exact anchor was specified — Rank Fast requires "Contact
              // Us" rather than whichever turn of phrase the model happened
              // to write. Link that phrase if the copy already contains it,
              // otherwise add it.
              const exact = new RegExp(`(^|\\s)(${escapeRe(entry.anchor)})(?=\\s|\\.|,|$)`, 'i');

              if (exact.test(paragraph)) {
                paragraph = paragraph.replace(
                  exact,
                  (match, leadingSpace, matchedText) =>
                    `${leadingSpace}<a href="${contactHref}">${matchedText}</a>`
                );
              } else {
                paragraph = `${appendSentence(originalParagraph)} <a href="${contactHref}">${entry.anchor}</a> ${contactTail}`;
              }

            } else {
              // Prefer linking a natural phrase already in the copy.
              const contactRegex = /(^|\s)(contact us|get in touch|contact our team|contact)(?=\s|\.|,|$)/i;

              if (contactRegex.test(paragraph)) {
                paragraph = paragraph.replace(
                  contactRegex,
                  (match, leadingSpace, matchedText) =>
                    `${leadingSpace}<a href="${contactHref}">${matchedText}</a>`
                );
              } else {
                paragraph = `${appendSentence(originalParagraph)} <a href="${contactHref}">Contact us</a> ${contactTail}`;
              }
            }

            usedSlugs.add(normalizedSlug);
            usedAnchorTexts.add('contact');
            totalLinksInjected++;
            break;
          }

          // ----- Service vs Location detection -----
          const isService = !!pages.find(p => slugify(p.filename).replace(/\.html$/i, '') === normalizedSlug);
          const isSelfService = currentServiceSlug && currentServiceSlug === normalizedSlug;
          const isSelfLocation = currentLocationSlug && currentLocationSlug === normalizedSlug;

          if (isSelfService || isSelfLocation) continue; // no self-link

          // Anchor text de-dupe key (use spaced version for readability)
          const anchorKey = slug.replace(/-/g, ' ').toLowerCase();
          if (usedAnchorTexts.has(anchorKey)) continue;

          // Build href depending on type.
          //
          // ⚠ THROUGH urlFile, like its sibling at injectIndexInterlinks.js
          // line 62. These are the links that sit in the middle of a
          // sentence, so a reader clicking one gets the redirect and a
          // crawler following one is handed the URL we are not indexing.
          const href = entry.href || urlFile(isService
            ? `${normalizedSlug}-${slugify(mainLocation)}.html`
            : `location-${normalizedSlug}.html`, globalValues);


          // Try to link natural occurrence (allow hyphen or space)
          const regex = makeLooseSlugRegex(slug);
          if (regex.test(paragraph)) {
            paragraph = paragraph.replace(
              regex,
              (match, leadingSpace, matchedText) => `${leadingSpace}<a href="${href}">${matchedText}</a>`
            );
          } else {
            // No natural match — append a small sentence.
            //
            // A SENTENCE, not a paragraph. This used to append
            // `<p>Learn more...</p>` onto a string every caller already wraps
            // in <p>, producing <p>text<p>Learn more...</p></p> — a block
            // element inside a paragraph, which no browser keeps as written.
            // Same bug lived in injectIndexInterlinks; both are fixed, and
            // appendSentence is shared so they cannot drift apart again.
            const visible = entry.anchor || slug.replace(/-/g, ' ');
            const noun = isService ? 'services' : 'location';
            paragraph = `${appendSentence(originalParagraph)} Learn more about our ${isService ? 'expert ' : ''}<a href="${href}">${visible}</a> ${noun}.`;
          }

          usedSlugs.add(normalizedSlug);
          usedAnchorTexts.add(anchorKey);
          totalLinksInjected++;
          break; // inject at most one link into this paragraph pass
        }
      }

      return paragraph;
    });
  }

  return sections;
}

module.exports = { injectPagesInterlinks };