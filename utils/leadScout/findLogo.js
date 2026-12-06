// utils/leadScout/findLogo.js
//
// Take the business's own logo off their website.
//
// WHY — Edwin, 6 December: *"each of the sites i would like to build as an
// example needs the logo from the actual website of the business. I was
// thinking of taking a screenshot of the logo and upload it but that would
// take me a lot of time."*
//
// Sixty demo sites a day is sixty screenshots, sixty crops and sixty
// uploads. The work is identical every time, which is the definition of
// something a machine should do.
//
//
// IT COSTS ALMOST NOTHING, AND THAT IS WHY IT LIVES HERE
//
// scanSite.js already opens every lead's homepage in a real browser to
// photograph it. The page is loaded, the stylesheets have applied, the
// lazy images have settled. Reading the logo out of that page is one
// evaluate() on a browser somebody else already paid for.
//
// Fetching the HTML again and parsing it with a regex would miss every
// logo that is a CSS background, every one inserted by script, and every
// inline <svg> — which between them is most of the modern web.
//
//
// WHERE IT LOOKS, IN ORDER, FIRST HIT WINS
//
//   1. JSON-LD    Organization.logo / LocalBusiness.logo. Unambiguous when
//                 present: the site is naming its own logo. Maybe a fifth
//                 of small-business sites have it.
//   2. header img The <img> in the header, the one in the link to "/", the
//                 one with "logo" in its class, id, alt or filename. This
//                 is most sites, and it is the one that needs scoring
//                 rather than a selector — see pickBest() below.
//   3. inline svg An <svg> sitting where the logo goes. Worth more than any
//                 raster: it is sharp at every size and usually already
//                 transparent.
//   4. apple-touch-icon
//                 Always present, 180px, usually the mark without the
//                 wordmark. The floor, not a prize.
//
// og:image IS DELIBERATELY NOT IN THAT LIST. It is a sharing image: a
// photograph of a building, a stock shot of a smiling receptionist, or the
// logo on a 1200x630 card with half of it empty. It is the most reliably
// PRESENT image on a page and one of the least likely to be a logo, which
// is exactly the combination that makes a fallback do harm.
//
//
// ⚠ THE FLOOR, AND WHY IT IS NOT THE ONE THAT WAS AGREED
//
// What was put to Edwin was "SVG, or raster >= 200px wide, or transparent".
// The third clause is dropped here and the second is relaxed to 160.
//
//     TRANSPARENCY DOES NOT ADD PIXELS. A 48px transparent favicon
//     enlarged into a 250x100 logo slot is a blurry 48px favicon with
//     nothing behind it.
//
// Alpha decides whether a logo can sit on a dark header. It says nothing
// about whether it can be made bigger, and those are different questions
// that the one word "transparent" hides. It is still recorded on the row,
// because the white-box problem is real and will want it.
//
// 160 rather than 200 so that apple-touch-icon (180x180 by convention)
// clears the bar. Below that the wordmark this app already draws is the
// better picture, and a drawn logo that looks deliberate beats a real one
// that looks stretched.
//
//
// NOTHING HERE THROWS
//
// A missing logo is cosmetic. The lead, its email, its owner and its grade
// are the product; the logo is a convenience on top. Every failure path
// returns null and the caller falls back to the drawn wordmark — the same
// rule jobUploads.js states for the same reason.

'use strict';

const fs = require('fs');
const path = require('path');

/** Raster narrower than this loses to the wordmark. See the note above. */
const MIN_RASTER_WIDTH = 160;

/** A logo file bigger than this is a banner, a hero, or a mistake. */
const MAX_BYTES = 2 * 1024 * 1024;

/** What the page is allowed to take while it hands over an image. */
const FETCH_TIMEOUT_MS = 10000;

const EXTENSION = {
  'image/svg+xml': '.svg',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
};

/* ------------------------------------------------------------ in the page */

/**
 * Runs INSIDE the browser. Returns candidates, best first.
 *
 * ⚠ A LIST RATHER THAN A PICK, and the difference is a whole class of
 * site. The first version returned the single best candidate and the floor
 * then judged it in node — so a site whose header logo is 90px wide and
 * whose apple-touch-icon is a perfectly good 180px got NOTHING. The best
 * candidate and the best USABLE candidate are not the same thing, and only
 * one of them can be decided in the page: the floor needs the bytes.
 *
 * ⚠ THIS FUNCTION IS SERIALISED AND SHIPPED TO THE PAGE, so it may close
 * over nothing at all — no requires, no constants from this file, no helper
 * defined above it. A reference to anything outside its own body is a
 * ReferenceError thrown in a browser, caught by the try below, and
 * indistinguishable from a site that has no logo.
 */
function inPage() {
  const abs = src => {
    try { return new URL(src, location.href).href; } catch { return null; }
  };

  // ---- 1. JSON-LD ----
  const fromLd = () => {
    const nodes = [...document.querySelectorAll('script[type="application/ld+json"]')];

    const walk = (value, depth) => {
      if (!value || depth > 6) return null;

      if (Array.isArray(value)) {
        for (const item of value) {
          const hit = walk(item, depth + 1);
          if (hit) return hit;
        }
        return null;
      }

      if ('object' !== typeof value) return null;

      const logo = value.logo;
      if ('string' === typeof logo && logo.trim()) return logo.trim();
      if (logo && 'string' === typeof logo.url && logo.url.trim()) return logo.url.trim();

      for (const key of Object.keys(value)) {
        const hit = walk(value[key], depth + 1);
        if (hit) return hit;
      }
      return null;
    };

    for (const node of nodes) {
      let parsed;
      try { parsed = JSON.parse(node.textContent); } catch { continue; }

      const hit = walk(parsed, 0);
      if (hit) return hit;
    }
    return null;
  };

  const out = [];

  const ld = fromLd();
  if (ld && abs(ld)) out.push({ src: abs(ld), how: 'json-ld', width: 0, height: 0 });

  /* ---- 2. the header image ----
   *
   * SCORED, NOT SELECTED. Every selector that "finds the logo" finds
   * something on a site built differently: `header img` is the hero on a
   * site whose header is the whole fold, `.logo img` is nothing on a site
   * that calls it `.brand`, and `a[href="/"] img` is a payment-methods
   * strip in a footer that also links home.
   *
   * So every image near the top is a candidate and the evidence is added
   * up. Being called "logo" is worth a lot, being inside the header is
   * worth a lot, being near the top of the page is worth something, and
   * being enormous is worth less than nothing. */
  const scored = [];

  for (const img of document.querySelectorAll('img')) {
    const rect = img.getBoundingClientRect();
    const src = img.currentSrc || img.src;

    if (!src || !abs(src)) continue;
    if (rect.width < 16 || rect.height < 8) continue;      // spacer, tracker, hidden
    if (rect.top > 400) continue;                           // not in the header region

    const words = `${img.className || ''} ${img.id || ''} ${img.alt || ''} ${src}`.toLowerCase();

    let score = 0;
    if (/logo|brand|wordmark/.test(words)) score += 50;
    if (img.closest('header, [role="banner"], .navbar, .site-header, #header')) score += 40;
    if (img.closest('a[href="/"], a[href="' + location.origin + '/"], .navbar-brand, .logo, .site-logo')) score += 30;
    if (rect.top < 150) score += 15;
    if (img.closest('footer')) score -= 60;

    /* A WIDE SHALLOW BOX IS A BANNER, NOT A MARK. Logos are roughly square
     * to 4:1; a 10:1 strip across the top of the page is the header
     * background with the phone number baked into it. */
    const ratio = rect.height ? rect.width / rect.height : 99;
    if (ratio > 7) score -= 40;
    if (rect.width > 600) score -= 30;

    if (score <= 0) continue;

    scored.push({
      src: abs(src),
      how: 'header-img',
      score,
      // THE TRUE PIXELS, not the box it is drawn in. A 1200px logo shown at
      // 180 is a good logo; a 90px one stretched to 180 is not, and the
      // rendered size cannot tell them apart.
      width: img.naturalWidth || 0,
      height: img.naturalHeight || 0,
      top: rect.top,
    });
  }

  scored.sort((a, b) => b.score - a.score || a.top - b.top);

  // THE TOP THREE, not all of them. Past the third the scores are noise
  // and each one is a request to somebody's server.
  for (const c of scored.slice(0, 3)) {
    out.push({ src: c.src, how: c.how, width: c.width, height: c.height });
  }

  // ---- 3. an inline <svg> where the logo goes ----
  for (const svg of document.querySelectorAll('svg')) {
    const rect = svg.getBoundingClientRect();
    if (rect.top > 300 || rect.width < 40 || rect.height < 12) continue;

    const holder = svg.closest('a[href="/"], header a, .navbar-brand, .logo, .site-logo, [class*="logo"]');
    if (!holder) continue;

    const markup = svg.outerHTML;
    if (!markup || markup.length > 400000) continue;

    out.push({ svg: markup, how: 'inline-svg', width: Math.round(rect.width), height: Math.round(rect.height) });
    break;
  }

  // ---- 4. apple-touch-icon ----
  const touch = document.querySelector('link[rel="apple-touch-icon"], link[rel="apple-touch-icon-precomposed"]');
  if (touch && touch.getAttribute('href') && abs(touch.getAttribute('href'))) {
    out.push({ src: abs(touch.getAttribute('href')), how: 'apple-touch-icon', width: 0, height: 0 });
  }

  return out;
}

/* ------------------------------------------------------- back in node */

function extensionFor(contentType, url) {
  const type = String(contentType || '').split(';')[0].trim().toLowerCase();
  if (EXTENSION[type]) return EXTENSION[type];

  const guess = path.extname(String(url || '').split('?')[0]).toLowerCase();
  return /^\.(svg|png|jpe?g|webp|gif|avif)$/.test(guess) ? guess : '';
}

/**
 * What a buffer actually is, and whether it can sit on a dark header.
 *
 * SHARP IS REQUIRED LAZILY, because this module is also loaded by the
 * command-line tool on a machine where the native binary may not have
 * built. An image that cannot be measured is refused rather than guessed
 * at — a logo of unknown size is the one thing the floor exists to stop.
 */
async function measure(buffer) {
  let sharp;
  try { sharp = require('sharp'); } catch { return null; }

  try {
    return await sharp(buffer).metadata();
  } catch { return null; }
}

/**
 * Pick a logo off the page and write it next to the screenshots.
 *
 * @param {object} page   a Playwright page, already on the site
 * @param {object} opts   { dir, stem }
 * @returns {Promise<null|{file,how,width,height,transparent}>}
 */
async function grabLogo(page, { dir, stem } = {}) {
  if (!page || !dir || !stem) return null;

  let picks;
  try {
    picks = await page.evaluate(inPage);
  } catch {
    return null;   // a page that will not run script tells us nothing
  }

  if (!Array.isArray(picks) || !picks.length) return null;

  try {
    fs.mkdirSync(dir, { recursive: true });
  } catch {
    return null;
  }

  /* EACH CANDIDATE IN TURN UNTIL ONE CLEARS THE FLOOR. The page ranked
   * them by how likely they are to BE the logo; this loop decides which of
   * them is worth using, and those are different judgements made with
   * different evidence — the second one needs the bytes. */
  for (const pick of picks) {
    const got = await tryCandidate(page, pick, dir, stem).catch(() => null);
    if (got) return got;
  }

  return null;
}

/** One candidate: fetch it if it needs fetching, measure it, write it. */
async function tryCandidate(page, pick, dir, stem) {
  /* ---- an inline SVG is already in hand ---- */
  if (pick.svg) {
    const file = path.join(dir, `${stem}-logo.svg`);

    try {
      fs.writeFileSync(file, pick.svg, 'utf8');
    } catch { return null; }

    return {
      file,
      how: pick.how,
      width: pick.width || 0,
      height: pick.height || 0,
      // AN SVG IS TREATED AS TRANSPARENT, because one virtually always is:
      // a background would have to be an explicit <rect> behind everything.
      transparent: true,
    };
  }

  if (!pick.src) return null;

  /* ---- everything else has to be fetched ----
   *
   * THROUGH THE PAGE'S OWN REQUEST CONTEXT, not node's fetch. It carries
   * the cookies, the referer and the user agent the site has already
   * accepted — a bare fetch from the server gets a 403 from anything
   * sitting behind Cloudflare, which is a large share of small-business
   * hosting. */
  let body, type;
  try {
    const res = await page.context().request.get(pick.src, { timeout: FETCH_TIMEOUT_MS });
    if (!res.ok()) return null;

    type = res.headers()['content-type'];
    body = await res.body();
  } catch {
    return null;
  }

  if (!body || !body.length || body.length > MAX_BYTES) return null;

  const ext = extensionFor(type, pick.src);
  if (!ext) return null;

  if ('.svg' === ext) {
    const file = path.join(dir, `${stem}-logo.svg`);
    try { fs.writeFileSync(file, body); } catch { return null; }
    return { file, how: pick.how, width: pick.width || 0, height: pick.height || 0, transparent: true };
  }

  /* ---- the floor ---- */
  const meta = await measure(body);
  if (!meta) return null;

  const width = Number(meta.width || 0);
  const height = Number(meta.height || 0);

  if (width < MIN_RASTER_WIDTH) return null;

  const file = path.join(dir, `${stem}-logo${ext}`);
  try { fs.writeFileSync(file, body); } catch { return null; }

  return {
    file,
    how: pick.how,
    width,
    height,
    transparent: Boolean(meta.hasAlpha),
  };
}

module.exports = { grabLogo, inPage, extensionFor, MIN_RASTER_WIDTH, MAX_BYTES };
