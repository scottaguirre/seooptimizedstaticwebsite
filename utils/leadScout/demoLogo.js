// utils/leadScout/demoLogo.js
//
// The business's own logo on their demo — when it will look right.
//
//   const got = await prepareLogo({ lead, styleKey, runId, dir });
//   if (got.path) uploads['global[logo]'] = got.path;
//
//
// WHY THIS IS NOT JUST "COPY THE FILE"
//
// findLogo.js already did the hard part: it takes the logo off the
// business's own website, from four places in order, with a 160px floor,
// and records `logo`, `logoHow`, `logoWidth/Height` and `logoTransparent`
// on the lead. The file is sitting in the run's folder.
//
// THREE THINGS STAND BETWEEN THAT FILE AND A PUBLISHED PAGE, and every one
// of them is a way to make the demo worse than the wordmark it replaces.
//
//
// ⚠ 1. AN SVG OFF A STRANGER'S SITE IS CODE
//
// findLogo keeps inline SVG, and rightly — it is sharp at every size and
// usually already transparent. But an SVG is a document, and a document can
// carry <script>, <foreignObject>, an onload handler, or an <image> that
// phones home. Published on a domain of ours, that script runs ON OUR
// ORIGIN, in the browser of whoever opens the demo.
//
//     A noindex PAGE IS STILL A LIVE PAGE. It is not in Google; it is on
//     the internet, and we are the ones who put it there.
//
// SO NOTHING A STRANGER'S SITE SERVED IS PUBLISHED AS MARKUP. sharp is
// already a dependency and findLogo already uses it; rasterising to PNG
// ends the question rather than filtering it. A filter is a list of the
// attacks somebody thought of.
//
//
// ⚠ 2. AN OPAQUE LOGO ON A DARK HEADER IS A WHITE RECTANGLE
//
// This is what `logoTransparent` was recorded for, and until now nothing
// read it. Six of the nine themes have a dark header — style5's is #013cae
// — and a logo saved on white dropped onto one of those is a white box
// where the business's name should be.
//
//     THAT IS WORSE THAN THE WORDMARK, not merely different. The drawn one
//     always looks deliberate.
//
// Edwin chose this over a white pill behind the logo, 10 December.
//
//
// ⚠ 3. THE PATH MUST NOT COME FROM THE BROWSER
//
// The demo screen posts a batch as JSON, so anything in that body is
// whatever the browser sent. A FILE PATH IN THERE WOULD BE A FILE-READ
// HOLE: post `/etc/passwd` as the logo and the build copies it into the
// site's assets folder and publishes it.
//
// So the body carries a LEAD ID, and this module resolves it — against the
// user who owns the job, inside that run's own folder, with the resolved
// path checked to be under it after resolution rather than before. A lead
// id that is not yours resolves to nothing, which is the whole of the
// damage a forged one can do.
//
//
// NOTHING HERE THROWS
//
// Every failure returns `{ path: null, why }` and the build draws the
// wordmark — the same rule findLogo.js and jobUploads.js state, for the
// same reason. A logo is a convenience on top of a demo; a demo that fails
// to build because of one is a worse trade than a demo with a drawn logo.

'use strict';

const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const os = require('os');

const { THEME_INK } = require('../wordmarkLogo');
const { log } = require('../logger');

/** Where a run's files live. The same answer scoutJob.js gives. */
function runDirFor(runId) {
  return path.join(process.cwd(), 'leads', String(runId), 'shots');
}

/**
 * Is this theme's header dark enough that an opaque logo would show?
 *
 * ⚠ FROM THE APP'S OWN TABLE, not from a list written here. THEME_INK
 * carries `backdrop` — the colour the header actually is — because the
 * wordmark has to be drawn to sit on it. A second list would be a second
 * answer to one question, and the one that drifts is always the copy.
 *
 * RELATIVE LUMINANCE, the WCAG definition, so "dark" means the same thing
 * here as it does everywhere else contrast is discussed. style7's #6b8fb5
 * is the only close call — a mid blue-grey standing in for a photograph —
 * and it lands dark, which is the safe side for this decision.
 */
function headerIsDark(styleKey) {
  const theme = THEME_INK[String(styleKey || '').trim()];

  /* ⚠ A THEME THIS TABLE DOES NOT KNOW COUNTS AS DARK.
   *
   * NOT INK_FALLBACK, which is what this read first and which is wrong
   * here in a way that does not announce itself: its backdrop is #ffffff,
   * so an unrecognised theme came back "light" and an opaque logo would
   * have been published onto a header nobody had checked. The fallback
   * exists to DRAW a wordmark when the theme is unknown — dark ink on
   * white is the safe way to draw one — and that is a different question
   * from the one asked here.
   *
   * The cautious answer to "is this header dark?" when the header is
   * unknown is YES, because yes sends the logo to the wordmark. */
  if (!theme) return true;

  return luminance(theme.backdrop) < 0.5;
}

/** WCAG relative luminance of a #rrggbb colour. 0 is black, 1 is white. */
function luminance(hex) {
  const found = String(hex || '').trim().match(/^#?([0-9a-f]{6})$/i);

  /* AN UNREADABLE COLOUR COUNTS AS DARK, which is the cautious answer:
   * it sends the logo to the wordmark rather than onto a header this
   * cannot see. */
  if (!found) return 0;

  const n = parseInt(found[1], 16);

  const channel = (value) => {
    const c = value / 255;

    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };

  return 0.2126 * channel((n >> 16) & 255)
    + 0.7152 * channel((n >> 8) & 255)
    + 0.0722 * channel(n & 255);
}

/**
 * The lead's logo file, if it has one and it is where it should be.
 *
 * ⚠ RESOLVED, THEN CHECKED. `path.resolve` first and `startsWith` after —
 * the other order checks a string that `..` has not been applied to yet.
 * `lead.logo` comes out of the database rather than off a form, so this is
 * belt and braces; it is also the check that would matter first if a
 * future scout ever wrote that field from something it fetched.
 */
function fileFor(lead, runId) {
  const name = String((lead && lead.logo) || '').trim();

  if (!name) return '';

  const dir = runDirFor(runId);
  const full = path.resolve(dir, name);

  if (!full.startsWith(path.resolve(dir) + path.sep)) return '';

  return fs.existsSync(full) ? full : '';
}

/**
 * Prepare the business's own logo for one demo, or say why not.
 *
 * @param {object} args.lead      the Lead, with its logo fields
 * @param {string} args.styleKey  the theme, which decides the header colour
 * @param {string} args.runId     the run whose folder holds the file
 * @param {string} [args.dir]     where to write the prepared copy
 * @returns {Promise<{path: string|null, why: string}>}
 *
 * ⚠ A COPY, NEVER THE ORIGINAL. runGeneration moves an upload into the
 * site's assets folder with moveOrCopyThenDelete() — so handing it the file
 * in the run's folder would DELETE the scouted logo, and the record of it,
 * the first time a demo was built. The run's folder is evidence; this
 * writes a throwaway.
 */
async function prepareLogo({ lead, styleKey = '', runId = '', dir = '' } = {}) {
  const source = fileFor(lead, runId);

  if (!source) return { path: null, why: 'no logo was found on their site' };

  /* ⚠ THE WHITE-BOX CHECK, BEFORE ANY WORK IS DONE. */
  if (!(lead && lead.logoTransparent) && headerIsDark(styleKey)) {
    return { path: null, why: 'their logo is on white and this header is dark' };
  }

  const out = dir || await fsp.mkdtemp(path.join(os.tmpdir(), 'demo-logo-'));

  try {
    await fsp.mkdir(out, { recursive: true });

    /* ⚠ ALWAYS RE-ENCODED, EVEN A PNG.
     *
     * Rasterising the SVG is the point, but running every logo through
     * sharp means nothing a stranger's server sent is published byte for
     * byte — not the PNG with a comment chunk, not the JPEG with a
     * trailing payload. The pixels are ours; the file is not theirs.
     *
     * `density` is for the SVG case: sharp rasterises vectors at 72dpi by
     * default, so a logo declared at 40px tall would come out 40px tall
     * and then be stretched. 288 is 4x, which clears the slot. */
    const sharp = require('sharp');

    const file = path.join(out, `${String(lead._id || 'lead')}-logo.png`);

    await sharp(source, { density: 288 })
      .png()
      .toFile(file);

    return { path: file, why: '' };

  } catch (err) {
    /* LOGGED AND DROPPED. An unreadable logo is a wordmark, not a failed
     * build — see the header. */
    log.error('leadScout.demoLogo.failed', err, { lead: String((lead && lead._id) || '') });

    return { path: null, why: 'their logo could not be read' };
  }
}

module.exports = {
  prepareLogo,
  headerIsDark,
  luminance,
  fileFor,
  runDirFor,
};
