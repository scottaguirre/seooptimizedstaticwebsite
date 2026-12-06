// utils/leadScout/findEmail.js
//
// Does this page show an email address?
//
//   const { hasEmail } = require('./findEmail');
//   hasEmail(html)   // -> { found: true, how: 'mailto', address: 'info@x.com' }
//
// IT RETURNS THE ADDRESS — CHANGED 5 DECEMBER. The old rule is recorded
// below because the way it was wrong is worth remembering.
//
// This module used to return a boolean and refuse to hand back the address.
// The note that stood here argued that a tool which accumulates addresses
// "is a mailing list: it can leak, it can be sold, it can be pointed at a
// sending script by somebody who has not read the law", and ended:
//
//     IF YOU ADD A FIELD HERE THAT CARRIES THE ADDRESS, YOU HAVE BUILT A
//     DIFFERENT PRODUCT.
//
// Edwin, 5 December: *"remember policy is not the same as law. There are
// plenty of ai tools that scrape emails."*
//
// He is right. The rule was invented here, not imposed from outside — every
// commercial tool in this market returns addresses as a matter of course —
// and it was then quoted back at him as though it came from somewhere with
// authority.
//
//     A POLICY WRITTEN IN A CODE COMMENT IS STILL A POLICY.
//     IT DOES NOT BECOME A LAW BY BEING IN CAPITALS.
//
// WHAT IS ACTUALLY TRUE, for whoever reads this next. CAN-SPAM treats
// automated bulk collection — "address harvesting" — as an AGGRAVATED
// violation, which trebles the damages cap. That aggravation attaches to
// SENDING unlawful messages and is counted per message; collecting an
// address a business published on its own contact page is not itself the
// offence. The exposure lives in what gets sent, not in this function.
//
//
// WHAT COUNTS, AND THE FALSE POSITIVES THAT SHAPED IT
//
// A naive /\S+@\S+\.\S+/ matches a great deal that is not a contact address.
// Every exclusion below is a thing that actually appears on small-business
// sites:
//
//   logo@2x.png, hero@3x.jpg       retina image filenames
//   @media, @font-face, @keyframes CSS at-rules in inline <style>
//   you@example.com                placeholder text in a form
//   sentry.io / wixpress keys      vendor junk in inline <script>
//   @font-face src urls            as above
//
// A false positive here is worse than a miss: it puts a business on the list
// that cannot actually be contacted the way the list promises.

'use strict';

/** Local part is deliberately strict — no spaces, no quotes, no slashes. */
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

/** mailto: is the only unambiguous signal, so it is checked separately. */
const MAILTO = /<a[^>]+href\s*=\s*["']\s*mailto:([^"'?\s>]+)/i;

/**
 * Addresses nobody can be contacted at. Matched against the WHOLE address,
 * lowercased.
 */
const NOT_A_CONTACT = [
  /@(example|test|domain|yourdomain|email|mysite|yoursite)\.(com|net|org)$/,
  /^(you|your|name|email|user|someone|firstname|john\.?doe|jane\.?doe)@/,
  /@(sentry|wixpress|squarespace|godaddy|cloudflare|gstatic|googleapis|w3)\./,
  /@(sentry\.io|localhost)$/,
  /\.(png|jpe?g|gif|svg|webp|css|js)$/,
];

/**
 * Regions of the markup whose contents are not shown to a visitor. Blanked
 * rather than cut, so nothing shifts: this module reports WHERE it looked,
 * and callers slice the original html for context.
 */
const INVISIBLE = [
  /<script\b[\s\S]*?<\/script>/gi,
  /<style\b[\s\S]*?<\/style>/gi,
  /<!--[\s\S]*?-->/g,
];

function visibleOnly(html) {
  let out = String(html || '');
  for (const re of INVISIBLE) {
    out = out.replace(re, block => block.replace(/[^\n]/g, ' '));
  }
  return out;
}

function isContactable(address) {
  const a = address.toLowerCase();

  // "logo@2x.png" survives the regex because 2x.png looks like a domain.
  if (/^[a-z0-9._%+-]+@\d+x\./.test(a)) return false;

  return !NOT_A_CONTACT.some(re => re.test(a));
}

/**
 * @param {string} html  one page's markup
 * @returns {{found: boolean, how: 'mailto'|'text'|null, address: string}}
 *
 * `how` exists so a run can be judged: a list where everything was found as
 * 'text' is a list worth spot-checking by hand.
 *
 * `address` IS THE FIRST CONTACTABLE ONE, NOT ALL OF THEM. A practice page
 * commonly carries a careers address and a privacy address beside the one
 * that reaches a human, and the first that survives isContactable() is the
 * one printed nearest the top — which is the one a visitor would use.
 * Collecting every address on the page would be a different job and a
 * worse list.
 *
 * LOWERCASED, because the same mailbox appears as Info@ and info@ on two
 * pages of one site and a de-duplicated list should hold it once.
 */
/* ⚠ ENTITIES ARE DECODED BEFORE ANYTHING IS MATCHED — 6 December.
 *
 * A Dallas run returned `info@pauljohnsonattorney&#46;com` as a lead's
 * address. It is in the CSV, it is in the mailto: link on the results
 * screen, and it bounces.
 *
 * The site had written the dot as `&#46;`, which is the oldest email
 * obfuscation there is: a browser shows `info@pauljohnsonattorney.com`
 * and a regex over the raw markup sees something else. Several of these
 * sites do it — `&#64;` for the @ is the other common one — and the
 * address is always valid, always displayed correctly, and always wrong
 * by the time it reaches a mail merge.
 *
 *     THE MARKUP IS NOT WHAT THE PAGE SAYS. A reader sees the decoded
 *     text; only the scraper sees the source.
 *
 * NUMERIC ENTITIES AND THE FIVE NAMED ONES, not a full HTML entity table.
 * The named entities that matter inside an address are &amp; and the
 * handful a page might escape by accident; &nbsp; is deliberately NOT
 * turned into a space — a run of them inside an address is obfuscation
 * too, and a space would split the match rather than repair it.
 *
 * AFTER visibleOnly(), NOT BEFORE. Decoding first would turn an escaped
 * `&lt;script&gt;` in the page's own text into a tag that the stripper
 * then removes, taking real content with it. */
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" };

function decodeEntities(text) {
  return String(text || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => safeChar(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => safeChar(parseInt(dec, 10)))
    .replace(/&([a-z]+);/gi, (whole, name) => {
      const hit = NAMED[name.toLowerCase()];
      return undefined === hit ? whole : hit;
    });
}

/* A code point that is not a character an address can hold is left as it
 * was. Decoding `&#0;` into a NUL, or a surrogate half into a replacement
 * character, would turn a page that merely looks odd into one that
 * produces an address nothing can refuse. */
function safeChar(code) {
  if (!Number.isFinite(code) || code < 32 || code > 0x10ffff) return '';
  if (code >= 0xd800 && code <= 0xdfff) return '';

  try { return String.fromCodePoint(code); } catch { return ''; }
}

function hasEmail(html) {
  const source = String(html || '');

  // mailto: first. It survives inside a <script> only in templating junk, so
  // it is checked against the visible markup like everything else.
  const visible = decodeEntities(visibleOnly(source));

  const link = visible.match(MAILTO);
  if (link) {
    const address = decodeURIComponent(link[1]);

    if (isContactable(address)) {
      return { found: true, how: 'mailto', address: address.trim().toLowerCase() };
    }
  }

  EMAIL.lastIndex = 0;
  let m;
  while ((m = EMAIL.exec(visible))) {
    if (isContactable(m[0])) {
      return { found: true, how: 'text', address: m[0].trim().toLowerCase() };
    }
  }

  return { found: false, how: null, address: '' };
}

module.exports = { hasEmail, isContactable, visibleOnly, decodeEntities };
