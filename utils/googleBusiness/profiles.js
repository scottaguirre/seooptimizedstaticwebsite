// utils/googleBusiness/profiles.js
//
// Read-only. Which Google Business Profiles can this account reach?
//
// This is the first thing to run against the API, and deliberately the least
// it can do: list accounts, list the locations under them, report. Nothing
// here writes, replies, posts or changes a profile — so it can be run as
// often as you like while the credentials are being sorted out.
//
//
// THE TWO APIS, AND WHY THERE ARE TWO
//
// Google split what used to be one API. Listing a profile now takes both:
//
//   accounts   →  mybusinessaccountmanagement.googleapis.com/v1/accounts
//   locations  →  mybusinessbusinessinformation.googleapis.com/v1/{account}/locations
//
// An ACCOUNT is the container (your own, an organization, a location group).
// A LOCATION is the actual business profile — the thing with reviews, the
// thing that appears on Maps. Reviews and posts are addressed per location.
//
//
// ⚠ readMask IS REQUIRED, AND AN UNKNOWN FIELD IN IT IS A 400
//
// locations.list refuses to run without `readMask`. There is no default and
// no "everything" value. Worse, a field name that does not exist on Location
// fails the whole request rather than being ignored, so the mask is kept
// small and deliberate below. If Google ever rejects one, drop it from
// LOCATION_FIELDS rather than guessing at a replacement.
//
//
// ⚠ THE REVIEWS API USES A DIFFERENT NAME FOR THE SAME LOCATION
//
// Business Information returns `locations/12345678901234567890`, and the v4
// posts API wants `accounts/{a}/locations/{l}`, and the Reviews API wants the
// short `locations/{l}` form. One location, three spellings. `locationId()`
// and `postsPath()` below exist so that nothing downstream has to remember
// which is which — getting it wrong is a 404 that looks like a permissions
// problem.

'use strict';

const { accessToken, resetToken } = require('./auth');

const ACCOUNTS_API = 'https://mybusinessaccountmanagement.googleapis.com/v1';
const INFO_API = 'https://mybusinessbusinessinformation.googleapis.com/v1';

/* Google's own ceilings. Asking for more is an error, not a silent clamp. */
const ACCOUNTS_PAGE_SIZE = 20;
const LOCATIONS_PAGE_SIZE = 100;

/* A runaway guard. If Google ever returned the same nextPageToken twice we
 * would loop for ever, burning quota in a tight circle. Twenty pages of
 * locations is two thousand profiles — far past anything realistic here. */
const MAX_PAGES = 20;

/** Kept short on purpose — see the readMask warning above. */
const LOCATION_FIELDS = ['name', 'title', 'storeCode', 'storefrontAddress', 'metadata'];

/**
 * Make a Google API request with the bearer token attached.
 *
 * `googleGet` below is the read-only wrapper, and is what reviews.js and the
 * check scripts use. The method argument exists so that the ONE file which
 * writes to a live profile (postReply.js) does not have to reimplement the
 * token handling and the 401 retry.
 *
 * ⚠ RETRIES ONCE ON 401, BUT ONLY ONCE.
 *
 * A 401 mid-run usually means the cached access token expired earlier than we
 * expected (clock drift, or Google expiring it early). Dropping the cache and
 * trying again fixes that. It does NOT fix a dead refresh token, so the retry
 * must not loop — a second 401 is reported, not retried, or a revoked token
 * would spin for ever against the token endpoint.
 */
async function googleRequest(url, { method = 'GET', body = null, retrying = false } = {}) {
  const token = await accessToken();

  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
  };

  if (null !== body) headers['Content-Type'] = 'application/json';

  const res = await fetch(url, {
    method,
    headers,
    ...(null === body ? {} : { body: JSON.stringify(body) }),
  });

  if (401 === res.status && !retrying) {
    resetToken();
    return googleRequest(url, { method, body, retrying: true });
  }

  let json = null;

  try {
    json = await res.json();
  } catch (err) {
    json = null;
  }

  if (!res.ok) {
    const message = json?.error?.message || `HTTP ${res.status}`;
    const status = json?.error?.status || '';

    /* 403 here is nearly always one of two things, and they need different
     * fixes, so say both rather than echoing Google's generic sentence. */
    const hint = 403 === res.status
      ? ' (either the API is not enabled on the project, or this Google ' +
        'account is not a manager/owner of the profile)'
      : '';

    const err = new Error(`${message}${status ? ` [${status}]` : ''}${hint}`);
    err.status = res.status;
    err.googleStatus = status;
    throw err;
  }

  return json || {};
}

/** Read-only wrapper. What everything except postReply.js uses. */
function googleGet(url) {
  return googleRequest(url, { method: 'GET' });
}

/**
 * Walk a paginated Google list endpoint.
 *
 * @param {string} url       without a pageToken
 * @param {string} key       the array property in the reply, e.g. 'accounts'
 * @returns {Promise<Array>}
 */
async function pageThrough(url, key) {
  const out = [];
  const seen = new Set();

  let token = '';

  for (let page = 0; page < MAX_PAGES; page++) {
    const sep = url.includes('?') ? '&' : '?';
    const json = await googleGet(token ? `${url}${sep}pageToken=${encodeURIComponent(token)}` : url);

    const batch = Array.isArray(json[key]) ? json[key] : [];
    out.push(...batch);

    const next = json.nextPageToken;

    /* No token, or a token we have already followed — stop. The `seen` check
     * is the actual protection; MAX_PAGES is the backstop. */
    if (!next || seen.has(next)) break;

    seen.add(next);
    token = next;
  }

  return out;
}

/**
 * Every account this Google user can reach.
 *
 * Includes the personal account, any organization, and any location group
 * they have been added to. Account `type` is one of PERSONAL,
 * LOCATION_GROUP, USER_GROUP, ORGANIZATION.
 */
async function listAccounts() {
  return pageThrough(`${ACCOUNTS_API}/accounts?pageSize=${ACCOUNTS_PAGE_SIZE}`, 'accounts');
}

/**
 * The locations (profiles) under one account.
 *
 * @param {string} accountName  'accounts/123456789'
 * @param {object} [opts]
 * @param {string[]} [opts.fields]  override LOCATION_FIELDS
 */
async function listLocations(accountName, { fields = LOCATION_FIELDS } = {}) {
  const name = String(accountName || '').trim();

  if (!name.startsWith('accounts/')) {
    throw new Error(`listLocations needs an 'accounts/...' name, got '${name}'`);
  }

  const readMask = encodeURIComponent(fields.join(','));
  const url = `${INFO_API}/${name}/locations?readMask=${readMask}&pageSize=${LOCATIONS_PAGE_SIZE}`;

  return pageThrough(url, 'locations');
}

/**
 * Accounts, each with its locations.
 *
 * ⚠ ONE BAD ACCOUNT MUST NOT LOSE THE REST.
 *
 * Some accounts in the list will refuse locations.list — an organization node
 * that holds no locations itself, or a group this user can see but not read.
 * If that threw, a single awkward account would hide every profile behind it.
 * So the failure is recorded against that account and the walk continues.
 *
 * @returns {Promise<Array<{account: object, locations: Array, error: string|null}>>}
 */
async function allProfiles() {
  const accounts = await listAccounts();
  const out = [];

  for (const account of accounts) {
    try {
      const locations = await listLocations(account.name);
      out.push({ account, locations, error: null });
    } catch (err) {
      out.push({ account, locations: [], error: err.message });
    }
  }

  return out;
}

/**
 * The short form the Reviews API wants: 'locations/123...'.
 *
 * Accepts either spelling, so callers can pass whatever they happen to hold.
 */
function locationId(name) {
  const text = String(name || '').trim();
  const match = text.match(/locations\/([^/]+)/);

  return match ? `locations/${match[1]}` : '';
}

/**
 * The long form the v4 posts API wants: 'accounts/{a}/locations/{l}'.
 *
 * @param {string} accountName   'accounts/123'
 * @param {string} locationName  either spelling
 */
function postsPath(accountName, locationName) {
  const account = String(accountName || '').trim().replace(/\/+$/, '');
  const short = locationId(locationName);

  if (!account.startsWith('accounts/') || !short) return '';

  return `${account}/${short}`;
}

module.exports = {
  listAccounts,
  listLocations,
  allProfiles,
  locationId,
  postsPath,
  googleGet,
  googleRequest,
  LOCATION_FIELDS,
  MAX_PAGES,
};
