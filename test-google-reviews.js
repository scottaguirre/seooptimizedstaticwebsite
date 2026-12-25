// test-google-reviews.js
//
// Reading reviews, with Google stubbed out.
//
//   node test-google-reviews.js
//
// Companion to test-google-business.js, which covers auth and listing. Same
// approach and the same reason for it: nothing here touches the network, so
// the suite keeps working after the refresh token expires — which, in
// Testing mode, is every seven days.
//
//
// THE THREE THINGS THIS SUITE IS REALLY FOR
//
//   1. The bare location name. Reviews live on a different host from
//      everything else and want 'locations/{id}' with NO account prefix.
//      The long form returns 404, which reads like a permissions problem and
//      sends you to the wrong place entirely.
//
//   2. starRating. v1alpha types it as an integer; v4 returned FIVE/FOUR/
//      THREE. Alpha surfaces change. If this ever comes back as a string and
//      stars() does not cope, every rating silently becomes NaN and the
//      averages quietly turn to nonsense rather than failing.
//
//   3. Zero reviews. An unverified location returns an empty list with
//      totalSize 0 — a success, not an error. Treating that as "no reviews"
//      would report a verification problem as good news.

'use strict';

const assert = require('assert');
const path = require('path');
const fs = require('fs');

const auth = require('./utils/googleBusiness/auth');
const reviews = require('./utils/googleBusiness/reviews');

let passed = 0, failed = 0;
const queue = [];

function test(name, fn) { queue.push({ name, fn }); }
function section(name) { queue.push({ section: name }); }

function reply(status, body) {
  return { ok: status >= 200 && status < 300, status, json: async () => body };
}

function stubFetch(handler) {
  const calls = [];

  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });

    if (String(url).includes('oauth2.googleapis.com')) {
      return reply(200, { access_token: 'test-token', expires_in: 3600 });
    }

    return handler(String(url), options, calls.length);
  };

  return calls;
}

async function withEnv(fn) {
  const keys = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN'];
  const saved = {};

  for (const key of keys) { saved[key] = process.env[key]; process.env[key] = 'test-value'; }

  try {
    return await fn();
  } finally {
    for (const key of keys) {
      if (undefined === saved[key]) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
}

/** The url the stub was asked for, ignoring the token exchange. */
function apiUrls(calls) {
  return calls.filter(c => !c.url.includes('oauth2.googleapis.com')).map(c => c.url);
}

/* ===================================================================== */
section('STAR RATINGS');

test('an integer rating is used as-is', () => {
  assert.strictEqual(reviews.stars({ starRating: 5 }), 5);
  assert.strictEqual(reviews.stars({ starRating: 1 }), 1);
});

test('the v4 word ratings still work', () => {
  /* ⚠ v1alpha documents an integer. v4 returned these strings, and v1alpha
   * is alpha. Supporting both costs one lookup table and removes a whole
   * class of silent breakage if the surface shifts. */
  assert.strictEqual(reviews.stars({ starRating: 'FIVE' }), 5);
  assert.strictEqual(reviews.stars({ starRating: 'FOUR' }), 4);
  assert.strictEqual(reviews.stars({ starRating: 'THREE' }), 3);
  assert.strictEqual(reviews.stars({ starRating: 'TWO' }), 2);
  assert.strictEqual(reviews.stars({ starRating: 'ONE' }), 1);
});

test('a numeric string works', () => {
  assert.strictEqual(reviews.stars({ starRating: '4' }), 4);
});

test('a missing or nonsense rating is 0, never NaN', () => {
  /* NaN would propagate into every average and comparison without ever
   * throwing — the worst way for this to go wrong. */
  for (const bad of [undefined, null, '', 'banana', NaN, {}, 'STAR_RATING_UNSPECIFIED']) {
    const got = reviews.stars({ starRating: bad });
    assert.strictEqual(got, 0, `${String(bad)} gave ${got}`);
    assert.ok(Number.isFinite(got));
  }

  assert.strictEqual(reviews.stars(undefined), 0);
  assert.strictEqual(reviews.stars({}), 0);
});

/* ===================================================================== */
section('REPLIES');

test('a review with a reply is recognised', () => {
  assert.strictEqual(reviews.hasReply({ reviewReply: { comment: 'Thanks!' } }), true);
});

test('an empty or whitespace reply does not count as answered', () => {
  /* Otherwise a blank reply would hide the review from the work list for
   * ever, and nobody would ever find out why it was skipped. */
  assert.strictEqual(reviews.hasReply({ reviewReply: { comment: '' } }), false);
  assert.strictEqual(reviews.hasReply({ reviewReply: { comment: '   ' } }), false);
  assert.strictEqual(reviews.hasReply({ reviewReply: {} }), false);
  assert.strictEqual(reviews.hasReply({}), false);
  assert.strictEqual(reviews.hasReply(null), false);
});

test('the moderation state is read back', () => {
  assert.strictEqual(reviews.replyState({ reviewReply: { reviewReplyState: 'PENDING' } }), 'PENDING');
  assert.strictEqual(reviews.replyState({ reviewReply: { reviewReplyState: 'REJECTED' } }), 'REJECTED');
  assert.strictEqual(reviews.replyState({}), '');
});

test('unanswered picks out exactly the ones with no reply', () => {
  const list = [
    { reviewId: 'a', reviewReply: { comment: 'done' } },
    { reviewId: 'b' },
    { reviewId: 'c', reviewReply: { comment: '  ' } },
  ];

  assert.deepStrictEqual(reviews.unanswered(list).map(r => r.reviewId), ['b', 'c']);
  assert.deepStrictEqual(reviews.unanswered(null), []);
});

test('rejected picks out the ones moderation threw out', () => {
  /* A rejected reply is not the same as no reply: re-sending the same text
   * will be rejected again. It needs rewriting, so it is counted apart. */
  const list = [
    { reviewId: 'a', reviewReply: { comment: 'x', reviewReplyState: 'APPROVED' } },
    { reviewId: 'b', reviewReply: { comment: 'y', reviewReplyState: 'REJECTED' } },
    { reviewId: 'c', reviewReply: { comment: 'z', reviewReplyState: 'PENDING' } },
  ];

  assert.deepStrictEqual(reviews.rejected(list).map(r => r.reviewId), ['b']);
});

/* ===================================================================== */
section('THE REQUEST');

test('the url uses the BARE location name, with no account prefix', async () => {
  /* ⚠ THE SINGLE MOST EXPENSIVE MISTAKE AVAILABLE HERE.
   * Reviews is the only one of the three APIs that refuses the long form,
   * and it refuses with 404 — which reads as "you do not have access". */
  const calls = stubFetch(() => reply(200, { reviews: [], totalSize: 0 }));

  await withEnv(async () => {
    await reviews.listReviews('accounts/999/locations/123');
  });

  const url = apiUrls(calls)[0];
  assert.ok(!url.includes('accounts/'), `the account prefix survived into ${url}`);
  assert.match(url, /businessprofilereviews\.googleapis\.com\/v1alpha\/locations\/123\/reviews/);
});

test('either spelling of the location is accepted', async () => {
  const calls = stubFetch(() => reply(200, { reviews: [], totalSize: 0 }));

  await withEnv(async () => {
    await reviews.listReviews('locations/123');
    await reviews.reviewSummary('accounts/9/locations/123');
  });

  const urls = apiUrls(calls);
  assert.match(urls[0], /locations\/123\/reviews/);
  assert.match(urls[1], /locations\/123\/reviewSummary/);
  assert.ok(!urls[1].includes('accounts/'));
});

test('a name that is not a location is refused before any request', async () => {
  const calls = stubFetch(() => reply(200, {}));

  await withEnv(async () => {
    await assert.rejects(() => reviews.listReviews('accounts/9'), /location name/);
    await assert.rejects(() => reviews.listReviews(''), /location name/);
    await assert.rejects(() => reviews.reviewSummary(null), /location name/);
  });

  assert.strictEqual(apiUrls(calls).length, 0, 'it called Google with a bad name');
});

test('pageSize is 50 — Google rejects more', async () => {
  const calls = stubFetch(() => reply(200, { reviews: [], totalSize: 0 }));

  await withEnv(async () => { await reviews.listReviews('locations/123'); });

  assert.match(apiUrls(calls)[0], /pageSize=50/);
});

test('orderBy is sent and url-encoded', async () => {
  const calls = stubFetch(() => reply(200, { reviews: [], totalSize: 0 }));

  await withEnv(async () => {
    await reviews.listReviews('locations/123');
    await reviews.listReviews('locations/123', { orderBy: 'rating desc' });
  });

  const urls = apiUrls(calls);

  /* A raw space in a query string is not a URL. */
  assert.ok(!urls[0].includes(' '), 'an unencoded space reached the url');
  assert.match(urls[0], /orderBy=updateTime%20desc/);
  assert.match(urls[1], /orderBy=rating%20desc/);
});

/* ===================================================================== */
section('THE REPLY FROM GOOGLE');

test('pages are collected and totalSize comes from the first', async () => {
  const pages = [
    { reviews: [{ reviewId: 'a' }], totalSize: 3, nextPageToken: 'p2' },
    /* ⚠ A LATER PAGE CARRYING A DIFFERENT totalSize MUST NOT WIN.
     * Taking the last one would make the report disagree with itself. */
    { reviews: [{ reviewId: 'b' }], totalSize: 999, nextPageToken: 'p3' },
    { reviews: [{ reviewId: 'c' }], totalSize: 999 },
  ];

  let i = 0;
  stubFetch(() => reply(200, pages[i++]));

  await withEnv(async () => {
    const out = await reviews.listReviews('locations/123');

    assert.deepStrictEqual(out.reviews.map(r => r.reviewId), ['a', 'b', 'c']);
    assert.strictEqual(out.totalSize, 3);
  });
});

test('a repeating pageToken does not loop for ever', async () => {
  const calls = stubFetch(() => reply(200, { reviews: [{ reviewId: 'x' }], totalSize: 1, nextPageToken: 'same' }));

  await withEnv(async () => { await reviews.listReviews('locations/123'); });

  assert.ok(apiUrls(calls).length <= 3, `${apiUrls(calls).length} requests for one repeated token`);
});

test('MAX_PAGES stops a stream of fresh tokens', async () => {
  let n = 0;
  const calls = stubFetch(() => reply(200, { reviews: [{ reviewId: `r${n}` }], totalSize: 9999, nextPageToken: `t${n++}` }));

  await withEnv(async () => { await reviews.listReviews('locations/123'); });

  assert.strictEqual(apiUrls(calls).length, reviews.MAX_PAGES);
});

test('max stops paging early', async () => {
  let n = 0;
  const calls = stubFetch(() => reply(200, {
    reviews: [{ reviewId: `r${n}` }, { reviewId: `s${n++}` }],
    totalSize: 500,
    nextPageToken: `t${n}`,
  }));

  await withEnv(async () => {
    const out = await reviews.listReviews('locations/123', { max: 3 });
    assert.ok(out.reviews.length >= 3);
  });

  assert.ok(apiUrls(calls).length <= 2, `${apiUrls(calls).length} pages for max: 3`);
});

test('an empty list is a successful empty result, not an error', async () => {
  /* This is what an unverified location returns. It must not throw, because
   * the caller needs to tell the user the specific thing it means. */
  stubFetch(() => reply(200, { reviews: [], totalSize: 0 }));

  await withEnv(async () => {
    const out = await reviews.listReviews('locations/123');
    assert.deepStrictEqual(out.reviews, []);
    assert.strictEqual(out.totalSize, 0);
  });
});

test('the summary is parsed, and missing numbers become 0', async () => {
  stubFetch(url => url.includes('reviewSummary')
    ? reply(200, { name: 'locations/123/reviewSummary', averageRating: 4.6, reviewCount: 31 })
    : reply(200, {}));

  await withEnv(async () => {
    const out = await reviews.reviewSummary('locations/123');
    assert.strictEqual(out.averageRating, 4.6);
    assert.strictEqual(out.reviewCount, 31);
  });

  stubFetch(() => reply(200, {}));

  await withEnv(async () => {
    const out = await reviews.reviewSummary('locations/123');
    assert.strictEqual(out.averageRating, 0);
    assert.strictEqual(out.reviewCount, 0);
  });
});

/* ===================================================================== */
section('ZERO REVIEWS');

test('zeroes are flagged as possibly unverified', () => {
  assert.strictEqual(reviews.looksUnverified({ totalSize: 0, reviewCount: 0 }), true);
});

test('any review at all means it is not that', () => {
  assert.strictEqual(reviews.looksUnverified({ totalSize: 4, reviewCount: 4 }), false);
  assert.strictEqual(reviews.looksUnverified({ totalSize: 0, reviewCount: 2 }), false);
  assert.strictEqual(reviews.looksUnverified({ totalSize: 2, reviewCount: 0 }), false);
});


/* ===================================================================== */
section('HOW OLD IS IT');

test('the age comes from createTime', () => {
  const now = Date.parse('2026-12-25T00:00:00Z');

  assert.strictEqual(
    Math.round(reviews.reviewAgeDays({ createTime: '2026-12-15T00:00:00Z' }, now)), 10);
});

test('updateTime is used when there is no createTime', () => {
  const now = Date.parse('2026-12-25T00:00:00Z');

  assert.strictEqual(
    Math.round(reviews.reviewAgeDays({ updateTime: '2026-12-20T00:00:00Z' }, now)), 5);
});

test('a review with no usable date has no age', () => {
  assert.strictEqual(reviews.reviewAgeDays({}), null);
  assert.strictEqual(reviews.reviewAgeDays({ createTime: 'not a date' }), null);
  assert.strictEqual(reviews.reviewAgeDays(null), null);
});

test('recent reviews are in, old ones are out', () => {
  /* ⚠ THE GUARD AGAINST A NEW CLIENT'S BACK CATALOGUE.
   *
   * Profiles are discovered fresh each run, so a client added today arrives
   * with four years of reviews all looking unanswered. Without this the
   * scheduled job would answer the lot, emailing people who reviewed them
   * in 2022. */
  const now = Date.parse('2026-12-25T00:00:00Z');

  assert.strictEqual(reviews.withinDays({ createTime: '2026-12-20T00:00:00Z' }, 30, now), true);
  assert.strictEqual(reviews.withinDays({ createTime: '2022-07-09T00:00:00Z' }, 30, now), false);
});

test('0 days means no limit at all', () => {
  /* The deliberate backlog run. 0 must not be treated as "nothing qualifies"
   * and must not fall back to the default. */
  const now = Date.parse('2026-12-25T00:00:00Z');

  assert.strictEqual(reviews.withinDays({ createTime: '2019-01-01T00:00:00Z' }, 0, now), true);
  assert.strictEqual(reviews.withinDays({ createTime: '2019-01-01T00:00:00Z' }, null, now), true);
});

test('a dateless review is treated as too old, not as recent', () => {
  /* ⚠ The safe direction to be wrong in is leaving it for a person, not
   * posting to a client's public profile on a guess. */
  const now = Date.parse('2026-12-25T00:00:00Z');

  assert.strictEqual(reviews.withinDays({}, 30, now), false);
  assert.strictEqual(reviews.withinDays({ createTime: 'rubbish' }, 30, now), false);

  /* ...but with no limit set, nothing is being filtered, so it is in. */
  assert.strictEqual(reviews.withinDays({}, 0, now), true);
});

test('the boundary is inclusive', () => {
  const now = Date.parse('2026-12-25T00:00:00Z');

  assert.strictEqual(reviews.withinDays({ createTime: '2026-11-25T00:00:00Z' }, 30, now), true);
  assert.strictEqual(reviews.withinDays({ createTime: '2026-11-24T00:00:00Z' }, 30, now), false);
});

/* ===================================================================== */
section('THE REPLY PATH');

test('replyPath builds the documented url', () => {
  assert.strictEqual(
    reviews.replyPath('locations/123', 'abc'),
    'https://businessprofilereviews.googleapis.com/v1alpha/locations/123/reviews/abc/reply'
  );
});

test('replyPath drops an account prefix too', () => {
  assert.ok(!reviews.replyPath('accounts/9/locations/123', 'abc').includes('accounts/'));
});

test('replyPath refuses to build half a path', () => {
  assert.strictEqual(reviews.replyPath('locations/123', ''), '');
  assert.strictEqual(reviews.replyPath('', 'abc'), '');
  assert.strictEqual(reviews.replyPath('accounts/9', 'abc'), '');
});

/* ===================================================================== */
section('THE SCRIPTS STAY READ-ONLY');

test('nothing in this step can write to a live profile', () => {
  /* ⚠ The promise made when this step was agreed: read only. A PATCH in
   * either file would mean a script people run casually, while something is
   * already wrong, can change what customers see. */
  for (const file of ['check-reviews.js', 'utils/googleBusiness/reviews.js']) {
    const src = fs.readFileSync(path.join(__dirname, file), 'utf8');
    const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

    for (const verb of ['PATCH', 'DELETE', 'updateReply', 'deleteReply', 'localPosts']) {
      assert.ok(!code.includes(verb), `${file} contains ${verb} outside a comment`);
    }

    assert.ok(!/method:\s*['"](POST|PATCH|PUT|DELETE)/.test(code),
      `${file} makes a writing request`);
  }
});

test('check-reviews.js prints no credential', () => {
  const src = fs.readFileSync(path.join(__dirname, 'check-reviews.js'), 'utf8');
  assert.ok(!/console\.log\([^)]*process\.env\.GOOGLE/.test(src));
});

/* ===================================================================== */

(async () => {
  const savedFetch = global.fetch;

  for (const item of queue) {
    if (item.section) { console.log(`\n${item.section}\n`); continue; }

    try {
      await item.fn();
      console.log(`  ok    ${item.name}`);
      passed++;
    } catch (err) {
      console.log(`  FAIL  ${item.name}\n        ${err.message}`);
      failed++;
    } finally {
      global.fetch = savedFetch;
      auth.resetToken();
    }
  }

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
})();
