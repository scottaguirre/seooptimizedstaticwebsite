// utils/localOptions/render/ember/chrome.js
//
// Ember's furniture: grate, draw, spark, banked, hours, soot, onward,
// map, post, chimney, document.
//
// THE EIGHTEENTH STRUCTURE. TWO PROPERTIES, AND NEITHER IS ENOUGH ALONE.
//
//   the wrap   Seventeen structures put a photograph above the reading,
//              beside it in a column, or in a panel of its own. This is
//              the only one where the text WRAPS AROUND it. Nothing else
//              in the set floats anything.
//   the sheet  Every other structure fills something — a header slab, a
//              footer slab, a card, a cell, a band, a coloured divider.
//              This one fills two things in the whole stylesheet and
//              both are controls: the skip link on focus and the Send
//              button. The page is one continuous ground with hairlines
//              on it.
//
//     THIS LAYOUT WAS BUILT DARK AND THE DARK WAS TAKEN OFF IT. Anvil
//     is already a dark SITE, not a dark bar — ground #11151c, since the
//     third layout, live on real sites. Two near-black pages out of
//     eighteen is the one pairing a visitor spots without looking. The
//     theme.js block above this structure has the full note.
//
// ⚠ AND THERE IS NO HERO FUNCTION IN THIS FILE, WHICH IS DELIBERATE AND
// IS THE REASON THE OPENING IS UNLIKE THE SEVENTEEN. Every other
// structure introduces its photograph with furniture of its own — a
// full-bleed figure, a step, a cell, a card, a masthead. Here the picture
// is simply inside the first block of writing with the words closing
// round it, so the page opens on reading rather than on a banner.
//
// AND THE CLASS VOCABULARY IS A FIRE'S: grate, flue, draw, coal, spark,
// banked, soot, tongs, chimney, ash.
//
// WHAT IS ITS OWN AND WHAT IS SHARED
//
// Every class here begins `.ember-` and every custom property `--em-`.
// The seventeen other prefixes appear nowhere. All eighteen are served as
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

/* EMBER'S OWN IDS.
 *
 * Taken already: main/services/visit, content/trades/whereabouts,
 * page/work/findus, read/index/yard, here/offer/reach, text/list/place,
 * story/grove/nearby, heat/works/located, glow/craft/corner,
 * leaf/register/bearing, course/trades-wall/site-plan,
 * front/lineup/postmark, brink/flight/landing, rose/cardinals/waypoint,
 * warp/mesh/plot, shore/haul/berth, floor/bins/gateway.
 *
 * ⚠ grate, banked AND chimney ARE CLASSES IN THIS FILE, so none of them
 * is used as an id. A class and an id are two namespaces and the clash
 * would be harmless, but a reader of the markup would have to work that
 * out and a different word costs nothing.
 *
 * CHECKED AGAINST THE RENDERED HTML OF ALL SEVENTEEN, not against what
 * they export — Ledger exports nothing and writes its ids inline, which
 * is how Quarry's WHERE_ID came to be Ledger's for three weeks. */
const MAIN_ID = 'firebox';
const TRADES_ID = 'kindling';
const WHERE_ID = 'mantel';

/**
 * The grate: name, number, and the six services under it.
 *
 * ⚠ NOT A SLAB. Seventeen structures mark the header out by filling it.
 * This one has no fill at all: a hairline under the name and number, a
 * second under the menu, and the same ground as the writing below it.
 * That is the opposite move from every other layout in the set and the
 * reason the page reads as one sheet rather than as stacked blocks.
 */
function grate({ business = {}, logo = '', current = '', services = [], depth = 0 } = {}) {
  /* RE-BASED FOR DEPTH, like every other asset. A relative path that is not
   * re-based is correct at the root and wrong everywhere else. */
  const src = logo && !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(logo) && !logo.startsWith('/')
    ? assetTo(logo, depth)
    : logo;

  const coal = logo
    ? `<img src="${esc(src)}" alt="${esc(business.name || '')}">`
    : esc(business.name || initials(business.name));

  const here = slug => (current === slug ? ' aria-current="page"' : '');

  const work = services
    .map(s => `<li><a href="${linkTo(s.slug, depth)}"${here(s.slug)}>${esc(s.name)}</a></li>`)
    .join('');

  return `
<a class="ember-skip" href="#${MAIN_ID}">Skip to content</a>
<header class="ember-grate">
  <div class="ember-hold ember-grate__line">
    <a class="ember-coal" href="${linkTo('index', depth)}">${coal}</a>
    <a class="ember-tongs" href="tel:${esc(business.tel || '')}">
      <span>Call</span>${esc(business.phone || '')}</a>
  </div>
  <nav class="ember-flue" aria-label="Main"><div class="ember-hold">
    <ul>
      <li><a href="${linkTo('index', depth)}"${here('index')}>Home</a></li>
      ${work}
      <li><a href="${linkTo('contact', depth)}"${here('contact')}>Contact</a></li>
    </ul>
  </div></nav>
</header>`;
}

/**
 * The spark: the photograph the words close around.
 *
 * ⚠ IT IS RETURNED AS A PLAIN <figure> FOR THE CALLER TO PUT INSIDE A
 * BLOCK OF PROSE, not as a section of its own. That is the whole
 * structure: the float only exists because the picture and the paragraph
 * share a container.
 *
 *     A FLOAT WITH NOTHING BESIDE IT IS A PICTURE WITH SPACE AFTER IT.
 *
 * NOTHING AT ALL WITHOUT ONE, so a page outside the hero rotation simply
 * has prose with a straight left edge and no gap where a picture was
 * going to be.
 */
function spark({ order = [], slug = '', alt = {}, depth = 0 } = {}) {
  const n = heroFor(order, slug);

  if (!n) return '';

  return `<figure class="ember-spark">
  <img src="${assetTo(`assets/hero-${n}.webp`, depth)}"
       width="1600" height="900" alt="${esc(alt[n] || '')}"
       loading="eager" fetchpriority="high" decoding="async">
</figure>`;
}

/**
 * A draw: one section.
 *
 * ⚠ IT CLEARS ITS OWN FLOAT, in the stylesheet rather than with a spacer
 * element. A floated picture taller than the paragraph beside it hangs
 * out of the bottom of its section and lands in the next one — so the
 * services would start beside the last third of a photograph, which
 * renders perfectly and looks like a mistake nobody made on purpose.
 */
function draw({ tag = '', heading = '', id = '', body = '', lead = false } = {}) {
  const where = id ? ` id="${esc(id)}"` : '';
  const named = String(tag == null ? '' : tag).trim();
  const said = String(heading == null ? '' : heading).trim();
  /* THE H1 LIVES IN A SECTION ON THIS STRUCTURE, not in a header of its
   * own, because there is no hero to put one in. `lead` is what says so;
   * the heading is otherwise an h2 like everywhere else. */
  const title = said
    ? (lead ? `<h1>${esc(said)}</h1>` : `<h2>${esc(said)}</h2>`)
    : '';

  return `
<section class="ember-draw"${where}>
  <div class="ember-hold">
    ${named ? `<span class="ember-tag">${esc(named)}</span>` : ''}
    ${title}
    ${body}
  </div>
</section>`;
}

/**
 * The services.
 *
 * TWO TO A ROW AND NOT THREE, because six small ruled boxes in a grid
 * read as a keypad. Two columns keeps each one wide enough to be a thing
 * with a sentence in it.
 */
function banked(rows = []) {
  const items = rows.map(({ service, linked, href }) => {
    const name = esc(service.name);
    const said = esc(service.blurb || '');

    return `
      <li class="ember-ash">
        <h3>${linked ? `<a href="${href}">${name}</a>` : name}</h3>
        <p>${said}</p>
      </li>`;
  }).join('');

  return `<ul class="ember-banked">${items}</ul>`;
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
    : '<p class="ember-hours__note">Outside these hours, leave a message '
      + 'and we will come back to you.</p>';

  return `<table class="ember-hours"><tbody>${body}</tbody></table>${note}`;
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
    return `<ul class="ember-onward"><li>Or head back to ${home}.</li></ul>`;
  }

  const label = 'contact' === next
    ? 'get in touch'
    : titleOf(next, { business, services }).toLowerCase();

  return `
<ul class="ember-onward">
  <li><a href="${linkTo(next, depth)}">Next: ${esc(label)}</a></li>
  <li><a href="${linkTo('index', depth)}">Back to the home page</a></li>
</ul>`;
}

/**
 * The soot: the divider sentence.
 *
 * NOTHING AT ALL FOR AN EMPTY LINE, which is how a page with no break
 * copy renders without a band of rose across it.
 */
function soot({ line = '' } = {}) {
  const text = String(line == null ? '' : line).trim();

  if (!text) return '';

  return `
<div class="ember-soot">
  <div class="ember-hold"><p>${esc(text)}</p></div>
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

  return `<iframe class="ember-map" title="Map showing ${esc(business.name || '')}"
    loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="${esc(src)}"></iframe>`;
}

/** The postal address, as an <address> — Lantern's lesson, kept. */
function post({ business = {} } = {}) {
  const line = addressLine(business);

  if (!line) return '';

  return `<address class="ember-post">${esc(line)}</address>`;
}

/**
 * The chimney: the footer.
 *
 * ⚠ A RULE RATHER THAN A SLAB. Every other structure's footer is a
 * filled block that marks the end of the page. This one draws a single
 * line across the top instead, which is the same job done the way the
 * rest of this stylesheet does everything.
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
function chimney({ business = {}, services = [], areas = [], now = new Date(), depth = 0 } = {}) {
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
<footer class="ember-chimney">
  <div class="ember-hold">
    <div class="ember-chimney__set">
      <div>
        <h3>${esc(business.name || '')}</h3>
        ${post({ business })}
        <p><a href="tel:${esc(business.tel || '')}">${esc(business.phone || '')}</a></p>
        ${social ? `<p class="ember-marks">${social}</p>` : ''}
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
    <p class="ember-chimney__fine">
      &copy; ${now.getFullYear()} ${esc(business.name || '')}${where.length
        ? ` &middot; ${esc(where.join(', '))}` : ''}
    </p>
  </div>
</footer>`;
}

/**
 * The page, head and all.
 *
 * ⚠ NO color-scheme LINE, AND THE REASON IS WORTH KEEPING. This file
 * carried one while the page was dark, because without it a browser
 * draws the scrollbar and the autofill background in its light-theme
 * colours and a dark page gets a white scrollbar down its right edge.
 * Anvil is the dark structure and Anvil still needs it. This page is
 * light, so the line would now tell the browser something untrue and
 * hand it a dark scrollbar beside a sand-coloured sheet.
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
  grate,
  spark,
  draw,
  banked,
  hours,
  onward,
  soot,
  map,
  post,
  chimney,
  /* `document` IS IN THIS LIST, and Quarry's was not for an hour. The
   * function was written, syntax-checked and unreachable: node --check
   * reads a file, it does not ask whether anything can get at what is in
   * it. pages.js imports it as `wrap`. */
  document,
};
