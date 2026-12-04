// test-local-options-generate.js
//
// A business in, a whole site out — with the model stubbed.
//
// EVERY MODEL CALL IS INJECTED, AND THAT IS NOT CONVENIENCE. Seven live
// calls per run, at about 19 cents, inside ./deploy.sh, on every deploy, is
// the kind of test nobody runs twice. A suite that forgot to stub them would
// not fail loudly: it would quietly spend money.
//
// WHAT THIS ASSERTS THAT THE OTHER SUITES CANNOT. render/ is tested against
// fixtures that are already correct. This is tested against a model, and a
// model returns whatever it returns:
//
//   five sections instead of six        a page with no words, rendering 200
//   a missing "blurb"                   an empty line on the home page list
//   four service names instead of six   a ring whose fourth link 404s
//   a rate limit on page two            five more calls paid for, then a throw
//
//   node test-local-options-generate.js

'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');

const {
  generateLocalOptionsSite,
  checkServicePage,
  checkHomePage,
  HOME_FILLER,
  servicesFrom,
} = require('./utils/localOptions/generate');

const { SECTIONS, STANCES, servicePagePrompt, industryFor }
  = require('./utils/localOptions/prompt');
const { SERVICE_COUNT, fileFor } = require('./utils/localOptions/render/shape');

let passed = 0, failed = 0;

async function test(name, fn) {
  try { await fn(); console.log(`  ok    ${name}`); passed++; }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

function section(name) { console.log(`\n${name}\n`); }

/* ------------------------------------------------------------ the fixtures */

const BUSINESS = {
  name: 'Leander Plumbing Gomanzo',
  trade: 'plumbing',
  city: 'Leander',
  state: 'TX',
  street: '1804 S Bagdad Rd',
  zip: '78641',
  phone: '(512) 555-0164',
  tel: '+15125550164',
};

const NAMES = [
  'Water Heater Repair', 'Drain Cleaning', 'Leak Detection',
  'Toilet Repair', 'Sewer Line Repair', 'Whole House Repiping',
];

const SITE = 'https://leander-plumbing.gomanzo.com';

/* A trade folder with all four pictures, so heroFiles has something real. */
const IMAGES = fs.mkdtempSync(path.join(os.tmpdir(), 'localoptions-gen-'));
fs.mkdirSync(path.join(IMAGES, 'plumbing'), { recursive: true });
for (let n = 1; n <= 4; n += 1) {
  fs.writeFileSync(path.join(IMAGES, 'plumbing', `hero-${n}.webp`), Buffer.from(`img${n}`));
}
fs.writeFileSync(path.join(IMAGES, 'plumbing', 'alt.json'),
  JSON.stringify({ cover: 4, 1: 'one', 2: 'two', 3: 'three', 4: 'four' }));

/** A service page the renderer will accept. */
function goodService(label) {
  return {
    h1: `${label} in Leander, TX`,
    title: `${label} | Leander Plumbing`,
    meta: `${label} in Leander, TX. A meta description of a believable length.`,
    blurb: `One line about ${label.toLowerCase()}.`,
    /* THE HEADINGS ARE THE MODEL'S SINCE 28 OCTOBER, so the stub invents
     * them the way a model would, and they must all differ — which is what
     * checkServicePage now enforces. This used to read `s.heading || ''`,
     * off SECTIONS, and the moment those became null the whole stub returned
     * five blank headings. It would still have passed every test in this
     * file: a page with no h2 anywhere in it renders 200. */
    sections: SECTIONS.map((s, i) => ({
      heading: s.headingJob ? `A heading for section ${i + 1}` : '',
      paragraphs: [`Paragraph for ${label} section ${i + 1}, with a trap and a wrench in it.`],
    })),
  };
}

const GOOD_HOME = {
  h1: 'Plumbing repair and installation in Leander, TX',
  sub: 'Same-week appointments across Leander and Cedar Park.',
  title: 'Leander Plumbing Gomanzo | Plumbing in Leander, TX',
  meta: 'Plumbing repair and installation in Leander, TX, with same-week visits.',
  aboutHeading: 'A local plumbing company in Leander, TX',
  about: ['First.', 'Second.', 'Third.'],
};

/**
 * A stubbed model, recording what it was asked.
 *
 * `fail` NAMES A LABEL, NOT A CALL NUMBER.
 *
 * The first version of this threw when `fail === calls.length`, which can
 * only ever match once: a retry of page two is call three, so the condition
 * stops being true the moment it is retried. Both "keeps failing" tests
 * passed a failTimes of 99 and got exactly one failure — the stub was
 * describing a transient error while the test's name said otherwise.
 *
 * Keyed by label, a page fails as many times as it is asked.
 */
function stub({ fail = null, give = {}, failTimes = 1 } = {}) {
  const calls = [];
  let failures = 0;

  const ask = async ({ system, user, label }) => {
    calls.push({ system, user, label });

    if (fail === label && failures < failTimes) {
      failures += 1;
      const err = new Error('429 rate limit');
      err.status = 429;
      throw err;
    }

    if (Object.prototype.hasOwnProperty.call(give, label)) {
      return { data: give[label], usage: { prompt_tokens: 100, completion_tokens: 200 } };
    }

    const data = 'home page' === label ? GOOD_HOME : goodService(label);

    return { data, usage: { prompt_tokens: 100, completion_tokens: 200 } };
  };

  return { ask, calls };
}

const base = (over = {}) => ({
  business: BUSINESS,
  url: SITE,
  serviceNames: NAMES,
  areas: ['Leander', 'Cedar Park'],
  hours: [{ day: 'Monday', open: '7:00 AM – 6:00 PM' }, { day: 'Sunday', open: null }],
  imagesRoot: IMAGES,
  now: new Date('2026-10-28T00:00:00Z'),
  ...over,
});

(async () => {

/* ------------------------------------------------------------------------ */

section('A WHOLE SITE, FROM ONE CALL');

await test('SEVEN MODEL CALLS: six service pages and the home page', async () => {
  const { ask, calls } = stub();

  await generateLocalOptionsSite(base({ ask }));

  assert.strictEqual(calls.length, 7);
  assert.strictEqual(calls.filter(c => 'home page' === c.label).length, 1);
});

/* THE SHAPE suggestServices ACTUALLY RESOLVES TO.
 *
 * { services, dropped, usage } — NOT the array. Every stub below returns
 * this, and that is the whole point: the stubs here USED TO RETURN THE BARE
 * ARRAY, which made the suite agree with a misreading instead of with the
 * real function. The build failed on Edwin's machine with "expected 6
 * services, got 0" while all 21 of these passed.
 *
 * A STUB IS A CLAIM ABOUT A CONTRACT. Nothing was checking the claim, so the
 * test below checks it against the real function. */
const suggestedShape = (services = NAMES) => ({ services, dropped: [] });

await test('and suggestServices is NOT called when the names are given', async () => {
  /* A seventh call nobody asked for, on every build, is a cost nobody sees
   * until the bill. */
  const { ask } = stub();
  let suggested = 0;

  await generateLocalOptionsSite(base({
    ask,
    suggest: async () => { suggested += 1; return suggestedShape(); },
  }));

  assert.strictEqual(suggested, 0);
});

await test('but IS called when they are not', async () => {
  const { ask } = stub();
  let asked = null;

  await generateLocalOptionsSite(base({
    ask,
    serviceNames: null,
    suggest: async (ctx) => { asked = ctx; return suggestedShape(); },
  }));

  assert.strictEqual(asked.businessType, 'plumbing');
  assert.strictEqual(asked.location, 'Leander, TX');
});

await test('THE SUGGESTER CONTRACT, AGAINST THE REAL FUNCTION', async () => {
  /* The test that would have caught it, and the only kind that could: the
   * stubs above cannot disagree with the code, because I wrote both from
   * the same assumption.
   *
   * suggestServices takes { stub: true } — it skips the API call and returns
   * its real shape from a built-in list. No tokens, no network, and the
   * contract is the genuine one. */
  const { suggestServices } = require('./utils/suggestServices');

  const real = await suggestServices(
    { businessType: 'plumbing', location: 'Leander, TX' },
    { count: SERVICE_COUNT, stub: true }
  );

  assert.ok(!Array.isArray(real), 'suggestServices now resolves to an array');
  assert.ok(Array.isArray(real.services), 'it no longer carries a services array');
  assert.strictEqual(real.services.length, SERVICE_COUNT);

  /* WHAT THE OLD CODE DID WITH IT. Array.from on an object with no length
   * and no iterator is [], silently — which is why the failure said "got 0"
   * about a call that had worked. */
  assert.deepStrictEqual(Array.from(real), []);

  /* AND THE GENERATOR USES IT CORRECTLY, driven by the real function rather
   * than by a fake of it. */
  const { ask } = stub();

  const { services } = await generateLocalOptionsSite(base({
    ask,
    serviceNames: null,
    suggest: (ctx, opts) => suggestServices(ctx, { ...opts, stub: true }),
  }));

  assert.strictEqual(services.length, SERVICE_COUNT);
  assert.ok(services.every(s => s.name && s.slug), 'the names did not survive');
});

await test('and a suggester of the wrong shape fails by saying so', async () => {
  /* The bare array the stubs used to return. It must not fall through to
   * "expected 6 services, got 0", which describes the symptom and hides the
   * cause. */
  const { ask } = stub();

  await assert.rejects(
    generateLocalOptionsSite(base({
      ask,
      serviceNames: null,
      suggest: async () => NAMES,
    })),
    /did not return \{ services/
  );
});

await test('FIFTEEN FILES, THE CNAME, AND FOUR PICTURES', async () => {
  /* The CNAME arrived on 1 November, when sites moved from a subdirectory
   * of the domain to a subdomain of it. A custom domain on GitHub Pages IS
   * a file in the repository root, and it is RENDERED rather than set
   * through the Pages API because commit.js builds the tree from the given
   * files alone — a CNAME the push does not know about is one the push
   * deletes, on the second deploy rather than the first. */
  const { ask } = stub();

  const { files } = await generateLocalOptionsSite(base({ ask }));

  assert.strictEqual(Object.keys(files).length, 20);
  assert.strictEqual(files.CNAME, `${new URL(base({}).url).hostname}\n`);

  for (let n = 1; n <= 4; n += 1) {
    assert.ok(Buffer.isBuffer(files[`assets/hero-${n}.webp`]), `hero-${n} is not bytes`);
  }
});

await test('and every service page is at its own slug', async () => {
  const { ask } = stub();

  const { files } = await generateLocalOptionsSite(base({ ask }));

  for (const slug of ['water-heater-repair', 'drain-cleaning', 'leak-detection',
    'toilet-repair', 'sewer-line-repair', 'whole-house-repiping']) {
    assert.ok(files[fileFor(slug)], `${slug} was not written`);
  }
});

/* ------------------------------------------------------------------------ */

section('WHAT EACH CALL IS ASKED');

await test('THE STANCE ROTATES ACROSS THE SIX', async () => {
  /* Six pages sharing one shape is six pages at risk of one opening. */
  const { ask } = stub();

  const { services } = await generateLocalOptionsSite(base({ ask }));

  assert.deepStrictEqual(services.map(s => s.stance),
    STANCES.slice(0, SERVICE_COUNT).map(s => s.id));
});

await test('each page is told about the other five, and not itself', async () => {
  const { ask, calls } = stub();

  await generateLocalOptionsSite(base({ ask }));

  const first = calls.find(c => 'Water Heater Repair' === c.label);

  assert.ok(first.user.includes('Drain Cleaning'));
  assert.ok(!/THE OTHER PAGES ON THIS SITE:[^\n]*Water Heater Repair/.test(first.user));
});

await test('and the home page is told the six without being asked to explain them', async () => {
  const { ask, calls } = stub();

  await generateLocalOptionsSite(base({ ask }));

  const home = calls.find(c => 'home page' === c.label);

  assert.ok(home.user.includes('Drain Cleaning'));
  assert.ok(/Do not describe any of them/.test(home.user));
});

await test('THE PROMPT NO LONGER DICTATES A SINGLE HEADING', async () => {
  /* A PROMPT THAT QUOTES THE OUTPUT IT WANTS GETS THAT OUTPUT, SIX TIMES.
   * The same lesson as the closing sentence that appeared verbatim on all
   * six pages of the 28 October run — this is it applied to the h2s, which
   * is the part a skimmer actually reads.
   *
   * ASSERTED AGAINST THE PROMPT TEXT, not against SECTIONS. Reading the
   * headings back out of the same array the prompt is built from would pass
   * whatever that array said. */
  const { ask, calls } = stub();

  await generateLocalOptionsSite(base({ ask }));

  const page = calls.find(c => 'Drain Cleaning' === c.label);
  const whole = `${page.system}\n${page.user}`;

  for (const dictated of [
    'What people call about',
    'What the visit involves',
    'What affects the cost',
    'What to have ready when you call',
  ]) {
    assert.ok(!whole.includes(dictated),
      `the prompt still hands the model the heading "${dictated}"`);
  }

  /* AND IT ASKS FOR THEM, which is the half that would otherwise go
   * missing: a prompt that merely stopped naming them would get a page with
   * no headings at all. */
  assert.ok(/THE HEADINGS ARE YOURS TO WRITE/.test(page.system));
  assert.strictEqual((page.user.match(/HEADING — write one yourself/g) || []).length, 4);
  assert.ok(page.user.includes('NO HEADING'), 'the opening is not told to go without one');

  /* AND THE RULE THAT MAKES THEM WORTH HAVING. Without the concrete-noun
   * requirement the first run returned five headings that were restatements
   * of their own briefs — different on every page, and saying nothing on
   * any of them. "Not dictated" turned out not to mean "good". */
  assert.ok(/CARRIES AT LEAST ONE CONCRETE NOUN/.test(page.system),
    'the concrete-noun rule is gone');
});

await test('THE TOWN AND THE STATE ARE REQUIRED IN THE TITLE AND THE DESCRIPTION', async () => {
  /* Edwin read the <head> of a built home page on 28 October:
   *
   *     <title>Quality Plumbing Leander | Plumbing Repairs</title>
   *
   * The town is in it — as part of the company's NAME, which is not the
   * same as the page saying where the work happens — and the state is
   * nowhere on either of the page's two most-read lines.
   *
   * BOTH PROMPTS, because the home page is the one that was wrong and the
   * service pages only happened to be right. A rule that holds by habit on
   * six pages and by accident on the seventh is not a rule. */
  const { ask, calls } = stub();

  await generateLocalOptionsSite(base({ ask }));

  for (const label of ['Drain Cleaning', 'home page']) {
    const { system } = calls.find(c => label === c.label);

    assert.ok(system.includes('"Leander, TX"'),
      `the ${label} prompt does not require the place`);

    assert.ok(/THE TITLE AND THE META DESCRIPTION BOTH CARRY/.test(system),
      `the ${label} prompt does not say where it goes`);
  }
});

await test('and a business with no town gets no rule about one', () => {
  /* placeRule() returns '' rather than a sentence with an empty quotation
   * in it. The same bug as the `'' !== line || true` filter further down
   * this file's subject: an instruction about nothing is still an
   * instruction, and the model will try to obey it. */
  const { system } = servicePagePrompt({
    business: { name: 'x', trade: 'plumbing' },
    service: { slug: 'drain-cleaning', name: 'Drain Cleaning' },
    index: 0,
  });

  assert.ok(!/MUST name ,/.test(system), 'an empty place reached the prompt');
  assert.ok(!/BOTH CARRY ""/.test(system));
});

await test('AND THE JSON TEMPLATE IS STILL VALID JSON', () => {
  /* THE RULE IS INTERPOLATED INSIDE A JSON STRING VALUE. The first version
   * put the place in double quotes, which closed the value early and left
   * the model an example that is not JSON while the line above it demands
   * JSON. Nothing would have failed loudly — a model usually recovers — and
   * the recovery is a page that comes back in some other shape. */
  const { system } = servicePagePrompt({
    business: { name: 'x', trade: 'plumbing', city: 'Leander', state: 'TX' },
    service: { slug: 'drain-cleaning', name: 'Drain Cleaning' },
    index: 0,
  });

  const template = system.slice(system.indexOf('{'), system.lastIndexOf('}') + 1);

  assert.doesNotThrow(() => JSON.parse(template),
    'the JSON the model is shown does not parse');
});

await test('and it never quotes a heading, not even to forbid one', () => {
  /* THIS IS WHY THE BAN LIST BECAME A PATTERN. A bullet naming the eight
   * headings the first run produced read perfectly well and tripped the
   * assertion above — the suite cannot tell a banned quotation from a
   * dictated one, and it is right not to try. Anything that needs to
   * describe a bad heading describes its SHAPE. */
  const { system, user } = servicePagePrompt({
    business: { name: 'x', trade: 'plumbing', city: 'Leander', state: 'TX' },
    service: { slug: 'drain-cleaning', name: 'Drain Cleaning' },
    index: 0,
  });

  assert.ok(!/"What [a-z]/.test(`${system}\n${user}`),
    'the prompt quotes a heading somewhere');
});

/* ------------------------------------------------------------------------ */

section('A MODEL THAT ANSWERS BADLY');

await test('A PAGE MISSING A KEY IS REFUSED, NOT RENDERED', async () => {
  /* `undefined` in a template prints nothing. A page with no `sections`
   * renders as a hero, a heading and silence — a 200 that looks almost
   * right, which is the hardest kind of broken to notice. */
  const bad = goodService('Drain Cleaning');
  delete bad.blurb;

  const { ask } = stub({ give: { 'Drain Cleaning': bad } });

  await assert.rejects(
    generateLocalOptionsSite(base({ ask })),
    /left out blurb/
  );
});

await test('AND SO IS THE WRONG NUMBER OF SECTIONS', async () => {
  const short = goodService('Leak Detection');
  short.sections = short.sections.slice(0, 2);

  const { ask } = stub({ give: { 'Leak Detection': short } });

  await assert.rejects(
    generateLocalOptionsSite(base({ ask })),
    /expected 5 sections, got 2/
  );
});

/* ------------------------------------------------------- the home page check */

const PLUMBING = industryFor('plumbing');

/** A home page with nothing wrong with it. */
const goodHome = () => ({
  sub: 'We clear slow drains and blocked sewer lines across Leander.',
  title: 't',
  meta: 'm',
  aboutHeading: 'A',
  servicesLede: 'The six kinds of work we take on most often.',
  about: [
    'Leander Plumbing works out of 1804 S Bagdad Rd; call (512) 555-0164. '
    + 'We repair water heaters, traps and sewer lines.',
    'Cast iron, galvanised pipe and clay sewer sections behave differently '
    + 'once a cleanout is opened.',
    'A visit starts at the P-trap and the nearest cleanout, before anything '
    + 'is priced.',
  ],
});

await test('THE SENTENCE THAT STARTED THIS IS CAUGHT', async () => {
  /* 28 November. Edwin read a built home page and asked whether the prompts
   * produce trash. The service pages were good; the home page carried
   *
   *     If your property is within these areas, we can discuss the
   *     plumbing work you need and arrange a visit.
   *
   * which breaks no rule written anywhere — no price, no promise, no
   * superlative, no "nestled" — and shipped.
   *
   *     A RULE AGAINST "STATE-OF-THE-ART" DOES NOT CATCH "DISCUSS YOUR
   *     NEEDS". THE SECOND IS THE ONE THAT FILLS A PAGE.
   *
   * THE REAL PARAGRAPH, PASTED. A test written against a sentence invented
   * for it proves the list matches the test, not the page. */
  const real = goodHome();

  real.about[0] = 'We work out of 1804 S Bagdad Rd, Suite 120, in Leander, '
    + 'TX. From there, we serve homeowners in Leander, Cedar Park, Liberty '
    + 'Hill, and north Austin. If your property is within these areas, we '
    + 'can discuss the plumbing work you need and arrange a visit.';

  const { fatal, weak } = checkHomePage(real, PLUMBING);

  assert.deepStrictEqual(fatal, []);
  assert.ok(weak.some(w => /we can discuss/.test(w)), 'the filler was not caught');
  assert.ok(weak.some(w => /paragraph 1/.test(w)), 'the fault is not located');
});

await test('AND A GOOD PAGE IS NOT TOUCHED, WHICH IS THE HALF THAT COSTS', async () => {
  /* A gate that refuses good work costs more than no gate — the lesson the
   * image pipeline's QA step taught when it rejected the majority. Every
   * weak finding here buys a second model call, so a list that guesses
   * spends money on pages that were fine. */
  const { fatal, weak } = checkHomePage(goodHome(), PLUMBING);

  assert.deepStrictEqual(fatal, []);
  assert.deepStrictEqual(weak, []);
});

await test('THE ABSTRACT NOUNS ARE THE TRADE\'S OWN, NOT A LIST WRITTEN HERE', async () => {
  /* notConcrete already names them per trade, in quotes, and the prompt
   * already shows the model that sentence. Reading them back out of the
   * profile means the check and the instruction cannot drift, and a trade
   * added tomorrow is covered the day its profile is written.
   *
   * LEMON LAW IS THE ONE THAT PROVES IT: its profile adds "rights",
   * "justice" and "representation" to the four every trade has, and a
   * hard-coded list here would have passed all three. */
  const page = goodHome();

  page.about[0] = 'We protect your rights and pursue justice through representation.';

  const plumber = checkHomePage(page, PLUMBING).weak;
  const lawyer = checkHomePage(page, industryFor('lemon-law')).weak;

  assert.ok(!plumber.some(w => /justice/.test(w)), 'plumbing invented a word of its own');

  for (const word of ['rights', 'justice', 'representation']) {
    assert.ok(lawyer.some(w => w.includes(`"${word}"`)), `lemon law missed ${word}`);
  }
});

await test('AND A STEM IS NOT A MATCH — "serviced" is not "services"', async () => {
  const page = goodHome();

  page.about[1] = 'A water heater serviced last winter still fails at the anode.';

  assert.deepStrictEqual(checkHomePage(page, PLUMBING).weak, []);
});

await test('A PAGE THE RENDERER CANNOT USE IS FATAL, NOT WEAK', async () => {
  /* The difference is what the caller does with it. Weak buys one more
   * call and publishes either way; fatal stops the build. A page with no
   * `about` renders as a hero and a heading with no words — 200, looks
   * almost right, hardest kind of broken to notice. */
  const none = checkHomePage({ sub: 's', title: 't', meta: 'm', aboutHeading: 'A' }, PLUMBING);

  assert.ok(none.fatal.some(f => /left out about/.test(f)));

  const two = checkHomePage({ ...goodHome(), about: ['a', 'b'] }, PLUMBING);

  assert.ok(two.fatal.some(f => /expected 3 paragraphs, got 2/.test(f)));

  /* AN EMPTY PARAGRAPH IS FATAL TOO. richText() prints nothing for it, so
   * the page renders with two paragraphs where three were paid for and
   * nothing anywhere says so. */
  const blank = checkHomePage({ ...goodHome(), about: ['a', '   ', 'c'] }, PLUMBING);

  assert.ok(blank.fatal.some(f => /came back empty/.test(f)));
});

await test('AND FATAL SHORT-CIRCUITS, so the faults named are the ones to fix', async () => {
  /* Listing six weak sentences under "the model left out about" sends
   * somebody to the sentences when the page has no paragraphs at all. */
  const { fatal, weak } = checkHomePage({ sub: 'we can discuss your needs' }, PLUMBING);

  assert.ok(fatal.length);
  assert.deepStrictEqual(weak, []);
});

await test('AND THE SUB AND THE SERVICES LINE ARE CHECKED, NOT ONLY THE THREE', async () => {
  /* They are model copy on the same page and were the two fields the first
   * draft of this walked straight past. */
  const page = goodHome();

  page.sub = 'Whatever your plumbing needs, we are here to help.';
  page.servicesLede = 'A wide range of solutions.';

  const { weak } = checkHomePage(page, PLUMBING);

  assert.ok(weak.some(w => w.startsWith('the sub')), 'the sub was not checked');
  assert.ok(weak.some(w => w.startsWith('the services line')), 'the lede was not checked');
});

await test('AND THE FILLER LIST CARRIES NOTHING ARGUABLE', async () => {
  /* Each entry has to be filler in every sentence it can occur in. The
   * list is the thing that spends money, so it is held to being obviously
   * right rather than probably right — no bare verbs, nothing that a
   * concrete sentence could reasonably contain. */
  for (const phrase of HOME_FILLER) {
    assert.strictEqual(phrase, phrase.toLowerCase(), `${phrase} is not lowercased`);
    assert.ok(phrase.length > 6, `${phrase} is short enough to fire inside a real sentence`);
  }

  /* AND THE THREE THAT WOULD HAVE BEEN TEMPTING. "arrange", "discuss" and
   * "handle" are all real verbs in a concrete sentence — "we arrange the
   * cleanout access", "the disposal handles food debris" — and banning the
   * bare verb would refuse good pages. The list catches the PHRASES they
   * appear in instead. */
  for (const bare of ['arrange', 'discuss', 'handle', 'provide', 'offer']) {
    assert.ok(!HOME_FILLER.includes(bare), `${bare} is banned as a bare verb`);
  }

  const fine = goodHome();

  fine.about[1] = 'We arrange access to the cleanout and handle the trap washers.';

  assert.deepStrictEqual(checkHomePage(fine, PLUMBING).weak, []);
});

await test('AND A TRADE WITH NO PROFILE IS CHECKED, NOT SKIPPED', async () => {
  /* industryFor() falls back rather than throwing, and a check handed {}
   * must still catch the filler — the phrases are not the trade's. */
  const page = goodHome();

  page.about[0] = 'Whatever your needs, we are here to help.';

  const { fatal, weak } = checkHomePage(page, {});

  assert.deepStrictEqual(fatal, []);
  assert.ok(weak.some(w => /your needs/.test(w)));
});

await test('A WEAK HOME PAGE BUYS ONE MORE CALL, AND ONLY ONE', async () => {
  /* The check returns faults rather than throwing BECAUSE OF WHEN IT RUNS:
   * the home page is the seventh call, so six service pages are written
   * and paid for by the time it arrives. A checker that threw on a weak
   * sentence would turn a nearly finished build into no build and no
   * refund.
   *
   *     SO THE FAULTS ARE BOUGHT OUT, NOT THROWN.
   *
   * AND THE SECOND CALL CARRIES THE FAULTS. A retry that changes nothing
   * is a second invoice — the first call had no way of knowing what it
   * would get wrong. */
  let seen = 0;

  const weak = { ...GOOD_HOME };

  weak.about = [...GOOD_HOME.about];
  weak.about[0] = 'If your property is within these areas, we can discuss '
    + 'the plumbing work you need and arrange a visit.';

  const calls = [];

  const ask = async ({ system, user, label }) => {
    calls.push({ label, user });

    if (!String(label).startsWith('home page')) {
      return { data: goodService(label), usage: {} };
    }

    seen += 1;

    return { data: 1 === seen ? weak : GOOD_HOME, usage: {} };
  };

  const out = await generateLocalOptionsSite(base({ ask }));

  const homeCalls = calls.filter(c => String(c.label).startsWith('home page'));

  assert.strictEqual(homeCalls.length, 2, 'the weak page was not retried');
  assert.strictEqual(calls.length, 8, 'the retry was not exactly one extra call');

  assert.ok(/we can discuss/.test(homeCalls[1].user),
    'the second call did not name the fault, so it is the same call again');
  assert.ok(/fixing every one of them/.test(homeCalls[1].user));

  assert.ok(!/we can discuss/.test(JSON.stringify(out.source.home)),
    'the weak page was published anyway');
});

await test('AND A CLEAN PAGE BUYS NOTHING — still seven calls', async () => {
  /* The cost of this check on a build that did not need it. */
  const { ask, calls } = stub();

  await generateLocalOptionsSite(base({ ask }));

  assert.strictEqual(calls.length, 7);
});

await test('AND A WORSE SECOND ANSWER IS THROWN AWAY, NOT PUBLISHED', async () => {
  /* A model asked to fix one sentence can come back with three faults. A
   * build that blindly took the retry would publish the worse of two
   * pages it had paid for twice. */
  const slightly = { ...GOOD_HOME, about: [...GOOD_HOME.about] };

  slightly.about[0] = `${GOOD_HOME.about[0]} We can discuss it.`;

  const worse = { ...GOOD_HOME, about: [...GOOD_HOME.about] };

  worse.about[0] = 'Whatever your needs, we are here to help with a wide '
    + 'range of solutions tailored to your property.';

  let seen = 0;

  const ask = async ({ label }) => {
    if (!String(label).startsWith('home page')) return { data: goodService(label), usage: {} };

    seen += 1;

    return { data: 1 === seen ? slightly : worse, usage: {} };
  };

  const out = await generateLocalOptionsSite(base({ ask }));

  assert.ok(/We can discuss it/.test(out.source.home.about[0]),
    'the worse retry replaced the better first answer');
  assert.ok(!/here to help/.test(JSON.stringify(out.source.home)));
});

await test('AND A HOME PAGE THE RENDERER CANNOT USE STILL STOPS THE BUILD', async () => {
  /* Weak is published loudly; fatal is not published at all. A page with
   * no `about` renders as a hero and a heading with no words. */
  const ask = async ({ label }) => {
    if (!String(label).startsWith('home page')) return { data: goodService(label), usage: {} };

    return { data: { sub: 's', title: 't', meta: 'm', aboutHeading: 'A' }, usage: {} };
  };

  await assert.rejects(
    generateLocalOptionsSite(base({ ask })),
    /home page: .*left out about/
  );
});

await test('checkServicePage names every missing key at once', async () => {
  /* One error per run of this means four runs to find four problems. */
  assert.throws(
    () => checkServicePage({ h1: 'x' }, 'Some Service'),
    /title, meta, blurb, sections/
  );
});

await test('A SECTION THAT CAME BACK WITH NO HEADING IS REFUSED', async () => {
  /* THE ONE THING THAT BREAKS SILENTLY NOW THAT THE HEADINGS ARE THE
   * MODEL'S. prose() in render/pages.js skips an empty heading on purpose —
   * the opening needs that — so a page whose four headings all came back
   * blank renders as nine hundred words with no h2 anywhere in it. 200, and
   * it looks like a styling bug. */
  const bald = goodService('Toilet Repair');
  bald.sections[2].heading = '   ';

  const { ask } = stub({ give: { 'Toilet Repair': bald } });

  await assert.rejects(
    generateLocalOptionsSite(base({ ask })),
    /section 3 came back with no heading/
  );
});

await test('AND SO ARE TWO SECTIONS WITH THE SAME HEADING', async () => {
  /* Which is what a model does when it runs out of ideas, and it is the
   * sameness the fixed headings produced across pages — this is the same
   * fault down one page. */
  const twice = goodService('Sewer Line Repair');
  twice.sections[3].heading = twice.sections[1].heading;

  const { ask } = stub({ give: { 'Sewer Line Repair': twice } });

  await assert.rejects(
    generateLocalOptionsSite(base({ ask })),
    /sections 2 and 4 both use the heading/
  );
});

await test('and a heading on the OPENING is refused too', async () => {
  /* The H1 is directly above it. A heading there is the "says the same thing
   * twice" shape the unheaded opening exists to avoid, and the renderer
   * would print it without complaint. */
  const extra = goodService('Leak Detection');
  extra.sections[0].heading = 'Leak detection in Leander';

  const { ask } = stub({ give: { 'Leak Detection': extra } });

  await assert.rejects(
    generateLocalOptionsSite(base({ ask })),
    /section 1 is the opening and must have no heading/
  );
});

await test('the four headings reach the page as h2s', async () => {
  /* The other end of it: checking the refusal without checking the success
   * leaves "it never renders a heading at all" passing both. */
  const { files } = await generateLocalOptionsSite(base({ ask: stub().ask }));

  const page = String(files['drain-cleaning/index.html'] || '');

  assert.ok(page, 'the service page was not written');

  const h2s = [...page.matchAll(/<h2>([^<]*)<\/h2>/g)].map(m => m[1]);

  for (let i = 2; i <= 5; i += 1) {
    assert.ok(h2s.includes(`A heading for section ${i}`), `section ${i} lost its heading`);
  }
});

/* ------------------------------------------------------------------------ */

section('SIX, OR NOTHING');

await test('FIVE SERVICE NAMES IS REFUSED BEFORE A SINGLE CALL IS MADE', async () => {
  /* The mode is a FIXED eleven-page site and the customer pays for eleven.
   * Five service pages is a different product at the same price — and the
   * ring breaks, because page four's onward link points at a directory that
   * was never written. */
  const { ask, calls } = stub();

  await assert.rejects(
    generateLocalOptionsSite(base({ ask, serviceNames: NAMES.slice(0, 5) })),
    /expected 6 services, got 5/
  );

  assert.strictEqual(calls.length, 0, 'it paid for pages before counting them');
});

await test('A SHORT SUGGESTION IS TOPPED UP, NOT FAILED', async () => {
  /* THE BUILD THIS FIXES. A lemon-law site died on "expected 6 services,
   * got 4". The model was asked for six and returned six; cleanServices()
   * then dropped two, because it refuses a name that is the business
   * CATEGORY rather than a service, and refuses two that collide. A plumber
   * has six genuinely different jobs; a narrow practice has about two, so
   * the model pads — and the padding is exactly what the cleaner removes.
   *
   *     THE SUGGESTER WAS NOT WRONG AND THE CLEANER WAS NOT WRONG.
   *     NOBODY WAS ASKING AGAIN FOR THE ONES THAT WERE THROWN AWAY. */
  const { ask } = stub();
  const asks = [];

  const pool = [...NAMES, 'Leased Vehicle Claims', 'Repair Order Review'];

  const topUp = async (ctx, opts) => {
    asks.push(opts);

    const had = new Set(opts.exclude || []);
    const left = pool.filter(n => !had.has(n));

    /* Four the first time, then whatever was asked for. */
    return suggestedShape(asks.length === 1 ? left.slice(0, 4) : left.slice(0, opts.count));
  };

  const { services } = await generateLocalOptionsSite(base({
    ask, serviceNames: null, suggest: topUp,
  }));

  assert.strictEqual(services.length, SERVICE_COUNT);
  assert.strictEqual(asks.length, 2, `it made ${asks.length} calls`);

  /* ⚠ SERVICE_POOL, AND IT WAS SERVICE_COUNT UNTIL 17 November. Edwin,
   * looking at two finished sites: *"all websites get the same services."*
   * Asking for the six most commonly hired jobs has one right answer, so
   * every plumbing site came back with the same six. The first call now
   * asks for twelve and chooseServices() narrows them on the business
   * name. See utils/localOptions/chooseServices.js. */
  const { SERVICE_POOL } = require('./utils/localOptions/chooseServices');

  assert.strictEqual(asks[0].count, SERVICE_POOL);
  assert.ok(!asks[0].exclude || !asks[0].exclude.length, 'the first call excluded something');

  /* ASKING FOR SIX AGAIN WOULD HAND BACK THE SAME FOUR AND GET NOWHERE.
   * cleanServices() compares against `exclude`, so the names already kept
   * cannot come round a second time. */
  assert.strictEqual(asks[1].exclude.length, 4, 'the second call could return the same four');

  /* AND IT ASKS FOR MORE THAN THE SHORTFALL, WHICH IS NOT AN OVERSIGHT.
   *
   * The first version asked for exactly the two it was missing and took a
   * lemon-law build from four services to five. The prompt already tells the
   * model not to restate what it has been given, and it obeyed as far as it
   * reads the word: asked to avoid "New Car Lemon Law" it offered "Used Car
   * Lemon Law", which cleanServices() dropped as too similar.
   *
   *     THE MODEL'S IDEA OF A RESTATEMENT IS LOOSER THAN THE CLEANER'S.
   *     ASKING FOR EXACTLY ONE MORE LEAVES NO ROOM TO DISAGREE.
   *
   * The spare names cost nothing: servicesFrom() has always trimmed to
   * SERVICE_COUNT, and the test below this one still proves it. */
  assert.ok(asks[1].count > 2, `the second call asked for only ${asks[1].count}`);
});

await test('A BUILD THAT IS NOT SHORT STILL MAKES EXACTLY ONE CALL', async () => {
  /* The whole reason this is a top-up and not a bigger first request.
   * Asking for nine up front would have been one call instead of two and
   * would have changed the prompt for every trade — a plumbing site could
   * come back with a different six than it does today. */
  const { ask } = stub();
  let calls = 0;

  await generateLocalOptionsSite(base({
    ask,
    serviceNames: null,
    suggest: async () => { calls += 1; return suggestedShape(); },
  }));

  assert.strictEqual(calls, 1, `a full suggestion cost ${calls} calls`);
});

await test('AND IT GIVES UP RATHER THAN LOOPING, WITH A MESSAGE THAT EXPLAINS', async () => {
  /* A business with genuinely nothing more to suggest would otherwise ask
   * for ever. Two extra tries: enough for a practice whose first answer was
   * padded, cheap enough that the failure arrives in seconds.
   *
   * AND THE MESSAGE NAMES WHAT SURVIVED. "expected 6 services, got 4" is
   * true and tells whoever reads it nothing — not which four, not why the
   * other two went. It is the only thing a failed build in this mode ever
   * says, on a screen with nothing else on it. */
  const { ask, calls } = stub();
  let tries = 0;

  await assert.rejects(
    generateLocalOptionsSite(base({
      ask,
      serviceNames: null,
      suggest: async () => {
        tries += 1;
        return suggestedShape(tries === 1 ? NAMES.slice(0, 3) : []);
      },
    })),
    err => {
      assert.ok(/expected 6 services, got 3/.test(err.message), err.message);
      assert.ok(err.message.includes(NAMES[0]), 'it does not name what survived');
      assert.ok(/fewer distinct services/.test(err.message), 'it does not say why');

      return true;
    }
  );

  assert.strictEqual(tries, 2, `it asked ${tries} times`);
  assert.strictEqual(calls.length, 0, 'it paid for pages before counting them');
});

await test('and more than six is trimmed rather than refused', async () => {
  /* suggestServices can return more than asked for. Seven names is not a
   * broken request, it is a list to take six from. */
  const { ask } = stub();

  const { services } = await generateLocalOptionsSite(base({
    ask, serviceNames: [...NAMES, 'Gas Line Repair'],
  }));

  assert.strictEqual(services.length, SERVICE_COUNT);
  assert.ok(!services.some(s => 'Gas Line Repair' === s.name));
});

await test('servicesFrom slugifies once, where the slug is decided', async () => {
  /* The slug is the directory, the URL, the ring position and the
   * canonical. Deriving it twice is how two of them disagree. */
  assert.deepStrictEqual(servicesFrom(['Whole House Repiping']),
    [{ slug: 'whole-house-repiping', name: 'Whole House Repiping' }]);
});

/* ------------------------------------------------------------------------ */

section('A CALL THAT FAILS');

await test('A RATE LIMIT ON PAGE TWO IS RETRIED, NOT FATAL', async () => {
  const { ask, calls } = stub({ fail: 'Drain Cleaning', failTimes: 1 });

  const { files } = await generateLocalOptionsSite(base({ ask }));

  assert.ok(files['index.html'], 'the site was not built');
  assert.strictEqual(calls.length, 8, 'the failed call was not retried');
});

await test('AND SO IS A REPLY THAT IS NOT JSON — 28 October', async () => {
  /* THE ONE THAT WAS NOT RETRIED, AND COST A WHOLE BUILD.
   *
   * A six-page run on 28 October lost a page because the model's JSON was
   * missing the "]" that closed its last array. isRetryable() reads a
   * status code or looks for network wording in the message; a bad REPLY
   * has neither, so it fell through into the bucket for a malformed
   * REQUEST — the one thing it is right never to retry.
   *
   * A bad request cannot succeed on a second attempt. A bad reply usually
   * does. They were in the same bucket. */
  let asked = 0;

  const good = stub().ask;

  const ask = async (args) => {
    asked += 1;

    if (2 === asked) {
      const err = new Error(
        'Drain Cleaning: the model did not return JSON — Expected \',\' or \']\'');

      /* SET BY THE THROWER, which is utils/localOptions/generate.js in the
       * real path. This stub stands in for it exactly. */
      err.retryable = true;

      throw err;
    }

    return good(args);
  };

  const { files } = await generateLocalOptionsSite(base({ ask }));

  assert.ok(files['index.html'], 'one bad bracket still ended the build');
  assert.strictEqual(asked, 8, 'the unparseable reply was not re-asked');
});

await test('but an unflagged failure is still fatal, as it should be', async () => {
  /* THE COMPANION. Without it, "retry everything" would pass the test
   * above — and a genuinely bad request would be sent three times,
   * costing three times as much to fail. */
  let asked = 0;

  const good = stub().ask;

  const ask = async (args) => {
    asked += 1;
    if (2 === asked) throw new Error('something that cannot be fixed by asking again');
    return good(args);
  };

  await assert.rejects(generateLocalOptionsSite(base({ ask })), /cannot be fixed/);

  assert.strictEqual(asked, 2, 'an unretryable error was retried anyway');
});

await test('AND A PAGE THAT KEEPS FAILING STOPS THE WHOLE SITE', async () => {
  /* Ten pages is not a cheaper eleven-page site. It is a ring with a hole
   * in it, sold at the price of a whole one. */
  const { ask } = stub({ fail: 'Drain Cleaning', failTimes: 99 });

  await assert.rejects(generateLocalOptionsSite(base({ ask })), /429/);
});

await test('and it stops BEFORE paying for the pages after it', async () => {
  const { ask, calls } = stub({ fail: 'Drain Cleaning', failTimes: 99 });

  await generateLocalOptionsSite(base({ ask })).catch(() => {});

  /* One success, then the retries of page two, and nothing beyond it. */
  assert.ok(calls.length < 7, `it made ${calls.length} calls past the failure`);
  assert.ok(!calls.some(c => 'Sewer Line Repair' === c.label));
});

/* ------------------------------------------------------------------------ */

section('WHAT COMES BACK');

await test('the token usage is totalled across every call', async () => {
  const { ask } = stub();

  const { usage } = await generateLocalOptionsSite(base({ ask }));

  assert.strictEqual(usage.calls, 7);
  assert.strictEqual(usage.inputTokens, 700);
  assert.strictEqual(usage.outputTokens, 1400);
});

await test('AND A TRADE WITH NO PICTURES STILL PRODUCES A SITE', async () => {
  /* Eleven pages of written, billed-for content must not be withheld
   * because a photograph was absent. */
  const { ask } = stub();

  const { files, heroes } = await generateLocalOptionsSite(base({
    ask, business: { ...BUSINESS, trade: 'roofing' },
  }));

  assert.strictEqual(heroes.found.length, 0);
  assert.strictEqual(heroes.missing.length, 4);
  assert.ok(files['index.html']);
  assert.strictEqual(Object.keys(files).length, 16);
});

await test('a business with no trade is refused before anything is spent', async () => {
  const { ask, calls } = stub();

  await assert.rejects(
    generateLocalOptionsSite(base({ ask, business: { name: 'X' } })),
    /trade is required/
  );
  assert.strictEqual(calls.length, 0);
});

await test('and so is one with no url — the canonical has nothing to name', async () => {
  const { ask } = stub();

  await assert.rejects(
    generateLocalOptionsSite(base({ ask, url: '' })),
    /url is required/
  );
});

/* ------------------------------------------------------------------------ */

fs.rmSync(IMAGES, { recursive: true, force: true });

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

})();
