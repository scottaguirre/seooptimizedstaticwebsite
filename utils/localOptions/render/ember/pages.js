// utils/localOptions/render/ember/pages.js
//
// Ember's eleven pages: home, six services, contact, three legal, 404.
//
// ⚠ THERE IS NO HERO ON ANY PAGE, AND THAT IS THE STRUCTURE.
//
// Seventeen structures introduce their photograph with furniture of its
// own: a full-bleed figure, a step, a cell, a card, a masthead, a band.
// Here the picture goes INSIDE the first block of writing and the words
// close around it, so the page opens on reading rather than on a banner.
//
//     A FLOAT WITH NOTHING BESIDE IT IS A PICTURE WITH SPACE AFTER IT.
//     The wrap only exists because the picture and the paragraph share
//     a container, which is a decision this file makes and the
//     stylesheet cannot.
//
// AND THE H1 IS IN THAT BLOCK TOO. With no hero there is nowhere else
// for it, which is why draw() takes `lead` — the first section of every
// page carries the h1 and every other section carries an h2.
//
//     ONE H1 PER PAGE, AND IT IS IN THE SECTION RATHER THAN ABOVE IT.
//
// NO SECTION IS SET APART BY COLOUR, ON ANY PAGE. Nine of the seventeen
// mark one section out by filling it; this stylesheet has no section
// variant to pass, because the moment one section were filled the page
// would stop being a sheet. Space and the soot rule do the separating.
//
// NO COUNTER ANYWHERE, like Meridian, Kiln, Pennant, Cascade, Compass,
// Lattice, Tideline and Granary.
//
// WHAT THIS FILE OWNS AND WHAT IT DOES NOT. It owns the markup of each page
// and the order of the sections on it. It does not own the ring, the
// two-link body cap, the hero rotation, the schema, the canonical, the
// Search Console tags, the legal copy, which services exist or what a page
// is called.
//
//   node test-local-options-ember.js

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
 * ONE BLOCK FOR THE WHOLE STORY, which is what gives the float something
 * to be surrounded by. Five separate sections, each two paragraphs long,
 * would mean the picture was beside the first one and the other four
 * started under it — a wrap that stops after a paragraph is a picture
 * with an indent.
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
      ? `<h3 class="ember-part">${esc(part.heading)}</h3>`
      : '';

    const body = (part.paragraphs || []).map((text, j) => {
      const lede = 0 === i && 0 === j ? ' class="ember-lede"' : '';

      return `<p${lede}>${richText(text)}</p>`;
    }).join('\n');

    return `${head}\n${body}`;
  }).join('\n');
}

/**
 * grate + main + chimney, the same on all eleven.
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
  return `${grate({
    business: ctx.business,
    logo: ctx.logo,
    current: slug,
    services: ctx.services,
    depth,
  })}
<main id="${MAIN_ID}">
${body}
</main>
${chimney({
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
  return `These ${inWords(SERVICE_COUNT)} are the work we take on most, and what each one involves.`;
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
${draw({
    lead: true,
    heading: homeHeading(ctx.business),
    /* THE SUB AND THE PICTURE BOTH SIT INSIDE THE OPENING BLOCK. The
     * spark is written BEFORE the prose because a float has to appear
     * in the source before the text it displaces — a figure after the
     * paragraphs would float beside whatever came next instead. */
    body: `${copy.sub ? `<p class="ember-lede">${esc(copy.sub)}</p>` : ''}
      ${spark({ order: ctx.order, slug: 'index', alt: ctx.alt, depth: 0 })}
      ${about}`,
  })}

${soot({ line: copy.firstBreak })}

${draw({
    tag: 'Services',
    heading: 'What we do',
    id: TRADES_ID,
    body: `${lede ? `<p class="ember-aside">${richText(lede)}</p>` : ''}
      ${banked(rows)}`,
  })}

${soot({ line: copy.secondBreak })}

${draw({ tag: 'Hours', heading: 'When we are open', body: hours({ hours: ctx.hours }) })}

${draw({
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
${draw({
    lead: true,
    heading: service.h1 || service.name,
    body: `${service.blurb ? `<p class="ember-lede">${esc(service.blurb)}</p>` : ''}
      ${spark({ order: ctx.order, slug: service.slug, alt: ctx.alt, depth })}
      ${/* THE FIRST MENTION OF THE BUSINESS LINKS HOME — 2 November.
           Nothing is written for it: the copy already names the business
           somewhere, in its own words, in a different place on each page,
           and this marks one of them up. See linkHome.js. */''}${
  homeward(prose(service.sections), ctx, depth)}`,
  })}

${draw({ tag: 'Hours', heading: 'When we are open', body: hours({ hours: ctx.hours }) })}

${draw({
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
 * ⚠ AND THE FORM IS NOT BESIDE THE FLOAT. A picture with form fields
 * wrapped round it is a picture in the middle of a form; the spark stays
 * in the opening block, where there are paragraphs for it to displace.
 *
 * NO FIELDSETS HERE. Cascade groups its fields and is right to; a second
 * structure doing the same thing is a second structure with Cascade's
 * markup, which is the one thing an eighteenth layout may not be.
 *
 * THE FIELD IDS ARE EMBER'S OWN: emn/emp/eme/emm. Ledger n/p/e/m, Beacon
 * bn/..., Anvil an/..., Quarry qn/..., Harbor hn/..., Atlas mn/...,
 * Orchard on/..., Forge fn/..., Lantern ln/..., Meridian mdn/..., Kiln
 * kn/..., Pennant pn/..., Cascade cn/..., Compass csn/..., Lattice
 * lan/..., Tideline tdn/..., Granary grn/....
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
${draw({
    lead: true,
    heading: copy.h1 || `Contact ${b.name || ''}`.trim(),
    body: `${copy.sub ? `<p class="ember-lede">${esc(copy.sub)}</p>` : ''}
      ${spark({ order: ctx.order, slug: 'contact', alt: ctx.alt, depth })}
      <p class="ember-aside">Call <a href="tel:${tel}">${phone}</a>${email ? `, email
      <a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}, or send a message below.</p>
      <ul>${ready}</ul>`,
  })}

${draw({
    tag: 'Message',
    heading: 'Send a message',
    body: `
      <form class="ember-form" action="REPLACE_WITH_YOUR_FORM_ENDPOINT" method="post">
        <label for="emn">Your name</label><input id="emn" name="name" type="text" autocomplete="name">
        <label for="emp">Phone</label><input id="emp" name="phone" type="tel" autocomplete="tel">
        <label for="eme">Email</label><input id="eme" name="email" type="email" autocomplete="email">
        <label for="emm">What is happening?</label><textarea id="emm" name="message"></textarea>
        <button type="submit">Send</button>
      </form>`,
  })}

${draw({ tag: 'Hours', heading: 'When we are open', body: hours({ hours: ctx.hours }) })}

${draw({
    tag: 'Address',
    heading: 'Where to find us',
    id: WHERE_ID,
    body: `${post({ business: b })}${map({ business: b })}`,
  })}

${draw({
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
${draw({ lead: true, heading, body: prose(sections) })}`;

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
${draw({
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
    /* ABSOLUTE LINKS, ALONE AMONG THE EIGHTEEN. The server returns this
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
