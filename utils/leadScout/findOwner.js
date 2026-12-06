// utils/leadScout/findOwner.js
//
// Who owns this practice? Asked of its own About page.
//
//   const { findOwner } = require('./findOwner');
//   await findOwner('https://austinspine.com/');
//   // -> { name: 'Dr. Elena Ruiz', page: '…/our-team', how: 'about' }
//
// WHY THIS EXISTS — Edwin, 5 December, listing what the final CSV has to
// carry: *"the url, business name, email, phone number, business owner
// name, address"*. Five of the six were already there. This is the sixth,
// and it is the only one that is not simply read off a field.
//
// WHERE THE OTHERS COME FROM, so the difference is clear. Name, phone and
// address are structured fields in the Maps response. The email is a
// pattern match. An owner's name is neither: it is a person's name sitting
// in a paragraph of prose, next to the names of five other clinicians, and
// telling the owner from the staff takes reading.
//
//
// THE FAILURE THIS FILE IS BUILT AROUND
//
// A model asked "who owns this practice" will answer. It will answer for a
// page listing eight therapists and no owner, it will answer for a 404, and
// the answer will be a plausible American name.
//
//     A WRONG OWNER NAME IS WORSE THAN NO OWNER NAME. An empty column is a
//     thing you notice. "Dear Dr. Mitchell" to a practice with no Mitchell
//     in it is the email landing wrong, and there is no second first
//     impression.
//
// So the answer is CHECKED AGAINST THE PAGE before it is believed: the name
// the model returns has to appear, verbatim, in the text the model was
// shown. A name that does not is discarded and the field stays empty. That
// one rule turns a confident guess into a quotation.
//
// AND IT RUNS ON QUALIFIED LEADS ONLY, after the look filter, for the same
// reason the vision pass does: four model calls on a San Antonio run rather
// than thirty-six, and the thirty-two it skips were never going to be
// emailed.

'use strict';

const { getOpenAI } = require('../openaiClient');
const { withRetry } = require('../withRetry');
const { parseModelJson } = require('../parseModelJson');
const { visibleOnly } = require('./findEmail');
const { getPage } = require('./scanSite');

/* The project's text model, as utils/generateContactContent.js and a dozen
 * others call it. One known-good path rather than a second opinion about
 * which model is available. */
const MODEL = 'gpt-5.6-terra';

/* WHERE AN OWNER IS NAMED, in the order worth trying. `/about` comes before
 * `/our-team`: an About page tends to say "founded by", where a team page
 * is a grid of equals with no indication which one signs the cheques. The
 * homepage is last because it names an owner only on the smallest sites —
 * which are also the ones where it is most likely to be right. */
const ABOUT_PATHS = [
  '/about', '/about-us', '/our-story', '/meet-the-team', '/our-team',
  '/team', '/staff', '/providers', '/our-doctors', '/doctors',
];

/** Enough of a page to hold a bio; short enough not to pay for a menu twice. */
const MAX_CHARS = 6000;

/**
 * The visible words of a page, collapsed.
 *
 * visibleOnly() IS BORROWED FROM findEmail, deliberately. It already blanks
 * script, style and comment regions, and a second implementation of "what
 * can a visitor read" is a second thing to keep in step.
 */
function readable(html) {
  return visibleOnly(String(html || ''))
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_CHARS);
}

/**
 * Whether a name the model returned is actually on the page.
 *
 * COMPARED LOOSELY ON PURPOSE. The model writes "Dr. Elena Ruiz" where the
 * page says "Elena Ruiz, PT, DPT" — the same person, and refusing that
 * would discard most correct answers. So the check is that every WORD of
 * the name that is not a title appears in the text.
 *
 * TITLES ARE STRIPPED BEFORE COMPARING, because "Dr." is the one word the
 * model adds that the page often does not have.
 */
const TITLES = /^(dr|doctor|mr|mrs|ms|miss|prof|professor|dds|dmd|md|pt|dpt|owner|founder)\.?$/i;

function appearsOnPage(name, text) {
  const haystack = text.toLowerCase();

  const words = String(name || '')
    .split(/[\s,]+/)
    .map(w => w.replace(/[^\p{L}'-]/gu, ''))
    .filter(w => w.length > 1 && !TITLES.test(w));

  /* A ONE-WORD NAME IS NOT A NAME. "Smith" appears on a page about
   * Smithfield Road, and a single common word matching proves nothing. */
  if (words.length < 2) return false;

  return words.every(w => haystack.includes(w.toLowerCase()));
}

const PROMPT = `
You are reading the visible text of a local business's own website.

Name the OWNER, FOUNDER or PRINCIPAL of the business — the person who runs
it, not every member of staff.

Rules:
- The name must appear in the text below, word for word. Do not infer a name
  from the business name, a domain, or an email address.
- If the text lists several clinicians with no indication which one owns or
  founded the practice, answer null. A guess is worse than nothing here.
- If no person is named at all, answer null.

Answer with JSON and nothing else:

{ "name": "the person's name, or null", "evidence": "the phrase that says so, or null" }
`.trim();

/**
 * @param {string} baseUrl   the site's own final URL
 * @param {object} [deps]
 * @returns {Promise<{name: string, page: string|null, evidence: string, error: string}>}
 *
 * NEVER THROWS. An owner is the least important of the six columns and the
 * most likely to fail; a run must not die because one practice's About page
 * timed out.
 */
async function findOwner(baseUrl, { fetchImpl = fetch, openai = getOpenAI } = {}) {
  const empty = { name: '', page: null, evidence: '', error: '' };

  let root;
  try {
    root = new URL('.', baseUrl).href;
  } catch {
    return { ...empty, error: 'bad url' };
  }

  /* THE PAGES ARE TRIED IN ORDER AND THE FIRST READABLE ONE WINS — one
   * model call per practice, not nine. A site with both /about and /team
   * gets its About page read, which is the one more likely to say who
   * founded it. */
  for (const suffix of ABOUT_PATHS) {
    let page;

    try {
      page = await getPage(new URL(suffix.replace(/^\//, ''), root).href, { fetchImpl });
    } catch {
      continue;
    }

    if (!page.ok) continue;

    const text = readable(page.html);

    /* A NAVIGATION BAR IS NOT AN ABOUT PAGE. Under 400 characters of visible
     * text is a redirect stub or a page that never loaded its content, and
     * sending it costs a call to be told null. */
    if (text.length < 400) continue;

    let answer;

    try {
      const response = await withRetry(() => openai().responses.create({
        model: MODEL,
        input: `${PROMPT}\n\n---\n\n${text}`,
        reasoning: { effort: 'low' },
        text: { verbosity: 'low' },
      }), { label: 'lead-scout owner' });

      answer = parseModelJson(String(response.output_text || '').trim(),
        { expect: 'object', label: 'owner' });
    } catch (err) {
      return { ...empty, page: page.finalUrl, error: err.message };
    }

    if (!answer.ok) return { ...empty, page: page.finalUrl, error: 'unparseable answer' };

    const name = String((answer.data && answer.data.name) || '').trim();

    if (!name || 'null' === name.toLowerCase()) return { ...empty, page: page.finalUrl };

    /* ⚠ THE CHECK THE FILE EXISTS FOR. See the header: a name that is not
     * on the page is a name the model wrote, and it is discarded. */
    if (!appearsOnPage(name, text)) {
      return { ...empty, page: page.finalUrl, error: `"${name}" is not on the page` };
    }

    return {
      name,
      page: page.finalUrl,
      evidence: String((answer.data && answer.data.evidence) || '').trim().slice(0, 200),
      error: '',
    };
  }

  return { ...empty, error: 'no about page' };
}

module.exports = { findOwner, appearsOnPage, readable, ABOUT_PATHS, MODEL };
