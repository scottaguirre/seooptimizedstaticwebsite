// test-trade-images.js
//
// tools/trade-images.js, driven end to end with no key and no network.
//
// WHAT THIS SUITE IS FOR. The tool spends real money on a live account —
// eighty image calls for one trade. The failure it exists to prevent is not
// a crash: it is a run that finishes, reports success, bills for eighty
// pictures, and leaves them somewhere the application does not look.
//
//     THE EXPENSIVE HALF AND THE USEFUL HALF ARE DIFFERENT HALVES.
//
// ⚠ SO THE MODEL IS A FAKE AND THE IMAGES ARE REAL. Every call goes through
// one adapter object, which this file replaces with a stub that returns
// bytes sharp can actually decode. Everything downstream — the crop, the
// manifest, the folder, the verification, the contact sheet — runs for
// real, against the real heroes.js, in a temporary tree.
//
// A suite that stubbed sharp as well would assert that the code calls the
// functions it calls.
//
//   node test-trade-images.js

'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const sharp = require('sharp');

const tool = require('./tools/trade-images');
const { slugify } = require('./utils/slugify');
const { completeSets, heroSet } = require('./utils/localOptions/render/heroes');
const { HERO_COUNT } = require('./utils/localOptions/render/shape');

let passed = 0, failed = 0;
const pending = [];

function test(name, fn) { pending.push([name, fn]); }
function section(n) { pending.push([n, null]); }

async function runAll() {
  for (const [name, fn] of pending) {
    if (!fn) { console.log(`\n${name}\n`); continue; }

    try { await fn(); console.log(`  ok    ${name}`); passed += 1; }
    catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed += 1; }
  }
}

/* ---------------------------------------------------------------------- *
 * A temporary images tree, thrown away at the end.
 * ---------------------------------------------------------------------- */

const FULL_ALT = { cover: 2, 1: 'a', 2: 'b', 3: 'c', 4: 'd' };
const REAL_TRADES = Object.keys(require('./utils/localOptions/tradeMarks').FOR_TRADE).sort();

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'trade-images-'));
const ROOT = path.join(TMP, 'images');
const WORK = path.join(TMP, 'work');

fs.mkdirSync(ROOT, { recursive: true });

/** A real 1536x1024 photograph-shaped thing, so sharp has bytes to chew. */
async function fakePhoto(seed = 0) {
  return sharp({
    create: {
      width: 1536,
      height: 1024,
      channels: 3,
      background: { r: (seed * 37) % 255, g: (seed * 71) % 255, b: (seed * 13) % 255 },
    },
  }).png().toBuffer();
}

/** An existing trade with real-looking alt text, for styleExamples(). */
function seedExistingTrade() {
  const dir = path.join(ROOT, 'plumbing', 'set-1');

  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'alt.json'), JSON.stringify({
    cover: 4,
    1: 'A plumber tightening a fitting beneath a bathroom basin with an adjustable wrench',
    2: 'A plumber crouched under a kitchen sink',
    3: 'A plumber using a red-handled wrench on the pipework under a wooden vanity',
    4: 'A plumber standing beside an open service van outside a house',
  }, null, 2));
}

/** A plan with `sets` sets of four genuinely different scenarios. */
function goodPlan(sets = 2) {
  return {
    sets: Array.from({ length: sets }, (_, s) => ({
      set: s + 1,
      scenes: Array.from({ length: HERO_COUNT }, (_, n) => ({
        place: `place-${s}-${n}`,
        task: `task-${s}-${n}`,
        subject: 0 === n ? 'no person, a detail' : `subject-${s}-${n}`,
        light: `light-${s}-${n}`,
        prompt: `a photograph of place-${s}-${n}`,
      })),
    })),
  };
}

/** The stub. Counts what it was asked for so the tests can assert on it. */
function fakeAdapter({ plan = goodPlan(), rejectFirst = 0 } = {}) {
  const calls = { plan: 0, replan: 0, redo: 0, extend: 0, image: 0, look: 0,
    prompts: [], lookPrompts: [], replanPrompts: [], redoPrompts: [], extendPrompts: [] };
  let rejections = rejectFirst;

  return {
    calls,
    async plan({ prompt } = {}) {
      calls.plan += 1;

      /* A REWRITE IS A DIFFERENT CALL FROM A PLAN, and the stub has to
       * tell them apart or the retry path gets a whole plan where one
       * scenario belongs. */
      if (prompt && /more photographs of work in the/.test(prompt)) {
        calls.extend += 1;
        calls.extendPrompts.push(prompt);

        const howMany = Number((prompt.match(/as (\d+) sets of four/) || [])[1]) || 1;

        return {
          text: JSON.stringify({
            sets: Array.from({ length: howMany }, (_, i) => ({
              scenes: Array.from({ length: 4 }, (_, h) => ({
                place: `added place ${i}${h}`, task: `added task ${i}${h}`,
                subject: `added subject ${i}${h}`, light: `added light ${i}${h}`,
                prompt: `an added photograph ${i}-${h}`,
              })),
            })),
          }),
          usage: { input_tokens: 30, output_tokens: 90 },
        };
      }

      if (prompt && /has to be planned again from scratch/.test(prompt)) {
        calls.redo += 1;
        calls.redoPrompts.push(prompt);

        return {
          text: JSON.stringify({
            set: 5,
            scenes: Array.from({ length: 4 }, (_, i) => ({
              place: `fresh place ${i}`, task: `fresh task ${i}`,
              subject: `fresh subject ${i}`, light: `fresh light ${i}`,
              prompt: `a completely new photograph ${i}`,
            })),
          }),
          usage: { input_tokens: 80, output_tokens: 200 },
        };
      }

      if (prompt && /could not be generated/.test(prompt)) {
        calls.replan += 1;
        calls.replanPrompts.push(prompt);

        return {
          text: JSON.stringify({
            place: 'rewritten place', task: 'rewritten task',
            subject: 'rewritten subject', light: 'rewritten light',
            prompt: 'a different photograph entirely',
          }),
          usage: { input_tokens: 40, output_tokens: 60 },
        };
      }

      return { text: JSON.stringify(plan), usage: { input_tokens: 10, output_tokens: 20 } };
    },
    async image({ prompt }) {
      calls.image += 1;
      calls.prompts.push(prompt);

      return {
        buffer: await fakePhoto(calls.image),
        usage: { input_tokens: 5, output_tokens: 1000 },
      };
    },
    async look({ prompt }) {
      calls.look += 1;
      calls.lookPrompts.push(prompt);

      if (/Answer JSON only: \{"ok"/.test(prompt)) {
        if (rejections > 0) {
          rejections -= 1;

          return {
            text: '{"ok":false,"why":"there is lettering on the van"}',
            usage: { input_tokens: 500, output_tokens: 10 },
          };
        }

        return { text: '{"ok":true,"why":"fine"}', usage: { input_tokens: 500, output_tokens: 10 } };
      }

      return {
        text: '```json\n{"alt":"A roofer kneeling on a pitched roof beside a stack of tiles"}\n```',
        usage: { input_tokens: 500, output_tokens: 30 },
      };
    },
  };
}

/* ====================================================================== */

section('THE PLAN IS CHECKED BEFORE ANY MONEY IS SPENT');

test('⚠ WITHOUT --go IT GENERATES NOTHING AT ALL', async () => {
  /* THE PROPERTY THIS TOOL MOST NEEDS. Somebody runs an unfamiliar script
   * once to see what it does, and this one can bill for eighty images. */
  const adapter = fakeAdapter();

  const out = await tool.run({
    trade: 'Roofing', adapter, root: ROOT, work: WORK, log: () => {},
  });

  assert.strictEqual(adapter.calls.image, 0, 'it generated an image without --go');
  assert.strictEqual(adapter.calls.look, 0, 'it called the vision model without --go');
  assert.strictEqual(out.generated, 0);
  assert.ok(fs.existsSync(out.planFile), 'the plan was not written');
});

test('AND THE PLAN IS REUSED RATHER THAN BOUGHT TWICE', async () => {
  const adapter = fakeAdapter();

  await tool.run({ trade: 'Roofing', adapter, root: ROOT, work: WORK, log: () => {} });

  assert.strictEqual(adapter.calls.plan, 0,
    'it asked for a new plan when one was already on disk');
});

test('⚠ TWO IDENTICAL SCENARIOS ARE REPORTED AS A PAIR, NOT A COUNT', () => {
  const a = { place: 'roof', task: 'nailing', subject: 'man', light: 'noon' };
  const clashes = tool.collisionsIn([a, { ...a }, { ...a, light: 'dusk' }]);

  assert.strictEqual(clashes.length, 1);
  assert.deepStrictEqual(clashes[0].slice(0, 2), [0, 1],
    'the pair is not identified, so nobody can act on it');
});

test('⚠ AND TWO SETS THAT OVERLAP ARE CAUGHT EVEN WHEN NO SCENE COLLIDES', () => {
  /* THE FAILURE A PER-SCENARIO CHECK CANNOT SEE, and the same shape as the
   * one that let five layouts converge on one opening: every row passes
   * and the SET is still wrong. Two sets sharing three of four places are
   * two websites a visitor calls the same. */
  const one = [
    { place: 'roof', task: 'a', subject: 'x', light: 'noon' },
    { place: 'loft', task: 'b', subject: 'y', light: 'dusk' },
  ];
  const two = [
    { place: 'roof', task: 'c', subject: 'x', light: 'noon' },
    { place: 'loft', task: 'd', subject: 'y', light: 'dusk' },
  ];

  assert.ok(tool.collisionsIn([...one, ...two]).length === 0,
    'the scenarios collide, so this is not testing what it says');
  assert.ok(tool.setOverlap(one, two) >= 0.5,
    `the sets overlap by ${(tool.setOverlap(one, two) * 100).toFixed(0)}% and were not flagged`);
});

test('AND A SET SHARES NOTHING WITH A GENUINELY DIFFERENT ONE', () => {
  const plan = goodPlan(2);

  assert.ok(tool.setOverlap(plan.sets[0].scenes, plan.sets[1].scenes) < 0.5);
});

/* ====================================================================== */

section('THE PICTURES, AND WHAT THEY TURN INTO');

test('⚠ EVERY FILE COMES OUT 1400x700 WEBP, WHICH IS WHAT THE TREE HOLDS', async () => {
  const adapter = fakeAdapter({ plan: goodPlan(2) });

  seedExistingTrade();

  await tool.run({
    trade: 'Roofing', sets: '1,2', adapter, root: ROOT, work: WORK, go: true, log: () => {},
  });

  const slug = slugify('Roofing');

  for (const set of ['set-1', 'set-2']) {
    for (let n = 1; n <= HERO_COUNT; n += 1) {
      const file = path.join(ROOT, slug, set, `hero-${n}.webp`);

      assert.ok(fs.existsSync(file), `${set}/hero-${n}.webp was not written`);

      const meta = await sharp(file).metadata();

      assert.strictEqual(meta.width, tool.WIDTH, `${set}/hero-${n} is ${meta.width} wide`);
      assert.strictEqual(meta.height, tool.HEIGHT, `${set}/hero-${n} is ${meta.height} tall`);
      assert.strictEqual(meta.format, 'webp', `${set}/hero-${n} is ${meta.format}`);
    }
  }
});

test('AND THE MANIFEST IS THE SHAPE heroes.js READS', () => {
  const file = path.join(ROOT, 'roofing', 'set-1', 'alt.json');
  const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));

  assert.strictEqual(typeof manifest.cover, 'number');
  assert.ok(manifest.cover >= 1 && manifest.cover <= HERO_COUNT);

  for (let n = 1; n <= HERO_COUNT; n += 1) {
    assert.strictEqual(typeof manifest[String(n)], 'string',
      `alt text ${n} is missing or not a string`);
    assert.ok(manifest[String(n)].length > 10, `alt text ${n} is too short to be a description`);
  }
});

test('⚠ AND THE ALT TEXT WAS WRITTEN FROM THE FILE, NOT FROM THE PROMPT', async () => {
  /* AN IMAGE MODEL DOES NOT ALWAYS DRAW WHAT IT WAS TOLD. Alt text taken
   * from the request describes the request — to exactly the people who
   * cannot check it against the picture. */
  const adapter = fakeAdapter({ plan: goodPlan(1) });
  const root = path.join(TMP, 'alt-source');

  await tool.run({
    trade: 'Glazing', sets: '1', adapter, root, work: WORK, go: true, log: () => {},
  });

  const asked = adapter.calls.lookPrompts.filter(p => /Write the alt text/.test(p));

  assert.strictEqual(asked.length, HERO_COUNT,
    'the alt text was not requested once per finished image');

  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, 'glazing', 'set-1', 'alt.json'), 'utf8'));

  assert.ok(!/place-0-0/.test(manifest['1']),
    'the alt text repeats the scenario, so it came from the plan');
});

test('AND THE STYLE ANCHOR IS READ OFF THE TREE, NOT PASTED IN THE TOOL', () => {
  const examples = tool.styleExamples(ROOT, 3);

  assert.ok(examples.length >= 1, 'no existing alt text was found to match the register');
  assert.ok(examples.some(e => /plumber/.test(e)),
    'the examples did not come from the real tree');
});

test('⚠ A REJECTED IMAGE IS RETRIED ONCE AND THEN LISTED, NOT SHIPPED', async () => {
  /* A LOOP THAT PAYS UNTIL A MODEL AGREES WITH ITSELF HAS NO UPPER BOUND
   * ON THE BILL. */
  const adapter = fakeAdapter({ plan: goodPlan(1), rejectFirst: 1 });
  const root = path.join(TMP, 'retry');

  await tool.run({
    trade: 'Paving', sets: '1', adapter, root, work: WORK, go: true, log: () => {},
  });

  assert.strictEqual(adapter.calls.image, HERO_COUNT + 1,
    'the rejected image was not retried exactly once');
});

test('⚠ THE IMAGES ARE GENERATED SEVERAL AT ONCE, NOT ONE AFTER ANOTHER', async () => {
  /* THE WHOLE POINT OF THE CHANGE, AND NOTHING ASSERTED IT. Setting the
   * pool size to 1 passed every other test in this file — so the fix
   * for "it's taking too long" could be silently undone and the suite
   * would not notice.
   *
   *     EVERY IMAGE IS THREE ROUND TRIPS. THE BOTTLENECK IS LATENCY,
   *     AND LATENCY IS THE ONE THING CONCURRENCY FIXES.
   *
   * Measured by holding each call open until several are in flight: if
   * the work were serial this would deadlock, so the test also has a
   * timeout of its own rather than hanging the suite. */
  let inFlight = 0;
  let peak = 0;

  const slow = {
    ...fakeAdapter({ plan: goodPlan(2) }),
    async plan() {
      return { text: JSON.stringify(goodPlan(2)), usage: null };
    },
    async image() {
      inFlight += 1;
      peak = Math.max(peak, inFlight);
      await new Promise(r => setTimeout(r, 40));
      inFlight -= 1;

      return {
        buffer: await sharp({
          create: { width: 1536, height: 1024, channels: 3, background: '#345' },
        }).png().toBuffer(),
        usage: null,
      };
    },
    async look({ prompt }) {
      if (/Answer JSON only: \{"ok"/.test(prompt)) return { text: '{"ok":true}', usage: null };

      return { text: '{"alt":"a photograph of some work"}', usage: null };
    },
  };

  await tool.run({
    trade: 'Paving', adapter: slow, go: true, jobs: 4,
    root: path.join(TMP, 'parallel'), work: path.join(TMP, 'parallelwork'), log: () => {},
  });

  assert.ok(peak > 1,
    `only ${peak} image call was ever in flight — the work is running one at a time`);
  assert.ok(peak <= 4, `${peak} calls were in flight at once, above the limit of 4`);
});

test('AND --jobs 1 IS STILL HONOURED, FOR A RATE LIMIT', async () => {
  let inFlight = 0;
  let peak = 0;

  const slow = {
    ...fakeAdapter({ plan: goodPlan(1) }),
    async plan() { return { text: JSON.stringify(goodPlan(1)), usage: null }; },
    async image() {
      inFlight += 1;
      peak = Math.max(peak, inFlight);
      await new Promise(r => setTimeout(r, 20));
      inFlight -= 1;

      return {
        buffer: await sharp({
          create: { width: 1536, height: 1024, channels: 3, background: '#543' },
        }).png().toBuffer(),
        usage: null,
      };
    },
    async look({ prompt }) {
      if (/Answer JSON only: \{"ok"/.test(prompt)) return { text: '{"ok":true}', usage: null };

      return { text: '{"alt":"a photograph"}', usage: null };
    },
  };

  await tool.run({
    trade: 'Paving', adapter: slow, go: true, jobs: 1,
    root: path.join(TMP, 'serial'), work: path.join(TMP, 'serialwork'), log: () => {},
  });

  assert.strictEqual(peak, 1, `${peak} calls overlapped with --jobs 1`);
});

test('⚠ ASKING FOR SETS 4-7 WITH NO PLAN GENERATES ALL FOUR, NOT ONE', async () => {
  /* THE ROOFING FAULT, REPRODUCED. Roofing had no plan and needed sets
   * 4, 5, 6 and 7 — sixteen images. The plan was requested as "four
   * sets", came back numbered 1, 2, 3, 4, and the generation loop then
   * skipped every set whose number was not in the request. Exactly one
   * matched.
   *
   *     FOUR IMAGES OF SIXTEEN, AND IT REPORTED A CLEAN RUN. Nothing
   *     failed, nothing was rejected, the verify passed. A loop that
   *     filters on a number the plan does not use produces a short run
   *     that looks like a complete one.
   *
   * The plan is now always the whole trade, numbered 1..SETS, and the
   * run filters that. */
  /* ⚠ THE STUB BEHAVES LIKE A REAL MODEL, WHICH IS THE ONLY WAY THIS
   * TEST CATCHES ANYTHING. Two mutants survived its first version
   * because the stub ignored the `sets` argument and numbered its
   * output perfectly — so neither "ask for the wrong number of sets"
   * nor "stop renumbering" could be detected.
   *
   *     A STUB THAT IS TIDIER THAN THE REAL THING TESTS NOTHING.
   *
   * It now returns exactly as many sets as it was asked for, and omits
   * the set field entirely, which a model asked for free-form JSON
   * will do sooner or later. */
  const adapter = {
    ...fakeAdapter(),
    async plan({ sets: howMany }) {
      return {
        text: JSON.stringify({
          sets: Array.from({ length: howMany }, (_, i) => ({
            scenes: Array.from({ length: HERO_COUNT }, (_, h) => ({
              place: `p${i}${h}`, task: `t${i}${h}`, subject: `s${i}${h}`,
              light: `l${i}${h}`, prompt: `prompt ${i}-${h}`,
            })),
          })),
        }),
        usage: null,
      };
    },
  };

  const root = path.join(TMP, 'subset');
  const work = path.join(TMP, 'subsetwork');

  const out = await tool.run({
    trade: 'Roofing', sets: '4-7', go: true, adapter, root, work, log: () => {},
  });

  assert.strictEqual(out.generated, 4 * HERO_COUNT,
    `${out.generated} images for four sets — the plan and the request disagree`);

  for (const n of [4, 5, 6, 7]) {
    for (let h = 1; h <= HERO_COUNT; h += 1) {
      assert.ok(fs.existsSync(path.join(root, 'roofing', `set-${n}`, `hero-${h}.webp`)),
        `set-${n}/hero-${h}.webp was never made`);
    }
  }

  /* AND SETS 1-3 WERE LEFT ALONE, because they were not asked for. */
  assert.ok(!fs.existsSync(path.join(root, 'roofing', 'set-1', 'hero-1.webp')),
    'a set that was not requested was generated');

  /* AND THE PLAN ON DISK COVERS THE WHOLE TRADE, so the next run can
   * use it for any set rather than only the ones asked for first. */
  const plan = JSON.parse(fs.readFileSync(path.join(work, 'roofing-plan.json'), 'utf8'));

  assert.strictEqual(plan.sets.length, tool.SETS,
    'the plan only covers the sets this run happened to want');
  assert.deepStrictEqual(plan.sets.map(x => x.set),
    Array.from({ length: tool.SETS }, (_, i) => i + 1));
});

test('⚠ A PLAN SHORT OF THE SETS ASKED FOR IS EXTENDED, NOT REFUSED', async () => {
  /* ROOFING, EXACTLY. Its plan on disk held sets 1, 2 and 3 — written
   * before plans covered the whole trade. Asked for sets 4 to 7 it
   * reported four times that the plan had no scenarios and generated
   * nothing. Correct, and useless.
   *
   *     A REPAIR THAT ONLY HELPS NEW DATA LEAVES EVERY EXISTING USER
   *     EXACTLY WHERE THEY WERE. The numbering fix applied only when a
   *     plan was CREATED, so every plan already on disk stayed short.
   */
  const work = path.join(TMP, 'extendwork');
  const root = path.join(TMP, 'extend');

  fs.mkdirSync(work, { recursive: true });

  /* a stale three-set plan, as roofing's was */
  fs.writeFileSync(path.join(work, 'roofing-plan.json'),
    JSON.stringify({ sets: goodPlan(3).sets }));

  const adapter = fakeAdapter({ plan: goodPlan(3) });

  const out = await tool.run({
    trade: 'Roofing', sets: '4-7', go: true, adapter, root, work, log: () => {},
  });

  assert.strictEqual(adapter.calls.extend, 1, 'the plan was not extended');
  assert.strictEqual(out.generated, 4 * HERO_COUNT,
    `${out.generated} images — the four missing sets were not all filled`);
  assert.deepStrictEqual(out.failures, [], out.failures.join('; '));

  /* THE NUMBERS COME FROM WHAT WAS ASKED FOR, and the old sets survive. */
  const plan = JSON.parse(fs.readFileSync(path.join(work, 'roofing-plan.json'), 'utf8'));

  assert.deepStrictEqual(plan.sets.map(x => x.set), [1, 2, 3, 4, 5, 6, 7]);
  assert.match(plan.sets.find(x => 4 === x.set).scenes[0].task, /added task/);
  assert.match(plan.sets.find(x => 1 === x.set).scenes[0].task, /task-0-0/,
    'the sets that were already planned were overwritten');

  /* AND THE MODEL WAS SHOWN WHAT ALREADY EXISTS, so the new sets do not
   * repeat them. */
  assert.match(adapter.calls.extendPrompts[0], /THERE ARE ALREADY SETS FOR THIS TRADE/);
  assert.match(adapter.calls.extendPrompts[0], /set-1:/);
});

test('AND WITHOUT --go A SHORT PLAN IS NOT EXTENDED', async () => {
  const work = path.join(TMP, 'extend-dry-work');

  fs.mkdirSync(work, { recursive: true });
  fs.writeFileSync(path.join(work, 'roofing-plan.json'),
    JSON.stringify({ sets: goodPlan(3).sets }));

  const adapter = fakeAdapter({ plan: goodPlan(3) });

  await tool.run({
    trade: 'Roofing', sets: '4-7', adapter, root: path.join(TMP, 'extend-dry'),
    work, log: () => {},
  });

  assert.strictEqual(adapter.calls.extend, 0,
    'a plan-only run spent a call extending the plan');
});

test('⚠ AND IF THE PLAN CANNOT BE EXTENDED, THE RUN SAYS SO', () => {
  /* THE GUARD STILL EARNS ITS PLACE, but the case changed. Extending
   * now fills a short plan, so "no scenarios for set-4" only happens
   * when the extend itself failed — a model that answered with
   * something unparseable, or a dry run.
   *
   * It must still not do less than it was asked for in silence. That is
   * what roofing did: four images of sixteen, reported clean. */
  const work = path.join(TMP, 'extend-fails-work');

  fs.mkdirSync(work, { recursive: true });
  fs.writeFileSync(path.join(work, 'roofing-plan.json'),
    JSON.stringify({ sets: goodPlan(2).sets }));

  const broken = {
    ...fakeAdapter({ plan: goodPlan(2) }),
    async plan({ prompt }) {
      if (prompt && /more photographs of work in the/.test(prompt)) {
        return { text: 'I am afraid I cannot do that', usage: null };
      }

      return { text: JSON.stringify(goodPlan(2)), usage: null };
    },
  };

  const said = [];

  return tool.run({
    trade: 'Roofing', sets: '1-4', go: true, adapter: broken,
    root: path.join(TMP, 'extend-fails'), work, log: m => said.push(String(m)),
  }).then((out) => {
    assert.ok(said.some(m => /could not extend/.test(m)),
      'the failed extend was not reported');

    for (const n of [3, 4]) {
      assert.ok(out.failures.some(f => new RegExp(`set-${n}: the plan has no scenarios`).test(f)),
        `set-${n} was skipped in silence after the extend failed`);
      assert.ok(said.some(m => new RegExp(`set-${n}: NOT IN THE PLAN`).test(m)),
        `nothing was printed about set-${n}`);
    }

    /* AND THE SETS IT COULD DO WERE STILL DONE. A failed extend must not
     * throw away the work that was possible. */
    assert.strictEqual(out.generated, 2 * HERO_COUNT);
  });
});

test('⚠ A REJECTION BUYS A NEW SCENARIO, NOT THE SAME PROMPT TWICE', async () => {
  /* THE FAULT THIS REPLACES. The first version generated twice from the
   * SAME prompt and called it a retry — same model, same words, so
   * largely the same picture and the same refusal. It paid twice to fail
   * once, and Edwin hit it at scale: "the majority are failing."
   *
   *     A RETRY THAT CHANGES NOTHING IS A SECOND INVOICE. */
  const adapter = fakeAdapter({ plan: goodPlan(1), rejectFirst: 1 });

  await tool.run({
    trade: 'Paving', adapter, root: path.join(TMP, 'replan'),
    work: path.join(TMP, 'replanwork'), go: true, log: () => {},
  });

  assert.strictEqual(adapter.calls.replan, 1, 'the rejection did not buy a rewrite');
  assert.ok(adapter.calls.prompts.includes('a different photograph entirely'),
    'the retry generated from the original prompt again');

  /* AND THE REWRITE WAS TOLD WHY, AND SHOWN THE REST OF THE SET — or it
   * invents a fifth unrelated shot and the set stops telling one story. */
  const asked = adapter.calls.replanPrompts[0];

  assert.match(asked, /WHY IT WAS REJECTED: there is lettering on the van/);
  assert.match(asked, /THE OTHER PHOTOGRAPHS IN THIS SET/);
  assert.strictEqual((asked.match(/ {2}- /g) || []).length, HERO_COUNT - 1,
    'the other three scenes were not shown to the rewrite');
});

test('AND THE REWRITE IS SAVED, SO A LATER RUN STARTS FROM WHAT WORKED', async () => {
  const adapter = fakeAdapter({ plan: goodPlan(1), rejectFirst: 1 });
  const work = path.join(TMP, 'replan-saved-work');

  await tool.run({
    trade: 'Paving', adapter, root: path.join(TMP, 'replan-saved'),
    work, go: true, log: () => {},
  });

  const plan = JSON.parse(fs.readFileSync(path.join(work, 'paving-plan.json'), 'utf8'));

  /* ⚠ ANY SCENE, NOT scenes[0]. The four heroes of a set are generated
   * concurrently now, so which one draws the single rejection is not
   * fixed. A test that names the slot passes or fails on scheduling. */
  assert.ok(plan.sets[0].scenes.some(sc => 'rewritten task' === sc.task),
    'the plan still holds the scenario that failed');
});

test('⚠ AND EVERY REJECTION IS WRITTEN DOWN, NOT JUST PRINTED', async () => {
  /* A REASON PRINTED TO A TERMINAL IS A REASON NOBODY HAS TOMORROW, and
   * without it there is no telling an image that was interrupted from
   * one the checker refused. */
  const adapter = fakeAdapter({ plan: goodPlan(1), rejectFirst: 99 });
  const work = path.join(TMP, 'rejectswork');

  await tool.run({
    trade: 'Paving', sets: '1', adapter, root: path.join(TMP, 'rejects'),
    work, go: true, log: () => {},
  });

  const file = path.join(work, 'paving-rejects.json');

  assert.ok(fs.existsSync(file), 'no rejection log was written');

  const logged = JSON.parse(fs.readFileSync(file, 'utf8'));

  assert.ok(logged.length >= HERO_COUNT, `only ${logged.length} rejections recorded`);

  for (const row of logged) {
    assert.match(row.why, /lettering on the van/);
    assert.ok(row.prompt, 'a prompt that failed was not recorded');
  }

  /* EVERY HERO IS ACCOUNTED FOR, which is the property. Their ORDER in
   * the file is not: the four run concurrently and finish as they
   * finish. */
  assert.deepStrictEqual([...new Set(logged.map(r => r.hero))].sort(),
    [1, 2, 3, 4], 'not every hero was recorded as rejected');

  /* ⚠ AND THE BILL IS BOUNDED, WHICH NOTHING ASSERTED UNTIL A MUTANT
   * SHOWED IT. Raising the cap from two attempts to nine passed every
   * test in this file — so the one guarantee the whole tool is built
   * around, that a refusing model cannot be paid indefinitely, was the
   * one nobody checked.
   *
   *     EVERY IMAGE REFUSED FOREVER, TIMES FOUR HEROES, TIMES SEVEN
   *     SETS, TIMES TEN TRADES.
   *
   * Four heroes, every one refused, two attempts each. */
  assert.strictEqual(adapter.calls.image, HERO_COUNT * 2,
    `${adapter.calls.image} images were generated for ${HERO_COUNT} slots — `
    + 'the retry is not capped at two');

  /* AND NO REWRITE IS BOUGHT ON THE LAST ATTEMPT. After the second
   * rejection there is no third generation coming, so a rewrite then is
   * a sentence nothing will ever use. One per slot, not two. */
  assert.strictEqual(adapter.calls.replan, HERO_COUNT,
    `${adapter.calls.replan} rewrites for ${HERO_COUNT} slots — one is wasted`);
});

test('AND A CLEAN RUN WRITES NO REJECTION LOG AT ALL', async () => {
  const adapter = fakeAdapter({ plan: goodPlan(1) });
  const work = path.join(TMP, 'cleanwork');

  await tool.run({
    trade: 'Paving', sets: '1', adapter, root: path.join(TMP, 'cleanrun'),
    work, go: true, log: () => {},
  });

  assert.ok(!fs.existsSync(path.join(work, 'paving-rejects.json')),
    'an empty log was written, which reads as a run that had failures');
});

test('⚠ --redo SCRAPS A WHOLE SET, BECAUSE A REWRITE CANNOT FIX ONE', async () => {
  /* THE LIMIT A REAL RUN FOUND. replanPrompt() tells the model to keep
   * the job and location of the other three, which is right when one
   * frame drifted and wrong when the SET is off-brief.
   *
   * Fencing's set-5 came back as rooftop railings on a high-rise. The
   * checker refused it twice — "not typical fencing work" — and the
   * rewrite refused the same way, because it was anchored to the very
   * scenes that were wrong.
   *
   *     A REPLACEMENT THAT MUST MATCH ITS NEIGHBOURS INHERITS THEIR
   *     MISTAKE. */
  const root = path.join(TMP, 'redo');
  const work = path.join(TMP, 'redowork');
  const adapter = fakeAdapter({ plan: goodPlan(7) });

  /* a set already on disk, which --redo must clear or the run skips it */
  const dir = path.join(root, 'fencing', 'set-5');

  fs.mkdirSync(dir, { recursive: true });

  for (let h = 1; h <= HERO_COUNT; h += 1) {
    fs.writeFileSync(path.join(dir, `hero-${h}.webp`), 'old');
  }

  await tool.run({
    trade: 'fencing', sets: '5', go: true, redo: true, adapter, root, work, log: () => {},
  });

  assert.strictEqual(adapter.calls.redo, 1, 'the set was not re-planned');

  /* ⚠ THE OLD PICTURES ARE GONE, or the run reports "already there" and
   * the new scenarios are never used — which would look like a re-plan
   * that did nothing. */
  assert.strictEqual(adapter.calls.image, HERO_COUNT,
    'the stale images were skipped instead of replaced');

  const plan = JSON.parse(fs.readFileSync(path.join(work, 'fencing-plan.json'), 'utf8'));
  const set5 = plan.sets.find(x => 5 === x.set);

  assert.match(set5.scenes[0].task, /fresh task/, 'the plan still holds the bad set');

  /* AND THE OTHER SETS WERE SHOWN, so the new one does not land on one
   * of them. */
  const asked = adapter.calls.redoPrompts[0];

  assert.match(asked, /THE OTHER SETS, which this one must not resemble/);
  assert.match(asked, /set-1:/);
  assert.ok(!/set-5:/.test(asked), 'the set being replaced was offered as context');
});

test('AND --redo TELLS THE MODEL WHAT THE CHECKER SAID LAST TIME', async () => {
  const root = path.join(TMP, 'redo-why');
  const work = path.join(TMP, 'redo-why-work');

  fs.mkdirSync(work, { recursive: true });
  fs.writeFileSync(path.join(work, 'fencing-rejects.json'), JSON.stringify([
    { set: 5, hero: 2, why: 'rooftop railings, not fencing', prompt: 'x' },
    { set: 1, hero: 1, why: 'a different complaint entirely', prompt: 'y' },
  ]));

  const adapter = fakeAdapter({ plan: goodPlan(7) });

  await tool.run({
    trade: 'fencing', sets: '5', go: true, redo: true, adapter, root, work, log: () => {},
  });

  const asked = adapter.calls.redoPrompts[0];

  assert.match(asked, /rooftop railings, not fencing/,
    'the re-plan was not told why the set failed');
  assert.ok(!/a different complaint entirely/.test(asked),
    'another set\'s rejection was handed to this one');
});

test('AND WITHOUT --redo A SET IS LEFT ALONE', async () => {
  const adapter = fakeAdapter({ plan: goodPlan(7) });

  await tool.run({
    trade: 'fencing', sets: '5', go: true, adapter,
    root: path.join(TMP, 'noredo'), work: path.join(TMP, 'noredowork'), log: () => {},
  });

  assert.strictEqual(adapter.calls.redo, 0, 'a set was re-planned without being asked');
});

test('AND ONE THAT FAILS TWICE IS NAMED IN THE REPORT', async () => {
  const adapter = fakeAdapter({ plan: goodPlan(1), rejectFirst: 99 });
  const root = path.join(TMP, 'allfail');

  /* SET 1 ONLY. Asking for all seven against a one-set plan now also
   * reports the six sets the plan does not cover, which is correct and
   * is a different test from this one. */
  const out = await tool.run({
    trade: 'Paving', sets: '1', adapter, root, work: WORK, go: true, log: () => {},
  });

  assert.strictEqual(out.generated, 0);
  assert.strictEqual(out.failures.length, HERO_COUNT,
    'the failures were not all reported');
  assert.ok(!fs.existsSync(path.join(root, 'paving', 'set-1', 'hero-1.webp')),
    'a rejected image was left on disk');
});

test('⚠ A SECOND RUN COSTS NOTHING FOR WHAT IS ALREADY THERE', async () => {
  /* EIGHTY CALLS IS A LONG RUN AND NETWORKS END. A run that dies at image
   * sixty-one should cost nineteen images, not eighty. */
  const adapter = fakeAdapter({ plan: goodPlan(2) });

  await tool.run({
    trade: 'Roofing', sets: '1,2', adapter, root: ROOT, work: WORK, go: true, log: () => {},
  });

  assert.strictEqual(adapter.calls.image, 0,
    'it regenerated images that were already on disk at the right size');
});

/* ====================================================================== */

section('DID THE APPLICATION ACTUALLY FIND IT');

test('⚠ THE RENDERER\'S OWN FUNCTIONS READ WHAT WAS WRITTEN', () => {
  /* THE LEMON-LAW BUG, 31 OCTOBER: four broken hero images and everything
   * else correct, because the folder was `lemon-law` and the lookup was
   * handed "Lemon Law". Nothing threw.
   *
   * A path comparison here would agree with itself. These are the
   * functions the build calls. */
  const report = tool.verify('Roofing', ROOT);

  assert.deepStrictEqual(report.problems, [], report.problems.join('; '));
  assert.strictEqual(report.sets.length, 2);

  /* AN OPTIONS OBJECT — heroSet(trade, { root, set }) — unlike altFor(),
   * coverFor() and completeSets() beside it, which are all positional.
   * Getting this wrong in the tool is what this suite caught on its first
   * run, and getting it wrong HERE reads the real images tree and passes
   * or fails for reasons that have nothing to do with the temp one. */
  const picked = heroSet('roofing', { root: ROOT, set: 'set-1' });

  assert.ok(picked.files, 'heroSet() found no files');
  assert.ok(picked.alt[1], 'heroSet() found no alt text');
});

test('⚠ AND A MULTI-WORD TRADE IS FOUND BY THE WORDS A HUMAN TYPES', async () => {
  /* THE ACTUAL FAILURE, REPRODUCED. "Lemon Law" is what the wizard sends;
   * `lemon-law` is what the folder is called. */
  const adapter = fakeAdapter({ plan: goodPlan(1) });
  const root = path.join(TMP, 'twowords');

  await tool.run({
    trade: 'Tree Service', sets: '1', adapter, root, work: WORK, go: true, log: () => {},
  });

  assert.ok(fs.existsSync(path.join(root, 'tree-service', 'set-1', 'hero-1.webp')),
    'the folder was not slugified');

  const report = tool.verify('Tree Service', root);

  assert.deepStrictEqual(report.problems, [], report.problems.join('; '));
  assert.strictEqual(completeSets('Tree Service', root).length, 1,
    'the app finds nothing when given the trade as a human types it');
});

test('AND verify() COMPLAINS WHEN THE SETS ARE NOT THERE', () => {
  const report = tool.verify('Nothing At All', path.join(TMP, 'empty'));

  assert.ok(report.problems.length, 'an empty tree reported no problems');
});

test('AND AN INCOMPLETE SET IS NOT COUNTED AS A SET', () => {
  const dir = path.join(TMP, 'partial', 'roofing', 'set-1');

  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'hero-1.webp'), 'not really');

  const report = tool.verify('Roofing', path.join(TMP, 'partial'));

  assert.ok(report.problems.length, 'a set with one file passed as complete');
});

/* ====================================================================== */

section('THE THINGS A HUMAN STILL HAS TO LOOK AT');

test('⚠ AND A FILE THAT WILL NOT DECODE DOES NOT KILL THE RUN', async () => {
  /* THE SHEET IS THE LAST STEP, AFTER EVERY IMAGE IS PAID FOR. One
   * truncated or hand-placed file and sharp throws, taking the verify,
   * the cost line and the sheet with it — an hour of successful
   * generation reported as a crash. */
  const root = path.join(TMP, 'sheet-bad');
  const trade = REAL_TRADES[7];

  for (let n = 1; n <= 2; n += 1) {
    const dir = path.join(root, trade, `set-${n}`);

    fs.mkdirSync(dir, { recursive: true });

    for (let h = 1; h <= HERO_COUNT; h += 1) {
      fs.writeFileSync(path.join(dir, `hero-${h}.webp`), 'not an image at all');
    }

    fs.writeFileSync(path.join(dir, 'alt.json'), JSON.stringify(FULL_ALT));
  }

  const out = await tool.contactSheet(trade, root, path.join(TMP, 'bad-sheet.png'));

  assert.ok(out && fs.existsSync(out), 'the sheet was not drawn at all');
});

test('THE CONTACT SHEET IS DRAWN AND HOLDS EVERY SET', async () => {
  /* THE STEP NO MODEL IS ASKED TO DO. Whether eighty photographs look
   * samey is the judgement this tool is buying time for, not one it
   * makes. */
  const file = await tool.contactSheet('Roofing', ROOT, path.join(WORK, 'sheet.png'));

  assert.ok(file && fs.existsSync(file), 'no sheet was drawn');

  const meta = await sharp(file).metadata();

  assert.ok(meta.width > 1000, `the sheet is only ${meta.width} wide`);
  assert.ok(meta.height > 280, 'the sheet does not have a row per set');
});

test('AND THE COST IS COUNTED IN TOKENS, NOT GUESSED IN DOLLARS', () => {
  /* ⚠ NO PRICE TABLE IN THE TOOL. gpt-image-1 was retired on 23 October
   * 2026 and its replacements are billed per token, with OpenAI's own
   * pricing page pointing at a calculator rather than printing a
   * per-image figure. A hard-coded rate would look authoritative and be
   * wrong, which is worse than no number. */
  const src = fs.readFileSync(path.join(__dirname, 'tools', 'trade-images.js'), 'utf8');

  assert.ok(!/\$0\.\d+/.test(src), 'there is a hard-coded price in the tool');

  const t = tool.tally();

  t.add({ input_tokens: 5, output_tokens: 1000 }, { image: true });
  t.add({ input_tokens: 500, output_tokens: 10 });

  assert.deepStrictEqual(t.get(), {
    images: 1, inputTokens: 505, outputTokens: 1010, calls: 2,
  });
  assert.match(t.line(), /1 images/);
});

test('AND A MISSING usage FIELD DOES NOT CRASH THE RUN', () => {
  const t = tool.tally();

  t.add(null, { image: true });
  t.add(undefined);

  assert.strictEqual(t.get().images, 1);
  assert.strictEqual(t.get().inputTokens, 0);
});

/* ====================================================================== */

section('THE SMALL PIECES');

test('--sets TAKES A RANGE, A LIST AND BOTH', () => {
  assert.deepStrictEqual(tool.parseSets('2-5'), [2, 3, 4, 5]);
  assert.deepStrictEqual(tool.parseSets('1,5,7'), [1, 5, 7]);
  assert.deepStrictEqual(tool.parseSets('1-3,6,7'), [1, 2, 3, 6, 7]);
  assert.strictEqual(tool.parseSets(null).length, tool.SETS);

  /* AND IT REFUSES WHAT IS NOT A SET. A trade gets seven, so set-8 would
   * be a folder nothing ever picks: designs.js pairs design N with set-N
   * and anything past the seventh falls back through pickSet() to a set
   * that exists. Writing one would be paying for photographs no site is
   * ever handed. */
  assert.strictEqual(tool.SETS, 7);
  assert.deepStrictEqual(tool.parseSets('6-12'), [6, 7]);
  assert.deepStrictEqual(tool.parseSets('0'), []);
  assert.deepStrictEqual(tool.parseSets(null), [1, 2, 3, 4, 5, 6, 7]);
});

test('A FENCED JSON ANSWER IS UNWRAPPED', () => {
  assert.strictEqual(tool.stripFence('```json\n{"a":1}\n```'), '{"a":1}');
  assert.strictEqual(tool.stripFence('```\n{"a":1}\n```'), '{"a":1}');
  assert.strictEqual(tool.stripFence('{"a":1}'), '{"a":1}');
  assert.strictEqual(tool.stripFence(null), '');
});

test('THE COVER PREFERS A FRAME WITH NOBODY IN IT', () => {
  assert.strictEqual(tool.pickCover([
    { subject: 'a technician' }, { subject: 'no person, the unit alone' },
  ]), 2);

  /* AND FALLS BACK RATHER THAN RETURNING NOTHING. coverFor() reads this
   * as an index and a zero would point at no photograph. */
  assert.strictEqual(tool.pickCover([{ subject: 'a man' }, { subject: 'a woman' }]), 1);
  assert.strictEqual(tool.pickCover([]), 1);
});

test('toHero() PRODUCES THE RIGHT FILE, AND REFUSES RUBBISH', async () => {
  const out = path.join(TMP, 'size-check.webp');
  const meta = await tool.toHero(await fakePhoto(1), out);

  assert.strictEqual(meta.width, tool.WIDTH);
  assert.strictEqual(meta.height, tool.HEIGHT);

  await assert.rejects(() => tool.toHero(Buffer.from('not an image'), out));
});

test('⚠ AND assertSize() ACTUALLY FIRES, WHICH IT COULD NOT WHILE INLINE', async () => {
  /* THIS TEST EXISTS BECAUSE A MUTANT SURVIVED. The size check was three
   * lines inside toHero(), and deleting them left the suite green — sharp
   * always resizes correctly, so no input could make the guard fail and
   * nothing was asserting it existed.
   *
   *     NINE OF TEN MUTANTS DIED AND THE TENTH WAS THE ONE WORTH
   *     KNOWING ABOUT.
   *
   * Pulled out, it can be pointed at a file of the wrong size. */
  const wrong = path.join(TMP, 'wrong-size.webp');

  await sharp({ create: { width: 800, height: 600, channels: 3, background: '#444' } })
    .webp().toFile(wrong);

  await assert.rejects(
    () => tool.assertSize(wrong),
    /came out 800x600, not 1400x700/,
    'a file of the wrong size was accepted');

  /* AND THE FORMAT, because the tree holds webp and a png named .webp
   * loads nowhere anybody would notice until a page is open. */
  const png = path.join(TMP, 'wrong-format.webp');

  await sharp({ create: { width: 1400, height: 700, channels: 3, background: '#444' } })
    .png().toFile(png);

  await assert.rejects(() => tool.assertSize(png), /came out png/);

  /* AND IT PASSES THE THING IT SHOULD. */
  const right = path.join(TMP, 'right.webp');

  await sharp({ create: { width: 1400, height: 700, channels: 3, background: '#444' } })
    .webp().toFile(right);

  assert.strictEqual((await tool.assertSize(right)).width, 1400);
});

test('AND toHero() STILL CALLS IT — a structural check, and labelled as one', () => {
  /* ⚠ THIS ONE READS THE SOURCE, AND IT IS WEAKER THAN THE TESTS AROUND
   * IT. Say so rather than let it look like the others.
   *
   * The behavioural version cannot be written: sharp always resizes
   * correctly, so no input to toHero() can make the guard fire, and a
   * mutant that simply stopped calling assertSize() stayed green through
   * every behavioural test in this file.
   *
   *     A GUARD CAN BE CORRECT, TESTED, AND NOT WIRED IN.
   *
   * So this asserts the wiring and nothing more. If toHero() is ever
   * rewritten, replace this with a real one rather than deleting it. */
  const src = fs.readFileSync(path.join(__dirname, 'tools', 'trade-images.js'), 'utf8');
  const body = src.slice(src.indexOf('async function toHero'),
    src.indexOf('async function assertSize'));

  assert.match(body, /return assertSize\(file\)/,
    'toHero() no longer verifies what it wrote');
});

test('AND THE PROMPTS FORBID THE THINGS THAT GO WRONG IN PRACTICE', () => {
  const plan = tool.planPrompt({ trade: 'Roofing', sets: 20, perSet: 4 });

  assert.match(plan, /NO TEXT, LETTERING, SIGNAGE OR LOGOS/);
  assert.match(plan, /NO TWO SETS MAY LOOK LIKE EACH OTHER/);
  assert.match(plan, /real photograph, not an illustration/);

  const qa = tool.qaPrompt('Roofing');

  /* ⚠ READABLE TEXT, NOT ANY TEXT — and this assertion used to say the
   * opposite. The gate asked for "any text, lettering, signage or a logo
   * visible, even partly, even blurred" and ended "Be strict", which
   * rejected most of what it was shown: every real photograph of a trade
   * has a label on a tool or a box in the background.
   *
   *     A GATE THAT REFUSES MOST GOOD WORK COSTS MORE THAN NO GATE.
   *     IT PAYS TWICE FOR EVERY IMAGE AND THEN THROWS IT AWAY. */
  assert.match(qa, /READABLE text or a recognisable brand logo/);
  assert.match(qa, /are FINE and are what real photographs have/);
  assert.ok(!/even partly, even blurred/.test(qa),
    'the gate still rejects any lettering at all');
  assert.ok(!/Be strict/.test(qa), 'the gate is still told to be strict');

  /* AND THE THINGS THAT REALLY DO HARM A PAGE ARE STILL REFUSED. */
  assert.match(qa, /obviously deformed/);
  assert.match(qa, /does not show this trade/);
  assert.match(qa, /plainly an illustration/);

  const alt = tool.altPrompt('Roofing', ['An example sentence']);

  assert.match(alt, /DESCRIBE WHAT IS IN THE PICTURE/);
  assert.match(alt, /No "image of" or "photo of"/);
  assert.match(alt, /An example sentence/);
});

test('⚠ IT LOADS THE .env, LIKE EVERY OTHER TOOL IN THAT FOLDER', () => {
  /* IT DID NOT, AND A TEN-TRADE RUN FAILED TEN TIMES against a machine
   * where the key was in .env all along. github-check, github-link,
   * github-push and github-try-create all open with this line.
   *
   *     A TOOL IN A FOLDER OF TOOLS THAT DOES NOT DO WHAT THEY ALL DO
   *     IS A TOOL THAT FAILS FOR A REASON NOBODY LOOKS FOR.
   *
   * Structural, like the toHero() check: the behavioural version would
   * need a child process with a planted .env, and what actually broke was
   * the line being absent. */
  const src = fs.readFileSync(path.join(__dirname, 'tools', 'trade-images.js'), 'utf8');

  assert.match(src, /require\('dotenv'\)\.config\(\)/,
    'the tool does not load .env, so the key has to be exported by hand');

  /* AND THE SIBLINGS STILL DO, or this is a rule that has moved on. */
  const sibling = fs.readFileSync(path.join(__dirname, 'tools', 'github-push.js'), 'utf8');

  assert.match(sibling, /require\('dotenv'\)\.config\(\)/,
    'the other tools no longer load .env either, so check what replaced it');

  /* AND THE MESSAGE SAYS WHERE TO PUT IT. "Not set" sends somebody to
   * their shell profile; the key lives in .env. */
  assert.match(src, /belongs in the \.env/);
});

test('AND THE TOOL NEVER IMPORTS openai AT THE TOP LEVEL', () => {
  /* SO A PLAN RUN NEEDS NO KEY AND NO PACKAGE. The adapter requires it
   * lazily, inside the function that needs a client. */
  const src = fs.readFileSync(path.join(__dirname, 'tools', 'trade-images.js'), 'utf8');
  const head = src.slice(0, src.indexOf('function openAiAdapter'));

  assert.ok(!/require\(['"]openai['"]\)/.test(head),
    'openai is required before the adapter, so --dry-run needs the package');
  assert.match(src, /process\.env\.OPENAI_API_KEY/);
  assert.ok(!/sk-[A-Za-z0-9]/.test(src), 'there is something key-shaped in the tool');
});

/* ====================================================================== */

section('WHICH TRADES ARE STILL MISSING, WHICH IS THE POINT OF THE TOOL');

test('⚠ THE TRADE LIST IS READ FROM THE APP, NOT TYPED IN THE TOOL', () => {
  /* tradeMarks.js already decides which trades the product supports — it
   * is what draws their logo. A second list in the tool is a second answer
   * to "what trades are there", wrong the first time one is added. */
  const { FOR_TRADE } = require('./utils/localOptions/tradeMarks');
  const state = tool.gap(ROOT);

  assert.deepStrictEqual(state.all, Object.keys(FOR_TRADE).sort(),
    'the tool has its own idea of what trades exist');
  assert.ok(state.all.length > 20, 'suspiciously few trades');
});

test('AND have / missing ADD UP TO ALL OF THEM', () => {
  const state = tool.gap(ROOT);

  assert.strictEqual(state.have.length + state.missing.length, state.all.length);

  for (const t of state.have) assert.ok(!state.missing.includes(t), `${t} is in both`);
});

test('⚠ A TRADE WITH A FOLDER BUT NO SETS COUNTS AS MISSING', () => {
  /* AN EMPTY FOLDER IS NOT A TRADE. There are empty ones in the real tree,
   * and counting them would report the 13-trade door as ready when it is
   * not. */
  const root = path.join(TMP, 'gap');
  const real = Object.keys(require('./utils/localOptions/tradeMarks').FOR_TRADE);

  fs.mkdirSync(path.join(root, real[0]), { recursive: true });

  assert.ok(tool.gap(root).missing.includes(real[0]),
    'an empty trade folder was counted as having photographs');

  fs.mkdirSync(path.join(root, real[0], 'set-1'), { recursive: true });

  assert.ok(tool.gap(root).have.includes(real[0]),
    'a trade with a set was not counted');
});

test('⚠ AND ON THE REAL TREE IT AGREES WITH THE DISK', () => {
  /* ⚠ THIS TEST USED TO NAME TRADES AND IT WAS WRONG WITHIN A DAY.
   *
   * It said "plumbing, air-conditioning and lemon-law have photographs
   * and roofing does not", which was true when it was written and false
   * by the afternoon — roofing got three folders, gap() correctly
   * started calling it HAVE, and the suite went red over a fact about
   * the tree rather than a fault in the code.
   *
   *     A TEST PINNED TO TODAY'S DATA FAILS WHEN THE DATA IS RIGHT
   *     AND THE CODE IS FINE. THAT IS THE KIND THAT GETS DELETED
   *     RATHER THAN READ.
   *
   * The same lesson the openings suite records about hard-coding one
   * structure's width, and the alt.json one about asserting a ratio
   * instead of a hex. So this asserts the PROPERTY — that what gap()
   * says matches what is on disk — which cannot go stale however many
   * trades get photographed. */
  const { IMAGES_ROOT } = require('./utils/localOptions/render/heroes');
  const state = tool.gap();

  const hasSets = (trade) => {
    try {
      return fs.readdirSync(path.join(IMAGES_ROOT, trade))
        .some(child => /^set-\d+$/.test(child));
    } catch (err) {
      return false;
    }
  };

  for (const trade of state.have) {
    assert.ok(hasSets(trade), `gap() says ${trade} has photographs and the disk disagrees`);
  }

  for (const trade of state.missing) {
    assert.ok(!hasSets(trade), `gap() says ${trade} has none and the disk disagrees`);
  }

  /* ⚠ THIS CATCHES AN EMPTY TREE, NOT A WRONG ONE, AND THE DIFFERENCE
   * MATTERS. The first version of this comment claimed it caught a root
   * pointing nowhere. A mutant proved otherwise: point IMAGES_ROOT at a
   * directory that does not exist and existsSync is false, the whole
   * check skips, and the suite stays green.
   *
   *     A COMMENT DESCRIBING A GUARD THE CODE DOES NOT HAVE IS WORSE
   *     THAN NO GUARD, BECAUSE IT STOPS THE NEXT PERSON LOOKING.
   *
   * What it does catch: a tree that EXISTS and has no photographed trade
   * in it, which would mean gap() is reading the right place and finding
   * nothing — a real fault.
   *
   * What it deliberately does not catch: a missing tree. A checkout
   * without the images — a fresh clone, a sandbox — is not a fault, and
   * a suite that fails there is a suite people learn to ignore. If a
   * wrong root ever needs catching, that belongs in a test of
   * heroes.js, which owns the constant. */
  if (fs.existsSync(IMAGES_ROOT)) {
    assert.ok(state.have.length >= 1,
      `${IMAGES_ROOT} exists and no trade in it has photographs`);
  } else {
    console.log('        (no images tree here — the disk check was vacuous)');
  }
});

/* ====================================================================== */

section('A LIST OF TRADES, NOT ONE');

test('⚠ A FLAG\'S VALUE IS NOT READ AS A TRADE', () => {
  /* `--sets 2-4` must not queue a trade called "2-4" and bill for twelve
   * photographs of nothing. */
  const { execFileSync } = require('child_process');

  const out = execFileSync('node',
    [path.join(__dirname, 'tools', 'trade-images.js'), 'Roofing', '--sets', '2-4'],
    { encoding: 'utf8' });

  assert.match(out, /1 trade\(s\): Roofing/, out.split('\n')[0]);
  assert.ok(!/2-4/.test(out.split('\n')[0]), 'the flag value was read as a trade');
  assert.match(out, /12 images if this runs/, 'the count ignored --sets');
});

test('AND SEVERAL BARE ARGUMENTS ARE SEVERAL TRADES', () => {
  const { execFileSync } = require('child_process');

  const out = execFileSync('node',
    [path.join(__dirname, 'tools', 'trade-images.js'), 'Roofing', 'Fencing', 'Paving'],
    { encoding: 'utf8' });

  assert.match(out, /3 trade\(s\): Roofing, Fencing, Paving/);
  assert.match(out, /84 images if this runs/, '3 trades x 7 sets x 4 should be 84');
});

test('AND IT STILL SPENDS NOTHING WITHOUT --go, ACROSS ALL OF THEM', async () => {
  const adapter = fakeAdapter({ plan: goodPlan(7) });
  const root = path.join(TMP, 'many');

  for (const trade of ['Roofing', 'Fencing']) {
    await tool.run({ trade, adapter, root, work: path.join(TMP, 'manywork'), log: () => {} });
  }

  assert.strictEqual(adapter.calls.image, 0, 'a multi-trade plan generated images');
});

test('⚠ ONE TRADE FAILING DOES NOT TAKE THE OTHERS WITH IT', async () => {
  /* A TEN-TRADE RUN THAT DIES ON TRADE THREE HAS ALREADY PAID FOR ONE AND
   * TWO. Throwing away the remaining seven is the expensive way to handle
   * one refused prompt. */
  const root = path.join(TMP, 'resilient');
  const work = path.join(TMP, 'resilientwork');
  const results = [];

  let call = 0;

  const flaky = {
    ...fakeAdapter({ plan: goodPlan(1) }),
    async plan() {
      call += 1;

      if (2 === call) throw new Error('the model refused');

      return { text: JSON.stringify(goodPlan(1)), usage: null };
    },
  };

  for (const trade of ['Alpha Trade', 'Beta Trade', 'Gamma Trade']) {
    try {
      results.push(await tool.run({ trade, adapter: flaky, root, work, log: () => {} }));
    } catch (err) {
      results.push({ error: err.message });
    }
  }

  assert.strictEqual(results.length, 3, 'the loop did not reach every trade');
  assert.ok(results[1].error, 'the middle trade should have failed');
  assert.ok(!results[2].error, 'the third trade was skipped because the second failed');
});

/* ====================================================================== */

section('EVERY HOLE, IMAGE BY IMAGE');

/** A set on disk: which heroes exist, and what alt.json says. */
function makeSet(root, trade, n, heroes, alt) {
  const dir = path.join(root, trade, `set-${n}`);

  fs.mkdirSync(dir, { recursive: true });

  for (const h of heroes) fs.writeFileSync(path.join(dir, `hero-${h}.webp`), 'x');

  if (alt) fs.writeFileSync(path.join(dir, 'alt.json'), JSON.stringify(alt));

  return dir;
}

test('⚠ A PARTLY-FINISHED TRADE IS A HOLE, WHICH gap() CANNOT SEE', () => {
  /* gap() answers "has this trade any photographs", which is right before
   * a run and wrong after an interrupted one: a trade with one complete
   * set and six half-finished ones counts as HAVE, so --missing skips it
   * and the holes stay open.
   *
   *     A RUN THAT STOPS HALFWAY LEAVES A TREE THAT PASSES THE TEST FOR
   *     HAVING STARTED. */
  const root = path.join(TMP, 'holes-partial');
  const trade = REAL_TRADES[0];

  makeSet(root, trade, 1, [1, 2, 3, 4], FULL_ALT);
  makeSet(root, trade, 2, [1, 2], null);

  assert.ok(tool.gap(root).have.includes(trade),
    'gap() should call this trade HAVE, which is the whole problem');

  const found = tool.holes(root).trades.find(t => t.trade === trade);

  assert.strictEqual(found.complete, 1);
  assert.deepStrictEqual(found.needImages.find(s => 2 === s.set).missing, [3, 4],
    'the two missing heroes of set-2 were not identified');

  /* set-2 is short two, and sets 3..7 do not exist at all. */
  assert.strictEqual(found.images, 2 + (5 * 4));
});

test('⚠ FOUR IMAGES WITH NO alt.json IS A CAPTION HOLE, NOT A FINISHED SET', () => {
  /* completeSets() requires alt text for all four. Without it the
   * renderer will not choose the set, and pickSet() then falls back to
   * handing a site photographs with no alt at all — which is the state
   * roofing, electrician and concrete-contractor are in today. */
  const root = path.join(TMP, 'holes-caption');
  const trade = REAL_TRADES[1];

  makeSet(root, trade, 1, [1, 2, 3, 4], null);

  const found = tool.holes(root).trades.find(t => t.trade === trade);

  assert.strictEqual(found.images, 6 * 4, 'the six absent sets were miscounted');
  assert.strictEqual(found.captions, 4, 'the captionless set was not spotted');
  assert.strictEqual(found.complete, 0, 'a set with no alt text was called complete');
  assert.deepStrictEqual(found.needCaptions, [{ set: 1 }]);
});

test('AND A PARTIAL alt.json IS STILL A CAPTION HOLE', () => {
  const root = path.join(TMP, 'holes-partial-alt');
  const trade = REAL_TRADES[2];

  makeSet(root, trade, 1, [1, 2, 3, 4], { cover: 1, 1: 'a', 2: 'b' });

  const found = tool.holes(root).trades.find(t => t.trade === trade);

  assert.strictEqual(found.captions, 4, 'alt text for two of four counted as done');
});

test('⚠ A FOLDER THE APP CANNOT SEE IS REPORTED AS AN ORPHAN', () => {
  /* WORSE THAN A HOLE. `water-damage` on disk against
   * `water-damage-restoration` in tradeMarks.js is twelve images no site
   * will ever be handed, and nothing anywhere reports it, because every
   * lookup starts from the trade name and simply finds no folder. */
  const root = path.join(TMP, 'holes-orphan');

  makeSet(root, 'water-damage', 1, [1, 2, 3, 4], FULL_ALT);
  makeSet(root, REAL_TRADES[0], 1, [1, 2, 3, 4], FULL_ALT);

  const state = tool.holes(root);

  assert.deepStrictEqual(state.orphans.map(o => o.name), ['water-damage']);

  /* AND HOW MANY IMAGES ARE ACTUALLY STRANDED IN IT, because an empty
   * folder left by a rename is not "photographs no site will be
   * handed" — and a warning that is sometimes false gets scrolled past
   * when it is true. */
  assert.strictEqual(state.orphans[0].images, HERO_COUNT);

  fs.mkdirSync(path.join(root, 'not-a-trade-at-all'), { recursive: true });

  const after = tool.holes(root).orphans.find(o => 'not-a-trade-at-all' === o.name);

  assert.ok(after, 'an empty unknown folder was not reported at all');
  assert.strictEqual(after.images, 0, 'an empty folder was counted as holding images');
  assert.ok(!state.trades.some(t => 'water-damage' === t.trade),
    'an orphan was counted as a trade');

  /* AND THE REAL NAME IS A TRADE, so this is a rename and not a trade
   * nobody supports. */
  assert.ok(REAL_TRADES.includes('water-damage-restoration'),
    'the app no longer knows water-damage-restoration, so check the rename');
});

test('AND A CLEAN TREE HAS NO HOLES AND NO ORPHANS', () => {
  const root = path.join(TMP, 'holes-clean');
  const trade = REAL_TRADES[3];

  for (let n = 1; n <= tool.SETS; n += 1) makeSet(root, trade, n, [1, 2, 3, 4], FULL_ALT);

  const found = tool.holes(root).trades.find(t => t.trade === trade);

  assert.strictEqual(found.images, 0);
  assert.strictEqual(found.captions, 0);
  assert.strictEqual(found.complete, tool.SETS);
  assert.deepStrictEqual(tool.holes(root).orphans, []);
});

test('⚠ fillHoles() WRITES CAPTIONS WITHOUT GENERATING ANYTHING', () => {
  /* THE CHEAPEST REPAIR IN THE TREE, and the one that needs no plan: the
   * photographs already exist, some put there by hand months ago. */
  const root = path.join(TMP, 'fill-captions');
  const trade = REAL_TRADES[4];

  makeSet(root, trade, 1, [1, 2, 3, 4], null);

  const adapter = fakeAdapter();
  const state = {
    trades: [{ trade, complete: 0, needImages: [], needCaptions: [{ set: 1 }],
      images: 0, captions: 4 }],
    orphans: [],
    totals: { images: 0, captions: 4, readyTrades: 0 },
  };

  return tool.fillHoles({ state, adapter, root, work: TMP, log: () => {} })
    .then(() => {
      assert.strictEqual(adapter.calls.image, 0,
        'it generated an image for a set that only needed captions');

      const manifest = JSON.parse(
        fs.readFileSync(path.join(root, trade, 'set-1', 'alt.json'), 'utf8'));

      for (let n = 1; n <= HERO_COUNT; n += 1) {
        assert.ok(manifest[String(n)], `caption ${n} was not written`);
      }

      assert.strictEqual(tool.holes(root).trades
        .find(t => t.trade === trade).captions, 0, 'the hole is still open');
    });
});

test('AND IT KEEPS A COVER SOMEBODY ALREADY CHOSE', () => {
  /* An alt.json that is present but incomplete may still carry a cover a
   * person picked. Overwriting it with a guess is a change nobody asked
   * for. */
  const root = path.join(TMP, 'fill-cover');
  const trade = REAL_TRADES[5];

  makeSet(root, trade, 1, [1, 2, 3, 4], { cover: 3, 1: 'only this one' });

  const state = {
    trades: [{ trade, complete: 0, needImages: [], needCaptions: [{ set: 1 }],
      images: 0, captions: 4 }],
    orphans: [], totals: { images: 0, captions: 4, readyTrades: 0 },
  };

  return tool.fillHoles({ state, adapter: fakeAdapter(), root, work: TMP, log: () => {} })
    .then(() => {
      const manifest = JSON.parse(
        fs.readFileSync(path.join(root, trade, 'set-1', 'alt.json'), 'utf8'));

      assert.strictEqual(manifest.cover, 3, 'a chosen cover was overwritten');
    });
});

test('⚠ A TRADE WITH NO PLAN IS PLANNED, NOT HANDED BACK AS HOMEWORK', () => {
  /* IT USED TO REFUSE. fillHoles() skipped a trade with no plan file and
   * printed the command to make one — so "fill every gap" ended by
   * handing back ten commands to type. Edwin, 22 November: "it's taking
   * too long."
   *
   *     A TOOL THAT FINISHES BY GIVING YOU A LIST OF THINGS TO TYPE
   *     HAS NOT FINISHED.
   *
   * The old reasoning was that planning here would be a second place
   * that writes prompts. It is not: run() plans when it finds no plan,
   * so calling it is the first place, not a second. */
  const root = path.join(TMP, 'fill-plans');
  const work = path.join(TMP, 'fill-plans-work');
  const trade = REAL_TRADES[6];

  makeSet(root, trade, 1, [1, 2], null);

  const adapter = fakeAdapter({ plan: goodPlan(7) });
  const state = {
    trades: [{ trade, complete: 0, needImages: [{ set: 1, missing: [3, 4] }],
      needCaptions: [], images: 2, captions: 0 }],
    orphans: [], totals: { images: 2, captions: 0, readyTrades: 0 },
  };

  return tool.fillHoles({ state, adapter, root, work, log: () => {} }).then((out) => {
    assert.deepStrictEqual(out.skipped, [], 'a trade was skipped for want of a plan');
    assert.strictEqual(adapter.calls.plan >= 1, true, 'no plan was made');
    assert.ok(fs.existsSync(path.join(work, `${trade}-plan.json`)),
      'the plan was not written to disk');
    assert.ok(out.images > 0, 'nothing was generated');
  });
});

/* ====================================================================== */

runAll().then(() => {
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`\n  ${passed} passed, ${failed} failed\n`);
  process.exit(failed ? 1 : 0);
});
