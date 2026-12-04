// tools/wiki-probe.js
//
// Which wikis will actually accept a post, answered by asking them.
//
//   node tools/wiki-probe.js                      the built-in list
//   node tools/wiki-probe.js wikis.txt            one URL per line
//   node tools/wiki-probe.js --user NAME --pass X  also test logging in
//
// WHY THIS EXISTS. Edwin, 22 November, asked for a list of wikis with a
// posting API. Every list of that kind is somebody's recollection, and
// recollections about which free service still exists are wrong within
// months: the documentation fetch for Fandom, Miraheze, DokuWiki and
// EverybodyWiki all failed the same afternoon, and the MediaWiki
// bot-passwords manual 404'd.
//
//     A LIST OF SITES THAT MIGHT WORK IS WORTH LESS THAN ONE REQUEST
//     PER SITE.
//
// So this asks each wiki four questions, in order, stopping at the first
// no:
//
//   1. is there an api.php at all                 siteinfo
//   2. is the WRITE api on                        does action=edit exist
//   3. can an anonymous visitor create a page     restrictions / rights
//   4. can THIS account get an edit token         login + tokens
//
// Four is skipped unless --user and --pass are given. Three is the one
// that usually decides it.
//
// ⚠ IT WRITES NOTHING AND POSTS NOTHING. Every call is a GET except the
// login, and no page is created. Finding out whether a door is unlocked
// is not the same as walking through it, and a probe that left test
// pages on twenty wikis would be the rudest possible way to ask.
//
// THE PASSWORD IS A BOT PASSWORD, NOT THE ACCOUNT'S. MediaWiki issues
// them at Special:BotPasswords, scoped to what they may do and
// revocable on their own. Nothing here stores either one: they are read
// from the command line for the length of one run.

'use strict';

const https = require('https');
const fs = require('fs');

/**
 * Wikis worth asking about, as a starting point.
 *
 * NOT A LIST OF WIKIS THAT WORK. It is a list of wikis to ASK, which is
 * the only honest kind of list this file can carry. Edit it freely.
 */
const DEFAULT = [
  'https://en.wikipedia.org/w',
  'https://en.wikibooks.org/w',
  'https://en.wikiversity.org/w',
  'https://en.wikivoyage.org/w',
  'https://meta.miraheze.org/w',
  'https://community.fandom.com',
  'https://www.shoutwiki.com',
  'https://en.everybodywiki.com',
  /* wiki.gg IS A HOST, NOT A WIKI. Each wiki is its own subdomain, so
   * the bare domain has no api.php and never will. */
  'https://terraria.wiki.gg',
  'https://www.wikihow.com',
];

/**
 * A GET, retried once.
 *
 * ONE DROPPED REQUEST STRIKES A SITE OFF THE LIST, which is too high a
 * price for a timeout. Wikivoyage was reported as having no edit API on
 * the first run of this tool for exactly that reason.
 */
async function get(url, cookies = '') {
  const first = await once(url, cookies);

  if (!first.error) return first;

  await new Promise(r => setTimeout(r, 400));

  return once(url, cookies);
}

/** A GET that returns parsed JSON, or an explanation. */
function once(url, cookies = '') {
  return new Promise((resolve) => {
    const started = Date.now();

    const req = https.get(url, {
      headers: {
        /* A REAL USER AGENT WITH A WAY TO BE CONTACTED. Wikimedia's
         * policy asks for one and blocks generic clients; an anonymous
         * scraper is the thing their rate limiter exists for. */
        'User-Agent': 'trade-site-wiki-probe/1.0 (operator contact in README)',
        Accept: 'application/json',
        ...(cookies ? { Cookie: cookies } : {}),
      },
      timeout: 15000,
    }, (res) => {
      let body = '';

      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        const ms = Date.now() - started;

        if (res.statusCode >= 400) {
          resolve({ error: `HTTP ${res.statusCode}`, status: res.statusCode, ms });

          return;
        }

        try {
          resolve({ json: JSON.parse(body), headers: res.headers, ms });
        } catch (err) {
          /* HTML WHERE JSON WAS ASKED FOR USUALLY MEANS NO api.php —
           * a 404 page, or a login wall, served with status 200. */
          resolve({ error: 'not JSON (no api.php, or a login page)', ms });
        }
      });
    });

    req.on('timeout', () => { req.destroy(); resolve({ error: 'timed out' }); });
    req.on('error', err => resolve({ error: err.message }));
  });
}

/** `https://en.wikipedia.org/w` -> its api.php, however the base was given. */
function apiUrl(base) {
  const trimmed = String(base).replace(/\/+$/, '');

  return /api\.php$/.test(trimmed) ? trimmed : `${trimmed}/api.php`;
}

/**
 * The four questions, stopping at the first no.
 *
 * EACH ANSWER IS A FACT FROM THE WIKI, not an inference. "write: yes"
 * means action=edit appeared in that wiki's own list of modules.
 */
async function probe(base, { user, pass } = {}) {
  const api = apiUrl(base);
  const out = { base, api };

  /* 1. IS THERE AN API AT ALL */
  const info = await get(`${api}?action=query&meta=siteinfo&siteprop=general&format=json`);

  if (info.error) {
    out.api_present = false;
    out.why = info.error;

    return out;
  }

  const general = (info.json && info.json.query && info.json.query.general) || {};

  out.api_present = true;
  out.software = general.generator || '(unnamed)';
  out.ms = info.ms;

  /* 2. IS THE WRITE API ON. Asked of the wiki's own module list rather
   * than assumed from the version: a wiki can serve a perfectly good
   * read API with writes disabled, and the only way to know is that
   * action=edit is missing from what it offers. */
  const modules = await get(`${api}?action=paraminfo&modules=edit&format=json`);

  /* ⚠ A FAILED REQUEST IS NOT A NO, AND THE FIRST VERSION SAID IT WAS.
   *
   * Wikivoyage came back "the edit module is not offered" while running
   * byte-identical software to Wikipedia, which came back yes. The wiki
   * had not answered; the call had failed, and the code read an absent
   * response as an absent module.
   *
   *     REPORTING A FACT YOU DID NOT ESTABLISH IS WORSE THAN
   *     REPORTING NOTHING. A no gets a site struck off the list.
   *
   * So the three cases are kept apart: the call failed, the module is
   * genuinely missing, or it is there. */
  if (modules.error) {
    out.write = null;
    out.why = `could not ask: ${modules.error}`;

    return out;
  }

  const listed = (modules.json && modules.json.paraminfo
    && modules.json.paraminfo.modules) || null;

  if (!listed) {
    out.write = null;
    out.why = 'paraminfo returned nothing readable';

    return out;
  }

  const found = listed.find(m => 'edit' === m.name);

  out.write = Boolean(found && !found.missing);

  if (!out.write) {
    out.why = 'the wiki does not offer action=edit';

    return out;
  }

  /* 3. WHAT AN ANONYMOUS VISITOR MAY DO. `createpage` in the rights of
   * the anonymous user means no account is needed at all. */
  const rights = await get(
    `${api}?action=query&meta=userinfo&uiprop=rights&format=json`);
  const anon = ((rights.json && rights.json.query
    && rights.json.query.userinfo) || {}).rights || [];

  out.anon_create = anon.includes('createpage');
  out.anon_edit = anon.includes('edit');

  if (!user || !pass) return out;

  /* 4. CAN THIS ACCOUNT GET AN EDIT TOKEN. The real test: a login that
   * works and a csrf token that comes back. Two round trips, because
   * MediaWiki wants a login token before it will take a login. */
  const first = await get(`${api}?action=query&meta=tokens&type=login&format=json`);
  const cookies = ((first.headers && first.headers['set-cookie']) || [])
    .map(c => c.split(';')[0]).join('; ');
  const loginToken = first.json && first.json.query
    && first.json.query.tokens && first.json.query.tokens.logintoken;

  if (!loginToken) {
    out.login = false;
    out.why = 'no login token offered';

    return out;
  }

  const body = new URLSearchParams({
    action: 'login', lgname: user, lgpassword: pass, lgtoken: loginToken, format: 'json',
  }).toString();

  const res = await post(api, body, cookies);
  const result = res.json && res.json.login && res.json.login.result;

  out.login = 'Success' === result;

  if (!out.login) {
    out.why = `login ${result || res.error || 'failed'}`;

    return out;
  }

  const session = ((res.headers && res.headers['set-cookie']) || [])
    .map(c => c.split(';')[0]).join('; ');
  const csrf = await get(`${api}?action=query&meta=tokens&format=json`, session || cookies);
  const token = csrf.json && csrf.json.query
    && csrf.json.query.tokens && csrf.json.query.tokens.csrftoken;

  /* AN ANONYMOUS CSRF TOKEN IS THE LITERAL STRING "+\\". Getting one
   * back means the session did not carry and the login bought nothing —
   * which looks like success until the first edit is refused. */
  out.token = Boolean(token && '+\\' !== token);

  if (!out.token) out.why = 'logged in but the token came back anonymous';

  return out;
}

/** The one POST this file makes, and it only ever logs in. */
function post(url, body, cookies) {
  return new Promise((resolve) => {
    const req = https.request(url, {
      method: 'POST',
      headers: {
        'User-Agent': 'trade-site-wiki-probe/1.0 (operator contact in README)',
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(body),
        ...(cookies ? { Cookie: cookies } : {}),
      },
      timeout: 15000,
    }, (res) => {
      let text = '';

      res.on('data', (c) => { text += c; });
      res.on('end', () => {
        try {
          resolve({ json: JSON.parse(text), headers: res.headers });
        } catch (err) {
          resolve({ error: `HTTP ${res.statusCode}, not JSON` });
        }
      });
    });

    req.on('timeout', () => { req.destroy(); resolve({ error: 'timed out' }); });
    req.on('error', err => resolve({ error: err.message }));
    req.write(body);
    req.end();
  });
}

/** One line per wiki, aligned, with the first failure as the reason. */
function report(rows, { authed }) {
  const width = Math.max(...rows.map(r => r.base.length), 10);

  console.log('');
  console.log(`${'wiki'.padEnd(width)}  api  write  anon  ${authed ? 'login  token  ' : ''}note`);
  console.log('-'.repeat(width + (authed ? 42 : 26)));

  /* THREE STATES, NOT TWO. null is "not established", which must not
   * print as a no. */
  const tick = v => (true === v ? ' yes ' : (false === v ? ' no  ' : (null === v ? ' ??  ' : '  -  ')));

  for (const r of rows) {
    console.log(
      `${r.base.padEnd(width)} ${tick(r.api_present)} ${tick(r.write)} `
      + `${tick(r.anon_create)} ${authed ? `${tick(r.login)} ${tick(r.token)} ` : ''}`
      + `${r.why || r.software || ''}`);
  }

  const usable = rows.filter(r => true === r.write && (authed ? r.token : true));
  const unknown = rows.filter(r => null === r.write);

  console.log('');
  console.log(`${usable.length} of ${rows.length} will take an edit from `
    + `${authed ? 'that account' : 'somebody'}.`);

  if (unknown.length) {
    console.log(`${unknown.length} could not be established — "??" above. `
      + 'That is not a no; run it again.');
  }

  if (!authed) {
    console.log('Add --user and --pass (a bot password from Special:BotPasswords)');
    console.log('to find out whether YOUR account can actually get a token.');
  }
}

async function main(argv) {
  const args = argv.slice(2);
  const value = (name) => {
    const at = args.indexOf(`--${name}`);

    return at >= 0 ? args[at + 1] : null;
  };

  const taken = new Set();

  args.forEach((a, i) => { if (a.startsWith('--') && args[i + 1]) taken.add(i + 1); });

  const file = args.find((a, i) => !a.startsWith('--') && !taken.has(i));

  const list = file
    ? fs.readFileSync(file, 'utf8').split('\n').map(l => l.trim()).filter(Boolean)
    : DEFAULT;

  const user = value('user');
  const pass = value('pass');

  console.log(`asking ${list.length} wikis. Nothing is posted.`);

  const rows = [];

  /* ⚠ ONE AT A TIME, ON PURPOSE. This is the opposite of the image tool:
   * there, concurrency saved an hour of idle waiting on one vendor we
   * are paying. Here it is twenty strangers' servers, several of them
   * volunteer-run, and a burst of parallel requests from one address is
   * what their rate limiters are for. Twenty requests in sequence costs
   * seconds and annoys nobody. */
  for (const base of list) {
    rows.push(await probe(base, { user, pass }));
  }

  report(rows, { authed: Boolean(user && pass) });
}

if (require.main === module) {
  main(process.argv).catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = { apiUrl, probe, DEFAULT };
