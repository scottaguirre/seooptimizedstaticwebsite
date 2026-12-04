// utils/localOptions/render/lantern/pages.js
//
// Lantern's eleven pages: home, six services, contact, three legal, 404.
//
// THE PHOTOGRAPH COMES FIRST, AND THAT IS A DIFFERENT PAGE ORDER FROM ALL
// EIGHT BEFORE IT.
//
// Every other structure opens with a masthead — a band carrying the H1 —
// and puts the picture underneath it. Here the picture is the top of the
// page and the H1 arrives in the first PANEL, sitting on the photograph's
// lower edge. There is no masthead function in this structure at all.
//
//     THE ORDER OF THE PAGE IS PART OF THE LAYOUT, NOT A DETAIL OF IT.
//     Edwin, 20 November, on the thirteen: they have to be different
//     where it shows, and the first thing a reader meets is where it
//     shows most.
//
// THE CLIMB IS CSS, NOT A COUNT. Forge cycles three tints and Orchard
// alternates two sides, so both have to hand something out per section and
// both carry a cycling function. Lantern's rhythm is a negative margin that
// every panel has — so there is nothing to count, and deliberately no
// counter in this file to leak between pages.
//
// WHAT THIS FILE OWNS AND WHAT IT DOES NOT. It owns the markup of each page
// and the order of the panels on it. It does not own the ring, the two-link
// body cap, the hero rotation, the schema, the canonical, the Search
// Console tags, the legal copy, which services exist or what a page is
// called — every one of those is a rule about the SITE rather than about
// how it looks.
//
//   node test-local-options-lantern.js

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
  crown,
  glass,
  pane,
  bars,
  watch,
  onward,
  flare,
  plot,
  post,
  base,
  document: wrap,
} = require('./chrome');

const { contextFor, telFor, homeHeading } = require('../common');
const { richText } = require('../richText');
const { linkHome } = require('../linkHome');
const { localBusiness, serviceNode } = require('../schema');
const { legalSections } = require('../legalText');

/**
 * The page's title block, which lives INSIDE the first panel.
 *
 * NOT A MASTHEAD FUNCTION. Eight structures have one and it is always a
 * band of its own above the picture. Putting an H1 in here instead is the
 * difference between "a photograph at the top of the page" and "a page
 * whose first panel sits on a photograph", which is the whole structure.
 */
function title({ h1 = '', sub = '' } = {}) {
  const said = String(sub == null ? '' : sub).trim();

  return `<h1>${esc(h1)}</h1>${said ? `\n<p class="lantern-open">${esc(said)}</p>` : ''}`;
}

/**
 * `{ heading, paragraphs }[]` -> one panel per section.
 *
 * ONE PANEL PER SECTION, which is what makes a service page a set of
 * stepped blocks rather than a wall of prose with a heading every so often.
 *
 * THE FIRST PARAGRAPH OF THE FIRST SECTION IS THE LEAD, and only that one.
 * An empty heading opens the page without one, which is how every body here
 * starts: the H1 is in the first panel already, and an h2 immediately under
 * it saying the same thing twice is the commonest shape of generated page
 * there is.
 *
 * richText, NOT esc — and richText escapes first. An owner editing a live
 * site can put a link in a sentence; see that file for why the order is
 * escape-then-convert rather than allow-some-HTML.
 *
 * `lead` IS PASSED IN rather than assumed, because on a service page the
 * first panel is the title block and the prose starts in the SECOND. A
 * prose block that always called itself first would put the title panel's
 * climb on the wrong element.
 */
function prose(sections = [], { lead = false } = {}) {
  return sections.map((section, i) => {
    const body = (section.paragraphs || []).map((text, j) => {
      const open = 0 === i && 0 === j && lead ? ' class="lantern-open"' : '';

      return `<p${open}>${richText(text)}</p>`;
    }).join('\n');

    return pane({ kicker: section.heading || '', body, first: lead && 0 === i });
  }).join('\n');
}

/**
 * crown + main + base, the same on all eleven.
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
  return `${crown({
    business: ctx.business,
    logo: ctx.logo,
    current: slug,
    services: ctx.services,
    depth,
  })}
<main id="${MAIN_ID}">
${body}
</main>
${base({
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
 * `SERVICE_COUNT` THROUGH inWords(), NEVER THE WORD "six" TYPED OUT. The
 * services lede said "three" for a day after the body-link cap became two,
 * because the number was prose rather than the constant.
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
  return `The ${inWords(SERVICE_COUNT)} kinds of work we handle, and what each one asks of us.`;
}

/**
 * The home page.
 *
 * THE PICTURE, THEN THE TITLE ON IT, THEN THE ABOUT. No masthead band
 * anywhere, which is the one thing a reader notices before anything else
 * and the one thing none of the eight before this does.
 */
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
${glass({ order: ctx.order, slug: 'index', alt: ctx.alt, depth: 0 })}

${pane({
    first: true,
    body: `${title({ h1: homeHeading(ctx.business), sub: copy.sub || '' })}
      ${copy.aboutHeading ? `<h2>${esc(copy.aboutHeading)}</h2>` : ''}
      ${about}`,
  })}

${flare({ line: copy.firstBreak })}

${pane({
    kicker: 'What we do',
    id: TRADES_ID,
    deep: true,
    /* FOR A CUSTOMER — see the note in Ledger's pages.js, including why
     * this is a JS comment and not an HTML one: an HTML comment inside a
     * template ships into the published page, which happened once, on a
     * live domain, complete with a quoted old draft. */
    body: `${lede ? `<p class="lantern-aside">${richText(lede)}</p>` : ''}
      ${bars(rows)}`,
  })}

${flare({ line: copy.secondBreak })}

${pane({ kicker: 'When we are open', body: watch({ hours: ctx.hours }) })}

${pane({
    kicker: 'Where to find us',
    id: WHERE_ID,
    body: `${post({ business: ctx.business })}${plot({ business: ctx.business })}`,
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
 * A WRAPPER PER STRUCTURE AND ONE RULE BEHIND THEM. The pages.js files each
 * render prose differently and each call this with their own slug and
 * depth; what "the first mention" means, and what must not be matched
 * inside, lives in linkHome.js alone.
 */
function homeward(html, ctx, depth) {
  return linkHome(html, (ctx.business || {}).name, linkTo('index', depth));
}

/**
 * One service page.
 *
 * THE RATIFIED SHAPE, 27 October, unchanged: the call button above the
 * fold, the problem in their words, what the job involves, what affects the
 * cost, hours and the number again, then the ring sentence.
 *
 * THE HOURS ARE RENDERED, NOT WRITTEN, on every structure. The prompt's
 * fifth block used to be "Hours, and the area we cover", and it produced
 * the same address, the same four towns and the same opening hours on all
 * six pages — one duplicated paragraph across a six-page site.
 */
function servicePage(ctx, service) {
  const depth = depthOf(service.slug);

  const body = `
${glass({ order: ctx.order, slug: service.slug, alt: ctx.alt, depth })}

${pane({ first: true, body: title({ h1: service.h1 || service.name, sub: service.blurb || '' }) })}

${/* THE FIRST MENTION OF THE BUSINESS LINKS HOME — 2 November. Nothing is
     written for it: the copy already names the business somewhere, in its
     own words, in a different place on each page, and this marks one of
     them up. Asking the model for a link instead would be the dictated
     sentence again, six times over. See linkHome.js. */''}
${homeward(prose(service.sections), ctx, depth)}

${pane({ kicker: 'When we are open', body: watch({ hours: ctx.hours }) })}

${pane({
    kicker: 'Next',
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
 * THE FIELD IDS ARE LANTERN'S OWN. Ledger uses n/p/e/m, Beacon bn/bp/be/bm,
 * Anvil an/ap/ae/am, Quarry qn/qp/qe/qm, Harbor hn/hp/he/hm, Atlas
 * mn/mp/me/mm, Orchard on/op/oe/om, Forge fn/fp/fe/fm; a ninth structure
 * reusing any of them would be two layouts whose markup cannot be told
 * apart by anything that looks at ids.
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
${glass({ order: ctx.order, slug: 'contact', alt: ctx.alt, depth })}

${pane({
    first: true,
    body: title({ h1: copy.h1 || `Contact ${b.name || ''}`.trim(), sub: copy.sub || '' }),
  })}

${pane({
    kicker: 'Send a message',
    body: `
      <form class="lantern-ask" action="REPLACE_WITH_YOUR_FORM_ENDPOINT" method="post">
        <label for="ln">Your name</label><input id="ln" name="name" type="text" autocomplete="name">
        <label for="lp">Phone</label><input id="lp" name="phone" type="tel" autocomplete="tel">
        <label for="le">Email</label><input id="le" name="email" type="email" autocomplete="email">
        <label for="lm">What is happening?</label><textarea id="lm" name="message"></textarea>
        <button type="submit">Send</button>
        <p class="lantern-aside">Prefer to talk? Call
          <a href="tel:${tel}">${phone}</a>${email ? ` or email
          <a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}.</p>
      </form>`,
  })}

${pane({ kicker: 'What to have ready', deep: true, body: `<ul>${ready}</ul>` })}

${pane({ kicker: 'When we are open', body: watch({ hours: ctx.hours }) })}

${pane({
    kicker: 'Where to find us',
    id: WHERE_ID,
    body: `${post({ business: b })}${plot({ business: b })}`,
  })}

${pane({
    kicker: 'Next',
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
 *
 * NO GLASS EITHER, WHICH IS THIS STRUCTURE'S OWN PROBLEM TO SOLVE. The
 * first panel climbs into whatever is above it, and above it here is the
 * crown. `:first-of-type` in the stylesheet puts that climb back to zero,
 * so a page with no photograph opens cleanly rather than pulling the first
 * panel up over the menu.
 */
function legalPage(ctx, slug) {
  const sections = legalSections(ctx.business)[slug] || [];
  const heading = PAGE_TITLES[slug] || slug;
  const where = [ctx.business.city, ctx.business.state].filter(Boolean).join(', ');

  const body = `
${pane({ body: title({ h1: heading }) })}

${prose(sections)}`;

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
${pane({ body: title({ h1: 'That page is not here' }) })}

${pane({
    kicker: 'Try',
    body: `<p>The <a href="${linkTo('index', null)}">home page</a>${
  ctx.business.phone ? ', or the number at the top' : ''}.</p>`,
  })}`;

  return wrap({
    site: ctx.site,
    slug: 'index',
    title: `Page not found | ${ctx.business.name || ''}`,
    description: 'That page is not here.',
    /* ABSOLUTE LINKS, ALONE AMONG THE ELEVEN. The server returns this page
     * for whatever URL was missing, so the browser's idea of "where this
     * page is" is the URL that did not exist — `../` would climb from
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
  title,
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
