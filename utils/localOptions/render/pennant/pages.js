// utils/localOptions/render/pennant/pages.js
//
// Pennant's eleven pages: home, six services, contact, three legal, 404.
//
// WHAT GOES IN THE COLUMNS AND WHAT DOES NOT.
//
// This structure sets its PROSE in two columns and nothing else. The
// services strip, the hours table, the map and the ring are each one
// object; splitting a table down the middle of a page is not a layout, it
// is a bug with a stylesheet. So every call to split() says whether its
// body is prose, and only prose flows.
//
//     A COLUMN FLOW IS FOR TEXT THAT CAN BE CUT ANYWHERE. EVERYTHING
//     ELSE ON THIS PAGE CANNOT.
//
// AND THE HEADINGS STAY OUT OF IT, which split() handles: a heading inside
// the flow is stranded at the foot of column one with its paragraph at the
// top of column two.
//
// NO COUNTER ANYWHERE, like Meridian and Kiln. The slant on the tabs is one
// rule in the stylesheet and the columns are one property; nothing here
// needs to know what number a section is.
//
// WHAT THIS FILE OWNS AND WHAT IT DOES NOT. It owns the markup of each page
// and the order of the splits on it. It does not own the ring, the two-link
// body cap, the hero rotation, the schema, the canonical, the Search
// Console tags, the legal copy, which services exist or what a page is
// called.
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
// the sake of it: the photograph sits inside the masthead, under the
// poster type and above its rule, which is where a front page puts one.
//
//   node test-local-options-pennant.js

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
  document: wrap,
} = require('./chrome');

const { contextFor, telFor, homeHeading } = require('../common');
const { richText } = require('../richText');
const { linkHome } = require('../linkHome');
const { localBusiness, serviceNode } = require('../schema');
const { legalSections } = require('../legalText');

/**
 * `{ heading, paragraphs }[]` -> one split per section, prose in columns.
 *
 * THE FIRST PARAGRAPH OF THE FIRST SECTION IS THE LEAD, and only that one.
 * An empty heading opens the page without one, which is how every body here
 * starts: the H1 is in the banner, and an h2 immediately under it saying
 * the same thing twice is the commonest shape of generated page there is.
 *
 * richText, NOT esc — and richText escapes first. An owner editing a live
 * site can put a link in a sentence; see that file for why the order is
 * escape-then-convert rather than allow-some-HTML.
 */
/**
 * The service page's story.
 *
 * ⚠ ONE FLOW FOR THE WHOLE STORY, NOT ONE PER SECTION — 20 November, and
 * the first version did it the other way.
 *
 * Every structure before this one maps each section to its own band, and
 * every structure before this one is right to: a band is a full-width
 * stripe and five of them is a page. Copying that shape here gave each
 * SECTION its own pair of columns — and a section is one or two
 * paragraphs, so the rendered page was five separately balanced blocks of
 * two or three lines, each with a full-height column rule standing beside
 * three lines of text.
 *
 *     THAT IS NOT A STORY SET IN COLUMNS. IT IS FIVE PARAGRAPHS EACH
 *     BROKEN IN HALF.
 *
 * A broadsheet runs ONE story down the columns and puts its sub-headings
 * inside the flow, which is what this now does. The theme's note about
 * keeping headings out of the columns is about the SECTION heading above
 * the flow — the one with the kicker — and that is still outside it. These
 * are the story's own sub-headings and they belong in the text, with
 * break-after: avoid holding each one against its first paragraph.
 *
 * FOUND BY LOOKING AT IT. Both versions rendered, neither threw, and no
 * test in any of the eleven suites would have called the first one wrong.
 */
function prose(sections = []) {
  const story = sections.map((section, i) => {
    const head = section.heading
      ? `<h2 class="pennant-subhead">${esc(section.heading)}</h2>`
      : '';

    const body = (section.paragraphs || []).map((text, j) => {
      const lead = 0 === i && 0 === j ? ' class="pennant-lead"' : '';

      return `<p${lead}>${richText(text)}</p>`;
    }).join('\n');

    return `${head}\n${body}`;
  }).join('\n');

  return split({ body: story });
}

/**
 * crest + main + anchor, the same on all eleven.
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
  return `${crest({
    business: ctx.business,
    logo: ctx.logo,
    current: slug,
    services: ctx.services,
    depth,
  })}
<main id="${MAIN_ID}">
${body}
</main>
${anchor({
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
/* AND PENNANT'S CARRIES NO "WE", WHICH IS NOT A STYLE CHOICE.
 *
 * This voice forbids the first person in the BODY — the only one of the
 * twenty that does — because "we" is what turns a report back into a
 * pitch. Its own suite checks the rendered page for the word.
 *
 * THE OLD "this trade" WORDING WAS RIGHT HERE AND WRONG IN THIRTEEN
 * OTHERS. When the shared sentence was replaced on 27 November this one
 * was given "What we do, in six parts" along with the rest, and Pennant's
 * suite caught it on the deploy: index.html says "we".
 *
 *     A SENTENCE THAT IS WRONG IN FOURTEEN PLACES CAN STILL BE RIGHT IN
 *     ONE OF THEM. THE FOURTEENTH IS THE ONE THAT HAS A REASON. */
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
  return `The work, in ${inWords(SERVICE_COUNT)} parts, and what each one covers.`;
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
${banner({
    h1: homeHeading(ctx.business),
    sub: copy.sub || '',
    under: shot({ order: ctx.order, slug: 'index', alt: ctx.alt, depth: 0 }),
  })}

${split({ kicker: 'About', heading: copy.aboutHeading || '', body: about })}

${streamer({ line: copy.firstBreak })}

${split({
    kicker: 'Services',
    /* ⚠ NO FIRST PERSON IN ANY HEADING ON THIS STRUCTURE, and it is a rule
     * rather than a taste — see the note over clock() in chrome.js. Eleven
     * layouts say "What we do", "When we are open" and "Where to find us"
     * here, and all eleven are right to. Pennant's prompt forbids the
     * words we, us and our on the page, so printing them in the headings
     * above the copy is the renderer overruling the brief in the one
     * place the reader looks first.
     *
     * AND NONE OF THE THREE MAY RESTATE ITS KICKER, which is the other
     * trap: Services/Services, Hours/Hours and Address/Address is the
     * same word twice at two sizes, which is how Beacon's services list
     * ended up on the page twice. */
    heading: 'The work, job by job',
    id: TRADES_ID,
    navy: true,
    /* NOT A FLOW. The strip is one object and a column rule through the
     * middle of it would cut a tab in half.
     *
     * FOR A CUSTOMER — see the note in Ledger's pages.js, including why
     * this is a JS comment and not an HTML one: an HTML comment inside a
     * template ships into the published page, which happened once, on a
     * live domain, complete with a quoted old draft. */
    flow: false,
    body: `${lede ? `<p class="pennant-aside">${richText(lede)}</p>` : ''}
      ${tabs(rows)}`,
  })}

${streamer({ line: copy.secondBreak })}

${split({
    kicker: 'Hours',
    heading: 'Open and closed',
    flow: false,
    body: clock({ hours: ctx.hours }),
  })}

${split({
    kicker: 'Address',
    heading: 'On the map',
    id: WHERE_ID,
    flow: false,
    body: `${post({ business: ctx.business })}${locale({ business: ctx.business })}`,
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
 * One service page.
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
${banner({
    h1: service.h1 || service.name,
    sub: service.blurb || '',
    under: shot({ order: ctx.order, slug: service.slug, alt: ctx.alt, depth }),
  })}

${/* THE FIRST MENTION OF THE BUSINESS LINKS HOME — 2 November. Nothing is
     written for it: the copy already names the business somewhere, in its
     own words, in a different place on each page, and this marks one of
     them up. See linkHome.js. */''}
${homeward(prose(service.sections), ctx, depth)}

${split({
    kicker: 'Hours',
    heading: 'Open and closed',
    flow: false,
    body: clock({ hours: ctx.hours }),
  })}

${split({
    kicker: 'Next',
    heading: 'Next',
    navy: true,
    flow: false,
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
 * AND THE FORM IS NOT IN THE FLOW. A form split down the middle of a page
 * puts the Send button in a different column from the field above it.
 *
 * THE FIELD IDS ARE PENNANT'S OWN: pn/pp/pe/pm. Ledger n/p/e/m, Beacon
 * bn/..., Anvil an/..., Quarry qn/..., Harbor hn/..., Atlas mn/...,
 * Orchard on/..., Forge fn/..., Lantern ln/..., Meridian mdn/..., Kiln
 * kn/....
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
${banner({
    h1: copy.h1 || `Contact ${b.name || ''}`.trim(),
    sub: copy.sub || '',
    under: shot({ order: ctx.order, slug: 'contact', alt: ctx.alt, depth }),
  })}

${split({
    kicker: 'Message',
    heading: 'Send a message',
    flow: false,
    body: `
      <form class="pennant-slip" action="REPLACE_WITH_YOUR_FORM_ENDPOINT" method="post">
        <label for="pn">Your name</label><input id="pn" name="name" type="text" autocomplete="name">
        <label for="pp">Phone</label><input id="pp" name="phone" type="tel" autocomplete="tel">
        <label for="pe">Email</label><input id="pe" name="email" type="email" autocomplete="email">
        <label for="pm">What is happening?</label><textarea id="pm" name="message"></textarea>
        <button type="submit">Send</button>
        <p class="pennant-aside">Prefer to talk? Call
          <a href="tel:${tel}">${phone}</a>${email ? ` or email
          <a href="mailto:${esc(email)}">${esc(email)}</a>` : ''}.</p>
      </form>`,
  })}

${split({
    kicker: 'Before you call',
    heading: 'What to have ready',
    navy: true,
    flow: false,
    body: `<ul>${ready}</ul>`,
  })}

${split({
    kicker: 'Hours',
    heading: 'Open and closed',
    flow: false,
    body: clock({ hours: ctx.hours }),
  })}

${split({
    kicker: 'Address',
    heading: 'On the map',
    id: WHERE_ID,
    flow: false,
    body: `${post({ business: b })}${locale({ business: b })}`,
  })}

${split({
    kicker: 'Next',
    heading: 'Next',
    flow: false,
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
${banner({ h1: heading })}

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
${banner({ h1: 'That page is not here' })}

${split({
    kicker: 'Try',
    flow: false,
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
