// utils/pageHref.js
//
// How a page's own URL is written on this site — with `.html` or without.
//
//   urlFile('contact.html', globalValues)  ->  'contact.html'  or  'contact'
//   dropsHtml(globalValues)                ->  true on a Cloudflare build
//
//
// ⚠ WHY THIS EXISTS, AND IT IS THE WHOLE BUG RATHER THAN A TIDY-UP
//
// 8 December. Every site published to Cloudflare was indexing its home page
// and nothing else. Edwin, after I had twice told him it was something else:
// *"all the other sites that were not uploaded to cloudflare indexed almost
// 60% of the pages in less than 24 hours ... It has to do something with
// cloudflare"*. He was right.
//
// Cloudflare Pages serves `/foo.html` as a 308 to `/foo`. No other
// destination this app publishes to does that. And this app wrote `.html`
// into all four places that tell Google a page exists:
//
//     sitemap.xml      <loc>https://site/foo.html</loc>
//     <link canonical> https://site/foo.html
//     the nav menu     href="foo.html"
//     the interlinks   href="foo.html"
//
// So on Cloudflare, every signal pointed at a URL that redirects, and the
// URL that actually serves — `/foo` — had NOTHING pointing at it. Search
// Console said so in as many words:
//
//     Sitemaps        No referring sitemaps detected
//     Referring page  None detected
//     Page fetch      Successful
//     Indexing allowed Yes
//     User-declared canonical    https://site/foo.html
//     Google-selected canonical  Inspected URL
//
// The page was fetchable, indexable, and completely unsupported. Google had
// to OVERRULE our canonical to pick the URL it had just crawled, and then
// found no sitemap entry and no link backing that choice.
//
//     A REDIRECT DOES NOT HIDE A PAGE. IT MOVES EVERY SIGNAL ONTO A URL
//     THAT IS NOT THE ONE BEING INDEXED.
//
// THE HOME PAGE WAS THE EXCEPTION, AND IT IS THE PROOF. buildSitemap writes
// index.html as the bare root `https://site/`, which does not redirect — so
// the home page was the only page whose sitemap entry resolved 200, and the
// only page that indexed. "Only the first page indexes" was not a mystery;
// it was the one page we pointed at correctly.
//
//
// WHY IT IS A FLAG AND NOT A BLANKET CHANGE
//
// `.html` is CORRECT everywhere else. The WordPress export serves its own
// permalinks, and a downloaded ZIP opened from a folder or dropped on a
// plain static host resolves `foo.html` and 404s on `foo`. Stripping the
// extension unconditionally would fix Cloudflare and break both.
//
// So the form follows the destination, decided once per build from the
// request body and carried on globalValues, rather than each of the four
// writers deciding for itself — which is the drift utils/sectionToggle.js
// exists because of.
//
//
// ⚠ AND THE DESTINATION IS OFTEN NOT KNOWABLE — 9 December.
//
// The paragraph above was written as though every Cloudflare site goes out
// through the app's Cloudflare door, which sets global[siteTarget]. Edwin's
// sites do not. He asked:
//
//     *"I'm building this site with Rank Fast mode and then uploading it to
//     cloudflare — you said the sitemap fix only runs on cloudflare sites
//     right?"*
//
// Right, and that made the fix dead code for the only workflow using it. He
// builds, takes the files, and uploads them to Cloudflare Pages himself. The
// app is never told where they went, so `siteTargetOf(body)` is '' and the
// flag was false on every build he has made.
//
// A destination the app cannot observe cannot be inferred from the request.
// So the wizard ASKS, with a checkbox, and the answer is OR'd with the
// destination when the app does know it.
//
// THE BOX SHIPS UNTICKED, which is Edwin's decision and worth recording
// because it was argued the other way first. It shipped ticked on the
// morning of 9 December, on this reasoning: unticked-by-default reproduces
// the exact bug this file documents — silent, invisible on the finished
// site, found weeks later in Search Console — whereas ticked-by-default
// fails loudly, with a 404 the first time anyone clicks a link on a host
// that needs the extension. Given a choice of defaults, take the failure
// that announces itself.
//
// He asked for unticked the same day, and it is his product. What the
// decision costs is one specific thing, so it is written here rather than
// re-argued: a Cloudflare build with the box forgotten is indistinguishable
// from a correct one until Search Console reports a single indexed page.
//
// THE REVIEW STEP IS THE MITIGATION, and it is the reason that row exists.
// "Page URLs: With .html" appears on the last screen before Generate, which
// is the only moment this choice is visible before it becomes an indexing
// problem. If that row is ever dropped as clutter, this default becomes
// unguarded — they are one decision, not two.

/* Both body shapes, as utils/cloudflareSites/wanted.js reads them: expanded
 * (body.global.x) from a JSON post, flat (body['global[x]']) from the
 * multipart form the wizard actually submits. A reader that knew only one
 * would work in the tests and not in the browser. */
function globalField(body, name) {
  if (!body || 'object' !== typeof body) return undefined;

  const expanded = body.global && 'object' === typeof body.global
    ? body.global[name]
    : undefined;
  if (undefined !== expanded && null !== expanded) return expanded;

  return body[`global[${name}]`];
}

'use strict';

/** The globalValues key. One name, so a typo at one call site is findable. */
const FLAG = 'dropHtmlExtension';

/**
 * Does this build write URLs without `.html`?
 *
 * ABSENT MEANS NO. Every caller that predates this — the WordPress export,
 * a replayed job, a test — gets the historical behaviour, which is the same
 * rule keptOn() states for the opposite default and for the same reason: a
 * missing value is "nobody said", not "yes".
 */
function dropsHtml(globalValues = {}) {
  return true === (globalValues && globalValues[FLAG]);
}

/**
 * A page's filename as it should appear in a URL on this site.
 *
 * @param {string} file          'contact.html'
 * @param {object} globalValues
 * @returns {string}             'contact.html' or 'contact'
 *
 * index.html IS NOT SPECIAL-CASED HERE. Both callers that care already turn
 * it into the bare root themselves — canonicalUrl() and buildSitemap()'s
 * rank() — and doing it in two places with two slightly different rules is
 * how `/` and `/index.html` come to disagree. This answers one question:
 * does the extension stay on.
 */
function urlFile(file, globalValues = {}) {
  const name = String(file == null ? '' : file).replace(/^\.?\//, '').trim();

  if (!name) return '';
  if (!dropsHtml(globalValues)) return name;

  return name.replace(/\.html$/i, '');
}

/**
 * Does this SUBMISSION want extensionless URLs? Read once, at the top of
 * runGeneration, and the answer becomes globalValues[FLAG].
 *
 * @param {object}  body                   the request body
 * @param {boolean} publishesToCloudflare  does the app itself know it is
 *                                         sending this build to Cloudflare
 * @returns {boolean}
 *
 * THE THREE CASES, AND THE THIRD IS THE ONE THAT MATTERS.
 *
 *   present and truthy   the box was ticked        -> yes
 *   present and falsy    the box was unticked      -> no
 *   absent               the field does not exist  -> fall back to the
 *                                                     destination
 *
 * ABSENT IS NOT "UNTICKED" HERE, which is the opposite of keptOn(), and the
 * difference is that this field has a sender guarantee keptOn()'s fields do
 * not. injectHiddenSnapshot() in generateDinamycForm.js mirrors every
 * checkbox in the main form on submit — 'true' when ticked, '' when not — so
 * a request that came from the wizard ALWAYS carries this field. Absent
 * therefore means the caller is not the wizard: the WordPress export, a
 * replayed job, a test written before today. Those get exactly what they got
 * yesterday, which is the destination check on its own.
 *
 * Collapsing absent into unticked would have been one line shorter and would
 * have flipped the WordPress export to extensionless URLs, where `.html` is
 * what its permalinks actually serve.
 *
 * ⚠ AND THE BOX WINS OVER THE DESTINATION, which looks like the wrong way
 * round until you ask what the review step would then say. The destination
 * is a GUESS at where the files are going; the box is the customer answering
 * that exact question. Letting the guess override the answer would mean a
 * build that publishes through the Cloudflare door with the box unticked
 * shows "Page URLs: With .html" on the review step and writes the opposite —
 * and a review step that promises one thing while the build does another is
 * the single defect every comment on that screen is there to prevent. An
 * unticked box on a Cloudflare build is a choice I think is wrong; it is
 * still visible, reversible and theirs.
 */
function dropHtmlWanted(body = {}, publishesToCloudflare = false) {
  const asked = globalField(body, FLAG);

  if (asked === undefined || asked === null) return true === publishesToCloudflare;

  return asked === true || asked === 'true' || asked === 'on' || asked === '1';
}

module.exports = { urlFile, dropsHtml, dropHtmlWanted, FLAG };
