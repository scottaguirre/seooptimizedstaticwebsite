// utils/leadScout/runScout.js
//
// The Lead Scout pipeline: search, collapse, scan, grade, filter, name the
// owner. Everything between "a city and a trade" and "a list of leads".
//
//   const { runScout } = require('./runScout');
//   const out = await runScout({ cities: ['Houston,Texas,United States'],
//                                trades: ['eye doctor'], depth: 40 });
//
// WHY IT LEFT tools/lead-scout.js — 6 December. Edwin wants this on a screen
// in the app: *"a screen on threecomets that lets me enter the city,
// businesses type and return the ugly/outdated websites"*. A screen cannot
// shell out to a CLI, so the pipeline has to be callable.
//
//     THE ALTERNATIVE WAS A SECOND COPY, and a second copy of this
//     particular code is a second set of answers to "is this a lead".
//     The CLI and the screen would agree on the day they were written and
//     never again.
//
// WHAT STAYED IN THE CLI: argument parsing, the CSV and HTML files, and the
// console format. This module decides; that one presents.
//
//
// IT PRINTS THROUGH INJECTED WRITERS, WHICH LOOKS ODD AND IS DELIBERATE
//
// `line` and `write` default to console.log and process.stdout.write, so the
// CLI gets byte-identical output to before the move — that was the one thing
// most likely to break silently in this refactor, and it is asserted in
// test-lead-scout.js.
//
// A job passes its own pair and gets the same narration in a log the screen
// can poll. Progress that only exists as console output is progress nobody
// in a browser can see.

'use strict';

const { searchMaps } = require('./mapsSearch');
const { scanSite, setWarningSink } = require('./scanSite');
const { siteKey, isChain } = require('./chains');
const { judgeDesign } = require('./judgeDesign');
const { findOwner } = require('./findOwner');

/** Politeness. These are small practices on shared hosting. */
const GAP_MS = 700;

const sleep = ms => new Promise(r => setTimeout(r, ms));

/** The trades a run covers when it is not told. */
const TRADES = ['chiropractor', 'physical therapist', 'eye doctor'];

/* THE DEFAULTS LIVE HERE, NOT IN parseArgs(). The CLI had them, and a screen
 * that invented its own would be the second set of answers this file exists
 * to prevent. parseArgs now supplies only what the user typed. */
const DEFAULTS = {
  cities: [],
  trades: TRADES,
  depth: 40,
  minScore: 0,
  look: 6,
  keepChains: false,
  judge: true,
  owner: true,
};

/**
 * @param {object}   options            merged over DEFAULTS
 * @param {string}   [options.shotDir]  where screenshots go; none without it
 * @param {function} [options.line]     a whole line of narration
 * @param {function} [options.write]    a partial line, for progress
 *
 * @returns {Promise<{leads, noSite, audit, stats}>}
 *
 * THROWS ONLY when nothing could be attempted: no credentials, or every
 * search failed. A run that reached the sites and found nothing returns an
 * empty list, because that is an answer.
 */
async function runScout(options = {}) {
  const opt = { ...DEFAULTS, ...options };

  const line = opt.line || console.log;

  /* THE BROWSER WARNING GOES WHEREVER THIS RUN'S OUTPUT GOES — 6 December.
   * In the tool that is the terminal; in the app it is the run's progress,
   * which is the page somebody is watching. See the note beside
   * setWarningSink in scanSite.js for the run this was written after. */
  setWarningSink(line);
  const write = opt.write || (s => process.stdout.write(s));
  const shotDir = opt.shotDir || null;

  /* CREDENTIALS ARE CHECKED BEFORE ANYTHING RUNS, NOT PER SEARCH.
     Caught per search, a missing login printed "FAILED" six times and then
     an empty report — which reads exactly like "there are no dated
     chiropractor sites in Austin". A check that cannot run must not look
     like a check that found nothing. */
  if (!process.env.DATAFORSEO_LOGIN || !process.env.DATAFORSEO_PASSWORD) {
    throw new Error(
      'DATAFORSEO_LOGIN / DATAFORSEO_PASSWORD are not set, so no search can run. ' +
      'They are the same credentials keyword research uses — load your .env, ' +
      'or run with them in front of the command.'
    );
  }

  // ---- 1. discovery ----
  const seen = new Set();
  const found = [];
  let costUsd = 0;
  let searches = 0, failedSearches = 0;

  for (const city of opt.cities) {
    for (const trade of opt.trades) {
      write(`  searching: ${trade} in ${city} ... `);
      searches++;

      let res;
      try {
        res = await searchMaps({ keyword: trade, location: city, depth: opt.depth });
      } catch (err) {
        failedSearches++;
        line(`FAILED — ${err.message}`);
        continue;
      }

      costUsd += res.costUsd;

      // THE SAME PRACTICE APPEARS UNDER SEVERAL TRADES. A clinic listed as
      // both "chiropractor" and "physical therapist" is one lead, not two,
      // and place_id is the only identifier that survives a renamed site.
      const fresh = res.businesses.filter(b => {
        const key = b.placeId || b.url || b.title;
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });

      for (const b of fresh) found.push({ ...b, trade, city });
      line(`${res.businesses.length} listed, ${fresh.length} new`);
    }
  }

  /* EVERY SEARCH FAILING IS NOT AN EMPTY RESULT. Writing a 0-lead report
     here would say "nothing matched" about a run that never asked. */
  if (failedSearches === searches) {
    throw new Error(
      `all ${searches} search(es) failed — see the messages above. No report ` +
      `was written, because an empty one would read as "no leads here".`
    );
  }

  if (failedSearches) {
    line(`\n  ${failedSearches} of ${searches} searches failed; the report covers the rest.`);
  }

  /* ---- one row per WEBSITE ----
     place_id made every branch its own lead, so h2health.com was scanned
     three times and reported three times. A multi-location LOCAL practice
     is still a good lead, so the listings are collapsed rather than
     discarded and the count is carried through to the report. */
  /* EVERY DISCOVERED LISTING AND WHAT BECAME OF IT — 5 December.
   *
   * WHY: Edwin is comparing this tool's discovery against a commercial Maps
   * scraper and wants to see where the two lists disagree. The HTML report
   * cannot answer that — it holds only the rows that survived four filters,
   * so a business missing from it was either never found, or found and
   * dropped as a chain, or found and dropped for having no email on the
   * page. Those are completely different verdicts on the scraper.
   *
   *     A REPORT OF WHAT PASSED CANNOT SAY WHY SOMETHING IS ABSENT.
   *
   * So every listing gets a row with an `outcome`, written to found.csv
   * beside the report. The run itself is unchanged; this only records it. */
  const audit = [];

  /** Append a row and hand it back, so a later stage can amend its outcome. */
  const push = (row) => { audit.push(row); return row; };

  const note = (b, outcome, detail = '') => push({
    name: b.title || '',
    trade: b.trade || '',
    city: b.city || '',
    website: b.url || '',
    domain: b.domain || '',
    phone: b.phone || '',
    address: b.address || '',
    rating: (null === b.rating || undefined === b.rating) ? '' : b.rating,
    votes: (null === b.votes || undefined === b.votes) ? '' : b.votes,
    placeId: b.placeId || '',
    /* THE ADDRESS, since 5 December. Filled in by the scan, so it is blank
       on every row the scan never reached — a chain, a duplicate, a listing
       with no website. See findEmail.js for the rule this replaced. */
    email: '',
    emailPage: '',
    owner: '',
    score: '',
    outcome,
    detail,
  });

  const bySite = new Map();
  let chainsDropped = 0;

  /* THE PRACTICES WITH NO WEBSITE AT ALL — kept from 5 December.
   *
   * The header of this file calls them "a different (easier) pitch" and
   * drops them, because they "fail the email condition by definition".
   * Both halves are true and the conclusion was wrong: there is no page to
   * scan, screenshot or scrape an email from, but Maps handed over a NAME,
   * a PHONE NUMBER and an ADDRESS, and that is a call list.
   *
   * WHY IT MATTERS MORE THAN IT DID. A run over 77 Austin sites found not
   * one that was technically behind — the dated-website market is close to
   * gone, so the one bucket with real supply left is the practices that
   * never had a website. Throwing it away was throwing away the best part.
   *
   *     A LEAD YOU CANNOT EMAIL IS NOT A LEAD YOU CANNOT SELL TO.
   *
   * They are listed SEPARATELY, not merged into the ranked leads: nothing
   * about them can be ranked, there is no screenshot and no evidence
   * paragraph, and a row with eight empty fields sitting among graded ones
   * reads as a bug. */
  const noSite = [];

  for (const b of found) {
    if (!b.url) { note(b, 'no-website'); noSite.push(b); continue; }

    if (!opt.keepChains && isChain(b.url)) { chainsDropped++; note(b, 'chain'); continue; }

    const key = siteKey(b.url);
    if (!key) { note(b, 'bad-url'); continue; }

    const seenBefore = bySite.get(key);

    if (seenBefore) {
      seenBefore.locations++;
      note(b, 'duplicate-site', `same site as ${seenBefore.title}`);
      continue;
    }

    bySite.set(key, { ...b, siteKey: key, locations: 1 });
  }

  const withSite = [...bySite.values()];
  const collapsed = found.filter(b => b.url).length - withSite.length - chainsDropped;

  line(`\n  ${found.length} practices, ${withSite.length} distinct website(s) to scan` +
              `\n  (${chainsDropped} chain listing(s) dropped, ${collapsed} duplicate listing(s) collapsed)\n`);

  // ---- 2. scan ----
  const leads = [];
  const dropped = { unreachable: 0, noEmail: 0, decentSite: 0 };

  for (const [i, b] of withSite.entries()) {
    write(`  [${i + 1}/${withSite.length}] ${b.domain || b.url} ... `);

    const scan = await scanSite(b.url, { shotDir });
    await sleep(GAP_MS);

    /* THE AUDIT ROW CARRIES THE SCORE WHERE THERE IS ONE. "below --min" is
     * only readable next to the number it was below — that pairing is what
     * says whether the floor is set sensibly, which is the other question
     * this file is being asked this week. */
    if (!scan.reachable) {
      dropped.unreachable++;
      note(b, 'unreachable', scan.error || '');
      line(`unreachable (${scan.error})`);
      continue;
    }

    if (!scan.hasEmail) {
      dropped.noEmail++;
      note(b, 'no-email');
      line('no email on the site — skipped');
      continue;
    }

    if (scan.score < opt.minScore) {
      dropped.decentSite++;
      note(b, 'below-min', `scored ${scan.score}, floor is ${opt.minScore}`).score = scan.score;
      line(`below --min (${scan.score})`);
      continue;
    }

    /* THE ROW IS KEPT, NOT JUST WRITTEN. The look filter further down may
     * still drop this lead, and when it does it has to CHANGE this row
     * rather than add a second one — otherwise found.csv reports the same
     * business twice with two different outcomes, which is worse than not
     * reporting it at all. */
    const row = note(b, 'lead');
    row.score = scan.score;
    row.email = scan.email || '';
    row.emailPage = scan.emailPage || '';

    leads.push({ ...b, ...scan, auditRow: row });
    line(`LEAD — ${scan.score}/${scan.max}`);
  }

  /* ---- the vision pass ----
     THE FACTUAL SCORE NO LONGER SORTS THE LIST, and that is the point of
     this change. A run over 77 Austin practices found not one site missing
     a viewport tag: the markup signals cannot separate "generic template"
     from "good", because the difference is not in the markup. So the
     screenshots are graded and THAT is the sort key; scoreSite's reasons
     stay on as the evidence for the email. */
  let judged = 0, unjudged = 0, promptTokens = 0, completionTokens = 0;

  if (opt.judge && leads.length) {
    line(`\n  judging ${leads.length} screenshot(s)...`);

    for (const lead of leads) {
      if (!lead.desktopShot) { unjudged++; continue; }

      const verdict = await judgeDesign({
        desktopShot: lead.desktopShot,
        mobileShot: lead.shot,
        businessName: lead.title,
        trade: lead.trade,
      });

      if (!verdict || verdict.error) {
        unjudged++;
        line(`    ${lead.siteKey}: could not judge${verdict ? ` — ${verdict.error}` : ''}`);
        continue;
      }

      lead.design = verdict;
      judged++;
      promptTokens += verdict.usage?.prompt_tokens || 0;
      completionTokens += verdict.usage?.completion_tokens || 0;

      line(`    ${String(verdict.score).padStart(2)}/10  ${lead.siteKey}  (${verdict.era})`);
    }
  }

  /* ---- the look filter ----
   *
   * EDWIN, 5 DECEMBER: *"the problem is it looks good, owners care more
   * about how it looks"*, about a practice whose site was built on Wix with
   * `/copy-of-sports-rehab` in its own navigation and a clinician's name
   * misspelled — and which nonetheless looks perfectly tidy on screen.
   *
   * He is right, and the tool already half knew it. The note above says the
   * screenshots are graded because "the markup signals cannot separate
   * generic template from good". But the grade was only ever used to SORT:
   * a site the model called "current and considered" still reached the
   * report, just lower down.
   *
   *     A QUALIFIER THAT ONLY CHANGES THE ORDER IS NOT A QUALIFIER.
   *
   * So the grade now drops. scoreSite's facts go back to being what the
   * header of this file always claimed they were — the EVIDENCE for the
   * email, once the look has decided there is one to send.
   *
   * AN UNJUDGED SITE IS KEPT, which is the same rule the sort below uses
   * and for the same reason: a site nobody looked at is not a site that
   * passed. Dropping it here would silently delete every lead on a run
   * where the vision model was unreachable.
   *
   * THE ROW IS AMENDED, NOT APPENDED. See note() above. */
  let lookedFine = 0;

  /* ⚠ A FILTER THAT CANNOT RUN MUST SAY SO — 5 December.
   *
   * Edwin, on the third good-looking site in a row: *"it keeps sending good
   * looking websites"*. It did, and every part of the chain was behaving as
   * written:
   *
   *   Playwright is optional and not in package.json
   *     -> render() returns no screenshot
   *       -> judgeDesign is never called, the lead is `unjudged`
   *         -> the look filter KEEPS unjudged leads, on purpose
   *           -> nothing is ever dropped and the report looks normal
   *
   * Each step is defensible and the result is a qualifier that silently
   * does nothing. The run printed "0 judged" in a summary line nobody reads
   * and handed over a full list of leads, which is the shape of answer that
   * gets trusted.
   *
   *     A CHECK THAT CANNOT RUN MUST NOT LOOK LIKE A CHECK THAT PASSED.
   *
   * The same sentence is in the credentials guard at the top of this file,
   * for the same reason. */
  if (opt.look > 0 && leads.length && !judged) {
    line(`\n  ⚠ --look ${opt.look} did NOTHING: not one screenshot was graded, so`
      + `\n    every site below qualified on its markup alone.`
      + (opt.judge
        ? '\n    Almost always: Playwright is not installed, so there are no'
          + '\n    screenshots to grade. Fix with:  npx playwright install chromium'
        : '\n    You passed --no-judge, which turns the vision pass off.'));
  } else if (opt.look > 0 && unjudged) {
    line(`\n  ⚠ ${unjudged} lead(s) could not be graded and were KEPT rather than `
      + 'dropped.\n    A site nobody looked at is not a site that passed.');
  }

  if (opt.look > 0) {
    const kept = [];

    for (const lead of leads) {
      const design = lead.design ? lead.design.score : null;

      if (null !== design && design < opt.look) {
        lookedFine++;

        if (lead.auditRow) {
          lead.auditRow.outcome = 'looks-fine';
          lead.auditRow.detail = `design ${design}/10`
            + (lead.design.era ? ` — ${lead.design.era}` : '')
            + `, floor is ${opt.look}`;
        }

        continue;
      }

      kept.push(lead);
    }

    if (lookedFine) {
      line(`\n  ${lookedFine} lead(s) dropped for looking current `
        + `(design under ${opt.look}).`);
    }

    leads.length = 0;
    leads.push(...kept);
  }

  /* ---- the owner pass ----
   *
   * AFTER THE LOOK FILTER, so it runs on the four leads that survived
   * rather than the thirty-six that were scanned. Same reasoning as the
   * vision pass: a model call on a practice nobody will email is a model
   * call for nothing.
   *
   * A MISS IS A BLANK CELL, NOT A FAILED RUN. findOwner never throws, and
   * it discards any name it cannot find verbatim on the page it read — see
   * the header of findOwner.js for why a wrong owner is worse than none. */
  let owners = 0, ownersMissed = 0;

  if (opt.owner && leads.length) {
    line(`\n  looking up ${leads.length} owner(s)...`);

    for (const lead of leads) {
      const who = await findOwner(lead.finalUrl || lead.url);

      lead.owner = who.name || '';
      lead.ownerPage = who.page || '';

      if (who.name) {
        owners++;
        line(`    ${who.name}  —  ${lead.siteKey}`);
      } else {
        ownersMissed++;
        line(`    (none)  —  ${lead.siteKey}${who.error ? `  [${who.error}]` : ''}`);
      }

      if (lead.auditRow) lead.auditRow.owner = lead.owner;
    }
  }

  /* Judged sites first, worst-looking at the top. Unjudged ones fall to the
     bottom on their factual score rather than being silently scored 0 —
     a site nobody looked at is not a site that passed. */
  leads.sort((a, b) => {
    const ad = a.design ? a.design.score : -1;
    const bd = b.design ? b.design.score : -1;
    if (ad !== bd) return bd - ad;
    return b.score - a.score;
  });

  return {
    leads,
    noSite,
    audit,
    stats: {
      costUsd,
      searches,
      failedSearches,
      found: found.length,
      scanned: withSite.length,
      chainsDropped,
      collapsed,
      dropped,
      judged,
      unjudged,
      lookedFine,
      owners,
      ownersMissed,
      promptTokens,
      completionTokens,
    },
  };
}

module.exports = { runScout, DEFAULTS, TRADES, GAP_MS };
