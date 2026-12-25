// test-review-watch.js
//
// The cron wrapper that answers new reviews on a schedule.
//
//   node test-review-watch.js
//
//
// WHY A SHELL SCRIPT GETS ITS OWN SUITE
//
// This is the only part of the system that runs with nobody watching, and it
// posts publicly to clients' Google profiles. The failures that matter are
// not subtle logic bugs — they are the boring ones that make a cron job look
// healthy while doing nothing, or doing too much:
//
//   - node not on cron's PATH, so it dies in one line every four hours
//   - output going nowhere, so there is no record it ran
//   - two runs overlapping and both answering the same review
//   - someone "simplifying" --min-stars out and letting it post to 1★ reviews
//
// So the script is run for real here, against a stub `node` on the PATH, and
// what it actually did is inspected.

'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawn } = require('child_process');

const SCRIPT = path.join(__dirname, 'review-watch.sh');

let passed = 0, failed = 0;
const queue = [];

function test(name, fn) { queue.push({ name, fn }); }
function section(name) { queue.push({ section: name }); }

/**
 * A throwaway app directory with the script and a fake `node`.
 *
 * The fake records its arguments and the environment it was given, so the
 * test can assert what the real node WOULD have been asked to do without
 * answering a single review.
 */
function sandbox({ nodeBody = null } = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reviewwatch-'));
  const bin = path.join(dir, 'bin');

  fs.mkdirSync(bin);
  fs.copyFileSync(SCRIPT, path.join(dir, 'review-watch.sh'));

  /* Not a template literal: the shell's ${NODE_ENV:-unset} would be read as
   * a JavaScript interpolation and fail to parse. */
  const body = nodeBody || [
    '#!/bin/bash',
    'echo "ARGS: $@"',
    'echo "NODE_ENV=${NODE_ENV:-unset}"',
    'exit 0',
    '',
  ].join('\n');

  fs.writeFileSync(path.join(bin, 'node'), body, { mode: 0o755 });

  return { dir, bin };
}

function run({ dir, bin }, { env = {}, pathValue = null } = {}) {
  const result = require('child_process').spawnSync('/bin/bash', [path.join(dir, 'review-watch.sh')], {
    env: {
      HOME: dir,
      PATH: null === pathValue ? `${bin}:/usr/bin:/bin` : pathValue,
      ...env,
    },
    encoding: 'utf8',
  });

  const logPath = path.join(dir, 'logs', 'review-replies.log');
  const log = fs.existsSync(logPath) ? fs.readFileSync(logPath, 'utf8') : '';

  return { ...result, log, logPath };
}

function cleanup(box) {
  try { fs.rmSync(box.dir, { recursive: true, force: true }); } catch (err) { /* best effort */ }
}

/* ===================================================================== */
section('WHAT IT ASKS NODE TO DO');

test('it runs answer-reviews.js with --post', () => {
  const box = sandbox();

  try {
    const { log } = run(box);

    assert.match(log, /answer-reviews\.js/);
    assert.match(log, /--post/, 'the scheduled run does not actually post');
  } finally { cleanup(box); }
});

test('it passes a limit, so one run is bounded', () => {
  const box = sandbox();

  try {
    assert.match(run(box).log, /--limit 40/);
  } finally { cleanup(box); }
});

test('the limit can be overridden without editing the script', () => {
  const box = sandbox();

  try {
    assert.match(run(box, { env: { REVIEW_LIMIT: '7' } }).log, /--limit 7/);
  } finally { cleanup(box); }
});

test('it does NOT pass --min-stars, so low ratings stay held', () => {
  /* ⚠ The default is 4. Passing --min-stars here at all would be a way to
   * quietly lower it, and an unattended job answering 1★ reviews is the
   * worst thing this system could do. */
  const box = sandbox();

  try {
    assert.ok(!run(box).log.includes('--min-stars'),
      'the scheduled run overrides the star floor');
  } finally { cleanup(box); }
});

test('it does NOT pass --max-age-days, so the 30-day guard holds', () => {
  /* ⚠ Same reasoning as --min-stars. The scheduled job must not be able to
   * widen its own remit. Passing --max-age-days 0 here would mean that
   * adding a client sends their entire back catalogue of reviews a reply,
   * unattended, emailing customers from years ago. */
  const box = sandbox();

  try {
    assert.ok(!run(box).log.includes('--max-age-days'),
      'the scheduled run overrides the age limit');
  } finally { cleanup(box); }
});

test('it does NOT pass --draft-low, so the cron drafts nothing it cannot post', () => {
  const box = sandbox();

  try {
    assert.ok(!run(box).log.includes('--draft-low'),
      'the scheduled run pays for drafts of reviews it will never post');
  } finally { cleanup(box); }
});

test('it runs with NODE_ENV=production', () => {
  const box = sandbox();

  try {
    assert.match(run(box).log, /NODE_ENV=production/);
  } finally { cleanup(box); }
});

/* ===================================================================== */
section('THE LOG');

test('every run is timestamped in the log', () => {
  const box = sandbox();

  try {
    const { log } = run(box);
    assert.match(log, /=== \d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} UTC ===/);
  } finally { cleanup(box); }
});

test('the log directory is created if it is missing', () => {
  const box = sandbox();

  try {
    const { logPath } = run(box);
    assert.ok(fs.existsSync(logPath), 'nothing was written');
  } finally { cleanup(box); }
});

test('a failing run records its exit status', () => {
  const box = sandbox({ nodeBody: '#!/bin/bash\necho "boom"\nexit 3\n' });

  try {
    const { status, log } = run(box);

    assert.strictEqual(status, 3, 'the script hid a failure from cron');
    assert.match(log, /exited with status 3/);
  } finally { cleanup(box); }
});

test('node output goes to the log, not to cron mail', () => {
  const box = sandbox({ nodeBody: '#!/bin/bash\necho "posted a reply"\nexit 0\n' });

  try {
    const { stdout, log } = run(box);

    assert.match(log, /posted a reply/);
    assert.ok(!stdout.includes('posted a reply'),
      'output escaped to stdout, where cron emails it to a mailbox nobody reads');
  } finally { cleanup(box); }
});

/* ===================================================================== */
section('CRON HAS NO PATH');

test('a missing node is reported loudly, not silently', () => {
  /* ⚠ THE CLASSIC WAY THESE JOBS DIE.
   *
   * nvm puts node on the PATH from ~/.bashrc, which cron never reads. The
   * job then fails in one line every four hours and looks fine from outside. */
  const box = sandbox();

  try {
    /* ⚠ THE PATH STILL NEEDS /usr/bin:/bin.
     *
     * The first attempt pointed PATH at an empty directory to hide node, and
     * hid `date`, `mkdir` and `flock` along with it — the script could not
     * even write its own error, so the log came back empty and the test
     * failed for a reason that had nothing to do with node.
     *
     * NODE_FALLBACKS is what hides node: emptied, the search has nowhere
     * left to look. Without it the machine's own node is found and this
     * test asserts nothing. */
    const { status, log } = run(box, {
      pathValue: '/usr/bin:/bin',
      env: { NODE_FALLBACKS: '' },
    });

    assert.strictEqual(status, 1);
    assert.match(log, /no node binary found/);
    assert.match(log, /which node/, 'the message does not say how to fix it');
  } finally { cleanup(box); }
});

test('node is found under nvm even when the PATH lacks it', () => {
  const box = sandbox();

  try {
    const nvmBin = path.join(box.dir, '.nvm', 'versions', 'node', 'v22.13.1', 'bin');

    fs.mkdirSync(nvmBin, { recursive: true });
    fs.writeFileSync(path.join(nvmBin, 'node'),
      '#!/bin/bash\necho "ARGS: $@"\necho "found-under-nvm"\nexit 0\n', { mode: 0o755 });

    const { log } = run(box, {
      pathValue: '/usr/bin:/bin',
      env: { NODE_FALLBACKS: '' },
    });

    assert.match(log, /found-under-nvm/, 'the nvm fallback did not fire');
    assert.ok(!log.includes('no node binary found'));
  } finally { cleanup(box); }
});

test('NODE_BIN overrides the search entirely', () => {
  /* The escape hatch for a machine where the search picks the wrong node —
   * and the thing the failure message tells you to set. */
  const box = sandbox();

  try {
    const chosen = path.join(box.dir, 'chosen-node');

    fs.writeFileSync(chosen, '#!/bin/bash\necho "ARGS: $@"\necho "the-chosen-one"\nexit 0\n', { mode: 0o755 });

    const { log } = run(box, { env: { NODE_BIN: chosen } });

    assert.match(log, /the-chosen-one/, 'NODE_BIN was ignored');
  } finally { cleanup(box); }
});

/* ===================================================================== */
section('ONE RUN AT A TIME');

test('a second run skips while the first is still going', async () => {
  /* ⚠ Overlapping runs would both see the same review as unanswered and
   * both post to it — the second reply replacing the first, two OpenAI calls
   * paid for, and two emails to the same customer. */
  const box = sandbox({ nodeBody: '#!/bin/bash\nsleep 2\necho "slow run finished"\nexit 0\n' });

  try {
    const first = spawn('/bin/bash', [path.join(box.dir, 'review-watch.sh')], {
      env: { HOME: box.dir, PATH: `${box.bin}:/usr/bin:/bin` },
    });

    await new Promise(r => setTimeout(r, 600));

    const second = run(box);

    assert.strictEqual(second.status, 0, 'the skipped run reported a failure');
    assert.match(second.log, /skipped: a previous run is still going/);

    await new Promise(resolve => first.on('exit', resolve));

    const log = fs.readFileSync(second.logPath, 'utf8');
    assert.match(log, /slow run finished/, 'the first run was disturbed');
  } finally { cleanup(box); }
});

/* ===================================================================== */
section('THE SOURCE');

test('the script needs no executable bit', () => {
  /* It is invoked as `/bin/bash review-watch.sh` from cron precisely so that
   * a lost +x — which happens every time this repo is committed from a
   * session — cannot stop the job. The crontab line in the header must
   * therefore keep its explicit interpreter. */
  const src = fs.readFileSync(SCRIPT, 'utf8');

  assert.match(src, /\/bin\/bash \/home\/ubuntu\/app\/review-watch\.sh/,
    'the documented crontab line no longer calls bash explicitly');
});

test('the documented schedule is every four hours', () => {
  const src = fs.readFileSync(SCRIPT, 'utf8');
  assert.match(src, /0 \*\/4 \* \* \*/);
});

/* ===================================================================== */

(async () => {
  for (const item of queue) {
    if (item.section) { console.log(`\n${item.section}\n`); continue; }

    try {
      await item.fn();
      console.log(`  ok    ${item.name}`);
      passed++;
    } catch (err) {
      console.log(`  FAIL  ${item.name}\n        ${err.message}`);
      failed++;
    }
  }

  console.log(`\n${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
})();
