// utils/dnsLabel.js
//
// The one word a customer types in front of a pool domain — or the mark
// that says there is no word and the site sits on the domain itself.
//
//   normalisePrefix(' HVAC ')   -> 'hvac'
//   normalisePrefix('my.site')  -> ''      (a dot is not a label)
//   normalisePrefix('www')      -> ''
//   normalisePrefix('@')        -> '@'     (the apex)
//
//   hostFor('hvac', 'acme.com') -> 'hvac.acme.com'
//   hostFor('@',    'acme.com') -> 'acme.com'
//
//   wantsApex('1')              -> true    (what a ticked checkbox posts)
//   wantsApex('0')              -> false
//
// LIFTED OUT OF staticBlogsRoute.js ON 7 NOVEMBER, when Cloudflare Websites
// needed the identical rule. The alternative was a second copy, and a second
// copy of a validator is the kind of duplicate that does not announce itself
// when it drifts: one of the two screens quietly starts accepting a prefix
// the other refuses, and the symptom turns up as a wrangler error at deploy
// time on one page and not the other.
//
// RETURNS '' FOR "NO", NOT false. The callers all do `if (!prefix)` and then
// build the hostname, so a falsy value that is still a string cannot become
// the text "false" in a hostname if somebody forgets the check. There is no
// error message here on purpose: the two screens word the refusal
// differently because they are refusing it to different people.
//
//
// THE APEX — 3 December
//
// Four pool domains were serving a REGISTRAR PARKING PAGE on the apex while
// their subdomains served real sites. Edwin found it by reading the
// robots.txt of one:
//
//     Disallow: /__media__/js/templates.js
//     Disallow: /fcmedianet.js
//     Disallow: /mediamainlog.php
//
// — an advertising template, not anything in this repo, and on one of them
// Googlebot was explicitly allowed while everything else was blocked. So
// the front door of each domain, as Google saw it, was an ad page, with a
// plumber and a lemon-law firm on subdomains beneath it.
//
// He asked for the obvious thing: put a real site on the apex and keep
// generating subdomains under it. The app could not, because there was no
// way to SAY "apex" — an empty prefix and a rejected prefix were the same
// empty string.
//
//     "@" RATHER THAN "". An empty string already means "no, that prefix
//     is not usable", and a form that failed to post its field would then
//     publish to the apex by accident. "@" cannot arrive by accident: the
//     batch derives prefixes from business names and strips every
//     character that is not a letter or a digit, so it can never produce
//     one. It is also what Cloudflare's own DNS form calls the apex, which
//     is the spelling Edwin has in front of him.
//
// hostFor() EXISTS BECAUSE THREE PLACES BUILT THE HOSTNAME THEMSELVES.
// cloudflareSitesRoute, csvBatch and staticBlogsRoute each had their own
// `${prefix}.${domain}`. Teaching one of them about the apex and not the
// others is how two screens end up disagreeing about what an address is —
// the exact fault the note above describes, one layer up. There is one
// composer now and the apex rule lives in it.

'use strict';

/** The prefix that means "no prefix": the site is the domain. */
const APEX = '@';

/**
 * @param {*} raw  whatever the form posted
 * @returns {string} the normalised label, APEX, or '' if it is not usable
 */
function normalisePrefix(raw) {
  const text = String(raw == null ? '' : raw).trim().toLowerCase();

  /* THE APEX IS CHECKED FIRST, before the length and pattern rules that
   * would reject it — "@" is not a DNS label and is never meant to be. */
  if (APEX === text) return APEX;

  /* 63 IS THE DNS LIMIT FOR ONE LABEL, and it is checked before the pattern
   * so a 300-character paste is refused by length rather than by a regex
   * walking all of it. */
  if (!text || text.length > 63) return '';

  /* `www` IS REFUSED, AND IT IS THE ONLY RESERVED WORD HERE.
   *
   * It is the one prefix a customer reaches for by habit, and on a pool
   * domain it is the one that cannot be had: the apex site, when there is
   * one, is served from it. Taking it would hand one customer the address
   * everybody else's clients type by accident. */
  if ('www' === text) return '';

  /* A DNS LABEL: letters, digits and inner hyphens. No dots, no leading or
   * trailing hyphen — the last of which Cloudflare ACCEPTS in a project
   * name and REFUSES in a hostname, so it would fail halfway through
   * creating the thing rather than before it started. */
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(text)) return '';

  return text;
}

/** @returns {boolean} whether this normalised prefix means the apex */
function isApex(prefix) {
  return APEX === prefix;
}

/**
 * Whether a POSTED FIELD asks for the apex.
 *
 * AN ALLOW-LIST, AND THE TEST THAT FOUND OUT WHY. The first version of the
 * route read the checkbox as `want.apex ? APEX : normalisePrefix(...)`, and
 * `"0"` is a non-empty string, so a body carrying `apex=0` published to the
 * domain's front door. That is not a hypothetical shape: a hidden input of
 * value "0" sitting in front of a checkbox, so that an unticked box posts
 * SOMETHING, is one of the oldest patterns in HTML forms.
 *
 *     THE TWO WAYS TO BE WRONG ARE NOT THE SAME SIZE.
 *
 * A deny-list that misses a spelling publishes somebody's plumbing site over
 * the front door of a domain with six other customers underneath it, and
 * nobody finds out until Google does. An allow-list that misses one refuses
 * the form with "give the website a name and a subdomain", which the person
 * is looking straight at. So only these values mean yes.
 *
 * `true` AND `1` UNQUOTED, for a JSON client; the strings for a form post.
 * A repeated field arrives as an array and `String(['1','1'])` is '1,1',
 * which is not in the set — a duplicated checkbox is refused rather than
 * honoured, which is the right end of this to fail at.
 */
const APEX_YES = new Set(['1', 'true', 'on', 'yes', APEX]);

function wantsApex(raw) {
  if (true === raw || 1 === raw) return true;

  return APEX_YES.has(String(raw == null ? '' : raw).trim().toLowerCase());
}

/**
 * The hostname a site will actually be served at.
 *
 * THE ONE PLACE THIS IS DECIDED. Returns '' when either half is missing,
 * so a caller that forgets to check gets an empty string rather than
 * "undefined.acme.com" or ".acme.com" — both of which are things that
 * reach Cloudflare and fail there instead of here.
 *
 * @param {string} prefix  a normalised prefix, or APEX
 * @param {string} domain  the pool domain
 */
function hostFor(prefix, domain) {
  const base = String(domain == null ? '' : domain).trim().toLowerCase();

  if (!base) return '';
  if (isApex(prefix)) return base;

  const label = String(prefix == null ? '' : prefix).trim().toLowerCase();

  if (!label) return '';

  return `${label}.${base}`;
}

module.exports = { normalisePrefix, hostFor, isApex, wantsApex, APEX };
