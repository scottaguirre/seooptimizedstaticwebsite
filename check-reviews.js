// check-reviews.js
//
// What is actually sitting in your reviews?
//
//   node check-reviews.js                     every profile, one line each
//   node check-reviews.js locations/16815...  one profile, in full
//
// Run it ON THE SERVER:
//
//   ssh ubuntu@15.204.123.104
//   cd ~/app && node check-reviews.js
//
// READ-ONLY. It never replies, never posts, never edits. Run it as often as
// you like.
//
//
// WHAT THE SUMMARY IS FOR
//
// Before writing anything that answers reviews automatically, the useful
// question is how much there is to answer and what it looks like. Ten
// profiles with four unanswered reviews between them is a very different job
// from ten profiles with two hundred, and the right design depends on which
// one is true.
//
//
// ⚠ "0 reviews" MIGHT MEAN "NOT VERIFIED"
//
// Google returns an empty list with totalSize 0 for an unverified location —
// a successful reply that looks exactly like a business nobody has reviewed.
// Where that happens the report says so rather than printing a confident 0.
//
//
// ⚠ IT PACES ITSELF ON PURPOSE
//
// Ten profiles is twenty-odd requests. The quota is 300 a minute, so this is
// nowhere near it, but a loop with no gap in it is one careless edit away
// from being a loop over two hundred profiles with no gap in it.

'use strict';

require('dotenv').config();

const { listAccounts, listLocations, locationId } = require('./utils/googleBusiness/profiles');
const {
  listReviews, reviewSummary, unanswered, rejected,
  hasReply, replyState, stars, looksUnverified,
} = require('./utils/googleBusiness/reviews');

const GAP_MS = 150;

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** '★★★★☆' — easier to scan down a column than a digit. */
function starBar(n) {
  const count = Math.max(0, Math.min(5, Math.round(n)));
  return '★'.repeat(count) + '☆'.repeat(5 - count);
}

function shorten(text, limit) {
  const clean = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  if (!clean) return '(no text — rating only)';
  return clean.length > limit ? `${clean.slice(0, limit - 1)}…` : clean;
}

function dateOf(review) {
  const raw = review?.createTime || review?.updateTime || '';
  return String(raw).slice(0, 10) || '          ';
}

/** Every location across every account, flattened. */
async function everyLocation() {
  const accounts = await listAccounts();
  const out = [];

  for (const account of accounts) {
    let locations = [];

    try {
      locations = await listLocations(account.name);
    } catch (err) {
      /* An organization node that holds nothing will refuse. Not fatal —
       * see allProfiles() in profiles.js for the same reasoning. */
      continue;
    }

    for (const location of locations) {
      out.push({
        account: account.name,
        name: locationId(location.name),
        title: String(location.title || '(no title)'),
      });
    }
  }

  return out;
}

/* ===================================================================== */

async function summaryForAll() {
  const locations = await everyLocation();

  if (!locations.length) {
    console.error('\n❌ No profiles came back. Run check-gbp.js first.\n');
    process.exitCode = 1;
    return;
  }

  console.log(`\n${locations.length} profiles\n`);
  console.log('  reviews   avg    waiting   profile');
  console.log('  ───────   ────   ───────   ─────────────────────────────');

  let totalReviews = 0;
  let totalWaiting = 0;
  let totalRejected = 0;
  const maybeUnverified = [];
  const failures = [];

  for (const location of locations) {
    await sleep(GAP_MS);

    let summary, listed;

    try {
      summary = await reviewSummary(location.name);
      listed = await listReviews(location.name);
    } catch (err) {
      failures.push({ title: location.title, message: err.message });
      console.log(`  ⚠️  error                     ${location.title}`);
      continue;
    }

    const waiting = unanswered(listed.reviews).length;
    const bad = rejected(listed.reviews).length;

    totalReviews += summary.reviewCount;
    totalWaiting += waiting;
    totalRejected += bad;

    if (looksUnverified({ totalSize: listed.totalSize, reviewCount: summary.reviewCount })) {
      maybeUnverified.push(location.title);
    }

    const count = String(summary.reviewCount).padStart(7);
    const avg = summary.averageRating ? summary.averageRating.toFixed(1).padStart(4) : '   –';
    const wait = String(waiting).padStart(7);

    console.log(`  ${count}   ${avg}   ${wait}   ${location.title}`);
  }

  console.log('\n────────');
  console.log(`${totalReviews} reviews, ${totalWaiting} with no reply yet.`);

  if (totalRejected) {
    console.log(`${totalRejected} existing repl${1 === totalRejected ? 'y was' : 'ies were'} REJECTED by Google's moderation — those need rewriting.`);
  }

  if (maybeUnverified.length) {
    console.log(`\n⚠️  ${maybeUnverified.length} profile${1 === maybeUnverified.length ? '' : 's'} returned zero reviews:`);
    for (const title of maybeUnverified) console.log(`     ${title}`);
    console.log('   That is either genuinely no reviews, or the location is not');
    console.log('   verified — the API cannot tell you which. Worth checking the');
    console.log('   profile itself, because replies are impossible until it is verified.');
  }

  if (failures.length) {
    console.log(`\n⚠️  ${failures.length} profile${1 === failures.length ? '' : 's'} could not be read:`);
    for (const f of failures) console.log(`     ${f.title}: ${f.message}`);
  }

  console.log('\nFor one profile in full:');
  console.log(`   node check-reviews.js ${locations[0].name}\n`);
}

/* ===================================================================== */

async function detailFor(wanted) {
  const name = locationId(wanted);

  if (!name) {
    console.error(`\n❌ '${wanted}' is not a location name. It looks like locations/1234567890.\n`);
    process.exitCode = 1;
    return;
  }

  let summary, listed;

  try {
    summary = await reviewSummary(name);
    listed = await listReviews(name);
  } catch (err) {
    console.error(`\n❌ ${err.message}\n`);
    process.exitCode = 1;
    return;
  }

  console.log(`\n${name}`);
  console.log(`${summary.reviewCount} reviews, average ${summary.averageRating ? summary.averageRating.toFixed(2) : '–'}`);

  if (looksUnverified({ totalSize: listed.totalSize, reviewCount: summary.reviewCount })) {
    console.log('\n⚠️  Zero reviews. Either nobody has reviewed this business, or the');
    console.log('   location is not verified — Google returns the same empty list for');
    console.log('   both. Replies are impossible until it is verified.\n');
    return;
  }

  console.log(`Showing ${listed.reviews.length} of ${listed.totalSize}\n`);

  for (const review of listed.reviews) {
    const who = String(review?.reviewer?.displayName || 'Anonymous');
    const state = replyState(review);

    console.log(`${starBar(stars(review))}  ${dateOf(review)}  ${who}`);
    console.log(`   ${shorten(review.comment, 160)}`);

    if (hasReply(review)) {
      const mark = 'REJECTED' === state ? '❌' : 'PENDING' === state ? '⏳' : '↳';
      console.log(`   ${mark} replied${state ? ` [${state}]` : ''}: ${shorten(review.reviewReply.comment, 120)}`);
    } else {
      console.log('   ⬜ no reply');
    }

    console.log('');
  }

  const waiting = unanswered(listed.reviews);
  const bad = rejected(listed.reviews);

  console.log('────────');
  console.log(`${waiting.length} of the ${listed.reviews.length} shown have no reply.`);

  if (bad.length) {
    console.log(`${bad.length} repl${1 === bad.length ? 'y was' : 'ies were'} rejected by moderation.`);
  }

  console.log('');
}

/* ===================================================================== */

async function main() {
  const wanted = process.argv[2];

  if (wanted) {
    await detailFor(wanted);
    return;
  }

  await summaryForAll();
}

main().catch((err) => {
  console.error(`\n❌ Unexpected: ${err.stack || err.message}\n`);
  process.exitCode = 1;
});
