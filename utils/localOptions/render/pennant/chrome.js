// utils/localOptions/render/pennant/chrome.js
//
// Pennant's furniture: crest, banner, shot, split, tabs, clock, streamer,
// anchor.
//
// THE TWELFTH STRUCTURE, AND THE FIRST THAT SETS ITS BODY IN TWO COLUMNS.
//
// Every one of the eleven before it sets its prose in a single column.
// Harbor and Atlas put a fixed rail BESIDE the reading, but the reading is
// one column; Meridian narrows that column and leaves the sides empty.
// This is the only structure where a paragraph can end at the bottom of
// the screen and carry on at the top.
//
//     COLUMNS ARE A READING SHAPE, NOT A PAGE SHAPE, and nothing else
//     here has one.
//
// THE HEADING AND THE KICKER STAY OUT OF THE FLOW, which is the one thing
// a two-column setting must get right. A heading inside the column flow
// gets stranded at the foot of column one with its paragraph at the top of
// column two — so split() puts them above `.pennant-flow` and only the
// prose goes in it.
//
// DIFFERENT TAGS, AND ALL THREE EARN THEIR PLACE BECAUSE OF THE NARROW
// MEASURE — Edwin, 20 November:
//
//   abbr   the hours column is about twelve characters wide in a column,
//          so the days are abbreviated with the full word in the title
//   wbr    a browser will not break inside a hyphenated word, so a name
//          like "Air-conditioning repair" overflows a 290-pixel column
//   tfoot  the note under the hours is a footer row of that table
//
//     A TAG CHOSEN ONLY TO BE DIFFERENT IS WORSE MARKUP WEARING A
//     DISGUISE. These three are solutions to this layout's own problems,
//     which is the only honest way to take that instruction.
//
// AND THE CLASS VOCABULARY IS A FLAG-MAKER'S: crest, badge, trail, banner,
// shot, split, tabs, clock, streamer, locale, slip, anchor.
//
// WHAT IS ITS OWN AND WHAT IS SHARED
//
// Every class here begins `.pennant-` and every custom property `--pn-`.
// The eleven other prefixes appear nowhere. All twelve are served as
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

/* PENNANT'S OWN IDS.
 *
 * Taken already: main/services/visit, content/trades/whereabouts,
 * page/work/findus, read/index/yard, here/offer/reach, text/list/place,
 * story/grove/nearby, heat/works/located, glow/craft/corner,
 * leaf/register/bearing, course/trades-wall/site-plan.
 *
 * CHECKED AGAINST THE RENDERED HTML OF ALL ELEVEN, not against what they
 * export — Ledger exports nothing and writes its ids inline, which is how
 * Quarry's WHERE_ID came to be Ledger's for three weeks. */
const MAIN_ID = 'front';
const TRADES_ID = 'lineup';
const WHERE_ID = 'postmark';

/**
 * Break opportunities inside a hyphenated service name.
 *
 * ⚠ THIS COMMENT USED TO REASON FROM THE WRONG FIELD, and the test I wrote
 * to prove the tag worked is what caught it — 20 November.
 *
 * It said: "garbage-disposal-repair is twenty-three characters with no
 * space in it, so it overflows a narrow column". That string is the SLUG.
 * The thing printed in a tab is service.name, which generate.js takes from
 * the model and which reads "garbage disposal repair", with spaces a
 * browser is happy to break on.
 *
 *     A TAG JUSTIFIED BY A FIELD THE TEMPLATE DOES NOT PRINT IS A TAG
 *     CHOSEN TO BE DIFFERENT, which is the thing the header of this file
 *     says is worse markup wearing a disguise.
 *
 * SO HERE IS THE HONEST VERSION. Hyphenated names do occur — "Re-piping",
 * "Air-conditioning repair", "24-hour emergency service" are all names the
 * model returns — and a browser will not break on a hyphen inside a word.
 * In a 290-pixel column that is a real overflow, just an occasional one
 * rather than the universal one the old note claimed.
 *
 * AND IT IS NOT THE WHOLE ANSWER. A single long unhyphenated word has no
 * break opportunity at all and <wbr> cannot give it one; overflow-wrap on
 * .pennant-tab h3 and on h1 covers that case, and the two together are
 * what the narrow measure actually needs.
 *
 * ESCAPED FIRST, THEN SPLIT. The name is customer data; splitting an
 * unescaped string and joining it with markup would be an injection with
 * extra steps.
 */
function breakable(name) {
  return esc(String(name || '')).split('-').join('-<wbr>');
}

/**
 * The crest: name, number, and the six services under it.
 */
function crest({ business = {}, logo = '', current = '', services = [], depth = 0 } = {}) {
  /* RE-BASED FOR DEPTH, like every other asset. A relative path that is not
   * re-based is correct at the root and wrong everywhere else. */
  const src = logo && !/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(logo) && !logo.startsWith('/')
    ? assetTo(logo, depth)
    : logo;

  const badge = logo
    ? `<img src="${esc(src)}" alt="${esc(business.name || '')}">`
    : esc(business.name || initials(business.name));

  const here = slug => (current === slug ? ' aria-current="page"' : '');

  const work = services
    .map(s => `<li><a href="${linkTo(s.slug, depth)}"${here(s.slug)}>${esc(s.name)}</a></li>`)
    .join('');

  return `
<a class="pennant-leap" href="#${MAIN_ID}">Skip to content</a>
<header class="pennant-crest">
  <div class="pennant-sheet pennant-crest__line">
    <a class="pennant-badge" href="${linkTo('index', depth)}">${badge}</a>
    <a class="pennant-call" href="tel:${esc(business.tel || '')}">
      <span>Call</span>${esc(business.phone || '')}</a>
  </div>
  <nav class="pennant-trail" aria-label="Main"><div class="pennant-sheet">
    <ul>
      <li><a href="${linkTo('index', depth)}"${here('index')}>Home</a></li>
      ${work}
      <li><a href="${linkTo('contact', depth)}"${here('contact')}>Contact</a></li>
    </ul>
  </div></nav>
</header>`;
}

/**
 * The banner: the poster masthead.
 *
 * FULL WIDTH AND UPPERCASE, with a heavy rule under it — the one place on
 * the page that behaves like a front page rather than a website. The
 * columns start beneath it, which is the whole shape.
 *
 * ⚠ `under` IS THE PHOTOGRAPH, INSIDE THE MASTHEAD AND ABOVE ITS RULE,
 * which is where a front page puts one. It used to be a separate
 * full-bleed figure below — and that opening turned out to be the same
 * shape as Atlas's, Forge's, Kiln's and Granary's. See
 * test-local-options-openings.js.
 */
function banner({ h1 = '', sub = '', under = '' } = {}) {
  const said = String(sub == null ? '' : sub).trim();

  return `
<header class="pennant-banner">
  <div class="pennant-sheet">
    <h1>${esc(h1)}</h1>
    ${said ? `<p>${esc(said)}</p>` : ''}
  </div>
  ${under}
</header>`;
}

/**
 * The shot: the photograph, full width under the banner.
 *
 * NOTHING AT ALL WITHOUT ONE. No H1 lives in here, so a page outside the
 * hero rotation goes from the banner straight to the first split.
 */
function shot({ order = [], slug = '', alt = {}, depth = 0 } = {}) {
  const n = heroFor(order, slug);

  if (!n) return '';

  return `
<figure class="pennant-shot">
  <img src="${assetTo(`assets/hero-${n}.webp`, depth)}"
       width="1600" height="900" alt="${esc(alt[n] || '')}"
       loading="eager" fetchpriority="high" decoding="async">
</figure>`;
}

/**
 * A split: one section, with its prose set in columns.
 *
 * ⚠ ONLY `body` GOES IN THE FLOW. The kicker and the heading sit above it,
 * full width — because a heading inside a column flow is stranded at the
 * foot of column one with its paragraph at the top of column two, which is
 * the single thing a two-column setting must never do.
 *
 * `flow: false` FOR THE BLOCKS THAT ARE NOT PROSE. The services strip, the
 * hours table and the map are each one object; splitting a table down the
 * middle of a page is not a layout, it is a bug with a stylesheet.
 */
function split({ kicker = '', heading = '', id = '', body = '', navy = false, flow = true } = {}) {
  const where = id ? ` id="${esc(id)}"` : '';
  const over = String(kicker == null ? '' : kicker).trim();
  const said = String(heading == null ? '' : heading).trim();
  const cls = navy ? 'pennant-split pennant-split--navy' : 'pennant-split';

  return `
<section class="${cls}"${where}>
  <div class="pennant-sheet">
    ${over ? `<span class="pennant-split__kicker">${esc(over)}</span>` : ''}
    ${said ? `<h2>${esc(said)}</h2>` : ''}
    ${flow ? `<div class="pennant-flow">${body}</div>` : body}
  </div>
</section>`;
}

/**
 * The services, as a strip of tabs cut on a slant.
 *
 * THE CUT IS A clip-path AND IT IS THE STRUCTURE. At 0 these are Beacon's
 * tiles; at 14px they are flags on a line.
 *
 * THE NAME CARRIES <wbr>, for the reason breakable() records: in a column
 * about twenty characters wide, a twenty-three character hyphenated name
 * with no break opportunity overflows the measure.
 */
function tabs(rows = []) {
  const items = rows.map(({ service, linked, href }) => {
    const name = breakable(service.name);
    const said = esc(service.blurb || '');

    return `
    <li class="pennant-tab">
      <h3>${linked ? `<a href="${href}">${name}</a>` : name}</h3>
      <p>${said}</p>
    </li>`;
  }).join('');

  return `<ul class="pennant-tabs">${items}</ul>`;
}

/**
 * The hours, as a table with abbreviated days and a footer note.
 *
 * <abbr> BECAUSE THE COLUMN IS NARROW. "Wednesday" is nine characters in a
 * column that holds about twelve, so the day is abbreviated and the full
 * word is in the title where a reader can reach it and a screen reader
 * reads it.
 *
 *     THE ABBREVIATION IS THE FIRST THREE LETTERS AND NOTHING CLEVERER.
 *     "Tues" and "Thurs" are a convention nobody agrees on, and a
 *     three-letter cut is the one that cannot be wrong.
 *
 * <tfoot> FOR THE NOTE, because it is a footer row of this table rather
 * than a paragraph that happens to follow one. Eleven structures put it
 * outside; this is the only one whose table has a foot.
 *
 * A CLOSED DAY IS MARKED, NOT OMITTED.
 *
 * NO NOTE AT ALL WHEN THE ANSWER IS ALWAYS — 19 November, Edwin. A site
 * that says it is open 24 hours and then offers to take a message outside
 * opening hours is arguing with itself on the same screen.
 */
function clock({ hours: rows = [] } = {}) {
  const list = (rows || []).filter(Boolean);

  if (!list.length) return '';

  const body = list.map((row) => {
    const day = String(row.day || '');
    const short = day.slice(0, 3);
    const shut = !row.open;

    return `<tr><th scope="row"><abbr title="${esc(day)}">${esc(short)}</abbr></th>`
      + `<td>${shut ? 'Closed' : esc(String(row.open))}</td></tr>`;
  }).join('');

  /* ⚠ NO "WE" IN IT, AND THAT IS THIS STRUCTURE'S RULE RATHER THAN A
   * PREFERENCE. prompt-pennant.js forbids the words we, us and our
   * anywhere on the page, because the voice is REPORTED — the page is
   * written about the trade from the outside.
   *
   * ELEVEN STRUCTURES SAY "leave a message and we will come back to you"
   * HERE AND ALL ELEVEN ARE RIGHT TO. This one cannot, and the first
   * draft did, which is a prompt and a renderer arguing on the same
   * screen: the model is told not to write a word that the markup around
   * it then prints three times.
   *
   *     A RULE THE PROMPT ENFORCES AND THE TEMPLATE BREAKS IS NOT A
   *     RULE. IT IS A STYLE THE COPY HAPPENS TO FOLLOW.
   *
   * Found by looking at the rendered page, not by any test — the same way
   * every layout before this one gave something up. */
  const note = alwaysOpen(list)
    ? ''
    : '<tfoot><tr><td colspan="2">Messages left outside these hours are '
      + 'answered the next working day.</td></tr></tfoot>';

  return `<table class="pennant-clock"><tbody>${body}</tbody>${note}</table>`;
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
    return `<ul class="pennant-onward"><li>Or head back to ${home}.</li></ul>`;
  }

  const label = 'contact' === next
    ? 'get in touch'
    : titleOf(next, { business, services }).toLowerCase();

  return `
<ul class="pennant-onward">
  <li><a href="${linkTo(next, depth)}">Next: ${esc(label)}</a></li>
  <li><a href="${linkTo('index', depth)}">Back to the home page</a></li>
</ul>`;
}

/**
 * The streamer: the divider sentence, in the flag colour.
 *
 * NOTHING AT ALL FOR AN EMPTY LINE, which is how a page with no break copy
 * renders without a band of red across it.
 */
function streamer({ line = '' } = {}) {
  const text = String(line == null ? '' : line).trim();

  if (!text) return '';

  return `
<div class="pennant-streamer">
  <div class="pennant-sheet"><p>${esc(text)}</p></div>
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
function locale({ business = {} } = {}) {
  const where = addressQuery(business);

  if (!where) return '';

  const src = `https://www.google.com/maps?q=${encodeURIComponent(where)}&z=15&output=embed`;

  return `<iframe class="pennant-locale" title="Map showing ${esc(business.name || '')}"
    loading="lazy" referrerpolicy="no-referrer-when-downgrade"
    src="${esc(src)}"></iframe>`;
}

/** The postal address, as an <address> — Lantern's lesson, kept. */
function post({ business = {} } = {}) {
  const line = addressLine(business);

  if (!line) return '';

  return `<address class="pennant-post">${esc(line)}</address>`;
}

/**
 * The anchor: the footer.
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
function anchor({ business = {}, services = [], areas = [], now = new Date(), depth = 0 } = {}) {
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
<footer class="pennant-anchor">
  <div class="pennant-sheet">
    <div class="pennant-anchor__set">
      <div>
        <h3>${esc(business.name || '')}</h3>
        ${post({ business })}
        <p><a href="tel:${esc(business.tel || '')}">${esc(business.phone || '')}</a></p>
        ${social ? `<p class="pennant-marks">${social}</p>` : ''}
      </div>
      <div>
        <h3>The work</h3>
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
    <p class="pennant-anchor__fine">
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
  breakable,
  crest,
  banner,
  shot,
  split,
  tabs,
  clock,
  onward,
  streamer,
  locale,
  post,
  anchor,
  /* `document` IS IN THIS LIST, and Quarry's was not for an hour. The
   * function was written, syntax-checked and unreachable: node --check
   * reads a file, it does not ask whether anything can get at what is in
   * it. pages.js imports it as `wrap`. */
  document,
};
