// test-lead-scout-logo.js
//
// Taking the business's own logo off their website.
//
//   node test-lead-scout-logo.js
//
// AGAINST A REAL BROWSER AND REAL PAGES, served from 127.0.0.1. That is
// unusual for this project and it is not laziness about stubbing:
//
//     EVERY INTERESTING CASE HERE IS A FACT ABOUT A RENDERED PAGE.
//     Whether an image is inside the header, how wide it is drawn, how
//     wide it really is, whether it is below the fold — none of these
//     exist in the markup. A stub would be asserting my own idea of what
//     a browser does, which is the thing most likely to be wrong.
//
// The pages below are the shapes small-business sites actually come in,
// and each one was written because it breaks a selector that looked
// obviously right.
//
// If Playwright cannot start, the suite SAYS SO AND FAILS rather than
// passing with nothing run — the lesson from the --look filter, which sat
// silently doing nothing for a week because no browser meant no grade
// meant nothing dropped.

'use strict';

const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const { grabLogo, extensionFor, MIN_RASTER_WIDTH } = require('./utils/leadScout/findLogo');

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

async function atest(name, fn) {
  try { await fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(name) { console.log(`\n${name}\n`); }

/* ------------------------------------------------------ the images */

/**
 * A PNG of a given size, made with sharp — the same library the floor
 * measures with, so the test cannot pass by agreeing with itself about a
 * hand-rolled header.
 */
let sharp;
try { sharp = require('sharp'); } catch { /* reported below */ }

const png = (w, h, alpha = false) => sharp({
  create: {
    width: w, height: h, channels: alpha ? 4 : 3,
    background: alpha ? { r: 0, g: 80, b: 160, alpha: 0 } : { r: 0, g: 80, b: 160 },
  },
}).png().toBuffer();

/* ------------------------------------------------------- the pages */

const PAGES = {

  /* The site that names its own logo. Note the <img> in the header is a
     DIFFERENT file, and a worse one: if json-ld does not win, this fails. */
  '/ld': `<!doctype html><html><head>
    <script type="application/ld+json">
    {"@context":"https://schema.org","@type":"Dentist","name":"Ward Dental",
     "logo":{"@type":"ImageObject","url":"/img/true-logo.png"}}
    </script></head>
    <body><header><img class="logo" src="/img/header-logo.png" width="300"></header></body></html>`,

  /* The ordinary case: one image in the header with "logo" in its class. */
  '/header': `<!doctype html><html><body>
    <header><a href="/"><img class="site-logo" src="/img/true-logo.png"></a></header>
    <main><img src="/img/hero.png"></main></body></html>`,

  /* ⚠ THE SITE THAT BREAKS `header img`. Its header is the whole fold, so
     the first image inside it is a 1400px hero. The logo is the small one
     in the nav, and it is not called "logo" either — it is "brand". */
  '/fold': `<!doctype html><html><body>
    <header style="height:600px">
      <nav><a href="/"><img class="brand" src="/img/true-logo.png"></a></nav>
      <img src="/img/hero.png" width="1400" height="500">
    </header></body></html>`,

  /* ⚠ THE SITE THAT BREAKS `a[href="/"] img`. The payment-methods strip in
     the footer is inside a link home. It is also below the fold, which is
     the fact that actually saves us. */
  '/footer': `<!doctype html><html><body>
    <header><img class="logo" src="/img/true-logo.png"></header>
    <div style="height:1200px"></div>
    <footer><a href="/"><img src="/img/hero.png" width="400"></a></footer></body></html>`,

  /* The small logo with a usable touch icon. The header image is 90px —
     under the floor — so the walk has to carry on rather than give up. */
  '/small': `<!doctype html><html><head>
    <link rel="apple-touch-icon" href="/img/touch.png"></head>
    <body><header><img class="logo" src="/img/tiny.png"></header></body></html>`,

  /* An inline SVG logo, which is worth more than any raster here. */
  '/svg': `<!doctype html><html><body><header><a href="/">
    <svg width="180" height="48" xmlns="http://www.w3.org/2000/svg">
      <rect width="180" height="48" fill="#043"></rect></svg>
    </a></header></body></html>`,

  /* A site with no logo at all. The hero must NOT be returned. */
  '/none': `<!doctype html><html><body>
    <main><img src="/img/hero.png" width="1400" height="500"></main></body></html>`,

  /* Everything present is too small, and there is no touch icon. */
  '/toosmall': `<!doctype html><html><body>
    <header><img class="logo" src="/img/tiny.png"></header></body></html>`,
};

let server, origin, shots;

async function start() {
  const images = {
    '/img/true-logo.png': await png(420, 120, true),
    '/img/header-logo.png': await png(300, 90),
    '/img/hero.png': await png(1400, 500),
    '/img/touch.png': await png(180, 180),
    '/img/tiny.png': await png(90, 30),
  };

  server = http.createServer((req, res) => {
    const url = req.url.split('?')[0];

    if (images[url]) {
      res.writeHead(200, { 'Content-Type': 'image/png' });
      return res.end(images[url]);
    }
    if (PAGES[url]) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(PAGES[url]);
    }
    res.writeHead(404).end('no');
  });

  await new Promise(done => server.listen(0, '127.0.0.1', done));
  origin = `http://127.0.0.1:${server.address().port}`;
  shots = fs.mkdtempSync(path.join(os.tmpdir(), 'scout-logo-'));
}

/* ------------------------------------------------------ the browser */

let chromium, browser;

async function openBrowser() {
  ({ chromium } = require('playwright'));

  /* THE SAME CASCADE scanSite.js USES: the bundled browser first, then an
     installed Chrome. macOS 12 cannot run the bundled chromium at all,
     which is the machine this is most likely to be run on. */
  try {
    browser = await chromium.launch();
  } catch {
    browser = await chromium.launch({ channel: 'chrome' });
  }
}

/** One page, loaded and handed to grabLogo exactly as scanSite does. */
async function on(route, stem) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

  try {
    await page.goto(origin + route, { waitUntil: 'load' });
    await page.waitForTimeout(150);
    return await grabLogo(page, { dir: shots, stem });
  } finally {
    await page.close().catch(() => {});
  }
}

(async () => {

if (!sharp) {
  console.log('\n  FAIL  sharp is not installed, so no fixture images can be made\n');
  process.exit(1);
}

try {
  await openBrowser();
} catch (err) {
  /* ⚠ LOUD, NOT SKIPPED. A suite that quietly passes when it could not run
     is the exact failure this project has already had once. */
  console.log('\n  FAIL  no browser could be started, so nothing here was tested');
  console.log(`        ${err.message}`);
  console.log('        Fix with `npx playwright install chromium`, or install Chrome.\n');
  process.exit(1);
}

await start();

/* ===================================================================== */

section('WHERE THE LOGO COMES FROM');

await atest('JSON-LD WINS, EVEN AGAINST AN IMAGE IN THE HEADER', async () => {
  const got = await on('/ld', 'ld');

  assert.ok(got, 'nothing was found');
  assert.strictEqual(got.how, 'json-ld');
  assert.strictEqual(got.width, 420, 'it took the header image, not the named logo');
});

await atest('AND OTHERWISE THE IMAGE IN THE HEADER', async () => {
  const got = await on('/header', 'header');

  assert.ok(got, 'nothing was found');
  assert.strictEqual(got.how, 'header-img');
  assert.strictEqual(got.width, 420);
});

await atest('⚠ NOT THE HERO, ON A SITE WHOSE HEADER IS THE WHOLE FOLD', async () => {
  /* `header img` returns the 1400px hero here, and it is first in the
     document. The logo is the 420px one in the nav, called "brand". */
  const got = await on('/fold', 'fold');

  assert.ok(got, 'nothing was found');
  assert.strictEqual(got.width, 420, 'it took the hero');
});

await atest('⚠ NOT THE PAYMENT STRIP IN A FOOTER THAT LINKS HOME', async () => {
  const got = await on('/footer', 'footer');

  assert.ok(got, 'nothing was found');
  assert.strictEqual(got.width, 420, 'it took the footer image');
});

await atest('AN INLINE <svg> IS TAKEN AS MARKUP, NOT FETCHED', async () => {
  const got = await on('/svg', 'svg');

  assert.ok(got, 'nothing was found');
  assert.strictEqual(got.how, 'inline-svg');
  assert.match(path.basename(got.file), /\.svg$/);
  assert.match(fs.readFileSync(got.file, 'utf8'), /^<svg/);
  assert.strictEqual(got.transparent, true);
});

/* ===================================================================== */

section('THE FLOOR');

await atest(`A RASTER UNDER ${MIN_RASTER_WIDTH}px IS REFUSED`, async () => {
  const got = await on('/toosmall', 'toosmall');

  assert.strictEqual(got, null,
    'a 90px logo was accepted, and it will be stretched into a 250px slot');
});

await atest('⚠ BUT THE WALK CARRIES ON TO THE NEXT CANDIDATE', async () => {
  /* THE BUG THIS CASE WAS WRITTEN AFTER. The first version picked one
     candidate in the page and let the floor judge it in node — so a site
     with a 90px header logo and a perfectly good 180px touch icon got
     nothing at all.

         THE BEST CANDIDATE AND THE BEST USABLE CANDIDATE ARE NOT THE
         SAME THING, AND ONLY ONE OF THEM CAN BE DECIDED IN THE PAGE. */
  const got = await on('/small', 'small');

  assert.ok(got, 'it gave up at the first candidate instead of walking on');
  assert.strictEqual(got.how, 'apple-touch-icon');
  assert.strictEqual(got.width, 180);
});

await atest('AND A SITE WITH NO LOGO RETURNS NOTHING, NOT THE HERO', async () => {
  /* The quiet failure this guards: returning SOMETHING always. A hero
     photograph in a logo slot is worse than the wordmark the app draws,
     and nobody would notice until a customer did. */
  const got = await on('/none', 'none');

  assert.strictEqual(got, null, 'the hero was returned as a logo');
});

await atest('AND TRANSPARENCY IS RECORDED, NOT USED AS THE FLOOR', async () => {
  /* It decides whether a logo can sit on a dark header. It says nothing
     about whether it can be made bigger, and the floor is about size. */
  const clear = await on('/header', 'clear');
  const solid = await on('/small', 'solid');

  assert.strictEqual(clear.transparent, true, 'an alpha PNG was read as opaque');
  assert.strictEqual(solid.transparent, false, 'an opaque PNG was read as transparent');
});

/* ===================================================================== */

section('WHAT IT WRITES');

await atest('THE FILE IS NAMED AFTER THE LEAD AND SITS WITH THE SCREENSHOTS', async () => {
  const got = await on('/header', 'example-com-1234abcd');

  assert.strictEqual(path.dirname(got.file), shots);
  assert.strictEqual(path.basename(got.file), 'example-com-1234abcd-logo.png');
  assert.ok(fs.statSync(got.file).size > 0, 'the file is empty');
});

test('AND THE EXTENSION COMES FROM THE TYPE, THEN THE URL', () => {
  /* A logo served as image/png from /logo (no extension) must not be
     written as a file with no extension: `assets/logo` is an <img> that
     silently does not load, which runGeneration.js already records at
     length for uploaded logos. */
  assert.strictEqual(extensionFor('image/png', 'https://x.test/logo'), '.png');
  assert.strictEqual(extensionFor('image/svg+xml', 'https://x.test/a'), '.svg');
  assert.strictEqual(extensionFor('', 'https://x.test/logo.webp?v=3'), '.webp');
  assert.strictEqual(extensionFor('text/html', 'https://x.test/logo'), '',
    'an HTML error page was about to be written as a logo');
  assert.strictEqual(extensionFor('', 'https://x.test/whatever'), '');
});

await atest('AND A CANDIDATE THAT 404s IS NOT A CRASH', async () => {
  const page = await browser.newPage();
  await page.setContent(`<header><img class="logo" src="${origin}/img/gone.png"></header>`);

  const got = await grabLogo(page, { dir: shots, stem: 'gone' });
  await page.close();

  assert.strictEqual(got, null);
});

await atest('AND NEITHER IS A PAGE WITH NO dir OR stem', async () => {
  const page = await browser.newPage();
  await page.goto(origin + '/header');

  assert.strictEqual(await grabLogo(page, { dir: shots }), null);
  assert.strictEqual(await grabLogo(page, { stem: 'x' }), null);
  assert.strictEqual(await grabLogo(null, { dir: shots, stem: 'x' }), null);

  await page.close();
});

/* ===================================================================== */

section('IT IS WIRED INTO THE SCAN');

test('scanSite PASSES A STEM AND RETURNS WHAT CAME BACK', () => {
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'leadScout', 'scanSite.js'), 'utf8');

  assert.match(src, /require\('\.\/findLogo'\)/, 'scanSite does not load findLogo');
  assert.match(src, /grabLogo\(page, \{/, 'the page is never asked for a logo');
  assert.match(src, /logo: \(rendered && rendered\.logo\)/,
    'the logo is grabbed and then dropped on the floor');
});

test('AND IT IS TAKEN AT DESKTOP WIDTH, NOT PHONE WIDTH', () => {
  /* A phone viewport is where sites swap the full logo for a square mark,
     hide it behind a burger, or drop it. The grab has to come after the
     resize to 1280 — which is an ORDER, and order is invisible from any
     one line. */
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'leadScout', 'scanSite.js'), 'utf8');

  const resize = src.indexOf('setViewportSize({ width: 1280');
  const grab = src.indexOf('grabLogo(page, {');

  assert.notStrictEqual(resize, -1, 'the desktop resize is gone');
  assert.notStrictEqual(grab, -1, 'the logo grab is gone');
  assert.ok(resize < grab, 'the logo is taken at phone width, where it is often not shown');
});

test('AND AN UNREACHABLE SITE HAS THE SAME KEYS AS A SCANNED ONE', () => {
  /* The two return shapes drifting apart is how `undefined` reaches a
     Mongoose field and a page prints the word. */
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'leadScout', 'scanSite.js'), 'utf8');

  for (const key of ['logo:', 'logoHow:', 'logoWidth:', 'logoHeight:', 'logoTransparent:']) {
    const hits = src.split(key).length - 1;
    assert.ok(hits >= 2, `${key} is on one return shape but not the other`);
  }
});

/* ===================================================================== */

if (server) server.close();
if (browser) await browser.close().catch(() => {});
try { fs.rmSync(shots, { recursive: true, force: true }); } catch {}

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);

})();
