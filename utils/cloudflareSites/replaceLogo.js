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
// ⚠ THE SAME FILENAME, ALWAYS
//
// The stored content model records `global.logo` as `assets/<name>` and
// every page's <img src> was written from it. Writing the new logo under a
// NEW name would mean editing the model and re-rendering every page to
// match — and restoreAssets copies without overwriting, so the old file
// would be copied back too and shipped alongside, referenced by nothing.
//
// So the bytes change and the name does not. The extension stays whatever
// the markup already says, which is why the image is re-encoded to match
// rather than renamed: a PNG served as `acme-logo.webp` is a file some
// browsers will not draw.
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
async function replaceLogo({ site, file } = {}) {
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

  /* ⚠ WRITTEN BESIDE, THEN MOVED OVER.
   *
   * sharp cannot read and write the same path, and more to the point: a
   * failure half way through would leave the live site's only copy of its
   * logo truncated. The old file is replaced in one move or not at all. */
  const target = path.join(dir, names.logo);
  const temp = path.join(dir, `.new-${names.logo}`);

  try {
    /* RE-ENCODED TO THE EXTENSION THE MARKUP ALREADY USES — see the header.
     * A JPEG uploaded for a site whose <img> says .png is written as a PNG,
     * which is the only way the name can stay the same. */
    await writer(sharp(file.path)).toFile(temp);

    await fsp.rename(temp, target);

  } catch (err) {
    await fsp.rm(temp, { force: true }).catch(() => {});

    return {
      ok: false,
      error: 'That file could not be read as an image. Try a PNG, a JPEG or a WEBP.',
    };
  }

  /* THE FAVICON, FROM THE SAME BYTES. runGeneration does this on every
   * upload; a replaced logo sitting beside the previous favicon is a tab
   * icon belonging to the site that used to be here.
   *
   * ⚠ ALWAYS .png, WHATEVER THE LOGO IS. assetFile(..., 'favicon-42x42',
   * '.png') is what the build writes and what the model therefore records,
   * so the writer is not looked up from the name — it is always png(). */
  let favicon = '';

  if (names.favicon) {
    const faviconPath = path.join(dir, names.favicon);

    try {
      await sharp(target)
        .resize(42, 42, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .png()
        .toFile(`${faviconPath}.tmp`);

      await fsp.rename(`${faviconPath}.tmp`, faviconPath);

      favicon = names.favicon;

    } catch (err) {
      /* THE LOGO IS ALREADY IN. A favicon that could not be redrawn is a
       * stale tab icon, which is worth saying and not worth undoing a
       * successful logo replacement over. */
      await fsp.rm(`${faviconPath}.tmp`, { force: true }).catch(() => {});
    }
  }

  return { ok: true, name: names.logo, favicon };
}

module.exports = { replaceLogo, namesFrom, MAX_BYTES, WRITERS };
