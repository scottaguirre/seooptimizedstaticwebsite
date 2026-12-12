// utils/contentModel.js
//
// The generator already knows exactly what every piece of content IS:
// "section 2's heading", "the hero tablet image", "the business phone".
// Until now that knowledge was rendered into HTML and thrown away, forcing
// the WordPress exporter to regex-scrape it back out — which loses the
// meaning and produces admin labels like "Block 3 → Heading 2 #1".
//
// This module captures the semantic model as it is generated and writes it
// to <distDir>/_src/content.json. The WordPress builder reads that file
// instead of parsing HTML, so every editable field keeps a real name.
//
// _src/ is stripped from the production copy before zipping, so this file
// never ships to the end user.

const fs = require('fs');
const path = require('path');
const { getPreset, normalizeSiteMode } = require('./seoPresets');

const MODEL_VERSION = 1;
const MODEL_FILENAME = 'content.json';

/**
 * Section vocabulary. The WordPress renderer switches on these, so keep the
 * list small and stable — adding a value means teaching the renderer about it.
 *
 *   hero         big heading + tagline + responsive image set
 *   text         heading (+ optional subheading) + paragraphs
 *   text-images   heading + paragraphs + images
 *   video        single embedded video
 *   form         contact form placeholder
 *   nap-map      name/address/phone block + map embed
 */
const SECTION_TYPES = {
  HERO: 'hero',
  TEXT: 'text',
  TEXT_IMAGES: 'text-images',
  VIDEO: 'video',
  FORM: 'form',
  FAQ: 'faq',
  PRICING: 'pricing',
  SERVICE_CARDS: 'service-cards',
  REVIEWS: 'reviews',
  NAP_MAP: 'nap-map',
};

const PAGE_TYPES = {
  ABOUT: 'about',
  SERVICE: 'service',
  LOCATION: 'location',
  LEGAL: 'legal',
  CONTACT: 'contact',
};


/**
 * One image. `role` is the stable identifier the WordPress media picker
 * binds to, so it must not change between builds.
 */
function image({ role, src, alt = '', title = '', width = null, height = null, source = '' }) {
  if (!src) return null;

  const out = {
    role,
    src: String(src).replace(/^\.?\//, ''),
    alt: String(alt || ''),
    title: String(title || ''),
    width,
    height,
    swappable: true,
  };

  /* ⚠ `source` MARKS A PICTURE SOMEBODY CHOSE, and only then.
   *
   * Every image in a generated site comes out of src/predefined-images/,
   * and a rebuild copies it from there again — which is right, and is what
   * lets a site's photographs follow its business type.
   *
   * It is also what made replacing one impossible. An uploaded hero written
   * into this model was copied straight over on the next rebuild by a stock
   * photograph, because nothing in the model said "not this one". The same
   * shape as the logo bug, where a re-render redrew a wordmark over a real
   * logo until `global.logoSource` existed to say otherwise.
   *
   * OMITTED WHEN EMPTY, so every stock image in every model already stored
   * keeps exactly the shape it has today and the WordPress exporter sees no
   * new field. A reader asks `img.source === 'upload'`, which is false for
   * an absent one. */
  if (source) out.source = String(source);

  return out;
}

/** Drop nulls so a missing image never becomes an empty media slot. */
function images(list = []) {
  return list.filter(Boolean);
}


/**
 * Normalise a { heading, subheading, paragraphs[] } object from the AI
 * output into a model section. Tolerates a missing or partial section.
 */
function section({ key, label, type = SECTION_TYPES.TEXT, source = {}, imageList = [], extra = {} }) {
  const paragraphs = Array.isArray(source.paragraphs)
    ? source.paragraphs.filter(p => p !== undefined && p !== null).map(String)
    : [];

  const s = {
    key,
    label,
    type,
    heading: source.heading ? String(source.heading) : '',
    paragraphs,
    images: images(imageList),
  };

  if (source.subheading) s.subheading = String(source.subheading);

  return Object.assign(s, extra);
}


/**
 * Standard hero section shared by every generated page type.
 */
function heroSection({ h1, tagline, imageList = [] }) {
  return {
    key: 'hero',
    label: 'Hero',
    type: SECTION_TYPES.HERO,
    heading: String(h1 || ''),
    subheading: String(tagline || ''),
    paragraphs: [],
    images: images(imageList),
  };
}


/**
 * Build the four hero image variants from a src map.
 * srcMap: { heroMobile, heroTablet, heroDesktop, heroLarge }
 */
function heroImages(srcMap = {}, alt = '', title = '', source = '') {
  /* ⚠ THE SIZES COME FROM utils/heroSizes.js, NOT FROM FOUR PAIRS OF
   * NUMBERS TYPED HERE.
   *
   * They used to be typed here, and that is how they came to be typed again
   * by hand in the WordPress theme generators — add_image_size() and the
   * width/height attributes in newPageLayoutPhp.js. Three copies of a number
   * that the browser uses to reserve space, with nothing checking that they
   * agree. test-hero-sizes.js now pins the PHP ones to this table. */
  const { HERO_FIELDS, ROLE_FOR, heroSize } = require('./heroSizes');

  return images(HERO_FIELDS.map((field) => {
    const box = heroSize(field);

    return image({
      role: ROLE_FOR[field],
      src: srcMap[field],
      alt,
      title,
      width: box.width,
      height: box.height,
      source,
    });
  }));
}


/**
 * Create the empty model. Global values are flattened into exactly the
 * fields the WordPress Theme Settings page exposes, so no inference is
 * needed at export time.
 */
function createModel(globalValues = {}) {
  // The mode this build actually ran as.
  //
  // This line read `globalValues.siteMode === 'sample' ? 'sample' : 'lead'`,
  // which was right for two modes and wrong for three: a Rank Fast build
  // wrote "lead" into content.json, and content.json is the ONLY thing the
  // WordPress exporter reads. The exported theme would have had no way to
  // know it was a Rank Fast site, whatever the downloaded one looked like.
  //
  // normalizeSiteMode still resolves anything unrecognised to 'lead', so the
  // exporter's "refuse samples" check keeps working exactly as before.
  const siteMode = normalizeSiteMode(globalValues.siteMode);

  return {
    version: MODEL_VERSION,
    generatedAt: new Date().toISOString(),

    global: {
      businessName: globalValues.businessName || '',
      businessType: globalValues.businessType || '',
      // 'rankfast', 'lead' or 'sample' — the WordPress exporter refuses samples.
      siteMode,
      // Structured data the exported theme should emit. Rank Fast ships
      // LocalBusiness only; the visible FAQ section stays on the page in
      // every mode, so the theme cannot infer this from the sections alone.
      emitFaqSchema: getPreset(siteMode).schema.faqPage,
      location: globalValues.location || '',

      phone: globalValues.phone || '',
      email: globalValues.email || '',
      address: globalValues.address || '',
      domain: globalValues.domain || '',

      logo: globalValues.logo || '',
      favicon: globalValues.favicon || '',
      logoType: globalValues.logoType || 'rect',
      // 'upload' or 'wordmark' — how the logo above was made. A rebuild reads
      // it to decide whether a missing logo file can be DRAWN AGAIN from the
      // business name or is simply gone. Defaults to 'upload' so every model
      // written before wordmarks existed keeps meaning what it already meant.
      //
      // THIS OBJECT IS A WHITELIST. A field added to globalValues and not to
      // this list is written nowhere, survives every test that builds a site
      // in one pass, and goes missing only on the rebuild — which is how the
      // eight trust points were silently dropped from every edited site.
      logoSource: globalValues.logoSource === 'wordmark' ? 'wordmark' : 'upload',
      logoWidth: globalValues.logoWidth || null,
      logoHeight: globalValues.logoHeight || null,

      styleKey: globalValues.styleKey || 'style',

      hours: globalValues.hours || {},
      is24Hours: globalValues.is24Hours || false,

      social: {
        facebook: globalValues.facebookUrl || '',
        twitter: globalValues.twitterUrl || '',
        instagram: globalValues.instagramUrl || '',
        linkedin: globalValues.linkedinUrl || '',
        youtube: globalValues.youtubeUrl || '',
        pinterest: globalValues.pinterestUrl || '',
      },

      googleMapCid: globalValues.googleMapCid || '',
      mapEmbed: globalValues.mapEmbed || '',
      youtubeVideoUrl: globalValues.youtubeVideoUrl || '',
      useNearMe: String(globalValues.useNearMe) === 'true',
      showAboutForm: !!globalValues.showAboutForm,
    },

    pages: [],
  };
}


/**
 * Append a page. Ignores falsy input so callers can pass through a builder
 * that decided not to produce a page.
 */
function addPage(model, page) {
  if (!model || !page) return model;
  model.pages.push(page);
  return model;
}

function addPages(model, pages = []) {
  (pages || []).forEach(p => addPage(model, p));
  return model;
}


/**
 * FAQ section built from People Also Ask questions and their generated
 * answers. Stored as a list of pairs so the WordPress admin can show one
 * labelled field per question.
 *
 * `heading` is a parameter, not a constant, because the static page and this
 * model are two passes over the same data and they have to agree. The home
 * page keeps the default. Location pages pass a heading naming the town, and
 * pass the SAME string to buildFaqSection() — if this were hard-coded, the
 * downloaded site would say "Frequently Asked Questions — Austin, TX" and the
 * exported WordPress theme would say "Frequently Asked Questions".
 *
 * @param {Array}  faqs
 * @param {string} label    the WordPress admin's name for the section
 * @param {string} heading  the visible <h2>
 */
function faqSection(faqs = [], label = 'FAQ', heading = 'Frequently Asked Questions') {
  const items = (faqs || []).filter(f => f && f.question && f.answer);
  if (!items.length) return null;

  return {
    key: 'faq',
    label,
    type: SECTION_TYPES.FAQ,
    heading: String(heading || 'Frequently Asked Questions'),
    paragraphs: [],
    images: [],
    faqs: items.map(f => ({
      question: String(f.question).trim(),
      answer: String(f.answer).trim(),
    })),
  };
}

/**
 * The six service cards under the Services paragraphs. Stored as name/line
 * pairs so each card is editable in WordPress.
 */
function serviceCardsSection(cards = [], opts = {}) {
  const items = (cards || []).filter(c => c && c.name);
  if (!items.length) return null;

  const out = {
    key: 'serviceCards',
    label: 'Service Cards',
    type: SECTION_TYPES.SERVICE_CARDS,
    heading: '',
    paragraphs: [],
    images: [],
    cards: items.map(c => ({
      name: String(c.name).trim(),
      line: String(c.line || '').trim(),
    })),
  };

  // WHERE the cards go, declared rather than inferred.
  //
  // On the static About page {{SERVICE_CARDS}} sits INSIDE section-3's
  // .container.section-padding, after the text row. The model listed the
  // cards as their own top-level section, so WordPress rendered the row as a
  // bare sibling with no container at all — same content, different box.
  //
  // `nestIn` names the section whose container they belong in. It stays a
  // separate section so the WordPress admin keeps its own editable panel.
  if (opts.nestIn) out.nestIn = String(opts.nestIn);

  return out;
}

/**
 * Pricing section. Rows are stored individually so the WordPress admin can
 * expose one labelled field per service, letting an owner replace generated
 * estimates with their real figures.
 */
function pricingSection(rows = [], opts = {}) {
  const items = (rows || []).filter(r => r && r.name && r.low && r.high);
  if (!items.length) return null;

  return {
    key: 'pricing',
    label: 'Pricing',
    type: SECTION_TYPES.PRICING,
    heading: opts.heading || 'Typical Service Pricing',
    paragraphs: [],
    images: [],
    notice: opts.notice || '',
    pricing: items.map(r => ({
      name: String(r.name).trim(),
      low: Number(r.low),
      high: Number(r.high),
      unit: String(r.unit || 'per job').trim(),
      note: String(r.note || '').trim(),
    })),
  };
}

/**
 * Reviews section. One row per review, the same way pricing stores one row
 * per service, so the WordPress admin can expose a labelled field per review
 * and the owner can paste in their real ones.
 *
 * A TYPE OF ITS OWN RATHER THAN A TEXT SECTION, and that was a correction.
 * The first attempt flattened the reviews into paragraphs — it needed no
 * renderer changes, and WordPress got the wording without the cards, the grid
 * or the stars. The rule here is that the exported theme mirrors the
 * downloaded site, so "the content survives" is not the bar.
 *
 * `note` rides along for the same reason the pricing `notice` does: it is
 * what tells the owner these are samples to be replaced, and a section that
 * loses it on export is four unlabelled five-star reviews with a real
 * business's name on them.
 */
function reviewsSection(rows = [], opts = {}) {
  const items = (rows || [])
    .filter(r => r && String(r.text || '').trim())
    .map(r => ({
      text: String(r.text).trim(),
      name: String(r.name || '').trim(),
      stars: Math.max(0, Math.min(5, Number(r.stars) || 0)),
    }));

  if (!items.length) return null;

  return {
    key: 'reviews',
    label: 'Reviews',
    type: SECTION_TYPES.REVIEWS,
    heading: opts.heading || 'What Customers Are Saying',
    paragraphs: [],
    images: [],
    note: opts.note || '',
    reviews: items,
  };
}

/**
 * Turn a legal page's rendered template into model sections.
 *
 * The privacy / terms / accessibility templates are boilerplate: one
 * <section> containing an <h1>, some <p>s, and occasionally an <h2> that
 * starts a new block. Their text lives only in those templates, so without
 * this the WordPress export produced blank legal pages — which are linked
 * from every footer.
 *
 * Content is split at each heading so the original order is preserved, and
 * the first heading keeps its <h1> level.
 */
function sectionsFromLegalHtml(html) {
  if (!html) return [];

  const sectionMatch = String(html).match(/<section[^>]*>([\s\S]*?)<\/section>/i);
  if (!sectionMatch) return [];

  const inner = sectionMatch[1];
  const clean = str => String(str)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim();

  // Headings and paragraphs, in document order
  const blocks = [...inner.matchAll(/<(h1|h2|h3|p)[^>]*>([\s\S]*?)<\/\1>/gi)]
    .map(m => ({ tag: m[1].toLowerCase(), text: clean(m[2]) }))
    .filter(b => b.text !== '');

  const sections = [];
  let current = null;
  let index = 0;

  for (const block of blocks) {
    if (block.tag === 'p') {
      if (!current) {
        current = { heading: '', headingTag: 'h2', paragraphs: [] };
      }
      current.paragraphs.push(block.text);
      continue;
    }

    // A heading starts a new block
    if (current) sections.push(current);
    current = { heading: block.text, headingTag: block.tag, paragraphs: [] };
  }

  if (current) sections.push(current);

  return sections.map(s => {
    const key = index === 0 ? 'content' : `content${index}`;
    index++;
    return {
      key,
      label: s.heading || 'Page Content',
      type: SECTION_TYPES.TEXT,
      heading: s.heading,
      headingTag: s.headingTag,
      paragraphs: s.paragraphs,
      images: [],
    };
  });
}


/**
 * Minimal record for the boilerplate legal pages. They have no AI content
 * and no images, so the WordPress side only needs to know they exist.
 */
function legalPage({ slug, title, menuOrder, sections = [], meta = null }) {
  return {
    type: PAGE_TYPES.LEGAL,
    htmlFile: `${slug}.html`,
    slug,
    cssName: slug,
    title,
    isFrontPage: false,
    menuOrder,
    meta: meta || { title, description: title },
    sections,
  };
}


/**
 * Write the model. Never throws: failing to write content.json must not
 * fail a generation that otherwise succeeded.
 */
function writeModel(distDir, model) {
  try {
    const dir = path.join(distDir, '_src');
    fs.mkdirSync(dir, { recursive: true });

    const target = path.join(dir, MODEL_FILENAME);
    fs.writeFileSync(target, JSON.stringify(model, null, 2), 'utf8');

    const count = (model.pages || []).length;
    console.log(`🧩 content.json written (${count} page${count === 1 ? '' : 's'})`);
    return target;
  } catch (err) {
    console.error('⚠️ Could not write content.json:', err.message);
    return null;
  }
}


/**
 * Read the model back. Returns null when absent, so the WordPress builder
 * can fall back to the old HTML scraper during migration.
 */
function readModel(distDir) {
  try {
    const target = path.join(distDir, '_src', MODEL_FILENAME);
    if (!fs.existsSync(target)) return null;
    return JSON.parse(fs.readFileSync(target, 'utf8'));
  } catch (err) {
    console.error('⚠️ Could not read content.json:', err.message);
    return null;
  }
}


module.exports = {
  MODEL_VERSION,
  MODEL_FILENAME,
  SECTION_TYPES,
  PAGE_TYPES,
  image,
  images,
  section,
  heroSection,
  heroImages,
  createModel,
  addPage,
  addPages,
  legalPage,
  sectionsFromLegalHtml,
  faqSection,
  pricingSection,
  reviewsSection,
  serviceCardsSection,
  writeModel,
  readModel,
};