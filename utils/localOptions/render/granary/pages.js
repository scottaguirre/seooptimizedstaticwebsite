// utils/localOptions/render/granary/pages.js
//
// Granary's eleven pages: home, six services, contact, three legal, 404.
//
// ⚠ EVERY SECTION DECLARES WHICH WIDTH IT WANTS, AND THAT IS THE WHOLE
// STRUCTURE.
//
// The silhouette is the sequence of widths down the page. A page where
// every section asked for the same one would render perfectly and be a
// centred stack — which is Meridian with the text moved.
//
//   wide   the services, and only the services. Three bins to a row is
//          the swell.
//   list   the page heading and the lists, which need more than the
//          reading measure and less than the swell.
//   read   the prose, at 34rem, which is the narrowest prose measure in
//          the whole set. Centred paragraphs are slower to read than
//          ragged ones, and a short line is what keeps the next line
//          starting near where the last one ended.
//   pinch  the dividers, at 26rem, which is the waist.
//
//     THE WIDTHS ARE A SEQUENCE, NOT A SETTING. read, pinch, wide,
//     pinch, read, read is a shape; read six times is a column.
//
// NO COUNTER ANYWHERE, like Meridian, Kiln, Pennant, Cascade, Compass,
// Lattice and Tideline. Which width a section gets is an argument, not a
// position.
//
// WHAT THIS FILE OWNS AND WHAT IT DOES NOT. It owns the markup of each page
// and the order and width of the sections on it. It does not own the ring,
// the two-link body cap, the hero rotation, the schema, the canonical, the
// Search Console tags, the legal copy, which services exist or what a page
// is called.
//
//
// ⚠ ITS OPENING IS ITS OWN, AND IT WAS NOT — 21 November.
//
// test-local-options-openings.js compares the SHAPE of every structure's
// first screen with the vocabulary stripped out, and found five of the
// seventeen opening identically: a menu, a title in a header, then a
// full-bleed photograph. Atlas, Forge, Kiln, Pennant and Granary.
//
//     A STRUCTURE THAT ONLY DIFFERS BELOW THE FOLD IS A STRUCTURE
//     NOBODY WILL EVER BE TOLD APART FROM THE OTHERS.
//
// Atlas keeps that opening, being the one that had it first. This one
// moved, and into its own idea rather than into a different order for
// the sake of it: the title and the picture are the first centred bay,
// so the page opens on the silhouette instead of on a full-bleed band
// that has no width of its own.
//
//   node test-local-options-granary.js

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
  document: wrap,
} = require('./chrome');

const { contextFor, telFor, homeHeading } = require('../common');
const { richText } = require('../richText');
const { linkHome } = require('../linkHome');
const { localBusiness, serviceNode } = require('../schema');
const { legalSections } = require('../legalText');

/**
 * `{ heading, paragraphs }[]` -> the prose of one page.
 *
 * ONE SECTION FOR THE WHOLE STORY, at the reading measure. Five separate
 * centred blocks each two lines long would make the silhouette flutter
 * rather than swell, and the widths would stop meaning anything.
 *
 * THE SECTIONS' OWN HEADINGS STAY IN THE READING as h3s. They get no
 * yardstick: a short centred rule under every sub-heading as well as
 * every heading would be eight rules on a page that has four sections.
 *
 * THE FIRST PARAGRAPH OF THE FIRST SECTION IS THE OPENER, and only that
 * one.
 *
 * richText, NOT esc — and richText escapes first. An owner editing a live
 * site can put a link in a sentence; see that file for why the order is
 * escape-then-convert rather than allow-some-HTML.
 */
function prose(sections = []) {
  return sections.map((part, i) => {
    const head = part.heading
      ? `<h3 class="granary-part">${esc(part.heading)}</h3>`
      : '';

    const body = (part.paragraphs || []).map((text, j) => {
      const open = 0 === i && 0 === j ? ' class="granary-open"' : '';

      return `<p${open}>${richText(text)}</p>`;
    }).join('\n');

    return `${head}\n${body}`;
  }).join('\n');
}

/**
 * gate + main + foot, the same on all eleven.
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
  return `${gate({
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
  return `Everything we do falls under one of these ${inWords(SERVICE_COUNT)}.`;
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
${floorShot({ order: ctx.order, slug: 'index', alt: ctx.alt, depth: 0 })}

${section({ kind: 'list', body: loft({ h1: homeHeading(ctx.business), sub: copy.sub || '' }) })}

${section({ kind: 'read', tag: 'About', heading: copy.aboutHeading || '', body: about })}

${sack({ line: copy.firstBreak })}

${section({
    kind: 'wide',
    tag: 'Services',
    heading: 'What we do',
    id: TRADES_ID,
    deep: true,
    body: `${lede ? `<p class="granary-aside">${richText(lede)}</p>` : ''}
      ${bins(rows)}`,
  })}

${sack({ line: copy.secondBreak })}

${section({ kind: 'read', tag: 'Hours', heading: 'When we are open', body: hours({ hours: ctx.hours }) })}

${section({
    kind: 'list',
    tag: 'Address',
    heading: 'Where to find us',
    id: WHERE_ID,
    body: `${post({ business: ctx.business })}${map({ business: ctx.business })}`,
  })}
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
 * THE HOURS ARE RENDERED, NOT WRITTEN, on every structure. The prompt's
 * fifth block used to be "Hours, and the area we cover", and it produced
 * the same address, the same four towns and the same opening hours on all
 * six pages.
 */
function servicePage(ctx, service) {
  const depth = depthOf(service.slug);

  const body = `
${floorShot({ order: ctx.order, slug: service.slug, alt: ctx.alt, depth })}

${section({ kind: 'list', body: loft({ h1: service.h1 || service.name, sub: service.blurb || '' }) })}

${section({
    kind: 'read',
    tag: 'The job',
    /* NO HEADING. The h1 in the loft has just said what this page is, and
     * an h2 immediately under it saying the same thing twice is the
     * commonest shape of generated page there is. */
    body: `${/* THE FIRST MENTION OF THE BUSINESS LINKS HOME — 2 November.
                Nothing is written for it: the copy already names the
                business somewhere, in its own words, in a different place
                on each page, and this marks one of them up. See
                linkHome.js. */''}${homeward(prose(service.sections), ctx, depth)}`,
  })}

${section({ kind: 'read', tag: 'Hours', heading: 'When we are open', body: hours({ hours: ctx.hours }) })}

${section({
    kind: 'pinch',
    tag: 'Next',
    heading: 'Where to go next',
    deep: true,
    body: onward({
      order: ctx.order, slug: service.slug,
      business: ctx.business, services: ctx.services, depth,
    }),
  })}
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
 * markup, which is the one thing a seventeenth layout may not be.
 *
 * THE FIELD IDS ARE GRANARY'S OWN: grn/grp/gre/grm. Ledger n/p/e/m,
 * Beacon bn/..., Anvil an/..., Quarry qn/..., Harbor hn/..., Atlas
 * mn/..., Orchard on/..., Forge fn/..., Lantern ln/..., Meridian
 * mdn/..., Kiln kn/..., Pennant pn/..., Cascade cn/..., Compass csn/...,
 * Lattice lan/..., Tideline tdn/....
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
${floorShot({ order: ctx.order, slug: 'contact', alt: ctx.alt, depth })}

${section({ kind: 'list', body: loft({ h1: copy.h1 || `Contact ${b.name || ''}`.trim(), sub: copy.sub || '' }) })}

${section({
    kind: 'read',
    tag: 'Message',
    heading: 'Send a message',
    body: `
      <form class="granary-form" action="REPLACE_WITH_YOUR_FORM_ENDPOINT" method="post">
        <label for="grn">Your name</label><input id="grn" name="name" type="text" autocomplete="name">
        <label for="grp">Phone</label><input id="grp" name="phone" type="tel" autocomplete="tel">
        <label for="gre">Email</label><input id="gre" name="email" type="email" autocomplete="email">
        <label for="grm">What is happening?</label><textarea id="grm" name="message"></textarea>
        <button type="submit">Send</button>
        <p class="granary-aside">Prefer to talk? Call
          <a href="tel:${tel}">${phone}</a>${email ? ` or email
          <a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}.</p>
      </form>`,
  })}

${section({
    kind: 'list',
    tag: 'Before you call',
    heading: 'What to have ready',
    deep: true,
    body: `<ul class="granary-ready">${ready}</ul>`,
  })}

${section({ kind: 'read', tag: 'Hours', heading: 'When we are open', body: hours({ hours: ctx.hours }) })}

${section({
    kind: 'list',
    tag: 'Address',
    heading: 'Where to find us',
    id: WHERE_ID,
    body: `${post({ business: b })}${map({ business: b })}`,
  })}

${section({
    kind: 'pinch',
    tag: 'Next',
    heading: 'Where to go next',
    body: onward({
      order: ctx.order, slug: 'contact',
      business: b, services: ctx.services, depth,
    }),
  })}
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
${loft({ h1: heading })}

${section({ kind: 'read', tag: 'Terms', body: prose(sections) })}`;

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
${loft({ h1: 'That page is not here' })}

${section({
    kind: 'pinch',
    tag: 'Try',
    body: `<p>The <a href="${linkTo('index', null)}">home page</a>${
  ctx.business.phone ? ', or the number at the top' : ''}.</p>`,
  })}`;

  return wrap({
    site: ctx.site,
    slug: 'index',
    title: `Page not found | ${ctx.business.name || ''}`,
    description: 'That page is not here.',
    /* ABSOLUTE LINKS, ALONE AMONG THE SEVENTEEN. The server returns this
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
