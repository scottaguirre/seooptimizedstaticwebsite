// check-gbp.js
//
// Can this server actually reach your Google Business Profiles?
//
//   node check-gbp.js
//
// Run it ON THE SERVER, where the credentials live:
//
//   ssh ubuntu@15.204.123.104
//   cd ~/app && node check-gbp.js
//
// READ-ONLY. It lists; it never replies to a review, posts, or changes a
// profile. Safe to run as often as you like.
//
//
// WHY THIS EXISTS BEFORE ANY OF THE REAL WORK
//
// Replying to reviews and posting weekly updates both rest on one unproven
// assumption: that one Google account, through the organization and group,
// actually reaches every profile. If it reaches only some, that is something
// to discover now — in a script that changes nothing — and not halfway
// through a weekly posting run that has already written to half the list.
//
// It also settles a question the documentation does not answer plainly:
// whether the locations under a group come back through the group account, or
// whether each account has to be walked separately. The report below shows
// which accounts produced which locations, so the answer is visible rather
// than assumed.
//
//
// ⚠ NOTHING SECRET IS PRINTED.
//
// Not the refresh token, not the client secret, not the access token. The
// output is meant to be safe to paste into a chat window when something is
// wrong, and a check that leaks a credential when it fails is worse than no
// check at all. Env vars are reported as present/missing only.

'use strict';

require('dotenv').config();

const { accessToken } = require('./utils/googleBusiness/auth');
const { listAccounts, listLocations, locationId } = require('./utils/googleBusiness/profiles');

const REQUIRED = ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN'];

/** Present or missing — never the value. */
function reportEnv() {
  console.log('\nCredentials in .env');
  console.log('───────────────────');

  const missing = [];

  for (const key of REQUIRED) {
    const there = Boolean(String(process.env[key] || '').trim());
    console.log(`  ${there ? '✅' : '❌'} ${key}`);
    if (!there) missing.push(key);
  }

  return missing;
}

/** A location's human name, falling back through what the readMask gives us. */
function labelFor(location) {
  const title = String(location?.title || '').trim();
  if (title) return title;

  const code = String(location?.storeCode || '').trim();
  if (code) return `(no title, storeCode ${code})`;

  return '(no title)';
}

/** City and state, when the mask returned an address. */
function placeFor(location) {
  const address = location?.storefrontAddress;
  if (!address) return '';

  const city = String(address.locality || '').trim();
  const region = String(address.administrativeArea || '').trim();
  const both = [city, region].filter(Boolean).join(', ');

  return both ? ` — ${both}` : '';
}

async function main() {
  const missing = reportEnv();

  if (missing.length) {
    console.error(`\n❌ Add ${missing.join(', ')} to .env, then run this again.\n`);
    process.exitCode = 1;
    return;
  }

  /* Step one on its own, because "the credentials work" and "the APIs are
   * enabled" are different failures with different fixes, and a single
   * combined error message would blur them. */
  console.log('\nExchanging the refresh token for an access token…');

  try {
    await accessToken();
    console.log('  ✅ Google accepted the refresh token');
  } catch (err) {
    console.error(`\n❌ ${err.message}\n`);
    process.exitCode = 1;
    return;
  }

  console.log('\nAccounts');
  console.log('────────');

  let accounts;

  try {
    accounts = await listAccounts();
  } catch (err) {
    console.error(`\n❌ Could not list accounts: ${err.message}`);
    console.error('\n   If this says the API is not enabled, turn on');
    console.error('   "My Business Account Management API" in the Cloud Console.\n');
    process.exitCode = 1;
    return;
  }

  if (!accounts.length) {
    console.error('\n❌ Google returned no accounts at all.');
    console.error('   That usually means you authorized with the wrong Google account —');
    console.error('   it must be the one that manages the profiles.\n');
    process.exitCode = 1;
    return;
  }

  for (const account of accounts) {
    console.log(`  ${account.name}  ${account.accountName || ''} [${account.type || 'type?'}]`);
  }

  console.log('\nProfiles');
  console.log('────────');

  let total = 0;
  let failed = 0;

  for (const account of accounts) {
    const title = account.accountName || account.name;

    let locations;

    try {
      locations = await listLocations(account.name);
    } catch (err) {
      /* Expected for some accounts — an organization node that holds nothing
       * itself will refuse. Reported, not fatal. See allProfiles(). */
      console.log(`\n  ${title}`);
      console.log(`    ⚠️  ${err.message}`);
      failed++;
      continue;
    }

    console.log(`\n  ${title} — ${locations.length} profile${1 === locations.length ? '' : 's'}`);

    for (const location of locations) {
      total++;
      console.log(`    • ${labelFor(location)}${placeFor(location)}`);
      console.log(`      ${locationId(location.name)}`);
    }
  }

  console.log('\n────────');
  console.log(`${total} profile${1 === total ? '' : 's'} reachable across ${accounts.length} account${1 === accounts.length ? '' : 's'}.`);

  if (failed) {
    console.log(`${failed} account${1 === failed ? '' : 's'} refused — see the warnings above.`);
  }

  if (!total) {
    console.log('\n❌ No profiles came back. The credentials work, so this is about');
    console.log('   access: check that this Google account is a manager on the');
    console.log('   profiles, and that the Business Information API is enabled.\n');
    process.exitCode = 1;
    return;
  }

  console.log('\nThe ids above are what the Reviews API wants. Next step is reading');
  console.log('reviews for one of them.\n');
}

main().catch((err) => {
  console.error(`\n❌ Unexpected: ${err.stack || err.message}\n`);
  process.exitCode = 1;
});
