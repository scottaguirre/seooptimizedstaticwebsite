#!/usr/bin/env node
//
// tools/drop-html-urls.js
//
// Rewrite an ALREADY BUILT site folder so its URLs carry no `.html`.
//
//   node tools/drop-html-urls.js ~/Downloads/houston-air-conditioning
//   node tools/drop-html-urls.js ~/Downloads/site --dry-run
//
//
// ⚠ WHY THIS EXISTS — 10 December
//
// Every site built before 9 December wrote `.html` into its sitemap, its
// canonical tags and every internal link. On Cloudflare Pages those URLs 308
// to the extensionless form, so each page's signals pointed at a redirect
// and the page that actually served had nothing supporting it. The full
// account is at the top of utils/pageHref.js.
//
// The generator is fixed. These sites are not, and Edwin asked the right
// question: regenerate them, or save them?
//
//     REGENERATING IS THE WRONG TOOL. The words are fine. Re-running the
//     generator spends model calls to produce DIFFERENT words for pages
//     Google has already crawled, and changes far more than the thing that
//     is wrong. What is wrong is a string in some hrefs.
//
// So this rewrites the built files in place. The content is untouched, the
// filenames on disk are untouched — Cloudflare still serves contact.html at
// /contact — and only the URLs the pages SAY are changed.
//
//
// WHAT IT CHANGES
//
//   every .html file   href="x.html"        -> href="x"
//                      <link rel=canonical> -> no extension
//                      JSON-LD url / @id    -> no extension
//   sitemap.xml        <loc>...x.html</loc> -> <loc>...x</loc>
//
//
// WHAT IT REFUSES TO TOUCH, AND WHY EACH ONE MATTERS
//
//   Filenames on disk.      contact.html IS the file. Renaming it would
//                           break the very mapping this relies on.
//   Off-site links.         https://someone-else.com/page.html is their URL
//                           and their business. Only this site's own host,
//                           and relative paths, are rewritten.
//   index.html as a link.   Stripping it gives "index", which 404s. It is
//                           mapped to "./" instead. The generator writes
//                           "./" already, so this is for older builds.
//   Anything that is not a URL. A .html inside visible text, a script, or a
//                           comment is left exactly as it is.
//
//
// SAFE TO RUN TWICE. A second pass finds nothing to change and says so.
// Run it with --dry-run first; it prints the same report and writes nothing.

'use strict';

const fs = require('fs');
const path = require('path');

/* ------------------------------------------------------------------ args */

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const root = args.find(a => !a.startsWith('--'));

if (!root) {
  console.error('Usage: node tools/drop-html-urls.js <built-site-folder> [--dry-run]');
  process.exit(2);
}

if (!fs.existsSync(root) || !fs.statSync(root).isDirectory()) {
  console.error(`Not a folder: ${root}`);
  process.exit(2);
}

/* ------------------------------------------------------------------ walk */

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    /* _src HOLDS build.json AND content.json — the recipe and the words.
     * Cloudflare never serves them and nothing in them is a published URL. */
    if (entry.isDirectory()) {
      if ('_src' === entry.name || 'node_modules' === entry.name) continue;
      walk(path.join(dir, entry.name), out);
      continue;
    }
    out.push(path.join(dir, entry.name));
  }
  return out;
}

const files = walk(root);
const htmlFiles = files.filter(f => f.toLowerCase().endsWith('.html'));
const sitemaps = files.filter(f => 'sitemap.xml' === path.basename(f).toLowerCase());

if (!htmlFiles.length) {
  console.error(`No .html files under ${root} — is this a built site folder?`);
  process.exit(2);
}

/* --------------------------------------------------- this site's own host
 *
 * Taken from what the build itself says, never guessed. The canonical tags
 * and the sitemap both carry the absolute URL the generator was given, so
 * the host is already written down in several places; anything else is
 * somebody else's site.
 */
const hosts = new Set();

for (const file of [...htmlFiles, ...sitemaps]) {
  const text = fs.readFileSync(file, 'utf8');
  for (const [, url] of text.matchAll(/(?:<loc>|rel=["']canonical["'][^>]*href=["'])(https?:\/\/[^"'<\s]+)/gi)) {
    try { hosts.add(new URL(url).host.toLowerCase()); } catch { /* not a URL */ }
  }
}

if (!hosts.size) {
  console.error('Could not work out this site\'s domain from its canonical tags or sitemap.');
  console.error('Nothing was changed — rewriting without knowing the host could edit off-site links.');
  process.exit(2);
}

const isOwnHost = (host) => hosts.has(String(host).toLowerCase());

/* ------------------------------------------------------------- rewriting */

/**
 * One URL, as it should now be written. Returns null when it must not change.
 *
 * ONE FUNCTION FOR EVERY CALLER — the hrefs, the canonical, the JSON-LD and
 * the sitemap all ask the same question, and four copies of this rule would
 * be four chances to disagree. That is the mistake the generator made with
 * its four writers, and it is not worth repeating in the tool that cleans up
 * after it.
 */
function rewrittenUrl(raw) {
  const value = String(raw);

  // A fragment, a query, a mailto/tel, a protocol-relative URL: not ours.
  if (/^(#|mailto:|tel:|javascript:|data:|\/\/)/i.test(value)) return null;

  const absolute = /^https?:\/\//i.test(value);

  if (absolute) {
    let parsed;
    try { parsed = new URL(value); } catch { return null; }
    if (!isOwnHost(parsed.host)) return null;          // somebody else's page

    const next = stripPath(parsed.pathname);
    if (null === next) return null;

    parsed.pathname = next;
    return parsed.toString();
  }

  // Relative. Split off any ?query or #fragment and keep them.
  const [, pathPart, tail = ''] = value.match(/^([^?#]*)([?#].*)?$/) || [];
  if (!pathPart) return null;

  const next = stripPath(pathPart);
  if (null === next) return null;

  return next + tail;
}

/** The path half of the rule. Returns null when nothing should change. */
function stripPath(p) {
  if (!/\.html$/i.test(p)) return null;

  // index.html is the home page, and "index" is not a URL that works.
  if (/(^|\/)index\.html$/i.test(p)) {
    const dir = p.replace(/(^|\/)index\.html$/i, '$1');
    return dir || './';
  }

  return p.replace(/\.html$/i, '');
}

/** Rewrite every href/src-style URL and JSON-LD url/@id in one HTML file. */
function rewriteHtml(text) {
  let changes = 0;

  // href="..." and href='...'
  let out = text.replace(/(\bhref\s*=\s*)(["'])([^"']*)\2/gi, (whole, lead, quote, url) => {
    const next = rewrittenUrl(url);
    if (null === next) return whole;
    changes += 1;
    return `${lead}${quote}${next}${quote}`;
  });

  /* JSON-LD. "url": "https://site/x.html" and "@id": "https://site/x.html#webpage".
   * Absolute and on this host only, which rewrittenUrl already enforces — so
   * a fragment like #webpage survives, because URL keeps the hash. */
  out = out.replace(/("(?:url|@id)"\s*:\s*")(https?:\/\/[^"]+)(")/gi, (whole, lead, url, tail) => {
    const next = rewrittenUrl(url);
    if (null === next) return whole;
    changes += 1;
    return `${lead}${next}${tail}`;
  });

  return { out, changes };
}

/** Rewrite every <loc> in a sitemap. */
function rewriteSitemap(text) {
  let changes = 0;

  const out = text.replace(/(<loc>)([^<]+)(<\/loc>)/gi, (whole, lead, url, tail) => {
    const next = rewrittenUrl(url.trim());
    if (null === next) return whole;
    changes += 1;
    return `${lead}${next}${tail}`;
  });

  return { out, changes };
}

/* ----------------------------------------------------------------- run it */

console.log(`\nSite host: ${[...hosts].join(', ')}`);
console.log(`Folder:    ${path.resolve(root)}`);
console.log(dryRun ? 'Mode:      DRY RUN — nothing will be written\n' : 'Mode:      writing\n');

let totalChanges = 0;
let touched = 0;

for (const file of [...htmlFiles, ...sitemaps]) {
  const text = fs.readFileSync(file, 'utf8');
  const isSitemap = 'sitemap.xml' === path.basename(file).toLowerCase();
  const { out, changes } = isSitemap ? rewriteSitemap(text) : rewriteHtml(text);

  if (!changes) continue;

  if (!dryRun) fs.writeFileSync(file, out, 'utf8');

  totalChanges += changes;
  touched += 1;
  console.log(`  ${String(changes).padStart(3)}  ${path.relative(root, file)}`);
}

console.log('');

if (!totalChanges) {
  console.log('Nothing to change — every URL in this build is already extensionless.\n');
  process.exit(0);
}

console.log(`${totalChanges} URL${1 === totalChanges ? '' : 's'} in ${touched} file${1 === touched ? '' : 's'}`);
console.log(dryRun
  ? 'Dry run: nothing written. Run again without --dry-run to apply.\n'
  : 'Done. Upload this folder to Cloudflare, then resubmit the sitemap.\n');
