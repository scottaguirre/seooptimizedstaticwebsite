// answer-reviews.js
//
// Draft replies to unanswered Google reviews, and optionally post them.
//
//   node answer-reviews.js                          DRY RUN — drafts, posts nothing
//   node answer-reviews.js --post                   actually posts
//   node answer-reviews.js --location locations/123 one profile only
//   node answer-reviews.js --limit 5                stop after 5
//   node answer-reviews.js --min-stars 5            only 5-star reviews
//   node answer-reviews.js --max-age-days 0         include reviews of any age
//   node answer-reviews.js --draft-low              also draft the low-star ones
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
// --min-stars defaults to 4. One- to three-star reviews are listed for you
// and nothing else happens to them. An angry customer answered by a machine
// is the single most likely way this ends up somewhere embarrassing, and no
// prompt is reliable enough to take that risk unattended.
//
// They are not even drafted, because a draft nobody posts is an OpenAI call
// repeated on every run for ever. --draft-low asks for one when you want
// something to edit.
//
//
// ⚠ IT ONLY ANSWERS RECENT REVIEWS UNLESS TOLD OTHERWISE
//
// --max-age-days defaults to 30. Profiles are discovered fresh every run,
// so a client added today arrives with their whole history looking
// unanswered — and without this the scheduled job would work through four
// years of it, emailing people who reviewed them in 2022.
//
// Clearing a backlog is a decision; answering this week's reviews is the
// job. Pass --max-age-days 0 when you have actually made that decision.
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
const { listReviews, unanswered, stars, hasReply, withinDays, reviewAgeDays } = require('./utils/googleBusiness/reviews');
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
    draftLow: has('--draft-low'),
    location: value('--location', ''),
    limit: Number(value('--limit', '10')) || 10,
    minStars: Number(value('--min-stars', '4')) || 4,

    /* 0 is meaningful here — "no age limit" — so `|| 30` would silently
     * turn it back into 30 and make the flag impossible to switch off. */
    maxAgeDays: (() => {
      const raw = value('--max-age-days', '30');
      const n = Number(raw);
      return Number.isFinite(n) && n >= 0 ? n : 30;
    })(),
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
  console.log(opts.maxAgeDays > 0
    ? `Only reviews from the last ${opts.maxAgeDays} days.`
    : 'Reviews of ANY age — this will answer back catalogues.');
  console.log(`Stopping after ${opts.limit}.\n`);

  const places = await targets(opts.location);

  if (!places.length) {
    console.error('❌ No matching profiles. Run check-gbp.js to see what is reachable.\n');
    process.exitCode = 1;
    return;
  }

  let done = 0, posted = 0, held = 0, refused = 0, failed = 0, skippedOld = 0;

  /* ⚠ ONE SET FOR THE WHOLE RUN, NOT PER PROFILE.
   *
   * Repetition is only visible across replies, and a reader scrolling one
   * profile sees them in a column. Resetting this per profile would let the
   * same stock opening reappear on every profile — eighteen identical-looking
   * replies is exactly what this exists to stop, and it does not become
   * acceptable by being spread over two businesses. */
  const usedOpenings = new Set();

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

    const allWaiting = unanswered(listed.reviews);
    const waiting = allWaiting.filter(r => withinDays(r, opts.maxAgeDays));
    const tooOld = allWaiting.length - waiting.length;

    if (tooOld) skippedOld += tooOld;
    if (!waiting.length) continue;

    console.log(`\n${place.title} — ${waiting.length} waiting`
      + (tooOld ? ` (${tooOld} older than ${opts.maxAgeDays} days, left alone)` : ''));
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

      /* ⚠ THE RATING IS CHECKED BEFORE ANYTHING IS DRAFTED.
       *
       * It used to draft first and hold afterwards, which meant every
       * low-star review was rewritten on every single run — nine of them,
       * every four hours, for ever — paying OpenAI each time for text
       * nobody was going to post. Nothing records that you have already
       * seen one, so there was no point at which it stopped.
       *
       * Pass --draft-low when you actually want a starting point to edit. */
      if (rating < opts.minStars) {
        console.log(`  ⏸  held — ${rating}★ is below ${opts.minStars}★, write this one yourself`);

        if (!opts.draftLow) {
          held++;
          continue;
        }
      }

      const draft = await draftReply({
        review,
        businessName: place.title,
        businessType: place.trade,
        city: place.city,
        usedOpenings,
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
        /* Only reachable with --draft-low: the draft is printed for you to
         * copy, and still never posted. */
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
  if (held) {
    console.log(`${held} held for you — low ratings.`);
    if (!opts.draftLow) console.log('   Add --draft-low if you want a draft to work from.');
  }
  if (refused) console.log(`${refused} drafts refused by the safety checks.`);

  if (skippedOld) {
    console.log(`${skippedOld} older than ${opts.maxAgeDays} days — left alone.`);
    console.log('   Use --max-age-days 0 to work through those deliberately.');
  }
  /* Every accepted draft adds exactly one opening to the set, and the set
   * rejects duplicates — so this count equals the number of usable drafts,
   * and seeing it match is the evidence that no two shared an opening. */
  if (usedOpenings.size) {
    console.log(`${usedOpenings.size} replies, ${usedOpenings.size} different openings.`);
  }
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
