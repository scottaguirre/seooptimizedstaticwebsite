// utils/googleBusiness/auth.js
//
// One access token for the Google Business Profile APIs, refreshed when it
// goes stale.
//
// Google gives you two different things and the names invite confusion:
//
//   refresh token   long-lived, stored in .env, never expires on its own.
//                   It is the credential. It is also the SECRET — treat it
//                   exactly like a password.
//   access token    lives about an hour, obtained by spending the refresh
//                   token, and is what actually goes on a request.
//
// So every call needs an access token, and asking Google for a new one on
// every call would be both slow and a good way to find the rate limit. This
// module keeps one in memory and hands out the same one until it is nearly
// expired.
//
//
// ⚠ IN TESTING MODE THE REFRESH TOKEN DIES AFTER SEVEN DAYS
//
// The OAuth app is in Testing (External + test users), and Google says:
// "Authorizations by a test user will expire seven days from the time of
// consent" — the refresh token included, not just the access token.
//
// So this WILL stop working about a week after each authorization, and the
// error Google returns is `invalid_grant`, which is also what it returns for
// a revoked token and for a clock that is badly wrong. `explain()` below
// turns that into a sentence that says what to do, because `invalid_grant`
// on its own has sent many people hunting for a bug that is not there.
//
// The permanent fixes are Google Workspace on the domain (the app can then
// be Internal, and Internal consent does not expire) or submitting the app
// for verification. Until one of those happens, re-run get-refresh-token.js
// weekly.

'use strict';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';

/* Ask for a new token this many ms before the old one actually expires.
 * Without a margin a token that is valid when we check can be expired by the
 * time the request reaches Google, which produces an intermittent 401 that is
 * miserable to reproduce. */
const EARLY_MS = 60 * 1000;

/* Module-level cache. Deliberately not exported — `resetToken()` is the only
 * supported way to clear it, so a test cannot leave a stale token behind for
 * the next test to pick up. */
let cached = null;      // { token, expiresAt }
let inFlight = null;    // a Promise, while a refresh is happening

/**
 * The three values that must be in .env.
 *
 * Checked together and named individually, because "Google auth failed" when
 * the real problem is one missing line in .env wastes an afternoon.
 */
function credentials() {
  const creds = {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
  };

  const missing = [];
  if (!creds.clientId) missing.push('GOOGLE_CLIENT_ID');
  if (!creds.clientSecret) missing.push('GOOGLE_CLIENT_SECRET');
  if (!creds.refreshToken) missing.push('GOOGLE_REFRESH_TOKEN');

  if (missing.length) {
    throw new Error(
      `Google Business Profile is not configured — ${missing.join(', ')} ` +
      `${1 === missing.length ? 'is' : 'are'} missing from .env`
    );
  }

  return creds;
}

/**
 * Turn Google's terse OAuth error into something actionable.
 *
 * @param {object} body  the parsed JSON error from the token endpoint
 * @returns {string}
 */
function explain(body) {
  const code = String(body?.error || 'unknown_error');
  const detail = String(body?.error_description || '').trim();

  if ('invalid_grant' === code) {
    return (
      'invalid_grant — the refresh token is no longer accepted. In Testing ' +
      'mode this happens 7 days after you authorized, which is the most ' +
      'likely cause. Re-run get-refresh-token.js and replace ' +
      'GOOGLE_REFRESH_TOKEN in .env. (It can also mean the token was revoked, ' +
      'or that the server clock is wrong.)'
    );
  }

  if ('invalid_client' === code) {
    return (
      'invalid_client — GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET is wrong. ' +
      'Check for a stale secret in .env if you rotated it recently.'
    );
  }

  if ('unauthorized_client' === code) {
    return (
      'unauthorized_client — this OAuth client is not allowed to use this ' +
      'grant. Check the client is a Web application and that the refresh ' +
      'token came from THIS client, not an older one.'
    );
  }

  return detail ? `${code} — ${detail}` : code;
}

/**
 * Spend the refresh token on a fresh access token.
 *
 * @returns {Promise<{token: string, expiresAt: number}>}
 */
async function fetchToken() {
  const { clientId, clientSecret, refreshToken } = credentials();

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: 'refresh_token',
  });

  let res;

  try {
    res = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });
  } catch (err) {
    /* Network, DNS, TLS. Distinct from Google refusing us, and worth saying
     * so — the fix is completely different. */
    throw new Error(`Could not reach Google to refresh the token: ${err.message}`);
  }

  let json;

  try {
    json = await res.json();
  } catch (err) {
    throw new Error(`Google's token endpoint returned HTTP ${res.status} and no JSON`);
  }

  if (!res.ok) {
    throw new Error(`Google refused the refresh token: ${explain(json)}`);
  }

  if (!json.access_token) {
    throw new Error("Google's reply had no access_token");
  }

  /* expires_in is seconds. Default to an hour if Google omits it, which it
   * should not, but a missing field should not become NaN and a token that
   * is treated as already expired on every single call. */
  const lifetimeMs = (Number(json.expires_in) || 3600) * 1000;

  return {
    token: json.access_token,
    expiresAt: Date.now() + lifetimeMs,
  };
}

/**
 * A usable access token. Cached.
 *
 * ⚠ CONCURRENT CALLERS SHARE ONE REFRESH.
 *
 * Listing locations for twenty profiles fires twenty calls at once. Without
 * the `inFlight` promise below, all twenty would find the cache empty and all
 * twenty would hit the token endpoint — twenty refreshes for one token, and
 * a fast route to a quota complaint. They now all await the same request.
 *
 * @returns {Promise<string>}
 */
async function accessToken() {
  if (cached && Date.now() < cached.expiresAt - EARLY_MS) {
    return cached.token;
  }

  if (inFlight) {
    return inFlight;
  }

  inFlight = (async () => {
    try {
      cached = await fetchToken();
      return cached.token;
    } finally {
      /* Cleared in `finally`, not after the assignment: if the refresh throws,
       * a leftover rejected promise here would make every later call fail with
       * the same stale error for ever. */
      inFlight = null;
    }
  })();

  return inFlight;
}

/** Drop the cached token. For tests, and for forcing a refresh after a 401. */
function resetToken() {
  cached = null;
  inFlight = null;
}

module.exports = { accessToken, resetToken, explain, credentials };
