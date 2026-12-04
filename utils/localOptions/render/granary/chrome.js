// utils/localOptions/render/granary/chrome.js
//
// Granary's furniture: gate, loft, floorShot, bay, bins, hours, sack,
// onward, map, post, foot, document.
//
// THE SEVENTEENTH STRUCTURE, AND THE ONLY SYMMETRICAL ONE.
//
// Everything is centred on one axis, and the width of the column CHANGES
// from section to section: wide for the services, narrower for the
// reading, narrower again for the hours, narrowest for the dividers. The
// page has a silhouette — it swells and pinches down the middle.
//
// ⚠ TWO PROPERTIES, AND NEITHER IS ENOUGH ON ITS OWN.
//
//   symmetry    Sixteen structures are left-aligned, every one of them.
//   silhouette  Every other structure has ONE measure, set once and used
//               everywhere. Here the measure belongs to the section.
//
// MERIDIAN IS THE CLOSE ONE AND SYMMETRY ALONE WOULD NOT HAVE SEPARATED
// THEM. Meridian is a narrow centred COLUMN with the sides left empty —
// but its text is left-aligned and its measure never changes. A centred
// Meridian with one width would be Meridian with the text moved, which is
// a style and not a structure.
//
//     THE WIDTH HAS TO VARY OR THE SHAPE IS JUST AN ALIGNMENT.
//
// ⚠ AND THREE THINGS ARE DELIBERATELY NOT CENTRED. Each is named in the
// stylesheet with its reason, and they are not exceptions to the idea —
// they are what stops the idea becoming a costume:
//
//   the header  a logo centred over a phone number centred under it is a
//               wedding invitation, and both things a visitor reaches for
//               end up in the middle instead of at the corners
//   the hours   a day on the left and a time on the right is a pair the
//               eye reads across; centring both puts a ragged gap of a
//               different width on every row
//   the form    a label centred over a full-width field floats in the
//               middle of nothing and belongs to neither field
//
// NO NEW TAG. After sixteen structures the unused elements are mark,
// data, q and blockquote; q and blockquote need a quotation this product
// will not invent, and mark and data have no job on a trade page.
//
// AND THE CLASS VOCABULARY IS A GRANARY'S: floor, bay, bin, sack, loft,
// chute, beam, gate, sill, yardstick.
//
// WHAT IS ITS OWN AND WHAT IS SHARED
//
// Every class here begins `.granary-` and every custom property `--gr-`.
// The sixteen other prefixes appear nowhere. All seventeen are served as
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

/* GRANARY'S OWN IDS.
 *
 * Taken already: main/services/visit, content/trades/whereabouts,
 * page/work/findus, read/index/yard, here/offer/reach, text/list/place,
 * story/grove/nearby, heat/works/located, glow/craft/corner,
 * leaf/register/bearing, course/trades-wall/site-plan,
 * front/lineup/postmark, brink/flight/landing, rose/cardinals/waypoint,
 * warp/mesh/plot, shore/haul/berth.
 *
 * ⚠ "gate" IS THIS STRUCTURE'S HEADER CLASS, so the address id is
 * "gateway" rather than "gate". A class and an id in the same vocabulary
 * are two different namespaces and the collision is harmless — but a
 * reader of the markup would have to work that out, and the second word
 * costs nothing.
 *
 * CHECKED AGAINST THE RENDERED HTML OF ALL SIXTEEN, not against what they
 * export — Ledger exports nothing and writes its ids inline, which is how
 * Quarry's WHERE_ID came to be Ledger's for three weeks. */
const MAIN_ID = 'floor';
const TRADES_ID = 'bins';
const WHERE_ID = 'gateway';

/**
 * A bay: the centred measure, at one of four widths.
 *
 * ⚠ THE WIDTH IS AN ARGUMENT AND NOT A NUMBER IN THE MARKUP. Four names,
 * four rules in the stylesheet, and the markup says which KIND of thing
 * it is holding rather than how many rem it would like to be.
 *
 *     A TEMPLATE THAT PASSES 34rem IS A TEMPLATE THAT HAS TO BE EDITED
 *     THE DAY THE MEASURE CHANGES, WHICH IS THE DAY SOMEBODY MISSES ONE.
 */
function bay(kind, inner) {
  const classes = ['granary-bay'];

  if ('wide' === kind) classes.push('granary-bay--wide');
  if ('list' === kind) classes.push('granary-bay--list');
  if ('pinch' === kind) classes.push('granary-bay--pinch');

  return `<div class="${classes.join(' ')}">${inner}</div>`;
}

/**
 * The gate: name, number, and the six services under it.
 *
 * ⚠ THE ONE PLACE THE AXIS IS WRONG ON PURPOSE. See the stylesheet: the
 * two things a visitor reaches for belong at the two corners their thumbs
 * are nearest, not stacked in the middle of the screen.
 */
function gate({ business = {}, logo = '', current = '', services = [], depth = 0 } = {}) {
  /* RE-BASED FOR DEPTH, like every other asset. A relative path that is not
   * re-based is correct at the root and wrong everywhere else. */
  const src = logo && !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(logo) && !logo.startsWith('/')
    ? assetTo(logo, depth)
    : logo;

  const sill = logo
    ? `<img src="${esc(src)}" alt="${esc(business.name || '')}">`
    : esc(business.name || initials(business.name));

  const here = slug => (current === slug ? ' aria-current="page"' : '');

  const work = services
    .map(s => `<li><a href="${linkTo(s.slug, depth)}"${here(s.slug)}>${esc(s.name)}</a></li>`)
    .join('');

  return `
<a class="granary-skip" href="#${MAIN_ID}">Skip to content</a>
<header class="granary-gate">
  <div class="granary-bay granary-bay--wide granary-gate__line">
    <a class="granary-sill" href="${linkTo('index', depth)}">${sill}</a>
    <a class="granary-chute" href="tel:${esc(business.tel || '')}">
      <span>Call</span>${esc(business.phone || '')}</a>
  </div>
  <nav class="granary-beam" aria-label="Main">
    <div class="granary-bay granary-bay--wide">
      <ul>
        <li><a href="${linkTo('index', depth)}"${here('index')}>Home</a></li>
        ${work}
        <li><a href="${linkTo('contact', depth)}"${here('contact')}>Contact</a></li>
      </ul>
    </div>
  </nav>
</header>`;
}

/** The loft: the page heading, centred at the reading measure. */
function loft({ h1 = '', sub = '' } = {}) {
  const said = String(sub == null ? '' : sub).trim();

  return `
<header class="granary-loft">
  ${bay('list', `<h1>${esc(h1)}</h1>
    ${said ? `<p>${esc(said)}</p>` : ''}`)}
</header>`;
}

/**
 * The floor: the photograph, full width under the heading.
 *
 * ⚠ FULL BLEED, AND IT IS THE ONLY THING ON THE PAGE THAT IS. A
 * photograph centred at 56rem with stone either side would make the
 * silhouette symmetrical about a picture, which reads as a frame; running
 * it edge to edge is what makes the widths above and below it register as
 * widths at all.
 *
 * NOTHING AT ALL WITHOUT ONE. No H1 lives in here, so a page outside the
 * hero rotation goes from the heading straight to the first bay.
 */
function floorShot({ order = [], slug = '', alt = {}, depth = 0 } = {}) {
  const n = heroFor(order, slug);

  if (!n) return '';

  return `
<figure class="granary-floor">
  <img src="${assetTo(`assets/hero-${n}.webp`, depth)}"
       width="1600" height="900" alt="${esc(alt[n] || '')}"
       loading="eager" fetchpriority="high" decoding="async">
</figure>`;
}

/**
 * One section, at the width its contents ask for.
 *
 * THE YARDSTICK IS A SHORT CENTRED RULE UNDER THE HEADING, and it is an
 * element rather than a border because a border is as wide as the thing
 * it is on. A centred line narrower than its heading cannot be drawn any
 * other way.
 */
function section({ kind = 'read', tag = '', heading = '', id = '', body = '', deep = false } = {}) {
  const where = id ? ` id="${esc(id)}"` : '';
  const named = String(tag == null ? '' : tag).trim();
  const said = String(heading == null ? '' : heading).trim();
  const cls = deep ? 'granary-section granary-section--deep' : 'granary-section';

  const head = `${named ? `<span class="granary-tag">${esc(named)}</span>` : ''}
    ${said ? `<h2>${esc(said)}</h2><div class="granary-yardstick"></div>` : ''}`;

  return `
<section class="${cls}"${where}>
  ${bay(kind, `${head}
    ${body}`)}
</section>`;
}

/**
 * The services, as bins.
 *
 * THREE TO A ROW AT THE WIDEST MEASURE, which is the swell in the
 * silhouette. Kiln repeats its bond in the services and is right to — a
 * structure whose one idea appears once is a decoration on a stack of
 * bands — and here the repetition is the width rather than the shape.
 */
function bins(rows = []) {
  const items = rows.map(({ service, linked, href }) => {
    const name = esc(service.name);
    const said = esc(service.blurb || '');

    return `
      <li class="granary-bin">
        <h3>${linked ? `<a href="${href}">${name}</a>` : name}</h3>
        <p>${said}</p>
      </li>`;
  }).join('');

  return `<ul class="granary-bins">${items}</ul>`;
}

/**
 * The hours.
 *
 * ⚠ LEFT-ALIGNED INSIDE A CENTRED TABLE, which is the second of the three
 * places the axis is wrong on purpose. A day on the left and a time on
 * the right is a pair the eye reads across.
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
    : '<p class="granary-hours__note">Outside these hours, leave a message '
      + 'and we will come back to you.</p>';

  return `<table class="granary-hours"><tbody>${body}</tbody></table>${note}`;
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
    return `<ul class="granary-onward"><li>Or head back to ${home}.</li></ul>`;
  }

  const label = 'contact' === next
    ? 'get in touch'
    : titleOf(next, { business, services }).toLowerCase();

  return `
<ul class="granary-onward">
  <li><a href="${linkTo(next, depth)}">Next: ${esc(label)}</a></li>
  <li><a href="${linkTo('index', depth)}">Back to the home page</a></li>
</ul>`;
}

/**
 * The sack: the divider sentence, at the narrowest measure.
 *
 * ⚠ THE PINCH IN THE SILHOUETTE. Every other structure's divider is a
 * full-bleed band; here that would be the widest thing on a page whose
 * widest thing is 56rem, and the shape would be a stack again. This one
 * is 26rem with a rule above and below it, so the page visibly narrows
 * and opens out again.
 *
 * NOTHING AT ALL FOR AN EMPTY LINE, which is how a page with no break
 * copy renders without a stray pair of rules in the middle of it.
 */
function sack({ line = '' } = {}) {
  const text = String(line == null ? '' : line).trim();

  if (!text) return '';

  return `
<div class="granary-sack"><p>${esc(text)}</p></div>`;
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

  return `<iframe class="granary-map" title="Map showing ${esc(business.name || '')}"
    loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="${esc(src)}"></iframe>`;
}

/** The postal address, as an <address> — Lantern's lesson, kept. */
function post({ business = {} } = {}) {
  const line = addressLine(business);

  if (!line) return '';

  return `<address class="granary-post">${esc(line)}</address>`;
}

/**
 * The foot.
 *
 * ALL SIX SERVICES AND ALL THREE LEGAL PAGES. The ring shapes what the BODY
 * passes on; this is what makes sure nothing is unreachable.
 *
 * THREE EQUAL COLUMNS RATHER THAN THE 2fr 1fr 1fr every other structure
 * uses, because an off-centre footer under a symmetrical page is the one
 * place the axis would be visibly abandoned.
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
<footer class="granary-foot">
  ${bay('wide', `<div class="granary-foot__set">
      <div>
        <h3>${esc(business.name || '')}</h3>
        ${post({ business })}
        <p><a href="tel:${esc(business.tel || '')}">${esc(business.phone || '')}</a></p>
        ${social ? `<p class="granary-marks">${social}</p>` : ''}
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
    <p class="granary-foot__fine">
      &copy; ${now.getFullYear()} ${esc(business.name || '')}${where.length
  ? ` &middot; ${esc(where.join(', '))}` : ''}
    </p>`)}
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
  bay,
  gate,
  loft,
  floorShot,
  section,
  bins,
  hours,
  onward,
  sack,
  map,
  post,
  foot,
  /* `document` IS IN THIS LIST, and Quarry's was not for an hour. The
   * function was written, syntax-checked and unreachable: node --check
   * reads a file, it does not ask whether anything can get at what is in
   * it. pages.js imports it as `wrap`. */
  document,
};
