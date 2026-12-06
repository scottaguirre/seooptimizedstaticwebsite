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

const { DEFAULTS, TRADES } = require('../utils/leadScout/runScout');
const { shotDirFor } = require('../utils/leadScout/scoutJob');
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

    const rows = runs.map(r => `
      <tr>
        <td><a class="link-light" href="/lead-scout/${r._id}">${esc(r.cities.join(', '))}</a></td>
        <td class="text-white-50">${esc(r.trades.join(', '))}</td>
        <td>${statusBadge(r.status)}</td>
        <td class="text-end">${'done' === r.status ? r.counts.leads : '—'}</td>
        <td class="text-end text-white-50">${'done' === r.status ? r.counts.scanned : '—'}</td>
        <td class="text-white-50 small">${new Date(r.createdAt).toISOString().slice(0, 16).replace('T', ' ')}</td>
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

      <form method="post" action="/lead-scout" class="card p-4 mb-5 text-white">
        ${res.locals.csrfField || ''}
        <div class="row g-3">
          <div class="col-md-5">
            <label class="form-label" for="city">City</label>
            <input class="form-control" id="city" name="city" required
                   placeholder="Houston,Texas,United States"
                   value="">
            <div class="form-text text-white-50">
              City, state, country — the form DataForSEO expects.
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
              <option value="6" selected>6 — visibly behind (default)</option>
              <option value="5">5 — generic templates too</option>
              <option value="0">0 — everything that was graded</option>
            </select>
            <div class="form-text text-white-50">
              A site is scored 0–10 for how dated it looks. Higher is worse.
            </div>
          </div>

          <div class="col-md-8 text-md-end">
            <button class="btn btn-primary btn-lg" type="submit">Find leads</button>
          </div>
        </div>
      </form>

      <h2 class="h5 mb-3">Your runs</h2>
      ${runs.length ? `
      <table class="table table-navy table-hover align-middle">
        <thead><tr>
          <th>City</th><th>Type</th><th>Status</th>
          <th class="text-end">Leads</th><th class="text-end">Scanned</th><th>Started</th>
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
      cities: [city],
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
        <button class="btn btn-primary" type="submit">Save selection</button>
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
    const posted = req.body && req.body.lead;
    const ids = (Array.isArray(posted) ? posted : (posted ? [posted] : []))
      .map(String)
      .filter(v => /^[0-9a-f]{24}$/i.test(v));

    /* SCOPED TO THIS RUN AND THIS USER. The ids come off a form, so they
     * are whatever was posted — ticking somebody else's lead must not be a
     * matter of knowing its id. */
    await Lead.updateMany({ run: run._id, user: req.user._id }, { $set: { selected: false } });

    if (ids.length) {
      await Lead.updateMany(
        { _id: { $in: ids }, run: run._id, user: req.user._id },
        { $set: { selected: true } }
      );
    }

    log.info('leadScout.selected', {
      requestId: req.id,
      runId: String(run._id),
      selected: ids.length,
    });

    res.redirect(`/lead-scout/${run._id}`);
  } catch (err) {
    log.error('leadScout.select.failed', err, { requestId: req.id });
    send(res, page({ status: 500, title: 'Error', body: '<p>That selection could not be saved.</p>' }, res));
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
