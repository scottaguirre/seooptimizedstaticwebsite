// utils/leadScout/demoServices.js
//
// The service names a demo's nav lists, fetched once per trade and kept.
//
//
// WHY A DEMO NEEDS THEM AT ALL
//
// A one-page sample writes ONE file — runGeneration reads
// `Object.entries(isSample ? {} : pages)`, so the service rows it is handed
// build no pages. They are the NAV, and nothing else:
//
//     buildNavMenu: const href = (realHref) => (isSample ? './' : realHref);
//
// Every service in the menu points back at the one page. That is the whole
// design of a sample, and it is why a sample costs 100 credits against 800.
//
//     SO THE SERVICE NAMES COST NOTHING TO SHOW AND ARE MOST OF WHAT
//     MAKES THE PAGE LOOK LIKE THEIRS.
//
// A plumber reading a demo whose menu says "Water Heater Repair, Drain
// Cleaning, Slab Leak Repair" is reading a page about their business. The
// same page with "Services" in the menu is a template with their name on
// it, and they can tell the difference in about a second.
//
//
// ⚠ WHY THEY ARE STORED AND NOT FETCHED WHEN NEEDED
//
// The demo screen re-previews on every change to the design picker and the
// domain picker. Fetching on demand would mean one OpenAI request per
// click, and — worse — a slightly different list each time, so the nav in
// the preview would not be the nav in the build. A preview that does not
// predict the build is the defect the wizard's review step exists to
// prevent.
//
// Written onto the run, keyed by trade. See the field's own note in
// models/LeadRun.js.
//
//
// WHY A FAILURE HERE IS NOT A FAILURE OF THE SCREEN
//
// suggestServices() is a network call to someone else's service. If it
// fails, the honest outcome is a demo whose nav carries no service links —
// a plainer page, built and published and costing what it was going to
// cost. The alternative is refusing to build anything because a menu could
// not be named, which is a worse trade for everybody.
//
//     SO NOTHING HERE THROWS, AND THE CALLER IS TOLD WHICH TRADES CAME
//     BACK EMPTY SO THE SCREEN CAN SAY SO.
//
// ⚠ AND stubServices() IS NOT THE FALLBACK. It returns a plumber's list for
// every trade — it exists so the test suite can run without an API key, and
// it is labelled as such. An electrician's demo advertising water heater
// repair is worse than one advertising nothing.

'use strict';

const LeadRun = require('../../models/LeadRun');
const { suggestServices } = require('../suggestServices');
/* `{ log }`, NOT THE MODULE. utils/logger.js exports
 * `{ log, logger, LOG_DIR, REDACT }` — taking the whole module gives an
 * object with no .error on it, and the only place that shows up is inside
 * the catch block, where it replaces a network failure with a TypeError. */
const { log } = require('../logger');

/**
 * How many go in the menu.
 *
 * SIX, not twenty. The twenty-item cap in suggestServices is sized for a
 * Rank Fast site where each one becomes a page. Here they are menu items on
 * a single page, and a menu of twenty is a menu nobody reads — it also
 * wraps to three lines on a phone, which is the width this app designs for
 * first.
 */
const NAV_SERVICES = 6;

/** The trade key a lead's services are stored under. */
function tradeKey(trade) {
  return String(trade || '').trim().toLowerCase();
}

/** The distinct trades among these leads, in the order they first appear. */
function tradesOf(leads = []) {
  const out = [];

  for (const lead of Array.isArray(leads) ? leads : []) {
    const key = tradeKey(lead && lead.trade);

    if (key && !out.includes(key)) out.push(key);
  }

  return out;
}

/** What is already stored on a run, as a plain object of clean arrays. */
function storedOn(run) {
  const raw = (run && run.demoServices) || {};
  const out = {};

  for (const [key, value] of Object.entries(raw)) {
    const names = (Array.isArray(value) ? value : [])
      .map(name => String(name || '').trim())
      .filter(Boolean);

    if (names.length) out[tradeKey(key)] = names;
  }

  return out;
}

/**
 * The service names for every trade among these leads.
 *
 * Returns `{ services, fetched, missing }` — the map the caller indexes by
 * trade, the trades that were asked for this time (so a caller can log what
 * it spent), and the trades that came back with nothing.
 *
 * @param {object}   args
 * @param {object}   args.run    the LeadRun; its stored names are read and written
 * @param {object[]} args.leads  the ticked leads, for their trades
 * @param {string}   args.city   where the business is, for the prompt's benefit
 * @param {number}   args.count  how many names per trade
 * @param {object}   args.opts   passed to suggestServices (`stub`, `client`) — tests
 */
async function navServicesFor({ run, leads = [], city = '', count = NAV_SERVICES, opts = {} } = {}) {
  const services = storedOn(run);
  const wanted = tradesOf(leads);
  const fetched = [];
  const missing = [];

  /* ONE CALL PER TRADE THAT IS NOT ALREADY KNOWN, and none at all on the
   * second visit to the screen. Sequential rather than Promise.all: a run
   * normally has one trade, so there is nothing to parallelise, and a
   * rate-limited burst would fail the lot instead of the last one. */
  for (const trade of wanted) {
    if (services[trade] && services[trade].length) continue;

    try {
      const answer = await suggestServices(
        { businessType: trade, location: city },
        { count, ...opts }
      );

      /* ⚠ `{ services, dropped, usage }`, NOT AN ARRAY.
       *
       * The first version of this read the reply as the list itself, which
       * is not a crash: `Array.isArray({})` is false, so every trade came
       * back "missing" and every demo would have had a bare nav, with the
       * screen stating a reason that was not the real one. The names are
       * under `.services`, already cleaned and capped by cleanServices. */
      const clean = (Array.isArray(answer && answer.services) ? answer.services : [])
        .map(name => String((name && name.name) || name || '').trim())
        .filter(Boolean)
        .slice(0, count);

      if (clean.length) {
        services[trade] = clean;
        fetched.push(trade);
      } else {
        missing.push(trade);
      }

    } catch (err) {
      /* LOGGED AND CARRIED ON. See the header: a nav that could not be
       * named is a plainer demo, not a failed screen. */
      log.error('leadScout.demoServices.failed', err, { trade });
      missing.push(trade);
    }
  }

  /* WRITTEN ONLY IF SOMETHING NEW CAME BACK. An update on every preview
   * would touch the row on every click of the design picker. */
  if (fetched.length && run && run._id) {
    try {
      await LeadRun.updateOne({ _id: run._id }, { $set: { demoServices: services } });
    } catch (err) {
      /* The names are still in memory and this preview is still correct;
       * the next visit pays for them again. Not worth failing over. */
      log.error('leadScout.demoServices.notSaved', err, { runId: String(run._id) });
    }
  }

  return { services, fetched, missing };
}

module.exports = {
  navServicesFor,
  tradesOf,
  tradeKey,
  storedOn,
  NAV_SERVICES,
};
