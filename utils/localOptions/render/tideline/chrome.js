// utils/localOptions/render/tideline/chrome.js
//
// Tideline's furniture: strand, swell, shallows, mark, catch, hours,
// slack, onward, map, post, foot, document.
//
// THE SIXTEENTH STRUCTURE, AND THE FIRST WHOSE CONTENT HANGS FROM THE
// BOTTOM.
//
// Every section has room above it and a heavy rule across its foot, and
// the content sits ON that rule rather than starting at the top of the
// block.
//
// ⚠ THE PROPERTY THAT MAKES IT A SIXTEENTH LAYOUT IS WHICH EDGE THE TEXT
// IS ATTACHED TO. Fifteen structures are top-aligned, every one of them:
// a band fills downward, a card fills downward, a cell fills downward, a
// step fills downward. Short sections leave their space at the BOTTOM.
//
//     HERE THEY LEAVE IT AT THE TOP. A section with two lines in it
//     rests on its rule with a hand's width of nothing above it, which
//     is what a tide mark looks like and what nothing else here does.
//
// NO NEW TAG, AND THAT IS SAID OUT LOUD. After fifteen structures the
// unused elements are mark, data, q and blockquote; q and blockquote need
// a quotation this product will not invent, and mark and data have no job
// on a trade page. Pennant claimed three and one was an alibi — its <wbr>
// was argued from the slug, a field the template never prints. What
// varies here is the arrangement, which is the honest reading of the
// instruction once the honest tags have run out.
//
// AND THE CLASS VOCABULARY IS A SHORE'S: shore, mark, reach, catch,
// drift, swell, slack, strand, wrack, hail.
//
// WHAT IS ITS OWN AND WHAT IS SHARED
//
// Every class here begins `.tideline-` and every custom property `--td-`.
// The fifteen other prefixes appear nowhere. All sixteen are served as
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

/* TIDELINE'S OWN IDS.
 *
 * Taken already: main/services/visit, content/trades/whereabouts,
 * page/work/findus, read/index/yard, here/offer/reach, text/list/place,
 * story/grove/nearby, heat/works/located, glow/craft/corner,
 * leaf/register/bearing, course/trades-wall/site-plan,
 * front/lineup/postmark, brink/flight/landing, rose/cardinals/waypoint,
 * warp/mesh/plot.
 *
 * ⚠ "reach" IS HARBOR'S ID AND IT IS A SHORE WORD, which is the kind of
 * collision a coastal vocabulary walks into. It is used here as a CUSTOM
 * PROPERTY — --td-reach — which is namespaced and therefore free, and not
 * as an id, which is not.
 *
 * CHECKED AGAINST THE RENDERED HTML OF ALL FIFTEEN, not against what they
 * export — Ledger exports nothing and writes its ids inline, which is how
 * Quarry's WHERE_ID came to be Ledger's for three weeks. */
const MAIN_ID = 'shore';
const TRADES_ID = 'haul';
const WHERE_ID = 'berth';

/** The strand: name, number, and the six services under it. */
function strand({ business = {}, logo = '', current = '', services = [], depth = 0 } = {}) {
  /* RE-BASED FOR DEPTH, like every other asset. A relative path that is not
   * re-based is correct at the root and wrong everywhere else. */
  const src = logo && !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(logo) && !logo.startsWith('/')
    ? assetTo(logo, depth)
    : logo;

  const wrack = logo
    ? `<img src="${esc(src)}" alt="${esc(business.name || '')}">`
    : esc(business.name || initials(business.name));

  const here = slug => (current === slug ? ' aria-current="page"' : '');

  const work = services
    .map(s => `<li><a href="${linkTo(s.slug, depth)}"${here(s.slug)}>${esc(s.name)}</a></li>`)
    .join('');

  return `
<a class="tideline-skip" href="#${MAIN_ID}">Skip to content</a>
<header class="tideline-strand">
  <div class="tideline-hold tideline-strand__line">
    <a class="tideline-wrack" href="${linkTo('index', depth)}">${wrack}</a>
    <a class="tideline-hail" href="tel:${esc(business.tel || '')}">
      <span>Call</span>${esc(business.phone || '')}</a>
  </div>
  <nav class="tideline-drift" aria-label="Main"><div class="tideline-hold">
    <ul>
      <li><a href="${linkTo('index', depth)}"${here('index')}>Home</a></li>
      ${work}
      <li><a href="${linkTo('contact', depth)}"${here('contact')}>Contact</a></li>
    </ul>
  </div></nav>
</header>`;
}

/**
 * The swell: the page heading, on a mark of its own.
 *
 * ⚠ IT SITS ON A RULE LIKE EVERY SECTION DOES, and the first draft had it
 * floating above one. The structure is that writing rests on a line; an
 * h1 exempted from that starts the page one section late and reads as a
 * masthead from some other layout.
 */
function swell({ h1 = '', sub = '' } = {}) {
  const said = String(sub == null ? '' : sub).trim();

  return `
<header class="tideline-swell">
  <div class="tideline-hold">
    <h1>${esc(h1)}</h1>
    ${said ? `<p>${esc(said)}</p>` : ''}
  </div>
</header>`;
}

/**
 * The shallows: the photograph.
 *
 * NOTHING AT ALL WITHOUT ONE. No H1 lives in here, so a page outside the
 * hero rotation goes from the heading straight to the first mark.
 */
function shallows({ order = [], slug = '', alt = {}, depth = 0 } = {}) {
  const n = heroFor(order, slug);

  if (!n) return '';

  return `
<figure class="tideline-shallows">
  <img src="${assetTo(`assets/hero-${n}.webp`, depth)}"
       width="1600" height="900" alt="${esc(alt[n] || '')}"
       loading="eager" fetchpriority="high" decoding="async">
</figure>`;
}

/**
 * One mark: a section resting on its line.
 *
 * ⚠ THE HOLD IS INSIDE THE SECTION AND THE FLEX IS ON THE SECTION, which
 * means the hold is the single flex item being pushed to the bottom. That
 * is the arrangement the stylesheet expects and it is not
 * interchangeable: flexing the hold instead would push the hold's
 * children to the bottom of a box that is already only as tall as they
 * are, which does nothing at all and renders exactly like Ledger.
 *
 *     A FLEX CONTAINER THAT IS THE SAME HEIGHT AS ITS CONTENT HAS
 *     NOTHING TO ALIGN. The min-height has to be on the thing doing
 *     the pushing.
 */
function mark({ tag = '', heading = '', id = '', body = '', ink = false, deep = false } = {}) {
  const where = id ? ` id="${esc(id)}"` : '';
  const named = String(tag == null ? '' : tag).trim();
  const said = String(heading == null ? '' : heading).trim();

  const classes = ['tideline-mark'];

  if (ink) classes.push('tideline-mark--ink');
  if (deep) classes.push('tideline-mark--deep');

  return `
<section class="${classes.join(' ')}"${where}>
  <div class="tideline-hold">
    ${named ? `<span class="tideline-tag">${esc(named)}</span>` : ''}
    ${said ? `<h2>${esc(said)}</h2>` : ''}
    ${body}
  </div>
</section>`;
}

/**
 * The services, each on a line of its own.
 *
 * THE PAGE'S MOVE AT ONE TENTH THE SIZE: a name and a line of text sitting
 * on a rule, with air above. Kiln repeats its bond in the services and is
 * right to — a structure whose one idea appears once is a decoration on a
 * stack of bands.
 */
function catchList(rows = []) {
  const items = rows.map(({ service, linked, href }) => {
    const name = esc(service.name);
    const said = esc(service.blurb || '');

    return `
      <li>
        <h3>${linked ? `<a href="${href}">${name}</a>` : name}</h3>
        <p>${said}</p>
      </li>`;
  }).join('');

  return `<ul class="tideline-catch">${items}</ul>`;
}

/**
 * The hours.
 *
 * A PLAIN TABLE. Kiln's has a caption, a thead and a colgroup; Pennant's
 * has a tfoot. This one is seven rows and a paragraph.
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
    : '<p class="tideline-hours__note">Outside these hours, leave a message '
      + 'and we will come back to you.</p>';

  return `<table class="tideline-hours"><tbody>${body}</tbody></table>${note}`;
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
    return `<ul class="tideline-onward"><li>Or head back to ${home}.</li></ul>`;
  }

  const label = 'contact' === next
    ? 'get in touch'
    : titleOf(next, { business, services }).toLowerCase();

  return `
<ul class="tideline-onward">
  <li><a href="${linkTo(next, depth)}">Next: ${esc(label)}</a></li>
  <li><a href="${linkTo('index', depth)}">Back to the home page</a></li>
</ul>`;
}

/**
 * The slack: the divider sentence.
 *
 * ⚠ THE ONE THING ON THE PAGE WITH NO RULE UNDER IT, and that is what
 * makes the marks either side of it read as marks. A divider given a tide
 * line of its own would be a seventh section; a divider with none is
 * slack water between two tides.
 *
 * NOTHING AT ALL FOR AN EMPTY LINE, which is how a page with no break copy
 * renders without a band of indigo across it.
 */
function slack({ line = '' } = {}) {
  const text = String(line == null ? '' : line).trim();

  if (!text) return '';

  return `
<div class="tideline-slack">
  <div class="tideline-hold"><p>${esc(text)}</p></div>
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

  return `<iframe class="tideline-map" title="Map showing ${esc(business.name || '')}"
    loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="${esc(src)}"></iframe>`;
}

/** The postal address, as an <address> — Lantern's lesson, kept. */
function post({ business = {} } = {}) {
  const line = addressLine(business);

  if (!line) return '';

  return `<address class="tideline-post">${esc(line)}</address>`;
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
<footer class="tideline-foot">
  <div class="tideline-hold">
    <div class="tideline-foot__set">
      <div>
        <h3>${esc(business.name || '')}</h3>
        ${post({ business })}
        <p><a href="tel:${esc(business.tel || '')}">${esc(business.phone || '')}</a></p>
        ${social ? `<p class="tideline-marks">${social}</p>` : ''}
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
    <p class="tideline-foot__fine">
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
  strand,
  swell,
  shallows,
  mark,
  catchList,
  hours,
  onward,
  slack,
  map,
  post,
  foot,
  /* `document` IS IN THIS LIST, and Quarry's was not for an hour. The
   * function was written, syntax-checked and unreachable: node --check
   * reads a file, it does not ask whether anything can get at what is in
   * it. pages.js imports it as `wrap`. */
  document,
};
