// utils/localOptions/render/compass/chrome.js
//
// Compass's furniture: rose, swing, plate, card, points, needle, bearing,
// onward, map, post, foot, document.
//
// THE FOURTEENTH STRUCTURE, AND THE FIRST WHOSE HEADINGS ARE NOT
// HORIZONTAL.
//
// Every section is a two-column grid: a 2.6rem gutter holding the
// section's label set vertically, and the content beside it with the full
// measure to itself.
//
// ⚠ ATLAS IS THE CLOSE ONE AND THE DIFFERENCE IS A MEASUREMENT. Atlas also
// puts its headings beside the prose rather than above it, and spends a
// whole column of the page doing it, so the reading gets what is left.
// This spends 2.6rem.
//
//     SAME GOAL, A TENTH OF THE PAGE. That is a different structure, not
//     a different palette.
//
// ONE TAG, AND IT IS <dfn>:
//
//   dfn   the services are a <dl>. Each name is the defining instance of
//         that term on the page and the line beside it is its definition,
//         which is exactly what dfn-inside-dt-with-dd is for.
//
//     PENNANT CLAIMED THREE AND ONE WAS AN ALIBI — its <wbr> was argued
//     from the slug, a field the template never prints. After thirteen
//     structures the free tags are mark, data, dfn, q and blockquote. q
//     and blockquote need a quotation this product will not invent, and
//     mark and data have no job on a trade page. So this claims one and
//     says so, rather than finding a use for <mark> and calling it
//     variety.
//
// AND THE CLASS VOCABULARY IS A CHART-MAKER'S: rose, needle, card, point,
// rhumb, waypoint, cardinal, lodestone, swing, fix.
//
// WHAT IS ITS OWN AND WHAT IS SHARED
//
// Every class here begins `.compass-` and every custom property `--cp-`.
// The thirteen other prefixes appear nowhere. All fourteen are served as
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

/* COMPASS'S OWN IDS.
 *
 * Taken already: main/services/visit, content/trades/whereabouts,
 * page/work/findus, read/index/yard, here/offer/reach, text/list/place,
 * story/grove/nearby, heat/works/located, glow/craft/corner,
 * leaf/register/bearing, course/trades-wall/site-plan,
 * front/lineup/postmark, brink/flight/landing.
 *
 * ⚠ "bearing" IS MERIDIAN'S ID AND IT IS A COMPASS WORD, which is exactly
 * the kind of collision a chart-maker's vocabulary walks into. It is used
 * here as a CLASS — .compass-bearing — which is namespaced and therefore
 * free, and not as an id, which is not.
 *
 * CHECKED AGAINST THE RENDERED HTML OF ALL THIRTEEN, not against what they
 * export — Ledger exports nothing and writes its ids inline, which is how
 * Quarry's WHERE_ID came to be Ledger's for three weeks. */
const MAIN_ID = 'rose';
const TRADES_ID = 'cardinals';
const WHERE_ID = 'waypoint';

/**
 * The rose: name, number, and the six services under it.
 */
function rose({ business = {}, logo = '', current = '', services = [], depth = 0 } = {}) {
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
<a class="compass-jump" href="#${MAIN_ID}">Skip to content</a>
<header class="compass-rose">
  <div class="compass-hold compass-rose__line">
    <a class="compass-lodestone" href="${linkTo('index', depth)}">${mark}</a>
    <a class="compass-fix" href="tel:${esc(business.tel || '')}">
      <span>Call</span>${esc(business.phone || '')}</a>
  </div>
  <nav class="compass-rhumb" aria-label="Main"><div class="compass-hold">
    <ul>
      <li><a href="${linkTo('index', depth)}"${here('index')}>Home</a></li>
      ${work}
      <li><a href="${linkTo('contact', depth)}"${here('contact')}>Contact</a></li>
    </ul>
  </div></nav>
</header>`;
}

/**
 * The swing: the page heading.
 *
 * ABOVE THE CARDS AND NOT IN ONE. The h1 is what the whole page is about;
 * giving it a gutter label of its own would make it one section among the
 * sections it introduces.
 */
function swing({ h1 = '', sub = '' } = {}) {
  const said = String(sub == null ? '' : sub).trim();

  return `
<header class="compass-swing">
  <div class="compass-hold">
    <h1>${esc(h1)}</h1>
    ${said ? `<p>${esc(said)}</p>` : ''}
  </div>
</header>`;
}

/**
 * The plate: the photograph, full width under the heading.
 *
 * NOTHING AT ALL WITHOUT ONE. No H1 lives in here, so a page outside the
 * hero rotation goes from the heading straight to the first card.
 */
function plate({ order = [], slug = '', alt = {}, depth = 0 } = {}) {
  const n = heroFor(order, slug);

  if (!n) return '';

  return `
<figure class="compass-plate">
  <img src="${assetTo(`assets/hero-${n}.webp`, depth)}"
       width="1600" height="900" alt="${esc(alt[n] || '')}"
       loading="eager" fetchpriority="high" decoding="async">
</figure>`;
}

/**
 * A card: one section, its label in the gutter.
 *
 * ⚠ THE LABEL IS THE FIRST CHILD OF THE GRID AND THAT IS NOT COSMETIC. The
 * stylesheet puts every other child in column two and the label in column
 * one, spanning every row. A label written after the heading would still
 * land in column one — grid placement does not care about source order —
 * but a reader using a screen reader or reading with styles off would meet
 * the section's name after its heading rather than before it.
 *
 *     SOURCE ORDER IS THE ORDER IT IS READ IN. The grid only decides
 *     where it is drawn.
 *
 * AND A CARD WITH NO LABEL IS STILL A GRID, which is why the gutter is a
 * fixed track rather than auto: an unlabelled section on a page of labelled
 * ones has to line up with them, not close the gap and sit 2.6rem to the
 * left of everything else.
 */
function card({ mark = '', heading = '', id = '', body = '', deep = false } = {}) {
  const where = id ? ` id="${esc(id)}"` : '';
  const named = String(mark == null ? '' : mark).trim();
  const said = String(heading == null ? '' : heading).trim();
  const cls = deep ? 'compass-card compass-card--deep' : 'compass-card';

  return `
<section class="${cls}"${where}>
  <div class="compass-hold">
    ${named ? `<span class="compass-mark">${esc(named)}</span>` : ''}
    ${said ? `<h2>${esc(said)}</h2>` : ''}
    ${body}
  </div>
</section>`;
}

/**
 * The services, as a definition list.
 *
 * A NAME AND WHAT IT MEANS IS A DEFINITION LIST. Twelve structures render
 * the six as tiles, rows, blocks or tabs — boxes containing two bits of
 * text — and the relationship between those two bits is left to the
 * stylesheet. Here it is in the markup.
 *
 * <dfn> MARKS THE TERM. The name is the defining instance of that phrase
 * on this page and the <dd> beside it is its definition, which is the one
 * thing <dfn> is for. It is not decoration: a reader's browser can offer
 * the definition when that term appears again, and nothing else on the
 * page claims to define anything.
 *
 * THE WRAPPING <div> IS ALLOWED INSIDE A <dl> and is what lets one pair be
 * one box. Without it the dt and the dd are separate grid items and the
 * name parts company with its line at the first column break.
 */
function points(rows = []) {
  const items = rows.map(({ service, linked, href }) => {
    const name = esc(service.name);
    const said = esc(service.blurb || '');
    const term = linked
      ? `<dfn><a href="${href}">${name}</a></dfn>`
      : `<dfn>${name}</dfn>`;

    return `
    <div class="compass-point">
      <dt>${term}</dt>
      <dd>${said}</dd>
    </div>`;
  }).join('');

  return `<dl class="compass-points">${items}</dl>`;
}

/**
 * The hours.
 *
 * A PLAIN TABLE, DELIBERATELY, AND NOT A SECOND DEFINITION LIST. The
 * services are a dl because a name and its meaning is a definition; a day
 * and the hours it is open is a row of data, and marking both the same way
 * would make the dl mean nothing in particular.
 *
 *     A TAG USED FOR EVERYTHING MEANS NOTHING. The services list earns
 *     <dl> by not being the only thing wearing it.
 *
 * A CLOSED DAY IS MARKED, NOT OMITTED.
 *
 * NO NOTE AT ALL WHEN THE ANSWER IS ALWAYS — 19 November, Edwin. A site
 * that says it is open 24 hours and then offers to take a message outside
 * opening hours is arguing with itself on the same screen.
 */
function needle({ hours: rows = [] } = {}) {
  const list = (rows || []).filter(Boolean);

  if (!list.length) return '';

  const body = list.map((row) => {
    const shut = !row.open;

    return `<tr><th scope="row">${esc(String(row.day || ''))}</th>`
      + `<td>${shut ? 'Closed' : esc(String(row.open))}</td></tr>`;
  }).join('');

  const note = alwaysOpen(list)
    ? ''
    : '<p class="compass-needle__note">Outside these hours, leave a message '
      + 'and we will come back to you.</p>';

  return `<table class="compass-needle"><tbody>${body}</tbody></table>${note}`;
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
    return `<ul class="compass-onward"><li>Or head back to ${home}.</li></ul>`;
  }

  const label = 'contact' === next
    ? 'get in touch'
    : titleOf(next, { business, services }).toLowerCase();

  return `
<ul class="compass-onward">
  <li><a href="${linkTo(next, depth)}">Next: ${esc(label)}</a></li>
  <li><a href="${linkTo('index', depth)}">Back to the home page</a></li>
</ul>`;
}

/**
 * The bearing: the divider sentence.
 *
 * FULL BLEED AND OUTSIDE THE GRID. It is not a section, so it has no label
 * and no gutter — which is what makes it read as a line drawn across the
 * page rather than as a section with nothing in it.
 *
 * NOTHING AT ALL FOR AN EMPTY LINE, which is how a page with no break copy
 * renders without a band of plum across it.
 */
function bearing({ line = '' } = {}) {
  const text = String(line == null ? '' : line).trim();

  if (!text) return '';

  return `
<div class="compass-bearing">
  <div class="compass-hold"><p>${esc(text)}</p></div>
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

  return `<iframe class="compass-map" title="Map showing ${esc(business.name || '')}"
    loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="${esc(src)}"></iframe>`;
}

/** The postal address, as an <address> — Lantern's lesson, kept. */
function post({ business = {} } = {}) {
  const line = addressLine(business);

  if (!line) return '';

  return `<address class="compass-post">${esc(line)}</address>`;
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
<footer class="compass-foot">
  <div class="compass-hold">
    <div class="compass-foot__set">
      <div>
        <h3>${esc(business.name || '')}</h3>
        ${post({ business })}
        <p><a href="tel:${esc(business.tel || '')}">${esc(business.phone || '')}</a></p>
        ${social ? `<p class="compass-marks">${social}</p>` : ''}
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
    <p class="compass-foot__fine">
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
  rose,
  swing,
  plate,
  card,
  points,
  needle,
  onward,
  bearing,
  map,
  post,
  foot,
  /* `document` IS IN THIS LIST, and Quarry's was not for an hour. The
   * function was written, syntax-checked and unreachable: node --check
   * reads a file, it does not ask whether anything can get at what is in
   * it. pages.js imports it as `wrap`. */
  document,
};
