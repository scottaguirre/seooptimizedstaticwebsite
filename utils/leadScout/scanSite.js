// utils/leadScout/scanSite.js
//
// Fetch one practice's website, decide whether it shows an email, and score
// how dated it is.
//
//   const { scanSite } = require('./scanSite');
//   await scanSite('https://austinspine.com', { shotDir: 'out/shots' });
//
// THE EMAIL IS A CONDITION, NOT A FIELD. This returns `hasEmail` and the
// PAGE it was found on. The address itself is never read out of
// findEmail.js and never stored. Edwin opens that page and reads it himself.
//
// WHY IT LOOKS AT MORE THAN THE HOME PAGE. Practices put the address on the
// contact page far more often than the home page, so checking only the
// homepage would reject most of the list for being unreachable when it is
// not. CONTACT_PATHS is tried in order and STOPS AT THE FIRST HIT — this is
// a yes/no question, and there is no reason to pull four pages off a small
// practice's server to answer it twice.
//
// PLAYWRIGHT IS REQUIRED LAZILY, AND THE REASON HAS CHANGED — 6 December.
//
// This note used to say Playwright "is not in this project's package.json,
// and adding it there would break ./deploy.sh". The first half stopped
// being true at some point: it is in devDependencies at ^1.65.0, and
// deploy.sh installs it on every deploy — that script runs
// `npm install --legacy-peer-deps` rather than `--omit=dev`, on purpose,
// because webpack is a runtime dependency on this server.
//
//     A COMMENT THAT DESCRIBES A FILE IT DOES NOT LIVE IN GOES STALE
//     WITHOUT ANYTHING GOING RED.
//
// It was believed for weeks, and it is why nobody thought the server could
// grade a screenshot. It can: the library ships with every deploy and the
// browser was installed on 6 December, into ~/.cache/ms-playwright, which
// is outside the app directory and so survives rsync --delete.
//
// THE LAZY require() STAYS, for the case the note was always really about:
// a checkout where `npx playwright install` has not been run. Without a
// browser the run still produces every markup-derived signal. What it does
// NOT do is pretend the phone-overflow check passed — scoreSite() scores an
// unmeasured site out of a smaller total and flags it — and since
// 5 December lead-scout says out loud that nothing could be graded.
//
// ⚠ THE ONE WAY THIS BREAKS AGAIN. The browser build is pinned to the
// library version: 1.65 wants chromium-headless-shell v1254 and will not
// start against another. The day `^1.65.0` resolves to a newer minor on a
// fresh `npm install`, every launch fails until `npx playwright install
// chromium` is run on that machine again. The server has no Chrome to fall
// back to, so there it fails completely rather than quietly.

'use strict';

const crypto = require('crypto');

const { grabLogo } = require('./findLogo');
const fs = require('fs');
const path = require('path');

const { hasEmail } = require('./findEmail');
const { scoreSite } = require('./scoreSite');

/** Tried in order after the homepage. */
const CONTACT_PATHS = ['/contact', '/contact-us', '/contact.html', '/about', '/about-us'];

/** Long enough for a slow small-business host, short enough to get through a list. */
const TIMEOUT_MS = 15000;

/**
 * AN HONEST USER-AGENT. It names the business and a page explaining the
 * crawler, so an owner reading their logs can see who it was.
 *
 * It deliberately carries NO personal email address — a contact URL is the
 * right thing to publish in a header that lands in thousands of logs.
 */
const UA = 'ThreeCometsLeadScout/1.0 (+https://threecomets.com/crawler)';

async function getPage(url, { fetchImpl = fetch } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetchImpl(url, {
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': UA, Accept: 'text/html,*/*' },
    });

    const type = res.headers.get('content-type') || '';
    if (!res.ok || !/html/i.test(type)) {
      return { ok: false, status: res.status, finalUrl: res.url || url, html: '' };
    }

    return { ok: true, status: res.status, finalUrl: res.url || url, html: await res.text() };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * One render, for the two things markup cannot tell you: whether the page
 * scrolls sideways on a phone, and what it actually looks like.
 *
 * Returns null when Playwright is not installed. Never throws — a missing
 * screenshot is not a reason to lose a lead.
 */
/* WHY RENDERING FAILED, SAID ONCE — 5 December.
 *
 * A screenshot that does not happen takes the vision pass down with it, and
 * the vision pass is the only thing qualifying leads now. That chain was
 * found the hard way: three good-looking practices reported as leads in a
 * row, because no screenshot meant no grade meant nothing dropped.
 *
 * ONCE PER RUN, NOT ONCE PER SITE. Forty copies of one message is a message
 * nobody reads, and this runs over every site in a city. */
let renderWarned = false;

/* ⚠ WHERE THE WARNING GOES, AND WHY IT IS NOT console.log — 6 December.
 *
 * It was console.log, and on the server that is pm2's log file. So when a
 * Dallas run came back with all 19 law firms reported as leads, the one
 * message explaining why — no browser, nothing graded, nothing dropped —
 * was sitting in a file nobody had a reason to open, while the SCREEN
 * showed a clean table of results.
 *
 *     A WARNING THAT DOES NOT REACH THE PERSON LOOKING AT THE RESULT
 *     IS NOT A WARNING. IT IS A NOTE TO WHOEVER ALREADY SUSPECTED.
 *
 * The job narrates through an injected `line` that writes into the run's
 * progress, which is what the run page prints. This now goes there too,
 * and still falls back to console.log for the command-line tool where
 * that IS the screen.
 *
 * SET BY runScout AT THE START OF EVERY RUN, not passed down through
 * four call layers to the one place that needs it. render() is called
 * per site from inside scanSite, and threading a logger through both for
 * one message is how a signature grows a parameter nothing else uses. */
let reportWarning = null;

function setWarningSink(fn) {
  reportWarning = 'function' === typeof fn ? fn : null;

  /* A NEW SINK IS A NEW RUN, so the once-per-run guard resets with it.
   * Without this, a second run in the same process is silent about a
   * browser the first run already complained about — and in the app,
   * every run after the first shares one process for the life of pm2. */
  renderWarned = false;
}

function warnOnce(reason) {
  if (renderWarned) return;
  renderWarned = true;

  const message = `\n  ⚠ no screenshots: ${reason}`
    + '\n    The vision pass grades screenshots, so without them nothing can be'
    + '\n    judged and --look cannot drop anything.\n';

  (reportWarning || console.log)(message);
}

/**
 * Start a browser, preferring the one already on the machine.
 *
 * INSTALLED CHROME FIRST — Edwin's Mac, 5 December:
 *
 *     npx playwright install chromium
 *     ERROR: Playwright does not support chromium on mac12
 *
 * Playwright stopped shipping a bundled Chromium build for macOS 12, so that
 * download refuses on that machine whatever version of the library is
 * installed. `channel: 'chrome'` sidesteps it entirely by driving the Google
 * Chrome already in /Applications — no download, no per-OS build.
 *
 *     THE BROWSER WAS NEVER MISSING. ONLY PLAYWRIGHT'S COPY OF IT WAS.
 *
 * THE BUNDLED BUILD IS STILL TRIED SECOND, because a Linux box or a CI
 * runner has the download and very likely has no Chrome.
 */
let launchImpossible = false;

/** The [label, options] pair that started a browser last time, if any. */
let whatWorks = null;

async function launchBrowser(chromium) {
  /* ONCE IT HAS FAILED, IT KEEPS FAILING. A missing browser binary is not a
   * transient fault — it is the same answer for every site in the city. The
   * first run of this spawned two doomed launches per site: 74 of them on a
   * 37-site San Antonio run, each paying a process start to learn what the
   * first one already knew. */
  if (launchImpossible) return null;

  /* THE ONE THAT WORKED LAST TIME GOES FIRST — 6 December.
   *
   * On the VPS there is no Google Chrome, only Playwright's own browser. So
   * the preferred option fails on every single site: thirty-six wasted
   * process starts on a San Antonio run, each one a launch, a failure and
   * an error string, before the fallback that was always going to be the
   * answer.
   *
   * The order is a preference, not a fact about the machine. Once the
   * machine has answered, the answer is what to use. */
  const attempts = whatWorks
    ? [whatWorks]
    : [
        ['the installed Google Chrome', { channel: 'chrome' }],
        ["Playwright's own Chromium", {}],
      ];

  const failures = [];

  for (const attempt of attempts) {
    const [what, options] = attempt;

    try {
      const browser = await chromium.launch(options);

      whatWorks = attempt;

      return browser;
    } catch (err) {
      failures.push(`${what} — ${String(err.message).split('\n')[0]}`);
    }
  }

  /* A REMEMBERED CHOICE THAT STOPS WORKING IS NOT A DEAD MACHINE. Chrome
   * being updated mid-run would fail here having tried only one option, and
   * giving up on that would lose the rest of the city. Forget it and let
   * the next site try the full list again. */
  if (whatWorks) {
    whatWorks = null;

    return null;
  }

  launchImpossible = true;

  warnOnce(`no browser could be started.\n    Tried: ${failures.join('\n           ')}`);

  return null;
}

async function render(url, shotPath, desktopShotPath, logoStem) {
  let chromium;
  try {
    ({ chromium } = require('playwright'));
  } catch {
    warnOnce('Playwright is not installed. Fix with `npm i -D playwright`.');
    return null;   // not installed; see the note at the top
  }

  let browser;
  try {
    browser = await launchBrowser(chromium);

    if (!browser) return null;

    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      userAgent: UA,
    });

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: TIMEOUT_MS });
    await page.waitForTimeout(1200);   // let webfonts and hero images settle

    // THE PHONE TEST. A page wider than its own viewport is one the visitor
    // has to drag sideways to read, and owners almost never look.
    const overflowsAt390 = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );

    if (shotPath) {
      fs.mkdirSync(path.dirname(shotPath), { recursive: true });
      await page.screenshot({ path: shotPath });
    }

    /* THE DESKTOP FOLD, AND IT IS WHAT THE MODEL GRADES.
       Viewport-height, not fullPage: a visitor decides whether a site looks
       current in about two seconds of the top of the page, and a full-page
       capture of a long practice site is mostly footer. It is also the
       difference between an image the model reads cheaply and one it does
       not. deviceScaleFactor 1 for the same reason — this is judging
       layout, colour and type, not reading small print. */
    if (desktopShotPath) {
      fs.mkdirSync(path.dirname(desktopShotPath), { recursive: true });
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.waitForTimeout(600);
      await page.screenshot({ path: desktopShotPath });
    }

    /* THE LOGO, TAKEN FROM THE PAGE THAT IS ALREADY OPEN — 6 December.
     *
     * AFTER THE DESKTOP RESIZE ON PURPOSE. A phone viewport is where sites
     * swap the full logo for a square mark, hide it behind a burger, or
     * drop it entirely; at 1280 the header is the one the business designed
     * and the one with the wordmark in it.
     *
     * It costs one evaluate() and at most one image fetch on a browser
     * that was launched, navigated and paid for by the screenshot above.
     * Fetching the page again in node to parse it would miss every logo
     * that is a CSS background, inserted by script, or an inline <svg> —
     * which between them is most of the modern web. */
    let logo = null;

    if (logoStem) {
      logo = await grabLogo(page, {
        dir: path.dirname(shotPath || desktopShotPath),
        stem: logoStem,
      });
    }

    return {
      overflowsAt390,
      shot: shotPath || null,
      desktopShot: desktopShotPath || null,
      logo,
    };
  } catch {
    return null;
  } finally {
    if (browser) await browser.close().catch(() => {});
  }
}

/**
 * @returns {{
 *   url, finalUrl, reachable, hasEmail, emailPage, how,
 *   score, max, reasons, measured, shot, error
 * }}
 *
 * `emailPage` is a URL, so the report can link straight to the page Edwin
 * needs to open. It is the closest this tool comes to the address, and it
 * is still only a page that has one.
 */
async function scanSite(url, { shotDir = null, fetchImpl = fetch } = {}) {
  const base = { url, finalUrl: url, reachable: false, hasEmail: false,
                 email: '', emailPage: null, how: null, score: 0, max: 0,
                 reasons: [], measured: false, shot: null, desktopShot: null,
                 logo: null, logoHow: null, logoWidth: 0, logoHeight: 0,
                 logoTransparent: false, error: null };

  let home;
  try {
    home = await getPage(url, { fetchImpl });
  } catch (err) {
    return { ...base, error: err.name === 'AbortError' ? 'timed out' : err.message };
  }

  if (!home.ok) {
    return { ...base, finalUrl: home.finalUrl, error: `HTTP ${home.status}` };
  }

  // ---- the email condition ----
  let found = hasEmail(home.html);
  let emailPage = found.found ? home.finalUrl : null;

  /* RESOLVED AGAINST THE HOMEPAGE'S OWN DIRECTORY, not the domain root.
     Nearly every practice site is at the root, where the two are identical —
     but a clinic hosted at example.com/clinic/ would otherwise have every
     contact path sent to example.com/contact, which is somebody else's site
     or a 404. One request either way. */
  const siteRoot = found.found ? null : new URL('.', home.finalUrl).href;

  if (!found.found) {
    for (const p of CONTACT_PATHS) {
      let page;
      try { page = await getPage(new URL(p.replace(/^\//, ''), siteRoot).href, { fetchImpl }); }
      catch { continue; }

      if (!page.ok) continue;

      const hit = hasEmail(page.html);
      if (hit.found) { found = hit; emailPage = page.finalUrl; break; }
    }
  }

  // ---- the render, and the screenshot that is the actual pitch ----
  /* HOSTNAME PLUS A HASH OF THE FULL URL.
     The hostname alone collided: two practices sharing a domain, or the same
     host reached twice, wrote to one file and the second silently replaced
     the first — so a lead in the report showed a DIFFERENT practice's
     screenshot. Caught by two fixtures on 127.0.0.1 both rendering as the
     second one. A wrong screenshot is worse than none: it is the thing
     Edwin looks at before writing the email. */
  const shotPath = shotDir
    ? path.join(shotDir, `${new URL(home.finalUrl).hostname.replace(/[^a-z0-9.-]/gi, '_')}` +
                `-${crypto.createHash('sha1').update(home.finalUrl).digest('hex').slice(0, 8)}.png`)
    : null;

  const desktopShotPath = shotPath ? shotPath.replace(/\.png$/, '-desktop.png') : null;

  /* THE LOGO SHARES THE SCREENSHOT'S NAME, minus the extension, so the two
   * files for one lead sort together and the collision note above covers
   * both. Without a shotDir there is nowhere to put it and nothing asks
   * for it. */
  const logoStem = shotPath ? path.basename(shotPath, '.png') : null;

  const rendered = await render(home.finalUrl, shotPath, desktopShotPath, logoStem);

  // ---- the score ----
  const scored = scoreSite({
    html: home.html,
    finalUrl: home.finalUrl,
    render: rendered ? { overflowsAt390: rendered.overflowsAt390 } : undefined,
  });

  return {
    url,
    finalUrl: home.finalUrl,
    reachable: true,
    hasEmail: found.found,
    /* THE ADDRESS ITSELF, since 5 December. It used to stop at the boolean
       — see the note at the top of findEmail.js for the rule that was and
       why it went. `emailPage` stays: the address is worth having and so is
       the page it came off, because that is what you check before writing. */
    email: found.address || '',
    emailPage,
    how: found.how,
    score: scored.score,
    max: scored.max,
    reasons: scored.reasons,
    measured: scored.measured,
    shot: rendered ? rendered.shot : null,
    desktopShot: rendered ? rendered.desktopShot : null,

    /* THE BUSINESS'S OWN LOGO, or null and the build draws a wordmark.
       Never a reason to lose a lead: every failure path in findLogo.js
       returns null, the same rule jobUploads.js states for an upload. */
    logo: (rendered && rendered.logo) ? rendered.logo.file : null,
    logoHow: (rendered && rendered.logo) ? rendered.logo.how : null,
    logoWidth: (rendered && rendered.logo) ? rendered.logo.width : 0,
    logoHeight: (rendered && rendered.logo) ? rendered.logo.height : 0,
    logoTransparent: Boolean(rendered && rendered.logo && rendered.logo.transparent),
    error: null,
  };
}

module.exports = { scanSite, getPage, render, setWarningSink, CONTACT_PATHS, UA, TIMEOUT_MS };
