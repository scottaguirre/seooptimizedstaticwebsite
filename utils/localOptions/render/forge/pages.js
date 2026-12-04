// utils/localOptions/render/forge/pages.js
//
// Forge's eleven pages: home, six services, contact, three legal, 404.
//
// THE STRUCTURE IS THE COLOUR, AND THIS FILE IS WHAT HANDS IT OUT.
//
// chrome.js draws one band at a time and is told which tint to use. The
// cycling lives here for the same reason Orchard's leaning does: a counter
// inside the renderer would be state shared between the eleven pages of one
// render and between the thirteen sites of one batch, so page two would
// start on whatever colour page one happened to stop at.
//
//     THE ONLY SAFE PLACE FOR A COUNTER IS INSIDE THE THING IT COUNTS.
//
// WHAT THIS FILE OWNS AND WHAT IT DOES NOT. It owns the markup of each page
// and the order of the bands on it. It does not own the ring, the two-link
// body cap, the hero rotation, the schema, the canonical, the Search
// Console tags, the legal copy, which services exist or what a page is
// called — every one of those is a rule about the SITE rather than about
// how it looks, and structures.js's header says so.
//
//
// ⚠ ITS OPENING IS ITS OWN, AND IT WAS NOT — 21 November.
//
// test-local-options-openings.js compares the SHAPE of every structure's
// first screen with the vocabulary stripped out, and found five of the
// seventeen opening identically: a menu, a title in a header, then a
// full-bleed photograph. Atlas, Forge, Kiln, Pennant and Granary. Five
// layouts with five genuinely different mechanisms, and the same first
// screen in different colours.
//
//     A STRUCTURE THAT ONLY DIFFERS BELOW THE FOLD IS A STRUCTURE
//     NOBODY WILL EVER BE TOLD APART FROM THE OTHERS.
//
// Atlas keeps that opening, being the one that had it first. This one
// moved, and it moved into its own idea rather than into a different
// order for the sake of it: the photograph is now INSIDE the first band,
// because the band is this structure's unit and a picture floating free
// above one belonged to no layout in particular.
//
//   node test-local-options-forge.js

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
  TINTS,
  bar,
  masthead,
  plate,
  band,
  steps,
  hours,
  onward,
  divider,
  mapFrame,
  foot,
  document: wrap,
} = require('./chrome');

const { contextFor, telFor, homeHeading } = require('../common');
const { richText } = require('../richText');
const { linkHome } = require('../linkHome');
const { localBusiness, serviceNode } = require('../schema');
const { legalSections } = require('../legalText');

/**
 * Hands out 'a', 'b', 'c', 'a', … one page at a time.
 *
 * A FUNCTION THAT RETURNS A FUNCTION, SO THE COUNT CANNOT ESCAPE THE PAGE.
 * A module-level `let n = 0` would be shared by every page in a render and
 * by every site in a batch: page one ends on a 'b' and page two opens on a
 * 'c', for the rest of the site.
 *
 * IT READS `TINTS` RATHER THAN SPELLING THE THREE OUT, so a fourth tint
 * added to the stylesheet joins the rotation by being added once.
 */
function cycling() {
  let n = 0;

  return () => TINTS[n++ % TINTS.length];
}

/**
 * `{ heading, paragraphs }[]` -> one band per section.
 *
 * ONE BAND PER SECTION, which is what makes a service page a stack of
 * colours rather than a wall of prose with a heading every so often. Ledger
 * and four others return headings and paragraphs into a single column; this
 * returns the page's own blocks, the way Atlas's and Orchard's do — and for
 * the same reason, a stylesheet cannot give alternate parts of one flow
 * different backgrounds.
 *
 * THE FIRST PARAGRAPH OF THE FIRST SECTION IS THE LEAD, and only that one.
 * An empty heading opens the page without one, which is how every body here
 * starts: the H1 is in the masthead, and an h2 immediately under it saying
 * the same thing twice is the commonest shape of generated page there is.
 *
 * richText, NOT esc — and richText escapes first. An owner editing a live
 * site can put a link in a sentence; see that file for why the order is
 * escape-then-convert rather than allow-some-HTML.
 *
 * `tint` IS PASSED IN, so the prose shares one rotation with the bands
 * around it. A prose block that started its own count would reset the
 * colours half way down the page.
 */
function prose(sections = [], tint = () => 'a') {
  return sections.map((section, i) => {
    const body = (section.paragraphs || []).map((text, j) => {
      const lead = 0 === i && 0 === j ? ' class="forge-lede"' : '';

      return `<p${lead}>${richText(text)}</p>`;
    }).join('\n');

    return band({ label: section.heading || '', body, tint: tint() });
  }).join('\n');
}

/**
 * bar + main + foot, the same on all eleven.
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
  return `${bar({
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
 * Edwin struck out on 30 October: "this should be for a customer." It is a
 * note about what was BUILT, not a reason to read on.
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
  return `Each of these ${inWords(SERVICE_COUNT)} is a kind of work we take on, set out in full.`;
}

/**
 * The home page.
 *
 * THE ROTATION STARTS AT THE ABOUT BAND. The bar, the masthead and the
 * photograph come first and are all fixed colours — iron, iron, and the
 * picture — so the first thing that takes a tint is the first thing a
 * reader reads.
 *
 * THE SERVICES BAND IS IRON, ASKED FOR BY NAME. It is the one block the
 * home page exists to deliver, and the dark is what makes a reader scrolling
 * past stop on it. Iron is deliberately NOT in the rotation; a fourth
 * colour cycling would turn the page into a flag.
 */
function homePage(ctx, copy = {}) {
  const tint = cycling();
  const rows = homeRows(ctx.services, 0);

  const about = (copy.about || []).map(p => `<p>${richText(p)}</p>`).join('\n');

  /* ABSENT IS NOT EMPTY — see Ledger's pages.js for the whole of it.
   * `undefined` means nobody has edited this field and the default stands;
   * an empty string means the owner cleared it on purpose. */
  const lede = undefined === copy.servicesLede
    ? defaultServicesLede()
    : String(copy.servicesLede || '').trim();

  const body = `
${masthead({ h1: homeHeading(ctx.business), sub: copy.sub || '' })}

${band({
    label: copy.aboutHeading || '',
    body: `${plate({ order: ctx.order, slug: 'index', alt: ctx.alt, depth: 0 })}
      ${about}`,
    tint: tint(),
  })}

${divider({ line: copy.firstBreak })}

${band({
    label: 'What we do',
    id: TRADES_ID,
    tint: 'iron',
    /* FOR A CUSTOMER — see the note in Ledger's pages.js, including why
     * this is a JS comment and not an HTML one: an HTML comment inside a
     * template ships into the published page, which happened once, on a
     * live domain, complete with a quoted old draft. */
    body: `${lede ? `<p class="forge-said">${richText(lede)}</p>` : ''}
      ${steps(rows)}`,
  })}

${divider({ line: copy.secondBreak })}

${band({ label: 'When we are open', tint: tint(), body: hours({ hours: ctx.hours }) })}

${band({
    label: 'Where to find us',
    id: WHERE_ID,
    tint: tint(),
    body: mapFrame({ business: ctx.business }),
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
  const tint = cycling();

  const body = `
${masthead({ h1: service.h1 || service.name, sub: service.blurb || '' })}

${band({ label: '', tint: tint(), body: plate({ order: ctx.order, slug: service.slug, alt: ctx.alt, depth }) })}

${/* THE FIRST MENTION OF THE BUSINESS LINKS HOME — 2 November. Nothing is
     written for it: the copy already names the business somewhere, in its
     own words, in a different place on each page, and this marks one of
     them up. Asking the model for a link instead would be the dictated
     sentence again, six times over. See linkHome.js.

     THE TINT FUNCTION IS SHARED WITH THE BANDS BELOW, so the hours and the
     ring carry on the rotation the prose started rather than beginning a
     second one. */''}
${homeward(prose(service.sections, tint), ctx, depth)}

${band({ label: 'When we are open', tint: tint(), body: hours({ hours: ctx.hours }) })}

${band({
    label: 'Next',
    tint: 'iron',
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
 * the number has not. The action is a placeholder the owner replaces, and
 * it is named loudly enough that nobody mistakes it for working.
 *
 * THE FIELD IDS ARE FORGE'S OWN. Ledger uses n/p/e/m, Beacon bn/bp/be/bm,
 * Anvil an/ap/ae/am, Quarry qn/qp/qe/qm, Harbor hn/hp/he/hm, Atlas
 * mn/mp/me/mm, Orchard on/op/oe/om; an eighth structure reusing any of them
 * would be two layouts whose markup cannot be told apart by anything that
 * looks at ids.
 *
 * THE FORM SITS IN A BAND LIKE EVERYTHING ELSE, WHICH IS THE EIGHTH ANSWER.
 * Ledger and Anvil put facts beneath it, Beacon beside it on the right,
 * Quarry on the left, Harbor nothing beside it, Atlas a label in the
 * margin, Orchard the next leaning card. Here it is simply the next colour
 * — a page that broke its own pattern on the one screen where somebody is
 * deciding to get in touch would be the page looking unfinished at the
 * worst possible moment.
 */
function contactPage(ctx, copy = {}) {
  const b = ctx.business;
  const tint = cycling();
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
${masthead({ h1: copy.h1 || `Contact ${b.name || ''}`.trim(), sub: copy.sub || '' })}

${band({ label: '', tint: tint(), body: plate({ order: ctx.order, slug: 'contact', alt: ctx.alt, depth }) })}

${band({
    label: 'Send a message',
    tint: tint(),
    body: `
      <form class="forge-form" action="REPLACE_WITH_YOUR_FORM_ENDPOINT" method="post">
        <label for="fn">Your name</label><input id="fn" name="name" type="text" autocomplete="name">
        <label for="fp">Phone</label><input id="fp" name="phone" type="tel" autocomplete="tel">
        <label for="fe">Email</label><input id="fe" name="email" type="email" autocomplete="email">
        <label for="fm">What is happening?</label><textarea id="fm" name="message"></textarea>
        <button type="submit">Send</button>
        <p class="forge-form__note">Prefer to talk? Call
          <a href="tel:${tel}">${phone}</a>${email ? ` or email
          <a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}.</p>
      </form>`,
  })}

${band({ label: 'What to have ready', tint: tint(), body: `<ul>${ready}</ul>` })}

${band({ label: 'When we are open', tint: tint(), body: hours({ hours: ctx.hours }) })}

${band({
    label: 'Where to find us',
    id: WHERE_ID,
    tint: tint(),
    body: `<p>${esc(b.street || '')}<br>${esc([b.city, b.state].filter(Boolean).join(', '))} ${esc(b.zip || '')}</p>
      ${mapFrame({ business: b })}`,
  })}

${band({
    label: 'Next',
    tint: 'iron',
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
 * THE SECTIONS TAKE TINTS LIKE EVERY OTHER PAGE, so a privacy policy still
 * looks like the site it is on — which on five of the eight it does not.
 */
function legalPage(ctx, slug) {
  const sections = legalSections(ctx.business)[slug] || [];
  const title = PAGE_TITLES[slug] || slug;
  const where = [ctx.business.city, ctx.business.state].filter(Boolean).join(', ');

  const body = `
${masthead({ h1: title })}

${prose(sections, cycling())}`;

  return wrap({
    site: ctx.site,
    slug,
    title: `${title} | ${ctx.business.name || ''}`,
    description: `${title} for ${ctx.business.name || ''}${where ? ` in ${where}` : ''}.`,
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
${masthead({ h1: 'That page is not here' })}

${band({
    label: 'Try',
    tint: 'a',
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
  cycling,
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
