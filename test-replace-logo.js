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
const { replaceLogo, applyLogo, namesFrom, baseStem, MAX_BYTES }
  = require('./utils/cloudflareSites/replaceLogo');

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

/**
 * How many pixels across the picture actually occupies.
 *
 * Walks the middle row and finds the first and last pixel that is not
 * transparent padding. Used instead of sharp's trim(), which returned the
 * full canvas for a fully transparent border.
 */
async function drawnWidth(buffer) {
  const { data, info } = await sharp(buffer).ensureAlpha().raw()
    .toBuffer({ resolveWithObject: true });

  const row = Math.floor(info.height / 2);

  let first = -1;
  let last = -1;

  for (let x = 0; x < info.width; x += 1) {
    if (data[(row * info.width + x) * 4 + 3] > 0) {
      if (first < 0) first = x;
      last = x;
    }
  }

  return first < 0 ? 0 : last - first + 1;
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

atest('⚠ THE NEW LOGO TAKES A NAME OF ITS OWN, AND THE OLD ONE GOES', async () => {
  /* THE BUG THIS REPLACES PUBLISHED THE OLD LOGO TWICE.
   *
   * Keeping the filename looked obviously right — change the bytes, every
   * <img src> already points there, no re-render needed. But a rebuild
   * RE-RENDERS FIRST and restores the store's images after, copying only
   * what is not already in the folder. The re-render writes a logo of its
   * own under that name, so the replacement was skipped every time:
   *
   *     cfSites.edit.rebuilt  assetsRestored: 0  assetsAlreadyThere: 13
   *
   *     A FILE THAT CANNOT WIN A NAME COLLISION MUST NOT ENTER ONE.
   */
  const site = await liveSite();

  const upload = await imageAt(path.join(UPLOADS, 'new-logo.png'),
    { width: 400, height: 120, rgb: { r: 10, g: 20, b: 220 } });

  const out = await replaceLogo({ site, file: { path: upload, size: fs.statSync(upload).size } });

  assert.ok(out.ok, out.error);

  assert.notStrictEqual(out.name, LOGO,
    'the replacement reuses the old name, so the rebuild will skip it');
  assert.match(out.name, /^acme-plumbing-logo-[a-z0-9]+\.png$/,
    `the new name is not recognisable: ${out.name}`);

  const files = fs.readdirSync(path.join(siteStore.dirFor(SITE_ID), siteStore.ASSETS));

  assert.ok(files.includes(out.name), 'the new logo is not in the store');

  /* ⚠ AND THE OLD FILE IS GONE. restoreAssets copies EVERYTHING in this
   * folder into the build, so a left-behind logo would ship on every
   * publish from now on, referenced by nothing. */
  assert.ok(!files.includes(LOGO), 'the old logo is still in the store and will keep shipping');

  /* AND THE PATHS COME BACK AS THE MODEL STORES THEM, so the caller
   * copies rather than composes — a model saying `acme-logo.png` where
   * the markup wants `assets/acme-logo.png` is a broken image. */
  assert.strictEqual(out.logo, `assets/${out.name}`);
});

test('⚠ THE STAMPS DO NOT ACCUMULATE', () => {
  /* THEY DID, AND THE LOG SHOWED IT AFTER TWO UPLOADS:
   *
   *     saffell-plumbing-heating-inc-dallas-tx-logo-mxi6crnx-mxi7gdtr.png
   *
   * The stem came from the CURRENT filename, which already carried the
   * previous stamp. Cosmetic at two; a path nothing will accept at twenty.
   *
   * ⚠ AND THE PREFIX MUST SURVIVE. "saffell-plumbing" ends in an
   * eight-letter word, the same length as a stamp — it is safe only
   * because the match is anchored at the end and stops at `-logo`. That
   * is the case worth pinning, not the obvious one. */
  const original = 'saffell-plumbing-heating-inc-dallas-tx-logo';

  assert.strictEqual(baseStem(`${original}.png`), original,
    'an unstamped name was shortened');
  assert.strictEqual(baseStem(`${original}-mxi6crnx.png`), original);
  assert.strictEqual(baseStem(`${original}-mxi6crnx-mxi7gdtr.png`), original,
    'a second stamp was left behind, so names grow for ever');

  /* THE FAVICON'S OWN SUFFIX IS FIVE CHARACTERS AND MUST ALSO SURVIVE. */
  assert.strictEqual(baseStem('acme-favicon-42x42-mxi6crnx.png'), 'acme-favicon-42x42');
});

atest('AND A SECOND REPLACEMENT DOES NOT LENGTHEN THE NAME', async () => {
  const site = await liveSite();

  const once = await replaceLogo({
    site,
    file: { path: await imageAt(path.join(UPLOADS, 'a.png')), size: 10 },
    shape: 'wide',
  });

  assert.ok(once.ok, once.error);

  /* The model is what the route updates, so the second call sees the
   * first call's filename — which is exactly how the stamps piled up. */
  site.contentModel.global.logo = once.logo;
  site.contentModel.global.favicon = once.favicon;

  const twice = await replaceLogo({
    site,
    file: { path: await imageAt(path.join(UPLOADS, 'b.png')), size: 10 },
    shape: 'wide',
  });

  assert.ok(twice.ok, twice.error);

  /* ⚠ COUNTED AT THE END ONLY, which this helper got wrong first time —
   * unanchored, it matched "-plumbing" in the business name and reported
   * two stamps on a name that had one. The real stripper is anchored for
   * exactly that reason, so a test that is not anchored is testing a
   * different and more dangerous function than the one that ships. */
  const stamps = (name) => {
    const tail = (name.replace(/\.[a-z]+$/, '').match(/(-[0-9a-z]{7,})+$/) || [''])[0];

    return (tail.match(/-[0-9a-z]{7,}/g) || []).length;
  };

  assert.strictEqual(stamps(twice.name), 1,
    `the name carries ${stamps(twice.name)} stamps: ${twice.name}`);
  assert.strictEqual(stamps(path.basename(twice.favicon)), 1,
    `the favicon carries ${stamps(path.basename(twice.favicon))} stamps`);

  assert.ok(twice.name.startsWith('acme-plumbing-logo-'),
    `the original name was damaged: ${twice.name}`);
});

atest('⚠ AND THE FAVICON IS REDRAWN, ALSO UNDER A NEW NAME', async () => {
  /* A replaced logo beside the old favicon is a tab icon belonging to the
   * business that used to be here. It needs a fresh name for the same
   * reason the logo does: the re-render writes one of its own. */
  const site = await liveSite();
  const before = bytesOf(FAVICON);

  const upload = await imageAt(path.join(UPLOADS, 'other-logo.png'),
    { width: 512, height: 512, rgb: { r: 200, g: 30, b: 40 } });

  const out = await replaceLogo({ site, file: { path: upload, size: fs.statSync(upload).size } });

  assert.ok(out.ok, out.error);
  assert.ok(out.favicon, 'the favicon was not redrawn');
  assert.notStrictEqual(out.favicon, `assets/${FAVICON}`, 'the favicon kept its old name');

  const name = path.basename(out.favicon);
  const after = bytesOf(name);

  assert.ok(!before.equals(after), 'the favicon still belongs to the old logo');

  /* STILL 42x42, which is what the markup asks for. */
  const meta = await sharp(after).metadata();

  assert.strictEqual(meta.width, 42);
  assert.strictEqual(meta.height, 42);

  /* AND THE OLD ONE IS GONE. */
  const files = fs.readdirSync(path.join(siteStore.dirFor(SITE_ID), siteStore.ASSETS));

  assert.ok(!files.includes(FAVICON), 'the old favicon is still in the store');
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

  const meta = await sharp(bytesOf(out.name)).metadata();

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

  /* ⚠ AND THE LIVE SITE'S LOGO SURVIVED UNDER ITS OWN NAME. The old file
   * is removed LAST, after the new one is safely written, so a failure
   * leaves the site exactly as it was. */
  assert.ok(bytesOf(LOGO).equals(before), 'the live logo was damaged by a failure');

  const files = fs.readdirSync(path.join(siteStore.dirFor(SITE_ID), siteStore.ASSETS));

  assert.deepStrictEqual(files.sort(), [FAVICON, LOGO, 'hero-1.png'].sort(),
    'a failed replacement left something behind in the store');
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

atest('⚠ A REBUILD CANNOT SKIP THE NEW LOGO, WHICH IS THE WHOLE POINT', async () => {
  /* THE TEST THAT WOULD HAVE CAUGHT THE SHIPPED BUG.
   *
   * The old suite asserted the file changed in the store and stopped
   * there — which was true, and the site still published its old logo.
   * What it never asked was whether the rebuild would USE it.
   *
   * restoreAssets copies the store into a freshly rendered dist and SKIPS
   * anything already there. So this replays that rule against the real
   * function: render a dist holding the files a re-render would produce,
   * restore, and check the new logo actually lands.
   *
   *     assetsRestored: 0, assetsAlreadyThere: 13 — THE LOG LINE THIS
   *     TEST EXISTS TO MAKE IMPOSSIBLE.
   */
  const site = await liveSite();

  const upload = await imageAt(path.join(UPLOADS, 'wins.png'),
    { width: 300, height: 100, rgb: { r: 7, g: 7, b: 240 } });

  const out = await replaceLogo({ site, file: { path: upload, size: fs.statSync(upload).size } });

  assert.ok(out.ok, out.error);

  /* A dist as the re-render leaves it: every name the OLD build wrote,
   * including a freshly drawn wordmark under the original logo name. */
  const dist = fs.mkdtempSync(path.join(ROOT, 'dist-'));
  const distAssets = path.join(dist, siteStore.ASSETS);

  fs.mkdirSync(distAssets, { recursive: true });

  await imageAt(path.join(distAssets, LOGO), { rgb: { r: 0, g: 0, b: 0 } });
  await imageAt(path.join(distAssets, FAVICON), { width: 42, height: 42 });
  await imageAt(path.join(distAssets, 'hero-1.png'), { width: 800, height: 400 });

  const result = await siteStore.restoreAssets(SITE_ID, dist);

  /* ⚠ THE NEW LOGO IS THERE, and it is the uploaded bytes rather than the
   * drawn wordmark sitting beside it. */
  const landed = path.join(distAssets, out.name);

  assert.ok(fs.existsSync(landed),
    `the rebuild skipped the new logo (restored ${result.restored}, `
    + `already there ${result.skipped})`);

  assert.ok(fs.readFileSync(landed).equals(bytesOf(out.name)),
    'what landed in the build is not what was uploaded');

  assert.ok(result.restored > 0,
    'nothing was restored at all, which is the exact shape of the bug');
});

atest('⚠ THE FILE IS SCALED INTO THE SLOT THE PAGE RESERVED', async () => {
  /* Edwin, 10 December, looking at his first real logo on a live site:
   * *"The logo dimensions look bad"*. It was going in at its own size —
   * roughly twice the height of the header — because this resized
   * nothing.
   *
   * A wordmark is DRAWN at the shape's dimensions and the templates write
   * them as the <img> width and height, so an upload that ignores them
   * renders at whatever it happens to be. */
  const site = await liveSite();

  const upload = await imageAt(path.join(UPLOADS, 'huge.png'),
    { width: 1200, height: 600, rgb: { r: 9, g: 180, b: 60 } });

  const out = await replaceLogo({
    site, file: { path: upload, size: fs.statSync(upload).size }, shape: 'wide',
  });

  assert.ok(out.ok, out.error);

  const meta = await sharp(bytesOf(out.name)).metadata();

  /* ⚠ THE FILE IS EXACTLY THE BOX AT SCALE. Wide publishes at 250x100, so
   * the file is 500x200 — padded, not stretched. The build writes those
   * published numbers as the <img> width and height for every site, so a
   * file of any other size is one the browser distorts to fit them. */
  assert.strictEqual(meta.width, 500, `the file is ${meta.width} wide, not the box`);
  assert.strictEqual(meta.height, 200, `the file is ${meta.height} tall, not the box`);

  /* AND THE PUBLISHED NUMBERS ARE THE BOX — the same two runGeneration
   * writes for every other site. */
  assert.strictEqual(out.width, 250);
  assert.strictEqual(out.height, 100);
  assert.strictEqual(out.shape, 'wide');
});

atest('AND A SMALL LOGO IS NOT BLOWN UP TO FILL IT', async () => {
  /* A 90px mark stretched into a 250px slot is a blurry 90px mark. The
   * same judgement findLogo.js makes with its 160px floor. */
  const site = await liveSite();

  const upload = await imageAt(path.join(UPLOADS, 'tiny.png'),
    { width: 90, height: 45 });

  const out = await replaceLogo({
    site, file: { path: upload, size: fs.statSync(upload).size }, shape: 'wide',
  });

  assert.ok(out.ok, out.error);

  const meta = await sharp(bytesOf(out.name)).metadata();

  /* ⚠ THE CANVAS IS THE BOX AND THE PICTURE INSIDE IT IS NOT ENLARGED.
   * `contain` with withoutEnlargement centres a small logo in the full
   * box rather than stretching it — a 90px mark blown up to 500px is
   * only a blurrier 90px mark. */
  assert.strictEqual(meta.width, 500, 'the canvas is not the box');
  assert.strictEqual(meta.height, 200);

  /* ⚠ AND THE PICTURE INSIDE IS STILL 90px, MEASURED RATHER THAN
   * TRIMMED. sharp's trim() reported the whole canvas on a fully
   * transparent border and failed this test against working code — so
   * this walks the middle row and finds where the opaque pixels start
   * and stop, which cannot be wrong about what is drawn. */
  const drawn = await drawnWidth(bytesOf(out.name));

  assert.strictEqual(drawn, 90,
    `the small logo was scaled to ${drawn}px instead of being centred`);
});

atest('AND EACH SHAPE USES THE BUILD\'S OWN TABLE', async () => {
  /* ⚠ READ FROM utils/logoSizes.js, whose header says a second copy means
   * the preview can disagree with the site. A replaced logo is the same
   * bargain. */
  const { LOGO_SIZES } = require('./utils/logoSizes');

  for (const [shape, box] of Object.entries(LOGO_SIZES)) {
    const site = await liveSite();

    const upload = await imageAt(path.join(UPLOADS, `for-${shape}.png`),
      { width: 2000, height: 2000 });

    const out = await replaceLogo({
      site, file: { path: upload, size: fs.statSync(upload).size }, shape,
    });

    assert.ok(out.ok, out.error);

    const meta = await sharp(bytesOf(out.name)).metadata();

    /* ⚠ THE FILE IS THE BOX, EXACTLY — which is what makes the word on
     * the picker true. Square produces a square file. */
    assert.strictEqual(meta.width, box.width * 2,
      `${shape}: file is ${meta.width}x${meta.height}, box is `
      + `${box.width * 2}x${box.height * 2}`);
    assert.strictEqual(meta.height, box.height * 2, `${shape}: wrong height`);

    assert.strictEqual(out.width, box.width, `${shape}: published width`);
    assert.strictEqual(out.height, box.height, `${shape}: published height`);
  }
});

atest('AND AN UNKNOWN SHAPE FALLS BACK TO THE SITE\'S OWN', async () => {
  const site = await liveSite();
  site.contentModel.global.logoType = 'wide';

  const upload = await imageAt(path.join(UPLOADS, 'odd.png'), { width: 900, height: 300 });

  const out = await replaceLogo({
    site, file: { path: upload, size: fs.statSync(upload).size }, shape: 'enormous',
  });

  assert.ok(out.ok, out.error);

  const meta = await sharp(bytesOf(out.name)).metadata();

  assert.strictEqual(meta.width, 500, `fell back to the wrong box: ${meta.width}`);
  assert.strictEqual(meta.height, 200);

  /* AND IT REPORTS NO SHAPE, so the caller leaves logoType alone rather
   * than writing a word the size table cannot look up. */
  assert.strictEqual(out.shape, '');
});

atest('⚠ A NEW SHAPE REACHES WHAT THE REBUILD RECOMPUTES FROM', async () => {
  /* EDWIN PICKED SQUARE THREE TIMES AND GOT A LOGO THAT WAS NOT SQUARE.
   *
   * The file was a 240x240 square and the page still said 250x100,
   * because runGeneration does this on every rebuild:
   *
   *     globalValues.logoType  = String(global.logoType || 'rect')
   *     globalValues.logoWidth = logoSize(globalValues.logoType).width
   *
   * and `global` there is ctx.body.global — which on a rebuild is
   * site.buildRecipe.body, NOT the content model. So the model said
   * square, the recipe still said wide, and the recipe won.
   *
   *     A FIELD THE REBUILD RECOMPUTES CANNOT BE CHANGED BY WRITING IT
   *     SOMEWHERE THE REBUILD DOES NOT READ.
   *
   * This asserts the end of that chain rather than the middle: what would
   * logoSize() return for the recipe the rebuild is about to read? */
  const { logoSize } = require('./utils/logoSizes');

  const site = await liveSite();

  /* A site built wide, the way the demo batch posts it — nested AND flat,
   * because vetOne stores a body carrying both. */
  site.buildRecipe = {
    body: { global: { logoType: 'wide' }, 'global[logoType]': 'wide' },
  };

  site.contentModel.global.logoType = 'wide';

  const upload = await imageAt(path.join(UPLOADS, 'sq.png'),
    { width: 800, height: 400, rgb: { r: 30, g: 30, b: 200 } });

  const out = await replaceLogo({
    site, file: { path: upload, size: fs.statSync(upload).size }, shape: 'square',
  });

  assert.ok(out.ok, out.error);

  const touched = applyLogo(site, out);

  /* ⚠ THE RECIPE, WHICH IS THE ONE THAT DECIDES. */
  assert.strictEqual(site.buildRecipe.body.global.logoType, 'square',
    'the rebuild will recompute the old shape');
  assert.strictEqual(site.buildRecipe.body['global[logoType]'], 'square',
    'the flat key still says the old shape, and which wins is luck');

  assert.ok(touched.includes('buildRecipe'),
    'the recipe change is not marked, so mongoose will not save it');
  assert.ok(touched.includes('contentModel'));

  /* AND THE END OF THE CHAIN: what the template will be told. */
  const box = logoSize(site.buildRecipe.body.global.logoType);

  assert.strictEqual(box.width, 120, `the template would say ${box.width}px wide`);
  assert.strictEqual(box.height, 120);

  /* WHICH MUST MATCH THE FILE THAT WAS WRITTEN. The whole defect was
   * these two disagreeing. */
  const meta = await sharp(bytesOf(out.name)).metadata();

  assert.strictEqual(meta.width, box.width * 2,
    `the file is ${meta.width}x${meta.height} and the markup says `
    + `${box.width}x${box.height} — the browser will squash it`);
  assert.strictEqual(meta.height, box.height * 2);
  assert.strictEqual(meta.width, meta.height, 'square is not square');
});

atest('AND THE MODEL CARRIES THE FILENAMES THE REBUILD SEEDS FROM', async () => {
  /* The other half: runGeneration takes uploadedImages.global.logo off
   * the stored model when `reuse` is set, and only draws a wordmark when
   * that is empty. A model left pointing at the deleted file is a site
   * that redraws a wordmark over a real logo. */
  const site = await liveSite();

  const upload = await imageAt(path.join(UPLOADS, 'm.png'), { width: 600, height: 300 });

  const out = await replaceLogo({
    site, file: { path: upload, size: fs.statSync(upload).size }, shape: 'wide',
  });

  applyLogo(site, out);

  const global = site.contentModel.global;

  assert.strictEqual(global.logo, out.logo);
  assert.strictEqual(global.favicon, out.favicon);
  assert.strictEqual(global.logoSource, 'upload',
    'the model still says the logo was drawn, so it can be redrawn over');
  assert.strictEqual(global.logoWidth, 250);
  assert.strictEqual(global.logoHeight, 100);

  /* AND THE FILE IT NAMES IS ACTUALLY THERE. */
  assert.ok(fs.existsSync(path.join(
    siteStore.dirFor(SITE_ID), siteStore.ASSETS, path.basename(global.logo))),
    'the model names a logo that is not in the store');
});

atest('AND A SITE WITH NO RECIPE IS NOT BROKEN BY A LOGO CHANGE', async () => {
  /* Local Website Options sites write no build.json — siteStore says so
   * and whyNotEditable() does not require one. applyLogo must leave such
   * a site alone rather than inventing a recipe for it. */
  const site = await liveSite();

  site.buildRecipe = null;

  const upload = await imageAt(path.join(UPLOADS, 'n.png'), { width: 600, height: 300 });

  const out = await replaceLogo({
    site, file: { path: upload, size: fs.statSync(upload).size }, shape: 'wide',
  });

  const touched = applyLogo(site, out);

  assert.strictEqual(site.buildRecipe, null, 'a recipe was invented');
  assert.deepStrictEqual(touched, ['contentModel']);
});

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
