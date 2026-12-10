// test-themes.js
//
// The Rank Fast theme list, against the four places that have to agree.
//
//   node test-themes.js
//
//
// WHAT THIS GUARDS
//
// utils/themes.js exists so a SERVER route can name the themes. Until
// 10 December the only list lived in public/js/generateDinamycForm.js, in
// the browser, so the Lead Scout demo screen had no honest way to offer
// them — and offered the OTHER design family instead:
//
//     TWO DESIGN FAMILIES. global[design] is a numbered Local Website
//     Options layout; global[styleKey] is a Rank Fast theme. POSTING THE
//     WRONG ONE DOES NOT FAIL — IT FALLS BACK.
//
// Which is how every demo in that first batch built in a theme nobody had
// picked, published, and looked finished.
//
// FOUR LISTS, AND NOTHING THROWS WHEN THEY DISAGREE:
//
//   * HERO_LAYOUT   utils/stripUnusedHero.js — a missing key ships two
//                   heroes and two <h1>s, which reads as a stylesheet that
//                   failed to load.
//   * THEME_INK     utils/wordmarkLogo.js — a missing key draws a logo in
//                   the fallback dark, on a header that may well be dark.
//   * THEMES        public/js/generateDinamycForm.js — the wizard's tiles,
//                   with their preview images.
//   * the CSS       src/css/themes/ — the file that actually styles it.
//
// themes.js derives its keys from HERO_LAYOUT, so that pairing cannot drift
// by construction. The other three are compared here.
//
// ⚠ AND THE FIRST THEME HAS NO NUMBER. `style`, not `style1`. Code that
// builds a key by appending a number is right eight times out of nine, and
// the ninth is the theme every form starts on.

'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const { themeKeys, themeChoices, themeLabel, themeNumber, isTheme, FIRST }
  = require('./utils/themes');

const { HERO_LAYOUT } = require('./utils/stripUnusedHero');

let passed = 0, failed = 0;

function test(name, fn) {
  try { fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

/** The keys of an object literal in a source file, in source order. */
function keysOf(file, name) {
  const src = fs.readFileSync(path.join(__dirname, file), 'utf8');
  const at = src.indexOf(`const ${name} = {`);

  assert.ok(at > -1, `${name} is not in ${file}`);

  const body = src.slice(at, src.indexOf('\n};', at));
  const found = body.match(/^\s{2}(style\d*)\s*:/gm) || [];

  return [...new Set(found.map(line => line.trim().replace(/\s*:$/, '')))];
}

console.log('\nTHE LIST ITSELF\n');

test('⚠ THE FIRST THEME HAS NO NUMBER', () => {
  assert.strictEqual(FIRST, 'style');
  assert.strictEqual(themeKeys()[0], 'style');
  assert.ok(!themeKeys().includes('style1'),
    'style1 is being offered, and there has never been a style1.css');
  assert.strictEqual(themeNumber('style'), 1, 'the default theme has no number to show');
});

test('AND THE LABELS READ AS NUMBERS AND THE VALUES DO NOT', () => {
  /* THE LABEL IS NOT THE VALUE. Sending "Design 5" where `style5` belongs
   * is the fallback-without-complaint failure all over again. */
  assert.strictEqual(themeLabel('style5'), 'Design 5');
  assert.strictEqual(themeLabel('style'), 'Design 1');

  for (const choice of themeChoices()) {
    assert.match(choice.id, /^style\d*$/, `${choice.id} is not a styleKey`);
    assert.match(choice.label, /^Design \d+$/, `${choice.label} is not a label`);
    assert.notStrictEqual(choice.id, choice.label);
  }
});

test('AND THEY COME OUT IN THE ORDER A PERSON READS THEM', () => {
  /* HERO_LAYOUT's order is the order somebody happened to add rows in.
   * "Design 9" between 6 and 7 is a thing nobody reports and everybody
   * notices. */
  const numbers = themeChoices().map(c => themeNumber(c.id));

  assert.deepStrictEqual(numbers, [...numbers].sort((a, b) => a - b));
});

test('AND A VALUE OFF A FORM IS CHECKED AGAINST THE LIST', () => {
  assert.ok(isTheme('style5'));
  assert.ok(isTheme('style'));
  assert.ok(!isTheme('5'), 'a numbered design id is being accepted as a theme');
  assert.ok(!isTheme('../../etc/passwd'));
  assert.ok(!isTheme(''));
  assert.ok(!isTheme('style99'), 'a theme nothing can render is being offered');
});

console.log('\n⚠ THE FOUR LISTS THAT HAVE TO AGREE\n');

test('HERO_LAYOUT — the renderer, which is where the keys come FROM', () => {
  assert.deepStrictEqual(
    [...themeKeys()].sort(),
    [...Object.keys(HERO_LAYOUT)].sort(),
    'themes.js offers a theme the hero stripper does not know, or misses one it does');
});

test('THEME_INK — or a generated logo is drawn in the fallback dark', () => {
  const ink = keysOf('utils/wordmarkLogo.js', 'THEME_INK');

  assert.deepStrictEqual([...themeKeys()].sort(), [...ink].sort(),
    'a theme is offered with no ink colour, or an ink colour has no theme');
});

test("THE WIZARD'S OWN TILES — or two screens offer different designs", () => {
  /* ⚠ READ OUT OF THE BROWSER FILE, which is the whole reason themes.js
   * exists: a route cannot require it. If these two ever disagree, the
   * wizard and the demo screen are offering different sets of designs and
   * neither of them says so. */
  const src = fs.readFileSync(
    path.join(__dirname, 'public', 'js', 'generateDinamycForm.js'), 'utf8');

  const at = src.indexOf('const THEMES = [');
  assert.ok(at > -1, 'the wizard has no THEMES list any more');

  const body = src.slice(at, src.indexOf('];', at));
  const keys = (body.match(/key:\s*'([^']+)'/g) || [])
    .map(line => line.replace(/.*'([^']+)'.*/, '$1'));

  assert.deepStrictEqual([...themeKeys()].sort(), [...keys].sort(),
    'the wizard and the server offer different themes');
});

test('AND EVERY ONE OF THEM HAS A STYLESHEET ON DISK', () => {
  /* THE LAST LIST, AND THE ONLY ONE THAT IS NOT CODE. A theme with no CSS
   * file builds an unstyled page — which looks like a failed deploy, not
   * like a design. */
  for (const key of themeKeys()) {
    const file = path.join(__dirname, 'src', 'css', 'themes', `${key}.css`);

    assert.ok(fs.existsSync(file), `${key} is offered and ${key}.css does not exist`);
  }
});

/* ===================================================================== */

console.log(`\n${passed} passed, ${failed} failed\n`);
process.exit(failed ? 1 : 0);
