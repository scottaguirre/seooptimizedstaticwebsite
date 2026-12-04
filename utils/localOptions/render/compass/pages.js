// utils/localOptions/render/compass/pages.js
//
// Compass's eleven pages: home, six services, contact, three legal, 404.
//
// EVERY SECTION CARRIES A LABEL, AND THAT IS THE STRUCTURE'S ONE
// OBLIGATION.
//
// The gutter is a fixed track, so an unlabelled card still lines up with
// the labelled ones — but a page of labelled sections with one blank
// gutter in the middle of it reads as a label that failed to load rather
// than as a section that does not need one.
//
//     THE LABEL IS NOT A KICKER. It is the only name this section has,
//     because there is no heading above it anywhere on the page.
//
// So every card() call here passes a mark, including the ones whose
// equivalent in the other thirteen structures passes nothing.
//
// ⚠ EXCEPT THE SERVICE PAGE'S PROSE, and that exception is the reason this
// note exists. The body of a service page is three or four sections the
// model wrote, and two of them have no heading of their own — the first
// one never does. Inventing a gutter label for those would be writing
// copy in a renderer.
//
//     A RENDERER THAT INVENTS A LABEL IS A RENDERER WRITING COPY. The
//     prose sections get one card with one label, not one each.
//
// NO COUNTER ANYWHERE, like Meridian, Kiln, Pennant and Cascade. The
// gutter is a grid track in the stylesheet; nothing here needs to know
// what number a section is.
//
// WHAT THIS FILE OWNS AND WHAT IT DOES NOT. It owns the markup of each page
// and the order of the cards on it. It does not own the ring, the two-link
// body cap, the hero rotation, the schema, the canonical, the Search
// Console tags, the legal copy, which services exist or what a page is
// called.
//
//
// ⚠ THE HEADING IS INSIDE A LABELLED CARD, AND IT WAS NOT IN THE FIRST
// VERSION.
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
// Here the fix is the structure's own: the title and the picture sit in
// a card of their own with a label turned on its side beside them, so
// the gutter — the whole point of this layout — is running before the
// reader has met a single section.
//
// AND THE PHOTOGRAPH IS NO LONGER FULL BLEED. It is inside the card's
// content column, which is what puts it beside the gutter rather than
// across it.
//
//   node test-local-options-compass.js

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
 * ⚠ THE SECTIONS' OWN HEADINGS STAY AS HEADINGS, IN THE FLOW. This
 * structure moves the SECTION label into the gutter; it does not move the
 * model's sub-headings there, and the difference matters.
 *
 * The gutter label names what a card IS — About, Services, Hours. A
 * service page's prose has three or four parts with names like "What the
 * job involves", which are not labels for a card, they are headings inside
 * one. Rotating those into a 2.6rem gutter would set a six-word heading
 * vertically and wrap it into three vertical lines.
 *
 *     A LABEL IS ONE OR TWO WORDS BY DEFINITION, BECAUSE IT HAS TO FIT
 *     TURNED ON ITS SIDE. Anything longer is a heading and belongs in
 *     the measure with the text.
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
      ? `<h3 class="compass-part">${esc(section.heading)}</h3>`
      : '';

    const body = (section.paragraphs || []).map((text, j) => {
      const first = 0 === i && 0 === j ? ' class="compass-first"' : '';

      return `<p${first}>${richText(text)}</p>`;
    }).join('\n');

    return `${head}\n${body}`;
  }).join('\n');
}

/**
 * rose + main + foot, the same on all eleven.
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
  return `${rose({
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
  return `Start here. Each of the ${inWords(SERVICE_COUNT)} sets out a kind of work we take on.`;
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
${card({
    mark: 'Overview',
    body: `${swing({ h1: homeHeading(ctx.business), sub: copy.sub || '' })}
      ${plate({ order: ctx.order, slug: 'index', alt: ctx.alt, depth: 0 })}`,
  })}

${card({ mark: 'About', heading: copy.aboutHeading || '', body: about })}

${bearing({ line: copy.firstBreak })}

${card({
    mark: 'Services',
    heading: 'What we do',
    id: TRADES_ID,
    deep: true,
    body: `${lede ? `<p class="compass-aside">${richText(lede)}</p>` : ''}
      ${points(rows)}`,
  })}

${bearing({ line: copy.secondBreak })}

${card({ mark: 'Hours', heading: 'When we are open', body: needle({ hours: ctx.hours }) })}

${card({
    mark: 'Address',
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
 * THE PROSE IS ONE CARD WITH ONE LABEL — see prose() above. The model's own
 * sub-headings stay in the measure as h3s; only the card gets a gutter.
 *
 * THE HOURS ARE RENDERED, NOT WRITTEN, on every structure. The prompt's
 * fifth block used to be "Hours, and the area we cover", and it produced
 * the same address, the same four towns and the same opening hours on all
 * six pages.
 */
function servicePage(ctx, service) {
  const depth = depthOf(service.slug);

  const body = `
${card({
    mark: 'Overview',
    body: `${swing({ h1: service.h1 || service.name, sub: service.blurb || '' })}
      ${plate({ order: ctx.order, slug: service.slug, alt: ctx.alt, depth })}`,
  })}

${card({
    mark: 'The job',
    /* NO HEADING. The h1 in the swing has just said what this page is, and
     * an h2 immediately under it saying the same thing twice is the
     * commonest shape of generated page there is. The gutter label is the
     * name this card needs. */
    body: `${/* THE FIRST MENTION OF THE BUSINESS LINKS HOME — 2 November.
                Nothing is written for it: the copy already names the
                business somewhere, in its own words, in a different place
                on each page, and this marks one of them up. See
                linkHome.js. */''}${homeward(prose(service.sections), ctx, depth)}`,
  })}

${card({ mark: 'Hours', heading: 'When we are open', body: needle({ hours: ctx.hours }) })}

${card({
    mark: 'Next',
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
 * markup, which is the one thing a fourteenth layout may not be.
 *
 * THE FIELD IDS ARE COMPASS'S OWN: csn/csp/cse/csm. Ledger n/p/e/m, Beacon
 * bn/..., Anvil an/..., Quarry qn/..., Harbor hn/..., Atlas mn/...,
 * Orchard on/..., Forge fn/..., Lantern ln/..., Meridian mdn/..., Kiln
 * kn/..., Pennant pn/..., Cascade cn/....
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
${card({
    mark: 'Overview',
    body: `${swing({ h1: copy.h1 || `Contact ${b.name || ''}`.trim(), sub: copy.sub || '' })}
      ${plate({ order: ctx.order, slug: 'contact', alt: ctx.alt, depth })}`,
  })}

${card({
    mark: 'Message',
    heading: 'Send a message',
    body: `
      <form class="compass-slip" action="REPLACE_WITH_YOUR_FORM_ENDPOINT" method="post">
        <label for="csn">Your name</label><input id="csn" name="name" type="text" autocomplete="name">
        <label for="csp">Phone</label><input id="csp" name="phone" type="tel" autocomplete="tel">
        <label for="cse">Email</label><input id="cse" name="email" type="email" autocomplete="email">
        <label for="csm">What is happening?</label><textarea id="csm" name="message"></textarea>
        <button type="submit">Send</button>
        <p class="compass-aside">Prefer to talk? Call
          <a href="tel:${tel}">${phone}</a>${email ? ` or email
          <a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}.</p>
      </form>`,
  })}

${card({
    mark: 'Before you call',
    heading: 'What to have ready',
    deep: true,
    body: `<ul>${ready}</ul>`,
  })}

${card({ mark: 'Hours', heading: 'When we are open', body: needle({ hours: ctx.hours }) })}

${card({
    mark: 'Address',
    heading: 'Where to find us',
    id: WHERE_ID,
    body: `${post({ business: b })}${map({ business: b })}`,
  })}

${card({
    mark: 'Next',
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
${card({ mark: 'Overview', body: swing({ h1: heading }) })}

${card({ mark: 'Terms', body: prose(sections) })}`;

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
${card({ mark: 'Overview', body: swing({ h1: 'That page is not here' }) })}

${card({
    mark: 'Try',
    body: `<p>The <a href="${linkTo('index', null)}">home page</a>${
  ctx.business.phone ? ', or the number at the top' : ''}.</p>`,
  })}`;

  return wrap({
    site: ctx.site,
    slug: 'index',
    title: `Page not found | ${ctx.business.name || ''}`,
    description: 'That page is not here.',
    /* ABSOLUTE LINKS, ALONE AMONG THE FOURTEEN. The server returns this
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
