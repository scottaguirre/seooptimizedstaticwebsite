// tools/trade-images.js
//
// Eighty photographs and twenty alt.json files for one new trade, without
// anybody opening an image editor.
//
//   node tools/trade-images.js "Roofing"                plan only, spends nothing
//   node tools/trade-images.js "Roofing" --go           plan and generate
//   node tools/trade-images.js "Roofing" --go --sets 3-5   only those sets
//   node tools/trade-images.js "Roofing" --sheet        rebuild the contact sheet
//
// WHY THIS EXISTS. Edwin, 21 November: *"for every new trade I add to the
// application I have to add the images which I have to get from chatgpt,
// resize them and organized them. That is consuming a lot of my time."*
//
// A trade needs SEVEN SETS of FOUR pictures each:
//
//     src/predefined-images/local-website-options/<trade>/set-N/
//         hero-1.webp .. hero-4.webp     1400x700
//         alt.json                       { cover, "1".."4" }
//
// Twenty-eight images and seven manifests, by hand, per trade — and that
// is before anybody writes the alt text.
//
//
// ⚠ IT DEFAULTS TO SPENDING NOTHING, AND THAT IS A FEATURE
//
// Without --go it writes the PLAN and stops. Twenty-eight image calls on a
// live account is real money, and the failure this guards against is not a
// crash — it is a loop with an off-by-one in it that bills for four hundred
// pictures of a plumber before anybody reads the console.
//
//     A TOOL THAT SPENDS MONEY BY DEFAULT IS A TOOL THAT SPENDS MONEY
//     THE FIRST TIME SOMEBODY RUNS IT TO SEE WHAT IT DOES.
//
// The plan is a JSON file. Read it, change the scenarios you do not like,
// run again with --go, and only the images named in it are made.
//
//
// ⚠ AND IT REPORTS REAL COST, BECAUSE NOBODY PUBLISHES A PER-IMAGE PRICE
//
// gpt-image-1 was retired on 23 October 2026. Its replacements are priced
// per TOKEN, and OpenAI's own pricing page points at a calculator for
// per-image figures rather than printing them. So this does not carry an
// estimate that would be wrong by the time anybody read it: it reads the
// `usage` field off the first response, prints what that image actually
// cost, and multiplies. After image one you know the bill for eighty.
//
//
// WHAT IS AUTOMATED AND WHAT IS NOT
//
//   the scenarios   a text model writes 28 of them, then they are CHECKED
//                   for collision. Seven sets that all show a man with a
//                   wrench under a sink is seven sites that look alike,
//                   which is the whole thing the twenty layouts exist to
//                   avoid. Same problem, same fix: compare, do not trust.
//   the pictures    one image call each.
//   the check       a vision pass per image: right trade, plausible
//                   photograph, no garbled text or hands. One retry, then
//                   it is listed rather than silently shipped.
//   the crop        sharp, to exactly 1400x700 webp, which is what every
//                   existing file in the tree is.
//   the words       a vision pass writes the alt text FROM THE FINISHED
//                   IMAGE, never from the prompt that asked for it. An
//                   image model does not always draw what it was told, and
//                   alt text written from the prompt describes the request
//                   rather than the picture — to exactly the people who
//                   cannot check.
//   the eyeball     a contact sheet of all twenty-eight, which is yours.
//                   No model is asked whether they look samey, because
//                   that is the judgement this is trying to buy you time
//                   for.
//
//
// ⚠ IT VERIFIES THE FOLDER IT WROTE IS THE FOLDER THE APP WILL READ
//
// On 31 October a lemon-law site went out with four broken hero images and
// everything else correct, because the wizard says "Lemon Law" and the
// folder is `lemon-law`, and the lookup lowercased instead of slugifying.
// Nothing threw.
//
//     A TOOL THAT WRITES PICTURES INTO A FOLDER NOBODY READS HAS DONE
//     THE EXPENSIVE HALF OF THE JOB AND NONE OF THE USEFUL HALF.
//
// So the last step calls the renderer's OWN completeSets() and heroSet()
// and asserts they find what was just written. Not a path comparison — the
// real functions.
//
//
// THE KEY NEVER COMES NEAR THIS FILE. It reads process.env.OPENAI_API_KEY
// at run time, on the machine that runs it. tools/ is in .rsync-exclude, so
// none of this deploys.

'use strict';

/* ⚠ THE .env IS LOADED HERE, LIKE EVERY OTHER TOOL IN THIS FOLDER.
 * github-check, github-link, github-push and github-try-create all open
 * with this line and this one did not, so a ten-trade run reported
 *
 *     OPENAI_API_KEY is not set
 *
 * ten times against a machine where the key was sitting in .env the whole
 * while. The variable name is the one the application already uses;
 * nothing new has to be added to the file. */
require('dotenv').config();

const fs = require('fs');
const path = require('path');

const sharp = require('sharp');

const { slugify } = require('../utils/slugify');
const { FOR_TRADE } = require('../utils/localOptions/tradeMarks');
const { HERO_COUNT } = require('../utils/localOptions/render/shape');
const {
  IMAGES_ROOT, completeSets, heroSet, tradeDir,
} = require('../utils/localOptions/render/heroes');

/* ---------------------------------------------------------------------- *
 * What a finished file looks like. Read off the existing tree rather than
 * invented: every hero in src/predefined-images is 1400x700 webp.
 * ---------------------------------------------------------------------- */

const WIDTH = 1400;
const HEIGHT = 700;

/**
 * How many sets a trade gets. Edwin, 21 November: seven.
 *
 * ⚠ NOT TWENTY, EVEN THOUGH THERE ARE TWENTY LAYOUTS, and the reason is
 * worth writing down because the arithmetic invites the mistake.
 *
 * designs.js pairs design N with set-N and runs to 20. A plumbing site on
 * design 12 therefore asks for set-12, which does not exist. That does NOT
 * break: available() in generate.js drops a set that is not complete, and
 * pickSet() then hash-picks from the sets that ARE there. The site gets
 * real photographs; it just shares them with another site on a different
 * layout.
 *
 *     SEVEN SETS DOES NOT COST YOU THIRTEEN LAYOUTS. IT COSTS YOU
 *     PHOTOGRAPH VARIETY ONCE YOU BUILD MORE THAN SEVEN OF A TRADE.
 *
 * That is a trade-off Edwin has made deliberately. If a trade ever needs
 * more, this number is the only thing to change.
 *
 * FOUR PER SET IS NOT A CHOICE THIS FILE MAKES. HERO_COUNT lives in
 * render/shape.js and is the page rotation — `index % HERO_COUNT` across
 * the eleven pages — so a fifth photograph here would be a file no page
 * ever shows.
 */
const SETS = 7;

/** Where plans and raw generations live. Never inside the images tree. */
const WORK_ROOT = path.join(__dirname, '..', 'builds', 'trade-images');

/* ---------------------------------------------------------------------- *
 * The scenario grid
 *
 * ⚠ THE POINT OF A GRID RATHER THAN EIGHTY FREE PROMPTS. Asked for eighty
 * photographs of a roofer, a model returns eighty men on eighty roofs. The
 * grid forces the axes apart: where it is, what is being done, who is in
 * it, and what the light is doing. Two scenarios that agree on all four are
 * a collision and one of them is rewritten.
 * ---------------------------------------------------------------------- */

const AXES = ['place', 'task', 'subject', 'light'];

/** A scenario's identity for collision purposes. */
function signatureOf(scene) {
  return AXES.map(axis => String(scene[axis] || '').trim().toLowerCase()).join('|');
}

/**
 * Every pair of scenarios that share all four axes.
 *
 * RETURNS THE PAIRS, NOT A BOOLEAN. "Some of these are the same" is not
 * something anybody can act on.
 */
function collisionsIn(scenes = []) {
  const seen = new Map();
  const clashes = [];

  scenes.forEach((scene, i) => {
    const key = signatureOf(scene);

    if (seen.has(key)) clashes.push([seen.get(key), i, key]);
    else seen.set(key, i);
  });

  return clashes;
}

/**
 * How alike two sets are, 0 to 1, counting axis values they share.
 *
 * A SET IS WHAT ONE SITE SHOWS. Two sets that share three of their four
 * places and three of their four tasks are two sites a visitor would call
 * the same, even though no single scenario collided.
 */
function setOverlap(a = [], b = []) {
  const values = scenes => new Set(scenes.flatMap(s => AXES.map(x => `${x}:${s[x]}`)));
  const left = values(a);
  const right = values(b);
  let shared = 0;

  for (const v of left) if (right.has(v)) shared += 1;

  return shared / Math.max(left.size, 1);
}

/* ---------------------------------------------------------------------- *
 * The model adapter
 *
 * ONE OBJECT, THREE METHODS, AND THE REST OF THIS FILE NEVER IMPORTS
 * openai. That is what lets the deterministic nine tenths of this tool be
 * tested with fixtures and no network and no key — see
 * test-trade-images.js, which passes fakes in here.
 * ---------------------------------------------------------------------- */

/** The live one. Built lazily so --dry-run needs no key at all. */
function openAiAdapter({ model = 'gpt-image-2.5-sunburst', textModel = 'gpt-5.1' } = {}) {
  let client = null;

  const clientFor = () => {
    if (client) return client;

    const key = process.env.OPENAI_API_KEY;

    if (!key) {
      throw new Error('OPENAI_API_KEY is not set. It belongs in the .env at '
        + 'the root of this project, which is where the application reads '
        + 'it from too. This tool never stores it.');
    }

    /* REQUIRED HERE, NOT AT THE TOP. A missing dependency should not stop
     * somebody printing a plan. */
    const OpenAI = require('openai');

    client = new OpenAI({ apiKey: key });

    return client;
  };

  return {
    /** The 80 scenarios, as JSON. */
    async plan({ trade, sets, perSet, prompt }) {
      const res = await clientFor().responses.create({
        model: textModel,
        /* A CALLER MAY SUPPLY ITS OWN. The rewrite of a single failed
         * scenario is a different question from "plan a trade", and
         * squeezing both through planPrompt() would make that function
         * answer two. */
        input: prompt || planPrompt({ trade, sets, perSet }),
      });

      return { text: res.output_text, usage: res.usage || null };
    },

    /** One photograph. Returns a Buffer and whatever usage came back. */
    async image({ prompt, size = '1536x1024' }) {
      const res = await clientFor().images.generate({
        model, prompt, size, n: 1,
      });

      const b64 = res.data && res.data[0] && res.data[0].b64_json;

      if (!b64) throw new Error('the image response carried no image');

      return { buffer: Buffer.from(b64, 'base64'), usage: res.usage || null };
    },

    /** Look at a finished image and answer in JSON. */
    async look({ file, prompt }) {
      const b64 = fs.readFileSync(file).toString('base64');

      const res = await clientFor().responses.create({
        model: textModel,
        input: [{
          role: 'user',
          content: [
            { type: 'input_text', text: prompt },
            { type: 'input_image', image_url: `data:image/webp;base64,${b64}` },
          ],
        }],
      });

      return { text: res.output_text, usage: res.usage || null };
    },
  };
}

/* ---------------------------------------------------------------------- *
 * Prompts
 * ---------------------------------------------------------------------- */

function planPrompt({ trade, sets, perSet }) {
  return [
    `Plan ${sets * perSet} photographs of work in the "${trade}" trade, `,
    `as ${sets} sets of ${perSet}.`,
    '',
    'EACH SET IS ONE WEBSITE for one business in that trade. The four ',
    'photographs in a set appear on one site together, so they should ',
    'cover different moments of the same kind of work rather than four ',
    'versions of one shot.',
    '',
    '⚠ NO TWO SETS MAY LOOK LIKE EACH OTHER. Twenty different businesses ',
    'use these twenty sets. If two sets share their places and their ',
    'tasks, two real websites look like copies.',
    '',
    'Return JSON only, no prose, shaped:',
    '',
    '{"sets":[{"set":1,"scenes":[',
    '  {"place":"...","task":"...","subject":"...","light":"...",',
    '   "prompt":"..."}, ... four of them ]}, ... ]}',
    '',
    'place    where it is, specifically. A room, a part of a building, ',
    '         outdoors somewhere nameable.',
    'task     what is being done at that instant, in the words of the ',
    '         trade. Never "working".',
    'subject  who or what the frame is on. Some frames should have no ',
    '         person in them at all.',
    'light    the light, which is what stops twenty sets looking alike ',
    '         more than anything else.',
    'prompt   the full instruction for the image model: a photograph, ',
    '         landscape, realistic, no text anywhere in the picture, no ',
    '         logos, no brand names, no readable signage.',
    '',
    'RULES FOR EVERY PROMPT:',
    '- A real photograph, not an illustration or a render.',
    '- NO TEXT, LETTERING, SIGNAGE OR LOGOS anywhere in the frame. Image ',
    '  models produce garbled text and a customer notices it first.',
    '- No faces in close-up. Hands at work are fine; hands holding tools ',
    '  near the centre of frame are where these models fail, so prefer ',
    '  mid-shots.',
    '- Nothing unsafe or against code for the trade. These go on the ',
    '  websites of real businesses.',
    '- No recognisable real person, brand, or place.',
  ].join('\n');
}

/**
 * ⚠ THIS GATE WAS TOO STRICT AND REJECTED MOST OF WHAT IT WAS SHOWN.
 *
 * The first version said reject "any text, lettering, signage or a logo
 * visible, even partly, even blurred", and ended "Be strict." Edwin, 21
 * November, part way through a run: *"the majority are failing."*
 *
 *     EVERY REAL PHOTOGRAPH OF A TRADE HAS LETTERING IN IT. A label on
 *     a tool, a box in the background, a moulding mark on a pipe. A
 *     rule against all of it rejects the photographs that look most
 *     like photographs.
 *
 * What actually harms a customer's page is READABLE text — a garbled
 * word, an invented brand, a sign a visitor can try to read and find is
 * nonsense. Illegible marks at the edge of frame are what real
 * photography looks like, and the models produce them constantly.
 *
 * SO THE TEST IS NOW LEGIBILITY, NOT PRESENCE. And the hand rule is
 * narrowed the same way: clearly deformed, not merely partly hidden.
 *
 *     A GATE THAT REFUSES MOST GOOD WORK COSTS MORE THAN NO GATE. IT
 *     PAYS TWICE FOR EVERY IMAGE AND THEN THROWS IT AWAY.
 */
function qaPrompt(trade) {
  return [
    `This photograph is going on the website of a ${trade} business.`,
    '',
    'Answer JSON only: {"ok":true|false,"why":"..."}',
    '',
    'Say false ONLY if one of these is clearly true:',
    '- it does not show this trade, or shows a different one',
    '- there is READABLE text or a recognisable brand logo: a word, a ',
    '  sign or a label a viewer could actually read. Illegible marks, ',
    '  blurred lettering at the edge of frame, and unreadable labels on ',
    '  tools or packaging are FINE and are what real photographs have',
    '- a hand or a tool is obviously deformed: a wrong number of ',
    '  fingers, a melted or fused shape. A hand partly out of frame or ',
    '  behind something is fine',
    '- it is plainly an illustration, a 3D render or a cartoon',
    '- somebody is doing something plainly unsafe',
    '',
    'Otherwise say true. This is a stock photograph for a trade website, ',
    'not a composition being judged. If the work in it is right and ',
    'nothing is deformed or readable, it passes.',
  ].join('\n');
}

/**
 * Ask for a DIFFERENT scenario for a slot that failed.
 *
 * ⚠ RETRYING AN IDENTICAL PROMPT IS NOT A RETRY. The first version of
 * this tool generated twice from the same prompt and called it a retry:
 * same model, same words, so largely the same picture and the same
 * refusal. It paid twice to fail once.
 *
 * THE OTHER SCENES OF THE SET ARE GIVEN AS CONTEXT, because the four
 * photographs of a set are four moments of ONE job. A replacement
 * invented without them is a fifth unrelated shot, and the set stops
 * telling a story.
 */
function extendPlanPrompt({ trade, sets, existing }) {
  return [
    `Plan ${sets.length * 4} more photographs of work in the "${trade}" `,
    `trade, as ${sets.length} sets of four.`,
    '',
    'THERE ARE ALREADY SETS FOR THIS TRADE and the new ones must not ',
    'resemble any of them:',
    ...existing.map(s => `  set-${s.set}: `
      + (s.scenes || []).map(x => x.task).join('; ')),
    '',
    'EACH SET IS ONE WEBSITE for one business. The four photographs in a ',
    'set appear on one site together, so they should cover different ',
    'moments of the same job rather than four versions of one shot.',
    '',
    'Return JSON only, no prose, shaped:',
    '{"sets":[{"scenes":[',
    '  {"place":"...","task":"...","subject":"...","light":"...",',
    '   "prompt":"..."}, ... four of them ]}, ... ]}',
    '',
    'RULES FOR EVERY PROMPT:',
    '- a real photograph, not an illustration or a render',
    '- no readable text, signage, logos or brand names in frame',
    '- unmistakably this trade and nothing adjacent to it',
    '- nothing unsafe, and nothing against code for the trade',
    '- no recognisable real person, brand or place',
  ].join('\n');
}

function redoSetPrompt({ trade, set, otherSets, why }) {
  return [
    `A whole set of four photographs for a ${trade} website is wrong and `,
    'has to be planned again from scratch.',
    '',
    why ? `WHAT WENT WRONG: ${why}` : '',
    '',
    '⚠ THE WHOLE SET IS OFF, NOT ONE FRAME OF IT. Do not keep the job, ',
    'the location or the subject it had. Choose a different kind of ',
    `${trade} job entirely.`,
    '',
    'THE OTHER SETS, which this one must not resemble:',
    ...otherSets.map(s => `  set-${s.set}: `
      + (s.scenes || []).map(x => x.task).join('; ')),
    '',
    'Write four scenarios: four moments of ONE job, at one location, ',
    'that together read as one business doing one piece of work.',
    '',
    'RULES FOR EVERY PROMPT:',
    '- unmistakably this trade and nothing adjacent to it',
    '- a real photograph, not an illustration or a render',
    '- no readable text, signage, logos or brand names in frame',
    '- nothing unsafe, and nothing against code for the trade',
    '- no recognisable real person, brand or place',
    '',
    'Answer JSON only, exactly this shape:',
    `{"set":${set},"scenes":[`,
    '  {"place":"...","task":"...","subject":"...","light":"...","prompt":"..."},',
    '  ... four of them ]}',
  ].filter(Boolean).join('\n');
}

function replanPrompt({ trade, scene, others, why }) {
  return [
    `A photograph for a ${trade} website could not be generated from this `,
    'instruction, or the result was rejected.',
    '',
    `THE INSTRUCTION THAT FAILED: ${scene.prompt}`,
    why ? `WHY IT WAS REJECTED: ${why}` : 'NO REASON WAS RECORDED.',
    '',
    'THE OTHER PHOTOGRAPHS IN THIS SET, which all show the same job and ',
    'must still hang together with the replacement:',
    ...others.map(o => `  - ${o.place} | ${o.task} | ${o.subject}`),
    '',
    'Write a DIFFERENT scenario for the failed slot. It must:',
    '- show the same job at the same location as the others',
    '- be a genuinely different moment, angle or subject from BOTH the ',
    '  failed instruction and the other three',
    '- avoid whatever caused the rejection. If text was the problem, ',
    '  choose a framing with no signage, packaging or labelled tools in ',
    '  it at all. If hands were the problem, frame wider so no hand is ',
    '  near the centre',
    '- be a real photograph: no illustration, no render',
    '',
    'Answer JSON only, exactly this shape:',
    '{"place":"...","task":"...","subject":"...","light":"...","prompt":"..."}',
  ].join('\n');
}

function altPrompt(trade, examples) {
  return [
    `Write the alt text for this photograph on a ${trade} website.`,
    '',
    'DESCRIBE WHAT IS IN THE PICTURE. Not what it is for, not how it ',
    'feels, not the business. Somebody who cannot see it should know what ',
    'is in the frame.',
    '',
    'One sentence. No full stop at the end. No "image of" or "photo of".',
    '',
    'Match the register of these, which are real alt texts from this ',
    'application:',
    '',
    ...examples.map(e => `  ${e}`),
    '',
    'Answer JSON only: {"alt":"..."}',
  ].join('\n');
}

/**
 * Three real alt texts, read off the tree, as the style anchor.
 *
 * READ RATHER THAN PASTED. The register of these files is a thing Edwin
 * set; a copy in this file is a second version of it that goes stale the
 * first time he rewrites one.
 */
function styleExamples(root = IMAGES_ROOT, limit = 3) {
  const found = [];

  let trades = [];

  try {
    trades = fs.readdirSync(root, { withFileTypes: true })
      .filter(e => e.isDirectory()).map(e => e.name).sort();
  } catch (err) {
    return found;
  }

  for (const trade of trades) {
    if (found.length >= limit) break;

    const file = path.join(root, trade, 'set-1', 'alt.json');

    try {
      const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));

      if (manifest['1']) found.push(manifest['1']);
    } catch (err) { /* a trade without a set-1 is not an error here */ }
  }

  return found;
}

/* ---------------------------------------------------------------------- *
 * The deterministic half: crop, write, verify
 * ---------------------------------------------------------------------- */

/**
 * Whatever came back -> exactly what the tree holds.
 *
 * COVER, NOT CONTAIN. A 1536x1024 generation is 3:2 and the target is 2:1,
 * so something has to go. Letterboxing would put grey bars on a hero band.
 */
async function toHero(buffer, file) {
  await sharp(buffer)
    .resize(WIDTH, HEIGHT, { fit: 'cover', position: 'attention' })
    .webp({ quality: 82 })
    .toFile(file);

  return assertSize(file);
}

/**
 * What is ON DISK is the right size and the right format.
 *
 * ⚠ A SEPARATE FUNCTION BECAUSE A CHECK NO TEST CAN REACH IS DECORATION.
 * This lived inside toHero() as three lines, and a mutation run deleting
 * it left the whole suite green — because sharp always does resize
 * correctly, so nothing could produce the failure the guard was for.
 *
 *     AN ASSERTION THAT CANNOT FAIL IN A TEST IS AN ASSERTION NOBODY
 *     HAS CHECKED THE SENSE OF.
 *
 * Pulled out, it can be pointed at a file of the wrong size and proved to
 * fire. What it guards against is real: a future resize chain that drops
 * the dimensions, a pipeline that writes png while the tree holds webp,
 * and a zero-byte file, which is still a file on disk.
 */
async function assertSize(file, width = WIDTH, height = HEIGHT) {
  const meta = await sharp(file).metadata();

  if (meta.width !== width || meta.height !== height) {
    throw new Error(`${file} came out ${meta.width}x${meta.height}, not ${width}x${height}`);
  }

  if ('webp' !== meta.format) {
    throw new Error(`${file} came out ${meta.format}, and the tree holds webp`);
  }

  return meta;
}

/**
 * The manifest, in the shape heroes.js reads.
 *
 * KEYS ARE STRINGS "1".."4" AND cover IS A NUMBER. That is what every
 * existing alt.json does and what coverFor() expects.
 */
function manifestOf({ alts, cover }) {
  const out = { cover };

  alts.forEach((alt, i) => { out[String(i + 1)] = alt; });

  return out;
}

/**
 * ⚠ THE STEP THAT WOULD HAVE CAUGHT THE LEMON-LAW BUG.
 *
 * Asks the renderer's OWN functions whether the sets just written exist
 * and are readable. A path comparison here would agree with itself; these
 * are the functions the build calls.
 */
function verify(trade, root = IMAGES_ROOT) {
  const slug = slugify(trade);
  const problems = [];

  const dir = tradeDir(slug, root);

  if (!fs.existsSync(dir)) {
    problems.push(`tradeDir() points at ${dir}, which does not exist`);

    return { slug, dir, sets: [], problems };
  }

  const sets = completeSets(slug, root);

  if (!sets.length) problems.push('completeSets() found no complete set');

  for (const set of sets) {
    /* ⚠ AN OPTIONS OBJECT, NOT POSITIONAL ARGUMENTS. heroSet() is
     * heroSet(trade, { root, set }) while altFor(), coverFor() and
     * completeSets() beside it are all (trade, root, set). Passing root
     * positionally here does not throw: the options object is a string,
     * `root` falls back to its default, and every lookup reads the REAL
     * images tree instead of the one just written.
     *
     *     A WRONG ARGUMENT THAT DEFAULTS CLEANLY IS A TEST THAT PASSES
     *     AGAINST SOMEBODY ELSE'S DATA.
     *
     * Caught by test-trade-images.js on its first run, which is the whole
     * reason this verification calls the renderer's functions rather than
     * comparing paths. */
    const picked = heroSet(slug, { root, set });

    if (!picked || !picked.files) {
      problems.push(`heroSet() returned nothing for ${set}`);
      continue;
    }

    for (let n = 1; n <= HERO_COUNT; n += 1) {
      if (!picked.alt || !picked.alt[n]) problems.push(`${set}: hero ${n} has no alt text`);
    }

    if (!picked.cover || picked.cover < 1 || picked.cover > HERO_COUNT) {
      problems.push(`${set}: cover is ${picked.cover}`);
    }
  }

  /* AND THE TRADE AS A HUMAN TYPES IT, NOT ONLY THE SLUG. This is the
   * actual lemon-law failure: the folder was right and the lookup was
   * given "Lemon Law". */
  if (trade !== slug && !completeSets(trade, root).length) {
    problems.push(`the app finds nothing when given "${trade}" rather than "${slug}"`);
  }

  return { slug, dir, sets, problems };
}

/** All of a trade's finished heroes as one sheet, for a human to judge. */
async function contactSheet(trade, root = IMAGES_ROOT, out) {
  const slug = slugify(trade);
  const sets = completeSets(slug, root);

  if (!sets.length) return null;

  const cell = { w: 280, h: 140 };
  const cols = HERO_COUNT;
  const rows = sets.length;

  const tiles = [];
  const bad = [];

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const file = path.join(root, slug, sets[r], `hero-${c + 1}.webp`);

      if (!fs.existsSync(file)) continue;

      /* ⚠ A TILE THAT WILL NOT DECODE IS SKIPPED, NOT THROWN.
       *
       * This runs at the END of a run, after every image is paid for.
       * One truncated or half-written file — a run killed mid-write, a
       * placeholder somebody dropped in by hand — and sharp throws
       * "unsupported image format", which took the whole run's report
       * with it: no verify, no cost line, no sheet, after an hour of
       * generation that all succeeded.
       *
       *     THE LAST STEP OF A LONG RUN IS THE WORST PLACE TO BE
       *     STRICT. */
      try {
        tiles.push({
          input: await sharp(file).resize(cell.w, cell.h).toBuffer(),
          left: c * (cell.w + 6) + 6,
          top: r * (cell.h + 6) + 6,
        });
      } catch (err) {
        bad.push(`${sets[r]}/hero-${c + 1}.webp: ${err.message}`);
      }
    }
  }

  const file = out || path.join(WORK_ROOT, `${slug}-contact-sheet.png`);

  fs.mkdirSync(path.dirname(file), { recursive: true });

  await sharp({
    create: {
      width: cols * (cell.w + 6) + 6,
      height: rows * (cell.h + 6) + 6,
      channels: 3,
      background: { r: 32, g: 32, b: 32 },
    },
  }).composite(tiles).png().toFile(file);

  if (bad.length) {
    console.log(`⚠ ${bad.length} file(s) would not open and are blank on the sheet:`);
    for (const b of bad) console.log(`    ${b}`);
  }

  return file;
}

/* ---------------------------------------------------------------------- *
 * Cost, read rather than guessed
 * ---------------------------------------------------------------------- */

/**
 * What the run has actually cost so far.
 *
 * ⚠ NO PRICE TABLE IN THIS FILE. gpt-image-1 was retired on 23 October
 * 2026 and its replacements are billed per token, with OpenAI's pricing
 * page pointing at a calculator rather than printing a per-image figure. A
 * hard-coded rate here would be a number that looks authoritative and is
 * wrong, which is worse than no number.
 *
 * So this totals the TOKENS the API reported and leaves the arithmetic to
 * whoever knows the current rate — and prints the first image's usage
 * immediately, so eighty are never bought on an assumption.
 */
function tally() {
  const total = { images: 0, inputTokens: 0, outputTokens: 0, calls: 0 };

  return {
    add(usage, { image = false } = {}) {
      total.calls += 1;

      if (image) total.images += 1;

      if (!usage) return;

      total.inputTokens += usage.input_tokens || 0;
      total.outputTokens += usage.output_tokens || 0;
    },
    get() { return { ...total }; },
    line() {
      return `${total.calls} calls, ${total.images} images, `
        + `${total.inputTokens} input tokens, ${total.outputTokens} output tokens`;
    },
  };
}

/* ---------------------------------------------------------------------- *
 * The run
 * ---------------------------------------------------------------------- */

function parseSets(spec, max = SETS) {
  if (!spec) return Array.from({ length: max }, (_, i) => i + 1);

  const out = new Set();

  for (const part of String(spec).split(',')) {
    const range = part.trim().match(/^(\d+)\s*-\s*(\d+)$/);

    if (range) {
      for (let n = Number(range[1]); n <= Number(range[2]); n += 1) out.add(n);
      continue;
    }

    const one = Number(part.trim());

    if (Number.isInteger(one)) out.add(one);
  }

  return [...out].filter(n => n >= 1 && n <= max).sort((a, b) => a - b);
}

/**
 * ⚠ RESUMABLE, BECAUSE A LONG RUN IS A RUN A NETWORK CAN END.
 *
 * A second run skips what is already on disk at the right size, so a run
 * that dies at image twenty costs eight images, not twenty-eight.
 */
function alreadyDone(file) {
  try {
    return fs.statSync(file).size > 0;
  } catch (err) {
    return false;
  }
}

async function run({
  trade,
  sets: setSpec,
  go = false,
  redo = false,
  jobs = 4,
  adapter,
  root = IMAGES_ROOT,
  work = WORK_ROOT,
  log = console.log,
} = {}) {
  if (!trade) throw new Error('a trade is required');

  const slug = slugify(trade);
  const wanted = parseSets(setSpec);
  const costs = tally();

  fs.mkdirSync(work, { recursive: true });

  const planFile = path.join(work, `${slug}-plan.json`);

  /* ---- the plan ---- */
  let plan;

  if (fs.existsSync(planFile)) {
    plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
    log(`plan: reusing ${planFile}`);
  } else {
    /* ⚠ ALWAYS THE WHOLE TRADE, EVEN WHEN ONLY SOME SETS ARE WANTED.
     *
     * Asking for just the wanted sets is what broke roofing: it needed
     * sets 4..7, the model returned sets numbered 1..4, the generation
     * loop filtered on the numbers asked for, and one set of four
     * matched. Four images of sixteen, reported as a clean run.
     *
     *     A PLAN IS A PROPERTY OF THE TRADE, NOT OF THE RUN THAT
     *     HAPPENED TO CREATE IT.
     *
     * Planning all seven costs one text call, numbers the sets the way
     * every other part of this tool expects, and leaves a plan file the
     * next run can use for any set rather than only the ones somebody
     * asked for first. */
    log(`plan: asking for ${SETS * HERO_COUNT} scenarios for "${trade}"`);

    const { text, usage } = await adapter.plan({
      trade, sets: SETS, perSet: HERO_COUNT,
    });

    costs.add(usage);
    plan = JSON.parse(stripFence(text));

    /* AND NUMBERED 1..SETS WHATEVER THE MODEL CALLED THEM. It is asked
     * for a "set" field and usually obliges, but a plan whose numbering
     * disagrees with the folders on disk is the roofing fault again by
     * another route. */
    (plan.sets || []).forEach((entry, i) => { entry.set = i + 1; });

    plan.sets = (plan.sets || []).slice(0, SETS);

    fs.writeFileSync(planFile, JSON.stringify(plan, null, 2));
    log(`plan: written to ${planFile} (sets ${plan.sets.map(x => x.set).join(',')})`);
  }

  /* ---- the plan is checked before a penny is spent ---- */
  const flat = (plan.sets || []).flatMap(s => s.scenes || []);
  const clashes = collisionsIn(flat);

  if (clashes.length) {
    log(`\n⚠ ${clashes.length} scenarios are identical on all four axes:`);
    for (const [a, b, key] of clashes.slice(0, 10)) log(`    ${a} and ${b}: ${key}`);
    log('  Edit the plan and run again.\n');
  }

  const alike = [];

  for (let i = 0; i < (plan.sets || []).length; i += 1) {
    for (let j = i + 1; j < plan.sets.length; j += 1) {
      const score = setOverlap(plan.sets[i].scenes, plan.sets[j].scenes);

      if (score >= 0.5) alike.push([plan.sets[i].set, plan.sets[j].set, score]);
    }
  }

  if (alike.length) {
    log(`⚠ ${alike.length} pairs of SETS overlap by half or more:`);
    for (const [a, b, s] of alike.slice(0, 10)) {
      log(`    set-${a} and set-${b}: ${(s * 100).toFixed(0)}%`);
    }
    log('  Those are two websites that will look like each other.\n');
  }

  if (!go) {
    log(`\nPLAN ONLY. Nothing was generated and nothing was spent.`);
    log(`Read ${planFile}, then run again with --go.`);

    return { plan, planFile, generated: 0, costs: costs.get(), verified: null };
  }

  /* ---- a whole set that was wrong ---- */
  /* ⚠ A REWRITE FIXES ONE FRAME. IT CANNOT FIX ONE SET.
   *
   * replanPrompt() tells the model to keep the job and the location of
   * the other three, which is right when one frame drifted and wrong
   * when the set itself is off-brief. Fencing's set-5 came back as
   * rooftop railings on a high-rise; the checker refused it twice and
   * the rewrite refused it the same way, because the rewrite was
   * anchored to the very scenes that were wrong.
   *
   *     A REPLACEMENT THAT MUST MATCH ITS NEIGHBOURS INHERITS THEIR
   *     MISTAKE.
   *
   * --redo drops the set's scenarios entirely and asks for four new
   * ones, shown the OTHER sets so it does not land on one of them. */
  if (redo) {
    for (const entry of plan.sets || []) {
      if (!wanted.includes(entry.set)) continue;

      const why = (readRejects(work, slug) || [])
        .filter(r => r.set === entry.set).map(r => r.why).join(' | ');

      log(`set-${entry.set}: planning four new scenarios`);

      const fresh = await adapter.plan({
        trade,
        sets: 1,
        perSet: HERO_COUNT,
        prompt: redoSetPrompt({
          trade,
          set: entry.set,
          otherSets: (plan.sets || []).filter(s => s.set !== entry.set),
          why,
        }),
      });

      costs.add(fresh.usage);

      try {
        const parsed = JSON.parse(stripFence(fresh.text));

        entry.scenes = parsed.scenes || parsed;
        fs.writeFileSync(planFile, JSON.stringify(plan, null, 2));
      } catch (err) {
        log(`set-${entry.set}: could not re-plan (${err.message})`);
        continue;
      }

      /* AND THE OLD PICTURES GO, or the run skips them as "already
       * there" and the new scenarios are never used. */
      const dir = path.join(root, slug, `set-${entry.set}`);

      for (let h = 1; h <= HERO_COUNT; h += 1) {
        fs.rmSync(path.join(dir, `hero-${h}.webp`), { force: true });
      }
    }
  }

  /* ---- the pictures ---- */
  const examples = styleExamples(root);
  const rejects = [];
  let made = 0;

  /* ⚠ SEVERAL AT ONCE, BECAUSE THE WALL CLOCK IS THE COMPLAINT.
   *
   * Every image is three round trips — generate, check, caption — and
   * each is seconds of waiting on a server, not work this machine is
   * doing. Two hundred and sixty of them in single file is an hour of a
   * laptop sitting idle.
   *
   *     THE BOTTLENECK IS LATENCY, NOT THE CPU, AND LATENCY IS THE ONE
   *     THING CONCURRENCY ACTUALLY FIXES.
   *
   * The jobs are independent: different files, different scenarios. The
   * one shared thing is the plan file, which a rewrite updates — writes
   * of it are whole-file and last-one-wins, which is correct here
   * because each write carries every rewrite so far.
   *
   * FOUR BY DEFAULT. Higher hits the rate limit and the errors cost
   * more time than the parallelism saves. */
  const failures = [];

  /* ⚠ A PLAN THAT IS SHORT OF THE SETS ASKED FOR IS EXTENDED, NOT
   * REFUSED.
   *
   * Roofing's plan on disk held sets 1, 2 and 3 — written by an earlier
   * version of this tool, before plans covered the whole trade. Asked
   * for sets 4 to 7 it reported four times that the plan had no
   * scenarios, and generated nothing. Correct, and useless: the fix for
   * the numbering fault only applied when a plan was CREATED, so every
   * plan already on disk stayed short.
   *
   *     A REPAIR THAT ONLY HELPS NEW DATA LEAVES EVERY EXISTING USER
   *     EXACTLY WHERE THEY WERE.
   *
   * The existing sets are shown to the model so the new ones do not
   * repeat them, and the numbers come from what was asked for. */
  const have = new Set((plan.sets || []).map(e => e.set));
  const short = wanted.filter(n => !have.has(n));

  /* `go &&` IS BELT-AND-BRACES AND A MUTANT PROVED IT. A plan-only run
   * has already returned, further up, so this condition cannot be false
   * here today — removing it changes nothing and the suite stays green.
   * It is kept because the early return is the kind of thing that moves,
   * and an extend that silently spends a call on a dry run would be a
   * quiet charge nobody asked for. The test for it passes on the early
   * return, not on this line; said here so neither is mistaken for the
   * other. */
  if (go && short.length) {
    log(`plan: ${short.length} set(s) missing from the plan — asking for them`);

    const more = await adapter.plan({
      trade,
      sets: short.length,
      perSet: HERO_COUNT,
      prompt: extendPlanPrompt({ trade, sets: short, existing: plan.sets || [] }),
    });

    costs.add(more.usage);

    try {
      const parsed = JSON.parse(stripFence(more.text));
      const fresh = (parsed.sets || []).slice(0, short.length);

      fresh.forEach((entry, i) => { entry.set = short[i]; });

      plan.sets = [...(plan.sets || []), ...fresh]
        .sort((a, b) => a.set - b.set);

      fs.writeFileSync(planFile, JSON.stringify(plan, null, 2));
      log(`plan: extended to sets ${plan.sets.map(x => x.set).join(',')}`);
    } catch (err) {
      log(`plan: could not extend (${err.message})`);
    }
  }

  /* ⚠ A WANTED SET WITH NO ENTRY IN THE PLAN IS SAID OUT LOUD. This is
   * the second half of the renumbering fault above: if the plan and the
   * request ever disagree again, for any reason, the run must not
   * quietly do less than it was asked. */
  const planned = new Set((plan.sets || []).map(e => e.set));

  for (const n of wanted) {
    if (!planned.has(n)) {
      failures.push(`set-${n}: the plan has no scenarios for it`);
      log(`set-${n}: NOT IN THE PLAN — nothing will be generated for it`);
    }
  }

  const queue = [];

  for (const entry of plan.sets || []) {
    if (!wanted.includes(entry.set)) continue;

    fs.mkdirSync(path.join(root, slug, `set-${entry.set}`), { recursive: true });

    for (let n = 0; n < HERO_COUNT; n += 1) queue.push({ entry, n });
  }

  async function pool(items, size, worker) {
    const running = new Set();

    for (const item of items) {
      const task = worker(item).finally(() => running.delete(task));

      running.add(task);

      if (running.size >= size) await Promise.race(running);
    }

    await Promise.all(running);
  }

  const captions = new Map();

  await pool(queue, Math.max(1, Number(jobs) || 4), async ({ entry, n }) => {
    const dir = path.join(root, slug, `set-${entry.set}`);
    const alts = captions.get(entry.set) || new Array(HERO_COUNT).fill('');

    captions.set(entry.set, alts);

    {
      const scene = (entry.scenes || [])[n];
      const file = path.join(dir, `hero-${n + 1}.webp`);

      if (!scene) {
        failures.push(`set-${entry.set} hero-${n + 1}: no scenario in the plan`);

        return;
      }

      if (alreadyDone(file)) {
        log(`set-${entry.set} hero-${n + 1}: already there, skipping`);
      } else {
        let ok = false;
        let attempt = 0;
        let using = scene;

        /* ⚠ TWO ATTEMPTS, AND THE SECOND USES A DIFFERENT SCENARIO.
         *
         * The first version generated twice from the SAME prompt and
         * called it a retry. Same model, same words, so largely the same
         * picture and the same refusal — it paid twice to fail once.
         * Edwin, part way through a run: "the majority are failing."
         *
         *     A RETRY THAT CHANGES NOTHING IS A SECOND INVOICE.
         *
         * Now a rejection buys a rewrite: the model is told what failed
         * and why, shown the other three scenes so the set still hangs
         * together, and asked for a different moment. The rewrite is
         * saved into the plan, so a later run starts from the scenario
         * that worked rather than the one that did not.
         *
         * STILL CAPPED AT TWO. A loop that keeps paying until a model
         * agrees with itself has no upper bound on the bill. */
        while (attempt < 2 && !ok) {
          attempt += 1;

          const { buffer, usage } = await adapter.image({ prompt: using.prompt });

          costs.add(usage, { image: true });

          if (1 === costs.get().images) {
            log(`\n  first image usage: ${JSON.stringify(usage)}`);
            log(`  multiply by ${wanted.length * HERO_COUNT} for this run. `
              + 'Stop now if that is wrong.\n');
          }

          await toHero(buffer, file);

          const seen = await adapter.look({ file, prompt: qaPrompt(trade) });

          costs.add(seen.usage);

          const verdict = JSON.parse(stripFence(seen.text));

          ok = Boolean(verdict.ok);

          if (ok) break;

          log(`set-${entry.set} hero-${n + 1}: rejected (${verdict.why})`);
          fs.rmSync(file, { force: true });

          /* RECORDED, BECAUSE A REASON PRINTED TO A TERMINAL IS A REASON
           * NOBODY HAS TOMORROW. --holes reads this back. */
          rejects.push({
            set: entry.set, hero: n + 1, why: verdict.why, prompt: using.prompt,
          });

          /* ⚠ THIS IS NOT THE CAP, AND IT IS NOT REDUNDANT WITH IT.
           * The while above bounds how many IMAGES are bought. This
           * bounds how many REWRITES are: on the last attempt there is
           * no third generation coming, so asking the model to rewrite
           * the scenario buys a sentence nothing will ever use.
           *
           * A mutation run showed the two look like duplication —
           * lifting either one alone leaves the other holding — so the
           * reason each exists is written here rather than discovered
           * by whoever deletes one. */
          if (attempt >= 2) break;

          const rewrite = await adapter.plan({
            trade,
            sets: 1,
            perSet: 1,
            prompt: replanPrompt({
              trade,
              scene: using,
              others: (entry.scenes || []).filter((_, i) => i !== n),
              why: verdict.why,
            }),
          });

          costs.add(rewrite.usage);

          try {
            using = JSON.parse(stripFence(rewrite.text));

            /* SAVED INTO THE PLAN. The next run should start from the
             * scenario that worked, not the one that did not. */
            entry.scenes[n] = using;
            fs.writeFileSync(planFile, JSON.stringify(plan, null, 2));
            log(`set-${entry.set} hero-${n + 1}: rewritten — ${using.task}`);
          } catch (err) {
            log(`set-${entry.set} hero-${n + 1}: could not rewrite (${err.message})`);
            break;
          }
        }

        if (!ok) {
          failures.push(`set-${entry.set} hero-${n + 1}: failed the look twice`);

          return;
        }

        made += 1;
        log(`set-${entry.set} hero-${n + 1}: ok`);
      }

      /* THE WORDS COME FROM THE FINISHED FILE, never from scene.prompt. */
      const said = await adapter.look({ file, prompt: altPrompt(trade, examples) });

      costs.add(said.usage);

      /* ⚠ BY INDEX, NOT push(). These finish out of order now, so a push
       * would caption hero-3 as hero-1 — alt text describing the wrong
       * photograph, to exactly the people who cannot check it. */
      alts[n] = JSON.parse(stripFence(said.text)).alt || '';
    }
  });

  /* THE MANIFESTS, ONCE EVERY IMAGE OF A SET IS IN. Written here rather
   * than inside the pool because a set is only finished when its four
   * are, and four workers racing to write one file is how a manifest
   * ends up with one caption in it. */
  for (const entry of plan.sets || []) {
    if (!wanted.includes(entry.set)) continue;

    const alts = captions.get(entry.set);

    if (!alts) continue;

    const cover = pickCover(entry.scenes || []);

    fs.writeFileSync(
      path.join(root, slug, `set-${entry.set}`, 'alt.json'),
      `${JSON.stringify(manifestOf({ alts, cover }), null, 2)}\n`);
  }

  /* EVERY REJECTION ON DISK, so --holes can say WHY a slot is empty and
   * the next person does not have to scroll a terminal that has gone. */
  if (rejects.length) {
    fs.writeFileSync(path.join(work, `${slug}-rejects.json`),
      `${JSON.stringify(rejects, null, 2)}\n`);
  }

  /* ---- did the app find it ---- */
  const verified = verify(trade, root);

  log(`\nverify: tradeDir -> ${verified.dir}`);
  log(`verify: completeSets -> ${verified.sets.length} set(s)`);

  if (verified.problems.length) {
    log('⚠ the app cannot read what was just written:');
    for (const p of verified.problems) log(`    ${p}`);
  } else {
    log('verify: the renderer reads every set that was written');
  }

  const sheet = await contactSheet(trade, root, path.join(work, `${slug}-sheet.png`));

  if (sheet) log(`sheet:  ${sheet}  <- look at this before using them`);

  if (failures.length) {
    log(`\n⚠ ${failures.length} did not make it:`);
    for (const f of failures) log(`    ${f}`);
  }

  log(`\ncost:   ${costs.line()}`);

  return { plan, planFile, generated: made, failures, costs: costs.get(), verified, sheet };
}

/** What was rejected last time, so a re-plan knows what to avoid. */
function readRejects(work, slug) {
  try {
    return JSON.parse(fs.readFileSync(path.join(work, `${slug}-rejects.json`), 'utf8'));
  } catch (err) {
    return [];
  }
}

/** A model that was asked for JSON and wrapped it in a fence anyway. */
function stripFence(text) {
  const s = String(text == null ? '' : text).trim();
  const fenced = s.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);

  return fenced ? fenced[1] : s;
}

/**
 * Which of four is the cover.
 *
 * A FRAME WITH NO PERSON IN IT, IF THERE IS ONE. The cover is the
 * og:image and the schema photo — a wide shot of the work reads better as
 * a thumbnail than somebody's back. Falls back to the first.
 */
function pickCover(scenes = []) {
  const idx = scenes.findIndex(s => /no person|nobody|empty|unoccupied|detail|close/i
    .test(String(s && s.subject)));

  return (idx >= 0 ? idx : 0) + 1;
}

/* ---------------------------------------------------------------------- *
 * Which trades are still missing their photographs
 * ---------------------------------------------------------------------- */

/**
 * The trades the application knows about, against the ones that have
 * pictures.
 *
 * ⚠ THE LIST IS NOT TYPED HERE. tradeMarks.js already decides which trades
 * the product supports — it is what draws their logo — so a second list in
 * this file would be a second answer to "what trades are there", wrong the
 * first time one is added.
 *
 * WHY THIS MATTERS MORE THAN IT LOOKS. The thirteen-trade door asks for
 * thirteen DIFFERENT trades in one town, and csvBatch refuses any row whose
 * trade has no photographs. With three trades photographed, that door can
 * fill three rows of thirteen. This is the function that says how far off
 * it is.
 */
function gap(root = IMAGES_ROOT) {
  const all = Object.keys(FOR_TRADE).sort();

  const have = all.filter((trade) => {
    try {
      return fs.readdirSync(path.join(root, trade))
        .some(child => /^set-\d+$/.test(child));
    } catch (err) {
      return false;
    }
  });

  return { all, have, missing: all.filter(t => !have.includes(t)) };
}

/**
 * Every hole in the tree, image by image.
 *
 * ⚠ gap() IS TOO COARSE TO FINISH A JOB WITH. It answers "has this trade
 * any photographs at all", which is the right question before a run and
 * the wrong one after an interrupted one: a trade with one complete set
 * and six half-finished ones counts as HAVE, so --missing skips it and
 * the holes stay.
 *
 *     A RUN THAT STOPS HALFWAY LEAVES A TREE THAT PASSES THE TEST FOR
 *     HAVING STARTED.
 *
 * TWO KINDS OF HOLE, AND THEY COST DIFFERENT AMOUNTS:
 *
 *   images    a set with fewer than four photographs. Needs generation,
 *             which is the expensive call, and needs a scenario from the
 *             plan to generate from.
 *   captions  a set with four photographs and no usable alt.json. Needs
 *             only a vision call per image — no generation at all. These
 *             are the cheapest holes in the tree and the most damaging
 *             left open: completeSets() requires alt text for all four,
 *             so a set without it is a set the renderer will not choose,
 *             and pickSet() falls back to handing a site photographs
 *             with no alt at all.
 *
 * AND ORPHANS, WHICH ARE WORSE THAN HOLES. A folder whose name is not a
 * trade the application knows is photographs nothing can ever reach.
 * `water-damage` on disk against `water-damage-restoration` in
 * tradeMarks.js is twelve images that no site will be given, and nothing
 * anywhere reports it, because every lookup starts from the trade name
 * and simply finds no folder.
 */
function holes(root = IMAGES_ROOT, sets = SETS) {
  const known = Object.keys(FOR_TRADE).sort();

  let onDisk = [];

  try {
    onDisk = fs.readdirSync(root, { withFileTypes: true })
      .filter(e => e.isDirectory()).map(e => e.name);
  } catch (err) { /* no tree yet is not an error */ }

  const trades = known.map((trade) => {
    const needImages = [];
    const needCaptions = [];
    let complete = 0;

    for (let n = 1; n <= sets; n += 1) {
      const dir = path.join(root, trade, `set-${n}`);
      const missing = [];

      for (let h = 1; h <= HERO_COUNT; h += 1) {
        if (!alreadyDone(path.join(dir, `hero-${h}.webp`))) missing.push(h);
      }

      /* THE SAME RULE completeSets() USES, not a looser one. A set this
       * tool calls finished and the renderer does not is the worst of
       * both. */
      let alt = {};

      try {
        alt = JSON.parse(fs.readFileSync(path.join(dir, 'alt.json'), 'utf8'));
      } catch (err) { /* absent or unreadable is simply incomplete */ }

      const altOk = Array.from({ length: HERO_COUNT }, (_, i) => String(i + 1))
        .every(k => alt[k]);

      if (missing.length) needImages.push({ set: n, missing });
      else if (!altOk) needCaptions.push({ set: n });
      else complete += 1;
    }

    return {
      trade,
      complete,
      needImages,
      needCaptions,
      images: needImages.reduce((n, s) => n + s.missing.length, 0),
      captions: needCaptions.length * HERO_COUNT,
    };
  });

  return {
    trades,
    /* ⚠ WITH A COUNT OF WHAT IS ACTUALLY STRANDED IN EACH. The first
     * version reported any unknown folder and said "these are
     * photographs no site will ever be handed" — which is false for an
     * empty folder left behind by a rename, and a warning that is
     * sometimes false is a warning that gets scrolled past when it is
     * true. */
    orphans: onDisk
      .filter(name => !known.includes(name))
      .map((name) => {
        let images = 0;

        try {
          for (const set of fs.readdirSync(path.join(root, name))) {
            if (!/^set-\d+$/.test(set)) continue;

            images += fs.readdirSync(path.join(root, name, set))
              .filter(f => /^hero-\d+\.webp$/.test(f)).length;
          }
        } catch (err) { /* unreadable counts as empty */ }

        return { name, images };
      })
      .sort((a, b) => a.name.localeCompare(b.name)),
    totals: {
      images: trades.reduce((n, t) => n + t.images, 0),
      captions: trades.reduce((n, t) => n + t.captions, 0),
      readyTrades: trades.filter(t => t.complete > 0).length,
    },
  };
}

/**
 * Fill what holes() found.
 *
 * ⚠ CAPTIONS FIRST, AND THAT IS NOT TIDINESS. They need no generation at
 * all, so they are the cheapest thing in the queue and they turn sets the
 * renderer currently refuses into sets it will use. Doing them before a
 * two-hour generation run means an interrupted run has still bought
 * something.
 *
 * AND A CAPTION HOLE NEEDS NO PLAN. The photographs already exist — some
 * of them put there by hand months ago — so there is nothing to generate
 * from and nothing to look up. That is what lets this repair the four
 * trades whose images predate this tool.
 */
async function fillHoles({ state, adapter, root = IMAGES_ROOT, work = WORK_ROOT,
  jobs = 4, log = console.log } = {}) {
  const examples = styleExamples(root);
  const costs = tally();
  const done = { captions: 0, images: 0, skipped: [] };

  /* ---- the cheap half ---- */
  for (const trade of state.trades) {
    for (const { set } of trade.needCaptions) {
      const dir = path.join(root, trade.trade, `set-${set}`);
      const alts = [];

      log(`${trade.trade} set-${set}: captioning four existing images`);

      for (let h = 1; h <= HERO_COUNT; h += 1) {
        const said = await adapter.look({
          file: path.join(dir, `hero-${h}.webp`),
          prompt: altPrompt(trade.trade, examples),
        });

        costs.add(said.usage);
        alts.push(JSON.parse(stripFence(said.text)).alt || '');
      }

      /* ⚠ THE COVER IS KEPT IF THERE IS ONE. An alt.json that is present
       * but incomplete may still carry a cover somebody chose, and
       * overwriting it with a guess is a change nobody asked for. */
      let cover = 1;

      try {
        const existing = JSON.parse(fs.readFileSync(path.join(dir, 'alt.json'), 'utf8'));

        if (existing.cover >= 1 && existing.cover <= HERO_COUNT) cover = existing.cover;
      } catch (err) { /* none to keep */ }

      fs.writeFileSync(path.join(dir, 'alt.json'),
        `${JSON.stringify(manifestOf({ alts, cover }), null, 2)}\n`);

      done.captions += HERO_COUNT;
    }
  }

  /* ---- the expensive half ---- */
  for (const trade of state.trades) {
    if (!trade.needImages.length) continue;

    /* ⚠ IT PLANS WHEN THERE IS NO PLAN, AND IT USED TO REFUSE.
     *
     * The first version skipped a trade with no plan file and printed
     * the command to make one — so "fill every gap" ended by handing
     * back ten commands to run by hand, which is the work this tool
     * exists to remove. Edwin, 22 November: "it's taking too long."
     *
     *     A TOOL THAT FINISHES BY GIVING YOU A LIST OF THINGS TO TYPE
     *     HAS NOT FINISHED.
     *
     * The reasoning behind the refusal was that inventing a scenario
     * here would be a second place that writes prompts. True, and
     * beside the point: run() already plans when it finds no plan, so
     * calling it is not a second place, it is the first one. */
    const sets = trade.needImages.map(s => s.set).join(',');

    log(`${trade.trade}: ${trade.images} images across set(s) ${sets}`);

    const out = await run({
      trade: trade.trade, sets, go: true, adapter, root, work, log, jobs,
    });

    done.images += out.generated;
  }

  log(`\n${done.captions} captions written, ${done.images} images generated.`);

  if (done.skipped.length) {
    log(`\n${done.skipped.length} trade(s) had no plan and were skipped:`);
    for (const t of done.skipped) log(`    ${t}`);
  }

  log(`cost:   ${costs.line()}`);

  const after = holes(root);

  log(`\n${after.totals.images} images and ${after.totals.captions} captions `
    + `still missing. ${after.totals.readyTrades} trades usable.`);

  return done;
}

/* ---------------------------------------------------------------------- */

async function main(argv) {
  const args = argv.slice(2);
  const flag = name => args.includes(`--${name}`);
  const value = (name) => {
    const at = args.indexOf(`--${name}`);

    return at >= 0 ? args[at + 1] : null;
  };

  /* EVERY BARE ARGUMENT IS A TRADE, and the value of a flag is not one.
   * `--sets 3-5` must not be read as a trade called "3-5". */
  const taken = new Set();

  args.forEach((a, i) => { if (a.startsWith('--') && args[i + 1]) taken.add(i + 1); });

  const named = args.filter((a, i) => !a.startsWith('--') && !taken.has(i));

  if (flag('holes')) {
    const state = holes();
    const go = flag('go');

    console.log(`\n${state.totals.images} images and ${state.totals.captions} `
      + 'captions missing.\n');

    for (const t of state.trades) {
      if (!t.images && !t.captions) continue;

      const parts = [];

      if (t.images) parts.push(`${t.images} images`);
      if (t.captions) parts.push(`${t.captions} captions (no generation)`);

      console.log(`  ${t.trade.padEnd(28)} ${t.complete}/${SETS} done — `
        + `needs ${parts.join(' + ')}`);
    }

    const stranded = state.orphans.filter(o => o.images > 0);
    const empty = state.orphans.filter(o => 0 === o.images);

    if (stranded.length) {
      console.log(`\n⚠ ${stranded.length} folder(s) the application cannot see:`);
      for (const o of stranded) console.log(`    ${o.name} — ${o.images} images stranded`);
      console.log('  No site will ever be handed these. Rename the folder to');
      console.log('  match a trade in tradeMarks.js.');
    }

    if (empty.length) {
      console.log(`\n${empty.length} empty folder(s), not a trade and holding nothing:`);
      for (const o of empty) console.log(`    ${o.name}`);
      console.log('  Harmless. Delete them when you are tidying.');
    }

    console.log(`\n${state.totals.readyTrades} trades have at least one usable set. `
      + 'The 13-trade door needs 13.');

    if (!go) {
      console.log('\nNothing has been spent. Add --go to fill them.');
      console.log('Captions are vision calls only — they cost a fraction of an image.');

      return;
    }

    await fillHoles({
      state,
      jobs: value('jobs'),
      adapter: openAiAdapter({ model: value('model') || undefined }),
    });

    return;
  }

  if (flag('list')) {
    const state = gap();

    console.log(`\n${state.all.length} trades, ${state.have.length} with photographs\n`);
    console.log(`HAVE (${state.have.length}): ${state.have.join(', ')}\n`);
    console.log(`MISSING (${state.missing.length}):`);
    for (const t of state.missing) console.log(`  ${t}`);
    console.log(`\nthe 13-trade door needs 13 with photographs. `
      + `${Math.max(0, 13 - state.have.length)} to go.\n`);

    return;
  }

  /* --missing N: the first N trades the app offers and has no pictures for.
   * This is the whole point of the tool — the thirteen-trade door is short
   * of trades, not short of one trade. */
  const howMany = value('missing');
  const trades = howMany
    ? gap().missing.slice(0, Number(howMany) || 0)
    : named;

  if (!trades.length) {
    console.log('usage:');
    console.log('  node tools/trade-images.js --list                  which trades have none');
    console.log('  node tools/trade-images.js --holes                 every gap, image by image');
    console.log('  node tools/trade-images.js --holes --go            fill every gap');
    console.log('  node tools/trade-images.js "Roofing" "Fencing"     plan those trades');
    console.log('  node tools/trade-images.js --missing 10 --go       do the first 10 missing');
    console.log('  node tools/trade-images.js "Roofing" --sheet       redraw its contact sheet');
    console.log('  node tools/trade-images.js "fencing" --sets 5 --redo --go');
    console.log('                                                    scrap a bad set and replan it');
    process.exit(1);
  }

  if (flag('sheet')) {
    for (const trade of trades) {
      console.log(await contactSheet(trade) || `${trade}: no complete sets to draw`);
    }

    return;
  }

  /* ONE ADAPTER FOR THE WHOLE RUN, so a ten-trade run is one client and
   * the cost is reported across all of them rather than ten times. */
  const adapter = openAiAdapter({ model: value('model') || undefined });
  const sets = value('sets');
  const go = flag('go');

  console.log(`${trades.length} trade(s): ${trades.join(', ')}`);
  console.log(`${trades.length * parseSets(sets).length * HERO_COUNT} images if this runs.\n`);

  const done = [];

  for (const trade of trades) {
    console.log(`\n=== ${trade} ===`);

    /* ⚠ ONE TRADE FAILING DOES NOT STOP THE OTHER NINE. A ten-trade run
     * that dies on trade three has still paid for trades one and two, and
     * throwing away the remaining seven because one prompt was refused is
     * the expensive way to handle it. */
    try {
      done.push({ trade, ...await run({
        trade, sets, go, redo: flag('redo'), jobs: value('jobs'), adapter,
      }) });
    } catch (err) {
      console.log(`${trade}: STOPPED — ${err.message}`);
      done.push({ trade, error: err.message });
    }
  }

  console.log('\n=== all trades ===');

  /* ⚠ A PLAN-ONLY RUN SAYS SO, AND THE FIRST VERSION DID NOT. Ten plans
   * were written and the summary read "0 generated" ten times, which
   * reads as ten failures. Edwin saw exactly that.
   *
   *     A RUN THAT DID WHAT IT WAS ASKED MUST NOT REPORT LIKE ONE THAT
   *     DID NOT.
   *
   * The count is the same number either way; what changed is that the
   * line now says which question it is answering. */
  for (const d of done) {
    const said = (() => {
      if (d.error) return `FAILED: ${d.error}`;

      if (!go) {
        const scenes = ((d.plan && d.plan.sets) || [])
          .reduce((n, set) => n + ((set.scenes || []).length), 0);

        return `planned ${scenes} images — nothing generated yet`;
      }

      const short = (d.failures || []).length;

      return `${d.generated} generated${short ? `, ${short} failed` : ''}`;
    })();

    console.log(`  ${String(d.trade).padEnd(28)} ${said}`);
  }

  if (go) {
    const state = gap();

    console.log(`\n${state.have.length} trades now have photographs. `
      + 'The 13-trade door needs 13.');

    return;
  }

  /* AND A PLAN RUN ENDS BY SAYING WHAT TO DO NEXT, because the plan is
   * not the deliverable and a tool that stops without saying so looks
   * like a tool that stopped. */
  const images = done.reduce((n, d) => n + (((d.plan && d.plan.sets) || [])
    .reduce((m, set) => m + ((set.scenes || []).length), 0)), 0);

  console.log(`\nNOTHING HAS BEEN GENERATED AND NOTHING HAS BEEN SPENT.`);
  console.log(`The plans are in ${WORK_ROOT}`);
  console.log('Read them, change any scenario you do not like, then run the '
    + `same command with --go to make ${images} images.`);
}

if (require.main === module) {
  main(process.argv).catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}

module.exports = {
  WIDTH, HEIGHT, SETS, WORK_ROOT,
  signatureOf, collisionsIn, setOverlap,
  planPrompt, qaPrompt, altPrompt, replanPrompt, redoSetPrompt, extendPlanPrompt,
  readRejects, styleExamples,
  toHero, assertSize, manifestOf, verify, contactSheet,
  tally, parseSets, alreadyDone, stripFence, pickCover, gap, holes, fillHoles,
  openAiAdapter, run,
};
