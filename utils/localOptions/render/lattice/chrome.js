// utils/localOptions/render/lattice/chrome.js
//
// Lattice's furniture: selvage, batten, warp, sheet, cell, mesh, hours,
// weft, onward, map, post, foot, document.
//
// THE FIFTEENTH STRUCTURE, AND THE FIRST WITH NO GAPS IN IT.
//
// The page is one woven sheet. Every section is a cell in a modular grid,
// cells butt against each other, and the only thing between them is a
// hairline they share.
//
// ⚠ THE PROPERTY THAT MAKES IT A FIFTEENTH LAYOUT IS THE ABSENCE OF
// SOMETHING. Fourteen structures separate their blocks with space, however
// they arrange them. This one puts a line.
//
//     THE RULES ARE THE GAPS, and the page is a drawn grid rather than a
//     column of objects on a background.
//
// KILN IS THE CLOSE ONE AND THE DIFFERENCE IS THE MORTAR. Its blocks are
// laid in rows with a gap between them, which is what a bond looks like.
// Here the cells touch and a single hairline belongs to both of them.
//
// NO NEW TAG, AND THAT IS SAID OUT LOUD RATHER THAN SOLVED BY INVENTION.
// After fourteen structures the unused elements are mark, data, q and
// blockquote. q and blockquote need a quotation this product will not
// invent; mark and data have no job on a trade page.
//
// ⚠ WHAT IT CLAIMS INSTEAD IS A MARKUP PROPERTY, AND IT IS THIS LAYOUT'S
// OWN PROBLEM THAT ASKS FOR IT:
//
//   every cell is a labelled region — <section aria-labelledby> pointing
//   at the heading inside it
//
// In every other structure a section is announced by its heading and
// separated from the next by space. Here the separation is a drawn line,
// which is nothing at all to somebody not looking at the screen: the cells
// run together into one undifferentiated region. Naming each one is what
// gives the grid back to a reader who cannot see it.
//
//     PENNANT CLAIMED THREE TAGS AND ONE WAS AN ALIBI — its <wbr> was
//     argued from the slug, a field the template never prints. A tag
//     hunt produces alibis. A problem produces solutions.
//
// AND THE CLASS VOCABULARY IS A WEAVER'S: sheet, weave, warp, weft, cell,
// mesh, selvage, shuttle, batten, thread, knot.
//
// WHAT IS ITS OWN AND WHAT IS SHARED
//
// Every class here begins `.lattice-` and every custom property `--lt-`.
// The fourteen other prefixes appear nowhere. All fifteen are served as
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

/* LATTICE'S OWN IDS.
 *
 * Taken already: main/services/visit, content/trades/whereabouts,
 * page/work/findus, read/index/yard, here/offer/reach, text/list/place,
 * story/grove/nearby, heat/works/located, glow/craft/corner,
 * leaf/register/bearing, course/trades-wall/site-plan,
 * front/lineup/postmark, brink/flight/landing, rose/cardinals/waypoint.
 *
 * CHECKED AGAINST THE RENDERED HTML OF ALL FOURTEEN, not against what they
 * export — Ledger exports nothing and writes its ids inline, which is how
 * Quarry's WHERE_ID came to be Ledger's for three weeks. */
const MAIN_ID = 'warp';
const TRADES_ID = 'mesh';
const WHERE_ID = 'plot';

/**
 * The id a cell's heading carries, so the cell can point at it.
 *
 * ⚠ THE ARGUMENT IS THE CELL'S OWN NAME, NOT A COUNTER. A counter would
 * renumber every cell below any section that becomes conditional, and the
 * ids would be stable only until somebody edited the page order.
 *
 * AND IT IS PREFIXED, because these land in the same id space as
 * MAIN_ID and WHERE_ID above and as anything the legal copy might carry.
 * `lt-hours` cannot collide with anything; `hours` eventually will.
 */
function headingId(name) {
  const slug = String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug ? `lt-${slug}` : '';
}

/**
 * The selvage: name, number, and the six services under it.
 */
function selvage({ business = {}, logo = '', current = '', services = [], depth = 0 } = {}) {
  /* RE-BASED FOR DEPTH, like every other asset. A relative path that is not
   * re-based is correct at the root and wrong everywhere else. */
  const src = logo && !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(logo) && !logo.startsWith('/')
    ? assetTo(logo, depth)
    : logo;

  const knot = logo
    ? `<img src="${esc(src)}" alt="${esc(business.name || '')}">`
    : esc(business.name || initials(business.name));

  const here = slug => (current === slug ? ' aria-current="page"' : '');

  const work = services
    .map(s => `<li><a href="${linkTo(s.slug, depth)}"${here(s.slug)}>${esc(s.name)}</a></li>`)
    .join('');

  return `
<a class="lattice-skip" href="#${MAIN_ID}">Skip to content</a>
<header class="lattice-selvage">
  <div class="lattice-hold lattice-selvage__line">
    <a class="lattice-knot" href="${linkTo('index', depth)}">${knot}</a>
    <a class="lattice-shuttle" href="tel:${esc(business.tel || '')}">
      <span>Call</span>${esc(business.phone || '')}</a>
  </div>
  <nav class="lattice-thread" aria-label="Main"><div class="lattice-hold">
    <ul>
      <li><a href="${linkTo('index', depth)}"${here('index')}>Home</a></li>
      ${work}
      <li><a href="${linkTo('contact', depth)}"${here('contact')}>Contact</a></li>
    </ul>
  </div></nav>
</header>`;
}

/**
 * The batten: the page heading, above the sheet.
 *
 * OUTSIDE THE WEAVE. The h1 is what the whole sheet is about; a cell of
 * its own would make it one square among the squares it introduces.
 */
function batten({ h1 = '', sub = '' } = {}) {
  const said = String(sub == null ? '' : sub).trim();

  return `
<header class="lattice-batten">
  <div class="lattice-hold">
    <h1>${esc(h1)}</h1>
    ${said ? `<p>${esc(said)}</p>` : ''}
  </div>
</header>`;
}

/**
 * The warp: the photograph, full width above the sheet.
 *
 * NOTHING AT ALL WITHOUT ONE. No H1 lives in here, so a page outside the
 * hero rotation goes from the heading straight to the sheet.
 */
function warp({ order = [], slug = '', alt = {}, depth = 0 } = {}) {
  const n = heroFor(order, slug);

  if (!n) return '';

  return `
<figure class="lattice-warp">
  <img src="${assetTo(`assets/hero-${n}.webp`, depth)}"
       width="1600" height="900" alt="${esc(alt[n] || '')}"
       loading="eager" fetchpriority="high" decoding="async">
</figure>`;
}

/**
 * The sheet: the woven grid every cell sits in.
 *
 * ⚠ EVERY CELL ON A PAGE GOES IN ONE SHEET, AND THE BORDERS ARE WHY. The
 * sheet draws the right-hand and bottom lines of the whole weave; each
 * cell draws its own top and left. Two sheets on one page would each draw
 * an outer edge in the middle of the lattice, giving a doubled line across
 * the page at the seam and a cell that does not line up with the column
 * above it.
 *
 *     THE SHEET IS NOT A WRAPPER. IT IS HALF OF EVERY LINE IN THE PAGE.
 */
function sheet(cells = '') {
  return `
<div class="lattice-hold">
  <div class="lattice-sheet">${cells}
  </div>
</div>`;
}

/**
 * One cell.
 *
 * ⚠ THE CELL IS A LABELLED REGION, AND IN THIS STRUCTURE THAT IS NOT
 * POLISH. Everywhere else a section is announced by its heading and
 * separated from the next by space. Here the separation is a drawn line —
 * nothing at all to somebody not looking at the screen — so without a
 * name the cells run together into one undifferentiated region.
 *
 * A HEADING GETS AN ID AND THE SECTION POINTS AT IT. Not aria-label with
 * the text copied: two copies of the same words drift, and the one a
 * screen reader uses is the one nobody proofreads.
 *
 *     POINT AT THE WORDS THAT ARE ALREADY ON THE PAGE.
 *
 * AND A CELL WITH NO HEADING GETS NEITHER. An aria-labelledby pointing at
 * an id that is not there is worse than no label: the region is announced
 * as unnamed, which is what it would have been anyway, with an attribute
 * claiming otherwise.
 */
function cell({ tag = '', heading = '', id = '', body = '', wide = false, deep = false, plate = false } = {}) {
  const said = String(heading == null ? '' : heading).trim();
  const named = String(tag == null ? '' : tag).trim();
  const hid = said ? headingId(said) : '';

  const classes = ['lattice-cell'];

  if (wide) classes.push('lattice-cell--wide');
  if (deep) classes.push('lattice-cell--deep');
  /* A PLATE IS A CELL WITH NO PADDING, so a photograph fills its square
   * of the weave to the hairlines. A padded one would sit in a white
   * mount, which is a frame and not a cell. */
  if (plate) classes.push('lattice-cell--plate');

  const where = id ? ` id="${esc(id)}"` : '';
  const labels = hid ? ` aria-labelledby="${esc(hid)}"` : '';

  return `
    <section class="${classes.join(' ')}"${where}${labels}>
      ${named ? `<span class="lattice-tag">${esc(named)}</span>` : ''}
      ${said ? `<h2 id="${esc(hid)}">${esc(said)}</h2>` : ''}
      ${body}
    </section>`;
}

/**
 * The services, as a lattice of their own.
 *
 * THE SAME MOVE ONE LEVEL DOWN, drawn the same way: each item its top and
 * left, the list its right and bottom. Kiln repeats its bond in the
 * services and is right to — a structure whose one idea appears once is a
 * decoration on a stack of bands.
 */
function mesh(rows = []) {
  const items = rows.map(({ service, linked, href }) => {
    const name = esc(service.name);
    const said = esc(service.blurb || '');

    return `
      <li>
        <h3>${linked ? `<a href="${href}">${name}</a>` : name}</h3>
        <p>${said}</p>
      </li>`;
  }).join('');

  return `<ul class="lattice-mesh">${items}</ul>`;
}

/**
 * The hours.
 *
 * A PLAIN TABLE. Kiln's has a caption, a thead and a colgroup; Pennant's
 * has a tfoot; Compass's note sits outside it. This one is seven rows and
 * a paragraph, because the cell it sits in is half the page wide and
 * anything more is furniture inside furniture.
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
    : '<p class="lattice-hours__note">Outside these hours, leave a message '
      + 'and we will come back to you.</p>';

  return `<table class="lattice-hours"><tbody>${body}</tbody></table>${note}`;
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
    return `<ul class="lattice-onward"><li>Or head back to ${home}.</li></ul>`;
  }

  const label = 'contact' === next
    ? 'get in touch'
    : titleOf(next, { business, services }).toLowerCase();

  return `
<ul class="lattice-onward">
  <li><a href="${linkTo(next, depth)}">Next: ${esc(label)}</a></li>
  <li><a href="${linkTo('index', depth)}">Back to the home page</a></li>
</ul>`;
}

/**
 * The weft: the divider sentence, as a full-width cell.
 *
 * ⚠ IT IS PART OF THE WEAVE, NOT A BAND ACROSS IT. Every other structure's
 * divider is full-bleed, and on this one that would make it the single
 * thing on the page with no line round it — a band laid over a drawn grid
 * rather than a thread in it.
 *
 * AND IT DRAWS ITS OWN TOP AND LEFT like every other cell, which is why it
 * carries those two borders rather than inheriting .lattice-cell: it is
 * not a section, it has no heading and it gets no label.
 *
 * NOTHING AT ALL FOR AN EMPTY LINE, which is how a page with no break copy
 * renders without a blue stripe in the middle of the weave.
 */
function weft({ line = '' } = {}) {
  const text = String(line == null ? '' : line).trim();

  if (!text) return '';

  return `
    <div class="lattice-weft"><p>${esc(text)}</p></div>`;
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

  return `<iframe class="lattice-map" title="Map showing ${esc(business.name || '')}"
    loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="${esc(src)}"></iframe>`;
}

/** The postal address, as an <address> — Lantern's lesson, kept. */
function post({ business = {} } = {}) {
  const line = addressLine(business);

  if (!line) return '';

  return `<address class="lattice-post">${esc(line)}</address>`;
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
<footer class="lattice-foot">
  <div class="lattice-hold">
    <div class="lattice-foot__set">
      <div>
        <h3>${esc(business.name || '')}</h3>
        ${post({ business })}
        <p><a href="tel:${esc(business.tel || '')}">${esc(business.phone || '')}</a></p>
        ${social ? `<p class="lattice-marks">${social}</p>` : ''}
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
    <p class="lattice-foot__fine">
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
  headingId,
  selvage,
  batten,
  warp,
  sheet,
  cell,
  mesh,
  hours,
  onward,
  weft,
  map,
  post,
  foot,
  /* `document` IS IN THIS LIST, and Quarry's was not for an hour. The
   * function was written, syntax-checked and unreachable: node --check
   * reads a file, it does not ask whether anything can get at what is in
   * it. pages.js imports it as `wrap`. */
  document,
};
