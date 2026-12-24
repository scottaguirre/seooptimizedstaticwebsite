// utils/googleBusiness/postReply.js
//
// ⚠ THIS IS THE ONLY FILE IN THE PROJECT THAT WRITES TO A LIVE GOOGLE
//   BUSINESS PROFILE. Everything else reads.
//
// It is deliberately small, and it is deliberately separate from the file
// that drafts replies, so that the code which can change what a client's
// customers see fits on one screen and can be read in full before it is
// trusted.
//
//
// WHAT POSTING A REPLY ACTUALLY DOES
//
//   - It emails the reviewer. A reply is not a quiet edit; the person who
//     left the review is notified. For an old review that is a message out
//     of the blue.
//   - It REPLACES any existing reply. Google: "If a reply already exists,
//     the new reply replaces it." There is one reply per review, not a
//     thread, so posting over an existing reply destroys it with no undo.
//     `postReply` refuses to do that unless explicitly told to — see below.
//   - It goes through moderation AFTER posting, and the response does not
//     say whether it passed. The state (PENDING / APPROVED / REJECTED) only
//     shows up on a later read.
//
//
// ⚠ UNVERIFIED LOCATIONS RETURN 404, NOT A CLEAR ERROR
//
// Google returns NOT_FOUND for updateReply on an unverified location — the
// same thing it returns for a review id that does not exist. So a 404 here
// means "no such review" OR "this location is not verified", and the error
// below says both rather than sending you to look for a bug in the id.

'use strict';

const { googleRequest, locationId } = require('./profiles');
const { REVIEWS_API } = require('./reviews');

/* Google's documented ceiling. draftReply caps far below this; the check is
 * here because this file must be safe on its own terms, whatever calls it. */
const MAX_COMMENT = 4096;

/**
 * Post (or replace) the reply to one review.
 *
 * @param {object} opts
 * @param {string} opts.location    either spelling; reduced to 'locations/{id}'
 * @param {string} opts.reviewId
 * @param {string} opts.comment
 * @param {boolean} [opts.replaceExisting]  must be true to overwrite a reply
 * @param {object}  [opts.existing]         the review as read, if known
 *
 * @returns {Promise<object>} the ReviewReply Google returns
 */
async function postReply({ location, reviewId, comment, replaceExisting = false, existing = null }) {
  const name = locationId(location);
  const id = String(reviewId || '').trim();
  const text = String(comment == null ? '' : comment).trim();

  if (!name) throw new Error(`postReply needs a location name, got '${location}'`);
  if (!id) throw new Error('postReply needs a reviewId');
  if (!text) throw new Error('postReply will not post an empty reply');

  if (text.length > MAX_COMMENT) {
    throw new Error(`the reply is ${text.length} characters, over Google's ${MAX_COMMENT} limit`);
  }

  /* ⚠ THE GUARD AGAINST SILENTLY DESTROYING A HUMAN-WRITTEN REPLY.
   *
   * 132 of these reviews already have replies that somebody wrote by hand.
   * A bug in the "which ones are unanswered" logic would, without this,
   * quietly overwrite them one by one with generated text and there would be
   * no copy of the originals anywhere. Overwriting has to be asked for. */
  if (existing && existing.reviewReply && existing.reviewReply.comment && !replaceExisting) {
    throw new Error(
      `review ${id} already has a reply and replaceExisting was not set — ` +
      'posting would destroy the existing one, which cannot be undone'
    );
  }

  const url = `${REVIEWS_API}/${name}/reviews/${encodeURIComponent(id)}/reply`;

  try {
    return await googleRequest(url, { method: 'PATCH', body: { comment: text } });
  } catch (err) {
    if (404 === err.status) {
      err.message =
        `${err.message} — a 404 here means either no such review, or that ` +
        `${name} is not a verified location (replies are impossible until it is)`;
    }
    throw err;
  }
}

module.exports = { postReply, MAX_COMMENT };
