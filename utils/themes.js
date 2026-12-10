// utils/themes.js
//
// The Rank Fast themes, named once, on the server.
//
//
// WHY THIS FILE EXISTS
//
// There are TWO DESIGN FAMILIES in this app and they do not overlap:
//
//   * Local Website Options picks a numbered layout — utils/localOptions/
//     designs.js, ids 1 to 20, read by buildOptionsFor().
//   * Rank Fast, Rank GBPs and one-page samples pick a THEME — a styleKey:
//     `style`, `style2` … `style9`, read by the stylesheet loader, by
//     HERO_LAYOUT in stripUnusedHero.js and by THEME_INK in wordmarkLogo.js.
//
//     POSTING THE WRONG FAMILY'S VALUE DOES NOT FAIL. It falls back.
//
// Which is exactly what happened on 10 December: the Lead Scout demo screen
// offered the numbered designs and posted `global[design]`, so every demo
// built in whatever theme the fallback chose. The site published, looked
// finished, and was not the design anybody had picked.
//
// Until today the only list of themes lived in public/js/
// generateDinamycForm.js — in the browser, where no server route can read
// it. A second screen that offers themes had no honest way to name them, so
// it named the wrong family instead.
//
//
// ⚠ THE KEYS COME OUT OF HERO_LAYOUT, NOT OUT OF A LIST WRITTEN HERE
//
// A theme this app offers has to be a theme it can RENDER, and HERO_LAYOUT
// is what decides that: a key missing from it ships two heroes and two
// <h1>s, which reads as a stylesheet that failed to load. Deriving the
// offer from the renderer means a tenth theme becomes offerable by being
// renderable, and never the other way round.
//
// The wizard's own THEMES array stays where it is — it carries preview
// images, which are a browser concern. test-themes.js compares the two
// lists so they cannot drift apart.
//
// THE LABEL IS NOT THE VALUE. "Design 5" is for reading; `style5` is what
// the build looks up. Sending the label as the value is the
// fallback-without-complaint failure all over again.

'use strict';

const { HERO_LAYOUT } = require('./stripUnusedHero');

/**
 * ⚠ THE FIRST THEME HAS NO NUMBER.
 *
 * `style`, then `style2`. Not `style1` — there has never been a style1.css
 * and there is no style1 row in HERO_LAYOUT or THEME_INK. Code that builds
 * a key by appending a number to "style" is right eight times out of nine,
 * and the ninth is the default theme every form starts on.
 */
const FIRST = 'style';

/** `style` → 1, `style5` → 5. The number a person sees. */
function themeNumber(key) {
  const text = String(key || '').trim();

  if (FIRST === text) return 1;

  const found = text.match(/^style(\d+)$/);

  return found ? Number(found[1]) : 0;
}

/** `style5` → "Design 5". The same words the wizard's tiles use. */
function themeLabel(key) {
  const number = themeNumber(key);

  return number ? `Design ${number}` : String(key || '');
}

/**
 * Every theme this app can render, in the order a person is offered them.
 *
 * SORTED BY NUMBER rather than left in object order: HERO_LAYOUT's order is
 * the order somebody happened to add rows in, and "Design 9" appearing
 * between 6 and 7 is the kind of thing nobody reports and everybody
 * notices.
 */
function themeKeys() {
  return Object.keys(HERO_LAYOUT)
    .filter(key => themeNumber(key) > 0)
    .sort((a, b) => themeNumber(a) - themeNumber(b));
}

/**
 * The same list as `{ id, label }` pairs, for a <select> or a radio group.
 *
 * `id` RATHER THAN `key`, because that is what the demo screen's existing
 * markup and its route already read — one shape for both design families,
 * so a picker does not have to know which one it is showing.
 */
function themeChoices() {
  return themeKeys().map(key => ({ id: key, label: themeLabel(key) }));
}

/** Is this a theme the app can actually render? */
function isTheme(key) {
  return themeKeys().includes(String(key || '').trim());
}

module.exports = {
  FIRST,
  themeKeys,
  themeChoices,
  themeLabel,
  themeNumber,
  isTheme,
};
