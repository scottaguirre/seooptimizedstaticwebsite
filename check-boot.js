// check-boot.js
//
// Can this app actually be loaded?
//
//   node check-boot.js
//
// WHY THIS EXISTS. On 30 September the server went into a restart loop and
// answered 502 for every request, and `deploy.sh` had shipped it with all
// thirty-nine suites green. `utils/generateSampleReviews.js` had picked up a
// top-level `await`, which makes Node treat the file as an ES module, which
// makes `require()` of it from `utils/buildAboutUsPage.js` illegal:
//
//     Error [ERR_REQUIRE_ASYNC_MODULE]: require() cannot be used on an ESM
//     graph with top-level await.
//
// The app died before it finished loading. Not one test noticed, and not one
// of them could have: each suite loads the two or three files it is about,
// and NOTHING in the list loads the app. The suites check the parts. This
// checks that the engine turns over.
//
// `node --check` is NOT enough and was tried first — it reported the broken
// file as fine. It parses one file in isolation; the failure only appears
// when one module actually requires another.
//
//
// WHY IT DOES NOT SIMPLY `require('./server.js')`
//
// Because server.js does its work at module top level:
//
//     line  87   mongoose.connect(process.env.MONGO_URI)
//     line 414   app.listen(PORT, ...)
//     line 420   jobRunner.start(); blogScheduler.start();
//
// Requiring it from a laptop would connect to the LIVE Atlas database, bind
// the port, and start the job runner polling for work — which could begin
// generating a customer's site from a machine that was only meant to be
// running a check. A deploy check that can do real work is not a check.
//
// So: load every first-party module the app is built from, one at a time, and
// report the ones that throw. That catches strictly more than booting would,
// because it reaches files that only certain routes require — and it starts
// nothing.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

/* ---- `--browser`: CAN THIS MACHINE ACTUALLY START ONE? -----------------
 *
 * A SECOND KIND OF "the engine turns over", added 6 December, and it earns
 * its place in this file for the same reason the first one did: everything
 * passed and the thing still did not work.
 *
 * Lead Scout grades how dated a site looks FROM A SCREENSHOT. On 6
 * December the server had no browser Playwright could start, so there were
 * no screenshots, so there were no grades, so the `--look` floor dropped
 * nothing — and a run over 60 Dallas law firms returned all 19 with an
 * email, every one of them presented as a qualified lead.
 *
 *     NOT ONE THING WENT RED. The run completed, the job succeeded, the
 *     table filled, and the only evidence was "0 looked current" in a
 *     summary line and an empty column.
 *
 * The cause was that `npm install` bumped the Playwright LIBRARY, whose
 * browser is a separate download keyed to a build number. npm updated the
 * thing that asks and not the thing it asks for.
 *
 * ⚠ SEPARATE FROM THE MODULE CHECK, AND NOT RUN WITH IT. The module check
 * runs on the laptop before rsync; this has to run ON THE SERVER, because
 * the two machines answer differently — the Mac drives an installed Chrome
 * and the VPS has none. A browser check that passes on the laptop is worse
 * than no check at all, because it would be believed.
 *
 * deploy.sh runs it over ssh after the install, and does NOT fail the
 * deploy on it: by then the app is restarted and serving, and every other
 * feature works without a browser. It is loud instead. */
if (process.argv.includes('--browser')) {
  (async () => {
    let chromium;

    try {
      ({ chromium } = require('playwright'));
    } catch (err) {
      console.error(`\n  Playwright is not installed: ${err.message.split('\n')[0]}\n`);
      process.exit(1);
    }

    /* THE SAME TWO ATTEMPTS, IN THE SAME ORDER, as scanSite.js makes. A
     * check that tries harder than the code it is checking reports a
     * machine as healthy that the app cannot use. */
    const attempts = [
      ['the installed Google Chrome', { channel: 'chrome' }],
      ["Playwright's own Chromium", {}],
    ];

    const failures = [];

    for (const [what, options] of attempts) {
      try {
        const browser = await chromium.launch(options);
        const page = await browser.newPage();

        /* A LAUNCH IS NOT A SCREENSHOT. The thing that has to work is the
         * capture, so the check takes one — of nothing, but through the
         * same path. */
        await page.setContent('<h1>ok</h1>');
        await page.screenshot();
        await browser.close();

        console.log(`  browser check: ${what} starts and screenshots`);
        process.exit(0);
      } catch (err) {
        failures.push(`${what} — ${String(err.message).split('\n')[0]}`);
      }
    }

    console.error('\n  NO BROWSER COULD BE STARTED.\n');
    for (const line of failures) console.error(`      ${line}`);
    console.error('\n  Lead Scout grades screenshots. Without one it grades nothing,');
    console.error('  so its ugliness floor drops nothing and EVERY site it scans is');
    console.error('  reported as a lead.\n');
    console.error('  Fix with:  npx playwright install chromium\n');
    process.exit(1);
  })();

  return;
}

/* The app's own code. `public/` is deliberately absent: those files run in a
 * browser and reference `document`, so requiring them in Node throws for a
 * reason that has nothing to do with the server. */
const ROOTS = ['utils', 'routes', 'models', 'middleware'];

/* Loaded for their side effects by design, or otherwise not a module the
 * server requires. Add to this list only with a reason written beside it. */
const SKIP = new Set([
  // Nothing yet. An entry here is a file this check cannot see, so it should
  // stay empty if at all possible.
]);

function jsFilesUnder(dir) {
  const out = [];

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      if (entry.name === 'node_modules') continue;
      out.push(...jsFilesUnder(full));
    } else if (entry.name.endsWith('.js') && !SKIP.has(full)) {
      out.push(full);
    }
  }

  return out;
}

const failures = [];

/* server.js itself is checked for SYNTAX only, since loading it would start
 * the app. Everything it requires is loaded properly below, so a broken
 * dependency is still caught — this covers the one file that cannot be. */
try {
  execFileSync(process.execPath, ['--check', 'server.js'], { stdio: 'pipe' });
} catch (err) {
  failures.push(['server.js', String(err.stderr || err.message).trim()]);
}

const files = ROOTS
  .filter(dir => fs.existsSync(dir))
  .flatMap(dir => jsFilesUnder(dir))
  .sort();

for (const file of files) {
  try {
    require(path.resolve(file));
  } catch (err) {
    /* THE CODE MATTERS MORE THAN THE MESSAGE for the failure that prompted
     * this, so it is printed when there is one. ERR_REQUIRE_ASYNC_MODULE says
     * "top-level await somewhere in this file's graph" far more precisely
     * than the sentence attached to it. */
    failures.push([file, `${err.code ? err.code + ': ' : ''}${err.message.split('\n')[0]}`]);
  }
}

if (failures.length) {
  console.error(`\n  ${failures.length} file(s) the app cannot load:\n`);
  for (const [file, message] of failures) {
    console.error(`  ${file}`);
    console.error(`      ${message}\n`);
  }
  console.error('  The server would not start with these. Nothing should be deployed.\n');
  process.exit(1);
}

console.log(`  boot check: ${files.length} files load cleanly, server.js parses`);
