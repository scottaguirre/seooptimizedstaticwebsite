#!/usr/bin/env node
//
// tools/lead-scout.js — find local practices whose websites are dated.
//
//   node tools/lead-scout.js --city "Austin,Texas,United States"
//   node tools/lead-scout.js --city "Leander,Texas,United States" \
//                            --trade chiropractor --trade "eye doctor" \
//                            --depth 40 --out leads
//
// WHAT COMES OUT: out/leads.html — a ranked page, worst site first, each with
// a phone screenshot and the specific, checkable reasons it scored.
//
//
// THE FILTERS, IN ORDER, AND WHY EACH DROPS WHAT IT DROPS
//
//   has a website     a practice with none is a different (easier) pitch and
//                     fails the email condition by definition
//   reachable         a dead domain is not a lead
//   SHOWS AN EMAIL    Edwin's condition: he writes to them by hand, so a
//                     practice with only a contact form is no use to him
//   scored > 0        a genuinely good site is not a lead either
//
// THE TOOL NEVER RECORDS AN EMAIL ADDRESS. It records whether one is on the
// page and WHICH page, and the report links there. Reading it is a human
// opening a contact page, which is what it would have been anyway.
//
//
// WHAT IT COSTS. $0.002 per city/trade search at DataForSEO. Six searches is
// about a cent. Fetching the practices' own sites is free, and paced — see
// GAP_MS. The run prints the exact figure at the end.

'use strict';

/* THE SAME .env THE SERVER READS.
   server.js line 3 does this and every credential in the app comes from it,
   so a tool that did not was a tool that always reported the credentials
   missing — which is exactly how the first run of this went. Resolved from
   the project root rather than the shell's cwd, so it works from anywhere. */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const fs = require('fs');
const path = require('path');

const { runScout, DEFAULTS, TRADES } = require('../utils/leadScout/runScout');

/* TRADES, GAP_MS and sleep() MOVED TO utils/leadScout/runScout.js with the
   pipeline that used them. TRADES is imported back because --help prints
   the default list, and a help text that names a different default from the
   one that runs is worse than no help text. */

function parseArgs(argv) {
  /* `look: 6` IS ON BY DEFAULT, AND THAT IS THE CHANGE OF 5 DECEMBER.
   *
   * Edwin, on a lead whose markup was a mess but whose page looked tidy:
   * *"the problem is it looks good, owners care more about how it looks"*.
   * He is right, and the judge that could have caught it was only ever used
   * to SORT. See the filter after the vision pass. `--look 0` turns it off. */
  const out = { ...DEFAULTS, cities: [], trades: [], outDir: 'leads' };

  for (let i = 0; i < argv.length; i++) {
    const next = () => argv[++i];
    switch (argv[i]) {
      case '--city':     out.cities.push(next()); break;
      case '--trade':    out.trades.push(next()); break;
      case '--depth':    out.depth = Number(next()); break;
      case '--out':      out.outDir = next(); break;
      case '--min':      out.minScore = Number(next()); break;
      case '--look':     out.look = Number(next()); break;
      case '--chains':   out.keepChains = true; break;
      case '--no-judge': out.judge = false; break;
      case '--no-owner': out.owner = false; break;
      case '--help':
      case '-h':         out.help = true; break;
      default:
        throw new Error(`unknown option ${argv[i]}`);
    }
  }

  if (!out.trades.length) out.trades = TRADES;
  return out;
}

const HELP = `
  lead-scout — local practices with dated websites

    --city  "Austin,Texas,United States"   repeatable, required
    --trade "chiropractor"                 repeatable (default: all three)
    --depth 40                             results per search (max 700)
    --min   0                              drop sites scoring under this on FACTS
                                           (the ranking is the design score, not this)
    --look  6                              drop sites the vision pass rates BETTER
                                           than this. 0-2 is "current and
                                           considered", 6-8 is "visibly behind".
                                           --look 0 keeps everything, as before.
    --chains                               keep national chains (dropped by default)
    --no-judge                             skip the vision pass (no OpenAI calls)
    --no-owner                             skip the owner lookup (one text call
                                           per QUALIFIED lead, after the look
                                           filter — four on a typical run)
    --out   leads                          output folder

  Needs DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD — the same credentials
  keyword research already uses.
`;

async function main() {
  const opt = parseArgs(process.argv.slice(2));

  if (opt.help || !opt.cities.length) {
    console.log(HELP);
    process.exit(opt.help ? 0 : 1);
  }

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

  const shotDir = path.join(opt.outDir, 'shots');
  fs.mkdirSync(shotDir, { recursive: true });

  /* THE PIPELINE LIVES IN utils/leadScout/runScout.js SINCE 6 December, so
     the screen in the app and this command cannot drift apart. What is left
     here is the part a CLI owns: arguments in, files and console out.

     THE WRITERS ARE NOT PASSED, deliberately — runScout defaults to
     console.log and process.stdout.write, so this command's output is
     character for character what it was before the move. */
  const { leads, noSite, audit, stats } = await runScout({ ...opt, shotDir });

  const { costUsd, scanned, chainsDropped, collapsed, dropped,
          judged, unjudged, lookedFine, owners, ownersMissed,
          promptTokens, completionTokens } = stats;


  // ---- 3. report ----
  const file = path.join(opt.outDir, 'leads.html');
  fs.writeFileSync(file, renderReport(leads, { dropped, costUsd, opt, scanned,
                                              judged, unjudged, lookedFine, noSite,
                                              promptTokens, completionTokens }));

  /* ---- 3b. the audit, for comparing this against another scraper ----
   *
   * CSV RATHER THAN JSON, because the thing it gets compared against is a
   * CSV export from a commercial tool, and the comparison happens in a
   * spreadsheet. JSON would mean converting one of the two before you could
   * look at them side by side.
   *
   * A BOM, for the reason the batch template carries one: Excel on Windows
   * reads a CSV without one as the system codepage, and these rows hold
   * business names with accents in them. */
  const AUDIT_COLUMNS = ['name', 'trade', 'city', 'website', 'domain', 'phone',
    'address', 'email', 'emailPage', 'owner', 'rating', 'votes', 'placeId',
    'score', 'outcome', 'detail'];

  const csvCell = (value) => {
    const text = String(value == null ? '' : value);

    /* QUOTED WHEN IT HAS TO BE, AND NOT OTHERWISE. An address holds a comma
     * in every single row, and a business name can hold a quote — "Bob's
     * "Best" Clinic" would end the field early and shift every column after
     * it, which in a spreadsheet looks like bad data rather than bad CSV. */
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };

  /* ---- 3c. THE LIST, which is the thing being produced ----
   *
   * Edwin, 5 December: *"in the final list that the lead-scout is producing
   * I want the url, business name, email, phone number, business owner
   * name, address"*. Those six columns, in that order, and nothing else.
   *
   * SEPARATE FROM found.csv ON PURPOSE. That file is the AUDIT — every
   * listing the run saw and what became of it, fifteen columns wide,
   * written so a business missing from the report can be explained. This
   * one is the WORK: the leads that survived, with the fields you need in
   * front of you to write to them. A file that tries to be both is read as
   * neither.
   *
   * ONE ROW PER LEAD, in report order, so the worst-looking site is the
   * first line of the spreadsheet. */
  const LIST_COLUMNS = ['url', 'business', 'email', 'phone', 'owner', 'address'];

  const listFile = path.join(opt.outDir, 'leads.csv');

  const listRow = (l) => ({
    url: l.finalUrl || l.url || '',
    business: l.title || '',
    email: l.email || '',
    phone: l.phone || '',
    owner: l.owner || '',
    address: l.address || '',
  });

  const auditFile = path.join(opt.outDir, 'found.csv');

  fs.writeFileSync(auditFile, '﻿'
    + AUDIT_COLUMNS.join(',') + '\n'
    + audit.map(row => AUDIT_COLUMNS.map(c => csvCell(row[c])).join(',')).join('\n')
    + '\n');

  fs.writeFileSync(listFile, '﻿'
    + LIST_COLUMNS.join(',') + '\n'
    + leads
      .map((l) => {
        const row = listRow(l);
        return LIST_COLUMNS.map(c => csvCell(row[c])).join(',');
      })
      .join('\n')
    + '\n');

  console.log(`\n  ${leads.length} lead(s). Dropped: ${dropped.noEmail} with no email, ` +
              `${dropped.unreachable} unreachable, ${dropped.decentSite} with a decent site` +
              `${lookedFine ? `, ${lookedFine} that looked current` : ''}.`);
  console.log(`  DataForSEO cost: $${costUsd.toFixed(4)}`);
  if (judged) {
    console.log(`  Vision pass: ${judged} judged, ${unjudged} not. ` +
                `${promptTokens.toLocaleString()} prompt + ${completionTokens.toLocaleString()} completion tokens.`);
  }
  if (noSite.length) {
    console.log(`  ${noSite.length} practice(s) with NO WEBSITE — listed at the bottom of the `
      + 'report with phone and address. That is a call list, not an email list.');
  }

  if (opt.owner) {
    console.log(`  Owners: ${owners} found, ${ownersMissed} not named on their own site.`);
  }

  console.log(`  THE LIST (url, business, email, phone, owner, address): `
    + `${path.resolve(listFile)} (${leads.length} row${1 === leads.length ? '' : 's'})`);
  console.log(`  Report: ${path.resolve(file)}`);
  console.log(`  Every listing found, with what became of it: ${path.resolve(auditFile)} `
    + `(${audit.length} row${1 === audit.length ? '' : 's'})\n`);

  if (leads.some(l => !l.measured)) {
    console.log('  Note: some sites were not rendered, so the phone-overflow check');
    console.log('  did not run on them. `npm i -D playwright && npx playwright install chromium`\n');
  }
}

const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function renderReport(leads, { dropped, costUsd, opt, scanned, judged = 0, unjudged = 0, lookedFine = 0, noSite = [], promptTokens = 0, completionTokens = 0 }) {
  /* THE CALL LIST. No screenshot, no score, no email — a name, a number and
   * an address, which is everything a phone call needs and nothing a cold
   * email can use. Rendered as a plain table for that reason: it is a thing
   * to work down, not a thing to read. */
  const noSiteRows = !noSite.length ? '' : `
    <section class="nosite">
      <h2>${noSite.length} practice${noSite.length === 1 ? '' : 's'} with no website at all</h2>
      <p class="summary">
        Nothing to scan, screenshot or score — Google Maps lists them with no site.
        <strong>This is a call list, not an email list.</strong>
      </p>
      <table>
        <thead><tr><th>Practice</th><th>Phone</th><th>Address</th><th>Rating</th><th>Trade</th></tr></thead>
        <tbody>${noSite.map(b => `
          <tr>
            <td>${esc(b.title)}</td>
            <td>${b.phone ? `<a href="tel:${esc(String(b.phone).replace(/[^\d+]/g, ''))}">${esc(b.phone)}</a>` : '—'}</td>
            <td>${esc(b.address || b.city || '')}</td>
            <td>${b.rating != null ? `${b.rating}★ (${b.votes ?? 0})` : '—'}</td>
            <td>${esc(b.trade || '')}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </section>`;

  const rows = leads.map((l, i) => `
    <article class="lead">
      <div class="rank">${i + 1}</div>
      <div class="shot">${l.shot
        ? `<img src="${esc(path.relative(opt.outDir, l.shot))}" alt="${esc(l.title)} on a phone" loading="lazy">`
        : '<div class="noshot">no screenshot<br><small>Playwright not installed</small></div>'}</div>
      <div class="body">
        <h2>${esc(l.title)}</h2>
        <p class="meta">
          <a href="${esc(l.finalUrl)}" target="_blank" rel="noopener">${esc(l.domain || l.finalUrl)}</a>
          ${l.phone ? ` · ${esc(l.phone)}` : ''}
          ${l.rating != null ? ` · ${l.rating}★ (${l.votes ?? 0})` : ''}
        </p>
        <p class="meta">${esc(l.trade)} · ${esc(l.address || l.city)}${
          l.locations > 1 ? ` · <strong>${l.locations} locations</strong>` : ''}</p>
        ${l.design ? `
        <p class="design"><span class="dscore">${l.design.score}/10</span>
           <span class="era">${esc(l.design.era)}</span></p>
        <p class="verdict">${esc(l.design.verdict)}</p>
        <ul class="obs">${l.design.observations.map(o => `<li>${esc(o)}</li>`).join('')}</ul>
        ` : '<p class="design unjudged">not judged</p>'}

        <details class="facts">
          <summary>${l.reasons.length} checkable fact${l.reasons.length === 1 ? '' : 's'} for the email
                   · ${l.score}/${l.max}${l.measured ? '' : ' · not rendered'}</summary>
          <ul class="why">${l.reasons.map(r => `<li>${esc(r)}</li>`).join('')
            || '<li>nothing technically wrong with it</li>'}</ul>
        </details>
        <p class="email">${l.email
          ? `<a href="mailto:${esc(l.email)}">${esc(l.email)}</a>`
          : 'Email is on'}
          <span class="how">${l.email ? '· found on' : ''}
            <a href="${esc(l.emailPage)}" target="_blank" rel="noopener">${esc(l.emailPage)}</a>
            (${esc(l.how)})</span>
        </p>
      </div>
    </article>`).join('');

  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lead scout — ${leads.length} leads</title>
<style>
  :root{--navy:#0f1733;--brand:#6d3df5;--line:rgba(15,23,51,.12)}
  *{box-sizing:border-box}
  body{margin:0;padding:32px 24px 72px;background:#eef0f3;color:var(--navy);
       font:16px/1.5 -apple-system,"Helvetica Neue",Arial,sans-serif}
  header{max-width:1000px;margin:0 auto 28px}
  h1{font-size:26px;margin:0 0 6px}
  .summary{color:#5a6070;font-size:15px;margin:0}
  .lead{max-width:1000px;margin:0 auto 16px;background:#fff;border:1px solid var(--line);
        border-radius:14px;padding:20px;display:grid;
        grid-template-columns:44px 150px 1fr;gap:20px;align-items:start}
  .rank{font-size:26px;font-weight:800;color:var(--brand);line-height:1}
  .shot img{width:150px;border-radius:8px;border:1px solid var(--line);display:block}
  .noshot{width:150px;height:200px;border:1px dashed var(--line);border-radius:8px;
          display:flex;align-items:center;justify-content:center;text-align:center;
          color:#8a90a0;font-size:12px;padding:8px}
  h2{font-size:19px;margin:0 0 4px}
  .meta{margin:0 0 4px;font-size:14px;color:#5a6070}
  .meta a{color:var(--brand)}
  .design{margin:12px 0 4px;display:flex;align-items:baseline;gap:10px}
  .dscore{font-size:22px;font-weight:800;color:var(--brand)}
  .era{font-size:13px;color:#8a90a0}
  .design.unjudged .dscore,.design.unjudged{color:#8a90a0;font-size:14px;font-weight:600}
  .verdict{margin:0 0 8px;font-size:15.5px;color:#3f4552}
  .obs{margin:0 0 10px;padding-left:18px;font-size:14px;color:#5a6070}
  .obs li{margin-bottom:2px}
  .facts{margin:8px 0 0;font-size:13.5px;color:#5a6070}
  .facts summary{cursor:pointer;color:var(--brand)}
  .score{margin:10px 0 6px;font-weight:700}
  .why{margin:0;padding-left:18px;font-size:14.5px;color:#3f4552}
  .why li{margin-bottom:3px}
  .email{margin:12px 0 0;font-size:14px}
  .email a{color:var(--brand)}
  .how{color:#8a90a0}
  .nosite{max-width:1000px;margin:36px auto 0;padding:0 16px}
  .nosite h2{font-size:21px;margin:0 0 6px}
  .nosite table{width:100%;border-collapse:collapse;margin-top:14px;background:#fff;
    border-radius:10px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,.08)}
  .nosite th,.nosite td{text-align:left;padding:9px 12px;font-size:14.5px;
    border-bottom:1px solid #eceef2}
  .nosite th{background:#f6f7f9;font-size:13px;text-transform:uppercase;
    letter-spacing:.05em;color:#5a6070}
  .nosite tr:last-child td{border-bottom:none}
  .nosite td a{color:var(--brand);text-decoration:none}
  @media (max-width:700px){.lead{grid-template-columns:1fr}.shot img,.noshot{width:100%}}
</style></head><body>
<header>
  <h1>${leads.length} lead${leads.length === 1 ? '' : 's'}</h1>
  <p class="summary">
    ${esc(opt.cities.join(' · '))} — ${esc(opt.trades.join(', '))}.
    Scanned ${scanned} distinct sites. Skipped ${dropped.noEmail} with no email on the page,
    ${dropped.unreachable} unreachable, ${dropped.decentSite} scoring under ${opt.minScore}${lookedFine
      ? `, ${lookedFine} that looked current enough to leave alone`
      : ''}.
    DataForSEO cost $${costUsd.toFixed(4)}.${judged
      ? ` ${judged} graded by eye${unjudged ? `, ${unjudged} not` : ''};
          ${(promptTokens + completionTokens).toLocaleString()} tokens.`
      : ' No vision pass — ranked on technical signals only.'}
    ${(opt.look > 0 && leads.length && !judged) ? `
    <br><strong style="color:#b4231f">⚠ --look ${opt.look} did nothing: no screenshot was
    graded, so everything below qualified on its markup alone.${opt.judge
      ? ' Install Playwright (npx playwright install chromium) and run again.'
      : ' You passed --no-judge.'}</strong>` : ''}
    <br><strong>Sorted by how dated the page looks, not by the technical score.</strong>
  </p>
</header>
${rows || `<p style="max-width:1000px;margin:0 auto;padding:0 16px">No site scored badly enough to pitch.${
  noSite.length ? ' The practices below have no website at all, which is the easier call.' : ' Try another city, or --look 0 to see everything that was graded.'}</p>`}
${noSiteRows}
</body></html>`;
}

if (require.main === module) {
  main().catch(err => { console.error(`\n  ${err.message}\n`); process.exit(1); });
}

module.exports = { parseArgs, renderReport };
