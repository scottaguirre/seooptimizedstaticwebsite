// tools/github-to-cloudflare.js
//
// Moving a domain from the GitHub pool to the Cloudflare Websites pool.
//
// WHY — Edwin, 28 November: "I would like to use those domains with
// cloudflare and not show the github option in the sidebar."
//
// The sidebar half was two rows in utils/appHeader.js. This is the other
// half, and it is not a flag flip. Three things make it one at a time:
//
//   1. `account` IS REQUIRED ON A NON-GITHUB ROW. models/Domain.js:
//      `required() { return 'github' !== this.target; }`. A GitHub row has
//      no Cloudflare account, by design — "a GitHub row has no Cloudflare
//      account and must not be made to invent one". So the move must be
//      given one, and a bare `{ $set: { target: 'cfsite' } }` through
//      updateOne() would WRITE AN INVALID ROW, because update validators
//      are off by default in Mongoose. It would look like it worked.
//
//   2. DNS IS NOT IN THE DATABASE. A GitHub domain's A records point at
//      185.199.108-111.153, set at the registrar. Cloudflare serves nothing
//      until the NAMESERVERS move to Cloudflare, which happens at the
//      registrar and cannot be done from here. The flag decides which
//      dropdown the domain appears in; the nameservers decide who answers.
//
//   3. SOME OF THESE ARE LIVE. Edwin, asked directly, said so. Moving the
//      nameservers on a domain with a published GitHub Pages site takes
//      that site down the moment it propagates, and it stays down until
//      the same site is rebuilt and published on Cloudflare.
//
//      A MIGRATION THAT IS SAFE FOR MOST ROWS IS NOT SAFE FOR THE ROW
//      SOMEBODY IS USING. So this refuses those by default and names them.
//
// WHAT IT DOES
//
//   --list                        every target:'github' domain, what is
//                                 published on it, and whether it can move
//   --accounts                    the Cloudflare accounts available
//   --move <domain> --account <label>
//                                 move one domain; refused if a site is
//                                 published on it unless --force
//   --move-empty --account <label>
//                                 move every domain with nothing published
//
// Nothing here deletes a repository, touches GitHub, or changes DNS. The
// worst it does is change which dropdown a domain appears in, and --undo
// puts it back.
//
//   node tools/github-to-cloudflare.js --list

'use strict';

require('dotenv').config();

const mongoose = require('mongoose');

const Domain = require('../models/Domain');
const GeneratedSite = require('../models/GeneratedSite');
const CloudflareAccount = require('../models/CloudflareAccount');

const { githubDomains } = require('../utils/domainPool');

/* THE RECORDS A MOVED DOMAIN NEEDS, printed rather than set.
 *
 * utils/github/setupDomain.js carries the GitHub ones for the same reason
 * and says why: "it cannot touch DNS. The A records live at whoever the
 * domain was registered with". The Cloudflare side is the same in reverse
 * — the nameservers are changed at the registrar, and Cloudflare's own
 * dashboard is where the pair to use is shown. */
const DNS_NOTE = [
  'DNS IS NOT DONE BY THIS TOOL, and the domain serves nothing until it is:',
  '',
  '  1. Add the domain as a zone in the Cloudflare account above.',
  '  2. Cloudflare shows you two nameservers. Set them at the registrar,',
  '     replacing whatever is there now.',
  '  3. Wait for Cloudflare to report the zone active (up to 24 hours).',
  '',
  'Until step 3 finishes the old A records still answer, so a live GitHub',
  'site keeps serving. After it, GitHub Pages stops being reachable on this',
  'domain and the Cloudflare side has to have been built.',
].join('\n');

/* -------------------------------------------------------------- the reading */

/**
 * What is published on a domain, as a count and the newest date.
 *
 * publishedAt RATHER THAN A FLAG, because that is what the model stores and
 * why: "a date answers 'is this live, and how stale is it'". A row with no
 * publishedAt was built and never pushed, which is exactly the row that is
 * safe to move.
 */
async function liveOn(domainId) {
  const rows = await GeneratedSite
    .find({ domain: domainId, publishedAt: { $ne: null } })
    .select('repo businessName publishedAt')
    .sort({ publishedAt: -1 })
    .lean();

  return rows;
}

async function survey() {
  const domains = await Domain.find(githubDomains(false)).sort({ domain: 1 }).lean();

  const out = [];

  for (const row of domains) {
    const live = await liveOn(row._id);

    /* BUILT BUT NOT PUBLISHED IS COUNTED SEPARATELY. It does not block a
     * move — nothing is serving — but somebody looking at this list wants
     * to know the work exists before the domain changes hands. */
    const built = await GeneratedSite.countDocuments({ domain: row._id });

    out.push({
      id: String(row._id),
      domain: row.domain,
      enabled: false !== row.enabled,
      installation: row.githubInstallationId || '',
      setupOk: Boolean(row.githubSetupOk),
      live,
      built,
      canMove: 0 === live.length,
    });
  }

  return out;
}

/* -------------------------------------------------------------- the writing */

/**
 * Move one row, through the document so the schema is enforced.
 *
 * .save(), NEVER updateOne(). Mongoose runs validators on save and NOT on
 * update unless asked — so the one write that would quietly produce a
 * `cfsite` row with no `account`, which every Cloudflare path then assumes
 * is there, is the convenient one.
 *
 *     THE SHORTCUT THAT SKIPS VALIDATION IS THE SHORTCUT THAT WRITES
 *     THE ROW NOTHING LATER CAN READ.
 */
async function move(domainName, accountLabel, { force = false } = {}) {
  const row = await Domain.findOne({ domain: domainName });

  if (!row) throw new Error(`no domain row for ${domainName}`);

  if ('github' !== row.target) {
    throw new Error(`${domainName} is target '${row.target}', not 'github' — nothing to move`);
  }

  const account = await CloudflareAccount.findOne({ label: accountLabel });

  if (!account) {
    const all = await CloudflareAccount.find().select('label').lean();
    throw new Error(`no Cloudflare account labelled "${accountLabel}". `
      + `Have: ${all.map(a => a.label).join(', ') || '(none)'}`);
  }

  const live = await liveOn(row._id);

  if (live.length && !force) {
    throw new Error(`${domainName} has ${live.length} published site(s) on it: `
      + `${live.map(s => s.repo).join(', ')}. `
      + 'Moving it means those stop being served once the nameservers change. '
      + 'Pass --force only when you have decided that.');
  }

  /* THE GITHUB FIELDS ARE LEFT ALONE, DELIBERATELY. githubInstallationId is
   * how utils/github/ reaches the account that still owns the repositories,
   * and the repositories are not deleted by this. Clearing it here would
   * make --undo a guess. */
  row.target = 'cfsite';
  row.account = account._id;

  await row.save();

  return { domain: row.domain, account: account.label, live: live.length };
}

/** Put one back, for when a move was wrong. */
async function undo(domainName) {
  const row = await Domain.findOne({ domain: domainName });

  if (!row) throw new Error(`no domain row for ${domainName}`);

  if ('cfsite' !== row.target) {
    throw new Error(`${domainName} is target '${row.target}' — only a 'cfsite' row can go back`);
  }

  if (!row.githubInstallationId) {
    throw new Error(`${domainName} has no githubInstallationId, so it was never a GitHub row`);
  }

  row.target = 'github';
  row.account = undefined;

  await row.save();

  return { domain: row.domain };
}

/* -------------------------------------------------------------- the printing */

function printList(rows) {
  if (!rows.length) {
    console.log('No domains with target: \'github\'. Nothing to move.');
    return;
  }

  console.log(`${rows.length} GitHub domain(s)\n`);

  const movable = rows.filter(r => r.canMove);
  const blocked = rows.filter(r => !r.canMove);

  if (movable.length) {
    console.log('CAN MOVE — nothing published on these:\n');

    for (const r of movable) {
      const note = r.built ? `${r.built} site(s) built, none published` : 'no sites';
      console.log(`  ${r.domain.padEnd(34)} ${note}${r.enabled ? '' : '  (disabled)'}`);
    }

    console.log('');
  }

  if (blocked.length) {
    console.log('LIVE — moving these takes the sites below down:\n');

    for (const r of blocked) {
      console.log(`  ${r.domain}`);

      for (const s of r.live) {
        const when = new Date(s.publishedAt).toISOString().slice(0, 10);
        console.log(`      ${when}  ${s.repo}${s.businessName ? `  (${s.businessName})` : ''}`);
      }
    }

    console.log('');
  }

  console.log(`${movable.length} can move now, ${blocked.length} are serving something.`);

  if (movable.length) {
    console.log('\n  node tools/github-to-cloudflare.js --move-empty --account "<label>"');
  }
}

/* ------------------------------------------------------------------ the door */

function arg(flag) {
  const i = process.argv.indexOf(flag);
  return i > -1 ? process.argv[i + 1] : null;
}

const has = flag => process.argv.includes(flag);

async function main() {
  if (!process.env.MONGO_URI) {
    console.error('MONGO_URI is not set. This reads the live domain list, so it '
      + 'has to be the database the app uses.');
    process.exitCode = 1;
    return;
  }

  await mongoose.connect(process.env.MONGO_URI);

  try {
    if (has('--accounts')) {
      const all = await CloudflareAccount.find().select('label accountId enabled').lean();

      for (const a of all) {
        console.log(`  ${a.label.padEnd(24)} ${a.accountId}${a.enabled ? '' : '  (disabled)'}`);
      }

      if (!all.length) console.log('  (no Cloudflare accounts)');

      return;
    }

    if (has('--move')) {
      const name = arg('--move');
      const account = arg('--account');

      if (!account) throw new Error('--move needs --account "<label>". --accounts lists them.');

      const done = await move(name, account, { force: has('--force') });

      console.log(`${done.domain} moved to the Cloudflare Websites pool, `
        + `account "${done.account}".`);

      if (done.live) console.log(`\n⚠ ${done.live} published site(s) were on it. They still serve until DNS changes.`);

      console.log(`\n${DNS_NOTE}`);

      return;
    }

    if (has('--move-empty')) {
      const account = arg('--account');

      if (!account) throw new Error('--move-empty needs --account "<label>". --accounts lists them.');

      const rows = await survey();
      const movable = rows.filter(r => r.canMove);

      if (!movable.length) {
        console.log('Nothing to move — every GitHub domain has a published site on it.');
        return;
      }

      for (const r of movable) {
        await move(r.domain, account);
        console.log(`  moved  ${r.domain}`);
      }

      console.log(`\n${movable.length} domain(s) moved, account "${account}".`);
      console.log(`${rows.length - movable.length} left on GitHub because something is serving on them.`);
      console.log(`\n${DNS_NOTE}`);

      return;
    }

    if (has('--undo')) {
      const done = await undo(arg('--undo'));
      console.log(`${done.domain} is back in the GitHub pool.`);
      return;
    }

    printList(await survey());
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  });
}

module.exports = { survey, move, undo, liveOn, DNS_NOTE };
