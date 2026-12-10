// buildLocationPagesSchema.js
//
// ⚠ WRITER NUMBER NINE, FOUND 10 DECEMBER AND NOT BY THE TRIPWIRE.
//
// This file puts the page's own URL into its JSON-LD, as `url` and inside
// `@id`. It built that URL from the `pagePath` it is handed, which is
// "location-dallas-tx.html" — so on a Cloudflare build every location page
// would state, in structured data, that it lives at a URL that redirects,
// while its canonical, its nav and the sitemap all said otherwise.
//
// WHY test-page-href.js DID NOT CATCH IT. That sweep looks for the text
// ".html" in a generator file. There is none here: the extension arrives
// through a parameter. A scan for a literal cannot see a value — a real
// limit of that guard, now recorded in it.
//
// IT HAS NOT BITTEN YET, because it only affects LOCATION pages, and the
// sites that exposed the .html bug have none. The first Cloudflare build
// with location pages would have shipped it.
//
//     THE FILENAME AND THE URL ARE TWO QUESTIONS. `pagePath` stays
//     "location-dallas-tx.html" because canonicalTag() at the call site
//     needs the filename; only the URL built from it changes.
const { urlFile } = require('./pageHref');

function absUrlMaybe(s) {
    if (!s) return null;
    const t = String(s).trim();
    if (!t || t === '#' || t.toLowerCase() === 'n/a') return null;
    return /^https?:\/\//i.test(t) ? t : `https://${t}`;
  }
  
  function sameAsFromGlobals(gv = {}) {
    const arr = [
      gv.facebookUrl, gv.instagramUrl, gv.twitterUrl,
      gv.linkedinUrl, gv.youtubeUrl,   gv.pinterestUrl
    ].map(absUrlMaybe).filter(Boolean);
    return [...new Set(arr)];
  }
  
  function buildLocationPagesSchema(globalValues, locationDisplay, pagePath, uploadedImages = {}, mainLocation) {
    // build a unique list of areas: main location + every extra location + current page
    const areas = [];
    const push = (s) => { const v = (s || '').trim(); if (v && !areas.includes(v)) areas.push(v); };
    push(mainLocation); // main site location (e.g., "Austin, TX")
    if (Array.isArray(globalValues.locationPages)) {
      globalValues.locationPages.forEach(lp => push(lp?.display));
    }
    push(locationDisplay); // ensure current page city is included too
      
    
    const domain = String(globalValues.domain || '').replace(/^https?:\/\//, '').replace(/\/+$/, '');
    const baseUrl = `https://${domain}`;
    const pageUrl = `${baseUrl}/${urlFile(String(pagePath || '').replace(/^\/+/, ''), globalValues)}`;
    const localBusinessId = `${baseUrl}/#localbusiness`;
  
    const imgs = [
      uploadedImages?.heroLarge,
      uploadedImages?.heroDesktop,
      uploadedImages?.heroTablet,
      uploadedImages?.heroMobile
    ].filter(Boolean);
  
    if (!imgs.length && globalValues.logo) {
      imgs.push(`${baseUrl}/${String(globalValues.logo).replace(/^\/+/, '')}`);
    }
  
    const graph = [
      {
        "@type": "LocalBusiness",
        "@id": localBusinessId,
        name: globalValues.businessName,
        url: baseUrl,
        ...(globalValues.phone ? { telephone: globalValues.phone } : {}),
        ...(imgs.length ? { image: imgs } : {}),
        sameAs: sameAsFromGlobals(globalValues),
        ...(areas.length ? { areaServed: areas } : {}),
        ...(globalValues.googleMapCid ? { hasMap: `https://www.google.com/maps?cid=${encodeURIComponent(globalValues.googleMapCid)}` } : {})
        // no "address" on service-area pages
      },
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: `${globalValues.businessType} in ${locationDisplay}`,
        about: { "@id": localBusinessId },
        ...(locationDisplay ? { spatialCoverage: String(locationDisplay) } : {})
      }
    ];
  
    return JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
  }
  
  module.exports = { buildLocationPagesSchema };
  