// answer-reviews.js
//
// Draft replies to unanswered Google reviews, and optionally post them.
//
//   node answer-reviews.js                          DRY RUN — drafts, posts nothing
//   node answer-reviews.js --post                   actually posts
//   node answer-reviews.js --location locations/123 one profile only
//   node answer-reviews.js --limit 5                stop after 5
//   node answer-reviews.js --min-stars 5            only 5-star reviews
//
//
// ⚠ IT DOES NOT POST UNLESS YOU TYPE --post
//
// The default is a dry run, every time, with no way to configure that away.
// This script publishes text under a client's business name to the public
// internet and emails their customers. The cost of an accidental run has to
// be zero, and the only reliable way to arrange that is for the dangerous
// behaviour to need an explicit word on the command line.
//
// The cron job will pass --post. A person at a terminal usually should not,
// until they have read a dry run first.
//
//
// ⚠ LOW RATINGS ARE NEVER POSTED AUTOMATICALLY
//
// --min-stars defaults to 4. One- to three-star reviews are drafted and
// listed for you to handle yourself. An angry customer answered by a machine
// is the single most likely way this ends up somewhere embarrassing, and no
// prompt is reliable enough to take that risk unattended.
//
//
// ⚠ WHY IT NEEDS NO DATABASE
//
// Google already knows which reviews have replies. "Unanswered" is read
// fresh every run, so a cycle that dies halfway leaves nothing inconsistent:
// the next run simply sees what is still unanswered. There is no local state
// to drift, and no risk of answering the same review twice.

'use strict';

require('dotenv').config();

const { listAccounts, listLocations, locationId } = require('./utils/googleBusiness/profiles');
const { listReviews, unanswered, stars, hasReply } = require('./utils/googleBusiness/reviews');
const { draftReply } = require('./utils/googleBusiness/draftReply');
const { postReply } = require('./utils/googleBusiness/postReply');

const GAP_MS = 400;
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Minimal flag parsing — no dependency, and the flags are few. */
function options(argv) {
  const has = flag => argv.includes(flag);
  const value = (flag, fallback) => {
    const at = argv.indexOf(flag);
    return at >= 0 && argv[at + 1] ? argv[at + 1] : fallback;
  };

  return {
    post: has('--post'),
    location: value('--location', ''),
    limit: Number(value('--limit', '10')) || 10,
    minStars: Number(value('--min-stars', '4')) || 4,
  };
}

/**
 * Guess the trade from the profile name, for the prompt.
 *
 * Crude on purpose. It only shapes tone, and a wrong guess produces a
 * slightly generic reply rather than a wrong one.
 */
function tradeFor(title) {
  const name = String(title || '').toLowerCase();

  if (/plumb/.test(name)) return 'plumbing company';
  if (/concrete/.test(name)) return 'concrete contractor';
  if (/iglesia|church/.test(name)) return 'church';
  if (/lemon law|lawyer|attorney|law/.test(name)) return 'law firm';
  if (/roof/.test(name)) return 'roofing company';
  if (/hvac|air condition/.test(name)) return 'HVAC company';

  return 'local business';
}

function cityFor(location) {
  const address = location?.storefrontAddress;
  if (!address) return '';

  return [address.locality, address.administrativeArea].filter(Boolean).join(', ');
}

async function targets(wanted) {
  const accounts = await listAccounts();
  const out = [];

  for (const account of accounts) {
    let locations = [];
    try { locations = await listLocations(account.name); } catch (err) { continue; }

    for (const location of locations) {
      const name = locationId(location.name);
      if (wanted && name !== locationId(wanted)) continue;

      out.push({
        name,
        title: String(location.title || '(no title)'),
        trade: tradeFor(location.title),
        city: cityFor(location),
      });
    }
  }

  return out;
}

async function main() {
  const opts = options(process.argv.slice(2));

  console.log(opts.post
    ? '\n⚠️  LIVE — replies will be posted to Google and reviewers emailed.\n'
    : '\nDRY RUN — nothing will be posted. Add --post to publish.\n');

  console.log(`Auto-posting ${opts.minStars}★ and above. Lower ratings are listed for you.`);
  console.log(`Stopping after ${opts.limit}.\n`);

  const places = await targets(opts.location);

  if (!places.length) {
    console.error('❌ No matching profiles. Run check-gbp.js to see what is reachable.\n');
    process.exitCode = 1;
    return;
  }

  let done = 0, posted = 0, held = 0, refused = 0, failed = 0;

  for (const place of places) {
    if (done >= opts.limit) break;

    let listed;

    try {
      listed = await listReviews(place.name);
    } catch (err) {
      console.log(`⚠️  ${place.title}: ${err.message}\n`);
      failed++;
      continue;
    }

    const waiting = unanswered(listed.reviews);
    if (!waiting.length) continue;

    console.log(`\n${place.title} — ${waiting.length} waiting`);
    console.log('─'.repeat(60));

    for (const review of waiting) {
      if (done >= opts.limit) break;

      done++;
      await sleep(GAP_MS);

      const rating = stars(review);
      const who = String(review?.reviewer?.displayName || 'Anonymous');
      const said = String(review.comment || '(rating only)').replace(/\s+/g, ' ').slice(0, 90);

      console.log(`\n  ${'★'.repeat(Math.max(0, rating))}${'☆'.repeat(Math.max(0, 5 - rating))}  ${who}`);
      console.log(`  "${said}"`);

      const draft = await draftReply({
        review,
        businessName: place.title,
        businessType: place.trade,
        city: place.city,
      });

      if (!draft.ok) {
        /* Refused by the safety checks in draftReply, or OpenAI failed. The
         * review is simply left unanswered — the next run will try again. */
        console.log(`  ❌ not usable: ${draft.reason}`);
        refused++;
        continue;
      }

      console.log(`  ↳ ${draft.text}`);

      if (rating < opts.minStars) {
        console.log(`  ⏸  held — ${rating}★ is below ${opts.minStars}★, post this one yourself`);
        held++;
        continue;
      }

      if (!opts.post) {
        console.log('  (dry run — not posted)');
        continue;
      }

      try {
        /* `existing` is passed so postReply can refuse to overwrite a reply
         * that appeared between the list call and now. */
        await postReply({
          location: place.name,
          reviewId: review.reviewId,
          comment: draft.text,
          existing: review,
        });

        console.log('  ✅ posted');
        posted++;
      } catch (err) {
        console.log(`  ❌ post failed: ${err.message}`);
        failed++;
      }
    }
  }

  console.log('\n────────');
  console.log(`${done} reviews looked at.`);
  if (opts.post) console.log(`${posted} posted.`);
  if (held) console.log(`${held} held for you — low ratings.`);
  if (refused) console.log(`${refused} drafts refused by the safety checks.`);
  if (failed) console.log(`${failed} failed.`);

  if (!opts.post && done) {
    console.log('\nNothing was posted. Add --post when the drafts look right.');
  }

  console.log('');
}

/* ⚠ main() runs only when this file is the thing being executed.
 * Without the guard, requiring it from a test would start answering real
 * reviews — a test suite that posts to live profiles. */
if (require.main === module) {
  main().catch((err) => {
    console.error(`\n❌ Unexpected: ${err.stack || err.message}\n`);
    process.exitCode = 1;
  });
}

module.exports = { options, tradeFor, cityFor };
