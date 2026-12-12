// test-business-shape.js
//
// What a business IS decides what the generator is allowed to say about it.
//
// The bug this exists to prevent had no error message. A dentist typed into
// the WordPress free-text business_type field resolved to the home-services
// shape, and the About page came out offering a workmanship warranty and free
// onsite estimates, the FAQ asked "How do I book a job with Smile Dental?",
// and the home page carried a table of prices. Nothing failed. It just shipped.
//
// So most of what follows is negative: not "does it produce the right words"
// but "is this word absent from a page where it would be a licensing problem".
//
//   node test-business-shape.js

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');

const shapeModule = require('./utils/businessShape');
const {
  BUSINESS_TYPES,
  DROPDOWN_TYPES,
  imageFolderFor,
  servicesHeading,
  SHAPES,
  TRUST_POINTS,
  businessShape,
  categoryFor,
  titleFor,
  entityFor,
  capabilities,
  wantsBadges,
  wantsPricingTable,
  parseTrustClaims,
  trustPoints,
  NONE_TICKED,
} = shapeModule;

const { slugify } = require('./utils/slugify');
const { createAboutUsPrompt } = require('./utils/createAboutUsPrompt');
const {
  createPagesPrompt, TRADE_VOCAB, DEFAULT_VOCAB,
  OPENERS, BODY, HEADING_STYLES, topicsFor, SHAPE_WORDS,
} = require('./utils/createPagesPrompt');
const { createLocationPagesPrompt, anglesFor } = require('./utils/createLocationPagesPrompt');
const { getFixedFaqQuestions, getFixedFaqFallbacks } = require('./utils/fixedFaqQuestions');
const { themesFor } = require('./utils/generateLocationFaq');
const { copyBadgeImages } = require('./utils/copyBadgeImages');
const { keptOn } = require('./utils/sectionToggle');
const { generatePricing, buildPrompt } = require('./utils/buildPricingTable');
const { injectIndexInterlinks, appendSentence } = require('./utils/injectIndexInterlinks');
const { injectPagesInterlinks } = require('./utils/injectPagesInterlinks');
const { imageExtension } = require('./utils/uploadExtension');
const {
  buildCaseStudySection, caseStudyHeading, wantsCaseStudy,
  buildPrompt: caseStudyPrompt, SHAPES_WITH_CASE_STUDY,
} = require('./utils/generateCaseStudy');

let passed = 0, failed = 0;
function test(name, fn) {
  try {
    const result = fn();

    // A test body that returns a promise would otherwise "pass" here and
    // reject somewhere else entirely — the try/catch above never sees it.
    // Every check in this file is synchronous; asyncTest is the way to write
    // one that is not.
    assert.ok(!result || typeof result.then !== 'function',
      'this test returned a promise — use asyncTest');

    console.log(`  ok    ${name}`); passed++;
  }
  catch (err) { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; }
}

const pending = [];
function asyncTest(name, fn) {
  pending.push(
    Promise.resolve()
      .then(fn)
      .then(() => { console.log(`  ok    ${name}`); passed++; })
      .catch(err => { console.log(`  FAIL  ${name}\n        ${err.message}`); failed++; })
  );
}

/* -------------------------------------------------------------------------
 * Helpers
 * ---------------------------------------------------------------------- */

const GLOBALS = (businessType, extra = {}) => ({
  businessName: 'Acme',
  location: 'Cedar Park, TX',
  businessType,
  ...extra,
});

function aboutPrompt(businessType, extra) {
  return createAboutUsPrompt({
    globalValues: GLOBALS(businessType, extra),
    keywords: ['one', 'two', 'three', 'four', 'five'],
  });
}

function servicePrompt(businessType, pageIndex = 0) {
  return createPagesPrompt({
    globalValues: GLOBALS(businessType),
    page: { keyword: 'a service' },
    keywords: ['one', 'two', 'three'],
    pageIndex,
  });
}

function locationPrompt(businessType, locationIndex = 0) {
  return createLocationPagesPrompt({
    globalForLoc: GLOBALS(businessType),
    keywords: ['one', 'two', 'three', 'four'],
    locationIndex,
  });
}

const byShape = shape => BUSINESS_TYPES.filter(t => t.shape === shape).map(t => t.label);

/* =========================================================================
 * 1. Resolution
 * ====================================================================== */

console.log('\nWhat shape is this business');

test('every dropdown type resolves to a real shape', () => {
  for (const entry of BUSINESS_TYPES) {
    assert.ok(SHAPES.includes(entry.shape), `${entry.label} has shape "${entry.shape}"`);
    assert.strictEqual(businessShape(entry.label), entry.shape, entry.label);
  }
});

test('an unknown type is generic, NOT home', () => {
  // The whole bug. fixedFaqQuestions' old businessShape() returned 'home' for
  // anything it did not recognise, on the reasoning that every supported type
  // except law firm was a trade. That stopped being true the moment anyone
  // typed something else into WordPress.
  // Veterinarian used to be here. It now resolves to medical, which is the
  // point of the health catch-all — an unknown type is one nobody thought of,
  // not one that was later given a home.
  for (const unknown of ['Yoga Studio', 'Wedding Photographer', 'Food Truck', 'Gutter Cleaning', '', null]) {
    assert.strictEqual(businessShape(unknown), 'generic', String(unknown));
  }
});

test('free text from the WordPress field still resolves', () => {
  const cases = {
    'Pediatric Dentist': 'medical',
    'dental office': 'medical',
    'Orthodontist': 'medical',
    'physical therapist': 'medical',
    'chiropractic': 'medical',
    'Personal Injury Attorney': 'professional',
    'law office': 'professional',
    'web development': 'project',
    'Roof Repair': 'home',
  };
  for (const [input, expected] of Object.entries(cases)) {
    assert.strictEqual(businessShape(input), expected, `"${input}"`);
  }
});

test('a word is not matched inside a longer word', () => {
  // 'law' is an alias fragment and 'lawn care' is a landscaper. A bare
  // indexOf() would have filed every lawn service as a law firm.
  assert.strictEqual(businessShape('Lawn Care'), 'home');
  assert.strictEqual(businessShape('lawn maintenance'), 'home');
});

test('the slug spelling and the spaced spelling agree', () => {
  // buildAboutUsPage looks these up through slugify() while every other caller
  // passes the raw label. The two maps disagreed about which form to key on,
  // so 'swimming pool contractor' and 'water damage restoration' — added in
  // spaced form to one copy — never matched the slugified lookup at all.
  for (const entry of BUSINESS_TYPES) {
    const slug = slugify(entry.label);
    assert.strictEqual(businessShape(slug), entry.shape, `${entry.label} -> ${slug}`);
    assert.strictEqual(titleFor(slug), entry.title, `${entry.label} -> ${slug}`);
    assert.strictEqual(categoryFor(slug), entry.category, `${entry.label} -> ${slug}`);
  }
});

test('the types that used to be missing are present', () => {
  for (const label of ['Dentist', 'Doctor', 'Chiropractor', 'Physical Therapy']) {
    assert.strictEqual(businessShape(label), 'medical', label);
  }
});

test('a general law firm is no longer given lemon law vocabulary', () => {
  // 'law firm' was hardwired to 'lemon law firm', so a family-law or
  // immigration practice was written out of repair orders, manufacturer
  // notices and mileage records.
  assert.strictEqual(categoryFor('Law Firm'), 'law firm');
  assert.strictEqual(categoryFor('Lemon Law'), 'lemon law firm');

  const page = servicePrompt('Law Firm');
  assert.ok(!/mileage records|repair orders|manufacturer notices/i.test(page),
    'a general law firm is still being handed lemon law nouns');
});

test('the noun phrase is grammatical for every type', () => {
  for (const entry of BUSINESS_TYPES) {
    const phrase = entityFor(entry.label);
    assert.ok(phrase && !/\s\s/.test(phrase) && !/\s$/.test(phrase), `"${phrase}"`);
    // "a local law firm company" and "a local dentistry" were both produced by
    // the ternary this replaced.
    assert.ok(!/\b(\w+)\s+\1\b/.test(phrase), `"${phrase}" repeats a word`);
  }
  assert.strictEqual(entityFor('Dentist'), 'dental practice');
  assert.strictEqual(entityFor('Law Firm'), 'law firm');
  assert.strictEqual(entityFor('Plumbing'), 'plumbing company');
});

/* =========================================================================
 * 2. Badges
 * ====================================================================== */

console.log('\nBadges are home services only');

test('only the home shape wants badges', () => {
  for (const entry of BUSINESS_TYPES) {
    assert.strictEqual(wantsBadges(entry.label), entry.shape === 'home', entry.label);
  }
  assert.strictEqual(wantsBadges('Yoga Studio'), false);
});

test('copyBadgeImages writes nothing for a dentist', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'badge-'));
  const result = copyBadgeImages(dir, GLOBALS('Dentist'));

  assert.strictEqual(result.awardBadge, '', 'an award badge was produced');
  assert.strictEqual(result.licensedBadge, '', 'a licensed badge was produced');
  assert.strictEqual(result.awardBadgeAlt, '');
  assert.strictEqual(result.licensedBadgeAlt, '');
});

test('the guard is in copyBadgeImages, not only in its caller', () => {
  // buildAboutUsPage already decides this before calling. The guard is
  // repeated inside so that a second caller added later cannot reintroduce
  // the problem by forgetting to ask.
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'copyBadgeImages.js'), 'utf8');
  assert.ok(/wantsBadges\s*\(/.test(src), 'copyBadgeImages does not check the shape itself');
});

/* =========================================================================
 * 3. Pricing
 * ====================================================================== */

console.log('\nThe pricing table');

test('home and project get one; medical, professional and generic do not', () => {
  assert.strictEqual(wantsPricingTable('Plumbing'), true);
  assert.strictEqual(wantsPricingTable('Web Design'), true);
  assert.strictEqual(wantsPricingTable('Dentist'), false);
  assert.strictEqual(wantsPricingTable('Law Firm'), false);
  assert.strictEqual(wantsPricingTable('Yoga Studio'), false);
});

asyncTest('generatePricing returns nothing for a doctor, without calling the model', async () => {
  // Also the point of the early return: no API call, no credit spent
  // generating rows that would only be discarded. If the guard were removed
  // this would not merely fail — it would throw, because there is no API key
  // in the test environment.
  for (const label of ['Doctor', 'Dentist', 'Law Firm', 'Yoga Studio']) {
    const rows = await generatePricing({ businessType: label, location: 'Cedar Park, TX' });
    assert.deepStrictEqual(rows, [], label);
  }
});

test('project work gets units that mean something for it', () => {
  const units = capabilities('Web Design').pricingUnits;
  assert.ok(units.includes('per project'), 'no "per project"');
  assert.ok(!units.includes('per sq ft'), '"per sq ft" offered to a web designer');
  assert.ok(!units.includes('per linear ft'), '"per linear ft" offered to a web designer');

  const prompt = buildPrompt({ businessType: 'Web Design', location: 'Cedar Park, TX' });
  assert.ok(prompt.includes('"per project"'), 'the prompt does not offer "per project"');
  assert.ok(!prompt.includes('per linear ft'), 'the prompt still offers "per linear ft"');
});

test('the home units are unchanged', () => {
  assert.deepStrictEqual(
    capabilities('Plumbing').pricingUnits,
    ['per job', 'per hour', 'per unit', 'per sq ft', 'per linear ft']
  );
});

test('the estimate notice does not assume a building for project work', () => {
  // The home wording ends "...a free, no-obligation quote for your property".
  // A web design studio has no property to quote on.
  assert.ok(capabilities('Plumbing').pricingNotice.includes('your property'));
  assert.ok(!capabilities('Web Design').pricingNotice.includes('your property'),
    'the project notice still asks about a property');
});

/* =========================================================================
 * 4. Trust points
 * ====================================================================== */

console.log('\nTrust points');

test('the home list is exactly what it always was', () => {
  // The point of the default-ticked flags. An existing customer regenerating
  // their site must not get a different About page because of this change.
  const t = trustPoints('Plumbing', {});
  assert.strictEqual(t.count, 8, 'the count changed');
  assert.deepStrictEqual(t.pinned, ['Visa, Mastercard and most major cards accepted']);
  assert.deepStrictEqual(t.pool, [
    'flexible scheduling',
    'licensed, insured and bonded',
    'accredited by local authorities',
    '5-star rated by local customers',
    'same-day service available',
    'free onsite estimates',
    'workmanship warranty',
    'upfront pricing, no hidden fees',
    'family owned and operated',
  ]);
});

test('the 24 hour claim is still driven by the wizard toggle', () => {
  assert.ok(!trustPoints('Plumbing', {}).pinned.includes('Open 24 hours, 7 days a week'));
  assert.ok(trustPoints('Plumbing', { is24Hours: true })
    .pinned.includes('Open 24 hours, 7 days a week'));
});

test('a claim is never offered unless it was ticked', () => {
  const t = trustPoints('Dentist', { claims: 'insurance' });
  assert.ok(t.pool.includes('most insurance plans accepted'), 'the ticked claim is missing');
  assert.ok(!t.pool.includes('licensed and state-registered'), 'an unticked claim leaked in');
  assert.ok(!t.pool.includes('emergency appointments available'), 'an unticked claim leaked in');
});

test('WHAT IS TICKED IS WHAT APPEARS, AND NOTHING ELSE', () => {
  /* Each shape used to carry an `always` list, added to every page whatever
   * the form said. A chiropractor ticked two boxes and got six points — four
   * of them never shown in the wizard, which states in as many words that
   * "anything left unticked is never written".
   *
   * Two ticks now mean two. The grid rule survives as the EVEN rule only: the
   * odd item out would sit alone in a two-column list, so it is dropped. */
  const t = trustPoints('Chiropractor', { claims: 'insurance,family' });
  assert.strictEqual(t.count, 2, 'ticking two produced something other than two');

  const shown = [...t.pinned, ...t.pool].slice(0, t.count);
  assert.deepStrictEqual(shown, [
    'most insurance plans accepted',
    "family and children's care welcome",
  ]);
});

test('no shape smuggles in a point that was never offered', () => {
  /* The `always` lists are gone. If one comes back — or a new shape is added
   * with one — this is where it is caught, before a customer reads a claim
   * their business never made. */
  for (const shape of SHAPES) {
    assert.ok(!TRUST_POINTS[shape].always,
      `${shape} has an always list again; those points cannot be unticked`);
  }

  for (const label of ['Chiropractor', 'Law Firm', 'Web Design', 'Yoga Studio', 'Plumbing']) {
    const offered = new Set(
      TRUST_POINTS[businessShape(label)].optIn.map(c => c.label));
    const t = trustPoints(label, {});
    for (const point of [...t.pinned, ...t.pool]) {
      assert.ok(offered.has(point),
        `${label}: "${point}" is on the page but not in the wizard`);
    }
  }
});

test('ticking nothing renders nothing, rather than four statements of its own', () => {
  for (const label of ['Dentist', 'Law Firm', 'Web Design', 'Yoga Studio']) {
    const t = trustPoints(label, { claims: NONE_TICKED });
    assert.strictEqual(t.count, 0, `${label} wrote trust points nobody ticked`);
  }
});

test('an owner who touches nothing gets what they always got', () => {
  /* The promoted entries are ticked by default, so a regenerated site is
   * unchanged unless the owner actively unticks something. */
  for (const label of ['Dentist', 'Law Firm', 'Web Design', 'Yoga Studio']) {
    const t = trustPoints(label, {});
    assert.strictEqual(t.count, 4, `${label}: the defaults no longer fill a 2x2 grid`);
  }
});

test('the count stays even, so the two-column grid has no lone item', () => {
  const three = trustPoints('Chiropractor', { claims: 'insurance,family,evenings' });
  assert.strictEqual(three.count, 2, 'an odd count reached the grid');

  const five = trustPoints('Chiropractor', { claims: 'insurance,family,evenings,parking,licensed' });
  assert.strictEqual(five.count, 4);
});

test('"none of them are true" is not confused with "never asked"', () => {
  // An empty string is what a client predating this field posts, and those
  // have to keep the historical defaults. '-' is a deliberate answer.
  assert.ok(parseTrustClaims('', 'Plumbing').length > 0, 'an old client lost its claims');
  assert.ok(parseTrustClaims(undefined, 'Plumbing').length > 0);
  assert.deepStrictEqual(parseTrustClaims(NONE_TICKED, 'Plumbing'), [],
    'unticking everything silently restored the defaults');
});

test('unticking a claim also removes it from the prose', () => {
  // "family owned and operated" appears twice — once in the grid and once as
  // something paragraph 2 must cover. Removing it from one and not the other
  // is worse than not having the checkbox at all.
  const on = aboutPrompt('Plumbing');
  assert.ok(/family owned and operated/.test(on), 'precondition failed');

  const off = aboutPrompt('Plumbing', { trustClaims: 'cards,licensed,sameDay,estimates' });
  assert.ok(!/family owned and operated/.test(off),
    'the claim is still asserted in paragraph 2 after being unticked');
});

/* =========================================================================
 * 5. The claims that must never be generated
 * ====================================================================== */

console.log('\nNothing regulated reaches a medical or legal page');

// Phrases that are ordinary marketing for a contractor and a problem for a
// practice: a warranty on a person's body, an estimate for a consultation, an
// unqualified rating claim on a site governed by advertising rules.
const BANNED = {
  medical: [
    /workmanship warranty/i,
    /free onsite estimates?/i,
    /5-star rated/i,
    /same-day service available/i,
    /accredited by local authorities/i,
    /licensed, insured and bonded/i,
    /\bhomeowner\b/i,
    /written estimate/i,
  ],
  professional: [
    /workmanship warranty/i,
    /free onsite estimates?/i,
    /5-star rated/i,
    /same-day service available/i,
    /accredited by local authorities/i,
    /licensed, insured and bonded/i,
    /\bhomeowner\b/i,
    /written estimate/i,
  ],
  project: [
    /workmanship warranty/i,
    /free onsite estimates?/i,
    /5-star rated/i,
    /accredited by local authorities/i,
    /licensed, insured and bonded/i,
    /\bhomeowner\b/i,
  ],
  generic: [
    /workmanship warranty/i,
    /free onsite estimates?/i,
    /5-star rated/i,
    /accredited by local authorities/i,
    /licensed, insured and bonded/i,
    /\bhomeowner\b/i,
  ],
};

for (const shape of ['medical', 'professional', 'project', 'generic']) {
  const labels = shape === 'generic' ? ['Yoga Studio'] : byShape(shape);

  test(`${shape}: no trades claim survives into any prompt`, () => {
    for (const label of labels) {
      // Every claim ticked — the worst case, not the default one.
      const everything = (TRUST_POINTS[shape].optIn || []).map(c => c.id).join(',');
      const prompts = [
        ['about', aboutPrompt(label, { trustClaims: everything, is24Hours: true })],
        ['service', servicePrompt(label)],
        ['location', locationPrompt(label, 5)],
      ];

      for (const [which, text] of prompts) {
        for (const banned of BANNED[shape]) {
          assert.ok(!banned.test(text),
            `${label} ${which} page matched ${banned}`);
        }
      }
    }
  });
}

test('the About prompt no longer asserts credentials as fact', () => {
  // It used to say: "Every business on this platform is genuinely licensed,
  // insured, bonded and accredited, and holds a 5-star rating, so those claims
  // are accurate." Nobody had checked that about the business being written.
  for (const label of ['Plumbing', 'Dentist', 'Law Firm', 'Web Design', 'Yoga Studio']) {
    assert.ok(!/those claims are accurate/i.test(aboutPrompt(label)), label);
    assert.ok(!/genuinely licensed/i.test(aboutPrompt(label)), label);
  }
});

test('a medical page is told not to promise an outcome', () => {
  for (const label of byShape('medical')) {
    const about = aboutPrompt(label);
    const service = servicePrompt(label);
    assert.ok(/painless|guaranteed|promise an outcome|Do not promise a result/i.test(about + service),
      `${label} carries no rule against promising a result`);
  }
});

test('a legal page is told not to predict a result', () => {
  for (const label of byShape('professional')) {
    const text = aboutPrompt(label) + servicePrompt(label);
    assert.ok(/predict/i.test(text), `${label} carries no rule against predicting an outcome`);
    assert.ok(/testimonial/i.test(text), `${label} carries no rule about testimonials`);
  }
});

test('the contingency claim is never on by default', () => {
  // True only of some practices, and most states require a costs disclaimer
  // printed alongside it.
  const entry = TRUST_POINTS.professional.optIn.find(c => c.id === 'contingency');
  assert.ok(entry, 'the contingency claim is missing');
  assert.strictEqual(entry.default, false, 'contingency billing defaults to ON');
  assert.ok(entry.note && /disclaimer/i.test(entry.note), 'no warning is shown to the owner');
  assert.ok(!trustPoints('Law Firm', {}).pool.includes(entry.label));
});

/* =========================================================================
 * 5b. Headings, and where the service cards live
 * ====================================================================== */

console.log('\nThe services section');

test('the heading names the trade', () => {
  assert.strictEqual(servicesHeading('Plumbing'), 'Plumbing Services We Offer');
  assert.strictEqual(servicesHeading('Lemon Law'), 'Lemon Law Services We Offer');
  assert.strictEqual(servicesHeading('Physical Therapy'), 'Physical Therapy Services We Offer');
});

test('the heading uses the trade, not the job title', () => {
  // titleFor('Dentist') is "Dentist", and "Dentist Services We Offer" is not a
  // sentence. Same for "Electrician Services We Offer".
  assert.strictEqual(servicesHeading('Dentist'), 'Dental Services We Offer');
  assert.strictEqual(servicesHeading('Electrician'), 'Electrical Services We Offer');
  assert.strictEqual(servicesHeading('Chiropractor'), 'Chiropractic Services We Offer');
  assert.strictEqual(servicesHeading('Law Firm'), 'Legal Services We Offer');
});

test('every type produces a heading that reads as English', () => {
  for (const entry of BUSINESS_TYPES) {
    const h = servicesHeading(entry.label);
    assert.ok(h.endsWith(' Services We Offer'), entry.label);
    assert.ok(!/\b(\w+)\s+\1\b/i.test(h), `"${h}" repeats a word`);
    // "Services Services We Offer"
    assert.ok(!/Services Services/i.test(h), `"${h}"`);
  }
});

test('an unknown type still gets a usable heading', () => {
  assert.strictEqual(servicesHeading('Yoga Studio'), 'Yoga Studio Services We Offer');
  assert.strictEqual(servicesHeading(''), 'Services We Offer');
});

test('the About prompt asks for that exact heading', () => {
  const prompt = aboutPrompt('Lemon Law');
  assert.ok(prompt.includes("'Lemon Law Services We Offer'"), 'the heading is not requested');
  assert.ok(prompt.includes('"Lemon Law Services We Offer"'), 'the JSON skeleton disagrees');
});

test('the numbered list and the JSON skeleton agree on section order', () => {
  // They did not. The list said 2 = "What Makes Us Stand Out?" and 3 =
  // "Services We Offer", while the JSON skeleton said the opposite. The model
  // followed the skeleton, so the services copy landed in section2 — and the
  // service cards, which the template nests in a fixed section, ended up under
  // the wrong heading. Whichever the model follows, it has to get one answer.
  const prompt = aboutPrompt('Plumbing');

  const listServices = prompt.indexOf("2. 'Plumbing Services We Offer'");
  const listStandOut = prompt.indexOf("3. 'What Makes Us Stand Out?'");
  assert.ok(listServices > -1, 'services is not section 2 in the list');
  assert.ok(listStandOut > -1, 'stand out is not section 3 in the list');

  const skeleton = prompt.slice(prompt.indexOf('"section2"'));
  const jsonServices = skeleton.indexOf('Plumbing Services We Offer');
  const jsonStandOut = skeleton.indexOf('What Makes Us Stand Out?');
  assert.ok(jsonServices > -1 && jsonStandOut > -1, 'a heading is missing from the skeleton');
  assert.ok(jsonServices < jsonStandOut, 'the skeleton still has them the other way round');
});

test('and the model labels agree with the prompt about which is which', () => {
  // THE OTHER HALF OF THE FIX ABOVE, FOUND MONTHS LATER. The prompt was
  // corrected so that section2 is the services block; buildAboutUsPage's
  // labels were not, and went on calling section2 "What Makes Us Stand Out"
  // and section3 "Services We Offer".
  //
  // A label is the only human-readable name either block has — it names the
  // panel in the WordPress export and the block on the Cloudflare edit
  // screen — and nothing in the app READS one, which is exactly why a
  // mislabelling survives. It surfaced only when the edit screen printed the
  // label and the heading one above the other and they disagreed.
  //
  // Tied to servicesHeading() rather than to a literal, so the two files
  // cannot drift apart again without this failing.
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'buildAboutUsPage.js'), 'utf8');

  const label = key => {
    const m = src.match(new RegExp(`key:\\s*'${key}',\\s*label:\\s*'([^']*)'`));
    assert.ok(m, `${key} has no label in buildAboutUsPage`);
    return m[1];
  };

  assert.strictEqual(label('section2'), servicesHeading(''),
    'section2 holds the services block but is not labelled as one');
  assert.match(label('section3'), /Stand Out/,
    'section3 holds the stand-out block but is not labelled as one');
});

test('the service cards sit in the services section, once', () => {
  const tpl = fs.readFileSync(path.join(__dirname, 'src', 'aboutUsTemplate.html'), 'utf8');

  assert.strictEqual((tpl.match(/\{\{SERVICE_CARDS\}\}/g) || []).length, 1,
    'the placeholder appears more than once');

  const cards = tpl.indexOf('{{SERVICE_CARDS}}');
  const section2 = tpl.indexOf('class="bg-secondary-subtle text-two-images-section section-2"');
  const section3 = tpl.indexOf('class="bg-secondary-subtle text-two-images-section section-3"');

  assert.ok(section2 > -1 && section3 > section2, 'the template sections moved');
  assert.ok(cards > section2 && cards < section3,
    'the cards are not inside section-2 — they are the services, not "what makes us stand out"');
});

test('the WordPress model nests the cards in the same section as the HTML', () => {
  // The exported theme and the downloaded site have drifted on exactly this
  // before. Moving the placeholder without moving nestIn is how it happens.
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'buildAboutUsPage.js'), 'utf8');
  assert.ok(/serviceCardsSection\(serviceCards,\s*\{\s*nestIn:\s*'section2'\s*\}\)/.test(src),
    'nestIn still points at the old section');
  assert.ok(/findIndex\(sec => sec\.key === 'section2'\)/.test(src),
    'the model inserts the cards after the wrong section');
});

test('the prompt forbids the name-then-trade doubling', () => {
  // "San Jose Lemon Law Lemon Law Attorney services are available" shipped.
  assert.ok(/straight in front of the trade/i.test(aboutPrompt('Lemon Law')));
});

/* =========================================================================
 * 5c. Alt text follows the photographs
 * ====================================================================== */

console.log('\nAlt text');

test('Lemon Law gets the alt text for the images it actually uses', () => {
  const { buildAltText } = require('./utils/buildAltText');

  const lemon = buildAltText(GLOBALS('Lemon Law', { siteMode: 'rankfast' }), 'aboutIndex');

  assert.ok(Object.keys(lemon).length > 0,
    'every image on a Lemon Law site ships with alt="" — altText/lemon-law.js does not exist');
});

test('⚠ AND LAW FIRM GETS DIFFERENT ALT TEXT, BECAUSE IT HAS DIFFERENT PHOTOGRAPHS', () => {
  /* THIS TEST USED TO ASSERT THE OPPOSITE, and was right to.
   *
   * Until 11 December, Law Firm borrowed the lemon law photographs, so the
   * two types HAD to describe the same pictures with the same words — any
   * difference meant the alt text had stopped following the images.
   *
   * src/predefined-images/lawyer/ now exists, Law Firm points at it, and
   * utils/altText/lawyer.js describes it. So the two sets must now DIFFER,
   * and for the same underlying reason: alt text follows the photographs. If
   * these came back equal it would mean Law Firm had fallen back to the
   * lemon-car descriptions — the exact mismatch the old test was guarding,
   * reached from the other side.
   *
   * SO THE INVARIANT NEVER CHANGED. What changed is which folder Law Firm
   * uses, and this test is the same assertion re-aimed.
   *
   * It checks the alt text is NON-EMPTY first. `{}` differs from the lemon
   * law set too, and that is what buildAltText returns when the descriptions
   * file is missing — so inequality alone would pass with every image on
   * every law firm site shipping alt="". */
  const { buildAltText } = require('./utils/buildAltText');

  const lemon = buildAltText(GLOBALS('Lemon Law', { siteMode: 'rankfast' }), 'aboutIndex');
  const law = buildAltText(GLOBALS('Law Firm', { siteMode: 'rankfast' }), 'aboutIndex');

  assert.ok(Object.keys(law).length > 0,
    'every image on a Law Firm site ships with alt="" — altText/lawyer.js does not exist');
  assert.notDeepStrictEqual(law, lemon,
    'Law Firm is still describing the lemon-car photographs');

  /* AND THE WORDS ARE ABOUT WHAT IS IN THE PICTURES. The lawyer folder has
   * no cars in it, so a line mentioning one means the file was copied rather
   * than written. */
  for (const text of Object.values(law)) {
    assert.ok(!/\b(lemon|car|vehicle|dealership)\b/i.test(text),
      `a Law Firm image is described as "${text}"`);
  }
});

test('alt text and photographs come from the same folder', () => {
  const alt = fs.readFileSync(path.join(__dirname, 'utils', 'buildAltText.js'), 'utf8');
  const about = fs.readFileSync(path.join(__dirname, 'utils', 'buildAboutUsPage.js'), 'utf8');

  assert.ok(/imageFolderFor\(/.test(alt),
    'buildAltText still slugifies the type, so a shared folder gets no alt text');
  assert.ok(/const businessType = imageFolderFor\(/.test(about),
    'the About page still builds its image paths from slugify() — Lemon Law finds no hero images');
});

test('Law Firm is selectable now that it has photographs of its own', () => {
  /* THE TEST THIS REPLACES asserted `listed === false`, with the reason in
   * its name: "unlisted until it has photographs of its own". The folder is
   * there, so the condition is met and the assertion flips.
   *
   * ⚠ THE FLIP IS ONLY HALF OF IT. `listed: true` with no photographs builds
   * a complete site with nothing on it — copyPageImage warns and skips — so
   * what makes this safe is not the flag but the folder, and the folder is
   * checked by 'EVERYTHING KEYED BY THE IMAGE FOLDER NAME EXISTS ON DISK'
   * further down, which covers every dropdown type including this one.
   *
   * And the alias still has to resolve. That was the whole point of keeping
   * the entry while it was hidden: free text typed as "law office" into
   * WordPress's business_type field had to find the professional shape
   * rather than fall through to generic. */
  const entry = BUSINESS_TYPES.find(t => t.label === 'Law Firm');

  assert.notStrictEqual(entry.listed, false,
    'Law Firm is hidden, but src/predefined-images/lawyer/ exists — nothing is waiting on');
  assert.strictEqual(imageFolderFor('Law Firm'), 'lawyer',
    'Law Firm is selectable and pointed at somebody else\'s photographs');
  assert.strictEqual(businessShape('law office'), 'professional', 'it must still resolve');
});

/* =========================================================================
 * 5d. Wording the model is not allowed to improve
 * ====================================================================== */

console.log('\nTrust point wording');

test('a regulated shape is told to copy the strings verbatim', () => {
  // On a real law firm build the model turned "confidential case review" into
  // "Free confidential case review". It invented the word "free", which on an
  // attorney's site is a fee claim nobody ticked a box for.
  for (const label of ['Dentist', 'Lemon Law', 'Web Design', 'Yoga Studio']) {
    /* Ticked ids have to EXIST for the shape under test. This used to pass
     * 'freeConsult,licensed,cards' to all four — ids that Web Design does not
     * have — and the prompt still carried a full list, because the shape's
     * `always` points made up the numbers. With those gone, a fixture that
     * ticks nothing real produces an empty list and the assertion below has
     * nothing to find. */
    const ids = TRUST_POINTS[businessShape(label)].optIn
      .filter(c => c.id !== 'open24')
      .slice(0, 4)
      .map(c => c.id)
      .join(',');
    const prompt = aboutPrompt(label, { trustClaims: ids });
    assert.ok(/EXACTLY as written above, word for word/.test(prompt), label);
    assert.ok(/especially not a\s+price or availability word/.test(prompt), label);
    assert.ok(!/Write those as benefits/.test(prompt),
      `${label} is still told to paraphrase the list`);
  }
});

test('home still writes them as benefits', () => {
  // Unchanged on purpose — this is the copy existing customers already have.
  const prompt = aboutPrompt('Plumbing');
  assert.ok(/Write those as benefits/.test(prompt));
  assert.ok(!/EXACTLY as written above/.test(prompt));
});

/* =========================================================================
 * 5e. Interlinks are sentences, not nested paragraphs
 * ====================================================================== */

console.log('\nInterlink markup');

test('no injector appends a block element into a paragraph', () => {
  // Every consumer wraps these strings — the template writes
  // <p>{{SECTION2_P2}}</p> — so appending "<p>Learn more...</p>" produced
  // <p>text<p>Learn more...</p></p>. Browsers close the outer <p> early, so
  // the markup, the DOM and the tree the WordPress exporter walks were three
  // different shapes.
  for (const file of ['injectIndexInterlinks.js', 'injectPagesInterlinks.js']) {
    const src = fs.readFileSync(path.join(__dirname, 'utils', file), 'utf8');
    assert.ok(!/originalParagraph\}<p>/.test(src),
      `${file} still nests a <p> inside a paragraph`);
  }
});

test('the index fallback link is a sentence', () => {
  const sections = { section2: { paragraphs: ['first', 'Some copy with no matching phrase'] } };
  const out = injectIndexInterlinks(
    { siteMode: 'lead', location: 'Cedar Park, TX' },
    [{ filename: 'water-heater-repair.html' }],
    ['water-heater-repair'],
    sections
  );

  const p = out.section2.paragraphs[1];
  assert.ok(/<a href=/.test(p), 'no link was injected');
  assert.ok(!/<p>/.test(p), `a paragraph tag was appended: ${p}`);
  assert.ok(/no matching phrase\. Learn more/.test(p), `the join is wrong: ${p}`);
});

test('the pages fallback link is a sentence too', () => {
  const sections = { s: { paragraphs: ['Some copy with no matching phrase', 'second'] } };
  const out = injectPagesInterlinks(
    { businessType: 'Plumbing', businessName: 'Acme', location: 'Cedar Park, TX' },
    [], { filename: 'x.html' },
    [{ slug: 'contact', href: 'contact.html' }],
    sections, 'Cedar Park, TX'
  );

  const p = out.s.paragraphs[0];
  assert.ok(/<a href="contact.html">/.test(p), 'no contact link');
  assert.ok(!/<p>/.test(p), `a paragraph tag was appended: ${p}`);
});

test('a paragraph already ending in punctuation does not gain a second full stop', () => {
  assert.strictEqual(appendSentence('It ended here.'), 'It ended here.');
  assert.strictEqual(appendSentence('It ended here'), 'It ended here.');
  assert.strictEqual(appendSentence('Did it?'), 'Did it?');
  assert.strictEqual(appendSentence('  spaced  '), 'spaced.');
  assert.strictEqual(appendSentence(''), '');
});

test('the appended contact line suits the business', () => {
  // "for a free, no-obligation quote" is a trades sentence. On a dental
  // practice it is the wrong verb, and on a law firm "free" is a fee claim.
  const tail = (businessType) => {
    const sections = { s: { paragraphs: ['Some copy with no matching phrase', 'second'] } };
    return injectPagesInterlinks(
      { businessType, businessName: 'Acme', location: 'Cedar Park, TX' },
      [], { filename: 'x.html' },
      [{ slug: 'contact', href: 'contact.html' }],
      sections, 'Cedar Park, TX'
    ).s.paragraphs[0];
  };

  assert.ok(/free, no-obligation quote/.test(tail('Plumbing')), 'home wording changed');
  assert.ok(/book an appointment/.test(tail('Dentist')), tail('Dentist'));
  assert.ok(/initial consultation/.test(tail('Lemon Law')), tail('Lemon Law'));

  for (const label of ['Dentist', 'Lemon Law', 'Yoga Studio']) {
    assert.ok(!/quote/.test(tail(label)), `${label} is still offered a quote`);
  }
});

/* =========================================================================
 * 5f. Uploaded files keep a usable extension
 * ====================================================================== */

console.log('\nUpload extensions');

test('a named upload keeps its own extension', () => {
  assert.strictEqual(imageExtension({ originalname: 'logo.png', mimetype: 'image/png' }), '.png');
  assert.strictEqual(imageExtension({ originalname: 'LOGO.WEBP', mimetype: 'image/webp' }), '.webp');
  // Not normalised to .jpg — renaming a file nobody asked to rename is its own
  // small surprise.
  assert.strictEqual(imageExtension({ originalname: 'a.jpeg', mimetype: 'image/jpeg' }), '.jpeg');
});

test('an upload with no extension falls back to its MIME type', () => {
  // This is the bug: <img src="assets/san-jose-lemon-law-logo">, a file on disk
  // with no extension and a URL with no extension. The build succeeded and the
  // logo did not load.
  assert.strictEqual(imageExtension({ originalname: 'image', mimetype: 'image/png' }), '.png');
  assert.strictEqual(imageExtension({ originalname: 'blob', mimetype: 'image/jpeg' }), '.jpg');
  assert.strictEqual(imageExtension({ originalname: '', mimetype: 'image/webp' }), '.webp');
  assert.strictEqual(imageExtension({ originalname: 'logo.v2', mimetype: 'image/png' }), '.png');
  // Some clients send a charset alongside the type.
  assert.strictEqual(imageExtension({ originalname: 'x', mimetype: 'image/png; charset=binary' }), '.png');
});

test('it never returns an empty string', () => {
  for (const file of [{}, null, undefined, { originalname: 'x', mimetype: 'application/octet-stream' }]) {
    const ext = imageExtension(file);
    assert.ok(ext && ext.startsWith('.'), `got ${JSON.stringify(ext)}`);
  }
});

test('runGeneration uses it rather than path.extname', () => {
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'runGeneration.js'), 'utf8');
  assert.ok(/const ext = imageExtension\(file\)/.test(src),
    'the upload loop still reads the extension straight off originalname');
  assert.ok(!/const ext = path\.extname\(file\.originalname\)/.test(src));
});

/* =========================================================================
 * 5g. Service pages differ from each other
 * ====================================================================== */

console.log('\nService page variety');

test('every service page on a site gets a different set of topics', () => {
  // The bug: all four section briefs were fixed, so ten service pages were
  // the same four topics in the same order and only the trade nouns changed.
  // Two related services — Water Heater Repair and Water Heater Installation
  // — got near-identical prompts and came back near-identical, which is how
  // Google ends up picking its own canonical for one of them.
  //
  // 5 openers and 7 body topics with a stride of 3: the combination repeats
  // only every 35 pages, and no site has that many services.
  for (const shape of SHAPES) {
    const seen = new Set();
    for (let i = 0; i < 12; i++) {
      seen.add(topicsFor(shape, i).map(t => t.id).join('|'));
    }
    assert.strictEqual(seen.size, 12, `${shape} repeats a topic set within 12 pages`);
  }
});

test('adjacent pages share at most one body topic', () => {
  // Adjacent is where it matters: similar services tend to sit next to each
  // other in the list the customer types. A stride of 1 would have every
  // consecutive pair sharing two of three.
  for (const shape of SHAPES) {
    for (let i = 0; i < 12; i++) {
      const a = new Set(topicsFor(shape, i).slice(1).map(t => t.id));
      const b = topicsFor(shape, i + 1).slice(1).map(t => t.id);
      const shared = b.filter(id => a.has(id));
      assert.ok(shared.length <= 1,
        `${shape} pages ${i}/${i + 1} share ${shared.length} body topics: ${shared}`);
    }
  }
});

test('no shape is short of topics', () => {
  // A topic skipped for one shape left it 6 body topics instead of 7, and a
  // stride of 3 into 6 has a period of 2 — a dentist's ten service pages
  // cycled through two topic sets. The rotation only works while every shape
  // has the same coprime count.
  for (const shape of SHAPES) {
    const available = BODY.filter(t => !(t.skipShapes || []).includes(shape));
    assert.strictEqual(available.length, BODY.length,
      `${shape} has ${available.length} body topics, not ${BODY.length}`);
  }
  assert.strictEqual(BODY.length, 7);
  assert.strictEqual(OPENERS.length, 5);
});

test('the opener always leads and always carries the SEO heading', () => {
  for (const shape of SHAPES) {
    for (let i = 0; i < 8; i++) {
      const [first] = topicsFor(shape, i);
      assert.ok(OPENERS.some(o => o.id === first.id),
        `${shape} page ${i} opens on a body topic`);
    }
  }

  const prompt = servicePrompt('Plumbing', 0);
  assert.ok(/This section leads the page, so write an SEO-first heading/.test(prompt));
});

test('two pages for the same business produce different prompts', () => {
  const a = servicePrompt('Plumbing', 0);
  const b = servicePrompt('Plumbing', 1);
  assert.notStrictEqual(a, b, 'page 0 and page 1 get identical prompts');

  // Not merely different — different TOPICS, which is the point.
  const titlesOf = p => [...p.matchAll(/^\d\. (.+)$/gm)].map(m => m[1]);
  assert.notDeepStrictEqual(titlesOf(a), titlesOf(b));
});

test('the heading style rotates independently of the topics', () => {
  // So that two pages which happen to share a topic still do not share a
  // heading shape. 5 openers, 7 body topics, 4 heading styles.
  const styles = new Set();
  for (let i = 0; i < 4; i++) {
    const m = servicePrompt('Plumbing', i).match(/HEADINGS on this page: ([^.]+)\./);
    assert.ok(m, `page ${i} carries no heading style`);
    styles.add(m[1]);
  }
  assert.strictEqual(styles.size, 4, 'the heading style does not vary');
});

test('an out-of-range or missing index still builds a page', () => {
  // pageIndex arrives from Object.entries(), so it is a string, and a resumed
  // job could hand over anything.
  for (const idx of [undefined, null, -1, '3', 999, NaN]) {
    const topics = topicsFor('home', idx);
    assert.strictEqual(topics.length, 4, String(idx));
    assert.ok(topics.every(t => t && t.id), String(idx));
  }
});

console.log('\nService page wording follows the shape');

test('the reader is named correctly for the business', () => {
  // "What a homeowner should check before hiring anyone" was being asked on a
  // dental page.
  assert.strictEqual(SHAPE_WORDS.home.who, 'homeowner');
  assert.strictEqual(SHAPE_WORDS.medical.who, 'patient');
  assert.strictEqual(SHAPE_WORDS.professional.who, 'client');

  for (const shape of ['medical', 'professional', 'project', 'generic']) {
    const label = shape === 'generic'
      ? 'Yoga Studio'
      : BUSINESS_TYPES.find(t => t.shape === shape).label;

    for (let i = 0; i < 8; i++) {
      assert.ok(!/\bhomeowner\b/i.test(servicePrompt(label, i)),
        `${label} page ${i} calls the reader a homeowner`);
    }
  }
});

test('a medical or legal page is never asked for a price', () => {
  // The cost topic is offered to every shape — suppressing the price TABLE is
  // about publishing figures, while explaining how fees or cover work is what
  // those visitors most want. But the brief itself has to forbid the number.
  for (const shape of ['medical', 'professional']) {
    const label = BUSINESS_TYPES.find(t => t.shape === shape).label;

    for (let i = 0; i < 8; i++) {
      const prompt = servicePrompt(label, i);
      if (!/What it costs, and what moves it/.test(prompt)) continue;

      assert.ok(/Do NOT state any (price|rate)/.test(prompt),
        `${label} page ${i} asks for cost detail with no prohibition on figures`);
      assert.ok(!/realistic RANGES/.test(prompt),
        `${label} page ${i} is asked for price ranges`);
    }
  }
});

test('the cost topic does reach a medical page at all', () => {
  // Guards the test above from passing vacuously if the topic were skipped.
  const reached = [...Array(8).keys()]
    .some(i => /What it costs, and what moves it/.test(servicePrompt('Dentist', i)));
  assert.ok(reached, 'the cost topic never appears, so the rule above proves nothing');
});

test('the anchor phrases still land in sections 2 and 3', () => {
  const prompt = servicePrompt('Plumbing', 0);
  assert.strictEqual((prompt.match(/Include this exact lowercase phrase:/g) || []).length, 2);
});

test('runGeneration passes the index', () => {
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'runGeneration.js'), 'utf8');
  assert.ok(/generatePagesContent\(globalValues, page, contentKeywords, Number\(index\)\)/.test(src),
    'every service page still gets pageIndex 0 — the rotation never happens');
});

test('the retry keeps the same index', () => {
  // The retry used to drop an argument and rebuild the prompt for the wrong
  // thing entirely; the same class of bug is one positional argument away here.
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'generatePagesContent.js'), 'utf8');
  assert.ok(/generatePagesContent\(globalValues, page, pagesInterlinks, pageIndex, attempt \+ 1\)/.test(src),
    'a retried page would be built from a different topic set than the first attempt');
});

/* =========================================================================
 * 5h. The home page case study
 * ====================================================================== */

console.log('\nCase study');

test('the heading matches the services heading wording', () => {
  // A site must not say "Electrical Services We Offer" in one section and
  // "Electrician Services" in the next — both read from servicesLabel.
  assert.strictEqual(caseStudyHeading('Plumbing', 'Leander, TX'),
    'Case Study of Our Plumbing Services in Leander, TX');
  assert.strictEqual(caseStudyHeading('Electrician', 'Leander, TX'),
    'Case Study of Our Electrical Services in Leander, TX');
  assert.strictEqual(caseStudyHeading('Web Design', 'Leander, TX'),
    'Case Study of Our Web Design Services in Leander, TX');
});

test('a missing location does not leave a dangling "in"', () => {
  assert.strictEqual(caseStudyHeading('Plumbing', ''), 'Case Study of Our Plumbing Services');
  assert.strictEqual(caseStudyHeading('Plumbing', '   '), 'Case Study of Our Plumbing Services');
});

test('medical and legal practices get no case study', () => {
  // For those it is a past-results claim — the most restricted thing in bar
  // advertising, and a treatment-outcome claim for a practice.
  assert.strictEqual(wantsCaseStudy('Plumbing'), true);
  assert.strictEqual(wantsCaseStudy('Web Design'), true);
  assert.strictEqual(wantsCaseStudy('Dentist'), false);
  assert.strictEqual(wantsCaseStudy('Lemon Law'), false);
  assert.strictEqual(wantsCaseStudy('Law Firm'), false);

  assert.ok(!SHAPES_WITH_CASE_STUDY.includes('medical'));
  assert.ok(!SHAPES_WITH_CASE_STUDY.includes('professional'));
});

test('an unrecognised type gets no case study either', () => {
  // The WordPress business_type field accepts anything. "Med Spa",
  // "Optometrist", "Counseling" and "Bail Bonds" all used to resolve to
  // generic, and generic used to get a case study — a treatment-outcome claim
  // on a health business, from a field nobody validates.
  //
  // The aliases below catch the common ones, but an alias list can never be
  // complete. This is the lock that does not depend on having thought of the
  // word first.
  assert.ok(!SHAPES_WITH_CASE_STUDY.includes('generic'),
    'an unrecognised business type can be given a case study');
  assert.strictEqual(wantsCaseStudy('Gutter Cleaning'), false);
  assert.strictEqual(wantsCaseStudy('Something Nobody Listed'), false);
});

test('health and legal free text resolves away from generic', () => {
  const medical = [
    'Med Spa', 'Optometrist', 'Counseling', 'Veterinarian', 'Massage Therapy',
    'Podiatrist', 'Acupuncture', 'Wellness Center', 'Home Health Care',
    'Speech Therapy', 'Psychologist', 'Nutritionist',
  ];
  for (const t of medical) {
    assert.strictEqual(businessShape(t), 'medical', `"${t}"`);
  }

  const legal = ['Paralegal', 'Bail Bonds', 'Notary Public', 'Immigration Services', 'Estate Planning'];
  for (const t of legal) {
    assert.strictEqual(businessShape(t), 'professional', `"${t}"`);
  }

  // And none of them can reach a case study, by either route.
  for (const t of [...medical, ...legal]) {
    assert.strictEqual(wantsCaseStudy(t), false, `"${t}"`);
  }
});

test('the catch-all types stay out of the dropdown', () => {
  // They have no photographs. They exist to resolve free text, not to be
  // picked.
  for (const label of ['Health Practice', 'Legal Services']) {
    const entry = BUSINESS_TYPES.find(t => t.label === label);
    assert.ok(entry, `${label} is missing`);
    assert.strictEqual(entry.listed, false, `${label} is selectable but has no photos`);
  }
});

test('the case study is anchored in the area but not at a street', () => {
  // A neighbourhood or landmark is a statement about the service AREA; a
  // street and number identifies a household. The line is drawn at the street.
  const prompt = caseStudyPrompt({
    businessType: 'Plumbing', businessName: 'Acme', location: 'Leander, TX',
  });

  assert.ok(/ANCHOR IT AT A NAMED PLACE/.test(prompt),
    'the prompt no longer asks for a named place');
  assert.ok(/Do NOT give a street name, a house number or an address/.test(prompt),
    'the street ban was lost along with the vague-area ban');

  // The kinds of place the customer asked for by name.
  for (const kind of ['school', 'park', 'shopping centre', 'restaurant', 'highway']) {
    assert.ok(new RegExp(kind, 'i').test(prompt), `no "${kind}" among the suggested places`);
  }
});

test('the landmark has to be near the business, not merely famous', () => {
  // One live failure, and one guard added on top of it.
  //
  //   v1  "describe the area in terms needing no local knowledge" if unsure
  //       -> "a home in an older part of Leander, TX". Empty, and it took that
  //          exit every time.
  //   v2  named the kinds of place wanted and ruled out the vague answer
  //       -> "a home a few minutes from the Alamo" for a SAN ANTONIO build,
  //          which is correct. The Alamo is in San Antonio.
  //
  // The distance rule is a guard rather than a fix: "widen the radius" has no
  // natural stopping point, and borrowing a famous landmark from another city
  // reads as true while being false. Not observed, cheap to rule out.
  const prompt = caseStudyPrompt({
    businessType: 'Concrete Contractor', businessName: 'Acme', location: 'Leander, TX',
  });

  assert.ok(/IT MUST BE WITHIN A FEW MINUTES OF Leander, TX/.test(prompt),
    'nothing constrains the landmark to the service area');
  assert.ok(/"An older part of Leander, TX" is NOT good enough/.test(prompt),
    'the vague failure is no longer named as an example');

  // A famous landmark is not the problem — a borrowed one is.
  assert.ok(/A famous landmark IS the right answer when it is genuinely in/.test(prompt),
    'the prompt now discourages famous landmarks even in the right city');

  // The fallback still yields a real place rather than a shrug.
  assert.ok(/use a road or highway\s+that actually runs through it/.test(prompt),
    'the fallback no longer keeps a real place name');

  assert.ok(/Do NOT invent a place/.test(prompt));
  assert.ok(/Do NOT name a place that exists somewhere else/.test(prompt),
    'a real landmark in the wrong city is still allowed');
});

test('the prompt forbids everything that would make it a real record', () => {
  // A case study is a claim about work that was done. Left alone the model
  // writes a named customer on a named street with a dollar figure saved —
  // a fabricated record rather than marketing copy.
  const prompt = caseStudyPrompt({
    businessType: 'Plumbing', businessName: 'Acme', location: 'Leander, TX',
  });

  for (const rule of [
    /Do NOT name a customer/i,
    /Do NOT give a street name/i,
    /Do NOT give a date/i,
    /Do NOT state a price/i,
    /Do NOT quote anybody/i,
    /REPRESENTATIVE\s+job/,
  ]) {
    assert.ok(rule.test(prompt), `the prompt is missing: ${rule}`);
  }
});

test('the section renders nothing rather than an empty heading', () => {
  assert.strictEqual(buildCaseStudySection(null), '');
  assert.strictEqual(buildCaseStudySection(undefined), '');
  assert.strictEqual(buildCaseStudySection({}), '');
  assert.strictEqual(buildCaseStudySection({ heading: 'A heading', paragraphs: [] }), '');
  assert.strictEqual(buildCaseStudySection({ heading: 'A heading', paragraphs: ['  '] }), '');
});

test('the section renders a heading and its paragraph', () => {
  const html = buildCaseStudySection({
    heading: 'Case Study of Our Plumbing Services in Leander, TX',
    paragraphs: ['The first sign was lukewarm water at every tap.'],
  });

  assert.ok(/<h2>Case Study of Our Plumbing Services in Leander, TX<\/h2>/.test(html));
  assert.ok(/<p>The first sign was lukewarm water at every tap\.<\/p>/.test(html));
  assert.ok(/class="case-study-section"/.test(html));
});

test('the heading is escaped but the paragraph is not', () => {
  // The paragraph may carry an <a> from interlink injection, exactly like
  // every other section on this page. The heading is built here, so escaping
  // it costs nothing.
  const html = buildCaseStudySection({
    heading: 'Smith & Sons "Plumbing"',
    paragraphs: ['See our <a href="x.html">water heater repair</a> page.'],
  });

  assert.ok(html.includes('Smith &amp; Sons &quot;Plumbing&quot;'), 'the heading is unescaped');
  assert.ok(html.includes('<a href="x.html">'), 'the paragraph was escaped and the link is broken');
});

test('it sits above the FAQ on the page', () => {
  const tpl = fs.readFileSync(path.join(__dirname, 'src', 'aboutUsTemplate.html'), 'utf8');

  const caseStudy = tpl.indexOf('{{CASE_STUDY}}');
  const faq = tpl.indexOf('{{FAQ_SECTION}}');

  assert.ok(caseStudy > -1, 'the placeholder is missing from the home template');
  assert.ok(faq > -1);
  assert.ok(caseStudy < faq, 'the case study renders below the FAQ');
});

test('it is on the home page only', () => {
  // A service page is already about one service and a location page about one
  // town; a case study on either is a third telling of the same story.
  for (const file of ['template.html', 'locationPagesTemplate.html', 'contactTemplate.html']) {
    const tpl = fs.readFileSync(path.join(__dirname, 'src', file), 'utf8');
    assert.ok(!tpl.includes('{{CASE_STUDY}}'), `${file} carries a case study`);
  }
});

test('the WordPress model carries it, in the same place', () => {
  // As a plain TEXT section: the renderer and the meta boxes already handle
  // TEXT, so the owner can edit the paragraph in wp-admin and nothing on the
  // theme side needed changing.
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'buildAboutUsPage.js'), 'utf8');

  assert.ok(/key: 'caseStudy'/.test(src), 'the case study never reaches the exported theme');
  assert.ok(/type: CM\.SECTION_TYPES\.TEXT/.test(src.slice(src.indexOf("key: 'caseStudy'"))),
    'it is pushed as a section type the renderer does not know');

  const pushIndex = src.indexOf("key: 'caseStudy'");
  const faqIndex = src.indexOf('CM.faqSection(');
  assert.ok(pushIndex < faqIndex,
    'the exported theme puts the case study after the FAQ while the static site puts it before');
});

test('runGeneration generates one and hands it over', () => {
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'runGeneration.js'), 'utf8');
  assert.ok(/await generateCaseStudy\(\{/.test(src), 'nothing generates a case study');

  /* THE PATTERN USED TO END `caseStudy\s*\n\s*\);` — anchored on the case
   * study being the LAST argument.
   *
   * That was true when this was written and it was never the point. Adding
   * the reviews section after it failed this test while the property the
   * test is named for — generated, then handed over — was still exactly
   * true. A test that pins an accident reports a problem that is not there,
   * and the tempting fix is to delete the test rather than to look at it.
   *
   * What matters is that caseStudy is passed, in its place after pricing;
   * the call is positional, so that order is load-bearing. Whether anything
   * follows it is not. */
  assert.ok(/pricing,\s*\n\s*caseStudy\b/.test(src),
    'the case study is generated and then not passed to buildAboutUsPage');
});

/* =========================================================================
 * 6. FAQs
 * ====================================================================== */

console.log('\nFAQs follow the shape');

test('a dentist is not asked how to book a job', () => {
  const qs = getFixedFaqQuestions({ businessName: 'Smile Dental', businessType: 'Dentist' });
  assert.strictEqual(qs.length, 2);
  assert.ok(!/book a job/i.test(qs.join(' ')), qs.join(' | '));
  assert.ok(/patient/i.test(qs.join(' ')), qs.join(' | '));
});

test('a dentist is not promised a written estimate', () => {
  const answers = getFixedFaqFallbacks({
    businessName: 'Smile Dental', businessType: 'Dentist', location: 'Cedar Park, TX',
  }).join(' ');
  assert.ok(!/written estimate/i.test(answers), answers);
  assert.ok(!/urgent dentist issue/i.test(answers), answers);
});

test('every shape has both a question set and a fallback pair', () => {
  for (const shape of SHAPES) {
    const label = shape === 'generic'
      ? 'Yoga Studio'
      : BUSINESS_TYPES.find(t => t.shape === shape).label;

    const qs = getFixedFaqQuestions({ businessName: 'Acme', businessType: label });
    const fb = getFixedFaqFallbacks({ businessName: 'Acme', businessType: label, location: 'Cedar Park, TX' });

    assert.strictEqual(qs.length, 2, `${shape} questions`);
    assert.strictEqual(fb.length, 2, `${shape} fallbacks`);
    assert.ok(qs.every(Boolean) && fb.every(Boolean), `${shape} has a blank entry`);
  }
});

test('the home questions and answers are unchanged', () => {
  assert.deepStrictEqual(
    getFixedFaqQuestions({ businessName: 'Acme', businessType: 'Plumbing' }),
    ['How do I book a job with Acme?', 'How quickly can you respond to an urgent plumbing issue?']
  );
});

test('a practice is not asked about driveways and permits', () => {
  const trades = themesFor('Plumbing');
  assert.ok(/driveways/.test(trades.join(' ')), 'precondition failed');

  for (const label of ['Dentist', 'Law Firm', 'Web Design', 'Yoga Studio']) {
    const themes = themesFor(label).join(' ');
    assert.ok(!/driveway|permits|housing stock|cold snap/i.test(themes), `${label}: ${themes}`);
  }
});

test('the angles and the question themes stay index-aligned', () => {
  // A town's FAQ has to be about the same thing its page copy is about, so
  // both lists must be the same length for every shape.
  for (const label of ['Plumbing', 'Dentist', 'Law Firm', 'Web Design', 'Yoga Studio']) {
    assert.strictEqual(anglesFor(label).length, themesFor(label).length, label);
  }
});

/* =========================================================================
 * 7. Vocabulary
 * ====================================================================== */

console.log('\nVocabulary');

test('no dropdown type falls through to the generic vocabulary', () => {
  // Painter, Appliance Repair, Coding and Web Design were all in the dropdown
  // with no entry, so their pages were written out of "materials, components,
  // fittings" — the abstract register createPagesPrompt exists to avoid.
  const missing = BUSINESS_TYPES
    .filter(t => !TRADE_VOCAB[t.category])
    .map(t => `${t.label} (${t.category})`);

  assert.deepStrictEqual(missing, [], `no vocabulary for: ${missing.join(', ')}`);
});

test('an unknown type still gets the generic vocabulary rather than crashing', () => {
  const prompt = servicePrompt('Yoga Studio');
  assert.ok(prompt.includes(DEFAULT_VOCAB.parts));
});

test('each vocabulary entry has all three lists filled', () => {
  for (const [category, vocab] of Object.entries(TRADE_VOCAB)) {
    for (const key of ['parts', 'symptoms', 'work']) {
      assert.ok(vocab[key] && vocab[key].length > 20, `${category}.${key} is thin`);
    }
  }
});

/* =========================================================================
 * 8. The wizard and the server agree
 *
 * The table in generateDinamycForm.js is a second copy of this registry. It
 * has to be — the form is a real multipart POST carrying an uploaded logo, so
 * the wizard cannot ask the server what to render without a second round trip.
 * Two copies is where drift lives, so read the wizard's back out and compare.
 * ====================================================================== */

console.log('\nThe wizard and the server agree');

const WIZARD = path.join(__dirname, 'public', 'js', 'generateDinamycForm.js');
const wizardSrc = fs.readFileSync(WIZARD, 'utf8');

function extractVar(name, src = wizardSrc) {
  const start = src.indexOf(`var ${name} = `);
  assert.ok(start > -1, `${name} is missing from generateDinamycForm.js`);

  const open = src.indexOf(src[src.indexOf('=', start) + 2] === '[' ? '[' : '{', start);
  const openCh = src[open];
  const closeCh = openCh === '[' ? ']' : '}';

  let depth = 0;
  let inStr = null;
  let inComment = null;   // '//' or '/*'

  for (let i = open; i < src.length; i++) {
    const ch = src[i];
    const next = src[i + 1];

    /* ⚠ COMMENTS ARE SKIPPED, AND THAT IS NOT A REFINEMENT.
     *
     * This scanner used to track strings only. The tables it reads are
     * commented — several entries carry a note explaining why they are where
     * they are — and the moment one of those notes contained an APOSTROPHE
     * ("the server's registry"), the ' was read as the start of a string
     * literal. Everything after it counted as string content, including the
     * ] that closes the array, so the slice ran on into the next declaration
     * and the suite died on:
     *
     *     SyntaxError: Unexpected token ';'   at new Script (node:vm)
     *
     * WHICH POINTS AT NOTHING. The message names vm, not this function and
     * not the comment that caused it; the line number is a line of a string
     * built here, which exists in no file. Ten minutes of looking at the
     * wizard file, which was correct.
     *
     *     A TEST THAT BREAKS ON AN APOSTROPHE IN A COMMENT
     *     PUNISHES WRITING THE COMMENT.
     *
     * And this file is full of instructions to write them. The next person
     * to explain an entry in that table would have hit the same wall, with
     * the same unreadable error, and the cheap way out is to drop the
     * apostrophe — paying for the harness with the prose. So the harness
     * learns about comments instead. */
    if (inComment) {
      if (inComment === '//' && ch === '\n') inComment = null;
      else if (inComment === '/*' && ch === '*' && next === '/') { inComment = null; i++; }
      continue;
    }

    if (inStr) {
      if (ch === '\\') i++;
      else if (ch === inStr) inStr = null;
      continue;
    }

    if (ch === '/' && (next === '/' || next === '*')) {
      inComment = ch + next;
      i++;
      continue;
    }

    if (ch === '"' || ch === "'") { inStr = ch; continue; }
    if (ch === openCh) depth++;
    else if (ch === closeCh) {
      depth--;
      if (depth === 0) return src.slice(open, i + 1);
    }
  }
  throw new Error(`could not find the end of ${name}`);
}

test('⚠ THE EXTRACTOR READS PAST A COMMENT, APOSTROPHES AND ALL', () => {
  /* The bug above, pinned. Each of these is a table entry with a note beside
   * it, and the note is the hostile part: an apostrophe, a bracket and a
   * quote mark, which are exactly what a scanner that only knows about
   * strings gets wrong.
   *
   * MUTATION CHECK: delete the comment branch in extractVar and the first
   * case throws SyntaxError rather than failing an assertion. */
  const cases = [
    ['// the server\'s registry\n', 'an apostrophe in a line comment'],
    ['/* a ] bracket and a "quote" */\n', 'a block comment with a bracket in it'],
    ['// trailing ] at the end of the line\n', 'a bracket in a line comment'],
  ];

  /* SPREAD, NOT THE ARRAY ITSELF. vm.runInNewContext builds it against that
   * context's own Array.prototype, and deepStrictEqual compares prototypes —
   * so an array with the right contents fails against a plain [], printing a
   * diff of two lists that look identical. `[...wizard.labels]` below is
   * spread for this same reason; this is the note that says why. */
  const read = src => [...vm.runInNewContext(`(${extractVar('T', src)})`)];

  for (const [note, what] of cases) {
    const src = `  var T = [\n    "a",\n    ${note}    "b"\n  ];\n\n  var AFTER = 1;\n`;

    assert.deepStrictEqual(read(src), ['a', 'b'], what);
  }

  /* AND A STRING IS STILL A STRING. The comment branch must not swallow a
   * slash inside quotes — "and/or" is not the start of a comment, and a
   * scanner that thought so would run off the end of the table. */
  assert.deepStrictEqual(
    read('  var T = [\n    "and/or",\n    "a//b"\n  ];\n'), ['and/or', 'a//b'],
    'a slash inside a string was read as a comment');
});

const sandbox = {};
vm.createContext(sandbox);
const wizard = vm.runInContext(`({
  labels: ${extractVar('BUSINESS_TYPE_LABELS')},
  shapes: ${extractVar('BUSINESS_TYPE_SHAPES')},
  claims: ${extractVar('TRUST_CLAIMS_BY_SHAPE')},
  pricingShapes: ${extractVar('SHAPES_WITH_PRICING')},
  badgeShapes: ${extractVar('SHAPES_WITH_BADGES')},
})`, sandbox);

test('the dropdown offers exactly the listed types, in order', () => {
  assert.deepStrictEqual([...wizard.labels], DROPDOWN_TYPES.map(t => t.label));
});

test('THE WIZARD AND THE SERVER AGREE ON WHO MAY HAVE A PRICE TABLE', () => {
  /* The wizard has its own copy of this list, because it decides whether to
   * SHOW the "Include price range table" checkbox and it cannot call into
   * Node to ask. A second copy of a rule drifts — so it is checked here, the
   * same way BUSINESS_TYPE_SHAPES already is.
   *
   * THE DIRECTION THAT MATTERS is a shape appearing in the wizard's list but
   * not the server's: that shows a customer a checkbox whose ticked state the
   * server will overrule, so the form promises a section that never arrives.
   * The other direction is milder — a table that renders with no way to turn
   * it off — but both are drift and both fail here. */
  const serverShapes = Object.keys(shapeModule.CAPABILITIES)
    .filter(shape => shapeModule.CAPABILITIES[shape].pricingTable)
    .sort();

  assert.deepStrictEqual([...wizard.pricingShapes].sort(), serverShapes,
    'SHAPES_WITH_PRICING in the wizard no longer matches CAPABILITIES on the server');
});

test('no medical or legal shape can reach a price table, whatever the form sends', () => {
  /* THE CHECKBOX MUST ONLY EVER SUBTRACT. A published price table for a
   * physician has insurance-billing and state-disclosure implications, and
   * for an attorney fee advertising is governed by bar rules in most states.
   * Those are not preferences, so the form must not be able to turn them on.
   *
   * Asserted against capabilities() directly rather than through the wizard,
   * because this is the gate that has to hold when the wizard is bypassed
   * entirely — the WordPress plugin posts to the same route. */
  for (const label of ['Dentist', 'Doctor', 'Chiropractor', 'Physical Therapy', 'Lemon Law']) {
    assert.strictEqual(capabilities(label).pricingTable, false,
      `${label} would be allowed a price table`);
    assert.strictEqual(wantsPricingTable(label), false, `${label} via wantsPricingTable`);
    assert.ok(!wizard.pricingShapes.includes(businessShape(label)),
      `the wizard would show the price-table checkbox for ${label}`);
  }
});

test('the unlisted types are resolvable but not selectable', () => {
  // Every dropdown type needs a photo set under src/predefined-images. A type
  // offered without one builds a complete site with no images in it, because
  // copyPageImage warns and skips rather than throwing. These exist so free
  // text arriving from the WordPress business_type field still resolves.
  const unlisted = BUSINESS_TYPES.filter(t => t.listed === false).map(t => t.label);
  assert.ok(unlisted.length, 'nothing is unlisted — has the flag been dropped?');

  for (const label of unlisted) {
    assert.ok(!wizard.labels.includes(label), `${label} is selectable but has no photos`);
    assert.notStrictEqual(businessShape(label), 'generic', `${label} no longer resolves`);
  }
});

test('every selectable type maps to a photo folder', () => {
  for (const entry of DROPDOWN_TYPES) {
    const folder = imageFolderFor(entry.label);
    assert.ok(folder && /^[a-z0-9-]+$/.test(folder), `${entry.label} -> "${folder}"`);
  }
  /* THE THREE LEGAL ENTRIES ARE PINNED, because every one of them names a
   * folder explicitly rather than finding one through slugify(), and an
   * `imageFolder` line that goes missing fails silently: copyPageImage warns
   * and skips, so the site builds complete and entirely without photographs,
   * with nothing on screen to say why.
   *
   *   Lemon Law       -> lemon-law   the lemon-car set. Renamed from
   *                                  `law-firm` on 30 September, because
   *                                  that is what is in it.
   *   Law Firm        -> lawyer      general practice, 11 December.
   *   Legal Services  -> lawyer      shares them. Unlisted, but it BUILDS
   *                                  from free text, and before 11 December
   *                                  it named no folder at all — so
   *                                  slugify() looked for `legal-services`,
   *                                  which has never existed, and every one
   *                                  of those sites came out blank.
   *
   * THE SECOND AND THIRD ARE THE ONES THAT MATTER. Law Firm points at the
   * lawyer set and must not drift back to the cars; Legal Services is the
   * only entry here whose folder was wrong rather than merely implicit. */
  assert.strictEqual(imageFolderFor('Lemon Law'), 'lemon-law');
  assert.strictEqual(imageFolderFor('Law Firm'), 'lawyer',
    'Law Firm is back on the lemon-car photographs, or names no folder at all');
  assert.strictEqual(imageFolderFor('law office'), 'lawyer',
    'the alias path lost its photographs');
  assert.strictEqual(imageFolderFor('Legal Services'), 'lawyer',
    'Legal Services names legal-services, which does not exist — those sites build blank');
  assert.strictEqual(imageFolderFor('notary public'), 'lawyer',
    'a Legal Services alias lost its photographs');
});

test('EVERYTHING KEYED BY THE IMAGE FOLDER NAME EXISTS ON DISK', () => {
  /* A RENAME HAS AS MANY LANDING PLACES AS THERE ARE LOOKUPS KEYED BY THE
   * NAME, and this one had two:
   *
   *   src/predefined-images/<folder>/   the photographs
   *   utils/altText/<folder>.js         their descriptions
   *
   * The first version of this test checked only the photographs. The folder
   * was renamed law-firm -> lemon-law, this test passed, and the build warned
   * "No image descriptions found for business type: Lemon Law" — because
   * altText/law-firm.js had not moved with it. HALF A RENAME PASSES HALF A
   * TEST, and the half I wrote was the half I had just been looking at.
   *
   * NEITHER MISS THROWS. copyPageImage warns and skips; buildAltText warns and
   * returns {}. So the first real sign is a finished site with no pictures, or
   * one where every image ships alt="" — and both warnings scroll past in a
   * build log nobody reads.
   *
   * Every SELECTABLE type, plus the unlisted legal entries that resolve from
   * free text typed into WordPress. */
  const images = path.join(__dirname, 'src', 'predefined-images');
  const alts = path.join(__dirname, 'utils', 'altText');
  const named = [
    ...DROPDOWN_TYPES.map(t => t.label),
    /* Law Firm is a dropdown type since 11 December, so it arrives in the
     * spread above; its aliases do not, and they are what WordPress sends.
     * Legal Services is still unlisted and still builds. */
    'Law Firm', 'law office', 'lawyer', 'attorney',
    'Legal Services', 'notary public', 'paralegal', 'estate planning',
  ];

  /* ALT TEXT HAS PRE-EXISTING GAPS, and this test refuses to pretend
   * otherwise. Five selectable types have no descriptions file today, so
   * every image on those sites already ships with alt="". That is a real
   * defect — bad for screen readers and for search — but it is NOT today's
   * work, and a test that failed on it would fail every deploy until somebody
   * wrote five files under time pressure.
   *
   * So the gaps are LISTED. A type outside this list must have its file, which
   * is what catches the case that started this: a folder renamed without its
   * descriptions moving. Writing one of these files deletes a line here; the
   * list only ever shrinks. */
  const ALT_TEXT_GAPS = new Set([
    'painter', 'swimming-pool-contractor', 'doctor', 'web-design', 'coding',
  ]);

  for (const label of named) {
    const folder = imageFolderFor(label);

    assert.ok(fs.existsSync(path.join(images, folder)),
      `${label} names src/predefined-images/${folder}, which is not there`);

    if (ALT_TEXT_GAPS.has(folder)) {
      assert.ok(!fs.existsSync(path.join(alts, `${folder}.js`)),
        `${folder}.js now exists — take it off ALT_TEXT_GAPS so the gap cannot come back`);
      continue;
    }

    assert.ok(fs.existsSync(path.join(alts, `${folder}.js`)),
      `${label} names utils/altText/${folder}.js, which is not there — every image would ship alt=""`);
  }
});

test('no alt-text file is left behind under a name nothing uses', () => {
  /* The other half of a rename. A stale utils/altText/law-firm.js sitting
   * beside a live lemon-law.js is not an error — index.js loads every file in
   * the folder and nothing asks for the dead key — which is exactly why it
   * would sit there for months, and why the next person to open that folder
   * could not tell which of the two was real.
   *
   * `eye-doctor` WAS ONE, for a few hours on 30 September, and listing it
   * here is what got it looked at. The photographs and the descriptions both
   * existed; 'optometrist' and 'ophthalmologist' were aliases on the unlisted
   * Health Practice catch-all, whose folder is health-practice and does not
   * exist — so an eye doctor resolved to the right shape and built with no
   * pictures. Eye Doctor is now its own dropdown type and the list is empty
   * again.
   *
   * KEPT AS AN EMPTY SET, not deleted. An orphan is a question — assets
   * somebody made that nothing names — and the next one should surface the
   * same way rather than be silently tolerated. */
  const KNOWN_ORPHANS = new Set([]);

  const alts = path.join(__dirname, 'utils', 'altText');
  const used = new Set(BUSINESS_TYPES.map(t => imageFolderFor(t.label)));

  const orphans = fs.readdirSync(alts)
    .filter(f => f.endsWith('.js') && f !== 'index.js' && !f.startsWith('_'))
    .map(f => path.basename(f, '.js'))
    .filter(slug => !used.has(slug) && !KNOWN_ORPHANS.has(slug));

  assert.deepStrictEqual(orphans, [],
    `utils/altText holds files no business type names: ${orphans.join(', ')}`);
});

test('the image folder is read from the registry, not recomputed', () => {
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'copyAllPredefinedImages.js'), 'utf8');
  assert.ok(/imageFolderFor\(/.test(src),
    'copyAllPredefinedImages still slugifies the type itself, so Lemon Law finds no photos');
});

test('the dropdown now includes the medical types', () => {
  for (const label of ['Dentist', 'Doctor', 'Chiropractor', 'Physical Therapy']) {
    assert.ok(wizard.labels.includes(label), `${label} is not selectable`);
  }
});

test('the wizard agrees with the server about every type\'s shape', () => {
  for (const entry of BUSINESS_TYPES) {
    if (entry.listed === false) continue;
    assert.strictEqual(wizard.shapes[entry.label], entry.shape, entry.label);
  }
  assert.strictEqual(Object.keys(wizard.shapes).length, DROPDOWN_TYPES.length);
});

test('the wizard offers exactly the claims the server will accept', () => {
  // A box the server ignores is a promise to the owner that is not kept, and a
  // claim the server would accept but the wizard never shows can only ever be
  // set by hand.
  for (const shape of SHAPES) {
    const serverIds = TRUST_POINTS[shape].optIn
      .map(c => c.id)
      .filter(id => id !== 'open24');       // driven by the Open 24 Hours toggle
    const wizardIds = [...wizard.claims[shape]].map(c => c.id);

    assert.deepStrictEqual(wizardIds, serverIds, `${shape} claim ids`);
  }
});

test('the wizard shows the same wording the page will print', () => {
  for (const shape of SHAPES) {
    for (const claim of wizard.claims[shape]) {
      const server = TRUST_POINTS[shape].optIn.find(c => c.id === claim.id);
      assert.strictEqual(claim.label, server.label, `${shape}.${claim.id}`);
      assert.strictEqual(claim.default, !!server.default, `${shape}.${claim.id} default`);
    }
  }
});

test('the wizard warns about contingency billing where the server says to', () => {
  const claim = [...wizard.claims.professional].find(c => c.id === 'contingency');
  assert.ok(claim && claim.note, 'the costs disclaimer warning is not shown to the owner');
});

test('every shape arrives with its neutral statements already ticked', () => {
  /* It used to be home only, and the other shapes opened with an empty list
   * while four points they could not see were added to the page regardless.
   * Those four are now the pre-ticked boxes at the top of each shape — the
   * same statements, in the same order, but visible and removable. */
  for (const shape of SHAPES) {
    const on = [...wizard.claims[shape]].filter(c => c.default);
    assert.ok(on.length >= 1, `${shape} opens with nothing ticked`);

    const serverOn = TRUST_POINTS[shape].optIn
      .filter(c => c.default)
      .map(c => c.label);
    assert.deepStrictEqual(on.map(c => c.label), serverOn,
      `${shape}: the wizard and the server disagree on what starts ticked`);
  }
});

test('the posted field is one string, not a checkbox array', () => {
  // `global[trustClaims][]` arrives nested through one body parser and flat
  // through another — this route already carries a
  // `body.global?.x ?? body['global[x]']` dance because of exactly that.
  assert.ok(wizardSrc.includes('name="global[trustClaims]"'), 'the hidden field is missing');
  assert.ok(!wizardSrc.includes('global[trustClaims][]'), 'the claims post as an array');
});

test('the sentinel for "none of them" matches on both sides', () => {
  assert.ok(wizardSrc.includes("hidden.value = on.length ? on.join(',') : '-'"),
    'the wizard no longer posts the none-ticked sentinel');
  assert.strictEqual(NONE_TICKED, '-');
});

test('runGeneration actually reads the field', () => {
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'runGeneration.js'), 'utf8');
  assert.ok(/trustClaims:/.test(src), 'trustClaims never reaches globalValues');
});

test('ONE READING OF AN OPT-OUT CHECKBOX, FOR EVERY SECTION', () => {
  /* There used to be two, hand-written, in different files:
   *
   *   utils/runGeneration.js    decides whether to PAY for a section
   *   utils/buildAboutUsPage.js decides whether to RENDER it
   *
   * They disagreed on exactly one value — `null` — which is a section that is
   * generated, charged for, and then not displayed. Nothing throws. That is
   * now one function, utils/sectionToggle.js keptOn(), and this test requires
   * it directly rather than lifting two expressions out of source: a shared
   * definition is testable in a way that two copies never were.
   *
   * ABSENT AND NULL MEAN ON. Opt-out, not opt-in — every site built before
   * these fields existed has both sections, and the WordPress plugin still
   * sends neither field. */
  const TABLE = [
    [undefined, true, 'the field absent'],
    [null, true, 'an explicit null'],
    [true, true, 'ticked, boolean'],
    ['true', true, 'ticked, as the wizard mirrors it'],
    ['on', true, 'ticked, as a raw checkbox posts it'],
    ['1', true, 'ticked, as "1"'],
    ['', false, 'unticked, as the wizard mirrors it'],
    [false, false, 'unticked, boolean'],
    ['false', false, 'the string "false"'],
    [0, false, 'zero'],
  ];

  for (const [value, want, what] of TABLE) {
    assert.strictEqual(keptOn(value), want, `keptOn disagrees about ${what}`);
  }
});

test('both files read the checkbox through that one function', () => {
  /* The test above proves keptOn is right. This proves the two callers use
   * it — a file that quietly went back to its own coercion would pass every
   * assertion above while drifting exactly as before. */
  const runSrc = fs.readFileSync(path.join(__dirname, 'utils', 'runGeneration.js'), 'utf8');
  const aboutSrc = fs.readFileSync(path.join(__dirname, 'utils', 'buildAboutUsPage.js'), 'utf8');
  const badgeSrc = fs.readFileSync(path.join(__dirname, 'utils', 'copyBadgeImages.js'), 'utf8');

  for (const [name, src] of [['runGeneration', runSrc], ['buildAboutUsPage', aboutSrc], ['copyBadgeImages', badgeSrc]]) {
    assert.ok(/require\('\.\/sectionToggle'\)/.test(src), `${name} no longer imports keptOn`);
    assert.ok(/keptOn\(/.test(src), `${name} no longer calls keptOn`);
  }

  assert.ok(/const showPricingTable = keptOn\(/.test(runSrc), 'the pricing spend gate stopped using keptOn');
  assert.ok(/const showBadges = keptOn\(/.test(runSrc), 'the badge spend gate stopped using keptOn');
  assert.ok(/const wantsPricing = keptOn\(/.test(aboutSrc), 'the pricing render gate stopped using keptOn');
  assert.ok(/caps\.badges && keptOn\(globalValues\.showBadges\)/.test(aboutSrc),
    'the badge render gate lost its shape rule or its preference');

  /* The example reviews read it too, as of 3 November. ONE gate, not two —
   * see the test below for why that is the design here and not an omission. */
  assert.ok(/const showReviews = keptOn\(/.test(runSrc),
    'the example-reviews gate stopped using keptOn');

  /* And the FAQ and the case study, as of 8 December. Same single-gate
   * design as the reviews above; see the test below. */
  assert.ok(/const showFaq = keptOn\(/.test(runSrc), 'the FAQ gate stopped using keptOn');
  assert.ok(/const showCaseStudy = keptOn\(/.test(runSrc),
    'the case-study gate stopped using keptOn');
});

test('⚠ THE FAQ AND CASE STUDY GATES ARE SINGLE, AND THEY GUARD THE SPEND', () => {
  /* 8 DECEMBER. Edwin: *"there are not way to update or empty the FAQ
   * fields and the case studies ... the change doesnt persist"*.
   *
   * Both halves of that turned out to be the same missing thing, and it was
   * not an edit box. The FAQ answers were never editable; the case study is
   * editable and an edit DOES persist — what does not is EMPTYING one,
   * because editableText.apply() refuses a blanked box on purpose.
   *
   *     THE WAY TO REMOVE A SECTION IN THIS APP IS AN OPT-OUT BOX, AND
   *     THESE TWO WERE THE ONLY SECTIONS WITHOUT ONE. So blanking the
   *     boxes was the only thing that looked like a delete, and it is
   *     the one thing that is refused.
   *
   * THE GATE GOES IN FRONT OF THE SPEND, NOT IN FRONT OF THE RENDER. The
   * FAQ's questions come from a paid People Also Ask lookup; a gate that
   * only hid the section would still buy them every build. */
  const runSrc = fs.readFileSync(path.join(__dirname, 'utils', 'runGeneration.js'), 'utf8');
  const aboutSrc = fs.readFileSync(path.join(__dirname, 'utils', 'buildAboutUsPage.js'), 'utf8');

  assert.ok(/const paaQuestions = \(!showFaq \|\| storedFaqs \|\| isSample\)/.test(runSrc),
    'an unticked FAQ box still pays for the People Also Ask lookup');

  /* AND THE STORED COPY IS BEHIND THE SAME GATE, for the reason the reviews
   * test gives: the words are already paid for, so nothing else would stop
   * a re-render putting back the section that was just turned off. */
  assert.ok(/const storedFaqs = \(showFaq && reuse\)/.test(runSrc),
    'a re-render can return the FAQ past the showFaq gate');
  assert.ok(/const storedCaseStudy = \(showCaseStudy && !isSample && reuse\)/.test(runSrc),
    'a re-render can return the case study past the showCaseStudy gate');

  assert.ok(/const caseStudy = \(!showCaseStudy \|\| isSample\) \? null/.test(runSrc),
    'an unticked case-study box no longer yields null');

  /* AND NOT A SECOND TIME, the rule utils/sectionToggle.js exists because
   * of: pricing and badges are read twice and drifted once. */
  assert.ok(!/showFaq|showCaseStudy/.test(aboutSrc),
    'buildAboutUsPage has grown its own reading of one of these — one gate, '
    + 'in runGeneration, is the design');

  /* THE NULL AND EMPTY HANDLERS THE SINGLE GATE RELIES ON. If either stops
   * tolerating the absence, the gate becomes a crash on a build where the
   * customer unticked a box. */
  const { buildFaqSection } = require('./utils/buildFaqSection');
  const { buildCaseStudySection } = require('./utils/buildAboutUsPage');
  const CM = require('./utils/contentModel');

  assert.strictEqual(buildFaqSection([]), '', 'the FAQ section no longer tolerates an empty list');
  assert.strictEqual(CM.faqSection([]), null, 'an empty FAQ still reaches the exported model');

  if ('function' === typeof buildCaseStudySection) {
    assert.strictEqual(buildCaseStudySection(null), '',
      'the case-study section no longer tolerates null');
  }
});

test('⚠ THE ABOUT SUBHEADING NAMES THE CATEGORY, NOT THE BUSINESS', () => {
  /* 8 December. A McAllen lemon-law site shipped with:
   *
   *     WHO IS JEFF LEMON LAW LAWYER MCALLEN
   *     We Are Your Local Jeff Lemon Law Lawyer Mcallen in Mcallen, TX
   *     Jeff Lemon Law Lawyer Mcallen is a local lemon law firm in...
   *
   * The business name three times in three lines, and the middle one says
   * the firm is its own category. Edwin: *"it should say the business
   * category instead of the name of the business"*.
   *
   * THE LINE IS HANDED TO THE MODEL AS "use exactly this, word for word",
   * so what is written in the prompt is what ships — there is no later
   * stage that would have caught this. */
  const { createAboutUsPrompt } = require('./utils/createAboutUsPrompt');

  const subheadingFor = (businessType, businessName) => {
    const out = createAboutUsPrompt({
      globalValues: { useNearMe: 'false', businessName, businessType, location: 'Mcallen, TX' },
      keywords: ['a', 'b', 'c', 'd', 'e'],
    });

    return (String(out).split('\n').find(l => l.includes('We Are Your Local')) || '').trim();
  };

  const line = subheadingFor('Lemon Law', 'Jeff Lemon Law Lawyer Mcallen');

  assert.strictEqual(line, 'We Are Your Local Lemon Law Firm in Mcallen, TX');
  assert.ok(!line.includes('Jeff'), 'the business name is back in the subheading');

  /* EVERY SHAPE, because the noun phrase comes from a different field for
   * each one and "a local Dentist company" is what the old formula
   * produced before entityFor existed. */
  for (const [type, name, want] of [
    ['Plumbing', 'Acme Plumbing', 'We Are Your Local Plumbing Company in Mcallen, TX'],
    ['Eye Doctor', 'Clear Vision', 'We Are Your Local Eye Care Practice in Mcallen, TX'],
    ['Web Design', 'Pixel Co', 'We Are Your Local Web Design Studio in Mcallen, TX'],
    ['Recording Studio', 'Sound Arts', 'We Are Your Local Recording Studio in Mcallen, TX'],
  ]) {
    assert.strictEqual(subheadingFor(type, name), want, `${type} subheading`);
  }

  /* TITLE-CASED. entityFor returns lower case for every shape but home, and
   * the model is told to use the line verbatim — so without this it ships
   * "We Are Your Local lemon law firm" mid-heading. */
  for (const type of ['Lemon Law', 'Dentist', 'Coding']) {
    const words = subheadingFor(type, 'Acme').replace('We Are Your Local ', '').split(' in ')[0];
    assert.strictEqual(words, words.replace(/\b\w/g, c => c.toUpperCase()),
      `${type} subheading is not title-cased`);
  }
});

test('⚠ AND THE OPENING SENTENCE SAYS THE SAME THING AS THE SUBHEADING', () => {
  /* ONE DEMO SAID BOTH, THREE LINES APART:
   *
   *     We Are Your Local Plumbing Company in Dallas, TX
   *     NCI Plumbing is a local Plumber company in Dallas, TX.
   *
   * The subheading read entityFor(); the sentence read titleFor() plus
   * companyWord(), which is the SEARCH phrase with a business word stuck
   * on it. Across the seventeen home types that produced "a local Fence
   * Company company" and "a local Air Conditioning Technician company".
   *
   * It was frozen deliberately, so no existing customer's opening sentence
   * would change — ⚠ AND IT WAS PROTECTING A SENTENCE THAT WAS WRONG ON
   * ALL SEVENTEEN. Edwin, 10 December, reading it on his own demo.
   *
   * THE OTHER FOUR SHAPES DO NOT MOVE, which is half of what this asserts:
   * they already read entityFor and their wording is unchanged. */
  const sentenceFor = (businessType, businessName) => {
    const out = createAboutUsPrompt({
      globalValues: { useNearMe: 'false', businessName, businessType, location: 'Dallas, TX' },
      keywords: ['a', 'b', 'c', 'd', 'e'],
    });

    return (String(out).split('\n').find(l => l.includes('is a local')) || '').trim();
  };

  assert.strictEqual(sentenceFor('Plumbing', 'NCI Plumbing'),
    'NCI Plumbing is a local plumbing company in Dallas, TX.');

  /* UNCHANGED, and named so a future edit to the home branch cannot take
   * them with it. */
  assert.strictEqual(sentenceFor('Dentist', 'Acme'),
    'Acme is a local dental practice in Dallas, TX.');
  assert.strictEqual(sentenceFor('Lemon Law', 'Acme'),
    'Acme is a local lemon law firm in Dallas, TX.');
  assert.strictEqual(sentenceFor('Web Design', 'Acme'),
    'Acme is a local web design studio in Dallas, TX.');

  /* ⚠ EVERY TYPE, AND TWO RULES THAT HELD ON NONE OF THE HOME ONES. */
  for (const entry of BUSINESS_TYPES) {
    const key = (entry.aliases && entry.aliases[0]) || entry.category || entry.label;
    const phrase = entityFor(key);

    /* ⚠ NO TWO BUSINESS WORDS IN A ROW.
     *
     * Two ways to produce one, and both have happened: the opening
     * sentence pasted companyWord onto a title that already ended in one
     * ("fence company company"), and entityFor pastes the shape's suffix
     * onto a category that already ends in one ("swimming pool contractor
     * company"). THE SECOND DOES NOT REPEAT A WORD, so checking for a
     * repeated word catches only half of it — which is what this test did
     * until a mutation showed it passing with the pool contractor broken.
     *
     * The registry's `entity` field is the way out for both. */
    const words = phrase.split(/\s+/);

    const BUSINESS_WORD = new Set([
      'company', 'practice', 'agency', 'studio', 'firm', 'clinic',
      'contractor', 'technician', 'installer', 'specialist',
    ]);

    /* ⚠ "services" IS NOT ONE. "electrical services company" and
     * "concrete services company" are how those trades describe
     * themselves — idiomatic, not doubled. Listing it here turned a
     * working phrase into a failure and was caught the minute this rule
     * ran against the whole registry. */

    for (let i = 1; i < words.length; i += 1) {
      assert.ok(!(BUSINESS_WORD.has(words[i]) && BUSINESS_WORD.has(words[i - 1])),
        `${entry.label}: "a local ${phrase}" names a business twice over`);
    }

    /* ⚠ AND NO Title-Cased WORD, which is what the search phrase looks
     * like. ACRONYMS AND PROPER NOUNS ARE EXEMPT and are listed, not
     * pattern-matched: "HVAC company" and "French drain installation
     * company" are right, and a rule loose enough to allow them by shape
     * would allow "Plumber company" back in. A new one goes in this list
     * deliberately, which is the point. */
    const PROPER = new Set(['HVAC', 'SEO', 'French']);

    for (const word of words) {
      if (PROPER.has(word)) continue;

      assert.strictEqual(word, word.toLowerCase(),
        `${entry.label}: "a local ${phrase}" title-cases "${word}" mid-sentence`);
    }
  }

  /* THE THREE EXEMPTIONS, ASSERTED RATHER THAN TRUSTED. A list that lets a
   * word through is only honest if something checks the word is actually
   * there — otherwise "hvac" lower-cased again would pass the loop above
   * by never matching the exemption at all. */
  assert.strictEqual(entityFor('hvac'), 'HVAC company');
  assert.strictEqual(entityFor('french drain'), 'French drain installation company');
  assert.strictEqual(entityFor('seo agency'), 'SEO agency');

  /* AND titleFor IS STILL THE SEARCH PHRASE where a search phrase belongs.
   * "plumbing Near Me" is not what anybody types. */
  const full = createAboutUsPrompt({
    globalValues: { useNearMe: 'true', businessName: 'NCI Plumbing', businessType: 'plumbing',
      location: 'Dallas, TX' },
    keywords: ['a', 'b', 'c', 'd', 'e'],
  });

  assert.ok(String(full).includes('Plumber Near Me'),
    'the Near Me heading lost the search phrase');
});

test('⚠ THE FAQ IS SIX QUESTIONS, AND ONE LOOKUP PAYS FOR IT', () => {
  /* Edwin, 8 December: *"I only one 6 questions in the FAQ section"*.
   *
   * It was EIGHT, and nobody chose eight: it was the two fixed questions
   * plus whatever MAX_QUESTIONS in fetchPeopleAlsoAsk happened to be. Two
   * numbers in two files that nothing added together.
   *
   * SIX FALLS OUT OF ONE CONSTANT NOW, and the second ValueSERP query went
   * with it — Google exposes about four PAA questions per SERP, the fixed
   * pair leaves room for four, so the query that existed only to reach six
   * and merge has nothing left to do. The credit was buying questions that
   * are now trimmed off anyway. */
  const { FAQ_TOTAL, PAA_WANTED } = require('./utils/generateFaqAnswers');
  const { FIXED_FAQ_COUNT, getFixedFaqQuestions } = require('./utils/fixedFaqQuestions');

  assert.strictEqual(FAQ_TOTAL, 6, 'the FAQ is no longer six questions');
  assert.strictEqual(PAA_WANTED, FAQ_TOTAL - FIXED_FAQ_COUNT,
    'the PAA request and the fixed pair no longer add up to the total');

  /* EVERY SHAPE'S FIXED SET IS ACTUALLY THAT LONG. FIXED_FAQ_COUNT is the
   * number the arithmetic above trusts; a set that grew a third question
   * would push the total to seven and the cap would silently drop a PAA
   * question instead. */
  for (const label of ['Plumbing', 'Dentist', 'Lemon Law', 'Web Design', 'Nothing Known To Us']) {
    assert.strictEqual(
      getFixedFaqQuestions({ businessName: 'Acme', businessType: label }).length,
      FIXED_FAQ_COUNT,
      `the fixed FAQ set for ${label} is not ${FIXED_FAQ_COUNT} questions`);
  }

  const runSrc = fs.readFileSync(path.join(__dirname, 'utils', 'runGeneration.js'), 'utf8');

  assert.ok(/secondQuery: false/.test(runSrc),
    'the home page FAQ still runs two ValueSERP queries');
  assert.ok(/maxQuestions: PAA_WANTED/.test(runSrc),
    'the PAA request asks for a number typed at the call site rather than the derived one');

  /* THE CAP IS ENFORCED WHERE THE LIST IS BUILT, not only requested. A
   * cached PAA row written when the limit was six would otherwise put the
   * section straight back to eight, and nothing would say so. */
  const faqSrc = fs.readFileSync(path.join(__dirname, 'utils', 'generateFaqAnswers.js'), 'utf8');

  assert.ok(/\[\.\.\.fixed, \.\.\.paa\]\.slice\(0, FAQ_TOTAL\)/.test(faqSrc),
    'the question list is no longer capped at FAQ_TOTAL where it is built');
});

test('AND THE WIZARD OFFERS BOTH BOXES, WITH THE CASE STUDY SHAPE-GATED', () => {
  /* The wizard cannot call into Node, so it carries its own copy of the
   * shape rule — the arrangement SHAPES_WITH_PRICING and SHAPES_WITH_BADGES
   * already use. This is the check that the copy still matches. */
  const wizard = fs.readFileSync(
    path.join(__dirname, 'public', 'js', 'generateDinamycForm.js'), 'utf8');
  const caseSrc = fs.readFileSync(
    path.join(__dirname, 'utils', 'generateCaseStudy.js'), 'utf8');

  assert.ok(/id="showFaq"/.test(wizard), 'the FAQ box is not on the form');
  assert.ok(/id="showCaseStudy"/.test(wizard), 'the case-study box is not on the form');

  const inWizard = wizard.match(/var SHAPES_WITH_CASE_STUDY = \[([^\]]*)\]/);
  const inServer = caseSrc.match(/const SHAPES_WITH_CASE_STUDY = \[([^\]]*)\]/);

  assert.ok(inWizard, 'the wizard has no SHAPES_WITH_CASE_STUDY list');
  assert.ok(inServer, 'generateCaseStudy has no SHAPES_WITH_CASE_STUDY list');

  const tidy = m => m[1].split(',').map(x => x.trim().replace(/['"]/g, '')).filter(Boolean).sort();

  assert.deepStrictEqual(tidy(inWizard), tidy(inServer),
    'the wizard offers a case study to a different set of shapes than the '
    + 'server will build one for');
});

test('THE EXAMPLE REVIEWS HAVE ONE GATE, AND IT IS IN FRONT OF THE SPEND', () => {
  /* WHY THIS SECTION IS DELIBERATELY UNLIKE THE OTHER TWO.
   *
   * Pricing and badges are read twice — once in runGeneration to decide
   * whether to PAY, once in buildAboutUsPage to decide whether to RENDER —
   * and utils/sectionToggle.js exists because those two readings drifted on
   * `null`, producing a section that was generated, charged for, and then not
   * displayed.
   *
   * The reviews cannot drift that way, because unticking the box does not
   * produce a `false` that two files have to agree about. It produces no
   * reviews at all, and every consumer downstream already handles that:
   *
   *     buildReviewsSection(null)  ->  ''      (nothing in the static page)
   *     reviewRows(null)           ->  []
   *     CM.reviewsSection([])      ->  null    (nothing in the model, so the
   *                                             exported WP theme has no
   *                                             reviews section either)
   *
   * So a second keptOn() in buildAboutUsPage would be the extra reading this
   * codebase has already been bitten by, guarding against a value that cannot
   * arrive. This test pins BOTH halves: the gate is in front of the model
   * call, and there is not a second one. */
  const runSrc = fs.readFileSync(path.join(__dirname, 'utils', 'runGeneration.js'), 'utf8');
  const aboutSrc = fs.readFileSync(path.join(__dirname, 'utils', 'buildAboutUsPage.js'), 'utf8');

  /* IN FRONT OF THE SPEND. generateSampleReviews is a model call; unticking
   * the box has to stop the credits going, not just hide the output.
   *
   * REWORDED 7 NOVEMBER, AND THE REASON MATTERS. This read
   * `/showReviews\s*\?\s*await generateSampleReviews\(/` — the gate and the
   * call adjacent, spelled exactly. Adding the re-render path put a stored
   * copy between them:
   *
   *     const reviews = showReviews
   *       ? (storedReviews || await generateSampleReviews({ … }))
   *       : null;
   *
   * The INVARIANT held — showReviews still gates the whole expression, and
   * unticking still stops the spend — but the regex did not, because it was
   * pinned to the spelling rather than to the rule.
   *
   *     A TEST THAT BREAKS ON A CORRECT REFACTOR IS A TEST THAT
   *     TEACHES PEOPLE TO EDIT TESTS UNTIL THEY GO GREEN.
   *
   * So it now pins the rule in three parts: the expression opens with the
   * gate, the model call happens exactly once and inside it, and the stored
   * copy is behind the same gate. */
  const reviewsExpr = runSrc.slice(runSrc.indexOf('const reviews = '));

  assert.ok(/^const reviews = \s*showReviews\s*\r?\n?\s*\?/.test(reviewsExpr),
    'the reviews expression no longer opens with the showReviews gate');

  assert.strictEqual((runSrc.match(/await generateSampleReviews\(/g) || []).length, 1,
    'generateSampleReviews is called more than once — only the gated call may exist');

  assert.ok(reviewsExpr.indexOf('await generateSampleReviews(') > -1,
    'the model call has moved outside the gated expression');

  /* AND THE STORED COPY IS BEHIND THE SAME GATE. Without this, a re-render
   * would put back the section the customer had just turned off: the words
   * are already paid for, so nothing else would have stopped it. */
  assert.ok(/const storedReviews = \(showReviews && reuse\)/.test(runSrc),
    'the re-render path can return example reviews past the showReviews gate');

  assert.ok(/:\s*null;/.test(reviewsExpr),
    'an unticked box no longer yields null reviews');

  /* AND NOT A SECOND TIME. */
  assert.ok(!/showReviews/.test(aboutSrc),
    'buildAboutUsPage has grown its own reading of showReviews — one gate, in '
    + 'runGeneration, is the design; see the comment on this test');

  /* THE THREE NULL HANDLERS THE SINGLE GATE RELIES ON. If any of them ever
   * stops tolerating null, the gate above silently becomes a crash on a
   * build where the customer unticked a box. */
  const { buildReviewsSection, reviewRows } = require('./utils/generateSampleReviews');
  const CM = require('./utils/contentModel');

  assert.strictEqual(buildReviewsSection(null), '', 'the static section no longer tolerates null');
  assert.deepStrictEqual(reviewRows(null), [], 'reviewRows no longer tolerates null');
  assert.strictEqual(CM.reviewsSection(reviewRows(null), {}), null,
    'an empty reviews model section is no longer null, so the theme would carry an empty one');
});

test('THE BADGE GATES PUT THE SHAPE RULE FIRST TOO', () => {
  /* Same safeguard as the price table, and it matters more here. The two
   * images assert "award winning" and "licensed and insured" about the
   * business. capabilities().badges is home services only, because on a
   * dental practice or a law firm an unverified credential claim is a
   * licensing-board matter — and a board writes to the business owner, not to
   * us. Ticking a box must not be able to reach that. */
  for (const label of ['Dentist', 'Doctor', 'Chiropractor', 'Physical Therapy', 'Eye Doctor', 'Lemon Law', 'Web Design']) {
    assert.strictEqual(wantsBadges(label), false, `${label} would be given trust badges`);
  }

  assert.strictEqual(wantsBadges('Plumbing'), true, 'a plumber lost their badges entirely');

  /* And the chokepoint refuses regardless of what the form said. Asserted
   * through the real function rather than the source, because this is the one
   * a second caller could bypass. */
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'badge-gate-'));
  const forDentist = copyBadgeImages(dir, {
    businessName: 'X', businessType: 'Dentist', location: 'Austin, TX', showBadges: true,
  });

  assert.strictEqual(forDentist.awardBadge, '', 'a ticked box gave a dentist an award badge');
  assert.strictEqual(forDentist.licensedBadge, '', 'a ticked box gave a dentist a licensed badge');

  const unticked = copyBadgeImages(dir, {
    businessName: 'X', businessType: 'Plumbing', location: 'Austin, TX', showBadges: '',
  });

  assert.strictEqual(unticked.awardBadge, '', 'unticking did not remove the award badge');
  assert.strictEqual(unticked.licensedBadge, '', 'unticking did not remove the licensed badge');
});

test('THE WIZARD AND THE SERVER AGREE ON WHO MAY HAVE BADGES', () => {
  /* Same arrangement as SHAPES_WITH_PRICING: the wizard keeps its own copy so
   * it can decide whether to SHOW the checkbox, and this is what stops the two
   * drifting. A shape in the wizard's list but not the server's shows a
   * customer a control the server will overrule. */
  const serverShapes = Object.keys(shapeModule.CAPABILITIES)
    .filter(shape => shapeModule.CAPABILITIES[shape].badges)
    .sort();

  assert.deepStrictEqual([...wizard.badgeShapes].sort(), serverShapes,
    'SHAPES_WITH_BADGES in the wizard no longer matches CAPABILITIES on the server');

  assert.deepStrictEqual(serverShapes, ['home'],
    'a shape other than home now gets badges — that is a credential claim, check it was meant');
});

test('the render gate puts the shape rule first, so the form cannot grant a table', () => {
  /* ORDER IS THE SAFEGUARD. `caps.pricingTable && wantsPricing` can only ever
   * subtract; `wantsPricing && caps.pricingTable` reads the same to a human
   * and is also correct — but `wantsPricing ? pricing : []` on its own is not,
   * and that is the edit this catches. The shape gate must appear in the
   * expression that produces the rows. */
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'buildAboutUsPage.js'), 'utf8');
  const rows = src.match(/const pricingRows = ([^;]*);/);

  assert.ok(rows, 'pricingRows has been renamed');
  assert.ok(/caps\.pricingTable/.test(rows[1]),
    'the shape rule is gone from the render gate — the form could now give a dentist a price table');
  assert.ok(/wantsPricing/.test(rows[1]),
    'the checkbox no longer reaches the render gate');
});

test('a table that will not be rendered is never paid for', () => {
  /* generatePricing() is a model call. Gating only the render would leave the
   * call in place for every medical build and every unticked box — money spent
   * on rows that are dropped three hundred lines later. */
  const src = fs.readFileSync(path.join(__dirname, 'utils', 'runGeneration.js'), 'utf8');
  const call = src.match(/const pricing = ([\s\S]*?)generatePricing\(/);

  assert.ok(call, 'the generatePricing call has moved');
  assert.ok(/wantPricing/.test(call[1]),
    'generatePricing runs unconditionally again — builds pay for tables they discard');

  /* The three reasons to skip, each named. Asserted through `pricingAllowed`
   * rather than by looking for `capabilities(` on the same line, because the
   * lookup sits on its own line above — and a test that insists on one
   * formatting of a correct expression fails for its own reasons. */
  const want = src.match(/const wantPricing = ([^;]*);/);
  assert.ok(want, 'wantPricing has been renamed');
  assert.ok(/isSample/.test(want[1]), 'the design sample no longer skips pricing');
  assert.ok(/showPricingTable/.test(want[1]), 'the checkbox no longer reaches the spend gate');
  assert.ok(/pricingAllowed/.test(want[1]), 'the spend gate no longer consults the shape rules');
  assert.ok(/const pricingAllowed = capabilities\(/.test(src),
    'pricingAllowed is no longer derived from the shape rules');
});

Promise.all(pending).then(() => {
  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
});
