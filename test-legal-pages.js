// test-legal-pages.js
//
// /privacy-policy and /terms are public, and stay public.
//
//   node test-legal-pages.js
//
//
// THE BUG THIS SUITE EXISTS TO PREVENT COMING BACK
//
// Before legalRoute.js, every URL on threecomets.com returned 200 with the
// login page — /privacy-policy, /terms, /anything. Not a catch-all: the
// requireAuth middleware is mounted as `app.use('/', requireAuth, route)`,
// which runs for EVERY path under '/', and it redirects a visitor with no
// session to /login before Express ever decides the path does not exist.
//
//     A PAGE MOUNTED BELOW THAT LINE IS NOT A PUBLIC PAGE.
//
// It will look fine to anyone testing while logged in, and be invisible to
// Google, to a customer, and to anyone who is not signed in. That is the
// whole failure, and it is silent — which is why the ordering is asserted
// here against server.js itself rather than trusted to a comment.

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const http = require('http');
const express = require('express');

const legalRoute = require('./routes/legalRoute');

let passed = 0, failed = 0;
const queue = [];

function test(name, fn) { queue.push({ name, fn }); }
function section(name) { queue.push({ section: name }); }

/** Start the router on an ephemeral port, with NO auth in front of it. */
function serve() {
  const app = express();
  app.use('/', legalRoute);

  return new Promise(resolve => {
    const server = app.listen(0, () => resolve({ server, port: server.address().port }));
  });
}

function get(port, urlPath) {
  return new Promise((resolve, reject) => {
    http.get({ host: '127.0.0.1', port, path: urlPath }, (res) => {
      let body = '';
      res.on('data', c => { body += c; });
      res.on('end', () => resolve({ status: res.statusCode, body, headers: res.headers }));
    }).on('error', reject);
  });
}

/* ===================================================================== */
section('THE PAGES ANSWER');

test('/privacy-policy returns a privacy policy', async () => {
  const { server, port } = await serve();

  try {
    const res = await get(port, '/privacy-policy');

    assert.strictEqual(res.status, 200);
    assert.match(res.headers['content-type'], /text\/html/);
    assert.match(res.body, /Privacy Policy/);
    assert.match(res.body, /<!DOCTYPE html>/);
  } finally { server.close(); }
});

test('/terms returns terms of service', async () => {
  const { server, port } = await serve();

  try {
    const res = await get(port, '/terms');

    assert.strictEqual(res.status, 200);
    assert.match(res.body, /Terms of Service/);
  } finally { server.close(); }
});

test('neither page needs a session', async () => {
  /* No cookie is sent by `get()` at all. If either page ever starts
   * depending on req.user or req.session, this is where it shows up. */
  const { server, port } = await serve();

  try {
    for (const p of ['/privacy-policy', '/terms']) {
      const res = await get(port, p);
      assert.strictEqual(res.status, 200, `${p} returned ${res.status} with no session`);
      assert.ok(!/log ?in to continue/i.test(res.body), `${p} asked for a login`);
    }
  } finally { server.close(); }
});

test('an unknown path is still a 404 here', async () => {
  const { server, port } = await serve();

  try {
    const res = await get(port, '/not-a-real-page');
    assert.strictEqual(res.status, 404);
  } finally { server.close(); }
});

/* ===================================================================== */
section('WHAT THE POLICY SAYS');

test('the privacy policy names every service data is sent to', async () => {
  /* ⚠ An out-of-date privacy policy is worse than none: it is a false
   * statement about what happens to a customer's data. If a processor is
   * added or dropped, this test should fail until the page is updated. */
  const { server, port } = await serve();

  try {
    const { body } = await get(port, '/privacy-policy');

    /* ⚠ LOOK INSIDE THE LIST, NOT THE WHOLE PAGE.
     *
     * The first version searched the entire document. Deleting Stripe from
     * the processor list left the test passing, because Stripe is also
     * named further up in the sentence about card numbers. A presence check
     * over a whole page proves a word exists somewhere, not that the
     * disclosure it belongs to is still there. */
    const start = body.indexOf('Services we pass data to');
    assert.ok(start > 0, 'the processor section is gone entirely');

    const after = body.slice(start);
    const end = after.indexOf('<h2>', 1);
    const list = end > 0 ? after.slice(0, end) : after;

    for (const service of ['OpenAI', 'Stripe', 'Resend', 'Cloudflare', 'MongoDB', 'Google']) {
      assert.ok(list.includes(service),
        `${service} is not in the list of services data is sent to`);
    }
  } finally { server.close(); }
});

test('it states that card numbers are never seen', async () => {
  const { server, port } = await serve();

  try {
    const { body } = await get(port, '/privacy-policy');
    assert.match(body, /never see or store your card number/i);
  } finally { server.close(); }
});

test('it covers the Google Business Profile token', async () => {
  /* Added for the review-reply feature. Holding an access token that can
   * post publicly on someone's profile is exactly the kind of thing a
   * privacy policy has to disclose. */
  const { server, port } = await serve();

  try {
    const { body } = await get(port, '/privacy-policy');
    assert.match(body, /Google Business Profile/);
    assert.match(body, /revoke/i);
  } finally { server.close(); }
});

test('the terms say generated text must be checked', async () => {
  const { server, port } = await serve();

  try {
    const { body } = await get(port, '/terms');
    assert.match(body, /Check it before you publish/i);
    assert.match(body, /do not promise any particular search ranking/i);
  } finally { server.close(); }
});

test('each page links to the other', async () => {
  const { server, port } = await serve();

  try {
    const privacy = await get(port, '/privacy-policy');
    const terms = await get(port, '/terms');

    assert.match(privacy.body, /href="\/terms"/);
    assert.match(terms.body, /href="\/privacy-policy"/);
  } finally { server.close(); }
});

/* ===================================================================== */
section('THE PRODUCT NAME');

test('the pages show the app name from APP_NAME', async () => {
  const { APP_NAME } = require('./utils/pageTitle');
  const { server, port } = await serve();

  try {
    for (const p of ['/privacy-policy', '/terms']) {
      const { body } = await get(port, p);
      assert.ok(body.includes(APP_NAME), `${p} never names the product`);
    }
  } finally { server.close(); }
});

test('legalRoute.js does not hard-code the brand', () => {
  /* ⚠ THIS COST A REFUSED DEPLOY.
   *
   * The first version typed "Three Comets" seven times and test-brand-name.js
   * stopped the deploy — correctly. It keeps an allow-list of every file that
   * may write the name, with exact counts, because a rename has to reach the
   * privacy policy and the terms like everywhere else.
   *
   * Comments are stripped first, exactly as that suite does it: these files
   * quote the string they warn about, and a check that cannot tell prose from
   * code fails on correct work. */
  const src = fs.readFileSync(path.join(__dirname, 'routes', 'legalRoute.js'), 'utf8');

  const code = src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

  const { APP_NAME } = require('./utils/pageTitle');

  assert.ok(!code.includes(APP_NAME),
    `legalRoute.js writes "${APP_NAME}" literally — import APP_NAME instead`);

  assert.match(code, /APP_NAME/, 'legalRoute.js no longer uses APP_NAME at all');
});

/* ===================================================================== */
section('THE MOUNT ORDER IN server.js');

/* These read the real server.js. It cannot be required — it connects to the
 * live database and binds a port at module top level (see check-boot.js on
 * why that is deliberately not done in tests). */
function serverSource() {
  const file = path.join(__dirname, 'server.js');

  if (!fs.existsSync(file)) {
    throw new Error('server.js not found next to this test');
  }

  return fs.readFileSync(file, 'utf8');
}

/**
 * server.js with comments removed.
 *
 * ⚠ WITHOUT THIS, THIS SUITE FAILS ON ITS OWN DOCUMENTATION.
 *
 * The comment above the legalRoute mount explains the hazard by quoting the
 * pattern it is warning about — `app.use('/', requireAuth, route)`. A plain
 * search finds that comment first, decides requireAuth is mounted above
 * legalRoute, and reports a correctly-ordered file as broken.
 *
 * A source-reading test has to read code, not prose about code.
 */
function serverCode() {
  return serverSource()
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^[ \t]*\/\/.*$/gm, '');
}

test('server.js mounts legalRoute', () => {
  assert.match(serverCode(), /app\.use\('\/',\s*legalRoute\)/,
    'legalRoute is not mounted — the pages do not exist on the real server');
});

test('legalRoute is mounted ABOVE every requireAuth mount', () => {
  /* ⚠ THE ASSERTION THAT MATTERS.
   *
   * Below the first `app.use('/', requireAuth, ...)`, a logged-out request
   * is redirected to /login before this router is reached. The pages would
   * still pass every test above — they work fine in isolation — and still
   * be unreachable to Google and to customers on the real site. */
  const src = serverCode();

  const legalAt = src.search(/app\.use\('\/',\s*legalRoute\)/);
  const firstAuthAt = src.search(/app\.use\(\s*'\/',\s*requireAuth/);

  assert.ok(legalAt >= 0, 'legalRoute is not mounted at all');
  assert.ok(firstAuthAt >= 0, 'no requireAuth mount found — has server.js been restructured?');

  assert.ok(
    legalAt < firstAuthAt,
    'legalRoute is mounted BELOW requireAuth, so logged-out visitors are ' +
    'redirected to /login and the pages are not public'
  );
});

test('server.js still parses', () => {
  /* Cheap insurance: a syntax error here takes the whole app down, and the
   * suites above would not notice because they never load it. */
  const { execFileSync } = require('child_process');

  execFileSync(process.execPath, ['--check', path.join(__dirname, 'server.js')]);
});

/* ===================================================================== */

(async () => {
  for (const item of queue) {
    if (item.section) { console.log(`\n${item.section}\n`); continue; }

    try {
      await item.fn();
      console.log(`  ok    ${item.name}`);
      passed++;
    } catch (err) {
      console.log(`  FAIL  ${item.name}\n        ${err.message}`);
      failed++;
    }
  }

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
})();
