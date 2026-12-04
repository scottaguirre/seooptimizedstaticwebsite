// utils/localOptions/render/thicket/pages.js
//
// Thicket's eleven pages: home, six services, contact, three legal, 404.
//
// ⚠ THE PICTURE IS WRITTEN BETWEEN THE HEADING AND THE PROSE, AND APPEARS
// TO THE LEFT OF BOTH. That is this structure and it is a decision this
// file makes, not the stylesheet: stand() is handed a trunk and places it
// in a named grid area that spans the heading's row and the reading's.
//
//     THE HTML READS HEADING, PICTURE, PROSE. THE SCREEN SHOWS THE
//     TRUNK DOWN THE LEFT OF ALL THREE.
//
// It is the only layout in the set where the two orders differ, and it
// is safe because the thing that moves is a photograph: there is nothing
// focusable in it, so no keyboard user is ever sent backwards.
//
// AND A SECTION WITHOUT A PICTURE IS NOT A PLOT. The area template
// reserves a column for the trunk, so passing the class to a section with
// no photograph would leave a seventeen-rem strip of nothing down the
// left of the writing. Only the pages' opening sections get a trunk.
//
// ONE DEEP SECTION PER PAGE AND NEVER TWO, like Meridian, Compass,
// Tideline and Granary. Two of them would make the panel the page.
//
// NO COUNTER ANYWHERE, like Meridian, Kiln, Pennant, Cascade, Compass,
// Lattice, Tideline, Granary and Ember.
//
// WHAT THIS FILE OWNS AND WHAT IT DOES NOT. It owns the markup of each page
// and the order of the sections on it. It does not own the ring, the
// two-link body cap, the hero rotation, the schema, the canonical, the
// Search Console tags, the legal copy, which services exist or what a page
// is called.
//
//   node test-local-options-thicket.js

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
  grove,
  bole,
  stand,
  brake,
  hours,
  onward,
  spinney,
  map,
  post,
  hedge,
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
 * ONE BLOCK FOR THE WHOLE STORY, which is what gives the trunk rows to
 * span. Five separate sections would each be a plot of its own, and a
 * column of five short trunks is a contact sheet.
 *
 * THE SECTIONS' OWN HEADINGS STAY IN THE BLOCK as h3s.
 *
 * richText, NOT esc — and richText escapes first. An owner editing a live
 * site can put a link in a sentence; see that file for why the order is
 * escape-then-convert rather than allow-some-HTML.
 */
function prose(sections = []) {
  return sections.map((part, i) => {
    const head = part.heading
      ? `<h3 class="thicket-part">${esc(part.heading)}</h3>`
      : '';

    const body = (part.paragraphs || []).map((text, j) => {
      const lede = 0 === i && 0 === j ? ' class="thicket-lede"' : '';

      return `<p${lede}>${richText(text)}</p>`;
    }).join('\n');

    return `${head}\n${body}`;
  }).join('\n');
}

/**
 * grove + main + hedge, the same on all eleven.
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
  return `${grove({
    business: ctx.business,
    logo: ctx.logo,
    current: slug,
    services: ctx.services,
    depth,
  })}
<main id="${MAIN_ID}">
${body}
</main>
${hedge({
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
  return `The ${inWords(SERVICE_COUNT)} kinds of work we are asked for, and what each one usually involves.`;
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
${stand({
    lead: true,
    heading: homeHeading(ctx.business),
    trunk: bole({ order: ctx.order, slug: 'index', alt: ctx.alt, depth: 0 }),
    body: `${copy.sub ? `<p class="thicket-lede">${esc(copy.sub)}</p>` : ''}
      ${about}`,
  })}

${spinney({ line: copy.firstBreak })}

${stand({
    tag: 'Services',
    heading: 'What we do',
    id: TRADES_ID,
    deep: true,
    body: `${lede ? `<p class="thicket-aside">${richText(lede)}</p>` : ''}
      ${brake(rows)}`,
  })}

${spinney({ line: copy.secondBreak })}

${stand({ tag: 'Hours', heading: 'When we are open', body: hours({ hours: ctx.hours }) })}

${stand({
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
${stand({
    lead: true,
    heading: service.h1 || service.name,
    trunk: bole({ order: ctx.order, slug: service.slug, alt: ctx.alt, depth }),
    body: `${service.blurb ? `<p class="thicket-lede">${esc(service.blurb)}</p>` : ''}
      ${/* THE FIRST MENTION OF THE BUSINESS LINKS HOME — 2 November.
           Nothing is written for it: the copy already names the business
           somewhere, in its own words, in a different place on each page,
           and this marks one of them up. See linkHome.js. */''}${
  homeward(prose(service.sections), ctx, depth)}`,
  })}

${stand({
    tag: 'Hours', heading: 'When we are open', deep: true,
    body: hours({ hours: ctx.hours }),
  })}

${stand({
    tag: 'Next',
    heading: 'Where to go next',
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
 * ⚠ AND THE FORM IS NOT IN THE PLOT. A form in the reading column beside
 * a trunk is a form about seventeen rem narrower than it should be, with
 * a picture of a plumber down one side of it. The trunk stays in the
 * opening section, where there is prose for it to stand beside.
 *
 * NO FIELDSETS HERE. Cascade groups its fields and is right to; a second
 * structure doing the same thing is a second structure with Cascade's
 * markup, which is the one thing a nineteenth layout may not be.
 *
 * THE FIELD IDS ARE THICKET'S OWN: tkn/tkp/tke/tkm. Ledger n/p/e/m, Beacon
 * bn/..., Anvil an/..., Quarry qn/..., Harbor hn/..., Atlas mn/...,
 * Orchard on/..., Forge fn/..., Lantern ln/..., Meridian mdn/..., Kiln
 * kn/..., Pennant pn/..., Cascade cn/..., Compass csn/..., Lattice
 * lan/..., Tideline tdn/..., Granary grn/..., Ember emn/....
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
${stand({
    lead: true,
    heading: copy.h1 || `Contact ${b.name || ''}`.trim(),
    trunk: bole({ order: ctx.order, slug: 'contact', alt: ctx.alt, depth }),
    body: `${copy.sub ? `<p class="thicket-lede">${esc(copy.sub)}</p>` : ''}
      <p class="thicket-aside">Call <a href="tel:${tel}">${phone}</a>${email ? `, email
      <a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}, or send a message below.</p>
      <ul>${ready}</ul>`,
  })}

${stand({
    tag: 'Message',
    heading: 'Send a message',
    deep: true,
    body: `
      <form class="thicket-form" action="REPLACE_WITH_YOUR_FORM_ENDPOINT" method="post">
        <label for="tkn">Your name</label><input id="tkn" name="name" type="text" autocomplete="name">
        <label for="tkp">Phone</label><input id="tkp" name="phone" type="tel" autocomplete="tel">
        <label for="tke">Email</label><input id="tke" name="email" type="email" autocomplete="email">
        <label for="tkm">What is happening?</label><textarea id="tkm" name="message"></textarea>
        <button type="submit">Send</button>
      </form>`,
  })}

${stand({ tag: 'Hours', heading: 'When we are open', body: hours({ hours: ctx.hours }) })}

${stand({
    tag: 'Address',
    heading: 'Where to find us',
    id: WHERE_ID,
    body: `${post({ business: b })}${map({ business: b })}`,
  })}

${stand({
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
${stand({ lead: true, heading, body: prose(sections) })}`;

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
${stand({
    lead: true,
    heading: 'That page is not here',
    body: `<p>The <a href="${linkTo('index', null)}">home page</a>${
  ctx.business.phone ? ', or the number at the top' : ''}.</p>`,
  })}`;

  return wrap({
    site: ctx.site,
    slug: 'index',
    title: `Page not found | ${ctx.business.name || ''}`,
    description: 'That page is not here.',
    /* ABSOLUTE LINKS, ALONE AMONG THE NINETEEN. The server returns this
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
