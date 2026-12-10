// test-page-href.js
//
// Whether a site's URLs carry `.html`, and whether all four writers agree.
//
//   node test-page-href.js
//
//
// ⚠ THE BUG THIS FILE EXISTS FOR, AND IT COST A WEEK
//
// Every site published to Cloudflare indexed its home page and nothing
// else. Edwin said three times that it was Cloudflare; I argued it was the
// shared domain, then that it was content quality, then that "crawled -
// currently not indexed" proved Google had seen the real page. All three
// were wrong, and the last one was the worst: Google can crawl a URL and
// still have nothing pointing at it.
//
// Cloudflare Pages serves `/foo.html` as a 308 to `/foo`. No other
// destination this app publishes to does. And this app wrote `.html` into
// all four places that tell a crawler a page exists — the sitemap, the
// canonical, the nav menu and the interlinks. So on Cloudflare:
//
//     the URL with every signal        /foo.html   308, indexes nothing
//     the URL that actually serves     /foo        no sitemap entry,
//                                                  no referring page,
//                                                  canonical points back
//                                                  at the redirect
//
// Search Console, verbatim, on a page that fetched successfully:
//
//     Sitemaps                   No referring sitemaps detected
//     Referring page             None detected
//     User-declared canonical    https://site/foo.html
//     Google-selected canonical  Inspected URL
//
// Google had to OVERRULE the canonical to pick the URL it had just crawled,
// and then found nothing backing that choice.
//
//     A REDIRECT DOES NOT HIDE A PAGE. IT MOVES EVERY SIGNAL ONTO A URL
//     THAT IS NOT THE ONE BEING INDEXED.
//
// THE HOME PAGE WAS THE TELL. buildSitemap writes index.html as the bare
// root, which does not redirect — so it was the one page pointed at
// correctly and the one page that indexed. "Cloudflare only indexes the
// first page" was the symptom; "the first page is the only one we got
// right" was the cause.
//
//
// WHAT THIS SUITE GUARDS
//
// Not the helper — that is four lines. The thing worth testing is that the
// FOUR WRITERS AGREE, because three out of four is the same orphan with
// extra steps, and nothing anywhere goes red when one of them drifts.

'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { urlFile, dropsHtml, dropHtmlWanted, FLAG } = require('./utils/pageHref');
const { canonicalUrl } = require('./utils/canonicalUrl');
const { buildSitemap } = require('./utils/buildSitemap');
const { buildNavMenu } = require('./utils/buildNavMenu');

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(name) { console.log(`\n${name}\n`); }

const DOMAIN = 'the-plano-plumber.my-sites.net';
const cf = extra => ({ domain: DOMAIN, siteMode: 'rankfast', location: 'Plano, TX', [FLAG]: true, ...extra });
const plain = extra => ({ domain: DOMAIN, siteMode: 'rankfast', location: 'Plano, TX', ...extra });

/** Every <loc> a real buildSitemap run writes, over a real folder. */
function sitemapLocs(globalValues) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pagehref-'));

  for (const f of ['index.html', 'contact.html', 'hydro-jetting-plano-tx.html',
    'water-heater-installation-plano-tx.html', 'location-frisco.html', 'privacy-policy.html']) {
    fs.writeFileSync(path.join(dir, f), 'x');
  }

  try {
    buildSitemap(dir, globalValues);
    const xml = fs.readFileSync(path.join(dir, 'sitemap.xml'), 'utf8');
    return (xml.match(/<loc>([^<]+)<\/loc>/g) || []).map(l => l.replace(/<\/?loc>/g, ''));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/* THE REAL TEMPLATE FRAGMENT buildNavMenu LOOKS FOR. Handed anything else
 * it returns the template unchanged — which would make every assertion
 * below pass against an empty string. */
const NAV_TPL = '<div class="collapse navbar-collapse container-nav-menu" id="navbarNav"></div>';

function navHrefs(globalValues) {
  const html = buildNavMenu(NAV_TPL, globalValues,
    [{ filename: 'water heater installation' }, { filename: 'hydro jetting' }],
    '', 'plano-tx', 'index.html', 'aboutus');

  assert.notStrictEqual(html, NAV_TPL, 'buildNavMenu returned the template unchanged');

  return [...String(html).matchAll(/href="([^"]+)"/g)].map(m => m[1]);
}

/* ===================================================================== */

section('THE FLAG');

test('ABSENT MEANS .html STAYS, WHICH IS EVERY CALLER THAT PREDATES THIS', () => {
  /* The WordPress export, a replayed job, a ZIP download. A missing value
   * is "nobody said", not "yes" — the same rule sectionToggle states for
   * the opposite default. */
  assert.strictEqual(dropsHtml({}), false);
  assert.strictEqual(dropsHtml(), false);
  assert.strictEqual(urlFile('contact.html', {}), 'contact.html');

  /* AND ONLY A REAL true. A string 'false' off a form body must not read
   * as on — the mistake wantsApex() was written for. */
  assert.strictEqual(dropsHtml({ [FLAG]: 'false' }), false);
  assert.strictEqual(dropsHtml({ [FLAG]: 'true' }), false);
  assert.strictEqual(dropsHtml({ [FLAG]: 1 }), false);
  assert.strictEqual(dropsHtml({ [FLAG]: true }), true);
});

test('AND IT ONLY TOUCHES .html', () => {
  assert.strictEqual(urlFile('contact.html', cf()), 'contact');
  assert.strictEqual(urlFile('sitemap.xml', cf()), 'sitemap.xml');
  assert.strictEqual(urlFile('robots.txt', cf()), 'robots.txt');
  assert.strictEqual(urlFile('', cf()), '');
  assert.strictEqual(urlFile(null, cf()), '');
});

/* ===================================================================== */

section('⚠ ALL FOUR WRITERS AGREE');

test('THE SITEMAP POINTS AT WHAT CLOUDFLARE SERVES', () => {
  const locs = sitemapLocs(cf());

  assert.ok(locs.includes(`https://${DOMAIN}/water-heater-installation-plano-tx`),
    'the sitemap still lists the .html URL, which Cloudflare 308s away');

  for (const loc of locs) {
    assert.ok(!loc.endsWith('.html'), `${loc} is a redirect, not a destination`);
  }
});

test('AND THE CANONICAL AGREES WITH IT', () => {
  /* THE SIGNAL GOOGLE WAS OVERRULING. A canonical naming a URL that
   * redirects back to the page carrying it is a page arguing with itself. */
  assert.strictEqual(
    canonicalUrl(cf(), 'water-heater-installation-plano-tx.html'),
    `https://${DOMAIN}/water-heater-installation-plano-tx`);
});

test('AND THE NAV MENU AGREES WITH BOTH', () => {
  /* "Referring page: None detected" is this line. */
  const hrefs = navHrefs(cf());

  assert.ok(hrefs.includes('water-heater-installation-plano-tx'), 'the service link kept .html');
  assert.ok(hrefs.includes('contact'), 'the contact link kept .html');

  for (const h of hrefs) {
    assert.ok(!h.endsWith('.html'), `nav link ${h} points at a redirect`);
  }
});

test('AND THE INTERLINKS DO TOO', () => {
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'injectIndexInterlinks.js'), 'utf8');

  assert.match(src, /urlFile\(/, 'the interlinks write their own hrefs, past the shared rule');
});

test('⚠ AND THE SITEMAP AND THE CANONICAL AGREE CHARACTER FOR CHARACTER', () => {
  /* THE PROPERTY THAT ACTUALLY MATTERS, and the one no single-writer test
   * can see. Three of four agreeing is the same orphaned page with extra
   * steps: whichever one drifts, the URL Google indexes loses a signal and
   * nothing anywhere goes red. */
  const locs = sitemapLocs(cf());

  for (const file of ['contact.html', 'hydro-jetting-plano-tx.html', 'location-frisco.html']) {
    const canon = canonicalUrl(cf(), file);

    assert.ok(locs.includes(canon),
      `the canonical for ${file} is ${canon}, which is not in the sitemap`);
  }
});

/* ===================================================================== */

section('AND EVERY OTHER DESTINATION IS UNTOUCHED');

test('.html SURVIVES WHERE IT IS CORRECT', () => {
  /* A downloaded ZIP opened from a folder, and the WordPress export.
   * Stripping the extension there fixes one destination by breaking two. */
  const locs = sitemapLocs(plain());

  assert.ok(locs.includes(`https://${DOMAIN}/water-heater-installation-plano-tx.html`));
  assert.strictEqual(
    canonicalUrl(plain(), 'contact.html'),
    `https://${DOMAIN}/contact.html`);
  assert.ok(navHrefs(plain()).includes('contact.html'));
});

test('THE HOME PAGE IS THE BARE ROOT EITHER WAY', () => {
  /* It always was, and that is why it was the only page that indexed. It
   * must not become /index now that the extension comes off. */
  for (const gv of [cf(), plain()]) {
    assert.strictEqual(canonicalUrl(gv, 'index.html'), `https://${DOMAIN}/`);
    assert.ok(sitemapLocs(gv).includes(`https://${DOMAIN}/`));
    assert.ok(!sitemapLocs(gv).some(l => l.endsWith('/index') || l.endsWith('/index.html')),
      'the home page is listed as index rather than as the root');
  }
});

test('AND A DESIGN SAMPLE STILL POINTS EVERY LINK AT ITSELF', () => {
  /* A sample has no service pages. The menu shows every item — the point
   * is showing an owner what their site would look like — and each link
   * returns to the sample rather than 404ing. Stripping an extension off
   * './' would be a new way to break that. */
  for (const h of navHrefs(cf({ siteMode: 'sample' }))) {
    assert.ok('./' === h || '#' === h, `a sample links out to ${h}`);
  }
});

/* ===================================================================== */

section('⚠ THE WIZARD ASKS, BECAUSE THE DESTINATION IS NOT KNOWABLE');

/* WHY THIS SECTION EXISTS AT ALL — 9 December.
 *
 * Everything above this line was already passing while the fix did nothing
 * whatsoever on a real build. The flag was set from global[siteTarget],
 * which only the app's own Cloudflare door sets, and Edwin does not use it:
 * he builds in Rank Fast, takes the files, and uploads them to Cloudflare
 * Pages himself. So the field was empty, the flag was false, and every site
 * he made carried the `.html` URLs this whole suite proves we no longer
 * write.
 *
 * A green suite over an unreachable branch. The tests were right about the
 * mechanism and silent about whether anything reaches it, which is the one
 * thing nobody checks. */

test('ABSENT STILL FALLS BACK TO THE DESTINATION — NOTHING OLD MOVED', () => {
  /* The WordPress export, a replayed job, the generate-batch route. None of
   * them has ever sent this field and none of them should change today. */
  assert.strictEqual(dropHtmlWanted({}, false), false);
  assert.strictEqual(dropHtmlWanted({}), false);
  assert.strictEqual(dropHtmlWanted(undefined, false), false);

  /* And the door the first fix was written for still works on its own. */
  assert.strictEqual(dropHtmlWanted({}, true), true);
});

test('⚠ A TICKED BOX IS ENOUGH WITH NO DESTINATION AT ALL', () => {
  /* THE WHOLE POINT. This is Edwin's build: Rank Fast, no siteTarget, files
   * uploaded to Cloudflare by hand. Before today every one of these was
   * false and the site went out with .html URLs. */
  assert.strictEqual(dropHtmlWanted({ 'global[dropHtmlExtension]': 'true' }, false), true);
  assert.strictEqual(dropHtmlWanted({ global: { dropHtmlExtension: 'true' } }, false), true);
  assert.strictEqual(dropHtmlWanted({ global: { dropHtmlExtension: true } }, false), true);
  assert.strictEqual(dropHtmlWanted({ 'global[dropHtmlExtension]': 'on' }, false), true);
});

test('BOTH BODY SHAPES, BECAUSE THE FORM AND THE TESTS SEND DIFFERENT ONES', () => {
  /* The wizard submits multipart and arrives flat; a JSON post arrives
   * expanded. A reader that knew one shape would be green here and dead in
   * the browser — which is, precisely, the failure this section exists for. */
  assert.strictEqual(dropHtmlWanted({ 'global[dropHtmlExtension]': '' }, false), false);
  assert.strictEqual(dropHtmlWanted({ global: { dropHtmlExtension: '' } }, false), false);
  assert.strictEqual(dropHtmlWanted({ global: { dropHtmlExtension: false } }, false), false);
  assert.strictEqual(dropHtmlWanted({ 'global[dropHtmlExtension]': 'false' }, false), false);
});

test('AN UNTICKED BOX BEATS THE DESTINATION, SO THE REVIEW STEP CANNOT LIE', () => {
  /* The destination is a guess at where the files go; the box is the
   * customer answering that question. If the guess won, a Cloudflare-door
   * build with the box unticked would show "Page URLs: With .html" on the
   * review step and write the opposite. */
  assert.strictEqual(dropHtmlWanted({ 'global[dropHtmlExtension]': '' }, true), false);
  assert.strictEqual(dropHtmlWanted({ global: { dropHtmlExtension: '' } }, true), false);
});

test('AND THE FLAG IT PRODUCES IS THE ONE THE WRITERS READ', () => {
  /* dropHtmlWanted() answering true is worth nothing if it lands under a
   * different key from the one dropsHtml() looks for. One assertion, and it
   * is the join between the two halves of this fix. */
  const body = { 'global[dropHtmlExtension]': 'true' };

  assert.strictEqual(FLAG, 'dropHtmlExtension');
  assert.strictEqual(dropsHtml({ [FLAG]: dropHtmlWanted(body, false) }), true);
  assert.strictEqual(urlFile('contact.html', { [FLAG]: dropHtmlWanted(body, false) }), 'contact');
});

/* ===================================================================== */

section('THE FLAG IS SET ONCE, FROM THE BOX OR THE DESTINATION');

/* COMMENTS STRIPPED FIRST, EVERY TIME. Twice now a source-regex test of
 * mine has matched its own explanatory prose and passed over the live bug —
 * once on a call inside the comment that disabled it. A test that reads
 * English is not a test. */
function codeOf(file) {
  return fs.readFileSync(path.join(__dirname, 'utils', file), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1');
}

test('runGeneration READS BOTH, AND NOTHING ELSE DECIDES', () => {
  const src = codeOf('runGeneration.js');

  assert.match(src, /\[DROP_HTML\]:\s*dropHtmlWanted\(\s*ctx\.body\s*,/,
    'the flag is no longer set through dropHtmlWanted, so the wizard box is ignored');

  /* AND THE DESTINATION IS STILL FED IN. Dropping it would silently break
   * the app's own Cloudflare door, which has no box of its own to fall back
   * on when a caller posts without the form. */
  assert.match(src, /dropHtmlWanted\(\s*ctx\.body\s*,\s*'cloudflare' === siteTargetOf\(ctx\.body\)\s*\)/,
    'the build destination no longer reaches the flag');

  /* ONE DECISION. Four writers reading four conditions is the drift
   * sectionToggle.js exists because of, and here one disagreement orphans
   * every page on the site. */
  for (const file of ['buildSitemap.js', 'canonicalUrl.js', 'buildNavMenu.js', 'injectIndexInterlinks.js']) {
    assert.ok(!/siteTargetOf|dropHtmlWanted|'cloudflare'/.test(codeOf(file)),
      `${file} decides the URL form for itself instead of reading the flag`);
  }
});

test('⚠ AND THE WIZARD OFFERS THE BOX, UNTICKED, AND REPORTS IT ON REVIEW', () => {
  /* THE LAST LINK IN THE CHAIN, and the one whose absence made the whole
   * suite above meaningless. If no box exists, nothing ever posts the field
   * and dropHtmlWanted falls back to a destination Edwin's builds do not
   * have. */
  const wizard = fs.readFileSync(
    path.join(__dirname, 'public', 'js', 'generateDinamycForm.js'), 'utf8')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const box = wizard.match(/<input[^>]*name="global\[dropHtmlExtension\]"[^>]*>/);

  assert.ok(box, 'the wizard has no .html checkbox, so the fix is unreachable again');
  assert.match(box[0], /type="checkbox"/);

  /* ⚠ THE DEFAULT FOLLOWS THE DOOR — 10 December.
   *
   * It shipped ticked on the 9th, Edwin asked for unticked, and unticked
   * turned out to be wrong for ONE door: /cloudflare-sites/new, where the
   * app publishes to Cloudflare itself and the destination is not in doubt.
   * There, an untouched form said "keep .html" and was obeyed, because
   * dropHtmlWanted() lets a present field outrank the destination and the
   * wizard sends this field on every submit.
   *
   * So `checked` is now CONDITIONAL on the locked destination. Both halves
   * are asserted: a bare `checked` would make every ZIP download and the
   * WordPress export extensionless, and no `checked` at all brings back the
   * day the app's own Cloudflare door shipped redirect URLs. */
  assert.match(box[0], /\$\{publishesToCloudflare\(\) \? 'checked' : ''\}/,
    'the .html box no longer takes its default from the build destination — '
    + 'either it is unconditionally ticked (which breaks ZIP downloads and '
    + 'the WordPress export) or unconditionally unticked (which makes the '
    + "app's own Cloudflare door publish .html URLs again)");

  assert.ok(!/\bchecked\b(?![^$]*LOCKED_TARGET)/.test(box[0].replace(/\$\{[^}]*\}/g, '')),
    'the box carries a plain `checked` as well as the conditional one, so it '
    + 'is ticked on every door');

  /* ⚠ AND THE REVIEW STEP REPORTS IT, which matters MORE with the box
   * unticked than it did with the box ticked.
   *
   * An unticked default means a forgotten tick produces a Cloudflare build
   * that looks perfect and indexes one page. This row is the only place that
   * mistake is visible before Search Console finds it weeks later. It is not
   * decoration on the review screen; it is the mitigation for the default
   * above, and dropping it leaves that default unguarded. */
  assert.match(wizard, /reviewRow\('Page URLs',\s*urlStyleSummary\(\)\)/,
    'the review step does not report how the URLs will be written — with the '
    + 'box unticked by default, this row is the only warning a Cloudflare '
    + 'build is about to go out with .html URLs');
});

/* ===================================================================== */

section('⚠ AND NO WRITER IS LEFT OUT — THE TRIPWIRE');

/* WHY A SWEEP AND NOT A LIST — 9 December, and this is the real lesson.
 *
 * The section above tests four writers because the fix was designed around
 * "the four places that tell Google a page exists". There were eight. The
 * first build after the fix went out with an extensionless nav menu and:
 *
 *     legalLinks.js            the footer legal links AND the hero's
 *                              Book Appointment button, on EVERY page
 *     injectPagesInterlinks.js the service and contact links written into
 *                              body copy on every service page
 *     buildRankFastLinks.js    the contact href handed to that injector
 *     buildMenusForTemplate.js the second nav builder — the single-service
 *                              link and the LOCATIONS dropdown
 *
 * Every one of them was green in this suite, because this suite asked about
 * four files by name. Edwin rebuilt, uploaded, and the live page still had
 * `.html` links in the paragraphs under a nav that no longer did.
 *
 * The locations dropdown is the one that should be frightening: the site we
 * verified against has no location pages, so that writer produced nothing
 * and looked correct. A list of writers cannot catch the writer nobody
 * thought of, and this file's whole subject is four writers disagreeing.
 *
 * SO THIS ASKS THE OPPOSITE QUESTION. Not "do the known writers obey" but
 * "is there a `.html` anywhere in the generator that nobody has accounted
 * for". A new file writing a `.html` href fails here on the day it is
 * written, rather than on a Search Console report five weeks later. */

/* ⚠ SCOPE: THE TOP LEVEL OF utils/ AND NOTHING BELOW IT.
 *
 * Every writer in this pipeline lives there — buildNavMenu, buildSitemap,
 * canonicalUrl, legalLinks, buildMenusForTemplate, both interlink injectors,
 * buildRankFastLinks and the page builders. The subfolders are OTHER
 * pipelines with their own URL rules: localOptions writes directory URLs,
 * wpThemeBuilder emits WordPress permalinks (one of its files holds a PHP
 * regex whose whole job is stripping `.html` from hrefs), and blog,
 * leadScout, github and cloudflareSites are not page output at all.
 *
 * THIS WAS FIRST WRITTEN AS AN EXCLUDE-LIST and it failed on the first real
 * run: I listed the folders I could see in a partial checkout, so
 * wpThemeBuilder — which I did not have — tripped the wire on a GPL licence
 * URL and a `...html` spread operator. An exclude-list fails OPEN on
 * anything its author did not know about, which for a tripwire is backwards.
 *
 * THE COST, STATED PLAINLY: a new URL writer added inside a subfolder is not
 * caught here. That is the right trade while every subfolder is a separate
 * pipeline — but if a static-site writer is ever added under one, it needs
 * its own entry rather than a quiet widening of this scope. */
function isInThisPipeline(dir, entry) {
  return !entry.isDirectory();
}

/* A `.html` in one of these is accounted for, with the reason. Keyed by FILE
 * rather than by line, because lines move and a line-keyed list would have
 * to be re-frozen on every edit — which is how a tripwire becomes something
 * people silence instead of read. */
const ACCOUNTED_FOR = {
  'utils/buildHtaccess.js':        'an Apache DirectoryIndex directive, not an href',
  'utils/buildLocationPages.js':  'the page\'s own filename, handed to canonicalTag and the schema',
  'utils/buildNavMenu.js':        'every href goes through asUrl, which IS urlFile',
  'utils/buildSitemap.js':        'the noindex filename list, and the index.html root test',
  'utils/canonicalUrl.js':        'the index.html root test',
  'utils/checkPlaceholders.js':   'a build-time checker over file extensions',
  'utils/checkStructureParity.js': 'a build-time checker naming pages in its report',
  'utils/currentSite.js':         'counts .html files on disk; writes no URL',
  'utils/injectPagesInterlinks.js': 'continuation lines of a urlFile() call',
  'utils/legalLinks.js':          'the token -> filename map, put through urlFile at the point of use',
  'utils/serviceNames.js':        'an error message shown to the customer',
};

function generatorFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true })
    .filter(entry => isInThisPipeline(dir, entry) && entry.name.endsWith('.js'))
    .map(entry => path.join(dir, entry.name));
}

/* Reading a .html file, writing one, or testing a filename is not writing a
 * URL. canonicalTag/canonicalUrl take a filename and apply urlFile inside. */
const NOT_A_URL = new RegExp([
  'path\\.join', 'readFileSync', 'writeFileSync', 'existsSync', 'readdirSync',
  'unlinkSync', 'rmSync', 'statSync', 'copyFileSync', 'basename', 'endsWith\\(',
  "replace\\('\\.html'", '\\.replace\\(/\\\\\\.html', 'htmlFile:',
  'canonicalTag\\(', 'canonicalUrl\\(',
].join('|'));

test('⚠ EVERY .html IN THE GENERATOR IS EITHER urlFile OR ON THE LIST', () => {
  const unexplained = [];

  for (const file of generatorFiles(path.join(__dirname, 'utils'))) {
    const rel = path.relative(__dirname, file).split(path.sep).join('/');

    /* COMMENTS BLANKED, NOT DELETED, so the line numbers in a failure
     * message still point at the real line. Half the prose in this
     * repository mentions .html. */
    const lines = fs.readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '))
      .replace(/(^|[^:])\/\/[^\n]*/g, '$1')
      .split('\n');

    /* A SINGLE dot, and not a property access.
     *
     * `/\.html/` alone matched `[...html.matchAll(...)]` — the spread
     * operator's third dot plus a variable called `html`. The lookbehind
     * kills `...html`; the lookahead keeps `.htmlFile` out. */
    const HTML_URL = /(?<!\.)\.html(?![A-Za-z0-9_])/;

    lines.forEach((line, i) => {
      if (!HTML_URL.test(line)) return;
      if (NOT_A_URL.test(line)) return;
      if (/urlFile\(|asUrl\(/.test(line)) return;
      if (i > 0 && /urlFile\(|asUrl\(/.test(lines[i - 1])) return;
      if (ACCOUNTED_FOR[rel]) return;

      unexplained.push(`${rel}:${i + 1}  ${line.trim().slice(0, 90)}`);
    });
  }

  assert.deepStrictEqual(unexplained, [],
    'a .html URL is being written outside urlFile().\n\n'
    + unexplained.join('\n')
    + '\n\nEither put it through urlFile(file, globalValues) — see the top of '
    + 'utils/pageHref.js — or add the file to ACCOUNTED_FOR in this test with '
    + 'the reason it is not a URL. Do not widen NOT_A_URL to make this pass.');
});

test('⚠ AND THE JSON-LD ON A LOCATION PAGE NAMES THE SAME URL', () => {
  /* WRITER NUMBER NINE, 10 December, and the sweep above was green over it
   * the whole time.
   *
   * buildLocationPagesSchema puts the page's own URL into `url` and `@id`.
   * It built that from the `pagePath` it is handed — "location-katy-tx.html"
   * — so on a Cloudflare build the structured data claimed the page lived at
   * a URL that redirects, disagreeing with its own canonical.
   *
   *     THE TRIPWIRE CANNOT SEE THIS CLASS OF BUG. It scans for the TEXT
   *     ".html" in a generator file, and there is none in that one: the
   *     extension arrives through a parameter. A scan for a literal cannot
   *     see a value.
   *
   * So this test does not read the source. It CALLS the thing and looks at
   * what comes out, which is the only way to catch a URL assembled from
   * parts. */
  const { buildLocationPagesSchema } = require('./utils/buildLocationPagesSchema');

  const withFlag = buildLocationPagesSchema(
    cf(), 'Katy, TX', 'location-katy-tx.html', {}, 'Plano, TX');

  const urls = [...String(withFlag).matchAll(/"(?:url|@id)"\s*:\s*"([^"]+)"/g)].map(m => m[1]);

  assert.ok(urls.length, 'the location schema names no URLs at all');

  for (const url of urls) {
    assert.ok(!/\.html(\?|#|$)/i.test(url),
      `the location page's structured data points at ${url}, which Cloudflare redirects`);
  }

  /* AND THE OTHER WAY, so this is a test of the flag and not of a blanket
   * strip that would break the ZIP download and the WordPress export. */
  const without = buildLocationPagesSchema(
    plain(), 'Katy, TX', 'location-katy-tx.html', {}, 'Plano, TX');

  assert.match(String(without), /location-katy-tx\.html/,
    'the extension is being stripped even without the flag, which breaks every '
    + 'other destination');
});

test('AND THE FOUR WRITERS FOUND ON 9 DECEMBER READ THE FLAG', () => {
  /* Named explicitly as well as swept, because the sweep above would also go
   * green if somebody deleted these files' links altogether. */
  for (const file of ['legalLinks.js', 'injectPagesInterlinks.js',
    'buildRankFastLinks.js', 'buildMenusForTemplate.js']) {
    const src = codeOf(file);

    assert.match(src, /require\('\.\/pageHref'\)/,
      `${file} writes URLs and no longer reads the .html flag`);
    assert.match(src, /urlFile\(/,
      `${file} imports the flag and does not use it`);
  }
});

test('AND THE LEGAL PAGES NO LONGER HARDCODE EACH OTHER', () => {
  /* Three templates cross-linked each other with the extension written in by
   * hand, which no flag can reach. They are placeholders now, and the three
   * builders have to resolve them or the page ships `{{LEGAL_TERMS}}` as a
   * visible href. */
  for (const tpl of ['privacyPolicyTemplate.html', 'termsOfUseTemplate.html',
    'accessibilityTemplate.html']) {
    const html = fs.readFileSync(path.join(__dirname, 'src', tpl), 'utf8');

    assert.ok(!/href="[a-z-]+\.html"/.test(html),
      `${tpl} still hardcodes a .html href, so the flag cannot reach it`);

    for (const token of ['LEGAL_PRIVACY', 'LEGAL_TERMS', 'LEGAL_ACCESSIBILITY']) {
      assert.ok(html.includes(`{{${token}}}`), `${tpl} lost its ${token} placeholder`);
    }
  }

  for (const builder of ['buildPrivacyPolicyPage.js', 'buildTermsOfUsePage.js',
    'buildAccessibilityPage.js']) {
    assert.match(codeOf(builder), /fillLegalLinks\(/,
      `${builder} does not fill the legal links, so its page ships raw {{LEGAL_*}} tokens`);
  }
});

/* ===================================================================== */

section('⚠ AND NO STYLESHEET SELECTS A LINK BY ITS .html');

/* THE SECOND THING THE .html FIX BROKE, FOUND 9 DECEMBER AND NOT BY A TEST.
 *
 * Designs 5, 7, 8 and 9 draw the CONTACT link as a filled button, and all
 * four selected it with `[href$="contact.html"]` — 62 selectors. Dropping the
 * extension made every one of them miss. The button lost its fill, and the
 * `:not([href$="contact.html"])` exclusions stopped excluding it, so it also
 * grew the underline the other nav links wear.
 *
 * Nothing failed. CSS that matches nothing is not an error, which is what
 * makes this class of break invisible: the HTML was valid, the stylesheet
 * was valid, and the page was wrong. Edwin asked me to turn the contact link
 * into a button — it already was one, and that request is the only reason we
 * found out.
 *
 *     MARKUP AND STYLING MUST NOT AGREE THROUGH A URL.
 *
 * The hook is `.nav-contact` now, written by buildNavMenu.js. */

const THEME_DIR = path.join(__dirname, 'src', 'css', 'themes');

test('⚠ NO THEME TIES A SELECTOR TO A .html href', () => {
  const offenders = [];

  for (const file of fs.readdirSync(THEME_DIR).filter(f => f.endsWith('.css'))) {
    const css = fs.readFileSync(path.join(THEME_DIR, file), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '));

    /* ANY of the attribute operators, not just `$=`. `*="contact.html"` and
     * `^="contact"` would break in exactly the same way. */
    const found = [...css.matchAll(/\[\s*href\s*[$^*|~]?=\s*"[^"]*\.html"\s*\]/g)];

    for (const hit of found) {
      offenders.push(`${file}: ${hit[0]}`);
    }
  }

  assert.deepStrictEqual(offenders, [],
    'a stylesheet selects a link by a .html href.\n\n'
    + offenders.join('\n')
    + '\n\nThat selector matches nothing on a build with the extension '
    + 'dropped, and CSS that matches nothing fails silently. Give the element '
    + 'a class in the builder that writes it — see .nav-contact in '
    + 'utils/buildNavMenu.js — and select on that.');
});

test('AND THE CONTACT LINK CARRIES ITS CLASS IN EVERY URL FORM', () => {
  /* The three forms this href takes. The old attribute selector matched the
   * first only — it never matched './' either, so a design sample showed an
   * unstyled CONTACT link for as long as the button has existed. */
  for (const [what, gv] of [
    ['with .html', plain()],
    ['extensionless', cf()],
    ['a design sample', cf({ siteMode: 'sample' })],
  ]) {
    const html = buildNavMenu(NAV_TPL, gv,
      [{ filename: 'water heater installation' }, { filename: 'hydro jetting' }],
      '', 'plano-tx', 'index.html', 'aboutus');

    const link = String(html).match(/<a class="([^"]*)"[^>]*>\s*CONTACT/);

    assert.ok(link, `no CONTACT link is written for ${what}`);
    assert.ok(link[1].split(/\s+/).includes('nav-contact'),
      `the CONTACT link has no nav-contact class for ${what}, so four designs `
      + `draw it as a plain link: class="${link[1]}"`);
  }
});

test('AND PurgeCSS KEEPS THAT CLASS NAME', () => {
  /* THE HALF THAT ONLY BREAKS IN PRODUCTION. PurgeCSS runs over the built
   * folder and drops any class it cannot find; the safelist is the escape
   * hatch. `nav-contact` is kept by the /^nav/ entry — a name like
   * `contact-btn` would survive every test here and be purged out of the
   * stylesheet on the real build. */
  const config = fs.readFileSync(path.join(__dirname, 'webpack.config.js'), 'utf8');

  assert.match(config, /\/\^nav\//,
    'the PurgeCSS safelist no longer keeps /^nav/, so .nav-contact is purged '
    + 'from production builds and the CONTACT button disappears');
});

/* ===================================================================== */

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
