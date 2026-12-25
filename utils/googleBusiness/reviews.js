// utils/googleBusiness/reviews.js
//
// Read reviews for a Google Business Profile.
//
// READ-ONLY, DELIBERATELY. There is no reply function in this file yet. The
// point of this step is to see what the API actually returns before anything
// is written back to a live profile that customers can see.
//
//
// ⚠ THIS IS A THIRD API, ON A THIRD HOSTNAME, WITH A THIRD NAME FORMAT
//
//   accounts    mybusinessaccountmanagement.googleapis.com   accounts/{a}
//   locations   mybusinessbusinessinformation.googleapis.com accounts/{a}/locations/{l}
//   reviews     businessprofilereviews.googleapis.com        locations/{l}
//
// Reviews uses the BARE location name — no account prefix. Passing the long
// form gives a 404 that reads exactly like a permissions failure, which is a
// genuinely nasty hour to spend. `locationId()` in profiles.js exists for
// this, and every function here runs its input through it.
//
//
// ⚠ AN UNVERIFIED LOCATION RETURNS AN EMPTY LIST, NOT AN ERROR
//
// Google: "Reviews and replies are only available for verified locations."
// For an unverified one, `list` returns an empty array with totalSize 0 — a
// perfectly successful-looking reply that is indistinguishable from a real
// business that nobody has reviewed. (get and updateReply return NOT_FOUND;
// deleteReply returns FAILED_PRECONDITION.)
//
// So "0 reviews" NEVER means "no reviews" on its own. It means either no
// reviews or no verification, and the only way to tell them apart is to look
// at the profile. `looksUnverified()` below exists to make the report say
// that out loud instead of quietly implying the business has no reviews.
//
//
// ⚠ starRating IS TYPED AS AN INTEGER HERE, BUT WAS AN ENUM IN v4
//
// The v1alpha reference types `starRating` as an integer and shows `5`. The
// older v4 API returned the strings FIVE, FOUR, THREE, TWO, ONE, and plenty
// of live code and documentation still shows those. Since v1alpha is alpha,
// and since getting this wrong silently turns every rating into NaN, `stars()`
// accepts both and returns a number either way.

'use strict';

const { googleGet, locationId } = require('./profiles');

const REVIEWS_API = 'https://businessprofilereviews.googleapis.com/v1alpha';

/* Google's stated ceiling is 50 per page. Asking for more is an error. */
const PAGE_SIZE = 50;

/* Same runaway guard as profiles.js: a repeated pageToken must not loop. */
const MAX_PAGES = 40;

/** The v4 spellings, still seen in the wild. See the header. */
const WORD_RATINGS = {
  STAR_RATING_UNSPECIFIED: 0,
  ONE: 1,
  TWO: 2,
  THREE: 3,
  FOUR: 4,
  FIVE: 5,
};

/**
 * A review's rating as a number, whichever spelling Google used.
 *
 * @returns {number} 1-5, or 0 when it is missing or unrecognised
 */
function stars(review) {
  const raw = review?.starRating;

  if ('number' === typeof raw) {
    return Number.isFinite(raw) ? raw : 0;
  }

  const text = String(raw == null ? '' : raw).trim().toUpperCase();

  if (Object.prototype.hasOwnProperty.call(WORD_RATINGS, text)) {
    return WORD_RATINGS[text];
  }

  /* A numeric string ('5'). Not documented, but cheap to survive. */
  const parsed = Number(text);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/** Has the owner already replied? */
function hasReply(review) {
  const comment = review?.reviewReply?.comment;
  return Boolean(String(comment == null ? '' : comment).trim());
}

/**
 * The reply's moderation state, when there is a reply.
 *
 * Google moderates replies after they are posted and does not report the
 * outcome in the response to posting them — the state only shows up on a
 * later read. STATE_UNSPECIFIED, PENDING, REJECTED, APPROVED.
 */
function replyState(review) {
  return String(review?.reviewReply?.reviewReplyState || '').trim();
}

/** Reviews with no reply yet — the work list. */
function unanswered(reviews) {
  return (Array.isArray(reviews) ? reviews : []).filter(r => !hasReply(r));
}

/** Replies Google moderated and threw out. They need rewriting, not retrying. */
function rejected(reviews) {
  return (Array.isArray(reviews) ? reviews : []).filter(r => 'REJECTED' === replyState(r));
}

/**
 * Walk the paginated reviews endpoint.
 *
 * @param {string} location  either spelling; reduced to 'locations/{id}'
 * @param {object} [opts]
 * @param {string} [opts.orderBy]  'updateTime desc' (default), 'rating', 'rating desc'
 * @param {number} [opts.max]      stop after roughly this many
 * @returns {Promise<{reviews: Array, totalSize: number}>}
 */
async function listReviews(location, { orderBy = 'updateTime desc', max = Infinity } = {}) {
  const name = locationId(location);

  if (!name) {
    throw new Error(`listReviews needs a location name, got '${location}'`);
  }

  const base = `${REVIEWS_API}/${name}/reviews` +
    `?pageSize=${PAGE_SIZE}&orderBy=${encodeURIComponent(orderBy)}`;

  const reviews = [];
  const seen = new Set();

  let token = '';
  let totalSize = 0;

  for (let page = 0; page < MAX_PAGES; page++) {
    const url = token ? `${base}&pageToken=${encodeURIComponent(token)}` : base;
    const json = await googleGet(url);

    if (Array.isArray(json.reviews)) reviews.push(...json.reviews);

    /* totalSize is Google's count for the whole location, not this page, so
     * take it from the first reply and leave it alone. */
    if (0 === page) totalSize = Number(json.totalSize) || 0;

    const next = json.nextPageToken;

    if (!next || seen.has(next) || reviews.length >= max) break;

    seen.add(next);
    token = next;
  }

  return { reviews, totalSize };
}

/**
 * Average rating and count, without pulling every review.
 *
 * A separate endpoint — the list response does NOT carry an average.
 *
 * @returns {Promise<{averageRating: number, reviewCount: number}>}
 */
async function reviewSummary(location) {
  const name = locationId(location);

  if (!name) {
    throw new Error(`reviewSummary needs a location name, got '${location}'`);
  }

  const json = await googleGet(`${REVIEWS_API}/${name}/reviewSummary`);

  return {
    averageRating: Number(json.averageRating) || 0,
    reviewCount: Number(json.reviewCount) || 0,
  };
}

/**
 * How many days ago was this review left?
 *
 * @returns {number|null} null when the review carries no usable date
 */
function reviewAgeDays(review, now = Date.now()) {
  const raw = review?.createTime || review?.updateTime || '';
  const at = Date.parse(String(raw));

  if (!Number.isFinite(at)) return null;

  return (now - at) / 86400000;
}

/**
 * Is this review recent enough to answer automatically?
 *
 * ⚠ THE GUARD AGAINST A NEW CLIENT'S BACK CATALOGUE GOING OUT AT ONCE.
 *
 * Every profile this account manages is discovered fresh on each run, which
 * is what makes adding a client require no configuration. It also means a
 * profile added today arrives with its ENTIRE history looking unanswered —
 * eighty reviews from four years ago, which the scheduled job would work
 * through forty at a time, emailing eighty of that client's past customers
 * nobody asked it to contact.
 *
 * Clearing a backlog is a decision a person makes. Answering this week's
 * reviews is the job. `days` of 0 means no limit, for when the decision has
 * actually been made.
 *
 * ⚠ A REVIEW WITH NO DATE IS TREATED AS TOO OLD.
 *
 * Google always sends createTime, so a missing one is already something
 * unexpected — and the safe direction to be wrong in is leaving a review for
 * a person to look at, not posting to a client's public profile on a guess.
 */
function withinDays(review, days, now = Date.now()) {
  const limit = Number(days);

  if (!Number.isFinite(limit) || limit <= 0) return true;

  const age = reviewAgeDays(review, now);

  if (null === age) return false;

  return age <= limit;
}

/**
 * Does this look like an unverified location rather than an unreviewed one?
 *
 * Both produce zeroes. This cannot tell them apart — nothing in the API can —
 * so it returns true for "zeroes, so say something" and the caller is
 * expected to word it as a possibility, not a diagnosis.
 */
function looksUnverified({ totalSize, reviewCount }) {
  return 0 === (Number(totalSize) || 0) && 0 === (Number(reviewCount) || 0);
}

/**
 * The path a reply would be written to. Nothing here uses it yet.
 *
 * Exported now so that the one place that builds this string is the place
 * with the warning about name formats at the top of it.
 */
function replyPath(location, reviewId) {
  const name = locationId(location);
  const id = String(reviewId || '').trim();

  if (!name || !id) return '';

  return `${REVIEWS_API}/${name}/reviews/${encodeURIComponent(id)}/reply`;
}

module.exports = {
  listReviews,
  reviewSummary,
  unanswered,
  rejected,
  hasReply,
  replyState,
  stars,
  reviewAgeDays,
  withinDays,
  looksUnverified,
  replyPath,
  REVIEWS_API,
  PAGE_SIZE,
  MAX_PAGES,
};
