// routes/leadScoutRoute.js
//
// Lead Scout: find local businesses whose websites look dated.
//
//   GET  /lead-scout              the form, and this user's past runs
//   POST /lead-scout              queue a run
//   GET  /lead-scout/:id          one run — progress while it works, the
//                                 leads when it is done
//   POST /lead-scout/:id/select   tick the ones worth building a demo for
//   GET  /lead-scout/:id/leads.csv  the six columns
//   GET  /lead-scout/:id/shots/:file  one screenshot
//
// WHY A SCREEN — Edwin, 5 December: *"a screen on threecomets that lets me
// enter the city, businesses type and return the ugly/outdated websites
// with their emails, phone number, and the rest of the information."*
//
// THE PIPELINE IS NOT HERE. It is utils/leadScout/runScout.js, which the
// command-line tool also calls, and the two must never be able to disagree
// about what a lead is. This file is the door: a form, a queue, a table.
//
//
// EVERY PAGE HERE IS A READ OF A ROW, NOT OF A RUN
//
// A run takes minutes, so nothing on these screens waits for one. POST
// queues a job and redirects; the run page renders whatever the LeadRun
// says right now and refreshes itself while the status is queued or
// running. Progress is written by the job as it narrates — see
// utils/leadScout/scoutJob.js — so what the page shows is the work rather
// than an animation of it.

'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');

const requireAuth = require('../middleware/requireAuth');

const LeadRun = require('../models/LeadRun');
const Lead = require('../models/Lead');
const Job = require('../models/Job');

const Domain = require('../models/Domain');

const { DEFAULTS, TRADES } = require('../utils/leadScout/runScout');
const { shotDirFor } = require('../utils/leadScout/scoutJob');

/* ⚠ THE DEMO BUILD — 10 December.
 *
 * demoEntries() turns ticked leads into the same submissions the CSV batch
 * builds from, so everything below inherits that door's pairing, its
 * duplicate-address refusal, its per-row error reporting and its cap.
 *
 * ⚠ AND IT BUILDS ONE-PAGE SAMPLES, NOT ELEVEN-PAGE SITES. Corrected the
 * same day, having shipped the other thing first. Two consequences live in
 * this file:
 *
 *   * THE DESIGNS ARE THEMES, NOT NUMBERED LAYOUTS. This screen offered
 *     designsFor(DESIGN_MODE) — ids 1 to 20 out of utils/localOptions/
 *     designs.js — and posted `global[design]`. A sample reads
 *     `global[styleKey]`, so every demo built in whatever theme the
 *     fallback chose and published looking finished. Edwin, on seeing it:
 *     *"as I figured you chose the cloudflare designs instead of the
 *     designs from the Rank Fast mode"*. utils/themes.js names them, out
 *     of the renderer's own table.
 *
 *   * THE PRICE IS MODES.SAMPLE — 100 credits against 800. *"it should be
 *     one page design not the whole website spending more credit"*.
 *
 * The services are the NAV and nothing else: a sample builds one file. */
const { demoEntries } = require('../utils/leadScout/demoRows');

/* ⚠ "Houston, TX" -> "Houston,Texas,United States". The box suggests and
 * the server decides — see the note at the city field and in
 * utils/leadScout/cityName.js. */
const { toLocationName, suggestCities } = require('../utils/leadScout/cityName');
const { navServicesFor } = require('../utils/leadScout/demoServices');
const { themeChoices } = require('../utils/themes');
const { siteDomains } = require('../utils/domainPool');
const { checkCredits } = require('../utils/helpers');
const { MODES } = require('../utils/seoPresets');

const { withAppHeader } = require('../utils/appHeader');
const { pageTitle, NAV_LEAD_SCOUT } = require('../utils/pageTitle');
const { log } = require('../utils/logger');

const router = express.Router();

/* HOW MANY RUNS ONE PERSON MAY HAVE GOING AT ONCE.
 *
 * A runaway guard, not a product limit — the same reasoning as the cap in
 * routes/cloudflareSitesRoute.js. Each run spends DataForSEO and vision
 * money, and nothing else here stops a held-down button. */
const MAX_ACTIVE = 2;

/** How long the run page waits before asking again, while work is going on. */
const POLL_SECONDS = 5;

function esc(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function page({ title, body, status = 200, head = '' }, res) {
  const csrf = (res && res.locals && res.locals.csrfToken) || '';

  return {
    status,
    html: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="csrf-token" content="${esc(csrf)}">
  <title>${pageTitle(title)}</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
  ${head}
{{HEADER_ASSETS}}
</head>
<body style="background:#082d5b;" class="text-white">
{{HEADER}}
{{SIDEBAR}}
  <div class="container py-5" style="max-width: 1100px;">
    ${body}
  </div>
{{HEADER_SCRIPTS}}
</body>
</html>`,
  };
}

function send(res, spec) {
  return res.status(spec.status).send(withAppHeader(spec.html, res));
}

/**
 * A run this user is allowed to see.
 *
 * SCOPED TO THE USER IN THE QUERY, not checked after. A findById followed
 * by an ownership test is one early return away from being a leak, and
 * every screen in this file reaches a run through here.
 *
 * A MALFORMED ID IS A MISS, NOT A CAST ERROR. Mongoose throws on a bad
 * ObjectId, which a route reports as its own 500 — the same trap
 * cloudflareSitesRoute records in ownedSite().
 */
async function ownedRun(id, userId) {
  if (!/^[0-9a-f]{24}$/i.test(String(id || ''))) return null;

  return LeadRun.findOne({ _id: id, user: userId });
}

/* ------------------------------------------------------------- the form */

router.get('/lead-scout', requireAuth, async (req, res) => {
  try {
    const runs = await LeadRun.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(25)
      .lean();

    /* ⚠ `run`, NOT `r`. test-inline-handlers.js matches the delete action
     * as the TEXT it is written as — it reads source, not a rendered page
     * — so the link here and the form on the confirm page have to spell
     * the id the same way. Named rather than abbreviated because the test
     * that checks this delete is reached by a LINK is the only thing
     * standing between that list of exemptions and a one-click delete. */
    const rows = runs.map(run => `
      <tr>
        <td><a class="link-light" href="/lead-scout/${run._id}">${esc(run.cities.join(', '))}</a></td>
        <td class="text-white-50">${esc(run.trades.join(', '))}</td>
        <td>${statusBadge(run.status)}</td>
        <td class="text-end">${'done' === run.status ? run.counts.leads : '—'}</td>
        <td class="text-end text-white-50">${'done' === run.status ? run.counts.scanned : '—'}</td>
        <td class="text-white-50 small">${new Date(run.createdAt).toISOString().slice(0, 16).replace('T', ' ')}</td>

        <!-- ⚠ A LINK TO A CONFIRM PAGE, NOT A BUTTON THAT DELETES.
             A run is a search that was paid for, its leads, and the
             screenshots every grade is a claim about. One stray click in a
             list of twenty-five rows is not a thing to be sorry about
             afterwards — the next screen says what goes and what stays. -->
        <td class="text-end">
          <a class="btn btn-sm btn-outline-light" href="/lead-scout/${run._id}/delete">Delete</a>
        </td>
      </tr>`).join('');

    send(res, page({
      title: NAV_LEAD_SCOUT,
      body: `
      <h1 class="h3 mb-1">${esc(NAV_LEAD_SCOUT)}</h1>
      <p class="text-white-50 mb-4">
        A city and a business type. It searches Google Maps, opens every
        business's website, and grades how dated each one looks — then hands
        back the ones worth writing to, with the email, phone, owner and
        address.
      </p>

      <!-- ⚠ THE FLOOR DEFAULTS TO 0 — 7 December, at Edwin's request, and the
           reason is worth keeping because the number looks like a mistake.

           A Dallas run returned 19 leads, then the same run returned 6. The
           6 was CORRECT: until that deploy the server had no browser, so no
           screenshot was taken, so nothing was graded, so the floor dropped
           nothing and every site with an email was called a lead. Once
           grading worked, 13 of the 19 scored under 6 and went.

           Edwin asked for the 19 back. He is right to, and not because the
           rubric is broken: he has disagreed with it before — dayonept.com
           scored 7 and he judged it fine — and a floor tuned by me, against
           sites I cannot see, is a filter nobody has checked.

               A SCORE HE CAN ARGUE WITH IS WORTH MORE THAN A FILTER HE
               CANNOT SEE THE OTHER SIDE OF.

           At 0 nothing is dropped and the score rides along on every row,
           so the rubric has to earn the floor back by agreeing with him for
           a while first. Raising it again is one dropdown. -->
      <form method="post" action="/lead-scout" class="card p-4 mb-5 text-white">
        ${res.locals.csrfField || ''}
        <div class="row g-3">
          <div class="col-md-5">
            <label class="form-label" for="city">City</label>

            <!-- ⚠ A DATALIST, NOT A SELECT, AND NOT A CUSTOM DROPDOWN.
                 The gazetteer has 135,000 US towns; a <select> of those is
                 a megabyte of markup on a page that mostly does not need
                 it. A datalist is typed into like the box it already was —
                 so every string that worked before still works — and the
                 options arrive as somebody types.

                 ⚠ IT SUBMITS WHAT IS IN THE BOX, WHICH MAY BE ANYTHING.
                 A datalist suggests; it does not constrain, and a browser
                 that does not support one shows a plain text box. So the
                 SERVER normalises whatever arrives, and the suggestion is
                 a convenience rather than the mechanism. See
                 utils/leadScout/cityName.js. -->
            <input class="form-control" id="city" name="city" required
                   list="cityOptions" autocomplete="off"
                   placeholder="Houston, TX"
                   value="">
            <datalist id="cityOptions"></datalist>

            <div class="form-text text-white-50">
              Type a city and pick it from the list — "Houston, TX" is
              enough. The long form still works if you have one saved.
            </div>
          </div>

          <div class="col-md-4">
            <label class="form-label" for="trade">Business type</label>
            <input class="form-control" id="trade" name="trade" required
                   placeholder="eye doctor" value="">
            <div class="form-text text-white-50">
              One per run. ${esc(TRADES.join(', '))} are the ones tried so far.
            </div>
          </div>

          <div class="col-md-3">
            <label class="form-label" for="depth">Listings to search</label>
            <input class="form-control" id="depth" name="depth" type="number"
                   min="10" max="700" value="${DEFAULTS.depth}">
          </div>
        </div>

        <div class="row g-3 mt-1 align-items-end">
          <div class="col-md-4">
            <label class="form-label" for="look">Ugliness floor</label>
            <select class="form-select" id="look" name="look">
              <option value="8">8 — only the worst</option>
              <option value="7">7 — clearly dated</option>
              <option value="6">6 — visibly behind</option>
              <option value="5">5 — generic templates too</option>
              <option value="0" selected>0 — everything that was graded</option>
            </select>
            <div class="form-text text-white-50">
              A site is scored 0–10 for how dated it looks. Higher is worse.
              At 0 nothing is dropped and you judge by the score yourself.
            </div>
          </div>

          <div class="col-md-8 text-md-end">
            <button class="btn btn-primary btn-lg" type="submit">Find leads</button>
          </div>
        </div>
      </form>

      <script>
        (function () {
          var box = document.getElementById('city');
          var list = document.getElementById('cityOptions');

          if (!box || !list) return;

          var timer = null;
          var last = '';

          /* ⚠ DEBOUNCED, because this fires per keystroke and the answer
             comes off a 135,000-row index. 200ms is long enough that
             typing "houston" asks once or twice rather than seven times. */
          box.addEventListener('input', function () {
            var q = box.value.trim();

            if (q.length < 2 || q === last) return;

            clearTimeout(timer);

            timer = setTimeout(function () {
              last = q;

              fetch('/lead-scout/cities?q=' + encodeURIComponent(q), {
                headers: { 'Accept': 'application/json' },
              })
                .then(function (r) { return r.json(); })
                .then(function (data) {
                  /* ⚠ THE LABEL IS THE OPTION'S VALUE HERE, and the long
                     form is deliberately NOT used: whatever a datalist
                     option carries is what lands in the box, and the box
                     is what the server normalises. Putting the long form
                     in would put the long form back on screen, which is
                     the thing this whole change removes.

                     (No backticks in this comment. It sits inside a
                     template literal, and one would end the string — the
                     fourth time that has happened in this file.) */
                  list.innerHTML = (data.cities || [])
                    .map(function (c) {
                      return '<option value="' + c.label.replace(/"/g, '&quot;') + '"></option>';
                    })
                    .join('');
                })
                .catch(function () { /* a box with no suggestions still works */ });
            }, 200);
          });
        }());
      </script>

      <h2 class="h5 mb-3">Your runs</h2>
      ${runs.length ? `
      <table class="table table-navy table-hover align-middle">
        <thead><tr>
          <th>City</th><th>Type</th><th>Status</th>
          <th class="text-end">Leads</th><th class="text-end">Scanned</th><th>Started</th>
          <th></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>` : '<p class="text-white-50">Nothing yet.</p>'}
      `,
    }, res));
  } catch (err) {
    log.error('leadScout.form.failed', err, { requestId: req.id });
    send(res, page({ status: 500, title: 'Error', body: '<p>That screen could not be loaded.</p>' }, res));
  }
});

function statusBadge(status) {
  const map = {
    queued: ['secondary', 'queued'],
    running: ['info text-dark', 'running'],
    done: ['success', 'done'],
    failed: ['danger', 'failed'],
  };

  const [cls, label] = map[status] || ['secondary', status];

  return `<span class="badge bg-${cls}">${esc(label)}</span>`;
}

/**
 * Towns matching what has been typed, for the city box's suggestion list.
 *
 * JSON, AND CHEAP. The gazetteer is built once per process and held, which
 * is the same bargain nearbyPlaces.js strikes with the same dataset.
 *
 * BEHIND requireAuth like every other route in this file. There is nothing
 * secret in a list of US towns; it is a few megabytes of index that an
 * anonymous request has no reason to be able to warm.
 */
router.get('/lead-scout/cities', requireAuth, (req, res) => {
  try {
    const q = String((req.query && req.query.q) || '');

    return res.json({ cities: suggestCities(q, 8) });

  } catch (err) {
    log.error('leadScout.cities.failed', err, { requestId: req.id });

    /* AN EMPTY LIST, NOT A 500. The box works without suggestions — the
     * server normalises whatever is typed either way — so a failure here
     * should cost the convenience and nothing else. */
    return res.json({ cities: [] });
  }
});

/* ------------------------------------------------------------ the queue */

router.post('/lead-scout', requireAuth, async (req, res) => {
  try {
    const city = String((req.body && req.body.city) || '').trim();
    const trade = String((req.body && req.body.trade) || '').trim().toLowerCase();

    if (!city || !trade) {
      return send(res, page({
        status: 400,
        title: 'Lead Scout',
        body: '<p class="lead">A city and a business type are both needed.</p>'
          + '<a class="btn btn-primary mt-3" href="/lead-scout">Back</a>',
      }, res));
    }

    /* ⚠ WHATEVER WAS TYPED, TURNED INTO WHAT DataForSEO READS.
     *
     * "Houston, TX" and the exact "Houston,Texas,United States" both
     * arrive here, because the box suggests and does not constrain — a
     * datalist can be ignored, and a browser without one shows a plain
     * text field. So the normalising happens on this side, where it
     * cannot be skipped.
     *
     * ⚠ AND A BAD CITY IS REFUSED HERE RATHER THAN SEARCHED FOR. A
     * location DataForSEO does not recognise does not fail: it comes back
     * as a search that found nothing, which reads exactly like a town with
     * no leads in it — after the search has been paid for. */
    const place = toLocationName(city);

    if (!place.ok) {
      return send(res, page({
        status: 400,
        title: 'Lead Scout',
        body: `<p class="lead">${esc(place.why)}</p>`
          + (place.choices.length
            ? `<p class="text-white-50">Try one of these: ${place.choices.map(esc).join(' · ')}</p>`
            : '')
          + '<a class="btn btn-primary mt-3" href="/lead-scout">Back</a>',
      }, res));
    }

    /* THE CREDENTIALS ARE CHECKED HERE AS WELL AS IN THE PIPELINE.
     *
     * runScout throws without them, which the job would record as a failed
     * run — correct, and a terrible way to find out. The same check at the
     * door turns it into a sentence on the form instead of a red row in a
     * list five minutes later. */
    if (!process.env.DATAFORSEO_LOGIN || !process.env.DATAFORSEO_PASSWORD) {
      return send(res, page({
        status: 503,
        title: 'Lead Scout',
        body: '<p class="lead">Search is not configured on this server.</p>'
          + '<p class="text-white-50">DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD '
          + 'are not set, so no search can run.</p>'
          + '<a class="btn btn-primary mt-3" href="/lead-scout">Back</a>',
      }, res));
    }

    const active = await LeadRun.countDocuments({
      user: req.user._id,
      status: { $in: ['queued', 'running'] },
    });

    if (active >= MAX_ACTIVE) {
      return send(res, page({
        status: 429,
        title: 'Lead Scout',
        body: `<p class="lead">You already have ${active} search${1 === active ? '' : 'es'} running.</p>`
          + '<p class="text-white-50">Each one costs money to run, so they are '
          + 'limited to ' + MAX_ACTIVE + ' at a time. Wait for one to finish.</p>'
          + '<a class="btn btn-primary mt-3" href="/lead-scout">Back</a>',
      }, res));
    }

    /* THE NUMBERS ARE CLAMPED, NOT TRUSTED. `depth` reaches DataForSEO,
     * where it is priced, and `look` decides what survives. A posted 70000
     * is a bill; a posted -1 keeps everything. */
    const depth = Math.min(700, Math.max(10, Number(req.body.depth) || DEFAULTS.depth));
    /* AN ABSENT `look` IS THE DEFAULT, NOT ZERO, and the two are opposite
     * ends of the same dial. Zero keeps every graded site, which is the
     * most expensive answer there is — an owner lookup per lead — so it has
     * to be something somebody chose rather than something a form forgot.
     * `Number('') || 6` would read a deliberate 0 as a blank, hence the
     * emptiness test rather than the falsy one. */
    const askedLook = String(req.body.look == null ? '' : req.body.look).trim();
    const rawLook = '' === askedLook ? DEFAULTS.look : Number(askedLook);
    const look = Number.isFinite(rawLook) ? Math.min(10, Math.max(0, rawLook)) : DEFAULTS.look;

    /* THE ROW FIRST, THEN THE JOB, AND THE ORDER MATTERS. A job whose
     * payload names a run that does not exist fails immediately with
     * nothing to show for it; a run with no job sits at 'queued' and is
     * visibly stuck, which is the better of the two to debug. */
    const run = await LeadRun.create({
      user: req.user._id,

      /* ⚠ THE NORMALISED ONE, NOT WHAT WAS TYPED. This row is what the
       * search runs against and what the runs list offers back to be
       * repeated, so storing "Houston, TX" here would mean the stored run
       * no longer says what was actually searched. */
      cities: [place.location],
      trades: [trade],
      depth,
      look,
      status: 'queued',
    });

    const job = await Job.create({
      user: req.user._id,
      kind: 'leadscout',
      status: 'queued',
      payload: { runId: String(run._id) },
    });

    run.job = job._id;
    await run.save();

    log.info('leadScout.queued', {
      requestId: req.id,
      runId: String(run._id),
      city,
      trade,
      depth,
      look,
    });

    res.redirect(`/lead-scout/${run._id}`);
  } catch (err) {
    log.error('leadScout.queue.failed', err, { requestId: req.id });
    send(res, page({ status: 500, title: 'Error', body: '<p>That search could not be started.</p>' }, res));
  }
});

/* ------------------------------------------------------------- one run */

router.get('/lead-scout/:id', requireAuth, async (req, res) => {
  try {
    const run = await ownedRun(req.params.id, req.user._id);

    if (!run) {
      return send(res, page({ status: 404, title: 'Not found', body: '<p>No such search.</p>' }, res));
    }

    const working = 'queued' === run.status || 'running' === run.status;

    if (working) {
      /* META REFRESH, NOT JAVASCRIPT. This page has no other script on it,
       * the app's pages are asserted free of inline handlers in
       * test-inline-handlers.js, and a poll that survives the browser
       * being restored from a background tab is worth more here than a
       * smooth one. */
      return send(res, page({
        title: NAV_LEAD_SCOUT,
        head: `<meta http-equiv="refresh" content="${POLL_SECONDS}">`,
        body: `
        <h1 class="h3 mb-1">${esc(run.trades.join(', '))} in ${esc(run.cities.join(', '))}</h1>
        <p class="text-white-50">${statusBadge(run.status)} — this page refreshes itself.</p>
        <pre class="p-3 rounded mt-4" style="background:rgba(0,0,0,.25);max-height:60vh;overflow:auto"><code class="text-white-50">${
          esc((run.progress || []).join('\n')) || 'Starting…'
        }</code></pre>`,
      }, res));
    }

    if ('failed' === run.status) {
      return send(res, page({
        title: NAV_LEAD_SCOUT,
        body: `
        <h1 class="h3 mb-1">${esc(run.trades.join(', '))} in ${esc(run.cities.join(', '))}</h1>
        <p class="lead">${statusBadge('failed')} ${esc(run.error || 'It did not say why.')}</p>
        <pre class="p-3 rounded mt-4" style="background:rgba(0,0,0,.25)"><code class="text-white-50">${
          esc((run.progress || []).join('\n'))
        }</code></pre>
        <a class="btn btn-primary mt-3" href="/lead-scout">Back</a>`,
      }, res));
    }

    const leads = await Lead.find({ run: run._id })
      .sort({ 'design.score': -1 })
      .lean();

    /* A COUNT THAT IS MISSING PRINTS A ZERO, NOT THE WORD "undefined".
     * Every field has a default in the schema, so this only bites on a row
     * written before a field existed — which is exactly when a sentence of
     * nine `undefined`s would be the first anyone heard of it. */
    const counts = run.counts || {};
    const c = new Proxy({}, { get: (_, k) => Number(counts[k] || 0) });

    const rows = leads.map((l, i) => {
      const design = l.design || {};

      /* THE SCREENSHOT IS THE EVIDENCE, so it is on the row rather than a
       * click away. Edwin judged six of these by eye and disagreed with the
       * rubric on one — a score with no picture beside it cannot be argued
       * with, and being argued with is how the rubric got this far.
       *
       * It is a phone screenshot: tall, so it is shown narrow, and the
       * full-size one opens in its own tab. */
      const shot = l.shot
        ? `<a href="/lead-scout/${run._id}/shots/${esc(l.shot)}" target="_blank" rel="noopener">
             <img src="/lead-scout/${run._id}/shots/${esc(l.shot)}" alt=""
                  loading="lazy" width="90"
                  style="border-radius:.25rem;border:1px solid rgba(255,255,255,.15)">
           </a>`
        : '';

      /* THE LOGO WE TOOK OFF THEIR SITE, or a word saying none was worth
       * taking. Shown because the demo build will use it, and a logo
       * nobody looked at is how a stretched 160px GIF reaches a pitch.
       *
       * ON A LIGHT TILE. Most of these are dark marks saved on white with
       * no alpha, and on this navy page they would be invisible — which
       * reads as "no logo found" and is a different thing entirely. */
      const logo = l.logo
        ? `<span style="display:inline-block;background:#fff;border-radius:.25rem;padding:4px">
             <img src="/lead-scout/${run._id}/shots/${esc(l.logo)}" alt=""
                  loading="lazy" style="max-width:86px;max-height:36px;display:block">
           </span>
           <div class="small text-white-50">${esc(l.logoHow)}</div>`
        : '<span class="text-white-50 small">wordmark</span>';

      return `
      <tr>
        <td><input class="form-check-input" type="checkbox" name="lead" value="${l._id}"
                   ${l.selected ? 'checked' : ''}></td>
        <td class="rownum">${i + 1}</td>
        <td class="col-tight">
          <strong>${esc(l.business)}</strong>
          ${l.locations > 1 ? `<span class="badge bg-secondary ms-1">${l.locations} locations</span>` : ''}
          <div class="small"><a class="link-light" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.domain || l.url)}</a></div>
        </td>
        <td class="small col-tight">
          ${l.email ? `<a class="link-light" href="mailto:${esc(l.email)}">${esc(l.email)}</a>` : '<span class="text-white-50">—</span>'}
          <div class="text-white-50">${esc(l.phone)}</div>
        </td>
        <td class="small">${l.owner ? esc(l.owner) : '<span class="text-white-50">—</span>'}</td>
        <td class="small text-white-50 col-tight">${esc(l.address)}</td>
        <td style="width:100px">${logo}</td>
        <td style="width:100px">${shot}</td>
        <td class="text-center">
          ${null == design.score
            ? '<span class="text-white-50">—</span>'
            : `<strong>${design.score}</strong>/10<div class="small text-white-50">${esc(design.era)}</div>`}
        </td>
      </tr>`;
    }).join('');

    send(res, page({
      title: NAV_LEAD_SCOUT,
      body: `
      <h1 class="h3 mb-1">${esc(run.trades.join(', '))} in ${esc(run.cities.join(', '))}</h1>
      <p class="text-white-50 mb-4">
        ${c.found} listings · ${c.scanned} distinct sites scanned ·
        <strong class="text-white">${c.leads} lead${1 === c.leads ? '' : 's'}</strong> ·
        ${c.looksFine} looked current · ${c.noEmail} with no email ·
        ${c.unreachable} unreachable · ${c.chains} chains ·
        ${c.duplicates} duplicates · ${c.noWebsite} with no website at all.
        <br>DataForSEO $${(run.costUsd || 0).toFixed(4)} ·
        ${(run.promptTokens + run.completionTokens).toLocaleString()} tokens.
      </p>

      <p><a class="btn btn-outline-light btn-sm" href="/lead-scout/${run._id}/leads.csv">Download CSV</a></p>

      ${leads.length ? `
      <!-- table-navy, NOT table-dark — 6 December. Bootstrap's table-dark
           is #212529, a near-black chosen for a white page; on this navy it
           is a black box sitting ON the background rather than part of it.
           The shared class in appHeader.js makes the rows transparent and
           separates them with a wash of white instead, which is what the
           blog report and keyword research tables already do. One class so
           the three cannot drift. -->
      <form method="post" action="/lead-scout/${run._id}/select">
        ${res.locals.csrfField || ''}
        <table class="table table-navy table-hover align-middle">
          <thead><tr>
            <th></th><th></th><th>Business</th><th>Email &amp; phone</th>
            <th>Owner</th><th>Address</th><th>Logo</th><th>Site</th>
            <th class="text-center">Looks</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <button class="btn btn-outline-light" type="submit">Save selection</button>

        <!-- ⚠ ONE FORM, TWO DESTINATIONS — 10 December.
             The formaction attribute sends the SAME ticks somewhere else,
             so the demo screen cannot be reached with a selection that was
             never saved. Two forms would mean the customer ticking,
             pressing Build, and being shown a preview of whatever they
             ticked LAST time.

             AND NO BACKTICKS IN THIS COMMENT: it sits inside a template
             literal, where one ends the string and the file stops parsing.
             That is the third time today. -->
        <button class="btn btn-primary ms-2" type="submit"
                formaction="/lead-scout/${run._id}/demos">
          Build demo sites →
        </button>

        <span class="text-white-50 ms-2 small">
          Ticked leads are the ones a demo site will be built for.
        </span>
      </form>` : '<p class="lead">Nothing scored badly enough to pitch.</p>'}

      <p class="mt-4"><a class="link-light" href="/lead-scout">← All searches</a></p>`,
    }, res));
  } catch (err) {
    log.error('leadScout.run.failed', err, { requestId: req.id, id: req.params.id });
    send(res, page({ status: 500, title: 'Error', body: '<p>That run could not be shown.</p>' }, res));
  }
});

/* --------------------------------------------------------- the ticking */

/**
 * Save which leads of a run are ticked.
 *
 * ⚠ ONE FUNCTION, TWO BUTTONS — 10 December. Save selection and Build demo
 * sites post the same checkboxes to different places, and the second only
 * works if the ticks it was given are the ticks that get stored. Two copies
 * of this would be two readings of the same form, and the one that drifted
 * would be the one that silently previewed a stale selection.
 *
 * AN ABSENT FIELD IS AN EMPTY LIST, NOT A REASON TO SKIP THE WRITE.
 * Unticking everything posts nothing at all, and treating that as "nothing
 * to do" leaves every previous tick in place — so the one gesture that
 * means "none of these" would be the one gesture that changed nothing.
 *
 * SCOPED TO THIS RUN AND THIS USER. The ids come off a form, so they are
 * whatever was posted; ticking somebody else's lead must not be a matter of
 * knowing its id.
 */
async function saveSelection(run, userId, posted, requestId) {
  const ids = (Array.isArray(posted) ? posted : (posted ? [posted] : []))
    .map(String)
    .filter(v => /^[0-9a-f]{24}$/i.test(v));

  await Lead.updateMany({ run: run._id, user: userId }, { $set: { selected: false } });

  if (ids.length) {
    await Lead.updateMany(
      { _id: { $in: ids }, run: run._id, user: userId },
      { $set: { selected: true } }
    );
  }

  log.info('leadScout.selected', {
    requestId,
    runId: String(run._id),
    selected: ids.length,
  });

  return ids.length;
}

router.post('/lead-scout/:id/select', requireAuth, async (req, res) => {
  try {
    const run = await ownedRun(req.params.id, req.user._id);

    if (!run) {
      return send(res, page({ status: 404, title: 'Not found', body: '<p>No such search.</p>' }, res));
    }

    /* A SINGLE CHECKBOX POSTS A STRING, SEVERAL POST AN ARRAY, AND NONE
     * POSTS NOTHING AT ALL. The third is the one that matters: unticking
     * everything has to clear the selection, so an absent field is an empty
     * list rather than a reason to skip the write. */
    await saveSelection(run, req.user._id, req.body && req.body.lead, req.id);

    res.redirect(`/lead-scout/${run._id}`);
  } catch (err) {
    log.error('leadScout.select.failed', err, { requestId: req.id });
    send(res, page({ status: 500, title: 'Error', body: '<p>That selection could not be saved.</p>' }, res));
  }
});

/* ---------------------------------------------------------- the demos
 *
 * ⚠ WHAT THIS SCREEN IS, AND WHAT IT DELIBERATELY IS NOT
 *
 * It is a design number, a domain, a preview and a price. It is NOT a
 * wizard: there is no step 1, no business details to fill in and no hours
 * table, because every one of those answers already exists — six of the
 * seven columns come straight off the lead, and the seventh is the address
 * it was scouted with.
 *
 *     THE WHOLE POINT OF BUILDING FROM A LEAD IS THAT NOBODY TYPES
 *     ANYTHING TWICE.
 *
 * THE PREVIEW IS NOT DECORATION. Every demo carries a real business's name,
 * address and phone and is sent TO that business. A wrong street is not a
 * cosmetic defect there, it is the reason they stop reading — so the table
 * shows what each site will say and what it will be called BEFORE any
 * credits are spent, and a lead whose address could not be parsed appears
 * as a stated reason rather than as a site that silently never happened.
 */

/** The pool domains this account can publish websites on. */
async function poolDomains() {
  const rows = await Domain.find(siteDomains()).select('domain').sort({ domain: 1 }).lean();

  return rows.map(row => row.domain);
}

/**
 * The designs, as the build resolves them.
 *
 * ⚠ THE RANK FAST THEMES — `style`, `style2` … `style9` — and not the
 * numbered Local Website Options layouts, which is what this returned until
 * 10 December. See the note by the imports.
 *
 * THE id IS THE VALUE AND THE LABEL IS FOR READING. `style5` is what the
 * build looks up; "Design 5" is what somebody picking one needs to see.
 * Sending the label as the value is how a build ends up resolving nothing
 * and falling back without complaint.
 */
function demoDesigns() {
  return themeChoices();
}

/**
 * The screen: two pickers, a preview that re-prices itself, and a button.
 *
 * THE PREVIEW IS FETCHED RATHER THAN RENDERED HERE, so changing the design
 * or the domain re-prices without a page load — and so the rows the Build
 * button posts are the rows that were on screen. A page that previews one
 * thing and submits another is the defect the wizard's review step exists
 * to prevent.
 *
 * AND IT POSTS TO /api/generate-batch, which is the endpoint the wizard's
 * own "Build all" uses. That route owns the credit check, the per-site
 * vetting and the job row; a second way in would be a second place for all
 * three to be subtly different.
 */
function demoScreen({ run, leads, domains, designs, cost, csrf }) {
  const domainOptions = domains
    .map((d, i) => `<option value="${esc(d)}">${i + 1}. ${esc(d)}</option>`)
    .join('');

  const designOptions = designs
    .map(d => `<option value="${esc(d.id)}">${esc(d.label)}</option>`)
    .join('');

  return `
    <h1 class="h3">Build demo sites</h1>
    <p class="text-white-50">
      ${leads.length} lead${1 === leads.length ? '' : 's'} ticked.
      Each one gets a one-page design sample, built from what the search
      already found — ${Number(cost.totalCost || 0)} credits each.
    </p>

    <!-- ⚠ SAID ON THE SCREEN, NOT ONLY IN THE CODE. These sites carry
         somebody else's business name, address and phone on a domain they
         do not own, so the two facts that make that defensible — they are
         kept out of Google, and they are examples — belong where the person
         pressing the button can read them. -->
    <div class="alert alert-info">
      <strong>These are examples, and they stay out of Google.</strong>
      <div class="small mt-1">
        Every page carries a <code>noindex</code> tag and no sitemap is written,
        so none of them can be found in search. Each one is a single page —
        the menu lists the services but every link comes back to it. Each
        site uses the business's own details as the search found them, so
        check the addresses and the menus below before building.
      </div>
    </div>

    <div class="card p-3 mb-4 text-white">
      <div class="row g-3 align-items-end">
        <div class="col-md-4">
          <label class="form-label" for="demoDesign">Design</label>
          <select class="form-select" id="demoDesign">${designOptions}</select>
          <div class="form-text text-white-50">
            One design for all of them — the same nine as Rank Fast.
          </div>
        </div>

        <div class="col-md-5">
          <label class="form-label" for="demoDomain">Domain</label>
          <select class="form-select" id="demoDomain">${domainOptions}</select>
          <div class="form-text text-white-50">
            Each site gets its own subdomain, from the business name.
          </div>
        </div>

        <div class="col-md-3">
          <div class="small text-white-50">You have</div>
          <div class="h5 mb-0">${Number(cost.available || 0)} credits</div>
        </div>
      </div>
    </div>

    <div id="demoPreview"><p class="text-white-50">Checking the ticked leads…</p></div>

    <button class="btn btn-primary btn-lg mt-3" id="demoBuild" type="button" disabled>
      Build
    </button>
    <a class="btn btn-outline-light mt-3 ms-2" href="/lead-scout/${run._id}">Back to the results</a>

    <script>
      (function () {
        var token = ${JSON.stringify(csrfTokenOf(csrf))};
        var runId = ${JSON.stringify(String(run._id))};
        var preview = document.getElementById('demoPreview');
        var buildBtn = document.getElementById('demoBuild');
        var designBox = document.getElementById('demoDesign');
        var domainBox = document.getElementById('demoDomain');
        var ready = [];

        function esc(s) {
          return String(s == null ? '' : s)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        }

        function draw(answer) {
          var rows = answer.rows || [];
          var errors = answer.errors || [];

          ready = rows.map(function (row) { return row.entry; });

          var html = '';

          /* THE REFUSED ONES FIRST, because they are the ones somebody has
             to do something about. A list of successes above a list of
             failures gets scrolled past. */
          if (errors.length) {
            html += '<div class="alert alert-warning"><strong>'
              + errors.length + ' lead' + (1 === errors.length ? '' : 's')
              + ' cannot be built</strong><ul class="small mb-0 mt-1">';
            errors.forEach(function (e) {
              /* ⚠ LINE 0 IS NOT A LEAD — 13 December.
                 expand() reports a fault against the line it came from,
                 and uses 0 for the ones that are about the BATCH rather
                 than about any row: too many of them, none of them. This
                 printed every error the same way, so Edwin got

                     Lead 0: A batch can hold up to 13 websites.

                 and there is no lead 0. The list is one-based, so zero can
                 only ever mean "all of these", and it is written without a
                 number instead of with a wrong one. */
              html += '<li>'
                + (e.line ? 'Lead ' + e.line + ': ' : '')
                + esc(e.reason) + '</li>';
            });
            html += '</ul></div>';
          }

          if (!rows.length) {
            html += '<p class="lead">Nothing here can be built yet.</p>';
            preview.innerHTML = html;
            buildBtn.disabled = true;
            buildBtn.textContent = 'Build';
            return;
          }

          /* THE MENU THAT COULD NOT BE NAMED, SAID OUT LOUD.
             These demos still build — a bare nav is a plainer page, not a
             failure — but "plainer" is a thing to know BEFORE pressing a
             button that spends credits. */
          var unnamed = answer.unnamed || [];

          if (unnamed.length) {
            html += '<div class="alert alert-warning small">'
              + '<strong>The service menu could not be named for '
              + unnamed.map(esc).join(', ') + '.</strong>'
              + ' Those demos will build with a plain menu — Home and Contact only.'
              + '</div>';
          }

          html += '<table class="table table-navy align-middle"><thead><tr>'
            + '<th></th><th>Business</th><th>Address on the site</th>'
            + '<th>Site address</th><th>Logo</th><th>Menu</th>'
            + '</tr></thead><tbody>';

          rows.forEach(function (row, i) {
            /* ⚠ THE MENU IS THE WHOLE DIFFERENCE between a page about
               their business and a template with their name on it, and it
               is the only part of a one-page sample that varies by trade.
               Shown here for the same reason the address is. */
            var menu = (row.services || []);

            html += '<tr><td class="rownum">' + (i + 1) + '</td>'
              + '<td>' + esc(row.businessName) + '</td>'
              /* ⚠ THE EMPTY PARTS DROP OUT, COMMA AND ALL.
                 A service-area business has no street and some listings
                 have no ZIP, and this line glued them together regardless:
                 ", Austin TX" with a leading comma for a lead whose only
                 address is a town. The PAGE was always right —
                 localAddress() composes with .filter(Boolean) — so the
                 preview was the only thing saying it, which is the worst
                 place for it to be wrong: this table exists so nobody
                 spends credits to find out what a demo says about
                 somebody's business. */
              + '<td class="small text-white-50">'
              + [esc(row.street), [esc(row.city), esc(row.state), esc(row.zip)]
                  .filter(Boolean).join(' ')].filter(Boolean).join(', ')
              + '</td>'
              + '<td class="small"><code>' + esc(row.address) + '</code></td>'

              /* ⚠ WHETHER THIS DEMO CARRIES THEIR LOGO OR A DRAWN ONE.
                 "theirs" is not a promise: the build still falls back if
                 the file cannot be read, or if their logo is on white and
                 the chosen design has a dark header. Changing the design
                 re-previews, so the column answers for the design that is
                 actually selected. */
              + '<td class="small text-white-50">'
              + ('theirs' === row.logo ? 'theirs' : '<em>drawn</em>')
              + '</td>'

              + '<td class="small text-white-50">'
              + (menu.length ? menu.map(esc).join(' · ') : '<em>plain</em>')
              + '</td></tr>';
          });

          html += '</tbody></table>';

          var short = answer.needed > answer.available;

          html += '<p class="' + (short ? 'text-warning' : 'text-white-50') + '">'
            + rows.length + ' site' + (1 === rows.length ? '' : 's')
            + ' · ' + answer.needed + ' credits of your ' + answer.available
            + (short ? ' — not enough' : '') + '</p>';

          preview.innerHTML = html;
          buildBtn.disabled = short;
          buildBtn.textContent = 'Build ' + rows.length
            + ' demo site' + (1 === rows.length ? '' : 's');
        }

        function load() {
          buildBtn.disabled = true;
          preview.innerHTML = '<p class="text-white-50">Checking…</p>';

          fetch('/lead-scout/' + runId + '/demos/preview', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'X-CSRF-Token': token
            },
            body: JSON.stringify({
              styleKey: designBox.value,
              domain: domainBox.value
            })
          })
            .then(function (r) { return r.json(); })
            .then(draw)
            .catch(function () {
              preview.innerHTML =
                '<div class="alert alert-danger">That preview could not be built.</div>';
            });
        }

        designBox.addEventListener('change', load);
        domainBox.addEventListener('change', load);

        buildBtn.addEventListener('click', function () {
          if (!ready.length) return;

          buildBtn.disabled = true;
          buildBtn.textContent = 'Queueing ' + ready.length + ' sites…';

          /* THE SAME ENDPOINT THE WIZARD'S "Build all" POSTS TO. It owns the
             credit check, the vetting and the job row. */
          fetch('/api/generate-batch', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
              'X-CSRF-Token': token
            },
            body: JSON.stringify({ sites: ready })
          })
            .then(function (r) { return r.json(); })
            .then(function (answer) {
              if (answer && answer.redirect) {
                window.location = answer.redirect;
                return;
              }

              buildBtn.disabled = false;
              buildBtn.textContent = 'Build ' + ready.length + ' demo sites';
              preview.insertAdjacentHTML('afterbegin',
                '<div class="alert alert-danger">'
                + esc((answer && answer.error) || 'That batch could not be queued.')
                + '</div>');
            })
            .catch(function () {
              buildBtn.disabled = false;
              buildBtn.textContent = 'Build ' + ready.length + ' demo sites';
            });
        });

        load();
      }());
    </script>`;
}

/**
 * The token out of the hidden CSRF field.
 *
 * THE FIELD IS AN <input>, AND fetch NEEDS THE VALUE. Posting the markup as
 * a header sends "<input ...>" where a token belongs, which every request
 * then fails on — and the failure reads as a server error rather than as a
 * header built out of HTML.
 */
function csrfTokenOf(field) {
  const found = String(field || '').match(/value="([^"]*)"/);

  return found ? found[1] : '';
}

/** The ticked leads of one run, in the order the results screen shows them. */
async function tickedLeads(runId, userId) {
  return Lead.find({ run: runId, user: userId, selected: true })
    .sort({ 'design.score': -1 })
    .lean();
}

/* THE SCREEN. Reached by the Build button on the results table, which posts
 * the ticks on its way here — so what is previewed is always what is
 * currently ticked and never a selection from an earlier visit. */
router.post('/lead-scout/:id/demos', requireAuth, async (req, res) => {
  try {
    const run = await ownedRun(req.params.id, req.user._id);

    if (!run) {
      return send(res, page({ status: 404, title: 'Lead Scout', body: '<p>No such search.</p>' }, res));
    }

    /* THE TICKS ARRIVE WITH THE REQUEST and are saved before anything is
     * previewed, for the reason the formaction note on the button states. */
    await saveSelection(run, req.user._id, req.body && req.body.lead, req.id);

    const leads = await tickedLeads(run._id, req.user._id);
    const domains = await poolDomains();
    const designs = demoDesigns();

    if (!leads.length) {
      return send(res, page({
        title: 'Build demo sites',
        body: '<p class="lead">No leads are ticked.</p>'
          + '<p class="text-white-50">Tick the ones worth pitching to, then press Build demo sites.</p>'
          + `<a class="btn btn-primary mt-3" href="/lead-scout/${run._id}">Back to the results</a>`,
      }, res));
    }

    if (!domains.length) {
      return send(res, page({
        title: 'Build demo sites',
        body: '<p class="lead">There are no website domains in the pool.</p>'
          + '<p class="text-white-50">Add one under Domains before building demos.</p>'
          + `<a class="btn btn-primary mt-3" href="/lead-scout/${run._id}">Back</a>`,
      }, res));
    }

    /* ⚠ MODES.SAMPLE — 100 CREDITS, NOT 800.
     *
     * A demo is a one-page design sample. Priced as Local Website Options,
     * a batch of thirteen read 10,400 credits on this screen against the
     * 1,300 it will actually cost — which is a screen that talks somebody
     * out of a batch they can afford. */
    const cost = checkCredits(req.user, {}, { siteMode: MODES.SAMPLE });

    return send(res, page({
      title: 'Build demo sites',
      body: demoScreen({ run, leads, domains, designs, cost, csrf: res.locals.csrfField || '' }),
    }, res));

  } catch (err) {
    log.error('leadScout.demos.failed', err, { requestId: req.id });
    send(res, page({ status: 500, title: 'Error', body: '<p>That screen could not be built.</p>' }, res));
  }
});

/**
 * The preview, as JSON.
 *
 * SEPARATE FROM THE SCREEN so changing the design or the domain re-prices
 * and re-previews without a page load — and so the rows the Build button
 * posts are the rows that were actually shown. A screen that previewed one
 * thing and submitted another is the defect the review step in the wizard
 * exists to prevent.
 */
router.post('/lead-scout/:id/demos/preview', requireAuth, express.json({ limit: '256kb' }), async (req, res) => {
  try {
    const run = await ownedRun(req.params.id, req.user._id);

    if (!run) return res.status(404).json({ rows: [], errors: [], needed: 0, available: 0 });

    const leads = await tickedLeads(run._id, req.user._id);
    const domains = await poolDomains();
    const designs = demoDesigns();

    /* THE POSTED VALUES ARE CHECKED AGAINST THE LISTS, not trusted. They
     * come off a form, so they are whatever was posted — and a design id
     * this build cannot look up is the fallback-without-complaint failure
     * all over again. */
    const domain = domains.includes(String(req.body && req.body.domain))
      ? String(req.body.domain)
      : domains[0];

    /* ⚠ styleKey, NOT design. The posted name changed with the product on
     * 10 December; `design` is still read as a fallback so a page left open
     * across the deploy picks the first theme rather than silently
     * building whatever the build falls back to. */
    const asked = String((req.body && (req.body.styleKey || req.body.design)) || '');

    const styleKey = designs.some(d => d.id === asked)
      ? asked
      : (designs[0] && designs[0].id) || '';

    /* THE NAV'S SERVICE NAMES. One OpenAI call per trade, stored on the run
     * — so the second preview of the same run costs nothing and shows the
     * same menu the build will write. See utils/leadScout/demoServices.js. */
    const named = await navServicesFor({
      run,
      leads,
      city: (run.cities || [])[0] || '',
    });

    const { rows, errors } = demoEntries({
      leads,
      domain,
      styleKey,
      services: named.services,

      /* ⚠ THE RUN, SO THE BUILDER CAN FIND THE SCOUTED LOGOS. The files
       * live in that run's own folder, and the builder resolves the lead
       * id against it — see utils/leadScout/demoLogo.js. */
      runId: String(run._id),
    });

    const cost = checkCredits(req.user, {}, { siteMode: MODES.SAMPLE });

    log.info('leadScout.demos.previewed', {
      requestId: req.id,
      runId: String(run._id),
      ticked: leads.length,
      rows: rows.length,
      errors: errors.length,
      styleKey,
      servicesFetched: named.fetched,
      servicesMissing: named.missing,
    });

    return res.json({
      rows,
      errors,
      needed: (cost.totalCost || 0) * rows.length,
      available: cost.available || 0,

      /* SAID ON THE SCREEN. A demo whose menu could not be named still
       * builds — see the header of demoServices.js — but the person
       * pressing the button should know which ones will look plain. */
      unnamed: named.missing,
    });

  } catch (err) {
    log.error('leadScout.demos.preview.failed', err, { requestId: req.id });

    res.status(500).json({
      rows: [],
      errors: [{ line: 0, reason: 'That preview could not be built.' }],
      needed: 0,
      available: 0,
    });
  }
});

/* ---------------------------------------------------------- deleting one */

/**
 * What a delete actually removes, said once so the screen and the handler
 * cannot describe it differently.
 *
 * ⚠ THE DEMO SITES ARE NOT IN IT, and that is the judgement in this whole
 * feature. A demo is a PUBLISHED WEBSITE on a real address, with its own
 * row, its own expiry and its own delete flow that unpublishes it from
 * Cloudflare first. Deleting a search here must not quietly take live
 * websites down with it, and deleting the LeadRun does not — the demo rows
 * belong to CloudflareSite and are reached from Your websites.
 *
 *     WHAT GOES IS THE SEARCH AND WHAT IT FOUND. WHAT STAYS IS ANYTHING
 *     THAT WAS BUILT FROM IT.
 */
async function removeRun(run) {
  const runId = String(run._id);

  /* THE LEADS FIRST, because a run row without its leads is a screen that
   * loads and says nothing, while leads without their run are rows no
   * screen can reach. If this fails half way, the run is still listed and
   * the delete can be pressed again. */
  const leads = await Lead.deleteMany({ run: run._id, user: run.user });

  /* THE FILES. Screenshots and the logos lifted off each business's site.
   * `leads/<run>/`, not `leads/<run>/shots/` — the shots folder is the
   * only thing in there today and leaving an empty parent behind would
   * accumulate one per deleted run for ever.
   *
   * ⚠ BUILT FROM shotDirFor() RATHER THAN JOINED HERE, so this cannot
   * point somewhere else if that function ever moves. Its parent is taken
   * with path.dirname for the same reason. */
  const dir = path.dirname(shotDirFor(runId));

  let files = false;

  try {
    await require('fs/promises').rm(dir, { recursive: true, force: true });
    files = true;
  } catch (err) {
    /* THE ROWS ARE ALREADY GONE. A folder that could not be removed is
     * disk nobody is using, not a failed delete — and reporting failure
     * here would invite a second press that finds nothing to delete. */
    log.error('leadScout.delete.files', err, { runId });
  }

  await LeadRun.deleteOne({ _id: run._id, user: run.user });

  return { leads: leads.deletedCount || 0, files };
}

/* THE CONFIRM SCREEN. A run is a search that was paid for, the leads it
 * found, and the screenshots every grade is a claim about — so the list's
 * Delete is a link to here rather than a button that acts. */
router.get('/lead-scout/:id/delete', requireAuth, async (req, res) => {
  try {
    const run = await ownedRun(req.params.id, req.user._id);

    if (!run) {
      return send(res, page({ status: 404, title: 'Lead Scout', body: '<p>No such search.</p>' }, res));
    }

    const leads = await Lead.countDocuments({ run: run._id, user: req.user._id });
    const demos = await Lead.countDocuments({ run: run._id, user: req.user._id, demo: { $ne: null } });

    return send(res, page({
      title: 'Delete this search',
      body: `
        <h1 class="h3">Delete this search?</h1>
        <p class="lead">
          ${esc((run.trades || []).join(', '))} in ${esc((run.cities || []).join(', '))}
        </p>

        <div class="alert alert-warning">
          <strong>This cannot be undone.</strong>
          <ul class="small mb-0 mt-1">
            <li>${leads} lead${1 === leads ? '' : 's'}, with their emails, owners and grades</li>
            <li>Every screenshot and every logo taken from their websites</li>
            <li>Running the same search again costs another DataForSEO search</li>
          </ul>
        </div>

        ${demos ? `
        <!-- ⚠ SAID BECAUSE IT IS THE OBVIOUS FEAR. Somebody who has built
             demos will not press this unless they are told the websites
             stay up. -->
        <div class="alert alert-info">
          <strong>The ${demos} demo website${1 === demos ? '' : 's'} built from this search
          ${1 === demos ? 'stays' : 'stay'} up.</strong>
          <div class="small mt-1">
            They are published websites with their own addresses. Delete them
            from <a class="link-light" href="/cloudflare-sites">Your websites</a>
            if you want them gone.
          </div>
        </div>` : ''}

        <form method="post" action="/lead-scout/${run._id}/delete" class="mt-3">
          ${res.locals.csrfField || ''}
          <button class="btn btn-danger" type="submit">Delete this search</button>
          <a class="btn btn-outline-light ms-2" href="/lead-scout">Keep it</a>
        </form>`,
    }, res));

  } catch (err) {
    log.error('leadScout.deleteForm.failed', err, { requestId: req.id });
    send(res, page({ status: 500, title: 'Error', body: '<p>That screen could not be loaded.</p>' }, res));
  }
});

router.post('/lead-scout/:id/delete', requireAuth, async (req, res) => {
  try {
    const run = await ownedRun(req.params.id, req.user._id);

    if (!run) {
      return send(res, page({ status: 404, title: 'Lead Scout', body: '<p>No such search.</p>' }, res));
    }

    /* ⚠ NOT WHILE IT IS STILL RUNNING. The job writes leads and
     * screenshots as it goes, so a delete mid-run removes the rows and the
     * folder and the job carries on recreating both — leaving a run that
     * was deleted, is not listed, and is still writing to disk. */
    if ('queued' === run.status || 'running' === run.status) {
      return send(res, page({
        status: 400,
        title: 'That search is still running',
        body: `<h1 class="h3">That search is still running</h1>
               <p class="lead">
                 Wait for it to finish, then delete it. Deleting it now would
                 leave it writing files nothing can reach.
               </p>
               <a class="btn btn-primary mt-3" href="/lead-scout">Back</a>`,
      }, res));
    }

    const gone = await removeRun(run);

    log.info('leadScout.deleted', {
      requestId: req.id,
      runId: String(run._id),
      leads: gone.leads,
      filesRemoved: gone.files,
    });

    return res.redirect('/lead-scout');

  } catch (err) {
    log.error('leadScout.delete.failed', err, { requestId: req.id });
    send(res, page({
      status: 500,
      title: 'Error',
      body: `<h1>We could not delete that</h1>
             <p class="lead">Nothing was removed. Try again.</p>
             <a class="btn btn-primary mt-3" href="/lead-scout">Back</a>`,
    }, res));
  }
});

/* ------------------------------------------------------------- the CSV */

const LIST_COLUMNS = ['url', 'business', 'email', 'phone', 'owner', 'address'];

function csvCell(value) {
  const text = String(value == null ? '' : value);

  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

router.get('/lead-scout/:id/leads.csv', requireAuth, async (req, res) => {
  try {
    const run = await ownedRun(req.params.id, req.user._id);

    if (!run) return res.status(404).send('No such search.');

    const leads = await Lead.find({ run: run._id }).sort({ 'design.score': -1 }).lean();

    /* THE SAME SIX COLUMNS AS THE COMMAND-LINE TOOL WRITES, in the same
     * order. Two files called leads.csv that differ by a column is the
     * kind of thing that is only noticed inside a mail merge. */
    const body = '﻿'
      + LIST_COLUMNS.join(',') + '\n'
      + leads.map(l => LIST_COLUMNS.map(c => csvCell(l[c])).join(',')).join('\n')
      + '\n';

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="leads.csv"');
    res.send(body);
  } catch (err) {
    log.error('leadScout.csv.failed', err, { requestId: req.id });
    res.status(500).send('That file could not be built.');
  }
});

/* ------------------------------------------------------ the screenshots */

/* WHAT MAY COME OUT OF A RUN'S FOLDER, and nothing else.
 *
 * An allow-list of extensions rather than a lookup of whatever arrives:
 * the folder holds screenshots this app wrote and LOGOS TAKEN OFF OTHER
 * PEOPLE'S WEBSITES, and the second kind is a file a stranger chose. */
const SERVABLE = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
};

router.get('/lead-scout/:id/shots/:file', requireAuth, async (req, res) => {
  try {
    const run = await ownedRun(req.params.id, req.user._id);

    if (!run) return res.status(404).end();

    /* ⚠ THE FILENAME IS NOT A PATH, AND IT IS CHECKED RATHER THAN TRUSTED.
     *
     * This parameter comes off a URL. `basename` alone would still accept
     * a name that walked nowhere useful but did not belong here, so the
     * shape is pinned: the characters scanSite writes and nothing else.
     * The Lead rows store a bare filename for the same reason — see the
     * note in utils/leadScout/scoutJob.js. */
    const file = String(req.params.file || '');

    if (!/^[A-Za-z0-9._-]+$/.test(file) || file.includes('..')) return res.status(400).end();

    const type = SERVABLE[path.extname(file).toLowerCase()];
    if (!type) return res.status(400).end();

    const full = path.join(shotDirFor(run._id), file);

    if (!fs.existsSync(full)) return res.status(404).end();

    res.setHeader('Content-Type', type);
    res.setHeader('Cache-Control', 'private, max-age=86400');

    /* ⚠⚠ AN SVG IS A DOCUMENT, NOT A PICTURE, AND THIS ONE IS A STRANGER'S.
     *
     * The logos served here were taken off the lead's own website. An SVG
     * can carry <script>, and a browser that opens one directly RUNS IT —
     * on this origin, with this user's session cookie. That is a
     * cross-site scripting hole handed to any business whose website we
     * scanned, which is every business in the tool.
     *
     *     AN <img src> CANNOT RUN THE SCRIPT IN AN SVG. A TAB OPENED
     *     ON THE SAME URL CAN, AND THE TABLE LINKS TO IT.
     *
     * So every file out of this folder is served under a policy that
     * allows nothing at all, and `sandbox` drops it into an opaque origin
     * where there is no session to reach. nosniff stops a browser
     * deciding a .png full of markup is really HTML.
     *
     * Stripping the script instead was the alternative. It is a parser
     * against an attacker, which is a race this does not need to enter
     * when the logo only ever has to be LOOKED at. */
    res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
    res.setHeader('X-Content-Type-Options', 'nosniff');

    fs.createReadStream(full).pipe(res);
  } catch (err) {
    log.error('leadScout.shot.failed', err, { requestId: req.id });
    res.status(500).end();
  }
});

module.exports = router;
module.exports.MAX_ACTIVE = MAX_ACTIVE;
module.exports.ownedRun = ownedRun;
