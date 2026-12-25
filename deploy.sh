#!/usr/bin/env bash
#
# Deploy to the OVH VPS.
#
#   ./deploy.sh            push, then restart
#   ./deploy.sh --dry-run  show exactly what WOULD change, touch nothing
#
# Always dry-run first after a session's worth of edits. rsync --delete removes
# anything on the server that is not here, and the dry run is the only chance
# to notice that a path you meant to keep is missing locally.

set -euo pipefail

# ---------------------------------------------------------------------------
# The one line to check before the first run.
# ---------------------------------------------------------------------------
REMOTE_USER="ubuntu"
REMOTE_HOST="15.204.123.104"
REMOTE_PATH="/home/ubuntu/app"
PM2_APP="webgen"

# ---------------------------------------------------------------------------

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$HERE"

DRY=""
if [[ "${1:-}" == "--dry-run" ]]; then
  DRY="--dry-run"
  echo "DRY RUN — nothing will be written."
  echo
fi

# A MISSING PACKAGE LOOKS EXACTLY LIKE A FAILING TEST, and that cost a day.
#
# The location suggester arrived with a new dependency (all-the-cities, the
# gazetteer). It was added to package.json but never installed here, so
# `node test-nearby-places.js` threw "Cannot find module", `set -e` stopped
# the script before the rsync, and the deploy did nothing at all. The server
# went on serving the previous build; the feature was simply absent from the
# page, with no error anywhere to explain why.
#
# The failure was on screen the whole time — buried in a stack trace among
# twenty test runs. So: check what package.json declares is actually on disk,
# first, and say plainly what to do about it.
echo "Checking dependencies..."
MISSING="$(node -e '
  const fs = require("fs");
  const path = require("path");
  const deps = Object.keys(require("./package.json").dependencies || {});
  const gone = deps.filter(name =>
    !fs.existsSync(path.join("node_modules", name, "package.json")));
  process.stdout.write(gone.join(" "));
')"

if [[ -n "$MISSING" ]]; then
  echo
  echo "Not installed here: ${MISSING}"
  echo "Run this first, then deploy again:"
  echo
  echo "  npm install --legacy-peer-deps"
  echo
  exit 1
fi

# Tests before the push, not after.
#
# A deploy that ships a broken build and then tells you is worse than one that
# refuses. The loop names the suite that failed instead of leaving you to find
# it in the scrollback.
echo "Running tests..."

# THE LIST IS AN ARRAY RATHER THAN THE WORD LIST OF A `for` — 1 November.
# Not for style: a list the shell can count is a list the drift check below
# can compare against what is actually on disk. It could not, before, and
# seven suites sat outside it for days.
#
# The last seven entries were added the same day, after an audit found them
# outside it: every GitHub suite, the second page structure, and the editor
# screen — all of Local Website Options, in other words, which is the part of
# the app that has changed most this fortnight.
NODE_SUITES=( \
  test-generators-parse.js \
  test-suggest-prompt.js \
  test-site-kind.js \
  test-keyword-coverage.js \
  test-business-shape.js \
  test-business-type-picker.js \
  test-page-meta.js \
  test-page-titles.js \
  test-reviews-section.js \
  test-wp-video-slot.js \
  test-location-pages.js \
  test-section-guards.js \
  test-phone.js \
  test-app-header.js \
  test-auth-pages.js \
  test-cost-report.js \
  test-suggest-services.js \
  test-wizard-steps.js \
  test-nearby-places.js \
  test-keyword-volumes.js \
  test-keyword-research.js \
  test-keyword-seeds.js \
  test-keyword-intent.js \
  test-keyword-pairs.js \
  test-keyword-budget.js \
  test-blog-plan.js \
  test-pillar-campaign.js \
  test-blog-report.js \
  test-removal-time.js \
  test-business-refresh.js \
  test-post-quality.js \
  test-campaign-reconcile.js \
  test-blog-sites-delete.js \
  test-licence-binding.js \
  test-anchor-pool.js \
  test-home-anchors.js \
  test-blog-states.js \
  test-email-from.js \
  test-email-html.js \
  test-wp-screenshot.js \
  test-wp-canonical.js \
  test-wp-single.js \
  test-ie-pause.js \
  test-batch-cancel.js \
  test-ie-video.js \
  test-ie-topics.js \
  test-signup-result.js \
  test-email-health.js \
  test-hours.js \
  test-pages-to-build.js \
  test-local-options.js \
  test-local-options-shape.js \
  test-local-options-chrome.js \
  test-local-options-render.js \
  test-local-options-heroes.js \
  test-local-options-generate.js \
  test-local-options-wiring.js \
  test-github-app.js \
  test-trust-points.js \
  test-meta-save-parity.js \
  test-hero-layouts.js \
  test-nav-dropdown.js \
  test-nap-bar.js \
  test-placeholder-guard.js \
  test-lead-scout.js \
  test-lead-scout-route.js \
  test-lead-scout-logo.js \
  test-lead-demo-rows.js \
  test-lead-demo-logo.js \
  test-city-name.js \
  test-lead-scout-job.js \
  test-page-href.js \
  test-logo-survives-edit.js \
  test-job-uploads.js \
  test-ping-detail.js \
  test-job-requeue.js \
  test-ping-health.js \
  test-theme-header.js \
  test-theme-tokens.js \
  test-themes.js \
  test-brand-name.js \
  test-dashboard-card.js \
  test-build-progress.js \
  test-blog-retention.js \
  test-probe-log.js \
  test-build-cleanup.js \
  test-job-payloads.js \
  test-blog-json.js \
  test-static-site.js \
  test-plan-contract.js \
  test-static-blogs.js \
  test-write-contract.js \
  test-scheduler-target.js \
  test-suggest-contract.js \
  test-blog-render.js \
  test-mark-published.js \
  test-publish-due.js \
  test-cloudflare-deploy.js \
  test-redirects.js \
  test-restore-blog.js \
  test-blog-scheduler.js \
  test-csv-topics.js \
  test-inline-handlers.js \
  test-theme-activation.js \
  test-blog-api.js \
  test-blog-pages.js \
  test-service-names.js \
  test-plugin-download.js \
  test-verification-tags.js \
  test-secret-box.js \
  test-cloudflare-accounts.js \
  test-google-business.js \
  test-google-reviews.js \
  test-review-replies.js \
  test-legal-pages.js \
  test-review-watch.js \
  test-blog-domains.js \
  test-cloudflare-sites.js \
  test-replace-logo.js \
  test-replace-hero.js \
  test-template-placeholders.js \
  test-reuse-model.js \
  test-reuse-generation.js \
  test-site-store.js \
  test-safe-paragraph.js \
  test-editable-text.js \
  test-local-options-text.js \
  test-current-site.js \
  test-csv-batch.js \
  test-csv-batch-route.js \
  test-released-hostname.js \
  test-edit-site.js \
  test-github-commit.js \
  test-github-publish.js \
  test-github-setup.js \
  test-github-adopt.js \
  test-my-sites.js \
  test-local-options-beacon.js \
  test-local-options-anvil.js \
  test-local-options-quarry.js \
  test-local-options-harbor.js \
  test-local-options-atlas.js \
  test-local-options-orchard.js \
  test-local-options-forge.js \
  test-local-options-lantern.js \
  test-local-options-meridian.js \
  test-local-options-kiln.js \
  test-local-options-pennant.js \
  test-local-options-cascade.js \
  test-local-options-compass.js \
  test-local-options-lattice.js \
  test-local-options-tideline.js \
  test-local-options-openings.js \
  test-local-options-granary.js \
  test-local-options-ember.js \
  test-local-options-thicket.js \
  test-local-options-spindle.js \
  test-trade-images.js \
  test-local-options-services.js \
  test-site-batch.js \
  test-local-automation.js \
  test-local-options-industry.js \
  test-rich-text.js \
  test-wordmark-logo.js \
)

# THE SUITES THAT RUN SOMEWHERE OTHER THAN THE LOOP ABOVE.
#
# Named here, beside the list, because the drift check below has to know the
# difference between a suite that is covered elsewhere and one that is
# covered nowhere. The block that actually runs these is much further down —
# it needs a database, and it starts one.
DB_SUITES=(test-blog-batch.js test-blog-routes.js)

# ---------------------------------------------------------------------------
# A SUITE THAT IS NOT IN THE LIST IS A SUITE THAT DOES NOT RUN.
# ---------------------------------------------------------------------------
#
# On 1 November seven suites were outside the list: every GitHub test and
# every Local Website Options test written in the preceding fortnight. They
# all passed — they were run by hand after each change — but nothing made
# that happen, and the deploy was green either way.
#
# That is the same failure this file already records twice, in its own words:
# test-deleted-posts.php "ran on the days somebody remembered to run it", and
# test-blog-batch.js rotted for seven weeks because "nothing ran them, so
# nothing complained".
#
#     A TEST NOBODY RUNS IS A TEST THAT ROTS, AND IT ROTS SILENTLY.
#     WRITING THE LIST BY HAND IS WHAT LETS A SUITE FALL OUT OF IT.
#
# SO IT REFUSES RATHER THAN WARNS. A warning here would print once among
# ninety lines of test output and be gone — which is precisely how the last
# three of these went unnoticed. Refusing costs one line of editing at the
# exact moment somebody adds a suite, and it is the only moment at which that
# edit is obvious.
#
# IT RUNS BEFORE THE TESTS, not after, so the answer comes in a second rather
# than after three minutes of suites that were going to pass anyway.
#
# SKIP_SUITE_DRIFT=1 is the way out, and it is deliberately ugly to type.
# Skipping should be a decision, not a habit.
if [[ -z "${SKIP_SUITE_DRIFT:-}" ]]; then
  DRIFTED=""

  for found in test-*.js; do
    [[ -e "$found" ]] || continue

    case " ${NODE_SUITES[*]} ${DB_SUITES[*]} " in
      *" ${found} "*) ;;
      *) DRIFTED="${DRIFTED}  ${found}"$'\n' ;;
    esac
  done

  if [[ -n "$DRIFTED" ]]; then
    echo
    echo "These test files are on disk but in no list in this script, so"
    echo "nothing runs them:"
    echo
    printf '%s' "$DRIFTED"
    echo
    echo "Add each to NODE_SUITES above, or to DB_SUITES if it needs a"
    echo "database. Nothing was deployed."
    echo
    echo "If you really mean to leave one out:  SKIP_SUITE_DRIFT=1 ./deploy.sh"
    echo
    exit 1
  fi
fi

for suite in "${NODE_SUITES[@]}"
do
  # The wp-* suites skip cleanly when php is not installed; see the top of
  # each file.
  if ! node "$suite" > /dev/null; then
    echo
    echo "FAILED: ${suite}"
    echo "Nothing was deployed. The server is still running the previous build."
    exit 1
  fi
done

# The PHP suites, which this loop cannot reach.
#
# test-deleted-posts.php sat outside the list for its whole life, because the
# loop above runs `node "$suite"` and it is a PHP file. So it ran on the days
# somebody remembered to run it. test-admin-tabs.php shows where that ends: it
# has been failing 23 of its 29 assertions since a stub fell behind the code,
# and nothing said so, because nothing ran it.
#
# A missing `php` is NOT a failure — plenty of machines that deploy this app do
# not have it — but it is said out loud, so a check that did not happen is
# never mistaken for one that passed.
if command -v php > /dev/null 2>&1; then
  for suite in \
    wp-plugin/test-deleted-posts.php \
    wp-plugin/test-topic-merge.php \
    wp-plugin/test-admin-tabs.php \
    wp-plugin/test-orphan-links.php \
    wp-plugin/test-pillar-plugin.php \
    wp-plugin/test-server-url.php \
    wp-plugin/test-business-keys.php \
    wp-plugin/test-api-body.php \
    wp-plugin/test-writing-progress.php \
    wp-plugin/test-host-blocked.php \
    wp-plugin/test-blog-image.php \
    wp-plugin/test-business-source.php \
    wp-plugin/test-blog-style.php
  do
    if ! php "$suite" > /dev/null; then
      echo
      echo "FAILED: ${suite}"
      echo "Nothing was deployed. The server is still running the previous build."
      echo "Run it directly to see which assertion failed:"
      echo
      echo "  php ${suite}"
      echo
      exit 1
    fi
  done
else
  echo "php is not installed here — the plugin's PHP suites were SKIPPED, not passed."
fi

# THE TWO SUITES THAT NEED A DATABASE, AND WHY THEY REFUSE RATHER THAN SKIP.
#
# test-blog-batch.js and test-blog-routes.js were written on 3 September 2026
# and first run on 25 October. Seven weeks. In that time:
#
#   - models/User.js renamed `password` to `passwordHash` on 5 September, two
#     days after the fixtures were written, and every test in both files died
#     in its own setup from then on
#   - the quality gate learned to ask for a rewrite, which doubled the model
#     calls the fixtures were counting
#   - crossCheck started keying an opening on its first six words
#
# None of that was anybody's carelessness. They were not in the loop above, so
# nothing ran them, so nothing complained. A test nobody runs is a test that
# rots, and it rots silently.
#
# THEY ARE NOT IN THE LOOP ABOVE because both begin:
#
#     if (!process.env.MONGO_URI) { console.log('…set MONGO_URI…'); exit(0) }
#
# Dropped into that loop they would exit 0 having run nothing, and the deploy
# would go green on 36 tests that never executed. That is worse than today,
# because it LOOKS like coverage.
#
# SO THIS BLOCK STARTS THE DATABASE ITSELF, and if it cannot, it REFUSES the
# deploy. These 36 tests are the only thing covering charging a customer per
# post — charged once, never twice, not charged for a post that failed. A
# warning you see fifty times is not a warning.
#
# SKIP_DB_TESTS=1 is the deliberate way out, and it is deliberately ugly to
# type. Skipping should be a decision, not a habit.
#
# A SCRATCH DATABASE, ALWAYS. The suites create a user, a site and campaigns
# and delete them at the end, but a crash mid-run leaves rows behind. The name
# below exists for this script and nothing else, and it is never the database
# in .env.
# DB_SUITES is set beside NODE_SUITES, up with the rest of the test lists, so
# the drift check can see both. It is not set again here.
SCRATCH_URI="mongodb://127.0.0.1:27017/tc-deploy-scratch"
SCRATCH_DBPATH="${HOME}/mongo-scratch"

# A TCP CONNECT, NOT `mongosh`. mongosh is a separate Homebrew formula from
# the server and may not be installed; something listening on the port is
# enough to try, and if it is not actually MongoDB the suites say so loudly.
db_up() {
  node -e '
    const net = require("net");
    const s = net.connect(27017, "127.0.0.1");
    s.setTimeout(1500);
    s.on("connect", () => { s.end(); process.exit(0); });
    s.on("error",   () => process.exit(1));
    s.on("timeout", () => { s.destroy(); process.exit(1); });
  ' > /dev/null 2>&1
}

if [[ -n "${SKIP_DB_TESTS:-}" ]]; then
  echo "SKIP_DB_TESTS is set — the two database suites were SKIPPED, not passed."
else
  if ! db_up && command -v mongod > /dev/null 2>&1; then
    echo "Starting MongoDB for the database suites..."
    mkdir -p "$SCRATCH_DBPATH"
    mongod --dbpath "$SCRATCH_DBPATH" --port 27017 --fork \
           --logpath "${SCRATCH_DBPATH}/mongod.log" > /dev/null 2>&1 || true
    sleep 2
  fi

  if ! db_up; then
    echo
    echo "MongoDB is not answering on 127.0.0.1:27017, so these cannot run:"
    echo
    for suite in "${DB_SUITES[@]}"; do echo "  ${suite}"; done
    echo
    echo "They are the only tests covering charging a customer per post."
    echo
    echo "Start it by hand:"
    echo
    echo "  mkdir -p ~/mongo-scratch"
    echo "  mongod --dbpath ~/mongo-scratch --port 27017 --fork --logpath ~/mongo-scratch/mongod.log"
    echo
    echo "Or deploy without them, on purpose:"
    echo
    echo "  SKIP_DB_TESTS=1 ./deploy.sh"
    echo
    echo "Nothing was deployed. The server is still running the previous build."
    exit 1
  fi

  echo "Running the database suites..."
  for suite in "${DB_SUITES[@]}"; do
    if ! MONGO_URI="$SCRATCH_URI" node "$suite" > /dev/null; then
      echo
      echo "FAILED: ${suite}"
      echo "Run it directly to see which assertion failed:"
      echo
      echo "  MONGO_URI=\"${SCRATCH_URI}\" node ${suite}"
      echo
      echo "Nothing was deployed. The server is still running the previous build."
      exit 1
    fi
  done
fi

echo "Tests passed."
echo

# CAN THE APP ACTUALLY BE LOADED?
#
# Every suite above passed on 30 September and the deploy shipped a build that
# could not start: a top-level `await` in utils/generateSampleReviews.js made
# Node treat it as an ES module, so `require()` of it threw, and the server
# died before it finished loading. pm2 restarted it 122 times and nginx
# answered 502 to everything.
#
# NO TEST IN THE LIST ABOVE COULD HAVE SEEN IT. Each suite loads the two or
# three files it is about; not one of them loads the app. They check the
# parts. This checks the engine turns over — and when it was first run against
# that build it named nine files, the whole chain hanging off the broken one.
#
# AFTER the suites, so a real test failure is still the first thing reported.
# BEFORE the rsync, so a build that cannot load never reaches the server.
echo "Checking the app loads..."
if ! node check-boot.js; then
  echo
  echo "Nothing was deployed. The server is still running the previous build."
  exit 1
fi
echo

echo "Syncing to ${REMOTE_HOST}:${REMOTE_PATH}"
rsync -avz --delete $DRY \
  --exclude-from="${HERE}/.rsync-exclude" \
  ./ "${REMOTE_USER}@${REMOTE_HOST}:${REMOTE_PATH}/"

if [[ -n "$DRY" ]]; then
  echo
  echo "Dry run finished. Re-run without --dry-run to apply."
  exit 0
fi

echo
echo "Installing dependencies and restarting..."

# NOT --omit=dev. That looks obviously right for a production server and is
# wrong for this one.
#
# utils/runProductionBuild.js runs WEBPACK at request time to build each
# customer's site — so webpack, webpack-cli, babel-loader, css-loader,
# postcss, purgecss and the rest are runtime dependencies here despite living
# in devDependencies. Pruning them put the app into a restart loop.
#
# They are misfiled rather than misused: the honest fix is to move the ones
# runProductionBuild needs into "dependencies". Until that is done, install
# everything.
# ⚠ `npx playwright install chromium` IS NOT OPTIONAL, AND IT IS HERE
# BECAUSE OF WHAT HAPPENED ON 6 DECEMBER.
#
# Lead Scout judges how dated a site looks from a SCREENSHOT. No browser
# means no screenshot, which means no grade, which means the `--look` floor
# drops nothing — and a run of 60 Dallas law firms came back with all 19
# that had an email, reported as leads, with "0 looked current" in a
# summary line nobody reads twice.
#
#     THE BROWSER IS A DEPENDENCY THAT npm DOES NOT INSTALL.
#
# `npm install` above had bumped the Playwright LIBRARY, and the library's
# browser is a separate download keyed to a build number. The new library
# wanted chromium_headless_shell-1255; the server had whatever was fetched
# by hand weeks earlier. npm updated the thing that asks and not the thing
# it asks for.
#
# So every deploy could silently orphan it again, and the symptom was never
# an error — it was a lead list that quietly stopped filtering. This line
# makes the browser follow the library. It is a no-op in seconds when the
# build is already there.
ssh "${REMOTE_USER}@${REMOTE_HOST}" \
  "cd ${REMOTE_PATH} && npm install --legacy-peer-deps && npx playwright install chromium && pm2 restart ${PM2_APP} && pm2 save"

# AND THEN PROVE IT, ON THE MACHINE THAT HAS TO DO IT.
#
# The boot check above runs on this laptop, which says nothing about the
# server: the Mac drives an installed Chrome and the VPS has none. A check
# that passes here and fails there is worse than no check, because it is
# believed.
#
# Non-fatal on purpose. The app is already restarted and serving by this
# point, and every other feature works without a browser — failing the
# deploy now would be reporting a healthy site as broken. It is LOUD
# instead, which is the thing that was missing.
echo
echo "Checking the server can start a browser..."
if ! ssh "${REMOTE_USER}@${REMOTE_HOST}" "cd ${REMOTE_PATH} && node check-boot.js --browser"; then
  echo
  echo "  ⚠ DEPLOYED, BUT LEAD SCOUT CANNOT GRADE ANYTHING."
  echo "    Every site it scans will be reported as a lead, because the"
  echo "    ugliness floor can only drop a site it has a screenshot of."
  echo
fi

echo
echo "Deployed. Check the log with:"
echo "  ssh ${REMOTE_USER}@${REMOTE_HOST} 'pm2 logs --lines 40'"
