// utils/buildNavMenu.js
//
// Builds the primary navigation, injected into every generated page.
//
// STRUCTURE
//   ABOUT US | SERVICES | LOCATIONS | CONTACT
//
// The previous version pulled the FIRST service out of the dropdown and put
// it top-level, which is why it needed several near-duplicate branches. All
// services now sit in the dropdown, so the branching collapses to one rule:
// a single service renders as a plain link (a dropdown holding one item is
// odd), two or more render as a dropdown.
//
// LOCATIONS appears only when the user asked for location pages.

const { slugify } = require('./slugify.js');
const { urlFile } = require('./pageHref');
const { formatCityForSchema } = require('./formatCityForSchema');

/** `pages` may arrive as an object keyed by index rather than an array. */
function toArray(pages) {
  if (!pages) return [];
  return Array.isArray(pages) ? pages : Object.values(pages);
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const buildNavMenu = function (template, globalValues, pages, basePath, mainLocationSlug, filename, context) {
  const pagesArr = toArray(pages);
  const currentSlug = slugify(filename || '');

  // A one-page design sample has no service, location, contact or legal
  // pages. The menu still shows every item — the point is showing a business
  // owner what their site would look like — but each link returns to the
  // sample rather than 404ing.
  const isSample = globalValues.siteMode === 'sample';
  const href = (realHref) => (isSample ? './' : realHref);

  /* ⚠ EVERY LINK BELOW DROPS .html ON A CLOUDFLARE BUILD — 8 December.
   *
   * Cloudflare Pages 308s /foo.html to /foo. With .html in the nav, every
   * internal link on the site pointed at a redirect, and the URL Google
   * ends up indexing had no link anywhere pointing at it:
   *
   *     Referring page    None detected
   *
   * That line, on a page that fetched successfully and allowed indexing,
   * is what an orphan looks like. A redirect does not hide a page — it
   * moves the link onto a URL that is not the one being indexed.
   *
   * `asUrl()` IS APPLIED BEFORE href(), not after: href() answers "is this
   * a sample", asUrl() answers "does the extension stay on", and a sample
   * returns './' which has no extension to strip.
   *
   * ⚠ NOT CALLED `page`. It was, and the multi-service branch below does
   * `pagesArr.map(page => ...)` — the loop variable shadowed the helper and
   * threw "page is not a function" on any site with more than one service.
   * The single-service branch above it worked fine, so a one-service build
   * would have passed and every real site would have failed. */
  const asUrl = (file) => urlFile(file, globalValues);

  const isAbout    = context === 'aboutus';
  const isContact  = context === 'contact';
  const isService  = context === 'services';
  const isLocation = context === 'locations';

  /* ---------------------------------------------------------- ABOUT US */

  let items = `
                                <li class="nav-item">
                                  <a class="nav-link ${isAbout ? 'active' : ''}" href="./">ABOUT US</a>
                                </li>`;

  /* ---------------------------------------------------------- SERVICES */

  if (pagesArr.length === 1) {
    // One service: a dropdown containing a single item reads oddly, so link
    // straight to it.
    const only = pagesArr[0];
    const slug = slugify(only.filename || '');
    const linkHref = href(`${basePath}${asUrl(`${slug}-${mainLocationSlug}.html`)}`);
    const active = isService && slug === currentSlug ? 'active' : '';

    items += `
                                <li class="nav-item">
                                  <a class="nav-link ${active}" href="${linkHref}">${escapeHtml(String(only.filename || '').toUpperCase())}</a>
                                </li>`;

  } else if (pagesArr.length > 1) {
    const links = pagesArr.map(page => {
      const slug = slugify(page.filename || '');
      const linkHref = href(`${basePath}${asUrl(`${slug}-${mainLocationSlug}.html`)}`);
      const active = isService && slug === currentSlug ? 'active' : '';

      return `
                                      <li class="nav-item">
                                        <a class="dropdown-item nav-link ${active}" href="${linkHref}">${escapeHtml(String(page.filename || '').toUpperCase())}</a>
                                      </li>`;
    }).join('');

    items += `
                                <li class="nav-item dropdown services-dropdown-option">
                                  <a class="nav-link dropdown-toggle ${isService ? 'active' : ''}" href="#" id="servicesDropdown"
                                     role="button" data-bs-toggle="dropdown" aria-expanded="false">
                                    SERVICES
                                  </a>
                                  <ul class="dropdown-menu">${links}
                                  </ul>
                                </li>`;
  }

  /* --------------------------------------------------------- LOCATIONS */

  const locationPages = Array.isArray(globalValues.locationPages) ? globalValues.locationPages : [];

  if (globalValues.wantsLocationPages && locationPages.length) {
    const links = locationPages.map(loc => {
      const locSlug = slugify(loc.slug || loc.display || '');
      const linkHref = href(`${basePath}${asUrl(`location-${locSlug}.html`)}`);
      const active = isLocation && locSlug === currentSlug ? 'active' : '';

      // Show the city only: "Round Rock", not "Round Rock, TX"
      const label = loc.cityForSchema
        || formatCityForSchema(loc.display || '')
        || String(loc.display || '').split(',')[0];

      return `
                                      <li class="nav-item">
                                        <a class="nav-link dropdown-item ${active}" href="${linkHref}">${escapeHtml(String(label).toUpperCase())}</a>
                                      </li>`;
    }).join('');

    items += `
                                <li class="nav-item dropdown locations-dropdown-option">
                                  <a class="nav-link dropdown-toggle ${isLocation ? 'active' : ''}" href="#" id="locationsDropdown"
                                     role="button" data-bs-toggle="dropdown" aria-expanded="false">
                                    LOCATIONS
                                  </a>
                                  <ul class="dropdown-menu">${links}
                                  </ul>
                                </li>`;
  }

  /* ----------------------------------------------------------- CONTACT */

  /* ⚠ `nav-contact` EXISTS BECAUSE THE href STOPPED BEING A STABLE HOOK.
   *
   * Designs 5, 7, 8 and 9 draw this link as a filled button, and all four
   * selected it with `[href$="contact.html"]` — 62 selectors between them.
   * style5.css said why, in as many words: *"SELECTED BY ITS href, NOT BY A
   * CLASS, and that is the whole reason this is possible without touching
   * anything shared ... THE MARKUP ALREADY SAYS WHICH LINK THIS IS. It says
   * it in the href."*
   *
   * That held for two years and stopped holding today. The .html fix makes
   * this href `contact` on a Cloudflare build, so `$="contact.html"` matched
   * nothing: the button lost its fill, its padding and its radius, AND the
   * `:not([href$="contact.html"])` exclusions stopped excluding it, so it
   * also picked up the underline every other nav link wears. Four designs,
   * every Cloudflare build, and nothing anywhere went red — Edwin asked me
   * to make the contact link a button and it already was one.
   *
   *     A SELECTOR THAT READS A URL IS COUPLED TO THE URL'S FORM.
   *
   * The class costs Designs 1-6 an unused class name in their markup, which
   * is what the comment above was avoiding. That is the cheaper half of this
   * trade by a wide margin.
   *
   * PurgeCSS KEEPS IT: the safelist in webpack.config.js carries /^nav/, so
   * the name has to start with `nav`. `contact-btn` would have been purged
   * out of the stylesheet and the button would have vanished again — in the
   * production build only. */
  items += `
                                <li class="nav-item">
                                  <a class="nav-link nav-contact ${isContact ? 'active' : ''}" href="${href(`${basePath}${asUrl('contact.html')}`)}">CONTACT</a>
                                </li>`;

  const containerMenu = `<div class="collapse navbar-collapse container-nav-menu" id="navbarNav">
                            <ul class="navbar-nav ms-auto">${items}
                            </ul>
                          </div>`;

  // The templates ship with a placeholder nav block rather than a
  // {{PLACEHOLDER}} token, so replace that block. Non-greedy up to the first
  // </div> is safe here because the shipped block contains no nested divs —
  // only <ul>/<li>. Keep it that way in the templates.
  return template.replace(
    /<div class="collapse navbar-collapse container-nav-menu" id="navbarNav">[\s\S]*?<\/div>\s*/i,
    containerMenu
  );
};

module.exports = { buildNavMenu };