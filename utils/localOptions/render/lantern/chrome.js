// utils/localOptions/render/lantern/chrome.js
//
// Lantern's furniture: crown, glass, pane, bars, watch, flare, plot, base.
//
// THE NINTH STRUCTURE, AND THE FIRST WHERE THE PHOTOGRAPH IS THE PAGE.
//
// Anvil puts a headline over a picture and stops there; everything below it
// is an ordinary stack. Quarry and Forge give the picture a full-width row
// of its own with nothing on top of it. Here the OVERLAP is the structure:
// the first panel sits on the photograph and every panel after it climbs
// into the one above, all the way down.
//
//     NOTHING ELSE IN THE SET OVERLAPS ANYTHING.
//
// THE PANELS ARE IN FLOW, NOT POSITIONED. A panel taken out of flow cannot
// push the page down when its text runs long, and the length of the text is
// the thing that varies most between the sites this builds. The climb is a
// negative margin, which moves the box AND what follows it.
//
// DIFFERENT TAGS, AND EACH FOR A REASON — Edwin, 20 November: *"use
// different css classes and vary the tags so when google sees the html it
// wont look like they all are a copy of each other."*
//
//   picture   the photograph is the structure, so it gets the element built
//             for it rather than a bare img in a figure
//   article   each panel is a self-contained piece of prose
//   address   the contact block is a postal address, which is what the
//             element is for and what eight structures spell as a p
//   time      opening hours are times
//
//     A TAG CHOSEN ONLY TO BE DIFFERENT IS WORSE MARKUP WEARING A
//     DISGUISE. These four are the ones this page should have used
//     anyway, which is the only honest way to take that instruction.
//
// AND THE CLASS VOCABULARY IS ITS OWN. The eight before it all say bar,
// mark, nav, plate, row, grid, hours, break, map, form, foot. This one says
// crown, sign, paths, glass, pane, bars, watch, flare, plot, ask, base — so
// two stylesheets side by side do not read as one file with find-and-replace
// run over it.
//
// WHAT IS ITS OWN AND WHAT IS SHARED
//
// Every class here begins `.lantern-` and every custom property `--ln-`.
// The eight other prefixes appear nowhere. All nine are served as
// assets/site.css to different sites, so a shared name is a rule written
// for one layout silently restyling another.
//
// NO BACKTICKS IN ANY COMMENT INSIDE A TEMPLATE LITERAL. One ends the
// string early. Seven times in this project now.

'use strict';

const {
  esc,
  ringNext,
  heroFor,
  urlFor,
  linkTo,
  assetTo,
  titleOf,
  LEGAL_SLUGS,
  PAGE_TITLES,
} = require('../shape');

const { CSS_PATH, FAVICON_PATH } = require('../theme');
const { SOCIAL, initials, addressLine, addressQuery, alwaysOpen } = require('../common');

/* LANTERN'S OWN IDS.
 *
 * Taken already: main/services/visit (Ledger), content/trades/whereabouts
 * (Beacon), page/work/findus (Anvil), read/index/yard (Quarry),
 * here/offer/reach (Harbor), text/list/place (Atlas), story/grove/nearby
 * (Orchard), heat/works/located (Forge).
 *
 * CHECKED AGAINST THE RENDERED HTML OF ALL EIGHT, not against what they
 * export — Ledger exports nothing and writes its ids inline, which is how
 * Quarry's WHERE_ID came to be Ledger's for three weeks. */
const MAIN_ID = 'glow';
const TRADES_ID = 'craft';
const WHERE_ID = 'corner';

/**
 * The crown: name, number, and the six services under it.
 *
 * DEEP BLUE, AND THE PHOTOGRAPH STARTS IMMEDIATELY BENEATH IT. There is no
 * masthead band between them — the headline lives in the first panel, on
 * the picture — so the crown has to end where the image begins or the page
 * opens on a strip of colour nobody chose.
 */
function crown({ business = {}, logo = '', current = '', services = [], depth = 0 } = {}) {
  /* RE-BASED FOR DEPTH, like every other asset. A relative path that is not
   * re-based is correct at the root and wrong everywhere else. */
  const src = logo && !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(logo) && !logo.startsWith('/')
    ? assetTo(logo, depth)
    : logo;

  const sign = logo
    ? `<img src="${esc(src)}" alt="${esc(business.name || '')}">`
    : esc(business.name || initials(business.name));

  const here = slug => (current === slug ? ' aria-current="page"' : '');

  const work = services
    .map(s => `<li><a href="${linkTo(s.slug, depth)}"${here(s.slug)}>${esc(s.name)}</a></li>`)
    .join('');

  return `
<a class="lantern-jump" href="#${MAIN_ID}">Skip to content</a>
<header class="lantern-crown">
  <div class="lantern-span lantern-crown__line">
    <a class="lantern-sign" href="${linkTo('index', depth)}">${sign}</a>
    <a class="lantern-ring" href="tel:${esc(business.tel || '')}">
      <small>Call</small>${esc(business.phone || '')}</a>
  </div>
  <nav class="lantern-paths" aria-label="Main"><div class="lantern-span">
    <ul>
      <li><a href="${linkTo('index', depth)}"${here('index')}>Home</a></li>
      ${work}
      <li><a href="${linkTo('contact', depth)}"${here('contact')}>Contact</a></li>
    </ul>
  </div></nav>
</header>`;
}

/**
 * The glass: the photograph, full width, with nothing between it and the
 * crown.
 *
 * A <picture>, WHICH NO OTHER STRUCTURE USES. Eight of them wrap an img in a
 * figure, which is right when the image illustrates something next to it.
 * Here the image is the page's own surface and the text is laid on top of
 * it, so the element meant for the image itself is the honest one.
 *
 * NOTHING AT ALL WITHOUT A PHOTOGRAPH, and the page still works: the first
 * panel's negative margin simply has nothing to climb into, and
 * `:first-of-type` puts it back to zero.
 */
function glass({ order = [], slug = '', alt = {}, depth = 0 } = {}) {
  const n = heroFor(order, slug);

  if (!n) return '';

  const src = assetTo(`assets/hero-${n}.webp`, depth);

  return `
<picture class="lantern-glass">
  <img src="${esc(src)}" width="1600" height="900" alt="${esc(alt[n] || '')}"
       loading="eager" fetchpriority="high" decoding="async">
</picture>`;
}

/**
 * A pane: one section, as a panel climbing into whatever is above it.
 *
 * AN <article>, NOT A SECTION. Each panel is a self-contained piece of
 * prose with its own heading — which is what article means and what the
 * other eight spell as section or div.
 *
 * `first` IS THE ONE THAT SITS ON THE PICTURE and is passed rather than
 * counted, for the reason every structure in this set records: a counter
 * inside a renderer is state shared between the eleven pages of one render
 * and the thirteen sites of one batch.
 *
 * `deep` IS ASKED FOR BY NAME for the one block a page wants to weigh down
 * with, exactly as Forge's iron is — and like Forge's it is never cycled
 * into, because this structure has no cycle at all. The rhythm here is the
 * climb, not the colour.
 */
function pane({ kicker = '', id = '', body = '', first = false, deep = false } = {}) {
  const where = id ? ` id="${esc(id)}"` : '';
  const said = String(kicker == null ? '' : kicker).trim();

  const classes = ['lantern-pane'];
  if (deep) classes.push('lantern-pane--deep');
  if (first) classes.push('lantern-first');

  /* THE MEASURE IS AN INNER ELEMENT, NOT A RULE ON THE CHILDREN.
   * Centring them with `.lantern-pane > *` was out-specified by
   * `.lantern-pane h2`, whose shorthand margin set margin-left and
   * margin-right to 0 — so every heading sat hard against the padding
   * while the paragraphs beside it were centred. A wrapper cannot be
   * out-specified by a rule about headings. */
  return `
<article class="${classes.join(' ')}"${where}>
  <div class="lantern-well">
    ${said ? `<h2>${esc(said)}</h2>` : ''}
    ${body}
  </div>
</article>`;
}

/**
 * The services, as thin bars.
 *
 * SIX FULL-WIDTH ROWS, ONE LINE HIGH, with a rule between them — closer to
 * a timetable than to a set of cards. Beacon's tiles, Orchard's numbered
 * grid and Forge's numbered run are all things laid out IN A GRID; this is
 * a list that happens to put its two halves on one line at width.
 *
 * NO NUMBERS AT ALL, which is what keeps it clear of Orchard and Forge. The
 * rule between rows is the only ornament.
 */
function bars(rows = []) {
  const items = rows.map(({ service, linked, href }) => {
    const name = esc(service.name);
    const said = esc(service.blurb || '');

    return `
    <li>
      <span class="lantern-bar__name">${linked ? `<a href="${href}">${name}</a>` : name}</span>
      <p class="lantern-bar__said">${said}</p>
    </li>`;
  }).join('');

  return `<ul class="lantern-bars">${items}</ul>`;
}

/**
 * The hours, as a description list of days and times.
 *
 * A <dl> WITH <time> INSIDE IT, which is the ninth answer and the only one
 * that marks the hours up as times. Ledger, Quarry and Harbor use a dl;
 * none of them puts a time element in it, so the markup is still Lantern's
 * own.
 *
 * NOT MACHINE-READABLE datetime, DELIBERATELY. A <time datetime> has to
 * carry a valid date or duration, and "7:00 AM – 6:00 PM" is a range of
 * wall-clock times on no particular day. A wrong datetime attribute is
 * worse than none: it tells a parser something false. The element still
 * says "this is a time" to a reader and to anything that cares.
 *
 * A CLOSED DAY IS MARKED, NOT OMITTED. "Sunday closed" is an answer;
 * leaving Sunday out is a reader wondering whether it was forgotten.
 *
 * NO "OUTSIDE THESE HOURS" NOTE WHEN THE ANSWER IS ALWAYS — 19 November,
 * Edwin. A site that says it is open 24 hours and then offers to take a
 * message outside opening hours is arguing with itself on the same screen.
 */
function watch({ hours: rows = [] } = {}) {
  const list = (rows || []).filter(Boolean);

  if (!list.length) return '';

  const body = list.map((row) => {
    const shut = !row.open;

    return `<div><dt>${esc(row.day || '')}</dt>`
      + `<dd>${shut ? 'Closed' : `<time>${esc(String(row.open))}</time>`}</dd></div>`;
  }).join('');

  return `<dl class="lantern-watch">${body}</dl>${
    alwaysOpen(list)
      ? ''
      : '<p class="lantern-aside lantern-aside--note">Outside these hours, leave a message and we will come back to you.</p>'}`;
}

/**
 * The ring, as two links.
 *
 * LOWERCASING THE TITLE WORKS FOR A SERVICE AND NOT FOR A NAME. "or contact
 * leander plumbing gomanzo" is what Ledger's first version produced, because
 * contact's title is built from the business name. Contact gets its own
 * wording instead, and every structure since has inherited the lesson
 * rather than the bug.
 */
function onward({ order = [], slug = '', business = {}, services = [], depth = 0 } = {}) {
  const next = ringNext(order, slug);
  const home = `<a href="${linkTo('index', depth)}">the home page</a>`;

  if (!next) {
    return `<ul class="lantern-onward"><li>Or head back to ${home}.</li></ul>`;
  }

  const label = 'contact' === next
    ? 'get in touch'
    : titleOf(next, { business, services }).toLowerCase();

  return `
<ul class="lantern-onward">
  <li><a href="${linkTo(next, depth)}">Next: ${esc(label)}</a></li>
  <li><a href="${linkTo('index', depth)}">Back to the home page</a></li>
</ul>`;
}

/**
 * The flare: the divider sentence, in the accent, across the window.
 *
 * ABOVE THE PANEL THAT FOLLOWS IT IN THE STACKING ORDER, so the next panel
 * climbs UNDER it rather than over it. A divider the next block covers is a
 * divider nobody reads.
 *
 * NOTHING AT ALL FOR AN EMPTY LINE, which is how a page with no break copy
 * renders without a stripe of gold across it.
 */
function flare({ line = '' } = {}) {
  const text = String(line == null ? '' : line).trim();

  if (!text) return '';

  return `<aside class="lantern-flare"><p>${esc(text)}</p></aside>`;
}

/**
 * The map.
 *
 * THE SAME EMBED AS THE MAIN GENERATOR — utils/googleMap.js — and no API
 * key, which is why it costs nothing and cannot be rate-limited. Built here
 * rather than imported for the reasons Ledger's copy records: googleMap() is
 * async for no reason a renderer can satisfy, and it requires a geocoder it
 * never calls. The URL is identical.
 */
function plot({ business = {} } = {}) {
  const where = addressQuery(business);

  if (!where) return '';

  const src = `https://www.google.com/maps?q=${encodeURIComponent(where)}&z=15&output=embed`;

  return `<iframe class="lantern-plot" title="Map showing ${esc(business.name || '')}"
    loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="${esc(src)}"></iframe>`;
}

/**
 * The postal address, as an <address>.
 *
 * THE ELEMENT MEANS CONTACT DETAILS FOR THE NEAREST ARTICLE OR THE
 * DOCUMENT, which is exactly what this is — and eight structures spell it
 * as a paragraph with two line breaks in it. It is the clearest of the four
 * tag choices and the one that should have been made eight layouts ago.
 */
function post({ business = {} } = {}) {
  const line = addressLine(business);

  if (!line) return '';

  return `<address class="lantern-post">${esc(line)}</address>`;
}

/**
 * The base: the footer.
 *
 * ALL SIX SERVICES AND ALL THREE LEGAL PAGES. The ring shapes what the BODY
 * passes on; this is what makes sure nothing is unreachable.
 *
 * `now` IS AN ARGUMENT. The copyright year is the only thing on the site
 * that changes without anybody editing it, and a renderer that reads the
 * clock produces different bytes for the same input — which breaks the
 * "unchanged file costs nothing to re-upload" property the deploy relies
 * on, once a year, at midnight, for everybody at once.
 */
function base({ business = {}, services = [], areas = [], now = new Date(), depth = 0 } = {}) {
  const social = Object.entries(business.social || {})
    .filter(([key, href]) => SOCIAL[key] && href)
    .map(([key, href]) => {
      const { viewBox, path } = SOCIAL[key];
      const label = key[0].toUpperCase() + key.slice(1);

      return `<a href="${esc(href)}" rel="noopener" aria-label="${esc(label)}">`
        + `<svg viewBox="${viewBox}" aria-hidden="true"><path d="${path}"/></svg></a>`;
    }).join('');

  const work = services
    .map(s => `<li><a href="${linkTo(s.slug, depth)}">${esc(s.name)}</a></li>`).join('');

  const legal = LEGAL_SLUGS
    .map(slug => `<li><a href="${linkTo(slug, depth)}">${esc(PAGE_TITLES[slug] || slug)}</a></li>`)
    .join('');

  const where = areas.filter(Boolean);

  return `
<footer class="lantern-base">
  <div class="lantern-span">
    <div class="lantern-base__grid">
      <div>
        <h3>${esc(business.name || '')}</h3>
        ${post({ business })}
        <p><a href="tel:${esc(business.tel || '')}">${esc(business.phone || '')}</a></p>
        ${social ? `<p class="lantern-marks">${social}</p>` : ''}
      </div>
      <div>
        <h3>What we do</h3>
        <ul>${work}</ul>
      </div>
      <div>
        <h3>More</h3>
        <ul>
          <li><a href="${linkTo('index', depth)}">Home</a></li>
          <li><a href="${linkTo('contact', depth)}">Contact</a></li>
          ${legal}
        </ul>
      </div>
    </div>
    <p class="lantern-base__foot">
      &copy; ${now.getFullYear()} ${esc(business.name || '')}${where.length
        ? ` &middot; ${esc(where.join(', '))}` : ''}
    </p>
  </div>
</footer>`;
}

/**
 * The page, head and all.
 *
 * THE CANONICAL IS ABSOLUTE AND BUILT FROM THE SITE'S OWN DOMAIN. Four
 * domains were migrated on 27 October and two of the pages on them carried
 * a canonical naming somebody else's — one of them `example.com`. A page
 * with the wrong canonical serves 200, looks perfect, and is invisible.
 */
function document({
  site = '', slug = '', title = '', description = '',
  body = '', jsonld = null, head: extra = '', depth = 0, verification = [],
} = {}) {
  const canonical = `${String(site).replace(/\/$/, '')}${urlFor(slug)}`;

  const ld = jsonld
    ? `\n<script type="application/ld+json">${JSON.stringify(jsonld)}</script>`
    : '';

  /* SEARCH CONSOLE, ON EVERY PAGE, WITH THE TOKEN ESCAPED — two defences
   * for one value. utils/blog/verificationTags.js already refused anything
   * that was not token-shaped before this was stored; this is the second,
   * because the parser is one validation somebody relaxes while tidying and
   * the result is customer-supplied text in an attribute on a public page. */
  const verify = (verification || [])
    .map(token => `\n<meta name="google-site-verification" content="${esc(token)}">`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<link rel="stylesheet" href="${assetTo(CSS_PATH, depth)}">
<link rel="icon" href="${assetTo(FAVICON_PATH, depth)}" type="image/png">${verify}${extra}${ld}
</head>
<body>
${body}
</body>
</html>
`;
}

module.exports = {
  MAIN_ID,
  TRADES_ID,
  WHERE_ID,
  crown,
  glass,
  pane,
  bars,
  watch,
  onward,
  flare,
  plot,
  post,
  base,
  /* `document` IS IN THIS LIST, and Quarry's was not for an hour. The
   * function was written, syntax-checked and unreachable: node --check
   * reads a file, it does not ask whether anything can get at what is in
   * it. pages.js imports it as `wrap`, so the omission surfaced as
   * "wrap is not a function" on the first render. */
  document,
};
