// utils/cloudflareSites/replaceHero.js
//
// Swap the hero photograph on the home page of a site that is already live,
// and let the ordinary rebuild put it up.
//
//   const out = await replaceHero({ site, file, alt });
//   if (out.ok) { applyHero(site, out); /* then queue the usual cfedit job */ }
//
//
// ⚠ READ utils/cloudflareSites/replaceLogo.js FIRST
//
// This is its sibling and it inherits three lessons that each cost a
// publish to learn. They are restated here only as far as they differ,
// because a copy of that file's reasoning is a copy that goes stale.
//
//   THE STORE IS THE ONLY COPY THAT OUTLIVES A REBUILD.
//       runGeneration wipes dist/ and re-renders, THEN restoreAssets()
//       copies the kept images back, THEN wrangler ships the folder. So
//       this writes into builds/sites/<id>/assets/ and nowhere else.
//
//   A FILE THAT CANNOT WIN A NAME COLLISION MUST NOT ENTER ONE.
//       restoreAssets copies WITHOUT overwriting. A replacement keeping the
//       old filename loses to whatever the re-render wrote under that name
//       and is skipped as "already there" — the failure that published the
//       old logo twice while Edwin watched nothing happen. So every file
//       here takes a stamped name of its own, and the model is updated to
//       point at it.
//
//   THE EXTENSION MUST MATCH THE MARKUP'S FAMILY.
//       A PNG served as .webp is a file some browsers will not draw.
//
//
// ⚠ WHAT IS DIFFERENT, AND IT IS THE HARD HALF
//
// A LOGO IS ONE GLOBAL FIELD. A HERO IS FOUR FILES ON ONE PAGE.
//
// `global.logo` was already read back on a rebuild, so making the logo
// survive meant writing one field. Nothing read a stored hero at all: the
// build copies hero-mobile.webp and its three siblings out of
// src/predefined-images/<type>/aboutUs/hero/ on EVERY rebuild and points
// the markup at those. An uploaded hero written into the model would have
// been overwritten by a stock photograph on the next publish, silently.
//
// So three things had to exist before this file was worth writing:
//
//   contentModel.image({ source })   marks a picture somebody chose
//   reuseModel.aboutHero()           reads it back, all four or none
//   buildAboutUsPage                 skips the stock copy when there is one
//
// THE HOME PAGE IS THE ABOUT PAGE. buildAboutUsPage.js writes index.html —
// which is why the stock images for it live under aboutUs/ and why set 0 of
// every alt text file is the About Us set. A one-page design sample is that
// page and nothing else, so this covers a sample completely.
//
//
// ⚠ THE REPLACED HERO SHIPS WITH alt="", AND THAT IS THE POINT
//
// THE ONE THING IT MUST NOT DO IS KEEP THE OLD LINE. The alt text on the
// page comes from utils/altText/<folder>.js and was written about the STOCK
// photograph — "a lawyer sitting at his desk beside a sunlit window". Leave
// it in place over a new picture and the page states, confidently, what is
// in an image that is not there: spoken to anyone using a screen reader,
// and read by Google as a description of what it is looking at.
//
//     A WRONG ALT IS NOT A MISSING ALT. Missing is silence; wrong is a
//     false statement, made to the two audiences least able to check it.
//
// THIS ASKED FOR A DESCRIPTION UNTIL 12 DECEMBER, and Edwin removed it:
// *"we are working only on a one-page example to send as a proposal. They
// don't need alt text and i feel that would be an extra step"*. He is right
// about this product. Every page a demo builds carries noindex and no
// sitemap is written, so the search argument is worth nothing here, and the
// hero sits directly beneath an <h1> carrying the business name — a
// decorative image above the text that names it, which is the textbook case
// for an empty alt rather than a repeated one.
//
// SO THE FIELD WENT AND THE EMPTY STRING STAYED. What was removed is the
// typing, not the correctness: buildAboutUsPage writes alt="" for an
// uploaded hero instead of falling back to the stock sentence.
//
//     IF THESE EVER BECOME REAL CLIENT SITES THAT INDEX, the box comes
//     back — the plumbing for it is all still here, and it is one input
//     and one argument.
//
//
// ⚠ FOUR CROPS, NOT ONE RESIZE
//
// The variants are not one picture at four scales — they are four aspect
// ratios, served through <picture>, so a phone gets a squarer crop than the
// 2:1 banner a wide laptop gets. See utils/heroSizes.js. Each one is cut
// from the upload separately.

'use strict';

const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');

const siteStore = require('./siteStore');

const { HERO_FIELDS, ROLE_FOR, heroSize, MIN_UPLOAD } = require('../heroSizes');

/** The most a hero file is allowed to be, before sharp ever sees it. */
const MAX_BYTES = 10 * 1024 * 1024;

/** The longest alt text worth storing, so a pasted essay cannot land in it. */
const MAX_ALT = 250;

/** What a browser will draw in an <img>, and sharp will write. */
const WRITERS = {
  '.png': (img) => img.png(),
  '.jpg': (img) => img.jpeg({ quality: 82 }),
  '.jpeg': (img) => img.jpeg({ quality: 82 }),
  '.webp': (img) => img.webp({ quality: 82 }),
};

/**
 * The four hero filenames this site's home page already references.
 *
 * `assets/acme-hero-mobile.webp` -> `acme-hero-mobile.webp`. The model
 * stores the path as the markup uses it; the store holds a flat folder.
 *
 * @returns {{heroMobile,heroTablet,heroDesktop,heroLarge}|null}
 */
function namesFrom(contentModel) {
  const pages = (contentModel && Array.isArray(contentModel.pages))
    ? contentModel.pages
    : [];

  const about = pages.find(p => p && 'about' === p.type);

  if (!about) return null;

  const hero = (about.sections || []).find(s => s && 'hero' === s.key);
  const list = (hero && Array.isArray(hero.images)) ? hero.images : [];

  const out = {};

  for (const img of list) {
    const field = Object.keys(ROLE_FOR).find(f => ROLE_FOR[f] === String(img && img.role));

    if (field && img.src) out[field] = path.basename(String(img.src));
  }

  /* ALL FOUR OR NOTHING, for the reason reuseModel.heroOf() gives: a
   * partially replaced hero shows the new picture on one screen size and
   * the old one on another. */
  return HERO_FIELDS.every(f => out[f]) ? out : null;
}

/**
 * A filename with any stamps this function has already added taken off.
 *
 * THE SAME RULE AS replaceLogo.baseStem, and the same reason — the stem is
 * read from the CURRENT filename, so without this every upload makes the
 * name longer, for ever. Anchored at the end, groups of seven or more, so
 * the build's own `-hero-mobile` suffix and a business name ending in a long
 * word both survive.
 */
function baseStem(name) {
  const stem = path.basename(String(name || ''), path.extname(String(name || '')));

  return stem.replace(/(-[0-9a-z]{7,})+$/, '');
}

/**
 * Put a new hero into a live site's store.
 *
 * @param {object} args.site  the CloudflareSite, with its contentModel
 * @param {object} args.file  a multer file: { path, size, originalname }
 * @param {string} args.alt   what the picture shows, in one sentence
 */
async function replaceHero({ site, file, alt = '' } = {}) {
  if (!file || !file.path) {
    return { ok: false, error: 'No file was uploaded.' };
  }

  /* ⚠ OPTIONAL, AND EMPTY IS A REAL ANSWER — see the header.
   *
   * Nothing in the app passes this today: the form's box was removed on
   * 12 December. The argument stays because the only thing that would be
   * WRONG is keeping the stock sentence, and a caller that has a real
   * description should be able to give one without this file changing. */
  const described = String(alt || '').replace(/\s+/g, ' ').trim();

  if (Number(file.size || 0) > MAX_BYTES) {
    return {
      ok: false,
      error: `That file is ${Math.round(file.size / 1024 / 1024)}MB. `
        + `A hero image has to be under ${MAX_BYTES / 1024 / 1024}MB.`,
    };
  }

  const names = namesFrom(site && site.contentModel);

  if (!names) {
    return {
      ok: false,
      error: 'This website has no home page hero to replace. Publish it '
        + 'again and the next change will work.',
    };
  }

  const ext = path.extname(names.heroMobile).toLowerCase();
  const writer = WRITERS[ext];

  if (!writer) {
    return {
      ok: false,
      error: `This website's hero is a ${ext || 'file'}, which cannot be `
        + 'replaced here.',
    };
  }

  const dir = path.join(siteStore.dirFor(String(site._id)), siteStore.ASSETS);

  if (!fs.existsSync(dir)) {
    return {
      ok: false,
      error: 'This website\'s images were not kept, so the hero cannot be '
        + 'replaced. Publish it again and the next change will work.',
    };
  }

  const sharp = require('sharp');

  /* ⚠ BIG ENOUGH FOR THE BIGGEST SLOT, OR REFUSED — see MIN_UPLOAD.
   * Checked before anything is written, so a refusal leaves the site
   * exactly as it was. */
  let meta;

  try {
    meta = await sharp(file.path).metadata();
  } catch (err) {
    return {
      ok: false,
      error: 'That file could not be read as an image. Try a PNG, a JPEG or a WEBP.',
    };
  }

  if (Number(meta.width || 0) < MIN_UPLOAD.width || Number(meta.height || 0) < MIN_UPLOAD.height) {
    return {
      ok: false,
      error: `That picture is ${meta.width || 0}x${meta.height || 0}. A hero has to be `
        + `at least ${MIN_UPLOAD.width}x${MIN_UPLOAD.height}, because the widest `
        + 'slot on the page is that size and anything smaller would be blown up and blurry.',
    };
  }

  const stamp = Date.now().toString(36);

  /* THE NEW NAMES, DECIDED BEFORE ANY FILE IS WRITTEN, so the cleanup below
   * has the full list whether it succeeds or fails halfway. */
  const written = {};
  const targets = {};

  for (const field of HERO_FIELDS) {
    const name = `${baseStem(names[field])}-${stamp}${ext}`;

    written[field] = name;
    targets[field] = path.join(dir, name);
  }

  try {
    for (const field of HERO_FIELDS) {
      const box = heroSize(field);

      /* ⚠ cover, NOT contain — AND THIS IS THE OPPOSITE CHOICE FROM THE
       * LOGO, ON PURPOSE.
       *
       * replaceLogo uses `contain`, which pads to the box: a logo keeps its
       * proportions and the spare space is transparent. Right for a mark on
       * a header.
       *
       * A HERO IS A PHOTOGRAPH THAT FILLS A BANNER. `contain` would letterbox
       * it — bars down the sides of somebody's office — so this CROPS to
       * fill instead, which is what every one of the stock heroes already is.
       *
       * CENTRE, NOT `attention`. sharp's attention strategy picks the
       * busiest region, which on a portrait of a person is as likely to be
       * the bookshelf as the face, and it picks DIFFERENTLY for each of the
       * four ratios — so one upload could come out centred on a face at
       * phone size and on a window at laptop size. Predictable beats clever
       * when the person uploading cannot see the other three crops. */
      await writer(sharp(file.path).resize({
        width: box.width,
        height: box.height,
        fit: 'cover',
        position: 'centre',
      })).toFile(targets[field]);
    }
  } catch (err) {
    await Promise.all(
      HERO_FIELDS.map(f => fsp.rm(targets[f], { force: true }).catch(() => {}))
    );

    return {
      ok: false,
      error: 'That file could not be read as an image. Try a PNG, a JPEG or a WEBP.',
    };
  }

  /* ⚠ THE OLD FILES, DROPPED — AFTER the new ones are safely written.
   *
   * restoreAssets copies everything in this folder into the build, so four
   * left-behind heroes would be shipped on every publish from now on,
   * referenced by nothing and growing the deploy for ever. Removed last so
   * that a failure above leaves the site exactly as it was.
   *
   * ⚠ AND ONLY IF THE NAME REALLY CHANGED. Two uploads inside the same
   * millisecond produce the same stamp, so old and new would be the same
   * path and this would delete the file it had just written. */
  await Promise.all(HERO_FIELDS.map((field) => (
    written[field] === names[field]
      ? Promise.resolve()
      : fsp.rm(path.join(dir, names[field]), { force: true }).catch(() => {})
  )));

  /* ⚠ THE CALLER MUST WRITE THESE INTO THE CONTENT MODEL BEFORE THE
   * REBUILD — applyHero() below does it. Paths are returned as the model
   * stores them, with the assets/ prefix, so the caller copies rather than
   * composes. */
  const out = { ok: true, alt: described.slice(0, MAX_ALT) };

  for (const field of HERO_FIELDS) {
    out[field] = `${siteStore.ASSETS}/${written[field]}`;
  }

  return out;
}

/**
 * Write a finished replacement onto the site document.
 *
 * ⚠ A FUNCTION RATHER THAN A DOZEN LINES IN THE ROUTE, for the reason
 * applyLogo's note gives: that wiring has been wrong three times and the
 * only available test was "does the source contain this string".
 *
 * ONE PLACE, NOT TWO. applyLogo also has to write the BUILD RECIPE, because
 * runGeneration recomputes logoType and both dimensions from it. Nothing
 * recomputes a hero from the recipe — the stock hero comes from the business
 * type's image folder, and buildAboutUsPage now skips that copy entirely
 * when the model carries an upload. So the model is the whole of it.
 *
 * @returns {string[]} the mongoose paths to markModified
 */
function applyHero(site, out) {
  const touched = [];

  if (!site || !out || !out.ok) return touched;

  const pages = (site.contentModel && Array.isArray(site.contentModel.pages))
    ? site.contentModel.pages
    : [];

  const about = pages.find(p => p && 'about' === p.type);
  const hero = about && (about.sections || []).find(s => s && 'hero' === s.key);

  if (!hero || !Array.isArray(hero.images)) return touched;

  for (const img of hero.images) {
    const field = Object.keys(ROLE_FOR).find(f => ROLE_FOR[f] === String(img && img.role));

    if (!field || !out[field]) continue;

    img.src = out[field];
    img.alt = out.alt;
    img.title = out.alt;

    /* ⚠ THE MARKER, WITHOUT WHICH THIS SURVIVES EXACTLY ONE PUBLISH.
     * reuseModel.heroOf() returns null for an unmarked hero, so the next
     * rebuild would copy the stock photograph back over the top. */
    img.source = 'upload';

    /* THE SIZE THE FILE ACTUALLY IS. `cover` guarantees it is exactly the
     * box, and the templates write these as the <img> width and height. */
    const box = heroSize(field);

    img.width = box.width;
    img.height = box.height;
  }

  touched.push('contentModel');

  return touched;
}

module.exports = {
  replaceHero, applyHero, namesFrom, baseStem, MAX_BYTES, MAX_ALT, WRITERS,
};
