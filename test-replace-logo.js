// test-replace-logo.js
//
// Swapping the logo on a website that is already live.
//
//   node test-replace-logo.js
//
//
// WHY THIS IS NOT "COPY THE FILE OVER"
//
// Edwin, 10 December: *"will it be a way for me to replace the logo after
// it's been deployed on cloudflare, in other words replace the logo and
// then republish?"* — asked because a demo goes out with a DRAWN wordmark
// whenever the business has no usable logo, and the moment they send theirs
// over, that site is already live.
//
// A rebuild runs in this order:
//
//   1. runGeneration WIPES dist/user_<id> and re-renders from stored words
//   2. siteStore.restoreAssets() copies the kept images back in
//   3. wrangler ships the folder
//
//     SO A FILE WRITTEN INTO dist BEFORE A REBUILD IS DELETED BY IT, AND
//     ONE WRITTEN AFTER IS TOO LATE — THE DEPLOY HAS READ THE FOLDER.
//
// The store is the only copy that outlives a rebuild, which is why this
// writes there and why that is worth a test rather than a comment.
//
// AND THE NAME CANNOT CHANGE. Every <img src> was written from the stored
// model, and restoreAssets copies WITHOUT overwriting — so a new name would
// ship both files, with the markup pointing at the old one.

'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const siteStore = require('./utils/cloudflareSites/siteStore');
const { replaceLogo, namesFrom, MAX_BYTES } = require('./utils/cloudflareSites/replaceLogo');

let passed = 0, failed = 0;

/* ⚠ ONE AT A TIME, AND THAT IS NOT TIDINESS.
 *
 * Every test here shares ONE store folder, because that is what a site
 * has, and liveSite() wipes and rebuilds it to get a known starting point.
 * Started in parallel — which is what pushing promises into an array and
 * awaiting them at the end does — one test deletes the folder another is
 * half way through writing into, and the failures land on whichever test
 * happened to be slowest.
 *
 * Chained onto a queue rather than given a folder each, because the thing
 * under test is a path built from the SITE ID. */
let pending = Promise.resolve();

function atest(name, fn) {
  pending = pending
    .then(fn)
    .then(() => { console.log(`  ok    ${name}`); passed++; })
    .catch(err => { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; });
}

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(t) { console.log(`\n${t}\n`); }

const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'replace-logo-'));
const UPLOADS = path.join(ROOT, 'uploads');

fs.mkdirSync(UPLOADS, { recursive: true });

/* THE STORE, WHERE A LIVE SITE'S IMAGES ACTUALLY LIVE. Pointed at a temp
 * folder through the same env var the module's own default reads, so this
 * never touches a real build. */
process.env.SITE_STORE_ROOT = path.join(ROOT, 'store');

const SITE_ID = 'c'.repeat(24);
const LOGO = 'acme-plumbing-logo.png';
const FAVICON = 'acme-plumbing-favicon-42x42.png';

const sharp = require('sharp');

/** A real image on disk, because sharp is what reads these. */
async function imageAt(file, { width = 300, height = 100, ext = 'png', rgb } = {}) {
  /* ⚠ THE COLOUR IS A PARAMETER, and it had to become one.
   *
   * Every image started the same green, so the favicon redrawn from a NEW
   * logo came out byte-identical to the one redrawn from the old one —
   * and the test that asserts the favicon changed failed against code
   * that was working. A fixture where everything looks alike cannot tell
   * you that two things differ. */
  const img = sharp({
    create: {
      width, height, channels: 4,
      background: Object.assign({ r: 10, g: 120, b: 90, alpha: 1 }, rgb || {}),
    },
  });

  await ('png' === ext ? img.png() : img.jpeg()).toFile(file);

  return file;
}

/** A site whose store already holds a logo and a favicon. */
async function liveSite() {
  const dir = path.join(siteStore.dirFor(SITE_ID), siteStore.ASSETS);

  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });

  await imageAt(path.join(dir, LOGO));
  await imageAt(path.join(dir, FAVICON), { width: 42, height: 42 });

  /* AND A FILE NOTHING IS REPLACING, so the tests can say the rest of the
   * site's images were left alone. */
  await imageAt(path.join(dir, 'hero-1.png'), { width: 800, height: 400 });

  return {
    _id: SITE_ID,
    contentModel: {
      global: { logo: `assets/${LOGO}`, favicon: `assets/${FAVICON}` },
    },
  };
}

const bytesOf = (name) =>
  fs.readFileSync(path.join(siteStore.dirFor(SITE_ID), siteStore.ASSETS, name));

/* ===================================================================== */

section('THE NAMES COME OUT OF THE MODEL');

test('assets/x.png in the model is x.png in the store', () => {
  assert.deepStrictEqual(
    namesFrom({ global: { logo: 'assets/a-logo.png', favicon: 'assets/a-fav.png' } }),
    { logo: 'a-logo.png', favicon: 'a-fav.png' });
});

test('and a model with no logo asks for nothing', () => {
  assert.deepStrictEqual(namesFrom({ global: {} }), { logo: '', favicon: '' });
  assert.deepStrictEqual(namesFrom(null), { logo: '', favicon: '' });
});

/* ===================================================================== */

section('⚠ THE REPLACEMENT GOES INTO THE STORE, UNDER THE OLD NAME');

atest('the bytes change and the filename does not', async () => {
  const site = await liveSite();
  const before = bytesOf(LOGO);

  const upload = await imageAt(path.join(UPLOADS, 'new-logo.png'),
    { width: 400, height: 120, rgb: { r: 10, g: 20, b: 220 } });

  const out = await replaceLogo({ site, file: { path: upload, size: fs.statSync(upload).size } });

  assert.ok(out.ok, out.error);
  assert.strictEqual(out.name, LOGO, 'the logo was written under a new name');

  const after = bytesOf(LOGO);

  assert.ok(!before.equals(after), 'the logo file did not change');

  /* ⚠ AND NO SECOND FILE. restoreAssets copies without overwriting, so a
   * stray file under a new name would be shipped alongside the real one,
   * referenced by nothing and growing the deploy for ever. */
  const files = fs.readdirSync(path.join(siteStore.dirFor(SITE_ID), siteStore.ASSETS));

  assert.deepStrictEqual(files.sort(), [FAVICON, LOGO, 'hero-1.png'].sort(),
    'the store gained or lost a file');
});

atest('⚠ AND THE FAVICON IS REDRAWN FROM THE SAME BYTES', async () => {
  /* A replaced logo beside the old favicon is a tab icon belonging to the
   * business that used to be here. runGeneration does this on every upload;
   * a replacement that skipped it would be a half-replaced identity. */
  const site = await liveSite();
  const before = bytesOf(FAVICON);

  /* A DIFFERENT COLOUR, so "the favicon changed" is a question the bytes
   * can actually answer. */
  const upload = await imageAt(path.join(UPLOADS, 'other-logo.png'),
    { width: 512, height: 512, rgb: { r: 200, g: 30, b: 40 } });

  const out = await replaceLogo({ site, file: { path: upload, size: fs.statSync(upload).size } });

  assert.ok(out.ok, out.error);
  assert.strictEqual(out.favicon, FAVICON, 'the favicon was not redrawn');

  const after = bytesOf(FAVICON);

  assert.ok(!before.equals(after), 'the favicon still belongs to the old logo');

  /* STILL 42x42, which is what the markup asks for. */
  const meta = await sharp(after).metadata();

  assert.strictEqual(meta.width, 42);
  assert.strictEqual(meta.height, 42);
});

atest('AND THE REST OF THE SITE\'S IMAGES ARE NOT TOUCHED', async () => {
  const site = await liveSite();
  const hero = bytesOf('hero-1.png');

  const upload = await imageAt(path.join(UPLOADS, 'l2.png'));

  await replaceLogo({ site, file: { path: upload, size: fs.statSync(upload).size } });

  assert.ok(bytesOf('hero-1.png').equals(hero), 'another image was rewritten');
});

atest('⚠ A JPEG UPLOADED FOR A .png SITE IS WRITTEN AS A PNG', async () => {
  /* THE NAME CANNOT CHANGE — see the header — so the FORMAT has to. A JPEG
   * written under acme-logo.png is a file some browsers refuse to draw, on
   * a site whose markup cannot be corrected without re-rendering every
   * page. */
  const site = await liveSite();

  const upload = await imageAt(path.join(UPLOADS, 'from-phone.jpg'), { ext: 'jpeg' });

  const out = await replaceLogo({ site, file: { path: upload, size: fs.statSync(upload).size } });

  assert.ok(out.ok, out.error);

  const meta = await sharp(bytesOf(LOGO)).metadata();

  assert.strictEqual(meta.format, 'png',
    `the file is a ${meta.format} with a .png name`);
});

/* ===================================================================== */

section('WHAT IT REFUSES, AND WHY IT REFUSES RATHER THAN SHRUGS');

atest('a file that is not an image, with the old logo left intact', async () => {
  /* ⚠ THE OPPOSITE RULE TO THE DEMO BUILDER, deliberately. There, a logo
   * that cannot be read is one of several normal outcomes and the wordmark
   * is drawn. Here somebody chose a file and pressed a button, so silently
   * keeping the old logo would be a screen that lies about what it did. */
  const site = await liveSite();
  const before = bytesOf(LOGO);

  const notAnImage = path.join(UPLOADS, 'notes.png');
  fs.writeFileSync(notAnImage, 'this is not a png', 'utf8');

  const out = await replaceLogo({
    site, file: { path: notAnImage, size: fs.statSync(notAnImage).size },
  });

  assert.strictEqual(out.ok, false, 'a text file was accepted as a logo');
  assert.match(out.error, /image/i, `the reason does not say why: ${out.error}`);

  /* ⚠ AND THE LIVE SITE'S LOGO SURVIVED. sharp writes beside and renames
   * over, so a failure half way through cannot truncate the only copy. */
  assert.ok(bytesOf(LOGO).equals(before), 'the live logo was damaged by a failure');

  const files = fs.readdirSync(path.join(siteStore.dirFor(SITE_ID), siteStore.ASSETS));

  assert.ok(!files.some(f => f.startsWith('.new-')),
    'a half-written temp file was left in the store');
});

atest('a site whose model names no logo', async () => {
  const site = await liveSite();
  site.contentModel.global.logo = '';

  const upload = await imageAt(path.join(UPLOADS, 'l3.png'));

  const out = await replaceLogo({ site, file: { path: upload, size: fs.statSync(upload).size } });

  assert.strictEqual(out.ok, false);
  assert.match(out.error, /no logo file/i);
});

atest('a site whose images were never kept', async () => {
  /* Published before capture() existed. The file would go into a folder
   * nothing reads, and the owner would be told it worked. */
  const site = await liveSite();

  fs.rmSync(path.join(siteStore.dirFor(SITE_ID), siteStore.ASSETS),
    { recursive: true, force: true });

  const upload = await imageAt(path.join(UPLOADS, 'l4.png'));

  const out = await replaceLogo({ site, file: { path: upload, size: fs.statSync(upload).size } });

  assert.strictEqual(out.ok, false);
  assert.match(out.error, /not kept|publish/i);
});

atest('no file at all', async () => {
  const site = await liveSite();

  assert.strictEqual((await replaceLogo({ site })).ok, false);
  assert.strictEqual((await replaceLogo({ site, file: {} })).ok, false);
});

atest('and a file over the size limit', async () => {
  const site = await liveSite();
  const upload = await imageAt(path.join(UPLOADS, 'big.png'));

  const out = await replaceLogo({
    site, file: { path: upload, size: MAX_BYTES + 1 },
  });

  assert.strictEqual(out.ok, false);
  assert.match(out.error, /MB/);
});

/* ===================================================================== */

section('⚠ AND THE REBUILD IS WHAT PUTS IT ON THE INTERNET');

test('the store is where a rebuild reads from, not dist', () => {
  /* ASSERTED ON rebuildJob's OWN ORDER, because the whole design rests on
   * it: re-render, THEN restore, THEN publish. If restoreAssets ever moved
   * above the re-render, every replacement would be wiped by the thing
   * meant to publish it — and the site would go up with its old logo and
   * no error anywhere. */
  const src = fs.readFileSync(
    path.join(__dirname, 'utils', 'cloudflareSites', 'rebuildJob.js'), 'utf8');

  const rendered = Math.max(src.indexOf('runGeneration({'), src.indexOf('rerenderLocalOptions('));
  const restored = src.indexOf('siteStore.restoreAssets(');
  const published = src.indexOf('publishNow(');

  assert.ok(rendered > -1 && restored > -1 && published > -1,
    'the rebuild no longer looks like render, restore, publish');

  assert.ok(rendered < restored,
    'the assets are restored before the re-render, which wipes them');
  assert.ok(restored < published,
    'the site is published before its images are put back');
});

/* ===================================================================== */

pending.then(() => {
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* temp */ }

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
});
