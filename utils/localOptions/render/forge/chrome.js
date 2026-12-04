// utils/localOptions/render/forge/chrome.js
//
// Forge's furniture: bar, masthead, plate, band, steps, hours, foot.
//
// THE EIGHTH STRUCTURE, AND THE FIRST WHOSE UNIT IS A COLOUR.
//
// Ledger, Beacon, Anvil and Quarry stack bands on one page colour and
// separate them with rules, cards or space. Harbor and Atlas pin a column
// down one side. Orchard leans cards left and right. Forge paints: every
// section is a strip running the full width of the window, and three tints
// cycle so that no two touching strips are the same.
//
//     IF A SECTION HAS A BACKGROUND OF ITS OWN, IT NEEDS NO EDGE DRAWN
//     ROUND IT. That is the whole idea, and it is why there is not a
//     single border-radius or box-shadow in the stylesheet.
//
// WHY THE CYCLE IS THREE AND NOT TWO. Two colours alternating is a stripe
// pattern, which reads as a table rather than as a page. Three never
// repeats within a reader's field of view.
//
// THE BAND KNOWS ITS OWN TINT AND NOTHING ELSE KNOWS IT.
//
// pages.js hands each band a tint the way Orchard's hands each card a side,
// and for exactly the same reason: a counter inside this module would be
// state shared between the eleven pages of one render and between the
// thirteen sites of one batch, so page two would start on whatever colour
// page one stopped at.
//
//     A RENDERER THAT REMEMBERS ANYTHING BETWEEN CALLS RENDERS A
//     DIFFERENT SITE ON THE SECOND RUN.
//
// WHAT IS ITS OWN AND WHAT IS SHARED
//
// Every class here begins `.forge-` and every custom property `--fg-`.
// Ledger's `--lg-`, Beacon's `--bn-`, Anvil's `--av-`, Quarry's `--qy-`,
// Harbor's `--hb-`, Atlas's `--at-` and Orchard's `--oc-` appear nowhere.
// All eight are served as assets/site.css to different sites, so a shared
// name is a rule written for one layout silently restyling another.
//
// NO BACKTICKS IN ANY COMMENT INSIDE A TEMPLATE LITERAL. One ends the
// string early. Six times in this project now, twice of them on 20
// November — once in this very session.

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
const { SOCIAL, initials, addressLine, addressQuery, ALL_DAY, alwaysOpen } = require('../common');

/* FORGE'S OWN IDS.
 *
 * Taken already: main/services/visit (Ledger), content/trades/whereabouts
 * (Beacon), page/work/findus (Anvil), read/index/yard (Quarry),
 * here/offer/reach (Harbor), text/list/place (Atlas), story/grove/nearby
 * (Orchard).
 *
 * CHECKED AGAINST THE RENDERED HTML OF ALL SEVEN, not against what they
 * export — Ledger exports nothing and writes its ids inline, which is how
 * Quarry's WHERE_ID came to be Ledger's for three weeks. */
const MAIN_ID = 'heat';
const TRADES_ID = 'works';
const WHERE_ID = 'located';

/* THE THREE TINTS, IN THE ORDER THEY CYCLE. Exported so pages.js can hand
 * them out and the suite can assert the rotation without reading CSS. */
const TINTS = ['a', 'b', 'c'];

/**
 * The bar: name, number, and the six services under it.
 *
 * IRON, NOT THE PAGE COLOUR. The bar is the first band and it is the
 * darkest thing on the site — which is what lets the masthead beneath it
 * carry on in the same colour and read as one block rather than two.
 *
 * NO <details>, LIKE ATLAS AND ORCHARD. Four of the eight hide six services
 * behind a disclosure because a bar with a logo and a button has no room.
 * This bar puts them on a line of their own, inside the dark.
 */
function bar({ business = {}, logo = '', current = '', services = [], depth = 0 } = {}) {
  /* RE-BASED FOR DEPTH, like every other asset. A relative path that is not
   * re-based is correct at the root and wrong everywhere else:
   * `assets/logo.png` from /drain-cleaning/ asks for
   * /drain-cleaning/assets/logo.png. Ledger shipped that for a day. */
  const src = logo && !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(logo) && !logo.startsWith('/')
    ? assetTo(logo, depth)
    : logo;

  /* NO PLATE BEHIND THE LOGO, for the opposite of Orchard's reason: the bar
   * is near-black and the wordmark is drawn in the structure's own light
   * ink, so it sits on the iron without one. */
  const mark = logo
    ? `<img class="forge-mark__img" src="${esc(src)}" alt="${esc(business.name || '')}">`
    : `<span class="forge-mark__name">${esc(business.name || initials(business.name))}</span>`;

  const here = slug => (current === slug ? ' aria-current="page"' : '');

  const work = services
    .map(s => `<li><a href="${linkTo(s.slug, depth)}"${here(s.slug)}>${esc(s.name)}</a></li>`)
    .join('');

  return `
<a class="forge-skip" href="#${MAIN_ID}">Skip to content</a>
<header class="forge-bar">
  <div class="forge-hold forge-bar__top">
    <a class="forge-mark" href="${linkTo('index', depth)}">${mark}</a>
    <a class="forge-dial" href="tel:${esc(business.tel || '')}">
      <span>Call</span>${esc(business.phone || '')}</a>
  </div>
  <nav class="forge-nav" aria-label="Main"><div class="forge-hold">
    <ul>
      <li><a href="${linkTo('index', depth)}"${here('index')}>Home</a></li>
      ${work}
      <li><a href="${linkTo('contact', depth)}"${here('contact')}>Contact</a></li>
    </ul>
  </div></nav>
</header>`;
}

/**
 * The masthead, which is the first band and shares the bar's colour.
 *
 * NO PHOTOGRAPH BEHIND IT, which is Anvil's move and stays Anvil's. The
 * headline sits on flat iron and the picture arrives underneath, full
 * width, as a band of its own.
 */
function masthead({ h1 = '', sub = '' } = {}) {
  const said = String(sub == null ? '' : sub).trim();

  return `
<header class="forge-top">
  <div class="forge-hold">
    <h1>${esc(h1)}</h1>
    ${said ? `<p>${esc(said)}</p>` : ''}
  </div>
</header>`;
}

/**
 * The plate: the photograph, edge to edge, with no measure around it.
 *
 * THE ONE THING ON THE PAGE THAT IGNORES `.forge-hold`, and deliberately:
 * a structure whose idea is full-bleed colour cannot put its only picture
 * in a column. Orchard's is full width INSIDE the measure; this one runs to
 * the window.
 *
 * NOTHING AT ALL WITHOUT A PHOTOGRAPH. No H1 lives in here, so a page
 * outside the hero rotation goes from the masthead straight to the first
 * band and nothing looks unfinished.
 *
 * loading="eager" AND fetchpriority="high". It is the largest element on
 * the page and the one the page is measured by; lazy-loading it is the
 * commonest way to lose that measurement.
 */
function plate({ order = [], slug = '', alt = {}, depth = 0 } = {}) {
  const n = heroFor(order, slug);

  if (!n) return '';

  return `
<figure class="forge-plate">
  <img src="${assetTo(`assets/hero-${n}.webp`, depth)}"
       width="1600" height="900" alt="${esc(alt[n] || '')}"
       loading="eager" fetchpriority="high" decoding="async">
</figure>`;
}

/**
 * A band: one section, as a strip of colour across the whole window.
 *
 * THE WHOLE STRUCTURE IS THIS FUNCTION. `tint` is 'a', 'b' or 'c' and the
 * caller cycles it; 'iron' is asked for by name for the one block a page
 * wants to shout with and is never in the rotation.
 *
 * AN UNKNOWN TINT FALLS BACK TO 'a' RATHER THAN RENDERING A CLASS NOBODY
 * STYLED. `forge-band--q` is not a CSS error, it is a band with no
 * background at all — which on this structure is an invisible section
 * rather than an odd-looking one.
 *
 * THE LABEL IS A SMALL CAP ABOVE THE HEADING, not a heading of its own.
 * Atlas puts its headings in the margin; here the margin is gone, so the
 * label does that job inside the measure.
 */
function band({ label = '', id = '', body = '', tint = 'a' } = {}) {
  const where = id ? ` id="${esc(id)}"` : '';
  const key = TINTS.includes(tint) || 'iron' === tint ? tint : 'a';
  const said = String(label == null ? '' : label).trim();

  return `
<section class="forge-band forge-band--${key}"${where}>
  <div class="forge-hold">
    ${said ? `<h2>${esc(said)}</h2>` : ''}
    ${body}
  </div>
</section>`;
}

/**
 * The services, as a numbered run.
 *
 * NOT TILES AND NOT A GRID OF BOXES. Beacon's tiles and Orchard's numbered
 * grid are both cards in a grid; this is a run of items with the figure set
 * large beside each one and nothing drawn around them. On a phone it is one
 * column; past 760px it is three.
 *
 * THE NUMERAL IS counter-increment AND NOT TYPED INTO THE MARKUP, which is
 * the opposite of Orchard's choice and is right here for a different
 * reason: these numbers are decoration, they carry no meaning a screen
 * reader needs, and CSS counters keep them out of the accessibility tree
 * without an aria-hidden span per item.
 */
function steps(rows = []) {
  const items = rows.map(({ service, linked, href }) => {
    const name = esc(service.name);
    const said = esc(service.blurb || '');

    return `
    <li>
      <h3>${linked ? `<a href="${href}">${name}</a>` : name}</h3>
      <p>${said}</p>
    </li>`;
  }).join('');

  return `<ol class="forge-steps">${items}</ol>`;
}

/**
 * The hours, as a two-column table.
 *
 * THE EIGHTH ANSWER. Ledger puts a table beneath the prose, Beacon a slate
 * beside it, Anvil a seven-column band, Quarry a weekday/weekend split,
 * Harbor the rail, Atlas one folded line, Orchard chips. This is a plain
 * table with a rule under each row — which none of the other seven is, and
 * which is the honest shape for seven labelled values inside a band that
 * already has a colour doing the decorating.
 *
 * A CLOSED DAY IS MARKED, NOT OMITTED. "Sunday closed" is an answer;
 * leaving Sunday out is a reader wondering whether it was forgotten.
 *
 * NO "OUTSIDE THESE HOURS" NOTE WHEN THE ANSWER IS ALWAYS — 19 November,
 * Edwin. A site that says it is open 24 hours and then offers to take a
 * message outside opening hours is arguing with itself on the same screen.
 */
function hours({ hours: rows = [] } = {}) {
  const list = (rows || []).filter(Boolean);

  if (!list.length) return '';

  const body = list.map((row) => {
    const shut = !row.open;

    return `<tr><th scope="row">${esc(row.day || '')}</th>`
      + `<td>${shut ? 'Closed' : esc(String(row.open))}</td></tr>`;
  }).join('');

  return `<table class="forge-hours"><tbody>${body}</tbody></table>${
    alwaysOpen(list) ? '' : '<p class="forge-note">Outside these hours, leave a message and we will come back to you.</p>'}`;
}

/**
 * The ring, as a sentence.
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
    return `<ul class="forge-onward"><li>Or head back to ${home}.</li></ul>`;
  }

  const label = 'contact' === next
    ? 'get in touch'
    : titleOf(next, { business, services }).toLowerCase();

  return `
<ul class="forge-onward">
  <li><a href="${linkTo(next, depth)}">Next: ${esc(label)}</a></li>
  <li><a href="${linkTo('index', depth)}">Back to the home page</a></li>
</ul>`;
}

/**
 * The divider sentence, as an ember band.
 *
 * THE ONE PLACE THE ACCENT COLOUR FILLS THE WINDOW. Orchard draws two rules
 * either side of the sentence; here the sentence gets a band of its own, in
 * the one colour nothing else uses as a background. It is a full stop
 * between two halves of a page rather than an ornament on one.
 *
 * NOTHING AT ALL FOR AN EMPTY LINE, which is how a page with no break copy
 * renders without a stripe of orange across it.
 */
function divider({ line = '' } = {}) {
  const text = String(line == null ? '' : line).trim();

  if (!text) return '';

  return `
<div class="forge-break">
  <div class="forge-hold"><p>${esc(text)}</p></div>
</div>`;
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
function mapFrame({ business = {} } = {}) {
  const where = addressQuery(business);

  if (!where) return '';

  const src = `https://www.google.com/maps?q=${encodeURIComponent(where)}&z=15&output=embed`;

  return `<iframe class="forge-map" title="Map showing ${esc(business.name || '')}"
    loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="${esc(src)}"></iframe>`;
}

/**
 * The foot: the last band, in the bar's iron, closing the page as it opened.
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
<footer class="forge-foot">
  <div class="forge-hold">
    <div class="forge-foot__cols">
      <div>
        <h3>${esc(business.name || '')}</h3>
        <p>${esc(addressLine(business))}</p>
        <p><a href="tel:${esc(business.tel || '')}">${esc(business.phone || '')}</a></p>
        ${social ? `<p class="forge-marks">${social}</p>` : ''}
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
    <p class="forge-foot__fine">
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
  TINTS,
  bar,
  masthead,
  plate,
  band,
  steps,
  hours,
  onward,
  divider,
  mapFrame,
  foot,
  /* `document` IS IN THIS LIST, and Quarry's was not for an hour. The
   * function was written, syntax-checked and unreachable: node --check
   * reads a file, it does not ask whether anything can get at what is in
   * it. pages.js imports it as `wrap`, so the omission surfaced as
   * "wrap is not a function" on the first render. */
  document,
};
