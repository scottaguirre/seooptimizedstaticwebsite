// test-replace-hero.js
//
// Replacing the home page photograph on a site that is already live.
//
//   node test-replace-hero.js
//
//
// WHAT THIS GUARDS
//
// Three things, and only the first one is about resizing.
//
//   1  THE FILES SURVIVE A REBUILD. This is the whole feature and it is
//      the half that has failed before, for the logo, in production, twice.
//      A rebuild wipes dist/, re-renders, and THEN copies the store's
//      images back without overwriting — so a replacement that keeps the
//      old filename loses the collision and is silently skipped, and a
//      replacement the model does not mark as an upload is copied straight
//      over by a stock photograph on the next publish.
//
//   2  THE ALT TEXT IS NOT OPTIONAL. The words already on the page were
//      written about the picture being replaced. Keeping them is not an
//      untidiness; it is a false description, read aloud to people using
//      screen readers and read by Google as a statement about the image.
//
//   3  ALL FOUR SIZES OR NONE. The variants are served through <picture>,
//      so three new and one old is a page showing the new photograph on a
//      phone and the old one on a laptop — which nobody would reproduce,
//      because whoever uploaded it is looking at one screen.

'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const sharp = require('sharp');

const H = require('./utils/cloudflareSites/replaceHero');
const siteStore = require('./utils/cloudflareSites/siteStore');
const CM = require('./utils/contentModel');
const { reuseFrom } = require('./utils/reuseModel');
const { HERO_FIELDS, HERO_SIZES, ROLE_FOR, MIN_UPLOAD } = require('./utils/heroSizes');

let passed = 0, failed = 0;

async function test(name, fn) {
  try { await fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(name) { console.log(`\n${name}\n`); }

const temps = [];

function tmp(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  temps.push(dir);
  return dir;
}

/** A real photograph-shaped thing, so sharp has bytes to chew. */
async function photo(width = 2000, height = 1200) {
  const file = path.join(tmp('hero-src-'), 'in.png');

  await sharp({
    create: {
      width, height, channels: 3,
      background: { r: 120, g: 90, b: 60 },
    },
  }).png().toFile(file);

  return { path: file, size: fs.statSync(file).size, originalname: 'in.png' };
}

/* A site whose store exists and whose model has a real About page hero —
 * which is the shape replaceHero needs and the shape a published site has. */
const SITE_ID = 'aaaaaaaaaaaaaaaaaaaaaaaa';

function siteWith({ stem = 'acme', ext = '.webp', id = SITE_ID } = {}) {
  const srcMap = {};

  for (const field of HERO_FIELDS) {
    srcMap[field] = `assets/${stem}-${HERO_SIZES[field].file.replace(/\.webp$/, ext)}`;
  }

  return {
    _id: id,
    contentModel: {
      version: 1,
      global: {},
      pages: [{
        slug: 'index',
        type: 'about',
        sections: [CM.heroSection({
          h1: 'ACME', tagline: 'Austin',
          imageList: CM.heroImages(srcMap, 'the stock photograph', 'the stock photograph'),
        })],
      }],
    },
    markModified() {},
  };
}

/** Put the four files the model references into the site's store. */
function storeFor(site, root) {
  const dir = path.join(siteStore.dirFor(String(site._id)), siteStore.ASSETS);

  fs.mkdirSync(dir, { recursive: true });

  for (const img of site.contentModel.pages[0].sections[0].images) {
    fs.writeFileSync(path.join(dir, path.basename(img.src)), 'old bytes');
  }

  return dir;
}

/* THE STORE ROOT IS REDIRECTED AT THE PROCESS, not stubbed per call.
 * siteStore.dirFor reads it from the environment — the same door its own
 * suite uses — so nothing here writes into builds/sites/. */
process.env.SITE_STORE_ROOT = tmp('hero-store-');

(async () => {

section('THE FILES, AND THE COLLISION THAT COST TWO PUBLISHES');

await test('⚠ EVERY FILE GETS A NAME OF ITS OWN, AND THE OLD ONES GO', async () => {
  /* THE BUG THIS EXISTS FOR, inherited whole from the logo:
   *
   *     cfSites.edit.rebuilt  assetsRestored: 0  assetsAlreadyThere: 13
   *
   * A rebuild re-renders FIRST and restores the store's images after, and
   * restoreAssets copies WITHOUT overwriting — deliberately, so a
   * re-render's own copy is not clobbered by a stale one. So a replacement
   * under the same filename is skipped as "already there", every time, and
   * the site publishes the old picture while the upload reports success. */
  const site = siteWith();
  const dir = storeFor(site);
  const before = site.contentModel.pages[0].sections[0].images.map(i => path.basename(i.src));

  const out = await H.replaceHero({ site, file: await photo(), alt: 'a new photograph' });

  assert.ok(out.ok, out.error);

  for (const field of HERO_FIELDS) {
    const name = path.basename(out[field]);

    assert.ok(!before.includes(name), `${field} kept a name the re-render will also write`);
    assert.ok(fs.existsSync(path.join(dir, name)), `${field} was not written to the store`);
  }

  /* AND THE OLD ONES ARE DROPPED. restoreAssets copies everything in this
   * folder into every future build, so four left-behind photographs are
   * four files shipped for ever, referenced by nothing. */
  for (const name of before) {
    assert.ok(!fs.existsSync(path.join(dir, name)), `${name} is still in the store`);
  }
});

await test('AND THE NAMES DO NOT GROW A STAMP EACH TIME', async () => {
  /* Edwin saw this on the logo, in the log:
   *     saffell-plumbing-heating-inc-dallas-tx-logo-mxi6crnx-mxi7gdtr.png
   * Cosmetic at two replacements; a path nothing accepts at twenty. */
  const site = siteWith();
  storeFor(site);

  for (let n = 0; n < 3; n += 1) {
    const out = await H.replaceHero({ site, file: await photo(), alt: 'a new photograph' });

    assert.ok(out.ok, out.error);
    H.applyHero(site, out);

    await new Promise(r => setTimeout(r, 2));
  }

  for (const img of site.contentModel.pages[0].sections[0].images) {
    const stamps = (path.basename(img.src).match(/-[0-9a-z]{7,}/g) || []).length;

    assert.ok(stamps <= 1, `${img.src} has ${stamps} stamps on it`);
  }
});

await test('⚠ AND baseStem DOES NOT EAT THE BUILD\'S OWN SUFFIX', () => {
  /* The stamp strip is anchored at the end and matches groups of seven or
   * more, so `-hero-mobile` (four and six) survives and a business name
   * ending in a long word does too. */
  assert.strictEqual(H.baseStem('acme-hero-mobile-mxi6crnx.webp'), 'acme-hero-mobile');
  assert.strictEqual(H.baseStem('saffell-plumbing-hero-large.webp'), 'saffell-plumbing-hero-large');
  assert.strictEqual(H.baseStem('a-hero-large-mxi6crnx-mxi7gdtr.webp'), 'a-hero-large');
});

section('THE FOUR SIZES, WHICH THE MARKUP HAS ALREADY DECLARED');

await test('⚠ EACH VARIANT IS EXACTLY THE SIZE THE TEMPLATE PROMISES', async () => {
  /* The templates write these as the <img> width and height, which reserve
   * the space before the file arrives. A file that is not that size is a
   * file the browser stretches into the slot — and it looks fine to the
   * person who uploaded it, because they are looking at their picture
   * rather than at the page. */
  const site = siteWith();
  const dir = storeFor(site);

  const out = await H.replaceHero({ site, file: await photo(3000, 1000), alt: 'a wide photograph' });

  assert.ok(out.ok, out.error);

  for (const field of HERO_FIELDS) {
    const meta = await sharp(path.join(dir, path.basename(out[field]))).metadata();
    const box = HERO_SIZES[field];

    assert.strictEqual(meta.width, box.width, `${field} is ${meta.width} wide, not ${box.width}`);
    assert.strictEqual(meta.height, box.height, `${field} is ${meta.height} tall, not ${box.height}`);
  }
});

await test('⚠ AND IT IS CROPPED TO FILL, NOT LETTERBOXED INTO THE SLOT', async () => {
  /* ⚠ THE OPPOSITE CHOICE FROM THE LOGO, AND A MUTATION TEST CAUGHT THAT
   * NOTHING HELD IT.
   *
   * replaceLogo uses `fit: contain`, which pads to the box so a mark keeps
   * its proportions with transparent space around it. Right for a logo.
   * Switching this file to `contain` broke no test — and a hero is a
   * PHOTOGRAPH THAT FILLS A BANNER, so `contain` means bars down the sides
   * of somebody's office.
   *
   * BOTH PRODUCE A FILE OF EXACTLY THE RIGHT SIZE, which is why the
   * dimensions test above could not see the difference. The padding is the
   * only evidence, so that is what this looks at: the source is one solid
   * colour, so with `cover` every pixel of every variant is that colour and
   * with `contain` the edges are not.
   *
   * THE WIDEST AND THE SQUAREST, because 3000x1000 has to be cut down to
   * 600x350 and out to 1400x700 — opposite directions, and `contain` pads a
   * different edge in each. */
  const site = siteWith();
  const dir = storeFor(site);

  const out = await H.replaceHero({ site, file: await photo(3000, 1000), alt: 'a wide photograph' });

  assert.ok(out.ok, out.error);

  for (const field of ['heroMobile', 'heroLarge']) {
    const { data, info } = await sharp(path.join(dir, path.basename(out[field])))
      .raw().toBuffer({ resolveWithObject: true });

    /* THE FOUR CORNERS. Padding always lands on an edge, never in the
     * middle, so a centre-only check would pass for a letterboxed file. */
    const corners = [
      0,
      (info.width - 1) * info.channels,
      (info.height - 1) * info.width * info.channels,
      ((info.height - 1) * info.width + info.width - 1) * info.channels,
    ];

    /* ⚠ NEAR, NOT EQUAL. These are written as lossy WEBP at quality 82, so
     * a solid 120,90,60 comes back as 118,90,60 — close enough to read as
     * the photograph and nowhere near the black or transparent that
     * padding would be. An exact comparison failed here on the first run
     * and would have been "fixed" by loosening it to nothing. */
    const near = (got, want, what) => assert.ok(Math.abs(got - want) <= 8,
      `${field} has padding at ${what}: ${got} is not ${want} — it was letterboxed`);

    for (const at of corners) {
      near(data[at], 120, `offset ${at}`);
      near(data[at + 1], 90, `offset ${at}`);
      near(data[at + 2], 60, `offset ${at}`);
    }
  }
});

await test('⚠ AND A PICTURE TOO SMALL IS REFUSED, NOT BLOWN UP', async () => {
  /* The widest slot is 1400 and the file has to fill it, so the honest
   * options are to upscale silently or say no. A 600px photograph stretched
   * to 1400 is a 600px photograph with soft edges, published as the first
   * thing anybody sees on the site. */
  const site = siteWith();
  storeFor(site);

  const out = await H.replaceHero({ site, file: await photo(800, 400), alt: 'a small photograph' });

  assert.ok(!out.ok, 'a picture below the minimum was accepted');
  assert.match(out.error, /800x400/, 'the refusal does not say what was wrong with it');
  assert.match(out.error, new RegExp(`${MIN_UPLOAD.width}x${MIN_UPLOAD.height}`),
    'the refusal does not say what size is needed');
});

await test('AND A REFUSAL LEAVES THE STORE EXACTLY AS IT WAS', async () => {
  /* Checked before anything is written, so a site whose upload was refused
   * is a site nothing happened to. */
  const site = siteWith();
  const dir = storeFor(site);
  const before = fs.readdirSync(dir).sort();

  /* ⚠ TWO REAL REFUSALS. This used to pass an empty alt as one of them,
   * which stopped being a refusal when the description box was removed on
   * 12 December — so the test was asserting that a SUCCESSFUL upload
   * changed nothing, and it rightly went red. */
  await H.replaceHero({ site, file: await photo(800, 400), alt: 'too small' });

  const junk = path.join(tmp('hero-junk2-'), 'not-an-image.png');
  fs.writeFileSync(junk, 'this is not a picture');

  await H.replaceHero({ site, file: { path: junk, size: 21 }, alt: 'unreadable' });

  assert.deepStrictEqual(fs.readdirSync(dir).sort(), before,
    'a refused upload changed the store');
});

section('⚠ THE ALT TEXT, WHICH IS EMPTY AND MUST NOT BE THE OLD ONE');

await test('⚠ A FILE WITH NO DESCRIPTION IS ACCEPTED, AND SHIPS alt=""', async () => {
  /* ⚠ THIS TEST ASSERTED THE OPPOSITE UNTIL 12 DECEMBER.
   *
   * A description was compulsory, because the words already on the page
   * were written about the photograph being replaced. Edwin removed the
   * box: *"we are working only on a one-page example to send as a
   * proposal. They don't need alt text and i feel that would be an extra
   * step"*. Right for this product — every demo page carries noindex and
   * writes no sitemap, so there is no search value to lose, and the hero
   * sits under an <h1> naming the business.
   *
   * SO THE REQUIREMENT WENT AND THE CORRECTNESS DID NOT. Empty is the
   * answer; the stock sentence is not.
   *
   *     MISSING ALT TEXT IS SILENCE. WRONG ALT TEXT IS A FALSE
   *     STATEMENT, MADE TO THE TWO AUDIENCES LEAST ABLE TO CHECK IT. */
  const site = siteWith();
  storeFor(site);

  for (const alt of ['', '   ', null, undefined]) {
    const out = await H.replaceHero({ site, file: await photo(), alt });

    assert.ok(out.ok, `alt ${JSON.stringify(alt)} was refused: ${out.error}`);
    assert.strictEqual(out.alt, '', `alt ${JSON.stringify(alt)} became ${JSON.stringify(out.alt)}`);
  }
});

await test('⚠ AND THE BUILD DOES NOT FALL BACK TO THE STOCK SENTENCE', () => {
  /* ⚠ THE BUG REMOVING THE FORM FIELD WOULD HAVE CAUSED, caught while
   * removing it.
   *
   * buildAboutUsPage read:
   *
   *     const heroAlt = (uploadedHero && uploadedHero.alt)
   *         ? uploadedHero.alt
   *         : alt(altTexts['hero-mobile']);
   *
   * Correct only while a description was compulsory. With the box gone
   * every upload arrives with an empty one, so that `&&` sends EVERY
   * replaced hero back to the line in utils/altText/<folder>.js — written
   * about a photograph that is no longer on the page.
   *
   *     DELETING A FORM FIELD WOULD HAVE REINTRODUCED A FALSE
   *     DESCRIPTION, SILENTLY, ON EVERY SITE.
   *
   * A SOURCE-READING TEST, and it says so: the real proof is a full build,
   * which this suite cannot run. What it can do is insist the condition
   * asks WHETHER the hero was replaced, not whether somebody also typed. */
  const raw = fs.readFileSync(path.join(__dirname, 'utils', 'buildAboutUsPage.js'), 'utf8');

  /* ⚠ COMMENTS STRIPPED BEFORE THE NEGATIVE CHECK, AND THIS TEST FAILED
   * UNTIL THEY WERE.
   *
   * The note beside that line QUOTES the expression it replaced, because a
   * comment explaining a bug is worth more when it shows the bug. A
   * source-reading test that greps the whole file then finds the quotation
   * and reports the defect it was written to catch — passing when the code
   * is broken is the usual failure of these tests; failing when it is
   * correct is the other one, and both come from treating prose as code.
   *
   * A full parse would be the thorough answer. Stripping block comments is
   * the cheap one and it is enough here: the quotation lives in a block
   * comment, and so does every other piece of prose in that file. */
  const src = raw.replace(/\/\*[^]*?\*\//g, '');

  assert.ok(!/\(uploadedHero && uploadedHero\.alt\)/.test(src),
    'an uploaded hero with no description falls back to the stock alt text');

  assert.match(src, /const heroAlt\s+= uploadedHero\s*\n?\s*\? String\(uploadedHero\.alt \|\| ''\)/,
    'the empty description is no longer carried through as an empty one');

  /* AND THE STOCK PATH IS UNTOUCHED. A hero nobody replaced still gets the
   * line that was written about it. */
  assert.match(src, /: alt\(altTexts\['hero-mobile'\]\)/,
    'a stock hero lost its alt text as well');
});

await test('AND A DESCRIPTION, WHEN ONE IS GIVEN, REACHES EVERY VARIANT', async () => {
  /* Nothing in the app passes one today. The argument stays because the
   * only thing that would be WRONG is keeping the stock sentence, and if
   * these ever become indexed client sites the box comes back to one input
   * and one argument rather than a rewrite. */
  const site = siteWith();
  storeFor(site);

  const out = await H.replaceHero({ site, file: await photo(), alt: '  a   lawyer at  his desk  ' });

  assert.ok(out.ok, out.error);
  assert.strictEqual(out.alt, 'a lawyer at his desk', 'the whitespace was not tidied');

  H.applyHero(site, out);

  for (const img of site.contentModel.pages[0].sections[0].images) {
    assert.strictEqual(img.alt, 'a lawyer at his desk', `${img.role} kept the old description`);
    assert.strictEqual(img.title, 'a lawyer at his desk', `${img.role} kept the old title`);
  }
});

await test('AND A PASTED ESSAY IS CUT RATHER THAN STORED', async () => {
  const site = siteWith();
  storeFor(site);

  const out = await H.replaceHero({ site, file: await photo(), alt: 'x'.repeat(5000) });

  assert.ok(out.ok, out.error);
  assert.strictEqual(out.alt.length, H.MAX_ALT);
});

section('⚠ SURVIVING THE REBUILD, WHICH IS THE WHOLE FEATURE');

await test('⚠ applyHero MARKS THE PICTURES AS AN UPLOAD', async () => {
  /* WITHOUT THIS THE REPLACEMENT LASTS EXACTLY ONE PUBLISH.
   *
   * buildAboutUsPage copies the stock hero out of
   * src/predefined-images/<type>/aboutUs/hero/ on every rebuild. It skips
   * that copy only when reuseModel.aboutHero() returns something, and that
   * returns null unless the stored images carry source: 'upload'.
   *
   * So a model updated with new paths and no marker is a site that shows
   * the new photograph until the next time anybody edits a word. */
  const site = siteWith();
  storeFor(site);

  const out = await H.replaceHero({ site, file: await photo(), alt: 'a new photograph' });
  const touched = H.applyHero(site, out);

  assert.deepStrictEqual(touched, ['contentModel'], 'the caller is told to save the wrong paths');

  for (const img of site.contentModel.pages[0].sections[0].images) {
    assert.strictEqual(img.source, 'upload', `${img.role} is not marked as an upload`);
  }
});

await test('⚠ AND reuseModel READS IT BACK, ALL FOUR OF THEM', async () => {
  const site = siteWith();
  storeFor(site);

  const out = await H.replaceHero({ site, file: await photo(), alt: 'a new photograph' });
  H.applyHero(site, out);

  const reuse = reuseFrom(site.contentModel);

  assert.ok(reuse, 'the model stopped being readable');

  const hero = reuse.aboutHero();

  assert.ok(hero, 'the rebuild cannot see the uploaded hero, so it will copy over it');
  assert.strictEqual(hero.alt, 'a new photograph');

  for (const field of HERO_FIELDS) {
    assert.strictEqual(hero[field], out[field], `${field} came back wrong`);
  }
});

await test('⚠ AND THE REBUILD RE-MARKS IT, OR IT LASTS ONE PUBLISH', () => {
  /* ⚠ THE SECOND REBUILD, WHICH NOTHING WAS WATCHING.
   *
   * applyHero marks the model when the file is uploaded — tested above.
   * But a rebuild REBUILDS the model: buildAboutUsPage writes a fresh hero
   * section through CM.heroImages() at the bottom of its model pass. If
   * that pass does not carry the marker through, the stored model after
   * publish #1 looks like a stock hero, and publish #2 copies the
   * predefined photograph straight back over it.
   *
   * SO THE REPLACEMENT WOULD SURVIVE EXACTLY ONE PUBLISH — visible on the
   * site, gone the next time anybody edited a word, with nothing in any log
   * to connect the two. Deleting the `source` line from contentModel.js
   * broke no test until this one existed.
   *
   * ASKED OF contentModel DIRECTLY, because that is the seam: the fourth
   * argument is what buildAboutUsPage passes when reuse.aboutHero() found
   * something. */
  const srcMap = Object.fromEntries(HERO_FIELDS.map(f => [f, `assets/x-${f}.webp`]));

  const stock = CM.heroImages(srcMap, 'a', 'a');
  const kept = CM.heroImages(srcMap, 'a', 'a', 'upload');

  for (const img of stock) {
    assert.ok(!('source' in img),
      `a stock image carries source: ${img.source} — every existing model would change shape`);
  }

  for (const img of kept) {
    assert.strictEqual(img.source, 'upload', `${img.role} lost the marker on re-render`);
  }

  /* AND THE WHOLE WAY ROUND: a model built the way a rebuild builds one is
   * a model the NEXT rebuild still reads as an upload. */
  const model = {
    version: 1,
    global: {},
    pages: [{
      slug: 'index',
      type: 'about',
      sections: [CM.heroSection({ h1: 'A', tagline: 'B', imageList: kept })],
    }],
  };

  const back = reuseFrom(model).aboutHero();

  assert.ok(back, 'a rebuilt model no longer reads as an upload, so publish #2 overwrites it');
  assert.strictEqual(back.heroLarge, srcMap.heroLarge);
});

await test('⚠ AND THE BUILD SKIPS THE STOCK COPY WHEN THERE IS AN UPLOAD', () => {
  /* ⚠ A SOURCE-READING TEST, AND IT SAYS SO.
   *
   * The real proof is a full build, which this suite cannot run — it needs
   * OpenAI, a dist folder and eleven pages. What it can do is check that
   * the three lines this feature rests on are still in buildAboutUsPage:
   * the stock hero copy is conditional, the markup reads heroImg(), and the
   * model pass carries the marker.
   *
   * WEAKER THAN A BEHAVIOUR TEST AND BETTER THAN NOTHING. Each of these is
   * a silent failure if it goes: an unconditional copy ships four orphan
   * photographs, img() in the markup points at a file that is not there,
   * and a missing fourth argument is the one-publish bug above. */
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'buildAboutUsPage.js'), 'utf8');

  assert.match(src, /const uploadedHero = reuse \? reuse\.aboutHero\(\) : null;/,
    'buildAboutUsPage no longer asks whether this hero was uploaded');

  assert.match(src, /if \(!uploadedHero\) \{[^]{0,400}hero-mobile\.webp/,
    'the stock hero is copied even when one was uploaded — four orphan files per publish');

  assert.match(src, /HERO_IMG_MOBILE[^]{0,40}heroImg\('heroMobile'\)/,
    'the markup reads img() again, so it points at a file that was never copied');

  assert.match(src, /uploadedHero \? 'upload' : ''/,
    'the model pass drops the marker, so the replacement lasts one publish');
});

await test('⚠ AND A STOCK HERO COMES BACK NULL, DELIBERATELY', () => {
  /* The photographs are MEANT to follow the business type. Returning the
   * last build's copy of a stock picture would freeze every site's images
   * at whatever they were the day it was first published — so replacing a
   * folder in src/predefined-images/, as Edwin did for the lawyer set,
   * would never show up on anything already built. */
  const site = siteWith();
  const reuse = reuseFrom(site.contentModel);

  assert.strictEqual(reuse.aboutHero(), null,
    'a stock hero is being treated as an upload, so it can never be refreshed');
});

await test('⚠ AND THREE OUT OF FOUR IS NOT A HERO', async () => {
  /* Served through <picture>, so a partial set is the new photograph on a
   * phone and the old one on a laptop. Nobody reproduces that, because
   * whoever uploaded it is looking at one screen. Null makes the rebuild
   * use the stock four — wrong in a way that is at least visible. */
  const site = siteWith();
  storeFor(site);

  const out = await H.replaceHero({ site, file: await photo(), alt: 'a new photograph' });
  H.applyHero(site, out);

  const images = site.contentModel.pages[0].sections[0].images;
  const victim = images.find(i => 'hero-tablet' === i.role);

  delete victim.source;

  assert.strictEqual(reuseFrom(site.contentModel).aboutHero(), null,
    'a half-replaced hero is being served');
});

section('WHAT IT REFUSES, AND WHY EACH ONE IS WORTH A SENTENCE');

await test('a site with no hero in its model is refused by name', async () => {
  const site = siteWith();
  site.contentModel.pages[0].sections = [];

  const out = await H.replaceHero({ site, file: await photo(), alt: 'a new photograph' });

  assert.ok(!out.ok);
  assert.match(out.error, /no home page hero/i);
});

await test('a site whose images were not kept is refused by name', async () => {
  /* ⚠ ITS OWN ID. The other fixtures all share one, and storeFor() has
   * already created that folder by the time this runs — so with the shared
   * id this test passed for the wrong reason until the day somebody
   * reordered the file, and then failed for the wrong reason instead. */
  const site = siteWith({ id: 'bbbbbbbbbbbbbbbbbbbbbbbb' });
  // no storeFor(): the assets folder does not exist

  const out = await H.replaceHero({ site, file: await photo(), alt: 'a new photograph' });

  assert.ok(!out.ok);
  assert.match(out.error, /images were not kept/i);
});

await test('a file sharp cannot read is refused, and leaves nothing behind', async () => {
  const site = siteWith();
  const dir = storeFor(site);
  const before = fs.readdirSync(dir).sort();

  const junk = path.join(tmp('hero-junk-'), 'not-an-image.png');
  fs.writeFileSync(junk, 'this is not a picture');

  const out = await H.replaceHero({
    site,
    file: { path: junk, size: 21, originalname: 'not-an-image.png' },
    alt: 'a new photograph',
  });

  assert.ok(!out.ok);
  assert.match(out.error, /could not be read as an image/i);
  assert.deepStrictEqual(fs.readdirSync(dir).sort(), before,
    'a half-written file was left in the store');
});

await test('no file at all is refused', async () => {
  const out = await H.replaceHero({ site: siteWith(), file: null, alt: 'a new photograph' });

  assert.ok(!out.ok);
  assert.match(out.error, /No file/i);
});

await test('an extension the markup does not use is refused by name', async () => {
  const site = siteWith({ ext: '.gif' });
  storeFor(site);

  const out = await H.replaceHero({ site, file: await photo(), alt: 'a new photograph' });

  assert.ok(!out.ok);
  assert.match(out.error, /\.gif/);
});

await test('⚠ AND THE REPLACEMENT KEEPS THE MARKUP\'S OWN FAMILY', async () => {
  /* A PNG served as .webp is a file some browsers will not draw, so the
   * upload is re-encoded to whatever this site's <img> already says. */
  const site = siteWith({ ext: '.webp' });
  const dir = storeFor(site);

  const out = await H.replaceHero({ site, file: await photo(), alt: 'a new photograph' });

  assert.ok(out.ok, out.error);

  for (const field of HERO_FIELDS) {
    assert.ok(out[field].endsWith('.webp'), `${field} is ${out[field]}`);

    const meta = await sharp(path.join(dir, path.basename(out[field]))).metadata();

    assert.strictEqual(meta.format, 'webp', `${field} is a ${meta.format} called .webp`);
  }
});

section('THE TWO LIMITS THAT HAVE TO AGREE');

await test('⚠ multer\'s CAP AND replaceHero\'s ARE THE SAME NUMBER', () => {
  /* Both are needed — multer stops the bytes arriving, MAX_BYTES is the
   * check that holds if anything else ever calls replaceHero directly —
   * and two numbers that disagree means a file the route accepts and the
   * function refuses, or the opposite. Read out of the route's source
   * rather than copied, so a change there fails here. */
  const src = fs.readFileSync(path.join(__dirname, 'routes', 'cloudflareSitesRoute.js'), 'utf8');

  assert.match(src, /limits:\s*\{\s*fileSize:\s*HERO_MAX_BYTES/,
    'the hero upload no longer takes its size limit from replaceHero');
});

await test('AND THE MODEL AND THE SIZE TABLE AGREE ON EVERY ROLE', () => {
  /* contentModel builds the hero images from heroSizes now. A role added to
   * one and not the other is an <img> with no reserved space. */
  const built = CM.heroImages(
    Object.fromEntries(HERO_FIELDS.map(f => [f, `assets/x-${f}.webp`])), 'a', 'a');

  assert.deepStrictEqual(
    built.map(i => i.role).sort(),
    HERO_FIELDS.map(f => ROLE_FOR[f]).sort());

  for (const img of built) {
    const field = HERO_FIELDS.find(f => ROLE_FOR[f] === img.role);

    assert.strictEqual(img.width, HERO_SIZES[field].width, `${img.role} width`);
    assert.strictEqual(img.height, HERO_SIZES[field].height, `${img.role} height`);
  }
});

await test('⚠ AND THE WORDPRESS THEME DECLARES THE SAME FOUR SIZES', () => {
  /* THE NUMBERS WERE TYPED OUT THREE TIMES before heroSizes.js existed —
   * here, in add_image_size(), and in the width/height attributes of the
   * generated PHP — with nothing checking that they agreed. An exported
   * theme whose hero sizes differ from the downloaded site's is two
   * products that look the same and are not. */
  const dir = path.join(__dirname, 'utils', 'wpThemeBuilder', 'generators');

  for (const file of ['functionsPhp.js', 'newPageLayoutPhp.js']) {
    const src = fs.readFileSync(path.join(dir, file), 'utf8');

    for (const field of ['heroDesktop', 'heroLarge']) {
      assert.ok(src.includes(String(HERO_SIZES[field].width)),
        `${file} does not mention ${HERO_SIZES[field].width}, so it has drifted from heroSizes.js`);
    }
  }
});

/* ===================================================================== */

for (const dir of temps) {
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* best effort */ }
}

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);

})();
