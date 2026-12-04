// utils/localOptions/render/cascade/pages.js
//
// Cascade's eleven pages: home, six services, contact, three legal, 404.
//
// ⚠ EVERY PANEL ON A PAGE IS A CHILD OF ONE flight(), AND THAT IS NOT
// TIDINESS.
//
// The stylesheet indents by `nth-child`, so what a step is a child OF is
// what decides how far along the stair it sits. Two flights on one page
// would both begin at zero and the descent would restart halfway down —
// which renders perfectly, throws nothing, and is simply not this
// structure.
//
//     A COUNTER THAT RESTARTS IS NOT A COUNTER.
//
// So every page here builds its panels as one string and hands the whole
// string to flight() once. The verge goes inside the same flight for the
// same reason: it is a sibling of the steps and the stylesheet knows it.
//
// NO COUNTER IN THE JAVASCRIPT, like Meridian, Kiln and Pennant. The stair
// is `nth-child` in the stylesheet; nothing here needs to know what number
// a section is, and a count kept in two places is a count that disagrees
// with itself the first time a section is made conditional.
//
// WHAT THIS FILE OWNS AND WHAT IT DOES NOT. It owns the markup of each page
// and the order of the steps on it. It does not own the ring, the two-link
// body cap, the hero rotation, the schema, the canonical, the Search
// Console tags, the legal copy, which services exist or what a page is
// called.
//
//
// ⚠ THE PHOTOGRAPH IS THE TOP STEP, AND IT WAS NOT IN THE FIRST VERSION.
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
// Here the fix is the structure's own: the picture is the first panel of
// the flight and the title is the second, riding up over the bottom of
// it. The stair starts at the top of the page instead of a third of the
// way down, and the overlap — the thing the whole layout is named for —
// is the first thing on it.
//
//   node test-local-options-cascade.js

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
  brink,
  spill,
  pool,
  flight,
  step,
  risers,
  basin,
  onward,
  verge,
  map,
  post,
  document: wrap,
} = require('./chrome');

const { contextFor, telFor, homeHeading } = require('../common');
const { richText } = require('../richText');
const { linkHome } = require('../linkHome');
const { localBusiness, serviceNode } = require('../schema');
const { legalSections } = require('../legalText');
const { foot } = require('./chrome');

/**
 * `{ heading, paragraphs }[]` -> one step per section.
 *
 * ONE STEP PER SECTION, WHICH IS THE OPPOSITE OF WHAT PENNANT NEEDED and
 * is right for the same reason Pennant's was wrong: the unit has to match
 * what the structure does with it. Pennant sets a story in columns, so the
 * story is one flow; this descends a stair, and a stair with one step is a
 * kerb.
 *
 * THE FIRST PARAGRAPH OF THE FIRST SECTION IS THE OPENER, and only that
 * one. An empty heading opens the page without one, which is how every body
 * here starts: the H1 is in the spill, and an h2 immediately under it
 * saying the same thing twice is the commonest shape of generated page
 * there is.
 *
 * richText, NOT esc — and richText escapes first. An owner editing a live
 * site can put a link in a sentence; see that file for why the order is
 * escape-then-convert rather than allow-some-HTML.
 */
function prose(sections = []) {
  return sections.map((section, i) => {
    const body = (section.paragraphs || []).map((text, j) => {
      const open = 0 === i && 0 === j ? ' class="cascade-open"' : '';

      return `<p${open}>${richText(text)}</p>`;
    }).join('\n');

    return step({ heading: section.heading || '', body });
  }).join('\n');
}

/**
 * brink + main + foot, the same on all eleven.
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
  return `${brink({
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
  return `These ${inWords(SERVICE_COUNT)} are where most of our work begins.`;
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
${flight(`
${step({ plate: true, body: pool({ order: ctx.order, slug: 'index', alt: ctx.alt, depth: 0 }) })}

${step({ body: spill({ h1: homeHeading(ctx.business), sub: copy.sub || '' }) })}

${step({ tread: 'About', heading: copy.aboutHeading || '', body: about })}

${verge({ line: copy.firstBreak })}

${step({
    tread: 'Services',
    heading: 'What we do',
    id: TRADES_ID,
    deep: true,
    body: `${lede ? `<p class="cascade-note">${richText(lede)}</p>` : ''}
      ${risers(rows)}`,
  })}

${verge({ line: copy.secondBreak })}

${step({ tread: 'Hours', heading: 'When we are open', body: basin({ hours: ctx.hours }) })}

${step({
    tread: 'Address',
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
 * THE HOURS ARE RENDERED, NOT WRITTEN, on every structure. The prompt's
 * fifth block used to be "Hours, and the area we cover", and it produced
 * the same address, the same four towns and the same opening hours on all
 * six pages.
 */
function servicePage(ctx, service) {
  const depth = depthOf(service.slug);

  const body = `
${flight(`
${step({ plate: true, body: pool({ order: ctx.order, slug: service.slug, alt: ctx.alt, depth }) })}

${step({ body: spill({ h1: service.h1 || service.name, sub: service.blurb || '' }) })}

${/* THE FIRST MENTION OF THE BUSINESS LINKS HOME — 2 November. Nothing is
     written for it: the copy already names the business somewhere, in its
     own words, in a different place on each page, and this marks one of
     them up. See linkHome.js. */''}
${homeward(prose(service.sections), ctx, depth)}

${step({ tread: 'Hours', heading: 'When we are open', body: basin({ hours: ctx.hours }) })}

${step({
    tread: 'Next',
    heading: 'Next',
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
 * ⚠ THE TWO FIELDSETS ARE THE TAGS THIS STRUCTURE CLAIMS, and they are
 * claimed because they are the right markup rather than because they are
 * unused. The form asks two different kinds of question — who you are, and
 * what is happening — and twelve structures ship it as a flat run of
 * labels with nothing saying where one group ends and the next begins.
 *
 *     A LEGEND IS WHAT NAMES A GROUP OF FIELDS. A heading dropped inside
 *     a form looks the same and groups nothing.
 *
 * THE FIELD IDS ARE CASCADE'S OWN: cn/cp/ce/cm. Ledger n/p/e/m, Beacon
 * bn/..., Anvil an/..., Quarry qn/..., Harbor hn/..., Atlas mn/...,
 * Orchard on/..., Forge fn/..., Lantern ln/..., Meridian mdn/..., Kiln
 * kn/..., Pennant pn/....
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
${flight(`
${step({ plate: true, body: pool({ order: ctx.order, slug: 'contact', alt: ctx.alt, depth }) })}

${step({ body: spill({ h1: copy.h1 || `Contact ${b.name || ''}`.trim(), sub: copy.sub || '' }) })}

${step({
    tread: 'Message',
    heading: 'Send a message',
    body: `
      <form class="cascade-slip" action="REPLACE_WITH_YOUR_FORM_ENDPOINT" method="post">
        <fieldset>
          <legend>Who you are</legend>
          <label for="cn">Your name</label><input id="cn" name="name" type="text" autocomplete="name">
          <label for="cp">Phone</label><input id="cp" name="phone" type="tel" autocomplete="tel">
          <label for="ce">Email</label><input id="ce" name="email" type="email" autocomplete="email">
        </fieldset>
        <fieldset>
          <legend>What is happening</legend>
          <label for="cm">Tell us about it</label><textarea id="cm" name="message"></textarea>
        </fieldset>
        <button type="submit">Send</button>
        <p class="cascade-note">Prefer to talk? Call
          <a href="tel:${tel}">${phone}</a>${email ? ` or email
          <a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}.</p>
      </form>`,
  })}

${step({
    tread: 'Before you call',
    heading: 'What to have ready',
    deep: true,
    body: `<ul>${ready}</ul>`,
  })}

${step({ tread: 'Hours', heading: 'When we are open', body: basin({ hours: ctx.hours }) })}

${step({
    tread: 'Address',
    heading: 'Where to find us',
    id: WHERE_ID,
    body: `${post({ business: b })}${map({ business: b })}`,
  })}

${step({
    tread: 'Next',
    heading: 'Next',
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
${flight(`
${step({ body: spill({ h1: heading }) })}
${prose(sections)}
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
${flight(`
${step({ body: spill({ h1: 'That page is not here' }) })}
${step({
    tread: 'Try',
    body: `<p>The <a href="${linkTo('index', null)}">home page</a>${
  ctx.business.phone ? ', or the number at the top' : ''}.</p>`,
  })}
`)}`;

  return wrap({
    site: ctx.site,
    slug: 'index',
    title: `Page not found | ${ctx.business.name || ''}`,
    description: 'That page is not here.',
    /* ABSOLUTE LINKS, ALONE AMONG THE THIRTEEN. The server returns this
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
