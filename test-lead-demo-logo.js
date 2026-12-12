// test-lead-demo-logo.js
//
// The business's own logo on their demo.
//
//   node test-lead-demo-logo.js
//
//
// WHAT THIS GUARDS
//
// Not that the logo appears — that is cosmetic, and a demo with a drawn
// wordmark is a perfectly good demo. It guards the three ways using a
// stranger's image file can be WORSE than drawing one:
//
//   1. AN SVG OFF SOMEBODY'S SITE IS CODE. Published on a domain of ours,
//      a <script> in it runs on our origin. A noindex page is not a
//      private page: it is on the internet because we put it there.
//
//   2. AN OPAQUE LOGO ON A DARK HEADER IS A WHITE RECTANGLE. Six of the
//      nine themes have a dark header. `logoTransparent` has been recorded
//      since 6 December and nothing read it until now.
//
//   3. A FILE PATH FROM A BROWSER IS A FILE-READ HOLE. The demo screen
//      posts a batch as JSON, so the submission carries a LEAD ID and the
//      path is resolved server-side, against the account that owns the job.
//
// Each of those produces a finished, published page that looks fine in the
// list — which is why they are asserted rather than eyeballed.

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');

const { prepareLogo, headerIsDark, luminance, fileFor }
  = require('./utils/leadScout/demoLogo');

const { THEME_INK } = require('./utils/wordmarkLogo');

/* ⚠ A PHOTOGRAPH TREE OF THIS SUITE'S OWN — 11 December.
 *
 * The two tests below build real demo rows, and demoEntries() refuses a
 * lead whose business type has no photographs. Until today it could only
 * look in the real asset folder, so both rested on
 * src/predefined-images/plumbing/ being present and failed with
 * "Cannot read properties of undefined" — a message about nothing — on a
 * checkout without it. Same reasoning, and the same fixture, as the note
 * at the top of test-lead-demo-rows.js.
 *
 * DIRECTORIES ONLY: that is the whole of what the gate checks. */
const DEMO_IMAGES = fs.mkdtempSync(path.join(os.tmpdir(), 'demo-logo-images-'));

for (const set of ['aboutUs', ...Array.from({ length: 10 }, (_, i) => `page${i + 1}`)]) {
  fs.mkdirSync(path.join(DEMO_IMAGES, 'plumbing', set), { recursive: true });
}

process.on('exit', () => {
  try { fs.rmSync(DEMO_IMAGES, { recursive: true, force: true }); } catch (err) { /* going anyway */ }
});

let passed = 0, failed = 0;
const pending = [];

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function atest(name, fn) {
  const run = Promise.resolve()
    .then(fn)
    .then(() => { console.log(`  ok    ${name}`); passed++; })
    .catch(err => { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; });

  pending.push(run);
  return run;
}

function section(title) { console.log(`\n${title}\n`); }

/* A RUN FOLDER WITH REAL FILES IN IT, because the whole point is what
 * happens to bytes somebody else's server sent. */
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'demo-logo-test-'));
const RUN = 'R1';
const SHOTS = path.join(ROOT, 'leads', RUN, 'shots');

fs.mkdirSync(SHOTS, { recursive: true });

/* ⚠ A HOSTILE SVG, written the way a real one would be. */
const EVIL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100">
  <rect width="300" height="100" fill="#0a7"/>
  <text x="20" y="60" font-size="30" fill="#fff">ACME</text>
  <script>alert(document.domain)</script>
  <image href="https://attacker.example/pixel.png" x="0" y="0" width="1" height="1"/>
</svg>`;

fs.writeFileSync(path.join(SHOTS, 'acme-logo.svg'), EVIL_SVG, 'utf8');
fs.writeFileSync(path.join(ROOT, 'secret.txt'), 'SECRET', 'utf8');

const where = process.cwd();

function inRoot(fn) {
  process.chdir(ROOT);
  try { return fn(); } finally { process.chdir(where); }
}

async function inRootAsync(fn) {
  process.chdir(ROOT);
  try { return await fn(); } finally { process.chdir(where); }
}

const lead = (over = {}) => Object.assign({
  _id: 'L1',
  run: RUN,
  logo: 'acme-logo.svg',
  logoTransparent: true,
}, over);

/* ===================================================================== */

section('⚠ WHICH HEADERS AN OPAQUE LOGO CANNOT SIT ON');

test('the dark ones, read out of the app\'s own table', () => {
  /* NOT A LIST WRITTEN IN THE TEST EITHER. THEME_INK carries `backdrop`
   * because the wordmark has to be drawn to sit on it, and `ink` is the
   * app's own answer to the same question — white ink means a dark
   * header. The two must agree, or one of them is lying about a header
   * somebody is about to put a logo on. */
  for (const [key, theme] of Object.entries(THEME_INK)) {
    const dark = headerIsDark(key);
    const inkIsWhite = '#ffffff' === String(theme.ink).toLowerCase();

    assert.strictEqual(dark, inkIsWhite,
      `${key}: backdrop ${theme.backdrop} reads ${dark ? 'dark' : 'light'} `
      + `but its ink is ${theme.ink}`);
  }

  /* AND THE SPECIFIC ONE EDWIN WOULD HIT: Design 5's header is #013cae. */
  assert.ok(headerIsDark('style5'), 'Design 5 is not being treated as dark');
  assert.ok(!headerIsDark('style4'), 'Design 4 is not being treated as light');
});

test('⚠ AND A THEME THE TABLE DOES NOT KNOW COUNTS AS DARK', () => {
  /* THE CAUTIOUS ANSWER, and the one this got wrong first time.
   *
   * It read INK_FALLBACK when the theme was unknown — whose backdrop is
   * #ffffff, so an unrecognised theme came back "light" and an opaque logo
   * would have been published onto a header nobody had checked. The
   * fallback exists to DRAW a wordmark when the theme is unknown; that is
   * a different question. */
  assert.ok(headerIsDark('style99'), 'an unknown theme is being treated as light');
  assert.ok(headerIsDark(''), 'a missing theme is being treated as light');
  assert.ok(headerIsDark(null));
});

test('luminance is the WCAG definition, not a guess at one', () => {
  assert.strictEqual(luminance('#000000'), 0);
  assert.strictEqual(luminance('#ffffff'), 1);
  assert.ok(luminance('#013cae') < 0.5, 'Design 5 blue is not dark');

  /* AN UNREADABLE COLOUR IS DARK, for the same reason as above. */
  assert.strictEqual(luminance('rebeccapurple'), 0);
  assert.strictEqual(luminance(''), 0);
});

/* ===================================================================== */

section('⚠ NOTHING A STRANGER\'S SERVER SENT IS PUBLISHED AS MARKUP');

atest('an SVG becomes a PNG, and the script in it does not survive', async () => {
  const got = await inRootAsync(() =>
    prepareLogo({ lead: lead(), styleKey: 'style5', runId: RUN }));

  assert.ok(got.path, `the logo was dropped: ${got.why}`);

  const bytes = fs.readFileSync(got.path);

  assert.strictEqual(bytes.slice(1, 4).toString(), 'PNG',
    'the file that would be published is not a PNG');

  /* ⚠ THE PAYLOAD IS GONE, not escaped. A filter is a list of the attacks
   * somebody thought of; re-encoding keeps the pixels and discards
   * everything else a document can carry. */
  assert.ok(!bytes.includes(Buffer.from('script')),
    'the script survived into the published file');
  assert.ok(!bytes.includes(Buffer.from('attacker')),
    'the remote reference survived into the published file');
  assert.ok(!bytes.includes(Buffer.from('<svg')),
    'the markup survived into the published file');
});

atest('⚠ AND THE SCOUTED FILE IS NOT CONSUMED BY BUILDING A DEMO', async () => {
  /* runGeneration moves an upload into the site's assets with
   * moveOrCopyThenDelete(). Handing it the file in the run's folder would
   * DELETE the scouted logo — and the record of it — the first time a demo
   * was built, so a rebuild would silently draw a wordmark instead and
   * nothing would say why. */
  const source = path.join(SHOTS, 'acme-logo.svg');

  const got = await inRootAsync(() =>
    prepareLogo({ lead: lead(), styleKey: 'style4', runId: RUN }));

  assert.ok(fs.existsSync(source), 'building a demo deleted the scouted logo');
  assert.notStrictEqual(path.resolve(got.path), path.resolve(source),
    'the build was handed the original instead of a copy');
});

/* ===================================================================== */

section('⚠ WHEN THE WORDMARK IS THE BETTER PICTURE');

atest('an opaque logo on a dark header is refused, with a reason', async () => {
  const got = await inRootAsync(() =>
    prepareLogo({ lead: lead({ logoTransparent: false }), styleKey: 'style5', runId: RUN }));

  assert.strictEqual(got.path, null, 'a white rectangle would have been published');
  assert.match(got.why, /white|dark/i, `the reason does not say why: ${got.why}`);
});

atest('and the same logo is used where the header is light', async () => {
  const got = await inRootAsync(() =>
    prepareLogo({ lead: lead({ logoTransparent: false }), styleKey: 'style4', runId: RUN }));

  assert.ok(got.path, `a usable logo was dropped: ${got.why}`);
});

atest('a transparent one is used on a dark header', async () => {
  const got = await inRootAsync(() =>
    prepareLogo({ lead: lead({ logoTransparent: true }), styleKey: 'style5', runId: RUN }));

  assert.ok(got.path, `a transparent logo was dropped: ${got.why}`);
});

atest('a lead with no logo is a drawn one, not an error', async () => {
  const got = await inRootAsync(() =>
    prepareLogo({ lead: lead({ logo: '' }), styleKey: 'style4', runId: RUN }));

  assert.strictEqual(got.path, null);
  assert.ok(got.why, 'no reason was given');
});

atest('and a file that is not an image does not fail the build', async () => {
  fs.writeFileSync(path.join(SHOTS, 'broken-logo.png'), 'this is not a png', 'utf8');

  const got = await inRootAsync(() =>
    prepareLogo({ lead: lead({ logo: 'broken-logo.png' }), styleKey: 'style4', runId: RUN }));

  assert.strictEqual(got.path, null, 'an unreadable file was handed to the build');
  assert.ok(got.why, 'no reason was given');
});

/* ===================================================================== */

section('⚠ THE PATH NEVER COMES FROM OUTSIDE THE RUN\'S FOLDER');

test('.. is refused, after resolution rather than before it', () => {
  /* RESOLVED FIRST, CHECKED SECOND. The other order checks a string that
   * `..` has not been applied to yet, which is the classic way this check
   * passes and the file is read anyway. */
  inRoot(() => {
    assert.strictEqual(fileFor({ logo: '../../../secret.txt' }, RUN), '');
    assert.strictEqual(fileFor({ logo: '../../secret.txt' }, RUN), '');
    assert.strictEqual(fileFor({ logo: 'a/../../../secret.txt' }, RUN), '');
  });
});

test('and so is an absolute path', () => {
  inRoot(() => {
    assert.strictEqual(fileFor({ logo: '/etc/passwd' }, RUN), '');
    assert.strictEqual(fileFor({ logo: path.join(ROOT, 'secret.txt') }, RUN), '');
  });
});

test('a file in the run folder resolves, and a missing one does not', () => {
  inRoot(() => {
    assert.ok(fileFor({ logo: 'acme-logo.svg' }, RUN).endsWith('acme-logo.svg'));
    assert.strictEqual(fileFor({ logo: 'nope.png' }, RUN), '');
    assert.strictEqual(fileFor({ logo: '' }, RUN), '');
    assert.strictEqual(fileFor({}, RUN), '');
  });
});

atest('⚠ AND A TRAVERSING logo FIELD READS NOTHING, END TO END', async () => {
  /* THE WHOLE POINT OF THE ID. If a path ever reached this from a browser
   * — or from a future scout that wrote this field out of something it
   * fetched — this is the line that stops it being copied into a site's
   * assets folder and published. */
  const got = await inRootAsync(() =>
    prepareLogo({ lead: lead({ logo: '../../../secret.txt' }), styleKey: 'style4', runId: RUN }));

  assert.strictEqual(got.path, null, 'a file outside the run folder was prepared');
});

/* ===================================================================== */

section('AND THE SUBMISSION CARRIES AN ID, NOT A PATH');

test('⚠ NO FILE PATH IS POSTED ANYWHERE IN A DEMO SUBMISSION', () => {
  /* The demo screen posts the batch as JSON, so every value in it is
   * whatever the browser sent back. A path in there would be read by the
   * builder and published — so the submission carries the lead id and the
   * path is resolved server-side against the account that owns the job.
   *
   * ASSERTED ON THE REAL SUBMISSION rather than on the intention. */
  const { demoEntries } = require('./utils/leadScout/demoRows');

  const { rows } = demoEntries({
    leads: [{
      _id: 'L1', run: RUN, trade: 'plumbing', business: 'NCI Plumbing',
      city: 'Dallas,Texas,United States',
      address: '400 N Ervay St, Dallas, TX 75201',
      phone: '+1469-714-8182', email: 'a@b.com',
      logo: 'acme-logo.svg', logoTransparent: true,
    }],
    domain: '1-1b.com',
    styleKey: 'style5',
    runId: RUN,
    imagesRoot: DEMO_IMAGES,
  });

  const entry = rows[0].entry;

  assert.strictEqual(entry['global[scoutLead]'], 'L1', 'the lead id is not posted');
  assert.strictEqual(entry['global[scoutRun]'], RUN, 'the run is not posted');

  for (const [key, value] of Object.entries(entry)) {
    if ('string' !== typeof value) continue;

    assert.ok(!/(^|[\\/])(leads|shots)[\\/]/.test(value) && !value.includes('..'),
      `${key} carries something path-shaped: ${value}`);
    assert.ok(!path.isAbsolute(value), `${key} carries an absolute path: ${value}`);
  }
});

test('and the preview says which demos get their own logo', () => {
  /* IT ANSWERS FOR THE DESIGN THAT IS SELECTED, because the dark-header
   * rule is half the answer — a column that said "theirs" and then drew a
   * wordmark would be a preview that does not predict the build. */
  const { demoEntries } = require('./utils/leadScout/demoRows');

  const one = (over, styleKey) => demoEntries({
    leads: [Object.assign({
      _id: 'L1', run: RUN, trade: 'plumbing', business: 'NCI Plumbing',
      city: 'Dallas,Texas,United States',
      address: '400 N Ervay St, Dallas, TX 75201',
      phone: '2145550101', email: 'a@b.com', logo: 'acme-logo.svg',
    }, over)],
    domain: '1-1b.com', styleKey, runId: RUN, imagesRoot: DEMO_IMAGES,
  }).rows[0].logo;

  assert.strictEqual(one({ logoTransparent: false }, 'style5'), 'drawn',
    'the preview promises a logo the build will not use');
  assert.strictEqual(one({ logoTransparent: false }, 'style4'), 'theirs');
  assert.strictEqual(one({ logoTransparent: true }, 'style5'), 'theirs');
  assert.strictEqual(one({ logo: '', logoTransparent: true }, 'style4'), 'drawn');
});

/* ===================================================================== */

Promise.all(pending).then(() => {
  try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* temp */ }

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
});
