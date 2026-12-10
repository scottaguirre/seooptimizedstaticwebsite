// test-logo-survives-edit.js
//
// The customer's logo, across a re-render that wipes the build folder.
//
//   node test-logo-survives-edit.js
//
//
// ⚠ THE BUG
//
// Edwin, 8 December: *"when I updated the content of a new built from Rank
// Fast mode after saving it the logo disappear"*. A broken-image icon where
// the logo had been, before webpack had even run.
//
//   1. /edit-site saves the edited words and queues a `siteedit` job
//   2. editSiteJob calls runGeneration({ files: [], reuse: model })
//   3. runGeneration calls resetUserDirs(), which is
//      `fs.rmSync(distDir, { recursive: true })` — assets and all
//   4. nothing uploaded, so the <img src> is seeded from the stored model:
//      the exact filename the previous build wrote
//   5. that file was deleted in step 3
//
//     THE PATH SURVIVED AND THE FILE DID NOT. The markup was right, the
//     model was right, and the picture was gone.
//
// Every other image on the site is copied fresh out of src/predefined-images
// on each build. The logo — and the favicon derived from it — are the only
// files in that folder that came from the customer, and the multer upload
// they came from was cleaned up when the original job finished.
//
// WHY ONLY THE BUILD FOLDER. A published Cloudflare site has a store, and
// rebuildJob restores its assets after the wipe. /edit-site is the one
// re-render with nowhere to restore from.
//
// WHY A WORDMARK SITE NEVER SHOWED IT. logoSource: 'wordmark' means the
// logo can be drawn again from the business name — there is no file to
// lose. Only an UPLOADED logo had no recovery.
//
//
// WHAT THIS SUITE DOES
//
// It does not run a build — that needs an API key, a database and two
// minutes. It exercises the two helpers against a real folder, which is
// where the bug actually was.

'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

/* The functions under test are not exported — they are internal to a module
 * that throws at require() without OPENAI_API_KEY. Read and evaluate just
 * the two of them, which is what test-wizard-steps.js does for the wizard's
 * template literal and for the same reason. */
const SRC = fs.readFileSync(path.join(__dirname, 'utils', 'runGeneration.js'), 'utf8');

function extract(name) {
  const from = SRC.indexOf(`function ${name}(`);
  assert.notStrictEqual(from, -1, `${name}() has been renamed or removed`);

  /* ⚠ FROM THE BODY'S BRACE, NOT THE FIRST ONE AFTER THE NAME.
   *
   * carryUserAssets takes a DESTRUCTURED parameter — `({ distDir, reuse,
   * files })` — so the first `{` belongs to the parameter list, and
   * counting from there closes on the parameter list's own `}`. The
   * extraction stopped after the signature and new Function() threw
   * "Unexpected token 'function'" on whatever followed.
   *
   *     A BRACE COUNTER THAT STARTS IN THE WRONG PLACE IS AN
   *     EXTRACTOR FOR A LANGUAGE NOBODY WRITES. */
  const open = SRC.indexOf(') {', from);
  assert.notStrictEqual(open, -1, `${name}() does not look like a function`);

  let i = open + 2;
  let depth = 0;

  for (; i < SRC.length; i += 1) {
    if (SRC[i] === '{') depth += 1;
    else if (SRC[i] === '}') { depth -= 1; if (!depth) break; }
  }

  return SRC.slice(from, i + 1);
}

// eslint-disable-next-line no-new-func
const load = new Function('fs', 'path',
  `${extract('carryUserAssets')}\n${extract('restoreUserAssets')}\n`
  + 'return { carryUserAssets, restoreUserAssets };');

const { carryUserAssets, restoreUserAssets } = load(fs, path);

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(name) { console.log(`\n${name}\n`); }

const LOGO = 'assets/acme-plumbing-leander-tx-logo.png';
const FAV = 'assets/acme-plumbing-leander-tx-favicon-42x42.png';

/** A build folder as it stands after a first build. */
function built() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'logo-'));

  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(dir, LOGO), Buffer.from('THE-REAL-LOGO-BYTES'));
  fs.writeFileSync(path.join(dir, FAV), Buffer.from('THE-REAL-FAVICON'));
  fs.writeFileSync(path.join(dir, 'index.html'), '<img src="' + LOGO + '">');

  return dir;
}

/** What resetUserDirs does: the whole folder, then the shape back. */
function wipe(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'assets'), { recursive: true });
}

const model = { global: { logo: LOGO, favicon: FAV, logoSource: 'upload' } };

/* ===================================================================== */

section('⚠ THE LOGO SURVIVES A SAVE');

test('AN UPLOADED LOGO IS CARRIED OVER THE WIPE AND PUT BACK', () => {
  const dir = built();

  try {
    const carried = carryUserAssets({ distDir: dir, reuse: model, files: [] });
    wipe(dir);
    restoreUserAssets(dir, carried);

    assert.ok(fs.existsSync(path.join(dir, LOGO)),
      'the logo is gone after the rebuild — this is the reported bug');
    assert.strictEqual(fs.readFileSync(path.join(dir, LOGO), 'utf8'), 'THE-REAL-LOGO-BYTES',
      'the logo came back as something else');
    assert.ok(fs.existsSync(path.join(dir, FAV)), 'the favicon is gone');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AND IT COMES BACK UNDER THE NAME THE MODEL ALREADY POINTS AT', () => {
  /* The <img src> is seeded from the stored model, so a restore under any
   * other name leaves the markup pointing at nothing — the same broken
   * image with extra steps. */
  const dir = built();

  try {
    const carried = carryUserAssets({ distDir: dir, reuse: model, files: [] });

    assert.deepStrictEqual(carried.map(c => c.rel), [LOGO, FAV]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* ===================================================================== */

section('AND IT DOES NOT CARRY WHAT IT SHOULD NOT');

test('A FIRST BUILD CARRIES NOTHING', () => {
  const dir = built();

  try {
    assert.deepStrictEqual(carryUserAssets({ distDir: dir, reuse: null, files: [] }), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('⚠ AND NEITHER DOES A RE-RENDER THAT UPLOADED A NEW LOGO', () => {
  /* A re-uploaded logo lands under a NEW hashed filename. Carrying the old
   * one would leave a file nothing references and, worse, could win — the
   * customer would replace their logo, press save, and get the old one. */
  const dir = built();

  try {
    const files = [{ fieldname: 'global[logo]', originalname: 'new.png' }];

    assert.deepStrictEqual(carryUserAssets({ distDir: dir, reuse: model, files }), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('AND A MODEL NAMING A FILE THAT IS NOT THERE IS NOT AN ERROR', () => {
  /* A wordmark site whose assets really are gone. It redraws instead — see
   * the logoSource branch in runGeneration — and this must not throw on the
   * way past. */
  const dir = built();

  try {
    fs.rmSync(path.join(dir, LOGO));

    const carried = carryUserAssets({ distDir: dir, reuse: model, files: [] });

    assert.deepStrictEqual(carried.map(c => c.rel), [FAV]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('⚠ AND A STORED PATH CANNOT CLIMB OUT OF THE BUILD FOLDER', () => {
  /* These strings come out of a JSON file on disk. Without the guard,
   * `../../../etc/passwd` is read here and WRITTEN BACK by the restore. */
  const dir = built();

  try {
    const evil = { global: { logo: '../../../etc/passwd', favicon: '/etc/hosts' } };

    assert.deepStrictEqual(carryUserAssets({ distDir: dir, reuse: evil, files: [] }), []);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* ===================================================================== */

section('IT IS WIRED EITHER SIDE OF THE WIPE');

test('CARRIED BEFORE resetUserDirs, RESTORED AFTER', () => {
  /* THE ORDER IS THE WHOLE FIX. Either call on the wrong side of the wipe
   * and it reads or writes a folder that is about to be deleted. */
  /* ⚠ THE CALL, NOT THE DECLARATION. The first version searched for
   * `restoreUserAssets(distDir, carried)` and found
   * `function restoreUserAssets(distDir, carried) {` three hundred lines
   * ABOVE the wipe — so the test reported the fix as being in the wrong
   * order when it was in the right one.
   *
   *     A NAME FOLLOWED BY A PARAMETER LIST IS NOT A CALL. It is
   *     whichever of the two comes first in the file.
   *
   * Searched forward from the wipe, which is the only place the restore
   * can legitimately be. */
  /* ⚠⚠ AND SEARCHED WITH THE COMMENTS STRIPPED OUT.
   *
   * Checked by deleting the fix: commenting the restore out left
   * `// restoreUserAssets(distDir, carried);` in the file, indexOf found
   * it, and this test PASSED over the exact bug it was written for.
   *
   *     A TEST THAT READS COMMENTS IS A TEST OF WHAT THE CODE SAYS
   *     ABOUT ITSELF.
   *
   * That is the second time today — the table-navy test matched the
   * sentence explaining why table-dark is not used. Source-reading
   * assertions in this project should strip comments first. */
  const code = SRC
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/^[ \t]*\/\/.*$/gm, ' ');

  const carry = code.indexOf('const carried = carryUserAssets(');
  const reset = code.indexOf('resetUserDirs({');
  const back = code.indexOf('restoreUserAssets(distDir, carried);', reset);

  assert.ok(carry > -1 && reset > -1 && back > -1, 'one of the three calls is gone');
  assert.ok(carry < reset, 'the logo is read after the folder has been wiped');
  assert.ok(reset < back, 'the logo is written back before the wipe deletes it');
});

/* ===================================================================== */

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
