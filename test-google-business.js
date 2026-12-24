// test-google-business.js
//
// The Google Business Profile client, with Google stubbed out.
//
//   node test-google-business.js
//
//
// WHY EVERY TEST HERE REPLACES global.fetch
//
// Nothing in this suite talks to Google. It cannot: a real call needs a live
// refresh token, and a test that needs a credential is a test that stops
// running the week the credential expires — which, in Testing mode, is every
// week. It would also spend quota, and it could not simulate the failures
// that actually matter (a revoked token, a 401 mid-run, a page token that
// repeats) without deliberately breaking the real account.
//
// So `fetch` is replaced per test and restored afterwards. What is checked is
// the thing that can be got wrong in code: which URL is built, what happens
// to the reply, and what happens when the reply is a refusal.
//
//
// ⚠ resetToken() BEFORE EVERY TEST THAT TOUCHES AUTH.
//
// The access token is cached at module level — deliberately, it is the whole
// point of auth.js. That cache outlives a test. Without the reset, test two
// quietly reuses test one's token, never calls the stub, and passes while
// asserting nothing.

'use strict';

const assert = require('assert');
const path = require('path');

const auth = require('./utils/googleBusiness/auth');
const profiles = require('./utils/googleBusiness/profiles');

let passed = 0, failed = 0;
const queue = [];

function test(name, fn) {
  queue.push({ name, fn });
}

/* ⚠ HEADINGS ARE QUEUED, NOT PRINTED WHERE THEY ARE WRITTEN.
 * The tests run after the whole file has been read, so a bare console.log
 * between them would print every heading first and every result afterwards —
 * a report where no result sits under its own heading. */
function section(name) {
  queue.push({ section: name });
}

/** A fetch stub that records the urls it was given. */
function stubFetch(handler) {
  const calls = [];

  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return handler(String(url), options, calls.length);
  };

  return calls;
}

/** The shape fetch returns: enough of a Response for this code. */
function reply(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

/** A reply whose body is not JSON at all. */
function garbage(status) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => { throw new SyntaxError('Unexpected token <'); },
  };
}

/**
 * ⚠ THIS MUST BE async AND MUST await fn().
 *
 * The first version was synchronous with a `finally`, which restored the
 * environment the moment the callback RETURNED ITS PROMISE — before any of
 * its awaits had run. Everything up to the first await saw the test
 * credentials and everything after it saw the real environment, so four
 * tests failed with "GOOGLE_CLIENT_ID is missing" while plainly setting it.
 * A finally block around an un-awaited promise is not a finally block around
 * the work.
 */
async function withEnv(values, fn) {
  const saved = {};
  const keys = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN'];

  for (const key of keys) {
    saved[key] = process.env[key];
    if (undefined === values[key]) delete process.env[key];
    else process.env[key] = values[key];
  }

  try {
    return await fn();
  } finally {
    for (const key of keys) {
      if (undefined === saved[key]) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
}

const GOOD_ENV = {
  GOOGLE_CLIENT_ID: 'test-id.apps.googleusercontent.com',
  GOOGLE_CLIENT_SECRET: 'GOCSPX-not-a-real-secret',
  GOOGLE_REFRESH_TOKEN: '1//not-a-real-token',
};

/* ===================================================================== */
section('CREDENTIALS');

test('every missing variable is named, not just the first', async () => {
  await withEnv({}, () => {
    assert.throws(() => auth.credentials(), (err) => {
      assert.match(err.message, /GOOGLE_CLIENT_ID/);
      assert.match(err.message, /GOOGLE_CLIENT_SECRET/);
      assert.match(err.message, /GOOGLE_REFRESH_TOKEN/);
      return true;
    });
  });
});

test('one missing variable reads as singular', async () => {
  await withEnv({ ...GOOD_ENV, GOOGLE_REFRESH_TOKEN: undefined }, () => {
    assert.throws(() => auth.credentials(), /GOOGLE_REFRESH_TOKEN is missing/);
  });
});

test('all three present is not an error', async () => {
  await withEnv(GOOD_ENV, () => {
    const creds = auth.credentials();
    assert.strictEqual(creds.clientId, GOOD_ENV.GOOGLE_CLIENT_ID);
  });
});

/* ===================================================================== */
section('ERROR MESSAGES');

test('invalid_grant says the seven-day expiry out loud', () => {
  const message = auth.explain({ error: 'invalid_grant' });

  /* The single most likely failure this app will have, and `invalid_grant`
   * on its own tells you nothing. If this assertion ever has to be deleted,
   * whoever deletes it should put the seven days somewhere else first. */
  assert.match(message, /7 days|seven days/i);
  assert.match(message, /get-refresh-token/);
});

test('invalid_client points at the client id and secret', () => {
  const message = auth.explain({ error: 'invalid_client' });
  assert.match(message, /GOOGLE_CLIENT_ID/);
  assert.match(message, /GOOGLE_CLIENT_SECRET/);
});

test('unauthorized_client is distinguished from invalid_client', () => {
  const one = auth.explain({ error: 'unauthorized_client' });
  const two = auth.explain({ error: 'invalid_client' });
  assert.notStrictEqual(one, two);
});

test('an unknown error keeps Google description', () => {
  const message = auth.explain({ error: 'weird_thing', error_description: 'the sky fell' });
  assert.match(message, /weird_thing/);
  assert.match(message, /the sky fell/);
});

/* ===================================================================== */
section('ACCESS TOKEN');

test('the refresh token is spent for an access token', async () => {
  auth.resetToken();

  const calls = stubFetch(() => reply(200, { access_token: 'abc123', expires_in: 3600 }));

  await withEnv(GOOD_ENV, async () => {
    const token = await auth.accessToken();
    assert.strictEqual(token, 'abc123');
  });

  assert.strictEqual(calls.length, 1);
  assert.match(calls[0].url, /oauth2\.googleapis\.com\/token/);
  assert.match(calls[0].options.body, /grant_type=refresh_token/);
});

test('a second call reuses the cached token', async () => {
  auth.resetToken();

  const calls = stubFetch(() => reply(200, { access_token: 'abc123', expires_in: 3600 }));

  await withEnv(GOOD_ENV, async () => {
    await auth.accessToken();
    await auth.accessToken();
    await auth.accessToken();
  });

  assert.strictEqual(calls.length, 1, 'the token was fetched more than once');
});

test('an expired token is refreshed', async () => {
  auth.resetToken();

  /* expires_in of 1 second is inside the 60s early margin, so the very next
   * call must consider it stale. */
  const calls = stubFetch((url, options, n) =>
    reply(200, { access_token: `token-${n}`, expires_in: 1 }));

  await withEnv(GOOD_ENV, async () => {
    const first = await auth.accessToken();
    const second = await auth.accessToken();

    assert.strictEqual(first, 'token-1');
    assert.strictEqual(second, 'token-2', 'a stale token was handed out again');
  });

  assert.strictEqual(calls.length, 2);
});

test('concurrent callers share ONE refresh', async () => {
  auth.resetToken();

  /* ⚠ THE TEST THAT JUSTIFIES THE inFlight PROMISE.
   * Twenty profiles listed in parallel all find an empty cache at the same
   * instant. Without sharing, that is twenty token requests for one token. */
  const calls = stubFetch(async () => {
    await new Promise(r => setTimeout(r, 10));
    return reply(200, { access_token: 'shared', expires_in: 3600 });
  });

  await withEnv(GOOD_ENV, async () => {
    const tokens = await Promise.all([
      auth.accessToken(), auth.accessToken(), auth.accessToken(),
      auth.accessToken(), auth.accessToken(),
    ]);

    assert.ok(tokens.every(t => 'shared' === t));
  });

  assert.strictEqual(calls.length, 1, `${calls.length} refreshes for one token`);
});

test('a failed refresh does not poison every later call', async () => {
  auth.resetToken();

  /* If inFlight were left holding a rejected promise, every subsequent call
   * would reject with the first error for ever — including after the real
   * problem had been fixed. */
  let first = true;

  stubFetch(async () => {
    if (first) { first = false; return reply(400, { error: 'invalid_grant' }); }
    return reply(200, { access_token: 'recovered', expires_in: 3600 });
  });

  await withEnv(GOOD_ENV, async () => {
    await assert.rejects(() => auth.accessToken(), /invalid_grant/);

    const token = await auth.accessToken();
    assert.strictEqual(token, 'recovered', 'the client never recovered from one bad refresh');
  });
});

test('a refusal is reported with the explanation, not the raw code', async () => {
  auth.resetToken();
  stubFetch(() => reply(400, { error: 'invalid_grant' }));

  await withEnv(GOOD_ENV, async () => {
    await assert.rejects(() => auth.accessToken(), /7 days|seven days/i);
  });
});

test('a reply with no access_token is an error, not undefined', async () => {
  auth.resetToken();
  stubFetch(() => reply(200, { expires_in: 3600 }));

  await withEnv(GOOD_ENV, async () => {
    await assert.rejects(() => auth.accessToken(), /no access_token/);
  });
});

test('a missing expires_in does not become NaN', async () => {
  auth.resetToken();

  const calls = stubFetch(() => reply(200, { access_token: 'no-expiry' }));

  await withEnv(GOOD_ENV, async () => {
    await auth.accessToken();
    await auth.accessToken();
  });

  /* NaN would make `Date.now() < expiresAt - EARLY_MS` false every time, so
   * the token would be refetched on every single call — a quietly expensive
   * bug that nothing else would reveal. */
  assert.strictEqual(calls.length, 1, 'a missing expires_in made the token refresh every call');
});

test('a network failure reads differently from a refusal', async () => {
  auth.resetToken();

  global.fetch = async () => { throw new Error('getaddrinfo ENOTFOUND'); };

  await withEnv(GOOD_ENV, async () => {
    await assert.rejects(() => auth.accessToken(), /Could not reach Google/);
  });
});

test('a non-JSON reply from the token endpoint is reported', async () => {
  auth.resetToken();
  stubFetch(() => garbage(502));

  await withEnv(GOOD_ENV, async () => {
    await assert.rejects(() => auth.accessToken(), /HTTP 502/);
  });
});

/* ===================================================================== */
section('LISTING');

/** Sets up a working token plus a handler for everything else. */
function stubApi(handler) {
  auth.resetToken();

  return stubFetch((url, options, n) => {
    if (url.includes('oauth2.googleapis.com')) {
      return reply(200, { access_token: 'test-token', expires_in: 3600 });
    }
    return handler(url, options, n);
  });
}

test('listLocations refuses a name that is not an account', async () => {
  await withEnv(GOOD_ENV, async () => {
    await assert.rejects(() => profiles.listLocations('locations/123'), /accounts\//);
    await assert.rejects(() => profiles.listLocations(''), /accounts\//);
  });
});

test('readMask is always sent — without it Google returns 400', async () => {
  const calls = stubApi(() => reply(200, { locations: [] }));

  await withEnv(GOOD_ENV, async () => {
    await profiles.listLocations('accounts/123');
  });

  const listCall = calls.find(c => c.url.includes('/locations'));
  assert.ok(listCall, 'no locations request was made');
  assert.match(listCall.url, /readMask=/, 'readMask was not in the url');
  assert.match(decodeURIComponent(listCall.url), /readMask=[^&]*name/);
});

test('the page sizes are the ones Google allows', async () => {
  const calls = stubApi((url) =>
    url.includes('/locations') ? reply(200, { locations: [] }) : reply(200, { accounts: [] }));

  await withEnv(GOOD_ENV, async () => {
    await profiles.listAccounts();
    await profiles.listLocations('accounts/123');
  });

  /* 20 and 100 are Google's ceilings. Asking for more is a 400, not a clamp. */
  assert.match(calls.find(c => c.url.includes('/accounts?')).url, /pageSize=20/);
  assert.match(calls.find(c => c.url.includes('/locations')).url, /pageSize=100/);
});

test('the bearer token is attached', async () => {
  const calls = stubApi(() => reply(200, { accounts: [] }));

  await withEnv(GOOD_ENV, async () => {
    await profiles.listAccounts();
  });

  const listCall = calls.find(c => c.url.includes('/accounts?'));
  assert.strictEqual(listCall.options.headers.Authorization, 'Bearer test-token');
});

test('pagination collects every page', async () => {
  const pages = [
    { accounts: [{ name: 'accounts/1' }], nextPageToken: 'p2' },
    { accounts: [{ name: 'accounts/2' }], nextPageToken: 'p3' },
    { accounts: [{ name: 'accounts/3' }] },
  ];

  let index = 0;
  stubApi(() => reply(200, pages[index++]));

  await withEnv(GOOD_ENV, async () => {
    const accounts = await profiles.listAccounts();
    assert.strictEqual(accounts.length, 3);
    assert.deepStrictEqual(accounts.map(a => a.name), ['accounts/1', 'accounts/2', 'accounts/3']);
  });
});

test('a pageToken that repeats does not loop for ever', async () => {
  /* ⚠ A REAL HAZARD, NOT A HYPOTHETICAL. An endpoint that echoes the same
   * token back would spin this function against Google at full speed until
   * the quota died. The `seen` set stops it on the second sighting. */
  const calls = stubApi(() => reply(200, { accounts: [{ name: 'accounts/1' }], nextPageToken: 'same' }));

  await withEnv(GOOD_ENV, async () => {
    const accounts = await profiles.listAccounts();
    assert.ok(accounts.length <= profiles.MAX_PAGES, 'it kept going');
  });

  const listCalls = calls.filter(c => c.url.includes('/accounts?'));
  assert.ok(listCalls.length <= 3, `${listCalls.length} requests for a repeating token`);
});

test('MAX_PAGES stops a stream of fresh tokens', async () => {
  let n = 0;
  const calls = stubApi(() => reply(200, { accounts: [{ name: `accounts/${n}` }], nextPageToken: `tok-${n++}` }));

  await withEnv(GOOD_ENV, async () => {
    await profiles.listAccounts();
  });

  const listCalls = calls.filter(c => c.url.includes('/accounts?'));
  assert.strictEqual(listCalls.length, profiles.MAX_PAGES);
});

/* ===================================================================== */
section('FAILURES FROM GOOGLE');

test('a 401 is retried once with a fresh token', async () => {
  auth.resetToken();

  let listAttempts = 0;

  const calls = stubFetch((url) => {
    if (url.includes('oauth2.googleapis.com')) {
      return reply(200, { access_token: `tok-${Date.now()}`, expires_in: 3600 });
    }
    listAttempts++;
    return 1 === listAttempts ? reply(401, { error: { message: 'Invalid Credentials' } })
                              : reply(200, { accounts: [{ name: 'accounts/9' }] });
  });

  await withEnv(GOOD_ENV, async () => {
    const accounts = await profiles.listAccounts();
    assert.strictEqual(accounts.length, 1, 'the retry after 401 did not happen');
  });

  /* Two token requests: the first, then the one forced by resetToken(). */
  assert.strictEqual(calls.filter(c => c.url.includes('oauth2')).length, 2);
});

test('a second 401 gives up instead of looping', async () => {
  auth.resetToken();

  /* ⚠ The retry MUST NOT recurse freely. A genuinely revoked token returns
   * 401 for ever, and an unbounded retry would hammer the token endpoint
   * until Google shut the project down. */
  const calls = stubFetch((url) => {
    if (url.includes('oauth2.googleapis.com')) {
      return reply(200, { access_token: 'tok', expires_in: 3600 });
    }
    return reply(401, { error: { message: 'Invalid Credentials' } });
  });

  await withEnv(GOOD_ENV, async () => {
    await assert.rejects(() => profiles.listAccounts(), /Invalid Credentials/);
  });

  assert.strictEqual(calls.filter(c => c.url.includes('/accounts?')).length, 2);
});

test('a 403 explains both of its two causes', async () => {
  stubApi(() => reply(403, { error: { message: 'Request had insufficient authentication scopes.', status: 'PERMISSION_DENIED' } }));

  await withEnv(GOOD_ENV, async () => {
    await assert.rejects(() => profiles.listAccounts(), (err) => {
      assert.match(err.message, /not enabled/);
      assert.match(err.message, /manager|owner/);
      assert.strictEqual(err.status, 403);
      return true;
    });
  });
});

test('Google error message survives into the thrown error', async () => {
  stubApi(() => reply(400, { error: { message: 'readMask is required', status: 'INVALID_ARGUMENT' } }));

  await withEnv(GOOD_ENV, async () => {
    await assert.rejects(() => profiles.listLocations('accounts/1'), /readMask is required/);
  });
});

test('one refusing account does not hide the others', async () => {
  /* ⚠ THE WHOLE REASON allProfiles CATCHES. An organization node that holds
   * no locations itself will refuse — and if that threw, every profile
   * behind it would vanish from the report with no clue why. */
  stubApi((url) => {
    if (url.includes('/accounts?')) {
      return reply(200, { accounts: [{ name: 'accounts/1' }, { name: 'accounts/2' }] });
    }
    if (url.includes('accounts/1/locations')) {
      return reply(403, { error: { message: 'nope' } });
    }
    return reply(200, { locations: [{ name: 'locations/55', title: 'Second Shop' }] });
  });

  await withEnv(GOOD_ENV, async () => {
    const all = await profiles.allProfiles();

    assert.strictEqual(all.length, 2);
    assert.match(all[0].error, /nope/);
    assert.deepStrictEqual(all[0].locations, []);
    assert.strictEqual(all[1].error, null);
    assert.strictEqual(all[1].locations[0].title, 'Second Shop');
  });
});

/* ===================================================================== */
section('NAMES');

test('locationId gives the Reviews API spelling', () => {
  assert.strictEqual(profiles.locationId('locations/123'), 'locations/123');
  assert.strictEqual(profiles.locationId('accounts/9/locations/123'), 'locations/123');
});

test('locationId returns empty for something that is not a location', () => {
  assert.strictEqual(profiles.locationId('accounts/9'), '');
  assert.strictEqual(profiles.locationId(''), '');
  assert.strictEqual(profiles.locationId(null), '');
  assert.strictEqual(profiles.locationId(undefined), '');
});

test('postsPath gives the v4 spelling', () => {
  /* Three spellings for one location is the trap this pair exists to close;
   * the wrong one is a 404 that reads like a permissions problem. */
  assert.strictEqual(profiles.postsPath('accounts/9', 'locations/123'), 'accounts/9/locations/123');
  assert.strictEqual(profiles.postsPath('accounts/9', 'accounts/9/locations/123'), 'accounts/9/locations/123');
  assert.strictEqual(profiles.postsPath('accounts/9/', 'locations/123'), 'accounts/9/locations/123');
});

test('postsPath refuses to build a half-formed path', () => {
  assert.strictEqual(profiles.postsPath('', 'locations/123'), '');
  assert.strictEqual(profiles.postsPath('accounts/9', ''), '');
  assert.strictEqual(profiles.postsPath('9', 'locations/123'), '');
});

/* ===================================================================== */
section('THE CHECK SCRIPT');

test('check-gbp.js never prints a credential', () => {
  const fs = require('fs');
  const src = fs.readFileSync(path.join(__dirname, 'check-gbp.js'), 'utf8');

  /* ⚠ The point of the script is that its output can be pasted into a chat
   * window when something is wrong. A console.log of process.env.GOOGLE_*
   * would make the troubleshooting step itself leak the credential. */
  assert.ok(!/console\.log\([^)]*process\.env\.GOOGLE/.test(src),
    'check-gbp.js logs an environment value');

  assert.ok(!/console\.log\([^)]*(refreshToken|accessToken\(\))/.test(src),
    'check-gbp.js logs a token');
});

test('check-gbp.js is read-only', () => {
  const fs = require('fs');
  const src = fs.readFileSync(path.join(__dirname, 'check-gbp.js'), 'utf8');

  /* It is run to diagnose, often while something is already wrong. It must
   * not be capable of changing a live profile. */
  for (const verb of ['updateReply', 'localPosts', 'PATCH', 'DELETE']) {
    assert.ok(!src.includes(verb), `check-gbp.js mentions ${verb} — it is meant to only read`);
  }
});

/* ===================================================================== */

(async () => {
  const savedFetch = global.fetch;

  for (const item of queue) {
    if (item.section) {
      console.log(`\n${item.section}\n`);
      continue;
    }

    const { name, fn } = item;

    try {
      await fn();
      console.log(`  ok    ${name}`);
      passed++;
    } catch (err) {
      console.log(`  FAIL  ${name}\n        ${err.message}`);
      failed++;
    } finally {
      global.fetch = savedFetch;
      auth.resetToken();
    }
  }

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
})();
