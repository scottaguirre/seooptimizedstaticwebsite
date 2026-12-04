// utils/localOptions/render/kiln/chrome.js
//
// Kiln's furniture: rim, lintel, face, slab, wall, tally, scorch, hearth.
//
// THE ELEVENTH STRUCTURE, AND THE FIRST LAID IN A BOND.
//
// The services are equal blocks in rows, and every second row is half a
// block out of step with the one above — a stretcher bond, the way a wall
// is laid. Beacon's tiles, Orchard's numbered grid and Forge's numbered run
// are all grids, and a grid's defining property is that its columns line
// up. A BOND IS A GRID THAT DELIBERATELY DOES NOT.
//
//     THE OFFSET IS THE STRUCTURE. At zero this is Beacon with square
//     corners; at half a block it is a wall.
//
// THE HOURS ARE A REAL TABLE, AND THIS IS THE ONLY STRUCTURE THAT SETS
// THEM AS ONE. Ledger, Atlas, Forge and Meridian all use a table element
// for seven days and seven times, and not one of them has a caption, a
// thead or a colgroup. Here they do — which is what the elements are for,
// and which makes this the one page in the set whose one piece of tabular
// data is marked up properly rather than as rows in a box.
//
//   caption    says what the table is, for somebody who cannot see it
//   thead      the column headings are headings, not a first row
//   colgroup   two columns, declared, which is what lets a stylesheet
//              size them without touching every cell
//
//     A TAG CHOSEN ONLY TO BE DIFFERENT IS WORSE MARKUP WEARING A
//     DISGUISE. These three are the ones this table should have had
//     anyway, which is the only honest way to take Edwin's instruction
//     of 20 November.
//
// AND THE CLASS VOCABULARY IS A BRICKLAYER'S. The ten before it say bar,
// mark, nav, plate, row, grid, hours, break, map, form, foot; Lantern says
// crown, glass, pane, bars, base; Meridian says brow, stamp, leaf, cut,
// index, almanac, colophon. This says rim, seal, routes, court, lintel,
// face, slab, wall, brick, tally, scorch, ground, order, hearth.
//
// WHAT IS ITS OWN AND WHAT IS SHARED
//
// Every class here begins `.kiln-` and every custom property `--kl-`. The
// ten other prefixes appear nowhere. All eleven are served as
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

/* KILN'S OWN IDS.
 *
 * Taken already: main/services/visit (Ledger), content/trades/whereabouts
 * (Beacon), page/work/findus (Anvil), read/index/yard (Quarry),
 * here/offer/reach (Harbor), text/list/place (Atlas), story/grove/nearby
 * (Orchard), heat/works/located (Forge), glow/craft/corner (Lantern),
 * leaf/register/bearing (Meridian).
 *
 * CHECKED AGAINST THE RENDERED HTML OF ALL TEN, not against what they
 * export — Ledger exports nothing and writes its ids inline, which is how
 * Quarry's WHERE_ID came to be Ledger's for three weeks. */
const MAIN_ID = 'course';
const TRADES_ID = 'trades-wall';
const WHERE_ID = 'site-plan';

/**
 * The rim: name, number, and the six services under it.
 */
function rim({ business = {}, logo = '', current = '', services = [], depth = 0 } = {}) {
  /* RE-BASED FOR DEPTH, like every other asset. A relative path that is not
   * re-based is correct at the root and wrong everywhere else. */
  const src = logo && !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(logo) && !logo.startsWith('/')
    ? assetTo(logo, depth)
    : logo;

  const seal = logo
    ? `<img src="${esc(src)}" alt="${esc(business.name || '')}">`
    : esc(business.name || initials(business.name));

  const here = slug => (current === slug ? ' aria-current="page"' : '');

  const work = services
    .map(s => `<li><a href="${linkTo(s.slug, depth)}"${here(s.slug)}>${esc(s.name)}</a></li>`)
    .join('');

  return `
<a class="kiln-hop" href="#${MAIN_ID}">Skip to content</a>
<header class="kiln-rim">
  <div class="kiln-court kiln-rim__line">
    <a class="kiln-seal" href="${linkTo('index', depth)}">${seal}</a>
    <a class="kiln-ring" href="tel:${esc(business.tel || '')}">
      <span>Call</span>${esc(business.phone || '')}</a>
  </div>
  <nav class="kiln-routes" aria-label="Main"><div class="kiln-court">
    <ul>
      <li><a href="${linkTo('index', depth)}"${here('index')}>Home</a></li>
      ${work}
      <li><a href="${linkTo('contact', depth)}"${here('contact')}>Contact</a></li>
    </ul>
  </div></nav>
</header>`;
}

/**
 * The lintel: the masthead, in the fired colour.
 *
 * THE ONE BAND OF TERRACOTTA ON THE PAGE, and it is the first thing under
 * the dark rim — so the page opens dark, then hot, then mortar. Anvil opens
 * dark and stays dark; Forge opens iron and goes pale.
 */
function lintel({ h1 = '', sub = '' } = {}) {
  const said = String(sub == null ? '' : sub).trim();

  return `
<header class="kiln-lintel">
  <div class="kiln-court">
    <h1>${esc(h1)}</h1>
    ${said ? `<p>${esc(said)}</p>` : ''}
  </div>
</header>`;
}

/**
 * The face: the photograph, full width.
 *
 * NOTHING AT ALL WITHOUT ONE. No H1 lives in here, so a page outside the
 * hero rotation goes from the lintel straight to the first slab.
 */
function face({ order = [], slug = '', alt = {}, depth = 0 } = {}) {
  const n = heroFor(order, slug);

  if (!n) return '';

  return `
<figure class="kiln-face">
  <img src="${assetTo(`assets/hero-${n}.webp`, depth)}"
       width="1600" height="900" alt="${esc(alt[n] || '')}"
       loading="eager" fetchpriority="high" decoding="async">
</figure>`;
}

/**
 * A slab: one section.
 *
 * NO RHYTHM TO HAND OUT, like Meridian and unlike Forge, Orchard and
 * Lantern. The bond lives in the wall below, which is one element; a
 * section does not need to know what number it is. So there is no counter
 * in this structure, and that is a property worth stating rather than an
 * omission.
 */
function slab({ name = '', heading = '', id = '', body = '', ash = false } = {}) {
  const where = id ? ` id="${esc(id)}"` : '';
  const kicker = String(name == null ? '' : name).trim();
  const said = String(heading == null ? '' : heading).trim();
  const cls = ash ? 'kiln-slab kiln-slab--ash' : 'kiln-slab';

  return `
<section class="${cls}"${where}>
  <div class="kiln-court">
    ${kicker ? `<span class="kiln-slab__name">${esc(kicker)}</span>` : ''}
    ${said ? `<h2>${esc(said)}</h2>` : ''}
    ${body}
  </div>
</section>`;
}

/**
 * The services, as a wall laid in a bond.
 *
 * THE OFFSET IS IN THE STYLESHEET, NOT HERE. Every block is the same
 * markup; which ones sit half a block over is `nth-child(4n+3)`, written as
 * a formula because six services today is not a promise about six for ever.
 *
 *     A RENDERER THAT NUMBERED THE BLOCKS ITSELF WOULD BE A SECOND
 *     PLACE THE PATTERN LIVES, AND THE TWO WOULD DISAGREE THE FIRST
 *     TIME THE COUNT CHANGED.
 */
function wall(rows = []) {
  const items = rows.map(({ service, linked, href }) => {
    const name = esc(service.name);
    const said = esc(service.blurb || '');

    return `
    <li class="kiln-brick">
      <h3>${linked ? `<a href="${href}">${name}</a>` : name}</h3>
      <p>${said}</p>
    </li>`;
  }).join('');

  return `<ul class="kiln-wall">${items}</ul>`;
}

/**
 * The hours, as a properly marked-up table.
 *
 * THE CAPTION IS NOT A HEADING AND THE HEADING IS NOT A CAPTION. The slab
 * above already says "When we are open" in an h2; the caption says what
 * the TABLE is, which is what a screen reader announces when it enters one.
 * They are allowed to differ and here they do.
 *
 * A CLOSED DAY IS MARKED, NOT OMITTED. "Sunday closed" is an answer;
 * leaving Sunday out is a reader wondering whether it was forgotten.
 *
 * NO "OUTSIDE THESE HOURS" NOTE WHEN THE ANSWER IS ALWAYS — 19 November,
 * Edwin. A site that says it is open 24 hours and then offers to take a
 * message outside opening hours is arguing with itself on the same screen.
 */
function tally({ hours: rows = [] } = {}) {
  const list = (rows || []).filter(Boolean);

  if (!list.length) return '';

  const body = list.map((row) => {
    const shut = !row.open;

    return `<tr><th scope="row">${esc(row.day || '')}</th>`
      + `<td>${shut ? 'Closed' : esc(String(row.open))}</td></tr>`;
  }).join('');

  return `
<table class="kiln-tally">
  <caption>Opening hours</caption>
  <colgroup><col span="1"><col span="1"></colgroup>
  <thead><tr><th scope="col">Day</th><th scope="col">Open</th></tr></thead>
  <tbody>${body}</tbody>
</table>${alwaysOpen(list)
    ? ''
    : '\n<p class="kiln-note">Outside these hours, leave a message and we will come back to you.</p>'}`;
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
    return `<ul class="kiln-onward"><li>Or head back to ${home}.</li></ul>`;
  }

  const label = 'contact' === next
    ? 'get in touch'
    : titleOf(next, { business, services }).toLowerCase();

  return `
<ul class="kiln-onward">
  <li><a href="${linkTo(next, depth)}">Next: ${esc(label)}</a></li>
  <li><a href="${linkTo('index', depth)}">Back to the home page</a></li>
</ul>`;
}

/**
 * The scorch: the divider sentence, in the dark.
 *
 * NOTHING AT ALL FOR AN EMPTY LINE, which is how a page with no break copy
 * renders without a band of ash across it.
 */
function scorch({ line = '' } = {}) {
  const text = String(line == null ? '' : line).trim();

  if (!text) return '';

  return `
<div class="kiln-scorch">
  <div class="kiln-court"><p>${esc(text)}</p></div>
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
function ground({ business = {} } = {}) {
  const where = addressQuery(business);

  if (!where) return '';

  const src = `https://www.google.com/maps?q=${encodeURIComponent(where)}&z=15&output=embed`;

  return `<iframe class="kiln-ground" title="Map showing ${esc(business.name || '')}"
    loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="${esc(src)}"></iframe>`;
}

/** The postal address, as an <address> — Lantern's lesson, kept. */
function post({ business = {} } = {}) {
  const line = addressLine(business);

  if (!line) return '';

  return `<address class="kiln-post">${esc(line)}</address>`;
}

/**
 * The hearth: the footer.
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
function hearth({ business = {}, services = [], areas = [], now = new Date(), depth = 0 } = {}) {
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
<footer class="kiln-hearth">
  <div class="kiln-court">
    <div class="kiln-hearth__set">
      <div>
        <h3>${esc(business.name || '')}</h3>
        ${post({ business })}
        <p><a href="tel:${esc(business.tel || '')}">${esc(business.phone || '')}</a></p>
        ${social ? `<p class="kiln-marks">${social}</p>` : ''}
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
    <p class="kiln-hearth__base">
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
  rim,
  lintel,
  face,
  slab,
  wall,
  tally,
  onward,
  scorch,
  ground,
  post,
  hearth,
  /* `document` IS IN THIS LIST, and Quarry's was not for an hour. The
   * function was written, syntax-checked and unreachable: node --check
   * reads a file, it does not ask whether anything can get at what is in
   * it. pages.js imports it as `wrap`. */
  document,
};
