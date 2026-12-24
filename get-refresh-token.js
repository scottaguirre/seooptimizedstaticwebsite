#!/usr/bin/env node
//
// get-refresh-token.js
//
// One-time Google OAuth authorization, to collect a refresh token for the
// Business Profile APIs. Run it once on your Mac; copy the refresh token it
// prints into .env on the server.
//
//   export GOOGLE_CLIENT_ID='...apps.googleusercontent.com'
//   export GOOGLE_CLIENT_SECRET='GOCSPX-...'
//   node get-refresh-token.js
//
//
// ⚠ THE CREDENTIALS COME FROM THE ENVIRONMENT, NOT FROM THIS FILE.
//
// Nothing secret is written down here, so the file is safe to keep in the
// repo, mail to yourself, or paste into a chat. Typing them into the two
// export lines above leaves them in your shell history and nowhere else —
// run `history -d` afterwards, or put a leading space before each export
// so zsh does not record them at all.
//
//
// ⚠ WHY access_type=offline AND prompt=consent ARE BOTH REQUIRED
//
// Google returns a refresh token only on the FIRST authorization of a given
// client by a given account. Authorize a second time and you get an access
// token and no refresh token — the response looks successful and the one
// field you ran this for is simply absent.
//
//     prompt=consent FORCES THE CONSENT SCREEN EVERY TIME, which makes
//     Google issue a fresh refresh token every time.
//
// Without it this script works once and then silently stops working, which
// is the worst shape of bug: it looks like you did something wrong on the
// run that matters.
//
//
// ⚠ IN TESTING MODE THIS TOKEN DIES IN SEVEN DAYS
//
// Google: "Authorizations by a test user will expire seven days from the
// time of consent" — and that includes the refresh token. Fine while you
// are building. Not something to leave running. The fixes are Workspace on
// the domain (then Internal) or app verification; see the notes from today.

'use strict';

const http = require('http');
const https = require('https');
const { URL, URLSearchParams } = require('url');

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

const PORT = Number(process.env.PORT || 3000);
const REDIRECT = `http://localhost:${PORT}/oauth2callback`;

/* THE ONE SCOPE ALL THREE APIS USE — account management, business
 * information and the v1alpha Reviews API. Local posts (v4) too. */
const SCOPE = 'https://www.googleapis.com/auth/business.manage';

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('\nSet GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET first:\n');
  console.error("   export GOOGLE_CLIENT_ID='...apps.googleusercontent.com'");
  console.error("   export GOOGLE_CLIENT_SECRET='GOCSPX-...'\n");
  process.exit(1);
}

const authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({
  client_id: CLIENT_ID,
  redirect_uri: REDIRECT,
  response_type: 'code',
  scope: SCOPE,
  access_type: 'offline',
  prompt: 'consent',
  include_granted_scopes: 'true',
}).toString();

/** POST the code to Google's token endpoint. No dependencies. */
function exchange(code) {
  const body = new URLSearchParams({
    code,
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    redirect_uri: REDIRECT,
    grant_type: 'authorization_code',
  }).toString();

  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'oauth2.googleapis.com',
      path: '/token',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body),
      },
    }, (res) => {
      let data = '';
      res.on('data', c => { data += c; });
      res.on('end', () => {
        try { resolve({ status: res.statusCode, json: JSON.parse(data) }); }
        catch (err) { reject(new Error(`Google sent back something that is not JSON:\n${data}`)); }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if ('/oauth2callback' !== url.pathname) {
    res.writeHead(404).end('Not here.');
    return;
  }

  /* ⚠ GOOGLE REPORTS REFUSAL AS A QUERY PARAMETER, NOT AN HTTP ERROR.
   * Pressing Cancel on the consent screen lands here with ?error=access_denied
   * and no code, so a script that only reads `code` sits waiting for ever. */
  const failed = url.searchParams.get('error');

  if (failed) {
    res.writeHead(400, { 'Content-Type': 'text/plain' })
       .end(`Google refused: ${failed}\nYou can close this tab.`);

    console.error(`\n❌ Google refused: ${failed}`);

    if ('access_denied' === failed) {
      console.error('   If you did not press Cancel, check that your account is');
      console.error('   on the Test users list: Audience → Test users.\n');
    }

    server.close();
    process.exitCode = 1;
    return;
  }

  const code = url.searchParams.get('code');

  if (!code) {
    res.writeHead(400).end('No code in that callback.');
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/plain' })
     .end('Done. Go back to your terminal — you can close this tab.');

  try {
    const { status, json } = await exchange(code);

    if (200 !== status) {
      console.error(`\n❌ Token exchange failed (HTTP ${status}):`);
      console.error(JSON.stringify(json, null, 2));
      console.error('\n   invalid_grant usually means the code was already used — run it again.');
      console.error('   redirect_uri_mismatch means the URI below is not on the client,');
      console.error(`   or the change has not propagated yet:\n   ${REDIRECT}\n`);
      process.exitCode = 1;
    } else if (!json.refresh_token) {
      /* The success-shaped failure the header warns about. */
      console.error('\n❌ Google returned no refresh_token.');
      console.error('   That happens when prompt=consent is missing and this account');
      console.error('   has authorized this client before. This script sends it, so if');
      console.error('   you see this, check you are running THIS file.\n');
      process.exitCode = 1;
    } else {
      console.log('\n✅ Put this in .env on the server:\n');
      console.log(`GOOGLE_REFRESH_TOKEN=${json.refresh_token}\n`);
      console.log(`   scope:   ${json.scope || '(none reported)'}`);
      console.log(`   expires: access token in ${json.expires_in}s — the refresh token is what matters`);
      console.log('\n   ⚠ In Testing mode this refresh token stops working in 7 days.\n');
    }
  } catch (err) {
    console.error(`\n❌ ${err.message}\n`);
    process.exitCode = 1;
  }

  server.close();
});

server.listen(PORT, () => {
  console.log(`\nListening on ${REDIRECT}`);
  console.log('\nOpen this in the browser where you are signed in as the manager account:\n');
  console.log(authUrl);
  console.log('\n(Waiting for the callback…)\n');
});

server.on('error', (err) => {
  if ('EADDRINUSE' === err.code) {
    console.error(`\n❌ Port ${PORT} is already in use — your app is probably running.`);
    console.error('   Stop it, or run this with a different port AND add the matching');
    console.error('   redirect URI to the OAuth client:\n');
    console.error(`   PORT=3456 node ${process.argv[1].split('/').pop()}\n`);
  } else {
    console.error(`\n❌ ${err.message}\n`);
  }
  process.exitCode = 1;
});
