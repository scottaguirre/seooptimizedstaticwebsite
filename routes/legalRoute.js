// routes/legalRoute.js
//
// /privacy-policy and /terms for Three Comets itself.
//
// ⚠ THESE MUST BE MOUNTED ABOVE THE requireAuth BLOCK IN server.js.
//
// `app.use('/', requireAuth, someRoute)` runs requireAuth for EVERY path
// under '/', not only the paths that router handles. requireAuth redirects
// anyone without a session to /login. So a public page mounted below that
// line is not public: a logged-out visitor is bounced to the login screen
// before the router is ever consulted.
//
// That is exactly what was happening before this file existed. Every URL on
// the site — /privacy-policy, /terms, /anything-at-all — answered 200 with
// the login page, because the request never reached a 404; it was redirected
// first. A URL that "works" without existing is worse than one that fails,
// because nothing tells you it is wrong.
//
//
// WHY THEY EXIST AT ALL
//
// Google will not let an OAuth app leave "Testing" without a privacy policy
// link and a terms link on the Branding page. While the app is in Testing,
// every refresh token it issues expires after seven days — which makes any
// unattended job (the Google review replies) stop working weekly.
//
// So these two pages are what stands between the review automation and
// running on its own. They are also simply what an app with user accounts
// and card payments ought to have.
//
//
// ⚠ THE WORDING HERE DESCRIBES WHAT THE CODE ACTUALLY DOES.
//
// It was written by reading the codebase — Mongo, bcrypt, connect-mongo
// sessions, Stripe, Resend, OpenAI, Cloudflare, DataForSEO, pino with
// redaction. If any of that changes, this page becomes untrue, and an
// untrue privacy policy is worse than none. Whoever changes a data flow
// should change this file in the same commit.
//
// It is not legal advice and has not been reviewed by a lawyer.

'use strict';

const express = require('express');
const router = express.Router();

/* ⚠ THE PRODUCT NAME IS IMPORTED, NEVER TYPED.
 *
 * utils/pageTitle.js is the source of truth, and test-brand-name.js enforces
 * it with an allow-list: every file permitted to write "Three Comets" is
 * named there with an exact count, and anything else fails the deploy. This
 * file was written with the literal seven times and was refused, correctly —
 * a rename has to reach the privacy policy and the terms like everywhere
 * else, or they end up describing a product that no longer exists. */
const { APP_NAME } = require('../utils/pageTitle');

const UPDATED = '24 December 2026';
const CONTACT = 'edwin@houston-webdesign.com';

/* Shared chrome, so the two pages cannot drift apart visually. The palette
 * matches the rest of the app (see creditsRoute.js). */
function page(title, body) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${title} · ${APP_NAME}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet"/>
  <style>
    body { background:#082d5b; color:#eaf1fb; }
    .card { background:#0c3a7a; border:none; border-radius:12px; }
    h1 { font-size:1.75rem; }
    h2 { font-size:1.15rem; margin-top:2rem; color:#9ec5ff; }
    a { color:#9ec5ff; }
    ul { padding-left:1.25rem; }
    li { margin-bottom:.4rem; }
    .muted { color:#a9c0de; font-size:.9rem; }
  </style>
</head>
<body class="py-5">
  <div class="container" style="max-width:780px;">
    <div class="card p-4 p-md-5">
      <h1 class="mb-1">${title}</h1>
      <p class="muted mb-4">Last updated ${UPDATED}</p>
      ${body}
      <hr class="my-4" style="border-color:#1b4f93;">
      <p class="muted mb-0">
        ${APP_NAME} ·
        <a href="/privacy-policy">Privacy</a> ·
        <a href="/terms">Terms</a> ·
        <a href="/login">Log in</a>
      </p>
    </div>
  </div>
</body>
</html>`;
}

/* ===================================================================== */

router.get('/privacy-policy', (req, res) => {
  res.type('html').send(page('Privacy Policy', `
    <p>${APP_NAME} is a tool for generating and managing small business
    websites. This page explains what we collect, why, and who else sees it.</p>

    <h2>What we collect</h2>
    <ul>
      <li><strong>Account details.</strong> Your email address and a password
      stored only as a bcrypt hash. We cannot read your password.</li>
      <li><strong>Content you enter.</strong> Business names, addresses, phone
      numbers, services, images and other details you supply so that a
      website can be built from them.</li>
      <li><strong>Usage records.</strong> Which sites you generated, when, and
      how many credits were spent.</li>
      <li><strong>Technical logs.</strong> Errors and request records, kept to
      diagnose faults. Passwords, session identifiers, API keys, tokens,
      cookies and request bodies are stripped before anything is written.</li>
    </ul>

    <h2>What we do not collect</h2>
    <ul>
      <li>We never see or store your card number. Payments are handled by
      Stripe and the card details go to Stripe, not to us.</li>
      <li>We do not sell your data, and we do not share it for advertising.</li>
      <li>We do not use tracking or advertising cookies. The only cookie set
      is the one that keeps you logged in.</li>
    </ul>

    <h2>Services we pass data to</h2>
    <p>Running the product means sending some of your data to other companies.
    Each one receives only what its job requires:</p>
    <ul>
      <li><strong>OpenAI</strong> — the business details you enter, in order to
      write the text of your website.</li>
      <li><strong>Stripe</strong> — payment and billing information.</li>
      <li><strong>Resend</strong> — your email address, to send account email
      such as verification and password resets.</li>
      <li><strong>Cloudflare</strong> — the finished websites, which it hosts
      and serves.</li>
      <li><strong>MongoDB Atlas</strong> — where accounts and site records are
      stored.</li>
      <li><strong>Keyword and search data providers</strong> — search terms and
      locations, never your account details, when you use keyword research.</li>
      <li><strong>Google</strong> — if you connect a Google Business Profile,
      we hold an access token for that connection so the product can read and
      reply to reviews on your behalf. You can revoke it at any time from your
      Google account.</li>
    </ul>

    <h2>How long we keep it</h2>
    <p>Account and site records are kept while your account is open. Ask us to
    close your account and we will delete them, except where we are required
    to keep billing records. Logs are kept for a limited period and then
    discarded.</p>

    <h2>Your choices</h2>
    <p>You can ask for a copy of your data, ask us to correct it, or ask us to
    delete your account and its contents. Write to
    <a href="mailto:${CONTACT}">${CONTACT}</a> and we will act on it.</p>

    <h2>Security</h2>
    <p>Passwords are hashed, traffic is served over HTTPS, and credentials are
    held in server configuration rather than in the codebase. No system is
    perfect; if we ever discover a breach affecting your data we will tell
    you.</p>

    <h2>Changes</h2>
    <p>If this policy changes, the date at the top changes with it.</p>

    <h2>Contact</h2>
    <p><a href="mailto:${CONTACT}">${CONTACT}</a></p>
  `));
});

/* ===================================================================== */

router.get('/terms', (req, res) => {
  res.type('html').send(page('Terms of Service', `
    <p>These terms cover your use of ${APP_NAME}. Using the product means you
    accept them.</p>

    <h2>What the service does</h2>
    <p>${APP_NAME} generates small business websites and related content, and
    can publish them to hosting we arrange. Some features also connect to
    third-party accounts you own, such as a Google Business Profile.</p>

    <h2>Your account</h2>
    <ul>
      <li>You are responsible for what happens under your account and for
      keeping your password to yourself.</li>
      <li>Give us an email address that reaches you. Account notices go there.</li>
      <li>One person or business per account unless we agree otherwise.</li>
    </ul>

    <h2>Credits and payment</h2>
    <ul>
      <li>Generating sites and running certain features spends credits, bought
      in advance through Stripe.</li>
      <li>Credits are consumed when work is performed. A job that fails
      because of a fault on our side does not cost you credits; if it does,
      tell us and we will put it right.</li>
      <li>Prices can change. Credits you have already bought are unaffected.</li>
    </ul>

    <h2>Your content</h2>
    <p>The business details, images and text you supply remain yours. You give
    us permission to use them for the purpose of building and publishing your
    website. You confirm you have the right to use what you upload — in
    particular, that you own or are licensed to use any photographs.</p>

    <h2>Generated content</h2>
    <p>Website text is produced with the help of AI and can contain mistakes.
    <strong>Check it before you publish it.</strong> You are responsible for
    the accuracy of what appears on your website, including claims about your
    business, prices, licensing and availability.</p>

    <h2>What we do not promise</h2>
    <ul>
      <li>We do not promise any particular search ranking, traffic level or
      business outcome. Nobody can.</li>
      <li>We do not promise the service will be uninterrupted or error-free.</li>
      <li>Third-party services we rely on can change or fail, and some
      features depend on them.</li>
    </ul>

    <h2>Acceptable use</h2>
    <p>Do not use ${APP_NAME} to build sites that are unlawful, that
    impersonate somebody else, that misrepresent a business, or that publish
    fabricated reviews or credentials. We may suspend an account being used
    that way.</p>

    <h2>Ending it</h2>
    <p>You can stop using the service and ask us to close your account at any
    time. We may suspend or close an account that breaks these terms or that
    puts the service or other customers at risk.</p>

    <h2>Liability</h2>
    <p>To the extent the law allows, our liability for any claim relating to
    the service is limited to what you paid us in the twelve months before the
    claim. We are not liable for lost profits or lost business.</p>

    <h2>Governing law</h2>
    <p>These terms are governed by the laws of the State of Texas, United
    States.</p>

    <h2>Changes</h2>
    <p>If these terms change, the date at the top changes with them. Continuing
    to use the service means accepting the revised terms.</p>

    <h2>Contact</h2>
    <p><a href="mailto:${CONTACT}">${CONTACT}</a></p>
  `));
});

module.exports = router;
