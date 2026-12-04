// utils/localOptions/render/spindle/chrome.js
//
// Spindle's furniture: distaff, skein, draft, ply, hours, roving, onward,
// map, post, bobbin, document.
//
// THE TWENTIETH AND LAST STRUCTURE. TWO PROPERTIES, BOTH COUNTED RATHER
// THAN CHOSEN — by the twentieth layout nobody can tell what is still
// unused by looking at it.
//
//   the hang   text-indent is in NO other stylesheet in the set.
//              Counted on 21 November across all nineteen. Here every
//              heading, tag and list item pulls its first line back to
//              the true left margin while the reading stays indented.
//   the grey   ALL NINETEEN OTHERS HAVE A CHROMATIC ACCENT. Most
//              saturated colour in each root: Anvil 96%, Beacon 95%,
//              Ledger 94%, down to Quarry's olive at 40%. This one is
//              0%: ink, three greys and white.
//
//     THE TWO ARE ONE DECISION. With the colour gone, the only things
//     left to mark a heading out are weight, size and POSITION — and
//     the hang is what does the marking. A monochrome page with an
//     ordinary flush-left column just looks like a stylesheet that
//     failed to load.
//
// ⚠ AND THE CONSEQUENCE IS AN ACCESSIBILITY ONE, WHICH IS WHY IT SHOWS
// UP IN THIS FILE AND NOT ONLY IN THE CSS. A page with no hue cannot
// signal with one, so everything that normally does has to carry a
// second cue. Two of them are built here rather than in the stylesheet:
//
//   the nav's current page  marked with aria-current, as everywhere,
//                           AND given weight and a rule in the CSS —
//                           never a lighter grey.
//   the skip link           still first in the document, because on a
//                           page with no colour the focus ring is the
//                           only thing a keyboard user has.
//
// AND THE CLASS VOCABULARY IS A SPINNING WHEEL'S: distaff, treadle,
// draft, skein, ply, slub, twist, spool, bobbin, roving, flyer, crank.
//
// WHAT IS ITS OWN AND WHAT IS SHARED
//
// Every class here begins `.spindle-` and every custom property `--sp-`.
// The nineteen other prefixes appear nowhere. All twenty are served as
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

/* SPINDLE'S OWN IDS.
 *
 * Taken already: main/services/visit, content/trades/whereabouts,
 * page/work/findus, read/index/yard, here/offer/reach, text/list/place,
 * story/grove/nearby, heat/works/located, glow/craft/corner,
 * leaf/register/bearing, course/trades-wall/site-plan,
 * front/lineup/postmark, brink/flight/landing, rose/cardinals/waypoint,
 * warp/mesh/plot, shore/haul/berth, floor/bins/gateway,
 * firebox/kindling/mantel, copse/stems/clearing.
 *
 * ⚠ NONE OF THESE THREE IS A CLASS IN THIS FILE. draft, skein, ply and
 * bobbin all were candidates and all are classes, so none of them is
 * used as an id. A class and an id spelled the same is harmless to a
 * browser and a tax on the next person reading two structures at once.
 *
 * CHECKED AGAINST THE RENDERED HTML OF ALL NINETEEN, not against what
 * they export — Ledger exports nothing and writes its ids inline, which
 * is how Quarry's WHERE_ID came to be Ledger's for three weeks. */
const MAIN_ID = 'shaft';
const TRADES_ID = 'whorls';
const WHERE_ID = 'reel';

/**
 * The distaff: name, number, and the six services under it.
 */
function distaff({ business = {}, logo = '', current = '', services = [], depth = 0 } = {}) {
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
<a class="spindle-skip" href="#${MAIN_ID}">Skip to content</a>
<header class="spindle-distaff">
  <div class="spindle-spool spindle-distaff__line">
    <a class="spindle-flyer" href="${linkTo('index', depth)}">${mark}</a>
    <a class="spindle-crank" href="tel:${esc(business.tel || '')}">
      <span>Call</span>${esc(business.phone || '')}</a>
  </div>
  <nav class="spindle-treadle" aria-label="Main"><div class="spindle-spool">
    <ul>
      <li><a href="${linkTo('index', depth)}"${here('index')}>Home</a></li>
      ${work}
      <li><a href="${linkTo('contact', depth)}"${here('contact')}>Contact</a></li>
    </ul>
  </div></nav>
</header>`;
}

/**
 * The skein: the photograph.
 *
 * ORDINARY, AND DELIBERATELY SO. Nineteen structures have already done
 * something with the picture — a band, a step, a cell, a float, a trunk.
 * This layout's two properties are both typographic, and a photograph
 * given a treatment of its own would be a third mechanism competing with
 * them.
 *
 *     THE LAST STRUCTURE IS NOT OBLIGED TO BE STRANGE IN EVERY
 *     DIRECTION AT ONCE.
 *
 * NOTHING AT ALL WITHOUT ONE, so a page outside the hero rotation simply
 * opens on its heading.
 */
function skein({ order = [], slug = '', alt = {}, depth = 0 } = {}) {
  const n = heroFor(order, slug);

  if (!n) return '';

  return `<figure class="spindle-skein">
  <img src="${assetTo(`assets/hero-${n}.webp`, depth)}"
       width="1600" height="900" alt="${esc(alt[n] || '')}"
       loading="eager" fetchpriority="high" decoding="async">
</figure>`;
}

/**
 * A draft: one section.
 *
 * ⚠ THE HANG IS TWO CLASSES AND THEY GO TOGETHER. .spindle-column pads
 * the reading in from the left; .spindle-hang pulls one element's first
 * line back out by exactly the same amount. Either one alone does
 * nothing visible: the first is a column with a margin, the second is a
 * line poking into the gutter.
 *
 *     THE PADDING AND THE NEGATIVE INDENT ARE THE SAME CUSTOM
 *     PROPERTY. Two numbers that agree today is two numbers that
 *     disagree after somebody tidies one of them.
 *
 * SO THE HEADING, THE TAG AND THE LIST ITEMS HANG and the paragraphs do
 * not, which is what gives the page its ragged left edge.
 */
function draft({
  tag = '', heading = '', id = '', body = '', lead = false, deep = false,
} = {}) {
  const where = id ? ` id="${esc(id)}"` : '';
  const named = String(tag == null ? '' : tag).trim();
  const said = String(heading == null ? '' : heading).trim();

  const title = said
    ? (lead
      ? `<h1 class="spindle-hang">${esc(said)}</h1>`
      : `<h2 class="spindle-hang">${esc(said)}</h2>`)
    : '';

  return `
<section class="spindle-draft${deep ? ' spindle-draft--deep' : ''}"${where}>
  <div class="spindle-spool">
    <div class="spindle-column">
      ${named ? `<span class="spindle-twist spindle-hang">${esc(named)}</span>` : ''}
      ${title}
      ${body}
    </div>
  </div>
</section>`;
}

/**
 * The services.
 *
 * NO BOXES. A card with a border is the commonest way a list of six is
 * drawn in this set and five structures already do it. These are ruled
 * off at the top and hang like everything else on the page.
 */
function ply(rows = []) {
  const items = rows.map(({ service, linked, href }) => {
    const name = esc(service.name);
    const said = esc(service.blurb || '');

    return `
      <li class="spindle-slub">
        <h3 class="spindle-hang">${linked ? `<a href="${href}">${name}</a>` : name}</h3>
        <p>${said}</p>
      </li>`;
  }).join('');

  return `<ul class="spindle-ply">${items}</ul>`;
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
    : '<p class="spindle-hours__note">Outside these hours, leave a message '
      + 'and we will come back to you.</p>';

  return `<table class="spindle-hours"><tbody>${body}</tbody></table>${note}`;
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
    return `<ul class="spindle-onward"><li>Or head back to ${home}.</li></ul>`;
  }

  const label = 'contact' === next
    ? 'get in touch'
    : titleOf(next, { business, services }).toLowerCase();

  return `
<ul class="spindle-onward">
  <li><a href="${linkTo(next, depth)}">Next: ${esc(label)}</a></li>
  <li><a href="${linkTo('index', depth)}">Back to the home page</a></li>
</ul>`;
}

/**
 * The roving: the divider sentence.
 *
 * ⚠ NOT A BAND. Nine of the nineteen set their strapline in a strip of
 * their accent colour, and this is the structure that has none. Rules
 * and full-weight ink do the same job; a grey band would be the one
 * thing on the page pretending to be a colour.
 *
 * NOTHING AT ALL FOR AN EMPTY LINE.
 */
function roving({ line = '' } = {}) {
  const text = String(line == null ? '' : line).trim();

  if (!text) return '';

  return `
<div class="spindle-roving">
  <div class="spindle-spool"><p>${esc(text)}</p></div>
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
 *
 * AND IT IS THE ONE COLOURED THING ON THE PAGE, which nothing can be done
 * about: a Google map is a Google map. It is given a rule round it so it
 * reads as an inset rather than as a leak.
 */
function map({ business = {} } = {}) {
  const where = addressQuery(business);

  if (!where) return '';

  const src = `https://www.google.com/maps?q=${encodeURIComponent(where)}&z=15&output=embed`;

  return `<iframe class="spindle-map" title="Map showing ${esc(business.name || '')}"
    loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="${esc(src)}"></iframe>`;
}

/** The postal address, as an <address> — Lantern's lesson, kept. */
function post({ business = {} } = {}) {
  const line = addressLine(business);

  if (!line) return '';

  return `<address class="spindle-post">${esc(line)}</address>`;
}

/**
 * The bobbin: the footer.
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
function bobbin({ business = {}, services = [], areas = [], now = new Date(), depth = 0 } = {}) {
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
<footer class="spindle-bobbin">
  <div class="spindle-spool">
    <div class="spindle-bobbin__set">
      <div>
        <h3>${esc(business.name || '')}</h3>
        ${post({ business })}
        <p><a href="tel:${esc(business.tel || '')}">${esc(business.phone || '')}</a></p>
        ${social ? `<p class="spindle-marks">${social}</p>` : ''}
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
    <p class="spindle-bobbin__fine">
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
 * page is white.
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
  distaff,
  skein,
  draft,
  ply,
  hours,
  onward,
  roving,
  map,
  post,
  bobbin,
  /* `document` IS IN THIS LIST, and Quarry's was not for an hour. The
   * function was written, syntax-checked and unreachable: node --check
   * reads a file, it does not ask whether anything can get at what is in
   * it. pages.js imports it as `wrap`. */
  document,
};
