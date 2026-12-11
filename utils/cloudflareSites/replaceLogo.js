// utils/cloudflareSites/replaceLogo.js
//
// Swap the logo on a site that is already live, and let the ordinary
// rebuild put it up.
//
//   const out = await replaceLogo({ site, file });
//   if (out.ok) { /* queue the same cfedit job an word change queues */ }
//
//
// ⚠ WHY THIS WRITES INTO THE STORE AND NOT INTO THE BUILD FOLDER
//
// A rebuild goes: runGeneration wipes dist/user_<id> and re-renders from the
// stored words, THEN siteStore.restoreAssets() copies the kept images back
// in, THEN wrangler ships the folder. So anything written into dist before a
// rebuild is deleted by it, and anything written after it is too late —
// the deploy has already read the folder.
//
//     THE STORE IS THE ONLY COPY THAT OUTLIVES A REBUILD.
//     builds/sites/<id>/assets/ is where the site's images actually live
//     between publishes; dist/ is scaffolding.
//
// Which also makes this cheap: nothing re-renders differently, no markup
// changes, no model call. The rebuild copies different bytes under a name
// it was already going to copy.
//
//
// ⚠ A NEW FILENAME EVERY TIME, AND THE FIRST VERSION KEPT THE OLD ONE
//
// Keeping the name looked obviously right: the model records
// `global.logo` as `assets/<name>`, every page's <img src> was written
// from it, so changing the bytes under the same name changes the logo
// everywhere with no re-render needed.
//
//     IT DOES NOT WORK, AND THE LOG SAYS SO IN ONE NUMBER:
//
//         cfSites.edit.rebuilt  assetsRestored: 0  assetsAlreadyThere: 13
//
// A rebuild RE-RENDERS FIRST and restores the store's images after — and
// restoreAssets copies WITHOUT OVERWRITING, deliberately, so that a
// re-render which produced its own copy of an image is not clobbered by a
// stale one. The re-render writes a logo of its own into dist under that
// same name, so the replacement was skipped as "already there" every
// single time, and eighteen files published with the old logo. Edwin
// uploaded twice and watched nothing happen.
//
//     A FILE THAT CANNOT WIN A NAME COLLISION MUST NOT ENTER ONE.
//
// So the replacement takes a NAME OF ITS OWN, the content model is updated
// to point at it, and the old file is dropped from the store. Nothing in
// dist is ever called that, so nothing can skip it. The re-render reads
// the model, so the markup follows the new name by itself.
//
// AND IT FIXES CACHING FOR FREE, which the old scheme could not: same URL,
// same bytes as far as Cloudflare's edge and every browser were concerned.
//
// THE EXTENSION STILL MATCHES THE MARKUP'S FAMILY — a PNG served as
// `.webp` is a file some browsers will not draw — which is why the image
// is re-encoded rather than passed through.
//
//
// AND THE FAVICON IS DERIVED, NOT UPLOADED
//
// runGeneration builds the 42px favicon from the logo on every upload, so a
// replaced logo with the old favicon beside it is a site whose tab icon is
// the previous business's mark. Rebuilt here from the same bytes, under the
// name the model already records.
//
//
// WHAT THIS REFUSES
//
// An image sharp cannot read, and a site with no logo filename in its model
// — which is a site whose logo was never a file. Both return `{ ok: false }`
// with a sentence, because this one IS worth refusing: the owner picked a
// file and pressed a button, and silently keeping the old logo would be a
// screen that lies about what it did. That is the opposite of the demo
// builder's rule, where a missing logo is one of several normal outcomes.

'use strict';

const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');

const siteStore = require('./siteStore');

/* ⚠ THE SAME TABLE THE BUILD DRAWS WORDMARKS FROM.
 *
 * utils/logoSizes.js says in its own header that a second copy anywhere
 * means the preview can disagree with the site. A replaced logo is the
 * same bargain: the templates write width/height attributes from these
 * numbers, so a file that is not this size is a file that overflows the
 * space the page reserved for it. */
const { LOGO_SIZES, logoSize } = require('../logoSizes');

/* ⚠ AND THE SCALE THE BUILD DRAWS AT.
 *
 * wordmarkLogo.js: "Drawing is done at twice the published size and the
 * <img> is told the smaller number, so the logo stays sharp on the phone
 * screens most of these sites are read on."
 *
 * A replacement capped at the PUBLISHED size is half the resolution of
 * the wordmark it replaces — sharp in a test, soft on any phone made in
 * the last decade. Imported rather than typed, so a change there moves
 * this too. */
const { SCALE } = require('../wordmarkLogo');

/** The most a logo file is allowed to be, before sharp ever sees it. */
const MAX_BYTES = 5 * 1024 * 1024;

/** What a browser will draw in an <img>, and sharp will write. */
const WRITERS = {
  '.png': (img) => img.png(),
  '.jpg': (img) => img.jpeg({ quality: 90 }),
  '.jpeg': (img) => img.jpeg({ quality: 90 }),
  '.webp': (img) => img.webp({ quality: 90 }),
};

/**
 * The logo and favicon names this site's pages already reference.
 *
 * `assets/acme-logo.png` -> `acme-logo.png`. The model stores the path as
 * the markup uses it; the store holds a flat folder.
 */
function namesFrom(contentModel) {
  const global = (contentModel && contentModel.global) || {};

  const base = (value) => {
    const text = String(value || '').trim();

    return text ? path.basename(text) : '';
  };

  return { logo: base(global.logo), favicon: base(global.favicon) };
}

/**
 * Put a new logo into a live site's store.
 *
 * @param {object} args.site     the CloudflareSite, with its contentModel
 * @param {object} args.file     a multer file: { path, size, originalname }
 * @returns {Promise<{ok: true, name: string, favicon: string}
 *                 | {ok: false, error: string}>}
 */
async function replaceLogo({ site, file, shape = '' } = {}) {
  if (!file || !file.path) {
    return { ok: false, error: 'No file was uploaded.' };
  }

  if (Number(file.size || 0) > MAX_BYTES) {
    return {
      ok: false,
      error: `That file is ${Math.round(file.size / 1024 / 1024)}MB. `
        + `A logo has to be under ${MAX_BYTES / 1024 / 1024}MB.`,
    };
  }

  const names = namesFrom(site && site.contentModel);

  if (!names.logo) {
    /* NO FILENAME IN THE MODEL. Either this site predates the field or its
     * logo was never a file. Re-rendering with a new one would mean
     * changing the markup, which is a different job from this one. */
    return {
      ok: false,
      error: 'This website has no logo file to replace. Generate it again '
        + 'with a logo and publish it once more.',
    };
  }

  const ext = path.extname(names.logo).toLowerCase();
  const writer = WRITERS[ext];

  if (!writer) {
    return {
      ok: false,
      error: `This website's logo is a ${ext || 'file'}, which cannot be `
        + 'replaced here.',
    };
  }

  const dir = path.join(siteStore.dirFor(String(site._id)), siteStore.ASSETS);

  if (!fs.existsSync(dir)) {
    return {
      ok: false,
      error: 'This website\'s images were not kept, so the logo cannot be '
        + 'replaced. Publish it again and the next change will work.',
    };
  }

  const sharp = require('sharp');

  /* ⚠ A NAME NOTHING IN dist WILL EVER HAVE — see the header.
   *
   * The stem is kept so the file is still recognisable in a folder, and a
   * short stamp makes it unique. Not a content hash: two uploads of the
   * SAME picture should still produce a new URL, because the point is to
   * defeat a cache as much as a name collision. */
  const stamp = Date.now().toString(36);
  const stem = baseStem(names.logo);

  const newLogo = `${stem}-${stamp}${ext}`;
  const target = path.join(dir, newLogo);

  /* ⚠ RESIZED TO THE SITE'S LOGO BOX, AND THE FIRST VERSION DID NOT
   * RESIZE AT ALL.
   *
   * A wordmark is DRAWN at exactly these dimensions and the templates
   * write them as the <img> width and height. An uploaded file went in at
   * whatever size it happened to be, so it rendered at that size —
   * Edwin's first real logo came out roughly twice the height of the
   * header it sits in.
   *
   *     A SLOT THE PAGE HAS ALREADY RESERVED IS NOT A SUGGESTION.
   *
   * `fit: inside` RATHER THAN `contain`: inside scales the picture down
   * until it fits and stops — no padding, no distortion, and the file's
   * real dimensions come back out to be written into the model, so the
   * attributes match the pixels exactly. `contain` would pad to the full
   * box, which on a JPEG means bars of background colour around a logo.
   *
   * withoutEnlargement SO A SMALL LOGO IS NOT BLOWN UP. A 90px mark
   * stretched into a 250px slot is a blurry 90px mark — the same
   * judgement findLogo.js makes about its 160px floor. */
  /* ⚠ A SHAPE THIS TABLE DOES NOT KNOW IS NOT A SHAPE.
   *
   * `shape || logoType` passed an unrecognised word straight to
   * logoSize(), which falls back to `rect` — so a bad value silently
   * resized somebody's logo to a box they had not chosen, instead of
   * leaving their site's own shape alone. The route validates too; this
   * is the half that holds if anything else ever calls in. */
  const wanted = SHAPES.includes(shape) ? shape : '';

  const box = logoSize(wanted || (site.contentModel.global || {}).logoType);

  let width = box.width;
  let height = box.height;

  try {
    /* RE-ENCODED TO THE EXTENSION THE MARKUP'S FAMILY USES. A JPEG
     * uploaded for a site whose <img> says .png is written as a PNG.
     *
     * ⚠ FITTED TO THE BOX AT SCALE — twice the published size. The file
     * is big and the <img> is told the small number, which is what keeps
     * it sharp on a phone. */
    await writer(sharp(file.path).resize({
      width: box.width * SCALE,
      height: box.height * SCALE,

      /* ⚠ contain, NOT inside — AND THE DIFFERENCE IS THE WHOLE POINT.
       *
       * `inside` scales the picture down until it fits and stops, so the
       * FILE keeps the logo's own proportions: a 2:1 logo asked for the
       * square shape came out 240x120. Edwin, having chosen Square:
       * *"the dimensions are wrong I chose the square shape and it's not
       * square"*. He was right, and the label was not lying — the code
       * was ignoring it.
       *
       * THE BUILD'S CONVENTION IS THAT THE FILE IS THE BOX.
       * runGeneration writes `logoWidth`/`logoHeight` from logoSize()
       * for EVERY site, drawn or uploaded — those become the <img>
       * width and height, which reserve the space and stop the page
       * shifting as images load. A file that is not that size is a file
       * the browser stretches to fit them.
       *
       * `contain` pads to the exact box instead, so the picture keeps
       * its proportions AND the file matches what the markup declares.
       * A square shape produces a square file with the logo centred in
       * it, which is what the word means.
       *
       * TRANSPARENT PADDING, falling back to white. PNG and WEBP keep
       * the alpha; a JPEG cannot, and flattens it to white — which is
       * the background most logos were drawn on anyway. */
      fit: 'contain',
      withoutEnlargement: true,
      background: { r: 255, g: 255, b: 255, alpha: 0 },
    })).toFile(target);

    /* THE PUBLISHED SIZE IS THE BOX, because `contain` guarantees the
     * file is exactly the box at SCALE. The same two numbers
     * runGeneration writes for every other site — one convention, not a
     * second one for replaced logos. */
    width = box.width;
    height = box.height;

  } catch (err) {
    await fsp.rm(target, { force: true }).catch(() => {});

    return {
      ok: false,
      error: 'That file could not be read as an image. Try a PNG, a JPEG or a WEBP.',
    };
  }

  /* THE FAVICON, FROM THE SAME BYTES, AND ALSO UNDER A NEW NAME.
   *
   * runGeneration builds it from the logo on every upload; a replaced logo
   * sitting beside the previous favicon is a tab icon belonging to the
   * business that used to be here. It needs a fresh name for the same
   * reason the logo does — the re-render writes one of its own.
   *
   * ⚠ ALWAYS .png, WHATEVER THE LOGO IS. assetFile(..., 'favicon-42x42',
   * '.png') is what the build writes and what the model records. */
  let favicon = '';

  if (names.favicon) {
    const newFavicon = `${baseStem(names.favicon)}-${stamp}.png`;

    try {
      await sharp(target)
        .resize(42, 42, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(path.join(dir, newFavicon));

      favicon = newFavicon;

    } catch (err) {
      /* THE LOGO IS ALREADY IN. A favicon that could not be redrawn is a
       * stale tab icon, which is worth saying and not worth undoing a
       * successful logo replacement over. */
      await fsp.rm(path.join(dir, newFavicon), { force: true }).catch(() => {});
    }
  }

  /* ⚠ THE OLD FILES, DROPPED — AFTER the new ones are safely written.
   *
   * restoreAssets copies everything in this folder into the build, so a
   * left-behind logo would be shipped on every publish from now on,
   * referenced by nothing and growing the deploy for ever. Removed last so
   * that a failure above leaves the site exactly as it was. */
  await fsp.rm(path.join(dir, names.logo), { force: true }).catch(() => {});

  if (favicon && names.favicon) {
    await fsp.rm(path.join(dir, names.favicon), { force: true }).catch(() => {});
  }

  /* ⚠ THE CALLER MUST WRITE THESE INTO THE CONTENT MODEL BEFORE THE
   * REBUILD. The markup is re-rendered from that model, so a new file with
   * an un-updated model is a site pointing at a logo that is no longer
   * there. `logo` and `favicon` are returned as the model stores them —
   * with the assets/ prefix — so the caller copies rather than composes. */
  return {
    ok: true,
    name: newLogo,
    logo: `${siteStore.ASSETS}/${newLogo}`,
    favicon: favicon ? `${siteStore.ASSETS}/${favicon}` : '',

    /* THE SIZE THE FILE ACTUALLY IS, not the box it was fitted into. The
     * templates write these as the <img> width and height, so a number
     * here that the pixels do not match is a picture the browser stretches
     * — which is the defect this whole change is about. */
    width,
    height,
    shape: wanted,
  };
}

/**
 * A filename with any stamps this function has already added taken off.
 *
 * ⚠ THEY ACCUMULATED, AND EDWIN SAW IT IN THE LOG:
 *
 *     saffell-plumbing-heating-inc-dallas-tx-logo-mxi6crnx-mxi7gdtr.png
 *
 * The stem came from the CURRENT filename, which already carried the last
 * replacement's stamp — so every upload made the name longer, for ever.
 * Cosmetic at two; a path nothing will accept at twenty.
 *
 * STRIPPED BY SHAPE, NOT BY COUNTING. A stamp is Date.now() in base 36:
 * eight lower-case alphanumerics today, and seven some years ago. The
 * build's own suffixes are shorter than that — `-logo` is four and
 * `-42x42` is five — so a trailing run of groups of seven or more cannot
 * eat them.
 *
 *     THE PREFIX ITSELF IS SAFE FOR THE SAME REASON IT LOOKS RISKY:
 *     "saffell-plumbing" ends in an eight-letter word, and it survives
 *     because the match is ANCHORED AT THE END and stops at `-logo`.
 */
function baseStem(name) {
  const stem = path.basename(String(name || ''), path.extname(String(name || '')));

  return stem.replace(/(-[0-9a-z]{7,})+$/, '');
}

/**
 * Write a finished replacement onto the site document.
 *
 * ⚠ A FUNCTION RATHER THAN SIX LINES IN THE ROUTE, because those six
 * lines have been wrong three times — once missing the model entirely,
 * once missing the dimensions, and once missing the BUILD RECIPE, which
 * is the one the rebuild actually reads. Each time the only available
 * test was "does the source contain this string".
 *
 *     WIRING THAT CANNOT BE CALLED CANNOT BE TESTED, AND WIRING THAT
 *     CANNOT BE TESTED IS WHERE THIS KEEPS BREAKING.
 *
 * TWO PLACES, AND BOTH ARE NECESSARY:
 *
 *   contentModel  seeds uploadedImages.global.logo on a rebuild, so the
 *                 wordmark is not drawn over the uploaded file
 *   buildRecipe   is `ctx.body` on a rebuild, and runGeneration recomputes
 *                 logoType and BOTH dimensions from it — overwriting
 *                 whatever the model says
 *
 * The caller still saves and marks modified: this touches the document
 * and says which paths changed, so a caller cannot forget one.
 *
 * @returns {string[]} the mongoose paths to markModified
 */
function applyLogo(site, out) {
  const touched = [];

  if (!site || !out || !out.ok) return touched;

  if (site.contentModel && site.contentModel.global) {
    const global = site.contentModel.global;

    global.logo = out.logo;

    if (out.favicon) global.favicon = out.favicon;

    /* A site whose logo was DRAWN carries logoSource 'wordmark', which
     * runGeneration reads to decide whether a missing logo may be drawn
     * again from the business name. Left alone, the next rebuild that
     * found the file gone would redraw a wordmark over a real logo. */
    global.logoSource = 'upload';

    if (out.width && out.height) {
      global.logoWidth = out.width;
      global.logoHeight = out.height;
    }

    if (out.shape) global.logoType = out.shape;

    touched.push('contentModel');
  }

  /* ⚠ THE RECIPE IS WHAT THE REBUILD READS. Both key shapes: a body
   * arrives nested from the wizard and flat from a batch, and vetOne
   * stores one carrying both — so setting only one leaves the other to
   * disagree, and which wins depends on a line in another file. */
  if (out.shape && site.buildRecipe && site.buildRecipe.body) {
    const recipe = site.buildRecipe.body;

    if (!recipe.global || 'object' !== typeof recipe.global) recipe.global = {};

    recipe.global.logoType = out.shape;

    if ('global[logoType]' in recipe) recipe['global[logoType]'] = out.shape;

    touched.push('buildRecipe');
  }

  return touched;
}

/** The shapes somebody may choose, as the picker offers them. */
const SHAPES = Object.keys(LOGO_SIZES);

module.exports = {
  replaceLogo, applyLogo, namesFrom, baseStem, MAX_BYTES, WRITERS, SHAPES,
};
