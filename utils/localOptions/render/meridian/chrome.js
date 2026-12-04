// utils/localOptions/render/meridian/chrome.js
//
// Meridian's furniture: brow, title, cut, block, index, almanac, rule,
// chart, colophon.
//
// THE TENTH STRUCTURE, AND THE FIRST THAT IS A COLUMN RATHER THAN A PAGE.
//
// Every one of the nine before it fills the window. Ledger, Beacon, Anvil,
// Quarry and Forge with full-width bands; Harbor and Atlas with a column
// pinned to one side; Orchard with cards leaning to the edges; Lantern with
// a photograph running to both. This one leaves the sides EMPTY and puts
// everything on the centre line.
//
//     THE EMPTY MARGIN IS THE DESIGN. Nothing else here is willing to
//     waste half the screen, which is exactly why it reads as a
//     different kind of site.
//
// THE PHOTOGRAPH IS INSET, NOT BLED. It sits inside the column like a plate
// in a book, with a caption under it. Quarry and Forge give it a full-width
// band, Lantern gives it the whole window; this one gives it 34rem and a
// line of small type.
//
// DIFFERENT TAGS, AND EACH FOR A REASON — Edwin, 20 November. Three
// elements no other structure uses:
//
//   hgroup   a heading and its subtitle are one unit, which is the whole
//            of what the element is for
//   hr       the divider IS a thematic break; nine structures draw one
//            with a div and a background colour
//   small    the colophon's fine print
//
//     A TAG CHOSEN ONLY TO BE DIFFERENT IS WORSE MARKUP WEARING A
//     DISGUISE. These three are the ones this page should have used
//     anyway, which is the only honest way to take that instruction.
//
// AND THE CLASS VOCABULARY IS A PRINTER'S. The nine say bar, mark, nav,
// plate, row, grid, hours, break, map, form, foot; Lantern says crown,
// glass, pane, bars, base. This says brow, stamp, ways, leaf, cut, block,
// index, almanac, chart, note, colophon.
//
// WHAT IS ITS OWN AND WHAT IS SHARED
//
// Every class here begins `.meridian-` and every custom property `--md-`.
// The nine other prefixes appear nowhere. All ten are served as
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

/* MERIDIAN'S OWN IDS.
 *
 * Taken already: main/services/visit (Ledger), content/trades/whereabouts
 * (Beacon), page/work/findus (Anvil), read/index/yard (Quarry),
 * here/offer/reach (Harbor), text/list/place (Atlas), story/grove/nearby
 * (Orchard), heat/works/located (Forge), glow/craft/corner (Lantern).
 *
 * CHECKED AGAINST THE RENDERED HTML OF ALL NINE, not against what they
 * export — Ledger exports nothing and writes its ids inline, which is how
 * Quarry's WHERE_ID came to be Ledger's for three weeks. */
const MAIN_ID = 'leaf';
const TRADES_ID = 'register';
const WHERE_ID = 'bearing';

/**
 * The brow: name, number, and the six services, all centred.
 *
 * CENTRED, WHICH NO OTHER BAR IS. Nine structures put the logo left and the
 * phone right, because that is what a header does. This one stacks them on
 * the centre line — which is the first thing a reader sees and the cheapest
 * honest way to say this is a different kind of page.
 */
function brow({ business = {}, logo = '', current = '', services = [], depth = 0 } = {}) {
  /* RE-BASED FOR DEPTH, like every other asset. A relative path that is not
   * re-based is correct at the root and wrong everywhere else. */
  const src = logo && !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(logo) && !logo.startsWith('/')
    ? assetTo(logo, depth)
    : logo;

  const stamp = logo
    ? `<img src="${esc(src)}" alt="${esc(business.name || '')}">`
    : esc(business.name || initials(business.name));

  const here = slug => (current === slug ? ' aria-current="page"' : '');

  const work = services
    .map(s => `<li><a href="${linkTo(s.slug, depth)}"${here(s.slug)}>${esc(s.name)}</a></li>`)
    .join('');

  return `
<a class="meridian-skip" href="#${MAIN_ID}">Skip to content</a>
<header class="meridian-brow">
  <div class="meridian-leaf">
    <a class="meridian-stamp" href="${linkTo('index', depth)}">${stamp}</a>
    <a class="meridian-line" href="tel:${esc(business.tel || '')}">
      <small>Call</small>${esc(business.phone || '')}</a>
    <nav class="meridian-ways" aria-label="Main">
      <ul>
        <li><a href="${linkTo('index', depth)}"${here('index')}>Home</a></li>
        ${work}
        <li><a href="${linkTo('contact', depth)}"${here('contact')}>Contact</a></li>
      </ul>
    </nav>
  </div>
</header>`;
}

/**
 * The masthead, as an <hgroup>.
 *
 * THE ELEMENT IS FOR EXACTLY THIS: a heading and the line that belongs to
 * it, as one unit. Nine structures spell it as an h1 and a loose p, which
 * says they are two things that happen to be adjacent.
 */
function title({ h1 = '', sub = '' } = {}) {
  const said = String(sub == null ? '' : sub).trim();

  return `
<header class="meridian-title">
  <div class="meridian-leaf">
    <hgroup>
      <h1>${esc(h1)}</h1>
      ${said ? `<p>${esc(said)}</p>` : ''}
    </hgroup>
  </div>
</header>`;
}

/**
 * The cut: the photograph, inside the column, with a caption.
 *
 * A PLATE IN A BOOK. The caption is the alt text — which is NOT a
 * duplication, because alt describes the image to somebody who cannot see
 * it and a caption tells somebody who can what they are looking at. They
 * happen to be the same sentence here because the alt text in this product
 * is written as a description of the scene rather than as a label.
 *
 *     IF THE TWO EVER STOP BEING THE SAME SENTENCE, THE CAPTION IS
 *     THE ONE TO CHANGE. Alt text has a job it cannot delegate.
 *
 * NOTHING AT ALL WITHOUT A PHOTOGRAPH.
 */
function cut({ order = [], slug = '', alt = {}, depth = 0 } = {}) {
  const n = heroFor(order, slug);

  if (!n) return '';

  const words = alt[n] || '';

  return `
<div class="meridian-leaf">
  <figure class="meridian-cut">
    <img src="${assetTo(`assets/hero-${n}.webp`, depth)}"
         width="1600" height="1000" alt="${esc(words)}"
         loading="eager" fetchpriority="high" decoding="async">
    ${words ? `<figcaption>${esc(words)}</figcaption>` : ''}
  </figure>
</div>`;
}

/**
 * A block: one section, inside the column.
 *
 * NO RHYTHM TO HAND OUT. Forge cycles three tints and Orchard alternates
 * two sides, so both carry a cycling function and both have to be careful
 * it cannot escape a page. Meridian's rhythm is the measure itself, which
 * never changes — so there is nothing to count here, and deliberately no
 * counter in this structure at all.
 *
 * `deep` IS ASKED FOR BY NAME for the one block a page wants to weigh down
 * with, and it is the only block that breaks out of the leaf to take a
 * background. Everything else sits on the page colour.
 */
function block({ heading = '', id = '', body = '', deep = false } = {}) {
  const where = id ? ` id="${esc(id)}"` : '';
  const said = String(heading == null ? '' : heading).trim();
  const cls = deep ? 'meridian-block meridian-block--deep' : 'meridian-block';

  return `
<section class="${cls}"${where}>
  <div class="meridian-leaf">
    ${said ? `<h2>${esc(said)}</h2>` : ''}
    ${body}
  </div>
</section>`;
}

/**
 * The services, as an index with dot leaders.
 *
 * A CONTENTS PAGE, WHICH IS THE TENTH ANSWER. Beacon's tiles, Orchard's
 * numbered grid, Forge's numbered run and Lantern's thin bars are all lists
 * laid out as blocks; this is a list laid out as a LINE — name, leader,
 * note — the way a book's contents page sets a chapter against its page
 * number.
 *
 * THE LEADER IS A BORDER ON A FLEX SPACER, not a row of typed full stops.
 * Typed leaders break the moment a name wraps, and six service names of
 * unknown length are exactly the case where one will.
 */
function index(rows = []) {
  const items = rows.map(({ service, linked, href }) => {
    const name = esc(service.name);
    const said = esc(service.blurb || '');

    return `
    <li>
      <span class="meridian-entry">
        <span class="meridian-entry__name">${linked ? `<a href="${href}">${name}</a>` : name}</span>
        <span class="meridian-entry__lead" aria-hidden="true"></span>
      </span>
      <span class="meridian-entry__said">${said}</span>
    </li>`;
  }).join('');

  return `<ul class="meridian-index">${items}</ul>`;
}

/**
 * The hours, as a table with dotted rules.
 *
 * THE TENTH ANSWER, AND IT IS A TABLE LIKE FORGE'S — which is a repeat, so
 * it is worth saying what is different and why that is enough. Forge's is
 * solid-ruled, left-aligned on both sides, inside a full-width colour band.
 * This one is DOTTED, right-aligns the time against the day, and sits in a
 * 34rem column. Two tables that look nothing alike are not one answer
 * twice; a seventh distinct shape for seven labelled values would be
 * novelty for its own sake.
 *
 *     THERE ARE ONLY SO MANY HONEST WAYS TO SET SEVEN DAYS AND SEVEN
 *     TIMES. Reaching for an eighth is how a layout starts being odd
 *     rather than different.
 *
 * A CLOSED DAY IS MARKED, NOT OMITTED.
 *
 * NO "OUTSIDE THESE HOURS" NOTE WHEN THE ANSWER IS ALWAYS — 19 November,
 * Edwin. A site that says it is open 24 hours and then offers to take a
 * message outside opening hours is arguing with itself on the same screen.
 */
function almanac({ hours: rows = [] } = {}) {
  const list = (rows || []).filter(Boolean);

  if (!list.length) return '';

  const body = list.map((row) => {
    const shut = !row.open;

    return `<tr><th scope="row">${esc(row.day || '')}</th>`
      + `<td>${shut ? 'Closed' : esc(String(row.open))}</td></tr>`;
  }).join('');

  return `<table class="meridian-almanac"><tbody>${body}</tbody></table>${
    alwaysOpen(list)
      ? ''
      : '<p class="meridian-aside">Outside these hours, leave a message and we will come back to you.</p>'}`;
}

/**
 * The divider, as an <hr>.
 *
 * THE ELEMENT IS A THEMATIC BREAK, which is precisely what this is — and
 * nine structures draw one with a div and a background colour. The line
 * itself is `content: attr(data-line)`, which keeps the text in an
 * attribute rather than in a child, because an hr is a void element and
 * cannot have one.
 *
 *     THE TEXT IS STILL IN THE MARKUP. attr() reads the document; it is
 *     not a string typed into the stylesheet, which would be one line of
 *     copy identical on every site this builds.
 *
 * NOTHING AT ALL FOR AN EMPTY LINE.
 */
function rule({ line = '' } = {}) {
  const text = String(line == null ? '' : line).trim();

  if (!text) return '';

  return `<hr class="meridian-rule" data-line="${esc(text)}">`;
}

/**
 * The ring, as two links on the centre line.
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
    return `<ul class="meridian-onward"><li>Or head back to ${home}.</li></ul>`;
  }

  const label = 'contact' === next
    ? 'get in touch'
    : titleOf(next, { business, services }).toLowerCase();

  return `
<ul class="meridian-onward">
  <li><a href="${linkTo(next, depth)}">Next: ${esc(label)}</a></li>
  <li><a href="${linkTo('index', depth)}">Back to the home page</a></li>
</ul>`;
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
function chart({ business = {} } = {}) {
  const where = addressQuery(business);

  if (!where) return '';

  const src = `https://www.google.com/maps?q=${encodeURIComponent(where)}&z=15&output=embed`;

  return `<iframe class="meridian-chart" title="Map showing ${esc(business.name || '')}"
    loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="${esc(src)}"></iframe>`;
}

/** The postal address, centred, as an <address> — Lantern's lesson, kept. */
function post({ business = {} } = {}) {
  const line = addressLine(business);

  if (!line) return '';

  return `<address class="meridian-post">${esc(line)}</address>`;
}

/**
 * The colophon: the footer, centred, with the fine print in <small>.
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
function colophon({ business = {}, services = [], areas = [], now = new Date(), depth = 0 } = {}) {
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
<footer class="meridian-colophon">
  <div class="meridian-leaf">
    ${post({ business })}
    <p><a href="tel:${esc(business.tel || '')}">${esc(business.phone || '')}</a></p>
    ${social ? `<p class="meridian-marks">${social}</p>` : ''}
    <h3>What we do</h3>
    <ul>${work}</ul>
    <h3>More</h3>
    <ul>
      <li><a href="${linkTo('index', depth)}">Home</a></li>
      <li><a href="${linkTo('contact', depth)}">Contact</a></li>
      ${legal}
    </ul>
    <small>&copy; ${now.getFullYear()} ${esc(business.name || '')}${where.length
      ? ` &middot; ${esc(where.join(', '))}` : ''}</small>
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
  site = '', slug = '', title: head = '', description = '',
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
<title>${esc(head)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(head)}">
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
  brow,
  title,
  cut,
  block,
  index,
  almanac,
  rule,
  onward,
  chart,
  post,
  colophon,
  /* `document` IS IN THIS LIST, and Quarry's was not for an hour. The
   * function was written, syntax-checked and unreachable: node --check
   * reads a file, it does not ask whether anything can get at what is in
   * it. pages.js imports it as `wrap`. */
  document,
};
