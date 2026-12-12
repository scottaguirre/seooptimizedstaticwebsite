// utils/businessShape.js
//
// ONE registry of business types, and the thing that used to be four.
//
// createPagesPrompt, createLocationPagesPrompt, createAboutUsPrompt and
// buildAboutUsPage each carried their own categoryMap. They had already
// drifted: createLocationPagesPrompt was missing 'french drain installation',
// and buildAboutUsPage keyed its copy on SLUGS while createAboutUsPrompt keyed
// the same data on SPACES — so buildAboutUsPage's slugify() lookup silently
// missed 'swimming pool contractor' and 'water damage restoration' and fell
// through to the raw type. Nothing failed loudly. The pages just came out
// slightly wrong.
//
//
// WHY A "SHAPE" AND NOT JUST A CATEGORY
//
// The generator makes claims. Trust points, a licensed badge, a table of
// prices. For a plumber those are marketing. For a dentist or an attorney they
// are a licensing-board matter, and the board writes to the customer, not to
// us. "Workmanship warranty" on a dental practice, "5-star rated by local
// customers" on a law firm, a published fee schedule for a physician — each of
// those is a real problem and each was being generated unconditionally.
//
// The old businessShape() in fixedFaqQuestions.js had the right idea and one
// fatal default: an unrecognised type fell through to 'home'. That is exactly
// how "dentist" — which was not in the dropdown at all, and could only arrive
// as WordPress free text — ended up with a workmanship warranty and "How do I
// book a job with Smile Dental?".
//
// So there are five shapes and the fallback is GENERIC, which claims nothing,
// gets no badges and gets no pricing table. Wrong-but-bland beats
// wrong-and-regulated.
//
//
// WHAT IS AND IS NOT ASSERTED
//
// createAboutUsPrompt used to tell the model: "Every business on this platform
// is genuinely licensed, insured, bonded and accredited, and holds a 5-star
// rating, so those claims are accurate." That is a factual claim about a
// business nobody here has checked. Claim-bearing trust points are now opt-in:
// the owner ticks them in the wizard and only the ticked ones reach the model.
//
// Home services defaults every historical claim to TICKED, so an existing
// customer's About page comes out exactly as it does today. Every other shape
// defaults to nothing ticked.

/* -------------------------------------------------------------------------
 * Normalisation
 *
 * Callers disagree about spelling: buildAboutUsPage passes slugify() output
 * ('concrete-contractor'), everyone else passes the raw dropdown label
 * ('Concrete Contractor'). Flattening every separator to a single space makes
 * those the same string, which is the whole reason the two maps drifted.
 * ---------------------------------------------------------------------- */

const { slugify } = require('./slugify');

function normaliseType(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const SHAPES = ['home', 'medical', 'professional', 'project', 'generic'];

/* -------------------------------------------------------------------------
 * The registry
 *
 * `label`    what the wizard dropdown shows. Order here IS dropdown order.
 * `shape`    which rule set applies.
 * `category` the lowercase noun phrase prompts write into a sentence
 *            ("a local ${category} company"). Also the TRADE_VOCAB key.
 * `title`    the title-case job title the About Us page uses ("Plumber").
 * `aliases`  other spellings that resolve here, mostly for the WordPress
 *            free-text business_type field, which accepts anything.
 * `entity`   the full noun phrase for "a local ___ named Acme", where the
 *            category alone is not one ("dentistry" is not).
 *
 * `listed: false` keeps a type OUT of the wizard dropdown while still letting
 *            it resolve. Every dropdown type needs a photo set under
 *            src/predefined-images/<imageFolder>, and a type offered without
 *            one produces a site with no images at all — copyPageImage warns
 *            and skips rather than throwing, so the build succeeds and the
 *            pages come out blank. Unlisted types exist so that free text
 *            arriving from WordPress still resolves to the right shape.
 *
 * `imageFolder` overrides the default photo folder, which is slugify(label).
 *
 * `servicesLabel` is the adjective in "___ Services We Offer". Defaults to the
 *            label, which is right for Plumbing, Roofing and Lemon Law and
 *            wrong for Dentist ("Dentist Services We Offer") and Electrician.
 * ---------------------------------------------------------------------- */

const BUSINESS_TYPES = [
  // ---- Home services -----------------------------------------------------
  {
    label: 'Plumbing', shape: 'home',
    category: 'plumbing', title: 'Plumber',
    aliases: ['plumber', 'plumbers'],
  },
  {
    label: 'Fencing', shape: 'home',
    category: 'fencing', title: 'Fence Company',
    aliases: ['fence', 'fence company', 'fence contractor'],
  },
  {
    servicesLabel: 'Painting',
    label: 'Painter', shape: 'home',
    category: 'painting', title: 'Painter',
    aliases: ['painting', 'house painter', 'painting contractor'],
  },
  {
    label: 'Paving', shape: 'home',
    category: 'paving', title: 'Paving Contractor',
    aliases: ['asphalt', 'asphalt paving', 'paving contractor'],
  },
  {
    servicesLabel: 'Swimming Pool',
    label: 'Swimming Pool Contractor', shape: 'home',
    category: 'swimming pool contractor', title: 'Swimming Pool Contractor',
    /* ⚠ SPELLED OUT BECAUSE THE CATEGORY ALREADY NAMES A BUSINESS.
     *
     * entityFor() builds `${category} ${ENTITY_SUFFIX[shape]}`, and home's
     * suffix is "company" — so without this it reads "a local swimming
     * pool contractor company". The same doubling the opening sentence
     * used to produce as "a local Fence Company company", arriving by the
     * other route. THE ONLY HOME CATEGORY THAT ENDS IN A BUSINESS WORD;
     * test-business-shape.js checks the rest do not. */
    entity: 'swimming pool contractor',
    aliases: ['pool contractor', 'pool service', 'swimming pool'],
  },
  {
    label: 'Junk Removal', shape: 'home',
    category: 'junk removal', title: 'Junk Removal',
    aliases: ['hauling', 'rubbish removal'],
  },
  {
    /* Added 1 October, with its photographs and alt text already in place:
     * src/predefined-images/moving-company/ and utils/altText/moving-company.js.
     *
     * `home` shape, so it gets the price table and the trust badges — a mover
     * is a trade that comes to the property, and the trades location FAQ
     * (arrival windows, site access, parking, permits) is written for exactly
     * this kind of job.
     *
     * 'movers' and 'moving' are here because they are what people type; the
     * label stays 'Moving Company' because `entityFor` builds "a local moving
     * company" from it and "a local movers" is not a phrase. */
    label: 'Moving Company', shape: 'home',
    category: 'moving services', title: 'Mover', entity: 'moving company',
    servicesLabel: 'Moving',
    aliases: ['movers', 'moving', 'moving and storage', 'removals',
              'relocation', 'relocation services', 'local movers',
              'long distance movers', 'packing services'],
  },
  {
    label: 'Appliance Repair', shape: 'home',
    category: 'appliance repair', title: 'Appliance Repair Technician',
    aliases: ['appliance service'],
  },
  {
    label: 'Water Damage Restoration', shape: 'home',
    category: 'water damage restoration', title: 'Water Damage Restoration',
    aliases: ['water damage', 'flood restoration', 'restoration'],
  },
  {
    label: 'Tree Removal', shape: 'home',
    category: 'tree removal', title: 'Tree Removal',
    aliases: ['tree service', 'arborist', 'tree surgeon'],
  },
  {
    servicesLabel: 'Electrical',
    label: 'Electrician', shape: 'home',
    category: 'electrical services', title: 'Electrician',
    aliases: ['electrical', 'electrical services', 'electricians'],
  },
  {
    servicesLabel: 'Concrete',
    label: 'Concrete Contractor', shape: 'home',
    category: 'concrete services', title: 'Concrete Contractor',
    aliases: ['concrete', 'concrete services'],
  },
  {
    servicesLabel: 'French Drain',
    label: 'French Drain Installation', shape: 'home',
    category: 'french drain installation', title: 'French Drain Installer',
    /* ⚠ A PROPER NOUN, AND `category` IS LOWER CASE BY DESIGN.
     *
     * The category is also the TRADE_VOCAB key and the image folder name,
     * so it stays lower case. entityFor() would hand that straight into
     * "is a local french drain installation company" — mid-sentence, where
     * nothing title-cases it back. A French drain is named after a man
     * called French. */
    entity: 'French drain installation company',
    aliases: ['french drain', 'french drains', 'drainage'],
  },
  {
    label: 'Roofing', shape: 'home',
    category: 'roofing', title: 'Roofing Contractor',
    aliases: ['roofer', 'roofers', 'roof repair'],
  },
  {
    label: 'HVAC', shape: 'home',
    category: 'hvac', title: 'HVAC Technician',
    /* ⚠ AN ACRONYM, for the same reason as the French drain above: the
     * category is the folder name and the vocab key, so it is lower case,
     * and "is a local hvac company" is how that reached the page. */
    entity: 'HVAC company',
    aliases: ['heating and cooling', 'heating and air', 'hvac repair'],
  },
  {
    label: 'Air Conditioning', shape: 'home',
    category: 'air conditioning', title: 'Air Conditioning Technician',
    aliases: ['ac repair', 'air con', 'ac'],
  },
  {
    label: 'Landscaping', shape: 'home',
    category: 'landscaping', title: 'Landscaper',
    aliases: ['landscaper', 'lawn care', 'lawn'],
  },

  // ---- Medical -----------------------------------------------------------
  //
  // None of these existed anywhere before. A "dentist" typed into the
  // WordPress free-text field resolved to the home shape and was sold a
  // workmanship warranty.
  {
    servicesLabel: 'Dental',
    label: 'Dentist', shape: 'medical',
    category: 'dentistry', title: 'Dentist', entity: 'dental practice',
    aliases: ['dental', 'dental practice', 'dental office', 'dentistry',
              'orthodontist', 'orthodontics', 'periodontist', 'endodontist'],
  },
  {
    servicesLabel: 'Medical',
    label: 'Doctor', shape: 'medical',
    category: 'family medicine', title: 'Doctor', entity: 'family medicine practice',
    aliases: ['physician', 'medical practice', 'family doctor', 'gp',
              'family medicine', 'primary care', 'clinic', 'pediatrician',
              'dermatologist', 'urgent care'],
  },
  {
    servicesLabel: 'Chiropractic',
    label: 'Chiropractor', shape: 'medical',
    category: 'chiropractic care', title: 'Chiropractor', entity: 'chiropractic clinic',
    aliases: ['chiropractic', 'chiro', 'chiropractic care'],
  },
  {
    label: 'Physical Therapy', shape: 'medical',
    category: 'physical therapy', title: 'Physical Therapist', entity: 'physical therapy clinic',
    aliases: ['physiotherapy', 'physiotherapist', 'physical therapist',
              'physio', 'rehab', 'sports therapy'],
  },
  {
    /* LISTED, 30 September — and the photographs were already here.
     *
     * src/predefined-images/eye-doctor/ and utils/altText/eye-doctor.js both
     * existed, and nothing named either: 'optometrist', 'optometry' and
     * 'ophthalmologist' were aliases on the unlisted Health Practice
     * catch-all, whose folder is slugify('Health Practice') = health-practice,
     * which does not exist. So an eye doctor resolved to the right SHAPE and
     * then built with no photographs at all — copyPageImage warns and skips.
     *
     * THE THREE ALIASES MOVED HERE rather than being copied. Whichever entry
     * registers a key first wins the exact match, so leaving them on Health
     * Practice as well would make which one answers depend on array order.
     */
    servicesLabel: 'Eye Care',
    label: 'Eye Doctor', shape: 'medical',
    category: 'eye care', title: 'Optometrist', entity: 'eye care practice',
    aliases: ['optometrist', 'optometry', 'ophthalmologist', 'ophthalmology',
              'eye care', 'eye clinic', 'eye exam', 'vision center',
              'vision centre', 'eye doctor'],
  },

  {
    // UNLISTED. Not a dropdown option — a catch-all so the health and wellness
    // types people type into the WordPress free-text field resolve to the
    // medical shape instead of falling through to 'generic'.
    //
    // Before this, "Med Spa", "Optometrist" and "Counseling" all resolved to
    // generic. The case study no longer reaches generic either, so this is the
    // second of two locks rather than the only one — but resolving them
    // correctly also gets them the right trust points, FAQ wording, location
    // angles and accuracy rules, which the lock alone does not.
    listed: false,
    servicesLabel: 'Health',
    label: 'Health Practice', shape: 'medical',
    category: 'health care', title: 'Practitioner', entity: 'health practice',
    aliases: [
      'med spa', 'medical spa', 'wellness', 'wellness center', 'wellness centre',
      'acupuncture', 'acupuncturist', 'veterinarian', 'veterinary', 'vet clinic',
      // 'optometrist', 'optometry' and 'ophthalmologist' MOVED to the Eye
      // Doctor entry above on 30 September, where the photographs are. They
      // are not duplicated here: whichever entry registers a key first wins
      // the exact match, and two owners make the answer depend on array order.
      'podiatrist', 'podiatry',
      'nutritionist', 'dietitian', 'massage therapy', 'massage therapist',
      'counseling', 'counselling', 'counselor', 'counsellor', 'therapist',
      'psychologist', 'psychiatrist', 'home health care', 'home health',
      'audiologist', 'hearing aids', 'speech therapy', 'occupational therapy',
      'midwife', 'fertility clinic', 'weight loss clinic', 'iv therapy',
      'plastic surgeon', 'cosmetic surgery', 'hair transplant', 'pharmacy',
      'medical clinic', 'health clinic', 'walk in clinic',
    ],
  },

  // ---- Professional services --------------------------------------------
  //
  // 'Law Firm' used to map to 'lemon law firm' — hardwired, no way round it.
  // A family-law or immigration practice was handed lemon-law vocabulary:
  // repair orders, warranty terms, manufacturer notices, mileage records.
  // Lemon law is now its own dropdown entry, so it is a choice rather than an
  // assumption, and 'Law Firm' means what it says.
  {
    servicesLabel: 'Legal',
    label: 'Law Firm', shape: 'professional',

    // `lawyer`, not the slug of the label.
    //
    // This entry was UNLISTED for one reason only: there were no general law
    // firm photographs. Before the split above, "Law Firm" MEANT lemon law,
    // so the only legal photo set was full of lemon-car imagery ("a man using
    // his phone to take a picture under the hood of his lemon car"), and
    // offering Law Firm in the dropdown would have handed a family-law or
    // immigration practice those pictures. The entry pointed at them anyway,
    // because copyPageImage warns and skips rather than throwing, so naming
    // no folder would have built a complete site with no photographs at all
    // and nothing on screen to explain it — wrong pictures beat no pictures.
    //
    // `src/predefined-images/lawyer/` now exists: courthouses, courtrooms,
    // mediation and arbitration rooms, case files, client meetings, estate
    // planning and compliance documents. General practice imagery, nothing
    // about cars. So the reason to hide the type is gone, and this is the
    // moment the old note was written for.
    imageFolder: 'lawyer',

    category: 'law firm', title: 'Attorney', entity: 'law firm',
    // 'legal services' is deliberately NOT here: it is the category of the
    // Legal Services catch-all below, and whichever entry registers a key
    // first wins the exact match.
    aliases: ['lawyer', 'attorney', 'law office', 'solicitor'],
  },
  {
    // `lemon-law`, not the slug of the label — they happen to match, and the
    // line stays explicit so the folder can be renamed again without this
    // entry silently following the label.
    label: 'Lemon Law', shape: 'professional', imageFolder: 'lemon-law',
    category: 'lemon law firm', title: 'Lemon Law Attorney', entity: 'lemon law firm',
    aliases: ['lemon law firm', 'lemon law attorney', 'lemon law lawyer'],
  },
  {
    // UNLISTED, same reasoning as Health Practice above: legal-adjacent types
    // typed as free text used to resolve to 'generic', and for anything legal
    // a case study is a past-results claim.
    listed: false,
    servicesLabel: 'Legal',
    label: 'Legal Services', shape: 'professional',

    // Unlisted, but it still BUILDS — free text from WordPress lands here —
    // and until now it named no folder, so slugify('Legal Services') looked
    // for `legal-services`, which has never existed. Every one of those sites
    // came out with no photographs: copyPageImage warns and skips, the build
    // succeeds, and the pages are blank where the pictures should be.
    //
    // The `lawyer` set fits what actually resolves here — paralegals, notaries,
    // mediators, arbitrators, estate planning, title companies — better than
    // the lemon-car set ever did, and infinitely better than nothing.
    imageFolder: 'lawyer',

    category: 'legal services', title: 'Legal Professional', entity: 'legal practice',
    aliases: [
      'paralegal', 'bail bonds', 'bail bondsman', 'notary', 'notary public',
      'immigration services', 'immigration consultant', 'process server',
      'mediator', 'mediation', 'arbitration', 'legal aid', 'title company',
      'estate planning', 'tax attorney', 'patent agent',
    ],
  },
  {
    listed: false,
    label: 'Accounting', shape: 'professional',
    category: 'accounting', title: 'Accountant', entity: 'accounting practice',
    aliases: ['accountant', 'cpa', 'bookkeeping', 'tax preparation'],
  },
  {
    listed: false,
    servicesLabel: 'Insurance',
    label: 'Insurance Agency', shape: 'professional',
    category: 'insurance', title: 'Insurance Agent', entity: 'insurance agency',
    aliases: ['insurance', 'insurance agent', 'insurance broker'],
  },
  {
    listed: false,
    label: 'Real Estate', shape: 'professional',
    category: 'real estate', title: 'Real Estate Agent', entity: 'real estate agency',
    aliases: ['realtor', 'real estate agent', 'estate agent', 'realty'],
  },

  // ---- Project based -----------------------------------------------------
  {
    label: 'Web Design', shape: 'project',
    category: 'web design', title: 'Web Designer', entity: 'web design studio',
    aliases: ['web development', 'website design', 'web developer',
              'website designer'],
  },
  {
    servicesLabel: 'Software Development',
    label: 'Coding', shape: 'project',
    category: 'software development', title: 'Software Developer', entity: 'software development studio',
    aliases: ['software development', 'software developer', 'app development',
              'programming'],
  },
  {
    listed: false,
    servicesLabel: 'Marketing',
    label: 'Marketing Agency', shape: 'project',
    category: 'marketing', title: 'Marketing Consultant', entity: 'marketing agency',
    aliases: ['marketing', 'digital marketing', 'advertising agency'],
  },
  {
    listed: false,
    servicesLabel: 'SEO',
    label: 'SEO Agency', shape: 'project',
    category: 'seo', title: 'SEO Consultant', entity: 'SEO agency',
    aliases: ['seo', 'search engine optimization', 'seo services'],
  },

  /* RECORDING STUDIO — 8 December, with the photographs.
   *
   * 'project', NOT 'home', and the shape is the decision here rather than a
   * detail of it. A studio is booked for a piece of work that finishes: a
   * record, a voiceover, a mix. Nobody calls one at midnight because
   * something burst, and the trust points a trade needs — licensed, insured,
   * emergency callout — say nothing a musician wants to know. It belongs
   * with Web Design and Coding, which are booked the same way.
   *
   * `title` IS 'Recording Engineer' AND NOT 'Recording Studio'. The field
   * names the PERSON, and the About Us page prints it in a sentence; a
   * studio is the room, an engineer is who runs it.
   *
   * `servicesLabel` IS 'Recording Studio' so the services heading reads
   * "Recording Studio Services We Offer". 'Recording Services We Offer'
   * would also cover a video crew and a court reporter.
   *
   * THE ALIASES ARE WHAT A MAPS LISTING ACTUALLY SAYS. Lead Scout reads
   * business names off Google Maps, and these places call themselves
   * "Sound Arts Recording Studio", "X Audio", "Y Mastering" — so the
   * free-text path has to resolve all of them rather than the one phrase
   * that happens to be the dropdown label. */
  {
    servicesLabel: 'Recording Studio',
    label: 'Recording Studio', shape: 'project',
    category: 'audio recording', title: 'Recording Engineer',
    entity: 'recording studio',
    aliases: ['recording studio', 'record studio', 'sound studio',
              'audio recording', 'audio engineer', 'recording engineer',
              'music studio', 'mastering studio', 'mixing studio',
              'mastering engineer', 'sound recording', 'podcast studio',
              'voiceover studio', 'rehearsal studio'],
  },
];

/* -------------------------------------------------------------------------
 * Lookup
 *
 * Exact normalised match first, then whole-word containment so free text like
 * "Pediatric Dentist of Cedar Park" still resolves. Longest alias first,
 * because "law" would otherwise win over "lemon law firm".
 *
 * Whole-word, not substring: \blaw\b does not match "lawn care", which a bare
 * indexOf() would have quietly filed as a law firm.
 * ---------------------------------------------------------------------- */

const EXACT = new Map();
for (const entry of BUSINESS_TYPES) {
  for (const key of [entry.label, entry.category, ...(entry.aliases || [])]) {
    const k = normaliseType(key);
    if (k && !EXACT.has(k)) EXACT.set(k, entry);
  }
}

const CONTAINED = [...EXACT.entries()]
  .sort((a, b) => b[0].length - a[0].length)
  .map(([key, entry]) => ({
    entry,
    re: new RegExp(`\\b${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`),
  }));

/** The types the wizard dropdown offers, in order. */
const DROPDOWN_TYPES = BUSINESS_TYPES.filter(t => t.listed !== false);

/** @returns {object|null} the registry entry, or null for an unknown type. */
function findType(businessType) {
  const key = normaliseType(businessType);
  if (!key) return null;

  const exact = EXACT.get(key);
  if (exact) return exact;

  for (const { entry, re } of CONTAINED) {
    if (re.test(key)) return entry;
  }

  return null;
}

/**
 * Which rule set applies.
 *
 * Unknown types get 'generic' — NOT 'home', which is what the old copy of this
 * function in fixedFaqQuestions.js did and is the single change that stops a
 * dentist being offered a workmanship warranty.
 */
function businessShape(businessType) {
  const entry = findType(businessType);
  return entry ? entry.shape : 'generic';
}

/** The lowercase noun phrase prompts drop into a sentence. */
function categoryFor(businessType) {
  const entry = findType(businessType);
  return entry ? entry.category : String(businessType || 'services').trim().toLowerCase();
}

/**
 * The folder under src/predefined-images/ this type's photographs come from.
 *
 * Defaults to the slug of the label, which is what copyAllPredefinedImages
 * already computed for itself. Types override it to share a set rather than
 * needing a duplicate one (Law Firm and Legal Services both use `lawyer`), or
 * because the folder is named for its contents rather than for the label
 * (Lemon Law uses `lemon-law`, which happens to match, and says so anyway so
 * the folder can be renamed without the label silently following).
 */
function imageFolderFor(businessType) {
  const entry = findType(businessType);
  if (entry) return entry.imageFolder || slugify(entry.label);
  return slugify(String(businessType || ''));
}

/**
 * The heading for the services section: "Plumbing Services We Offer",
 * "Lemon Law Services We Offer", "Dental Services We Offer".
 *
 * Not the same word as `title` — that names the PERSON ("Plumber", "Dentist"),
 * and "Dentist Services We Offer" is not a sentence.
 */
function servicesLabelFor(businessType) {
  const entry = findType(businessType);
  return entry
    ? (entry.servicesLabel || entry.label)
    : String(businessType || '').trim();
}

function servicesHeading(businessType) {
  const label = servicesLabelFor(businessType);
  return label ? `${label} Services We Offer` : 'Services We Offer';
}

/** The title-case job title the About Us page prints. */
function titleFor(businessType) {
  const entry = findType(businessType);
  if (entry) return entry.title;

  // Title-case whatever the user typed, so an unknown type still reads as a
  // heading rather than as raw form input.
  return String(businessType || '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase()) || 'Local Business';
}

/**
 * The noun phrase that goes in "a local ___ named Acme".
 *
 * The old rule was `category === 'lemon law firm' ? '' : 'company'`, which
 * produced "a local law firm company" for every law firm that was not a lemon
 * law firm, and would now produce "a local dentistry" — grammatical for
 * neither. Types whose category is not itself a usable noun phrase carry an
 * explicit `entity`.
 */
function entityFor(businessType) {
  const entry = findType(businessType);
  if (entry && entry.entity) return entry.entity;

  const category = categoryFor(businessType);
  const suffix = ENTITY_SUFFIX[businessShape(businessType)];
  return suffix ? `${category} ${suffix}` : category;
}

const ENTITY_SUFFIX = {
  home: 'company',
  medical: 'practice',
  professional: '',
  project: 'agency',
  generic: '',
};

/**
 * Kept for the call sites that render `${category}${word ? ' ' + word : ''}`.
 * New code should use entityFor(), which returns the whole phrase.
 */
function companyWord(businessType) {
  const entry = findType(businessType);
  if (entry && entry.entity) {
    const category = entry.category;
    return entry.entity.startsWith(category)
      ? entry.entity.slice(category.length).trim()
      : '';
  }
  return ENTITY_SUFFIX[businessShape(businessType)] || '';
}

/* -------------------------------------------------------------------------
 * What each shape is allowed to render
 * ---------------------------------------------------------------------- */

const HOME_NOTICE =
  'The figures above are typical ranges for this area and are provided for ' +
  'planning purposes only. Final cost varies with the size of the job, the ' +
  'materials selected, access and site conditions, and current supply prices. ' +
  'Contact us for a free, no-obligation quote for your property.';

const PROJECT_NOTICE =
  'The figures above are typical ranges for this kind of work and are provided ' +
  'for planning purposes only. Final cost varies with the size and complexity ' +
  'of the project, the number of pages or features involved, how much content ' +
  'is supplied, and the turnaround required. Contact us for a fixed proposal.';

const CAPABILITIES = {
  home: {
    badges: true,
    pricingTable: true,
    pricingUnits: ['per job', 'per hour', 'per unit', 'per sq ft', 'per linear ft'],
    pricingNotice: HOME_NOTICE,
    // The location FAQ themes are written around arrival windows, site access,
    // parking and permits. True for a roofer, meaningless for a dentist.
    tradesLocationFaq: true,
  },
  project: {
    badges: false,
    pricingTable: true,
    pricingUnits: ['per project', 'per page', 'per month', 'per hour'],
    pricingNotice: PROJECT_NOTICE,
    tradesLocationFaq: false,
  },
  // A published price table for a physician has insurance-billing and
  // state-disclosure implications; for an attorney, fee advertising is
  // governed by bar rules in most states. Neither gets one.
  medical: {
    badges: false,
    pricingTable: false,
    pricingUnits: [],
    pricingNotice: '',
    tradesLocationFaq: false,
  },
  professional: {
    badges: false,
    pricingTable: false,
    pricingUnits: [],
    pricingNotice: '',
    tradesLocationFaq: false,
  },
  generic: {
    badges: false,
    pricingTable: false,
    pricingUnits: [],
    pricingNotice: '',
    tradesLocationFaq: false,
  },
};

/** @returns {{badges,pricingTable,pricingUnits,pricingNotice,tradesLocationFaq}} */
function capabilities(businessType) {
  return CAPABILITIES[businessShape(businessType)] || CAPABILITIES.generic;
}

const wantsBadges = t => capabilities(t).badges;
const wantsPricingTable = t => capabilities(t).pricingTable;

/* -------------------------------------------------------------------------
 * Trust points
 *
 * `always`  makes no factual claim about the business, so the model may use
 *           it whatever the owner ticked.
 * `optIn`   IS a factual claim. Offered to the model only when ticked in the
 *           wizard.
 *
 * `default: true` on the home entries reproduces exactly what the prompt used
 * to hardcode, so no existing customer's About page changes.
 *
 * `pinned` keeps an entry's historical position at the top of the list.
 * ---------------------------------------------------------------------- */

const TRUST_POINTS = {
  home: {
    optIn: [
      { id: 'flexScheduling', label: 'flexible scheduling',                                       default: true },
      { id: 'open24',      label: 'Open 24 hours, 7 days a week',                default: false, pinned: true },
      { id: 'cards',       label: 'Visa, Mastercard and most major cards accepted', default: true, pinned: true },
      { id: 'licensed',    label: 'licensed, insured and bonded',                 default: true },
      { id: 'accredited',  label: 'accredited by local authorities',              default: true },
      { id: 'fiveStar',    label: '5-star rated by local customers',              default: true },
      { id: 'sameDay',     label: 'same-day service available',                   default: true },
      { id: 'estimates',   label: 'free onsite estimates',                        default: true },
      { id: 'warranty',    label: 'workmanship warranty',                         default: true },
      { id: 'upfront',     label: 'upfront pricing, no hidden fees',              default: true },
      { id: 'familyOwned', label: 'family owned and operated',                    default: true },
    ],
  },

  // No "5-star rated": patient testimonials run into both HIPAA and the FTC
  // endorsement rules, and an unqualified rating claim on a practice site is
  // the kind of thing a state board writes about. No warranty, no estimates,
  // nothing containing "painless" or "guaranteed" — several state dental
  // boards prohibit those outright.
  medical: {
    optIn: [
      { id: 'newPatients',      label: 'new patients welcome',                                      default: true },
      { id: 'treatmentPlans',   label: 'clear treatment plans before you begin',                    default: true },
      { id: 'flexAppointments', label: 'flexible appointment times',                                default: true },
      { id: 'questions',        label: 'questions answered before you decide',                      default: true },
      { id: 'insurance', label: 'most insurance plans accepted',         default: false },
      { id: 'evenings',  label: 'evening and Saturday appointments',     default: false },
      { id: 'sameWeek',  label: 'same-week appointments available',      default: false },
      { id: 'emergency', label: 'emergency appointments available',      default: false },
      { id: 'financing', label: 'payment plans and financing available', default: false },
      { id: 'parking',   label: 'free parking and step-free access',     default: false },
      { id: 'licensed',  label: 'licensed and state-registered',         default: false },
      { id: 'family',    label: "family and children's care welcome",    default: false },
      { id: 'cards',     label: 'Visa, Mastercard and most major cards accepted', default: false },
    ],
  },

  // No cards-accepted default: it reads as a retail counter rather than a
  // firm. No same-day service, no warranty, no estimates.
  professional: {
    optIn: [
      { id: 'confidential',  label: 'confidential case review',                                  default: true },
      { id: 'feeAgreements', label: 'clear fee agreements in writing',                           default: true },
      { id: 'directAccess',  label: 'direct access to your attorney',                            default: true },
      { id: 'plainLanguage', label: 'your options explained in plain language',                  default: true },
      { id: 'freeConsult',  label: 'free initial consultation',           default: false },
      { id: 'licensed',     label: 'licensed to practice in this state',  default: false },
      { id: 'evenings',     label: 'evening and weekend consultations',   default: false },
      { id: 'plans',        label: 'payment plans available',             default: false },
      { id: 'spanish',      label: 'se habla español',                    default: false },
      // Contingency billing is true only of some practices, and most states
      // require a costs disclaimer printed alongside the claim. Never
      // generated unless it is deliberately ticked.
      {
        id: 'contingency',
        label: 'no fee unless we recover',
        default: false,
        note: 'Most states require a costs disclaimer alongside this claim. Check your bar rules before enabling it.',
      },
    ],
  },

  project: {
    optIn: [
      { id: 'milestones',    label: 'clear milestones and delivery dates',                       default: true },
      { id: 'youOwnIt',      label: 'you own your code, content and domains',                    default: true },
      { id: 'directBuilder', label: 'work directly with the person building it',                 default: true },
      { id: 'plainUpdates',  label: 'plain-English updates, no jargon',                          default: true },
      { id: 'freeDiscovery', label: 'free discovery call',                     default: false },
      { id: 'fixedPrice',    label: 'fixed-price proposals, no hourly surprises', default: false },
      { id: 'accessible',    label: 'mobile-first, accessible builds',         default: false },
      { id: 'support',       label: 'ongoing support and maintenance available', default: false },
      { id: 'noContract',    label: 'no long-term contracts',                  default: false },
      { id: 'cards',         label: 'Visa, Mastercard and most major cards accepted', default: false },
    ],
  },

  // Nothing licensed, nothing rated, nothing warrantied. This is what an
  // unrecognised business type gets, and it has to be safe without knowing
  // anything at all about the business.
  generic: {
    optIn: [
      { id: 'clearPricing',     label: 'clear pricing agreed in advance',                           default: true },
      { id: 'locallyOwned',     label: 'locally owned and operated',                                default: true },
      { id: 'flexAppointments', label: 'flexible appointment times',                                default: true },
      { id: 'questions',        label: 'questions answered before you commit',                      default: true },
      { id: 'freeConsult', label: 'free initial consultation',                    default: false },
      { id: 'cards',       label: 'Visa, Mastercard and most major cards accepted', default: false },
      { id: 'evenings',    label: 'evening and weekend availability',             default: false },
    ],
  },
};

/** The opt-in claims for a type, for rendering the wizard checkboxes. */
function trustClaimOptions(businessType) {
  const set = TRUST_POINTS[businessShape(businessType)] || TRUST_POINTS.generic;
  return set.optIn.map(c => ({ ...c }));
}

/**
 * Parse what the wizard posted.
 *
 * The wizard sends a single comma-separated hidden field rather than a
 * checkbox array: `global[trustClaims][]` arrives nested through one body
 * parser and flat through another, and this route already carries a
 * `ctx.body.global?.x ?? ctx.body['global[x]']` dance because of exactly that.
 * One string has one meaning.
 *
 * `null`/`undefined` means the field was never posted — an older client, or a
 * job replayed from before this existed. Those fall back to the shape's
 * defaults, which for home services is every historical claim.
 */
const NONE_TICKED = '-';

function parseTrustClaims(raw, businessType) {
  if (raw === null || raw === undefined || raw === '') {
    const set = TRUST_POINTS[businessShape(businessType)] || TRUST_POINTS.generic;
    return set.optIn.filter(c => c.default).map(c => c.id);
  }

  // The wizard posts '-' for "I looked at these and none of them are true".
  // An empty string cannot carry that, because an empty string is also what a
  // client that predates this field sends — and those have to fall back to the
  // defaults above. Collapsing the two would silently re-assert every claim an
  // owner had just deliberately removed.
  if (String(raw).trim() === NONE_TICKED) return [];

  const list = Array.isArray(raw) ? raw : String(raw).split(',');
  return list
    .map(s => String(s).trim())
    .filter(s => s && s !== NONE_TICKED);
}

/**
 * The trust points a prompt may offer the model.
 *
 * @param {string} businessType
 * @param {object} [opts]
 * @param {string[]|string} [opts.claims]     ticked claim ids, or the raw posted string
 * @param {boolean} [opts.is24Hours]          the existing wizard toggle; forces the open24 claim
 * @returns {{pinned: string[], pool: string[], count: number}}
 *          `pinned` must appear first, in order. `pool` is what the model
 *          chooses the rest from. `count` is how many to ask for — always
 *          even, because the list renders as a two-column grid, and 0 when
 *          there is not enough to fill one.
 */
function trustPoints(businessType, opts = {}) {
  const shape = businessShape(businessType);
  const set = TRUST_POINTS[shape] || TRUST_POINTS.generic;

  const ticked = new Set(parseTrustClaims(opts.claims, businessType));
  if (opts.is24Hours) ticked.add('open24');
  else ticked.delete('open24');

  const chosen = set.optIn.filter(c => ticked.has(c.id));

  const pinned = chosen.filter(c => c.pinned).map(c => c.label);
  const pool = chosen.filter(c => !c.pinned).map(c => c.label);
  const total = pinned.length + pool.length;

  /* WHAT IS TICKED IS WHAT APPEARS.
   *
   * Each shape used to carry an `always` list — four statements true of
   * anyone — added here regardless of the form, so that an owner who ticked
   * nothing still got a filled 2x2 grid. It also meant a medical practice
   * that ticked two boxes got six points on its About page, four of which it
   * had never seen, let alone agreed to. The wizard says in as many words
   * that "anything left unticked is never written", and that was not true.
   *
   * Those four are now ordinary entries, ticked by default, at the top of
   * each optIn list. An owner who leaves the form alone gets exactly what
   * they got before; an owner who unticks one no longer sees it on the page.
   *
   * The floor of four went with it, because it is the same bug: an owner who
   * ticks two means two. What remains is the EVEN rule — the list renders as
   * two columns, and the odd item out would sit alone, so it is dropped.
   */
  let count = Math.min(8, total);
  if (count % 2) count -= 1;

  return { pinned, pool, count };
}

/**
 * A trust point as it is PRINTED.
 *
 * The vocabulary above is written lower case on purpose: these phrases are
 * handed to the model as raw material for prose, where "we offer flexible
 * appointment times" has to read as a sentence. But the About page also sets
 * them out as a ticked list, and a list of sentence fragments starting
 * "new patients welcome" reads as an oversight rather than a style.
 *
 * So the case is decided where they are DISPLAYED, not where they are
 * written. Both renderers call this — the static page's buildTrustList() and
 * the WordPress theme model — because the model also returns points of its
 * own invention, and a rule applied only to the ones in this file would
 * capitalise some items in a list and not others.
 *
 * Only the first character, and only when it is a lower-case letter:
 * "5-star rated by local customers" and "24/7 availability" start with a
 * digit and must be left exactly as they are.
 */
function displayTrustPoint(point) {
  const text = String(point == null ? '' : point).trim();
  if (!text) return '';
  return text.replace(/^\p{Ll}/u, c => c.toUpperCase());
}

module.exports = {
  BUSINESS_TYPES,
  displayTrustPoint,
  DROPDOWN_TYPES,
  imageFolderFor,
  SHAPES,
  TRUST_POINTS,
  CAPABILITIES,
  HOME_NOTICE,
  PROJECT_NOTICE,
  normaliseType,
  findType,
  businessShape,
  categoryFor,
  titleFor,
  servicesHeading,
  servicesLabelFor,
  companyWord,
  entityFor,
  ENTITY_SUFFIX,
  capabilities,
  wantsBadges,
  wantsPricingTable,
  trustClaimOptions,
  parseTrustClaims,
  trustPoints,
  NONE_TICKED,
};
