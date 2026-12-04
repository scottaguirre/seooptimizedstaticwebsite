// utils/localOptions/render/cascade/chrome.js
//
// Cascade's furniture: brink, spill, pool, step, risers, basin, verge,
// onward, map, post, foot, document.
//
// THE THIRTEENTH STRUCTURE, AND THE FIRST THAT DESCENDS.
//
// The sections are panels on a flight of steps: each starts further from
// the left than the one above and rides UP over its bottom edge. A spine
// runs down the left of the whole flight and the steps hang off it.
//
// WHY THAT IS NOT ANY OF THE TWELVE — checked against them rather than
// assumed, which is the check Atlas's first draft skipped:
//
//   ledger, beacon, anvil, quarry   full-width bands, one under the next
//   harbor                          a fixed rail down one side
//   atlas                           headings in the left margin, beside
//   orchard                         alternating sides, a zigzag
//   forge                           bands whose unit is the band
//   lantern                         panels stepping down OVER a photograph
//   meridian                        a narrow centred column, sides empty
//   kiln                            a brickwork bond
//   pennant                         a masthead over two columns
//
// ⚠ LANTERN IS THE CLOSE ONE AND THE DIFFERENCE IS REAL. Its panels step
// down over one photograph that fills the first screen; the step is a way
// of laying text on a picture, and the panels never overlap each other.
// Here there is nothing underneath, the whole page descends rather than
// the first screen, and the panels DO overlap.
//
//     A SHAPE THAT IS ONLY A SHAPE ON THE FIRST SCREEN IS A HERO
//     TREATMENT. THIS ONE IS THE PAGE.
//
// DIFFERENT TAGS, AND ONLY TWO — Edwin, 20 November:
//
//   fieldset  the contact form is two groups, who you are and what is
//             happening, and twelve structures ship it as a flat run of
//             labels with nothing saying where one group ends
//   legend    the name of that group, which is what a legend is for and
//             what a heading dropped inside a form is not
//
//     PENNANT CLAIMED THREE AND ONE OF THEM WAS AN ALIBI. Its <wbr> was
//     justified from the SLUG, a field the template never prints, and the
//     test written to prove the tag worked is what caught it. Two tags
//     that are the right markup beat three where one is decoration.
//
// AND THE CLASS VOCABULARY IS A WATERCOURSE'S: brink, spill, step, tread,
// riser, flight, landing, pool, basin, sill, runnel, verge.
//
// WHAT IS ITS OWN AND WHAT IS SHARED
//
// Every class here begins `.cascade-` and every custom property `--cd-`.
// The twelve other prefixes appear nowhere. All thirteen are served as
// assets/site.css to different sites, so a shared name is a rule written
// for one layout silently restyling another.
//
// NO BACKTICKS IN ANY COMMENT INSIDE A TEMPLATE LITERAL. One ends the
// string early. Eight times in this project now.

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

/* CASCADE'S OWN IDS.
 *
 * Taken already: main/services/visit, content/trades/whereabouts,
 * page/work/findus, read/index/yard, here/offer/reach, text/list/place,
 * story/grove/nearby, heat/works/located, glow/craft/corner,
 * leaf/register/bearing, course/trades-wall/site-plan,
 * front/lineup/postmark.
 *
 * CHECKED AGAINST THE RENDERED HTML OF ALL TWELVE, not against what they
 * export — Ledger exports nothing and writes its ids inline, which is how
 * Quarry's WHERE_ID came to be Ledger's for three weeks. */
const MAIN_ID = 'brink';
const TRADES_ID = 'flight';
const WHERE_ID = 'landing';

/**
 * The brink: name, number, and the six services under it.
 */
function brink({ business = {}, logo = '', current = '', services = [], depth = 0 } = {}) {
  /* RE-BASED FOR DEPTH, like every other asset. A relative path that is not
   * re-based is correct at the root and wrong everywhere else. */
  const src = logo && !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(logo) && !logo.startsWith('/')
    ? assetTo(logo, depth)
    : logo;

  const mark = logo
    ? `<img src="${esc(src)}" alt="${esc(business.name || '')}">`
    : esc(business.name || initials(business.name));

  const here = slug => (current === slug ? ' aria-current="page"' : '');

  const work = services
    .map(s => `<li><a href="${linkTo(s.slug, depth)}"${here(s.slug)}>${esc(s.name)}</a></li>`)
    .join('');

  return `
<a class="cascade-skip" href="#${MAIN_ID}">Skip to content</a>
<header class="cascade-brink">
  <div class="cascade-hold cascade-brink__line">
    <a class="cascade-sill" href="${linkTo('index', depth)}">${mark}</a>
    <a class="cascade-ring" href="tel:${esc(business.tel || '')}">
      <span>Call</span>${esc(business.phone || '')}</a>
  </div>
  <nav class="cascade-runnel" aria-label="Main"><div class="cascade-hold">
    <ul>
      <li><a href="${linkTo('index', depth)}"${here('index')}>Home</a></li>
      ${work}
      <li><a href="${linkTo('contact', depth)}"${here('contact')}>Contact</a></li>
    </ul>
  </div></nav>
</header>`;
}

/**
 * The spill: the page heading, above the stair.
 *
 * ABOVE THE FLIGHT AND NOT ON IT. The h1 is what the whole descent is
 * about; putting it on the first step would make it one of the things
 * being stepped past.
 */
function spill({ h1 = '', sub = '' } = {}) {
  const said = String(sub == null ? '' : sub).trim();

  return `
<header class="cascade-spill">
  <div class="cascade-hold">
    <h1>${esc(h1)}</h1>
    ${said ? `<p>${esc(said)}</p>` : ''}
  </div>
</header>`;
}

/**
 * The pool: the photograph, full width under the heading.
 *
 * NOTHING AT ALL WITHOUT ONE. No H1 lives in here, so a page outside the
 * hero rotation goes from the heading straight to the first step.
 */
function pool({ order = [], slug = '', alt = {}, depth = 0 } = {}) {
  const n = heroFor(order, slug);

  if (!n) return '';

  return `
<figure class="cascade-pool">
  <img src="${assetTo(`assets/hero-${n}.webp`, depth)}"
       width="1600" height="900" alt="${esc(alt[n] || '')}"
       loading="eager" fetchpriority="high" decoding="async">
</figure>`;
}

/**
 * The flight: the stair the steps hang off.
 *
 * ⚠ EVERY STEP ON A PAGE GOES IN ONE FLIGHT, AND THE INDENT IS WHY. The
 * stylesheet indents by `nth-child`, so what a step is a child OF decides
 * how far in it sits. Two flights on one page would both start at zero and
 * the descent would restart halfway down.
 *
 *     A COUNTER THAT RESTARTS IS NOT A COUNTER. The wrapper is not
 *     decoration; it is the thing being counted within.
 *
 * AND THE SPINE IS DRAWN ON THIS, not on each step, for the same reason: a
 * line per panel restarts at every gap and reads as a column of dashes.
 */
function flight(steps = '') {
  return `
<div class="cascade-flight">
  <div class="cascade-hold">${steps}
  </div>
</div>`;
}

/**
 * One step: one section of the page.
 *
 * NO WRAPPER OF ITS OWN BEYOND THE PANEL. The hold is on the flight, so a
 * step is a direct child of it and `nth-child` can see it. A step that
 * wrapped itself in a div would be child number one for ever, and every
 * panel on the page would sit at the same indent — which renders
 * perfectly, throws nothing, and is simply not this structure.
 */
function step({ tread = '', heading = '', id = '', body = '', deep = false, plate = false } = {}) {
  const where = id ? ` id="${esc(id)}"` : '';
  const over = String(tread == null ? '' : tread).trim();
  const said = String(heading == null ? '' : heading).trim();
  /* A PLATE IS A STEP WITH NO PADDING, so a photograph fills the panel to
   * its own edges. A padded one would be a picture in a white mount,
   * which is a frame rather than a tread. */
  const cls = ['cascade-step']
    .concat(deep ? ['cascade-step--deep'] : [])
    .concat(plate ? ['cascade-step--plate'] : [])
    .join(' ');

  return `
    <section class="${cls}"${where}>
      ${over ? `<span class="cascade-tread">${esc(over)}</span>` : ''}
      ${said ? `<h2>${esc(said)}</h2>` : ''}
      ${body}
    </section>`;
}

/**
 * The services, as six risers.
 *
 * THE PAGE'S OWN MOVE, SIX TIMES. Kiln repeats its bond in the services
 * and is right to: a structure whose one idea appears once is a decoration
 * on a stack of bands. These are the same panel with the same accent edge,
 * laid two to a row above the breakpoint.
 */
function risers(rows = []) {
  const items = rows.map(({ service, linked, href }) => {
    const name = esc(service.name);
    const said = esc(service.blurb || '');

    return `
      <li class="cascade-riser">
        <h3>${linked ? `<a href="${href}">${name}</a>` : name}</h3>
        <p>${said}</p>
      </li>`;
  }).join('');

  return `<ul class="cascade-risers">${items}</ul>`;
}

/**
 * The hours, as a table with the note under it.
 *
 * A PLAIN <table> AND NOT KILN'S OR PENNANT'S. Kiln's has a caption, a
 * thead and a colgroup; Pennant's has a tfoot. Both are correct and both
 * belong to those layouts — this one is seven rows and a paragraph, which
 * is the shape the note needs here because the note is about calling,
 * not about the rows.
 *
 * A CLOSED DAY IS MARKED, NOT OMITTED.
 *
 * NO NOTE AT ALL WHEN THE ANSWER IS ALWAYS — 19 November, Edwin. A site
 * that says it is open 24 hours and then offers to take a message outside
 * opening hours is arguing with itself on the same screen.
 */
function basin({ hours: rows = [] } = {}) {
  const list = (rows || []).filter(Boolean);

  if (!list.length) return '';

  const body = list.map((row) => {
    const shut = !row.open;

    return `<tr><th scope="row">${esc(String(row.day || ''))}</th>`
      + `<td>${shut ? 'Closed' : esc(String(row.open))}</td></tr>`;
  }).join('');

  const note = alwaysOpen(list)
    ? ''
    : '<p class="cascade-basin__note">Outside these hours, leave a message '
      + 'and we will come back to you.</p>';

  return `<table class="cascade-basin"><tbody>${body}</tbody></table>${note}`;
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
    return `<ul class="cascade-onward"><li>Or head back to ${home}.</li></ul>`;
  }

  const label = 'contact' === next
    ? 'get in touch'
    : titleOf(next, { business, services }).toLowerCase();

  return `
<ul class="cascade-onward">
  <li><a href="${linkTo(next, depth)}">Next: ${esc(label)}</a></li>
  <li><a href="${linkTo('index', depth)}">Back to the home page</a></li>
</ul>`;
}

/**
 * The verge: the divider sentence.
 *
 * ⚠ IT IS A STEP'S SIBLING, AND THIS NOTE USED TO CLAIM THE STYLESHEET
 * HANDLED THAT WHEN IT DID NOT — 20 November, found by measuring.
 *
 * It said the steps "count past" the verge. They did not: the indent rules
 * were `.cascade-step:nth-child(n)`, and a verge is a child, so the two
 * landings took places two and four and the panels counted over them.
 * About sat at tread 0, Services at 2, Hours at 4 and Address at 4 — three
 * panels and the stair already out of treads.
 *
 *     A COMMENT DESCRIBING BEHAVIOUR THE SELECTOR DOES NOT HAVE IS THE
 *     MOST EXPENSIVE KIND OF WRONG, because it stops the next person
 *     checking. This one read as a decision that had been made.
 *
 * THE VERGE IS A <div> AND A STEP IS A <section>, which is what makes the
 * fix a one-word change: nth-of-type counts the panels and skips the
 * landings. The claim is now true because the selector says it, not
 * because this paragraph does.
 *
 * NOTHING AT ALL FOR AN EMPTY LINE, which is how a page with no break copy
 * renders without a band of teal across it.
 */
function verge({ line = '' } = {}) {
  const text = String(line == null ? '' : line).trim();

  if (!text) return '';

  return `
    <div class="cascade-verge"><p>${esc(text)}</p></div>`;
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
function map({ business = {} } = {}) {
  const where = addressQuery(business);

  if (!where) return '';

  const src = `https://www.google.com/maps?q=${encodeURIComponent(where)}&z=15&output=embed`;

  return `<iframe class="cascade-map" title="Map showing ${esc(business.name || '')}"
    loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="${esc(src)}"></iframe>`;
}

/** The postal address, as an <address> — Lantern's lesson, kept. */
function post({ business = {} } = {}) {
  const line = addressLine(business);

  if (!line) return '';

  return `<address class="cascade-post">${esc(line)}</address>`;
}

/**
 * The foot.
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
function foot({ business = {}, services = [], areas = [], now = new Date(), depth = 0 } = {}) {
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
<footer class="cascade-foot">
  <div class="cascade-hold">
    <div class="cascade-foot__set">
      <div>
        <h3>${esc(business.name || '')}</h3>
        ${post({ business })}
        <p><a href="tel:${esc(business.tel || '')}">${esc(business.phone || '')}</a></p>
        ${social ? `<p class="cascade-marks">${social}</p>` : ''}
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
    <p class="cascade-foot__fine">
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
  brink,
  spill,
  pool,
  flight,
  step,
  risers,
  basin,
  onward,
  verge,
  map,
  post,
  foot,
  /* `document` IS IN THIS LIST, and Quarry's was not for an hour. The
   * function was written, syntax-checked and unreachable: node --check
   * reads a file, it does not ask whether anything can get at what is in
   * it. pages.js imports it as `wrap`. */
  document,
};
