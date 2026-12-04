// utils/localOptions/render/thicket/chrome.js
//
// Thicket's furniture: grove, bole, stand, brake, hours, spinney, onward,
// map, post, hedge, document.
//
// THE NINETEENTH STRUCTURE. TWO PROPERTIES, BOTH MEASURED BEFORE THEY
// WERE CHOSEN — after eighteen layouts "something different" is not a
// thing anybody can judge by looking.
//
//   the bole   EVERY ONE OF THE EIGHTEEN IS LANDSCAPE. Measured at
//              1180px on 21 November: widest Granary and Tideline at
//              3.93:1, narrowest Beacon at 1.50:1. Nothing in the set is
//              square, let alone taller than it is wide. This layout's
//              photograph is a trunk — a tall strip running the full
//              height of the writing beside it.
//   the plot   grid-template-areas is in no other stylesheet in the set.
//              All nineteen use grid; the other eighteen place their
//              children by source order or by column number. Here the
//              parts of a section are placed BY NAME.
//
//     THE SECOND IS WHAT MAKES THE FIRST POSSIBLE. A full-height
//     picture cannot be done by putting it first and hoping. It has to
//     be a cell that spans the rows the writing occupies.
//
// ⚠ AND IT IS THE ONE LAYOUT WHERE THE MARKUP ORDER AND THE SCREEN ORDER
// ARE NOT THE SAME. The HTML reads heading, picture, prose. The screen
// shows the trunk down the left of all three. That is the point of
// naming areas rather than counting columns, and it is safe HERE and
// only here because the thing being moved is a photograph: nothing in
// the bole is focusable, so no keyboard user is ever sent backwards.
//
// AND THE CLASS VOCABULARY IS A WOOD'S: grove, ride, stand, bole, brake,
// briar, bract, loam, spinney, hedge, haw.
//
// WHAT IS ITS OWN AND WHAT IS SHARED
//
// Every class here begins `.thicket-` and every custom property `--tk-`.
// The eighteen other prefixes appear nowhere. All nineteen are served as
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

/* THICKET'S OWN IDS.
 *
 * Taken already: main/services/visit, content/trades/whereabouts,
 * page/work/findus, read/index/yard, here/offer/reach, text/list/place,
 * story/grove/nearby, heat/works/located, glow/craft/corner,
 * leaf/register/bearing, course/trades-wall/site-plan,
 * front/lineup/postmark, brink/flight/landing, rose/cardinals/waypoint,
 * warp/mesh/plot, shore/haul/berth, floor/bins/gateway,
 * firebox/kindling/mantel.
 *
 * ⚠ grove IS ALREADY AN ID — Orchard's, story/grove/nearby — and it is a
 * CLASS in this file. Two namespaces, no clash in the browser, but a
 * reader of two structures' markup would have to work that out and a
 * different word costs nothing. The same goes for the other class words
 * here: none of copse, stems or clearing is used as a class.
 *
 * ⚠ AND plot IS LATTICE'S THIRD ID, which is why this file's named-grid
 * class is .thicket-plot and its third id is clearing. A class and an id
 * spelled the same in two different structures is the kind of thing that
 * reads as a copied file.
 *
 * CHECKED AGAINST THE RENDERED HTML OF ALL EIGHTEEN, not against what
 * they export — Ledger exports nothing and writes its ids inline, which
 * is how Quarry's WHERE_ID came to be Ledger's for three weeks. */
const MAIN_ID = 'copse';
const TRADES_ID = 'stems';
const WHERE_ID = 'clearing';

/**
 * The grove: name, number, and the six services under it.
 */
function grove({ business = {}, logo = '', current = '', services = [], depth = 0 } = {}) {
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
<a class="thicket-skip" href="#${MAIN_ID}">Skip to content</a>
<header class="thicket-grove">
  <div class="thicket-loam thicket-grove__line">
    <a class="thicket-bract--brand" href="${linkTo('index', depth)}">${mark}</a>
    <a class="thicket-haw" href="tel:${esc(business.tel || '')}">
      <span>Call</span>${esc(business.phone || '')}</a>
  </div>
  <nav class="thicket-ride" aria-label="Main"><div class="thicket-loam">
    <ul>
      <li><a href="${linkTo('index', depth)}"${here('index')}>Home</a></li>
      ${work}
      <li><a href="${linkTo('contact', depth)}"${here('contact')}>Contact</a></li>
    </ul>
  </div></nav>
</header>`;
}

/**
 * The bole: the photograph, as a trunk.
 *
 * ⚠ RETURNED AS A PLAIN <figure> FOR stand() TO PLACE IN ITS GRID, not as
 * a section of its own. The height comes from the rows beside it, which
 * is why there is no height here and none in the base rules either: an
 * explicit height turns align-self:stretch off, and a stretched item is
 * the whole mechanism.
 *
 * THE width AND height ATTRIBUTES ARE THE FILE'S, 1600x900, AND STAY
 * THAT WAY. They are there to reserve the right aspect while the image
 * loads; the stylesheet then crops it. Writing 900x1600 here to "match"
 * the look would describe a file that does not exist and reserve a space
 * nothing ever fills.
 *
 * NOTHING AT ALL WITHOUT ONE, so a page outside the hero rotation gets a
 * section with no reserved column rather than an empty strip.
 */
function bole({ order = [], slug = '', alt = {}, depth = 0 } = {}) {
  const n = heroFor(order, slug);

  if (!n) return '';

  return `<figure class="thicket-bole">
  <img src="${assetTo(`assets/hero-${n}.webp`, depth)}"
       width="1600" height="900" alt="${esc(alt[n] || '')}"
       loading="eager" fetchpriority="high" decoding="async">
</figure>`;
}

/**
 * A stand: one section.
 *
 * ⚠ THE PLOT CLASS IS ADDED ONLY WHEN THERE IS A TRUNK TO PUT IN IT. The
 * area template reserves a 17rem column for the bole, so a section with
 * no photograph carrying that class would be writing with a
 * seventeen-rem strip of nothing down its left.
 *
 *     A GRID AREA WITH NOTHING IN IT IS STILL A COLUMN.
 *
 * AND THE HEADING IS IN A <header>, which is what lets the trunk span
 * the heading and the prose as two rows rather than three. It is also
 * what makes this structure's opening unlike the other eighteen.
 */
function stand({
  tag = '', heading = '', id = '', body = '', trunk = '', lead = false, deep = false,
} = {}) {
  const where = id ? ` id="${esc(id)}"` : '';
  const named = String(tag == null ? '' : tag).trim();
  const said = String(heading == null ? '' : heading).trim();

  const title = said
    ? (lead ? `<h1>${esc(said)}</h1>` : `<h2>${esc(said)}</h2>`)
    : '';

  const inner = `thicket-loam${trunk ? ' thicket-plot' : ''}`;

  return `
<section class="thicket-stand${deep ? ' thicket-stand--deep' : ''}"${where}>
  <div class="${inner}">
    <header class="thicket-crown">
      ${named ? `<span class="thicket-bract">${esc(named)}</span>` : ''}
      ${title}
    </header>
    ${trunk}
    <div class="thicket-read">
      ${body}
    </div>
  </div>
</section>`;
}

/**
 * The services.
 *
 * TWO TO A ROW AND NOT THREE. Beside a trunk there is not the width for
 * three, and six small boxes in a grid read as a keypad in any case.
 */
function brake(rows = []) {
  const items = rows.map(({ service, linked, href }) => {
    const name = esc(service.name);
    const said = esc(service.blurb || '');

    return `
      <li class="thicket-briar">
        <h3>${linked ? `<a href="${href}">${name}</a>` : name}</h3>
        <p>${said}</p>
      </li>`;
  }).join('');

  return `<ul class="thicket-brake">${items}</ul>`;
}

/**
 * The hours.
 *
 * A CLOSED DAY IS MARKED, NOT OMITTED.
 *
 * NO NOTE AT ALL WHEN THE ANSWER IS ALWAYS — 19 November, Edwin. A site
 * that says it is open 24 hours and then offers to take a message outside
 * opening hours is arguing with itself on the same screen.
 */
function hours({ hours: rows = [] } = {}) {
  const list = (rows || []).filter(Boolean);

  if (!list.length) return '';

  const body = list.map((row) => {
    const shut = !row.open;

    return `<tr><th scope="row">${esc(String(row.day || ''))}</th>`
      + `<td>${shut ? 'Closed' : esc(String(row.open))}</td></tr>`;
  }).join('');

  const note = alwaysOpen(list)
    ? ''
    : '<p class="thicket-hours__note">Outside these hours, leave a message '
      + 'and we will come back to you.</p>';

  return `<table class="thicket-hours"><tbody>${body}</tbody></table>${note}`;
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
    return `<ul class="thicket-onward"><li>Or head back to ${home}.</li></ul>`;
  }

  const label = 'contact' === next
    ? 'get in touch'
    : titleOf(next, { business, services }).toLowerCase();

  return `
<ul class="thicket-onward">
  <li><a href="${linkTo(next, depth)}">Next: ${esc(label)}</a></li>
  <li><a href="${linkTo('index', depth)}">Back to the home page</a></li>
</ul>`;
}

/**
 * The spinney: the divider sentence.
 *
 * NOTHING AT ALL FOR AN EMPTY LINE, which is how a page with no break
 * copy renders without a green band across it.
 */
function spinney({ line = '' } = {}) {
  const text = String(line == null ? '' : line).trim();

  if (!text) return '';

  return `
<div class="thicket-spinney">
  <div class="thicket-loam"><p>${esc(text)}</p></div>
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
function map({ business = {} } = {}) {
  const where = addressQuery(business);

  if (!where) return '';

  const src = `https://www.google.com/maps?q=${encodeURIComponent(where)}&z=15&output=embed`;

  return `<iframe class="thicket-map" title="Map showing ${esc(business.name || '')}"
    loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="${esc(src)}"></iframe>`;
}

/** The postal address, as an <address> — Lantern's lesson, kept. */
function post({ business = {} } = {}) {
  const line = addressLine(business);

  if (!line) return '';

  return `<address class="thicket-post">${esc(line)}</address>`;
}

/**
 * The hedge: the footer.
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
function hedge({ business = {}, services = [], areas = [], now = new Date(), depth = 0 } = {}) {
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
<footer class="thicket-hedge">
  <div class="thicket-loam">
    <div class="thicket-hedge__set">
      <div>
        <h3>${esc(business.name || '')}</h3>
        ${post({ business })}
        <p><a href="tel:${esc(business.tel || '')}">${esc(business.phone || '')}</a></p>
        ${social ? `<p class="thicket-marks">${social}</p>` : ''}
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
    <p class="thicket-hedge__fine">
      &copy; ${now.getFullYear()} ${esc(business.name || '')}${where.length
        ? ` &middot; ${esc(where.join(', '))}` : ''}
    </p>
  </div>
</footer>`;
}

/**
 * The page, head and all.
 *
 * NO color-scheme LINE. Anvil carries one because its page is dark and a
 * dark page without it gets a white scrollbar down its right edge. This
 * page is a near-white and the line would tell the browser something
 * untrue.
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
  grove,
  bole,
  stand,
  brake,
  hours,
  onward,
  spinney,
  map,
  post,
  hedge,
  /* `document` IS IN THIS LIST, and Quarry's was not for an hour. The
   * function was written, syntax-checked and unreachable: node --check
   * reads a file, it does not ask whether anything can get at what is in
   * it. pages.js imports it as `wrap`. */
  document,
};
