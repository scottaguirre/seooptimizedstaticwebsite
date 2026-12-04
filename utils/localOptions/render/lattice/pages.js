// utils/localOptions/render/lattice/pages.js
//
// Lattice's eleven pages: home, six services, contact, three legal, 404.
//
// ⚠ EVERY CELL ON A PAGE IS A CHILD OF ONE sheet(), AND THE BORDERS ARE
// WHY.
//
// The sheet draws the right-hand and bottom lines of the whole weave and
// each cell draws its own top and left. Two sheets on one page would each
// draw an outer edge in the middle of the lattice — a doubled line across
// the page at the seam, and a cell below it that does not line up with the
// column above.
//
//     THE SHEET IS NOT A WRAPPER. IT IS HALF OF EVERY LINE IN THE PAGE.
//
// WHICH CELLS ARE WIDE AND WHICH PAIR UP, AND IT IS NOT DECORATION.
//
//   wide    anything that is prose, and the services. A column of 33rem
//           is a measure; half of one is a newspaper, and this structure
//           has no column rule to make that readable.
//   paired  the hours and the address, which are a short table and three
//           lines. Those two are the reason the grid has two columns at
//           all: side by side they are one row of the weave instead of
//           two cells of mostly white space.
//
// AND AN ODD NUMBER OF NARROW CELLS LEAVES A HOLE. A row with one cell in
// it has an empty half with no line down its middle, which on a drawn grid
// reads as a missing square rather than as space. So narrow cells are
// added in pairs or not at all — which is why the contact page's ring is
// wide and the service page's is not.
//
// NO COUNTER ANYWHERE, like Meridian, Kiln, Pennant, Cascade and Compass.
// The spans are a class in the stylesheet; nothing here needs to know what
// number a cell is.
//
// WHAT THIS FILE OWNS AND WHAT IT DOES NOT. It owns the markup of each page
// and the order of the cells on it. It does not own the ring, the two-link
// body cap, the hero rotation, the schema, the canonical, the Search
// Console tags, the legal copy, which services exist or what a page is
// called.
//
//
// ⚠ THE HEADING AND THE PHOTOGRAPH ARE CELLS, AND THEY WERE NOT IN THE
// FIRST VERSION.
//
// Cascade, Compass, Lattice, Tideline and Granary were built in one
// stretch and all five opened with the same five elements: a dark bar, a
// nav strip, the page heading, the photograph, the first section. Five
// different mechanisms and not one of them visible until the reader had
// scrolled past an identical first screen.
//
//     A STRUCTURE THAT ONLY DIFFERS BELOW THE FOLD IS A STRUCTURE
//     NOBODY WILL EVER BE TOLD APART FROM THE OTHERS.
//
// Here the fix is the structure's own: the title and the picture are the
// first ROW of the weave, side by side with a hairline between them, so
// the grid is the first thing on the page rather than the fourth.
//
//   node test-local-options-lattice.js

'use strict';

const {
  esc,
  urlFor,
  linkTo,
  depthOf,
  homeRows,
  inWords,
  SERVICE_COUNT,
  LEGAL_SLUGS,
  PAGE_TITLES,
} = require('../shape');

const {
  MAIN_ID,
  TRADES_ID,
  WHERE_ID,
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
  document: wrap,
} = require('./chrome');

const { contextFor, telFor, homeHeading } = require('../common');
const { richText } = require('../richText');
const { linkHome } = require('../linkHome');
const { localBusiness, serviceNode } = require('../schema');
const { legalSections } = require('../legalText');

/**
 * `{ heading, paragraphs }[]` -> the prose of one page, inside one cell.
 *
 * ONE CELL FOR THE WHOLE STORY, not one per section — which is Pennant's
 * lesson rather than Cascade's. Cascade descends a stair, so a stair of
 * one is a kerb and each section needs its own step. A lattice is a grid
 * of regions, and a region per paragraph is graph paper.
 *
 *     THE UNIT HAS TO MATCH WHAT THE STRUCTURE DOES WITH IT.
 *
 * THE SECTIONS' OWN HEADINGS STAY IN THE CELL as h3s, with their text.
 *
 * THE FIRST PARAGRAPH OF THE FIRST SECTION IS THE OPENER, and only that
 * one.
 *
 * richText, NOT esc — and richText escapes first. An owner editing a live
 * site can put a link in a sentence; see that file for why the order is
 * escape-then-convert rather than allow-some-HTML.
 */
function prose(sections = []) {
  return sections.map((section, i) => {
    const head = section.heading
      ? `<h3 class="lattice-part">${esc(section.heading)}</h3>`
      : '';

    const body = (section.paragraphs || []).map((text, j) => {
      const open = 0 === i && 0 === j ? ' class="lattice-open"' : '';

      return `<p${open}>${richText(text)}</p>`;
    }).join('\n');

    return `${head}\n${body}`;
  }).join('\n');
}

/**
 * selvage + main + foot, the same on all eleven.
 *
 * `depth` DEFAULTS TO THE SLUG'S OWN and is passed explicitly only by
 * 404.html, which needs absolute links — see linkTo() in shape.js.
 *
 * THE SERVICES GO TO BOTH ENDS, from one argument object. A menu given a
 * different list from the footer is a site whose two lists disagree about
 * what it sells; Ledger's menu reached three of the six for a day because
 * the two were built separately.
 */
function shell(ctx, slug, body, depth = depthOf(slug)) {
  return `${selvage({
    business: ctx.business,
    logo: ctx.logo,
    current: slug,
    services: ctx.services,
    depth,
  })}
<main id="${MAIN_ID}">
${body}
</main>
${foot({
    business: ctx.business, services: ctx.services, areas: ctx.areas,
    now: ctx.now, depth,
  })}`;
}

/**
 * A default, not fixed text, and editable — see Ledger's pages.js.
 *
 * WRITTEN TO THE READER, NOT ABOUT THE SITE. The first draft of Anvil's
 * said "All six have a page of their own", which is the exact sentence
 * Edwin struck out on 30 October: "this should be for a customer."
 *
 * `SERVICE_COUNT` THROUGH inWords(), NEVER THE WORD "six" TYPED OUT.
 */
/* THE SENTENCE ABOVE THE SERVICES, AND IT IS NOW ONLY A FALLBACK.
 *
 * The model writes `servicesLede` from 27 November, so this shows on a
 * site built before that and on one whose owner cleared the box.
 *
 * REWRITTEN THE SAME DAY. Fourteen structures printed one identical
 * sentence — "The N jobs this trade is called out for most" — which
 * described the business in the third person, used dispatch language no
 * law firm, dentist or web designer is covered by, and was the same
 * sentence on fourteen layouts built to differ. Six others ended on what
 * changes the price, which lemon law's own rules forbid and which no rule
 * could reach, because a hard-coded string is never shown to the model.
 *
 * THE COUNT COMES FROM THE CONSTANT, never typed out: this very sentence
 * said three while the cap said two for part of 30 October. */
function defaultServicesLede() {
  return `Our work falls into these ${inWords(SERVICE_COUNT)}.`;
}

/** The home page. */
function homePage(ctx, copy = {}) {
  const rows = homeRows(ctx.services, 0);

  const about = (copy.about || []).map(p => `<p>${richText(p)}</p>`).join('\n');

  /* ABSENT IS NOT EMPTY — see Ledger's pages.js for the whole of it.
   * `undefined` means nobody has edited this field and the default stands;
   * an empty string means the owner cleared it on purpose. */
  const lede = undefined === copy.servicesLede
    ? defaultServicesLede()
    : String(copy.servicesLede || '').trim();

  const body = `
${sheet(`
${cell({ heading: '', body: batten({ h1: homeHeading(ctx.business), sub: copy.sub || '' }) })}

${cell({ tag: '', body: warp({ order: ctx.order, slug: 'index', alt: ctx.alt, depth: 0 }), plate: true })}

${cell({ tag: 'About', heading: copy.aboutHeading || '', body: about, wide: true })}

${weft({ line: copy.firstBreak })}

${cell({
    tag: 'Services',
    heading: 'What we do',
    id: TRADES_ID,
    wide: true,
    deep: true,
    body: `${lede ? `<p class="lattice-note">${richText(lede)}</p>` : ''}
      ${mesh(rows)}`,
  })}

${weft({ line: copy.secondBreak })}

${/* THE PAIR THE TWO COLUMNS EXIST FOR. A short table and three lines of
     address, side by side, are one row of the weave instead of two cells
     of mostly white space. */''}
${cell({ tag: 'Hours', heading: 'When we are open', body: hours({ hours: ctx.hours }) })}

${cell({
    tag: 'Address',
    heading: 'Where to find us',
    id: WHERE_ID,
    body: `${post({ business: ctx.business })}${map({ business: ctx.business })}`,
  })}
`)}
`;

  return wrap({
    site: ctx.site,
    slug: 'index',
    title: copy.title || '',
    description: copy.meta || '',
    body: shell(ctx, 'index', body),
    verification: ctx.verification,
    depth: 0,
    jsonld: localBusiness({
      business: ctx.business, site: ctx.site, areas: ctx.areas, hours: ctx.hours,
      cover: ctx.cover,
    }),
  });
}

/**
 * The service page's prose, with the first mention of the business linked
 * home.
 *
 * A WRAPPER PER STRUCTURE AND ONE RULE BEHIND THEM. What "the first
 * mention" means, and what must not be matched inside, lives in
 * linkHome.js alone.
 */
function homeward(html, ctx, depth) {
  return linkHome(html, (ctx.business || {}).name, linkTo('index', depth));
}

/**
 * A service page.
 *
 * THE RATIFIED SHAPE, 27 October, unchanged: the call button above the
 * fold, the problem in their words, what the job involves, what affects the
 * cost, hours and the number again, then the ring sentence.
 *
 * ⚠ THE HOURS AND THE RING ARE THE PAIR HERE, which is the only place in
 * the product those two sit together. A row with one narrow cell in it
 * leaves an empty half with no line down its middle, which on a drawn grid
 * reads as a missing square rather than as space.
 *
 * THE HOURS ARE RENDERED, NOT WRITTEN, on every structure. The prompt's
 * fifth block used to be "Hours, and the area we cover", and it produced
 * the same address, the same four towns and the same opening hours on all
 * six pages.
 */
function servicePage(ctx, service) {
  const depth = depthOf(service.slug);

  const body = `
${sheet(`
${cell({ body: batten({ h1: service.h1 || service.name, sub: service.blurb || '' }) })}

${cell({ body: warp({ order: ctx.order, slug: service.slug, alt: ctx.alt, depth }), plate: true })}

${cell({
    tag: 'The job',
    /* NO HEADING, SO NO LABEL. The h1 in the batten has just said what
     * this page is, and an h2 immediately under it saying the same thing
     * twice is the commonest shape of generated page there is. */
    wide: true,
    body: `${/* THE FIRST MENTION OF THE BUSINESS LINKS HOME — 2 November.
                Nothing is written for it: the copy already names the
                business somewhere, in its own words, in a different place
                on each page, and this marks one of them up. See
                linkHome.js. */''}${homeward(prose(service.sections), ctx, depth)}`,
  })}

${cell({ tag: 'Hours', heading: 'When we are open', body: hours({ hours: ctx.hours }) })}

${cell({
    tag: 'Next',
    heading: 'Where to go next',
    deep: true,
    body: onward({
      order: ctx.order, slug: service.slug,
      business: ctx.business, services: ctx.services, depth,
    }),
  })}
`)}
`;

  const where = [ctx.business.city, ctx.business.state].filter(Boolean).join(', ');

  return wrap({
    site: ctx.site,
    slug: service.slug,
    title: service.title || `${service.name}${where ? ` in ${where}` : ''} | ${ctx.business.name || ''}`,
    description: service.meta || '',
    body: shell(ctx, service.slug, body),
    verification: ctx.verification,
    depth,
    jsonld: serviceNode({ service, business: ctx.business, site: ctx.site }),
  });
}

/**
 * The contact page.
 *
 * THE FORM IS MARKUP ONLY, DELIBERATELY. A static site has no server to
 * receive a submission, and Edwin decided on 26 October not to build one:
 * "don't worry about processing the contact form. Just add it even if it
 * doesnt work. They can add a third party service."
 *
 * SO THE PHONE NUMBER IS BESIDE IT. A visitor who fills the form in and
 * presses Send on an unwired action has reached a dead end; one who sees
 * the number has not.
 *
 * NO FIELDSETS HERE. Cascade groups its fields and is right to; a second
 * structure doing the same thing is a second structure with Cascade's
 * markup, which is the one thing a fifteenth layout may not be.
 *
 * THE FIELD IDS ARE LATTICE'S OWN: lan/lap/lae/lam. Ledger n/p/e/m, Beacon
 * bn/..., Anvil an/..., Quarry qn/..., Harbor hn/..., Atlas mn/...,
 * Orchard on/..., Forge fn/..., Lantern ln/..., Meridian mdn/..., Kiln
 * kn/..., Pennant pn/..., Cascade cn/..., Compass csn/....
 */
function contactPage(ctx, copy = {}) {
  const b = ctx.business;
  const tel = esc(b.tel || '');
  const phone = esc(b.phone || '');
  const email = b.email || (b.domain ? `hello@${b.domain}` : '');
  const depth = depthOf('contact');

  const ready = (copy.ready || [
    'Which fixture, and which room',
    'How long it has been doing it',
    'Whether anything is actively leaking right now',
    'Roughly how old the house is',
  ]).map(item => `<li>${esc(item)}</li>`).join('');

  const body = `
${sheet(`
${cell({ body: batten({ h1: copy.h1 || `Contact ${b.name || ''}`.trim(), sub: copy.sub || '' }) })}

${cell({ body: warp({ order: ctx.order, slug: 'contact', alt: ctx.alt, depth }), plate: true })}

${/* THE PAIR AT THE TOP OF THIS PAGE. The form and the list of things to
     have ready are read together — one is what to write, the other is
     what to write in it — and on a drawn grid they are one row. */''}
${cell({
    tag: 'Message',
    heading: 'Send a message',
    body: `
      <form class="lattice-form" action="REPLACE_WITH_YOUR_FORM_ENDPOINT" method="post">
        <label for="lan">Your name</label><input id="lan" name="name" type="text" autocomplete="name">
        <label for="lap">Phone</label><input id="lap" name="phone" type="tel" autocomplete="tel">
        <label for="lae">Email</label><input id="lae" name="email" type="email" autocomplete="email">
        <label for="lam">What is happening?</label><textarea id="lam" name="message"></textarea>
        <button type="submit">Send</button>
        <p class="lattice-note">Prefer to talk? Call
          <a href="tel:${tel}">${phone}</a>${email ? ` or email
          <a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}.</p>
      </form>`,
  })}

${cell({
    tag: 'Before you call',
    heading: 'What to have ready',
    deep: true,
    body: `<ul>${ready}</ul>`,
  })}

${cell({ tag: 'Hours', heading: 'When we are open', body: hours({ hours: ctx.hours }) })}

${cell({
    tag: 'Address',
    heading: 'Where to find us',
    id: WHERE_ID,
    body: `${post({ business: b })}${map({ business: b })}`,
  })}

${/* WIDE, BECAUSE IT IS THE FIFTH NARROW CELL AND FIVE IS ODD. A row with
     one cell in it leaves an empty half with no line down its middle. */''}
${cell({
    tag: 'Next',
    heading: 'Where to go next',
    wide: true,
    body: onward({
      order: ctx.order, slug: 'contact',
      business: b, services: ctx.services, depth,
    }),
  })}
`)}
`;

  const where = [b.city, b.state].filter(Boolean).join(', ');

  return wrap({
    site: ctx.site,
    slug: 'contact',
    title: copy.title || `Contact ${b.name || ''}${where ? ` | ${where}` : ''}`,
    description: copy.meta
      || `Contact ${b.name || ''}${where ? ` in ${where}` : ''}.${phone ? ` Call ${b.phone},` : ''} or send a message and we will come back to you.`,
    body: shell(ctx, 'contact', body),
    verification: ctx.verification,
    depth,
  });
}

/**
 * One legal page.
 *
 * NO PHOTOGRAPH AND NO SCHEMA. It is outside the ring, it carries no
 * picture, and a privacy policy marked up as a Service would be a lie told
 * in JSON.
 */
function legalPage(ctx, slug) {
  const sections = legalSections(ctx.business)[slug] || [];
  const heading = PAGE_TITLES[slug] || slug;
  const where = [ctx.business.city, ctx.business.state].filter(Boolean).join(', ');

  const body = `
${sheet(`
${cell({ body: batten({ h1: heading }), wide: true })}

${cell({ tag: 'Terms', body: prose(sections), wide: true })}
`)}`;

  return wrap({
    site: ctx.site,
    slug,
    title: `${heading} | ${ctx.business.name || ''}`,
    description: `${heading} for ${ctx.business.name || ''}${where ? ` in ${where}` : ''}.`,
    body: shell(ctx, slug, body),
    verification: ctx.verification,
    depth: depthOf(slug),
  });
}

/**
 * The 404.
 *
 * CANONICAL POINTS AT THE HOME PAGE, not at the missing URL. A 404 that
 * declares itself canonical is a 404 asking to be indexed.
 */
function notFoundPage(ctx) {
  const body = `
${sheet(`
${cell({ body: batten({ h1: 'That page is not here' }), wide: true })}

${cell({
    tag: 'Try',
    wide: true,
    body: `<p>The <a href="${linkTo('index', null)}">home page</a>${
  ctx.business.phone ? ', or the number at the top' : ''}.</p>`,
  })}
`)}`;

  return wrap({
    site: ctx.site,
    slug: 'index',
    title: `Page not found | ${ctx.business.name || ''}`,
    description: 'That page is not here.',
    /* ABSOLUTE LINKS, ALONE AMONG THE FIFTEEN. The server returns this
     * page for whatever URL was missing, so the browser's idea of "where
     * this page is" is the URL that did not exist — `../` would climb from
     * somewhere nobody chose. linkTo()/assetTo() take null to mean that. */
    body: shell(ctx, '404', body, null),
    verification: ctx.verification,
    depth: null,
    head: '\n<meta name="robots" content="noindex">',
  });
}

module.exports = {
  prose,
  defaultServicesLede,
  contextFor,
  telFor,
  homePage,
  servicePage,
  contactPage,
  legalPage,
  notFoundPage,
  LEGAL_SLUGS,
  urlFor,
};
