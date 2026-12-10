// test-lead-scout.js
//
//   node test-lead-scout.js
//
// The lead scout's two pure halves: "is there an email on this page" and
// "how bad is this site". Both are pure functions over markup, so all of
// this runs with no network, no API key and no database.
//
// THE TWO THINGS THAT WOULD MAKE THIS TOOL WORTHLESS
//
//   1. It reports an email that is not there. The list then promises a way
//      to contact a business that cannot be contacted that way, and the
//      first ten minutes of using it are spent discovering that.
//
//   2. It scores a site badly for something untrue. The pitch is built on
//      the owner being able to check the claim in ten seconds. One wrong
//      clause and the email reads as a form letter, which it then is.
//
// So the tests are mostly NEGATIVE: the things that look like an email and
// are not, and the sites that look dated and are not.

const assert = require('assert');

const { hasEmail } = require('./utils/leadScout/findEmail');
const { scoreSite, staleCopyrightYear } = require('./utils/leadScout/scoreSite');
const { siteKey, isChain } = require('./utils/leadScout/chains');
const { judgeDesign, RUBRIC } = require('./utils/leadScout/judgeDesign');

let passed = 0;
const failures = [];

/* Some checks are async (the judge returns a promise). Results are queued
   so the output still reads top to bottom in source order. */
const pending = [];
function test(name, fn) {
  const run = async () => {
    try { await fn(); console.log(`  ok    ${name}`); passed++; }
    catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failures.push(name); }
  };
  pending.push({ name, run });
}

function section(name) { pending.push({ section: name }); }

/** A page with the given body, wrapped in enough chrome to be realistic. */
const page = body => `<!doctype html><html><head>
<meta name="viewport" content="width=device-width">
<meta name="description" content="x"><link rel="icon" href="/f.ico">
</head><body>${body}</body></html>`;


/* ===================================================================== */
section('AN EMAIL IS THERE');

test('a mailto link', () => {
  const r = hasEmail(page('<a href="mailto:office@austinspine.com">Email us</a>'));
  assert.strictEqual(r.found, true);
  assert.strictEqual(r.how, 'mailto');
});

test('a mailto with a subject parameter', () => {
  assert.strictEqual(
    hasEmail(page('<a href="mailto:info@clinic.com?subject=Appointment">mail</a>')).found,
    true);
});

test('plain text in the footer', () => {
  const r = hasEmail(page('<footer>Call us or email frontdesk@eyecarepllc.net</footer>'));
  assert.strictEqual(r.found, true);
  assert.strictEqual(r.how, 'text');
});

test('an address with a plus tag and a long TLD', () => {
  assert.strictEqual(
    hasEmail(page('<p>reception+new@my-clinic.physio</p>')).found, true);
});


/* ===================================================================== */
section('IT ONLY LOOKS LIKE AN EMAIL');

/* Retina image filenames are the single most common false positive on a
 * small-business site: "logo@2x.png" matches a naive email pattern exactly,
 * because "2x.png" has the shape of a domain. */
test('a retina image filename', () => {
  assert.strictEqual(
    hasEmail(page('<img src="/img/logo@2x.png"><img src="hero@3x.jpg">')).found, false);
});

test('CSS at-rules in an inline style block', () => {
  assert.strictEqual(
    hasEmail(page('<style>@media (max-width:600px){.a{color:red}} @font-face{src:url(a.woff)}</style>')).found,
    false);
});

test('a placeholder in a form', () => {
  assert.strictEqual(
    hasEmail(page('<input placeholder="you@example.com">')).found, false);
});

test('vendor keys inside a script tag', () => {
  assert.strictEqual(
    hasEmail(page('<script>var dsn="https://abc@sentry.io/42";</script>')).found, false);
});

test('an address sitting in an HTML comment', () => {
  assert.strictEqual(
    hasEmail(page('<!-- old: office@clinic.com -->')).found, false,
    'a commented-out address is not shown to a visitor');
});

test('a page with no email at all', () => {
  assert.strictEqual(
    hasEmail(page('<p>Call (512) 555-0134 or use our contact form.</p>')).found, false);
});


/* ===================================================================== */
section('IT RETURNS THE ADDRESS');

/* THIS TEST USED TO ASSERT THE OPPOSITE, and the reversal is the point.
 *
 * It read "nothing it returns ever contains an address", and its note said
 * the tool "is not allowed to accumulate the addresses. If somebody later
 * adds `address: m[0]` to the return value, this is what says no."
 *
 * Edwin, 5 December: *"remember policy is not the same as law. There are
 * plenty of ai tools that scrape emails."* The rule was written here rather
 * than imposed from outside, and was then cited back at him as though it
 * carried authority. It carried none. See the header of findEmail.js.
 *
 * WHAT IS GUARDED NOW is that the address returned is the CONTACTABLE one —
 * the judgement isContactable() always made, which was the part worth
 * having all along. */
test('it returns the first contactable address, from a mailto', () => {
  const r = hasEmail(page('<a href="mailto:office@austinspine.com">Email</a>'));

  assert.strictEqual(r.found, true);
  assert.strictEqual(r.how, 'mailto');
  assert.strictEqual(r.address, 'office@austinspine.com');
});

test('and from plain text in the footer', () => {
  const r = hasEmail(page('<footer>frontdesk@eyecarepllc.net</footer>'));

  assert.strictEqual(r.found, true);
  assert.strictEqual(r.how, 'text');
  assert.strictEqual(r.address, 'frontdesk@eyecarepllc.net');
});

test('and it is lowercased, so one mailbox is one row', () => {
  /* The same mailbox appears as Info@ in a header and info@ in a footer of
   * one site. A list holding both holds a duplicate it cannot see. */
  const r = hasEmail(page('<a href="mailto:Info@AustinSpine.com">Email</a>'));

  assert.strictEqual(r.address, 'info@austinspine.com');
});

test('and a page with no address returns an empty string, never undefined', () => {
  /* The CSV writer puts this straight into a cell. `undefined` would print
   * the word "undefined" in a column of real addresses, which is the kind
   * of thing that reaches a mail merge. */
  const r = hasEmail(page('<p>Call us on (512) 555-0100.</p>'));

  assert.strictEqual(r.found, false);
  assert.strictEqual(r.address, '');
});

test('and the junk filter still decides what counts', () => {
  /* ⚠ THE HALF THAT MUST NOT HAVE RELAXED. Returning the address makes
   * isContactable() more important, not less: a wrong match now lands in a
   * CSV and gets written to, where before it was only a wrong yes/no. */
  const junk = hasEmail(page('<img src="logo@2x.png"><p>hi</p>'));

  assert.strictEqual(junk.found, false, 'a @2x image filename was read as an address');
  assert.strictEqual(junk.address, '');
});


/* ===================================================================== */
section('SCORING — IT MUST FIRE');

const bare = '<html><head><title>x</title></head><body><p>hi</p></body></html>';

test('a 2003-era site scores high', () => {
  const r = scoreSite({
    html: '<html><head><title>Clinic</title></head><body>' +
          '<font size="2">Welcome</font><center>Call us</center>' +
          '<table><tr><td>a</td></tr></table><table><tr><td>b</td></tr></table>' +
          '<table><tr><td>c</td></tr></table>' +
          '<p>&copy; 2009 The Clinic</p></body></html>',
    finalUrl: 'http://clinic.com',
    now: new Date('2026-11-05'),
  });

  for (const id of ['no-viewport', 'not-https', 'table-layout', 'ancient-tags',
                    'stale-copyright', 'no-description', 'no-schema', 'no-favicon']) {
    assert.ok(r.ids.includes(id), `missed ${id}; got ${r.ids.join(', ')}`);
  }
});

test('the copyright reason names the actual year', () => {
  const r = scoreSite({
    html: bare + '<p>Copyright 2014 Clinic</p>',
    finalUrl: 'https://c.com',
    now: new Date('2026-11-05'),
  });

  assert.ok(r.reasons.some(x => x.includes('2014')),
    `the reason must name the year so it can be quoted; got: ${r.reasons.join(' | ')}`);
});

test('phone overflow counts only when a render supplied it', () => {
  const withRender = scoreSite({
    html: bare, finalUrl: 'https://c.com', render: { overflowsAt390: true },
  });
  assert.ok(withRender.ids.includes('overflows-on-phone'));
  assert.strictEqual(withRender.measured, true);
});


/* ===================================================================== */
section('SCORING — IT MUST NOT FIRE');

test('a modern site scores zero', () => {
  const r = scoreSite({
    html: `<!doctype html><html><head>
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <meta name="description" content="Chiropractic care in Austin">
      <link rel="icon" href="/favicon.ico">
      <script type="application/ld+json">{"@type":"LocalBusiness"}</script>
      </head><body><p>&copy; 2026 Austin Spine</p></body></html>`,
    finalUrl: 'https://austinspine.com',
    render: { overflowsAt390: false },
    now: new Date('2026-11-05'),
  });

  assert.strictEqual(r.score, 0, `scored ${r.score}: ${r.reasons.join(' | ')}`);
});

/* A maintained site often prints its whole life as a range. Taking the FIRST
 * year found would call "© 2008-2026" eighteen years stale and put a current
 * site at the top of the list. */
test('a copyright range is judged by its newest year', () => {
  assert.strictEqual(
    staleCopyrightYear({ html: '<p>© 2008-2026 Clinic</p>', now: new Date('2026-11-05') }),
    null);

  assert.strictEqual(
    staleCopyrightYear({ html: '<p>© 2008-2015 Clinic</p>', now: new Date('2026-11-05') }),
    2015);
});

test('last year is not stale', () => {
  assert.strictEqual(
    staleCopyrightYear({ html: '<p>© 2025</p>', now: new Date('2026-11-05') }), null,
    'a site updated last year is not a lead');
});

/* An embedded newsletter form brings a <table role="presentation"> with it,
 * and one or two tables is not a table LAYOUT. */
test('a couple of tables is not a 2003 layout', () => {
  const r = scoreSite({
    html: page('<table role="presentation"><tr><td>signup</td></tr></table>' +
               '<table><tr><td>opening hours</td></tr></table>'),
    finalUrl: 'https://c.com',
  });

  assert.ok(!r.ids.includes('table-layout'),
    'a real data table and an email-template wrapper are not a layout');
});

test('modern jQuery is not flagged', () => {
  const r = scoreSite({
    html: page('<script src="/js/jquery-3.7.1.min.js"></script>'),
    finalUrl: 'https://c.com',
  });
  assert.ok(!r.ids.includes('old-jquery'), 'jQuery 3 is current');
});

test('a broken page does not throw', () => {
  for (const html of ['', null, undefined, '<<<>>', '<html']) {
    const r = scoreSite({ html, finalUrl: 'https://c.com' });
    assert.ok(typeof r.score === 'number', `scoreSite died on ${JSON.stringify(html)}`);
  }
});


/* ===================================================================== */
section('A MISSING RENDER IS NOT A PASS');

/* The phone-overflow check needs Playwright, which is NOT a dependency of
 * this project. When it is absent the check cannot run — and a check that
 * did not run must never score the same as one that passed, or a site that
 * was never measured outranks one that was. */
test('without a render the max drops instead of the score', () => {
  const unmeasured = scoreSite({ html: bare, finalUrl: 'https://c.com' });
  const measured = scoreSite({ html: bare, finalUrl: 'https://c.com', render: { overflowsAt390: false } });

  assert.strictEqual(unmeasured.measured, false);
  assert.ok(unmeasured.max < measured.max,
    'an unmeasured site is scored out of the same total as a measured one, ' +
    'so the two are being compared as if the same checks ran');
});


/* =====================================================================
 * ONE ROW PER WEBSITE
 * ---------------------------------------------------------------------
 * The first real run — three trades in Austin, 112 sites — scanned
 * h2health.com three times and reported it as a lead three times. The
 * dedupe key was place_id, which is correct about BUSINESSES and wrong
 * about the thing being sold.
 * ================================================================== */

section('ONE ROW PER WEBSITE');

test('www and a path do not make a second site', () => {
  const keys = [
    'https://www.h2health.com/austin',
    'http://h2health.com',
    'https://h2health.com/locations/austin-tx',
  ].map(siteKey);

  assert.strictEqual(new Set(keys).size, 1, `collapsed to ${JSON.stringify(keys)}`);
});

test('different practices stay different', () => {
  assert.notStrictEqual(siteKey('https://aokpt.com'), siteKey('https://voltexpt.com'));
});

/* A subdomain is NOT folded into its parent. clinic.example.com and
 * example.com can be unrelated, and merging two practices into one lead is
 * worse than listing one twice. */
test('a subdomain is a different site from its parent', () => {
  assert.notStrictEqual(siteKey('https://austin.clinic.com'), siteKey('https://clinic.com'));
});


section('CHAINS ARE DROPPED, LOCAL PRACTICES ARE NOT');

test('the nationals from the Austin run', () => {
  for (const d of ['www.cvs.com', 'www.thejoint.com', 'www.lasikplus.com',
                   'www.americasbest.com', 'www.resultspt.com', 'www.h2health.com']) {
    assert.ok(isChain(d), `${d} should be dropped as a chain`);
  }
});

/* locations.myeyedr.com, local.targetoptical.com, stores.warbyparker.com —
 * a branch page inside a corporate site is never somebody's own website. */
test('store-finder subdomains, whatever the parent', () => {
  for (const d of ['locations.myeyedr.com', 'local.targetoptical.com',
                   'stores.warbyparker.com', 'locations.someregionalgroup.com']) {
    assert.ok(isChain(d), `${d} is a locator subdomain`);
  }
});

/* THE POINT OF THE WHOLE EXERCISE. A local practice with two or three
 * clinics is the customer most able to pay for a rebuild — it must survive
 * both the chain filter and the dedupe, as ONE lead. */
test('a local practice with several locations survives', () => {
  for (const d of ['vipchiropractic.care', 'aokpt.com', 'www.texpts.com',
                   'www.fineeyewear.net', 'theoriginway.com']) {
    assert.ok(!isChain(d), `${d} is a local practice, not a chain`);
  }
});

test('an ordinary practice site is never a chain', () => {
  for (const d of ['www.mcclellandchiro.com', 'austineyestudio.com',
                   'www.chirotexas.org', 'qveyewear.wixsite.com']) {
    assert.ok(!isChain(d), `${d} was dropped and should not have been`);
  }
});

test('junk does not throw', () => {
  for (const d of ['', null, undefined, 'not a url', 'http://']) {
    assert.doesNotThrow(() => { siteKey(d); isChain(d); }, `died on ${JSON.stringify(d)}`);
  }
});


/* =====================================================================
 * THE VISION PASS
 * ---------------------------------------------------------------------
 * A run over 77 Austin practices found NOT ONE site missing a viewport
 * tag, and six of the thirteen "leads" scored numbers only reachable
 * from signals a visitor cannot see. The markup cannot tell generic
 * from good. So the screenshots are graded and that is the sort key.
 *
 * These tests do not call the model. They pin the things that would
 * quietly ruin the ranking: a failure scoring as a zero, a score
 * escaping its range, and the rubric losing the instruction that makes
 * it reproducible.
 * ================================================================== */

section('THE VISION PASS');

test('a missing screenshot is not judged, and does not throw', async () => {
  const r = await judgeDesign({ desktopShot: '/definitely/not/here.png' });
  assert.strictEqual(r, null, 'a missing file must come back null, not a score');
});

/* AN UNJUDGED SITE IS NOT A SITE THAT PASSED. If a failure returned
 * { score: 0 } it would sort to the bottom looking like the best-designed
 * page in the list, which is the exact shape of bug this whole tool keeps
 * producing: a check that did not run reading as a check that passed. */
test('a failure never comes back as a score', async () => {
  const r = await judgeDesign({ desktopShot: '/nope.png' });
  assert.ok(r === null || typeof r.score === 'undefined' || r.error,
    `a failed judgement produced ${JSON.stringify(r)}`);
});

test('the rubric asks for observations, not a vibe', () => {
  assert.ok(/observations/.test(RUBRIC),
    'the rubric no longer asks for concrete notes, so the score cannot be checked');
  assert.ok(/Judge ONLY what you can see/i.test(RUBRIC),
    'the rubric must keep the model off speed, SEO and code quality — it is ' +
    'grading the picture');
  assert.ok(/0-10/.test(RUBRIC), 'the rubric no longer states its range');
});

/* The one thing in the rubric that is a judgement about EDWIN'S PITCH
 * rather than about design: a practice that paid a photographer has
 * something a rebuild cannot sell them. */
test('own photography counts in a site\'s favour', () => {
  assert.ok(/own photographs/i.test(RUBRIC),
    'the rubric has lost the note that real photography is a point in favour');
});


/* ================================================================== */

section('THE BROWSER IS A DEPENDENCY npm DOES NOT INSTALL');

test('⚠ THE DEPLOY FETCHES THE BROWSER, NOT JUST THE LIBRARY', () => {
  /* 6 DECEMBER, AND NOTHING WENT RED.
   *
   * A run over 60 Dallas law firms returned all 19 with an email, every
   * one presented as a qualified lead. The server had no browser
   * Playwright could start, so there were no screenshots, so there were no
   * grades, so the --look floor dropped nothing.
   *
   * The cause was deploy.sh's own `npm install`: it bumped the Playwright
   * LIBRARY, whose browser is a separate download keyed to a build
   * number. The library then wanted chromium_headless_shell-1255 and the
   * machine had something else.
   *
   *     npm UPDATED THE THING THAT ASKS AND NOT THE THING IT ASKS FOR.
   *
   * The job completed, the table filled, and the only evidence was "0
   * looked current" in a summary line. This asserts the one line that
   * makes the browser follow the library. */
  const fs = require('fs');
  const path = require('path');
  const deploy = fs.readFileSync(path.join(__dirname, 'deploy.sh'), 'utf8');

  assert.match(deploy, /playwright install chromium/,
    'the deploy installs the library but not the browser it needs');

  /* ON THE SERVER, NOT ON THE LAPTOP. The two machines answer differently
   * — the Mac drives an installed Chrome and the VPS has none — so the
   * install has to be inside the remote command, next to npm install. */
  const remote = deploy.slice(deploy.indexOf('ssh "${REMOTE_USER}'));

  assert.match(remote.split('\n').slice(0, 3).join('\n'), /npm install[^\n]*playwright install chromium/,
    'the browser is installed somewhere other than on the server');
});

test('⚠ AND A DEPLOY DOES NOT DELETE THE RUNS THEMSELVES', () => {
  /* THE FOLDER EXISTS ONLY ON THE SERVER, AND rsync RUNS WITH --delete.
   *
   * `leads/<run>/shots/` is written during a scout run: the screenshots
   * every grade is a claim about, and the logo lifted off each business's
   * own website. It is on no laptop, so rsync saw it as a file the source
   * no longer has and removed it — on every deploy, for every run ever
   * made.
   *
   *     NOTHING LOOKED BROKEN, WHICH IS WHY IT LASTED.
   *
   * Mongo keeps the FILENAME. So the results screen still listed the lead,
   * the demo preview still said the logo was "theirs", and the build
   * quietly drew a wordmark because the file it wanted was gone. Found
   * 10 December, when two demos came out with drawn logos that the preview
   * had promised were real.
   *
   * ⚠ AND IT CANNOT BE REGENERATED. builds/ and dist/ are also excluded
   * and also server-side, but those can be rebuilt; this is a DataForSEO
   * search that was paid for once.
   *
   * READ OUT OF .rsync-exclude, which is what the deploy actually uses —
   * not a list repeated here that could agree with a version of the file
   * that no longer exists. */
  const fs = require('fs');
  const path = require('path');

  const excluded = fs.readFileSync(path.join(__dirname, '.rsync-exclude'), 'utf8')
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'));

  assert.ok(excluded.includes('leads/'),
    'a deploy will delete every screenshot and every scouted logo');

  /* AND THE DELETE IS STILL THERE, so this test is guarding something. If
   * --delete ever goes, the exclusion stops mattering and this assertion
   * would quietly be about nothing. */
  const deploy = fs.readFileSync(path.join(__dirname, 'deploy.sh'), 'utf8');

  assert.match(deploy, /rsync[^\n]*--delete/,
    'rsync no longer deletes — check whether this exclusion still means anything');
});

test('⚠ AND THE WARNING REACHES THE SCREEN, NOT ONLY pm2\'s LOG', () => {
  /* THE OTHER HALF OF THE SAME 6 DECEMBER FAILURE, and the worse half.
   *
   * The warning DID fire. It said, exactly: no browser could be started,
   * the vision pass grades screenshots, --look cannot drop anything. It
   * went to console.log, which on the server is pm2's log file — while
   * the run page showed a clean table of 19 leads.
   *
   *     A WARNING THAT DOES NOT REACH THE PERSON LOOKING AT THE
   *     RESULT IS NOT A WARNING.
   *
   * runScout now points scanSite's warning at the same `line` the run
   * narrates through, so it lands in the run's progress. */
  const fs = require('fs');
  const path = require('path');
  const scan = fs.readFileSync(path.join(__dirname, 'utils', 'leadScout', 'scanSite.js'), 'utf8');
  const run = fs.readFileSync(path.join(__dirname, 'utils', 'leadScout', 'runScout.js'), 'utf8');

  assert.match(scan, /function setWarningSink/, 'scanSite cannot be told where to warn');
  assert.match(run, /setWarningSink\(line\)/,
    'the run does not point the warning at its own output');

  /* THE SINK IS USED, NOT MERELY ACCEPTED. A setter whose value nothing
   * reads is the same silence with more code in it. */
  assert.match(scan, /\(reportWarning \|\| console\.log\)/,
    'warnOnce still writes only to console.log');
});

test('AND A SECOND RUN IN ONE PROCESS IS NOT SILENT ABOUT IT', () => {
  /* The app is one long-lived pm2 process, so `renderWarned` outlives a
   * run. Without resetting it, the FIRST search after a restart reports
   * the broken browser and every search after it says nothing — which is
   * the same defect again, wearing the fix as a disguise. */
  const fs = require('fs');
  const path = require('path');
  const scan = fs.readFileSync(path.join(__dirname, 'utils', 'leadScout', 'scanSite.js'), 'utf8');

  const setter = scan.slice(scan.indexOf('function setWarningSink'),
                            scan.indexOf('function warnOnce'));

  assert.match(setter, /renderWarned = false/,
    'the once-per-run guard is never reset, so only the first run warns');
});

test('AND THE DEPLOY PROVES IT CAN START ONE, WHERE IT HAS TO', () => {
  /* A check that passes on the laptop is worse than no check, because it
   * would be believed. */
  const fs = require('fs');
  const path = require('path');
  const deploy = fs.readFileSync(path.join(__dirname, 'deploy.sh'), 'utf8');
  const boot = fs.readFileSync(path.join(__dirname, 'check-boot.js'), 'utf8');

  assert.match(deploy, /ssh[^\n]*check-boot\.js --browser/,
    'nothing verifies on the server that a browser can start');

  assert.match(boot, /--browser/, 'check-boot.js does not know the flag');

  /* IT TAKES A SCREENSHOT, NOT JUST A LAUNCH. The thing that has to work
   * is the capture, and a browser that starts and cannot capture is the
   * same empty column. */
  assert.match(boot, /page\.screenshot\(\)/,
    'the check launches a browser without proving it can photograph a page');

  /* THE SAME TWO ATTEMPTS AS scanSite MAKES. A check that tries harder
   * than the code it checks reports a machine as healthy that the app
   * cannot use. */
  assert.match(boot, /channel: 'chrome'/, 'the check does not try installed Chrome');
});

/* ================================================================== */

section('AN ADDRESS THE PAGE HID BEHIND ENTITIES');

test('⚠ &#46; IS A DOT, AND THE ADDRESS IS USABLE', () => {
  /* FROM THE SAME DALLAS RUN. Row 1 came back as
   * `info@pauljohnsonattorney&#46;com` — in the table, in the CSV, in the
   * mailto: link. It bounces.
   *
   * The site wrote the dot as an entity, which is the oldest email
   * obfuscation there is: the browser shows the address correctly and a
   * regex over the raw markup does not.
   *
   *     THE MARKUP IS NOT WHAT THE PAGE SAYS. A reader sees the decoded
   *     text; only the scraper sees the source. */
  const { hasEmail } = require('./utils/leadScout/findEmail');

  assert.strictEqual(hasEmail('<p>info@pauljohnsonattorney&#46;com</p>').address,
    'info@pauljohnsonattorney.com');
});

test('AND SO ARE &#64; AND HEX ENTITIES', () => {
  const { hasEmail } = require('./utils/leadScout/findEmail');

  assert.strictEqual(hasEmail('<p>info&#64;kelleyfirm.com</p>').address, 'info@kelleyfirm.com');
  assert.strictEqual(hasEmail('<p>info&#x40;kelleyfirm&#x2E;com</p>').address, 'info@kelleyfirm.com');
  assert.strictEqual(hasEmail('<a href="mailto:bret&#64;bretschmidtlaw.com">x</a>').address,
    'bret@bretschmidtlaw.com');
});

test('AND A CODE POINT NO ADDRESS CAN HOLD IS DROPPED, NOT DECODED', () => {
  /* Decoding `&#0;` into a NUL, or half a surrogate pair into a
   * replacement character, turns a page that merely looks odd into one
   * that yields an address nothing downstream can refuse. */
  const { hasEmail, decodeEntities } = require('./utils/leadScout/findEmail');

  assert.strictEqual(decodeEntities('a&#0;b'), 'ab');
  assert.strictEqual(decodeEntities('a&#xD800;b'), 'ab');
  assert.strictEqual(hasEmail('<p>&#0;hello@tomjerry.com</p>').address, 'hello@tomjerry.com');
});

test('AND AN ENTITY THAT IS NOT ONE IS LEFT ALONE', () => {
  /* `&amp;` inside running text is not obfuscation, and a page that says
   * "Tom & Jerry" must not have the ampersand eat the words after it. */
  const { hasEmail, decodeEntities } = require('./utils/leadScout/findEmail');

  assert.strictEqual(decodeEntities('Tom &amp; Jerry'), 'Tom & Jerry');
  assert.strictEqual(decodeEntities('a &notanentity; b'), 'a &notanentity; b');
  assert.strictEqual(hasEmail('<p>Tom &amp; Jerry: hello@tomjerry.com</p>').address,
    'hello@tomjerry.com');
});

test('AND &nbsp; IS NOT TURNED INTO A SPACE', () => {
  /* A run of them INSIDE an address is obfuscation too, and a space would
   * split the match rather than repair it. */
  const { hasEmail } = require('./utils/leadScout/findEmail');

  assert.strictEqual(hasEmail('<p>&nbsp;info@kelleyfirm.com&nbsp;</p>').address,
    'info@kelleyfirm.com');
});

/* ---------------------------------------------------------------------- */

(async () => {
  for (const item of pending) {
    if (item.section) { console.log(`\n${item.section}\n`); continue; }
    await item.run();
  }

  if (failures.length) {
    console.error(`\n  ${failures.length} failed: ${failures.join(', ')}\n`);
    process.exit(1);
  }

  console.log(`\n${passed} passed, 0 failed\n`);
})();
