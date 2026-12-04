// utils/localOptions/render/theme.js
//
// The stylesheet, and the class prefix that keeps the structures apart.
//
// ONE FILE PER STRUCTURE, AND EACH OWNS A PREFIX. Edwin, on seeing the
// second mock-up reuse the first one's class names: "use different structure
// and names for classes."
//
// That is not tidiness. Four layouts sharing a namespace is four stylesheets
// that cannot sit in one repository — Ledger's `<dl>` is Beacon's `<ul>`,
// Ledger's hours `<table>` is Beacon's `<dl>`, and a rule written for one
// silently restyles the other. It is the same collision the `cloudflare-` and
// `ie-` prefixes exist to prevent.
//
// SERVED AS A FILE, NOT INLINED. assets/site.css, exactly as
// utils/blog/render/theme.js does it: one request, cached across all eleven
// pages, and a page's HTML stays small enough to read.

'use strict';

/**
 * Ledger — structure 1.
 *
 * Serif headings, a hairline rule between everything, a two-column service
 * list numbered 01..06, and an hours TABLE. Quiet and documentary; the name
 * is the point.
 */
const LEDGER = {
  key: 'ledger',
  label: 'Ledger',
  prefix: 'ledger-',
  css: `:root{
  --lg-ink:#1b1a18; --lg-soft:#55514b; --lg-rule:#e2ddd4;
  --lg-paper:#faf8f5; --lg-card:#fff;
  --lg-accent:#0f5c5c; --lg-warm:#c2410c;
  --lg-gutter:clamp(1.25rem,4vw,3rem);
}
*{box-sizing:border-box}
body{margin:0;background:var(--lg-paper);color:var(--lg-ink);
  font:17px/1.65 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  -webkit-font-smoothing:antialiased}
h1,h2,h3{font-family:Georgia,"Iowan Old Style","Times New Roman",serif;
  font-weight:600;letter-spacing:-.01em;margin:0}
a{color:var(--lg-accent)}
img{max-width:100%;display:block}
.ledger-shell{max-width:1080px;margin:0 auto;padding:0 var(--lg-gutter)}
.ledger-skip{position:absolute;left:-9999px}
.ledger-skip:focus{left:1rem;top:1rem;background:#fff;padding:.6rem 1rem;z-index:99}

/* header */
.ledger-head{background:var(--lg-card);border-bottom:1px solid var(--lg-rule);position:sticky;top:0;z-index:9}
/* 84px, RAISED WITH THE LOGO. The row's height has to be settled before the
   image loads or the header jumps as it arrives — which is why the mark
   carries no width/height attributes. A 55px logo in a 76px row left four
   pixels of air above and below it. */
.ledger-head__row{display:flex;align-items:center;gap:1.5rem;min-height:96px}
.ledger-brand{display:flex;align-items:center;gap:.7rem;margin-right:auto;text-decoration:none;color:inherit}
.ledger-brand__glyph{width:42px;height:42px;border-radius:9px;background:var(--lg-accent);color:#fff;
  display:grid;place-items:center;font-family:Georgia,serif;font-size:19px;flex:0 0 auto}
/* THE HEIGHT IS FIXED AND THE WIDTH FOLLOWS THE LOGO. A 42px SQUARE with
   object-fit:contain letterboxes a wide lockup — a 400x90 logo drew at about
   42x9 and read as a smudge — so the dimension to pin is the height.

   53px -> 70px ON 30 OCTOBER, AND THE REASON IS THE ASPECT RATIO RATHER THAN
   THE NUMBER. Pinning height suits a WIDE lockup: at 4.4:1, 53px tall comes
   out 235px wide and fills the header. Edwin's own logo is about 1.5:1, and
   at 53px tall it came out 80px wide — the rule working exactly as written,
   and a logo a third the presence of the one it was designed around.

       PINNING ONE DIMENSION SIZES ONE SHAPE WELL
       AND EVERY OTHER SHAPE BY ACCIDENT.

   max-width is what protects the wide ones: at 70px tall a 4.4:1 lockup
   wants 308px and is capped at 320, so it is unaffected. A squarer logo
   gains the whole difference. */
.ledger-brand__mark{height:70px;width:auto;max-width:min(320px,54vw);object-fit:contain;
  object-position:left center;flex:0 0 auto}
.ledger-brand__name{font-family:Georgia,serif;font-size:17px;line-height:1.2}
.ledger-brand__name small{display:block;font-family:inherit;font-size:12px;color:var(--lg-soft);
  letter-spacing:.08em;text-transform:uppercase}
.ledger-menu{display:flex;align-items:center;gap:1.5rem;font-size:15px}
.ledger-menu a{color:var(--lg-soft);text-decoration:none}
.ledger-menu a:hover,.ledger-menu a[aria-current]{color:var(--lg-accent)}

/* the services menu — a <details>, so it works with no JavaScript at all */
.ledger-drop{position:relative}
.ledger-drop>summary{list-style:none;cursor:pointer;color:var(--lg-soft);
  display:inline-flex;align-items:center;gap:.4rem;-webkit-tap-highlight-color:transparent}
.ledger-drop>summary::-webkit-details-marker{display:none}
.ledger-drop>summary::after{content:"";width:.34em;height:.34em;margin-top:-.22em;
  border-right:1.6px solid currentColor;border-bottom:1.6px solid currentColor;transform:rotate(45deg)}
.ledger-drop>summary:hover,.ledger-drop[open]>summary{color:var(--lg-accent)}
.ledger-drop[open]>summary::after{margin-top:.1em;transform:rotate(225deg)}
.ledger-drop>summary:focus-visible{outline:2px solid var(--lg-accent);outline-offset:4px;border-radius:3px}
.ledger-drop__list{position:absolute;top:calc(100% + 1.15rem);left:-1.05rem;z-index:20;
  min-width:min(264px,calc(100vw - 2.5rem));margin:0;padding:.4rem 0;list-style:none;
  background:var(--lg-card);border:1px solid var(--lg-rule);border-radius:11px;
  box-shadow:0 14px 34px rgba(20,16,10,.14)}
.ledger-drop__list li{margin:0}
.ledger-drop__list a{display:block;padding:.55rem 1.05rem;color:var(--lg-ink);font-size:15px;line-height:1.35}
.ledger-drop__list a:hover,.ledger-drop__list a:focus{background:var(--lg-paper);color:var(--lg-accent)}
.ledger-drop__list a[aria-current]{color:var(--lg-accent);font-weight:600}
.ledger-drop__all a{color:var(--lg-soft);font-size:13px;letter-spacing:.07em;text-transform:uppercase}
.ledger-ring{background:var(--lg-accent);color:#fff;text-decoration:none;font-weight:600;
  padding:.62rem 1.1rem;border-radius:8px;font-size:15px;white-space:nowrap}

/* hero */
.ledger-hero__band{height:clamp(280px,38vw,430px);overflow:hidden;background:#d9d3c9}
.ledger-hero__band img{width:100%;height:100%;object-fit:cover;object-position:center 42%}
.ledger-hero__card{background:var(--lg-card);border:1px solid var(--lg-rule);border-radius:14px;
  padding:clamp(1.5rem,4vw,2.4rem);margin-top:-78px;position:relative;max-width:760px;
  box-shadow:0 12px 30px rgba(20,16,10,.08)}
.ledger-hero__card h1{font-size:clamp(1.7rem,4.2vw,2.5rem);line-height:1.15}
.ledger-hero__card p{color:var(--lg-soft);margin:.9rem 0 1.4rem}
.ledger-acts{display:flex;gap:.7rem;flex-wrap:wrap;margin:0}
.ledger-act{display:inline-block;text-decoration:none;font-weight:600;font-size:15px;
  padding:.72rem 1.25rem;border-radius:8px}
.ledger-act--fill{background:var(--lg-warm);color:#fff}
.ledger-act--line{border:1px solid var(--lg-rule);color:var(--lg-ink)}

/* name / address / phone */
.ledger-nap{display:grid;grid-template-columns:repeat(3,1fr);margin:3rem 0 0;
  border-top:1px solid var(--lg-rule);border-bottom:1px solid var(--lg-rule)}
.ledger-nap>div{padding:1.5rem 1.6rem;border-left:1px solid var(--lg-rule)}
.ledger-nap>div:first-child{border-left:0;padding-left:0}
.ledger-nap dt{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--lg-soft);margin-bottom:.45rem}
.ledger-nap dd{margin:0;font-size:16px}
.ledger-nap dd a{text-decoration:none}

/* generic block */
.ledger-block{padding:3.4rem 0}
.ledger-block__lede{max-width:620px;margin-bottom:2rem}
.ledger-block__lede h2{font-size:clamp(1.4rem,3vw,1.85rem)}
.ledger-block__lede p{color:var(--lg-soft);margin:.6rem 0 0}

/* who we are */
.ledger-about{display:grid;grid-template-columns:.85fr 1.15fr;gap:3rem;align-items:start}
.ledger-about h2{font-size:clamp(1.35rem,2.9vw,1.8rem);line-height:1.25}
.ledger-about__text p{margin:0 0 1.1rem;color:var(--lg-soft)}
.ledger-about__text p:first-child{font-size:19px;color:var(--lg-ink)}
.ledger-about__text p:last-child{margin-bottom:0}

/* services list */
.ledger-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:0 3rem}
.ledger-list li{border-top:1px solid var(--lg-rule)}
.ledger-list a,.ledger-list__row{display:flex;gap:1rem;align-items:baseline;
  padding:1.15rem 0;text-decoration:none;color:inherit}
.ledger-list a:hover .ledger-list__name{color:var(--lg-accent)}
.ledger-list__row{color:var(--lg-soft)}
.ledger-list__row .ledger-list__name{color:var(--lg-soft)}
.ledger-list__n{font-family:Georgia,serif;font-size:13px;color:var(--lg-accent);min-width:1.6rem}
.ledger-list__name{font-family:Georgia,serif;font-size:19px;display:block}
.ledger-list__sub{display:block;font-size:14px;color:var(--lg-soft);margin-top:.15rem}

/* prose (service + legal pages) */
.ledger-prose{max-width:720px}
.ledger-prose h2{font-size:1.3rem;margin:2.4rem 0 .8rem}
.ledger-prose h2:first-child{margin-top:0}
.ledger-prose p{margin:0 0 1.05rem;color:var(--lg-soft)}
.ledger-prose p.ledger-lead{font-size:19px;color:var(--lg-ink)}
.ledger-prose ul{color:var(--lg-soft);padding-left:1.1rem}
.ledger-prose li{margin-bottom:.5rem}

/* the ring */
.ledger-onward{border-top:1px solid var(--lg-rule);margin-top:2.8rem;padding-top:1.6rem;max-width:720px}
.ledger-onward p{margin:0;color:var(--lg-soft)}

/* map + hours */
.ledger-visit{display:grid;grid-template-columns:1.15fr .85fr;gap:2.5rem;align-items:start}
.ledger-map{border:1px solid var(--lg-rule);border-radius:12px;overflow:hidden;background:#eceae5}
.ledger-map iframe{display:block;width:100%;height:360px;border:0}
.ledger-hours{background:var(--lg-card);border:1px solid var(--lg-rule);border-radius:12px;padding:1.6rem}
.ledger-hours h2{font-size:1.15rem;margin-bottom:.9rem}
.ledger-hours table{width:100%;border-collapse:collapse;font-size:15px}
.ledger-hours td{padding:.52rem 0;border-top:1px solid var(--lg-rule)}
.ledger-hours tr:first-child td{border-top:0}
.ledger-hours td:last-child{text-align:right;color:var(--lg-soft)}
.ledger-hours .ledger-shut{color:#9b958c}

/* contact */
.ledger-contact{display:grid;grid-template-columns:1fr 1fr;gap:3rem;align-items:start}
.ledger-form label{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;
  color:var(--lg-soft);margin:0 0 .35rem}
.ledger-form input,.ledger-form textarea{width:100%;font:inherit;font-size:16px;padding:.7rem .8rem;
  border:1px solid var(--lg-rule);border-radius:8px;background:#fff;margin-bottom:1rem}
.ledger-form textarea{min-height:140px;resize:vertical}
.ledger-form button{font:inherit;font-weight:600;font-size:15px;padding:.75rem 1.4rem;border:0;
  border-radius:8px;background:var(--lg-warm);color:#fff;cursor:pointer}
.ledger-form__note{font-size:13.5px;color:var(--lg-soft);margin:.9rem 0 0}

/* footer */
.ledger-foot{background:#123f47;color:#cfe0df;margin-top:3rem;padding:3rem 0 2rem;font-size:15px}
.ledger-foot a{color:#cfe0df;text-decoration:none}
.ledger-foot a:hover{color:#fff;text-decoration:underline}
.ledger-foot__spread{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:2.5rem}
.ledger-foot h2{font-family:Georgia,serif;color:#fff;font-size:1rem;margin:0 0 .8rem;font-weight:600}
.ledger-foot ul{list-style:none;margin:0;padding:0}
.ledger-foot li{margin-bottom:.45rem}
.ledger-foot p{margin:0;color:#9fb9b8}
.ledger-badges{display:flex;gap:.6rem;margin-top:1rem}
.ledger-badges a{width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.1);
  display:grid;place-items:center}
.ledger-badges a:hover{background:rgba(255,255,255,.2)}
.ledger-badges svg{width:17px;height:17px;fill:#fff;display:block}
.ledger-foot__base{border-top:1px solid rgba(255,255,255,.14);margin-top:2.2rem;padding-top:1.3rem;
  display:flex;gap:1.4rem;flex-wrap:wrap;font-size:13.5px;color:#9fb9b8}

@media (max-width:820px){
  /* THE MENU USED TO BE display:none HERE, AND THAT IS WHY IT HAD TO GO.
   *
   * Below 820px — which is most of the traffic a local trade site gets — the
   * header had a logo and a phone button and no navigation whatsoever. The
   * footer carried everything, so nothing was unreachable, but reaching a
   * service page meant scrolling past the whole page first. There is no
   * hamburger to open because there is no JavaScript; the row wraps instead
   * and the menu sits on its own line under a hairline. */
  .ledger-head__row{flex-wrap:wrap;min-height:0;padding-top:.75rem;padding-bottom:.1rem;gap:.8rem 1.2rem}
  /* The phone button shares the top row with the logo on a narrow screen,
     so the logo gives up a little height and a lot of width. */
  .ledger-brand__mark{height:60px;max-width:min(268px,54vw)}
  .ledger-menu{order:3;flex-basis:100%;flex-wrap:wrap;gap:.4rem 1.15rem;font-size:14.5px;
    border-top:1px solid var(--lg-rule);margin-top:.15rem;padding:.65rem 0}
  .ledger-drop__list{top:calc(100% + .7rem);left:-.9rem}
  .ledger-nap{grid-template-columns:1fr}
  .ledger-nap>div{border-left:0;border-top:1px solid var(--lg-rule);padding-left:0}
  .ledger-nap>div:first-child{border-top:0}
  .ledger-list{grid-template-columns:1fr;gap:0}
  .ledger-about,.ledger-visit,.ledger-contact{grid-template-columns:1fr;gap:1.2rem}
  .ledger-foot__spread{grid-template-columns:1fr}
  .ledger-hero__card{margin-top:-50px}
}
`,
};

/**
 * Beacon — structure 2.
 *
 * BUILT 30 OCTOBER, on Edwin's "I want a different html structure, diferent
 * css and different classes and prefix and css IDs". The comment that used to
 * sit here said Beacon's markup was built and only the CSS was missing. That
 * was not true: the MOCK-UP was built. Both halves are real now.
 *
 * WHERE LEDGER IS A DOCUMENT, BEACON IS A CARD. Sans headings instead of
 * serif, a cool slate ground instead of warm paper, soft-edged panels with a
 * shadow instead of hairline rules, amber instead of teal. The services are
 * tiles rather than a numbered list, the hours a slate of rows rather than a
 * table, and the banner sets the photograph BESIDE the headline rather than
 * behind it.
 *
 * THE PREFIX IS THE WHOLE REASON THE TWO CAN COEXIST. Every selector below
 * begins `.beacon-` and every custom property `--bn-`; Ledger's `.ledger-`
 * and `--lg-` appear nowhere. Both are served as assets/site.css to
 * different sites, so a shared name is not a clash inside one file — it is a
 * rule written for one layout silently restyling the other, on a site nobody
 * happens to be looking at.
 */
const BEACON = {
  key: 'beacon',
  label: 'Beacon',
  prefix: 'beacon-',
  css: `:root{
  --bn-ink:#111822; --bn-soft:#5a6675; --bn-line:#dfe5ec;
  --bn-ground:#f3f5f8; --bn-card:#fff;
  --bn-accent:#b45309; --bn-deep:#1e3a5f;
  --bn-gutter:clamp(1.25rem,4vw,3rem);
  --bn-round:14px;
  --bn-lift:0 1px 2px rgba(17,24,34,.05),0 6px 20px rgba(17,24,34,.06);
}
*{box-sizing:border-box}
body{margin:0;background:var(--bn-ground);color:var(--bn-ink);
  font:17px/1.6 ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  -webkit-font-smoothing:antialiased}
h1,h2,h3{font-weight:700;letter-spacing:-.021em;line-height:1.2;margin:0}
h1{font-size:clamp(2rem,4.4vw,2.9rem)}
h2{font-size:clamp(1.25rem,2.2vw,1.6rem)}
a{color:var(--bn-deep)}
img{max-width:100%;display:block}
.beacon-shell{max-width:1120px;margin:0 auto;padding:0 var(--bn-gutter)}
.beacon-flag{position:absolute;left:-9999px}
.beacon-flag:focus{left:1rem;top:1rem;background:#fff;padding:.6rem 1rem;z-index:99;border-radius:8px}

/* masthead — scrolls away, unlike Ledger's sticky bar */
.beacon-masthead{background:var(--bn-card);border-bottom:1px solid var(--bn-line)}
.beacon-masthead__row{display:flex;align-items:center;gap:1.5rem;min-height:92px}
.beacon-brand{display:flex;align-items:center;gap:.7rem;margin-right:auto;text-decoration:none;color:inherit}
/* SEE LEDGER'S NOTE ABOVE: the height is pinned, max-width protects the
   wide lockups, and 53px under-served a squarer logo badly. */
.beacon-brand__mark{height:70px;width:auto;max-width:min(320px,54vw);object-fit:contain;
  object-position:left center;flex:0 0 auto}
.beacon-brand__glyph{width:40px;height:40px;border-radius:11px;background:var(--bn-deep);color:#fff;
  display:grid;place-items:center;font-size:16px;font-weight:700;flex:0 0 auto}
.beacon-brand__name{font-size:17px;font-weight:700;letter-spacing:-.01em}
.beacon-menu{display:flex;align-items:center;gap:1.4rem;font-size:15px;font-weight:500}
.beacon-menu a{color:var(--bn-soft);text-decoration:none}
.beacon-menu a:hover,.beacon-menu a[aria-current]{color:var(--bn-accent)}

/* the services disclosure — a <details>, so it works with no JavaScript */
.beacon-trades{position:relative}
.beacon-trades>summary{list-style:none;cursor:pointer;color:var(--bn-soft);font-weight:500;
  display:inline-flex;align-items:center;gap:.4rem;-webkit-tap-highlight-color:transparent}
.beacon-trades>summary::-webkit-details-marker{display:none}
.beacon-trades>summary::after{content:"";width:.34em;height:.34em;margin-top:-.22em;
  border-right:1.8px solid currentColor;border-bottom:1.8px solid currentColor;transform:rotate(45deg)}
.beacon-trades>summary:hover,.beacon-trades[open]>summary{color:var(--bn-accent)}
.beacon-trades[open]>summary::after{margin-top:.1em;transform:rotate(225deg)}
.beacon-trades>summary:focus-visible{outline:2px solid var(--bn-accent);outline-offset:4px;border-radius:4px}
.beacon-trades__list{position:absolute;top:calc(100% + 1.1rem);left:-1rem;z-index:20;
  margin:0;padding:.5rem;list-style:none;min-width:240px;
  background:var(--bn-card);border:1px solid var(--bn-line);border-radius:var(--bn-round);
  box-shadow:var(--bn-lift)}
.beacon-trades__list a{display:block;padding:.5rem .75rem;border-radius:9px;
  color:var(--bn-ink);text-decoration:none;font-size:15px}
.beacon-trades__list a:hover{background:var(--bn-ground);color:var(--bn-accent)}
.beacon-trades__all{border-bottom:1px solid var(--bn-line);margin-bottom:.35rem;padding-bottom:.35rem}
.beacon-trades__all a{font-weight:600}

/* the fact strip — Ledger has no second header row at all */
.beacon-strip{background:var(--bn-deep);color:#e8eef6}
.beacon-strip__row{display:flex;align-items:center;gap:1rem 1.75rem;flex-wrap:wrap;
  padding-top:.7rem;padding-bottom:.7rem;font-size:14.5px}
.beacon-strip__row p{margin:0}
.beacon-strip__open{color:#b9c9dd}
.beacon-ring{margin-left:auto;color:#fff;font-weight:700;text-decoration:none;
  border:1.5px solid rgba(255,255,255,.35);border-radius:999px;padding:.3rem .95rem}
.beacon-ring:hover{background:rgba(255,255,255,.12)}

/* banner — picture beside the words, never behind them */
.beacon-banner{background:var(--bn-card);border-bottom:1px solid var(--bn-line)}
.beacon-banner__row{display:grid;grid-template-columns:1fr 1fr;gap:clamp(1.5rem,4vw,3.5rem);
  align-items:center;padding-top:clamp(2.2rem,5vw,3.6rem);padding-bottom:clamp(2.2rem,5vw,3.6rem)}
.beacon-banner--bare .beacon-banner__row{grid-template-columns:1fr;max-width:46rem}
.beacon-banner__said{color:var(--bn-soft);font-size:1.07rem;margin:.9rem 0 0}
.beacon-banner__acts{display:flex;flex-wrap:wrap;gap:.7rem;margin:1.5rem 0 0}
.beacon-banner__plan img{border-radius:var(--bn-round);box-shadow:var(--bn-lift);
  aspect-ratio:3/2;object-fit:cover;width:100%;height:auto}
.beacon-act{display:inline-block;text-decoration:none;font-weight:600;font-size:15.5px;
  padding:.72rem 1.3rem;border-radius:999px;border:1.6px solid transparent}
.beacon-act--solid{background:var(--bn-accent);color:#fff}
.beacon-act--solid:hover{filter:brightness(1.08)}
.beacon-act--hollow{border-color:var(--bn-line);color:var(--bn-ink);background:var(--bn-card)}
.beacon-act--hollow:hover{border-color:var(--bn-accent);color:var(--bn-accent)}

/* preamble — three columns of facts, where Ledger has a <dl>.
   IT SITS AFTER THE ABOUT SECTION, so it has no negative margin tucking it
   under the banner any more, and it carries its own band: between two
   blocks it would otherwise inherit one's bottom padding and the other's
   top padding and float in eight rems of nothing. */
.beacon-facts{padding-bottom:clamp(2.4rem,5vw,4rem)}
.beacon-block+.beacon-facts{padding-top:0}
.beacon-facts+.beacon-block{padding-top:0}
.beacon-preamble{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;
  background:var(--bn-card);border:1px solid var(--bn-line);border-radius:var(--bn-round);
  box-shadow:var(--bn-lift);padding:1.3rem 1.5rem}
.beacon-preamble__col h2{font-size:12px;letter-spacing:.1em;text-transform:uppercase;
  color:var(--bn-soft);font-weight:700}
.beacon-preamble__col p{margin:.35rem 0 0;font-size:15.5px}

/* blocks and prose */
.beacon-block{padding:clamp(2.4rem,5vw,4rem) 0}
/* TWO BLOCKS IN A ROW PAY THE PADDING ONCE. Ledger writes style="padding-top:0"
   into the markup of every block after the first, which is a layout decision
   living in pages.js where nobody looking at the stylesheet can see it. The
   first render of Beacon's home page had an eight-rem hole between the About
   section and the services. */
.beacon-block+.beacon-block{padding-top:0}
.beacon-block__lede{max-width:46rem;margin-bottom:1.6rem}
.beacon-block__lede p{color:var(--bn-soft);margin:.7rem 0 0}
.beacon-prose{max-width:46rem}
.beacon-prose h2{margin:2rem 0 .7rem}
.beacon-prose p{margin:0 0 1rem}
.beacon-prose ul{margin:0 0 1rem;padding-left:1.15rem}
.beacon-prose li{margin:0 0 .4rem}
.beacon-lede{font-size:1.1rem;color:var(--bn-soft)}

/* service page: the prose and the hours slate side by side */
.beacon-spread{display:grid;grid-template-columns:minmax(0,1fr) 20rem;gap:clamp(1.5rem,4vw,3rem);
  align-items:start}
.beacon-spread--solo{grid-template-columns:minmax(0,1fr)}
.beacon-aside{position:sticky;top:1.5rem}

/* tiles — Ledger's numbered list, re-thought */
.beacon-tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:1rem;list-style:none;margin:0;padding:0}
.beacon-trade>a,.beacon-trade>span{display:block;height:100%;text-decoration:none;color:inherit;
  background:var(--bn-card);border:1px solid var(--bn-line);border-radius:var(--bn-round);
  padding:1.25rem 1.35rem;box-shadow:var(--bn-lift)}
.beacon-trade>a:hover{border-color:var(--bn-accent);transform:translateY(-2px);transition:.15s}
.beacon-trade__tally{display:block;font-size:12px;font-weight:700;letter-spacing:.1em;
  color:var(--bn-accent)}
.beacon-trade__name{display:block;font-weight:700;font-size:1.05rem;margin:.45rem 0 .3rem}
.beacon-trade__said{display:block;color:var(--bn-soft);font-size:14.5px;line-height:1.5}
/* A TILE THAT LOOKS CLICKABLE AND IS NOT IS WORSE THAN ONE THAT PLAINLY IS
   NOT. The last three services are shown and unlinked — the ring caps the
   body at three — so they are visibly muted rather than quietly inert. */
.beacon-trade--flat>span{opacity:.62;box-shadow:none}

/* hours and map */
.beacon-whereabouts{display:grid;grid-template-columns:minmax(0,1fr) 20rem;gap:clamp(1.5rem,4vw,3rem);
  align-items:start}
.beacon-plan iframe{width:100%;height:340px;border:0;border-radius:var(--bn-round);
  box-shadow:var(--bn-lift);display:block}
.beacon-slate{background:var(--bn-card);border:1px solid var(--bn-line);border-radius:var(--bn-round);
  box-shadow:var(--bn-lift);padding:1.2rem 1.35rem}
.beacon-slate h2{font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--bn-soft);
  margin-bottom:.7rem}
.beacon-slate__row{display:flex;justify-content:space-between;gap:1rem;
  padding:.42rem 0;font-size:15px;border-top:1px solid var(--bn-line)}
.beacon-slate__row:first-of-type{border-top:0}
.beacon-slate--shut{color:var(--bn-soft)}
.beacon-slate__note{margin:.9rem 0 0;font-size:13.5px;color:var(--bn-soft)}

/* the dividers — a breather between bands, not a section heading.
   THE DEEP GROUND IS THE POINT: every other band on the home page is white
   or near-white, so a line of the same colour would read as another
   section rather than as the gap between two. */
.beacon-divider{background:var(--bn-deep);color:#fff;
  padding:clamp(1.8rem,3.5vw,2.8rem) 0}
.beacon-divider p{margin:0;text-align:center;font-weight:600;
  font-size:clamp(1.15rem,2.4vw,1.5rem);letter-spacing:-.015em;
  max-width:34rem;margin-inline:auto;text-wrap:balance}
/* A BLOCK EITHER SIDE OF IT KEEPS ITS OWN PADDING. The +.beacon-block rule
   above strips the top padding of whatever follows a block, and a divider
   between two of them is exactly where that strip must not apply — the band
   needs air under it. */
.beacon-divider+.beacon-block{padding-top:clamp(2.4rem,5vw,4rem)}

/* the ring sentence */
.beacon-kicker{margin:2.4rem 0 0;padding-top:1.3rem;border-top:1px solid var(--bn-line);
  color:var(--bn-soft);font-size:15.5px}

/* the contact form */
.beacon-form{background:var(--bn-card);border:1px solid var(--bn-line);border-radius:var(--bn-round);
  box-shadow:var(--bn-lift);padding:1.5rem}
.beacon-form label{display:block;font-size:13px;font-weight:700;letter-spacing:.04em;
  text-transform:uppercase;color:var(--bn-soft);margin:1rem 0 .35rem}
.beacon-form label:first-child{margin-top:0}
.beacon-form input,.beacon-form textarea{width:100%;font:inherit;font-size:16px;color:inherit;
  background:var(--bn-ground);border:1px solid var(--bn-line);border-radius:10px;padding:.65rem .8rem}
.beacon-form textarea{min-height:8rem;resize:vertical}
.beacon-form input:focus,.beacon-form textarea:focus{outline:2px solid var(--bn-accent);outline-offset:1px}
.beacon-form button{margin-top:1.3rem;font:inherit;font-weight:700;font-size:15.5px;cursor:pointer;
  background:var(--bn-accent);color:#fff;border:0;border-radius:999px;padding:.75rem 1.5rem}
.beacon-form__note{margin:1rem 0 0;font-size:14px;color:var(--bn-soft)}

/* colophon */
.beacon-colophon{background:var(--bn-deep);color:#cdd9e7;padding:clamp(2.2rem,4vw,3.2rem) 0 1.4rem}
.beacon-colophon a{color:#fff;text-decoration:none}
.beacon-colophon a:hover{color:var(--bn-accent)}
.beacon-colophon__spread{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:1.8rem}
.beacon-colophon__title{font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:#8fa6c0}
.beacon-colophon p{margin:.7rem 0 0;font-size:15px;line-height:1.6}
.beacon-colophon ul{list-style:none;margin:.7rem 0 0;padding:0;font-size:15px}
.beacon-colophon li{margin:0 0 .4rem}
.beacon-badges{display:flex;gap:.65rem}
.beacon-badges svg{width:19px;height:19px;fill:#8fa6c0}
.beacon-badges a:hover svg{fill:#fff}
.beacon-colophon__foot{display:flex;flex-wrap:wrap;gap:.4rem 1.4rem;margin-top:2rem;
  padding-top:1.2rem;border-top:1px solid rgba(255,255,255,.14);font-size:13.5px;color:#8fa6c0}

@media (max-width:860px){
  .beacon-banner__row{grid-template-columns:1fr}
  /* THE WORDS FIRST ON A PHONE, so the H1 and the Call button are on screen
     without scrolling — section 1 of the ratified service-page shape. */
  .beacon-banner__plan{order:2}
  .beacon-preamble{grid-template-columns:1fr}
  .beacon-spread,.beacon-whereabouts{grid-template-columns:1fr}
  .beacon-aside{position:static}
  .beacon-tiles{grid-template-columns:1fr 1fr}
  .beacon-colophon__spread{grid-template-columns:1fr}
}

@media (max-width:620px){
  /* THE ROW WRAPS RATHER THAN COLLAPSING INTO A HAMBURGER, because these
     sites ship no JavaScript to open one with. */
  .beacon-masthead__row{flex-wrap:wrap;min-height:0;padding-top:.75rem;padding-bottom:.1rem;
    gap:.8rem 1.2rem}
  .beacon-brand__mark{height:60px;max-width:min(268px,54vw)}
  .beacon-menu{order:3;flex-basis:100%;flex-wrap:wrap;gap:.4rem 1.1rem;font-size:14.5px;
    border-top:1px solid var(--bn-line);margin-top:.15rem;padding:.65rem 0}
  .beacon-trades__list{top:calc(100% + .7rem);left:-.9rem}
  .beacon-ring{margin-left:0}
  .beacon-tiles{grid-template-columns:1fr}
}
`,
};

/**
 * Anvil — the dark one.
 *
 * ASKED FOR ON 31 OCTOBER: "a more darker version", with its own structure,
 * css, classes, prefix, ids and prompts. Dark throughout rather than a dark
 * masthead over a light body, which was the alternative and would have read
 * as a variation on Ledger rather than as a third design.
 *
 * THE PREFIX IS WHY THREE CAN COEXIST. Every selector below begins `.anvil-`
 * and every custom property `--av-`. Ledger's `--lg-` and Beacon's `--bn-`
 * appear nowhere. All three are served as assets/site.css to different sites,
 * so a shared name is not a clash inside one file — it is a rule written for
 * one layout silently restyling another, on a site nobody is looking at.
 *
 * WHAT A DARK PAGE COSTS, AND WHERE IT IS PAID
 *
 *   contrast   Body text is #e7ecf3 on #11151c, not #fff on #000. Pure white
 *              on pure black is the pairing that makes long text shimmer;
 *              both ends are pulled in.
 *   the logo   An owner's logo is dark ink on transparency as often as not,
 *              so the mark sits on a light plate. See chrome.js — the rule is
 *              unconditional because nothing here can see inside a PNG.
 *   the photo  A bright photograph on a dark page is a lightbox. The stage
 *              carries a gradient scrim, and the words sit on top of it.
 *   the rules  A hairline that reads on white disappears on near-black. Every
 *              border here is a light at low alpha rather than a dark grey,
 *              which is the only thing that separates two dark surfaces.
 *   dividers   Beacon's break is a DEEP band among light ones. Inverted here:
 *              a RAISED band among dark ones. A dark band on a dark page is
 *              not a break, it is a gap.
 */
const ANVIL = {
  key: 'anvil',
  label: 'Anvil',
  prefix: 'anvil-',
  css: `:root{
  --av-ink:#e7ecf3; --av-soft:#9aa7b8; --av-dim:#76839660;
  --av-ground:#11151c; --av-raise:#1a212b; --av-lift:#222b38;
  --av-line:rgba(255,255,255,.1); --av-edge:rgba(255,255,255,.18);
  --av-accent:#f59e0b; --av-accent-ink:#1a1206;
  --av-gutter:clamp(1.25rem,4vw,3rem);
  --av-round:6px;
}
*{box-sizing:border-box}
body{margin:0;background:var(--av-ground);color:var(--av-ink);
  font:17px/1.65 ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  -webkit-font-smoothing:antialiased}
h1,h2,h3{font-weight:700;letter-spacing:-.02em;line-height:1.18;margin:0}
h1{font-size:clamp(2.1rem,4.8vw,3.2rem)}
h2{font-size:clamp(1.3rem,2.3vw,1.7rem)}
a{color:var(--av-accent)}
img{max-width:100%;display:block}
.anvil-shell{max-width:1120px;margin:0 auto;padding:0 var(--av-gutter)}
.anvil-skip{position:absolute;left:-9999px}
.anvil-skip:focus{left:1rem;top:1rem;background:var(--av-accent);color:var(--av-accent-ink);
  padding:.6rem 1rem;z-index:99;border-radius:var(--av-round)}

/* the rail — ONE row, not sticky. Beacon has two bands before the page
   starts; Ledger's single bar is sticky. This is neither. */
.anvil-rail{background:var(--av-raise);border-bottom:1px solid var(--av-line)}
.anvil-rail__row{display:flex;align-items:center;gap:1.5rem;min-height:88px}
.anvil-brand{display:flex;align-items:center;gap:.75rem;margin-right:auto;
  text-decoration:none;color:inherit}
/* THE LIGHT PLATE IS THE DARK-PAGE TAX ON LOGOS. A wordmark drawn in dark
   ink on transparency is invisible on this rail, and no rule here can look
   inside the file to find out whether this one is. Every logo gets the
   plate: a visible logo that could have been prettier beats an invisible
   one. The height matches Ledger's and Beacon's 70px so the same upload
   looks the same size in all three. */
.anvil-brand__plate{display:inline-flex;align-items:center;background:#fff;
  border-radius:var(--av-round);padding:.45rem .6rem;flex:0 0 auto}
.anvil-brand__mark{height:70px;width:auto;max-width:min(320px,54vw);object-fit:contain;
  object-position:left center}
.anvil-brand__glyph{width:42px;height:42px;border-radius:var(--av-round);
  background:var(--av-accent);color:var(--av-accent-ink);
  display:grid;place-items:center;font-size:16px;font-weight:800;flex:0 0 auto}
.anvil-brand__name{font-size:17px;font-weight:700;letter-spacing:-.01em}
.anvil-nav{display:flex;align-items:center;gap:1.4rem;font-size:15px;font-weight:500}
.anvil-nav a{color:var(--av-soft);text-decoration:none}
.anvil-nav a:hover,.anvil-nav a[aria-current]{color:var(--av-ink)}
.anvil-dial{background:var(--av-accent);color:var(--av-accent-ink);font-weight:700;
  text-decoration:none;font-size:15px;padding:.6rem 1.1rem;border-radius:var(--av-round);
  white-space:nowrap}
.anvil-dial:hover{filter:brightness(1.08)}

/* the services disclosure — a <details>, so it works with no JavaScript */
.anvil-work{position:relative}
.anvil-work>summary{list-style:none;cursor:pointer;color:var(--av-soft);font-weight:500;
  display:inline-flex;align-items:center;gap:.4rem;-webkit-tap-highlight-color:transparent}
.anvil-work>summary::-webkit-details-marker{display:none}
.anvil-work>summary::after{content:"";width:.34em;height:.34em;margin-top:-.22em;
  border-right:1.8px solid currentColor;border-bottom:1.8px solid currentColor;transform:rotate(45deg)}
.anvil-work>summary:hover,.anvil-work[open]>summary{color:var(--av-ink)}
.anvil-work[open]>summary::after{margin-top:.1em;transform:rotate(225deg)}
.anvil-work>summary:focus-visible{outline:2px solid var(--av-accent);outline-offset:4px;border-radius:4px}
.anvil-work__list{position:absolute;top:calc(100% + 1.1rem);left:-1rem;z-index:20;
  margin:0;padding:.4rem;list-style:none;min-width:240px;
  background:var(--av-lift);border:1px solid var(--av-edge);border-radius:var(--av-round);
  box-shadow:0 18px 40px rgba(0,0,0,.5)}
.anvil-work__list a{display:block;padding:.5rem .75rem;border-radius:4px;
  color:var(--av-ink);text-decoration:none;font-size:15px}
.anvil-work__list a:hover{background:var(--av-raise);color:var(--av-accent)}
.anvil-work__all{border-bottom:1px solid var(--av-line);margin-bottom:.35rem;padding-bottom:.35rem}
.anvil-work__all a{font-weight:600}

/* the stage — words ON the photograph, which only reads well dark.
   THE SCRIM IS A PSEUDO-ELEMENT, not a change to the image: the same four
   files serve all three structures, and darkening them would mean a fourth
   variant of every photograph and a build step to make it.
   TWO STOPS, NOT ONE. A flat wash over the whole picture flattens it; a
   gradient weighted to the bottom-left keeps the image readable where there
   are no words and buries it where there are. */
.anvil-stage{position:relative;isolation:isolate;background:var(--av-raise);
  min-height:clamp(26rem,52vw,34rem);display:flex;align-items:flex-end}
.anvil-stage__shot{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-2}
.anvil-stage::after{content:"";position:absolute;inset:0;z-index:-1;
  background:linear-gradient(to top,rgba(10,13,18,.94) 0%,rgba(10,13,18,.78) 38%,rgba(10,13,18,.35) 72%,rgba(10,13,18,.2) 100%)}
.anvil-stage--bare{min-height:0}
.anvil-stage--bare::after{display:none}
.anvil-stage__words{padding-top:clamp(3rem,8vw,6rem);padding-bottom:clamp(2.2rem,5vw,3.4rem);
  max-width:min(100%,62rem);width:100%}
.anvil-stage__words h1{text-wrap:balance}
.anvil-stage__said{color:#cfd8e4;font-size:1.1rem;margin:1rem 0 0;max-width:40rem}
.anvil-stage__acts{display:flex;flex-wrap:wrap;gap:.7rem;margin:1.7rem 0 0}
.anvil-act{display:inline-block;text-decoration:none;font-weight:700;font-size:15.5px;
  padding:.78rem 1.4rem;border-radius:var(--av-round);border:1.6px solid transparent}
.anvil-act--solid{background:var(--av-accent);color:var(--av-accent-ink)}
.anvil-act--solid:hover{filter:brightness(1.08)}
/* A GHOST BUTTON ON A PHOTOGRAPH NEEDS ITS OWN GROUND. Transparent over an
   image is a rectangle of whatever happens to be behind it; the faint fill
   plus the blur keeps the label legible over a bright patch. */
.anvil-act--ghost{border-color:var(--av-edge);color:#fff;background:rgba(255,255,255,.08);
  backdrop-filter:blur(3px)}
.anvil-act--ghost:hover{border-color:#fff;background:rgba(255,255,255,.16)}

/* the plate — facts inline on one rule, where Ledger has a <dl> and Beacon
   has three columns in a card */
.anvil-facts{padding:clamp(1.6rem,3vw,2.2rem) 0 0}
.anvil-plate{display:grid;grid-template-columns:repeat(3,1fr);
  border-top:1px solid var(--av-line);border-bottom:1px solid var(--av-line)}
.anvil-plate__cell{padding:1.1rem 1.4rem}
.anvil-plate__cell+.anvil-plate__cell{border-left:1px solid var(--av-line)}
.anvil-plate__cell:first-child{padding-left:0}
.anvil-plate__cell span{display:block;font-size:11.5px;letter-spacing:.12em;
  text-transform:uppercase;color:var(--av-soft);font-weight:700}
.anvil-plate__cell p{margin:.4rem 0 0;font-size:15.5px}
.anvil-plate__cell a{color:var(--av-ink);text-decoration:none}
.anvil-plate__cell a:hover{color:var(--av-accent)}

/* bands and prose */
.anvil-band{padding:clamp(2.6rem,5vw,4.2rem) 0}
/* TWO BANDS IN A ROW PAY THE PADDING ONCE — the rule Beacon had to add after
   its home page opened an eight-rem hole between About and the services.
   Written in the stylesheet, not as inline style in pages.js, so somebody
   reading the CSS can see the layout decision. */
.anvil-band+.anvil-band{padding-top:0}
.anvil-facts+.anvil-band{padding-top:clamp(2.6rem,5vw,4.2rem)}
.anvil-band__lede{max-width:46rem;margin-bottom:1.8rem}
.anvil-band__lede p{color:var(--av-soft);margin:.7rem 0 0}
.anvil-prose{max-width:46rem}
.anvil-prose h2{margin:2.1rem 0 .7rem}
.anvil-prose p{margin:0 0 1rem}
.anvil-prose ul{margin:0 0 1rem;padding-left:1.15rem}
.anvil-prose li{margin:0 0 .45rem}
.anvil-lede{font-size:1.12rem;color:#c3cdda}

/* the ladder — full-width rungs, where Ledger numbers two columns and
   Beacon lays out three-up tiles */
.anvil-ladder{list-style:none;margin:0;padding:0;border-top:1px solid var(--av-line)}
.anvil-rung>a,.anvil-rung>span{display:grid;grid-template-columns:4rem 16rem minmax(0,1fr);
  gap:1.5rem;align-items:baseline;padding:1.35rem .25rem;
  border-bottom:1px solid var(--av-line);text-decoration:none;color:inherit}
.anvil-rung>a:hover{background:var(--av-raise)}
.anvil-rung>a:hover .anvil-rung__name{color:var(--av-accent)}
.anvil-rung__tally{font-size:13px;font-weight:800;letter-spacing:.1em;color:var(--av-accent)}
.anvil-rung__name{font-weight:700;font-size:1.1rem}
.anvil-rung__said{color:var(--av-soft);font-size:15px;line-height:1.55}
/* A ROW THAT LOOKS CLICKABLE AND IS NOT IS WORSE THAN ONE THAT PLAINLY IS
   NOT. The services past the body cap are shown and unlinked, so they are
   visibly muted rather than quietly inert. */
.anvil-rung--flat>span{opacity:.5}

/* the hours — seven days ACROSS, under the prose, full width */
.anvil-watch{margin:2.6rem 0 0;border:1px solid var(--av-line);border-radius:var(--av-round);
  background:var(--av-raise);padding:1.3rem 1.5rem}
.anvil-watch h2{font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;
  color:var(--av-soft);margin-bottom:1rem}
.anvil-watch__row{display:grid;grid-template-columns:repeat(7,1fr);gap:1px;
  background:var(--av-line);border:1px solid var(--av-line);border-radius:4px;overflow:hidden}
.anvil-watch__day{background:var(--av-lift);padding:.8rem .5rem;text-align:center}
.anvil-watch__day span{display:block;font-size:11.5px;letter-spacing:.08em;
  text-transform:uppercase;color:var(--av-soft)}
.anvil-watch__day strong{display:block;margin-top:.35rem;font-size:14px;font-weight:600}
.anvil-watch--shut strong{color:var(--av-soft);font-weight:400}
.anvil-watch__note{margin:1rem 0 0;font-size:13.5px;color:var(--av-soft)}

/* the map */
.anvil-map iframe{width:100%;height:380px;border:0;border-radius:var(--av-round);
  display:block;filter:grayscale(.3) contrast(1.05) brightness(.92)}

/* the break — RAISED, not deep. Beacon's divider is the dark band among
   light ones; on a dark page the same job needs the opposite move. */
.anvil-break{background:var(--av-raise);border-top:1px solid var(--av-line);
  border-bottom:1px solid var(--av-line);padding:clamp(2rem,3.6vw,3rem) 0}
.anvil-break p{margin:0;text-align:center;font-weight:600;color:#fff;
  font-size:clamp(1.15rem,2.4vw,1.5rem);letter-spacing:-.015em;
  max-width:34rem;margin-inline:auto;text-wrap:balance}
/* A BAND EITHER SIDE KEEPS ITS OWN PADDING. The +.anvil-band rule above
   strips the top padding of whatever follows a band, and a break between two
   of them is exactly where that strip must not apply. */
.anvil-break+.anvil-band{padding-top:clamp(2.6rem,5vw,4.2rem)}

/* the ring sentence */
.anvil-onward{margin:2.6rem 0 0;padding-top:1.4rem;border-top:1px solid var(--av-line);
  color:var(--av-soft);font-size:15.5px}

/* the contact form — full width, facts in three columns beneath */
.anvil-form{background:var(--av-raise);border:1px solid var(--av-line);
  border-radius:var(--av-round);padding:1.7rem;max-width:46rem}
.anvil-form__pair{display:grid;grid-template-columns:1fr 1fr;gap:1.2rem}
.anvil-form label{display:block;font-size:12.5px;font-weight:700;letter-spacing:.06em;
  text-transform:uppercase;color:var(--av-soft);margin:1.1rem 0 .4rem}
.anvil-form__pair label{margin-top:0}
.anvil-form input,.anvil-form textarea{width:100%;font:inherit;font-size:16px;color:var(--av-ink);
  background:var(--av-ground);border:1px solid var(--av-edge);border-radius:4px;padding:.7rem .85rem}
.anvil-form textarea{min-height:8rem;resize:vertical}
.anvil-form input:focus,.anvil-form textarea:focus{outline:2px solid var(--av-accent);outline-offset:1px}
.anvil-form button{margin-top:1.4rem;font:inherit;font-weight:700;font-size:15.5px;cursor:pointer;
  background:var(--av-accent);color:var(--av-accent-ink);border:0;
  border-radius:var(--av-round);padding:.8rem 1.6rem}
.anvil-form__note{margin:1.1rem 0 0;font-size:14px;color:var(--av-soft)}
.anvil-threes{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(1.5rem,3vw,2.5rem);
  margin-top:2.8rem}
.anvil-threes h2{font-size:1.05rem;margin:0 0 .6rem}

/* colophon */
.anvil-colophon{background:#0b0e13;border-top:1px solid var(--av-line);
  color:var(--av-soft);padding:clamp(2.4rem,4vw,3.4rem) 0 1.5rem}
.anvil-colophon a{color:var(--av-ink);text-decoration:none}
.anvil-colophon a:hover{color:var(--av-accent)}
.anvil-colophon__spread{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:1.8rem}
.anvil-colophon__title{font-size:12px;letter-spacing:.12em;text-transform:uppercase;
  color:var(--av-soft)}
.anvil-colophon p{margin:.75rem 0 0;font-size:15px;line-height:1.6}
.anvil-colophon ul{list-style:none;margin:.75rem 0 0;padding:0;font-size:15px}
.anvil-colophon li{margin:0 0 .45rem}
.anvil-marks{display:flex;gap:.7rem}
.anvil-marks svg{width:19px;height:19px;fill:var(--av-soft)}
.anvil-marks a:hover svg{fill:var(--av-accent)}
.anvil-colophon__foot{display:flex;flex-wrap:wrap;gap:.4rem 1.4rem;margin-top:2.2rem;
  padding-top:1.3rem;border-top:1px solid var(--av-line);font-size:13.5px}

@media (max-width:900px){
  .anvil-rung>a,.anvil-rung>span{grid-template-columns:3rem minmax(0,1fr);gap:.4rem 1rem}
  .anvil-rung__said{grid-column:2}
  .anvil-threes{grid-template-columns:1fr}
  .anvil-colophon__spread{grid-template-columns:1fr}
  /* SEVEN COLUMNS DO NOT FIT A TABLET. Four then three reads as a calendar
     rather than as a squeezed row of unreadable stubs. */
  .anvil-watch__row{grid-template-columns:repeat(4,1fr)}
}

@media (max-width:620px){
  /* THE ROW WRAPS RATHER THAN COLLAPSING INTO A HAMBURGER, because these
     sites ship no JavaScript to open one with. The number goes first so it
     is reachable with a thumb before anything else. */
  .anvil-rail__row{flex-wrap:wrap;min-height:0;padding-top:.8rem;padding-bottom:.2rem;
    gap:.7rem 1.1rem}
  .anvil-brand__mark{height:56px;max-width:min(240px,50vw)}
  .anvil-dial{order:2;margin-left:auto}
  .anvil-nav{order:3;flex-basis:100%;flex-wrap:wrap;gap:.4rem 1.1rem;font-size:14.5px;
    border-top:1px solid var(--av-line);margin-top:.2rem;padding:.7rem 0}
  .anvil-work__list{top:calc(100% + .7rem);left:-.9rem}
  .anvil-stage{min-height:0}
  .anvil-stage__words{padding-top:clamp(2.4rem,9vw,3.4rem)}
  .anvil-plate{grid-template-columns:1fr}
  .anvil-plate__cell{padding-left:0}
  .anvil-plate__cell+.anvil-plate__cell{border-left:0;border-top:1px solid var(--av-line)}
  .anvil-watch__row{grid-template-columns:repeat(2,1fr)}
  .anvil-form__pair{grid-template-columns:1fr}
}
`,
};

/**
 * Quarry — the stone one.
 *
 * THE FOURTH, AND THE FIRST WRITTEN MOBILE FIRST. Ledger, Beacon and Anvil
 * are all one wide layout with `max-width` queries subtracting from it. Every
 * one of them therefore DESCRIBES the phone as an exception, and the phone is
 * where these sites are read. This block states the narrow layout plainly and
 * adds columns at `min-width`, which is both Edwin's standing rule and the
 * reason the mobile rules here are shorter than the desktop ones.
 *
 * THE PREFIX IS WHY FOUR CAN COEXIST. Every selector below begins `.quarry-`
 * and every custom property `--qy-`. Ledger's `--lg-`, Beacon's `--bn-` and
 * Anvil's `--av-` appear nowhere. All four are served as assets/site.css to
 * different sites, so a shared name is not a clash inside one file — it is a
 * rule written for one layout silently restyling another, on a site nobody is
 * looking at.
 *
 * WHAT MAKES IT A FOURTH DESIGN RATHER THAN A RECOLOUR
 *
 *   corners    Nothing is rounded. Beacon is built on its radius and Anvil
 *              carries 6px everywhere; this has no --qy-round to set.
 *   rules      The band separators are 2px in ink, not hairlines. On a stone
 *              ground a hairline reads as a smudge, and the heavy rule is
 *              what makes the page look set rather than laid out.
 *   type       One grotesque at 800, tracked tight, with the LABELS in
 *              11px uppercase. Ledger's headings are Georgia and Beacon's
 *              and Anvil's are the body sans at 700 — none of the three
 *              uses weight this heavy or labels this small.
 *   colour     Moss on stone. Ledger is teal on warm paper, Beacon blue on
 *              near-white, Anvil amber on near-black.
 *   the index  A sticky column of names beside the blurbs, which is the one
 *              piece of layout here that no other structure has anything
 *              like. Everything else is a different answer to a question all
 *              four were asked; this is a different question.
 *
 * NO DARK-MODE BLOCK, like the other three. A `prefers-color-scheme` section
 * would be a fifth palette maintained by nobody, and the page already states
 * its own ground on `body` so a dark-mode browser does not invent one.
 */
const QUARRY = {
  key: 'quarry',
  label: 'Quarry',
  prefix: 'quarry-',
  css: `:root{
  --qy-ink:#1c1e1a; --qy-soft:#595f54; --qy-rule:#1c1e1a;
  --qy-hair:#d3d0c7; --qy-ground:#ecebe5; --qy-raise:#f6f5f1; --qy-card:#fff;
  --qy-accent:#3f5231; --qy-accent-ink:#fff;
  --qy-gutter:clamp(1.1rem,5vw,3rem);
  --qy-stack:clamp(2.2rem,6vw,3.6rem);
}
*{box-sizing:border-box}
body{margin:0;background:var(--qy-ground);color:var(--qy-ink);
  font:17px/1.66 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  -webkit-font-smoothing:antialiased}
h1,h2,h3{font-weight:800;letter-spacing:-.03em;line-height:1.12;margin:0}
h1{font-size:clamp(2.2rem,8vw,4rem)}
h2{font-size:clamp(1.35rem,3.4vw,1.9rem)}
h3{font-size:1.1rem}
a{color:var(--qy-accent)}
img{max-width:100%;display:block}
.quarry-shell{max-width:1140px;margin:0 auto;padding:0 var(--qy-gutter)}
.quarry-skip{position:absolute;left:-9999px}
.quarry-skip:focus{left:1rem;top:1rem;background:var(--qy-accent);color:var(--qy-accent-ink);
  padding:.6rem 1rem;z-index:99}

/* the bar — TWO ROWS, and on a phone that is the point: the name and the
   number first, the links on their own line under them, with nothing
   competing for the same 360px. Not sticky, so the H1 gets the whole screen
   on the first scroll. */
.quarry-bar{background:var(--qy-raise);border-bottom:2px solid var(--qy-rule)}
.quarry-bar__row{display:flex;align-items:center;gap:1rem;
  padding-top:.85rem;padding-bottom:.85rem}
.quarry-brand{display:flex;align-items:center;gap:.7rem;margin-right:auto;
  text-decoration:none;color:inherit;min-width:0}
/* NO PLATE BEHIND THE MARK. See chrome.js: this is a light bar, so a logo
   drawn in dark ink on transparency is the normal case rather than the
   problem Anvil has to work around. The height matches the other three so
   the same upload looks the same size whichever layout it lands in. */
.quarry-brand__mark{height:54px;width:auto;max-width:min(240px,48vw);object-fit:contain;
  object-position:left center}
.quarry-brand__glyph{width:42px;height:42px;background:var(--qy-accent);
  color:var(--qy-accent-ink);display:grid;place-items:center;
  font-size:15px;font-weight:800;letter-spacing:.02em;flex:0 0 auto}
.quarry-brand__name{font-size:16.5px;font-weight:800;letter-spacing:-.02em;
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* THE NUMBER IS A BLOCK ON A PHONE AND NEVER WRAPS. A call button that
   breaks across two lines is the one control on the page that has to be hit
   first time. */
.quarry-dial{background:var(--qy-accent);color:var(--qy-accent-ink);font-weight:800;
  text-decoration:none;font-size:15px;padding:.6rem 1rem;white-space:nowrap;flex:0 0 auto}
.quarry-dial:hover{background:#344527}
.quarry-nav{border-top:1px solid var(--qy-hair);font-size:15px;font-weight:600}
.quarry-nav__row{display:flex;align-items:center;flex-wrap:wrap;gap:.3rem 1.3rem;
  padding-top:.6rem;padding-bottom:.6rem}
.quarry-nav a{color:var(--qy-soft);text-decoration:none}
.quarry-nav a:hover,.quarry-nav a[aria-current]{color:var(--qy-ink)}

/* the services disclosure — a <details>, so it works with no JavaScript */
.quarry-menu{position:relative}
.quarry-menu>summary{list-style:none;cursor:pointer;color:var(--qy-soft);font-weight:600;
  display:inline-flex;align-items:center;gap:.4rem;-webkit-tap-highlight-color:transparent}
.quarry-menu>summary::-webkit-details-marker{display:none}
.quarry-menu>summary::after{content:"";width:.34em;height:.34em;margin-top:-.22em;
  border-right:1.8px solid currentColor;border-bottom:1.8px solid currentColor;transform:rotate(45deg)}
.quarry-menu>summary:hover,.quarry-menu[open]>summary{color:var(--qy-ink)}
.quarry-menu[open]>summary::after{margin-top:.1em;transform:rotate(225deg)}
.quarry-menu>summary:focus-visible{outline:2px solid var(--qy-accent);outline-offset:4px}
/* STATIC ON A PHONE, DROPPED ON A DESKTOP. An absolutely-positioned panel in
   a 360px column is a panel with its right half off the screen; here it
   simply pushes the row down, which is what a disclosure is for. */
.quarry-menu__list{margin:.6rem 0 .2rem;padding:0;list-style:none;
  border-top:1px solid var(--qy-hair);border-bottom:1px solid var(--qy-hair)}
.quarry-menu__list a{display:block;padding:.55rem 0;color:var(--qy-ink);
  text-decoration:none;font-size:15px;font-weight:500}
.quarry-menu__list a:hover{color:var(--qy-accent)}
.quarry-menu__all a{font-weight:800}

/* the masthead — TYPE FIRST, no picture. The inversion the whole structure
   is built on; see the note at the top of quarry/chrome.js. */
.quarry-masthead{padding:var(--qy-stack) 0 clamp(1.6rem,4vw,2.4rem)}
.quarry-masthead__line{text-wrap:balance;max-width:34ch}
.quarry-masthead__said{color:var(--qy-soft);font-size:clamp(1.05rem,2.6vw,1.2rem);
  margin:1.1rem 0 0;max-width:46ch}
.quarry-masthead__acts{display:flex;flex-wrap:wrap;gap:.6rem;margin:1.6rem 0 0}
.quarry-act{display:inline-block;text-decoration:none;font-weight:800;font-size:15.5px;
  padding:.8rem 1.3rem;border:2px solid var(--qy-rule)}
.quarry-act--solid{background:var(--qy-accent);border-color:var(--qy-accent);
  color:var(--qy-accent-ink)}
.quarry-act--solid:hover{background:#344527;border-color:#344527}
.quarry-act--plain{background:transparent;color:var(--qy-ink)}
.quarry-act--plain:hover{background:var(--qy-ink);color:var(--qy-raise)}

/* the seam — the photograph, full bleed, SHORT. A band the page passes
   through rather than a hero: the hero was the headline. */
.quarry-seam{margin:0;background:var(--qy-hair);
  border-top:2px solid var(--qy-rule);border-bottom:2px solid var(--qy-rule)}
/* THE CROP SITS ABOVE CENTRE, AND FOUR HEADLESS PLUMBERS ARE WHY.
   The band shows about half the frame. Trade photography puts the person in
   the top third and their hands in the bottom third, so a centred crop takes
   the strip between the two: every subject cut off at the jaw, on every page
   of the site. Edwin saw all four of set-4 that way on 17 November and chose
   the faces.
   IT IS A CHOICE, NOT A FIX. The subject spans the whole frame, so you keep
   the faces or you keep the wrench; a band tall enough for both is a hero,
   which is the one thing this structure is defined against. */
.quarry-seam__shot{width:100%;height:clamp(13rem,42vw,22rem);object-fit:cover;
  object-position:50% 12%}

/* the kerb — three stacked rows, label above value */
.quarry-facts{padding:clamp(1.6rem,4vw,2.4rem) 0 0}
.quarry-kerb{margin:0;display:grid;gap:1.1rem}
.quarry-kerb dt{font-size:11px;letter-spacing:.14em;text-transform:uppercase;
  font-weight:800;color:var(--qy-soft)}
.quarry-kerb dd{margin:.3rem 0 0;font-size:16px;font-weight:600}
.quarry-kerb a{color:var(--qy-ink);text-decoration:none}
.quarry-kerb a:hover{color:var(--qy-accent)}

/* bands and prose */
.quarry-band{padding:var(--qy-stack) 0}
/* TWO BANDS IN A ROW PAY THE PADDING ONCE — the rule Beacon had to add after
   its home page opened an eight-rem hole between About and the services, and
   Anvil carries it too. Written in the stylesheet rather than as inline
   style in pages.js, so somebody reading the CSS can see the decision. */
.quarry-band+.quarry-band{padding-top:0}
.quarry-facts+.quarry-band{padding-top:var(--qy-stack)}
.quarry-band__lede{max-width:48rem;margin-bottom:1.6rem}
.quarry-band__lede p{color:var(--qy-soft);margin:.7rem 0 0}
.quarry-prose{max-width:46rem}
.quarry-prose h2{margin:2rem 0 .7rem}
.quarry-prose p{margin:0 0 1rem}
.quarry-prose ul{margin:0 0 1rem;padding-left:1.1rem}
.quarry-prose li{margin:0 0 .45rem}
.quarry-lede{font-size:1.14rem;color:#36392f}

/* the index — the one piece of layout no other structure has anything like.
   ONE COLUMN ON A PHONE, where a sticky list beside a scrolling one is two
   things fighting for the same 360px: the names collapse away and the blurbs
   carry their own numbers, which is why told__tally exists. */
.quarry-index{display:grid;gap:1.4rem}
.quarry-index__col{display:none}
.quarry-index__list{margin:0;padding:0;list-style:none}
.quarry-index__row{border-top:1px solid var(--qy-hair)}
.quarry-index__row:last-child{border-bottom:1px solid var(--qy-hair)}
.quarry-index__row a,.quarry-index__row>span{display:flex;gap:.9rem;align-items:baseline;
  padding:.7rem 0;text-decoration:none;color:inherit}
.quarry-index__row a:hover .quarry-index__name{color:var(--qy-accent)}
.quarry-index__tally{font-size:11.5px;font-weight:800;letter-spacing:.1em;
  color:var(--qy-accent);flex:0 0 auto}
.quarry-index__name{font-weight:700;font-size:16px}
/* A ROW THAT LOOKS CLICKABLE AND IS NOT IS WORSE THAN ONE THAT PLAINLY IS
   NOT. The services past the body cap are shown and unlinked, so they are
   visibly muted rather than quietly inert. */
.quarry-index__row--flat>span{opacity:.5}
.quarry-index__told{display:grid;gap:1.6rem}
.quarry-told{border-top:2px solid var(--qy-rule);padding-top:.9rem;max-width:40rem}
.quarry-told__name{display:flex;gap:.8rem;align-items:baseline;margin:0}
.quarry-told__tally{font-size:11.5px;font-weight:800;letter-spacing:.1em;
  color:var(--qy-accent)}
.quarry-told p{margin:.5rem 0 0;color:var(--qy-soft);font-size:15.5px;line-height:1.6}

/* the break — A RULE AND A HANGING LINE, with no band at all. Beacon's is a
   deep band on a near-white page, Anvil's a raised band on a dark one; this
   is the page's own grid doing the work. */
.quarry-break{padding:clamp(1.8rem,4vw,2.6rem) 0 0}
.quarry-break p{margin:0;padding-top:1.1rem;border-top:2px solid var(--qy-rule);
  font-weight:800;letter-spacing:-.02em;font-size:clamp(1.15rem,3vw,1.6rem);
  max-width:28ch;text-wrap:balance}
/* A BAND EITHER SIDE KEEPS ITS OWN PADDING. The +.quarry-band rule above
   strips the top padding of whatever follows a band, and a break between two
   of them is exactly where that strip must not apply. */
.quarry-break+.quarry-band{padding-top:var(--qy-stack)}

/* the hours — weekdays in one column, the weekend in the other.
   A CONTAINER QUERY, NOT A MEDIA QUERY, AND THE SCREENSHOT IS WHY. This box
   is full-shell-wide on the home page and sits in a ~22rem aside beside the
   prose on a service page. A viewport rule cannot tell those apart, so at
   1440px the service page split a 22rem box into two columns and every row
   read

       Wednesday            7:00 AM
                             – 6:00
                                 PM

   THE BOX IS NOT THE PAGE. The question the rule has to ask is how wide
   THIS box is, which is the one thing a media query cannot answer.
   Pre-container-query browsers fall back to the single column, which is the
   phone layout and is correct, just not split. */
.quarry-hours{margin:2.2rem 0 0;background:var(--qy-raise);
  border:2px solid var(--qy-rule);padding:1.2rem 1.3rem;container-type:inline-size}
.quarry-hours h2{font-size:11px;letter-spacing:.14em;text-transform:uppercase;
  color:var(--qy-soft);margin-bottom:.9rem}
.quarry-hours__split{display:grid;gap:0}
.quarry-hours__col{margin:0}
.quarry-hours__day{display:flex;justify-content:space-between;gap:1rem;
  padding:.5rem 0;border-bottom:1px solid var(--qy-hair);font-size:15px}
.quarry-hours__day dt{font-weight:700}
.quarry-hours__day dd{margin:0;text-align:right}
.quarry-hours--shut dd{color:var(--qy-soft);font-weight:400}
.quarry-hours__note{margin:.9rem 0 0;font-size:13.5px;color:var(--qy-soft)}
/* 30rem IS MEASURED, NOT ROUND. The widest row is a long day name against a
   full range — Wednesday plus 7:00 AM – 6:00 PM — which wants about 15rem of
   column. Two of those plus the gap is 32rem of content, so the box needs
   roughly 30rem inside its padding before the split is an improvement
   rather than the wrapping above. */
@container (min-width:30rem){
  .quarry-hours__split{grid-template-columns:1fr 1fr;gap:0 2.2rem}
}

/* the map */
.quarry-map iframe{width:100%;height:clamp(16rem,50vw,24rem);border:2px solid var(--qy-rule);
  display:block;filter:grayscale(.35) contrast(1.04)}

/* the ring sentence */
.quarry-onward{margin:2.4rem 0 0;padding-top:1.2rem;border-top:2px solid var(--qy-rule);
  color:var(--qy-soft);font-size:15.5px}

/* the contact page — form first, facts after it, which on a phone is the
   only order that puts the thing they came to do above the fold */
.quarry-beside{display:grid;gap:var(--qy-stack)}
.quarry-aside{display:grid;gap:1.6rem;align-content:start}
.quarry-aside .quarry-prose h2{margin:0 0 .5rem;font-size:1.05rem}
.quarry-form{background:var(--qy-card);border:2px solid var(--qy-rule);padding:1.4rem}
.quarry-form__pair{display:grid;gap:0}
.quarry-form label{display:block;font-size:11px;font-weight:800;letter-spacing:.14em;
  text-transform:uppercase;color:var(--qy-soft);margin:1rem 0 .35rem}
.quarry-form__pair>div:first-child label{margin-top:0}
/* 16px OR THE PHONE ZOOMS. Safari on iOS scales the whole page up when a
   focused field's text is under 16px, and it does not scale back out. */
.quarry-form input,.quarry-form textarea{width:100%;font:inherit;font-size:16px;
  color:var(--qy-ink);background:var(--qy-raise);border:1px solid var(--qy-rule);
  padding:.65rem .8rem}
.quarry-form textarea{min-height:8rem;resize:vertical}
.quarry-form input:focus,.quarry-form textarea:focus{outline:2px solid var(--qy-accent);
  outline-offset:1px}
.quarry-form button{margin-top:1.3rem;font:inherit;font-weight:800;font-size:15.5px;
  cursor:pointer;background:var(--qy-accent);color:var(--qy-accent-ink);
  border:2px solid var(--qy-accent);padding:.78rem 1.5rem;width:100%}
.quarry-form button:hover{background:#344527;border-color:#344527}
.quarry-form__note{margin:1rem 0 0;font-size:14px;color:var(--qy-soft)}

/* the foot */
.quarry-foot{background:var(--qy-raise);border-top:2px solid var(--qy-rule);
  color:var(--qy-soft);padding:var(--qy-stack) 0 1.4rem;margin-top:var(--qy-stack)}
.quarry-foot a{color:var(--qy-ink);text-decoration:none}
.quarry-foot a:hover{color:var(--qy-accent)}
.quarry-foot__spread{display:grid;gap:1.8rem}
.quarry-foot__title{font-size:11px;letter-spacing:.14em;text-transform:uppercase;
  color:var(--qy-soft);font-weight:800}
.quarry-foot p{margin:.7rem 0 0;font-size:15px;line-height:1.6}
.quarry-foot ul{list-style:none;margin:.7rem 0 0;padding:0;font-size:15px}
.quarry-foot li{margin:0 0 .45rem}
.quarry-marks{display:flex;gap:.7rem}
.quarry-marks svg{width:19px;height:19px;fill:var(--qy-soft)}
.quarry-marks a:hover svg{fill:var(--qy-accent)}
.quarry-foot__base{display:flex;flex-wrap:wrap;gap:.4rem 1.3rem;margin-top:2rem;
  padding-top:1.2rem;border-top:1px solid var(--qy-hair);font-size:13.5px}

@media (min-width:640px){
  .quarry-brand__mark{height:70px;max-width:min(320px,42vw)}
  .quarry-kerb{grid-template-columns:repeat(3,1fr);gap:1.4rem}
  .quarry-form__pair{grid-template-columns:1fr 1fr;gap:1.1rem}
  .quarry-form__pair label{margin-top:0}
  .quarry-form button{width:auto}
  .quarry-foot__spread{grid-template-columns:1.4fr 1fr 1fr;gap:1.8rem}
  .quarry-index__told{gap:2rem}
}

@media (min-width:960px){
  /* THE DISCLOSURE BECOMES A DROPPED PANEL only once there is room beside
     it. Below this it stays in the flow — see the note on __list above. */
  .quarry-menu__list{position:absolute;top:calc(100% + .8rem);left:-.9rem;z-index:20;
    margin:0;padding:.4rem;min-width:250px;background:var(--qy-card);
    border:2px solid var(--qy-rule);box-shadow:8px 8px 0 rgba(28,30,26,.14)}
  .quarry-menu__list a{padding:.5rem .7rem}
  .quarry-menu__list a:hover{background:var(--qy-ground)}
  .quarry-menu__all{border-bottom:1px solid var(--qy-hair);
    margin-bottom:.3rem;padding-bottom:.3rem}
  /* THE INDEX, AT LAST IN TWO COLUMNS. The names stick while the blurbs run
     past. It needs no top offset, because the bar is not sticky. */
  .quarry-index{grid-template-columns:17rem minmax(0,1fr);gap:3rem}
  .quarry-index__col{display:block;position:sticky;top:2rem;align-self:start}
  /* AND THE BLURBS DROP THEIR OWN NUMBERS, because the column beside them is
     now carrying them. Two sets of 01..06 on one screen is a numbering the
     reader has to reconcile. */
  .quarry-told__tally{display:none}
  .quarry-beside{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);
    gap:clamp(2rem,4vw,3.4rem);align-items:start}
}
`,
};

/**
 * Harbor — the one with a rail.
 *
 * THE FIFTH, AND THE FIRST THAT IS NOT A STACK OF BANDS. Ledger, Beacon,
 * Anvil and Quarry are all one column: header, sections, footer. They differ
 * in what the sections look like. Harbor differs in where they are — a
 * narrow column down the left carrying the name, the phone, the hours, the
 * address and all six services, fixed while the content scrolls past it.
 *
 *     ON EVERY OTHER LAYOUT THE PHONE NUMBER IS AT THE TOP AND THEN GONE.
 *     A reader three screens into "what moves the price" has nothing to
 *     ring. That is the one measurable thing this layout is for.
 *
 * MOBILE FIRST, LIKE QUARRY AND UNLIKE THE FIRST THREE. The base rules are
 * the phone: the rail is an ordinary block at the top of the document, in
 * the flow, and becomes a rail at 960px. A 280px column beside a 360px
 * screen is not a column, and these sites ship no JavaScript to put it in a
 * drawer.
 *
 * THE PREFIX IS WHY FIVE CAN COEXIST. Every selector begins `.harbor-` and
 * every custom property `--hb-`. Ledger's `--lg-`, Beacon's `--bn-`,
 * Anvil's `--av-` and Quarry's `--qy-` appear nowhere.
 *
 * WHAT MAKES IT A FIFTH DESIGN RATHER THAN A RECOLOUR
 *
 *   the rail   nothing else has one, and it takes four things off the
 *              page: the facts block, the hours, the menu and most of the
 *              footer. Those absences are the design.
 *   colour     navy rail, oyster page, brass accent. Ledger is teal on
 *              warm paper, Beacon blue on near-white, Anvil amber on
 *              near-black, Quarry moss on stone.
 *   the photo  inset in the column like a figure in a book. Quarry's is
 *              full bleed, Anvil's is behind the headline, and a
 *              full-width band on a page with a rail down one side cannot
 *              be centred on anything.
 *   services   a definition list, name then line, reading down. Ledger
 *              numbers two columns, Beacon tiles three-up, Anvil stacks
 *              rungs, Quarry sticks an index beside the blurbs.
 *   the break  the sentence first and the rule under it, so it reads as
 *              the end of what came before rather than the start of what
 *              follows.
 *
 * NO DARK-MODE BLOCK, like the other four. A `prefers-color-scheme` section
 * would be a sixth palette maintained by nobody, and the page already
 * states its own ground on `body`.
 */
const HARBOR = {
  key: 'harbor',
  label: 'Harbor',
  prefix: 'harbor-',
  css: `:root{
  --hb-ink:#15202b; --hb-soft:#5a6675; --hb-line:#dcd8cf;
  --hb-page:#f4f1ea; --hb-card:#fff;
  --hb-rail:#15202b; --hb-rail-ink:#e8e4db; --hb-rail-soft:#9aa7b4;
  --hb-rail-line:rgba(255,255,255,.13);
  --hb-brass:#b07d2b; --hb-brass-ink:#fff;
  --hb-gutter:clamp(1.1rem,5vw,2.6rem);
  --hb-stack:clamp(2rem,5vw,3.2rem);
  --hb-rail-w:17rem;
  --hb-round:3px;
}
*{box-sizing:border-box}
body{margin:0;background:var(--hb-page);color:var(--hb-ink);
  font:17px/1.65 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  -webkit-font-smoothing:antialiased}
h1,h2,h3{font-weight:700;letter-spacing:-.02em;line-height:1.2;margin:0}
h1{font-size:clamp(1.9rem,5.5vw,2.9rem)}
h2{font-size:clamp(1.25rem,2.6vw,1.6rem)}
h3{font-size:1.05rem}
a{color:#8a5f18}
img{max-width:100%;display:block}
.harbor-skip{position:absolute;left:-9999px}
.harbor-skip:focus{left:1rem;top:1rem;background:var(--hb-brass);color:var(--hb-brass-ink);
  padding:.6rem 1rem;z-index:99;border-radius:var(--hb-round)}

/* THE RAIL — a block at the top on a phone, a fixed column at 960px.
   IN THE FLOW BY DEFAULT. position:fixed here would put a 17rem panel over
   a 360px screen with the page behind it, which is the failure a drawer
   exists to avoid and these sites have no JavaScript to build one. */
.harbor-rail{background:var(--hb-rail);color:var(--hb-rail-ink)}
.harbor-rail__inner{padding:1.4rem var(--hb-gutter) 1.6rem}
.harbor-rail a{color:var(--hb-rail-ink)}

.harbor-mark{display:flex;align-items:center;gap:.7rem;text-decoration:none;
  color:inherit;min-width:0}
/* NO PLATE BEHIND THE LOGO — the rail is dark, so this is Anvil's problem
   and Anvil's answer: a logo drawn in dark ink on transparency vanishes
   here. The plate is unconditional because nothing can see inside a PNG.
   The height matches the other four so one upload looks the same size
   whichever layout it lands in. */
.harbor-mark__img{background:#fff;border-radius:var(--hb-round);padding:.4rem .55rem;
  height:70px;width:auto;max-width:min(240px,60vw);object-fit:contain;object-position:left center}
.harbor-mark__glyph{width:42px;height:42px;border-radius:var(--hb-round);
  background:var(--hb-brass);color:var(--hb-brass-ink);display:grid;place-items:center;
  font-size:15px;font-weight:800;flex:0 0 auto}
.harbor-mark__name{font-size:17px;font-weight:700;letter-spacing:-.01em}

/* THE CALL BUTTON, FULL WIDTH AND NEVER OFF SCREEN. */
.harbor-call{display:flex;align-items:baseline;gap:.5rem;justify-content:center;
  margin:1.1rem 0 0;background:var(--hb-brass);color:var(--hb-brass-ink);
  font-weight:800;font-size:17px;text-decoration:none;padding:.8rem 1rem;
  border-radius:var(--hb-round)}
.harbor-call span{font-size:12px;letter-spacing:.14em;text-transform:uppercase;font-weight:700;
  opacity:.85}
.harbor-call:hover{background:#96691f}

.harbor-menu{margin:1.6rem 0 0;font-size:15.5px}
.harbor-menu__title,.harbor-open__title{font-size:11px;letter-spacing:.14em;
  text-transform:uppercase;color:var(--hb-rail-soft);font-weight:800;margin:0 0 .6rem}
.harbor-menu ul{list-style:none;margin:0;padding:0}
.harbor-menu li{border-top:1px solid var(--hb-rail-line)}
.harbor-menu li:last-child{border-bottom:1px solid var(--hb-rail-line)}
.harbor-menu a{display:block;padding:.5rem 0;text-decoration:none;color:var(--hb-rail-ink)}
.harbor-menu a:hover{color:var(--hb-brass)}
/* THE PAGE YOU ARE ON, MARKED. A rail that lists six services on all six
   service pages and never says which one you are reading is six identical
   menus. */
.harbor-menu a[aria-current]{color:var(--hb-brass);font-weight:700}
.harbor-menu__rest{margin-top:1.1rem}

.harbor-open{margin:1.6rem 0 0}
.harbor-open dl{margin:0;font-size:14px}
.harbor-open__row{display:flex;justify-content:space-between;gap:.8rem;
  padding:.32rem 0;border-bottom:1px solid var(--hb-rail-line)}
.harbor-open__row dt{color:var(--hb-rail-soft)}
/* THE TIMES DO NOT WRAP. The rail is 17rem and the row is a flex with the
   day at one end and the hours at the other; "7:00 AM - 6:00 PM" is just
   wide enough to break after the dash next to a long day name, which puts
   "PM" alone on a line against "Wednesday". The day shrinks instead. */
.harbor-open__row dd{margin:0;text-align:right;white-space:nowrap}
.harbor-open__row dt{min-width:0;overflow:hidden;text-overflow:ellipsis}
.harbor-open__row--shut dd{color:var(--hb-rail-soft)}
.harbor-rail__where{margin:1.5rem 0 0;font-size:14.5px;line-height:1.55;
  color:var(--hb-rail-soft)}

/* THE CONTENT COLUMN */
.harbor-main{padding:0 var(--hb-gutter)}
.harbor-column{max-width:46rem;margin:0 auto;padding:var(--hb-stack) 0 0}
.harbor-top h1{text-wrap:balance;max-width:20ch}
.harbor-top__said{color:var(--hb-soft);font-size:clamp(1.02rem,2.4vw,1.14rem);
  margin:.9rem 0 0;max-width:46ch}

/* THE PHOTOGRAPH, INSET. A full-bleed band on a page with a rail down one
   side starts in an odd place and is centred on nothing. */
.harbor-plate{margin:var(--hb-stack) 0 0}
.harbor-plate img{width:100%;height:clamp(11rem,38vw,17rem);object-fit:cover;
  object-position:50% 12%;border-radius:var(--hb-round)}

.harbor-block{padding:var(--hb-stack) 0 0}
.harbor-block>h2{margin:0 0 1rem}
.harbor-said{color:var(--hb-soft);margin:-.4rem 0 1.4rem;max-width:46ch}
.harbor-prose{max-width:42rem}
.harbor-prose h2{margin:2rem 0 .7rem}
.harbor-prose p{margin:0 0 1rem}
.harbor-prose ul{margin:0 0 1rem;padding-left:1.15rem}
.harbor-prose li{margin:0 0 .45rem}
.harbor-lede{font-size:1.1rem;color:#2b3845}

/* THE SERVICES — a definition list, name then line, reading down. */
.harbor-offer{margin:0}
.harbor-offer__row{padding:.95rem 0;border-top:1px solid var(--hb-line)}
.harbor-offer__row:last-child{border-bottom:1px solid var(--hb-line)}
.harbor-offer__row dt{font-weight:700;font-size:1.05rem}
.harbor-offer__row dt a{color:inherit;text-decoration:none}
.harbor-offer__row dt a:hover{color:#8a5f18}
.harbor-offer__row dd{margin:.3rem 0 0;color:var(--hb-soft);font-size:15.5px}
/* A ROW THAT LOOKS CLICKABLE AND IS NOT IS WORSE THAN ONE THAT PLAINLY IS
   NOT. The services past the body cap are shown and unlinked, so they are
   visibly muted rather than quietly inert. */
.harbor-offer__row--flat{opacity:.55}

/* THE BREAK — the sentence, then the rule under it. */
.harbor-break{margin:var(--hb-stack) 0 0}
.harbor-break p{margin:0 0 1.1rem;font-weight:700;letter-spacing:-.015em;
  font-size:clamp(1.1rem,2.6vw,1.45rem);max-width:30ch;text-wrap:balance}
.harbor-break::after{content:"";display:block;border-top:2px solid var(--hb-ink)}

.harbor-map iframe{width:100%;height:clamp(15rem,46vw,22rem);border:1px solid var(--hb-line);
  border-radius:var(--hb-round);display:block;filter:grayscale(.25)}

.harbor-onward{margin:2.2rem 0 0;padding-top:1.1rem;border-top:1px solid var(--hb-line);
  color:var(--hb-soft);font-size:15.5px}

/* THE CONTACT FORM */
.harbor-form{background:var(--hb-card);border:1px solid var(--hb-line);
  border-radius:var(--hb-round);padding:1.4rem}
.harbor-form__pair{display:grid;gap:0}
.harbor-form label{display:block;font-size:11px;font-weight:800;letter-spacing:.14em;
  text-transform:uppercase;color:var(--hb-soft);margin:1rem 0 .35rem}
.harbor-form__pair>div:first-child label{margin-top:0}
/* 16px OR THE PHONE ZOOMS. Safari on iOS scales the whole page up when a
   focused field's text is under 16px, and it does not scale back out. */
.harbor-form input,.harbor-form textarea{width:100%;font:inherit;font-size:16px;
  color:var(--hb-ink);background:var(--hb-page);border:1px solid var(--hb-line);
  border-radius:var(--hb-round);padding:.65rem .8rem}
.harbor-form textarea{min-height:8rem;resize:vertical}
.harbor-form input:focus,.harbor-form textarea:focus{outline:2px solid var(--hb-brass);
  outline-offset:1px}
.harbor-form button{margin-top:1.3rem;font:inherit;font-weight:800;font-size:15.5px;
  cursor:pointer;background:var(--hb-brass);color:var(--hb-brass-ink);border:0;
  border-radius:var(--hb-round);padding:.78rem 1.5rem;width:100%}
.harbor-form button:hover{background:#96691f}
.harbor-form__note{margin:1rem 0 0;font-size:14px;color:var(--hb-soft)}

/* THE FOOT — short, because the rail carries what a footer usually repeats. */
.harbor-foot{margin:var(--hb-stack) 0 0;padding:1.3rem 0 2.2rem;
  border-top:1px solid var(--hb-line);color:var(--hb-soft);font-size:14px}
.harbor-foot__legal{display:flex;flex-wrap:wrap;gap:.3rem 1.2rem;margin:0}
.harbor-foot a{color:var(--hb-ink);text-decoration:none}
.harbor-foot a:hover{color:#8a5f18}
.harbor-marks{display:flex;gap:.7rem;margin:1rem 0 0}
.harbor-marks svg{width:18px;height:18px;fill:var(--hb-soft)}
.harbor-marks a:hover svg{fill:#8a5f18}
.harbor-foot__base{margin:1rem 0 0}

@media (min-width:640px){
  .harbor-form__pair{grid-template-columns:1fr 1fr;gap:1.1rem}
  .harbor-form__pair label{margin-top:0}
  .harbor-form button{width:auto}
}

@media (min-width:960px){
  /* AND NOW IT IS A RAIL. Fixed rather than sticky: the whole column is
     one screen tall and scrolls inside itself if it has to, so a long list
     of services cannot push the address off the bottom of a short window. */
  .harbor-rail{position:fixed;top:0;left:0;bottom:0;width:var(--hb-rail-w);
    overflow-y:auto;border-right:1px solid var(--hb-rail-line)}
  .harbor-rail__inner{padding:1.8rem 1.5rem 2rem}
  .harbor-main{margin-left:var(--hb-rail-w);padding:0 clamp(2rem,4vw,4rem)}
  .harbor-column{padding-top:clamp(3rem,6vw,4.5rem)}
  .harbor-mark__img{max-width:100%}
}
`,
};

const ATLAS = {
  key: 'atlas',
  label: 'Atlas',
  prefix: 'atlas-',
  css: `:root{
  --at-ink:#23201c; --at-soft:#6f6859; --at-line:#ded8cb; --at-page:#faf8f3;
  --at-mark:#8a6a2f;
  --at-gutter:clamp(1.1rem,5vw,2.4rem);
  --at-stack:clamp(1.9rem,4.5vw,2.9rem);
  /* THE MARGIN. Wide enough for "What to have ready" on two lines and no
     wider: past about 13rem the text column starts drifting right of
     centre on a 1280px screen and the page reads lopsided rather than
     indexed. */
  --at-label:11.5rem;
  --at-gap:2.4rem;
  --at-wrap:64rem;
  --at-serif:Georgia,"Iowan Old Style","Palatino Linotype",Palatino,"Times New Roman",serif;
  --at-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
/* THE TYPE IS INVERTED FROM LEDGER'S — body in the serif, labels in the
   sans. Ledger sets headings in Georgia over a sans body; doing that here
   would make this a third brochure with its headings moved sideways. */
body{margin:0;background:var(--at-page);color:var(--at-ink);
  font:17.5px/1.7 var(--at-serif);
  -webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.22}
h1{font-size:clamp(1.85rem,5.2vw,2.7rem);font-weight:400;letter-spacing:-.012em}
h3{font-size:1.02rem;font-weight:700}
a{color:var(--at-mark)}
img{max-width:100%;display:block}
.atlas-skip{position:absolute;left:-9999px}
.atlas-skip:focus{left:1rem;top:1rem;background:var(--at-ink);color:var(--at-page);
  padding:.6rem 1rem;z-index:99;font-family:var(--at-sans);font-size:14px}

/* ONE CONTAINER, USED BY THE BAR AND BY THE PAGE, so the name at the top
   and the first label below it sit on the same vertical. Two containers
   with the same numbers in them is the same rule written twice and wrong
   once. */
.atlas-wrap{max-width:var(--at-wrap);margin:0 auto;padding:0 var(--at-gutter)}

/* THE BAR, AND THE DOUBLE RULE UNDER IT. A thick line with a hairline
   below is what the top of a printed reference page looks like, and it is
   the whole of this structure's furniture. */
/* padding-top AND padding-bottom, NEVER THE padding SHORTHAND. This element
   carries .atlas-wrap as well, and the wrap is what gives the page its side
   gutter. A shorthand here sets all four sides, so "padding:1.05rem 0 .9rem"
   silently set left and right to zero — and this rule comes later in the
   file, so it won. The result was a bar with no gutter on any page: the logo
   flush against the left edge of a phone and the number flush against the
   right, while the menu one line below it was correctly indented.

       A SHORTHAND DOES NOT SET THE PROPERTIES YOU WROTE.
       IT SETS ALL OF THEM, AND THE ONES LEFT OUT GO BACK TO ZERO.

   Found by measuring the rendered bar, not by reading the rule. */
.atlas-head__top{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:1.05rem;padding-bottom:.9rem}
.atlas-mark{text-decoration:none;color:inherit;min-width:0}
.atlas-mark__img{height:70px;width:auto;max-width:min(240px,55vw);
  object-fit:contain;object-position:left center}
.atlas-mark__name{font-size:1.18rem;letter-spacing:-.01em}
.atlas-dial{font-family:var(--at-sans);font-size:15px;font-weight:700;
  white-space:nowrap;text-decoration:none;color:var(--at-ink);
  border-bottom:2px solid var(--at-mark);padding-bottom:1px}
.atlas-dial:hover{color:var(--at-mark)}
.atlas-nav{border-top:1px solid var(--at-line);border-bottom:3px solid var(--at-ink)}
.atlas-nav ul{list-style:none;margin:0;padding:.55rem 0;display:flex;
  flex-wrap:wrap;gap:.35rem 1.1rem;font-family:var(--at-sans);font-size:13.5px}
.atlas-nav a{color:var(--at-soft);text-decoration:none}
.atlas-nav a:hover{color:var(--at-ink)}
/* THE PAGE YOU ARE ON, MARKED. Six services listed on all six service
   pages with nothing saying which one you are reading is six identical
   menus. */
.atlas-nav a[aria-current]{color:var(--at-ink);font-weight:700}
.atlas-head::after{content:"";display:block;height:1px;margin-top:2px;
  background:var(--at-ink)}

/* THE TITLE BLOCK — the first thing that uses the margin, so the reader
   learns the page's shape before any section needs it. */
.atlas-top{padding:var(--at-stack) 0 0}
.atlas-top__mark{font-family:var(--at-sans);font-size:12px;font-weight:700;
  letter-spacing:.2em;color:var(--at-mark);margin:0 0 .5rem}
.atlas-top h1{text-wrap:balance;max-width:22ch}
.atlas-top__said{color:var(--at-soft);font-size:1.1rem;margin:.85rem 0 0;max-width:48ch}

/* THE PHOTOGRAPH CROSSES THE MARGIN. It is the one element that does, and
   that is why it reads as the page drawing breath rather than as a block
   that forgot the grid. */
.atlas-plate{margin:var(--at-stack) 0 0}
.atlas-plate img{width:100%;height:clamp(11rem,40vw,19rem);object-fit:cover;
  object-position:50% 12%}

/* A LEAF. On a phone the label is simply above its block, like every other
   structure; the margin arrives at the width that can hold one. */
.atlas-leaf{padding:var(--at-stack) 0 0}
.atlas-leaf__label h2{font-family:var(--at-sans);font-size:11.5px;font-weight:700;
  letter-spacing:.17em;text-transform:uppercase;color:var(--at-soft);
  margin:0 0 .75rem}

/* THE BODY OF A LEAF OWNS THE PROSE SPACING, AND IT IS THE ONLY THING THAT
   DOES. The first version had a separate prose wrapper with the same four
   rules on it, which meant a paragraph's margins depended on whether
   whoever built that block had remembered the wrapper — and the service
   page, whose sections ARE leaves, wrapped the leaves in it. Every block on
   this structure is a leaf, so the leaf is where the rules belong. */
.atlas-leaf__body{max-width:41rem}
.atlas-leaf__body p{margin:0 0 1.1rem}
.atlas-leaf__body>:last-child,.atlas-leaf__body p:last-child{margin-bottom:0}
.atlas-leaf__body ul{margin:0 0 1.1rem;padding-left:1.15rem}
.atlas-leaf__body li{margin:0 0 .5rem}
.atlas-lede{font-size:1.16rem;line-height:1.6}
/* NO MEASURE OF ITS OWN. It had 48ch, which on a 41rem text column is
   about two thirds of the width — so the one paragraph introducing the
   services wrapped visibly shorter than the three above it and the table
   below it, and read as a mistake rather than as an intro. The leaf body
   already caps the measure; a second, tighter cap on one block inside it is
   a block that does not line up with its own page. */
.atlas-said{color:var(--at-soft);margin:0 0 1.3rem}

/* THE SERVICES, AS A TABLE. On a phone the three cells stack, because a
   number, a name and a sentence across a 360px screen gives the sentence
   about nine characters a line. */
.atlas-index{width:100%;border-collapse:collapse;font-size:16.5px}
.atlas-index tr{border-top:1px solid var(--at-line)}
.atlas-index tr:last-child{border-bottom:1px solid var(--at-line)}
.atlas-index td{display:block;padding:0}
.atlas-index tr td:first-child{padding-top:.85rem}
.atlas-index tr td:last-child{padding-bottom:.95rem}
.atlas-index__num{font-family:var(--at-sans);font-size:11.5px;font-weight:700;
  letter-spacing:.14em;color:var(--at-mark)}
.atlas-index__name{font-size:1.1rem;margin:.1rem 0 .15rem}
.atlas-index__name a{color:inherit;text-decoration:none;
  border-bottom:1px solid var(--at-line)}
.atlas-index__name a:hover{color:var(--at-mark);border-bottom-color:var(--at-mark)}
.atlas-index__said{color:var(--at-soft);font-size:15.5px;line-height:1.55}
/* A ROW THAT LOOKS CLICKABLE AND IS NOT IS WORSE THAN ONE THAT PLAINLY IS
   NOT. The services past the body-link cap are shown and unlinked, so they
   are visibly quieter rather than quietly inert. */
.atlas-index__row--flat .atlas-index__name{color:var(--at-soft)}

/* THE HOURS, AS A LINE OF TYPE. A run never breaks across lines: "Mon-Thu
   7:00 AM - 6:00" with "PM" alone underneath is the failure this shape
   exists to avoid. */
.atlas-hours{margin:0;font-size:16.5px}
.atlas-hours__run{white-space:nowrap}
/* THE SEPARATOR HANGS OFF THE END OF THE RUN BEFORE IT, NOT OFF THE FRONT
   OF THE RUN AFTER IT. As a ::before it is inside the following span, so
   when that span starts a new line the dot and its left margin go with it
   and the line begins indented — which stacked up into a staircase of four
   lines on a phone, each one further in than the last.

       A LEADING SEPARATOR IS PART OF WHAT FOLLOWS IT.
       IT WRAPS WITH IT.

   As an ::after on every run but the last, the dot sits inside the nowrap
   span it belongs to, the line break happens at the space after it, and a
   wrapped line starts flush. */
/* --at-soft, NOT --at-line. The hairline colour on the page colour is
   #ded8cb on #faf8f3, which is right for a rule a reader is not meant to
   look at and wrong for the only thing separating four times of day: on
   the contact page the dots simply were not there. A separator nobody can
   see is a line of hours run together. */
.atlas-hours__run:not(:last-child)::after{content:"\\00b7";color:var(--at-soft);
  margin-left:.5rem}

/* THE BREAK — the sentence sits where the labels go and the text column is
   left empty, so the break is a gap in the page's own grid. No rule at
   all, which is the one thing none of the other five does. */
.atlas-break{padding:var(--at-stack) 0 0}
.atlas-break p{margin:0;font-family:var(--at-sans);font-size:14.5px;
  font-weight:700;line-height:1.45;letter-spacing:-.005em;
  color:var(--at-ink);max-width:26ch;text-wrap:balance}

.atlas-map iframe{width:100%;height:clamp(15rem,46vw,21rem);border:1px solid var(--at-line);
  display:block;filter:grayscale(.3)}

.atlas-onward{margin:0;color:var(--at-soft);font-size:16px}

/* THE FORM, WITH NO BOX AROUND IT. Ledger and Harbor put theirs on a card;
   a card is a thing lifted off the page, and nothing on a reference page is
   lifted off the page. */
.atlas-form__pair{display:grid;gap:0}
.atlas-form label{display:block;font-family:var(--at-sans);font-size:11px;
  font-weight:700;letter-spacing:.15em;text-transform:uppercase;
  color:var(--at-soft);margin:1.1rem 0 .35rem}
.atlas-form__pair>div:first-child label{margin-top:0}
/* 16px OR THE PHONE ZOOMS. Safari on iOS scales the whole page up when a
   focused field's text is under 16px, and it does not scale back out. */
.atlas-form input,.atlas-form textarea{width:100%;font:inherit;font-size:16px;
  color:var(--at-ink);background:#fff;border:1px solid var(--at-line);
  border-radius:0;padding:.62rem .75rem}
.atlas-form textarea{min-height:8rem;resize:vertical}
.atlas-form input:focus,.atlas-form textarea:focus{outline:2px solid var(--at-mark);
  outline-offset:1px}
.atlas-form button{margin-top:1.3rem;font-family:var(--at-sans);font-size:14px;
  font-weight:700;letter-spacing:.1em;text-transform:uppercase;cursor:pointer;
  background:var(--at-ink);color:var(--at-page);border:0;padding:.85rem 1.6rem;
  width:100%}
.atlas-form button:hover{background:var(--at-mark)}
.atlas-form__note{margin:1.1rem 0 0;font-size:15px;color:var(--at-soft)}

/* THE FOOT KEEPS THE GRID. A footer breaking into three equal columns —
   which is what the other five do — would be the one block on the page
   that abandoned the margin, directly under the block that proves it. */
.atlas-foot{margin:var(--at-stack) 0 0;padding-top:.5rem;
  border-top:3px solid var(--at-ink);font-size:15.5px;color:var(--at-soft)}
.atlas-foot p{margin:0 0 .6rem}
.atlas-foot a{color:var(--at-ink);text-decoration:none}
.atlas-foot a:hover{color:var(--at-mark)}
.atlas-foot__links{display:flex;flex-wrap:wrap;gap:.3rem 1.1rem;
  font-family:var(--at-sans);font-size:13.5px}
.atlas-marks{display:flex;gap:.7rem;margin:.9rem 0 0}
.atlas-marks svg{width:18px;height:18px;fill:var(--at-soft)}
.atlas-marks a:hover svg{fill:var(--at-mark)}
.atlas-foot__base{font-family:var(--at-sans);font-size:13px;
  padding:1.4rem 0 2.2rem;margin:var(--at-stack) 0 0;
  border-top:1px solid var(--at-line)}

@media (min-width:620px){
  .atlas-form__pair{grid-template-columns:1fr 1fr;gap:1.1rem}
  .atlas-form__pair label{margin-top:0}
  .atlas-form button{width:auto}
  /* AND NOW IT IS A TABLE AGAIN. */
  /* THE CELL SELECTORS CARRY tr td SO THEY CAN WIN. The phone rules above
     reach a cell through the table class, a row and a first-child
     pseudo-class; the column name on its own is one class and loses to
     that, so the widths here would have been set and then thrown away by a
     rule written for a 360px screen.
     AND NO BACKTICKS IN HERE. One ends this template literal early, which
     is the fourth time that has cost a syntax error in this project. */
  .atlas-index td,
  .atlas-index tr td:first-child,
  .atlas-index tr td:last-child{display:table-cell;padding:.9rem 0;
    vertical-align:baseline}
  .atlas-index tr td.atlas-index__num{width:3.2rem;padding-right:.8rem}
  .atlas-index tr td.atlas-index__name{width:13rem;padding-right:1.4rem;margin:0}
}

/* THE MARGIN ARRIVES. Everything above this line is the phone, which is
   the order Quarry set and Harbor followed: the structure is built for the
   small screen and the layout that names it is the enhancement. */
@media (min-width:900px){
  /* THE FOOTER'S LEAVES ARE NOT LISTED SEPARATELY, because they are
     leaves. A child selector naming the foot and the leaf together would
     be the same rule twice and wrong once. */
  .atlas-leaf,.atlas-top,.atlas-break{
    display:grid;grid-template-columns:var(--at-label) 1fr;gap:0 var(--at-gap);
    align-items:start}
  /* FLUSH RIGHT AGAINST THE TEXT. Left-aligned labels in a wide margin
     leave a ragged channel between the two columns; ranged right, the
     labels and the prose share one hard vertical, which is the edge the
     page is meant to be skimmed down. */
  .atlas-leaf__label,.atlas-top__mark{text-align:right}
  .atlas-top__mark{margin:.55rem 0 0;grid-column:1}
  .atlas-top__words{grid-column:2}
  .atlas-leaf__label h2{margin:.42rem 0 0}
  /* THE BREAK'S SENTENCE GOES IN THE MARGIN and the text column stays
     empty. It is ranged right with the labels because it is standing in
     the labels' column, not in the prose. */
  .atlas-break p{grid-column:1;text-align:right;justify-self:end}
  .atlas-foot__base{padding-left:calc(var(--at-label) + var(--at-gap))}
}
`,
};

const ORCHARD = {
  key: 'orchard',
  label: 'Orchard',
  prefix: 'orchard-',
  css: `:root{
  --oc-ink:#20291f; --oc-soft:#5d6b58; --oc-line:#dfe4d8; --oc-page:#fbfaf6;
  --oc-card:#fff; --oc-tint:#eef3e8;
  --oc-leaf:#3d6b3a; --oc-leaf-ink:#fff; --oc-sun:#c2703a;
  --oc-gutter:clamp(1.1rem,5vw,2.4rem);
  --oc-stack:clamp(1.6rem,4vw,2.4rem);
  --oc-hold:66rem;
  /* HOW FAR A CARD LEANS. The whole structure is this number: at 0 the page
     is a stack like four of the other six, and past about 18% the narrow
     side is too narrow to read. */
  --oc-lean:14%;
  --oc-round:14px;
  --oc-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--oc-page);color:var(--oc-ink);
  font:17px/1.65 var(--oc-sans);-webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.22;letter-spacing:-.02em}
h1{font-size:clamp(1.9rem,5.4vw,2.8rem);font-weight:800}
h2{font-size:clamp(1.2rem,2.6vw,1.55rem);font-weight:800}
h3{font-size:1.08rem;font-weight:700}
a{color:#2f6b2c}
img{max-width:100%;display:block}
.orchard-skip{position:absolute;left:-9999px}
.orchard-skip:focus{left:1rem;top:1rem;background:var(--oc-leaf);color:var(--oc-leaf-ink);
  padding:.6rem 1rem;z-index:99;border-radius:var(--oc-round)}

.orchard-hold{max-width:var(--oc-hold);margin:0 auto;padding:0 var(--oc-gutter)}

/* THE BAR. Rounded everywhere it can be — Quarry is square on purpose and
   Atlas draws hard rules, so the corner radius is this structure's cheapest
   honest difference from both. */
.orchard-bar{background:var(--oc-card);border-bottom:1px solid var(--oc-line)}
/* padding-top AND padding-bottom, NEVER THE padding SHORTHAND: this element
   carries .orchard-hold as well, and a shorthand would set all four sides
   and wipe the side gutter the hold supplies. That shipped on Atlas and
   left the logo flush against the edge of a phone. */
.orchard-bar__top{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:1rem;padding-bottom:.85rem}
.orchard-mark{text-decoration:none;color:inherit;min-width:0}
.orchard-mark__img{height:70px;width:auto;max-width:min(240px,55vw);
  object-fit:contain;object-position:left center}
.orchard-mark__name{font-size:1.14rem;font-weight:800;letter-spacing:-.015em}
.orchard-dial{display:inline-flex;align-items:baseline;gap:.45rem;
  background:var(--oc-leaf);color:var(--oc-leaf-ink);text-decoration:none;
  font-weight:800;font-size:16.5px;white-space:nowrap;
  padding:.6rem 1rem;border-radius:999px}
.orchard-dial span{font-size:11.5px;letter-spacing:.12em;text-transform:uppercase;
  opacity:.85}
.orchard-dial:hover{background:#345c31}
.orchard-nav{border-top:1px solid var(--oc-line);background:var(--oc-page)}
.orchard-nav ul{list-style:none;margin:0;padding:.5rem 0;display:flex;
  flex-wrap:wrap;gap:.3rem 1rem;font-size:14px}
.orchard-nav a{color:var(--oc-soft);text-decoration:none}
.orchard-nav a:hover{color:var(--oc-ink)}
/* THE PAGE YOU ARE ON, MARKED. Six services listed on all six service pages
   with nothing saying which one you are reading is six identical menus. */
.orchard-nav a[aria-current]{color:var(--oc-leaf);font-weight:800}

/* THE TITLE, CENTRED — the only one of the seven that is. The sections lean
   left and right by turns, so there is no single edge for a title to hang
   from, and ranging it left would pick a side before the zigzag starts. */
.orchard-top{max-width:var(--oc-hold);margin:0 auto;
  padding:var(--oc-stack) var(--oc-gutter) 0;text-align:center}
.orchard-top h1{text-wrap:balance;max-width:22ch;margin:0 auto}
.orchard-top__said{color:var(--oc-soft);font-size:clamp(1.02rem,2.3vw,1.14rem);
  margin:.85rem auto 0;max-width:52ch}

/* THE PHOTOGRAPH, FULL WIDTH AND NOT LEANING. A picture that also leaned
   would make the page look like it was falling over rather than
   alternating. */
.orchard-plate{margin:var(--oc-stack) 0 0}
.orchard-plate img{width:100%;height:clamp(11rem,40vw,20rem);object-fit:cover;
  object-position:50% 12%}

.orchard-main{padding-bottom:var(--oc-stack)}

/* A ROW. On a phone it is simply a full-width card — an offset needs
   somewhere to offset INTO, and a 360px screen has none. The lean arrives
   at the width that can hold it. */
.orchard-row{max-width:var(--oc-hold);margin:0 auto;
  padding:var(--oc-stack) var(--oc-gutter) 0}
.orchard-card{background:var(--oc-card);border:1px solid var(--oc-line);
  border-radius:var(--oc-round);padding:clamp(1.1rem,3vw,1.8rem)}
.orchard-card--tint{background:var(--oc-tint);border-color:#d3dfc9}
.orchard-card>h2{margin:0 0 .9rem}
.orchard-card p{margin:0 0 1rem}
.orchard-card>:last-child,.orchard-card p:last-child{margin-bottom:0}
.orchard-card ul{margin:0 0 1rem;padding-left:1.15rem}
.orchard-card li{margin:0 0 .45rem}
.orchard-lede{font-size:1.1rem;color:#2c3a2a}
.orchard-said{color:var(--oc-soft);margin:0 0 1.2rem}

/* THE SERVICES — two up, with the number drawn large and hollow. Beacon is
   three-up tiles; the count and the numeral are what make this a different
   answer rather than Beacon with one removed. */
.orchard-grove{list-style:none;margin:0;padding:0;display:grid;gap:.9rem}
.orchard-fruit{position:relative;background:var(--oc-page);
  border:1px solid var(--oc-line);border-radius:var(--oc-round);
  padding:1rem 1.1rem;overflow:hidden}
.orchard-fruit__num{position:absolute;top:-.15rem;right:.5rem;font-size:3.2rem;
  font-weight:800;line-height:1;color:transparent;
  -webkit-text-stroke:1px var(--oc-line);pointer-events:none}
.orchard-fruit h3{margin:0 0 .3rem;position:relative}
.orchard-fruit h3 a{color:inherit;text-decoration:none}
.orchard-fruit h3 a:hover{color:var(--oc-leaf)}
.orchard-fruit p{margin:0;color:var(--oc-soft);font-size:15.5px;position:relative}
/* A ROW THAT LOOKS CLICKABLE AND IS NOT IS WORSE THAN ONE THAT PLAINLY IS
   NOT. The services past the body-link cap are shown and unlinked, so they
   are visibly quieter rather than quietly inert. */
.orchard-fruit--flat h3{color:var(--oc-soft)}

/* THE HOURS — a chip a day. The only one of the seven that reflows: seven
   chips wrap like words at any width, where a band or a table has to be
   told what to do at every breakpoint. */
.orchard-week{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:.5rem}
/* ONE A ROW ON THE PHONE, AND THE SAME ONE A ROW SEVEN TIMES OVER.
   MEASURED, NOT GUESSED: two chips holding "7:00 AM - 6:00 PM" need about
   340px of track, and a 360px phone leaves the list 287. They only pair if
   the time drops to 12px, and the time is the thing somebody opened the
   page to read. Left to wrap on its own the list came out ragged — five
   days alone, then Saturday and Sunday paired because "Closed" is short —
   which looks like an accident, because it is one. Full width below 620
   makes the column a decision. */
.orchard-chip{display:flex;flex-direction:column;gap:.1rem;flex:1 1 100%;
  background:var(--oc-page);border:1px solid var(--oc-line);
  border-radius:999px;padding:.45rem .9rem;min-width:6.4rem}
.orchard-chip__day{font-size:11.5px;letter-spacing:.1em;text-transform:uppercase;
  color:var(--oc-soft);font-weight:700}
.orchard-chip__when{font-size:14.5px;font-weight:700;white-space:nowrap}
.orchard-chip--shut{opacity:.6}
.orchard-chip--shut .orchard-chip__when{font-weight:600;color:var(--oc-soft)}

/* THE BREAK — centred between two short rules, which is the shape left and
   the only one that sits in the middle. Between two cards leaning opposite
   ways, anything ranged to a side would pick one of them. */
.orchard-break{max-width:var(--oc-hold);margin:0 auto;
  padding:var(--oc-stack) var(--oc-gutter) 0;
  display:flex;align-items:center;gap:1rem;justify-content:center}
.orchard-break p{margin:0;font-weight:800;letter-spacing:-.015em;
  font-size:clamp(1.05rem,2.5vw,1.35rem);text-align:center;max-width:32ch;
  text-wrap:balance}
.orchard-break__rule{flex:0 1 4rem;height:2px;background:var(--oc-line)}

.orchard-map iframe{width:100%;height:clamp(15rem,46vw,21rem);border:0;
  border-radius:var(--oc-round);display:block}

.orchard-onward{margin:0;color:var(--oc-soft);font-size:16px}

/* THE CONTACT FORM */
.orchard-form__pair{display:grid;gap:0}
.orchard-form label{display:block;font-size:11.5px;font-weight:800;
  letter-spacing:.1em;text-transform:uppercase;color:var(--oc-soft);
  margin:1rem 0 .35rem}
.orchard-form__pair>div:first-child label{margin-top:0}
/* 16px OR THE PHONE ZOOMS. Safari on iOS scales the whole page up when a
   focused field's text is under 16px, and it does not scale back out. */
.orchard-form input,.orchard-form textarea{width:100%;font:inherit;font-size:16px;
  color:var(--oc-ink);background:var(--oc-page);border:1px solid var(--oc-line);
  border-radius:10px;padding:.65rem .8rem}
.orchard-form textarea{min-height:8rem;resize:vertical}
.orchard-form input:focus,.orchard-form textarea:focus{outline:2px solid var(--oc-leaf);
  outline-offset:1px}
.orchard-form button{margin-top:1.3rem;font:inherit;font-weight:800;font-size:16px;
  cursor:pointer;background:var(--oc-leaf);color:var(--oc-leaf-ink);border:0;
  border-radius:999px;padding:.8rem 1.8rem;width:100%}
.orchard-form button:hover{background:#345c31}
.orchard-form__note{margin:1rem 0 0;font-size:14.5px;color:var(--oc-soft)}

/* THE FOOT — centred, like the masthead and for the same reason. */
.orchard-foot{margin:var(--oc-stack) 0 0;padding:1.8rem 0 2.4rem;
  background:var(--oc-card);border-top:1px solid var(--oc-line);
  text-align:center;color:var(--oc-soft);font-size:15px}
/* ⚠ EVERY ONE OF THESE CARRIES .orchard-foot, AND THE FIRST VERSION DID
   NOT. The rule above is a class and a type together — specificity
   (0,1,1) — and each of these alone is one class, (0,1,0). So it WON, and
   it set all four sides: the address lost its auto margins and sat left of
   centre in a centred footer, and the icons, the links and the copyright
   all lost their margin-top.

       ONE SHORTHAND ON A MORE SPECIFIC SELECTOR SILENTLY UNDID
       FOUR RULES WRITTEN UNDERNEATH IT.

   This is the same trap as the bar at the top of this block, wearing a
   different coat: there it was source order, here it is specificity, and
   both times the property nobody mentioned is the one that moved. Found by
   measuring the rendered footer, not by reading the rules. */
.orchard-foot p{margin:0 0 .5rem}
.orchard-foot .orchard-foot__name{font-weight:800;color:var(--oc-ink);font-size:17px}
.orchard-foot .orchard-foot__where{max-width:40ch;margin-left:auto;margin-right:auto}
.orchard-foot__tel{color:var(--oc-ink);font-weight:700;text-decoration:none}
.orchard-foot .orchard-foot__links{display:flex;flex-wrap:wrap;gap:.3rem 1rem;
  justify-content:center;font-size:14px;margin:1rem 0 .5rem}
.orchard-foot__links a{color:var(--oc-soft);text-decoration:none}
.orchard-foot__links a:hover{color:var(--oc-ink)}
.orchard-foot .orchard-marks{display:flex;gap:.7rem;justify-content:center;
  margin:.9rem 0 .5rem}
.orchard-marks svg{width:18px;height:18px;fill:var(--oc-soft)}
.orchard-marks a:hover svg{fill:var(--oc-leaf)}
.orchard-foot .orchard-foot__base{margin:1rem 0 0;font-size:13px}

@media (min-width:620px){
  .orchard-form__pair{grid-template-columns:1fr 1fr;gap:1.1rem}
  .orchard-form__pair label{margin-top:0}
  .orchard-form button{width:auto}
  .orchard-grove{grid-template-columns:1fr 1fr;gap:1rem}
  /* AND HERE THE CHIPS ARE LET GO. Above this width there is room for two
     without shrinking the time, so they take their own width again and
     wrap like words — which is what the shape was for. */
  .orchard-chip{flex:0 1 auto}
}

/* AND NOW THE PAGE LEANS. Everything above this line is the phone, which is
   the order Quarry set, Harbor followed and Atlas followed: the structure is
   built for the small screen and the layout that names it is the
   enhancement.
   AN OFFSET NEEDS SOMEWHERE TO OFFSET INTO. Below this width there is none,
   and a card squeezed to 86% of a 360px screen is not a design, it is a
   margin somebody forgot to remove. */
@media (min-width:900px){
  .orchard-row--left .orchard-card{margin-right:var(--oc-lean)}
  .orchard-row--right .orchard-card{margin-left:var(--oc-lean)}
}
`,
};

/* FORGE — the eighth structure, and the first whose unit is the BAND.
 *
 * Named on 3 November as "the last of the five" and left without a look for
 * seventeen days. Edwin, 20 November, asking for thirteen more: *"I want
 * these 13 to be different from the 7 we already have."* So the note below
 * is the first one Forge has ever had, and it is a shape none of the seven
 * use.
 *
 * WHAT IT IS. Every section is a strip of colour running the full width of
 * the window, edge to edge, with the text held to a readable measure inside
 * it. The page reads as a stack of solid blocks rather than as a column on
 * a background.
 *
 * WHY THAT IS NOT ANY OF THE SEVEN. Ledger, Beacon, Anvil and Quarry stack
 * bands too — but their bands share ONE page colour and are separated by
 * rules, cards or space. Here the colour IS the separation: three tints
 * cycle so that no two touching bands are the same, and there is no rule
 * between them because none is needed.
 *
 *     IF A SECTION HAS A BACKGROUND OF ITS OWN, IT DOES NOT NEED AN EDGE
 *     DRAWN ROUND IT. Orchard leans cards, Atlas rules margins, Harbor
 *     pins a rail. Forge paints.
 *
 * THE SERVICES ARE A NUMBERED STRIP, not tiles and not a grid. Six steps
 * with the figure set large beside each one, running across the band at
 * width and down it on a phone. Beacon's tiles and Orchard's numbered grid
 * are both BOXES IN A GRID; this is a run with the numerals doing the work.
 *
 * MOBILE FIRST, like the four before it. A full-bleed band is already
 * correct at 360px — it is the one structural idea here that needs no
 * minimum width to make sense — so the media query carries only the strip
 * going horizontal.
 *
 * NO BACKTICKS IN ANY COMMENT INSIDE THIS TEMPLATE LITERAL. One ends the
 * string early; six times now in this project, twice on 20 November alone.
 */
const FORGE = {
  key: 'forge',
  label: 'Forge',
  prefix: 'forge-',
  css: `:root{
  --fg-ink:#1b1b1d; --fg-soft:#55565c; --fg-line:#d6d3cd;
  /* THE THREE BAND COLOURS, AND THE WHOLE STRUCTURE IS THESE. They cycle
     a, b, c, a, b, c down the page so no two touching bands match. Three
     rather than two because a two-colour alternation reads as stripes. */
  --fg-band-a:#f7f5f1; --fg-band-b:#ffffff; --fg-band-c:#ecE7df;
  --fg-iron:#24262b; --fg-iron-ink:#f6f5f2;
  --fg-ember:#b4471f; --fg-ember-ink:#fff;
  --fg-gutter:clamp(1.1rem,5vw,2.6rem);
  --fg-tall:clamp(2.2rem,6vw,4rem);
  --fg-hold:62rem;
  --fg-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--fg-band-a);color:var(--fg-ink);
  font:17px/1.66 var(--fg-sans);-webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.18;letter-spacing:-.015em}
h1{font-size:clamp(2rem,6vw,3rem);font-weight:800}
h2{font-size:clamp(1.25rem,3vw,1.7rem);font-weight:800}
h3{font-size:1.05rem;font-weight:700}
p{margin:0 0 1rem}
a{color:var(--fg-ember)}
img{max-width:100%;display:block}
.forge-skip{position:absolute;left:-9999px}
.forge-skip:focus{left:1rem;top:1rem;background:var(--fg-ember);color:var(--fg-ember-ink);
  padding:.6rem 1rem;z-index:99}

/* THE MEASURE, INSIDE THE COLOUR. The band is the full window; this is the
   only thing that stops the text being the full window with it. */
.forge-hold{max-width:var(--fg-hold);margin:0 auto;padding:0 var(--fg-gutter)}

/* --- the bar ---------------------------------------------------------- */
.forge-bar{background:var(--fg-iron);color:var(--fg-iron-ink)}
.forge-bar a{color:inherit;text-decoration:none}
.forge-bar__top{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:.8rem;padding-bottom:.8rem}
.forge-mark{display:inline-flex;align-items:center;min-width:0}
.forge-mark__img{max-height:40px;width:auto}
.forge-mark__name{font-weight:800;letter-spacing:-.02em}
.forge-dial{display:inline-flex;flex-direction:column;line-height:1.15;
  font-weight:700;text-align:right;white-space:nowrap}
.forge-dial span{font-size:.72rem;font-weight:600;opacity:.72;
  text-transform:uppercase;letter-spacing:.09em}
.forge-nav{background:#1a1c20}
.forge-nav ul{display:flex;flex-wrap:wrap;gap:.1rem 1.1rem;margin:0;padding:.55rem 0;
  list-style:none;font-size:.92rem}
.forge-nav a{display:inline-block;padding:.2rem 0;opacity:.85}
.forge-nav a[aria-current=page]{opacity:1;box-shadow:inset 0 -2px 0 var(--fg-ember)}

/* --- the masthead, which is a band of its own ------------------------- */
.forge-top{background:var(--fg-iron);color:var(--fg-iron-ink);
  padding:var(--fg-tall) 0}
.forge-top p{margin:.85rem 0 0;max-width:46rem;opacity:.86;font-size:1.06rem}

/* --- the photograph, edge to edge ------------------------------------- */
/* margin:0 IS THE WHOLE POINT OF THIS RULE, NOT TIDINESS.
   A figure carries a default margin of about 1em 40px in every browser, so
   the one element Forge promises runs to the edge of the window shipped
   with a white gutter down both sides of it — visible in the first preview
   and in nothing else on the page, because everything else is a band that
   paints its own background.

   A STRUCTURE WHOSE IDEA IS FULL BLEED CANNOT HAVE A DEFAULT MARGIN
   ANYWHERE NEAR ITS PICTURE. */
.forge-plate{display:block;margin:0}
.forge-plate img{width:100%;height:clamp(190px,38vw,380px);object-fit:cover}

/* --- the band, which is the structure --------------------------------- */
.forge-band{padding:var(--fg-tall) 0}
.forge-band--a{background:var(--fg-band-a)}
.forge-band--b{background:var(--fg-band-b)}
.forge-band--c{background:var(--fg-band-c)}
/* THE DARK ONE IS NOT IN THE CYCLE. It is asked for by name, for the one
   block a page wants to shout with, and a fourth tint in the rotation
   would make the page a flag. */
.forge-band--iron{background:var(--fg-iron);color:var(--fg-iron-ink)}
.forge-band--iron a{color:#f0a184}
.forge-band__label{display:block;font-size:.74rem;font-weight:700;
  text-transform:uppercase;letter-spacing:.14em;color:var(--fg-soft);
  margin:0 0 .5rem}
.forge-band--iron .forge-band__label{color:#b9bcc4}
.forge-band h2{margin:0 0 1rem}
.forge-lede{font-size:1.14rem;line-height:1.55}
.forge-said{color:var(--fg-soft);margin:0 0 1.4rem}
.forge-band--iron .forge-said{color:#c6c8cf}

/* --- the services, as a numbered run ---------------------------------- */
.forge-steps{counter-reset:fg;list-style:none;margin:0;padding:0;
  display:grid;gap:1.4rem}
.forge-steps li{counter-increment:fg;display:grid;
  grid-template-columns:auto 1fr;gap:0 .95rem;align-items:start}
.forge-steps li::before{content:counter(fg,decimal-leading-zero);
  grid-row:1 / span 2;font-size:1.7rem;font-weight:800;line-height:1;
  color:var(--fg-ember);font-variant-numeric:tabular-nums}
.forge-steps h3{margin:0}
.forge-steps p{margin:.3rem 0 0;color:var(--fg-soft);font-size:.96rem}
.forge-band--iron .forge-steps p{color:#c6c8cf}
.forge-steps a{text-decoration:none}
.forge-steps a:hover{text-decoration:underline}

/* --- hours ------------------------------------------------------------ */
.forge-hours{width:100%;border-collapse:collapse;font-size:.97rem}
.forge-hours th,.forge-hours td{text-align:left;padding:.42rem 0;
  border-bottom:1px solid var(--fg-line)}
.forge-hours th{font-weight:700;width:11rem}
.forge-band--iron .forge-hours th,.forge-band--iron .forge-hours td{border-color:#3a3d44}
.forge-note{color:var(--fg-soft);font-size:.92rem}

/* --- onward, the ring ------------------------------------------------- */
.forge-onward{display:grid;gap:.6rem;margin:0;padding:0;list-style:none}
.forge-onward a{font-weight:700;text-decoration:none}
.forge-onward a:hover{text-decoration:underline}

/* --- the divider sentence --------------------------------------------- */
.forge-break{background:var(--fg-ember);color:var(--fg-ember-ink);
  padding:1.3rem 0;font-weight:700;font-size:1.05rem}
.forge-break p{margin:0}

/* --- the map ---------------------------------------------------------- */
.forge-map{border:0;width:100%;height:clamp(220px,40vw,360px);display:block}

/* --- the form --------------------------------------------------------- */
.forge-form label{display:block;font-weight:700;font-size:.9rem;margin:.9rem 0 .3rem}
.forge-form input,.forge-form textarea{width:100%;padding:.62rem .7rem;
  border:1px solid var(--fg-line);background:#fff;color:var(--fg-ink);
  font:inherit}
.forge-form textarea{min-height:8.5rem;resize:vertical}
.forge-form button{margin-top:1.1rem;padding:.72rem 1.5rem;border:0;
  background:var(--fg-ember);color:var(--fg-ember-ink);font:inherit;
  font-weight:800;cursor:pointer}
.forge-form__note{margin-top:1rem;color:var(--fg-soft);font-size:.93rem}

/* --- the foot --------------------------------------------------------- */
.forge-foot{background:var(--fg-iron);color:var(--fg-iron-ink);
  padding:var(--fg-tall) 0 1.6rem}
.forge-foot a{color:#f0a184}
.forge-foot__cols{display:grid;gap:1.6rem}
.forge-foot h3{font-size:.76rem;text-transform:uppercase;letter-spacing:.14em;
  color:#b9bcc4;margin:0 0 .5rem}
.forge-foot ul{list-style:none;margin:0;padding:0;display:grid;gap:.32rem;
  font-size:.95rem}
/* AN UNSIZED SVG IS AS WIDE AS ITS CONTAINER.
   Forge's first preview had two social icons the width of the footer column
   and about eight hundred pixels tall, because foot() emits bare svg
   elements with a viewBox and nothing here had given them a size. Anvil,
   Quarry, Harbor and Atlas all carry this rule; the first draft of this
   file carried the CLASS and not the rule, which renders as a page that
   looks broken in exactly one place and nowhere else. */
.forge-marks{display:flex;gap:.7rem;margin:.9rem 0 0}
.forge-marks svg{width:19px;height:19px;fill:#9fa3ac}
.forge-marks a:hover svg{fill:var(--fg-ember)}
.forge-foot__fine{margin-top:1.6rem;padding-top:1rem;border-top:1px solid #3a3d44;
  color:#9fa3ac;font-size:.86rem}

/* THE ONE THING THAT NEEDS WIDTH.
   A full-bleed band is already right on a 360px screen, which is why this
   file has one media query and the four before it have several. The run of
   services goes horizontal here and nothing else changes. */
@media (min-width:760px){
  .forge-steps{grid-template-columns:repeat(3,1fr);gap:2rem 1.8rem}
  .forge-foot__cols{grid-template-columns:2fr 1fr 1fr}
  .forge-onward{grid-auto-flow:column;justify-content:start;gap:2rem}
}
`,
};

/* LANTERN — the ninth structure, and the first where the photograph is the
 * page rather than a band on it.
 *
 * WHAT IT IS. The picture runs full-bleed at the top and the text arrives in
 * panels that OVERLAP it, stepping down over its lower edge. The first panel
 * sits on the photograph; the ones after it carry on down the page in the
 * same stepped rhythm.
 *
 * WHY THAT IS NOT ANY OF THE EIGHT. Anvil puts a headline OVER a photograph
 * and stops there; everything below it is an ordinary stack. Quarry and
 * Forge both put the picture in a full-width row of its own with nothing on
 * top of it. Here the overlap is the structure: the panels are offset
 * upwards into what is above them, all the way down.
 *
 *     A PAGE WHERE EVERY BLOCK SITS SLIGHTLY OVER THE ONE BEFORE IT.
 *     Nothing else in the set overlaps anything.
 *
 * THE SERVICES ARE THIN BARS, not tiles, not a grid, not a numbered run.
 * Six full-width rows, each one line high, with a rule between them and the
 * name and the blurb on the same line at width. Closer to a timetable than
 * to a set of cards.
 *
 * DIFFERENT TAGS, NOT JUST DIFFERENT CLASSES — Edwin, 20 November: *"use
 * different css classes and vary the tags so when google sees the html it
 * wont look like they all are a copy of each other."*
 *
 * So Lantern uses four elements no other structure uses, and each one is
 * used because it is RIGHT here rather than for the sake of being different:
 *
 *   picture   the photograph is the structure, so it gets the element
 *             built for art direction rather than a bare img
 *   article   each panel is a self-contained section of prose
 *   address   the contact block is a postal address, which is what the
 *             element is for and what eight structures have spelt as a p
 *   time      opening hours are times
 *
 *     A TAG CHOSEN ONLY TO BE DIFFERENT IS WORSE MARKUP WEARING A
 *     DISGUISE. These four are the ones this page should have used
 *     anyway.
 *
 * AND THE CLASS VOCABULARY IS ITS OWN, not the same nouns behind a new
 * prefix. The eight before it all say bar, mark, nav, plate, row, grid,
 * hours, break, map, form, foot. This one says crown, sign, paths, glass,
 * pane, bars, watch, flare, plot, ask, base — so two stylesheets side by
 * side do not read as one file with find-and-replace run over it.
 *
 * MOBILE FIRST. On a phone the overlap is small — a panel climbing 40px
 * into the picture — because a 360px screen has no room to lose. The deeper
 * step arrives at the width that can hold it.
 *
 * NO BACKTICKS IN ANY COMMENT INSIDE THIS TEMPLATE LITERAL. One ends the
 * string early; seven times in this project now.
 */
const LANTERN = {
  key: 'lantern',
  label: 'Lantern',
  prefix: 'lantern-',
  css: `:root{
  --ln-ink:#14181d; --ln-dim:#5a6470; --ln-rule:#dde3ea; --ln-page:#eef2f6;
  --ln-pane:#ffffff;
  --ln-deep:#10243a; --ln-deep-ink:#eef4fb;
  --ln-glow:#c98a1e; --ln-glow-ink:#1a1206;
  --ln-side:clamp(1.1rem,5vw,2.6rem);
  --ln-air:clamp(1.8rem,5vw,3.2rem);
  --ln-measure:60rem;
  /* HOW FAR A PANEL CLIMBS INTO WHAT IS ABOVE IT. The whole structure is
     this number: at 0 the page is a stack like five of the others, and
     past about 90px the panel above loses its own bottom edge. */
  --ln-climb:40px;
  --ln-type:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--ln-page);color:var(--ln-ink);
  font:17px/1.68 var(--ln-type);-webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.2;letter-spacing:-.018em}
h1{font-size:clamp(1.9rem,5.6vw,2.9rem);font-weight:750}
h2{font-size:clamp(1.2rem,2.8vw,1.6rem);font-weight:750}
h3{font-size:1rem;font-weight:700}
p{margin:0 0 1rem}
a{color:#8a5d10}
img{max-width:100%;display:block}
.lantern-jump{position:absolute;left:-9999px}
.lantern-jump:focus{left:1rem;top:1rem;background:var(--ln-glow);
  color:var(--ln-glow-ink);padding:.6rem 1rem;z-index:99}

.lantern-span{max-width:var(--ln-measure);margin:0 auto;padding:0 var(--ln-side)}

/* --- the crown -------------------------------------------------------- */
.lantern-crown{background:var(--ln-deep);color:var(--ln-deep-ink)}
.lantern-crown a{color:inherit;text-decoration:none}
.lantern-crown__line{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:.75rem;padding-bottom:.75rem}
.lantern-sign{display:inline-flex;align-items:center;min-width:0;font-weight:750}
.lantern-sign img{max-height:38px;width:auto}
.lantern-ring{font-weight:700;white-space:nowrap}
.lantern-ring small{display:block;font-size:.68rem;font-weight:600;opacity:.7;
  text-transform:uppercase;letter-spacing:.1em}
.lantern-paths{border-top:1px solid rgba(255,255,255,.14)}
.lantern-paths ul{display:flex;flex-wrap:wrap;gap:0 1.15rem;margin:0;
  padding:.5rem 0;list-style:none;font-size:.92rem}
.lantern-paths a{opacity:.82;padding:.18rem 0;display:inline-block}
.lantern-paths a[aria-current=page]{opacity:1;box-shadow:inset 0 -2px 0 var(--ln-glow)}

/* --- the glass, which is the photograph and the page ------------------ */
.lantern-glass{margin:0;position:relative;background:var(--ln-deep)}
.lantern-glass img{width:100%;height:clamp(240px,52vw,520px);object-fit:cover}
/* --- the panes, which climb --------------------------------------------
   EVERY PANE CLIMBS, AND THE FIRST ONE IN <main> DOES NOT.
   The first draft gave the climb to a .lantern-first class and then wrote
   .lantern-pane:first-of-type{margin-top:0} for the no-photograph case.
   :first-of-type is 0,1,1 and .lantern-first is 0,1,0, so the reset won
   every time and NOTHING ON THE PAGE OVERLAPPED ANYTHING — the whole
   structure, silently absent, rendering as an ordinary stack.

       A RULE WRITTEN TO HANDLE AN EDGE CASE OUTRANKED THE RULE THAT
       WAS THE FEATURE.

   Driving it from position instead: a pane climbs unless it is the first
   thing in main, which is exactly the no-photograph case and needs no
   class at all.

   NOT ABSOLUTELY POSITIONED: a panel taken out of flow cannot push the
   page down when its text is long, and the length of the text is the
   thing that varies most between these sites. */
.lantern-pane{background:var(--ln-pane);padding:var(--ln-air) var(--ln-side);
  margin:calc(var(--ln-climb) * -1) 0 0;position:relative;z-index:2;
  border-top:3px solid var(--ln-glow)}
main > .lantern-pane:first-child{margin-top:0}

/* THE MEASURE IS AN ELEMENT, NOT A RULE ON THE CHILDREN.
   The first draft centred the pane's contents with
   .lantern-pane > *{max-width;margin-left:auto;margin-right:auto} — and
   .lantern-pane h2{margin:0 0 .9rem} is 0,1,1 against that 0,1,0, so every
   heading in the structure lost its auto margins and sat hard against the
   padding while the paragraphs beside it were centred.

       A SHORTHAND margin IS FOUR PROPERTIES, AND ONE OF THEM WAS
       CARRYING THE LAYOUT.

   An inner element cannot be out-specified by a rule about headings. */
.lantern-well{max-width:var(--ln-measure);margin:0 auto}
.lantern-pane--deep{background:var(--ln-deep);color:var(--ln-deep-ink);
  border-top-color:var(--ln-deep)}
.lantern-pane--deep a{color:#e8b765}
.lantern-kicker{display:block;font-size:.72rem;font-weight:700;
  text-transform:uppercase;letter-spacing:.15em;color:var(--ln-dim);margin:0 0 .45rem}
.lantern-pane--deep .lantern-kicker{color:#9fb3c8}
.lantern-pane h2{margin:0 0 .9rem}
.lantern-open{font-size:1.12rem;line-height:1.58}
.lantern-aside{color:var(--ln-dim);margin:0 0 1.2rem}
.lantern-pane--deep .lantern-aside{color:#b5c5d6}

/* --- the services, as thin bars --------------------------------------- */
.lantern-bars{margin:0;padding:0;list-style:none;border-top:1px solid var(--ln-rule)}
.lantern-bars li{border-bottom:1px solid var(--ln-rule);padding:.85rem 0}
.lantern-pane--deep .lantern-bars{border-color:rgba(255,255,255,.18)}
.lantern-pane--deep .lantern-bars li{border-color:rgba(255,255,255,.18)}
.lantern-bar__name{font-weight:700}
.lantern-bar__said{color:var(--ln-dim);font-size:.95rem;margin:.15rem 0 0}
.lantern-pane--deep .lantern-bar__said{color:#b5c5d6}
.lantern-bars a{text-decoration:none}
.lantern-bars a:hover{text-decoration:underline}

/* --- the watch, which is the hours ------------------------------------ */
.lantern-watch{margin:0;display:grid;gap:.35rem}
.lantern-watch div{display:flex;justify-content:space-between;gap:1rem;
  padding:.3rem 0;border-bottom:1px dotted var(--ln-rule)}
.lantern-watch dt{font-weight:700;margin:0}
.lantern-watch dd{margin:0;font-variant-numeric:tabular-nums}
.lantern-aside--note{font-size:.9rem;margin-top:.9rem}

/* --- the flare, which is the divider ---------------------------------- */
/* THE FLARE CLIMBS TOO, AND THE PANE AFTER IT DOES NOT.
   With only the panes climbing, the pane following a divider rose 90px
   UNDER it — and since the divider is about 60px tall, the pane's top
   edge stuck out above it as a stray strip of colour nobody put there.

       IN A STRUCTURE WHERE EVERYTHING OVERLAPS, THE ONE ELEMENT THAT
       DOES NOT IS THE ONE THAT LOOKS BROKEN.

   So the divider overlaps the panel above it, like everything else, and
   the panel below sits flush against it. z-index keeps it on top. */
.lantern-flare{background:var(--ln-glow);color:var(--ln-glow-ink);
  padding:1.15rem var(--ln-side);font-weight:700;position:relative;z-index:3;
  margin:calc(var(--ln-climb) * -1) 0 0}
.lantern-flare + .lantern-pane{margin-top:0}
.lantern-flare p{margin:0;max-width:var(--ln-measure);
  margin-left:auto;margin-right:auto}

/* --- the plot, the ask, the base -------------------------------------- */
.lantern-plot{border:0;width:100%;height:clamp(220px,42vw,380px);display:block}
.lantern-post{font-style:normal;line-height:1.6;margin:0 0 1rem}
.lantern-ask label{display:block;font-weight:700;font-size:.88rem;margin:.9rem 0 .3rem}
.lantern-ask input,.lantern-ask textarea{width:100%;padding:.6rem .7rem;
  border:1px solid var(--ln-rule);background:#fff;color:var(--ln-ink);font:inherit}
.lantern-ask textarea{min-height:8rem;resize:vertical}
.lantern-ask button{margin-top:1rem;padding:.7rem 1.5rem;border:0;
  background:var(--ln-deep);color:var(--ln-deep-ink);font:inherit;font-weight:750;
  cursor:pointer}
.lantern-base{background:var(--ln-deep);color:var(--ln-deep-ink);
  padding:var(--ln-air) 0 1.5rem}
.lantern-base a{color:#e8b765}
.lantern-base__grid{display:grid;gap:1.5rem}
.lantern-base h3{font-size:.74rem;text-transform:uppercase;letter-spacing:.14em;
  color:#9fb3c8;margin:0 0 .5rem}
.lantern-base ul{list-style:none;margin:0;padding:0;display:grid;gap:.3rem;
  font-size:.94rem}
.lantern-marks{display:flex;gap:.7rem;margin:.9rem 0 0}
.lantern-marks svg{width:19px;height:19px;fill:#9fb3c8}
.lantern-marks a:hover svg{fill:var(--ln-glow)}
.lantern-base__foot{margin-top:1.5rem;padding-top:1rem;
  border-top:1px solid rgba(255,255,255,.16);color:#8da0b4;font-size:.85rem}
.lantern-onward{display:grid;gap:.5rem;margin:0;padding:0;list-style:none}
.lantern-onward a{font-weight:700;text-decoration:none}
.lantern-onward a:hover{text-decoration:underline}

/* THE DEEPER STEP, AND THE BARS GOING TWO-COLUMN.
   The overlap is the structure, but it needs somewhere to overlap INTO —
   below this width a panel climbing 90px eats the picture. */
@media (min-width:820px){
  :root{--ln-climb:90px}
  .lantern-bars li{display:grid;grid-template-columns:16rem 1fr;
    gap:0 1.5rem;align-items:baseline}
  .lantern-bar__said{margin:0}
  .lantern-base__grid{grid-template-columns:2fr 1fr 1fr}
  .lantern-onward{grid-auto-flow:column;justify-content:start;gap:2rem}
}
`,
};

/* MERIDIAN — the tenth structure, and the first that is a column rather
 * than a page.
 *
 * WHAT IT IS. One narrow measure, centred, with wide empty margins either
 * side of it at any width that can spare them. Headings are centred, the
 * photograph is INSET INSIDE the column rather than run to any edge, and
 * the services are an index with dot leaders — a contents page, not a grid.
 *
 * WHY THAT IS NOT ANY OF THE NINE. Every one of them fills the window:
 * Ledger, Beacon, Anvil, Quarry and Forge with full-width bands, Harbor
 * and Atlas with a column pinned to one side, Orchard with cards that lean
 * to the edges, Lantern with a photograph that runs to both. This one
 * deliberately leaves the sides empty and puts everything in the middle.
 *
 *     THE EMPTY MARGIN IS THE DESIGN. Nothing else here is willing to
 *     waste half the screen, and that is exactly why it reads as a
 *     different kind of site.
 *
 * CENTRED, WHICH NONE OF THE NINE ARE. Harbor and Atlas centre nothing;
 * the rest centre a masthead at most. Here the headings, the dividers and
 * the index all sit on the centre line, and the body text is the only
 * thing ranged left — because centred body copy is unreadable past two
 * lines and this is a layout, not a poster.
 *
 * DIFFERENT TAGS, AND EACH FOR A REASON — Edwin, 20 November. Meridian
 * uses three elements no other structure uses:
 *
 *   hgroup   a heading and its subtitle are one unit, which is the whole
 *            of what the element is for
 *   hr       the divider is a thematic break, which is what an hr IS;
 *            nine structures draw one with a div and a background
 *   small    the colophon's fine print
 *
 * AND THE CLASS VOCABULARY IS A PRINTER'S, not the shared one. The nine
 * before it say bar, mark, nav, plate, row, grid, hours, break, map, form,
 * foot; Lantern says crown, glass, pane, bars, base. This one says brow,
 * stamp, ways, leaf, cut, block, index, almanac, chart, note, colophon.
 *
 * MOBILE FIRST, AND ON A PHONE IT IS SIMPLY A PAGE. The narrow measure is
 * already the whole screen at 360px, so nothing has to collapse — the
 * margins arrive at the width that has width to spare. It is the only
 * structure here whose media query ADDS emptiness.
 *
 * NO BACKTICKS IN ANY COMMENT INSIDE THIS TEMPLATE LITERAL. One ends the
 * string early; seven times in this project now.
 */
const MERIDIAN = {
  key: 'meridian',
  label: 'Meridian',
  prefix: 'meridian-',
  css: `:root{
  --md-ink:#1c1b19; --md-faint:#6b6760; --md-hair:#d9d4cb; --md-leaf:#faf8f4;
  --md-deep:#2b2a27; --md-deep-ink:#f7f5f0;
  --md-seal:#7b3f2e; --md-seal-ink:#fff;
  --md-side:clamp(1.15rem,5vw,2rem);
  --md-drop:clamp(2rem,5vw,3.4rem);
  /* THE MEASURE, AND THE WHOLE STRUCTURE IS THIS NUMBER. At 70rem this is
     an ordinary page; at 34rem it is a column with the screen left empty
     around it, which is the thing a reader notices first. */
  --md-measure:34rem;
  --md-serif:ui-serif,Georgia,"Iowan Old Style","Times New Roman",serif;
  --md-sans:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--md-leaf);color:var(--md-ink);
  font:17px/1.7 var(--md-serif);-webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.25;font-weight:600;letter-spacing:.002em}
h1{font-size:clamp(1.7rem,4.6vw,2.3rem)}
h2{font-size:clamp(1.15rem,2.4vw,1.4rem)}
h3{font-size:1rem}
p{margin:0 0 1.05rem}
a{color:var(--md-seal)}
img{max-width:100%;display:block}
.meridian-skip{position:absolute;left:-9999px}
.meridian-skip:focus{left:1rem;top:1rem;background:var(--md-seal);
  color:var(--md-seal-ink);padding:.6rem 1rem;z-index:99}

/* THE COLUMN. Everything on the page is inside one of these. */
.meridian-leaf{max-width:var(--md-measure);margin:0 auto;padding:0 var(--md-side)}

/* --- the brow --------------------------------------------------------- */
.meridian-brow{background:var(--md-deep);color:var(--md-deep-ink);
  text-align:center;padding:.9rem 0 .2rem}
.meridian-brow a{color:inherit;text-decoration:none}
.meridian-stamp{display:inline-block;font-family:var(--md-sans);font-weight:700;
  letter-spacing:.02em}
.meridian-stamp img{max-height:38px;width:auto;margin:0 auto}
.meridian-line{display:block;font-family:var(--md-sans);font-weight:700;
  margin-top:.25rem}
.meridian-line small{display:block;font-size:.66rem;font-weight:600;opacity:.66;
  text-transform:uppercase;letter-spacing:.12em}
.meridian-ways ul{display:flex;flex-wrap:wrap;justify-content:center;
  gap:.1rem .95rem;margin:.65rem 0 0;padding:.55rem 0 0;list-style:none;
  font-family:var(--md-sans);font-size:.86rem;
  border-top:1px solid rgba(255,255,255,.16)}
.meridian-ways a{opacity:.8;display:inline-block;padding:.15rem 0}
.meridian-ways a[aria-current=page]{opacity:1;text-decoration:underline}

/* --- the masthead ----------------------------------------------------- */
.meridian-title{text-align:center;padding:var(--md-drop) 0 0}
.meridian-title hgroup p{font-family:var(--md-sans);color:var(--md-faint);
  margin:.6rem 0 0;font-size:1rem}

/* --- the cut: the photograph, INSIDE the column ----------------------- */
.meridian-cut{margin:var(--md-drop) 0 0}
.meridian-cut img{width:100%;height:auto;aspect-ratio:16/10;object-fit:cover}
.meridian-cut figcaption{font-family:var(--md-sans);font-size:.78rem;
  color:var(--md-faint);text-align:center;margin-top:.45rem}

/* --- a block ---------------------------------------------------------- */
.meridian-block{padding:var(--md-drop) 0 0}
/* THE HEADING IS A GRANDCHILD, NOT A CHILD.
   This was a direct-child selector, .meridian-block then a greater-than
   sign then h2, written before the block grew its
   .meridian-leaf wrapper — so every section heading on every page silently
   stopped being centred while the lede under it still was. Nothing threw;
   the page simply looked half-finished in one direction. */
.meridian-block .meridian-leaf > h2{text-align:center;margin:0 0 1.1rem}
.meridian-block--deep{background:var(--md-deep);color:var(--md-deep-ink);
  margin-top:var(--md-drop);padding-bottom:var(--md-drop)}
.meridian-block--deep a{color:#d8a08c}
.meridian-open{font-size:1.08rem}
.meridian-aside{font-family:var(--md-sans);font-size:.92rem;color:var(--md-faint);
  text-align:center;margin:0 0 1.3rem}
.meridian-block--deep .meridian-aside{color:#bdb7ad}

/* --- the index, with dot leaders --------------------------------------
   THE LEADER IS A BORDER ON A FLEX SPACER, which is the one technique
   that survives any font and any zoom. A row of typed full stops breaks
   the moment the name wraps. */
.meridian-index{list-style:none;margin:0;padding:0;font-family:var(--md-sans)}
.meridian-index li{margin:0 0 .85rem}
.meridian-entry{display:flex;align-items:baseline;gap:.45rem}
.meridian-entry__name{font-weight:650}
.meridian-entry__lead{flex:1 1 auto;border-bottom:1px dotted var(--md-hair);
  transform:translateY(-.22em);min-width:1.5rem}
.meridian-block--deep .meridian-entry__lead{border-color:rgba(255,255,255,.3)}
/* THE NOTE IS ON ITS OWN LINE, NOT AT THE END OF THE LEADER.
   The first draft put it to the right of the dots with nowrap and an
   ellipsis, which is how a contents page sets a page NUMBER — three
   characters. A service blurb is eight words, so in a 34rem column every
   one of the six came out cut off mid-sentence with a "...".

       A LEADER POINTS AT SOMETHING SHORT. IF THE THING ON THE RIGHT
       IS A SENTENCE, THE LEADER IS THE WRONG SHAPE.

   The dots now run to the edge and the note sits under them, which keeps
   the contents-page look and shows the whole line. */
.meridian-entry__said{display:block;font-size:.88rem;color:var(--md-faint);
  margin:.15rem 0 0}
.meridian-block--deep .meridian-entry__said{color:#bdb7ad}
.meridian-index a{text-decoration:none}
.meridian-index a:hover{text-decoration:underline}

/* --- the almanac: the hours ------------------------------------------- */
.meridian-almanac{width:100%;border-collapse:collapse;font-family:var(--md-sans);
  font-size:.93rem}
.meridian-almanac th,.meridian-almanac td{padding:.38rem 0;text-align:left;
  border-bottom:1px dotted var(--md-hair)}
.meridian-almanac td{text-align:right;font-variant-numeric:tabular-nums}
.meridian-almanac th{font-weight:650}
.meridian-block--deep .meridian-almanac th,
.meridian-block--deep .meridian-almanac td{border-color:rgba(255,255,255,.3)}

/* --- the rule: an <hr>, which is what a thematic break is -------------- */
.meridian-rule{border:0;text-align:center;margin:var(--md-drop) 0 0;
  font-family:var(--md-sans);font-size:.95rem;font-weight:600;
  color:var(--md-seal);overflow:visible}
.meridian-rule::before{content:attr(data-line);display:block;
  max-width:var(--md-measure);margin:0 auto;padding:0 var(--md-side)}
.meridian-rule::after{content:"";display:block;width:3.5rem;height:1px;
  background:var(--md-hair);margin:.9rem auto 0}

/* --- the chart, the note, the colophon -------------------------------- */
.meridian-chart{border:0;width:100%;height:clamp(200px,38vw,300px);display:block;
  margin-top:1rem}
.meridian-post{font-style:normal;text-align:center;font-family:var(--md-sans);
  font-size:.95rem;margin:0}
.meridian-note label{display:block;font-family:var(--md-sans);font-weight:650;
  font-size:.86rem;margin:.85rem 0 .3rem}
.meridian-note input,.meridian-note textarea{width:100%;padding:.58rem .65rem;
  border:1px solid var(--md-hair);background:#fff;color:var(--md-ink);font:inherit}
.meridian-note textarea{min-height:7.5rem;resize:vertical}
.meridian-note button{margin-top:1rem;padding:.65rem 1.6rem;border:0;
  background:var(--md-seal);color:var(--md-seal-ink);font-family:var(--md-sans);
  font-size:1rem;font-weight:650;cursor:pointer}
.meridian-colophon{background:var(--md-deep);color:var(--md-deep-ink);
  margin-top:var(--md-drop);padding:var(--md-drop) 0 1.4rem;text-align:center;
  font-family:var(--md-sans)}
.meridian-colophon a{color:#d8a08c}
.meridian-colophon h3{font-size:.72rem;text-transform:uppercase;
  letter-spacing:.14em;color:#a9a39a;margin:1.3rem 0 .5rem}
.meridian-colophon ul{list-style:none;margin:0;padding:0;display:flex;
  flex-wrap:wrap;justify-content:center;gap:.3rem .9rem;font-size:.9rem}
.meridian-marks{display:flex;justify-content:center;gap:.7rem;margin:1rem 0 0}
.meridian-marks svg{width:19px;height:19px;fill:#a9a39a}
.meridian-marks a:hover svg{fill:var(--md-seal-ink)}
.meridian-colophon small{display:block;margin-top:1.4rem;padding-top:1rem;
  border-top:1px solid rgba(255,255,255,.14);color:#938d84;font-size:.82rem}
.meridian-onward{list-style:none;margin:0;padding:0;display:grid;gap:.5rem;
  font-family:var(--md-sans);text-align:center}
.meridian-onward a{font-weight:650;text-decoration:none}
.meridian-onward a:hover{text-decoration:underline}

/* THE ONLY MEDIA QUERY IN THE SET THAT ADDS EMPTINESS.
   Everything above is already correct on a phone, where the measure is the
   screen. This is where the margins appear. */
@media (min-width:760px){
  /* THE MEASURE IS NOT RESTATED HERE, AND IT WAS. This block set
     --md-measure to 34rem, which is what :root already says — a line that
     changes nothing, and one a mutation test found by changing the :root
     value and watching the page stay narrow anyway.

         A DECLARATION THAT RESTATES ITS OWN DEFAULT IS NOT HARMLESS.
         IT IS A SECOND PLACE TO EDIT AND ONLY ONE OF THEM WILL BE. */
  .meridian-title{padding-top:calc(var(--md-drop) * 1.4)}
}
`,
};

/* KILN — the eleventh structure, and the first laid in a bond.
 *
 * WHAT IT IS. The services are equal blocks in rows, and every row is HALF
 * A BLOCK OUT OF STEP with the one above it — a stretcher bond, the way a
 * wall is laid. Nothing on the page lines up vertically except by accident,
 * which is the whole of the idea.
 *
 * WHY THAT IS NOT ANY OF THE TEN. Beacon's tiles, Orchard's numbered grid
 * and Forge's numbered run are all grids, and a grid's defining property is
 * that its columns line up. Lantern's bars and Meridian's index are lists
 * on single lines. A BOND IS A GRID THAT DELIBERATELY DOES NOT ALIGN, which
 * is the one thing none of them is.
 *
 *     THE OFFSET IS THE STRUCTURE. At 0 this is Beacon with square
 *     corners; at half a block it is a wall.
 *
 * THE HOURS ARE A REAL TABLE, WITH A CAPTION, A THEAD AND A COLGROUP.
 * Ledger, Atlas, Forge and Meridian all set seven days and seven times as
 * a table and none of them uses any of those three — so this is the one
 * structure that marks the one piece of tabular data on the site up
 * properly, rather than as rows in a box.
 *
 * TERRACOTTA AND MORTAR, because a bond wants the blocks to read as
 * objects with gaps between them, and a near-white page makes the gap
 * disappear. The mortar colour IS the page colour; the gap is the page
 * showing through.
 *
 * MOBILE FIRST. On a phone a bond is one column — there is nothing to
 * offset against — so the base rules are a stack and the offset arrives at
 * the width that can hold two blocks side by side. Quarry set that order,
 * and Harbor, Atlas, Orchard and Lantern all follow it.
 *
 * NO BACKTICKS IN ANY COMMENT INSIDE THIS TEMPLATE LITERAL. One ends the
 * string early; eight times in this project now, twice of them on 20
 * November.
 */
const KILN = {
  key: 'kiln',
  label: 'Kiln',
  prefix: 'kiln-',
  css: `:root{
  --kl-ink:#241a16; --kl-dim:#6d5c54; --kl-mortar:#efe9e3; --kl-line:#d8cec5;
  --kl-block:#fffdfb;
  --kl-fired:#9c4722; --kl-fired-ink:#fff6f1;
  --kl-ash:#3a2f2a; --kl-ash-ink:#f3ece7;
  --kl-side:clamp(1.1rem,5vw,2.4rem);
  --kl-course:clamp(1.6rem,4vw,2.4rem);
  --kl-span:66rem;
  /* HALF A BLOCK. The whole structure is this number: at 0 the wall is a
     grid, and past 50% the second column leaves the page. */
  --kl-bond:50%;
  --kl-type:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--kl-mortar);color:var(--kl-ink);
  font:17px/1.65 var(--kl-type);-webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.2;letter-spacing:-.012em}
h1{font-size:clamp(1.85rem,5.2vw,2.7rem);font-weight:800}
h2{font-size:clamp(1.2rem,2.6vw,1.5rem);font-weight:800}
h3{font-size:1.02rem;font-weight:700}
p{margin:0 0 1rem}
a{color:var(--kl-fired)}
img{max-width:100%;display:block}
.kiln-hop{position:absolute;left:-9999px}
.kiln-hop:focus{left:1rem;top:1rem;background:var(--kl-fired);
  color:var(--kl-fired-ink);padding:.6rem 1rem;z-index:99}

.kiln-court{max-width:var(--kl-span);margin:0 auto;padding:0 var(--kl-side)}

/* --- the rim ---------------------------------------------------------- */
.kiln-rim{background:var(--kl-ash);color:var(--kl-ash-ink)}
.kiln-rim a{color:inherit;text-decoration:none}
.kiln-rim__line{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:.8rem;padding-bottom:.8rem}
.kiln-seal{display:inline-flex;align-items:center;min-width:0;font-weight:800}
.kiln-seal img{max-height:40px;width:auto}
.kiln-ring{font-weight:700;white-space:nowrap;text-align:right}
.kiln-ring span{display:block;font-size:.69rem;font-weight:600;opacity:.7;
  text-transform:uppercase;letter-spacing:.1em}
.kiln-routes{background:#2f2621}
.kiln-routes ul{display:flex;flex-wrap:wrap;gap:0 1.1rem;margin:0;
  padding:.55rem 0;list-style:none;font-size:.92rem}
.kiln-routes a{opacity:.84;display:inline-block;padding:.18rem 0}
.kiln-routes a[aria-current=page]{opacity:1;box-shadow:inset 0 -2px 0 var(--kl-fired)}

/* --- the masthead ----------------------------------------------------- */
.kiln-lintel{background:var(--kl-fired);color:var(--kl-fired-ink);
  padding:var(--kl-course) 0}
.kiln-lintel p{margin:.8rem 0 0;max-width:44rem;opacity:.92}

/* --- the face: the photograph ----------------------------------------- */
.kiln-face{margin:0}
.kiln-face img{width:100%;height:clamp(200px,36vw,360px);object-fit:cover}

/* --- a slab: one section --------------------------------------------- */
.kiln-slab{padding:var(--kl-course) 0 0}
.kiln-slab:last-child{padding-bottom:var(--kl-course)}
.kiln-slab__name{display:block;font-size:.73rem;font-weight:800;
  text-transform:uppercase;letter-spacing:.15em;color:var(--kl-dim);
  margin:0 0 .45rem}
.kiln-slab h2{margin:0 0 1rem}
.kiln-open{font-size:1.1rem}
.kiln-said{color:var(--kl-dim);margin:0 0 1.3rem}
.kiln-slab--ash{background:var(--kl-ash);color:var(--kl-ash-ink);
  margin-top:var(--kl-course);padding-bottom:var(--kl-course)}
.kiln-slab--ash a{color:#e9a583}
.kiln-slab--ash .kiln-slab__name{color:#b6a79f}
.kiln-slab--ash .kiln-said{color:#c7b9b1}

/* --- the bond: the services ------------------------------------------- */
.kiln-wall{list-style:none;margin:0;padding:0;display:grid;gap:.6rem}
.kiln-brick{background:var(--kl-block);color:var(--kl-ink);
  padding:1.05rem 1.1rem;border-left:4px solid var(--kl-fired)}
.kiln-brick h3{margin:0 0 .25rem}
.kiln-brick p{margin:0;color:var(--kl-dim);font-size:.95rem}
.kiln-brick a{text-decoration:none}
.kiln-brick a:hover{text-decoration:underline}

/* --- the tally: the hours, as a real table ---------------------------- */
.kiln-tally{width:100%;border-collapse:collapse;font-size:.96rem;
  background:var(--kl-block)}
.kiln-tally caption{text-align:left;font-size:.73rem;font-weight:800;
  text-transform:uppercase;letter-spacing:.15em;color:var(--kl-dim);
  padding:0 0 .5rem}
.kiln-slab--ash .kiln-tally caption{color:#b6a79f}
.kiln-tally thead th{font-size:.72rem;text-transform:uppercase;
  letter-spacing:.12em;color:var(--kl-dim);text-align:left;
  padding:.55rem .9rem;border-bottom:2px solid var(--kl-line)}
.kiln-tally tbody th,.kiln-tally tbody td{padding:.45rem .9rem;text-align:left;
  border-bottom:1px solid var(--kl-line)}
.kiln-tally tbody th{font-weight:700}
.kiln-tally tbody td{font-variant-numeric:tabular-nums}
.kiln-note{color:var(--kl-dim);font-size:.9rem;margin:.8rem 0 0}
.kiln-slab--ash .kiln-note{color:#c7b9b1}

/* --- the scorch: the divider ------------------------------------------ */
.kiln-scorch{background:var(--kl-ash);color:var(--kl-ash-ink);
  margin:var(--kl-course) 0 0;padding:1.15rem 0;font-weight:700}
.kiln-scorch p{margin:0}

/* --- the ground, the order, the hearth -------------------------------- */
.kiln-ground{border:0;width:100%;height:clamp(210px,38vw,340px);display:block}
.kiln-post{font-style:normal;margin:0 0 1rem;line-height:1.6}
.kiln-order label{display:block;font-weight:700;font-size:.89rem;margin:.9rem 0 .3rem}
.kiln-order input,.kiln-order textarea{width:100%;padding:.6rem .7rem;
  border:1px solid var(--kl-line);background:var(--kl-block);color:var(--kl-ink);
  font:inherit}
.kiln-order textarea{min-height:8rem;resize:vertical}
.kiln-order button{margin-top:1rem;padding:.7rem 1.6rem;border:0;
  background:var(--kl-fired);color:var(--kl-fired-ink);font:inherit;
  font-weight:800;cursor:pointer}
.kiln-hearth{background:var(--kl-ash);color:var(--kl-ash-ink);
  margin-top:var(--kl-course);padding:var(--kl-course) 0 1.5rem}
.kiln-hearth a{color:#e9a583}
.kiln-hearth__set{display:grid;gap:1.5rem}
.kiln-hearth h3{font-size:.73rem;text-transform:uppercase;letter-spacing:.15em;
  color:#b6a79f;margin:0 0 .5rem}
.kiln-hearth ul{list-style:none;margin:0;padding:0;display:grid;gap:.3rem;
  font-size:.94rem}
.kiln-marks{display:flex;gap:.7rem;margin:.9rem 0 0}
.kiln-marks svg{width:19px;height:19px;fill:#b6a79f}
.kiln-marks a:hover svg{fill:var(--kl-fired-ink)}
.kiln-hearth__base{margin-top:1.5rem;padding-top:1rem;
  border-top:1px solid rgba(255,255,255,.14);color:#a3948c;font-size:.85rem}
.kiln-onward{list-style:none;margin:0;padding:0;display:grid;gap:.5rem}
.kiln-onward a{font-weight:700;text-decoration:none}
.kiln-onward a:hover{text-decoration:underline}

/* THE BOND ITSELF, AND IT IS FIVE COLUMNS FOR A REASON.
   On a phone the wall is one column and there is nothing to offset
   against, so this is where the bond appears.

   FIVE TRACKS, BLOCKS SPANNING TWO. A row therefore holds two whole
   blocks and one track of air, and that single track is the HALF BLOCK.
   Pushing the third block to track 2 moves it to a new row and lands the
   air at the start instead of the end:

       row 1   [ block ][ block ]·
       row 2   ·[ block ][ block ]
       row 3   [ block ][ block ]·

   which is a stretcher bond, laid the way a wall is.

   THE OBVIOUS VERSION DOES NOT WORK AND IS WORTH RECORDING. Two equal
   columns with a 50% left margin on alternate rows pushes the right-hand
   block half a block off the page — so either it overflows, or the wall
   clips it and the structure eats its own text. The air has to be IN the
   grid, not past the end of it.

   nth-child(4n+3) is the first block of every second row, written as a
   formula because six blocks today is not a promise about six for ever. */
@media (min-width:780px){
  .kiln-wall{grid-template-columns:repeat(5,1fr);gap:.6rem}
  .kiln-brick{grid-column:span 2}
  .kiln-brick:nth-child(4n+3){grid-column:2 / span 2}
  .kiln-hearth__set{grid-template-columns:2fr 1fr 1fr}
  .kiln-onward{grid-auto-flow:column;justify-content:start;gap:2rem}
}
`,
};

/* PENNANT — the twelfth structure, and the first that sets its body in two
 * columns.
 *
 * WHAT IT IS. An oversized display masthead across the full width, then the
 * reading in TWO NARROW COLUMNS beneath it, the way a broadsheet sets a
 * story under a headline. The services are a strip of angled tabs — flags
 * on a line, each cut at the same slant.
 *
 * WHY THAT IS NOT ANY OF THE ELEVEN. Every one of them sets its prose in a
 * single column: Harbor and Atlas put a fixed rail BESIDE the reading but
 * the reading itself is one column; Meridian narrows that column and leaves
 * the sides empty. This is the only structure where a paragraph can end at
 * the bottom of the screen and carry on at the top.
 *
 *     COLUMNS ARE A READING SHAPE, NOT A PAGE SHAPE, and nothing else
 *     here has one.
 *
 * TWO, NEVER THREE, AND ONLY WHEN THERE IS ROOM. Three columns at this
 * measure is a newspaper and unreadable on a laptop. Below 900px it is one
 * column, because a column that cannot hold eight words is a hyphenation
 * machine.
 *
 * `column-fill: balance` IS THE DEFAULT AND IT IS WANTED. An unbalanced
 * pair — one full column and one with three lines in it — reads as a
 * mistake rather than as a layout.
 *
 * DIFFERENT TAGS, AND EACH FOR A REASON — Edwin, 20 November. Three
 * elements no other structure uses, and all three earn their place
 * BECAUSE of the narrow measure:
 *
 *   abbr   the opening-hours column is about twelve characters wide, so
 *          the days are abbreviated with the full word in the title
 *   wbr    a service name like garbage-disposal-repair has no space in it
 *          and no break opportunity; in a narrow column it overflows
 *   tfoot  the note under the hours is a footer row of that table
 *
 *     A TAG CHOSEN ONLY TO BE DIFFERENT IS WORSE MARKUP WEARING A
 *     DISGUISE. These three are solutions to this layout's own problems.
 *
 * AND THE CLASS VOCABULARY IS A FLAG-MAKER'S: crest, badge, trail, banner,
 * sheet, split, tabs, clock, streamer, locale, slip, anchor.
 *
 * NO BACKTICKS IN ANY COMMENT INSIDE THIS TEMPLATE LITERAL. One ends the
 * string early; eight times in this project now.
 */
const PENNANT = {
  key: 'pennant',
  label: 'Pennant',
  prefix: 'pennant-',
  css: `:root{
  --pn-ink:#15171c; --pn-soft:#5f6570; --pn-rule:#cfd4dc; --pn-page:#fcfcfd;
  --pn-navy:#152a4a; --pn-navy-ink:#f2f6fc;
  --pn-flag:#c0243a; --pn-flag-ink:#fff;
  --pn-side:clamp(1.1rem,5vw,2.4rem);
  --pn-gap:clamp(1.6rem,4vw,2.6rem);
  --pn-hold:70rem;
  /* THE SLANT ON EVERY TAB. The whole services strip is this number: at
     0 they are rectangles like Beacon's tiles. */
  --pn-cut:14px;
  --pn-display:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--pn-page);color:var(--pn-ink);
  font:16.5px/1.62 var(--pn-display);-webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.08;letter-spacing:-.03em}
/* 9vw DISPLAY TYPE IS THE ONE PLACE A LONG WORD IS CERTAIN TO OVERFLOW.
   A business name is customer data and can be any single word at all;
   at 5rem uppercase there is no measure that fits every one of them. */
h1{font-size:clamp(2.4rem,9vw,5rem);font-weight:850;text-transform:uppercase;
  overflow-wrap:break-word}
h2{font-size:clamp(1.15rem,2.4vw,1.45rem);font-weight:800;letter-spacing:-.015em}
h3{font-size:.98rem;font-weight:800}
p{margin:0 0 .95rem}
a{color:var(--pn-flag)}
img{max-width:100%;display:block}
.pennant-leap{position:absolute;left:-9999px}
.pennant-leap:focus{left:1rem;top:1rem;background:var(--pn-flag);
  color:var(--pn-flag-ink);padding:.6rem 1rem;z-index:99}

.pennant-sheet{max-width:var(--pn-hold);margin:0 auto;padding:0 var(--pn-side)}

/* --- the crest -------------------------------------------------------- */
.pennant-crest{background:var(--pn-navy);color:var(--pn-navy-ink)}
.pennant-crest a{color:inherit;text-decoration:none}
.pennant-crest__line{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:.75rem;padding-bottom:.75rem}
.pennant-badge{display:inline-flex;align-items:center;min-width:0;font-weight:850;
  letter-spacing:-.01em}
.pennant-badge img{max-height:38px;width:auto}
.pennant-call{font-weight:800;white-space:nowrap;text-align:right}
.pennant-call span{display:block;font-size:.67rem;font-weight:600;opacity:.72;
  text-transform:uppercase;letter-spacing:.11em}
.pennant-trail{border-top:1px solid rgba(255,255,255,.15)}
.pennant-trail ul{display:flex;flex-wrap:wrap;gap:0 1.05rem;margin:0;
  padding:.5rem 0;list-style:none;font-size:.88rem}
.pennant-trail a{opacity:.82;display:inline-block;padding:.16rem 0}
.pennant-trail a[aria-current=page]{opacity:1;box-shadow:inset 0 -2px 0 var(--pn-flag)}

/* --- the banner: the poster masthead ---------------------------------- */
.pennant-banner{padding:var(--pn-gap) 0 1.1rem;border-bottom:3px solid var(--pn-ink)}
.pennant-banner p{font-size:1.02rem;color:var(--pn-soft);margin:.9rem 0 0;
  max-width:42rem}

/* --- the shot: the photograph ----------------------------------------- */
.pennant-shot{margin:0}
.pennant-shot img{width:100%;height:clamp(190px,34vw,340px);object-fit:cover}

/* --- a split: one section, set in columns ----------------------------- */
.pennant-split{padding:var(--pn-gap) 0 0}
.pennant-split__kicker{display:block;font-size:.7rem;font-weight:850;
  text-transform:uppercase;letter-spacing:.17em;color:var(--pn-flag);
  margin:0 0 .4rem}
.pennant-split h2{margin:0 0 .9rem}
.pennant-lead{font-size:1.06rem}
/* ⚠ THE ONE-COLUMN FLOW NEEDS A MEASURE, AND I NEARLY SHIPPED IT WITHOUT
   ONE — 20 November, found at 880px, which is the width this structure is
   least likely to be looked at and most likely to be wrong at.

   The two columns arrive at 900px. Below that the flow is a single column
   with nothing holding it, so between about 760px and 900px it ran the
   full sheet: lines of a hundred and ten characters, which is twice a
   readable measure and the exact fault this layout exists to avoid.

       A BREAKPOINT THAT TURNS A FEATURE ON DOES NOT SET THE RULES FOR
       THE SIDE IT IS OFF ON. Somebody still has to.

   38rem is the measure, and the media query below lifts it the moment
   there are two columns to divide instead. */
.pennant-flow{max-width:38rem}
/* THE STORY'S OWN SUB-HEADINGS, which live INSIDE the columns — unlike the
   section heading above, which does not. See prose() in pages.js.

   TWO CLASSES IN THE SELECTOR, NOT ONE, AND THAT IS THE WHOLE POINT. The
   rule directly above is .pennant-split h2 at (0,1,1), and it sets a
   SHORTHAND margin — which is four properties, one of them the margin-top
   this heading needs. .pennant-subhead on its own is (0,1,0) and loses to
   it silently, leaving every sub-heading jammed against the paragraph
   before it.

   LANTERN SHIPPED EXACTLY THIS BUG and a screenshot is what found it:
   .lantern-first at (0,1,0) under :first-of-type at (0,1,1).

   break-after:avoid IS THE ONE DECLARATION THIS HEADING CANNOT DO
   WITHOUT. A sub-heading at the foot of column one with its paragraph at
   the top of column two is the single thing a two-column setting must
   never do. */
.pennant-flow .pennant-subhead{margin:1.7rem 0 .5rem;break-after:avoid;
  break-inside:avoid;font-size:1.02rem}
/* AND NO SINGLE LINE LEFT BEHIND AT A COLUMN BREAK. Two lines minimum at
   the foot of one column and at the head of the next; one stranded line
   reads as a mistake here in a way it never does down a single column. */
.pennant-flow p{orphans:2;widows:2}
.pennant-aside{color:var(--pn-soft);margin:0 0 1.1rem;max-width:42rem}
.pennant-split--navy{background:var(--pn-navy);color:var(--pn-navy-ink);
  margin-top:var(--pn-gap);padding-bottom:var(--pn-gap)}
.pennant-split--navy a{color:#ff9aa8}
.pennant-split--navy .pennant-split__kicker{color:#ff9aa8}
.pennant-split--navy .pennant-aside{color:#b9c4d4}

/* --- the tabs: the services, cut on a slant --------------------------- */
.pennant-tabs{list-style:none;margin:0;padding:0;display:grid;gap:.5rem}
.pennant-tab{background:var(--pn-navy);color:var(--pn-navy-ink);
  padding:.85rem 1.4rem .85rem 1rem;
  clip-path:polygon(0 0,100% 0,calc(100% - var(--pn-cut)) 100%,0 100%)}
.pennant-split--navy .pennant-tab{background:#0d1d36}
/* THE CASE <wbr> CANNOT HELP WITH. It gives a hyphenated name somewhere to
   break; a single long unhyphenated word has nowhere at all, and in a
   290-pixel column it walks out of its tab and over the one beside it.
   The two together are what the narrow measure needs — see breakable() in
   chrome.js, whose note used to claim the tag was the whole answer. */
.pennant-tab h3{margin:0;overflow-wrap:break-word}
.pennant-tab a{color:inherit;text-decoration:none}
.pennant-tab a:hover{text-decoration:underline}
.pennant-tab p{margin:.2rem 0 0;font-size:.9rem;color:#b9c4d4}

/* --- the clock: the hours --------------------------------------------- */
/* ⚠ CAPPED, AND EVERY OTHER STRUCTURE IS RIGHT NOT TO CAP ITS OWN.
   Eleven layouts set the hours inside a card, a column or a rail that is
   already narrow, so width:100% means 30-odd rem. Pennant has no card: a
   non-flow block sits directly on the sheet, which is 70rem.

   width:100% OF 70rem PUT "Mon" AND "7:00 AM" 1100 PIXELS APART, with a
   hairline between them and nothing else on the line. A table of two
   columns is unreadable at that span — the eye cannot carry a row across
   it, which is the whole reason ledgers are ruled.

   FOUND BY MEASURING A TEXT INPUT, not by reading the rule: the same
   100% in .pennant-slip gave a 1043-pixel-wide Your name field. The two
   faults are one fault, and this is half of its fix. */
.pennant-clock{width:100%;max-width:30rem;border-collapse:collapse;font-size:.93rem}
.pennant-clock th,.pennant-clock td{padding:.34rem 0;text-align:left;
  border-bottom:1px solid var(--pn-rule)}
.pennant-clock td{text-align:right;font-variant-numeric:tabular-nums}
.pennant-clock th{font-weight:800}
.pennant-clock abbr{text-decoration:none;border:0}
.pennant-clock tfoot td{text-align:left;border:0;padding-top:.7rem;
  color:var(--pn-soft);font-size:.86rem}
.pennant-split--navy .pennant-clock th,
.pennant-split--navy .pennant-clock td{border-color:rgba(255,255,255,.2)}
.pennant-split--navy .pennant-clock tfoot td{color:#b9c4d4}

/* --- the streamer: the divider ---------------------------------------- */
.pennant-streamer{background:var(--pn-flag);color:var(--pn-flag-ink);
  margin:var(--pn-gap) 0 0;padding:1rem 0;font-weight:800;
  text-transform:uppercase;letter-spacing:.04em;font-size:.95rem}
.pennant-streamer p{margin:0}

/* --- the locale, the slip, the anchor --------------------------------- */
.pennant-locale{border:0;width:100%;height:clamp(200px,36vw,320px);display:block}
.pennant-post{font-style:normal;margin:0 0 .9rem;line-height:1.55}
/* THE OTHER HALF OF THE SAME FAULT — see .pennant-clock above. The form
   is deliberately NOT in the column flow (a column rule through a form
   puts the Send button in a different column from the field above it),
   and without the flow nothing was holding it in. A coupon is narrow in
   every newspaper there has ever been. */
.pennant-slip{max-width:32rem}
.pennant-slip label{display:block;font-weight:800;font-size:.85rem;margin:.8rem 0 .25rem}
.pennant-slip input,.pennant-slip textarea{width:100%;padding:.58rem .65rem;
  border:1px solid var(--pn-rule);background:#fff;color:var(--pn-ink);font:inherit}
.pennant-slip textarea{min-height:7.5rem;resize:vertical}
.pennant-slip button{margin-top:1rem;padding:.68rem 1.6rem;border:0;
  background:var(--pn-flag);color:var(--pn-flag-ink);font:inherit;font-weight:850;
  text-transform:uppercase;letter-spacing:.05em;cursor:pointer}
.pennant-anchor{background:var(--pn-navy);color:var(--pn-navy-ink);
  margin-top:var(--pn-gap);padding:var(--pn-gap) 0 1.4rem}
.pennant-anchor a{color:#ff9aa8}
.pennant-anchor__set{display:grid;gap:1.4rem}
.pennant-anchor h3{font-size:.7rem;text-transform:uppercase;letter-spacing:.16em;
  color:#9fb0c6;margin:0 0 .45rem}
.pennant-anchor ul{list-style:none;margin:0;padding:0;display:grid;gap:.28rem;
  font-size:.92rem}
.pennant-marks{display:flex;gap:.7rem;margin:.85rem 0 0}
.pennant-marks svg{width:19px;height:19px;fill:#9fb0c6}
.pennant-marks a:hover svg{fill:var(--pn-flag-ink)}
.pennant-anchor__fine{margin-top:1.4rem;padding-top:.9rem;
  border-top:1px solid rgba(255,255,255,.15);color:#8da0b8;font-size:.83rem}
.pennant-onward{list-style:none;margin:0;padding:0;display:grid;gap:.45rem}
.pennant-onward a{font-weight:800;text-decoration:none}
.pennant-onward a:hover{text-decoration:underline}

/* THE TWO COLUMNS, AND THEY NEED ROOM TO EXIST.
   Below this width a column cannot hold eight words and becomes a
   hyphenation machine, so the base rules are one column and the pair
   arrives here. That is the order Quarry set and five structures since
   have followed.

   THE HEADING AND THE KICKER STAY FULL WIDTH. A heading inside the column
   flow would be stranded at the bottom of column one with its paragraph
   at the top of column two, which is the one thing a two-column setting
   must never do. */
@media (min-width:900px){
  .pennant-flow{max-width:none;column-count:2;column-gap:var(--pn-gap);
    column-rule:1px solid var(--pn-rule)}
  .pennant-split--navy .pennant-flow{column-rule-color:rgba(255,255,255,.2)}
  .pennant-flow > :first-child{margin-top:0}
  .pennant-tabs{grid-template-columns:repeat(3,1fr);gap:.55rem}
  .pennant-anchor__set{grid-template-columns:2fr 1fr 1fr}
  .pennant-onward{grid-auto-flow:column;justify-content:start;gap:2rem}
}
`,
};

/**
 * The structures, by key.
 *
 * SEVEN, AND ALL SEVEN ARE REAL. Ledger, Beacon, Anvil, Quarry, Harbor,
 * Atlas and Orchard each have markup, a stylesheet and prompts of their own.
 *
 * BEING IN HERE IS NOT BEING OFFERED. structureKeys() lists what a wizard
 * MAY offer; designs.js decides what one DOES, and Quarry's row there is
 * tagged to a mode that has no wizard yet. A structure is registered first
 * and offered later, on purpose: the alternative is five layouts landing in
 * the dropdown the moment the first of them compiles.
 *
 * THE STYLESHEETS ARE HERE AND THE PAGE BUILDERS ARE NOT, deliberately.
 * chrome.js imports CSS_PATH from this file, so a structure object carrying
 * its own pages module would make theme -> pages -> chrome -> theme a
 * require cycle. structures.js joins the two halves and is the only file
 * that knows about both.
 */
/* CASCADE — the thirteenth structure, and the first that descends.
 *
 * WHAT IT IS. The sections are panels on a flight of steps: each one starts
 * further from the left than the one above it and is pulled UP so its top
 * edge overlaps the bottom of the panel before it. A spine runs down the
 * left of the whole page and the steps hang off it. The services are the
 * same move again, six of them.
 *
 * WHY THAT IS NOT ANY OF THE TWELVE. The shapes are taken and I checked
 * them rather than assuming:
 *
 *   ledger, beacon, anvil, quarry   full-width bands, one under the next
 *   harbor                          a fixed rail down one side
 *   atlas                           headings in the left margin, beside
 *   orchard                         alternating sides, a zigzag
 *   forge                           bands whose unit is the band
 *   lantern                         panels stepping down OVER a photograph
 *   meridian                        a narrow centred column, sides empty
 *   kiln                            a brickwork bond
 *   pennant                         a masthead over two columns
 *
 * ⚠ LANTERN IS THE CLOSE ONE AND THE DIFFERENCE IS REAL. Lantern's panels
 * step down over a single photograph that fills the top of the page; the
 * step is a way of laying text on a picture, and the panels do not overlap
 * each other. Here there is no photograph underneath, the whole page
 * descends rather than the first screen, and the panels DO overlap — the
 * stack reads as cards dealt down and to the right.
 *
 *     A SHAPE THAT IS ONLY A SHAPE ON THE FIRST SCREEN IS A HERO
 *     TREATMENT. THIS ONE IS THE PAGE.
 *
 * THE INDENT STOPS AT FOUR STEPS. A step per section with no cap puts the
 * last section off the right of a 70rem hold, and the obvious fix — making
 * the step smaller — makes the first four invisible. So the stair climbs
 * four and then runs straight, which is what a real flight does when it
 * reaches a landing.
 *
 * MOBILE FIRST, AND HERE THAT MEANS THE STAIR IS A DESKTOP IDEA. Below
 * 860px every panel is flush left and the overlap is gone: an indent of
 * four steps on a 390px screen is a 90-pixel column of text. The spine
 * stays, because it is the thing that says these panels belong to one
 * flight, and it costs two pixels.
 *
 * DIFFERENT TAGS, AND ONLY TWO, WHICH IS WHAT THIS LAYOUT ACTUALLY NEEDS —
 * Edwin, 20 November:
 *
 *   fieldset  the contact form is two groups, who you are and what is
 *             happening, and twelve structures ship it as a flat run of
 *             labels
 *   legend    the name of each of those groups, which is what a legend is
 *             for and what a heading inside a form is not
 *
 *     PENNANT CLAIMED THREE AND ONE OF THEM WAS DECORATION. Its <wbr>
 *     was justified from the SLUG, which the template never prints. Two
 *     tags that are genuinely the right markup beat three where one is
 *     an alibi.
 *
 * AND THE CLASS VOCABULARY IS A WATERCOURSE'S: brink, spill, step, tread,
 * riser, flight, landing, pool, basin, sill, runnel, verge.
 *
 * THE ACCENT IS A TEAL-CYAN NOBODY ELSE HAS. Ledger's teal is #0f5c5c and
 * nearly black beside it; this is #0b7a8c, which carries white at 5.0:1
 * and is therefore allowed to be the wordmark tile — the question Lantern's
 * gold failed.
 *
 * NO BACKTICKS IN ANY COMMENT INSIDE THIS TEMPLATE LITERAL. One ends the
 * string early; eight times in this project now, twice on 20 November.
 */
const CASCADE = {
  key: 'cascade',
  label: 'Cascade',
  prefix: 'cascade-',
  css: `:root{
  --cd-ink:#17242a; --cd-soft:#5a6b73; --cd-rule:#d2dadd; --cd-page:#f5f6f5;
  --cd-card:#ffffff;
  --cd-deep:#14323a; --cd-deep-ink:#eaf4f6;
  --cd-flow:#0b7a8c; --cd-flow-ink:#ffffff;
  --cd-side:clamp(1.1rem,5vw,2.2rem);
  --cd-gap:clamp(1.5rem,4vw,2.4rem);
  --cd-hold:68rem;
  /* ONE STEP. The whole stair is this number: at 0 it is a stack of
     cards and nothing else in the file has to change. */
  --cd-step:2.6rem;
  /* HOW FAR EACH PANEL RIDES UP OVER THE ONE ABOVE IT. The overlap is
     what makes it a cascade rather than an indented list. */
  --cd-lap:.9rem;
  --cd-face:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--cd-page);color:var(--cd-ink);
  font:16.5px/1.65 var(--cd-face);-webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.14;letter-spacing:-.02em}
h1{font-size:clamp(1.9rem,5.2vw,3.1rem);font-weight:800;overflow-wrap:break-word}
h2{font-size:clamp(1.15rem,2.3vw,1.5rem);font-weight:750}
h3{font-size:1rem;font-weight:750}
p{margin:0 0 .9rem}
a{color:var(--cd-flow)}
img{max-width:100%;display:block}
.cascade-skip{position:absolute;left:-9999px}
.cascade-skip:focus{left:1rem;top:1rem;background:var(--cd-flow);
  color:var(--cd-flow-ink);padding:.6rem 1rem;z-index:99}

.cascade-hold{max-width:var(--cd-hold);margin:0 auto;padding:0 var(--cd-side)}

/* --- the brink: the header ------------------------------------------- */
.cascade-brink{background:var(--cd-deep);color:var(--cd-deep-ink)}
.cascade-brink a{color:inherit;text-decoration:none}
/* ⚠ padding-top AND padding-bottom, NOT THE SHORTHAND. This element
   carries two classes: the one that sets the page gutter, and this one.
   A padding shorthand here resets the horizontal padding to zero and the
   name and number end up flush against both edges of a phone. Found on
   21 November on ten of the eighteen at 390px; the eight that were right
   were right by accident of naming. */
.cascade-brink__line{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:.8rem;padding-bottom:.8rem}
.cascade-sill{display:inline-flex;align-items:center;min-width:0;font-weight:800}
.cascade-sill img{max-height:40px;width:auto}
.cascade-ring{font-weight:750;white-space:nowrap;text-align:right;line-height:1.25}
.cascade-ring span{display:block;font-size:.66rem;font-weight:600;opacity:.75;
  text-transform:uppercase;letter-spacing:.12em}
.cascade-runnel{border-top:1px solid rgba(255,255,255,.14)}
.cascade-runnel ul{display:flex;flex-wrap:wrap;gap:0 1.1rem;margin:0;
  padding:.5rem 0;list-style:none;font-size:.89rem}
.cascade-runnel a{opacity:.8;display:inline-block;padding:.18rem 0}
.cascade-runnel a[aria-current=page]{opacity:1;box-shadow:inset 0 -2px 0 var(--cd-flow)}

/* --- the spill: the page heading -------------------------------------- */
.cascade-spill{padding:var(--cd-gap) 0 1rem}
.cascade-spill p{font-size:1.05rem;color:var(--cd-soft);margin:.8rem 0 0;
  max-width:40rem}

/* --- the pool: the photograph ----------------------------------------- */
.cascade-pool{margin:0}
.cascade-pool img{width:100%;height:clamp(190px,32vw,330px);object-fit:cover}

/* --- the flight: the stair everything hangs off ----------------------- */
/* THE SPINE. Drawn once for the whole flight, not per panel, because a
   line drawn per panel restarts at every gap and reads as a column of
   dashes rather than one descent.

   ⚠ IT IS ON THE HOLD, NOT ON THE FLIGHT, and it was on the flight until
   a screenshot was MEASURED. The flight is full-bleed, so left:0 on it put
   the spine against the window edge — 144 pixels from the first panel on a
   1280 screen, which is not a thing steps hang off, it is a hairline
   somebody left at the side of the page.

       LOOKING WOULD NOT HAVE CAUGHT THIS ONE. #d2dadd on #f5f6f5 at the
       extreme left of a screenshot is invisible either way. What said it
       was wrong was reading back left:0px and putting it beside the
       panel's 144.

   The hold carries the side padding, so var(--cd-side) is exactly the
   panel edge; a shade inside that puts the line in the gutter where the
   steps can hang off it. */
.cascade-flight{padding:var(--cd-gap) 0 0}
.cascade-flight .cascade-hold{position:relative}
.cascade-flight .cascade-hold::before{content:"";position:absolute;
  left:calc(var(--cd-side) - .7rem);top:0;bottom:0;
  width:2px;background:var(--cd-rule)}

/* --- a step: one section --------------------------------------------- */
.cascade-step{position:relative;background:var(--cd-card);
  border:1px solid var(--cd-rule);border-left:3px solid var(--cd-flow);
  padding:1.3rem 1.4rem;margin:0 0 var(--cd-gap)}
.cascade-tread{display:block;font-size:.69rem;font-weight:800;
  text-transform:uppercase;letter-spacing:.16em;color:var(--cd-flow);
  margin:0 0 .35rem}
.cascade-step h2{margin:0 0 .8rem}
.cascade-open{font-size:1.05rem}
.cascade-note{color:var(--cd-soft);margin:0 0 1rem;max-width:40rem}
/* A PLATE IS A STEP WITH NO PADDING — the photograph fills the panel. */
.cascade-step--plate{padding:0;overflow:hidden}
.cascade-step--plate figure{margin:0}
.cascade-step--deep{background:var(--cd-deep);color:var(--cd-deep-ink);
  border-color:var(--cd-deep);border-left-color:var(--cd-flow)}
.cascade-step--deep a{color:#7fd4e2}
.cascade-step--deep .cascade-tread{color:#7fd4e2}
.cascade-step--deep .cascade-note{color:#afc6cc}

/* --- the risers: the services, the same move six times ---------------- */
.cascade-risers{list-style:none;margin:0;padding:0}
.cascade-riser{background:var(--cd-card);border:1px solid var(--cd-rule);
  border-left:3px solid var(--cd-flow);padding:.85rem 1rem;margin:0 0 .5rem}
.cascade-step--deep .cascade-riser{background:#0d2830;border-color:#1d4650}
.cascade-riser h3{margin:0;overflow-wrap:break-word}
.cascade-riser a{text-decoration:none}
.cascade-riser a:hover{text-decoration:underline}
.cascade-riser p{margin:.2rem 0 0;font-size:.9rem;color:var(--cd-soft)}
.cascade-step--deep .cascade-riser p{color:#afc6cc}

/* --- the basin: the hours -------------------------------------------- */
.cascade-basin{width:100%;max-width:30rem;border-collapse:collapse;font-size:.93rem}
.cascade-basin th,.cascade-basin td{padding:.36rem 0;text-align:left;
  border-bottom:1px solid var(--cd-rule)}
.cascade-basin td{text-align:right;font-variant-numeric:tabular-nums}
.cascade-basin th{font-weight:750}
.cascade-basin__note{margin:.7rem 0 0;color:var(--cd-soft);font-size:.86rem;
  max-width:30rem}
.cascade-step--deep .cascade-basin th,
.cascade-step--deep .cascade-basin td{border-color:#1d4650}
.cascade-step--deep .cascade-basin__note{color:#afc6cc}

/* --- the verge: the divider ------------------------------------------ */
.cascade-verge{background:var(--cd-flow);color:var(--cd-flow-ink);
  margin:0 0 var(--cd-gap);padding:.85rem 1.1rem;font-weight:750;
  border-left:3px solid var(--cd-deep)}
.cascade-verge p{margin:0}

/* --- the landing, the slip, the foot ---------------------------------- */
.cascade-map{border:0;width:100%;height:clamp(200px,34vw,310px);display:block}
.cascade-post{font-style:normal;margin:0 0 .9rem;line-height:1.55}
/* THE TWO TAGS NO OTHER STRUCTURE USES. A fieldset carries a default
   border, padding and margin that no layout here wants; they are cleared
   deliberately rather than by accident, and the legend keeps the grouping
   for anyone not looking at the screen. */
.cascade-slip fieldset{border:0;margin:0 0 1.1rem;padding:0;min-width:0}
.cascade-slip legend{padding:0;font-weight:800;font-size:.8rem;
  text-transform:uppercase;letter-spacing:.12em;color:var(--cd-soft)}
.cascade-slip{max-width:32rem}
.cascade-slip label{display:block;font-weight:750;font-size:.85rem;margin:.7rem 0 .25rem}
.cascade-slip input,.cascade-slip textarea{width:100%;padding:.58rem .65rem;
  border:1px solid var(--cd-rule);background:#fff;color:var(--cd-ink);font:inherit}
.cascade-slip textarea{min-height:7.5rem;resize:vertical}
.cascade-slip button{margin-top:1rem;padding:.68rem 1.6rem;border:0;
  background:var(--cd-flow);color:var(--cd-flow-ink);font:inherit;font-weight:800;
  cursor:pointer}
.cascade-foot{background:var(--cd-deep);color:var(--cd-deep-ink);
  margin-top:var(--cd-gap);padding:var(--cd-gap) 0 1.3rem}
.cascade-foot a{color:#7fd4e2}
.cascade-foot__set{display:grid;gap:1.3rem}
.cascade-foot h3{font-size:.69rem;text-transform:uppercase;letter-spacing:.15em;
  color:#8fb0b8;margin:0 0 .45rem}
.cascade-foot ul{list-style:none;margin:0;padding:0;display:grid;gap:.28rem;
  font-size:.92rem}
.cascade-marks{display:flex;gap:.7rem;margin:.85rem 0 0}
.cascade-marks svg{width:19px;height:19px;fill:#8fb0b8}
.cascade-marks a:hover svg{fill:var(--cd-deep-ink)}
.cascade-foot__fine{margin-top:1.3rem;padding-top:.9rem;
  border-top:1px solid rgba(255,255,255,.14);color:#80a0a8;font-size:.83rem}
.cascade-onward{list-style:none;margin:0;padding:0;display:grid;gap:.45rem}
.cascade-onward a{font-weight:750;text-decoration:none}
.cascade-onward a:hover{text-decoration:underline}

/* THE STAIR ITSELF, AND IT NEEDS ROOM TO BE ONE.
   Below this width every panel is flush left and there is no overlap: four
   steps of indent on a 390px screen leaves a 90-pixel column, which is a
   hyphenation machine rather than a layout. The base rules above are that
   phone, and the descent arrives here. That is the order Quarry set and
   every structure since has followed.

   ⚠ nth-of-type, NOT nth-child, AND THAT IS THE WHOLE STAIR.

   The first version counted children, and a verge is a child. So the two
   landings took places two and four on the flight and the panels counted
   past them: About sat at 0, Services at 2, Hours at 4 and Address at 4.
   Three panels, and the flight had already run out of stair — half the
   treads never used and the cap reached early enough to look like a rule
   that gave up.

       chrome.js SAID "the steps count past it" AND NOTHING MADE THAT
       TRUE. A comment describing behaviour the selector does not have
       is the most expensive kind of wrong, because it stops the next
       person checking.

   A step is a <section> and a verge is a <div>, so nth-of-type counts the
   panels and skips the landings — which is what the comment claimed all
   along, now said by the selector instead.

   THE CAP IS FOUR TREADS. Pages here carry four to six panels; without a
   cap the last one walks off the hold, and a smaller step to fit them all
   makes the first four invisible. A real flight reaches a landing.

   AND THE LAP IS A NEGATIVE MARGIN, WHICH THE FIRST VERSION WAS NOT. It
   said calc(gap - lap), which is a SMALLER GAP: measured at +16px between
   the last two panels, so nothing overlapped anything and the one word in
   the structure's name was the one thing it did not do. A transform would
   be no better — it leaves the space behind it, so the overlap would be a
   lie told to the eye only.

   THE LAP IS SMALLER THAN THE PANEL'S BOTTOM PADDING, 0.9 against 1.3, so
   the panel riding up covers white space and never a line of type. */
@media (min-width:860px){
  .cascade-step{margin-bottom:0}
  .cascade-step:nth-of-type(2){margin-left:var(--cd-step)}
  .cascade-step:nth-of-type(3){margin-left:calc(var(--cd-step) * 2)}
  .cascade-step:nth-of-type(4){margin-left:calc(var(--cd-step) * 3)}
  .cascade-step:nth-of-type(n+5){margin-left:calc(var(--cd-step) * 4)}
  /* THE OVERLAP, and only between two panels. A panel riding up over a
     thin band of teal would cover most of it. */
  .cascade-step + .cascade-step{margin-top:calc(var(--cd-lap) * -1);
    box-shadow:0 -3px 10px rgba(23,36,42,.07)}
  .cascade-verge{margin:var(--cd-gap) 0;margin-left:calc(var(--cd-step) * 2)}
  .cascade-risers{display:grid;grid-template-columns:repeat(2,1fr);gap:.55rem}
  .cascade-foot__set{grid-template-columns:2fr 1fr 1fr}
  .cascade-onward{grid-auto-flow:column;justify-content:start;gap:2rem}
}
`,
};

/* COMPASS — the fourteenth structure, and the first whose headings are not
 * horizontal.
 *
 * WHAT IT IS. Every section is a two-column grid: a narrow gutter on the
 * left holding the section's label set VERTICALLY, and the content beside
 * it with the full measure to itself. No heading sits above anything.
 *
 * ⚠ ATLAS IS THE CLOSE ONE AND THE DIFFERENCE IS A MEASUREMENT. Atlas also
 * puts its headings beside the prose rather than above it — and spends a
 * whole column of the page on them, so the reading is squeezed into what
 * is left. This spends 2.6rem. The label still names every section down one
 * edge, and the prose keeps the width.
 *
 *     SAME GOAL, A TENTH OF THE PAGE. That is a different structure, not
 *     a different palette.
 *
 * AND THE OTHER TWELVE ARE NOT THIS EITHER — checked rather than assumed:
 *
 *   ledger, beacon, anvil, quarry   full-width bands, heading on top
 *   harbor                          a fixed rail of contact details
 *   orchard                         alternating sides, a zigzag
 *   forge                           bands whose unit is the band
 *   lantern                         panels stepping over a photograph
 *   meridian                        a narrow centred column, sides empty
 *   kiln                            a brickwork bond
 *   pennant                         a masthead over two columns
 *   cascade                         a descending stair, panels overlapping
 *
 * MOBILE FIRST, AND HERE THAT MEANS THE ROTATION IS THE DESKTOP IDEA. A
 * 2.6rem gutter on a 390px screen is a seventh of the width spent on a
 * label, and vertical type in a short column wraps into two vertical lines,
 * which is unreadable in a way horizontal text never is. So the base rules
 * put the label flat above its section, as a small kicker, and the gutter
 * arrives at 820px.
 *
 *     THE BASE IS NOT A DEGRADED VERSION. It is the version most people
 *     will see, and it has to be the one that was designed.
 *
 * ONE TAG, AND IT IS <dfn> — Edwin, 20 November, and one honestly earned
 * beats three where two are decoration.
 *
 *   dfn   the services list is a <dl>: each name is the defining instance
 *         of that term on the page and the line beside it is its
 *         definition, which is exactly what dfn-inside-dt-with-dd is for
 *
 *     PENNANT CLAIMED THREE AND ONE WAS AN ALIBI. Its <wbr> was argued
 *     from the slug, a field the template never prints. The free tags
 *     left after thirteen structures are mark, data, dfn, q and
 *     blockquote — and q and blockquote need a quotation this product
 *     will not invent, while mark and data have no job on a trade page.
 *     So Compass claims one and says so, rather than finding a use for
 *     <mark> and calling it variety.
 *
 * AND THE CLASS VOCABULARY IS A CHART-MAKER'S: rose, needle, card, point,
 * rhumb, waypoint, cardinal, lodestone, swing, fix.
 *
 * THE ACCENT IS A PLUM NOBODY ELSE HAS. Thirteen structures have used
 * teals, navies, greens, ambers, rusts and a flag red; purple is the one
 * family untouched. #6b2d5c carries white at 9.7:1, so it can be the
 * wordmark tile without the argument Lantern's gold lost.
 *
 * NO BACKTICKS IN ANY COMMENT INSIDE THIS TEMPLATE LITERAL. One ends the
 * string early; eight times in this project now.
 */
const COMPASS = {
  key: 'compass',
  label: 'Compass',
  prefix: 'compass-',
  css: `:root{
  --cp-ink:#231f2e; --cp-soft:#645c74; --cp-rule:#ded6dd; --cp-page:#faf7f4;
  --cp-card:#ffffff;
  --cp-deep:#2a1f33; --cp-deep-ink:#f6eef4;
  --cp-plum:#6b2d5c; --cp-plum-ink:#ffffff;
  --cp-side:clamp(1.1rem,5vw,2.2rem);
  --cp-gap:clamp(1.6rem,4vw,2.6rem);
  --cp-hold:66rem;
  /* THE GUTTER. The whole structure is this number: at 0 the label has
     nowhere to stand and every section becomes a band. */
  --cp-gutter:2.6rem;
  --cp-face:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--cp-page);color:var(--cp-ink);
  font:16.5px/1.66 var(--cp-face);-webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.16;letter-spacing:-.02em}
h1{font-size:clamp(1.9rem,5vw,3rem);font-weight:800;overflow-wrap:break-word}
h2{font-size:clamp(1.1rem,2.2vw,1.4rem);font-weight:750}
h3{font-size:1rem;font-weight:750}
p{margin:0 0 .9rem}
a{color:var(--cp-plum)}
img{max-width:100%;display:block}
.compass-jump{position:absolute;left:-9999px}
.compass-jump:focus{left:1rem;top:1rem;background:var(--cp-plum);
  color:var(--cp-plum-ink);padding:.6rem 1rem;z-index:99}

.compass-hold{max-width:var(--cp-hold);margin:0 auto;padding:0 var(--cp-side)}

/* --- the rose: the header -------------------------------------------- */
.compass-rose{background:var(--cp-deep);color:var(--cp-deep-ink)}
.compass-rose a{color:inherit;text-decoration:none}
.compass-rose__line{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:.8rem;padding-bottom:.8rem}
.compass-lodestone{display:inline-flex;align-items:center;min-width:0;font-weight:800}
.compass-lodestone img{max-height:40px;width:auto}
.compass-fix{font-weight:750;white-space:nowrap;text-align:right;line-height:1.25}
.compass-fix span{display:block;font-size:.66rem;font-weight:600;opacity:.75;
  text-transform:uppercase;letter-spacing:.12em}
.compass-rhumb{border-top:1px solid rgba(255,255,255,.14)}
.compass-rhumb ul{display:flex;flex-wrap:wrap;gap:0 1.1rem;margin:0;
  padding:.5rem 0;list-style:none;font-size:.89rem}
.compass-rhumb a{opacity:.8;display:inline-block;padding:.18rem 0}
.compass-rhumb a[aria-current=page]{opacity:1;box-shadow:inset 0 -2px 0 var(--cp-plum-ink)}

/* --- the swing: the page heading -------------------------------------- */
.compass-swing{padding:var(--cp-gap) 0 1rem;border-bottom:1px solid var(--cp-rule)}
.compass-swing p{font-size:1.04rem;color:var(--cp-soft);margin:.8rem 0 0;
  max-width:40rem}

/* --- the plate: the photograph ---------------------------------------- */
.compass-plate{margin:0}
.compass-plate img{width:100%;height:clamp(190px,32vw,330px);object-fit:cover}

/* --- a card: one section, label beside its content -------------------- */
/* ⚠ THIS IS THE BASE AND IT IS THE PHONE. Label flat, above its section,
   as a small kicker. The gutter and the rotation arrive at 820px, where
   there is room for both. A 2.6rem gutter on a 390px screen spends a
   seventh of the width on a label, and vertical type in a short column
   wraps into two vertical lines. */
.compass-card{padding:var(--cp-gap) 0 0}
.compass-mark{display:block;font-size:.69rem;font-weight:800;
  text-transform:uppercase;letter-spacing:.16em;color:var(--cp-plum);
  margin:0 0 .4rem}
.compass-card h2{margin:0 0 .8rem}
.compass-first{font-size:1.04rem}
/* THE MODEL'S OWN SUB-HEADINGS, which stay in the measure as h3s rather
   than going to the gutter. A label is one or two words by definition,
   because it has to fit turned on its side; "What the job involves" is a
   heading and belongs with its text. */
.compass-part{margin:1.6rem 0 .5rem}
.compass-aside{color:var(--cp-soft);margin:0 0 1rem;max-width:40rem}
.compass-card--deep{background:var(--cp-deep);color:var(--cp-deep-ink);
  margin-top:var(--cp-gap);padding-bottom:var(--cp-gap)}
.compass-card--deep a{color:#e9b8dc}
.compass-card--deep .compass-mark{color:#e9b8dc}
.compass-card--deep .compass-aside{color:#c9bcc9}

/* --- the points: the services, as a definition list ------------------- */
/* A NAME AND WHAT IT MEANS IS A DEFINITION LIST, and the name is the
   defining instance of that term on the page, which is what <dfn> is for.
   The wrapping div is allowed inside a dl and is what lets each pair be
   one box. */
.compass-points{margin:0;padding:0;display:grid;gap:.5rem}
.compass-point{background:var(--cp-card);border:1px solid var(--cp-rule);
  padding:.85rem 1rem}
.compass-card--deep .compass-point{background:#372741;border-color:#4a3755}
.compass-point dt{font-weight:750;overflow-wrap:break-word}
.compass-point dfn{font-style:normal}
.compass-point dd{margin:.2rem 0 0;font-size:.9rem;color:var(--cp-soft)}
.compass-card--deep .compass-point dd{color:#c9bcc9}
.compass-point a{text-decoration:none}
.compass-point a:hover{text-decoration:underline}

/* --- the needle: the hours ------------------------------------------- */
.compass-needle{width:100%;max-width:30rem;border-collapse:collapse;font-size:.93rem}
.compass-needle th,.compass-needle td{padding:.36rem 0;text-align:left;
  border-bottom:1px solid var(--cp-rule)}
.compass-needle td{text-align:right;font-variant-numeric:tabular-nums}
.compass-needle th{font-weight:750}
.compass-needle__note{margin:.7rem 0 0;color:var(--cp-soft);font-size:.86rem;
  max-width:30rem}
.compass-card--deep .compass-needle th,
.compass-card--deep .compass-needle td{border-color:#4a3755}
.compass-card--deep .compass-needle__note{color:#c9bcc9}

/* --- the bearing: the divider ---------------------------------------- */
.compass-bearing{background:var(--cp-plum);color:var(--cp-plum-ink);
  margin:var(--cp-gap) 0 0;padding:.9rem 0;font-weight:750}
.compass-bearing p{margin:0}

/* --- the waypoint, the slip, the foot --------------------------------- */
.compass-map{border:0;width:100%;height:clamp(200px,34vw,310px);display:block}
.compass-post{font-style:normal;margin:0 0 .9rem;line-height:1.55}
.compass-slip{max-width:32rem}
.compass-slip label{display:block;font-weight:750;font-size:.85rem;margin:.7rem 0 .25rem}
.compass-slip input,.compass-slip textarea{width:100%;padding:.58rem .65rem;
  border:1px solid var(--cp-rule);background:#fff;color:var(--cp-ink);font:inherit}
.compass-slip textarea{min-height:7.5rem;resize:vertical}
.compass-slip button{margin-top:1rem;padding:.68rem 1.6rem;border:0;
  background:var(--cp-plum);color:var(--cp-plum-ink);font:inherit;font-weight:800;
  cursor:pointer}
.compass-foot{background:var(--cp-deep);color:var(--cp-deep-ink);
  margin-top:var(--cp-gap);padding:var(--cp-gap) 0 1.3rem}
.compass-foot a{color:#e9b8dc}
.compass-foot__set{display:grid;gap:1.3rem}
.compass-foot h3{font-size:.69rem;text-transform:uppercase;letter-spacing:.15em;
  color:#b09ab0;margin:0 0 .45rem}
.compass-foot ul{list-style:none;margin:0;padding:0;display:grid;gap:.28rem;
  font-size:.92rem}
.compass-marks{display:flex;gap:.7rem;margin:.85rem 0 0}
.compass-marks svg{width:19px;height:19px;fill:#b09ab0}
.compass-marks a:hover svg{fill:var(--cp-deep-ink)}
.compass-foot__fine{margin-top:1.3rem;padding-top:.9rem;
  border-top:1px solid rgba(255,255,255,.14);color:#9c889c;font-size:.83rem}
.compass-onward{list-style:none;margin:0;padding:0;display:grid;gap:.45rem}
.compass-onward a{font-weight:750;text-decoration:none}
.compass-onward a:hover{text-decoration:underline}

/* THE GUTTER, WHICH IS THE WHOLE STRUCTURE, AND IT NEEDS ROOM TO EXIST.

   writing-mode TURNS THE LABEL AND rotate(180deg) MAKES IT READ UPWARD.
   vertical-rl alone runs the text downward, which is the Japanese
   convention and reads as upside down in a Latin script; the pair is the
   standard way to set a vertical label in English and the rotation is not
   optional decoration.

   ⚠ THE RULE IS NOT ON THE LABEL, AND THE FIRST VERSION PUT IT THERE.

   That version set align-self:stretch and height:100% on the rotated
   label and said in this comment that the gutter was as tall as the
   section it labels. Measured: a 49-pixel label beside a 283-pixel
   section. AN EXPLICIT HEIGHT TURNS STRETCH OFF — stretch only applies
   while the cross size is auto — and the 100% then resolved against a row
   the content had already sized, so it came back as the label's own
   height and the rule stopped after a centimetre.

       A COMMENT DESCRIBING BEHAVIOUR THE CSS DOES NOT HAVE IS THE MOST
       EXPENSIVE KIND OF WRONG. Cascade's nth-child note was the same
       mistake three hours earlier.

   So the rule is drawn by a pseudo-element on the hold, absolutely
   positioned from top to bottom — which needs no alignment to agree with
   it — and the label is left to sit at the top of the gutter at its own
   size.

   AND IT IS ON THE HOLD, NOT ON THE CARD. A border on the card would run
   the full height including its bottom margin, so consecutive sections
   would be joined by one unbroken line and the gutter would stop marking
   anything. */
@media (min-width:820px){
  /* ⚠ THE GRID IS ON THE HOLD, NOT ON THE CARD, and the first version had
     it on the card. A card's only child is its hold — the thing that
     centres the content at 66rem and carries the side padding — so a grid
     on the card had exactly one item in it and the gutter never existed.
     The deep variant's background stays on the card, because that is the
     one part that has to be full bleed. */
  .compass-card .compass-hold{display:grid;
    grid-template-columns:var(--cp-gutter) 1fr;
    column-gap:1.4rem;align-items:start}
  .compass-card .compass-hold > *{grid-column:2}
  .compass-card .compass-hold{position:relative}
  .compass-card .compass-hold::before{content:"";position:absolute;
    left:calc(var(--cp-side) + var(--cp-gutter) - 1px);top:0;bottom:0;
    width:1px;background:var(--cp-rule)}
  .compass-card--deep .compass-hold::before{background:#4a3755}
  .compass-card .compass-hold > .compass-mark{grid-column:1;grid-row:1 / -1;
    align-self:start;
    writing-mode:vertical-rl;transform:rotate(180deg);
    margin:0;padding:0;text-align:right}
  /* ⚠ THE DIVIDER LINES UP WITH THE READING, NOT WITH THE GUTTER. The
     bearing is outside the grid on purpose — it is a line across the
     chart rather than a section of it — but its text was landing at 147
     while every heading on the page started at 211, which reads as a
     band that missed rather than as a decision. */
  .compass-bearing .compass-hold{padding-left:calc(var(--cp-side)
    + var(--cp-gutter) + 1.4rem)}
  .compass-points{grid-template-columns:repeat(2,1fr);gap:.55rem}
  .compass-foot__set{grid-template-columns:2fr 1fr 1fr}
  .compass-onward{grid-auto-flow:column;justify-content:start;gap:2rem}
}
`,
};

/* LATTICE — the fifteenth structure, and the first with no gaps in it.
 *
 * WHAT IT IS. The page is one woven sheet. Every section is a cell in a
 * modular grid, cells butt against each other, and the only thing between
 * them is a hairline they share. Some cells take the full width, some sit
 * two to a row — so the page reads as a weave rather than a stack.
 *
 * ⚠ THE PROPERTY THAT MAKES IT A FIFTEENTH LAYOUT IS THE ABSENCE OF
 * SOMETHING. Fourteen structures separate their blocks with space: bands
 * with padding between them, cards with margins, tiles with a gap, panels
 * that overlap a gap. Every one of them, however it arranges the blocks,
 * puts air between them.
 *
 *     THIS ONE PUTS A LINE. The rules are the gaps, and the page is a
 *     drawn grid rather than a column of objects on a background.
 *
 * AND THE OTHER FOURTEEN ARE NOT THIS — checked rather than assumed:
 *
 *   ledger, beacon, anvil, quarry   bands with air between them
 *   harbor                          a fixed rail beside the reading
 *   atlas                           headings in a full left column
 *   orchard                         alternating sides, a zigzag
 *   forge                           bands whose unit is the band
 *   lantern                         panels stepping over a photograph
 *   meridian                        a narrow centred column, sides empty
 *   kiln                            a bond: blocks with mortar between
 *   pennant                         a masthead over two columns
 *   cascade                         a stair of overlapping panels
 *   compass                         sideways labels in a narrow gutter
 *
 * KILN IS THE CLOSE ONE AND THE DIFFERENCE IS THE MORTAR. Its blocks are
 * laid in rows with a gap between them, which is what a bond looks like.
 * Here there is no gap at all: the cells touch, and a single hairline
 * belongs to both of them.
 *
 * HOW THE RULES ARE DRAWN, AND WHY IT IS NOT border-collapse. That only
 * exists for tables. In a grid, two neighbouring cells each drawing a
 * border give a two-pixel line where they meet and a one-pixel line at the
 * edge — a lattice with thick seams and thin edges, which looks like a
 * rendering fault rather than a design.
 *
 *     EVERY CELL DRAWS ITS TOP AND ITS LEFT. The sheet draws its own
 *     right and bottom. Each line then belongs to exactly one element
 *     and every line in the page is the same weight.
 *
 * MOBILE FIRST, AND THE WEAVE IS THE DESKTOP IDEA. Two cells to a row on a
 * 390px screen is two columns of about 170px, which is eight words a line.
 * Below 800px every cell is full width and the lattice is a ladder — still
 * gapless, still hairlines, one column.
 *
 * NO NEW TAG, AND THAT IS SAID OUT LOUD. After fourteen structures the
 * unused elements are mark, data, q and blockquote; q and blockquote need
 * a quotation this product will not invent, and mark and data have no job
 * on a trade page. What this structure claims instead is a markup
 * PROPERTY: every cell is a labelled region, which is a solution to its
 * own problem rather than a tag gone looking for one — in a gapless grid
 * the boundaries are drawn, so without a name each region is invisible to
 * anybody not looking at the screen.
 *
 * AND THE CLASS VOCABULARY IS A WEAVER'S: sheet, weave, warp, weft, cell,
 * mesh, selvage, shuttle, batten, thread.
 *
 * THE ACCENT IS A CLEAR MID-BLUE, #1f5fbf, which carries white at 6.1:1.
 * Beacon's navy is a dark SURFACE at #1e3a5f; this is a bright accent, and
 * the two are no more the same colour than Forge's ember and Kiln's
 * terracotta are.
 *
 * NO BACKTICKS IN ANY COMMENT INSIDE THIS TEMPLATE LITERAL. One ends the
 * string early; eight times in this project now.
 */
const LATTICE = {
  key: 'lattice',
  label: 'Lattice',
  prefix: 'lattice-',
  css: `:root{
  --lt-ink:#1a1d21; --lt-soft:#5d646d; --lt-rule:#d4d8dd; --lt-page:#f7f8f9;
  --lt-cell:#ffffff;
  --lt-deep:#1b2733; --lt-deep-ink:#eef3f8;
  --lt-blue:#1f5fbf; --lt-blue-ink:#ffffff;
  --lt-side:clamp(1.1rem,5vw,2.2rem);
  --lt-pad:clamp(1.1rem,3vw,1.7rem);
  --lt-hold:68rem;
  --lt-face:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--lt-page);color:var(--lt-ink);
  font:16.5px/1.65 var(--lt-face);-webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.16;letter-spacing:-.02em}
h1{font-size:clamp(1.85rem,4.8vw,2.9rem);font-weight:800;overflow-wrap:break-word}
h2{font-size:clamp(1.1rem,2.2vw,1.38rem);font-weight:750}
h3{font-size:.98rem;font-weight:750}
p{margin:0 0 .85rem}
a{color:var(--lt-blue)}
img{max-width:100%;display:block}
.lattice-skip{position:absolute;left:-9999px}
.lattice-skip:focus{left:1rem;top:1rem;background:var(--lt-blue);
  color:var(--lt-blue-ink);padding:.6rem 1rem;z-index:99}

.lattice-hold{max-width:var(--lt-hold);margin:0 auto;padding:0 var(--lt-side)}

/* --- the selvage: the header ----------------------------------------- */
.lattice-selvage{background:var(--lt-deep);color:var(--lt-deep-ink)}
.lattice-selvage a{color:inherit;text-decoration:none}
.lattice-selvage__line{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:.8rem;padding-bottom:.8rem}
.lattice-knot{display:inline-flex;align-items:center;min-width:0;font-weight:800}
.lattice-knot img{max-height:40px;width:auto}
.lattice-shuttle{font-weight:750;white-space:nowrap;text-align:right;line-height:1.25}
.lattice-shuttle span{display:block;font-size:.66rem;font-weight:600;opacity:.75;
  text-transform:uppercase;letter-spacing:.12em}
.lattice-thread{border-top:1px solid rgba(255,255,255,.14)}
.lattice-thread ul{display:flex;flex-wrap:wrap;gap:0 1.1rem;margin:0;
  padding:.5rem 0;list-style:none;font-size:.89rem}
.lattice-thread a{opacity:.8;display:inline-block;padding:.18rem 0}
.lattice-thread a[aria-current=page]{opacity:1;box-shadow:inset 0 -2px 0 #7fb0f5}

/* --- the batten: the page heading ------------------------------------ */
.lattice-batten{padding:var(--lt-pad) 0 1rem}
.lattice-batten p{font-size:1.04rem;color:var(--lt-soft);margin:.8rem 0 0;
  max-width:40rem}

/* --- the warp: the photograph ---------------------------------------- */
.lattice-warp{margin:0}
.lattice-warp img{width:100%;height:clamp(190px,32vw,330px);object-fit:cover}

/* --- the sheet: the woven grid everything sits in --------------------- */
/* ⚠ THE SHEET DRAWS THE RIGHT AND THE BOTTOM, EVERY CELL DRAWS THE TOP
   AND THE LEFT. That split is the whole trick and it is not arbitrary: if
   both neighbours drew a border, every internal line would be two pixels
   and every edge line one, which reads as a rendering fault. This way each
   line in the page belongs to exactly one element and they are all the
   same weight. */
.lattice-sheet{background:var(--lt-cell);
  border-right:1px solid var(--lt-rule);border-bottom:1px solid var(--lt-rule);
  display:grid;grid-template-columns:1fr}
.lattice-cell{border-top:1px solid var(--lt-rule);
  border-left:1px solid var(--lt-rule);padding:var(--lt-pad);min-width:0}
/* A PLATE IS A CELL WITH NO PADDING — the photograph fills its square of
   the weave to the hairlines. The image is told to cover the cell's whole
   height so a short picture beside a tall heading does not leave a white
   band under itself. */
.lattice-cell--plate{padding:0;display:flex}
.lattice-cell--plate figure{margin:0;width:100%}
.lattice-cell--plate img{width:100%;height:100%;min-height:200px;object-fit:cover}
.lattice-cell--deep{background:var(--lt-deep);color:var(--lt-deep-ink);
  border-color:#33414f}
.lattice-cell--deep a{color:#9cc4f7}
.lattice-cell--deep .lattice-mesh li{border-color:#33414f}
.lattice-cell h2{margin:0 0 .75rem}
.lattice-tag{display:block;font-size:.68rem;font-weight:800;
  text-transform:uppercase;letter-spacing:.15em;color:var(--lt-blue);
  margin:0 0 .3rem}
.lattice-cell--deep .lattice-tag{color:#9cc4f7}
.lattice-open{font-size:1.04rem}
.lattice-note{color:var(--lt-soft);margin:0 0 .9rem;max-width:40rem}
.lattice-cell--deep .lattice-note{color:#aebdcc}
/* THE MODEL'S OWN SUB-HEADINGS, which stay in the cell with their text. */
.lattice-part{margin:1.5rem 0 .45rem}

/* --- the mesh: the services, cells inside a cell ---------------------- */
/* THE SAME MOVE ONE LEVEL DOWN. The services are a lattice of their own,
   drawn the same way: each item its top and left, the list its right and
   bottom. A structure whose one idea appears once is a decoration on a
   stack of bands. */
.lattice-mesh{list-style:none;margin:0;padding:0;display:grid;
  grid-template-columns:1fr;
  border-right:1px solid var(--lt-rule);border-bottom:1px solid var(--lt-rule)}
.lattice-mesh li{border-top:1px solid var(--lt-rule);
  border-left:1px solid var(--lt-rule);padding:.8rem .9rem;min-width:0}
.lattice-mesh h3{margin:0;overflow-wrap:break-word}
.lattice-mesh a{text-decoration:none}
.lattice-mesh a:hover{text-decoration:underline}
.lattice-mesh p{margin:.2rem 0 0;font-size:.89rem;color:var(--lt-soft)}
.lattice-cell--deep .lattice-mesh{border-color:#33414f}
.lattice-cell--deep .lattice-mesh p{color:#aebdcc}

/* --- the hours, the map, the form, the foot --------------------------- */
.lattice-hours{width:100%;max-width:30rem;border-collapse:collapse;font-size:.92rem}
.lattice-hours th,.lattice-hours td{padding:.34rem 0;text-align:left;
  border-bottom:1px solid var(--lt-rule)}
.lattice-hours td{text-align:right;font-variant-numeric:tabular-nums}
.lattice-hours th{font-weight:750}
.lattice-hours__note{margin:.7rem 0 0;color:var(--lt-soft);font-size:.85rem;
  max-width:30rem}
.lattice-map{border:0;width:100%;height:clamp(200px,30vw,280px);display:block}
.lattice-post{font-style:normal;margin:0 0 .85rem;line-height:1.55}
.lattice-form{max-width:32rem}
.lattice-form label{display:block;font-weight:750;font-size:.85rem;margin:.7rem 0 .25rem}
.lattice-form input,.lattice-form textarea{width:100%;padding:.56rem .65rem;
  border:1px solid var(--lt-rule);background:#fff;color:var(--lt-ink);font:inherit}
.lattice-form textarea{min-height:7.5rem;resize:vertical}
.lattice-form button{margin-top:1rem;padding:.66rem 1.6rem;border:0;
  background:var(--lt-blue);color:var(--lt-blue-ink);font:inherit;font-weight:800;
  cursor:pointer}
.lattice-foot{background:var(--lt-deep);color:var(--lt-deep-ink);
  margin-top:var(--lt-pad);padding:var(--lt-pad) 0 1.3rem}
.lattice-foot a{color:#9cc4f7}
.lattice-foot__set{display:grid;gap:1.3rem}
.lattice-foot h3{font-size:.68rem;text-transform:uppercase;letter-spacing:.15em;
  color:#93a6b8;margin:0 0 .45rem}
.lattice-foot ul{list-style:none;margin:0;padding:0;display:grid;gap:.28rem;
  font-size:.92rem}
.lattice-marks{display:flex;gap:.7rem;margin:.85rem 0 0}
.lattice-marks svg{width:19px;height:19px;fill:#93a6b8}
.lattice-marks a:hover svg{fill:var(--lt-deep-ink)}
.lattice-foot__fine{margin-top:1.3rem;padding-top:.9rem;
  border-top:1px solid rgba(255,255,255,.14);color:#8698aa;font-size:.83rem}
.lattice-onward{list-style:none;margin:0;padding:0;display:grid;gap:.45rem}
.lattice-onward a{font-weight:750;text-decoration:none}
.lattice-onward a:hover{text-decoration:underline}

/* --- the weft: the divider ------------------------------------------- */
/* A CELL LIKE ANY OTHER, in the blue, spanning the full width. It is part
   of the weave rather than a band laid across it, because a full-bleed
   band would be the one thing on this page with no line round it. */
.lattice-weft{border-top:1px solid var(--lt-rule);
  border-left:1px solid var(--lt-rule);
  background:var(--lt-blue);color:var(--lt-blue-ink);
  padding:.85rem var(--lt-pad);font-weight:750}
.lattice-weft p{margin:0}

/* THE WEAVE, AND IT NEEDS ROOM TO BE ONE.
   Two cells to a row on a 390px screen is two columns of about 170px,
   which is eight words a line. Below this width every cell is full width
   and the lattice is a ladder — still gapless, still hairlines, one
   column. That is the order Quarry set and nine structures since have
   followed.

   THE SPANS ARE WHAT MAKE IT A WEAVE RATHER THAN A TABLE. Prose takes the
   whole width because a column of 33rem is a measure and half of one is a
   newspaper; the short cells pair up. */
@media (min-width:800px){
  .lattice-sheet{grid-template-columns:1fr 1fr}
  .lattice-cell--wide,.lattice-weft{grid-column:1 / -1}
  .lattice-mesh{grid-template-columns:1fr 1fr}
  .lattice-foot__set{grid-template-columns:2fr 1fr 1fr}
  .lattice-onward{grid-auto-flow:column;justify-content:start;gap:2rem}
}
`,
};

/* TIDELINE — the sixteenth structure, and the first whose content hangs
 * from the bottom.
 *
 * WHAT IT IS. Every section is a block with room above it and a heavy rule
 * across the foot of it, and the content sits ON that rule rather than
 * starting at the top of the block. The page is a series of tide marks:
 * air, then a line with writing resting on it, then air again.
 *
 * ⚠ THE PROPERTY THAT MAKES IT A SIXTEENTH LAYOUT IS WHICH EDGE THE TEXT
 * IS ATTACHED TO. Fifteen structures are top-aligned, every one of them,
 * however the blocks are arranged: a band fills downward, a card fills
 * downward, a cell fills downward, a step fills downward. Short sections
 * leave their space at the BOTTOM.
 *
 *     HERE THEY LEAVE IT AT THE TOP. A section with two lines in it sits
 *     on the rule with a hand's width of nothing above, which is what a
 *     tide mark looks like and what nothing else here does.
 *
 * AND THE OTHER FIFTEEN ARE NOT THIS — checked rather than assumed:
 *
 *   ledger, beacon, anvil, quarry   bands, filled from the top
 *   harbor                          a fixed rail beside the reading
 *   atlas                           headings in a full left column
 *   orchard                         alternating sides, a zigzag
 *   forge                           bands whose unit is the band
 *   lantern                         panels stepping over a photograph
 *   meridian                        a narrow centred column
 *   kiln                            a bond, blocks with mortar between
 *   pennant                         a masthead over two columns
 *   cascade                         a stair of overlapping panels
 *   compass                         sideways labels in a narrow gutter
 *   lattice                         a gapless drawn grid
 *
 * THE MIN-HEIGHT IS WHAT MAKES THE AIR, AND IT IS MODEST ON PURPOSE. Tall
 * enough that a short section is visibly held down, small enough that a
 * long one simply grows past it and the rule still lands under the last
 * line. A full viewport height per section would be a slide deck.
 *
 * MOBILE FIRST, AND THE BOTTOM ALIGNMENT SURVIVES IT. The min-height
 * shrinks and the rule thins, but the content still sits on the line —
 * this is the one property that is not a wide-screen idea, because it
 * costs nothing on a phone and it is the whole structure.
 *
 * NO NEW TAG. After fifteen structures the unused elements are mark, data,
 * q and blockquote; q and blockquote need a quotation this product will
 * not invent, and mark and data have no job on a trade page. Pennant
 * claimed three and one was an alibi. This one varies the ARRANGEMENT and
 * says so, which is the honest reading of the instruction.
 *
 * AND THE CLASS VOCABULARY IS A SHORE'S: shore, mark, reach, catch, drift,
 * swell, slack, ebb, strand, wrack.
 *
 * THE ACCENT IS AN INDIGO, #3b3f9e, which carries white at 8.8:1 and which
 * no other structure has: the blues in the set are Beacon's dark navy
 * surface and Lattice's bright mid-blue, and this is neither.
 *
 * NO BACKTICKS IN ANY COMMENT INSIDE THIS TEMPLATE LITERAL. One ends the
 * string early; eight times in this project now.
 */
const TIDELINE = {
  key: 'tideline',
  label: 'Tideline',
  prefix: 'tideline-',
  css: `:root{
  --td-ink:#1b1d26; --td-soft:#5c6070; --td-rule:#d5d7e2; --td-page:#f6f6fa;
  --td-deep:#1f2238; --td-deep-ink:#ecedf8;
  --td-indigo:#3b3f9e; --td-indigo-ink:#ffffff;
  --td-side:clamp(1.1rem,5vw,2.2rem);
  --td-hold:66rem;
  /* HOW MUCH AIR A SHORT SECTION IS HELD DOWN BY. At 0 the whole
     structure is a stack of bands. */
  --td-reach:9rem;
  /* THE TIDE MARK ITSELF. */
  --td-mark:3px;
  --td-face:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--td-page);color:var(--td-ink);
  font:16.5px/1.64 var(--td-face);-webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.15;letter-spacing:-.02em}
h1{font-size:clamp(1.9rem,5vw,3rem);font-weight:800;overflow-wrap:break-word}
h2{font-size:clamp(1.1rem,2.2vw,1.4rem);font-weight:750}
h3{font-size:.98rem;font-weight:750}
p{margin:0 0 .85rem}
a{color:var(--td-indigo)}
img{max-width:100%;display:block}
.tideline-skip{position:absolute;left:-9999px}
.tideline-skip:focus{left:1rem;top:1rem;background:var(--td-indigo);
  color:var(--td-indigo-ink);padding:.6rem 1rem;z-index:99}

.tideline-hold{max-width:var(--td-hold);margin:0 auto;padding:0 var(--td-side)}
/* ⚠ width:100% IS NOT REDUNDANT HERE, AND THE PAGE WAS RAGGED WITHOUT IT.
   The swell and every mark are flex columns, and the hold is their single
   item. AN AUTO MARGIN ON THE CROSS AXIS CANCELS STRETCH: a flex item
   with margin:0 auto is sized to fit its content and centred, so instead
   of one column down the page the holds came out 1056, 994, 512 and 397
   pixels wide, each centred on its own section. Four different left
   edges, which is what the screenshot showed and what no amount of
   looking would have explained.

       THE RULE THAT CENTRES A BLOCK IS THE RULE THAT STOPS A FLEX
       ITEM FILLING ITS LINE.

   width:100% gives the auto margins no free space to absorb, so the hold
   is full width, max-width caps it, and the margins centre it exactly as
   they do everywhere else. */
.tideline-swell > .tideline-hold,
.tideline-mark > .tideline-hold{width:100%}

/* --- the strand: the header ------------------------------------------ */
.tideline-strand{background:var(--td-deep);color:var(--td-deep-ink)}
.tideline-strand a{color:inherit;text-decoration:none}
.tideline-strand__line{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:.8rem;padding-bottom:.8rem}
.tideline-wrack{display:inline-flex;align-items:center;min-width:0;font-weight:800}
.tideline-wrack img{max-height:40px;width:auto}
.tideline-hail{font-weight:750;white-space:nowrap;text-align:right;line-height:1.25}
.tideline-hail span{display:block;font-size:.66rem;font-weight:600;opacity:.75;
  text-transform:uppercase;letter-spacing:.12em}
.tideline-drift{border-top:1px solid rgba(255,255,255,.14)}
.tideline-drift ul{display:flex;flex-wrap:wrap;gap:0 1.1rem;margin:0;
  padding:.5rem 0;list-style:none;font-size:.89rem}
.tideline-drift a{opacity:.8;display:inline-block;padding:.18rem 0}
.tideline-drift a[aria-current=page]{opacity:1;box-shadow:inset 0 -2px 0 #a3a7ef}

/* --- the swell: the page heading -------------------------------------- */
/* THE H1 SITS ON A MARK TOO, because it is the first thing the tide left
   and setting it apart from the rule would make the structure start one
   section late. */
.tideline-swell{display:flex;flex-direction:column;justify-content:flex-end;
  min-height:var(--td-reach);padding:clamp(2.4rem,6vw,4.5rem) 0 1.1rem;
  border-bottom:var(--td-mark) solid var(--td-ink)}
.tideline-swell p{font-size:1.04rem;color:var(--td-soft);margin:.8rem 0 0;
  max-width:40rem}

/* --- the shallows: the photograph ------------------------------------ */
.tideline-shallows{margin:0}
.tideline-shallows img{width:100%;height:clamp(190px,30vw,300px);object-fit:cover}

/* --- a mark: one section, resting on its line ------------------------- */
/* ⚠ TWO MECHANISMS, AND THE FIRST DRAFT SHIPPED ONLY THE ONE THAT NEVER
   FIRES. It set min-height:12rem with justify-content:flex-end and this
   comment called the flex "the whole structure". MEASURED: every section
   on the home page came out 348 to 437 pixels tall, so not one of them
   was ever shorter than the 192 the min-height asked for, and flex-end
   had nothing to push. The air above was the 2.2rem of padding and
   nothing else — Ledger with a thicker rule.

       A PROPERTY THAT ONLY APPEARS WHEN A SECTION IS SHORT, ON A PAGE
       WHERE NO SECTION IS EVER SHORT, IS NOT A PROPERTY.

   So the asymmetry is now explicit and large: five times as much padding
   above as below, which is what puts the air there on an ordinary page
   and is the thing a reader actually sees.

   AND THE FLEX STAYS, because it is not decoration either. A 404, a short
   legal section or a trade with one thin paragraph DOES fall under the
   min-height, and on those pages flex-end is the only thing holding the
   writing down on its rule. Two mechanisms, two cases, both named. */
.tideline-mark{display:flex;flex-direction:column;justify-content:flex-end;
  min-height:var(--td-reach);padding:clamp(3rem,7vw,6rem) 0 1.1rem;
  border-bottom:var(--td-mark) solid var(--td-rule)}
.tideline-mark--ink{border-bottom-color:var(--td-ink)}
.tideline-mark--deep{background:var(--td-deep);color:var(--td-deep-ink);
  border-bottom-color:var(--td-indigo)}
.tideline-mark--deep a{color:#a3a7ef}
.tideline-mark--deep .tideline-tag{color:#a3a7ef}
.tideline-mark--deep .tideline-aside{color:#b9bcd8}
.tideline-tag{display:block;font-size:.68rem;font-weight:800;
  text-transform:uppercase;letter-spacing:.15em;color:var(--td-indigo);
  margin:0 0 .3rem}
.tideline-mark h2{margin:0 0 .7rem}
.tideline-open{font-size:1.04rem}
.tideline-aside{color:var(--td-soft);margin:0 0 .9rem;max-width:40rem}
.tideline-part{margin:1.5rem 0 .45rem}
/* THE LAST PARAGRAPH SITS ON THE LINE. A trailing margin under the final
   block would float the writing a few pixels above its own rule, which is
   the one thing this structure cannot afford. */
.tideline-mark > :last-child{margin-bottom:0}

/* --- the catch: the services ----------------------------------------- */
/* EACH ONE ON A LINE OF ITS OWN, which is the page's move at one tenth the
   size: a name and a line of text resting on a rule. */
.tideline-catch{list-style:none;margin:0;padding:0;display:grid;gap:0}
/* THE SERVICES ARE THE ONE PLACE THE FLEX FIRES ON EVERY PAGE. A name
   and one line is genuinely shorter than 4.6rem, so each service really
   does sit down on its own rule with air above it — the page's move at
   one tenth the size, and the only place it can be seen working. */
.tideline-catch li{display:flex;flex-direction:column;justify-content:flex-end;
  min-height:4.6rem;padding:1.5rem 0 .5rem;
  border-bottom:1px solid var(--td-rule)}
.tideline-mark--deep .tideline-catch li{border-bottom-color:#3a3e5c}
.tideline-catch h3{margin:0;overflow-wrap:break-word}
.tideline-catch a{text-decoration:none}
.tideline-catch a:hover{text-decoration:underline}
.tideline-catch p{margin:.15rem 0 0;font-size:.89rem;color:var(--td-soft)}
.tideline-mark--deep .tideline-catch p{color:#b9bcd8}

/* --- the hours, the map, the form, the foot --------------------------- */
.tideline-hours{width:100%;max-width:30rem;border-collapse:collapse;font-size:.92rem}
.tideline-hours th,.tideline-hours td{padding:.34rem 0;text-align:left;
  border-bottom:1px solid var(--td-rule)}
.tideline-hours td{text-align:right;font-variant-numeric:tabular-nums}
.tideline-hours th{font-weight:750}
.tideline-hours__note{margin:.7rem 0 0;color:var(--td-soft);font-size:.85rem;
  max-width:30rem}
.tideline-map{border:0;width:100%;height:clamp(200px,30vw,280px);display:block}
.tideline-post{font-style:normal;margin:0 0 .85rem;line-height:1.55}
.tideline-form{max-width:32rem}
.tideline-form label{display:block;font-weight:750;font-size:.85rem;margin:.7rem 0 .25rem}
.tideline-form input,.tideline-form textarea{width:100%;padding:.56rem .65rem;
  border:1px solid var(--td-rule);background:#fff;color:var(--td-ink);font:inherit}
.tideline-form textarea{min-height:7.5rem;resize:vertical}
.tideline-form button{margin-top:1rem;padding:.66rem 1.6rem;border:0;
  background:var(--td-indigo);color:var(--td-indigo-ink);font:inherit;font-weight:800;
  cursor:pointer}
.tideline-foot{background:var(--td-deep);color:var(--td-deep-ink);
  margin-top:2rem;padding:1.6rem 0 1.3rem}
.tideline-foot a{color:#a3a7ef}
.tideline-foot__set{display:grid;gap:1.3rem}
.tideline-foot h3{font-size:.68rem;text-transform:uppercase;letter-spacing:.15em;
  color:#9a9ec4;margin:0 0 .45rem}
.tideline-foot ul{list-style:none;margin:0;padding:0;display:grid;gap:.28rem;
  font-size:.92rem}
.tideline-marks{display:flex;gap:.7rem;margin:.85rem 0 0}
.tideline-marks svg{width:19px;height:19px;fill:#9a9ec4}
.tideline-marks a:hover svg{fill:var(--td-deep-ink)}
.tideline-foot__fine{margin-top:1.3rem;padding-top:.9rem;
  border-top:1px solid rgba(255,255,255,.14);color:#8d91b4;font-size:.83rem}
.tideline-onward{list-style:none;margin:0;padding:0;display:grid;gap:.45rem}
.tideline-onward a{font-weight:750;text-decoration:none}
.tideline-onward a:hover{text-decoration:underline}

/* --- the slack: the divider ------------------------------------------ */
/* NO MARK UNDER IT. The divider is the one thing on the page the tide did
   not leave: a band in the indigo with no rule of its own, which is what
   makes the marks either side of it read as marks. */
.tideline-slack{background:var(--td-indigo);color:var(--td-indigo-ink);
  padding:.9rem 0;font-weight:750}
.tideline-slack p{margin:0}

/* THE REACH GROWS WHERE THERE IS ROOM. More air above a short section on a
   wide screen, because the same 9rem that looks like a held breath at
   1200px looks like a mistake at 390px where the text is three times as
   tall. The rule thickens with it. */
@media (min-width:760px){
  :root{--td-reach:12rem;--td-mark:4px}
  .tideline-catch{grid-template-columns:1fr 1fr;column-gap:2rem}
  .tideline-foot__set{grid-template-columns:2fr 1fr 1fr}
  .tideline-onward{grid-auto-flow:column;justify-content:start;gap:2rem}
}
`,
};

/* GRANARY — the seventeenth structure, and the only symmetrical one.
 *
 * WHAT IT IS. Everything is centred on one axis, and the width of the
 * column CHANGES from section to section: wide for the services, narrower
 * for the reading, narrower again for the hours, narrowest for the
 * dividers. The page has a silhouette — it swells and pinches down the
 * middle like the building it is named after.
 *
 * ⚠ TWO PROPERTIES, AND NEITHER IS ENOUGH ON ITS OWN.
 *
 *   symmetry  Sixteen structures are left-aligned. Every one of them,
 *             whatever the arrangement: a band's text starts at the left,
 *             a card's does, a cell's does, a stair's does. This is the
 *             only one where the axis is the middle.
 *   silhouette  Every other structure has ONE measure, set once and used
 *             everywhere (or a fixed rail beside it). Here the measure is
 *             a property of the section.
 *
 * MERIDIAN IS THE CLOSE ONE AND SYMMETRY ALONE WOULD NOT HAVE BEEN
 * ENOUGH TO SEPARATE THEM. Meridian is a narrow centred COLUMN with the
 * sides left empty — but its text is left-aligned and its measure never
 * changes. A centred Meridian with the same width everywhere would be
 * Meridian with the text moved, which is a style and not a structure.
 *
 *     THE WIDTH HAS TO VARY OR THE SHAPE IS JUST AN ALIGNMENT.
 *
 * AND THE PROSE IS CENTRED TOO, WHICH IS A REAL COST AND IS PAID ON
 * PURPOSE. Centred paragraphs are measurably slower to read than ragged
 * ones, because the eye has to find a new starting point on every line.
 * That is why the reading measure here is the NARROWEST of the prose
 * widths in the whole set: at 34rem a line is about nine words, and the
 * next line starts within a few characters of where the last one ended.
 *
 *     A CENTRED PAGE WITH A LONG MEASURE IS UNREADABLE. A CENTRED PAGE
 *     WITH A SHORT ONE IS A POSTER. The width is not a preference here,
 *     it is what makes the alignment survivable.
 *
 * MOBILE FIRST, AND THE SILHOUETTE IS THE PART THAT GOES. Below 760px
 * every width collapses to the same thing — there is nothing to vary
 * between when the screen is narrower than the narrowest of them. The
 * centring stays, because centring costs nothing at any width.
 *
 * NO NEW TAG. After sixteen structures the unused elements are mark, data,
 * q and blockquote; q and blockquote need a quotation this product will
 * not invent, and mark and data have no job on a trade page.
 *
 * AND THE CLASS VOCABULARY IS A GRANARY'S: floor, bay, bin, sack, loft,
 * chute, beam, gate, sill, yardstick.
 *
 * THE ACCENT IS A BURGUNDY, #6d1f36, which carries white at 11:1. The reds
 * in the set are Pennant's bright flag red and Kiln's terracotta; a dark
 * wine red is neither.
 *
 * NO BACKTICKS IN ANY COMMENT INSIDE THIS TEMPLATE LITERAL. One ends the
 * string early; eight times in this project now.
 */
const GRANARY = {
  key: 'granary',
  label: 'Granary',
  prefix: 'granary-',
  css: `:root{
  --gr-ink:#22201e; --gr-soft:#6a635c; --gr-rule:#ddd6cd; --gr-page:#f7f5f2;
  --gr-deep:#2b2422; --gr-deep-ink:#f6efe9;
  --gr-wine:#6d1f36; --gr-wine-ink:#ffffff;
  --gr-side:clamp(1.1rem,5vw,2.2rem);
  --gr-gap:clamp(1.8rem,4vw,3rem);
  /* THE FOUR WIDTHS. The silhouette is these numbers; set them all equal
     and the structure is a centred stack. */
  --gr-wide:56rem;
  --gr-read:34rem;
  --gr-list:40rem;
  --gr-pinch:26rem;
  --gr-face:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--gr-page);color:var(--gr-ink);
  font:16.5px/1.68 var(--gr-face);-webkit-font-smoothing:antialiased;
  /* THE AXIS. Everything inherits it; the few things that must not are
     named below and say why. */
  text-align:center}
h1,h2,h3{margin:0;line-height:1.16;letter-spacing:-.02em}
h1{font-size:clamp(1.8rem,4.6vw,2.8rem);font-weight:800;overflow-wrap:break-word}
h2{font-size:clamp(1.1rem,2.2vw,1.38rem);font-weight:750}
h3{font-size:.98rem;font-weight:750}
p{margin:0 0 .85rem}
a{color:var(--gr-wine)}
img{max-width:100%;display:block}
.granary-skip{position:absolute;left:-9999px}
.granary-skip:focus{left:1rem;top:1rem;background:var(--gr-wine);
  color:var(--gr-wine-ink);padding:.6rem 1rem;z-index:99}

/* --- the four measures ----------------------------------------------- */
/* ONE CLASS PER WIDTH, NAMED FOR WHAT IT HOLDS RATHER THAN HOW WIDE IT
   IS. .granary-bay--34 would have to be renamed the day the number
   changes, which is the day somebody decides not to. */
.granary-bay{margin:0 auto;padding:0 var(--gr-side);max-width:var(--gr-read)}
.granary-bay--wide{max-width:var(--gr-wide)}
.granary-bay--list{max-width:var(--gr-list)}
.granary-bay--pinch{max-width:var(--gr-pinch)}

/* --- the gate: the header -------------------------------------------- */
.granary-gate{background:var(--gr-deep);color:var(--gr-deep-ink)}
.granary-gate a{color:inherit;text-decoration:none}
/* ⚠ THE HEADER IS THE ONE PLACE THE AXIS IS WRONG. A logo centred over a
   phone number centred under it is a wedding invitation, and the two
   things a visitor reaches for are then both in the middle of the screen
   instead of at the two corners their thumbs are nearest. */
.granary-gate__line{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:.8rem;padding-bottom:.8rem;text-align:left}
.granary-sill{display:inline-flex;align-items:center;min-width:0;font-weight:800}
.granary-sill img{max-height:40px;width:auto}
.granary-chute{font-weight:750;white-space:nowrap;text-align:right;line-height:1.25}
.granary-chute span{display:block;font-size:.66rem;font-weight:600;opacity:.75;
  text-transform:uppercase;letter-spacing:.12em}
.granary-beam{border-top:1px solid rgba(255,255,255,.14)}
.granary-beam ul{display:flex;flex-wrap:wrap;justify-content:center;gap:0 1.1rem;
  margin:0;padding:.5rem 0;list-style:none;font-size:.89rem}
.granary-beam a{opacity:.8;display:inline-block;padding:.18rem 0}
.granary-beam a[aria-current=page]{opacity:1;box-shadow:inset 0 -2px 0 #d79aae}

/* --- the loft: the page heading --------------------------------------- */
.granary-loft{padding:var(--gr-gap) 0 1.1rem}
.granary-loft p{font-size:1.04rem;color:var(--gr-soft);margin:.8rem auto 0;
  max-width:34rem}

/* --- the floor: the photograph ---------------------------------------- */
.granary-floor{margin:0}
.granary-floor img{width:100%;height:clamp(190px,30vw,300px);object-fit:cover}

/* --- a bay: one section ----------------------------------------------- */
.granary-section{padding:var(--gr-gap) 0 0}
.granary-section--deep{background:var(--gr-deep);color:var(--gr-deep-ink);
  padding-bottom:var(--gr-gap);margin-top:var(--gr-gap)}
.granary-section--deep a{color:#e8b3c4}
.granary-section--deep .granary-tag{color:#e8b3c4}
.granary-section--deep .granary-aside{color:#cfc2bb}
.granary-tag{display:block;font-size:.68rem;font-weight:800;
  text-transform:uppercase;letter-spacing:.16em;color:var(--gr-wine);
  margin:0 0 .3rem}
.granary-section h2{margin:0 0 .8rem}
.granary-open{font-size:1.04rem}
.granary-aside{color:var(--gr-soft);margin:0 auto .9rem}
.granary-part{margin:1.6rem 0 .45rem}
/* THE RULE UNDER A HEADING IS CENTRED TOO, which a border cannot be. A
   short centred element with a background is the only way to draw a line
   that is narrower than the thing it sits under. */
.granary-yardstick{width:3rem;height:2px;background:var(--gr-wine);
  margin:0 auto 1.1rem}
.granary-section--deep .granary-yardstick{background:#e8b3c4}

/* --- the bins: the services ------------------------------------------- */
.granary-bins{list-style:none;margin:0;padding:0;display:grid;gap:.7rem}
.granary-bin{border:1px solid var(--gr-rule);background:#fff;padding:1rem .9rem}
.granary-section--deep .granary-bin{background:#372e2b;border-color:#4b3e3a}
.granary-bin h3{margin:0;overflow-wrap:break-word}
.granary-bin a{text-decoration:none}
.granary-bin a:hover{text-decoration:underline}
.granary-bin p{margin:.25rem 0 0;font-size:.89rem;color:var(--gr-soft)}
.granary-section--deep .granary-bin p{color:#cfc2bb}

/* --- the hours, the map, the form, the foot --------------------------- */
/* ⚠ THE TABLE IS THE SECOND PLACE THE AXIS IS WRONG, and for a reason
   that is not taste. A day on the left and a time on the right is a pair
   the eye reads across; centring both columns puts a ragged gap of
   different width on every row and the pairing stops being visible. */
.granary-hours{width:100%;max-width:26rem;margin:0 auto;border-collapse:collapse;
  font-size:.92rem;text-align:left}
.granary-hours th,.granary-hours td{padding:.34rem 0;
  border-bottom:1px solid var(--gr-rule)}
.granary-hours td{text-align:right;font-variant-numeric:tabular-nums}
.granary-hours th{font-weight:750}
.granary-hours__note{margin:.7rem auto 0;color:var(--gr-soft);font-size:.85rem;
  max-width:26rem}
.granary-map{border:0;width:100%;height:clamp(200px,30vw,280px);display:block}
.granary-post{font-style:normal;margin:0 0 .85rem;line-height:1.55}
/* AND THE THIRD IS THE FORM. A label centred over a full-width field
   floats in the middle of nothing, and the eye cannot tell which field it
   belongs to. */
.granary-form{max-width:30rem;margin:0 auto;text-align:left}
.granary-form label{display:block;font-weight:750;font-size:.85rem;margin:.7rem 0 .25rem}
.granary-form input,.granary-form textarea{width:100%;padding:.56rem .65rem;
  border:1px solid var(--gr-rule);background:#fff;color:var(--gr-ink);font:inherit}
.granary-form textarea{min-height:7.5rem;resize:vertical}
/* ⚠ THE BUTTON GOES BACK ON THE AXIS, and the first draft left it stuck
   to the left edge of the form. The three documented exceptions to the
   centring are all about PAIRING — a label with its field, a day with its
   time, a logo with a phone number at opposite corners. A button is
   paired with nothing; it is the one control on the page, and on a
   symmetrical layout a lone control hard against the left margin is the
   axis abandoned for no reason at all.

       THE EXCEPTIONS ARE FOR THINGS THAT BELONG TO SOMETHING ELSE.
       THIS BELONGS TO THE PAGE. */
.granary-form button{display:block;margin:1rem auto 0;padding:.66rem 1.8rem;border:0;
  background:var(--gr-wine);color:var(--gr-wine-ink);font:inherit;font-weight:800;
  cursor:pointer}
.granary-form .granary-aside{text-align:center}
.granary-ready{list-style:none;margin:0;padding:0;display:grid;gap:.3rem}
.granary-foot{background:var(--gr-deep);color:var(--gr-deep-ink);
  margin-top:var(--gr-gap);padding:var(--gr-gap) 0 1.3rem}
.granary-foot a{color:#e8b3c4}
.granary-foot__set{display:grid;gap:1.3rem}
.granary-foot h3{font-size:.68rem;text-transform:uppercase;letter-spacing:.15em;
  color:#b9a79f;margin:0 0 .45rem}
.granary-foot ul{list-style:none;margin:0;padding:0;display:grid;gap:.28rem;
  font-size:.92rem}
.granary-marks{display:flex;justify-content:center;gap:.7rem;margin:.85rem 0 0}
.granary-marks svg{width:19px;height:19px;fill:#b9a79f}
.granary-marks a:hover svg{fill:var(--gr-deep-ink)}
.granary-foot__fine{margin-top:1.3rem;padding-top:.9rem;
  border-top:1px solid rgba(255,255,255,.14);color:#a8958d;font-size:.83rem}
.granary-onward{list-style:none;margin:0;padding:0;display:grid;gap:.45rem}
.granary-onward a{font-weight:750;text-decoration:none}
.granary-onward a:hover{text-decoration:underline}

/* --- the sack: the divider -------------------------------------------- */
/* THE NARROWEST THING ON THE PAGE, which is what makes the silhouette
   pinch. A full-width band here would make the page a stack again. */
.granary-sack{margin:var(--gr-gap) 0 0;padding:.9rem 0}
.granary-sack p{margin:0 auto;max-width:var(--gr-pinch);font-weight:750;
  color:var(--gr-wine);border-top:2px solid var(--gr-rule);
  border-bottom:2px solid var(--gr-rule);padding:.7rem var(--gr-side)}

/* THE SILHOUETTE NEEDS ROOM TO BE ONE.
   Below this width every bay is the same thing, because there is nothing
   to vary between when the screen is narrower than the narrowest of them.
   The centring stays — it costs nothing at any width — and so does
   everything else; only the four measures collapse into one. */
@media (max-width:759px){
  :root{--gr-wide:100%;--gr-read:100%;--gr-list:100%;--gr-pinch:100%}
}
@media (min-width:760px){
  .granary-bins{grid-template-columns:repeat(3,1fr)}
  .granary-foot__set{grid-template-columns:1fr 1fr 1fr}
  .granary-onward{grid-auto-flow:column;justify-content:center;gap:2rem}
}
`,
};

/* EMBER — the eighteenth structure: the only wrap, on the only unbroken
 * sheet.
 *
 * ⚠ THIS STRUCTURE WAS BUILT DARK AND THE DARK WAS TAKEN OFF IT AGAIN,
 * which is worth the paragraph because the reason is the whole point of
 * the thirteen.
 *
 *     ANVIL IS ALREADY A DARK SITE. Not a dark bar on a light page —
 *     the page itself, ground #11151c, ink #e7ecf3, amber accent,
 *     raised panels. It has been that since the third layout and it is
 *     live on real sites.
 *
 * The first version of this block was #14110f with a rose accent, and the
 * comment above it claimed to be the only dark page in the set. It was
 * not. Two of eighteen at six per cent luminance is the one pairing a
 * visitor spots without looking for it, because a dark page is the most
 * visible single property a layout has: the trade, the town and the
 * photographs all change between sites, and dark does not.
 *
 *     A SECOND MECHANISM THAT ANOTHER LAYOUT ALREADY OWNS IS NOT A
 *     SECOND MECHANISM. IT IS A RESEMBLANCE.
 *
 * Eighteen stylesheets each need one thing nobody else does. This one has
 * it, and it never needed the dark:
 *
 *   the wrap   Seventeen structures put the photograph above the reading,
 *              beside it in a column, or in a panel of its own. This is
 *              the only one where the text WRAPS AROUND it. Nothing else
 *              in the set floats anything at all.
 *
 * AND THE PALETTE NOW CARRIES THE SECOND HALF INSTEAD, which costs
 * nothing and collides with nobody:
 *
 *   the sheet  Every other structure in the set fills something — a
 *              header slab, a footer slab, a card, a cell, a band, a
 *              coloured divider. Counted on 21 November: Atlas is the
 *              leanest of the seventeen at five filled rules, Anvil the
 *              heaviest at twenty. This one fills TWO, and both are
 *              controls rather than furniture: the skip link when it
 *              takes focus, and the Send button. Everything else is done
 *              with hairlines on one continuous ground.
 *
 *              It is the right second half for this layout rather than a
 *              decoration bolted on, because a wrap is what writing does
 *              on a sheet of paper, and a sheet has no panels on it.
 *
 * THE GROUND IS A WARM SAND, #eee0cc, AND THAT IS ALSO A DISTINCTNESS
 * DECISION. The other sixteen light pages run from #ecebe5 to #fcfcfd:
 * every one of them is a near-white within a hair of neutral. This one is
 * at 0.758 luminance where the next lowest is 0.822, and it has actual
 * chroma, so it does not read as the seventeenth off-white either.
 *
 * ⚠ AND THE FLOAT IS THE RISKY HALF, WHICH IS WHY IT IS FENCED IN CSS AND
 * NOT ONLY IN THE MARKUP. A float wider than about two fifths leaves a
 * gutter of text three words across beside it, which is worse than no
 * wrap at all. It is capped in width, capped in HEIGHT — see the note on
 * .ember-spark img, which is where the one real fault in this layout
 * was — and below 720px it stops floating entirely.
 *
 * NO SEPARATE HERO. Every other structure introduces its photograph: a
 * full-bleed figure, a step, a cell, a card, a masthead. Here the picture
 * is simply IN the first paragraph's block with the writing closing
 * around it, which is why this layout has no hero furniture at all and
 * why its opening is unlike any of the seventeen.
 *
 * CONTRAST IS NOT LEFT TO TASTE. Body ink #2a1f1a on #eee0cc is 12.35:1.
 * The soft ink #6b574c is 5.23:1 and the link #8f2049 is 6.54:1, both
 * above the 4.5 floor. White on the rose is 6.42:1. The hairline that
 * does all the structural work is 2.77:1 against the ground, which is
 * visible rather than suggested — a rule nobody can see is a band that
 * was not drawn.
 *
 * AND THE CLASS VOCABULARY IS A FIRE'S: grate, flue, draw, coal, spark,
 * banked, soot, tongs, chimney, ash.
 *
 * THE ACCENT IS A BANKED ROSE, #a8325a. Forge's ember orange is the
 * obvious colour for a layout called Ember and is exactly why it is not
 * used: two structures in the same orange would be the pair a customer
 * cannot tell apart, which is the same mistake as the dark, one step
 * smaller.
 *
 * NO BACKTICKS IN ANY COMMENT INSIDE THIS TEMPLATE LITERAL. One ends the
 * string early; eight times in this project now.
 */
const EMBER = {
  key: 'ember',
  label: 'Ember',
  prefix: 'ember-',
  css: `:root{
  --em-page:#eee0cc; --em-ink:#2a1f1a; --em-soft:#6b574c;
  --em-rule:#9c8363;
  --em-rose:#a8325a; --em-rose-ink:#ffffff; --em-link:#8f2049;
  --em-side:clamp(1.1rem,5vw,2.2rem);
  --em-gap:clamp(1.7rem,4vw,2.6rem);
  --em-hold:62rem;
  /* HOW WIDE THE PICTURE THE WORDS GO ROUND IS. At 100% there is no
     wrap, only a picture with text under it. */
  --em-draw:40%;
  --em-face:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--em-page);color:var(--em-ink);
  font:16.5px/1.68 var(--em-face);-webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.16;letter-spacing:-.02em}
h1{font-size:clamp(1.85rem,4.8vw,2.9rem);font-weight:800;overflow-wrap:break-word}
h2{font-size:clamp(1.1rem,2.2vw,1.38rem);font-weight:750}
h3{font-size:.98rem;font-weight:750}
p{margin:0 0 .9rem}
a{color:var(--em-link)}
img{max-width:100%;display:block}
/* ONE OF THE TWO FILLS IN THE WHOLE STYLESHEET, and it is a control that
   only exists while it has focus. */
.ember-skip{position:absolute;left:-9999px}
.ember-skip:focus{left:1rem;top:1rem;background:var(--em-rose);
  color:var(--em-rose-ink);padding:.6rem 1rem;z-index:99}

.ember-hold{max-width:var(--em-hold);margin:0 auto;padding:0 var(--em-side)}

/* --- the grate: the header ------------------------------------------- */
/* ⚠ NOT A SLAB. Seventeen structures mark the header out by filling it;
   this one does it with two hairlines and nothing else, which is the
   opposite move and the reason the page reads as one sheet. */
.ember-grate{border-bottom:1px solid var(--em-rule)}
.ember-grate a{color:var(--em-ink);text-decoration:none}
.ember-grate__line{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:.8rem;padding-bottom:.8rem}
.ember-coal{display:inline-flex;align-items:center;min-width:0;font-weight:800}
.ember-coal img{max-height:40px;width:auto}
.ember-tongs{font-weight:750;white-space:nowrap;text-align:right;line-height:1.25}
.ember-tongs span{display:block;font-size:.66rem;font-weight:600;color:var(--em-soft);
  text-transform:uppercase;letter-spacing:.12em}
.ember-flue{border-top:1px solid var(--em-rule)}
.ember-flue ul{display:flex;flex-wrap:wrap;gap:0 1.1rem;margin:0;
  padding:.5rem 0;list-style:none;font-size:.89rem}
.ember-flue a{color:var(--em-soft);display:inline-block;padding:.18rem 0}
.ember-flue a[aria-current=page]{color:var(--em-ink);
  box-shadow:inset 0 -2px 0 var(--em-rose)}

/* --- a draw: one section, and the first one holds the picture --------- */
/* NO SECTION VARIANT, DELIBERATELY. There is no .ember-draw--deep and no
   .ember-draw--pale: nine of the seventeen set one section apart by
   filling it, and the moment this one did that it would be a layout with
   a band in it rather than a sheet. Sections are separated by space and
   by the soot rule, which is all a sheet of paper has. */
.ember-draw{padding:var(--em-gap) 0 0}
.ember-draw h1{margin:0 0 .9rem}
.ember-draw h2{margin:0 0 .8rem}
.ember-lede{font-size:1.05rem;color:var(--em-soft);margin:0 0 1.2rem;max-width:40rem}
.ember-tag{display:block;font-size:.68rem;font-weight:800;
  text-transform:uppercase;letter-spacing:.16em;color:var(--em-link);margin:0 0 .3rem}
.ember-aside{color:var(--em-soft);margin:0 0 1rem;max-width:40rem}
.ember-part{margin:1.6rem 0 .45rem}

/* --- the spark: the floated picture the words close around ------------ */
.ember-spark{margin:0 0 1rem}
/* ⚠ THE PICTURE IS CROPPED TO A HEIGHT, AND THE FIRST VERSION WAS NOT.
   Without one the image renders at its file's own aspect — and the hero
   photographs are not all landscape. Measured on the home page: a float
   578 pixels tall beside 210 pixels of writing, so the words wrapped for
   three lines and then stopped, leaving two thirds of the page empty
   beside a photograph.

       A FLOAT TALLER THAN THE TEXT IT DISPLACES IS NOT A WRAP. IT IS
       A PICTURE WITH A COLUMN OF NOTHING NEXT TO IT.

   float:left was true the whole time, which is why the test for this
   looks at the height and not at the float.

   The cap is set near what this voice's own word budget produces: three
   or four paragraphs at this measure is about 240 pixels, so the picture
   is bounded a little under that and the writing closes under it rather
   than running out beside it. object-fit does the cropping so a portrait
   file is not squashed into it. */
.ember-spark img{width:100%;height:clamp(180px,20vw,250px);object-fit:cover;
  border:1px solid var(--em-rule)}
.ember-spark figcaption{margin-top:.4rem;font-size:.82rem;color:var(--em-soft)}
/* AND THE SECTION CLEARS ITS OWN FLOAT, or a picture taller than the
   paragraph beside it hangs out of the bottom and the services start
   level with the last third of a photograph. */
.ember-draw::after{content:"";display:block;clear:both}

/* --- the banked: the services ----------------------------------------- */
/* A CARD WITH NO FILL IS A RULED BOX, which is the only kind this
   stylesheet has. The rose edge does the work the fill would have. */
.ember-banked{list-style:none;margin:0;padding:0;display:grid;gap:.6rem}
.ember-ash{border:1px solid var(--em-rule);
  border-left:3px solid var(--em-rose);padding:.9rem 1rem}
.ember-ash h3{margin:0;overflow-wrap:break-word}
.ember-ash a{text-decoration:none}
.ember-ash a:hover{text-decoration:underline}
.ember-ash p{margin:.25rem 0 0;font-size:.89rem;color:var(--em-soft)}

/* --- the hours, the map, the form, the foot --------------------------- */
.ember-hours{width:100%;max-width:30rem;border-collapse:collapse;font-size:.92rem}
.ember-hours th,.ember-hours td{padding:.34rem 0;text-align:left;
  border-bottom:1px solid var(--em-rule)}
.ember-hours td{text-align:right;font-variant-numeric:tabular-nums}
.ember-hours th{font-weight:750}
.ember-hours__note{margin:.7rem 0 0;color:var(--em-soft);font-size:.85rem;max-width:30rem}
.ember-map{border:1px solid var(--em-rule);width:100%;
  height:clamp(200px,30vw,280px);display:block}
.ember-post{font-style:normal;margin:0 0 .9rem;line-height:1.55}
.ember-form{max-width:32rem}
.ember-form label{display:block;font-weight:750;font-size:.85rem;margin:.7rem 0 .25rem}
/* ⚠ AN UNFILLED FIELD, WHICH IS THE ONE PLACE THE NO-FILL RULE HAD TO BE
   ARGUED RATHER THAN ASSUMED. A white input would be the eighteenth
   layout's only white rectangle and would read as a hole in the sheet.
   The border carries the affordance instead, and the focus ring is
   stated outright because removing a field's fill is exactly the change
   that quietly takes the browser's own focus style with it. */
.ember-form input,.ember-form textarea{width:100%;padding:.56rem .65rem;
  border:1px solid var(--em-rule);background:transparent;color:var(--em-ink);font:inherit}
.ember-form input:focus,.ember-form textarea:focus{outline:2px solid var(--em-rose);
  outline-offset:1px}
.ember-form textarea{min-height:7.5rem;resize:vertical}
/* THE SECOND AND LAST FILL IN THE STYLESHEET. A send button with no fill
   is a box people do not press. */
.ember-form button{margin-top:1rem;padding:.66rem 1.6rem;border:0;
  background:var(--em-rose);color:var(--em-rose-ink);font:inherit;font-weight:800;
  cursor:pointer}
.ember-chimney{border-top:1px solid var(--em-rule);margin-top:var(--em-gap);
  padding:var(--em-gap) 0 1.3rem}
.ember-chimney__set{display:grid;gap:1.3rem}
.ember-chimney h3{font-size:.68rem;text-transform:uppercase;letter-spacing:.15em;
  color:var(--em-soft);margin:0 0 .45rem}
.ember-chimney ul{list-style:none;margin:0;padding:0;display:grid;gap:.28rem;
  font-size:.92rem}
.ember-marks{display:flex;gap:.7rem;margin:.85rem 0 0}
.ember-marks svg{width:19px;height:19px;fill:var(--em-soft)}
.ember-marks a:hover svg{fill:var(--em-ink)}
.ember-chimney__fine{margin-top:1.3rem;padding-top:.9rem;
  border-top:1px solid var(--em-rule);color:var(--em-soft);font-size:.83rem}
.ember-onward{list-style:none;margin:0;padding:0;display:grid;gap:.45rem}
.ember-onward a{font-weight:750;text-decoration:none}
.ember-onward a:hover{text-decoration:underline}

/* --- the soot: the divider -------------------------------------------- */
/* ⚠ A RULED DIVIDER AND NOT A COLOURED BAND. Nine of the seventeen set
   their strapline in a filled strip across the page. This one gets a
   heavy rose rule above it and a hairline below, so the line that
   separates the page is drawn rather than poured. */
.ember-soot{margin:var(--em-gap) 0 0;padding:1rem 0;
  border-top:2px solid var(--em-rose);border-bottom:1px solid var(--em-rule);
  color:var(--em-link);font-weight:750}
.ember-soot p{margin:0}

/* THE WRAP NEEDS ROOM TO BE ONE.
   Below this width the picture stops floating and sits above the words at
   full width, because a 40% float on a 390px screen leaves a column of
   text about twenty characters across. That is not a wrap, it is a
   hyphenation machine with a photograph beside it.

   THE PICTURE FLOATS LEFT, WHICH IS THE LESS COMMON CHOICE AND THE RIGHT
   ONE HERE: text that wraps down the right of an image returns to a
   ragged left edge that is interrupted at the bottom of the picture, and
   a left float keeps the paragraph's left edge straight the whole way
   down. */
@media (min-width:720px){
  .ember-spark{float:left;width:var(--em-draw);margin:.35rem 1.8rem .9rem 0;
    shape-outside:margin-box}
  .ember-banked{grid-template-columns:repeat(2,1fr)}
  .ember-chimney__set{grid-template-columns:2fr 1fr 1fr}
  .ember-onward{grid-auto-flow:column;justify-content:start;gap:2rem}
}
`,
};

/* THICKET — the nineteenth structure: the only portrait photograph, and
 * the only layout placed by name rather than by order.
 *
 * TWO PROPERTIES, MEASURED BEFORE THEY WERE CHOSEN. After eighteen
 * layouts, "something different" is no longer a thing anyone can judge by
 * looking, so both of these were picked by rendering all eighteen and
 * counting.
 *
 *   the bole   EVERY ONE OF THE EIGHTEEN IS LANDSCAPE. Measured at
 *              1180px on 21 November: the widest is Granary and Tideline
 *              at 3.93:1, the narrowest Beacon at 1.50:1, and nothing in
 *              the set is anywhere near square, let alone taller than it
 *              is wide. This layout's photograph is a TRUNK — a tall
 *              vertical strip running the full height of the writing
 *              beside it, about 0.6:1.
 *
 *   the plot   grid-template-areas appears in NO other stylesheet in the
 *              set. All eighteen use grid; every one of them places its
 *              children by source order or by column number. Here the
 *              parts of a section are placed BY NAME, so the markup can
 *              read heading, picture, prose in the order a reader of the
 *              HTML wants while the screen shows the trunk running down
 *              the left of all three.
 *
 *     THE SECOND IS WHAT MAKES THE FIRST POSSIBLE. A full-height
 *     picture cannot be done by putting it first and hoping: it has to
 *     be a cell that spans the rows the writing occupies.
 *
 * ⚠ THE CROP IS THE RISK, AND IT IS CAPPED AT BOTH ENDS. The hero
 * photographs are 1600x900 landscape files. Asking one to fill a tall
 * narrow box means object-fit throws away the sides, and the taller the
 * box the more it throws away: at 272px wide and 900px tall there is
 * almost nothing of the original picture left and whatever survives is
 * likely to be somebody's elbow.
 *
 *     A CROP IS NOT FREE BECAUSE object-fit MAKES IT LOOK TIDY.
 *
 * So the trunk has a floor (--tk-reach, so it is a trunk even beside two
 * short paragraphs) and a ceiling (--tk-crop, so a long page does not
 * stretch it into a thread), and object-position holds the middle of the
 * frame where the work and the person usually are.
 *
 * AND IT IS ONE COLUMN BELOW 820px, which is not a concession. A 272px
 * trunk beside a phone's measure would leave about eighteen characters a
 * line. Mobile first: the base rules are the single column and the plot
 * arrives in the query.
 *
 * THE PAGE IS A NEAR-WHITE AND THAT IS DELIBERATE RESTRAINT. Ember is the
 * one page in the set with real colour in it — sand, #eee0cc, the darkest
 * and the only chromatic ground of the eighteen — and its suite asserts
 * exactly that against every other structure. A second tinted page would
 * take a property that one already owns, which is the mistake Ember was
 * repaletted to undo. This ground is #f1f5f0: a green so pale it is a
 * near-white, five points of chroma, lighter than Kiln's and Quarry's.
 *
 * THE ACCENT IS A BOTTLE GREEN, #1f5c3d, which carries white at 7.9:1.
 * Orchard is the other structure with green in it and Orchard's is a
 * mid leaf green used on a light panel; a dark bottle green is not the
 * same colour and is not used the same way.
 *
 * AND THE CLASS VOCABULARY IS A WOOD'S: grove, ride, stand, bole, brake,
 * briar, bract, loam, spinney, hedge.
 *
 * NO BACKTICKS IN ANY COMMENT INSIDE THIS TEMPLATE LITERAL. One ends the
 * string early; eight times in this project now.
 */
const THICKET = {
  key: 'thicket',
  label: 'Thicket',
  prefix: 'thicket-',
  css: `:root{
  --tk-page:#f1f5f0; --tk-ink:#16231c; --tk-soft:#4e6058;
  --tk-rule:#c6d3c8; --tk-deep:#1f5c3d; --tk-deep-ink:#ffffff;
  --tk-panel:#e4ebe3;
  --tk-side:clamp(1.1rem,5vw,2.2rem);
  --tk-gap:clamp(1.7rem,4vw,2.7rem);
  --tk-loam:64rem;
  /* THE TRUNK: how wide, how short it is allowed to be, how tall it is
     allowed to get. The last two are the crop guard. */
  --tk-bole:17rem;
  --tk-reach:22rem;
  --tk-crop:34rem;
  --tk-face:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--tk-page);color:var(--tk-ink);
  font:16.5px/1.66 var(--tk-face);-webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.17;letter-spacing:-.015em}
h1{font-size:clamp(1.8rem,4.6vw,2.75rem);font-weight:800;overflow-wrap:break-word}
h2{font-size:clamp(1.1rem,2.2vw,1.4rem);font-weight:750}
h3{font-size:.98rem;font-weight:750}
p{margin:0 0 .9rem}
a{color:var(--tk-deep)}
img{max-width:100%;display:block}
.thicket-skip{position:absolute;left:-9999px}
.thicket-skip:focus{left:1rem;top:1rem;background:var(--tk-deep);
  color:var(--tk-deep-ink);padding:.6rem 1rem;z-index:99}

.thicket-loam{max-width:var(--tk-loam);margin:0 auto;padding:0 var(--tk-side)}

/* --- the grove: the header ------------------------------------------- */
.thicket-grove{background:var(--tk-deep);color:var(--tk-deep-ink)}
.thicket-grove a{color:var(--tk-deep-ink);text-decoration:none}
/* ⚠ padding-top AND padding-bottom. This element also carries .thicket-loam,
   which sets the page gutter, and a padding shorthand here would reset it
   to zero — see the note in the cross-structure suite. */
.thicket-grove__line{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:.85rem;padding-bottom:.85rem}
.thicket-bract--brand{display:inline-flex;align-items:center;min-width:0;font-weight:800}
.thicket-bract--brand img{max-height:40px;width:auto}
.thicket-haw{font-weight:750;white-space:nowrap;text-align:right;line-height:1.25}
.thicket-haw span{display:block;font-size:.66rem;font-weight:600;opacity:.82;
  text-transform:uppercase;letter-spacing:.12em}
.thicket-ride{border-top:1px solid rgba(255,255,255,.22)}
.thicket-ride ul{display:flex;flex-wrap:wrap;gap:0 1.1rem;margin:0;
  padding:.5rem 0;list-style:none;font-size:.89rem}
.thicket-ride a{opacity:.88;display:inline-block;padding:.18rem 0}
.thicket-ride a[aria-current=page]{opacity:1;box-shadow:inset 0 -2px 0 var(--tk-deep-ink)}

/* --- a stand: one section -------------------------------------------- */
.thicket-stand{padding:var(--tk-gap) 0 0}
.thicket-stand h1{margin:0 0 .85rem}
.thicket-stand h2{margin:0 0 .75rem}
.thicket-bract{display:block;font-size:.68rem;font-weight:800;
  text-transform:uppercase;letter-spacing:.16em;color:var(--tk-deep);margin:0 0 .3rem}
.thicket-lede{font-size:1.05rem;color:var(--tk-soft);margin:0 0 1.1rem}
.thicket-aside{color:var(--tk-soft);margin:0 0 1rem}
.thicket-part{margin:1.5rem 0 .45rem}
.thicket-stand--deep{background:var(--tk-panel);padding-bottom:var(--tk-gap);
  margin-top:var(--tk-gap)}

/* --- the plot: the named grid, and the bole that spans it ------------- */
/* ⚠ ONLY A SECTION THAT HAS A PICTURE IS A PLOT. The area template
   reserves a 17rem column for the bole, so a section with no photograph
   carrying this class would be a page of writing with a seventeen-rem
   strip of nothing down the left of it. stand() adds the class when it
   is given a bole and not otherwise.

   AND EVERY ROW OF THE TEMPLATE NAMES THE SAME NUMBER OF CELLS: a
   grid-template-areas string with a ragged row is invalid, and an
   invalid declaration is dropped in silence, leaving a single column
   that looks like a layout somebody had not written yet. */
.thicket-plot{display:grid;gap:0}
.thicket-crown{min-width:0}
.thicket-bole{margin:0 0 1.1rem;min-width:0}
.thicket-bole img{width:100%;height:clamp(190px,34vw,260px);object-fit:cover;
  object-position:center}
.thicket-bole figcaption{margin-top:.4rem;font-size:.82rem;color:var(--tk-soft)}

/* --- the brake: the services ----------------------------------------- */
.thicket-brake{list-style:none;margin:0;padding:0;display:grid;gap:.55rem}
.thicket-briar{background:#fff;border:1px solid var(--tk-rule);
  border-left:3px solid var(--tk-deep);padding:.85rem 1rem}
.thicket-briar h3{margin:0;overflow-wrap:break-word}
.thicket-briar a{text-decoration:none}
.thicket-briar a:hover{text-decoration:underline}
.thicket-briar p{margin:.25rem 0 0;font-size:.89rem;color:var(--tk-soft)}

/* --- the hours, the map, the form, the foot --------------------------- */
.thicket-hours{width:100%;max-width:30rem;border-collapse:collapse;font-size:.92rem}
.thicket-hours th,.thicket-hours td{padding:.34rem 0;text-align:left;
  border-bottom:1px solid var(--tk-rule)}
.thicket-hours td{text-align:right;font-variant-numeric:tabular-nums}
.thicket-hours th{font-weight:750}
.thicket-hours__note{margin:.7rem 0 0;color:var(--tk-soft);font-size:.85rem;max-width:30rem}
.thicket-map{border:1px solid var(--tk-rule);width:100%;
  height:clamp(200px,30vw,280px);display:block}
.thicket-post{font-style:normal;margin:0 0 .9rem;line-height:1.55}
.thicket-form{max-width:32rem}
.thicket-form label{display:block;font-weight:750;font-size:.85rem;margin:.7rem 0 .25rem}
.thicket-form input,.thicket-form textarea{width:100%;padding:.56rem .65rem;
  border:1px solid var(--tk-rule);background:#fff;color:var(--tk-ink);font:inherit}
.thicket-form input:focus,.thicket-form textarea:focus{outline:2px solid var(--tk-deep);
  outline-offset:1px}
.thicket-form textarea{min-height:7.5rem;resize:vertical}
.thicket-form button{margin-top:1rem;padding:.66rem 1.6rem;border:0;
  background:var(--tk-deep);color:var(--tk-deep-ink);font:inherit;font-weight:800;
  cursor:pointer}
.thicket-hedge{background:var(--tk-deep);color:var(--tk-deep-ink);
  margin-top:var(--tk-gap);padding:var(--tk-gap) 0 1.3rem}
.thicket-hedge a{color:var(--tk-deep-ink)}
.thicket-hedge__set{display:grid;gap:1.3rem}
.thicket-hedge h3{font-size:.68rem;text-transform:uppercase;letter-spacing:.15em;
  opacity:.8;margin:0 0 .45rem}
.thicket-hedge ul{list-style:none;margin:0;padding:0;display:grid;gap:.28rem;
  font-size:.92rem}
.thicket-marks{display:flex;gap:.7rem;margin:.85rem 0 0}
.thicket-marks svg{width:19px;height:19px;fill:var(--tk-deep-ink);opacity:.82}
.thicket-marks a:hover svg{opacity:1}
.thicket-hedge__fine{margin-top:1.3rem;padding-top:.9rem;
  border-top:1px solid rgba(255,255,255,.22);opacity:.84;font-size:.83rem}
.thicket-onward{list-style:none;margin:0;padding:0;display:grid;gap:.45rem}
.thicket-onward a{font-weight:750;text-decoration:none}
.thicket-onward a:hover{text-decoration:underline}

/* --- the spinney: the divider ----------------------------------------- */
.thicket-spinney{background:var(--tk-deep);color:var(--tk-deep-ink);
  margin:var(--tk-gap) 0 0;padding:.9rem 0;font-weight:750}
.thicket-spinney p{margin:0}

/* THE PLOT NEEDS ROOM TO BE ONE.
   Below this width a 17rem trunk beside the measure leaves about
   eighteen characters a line, so the base rules above are the single
   column and this is where the named grid arrives. */
@media (min-width:820px){
  /* ⚠ THE NAMES, NOT THE ORDER. This is the only stylesheet in the set
     that places children by area, and it is what lets the markup read
     heading, picture, prose — the order the HTML should be read in —
     while the screen shows the trunk running down the left of all
     three. */
  .thicket-plot{grid-template-columns:var(--tk-bole) 1fr;
    grid-template-rows:auto 1fr;
    grid-template-areas:
      "bole crown"
      "bole read";
    column-gap:2rem}
  .thicket-plot > .thicket-crown{grid-area:crown;min-width:0}
  .thicket-plot > .thicket-read{grid-area:read;min-width:0}
  /* ⚠ STRETCHED BETWEEN A FLOOR AND A CEILING. align-self is left at its
     default stretch, which is what makes the trunk as tall as the three
     rows beside it; min-height keeps it a trunk when the writing is
     short, and max-height stops a long page drawing it out into a
     thread that is 90 per cent cropped.
     NO height ON THE FIGURE — an explicit height turns stretch off,
     which is how Compass's gutter rule came to be 49px tall beside a
     283px card. */
  .thicket-plot > .thicket-bole{grid-area:bole;margin:0;align-self:stretch;
    min-height:var(--tk-reach);max-height:var(--tk-crop);overflow:hidden}
  .thicket-plot > .thicket-bole img{height:100%;min-height:var(--tk-reach)}
  .thicket-brake{grid-template-columns:repeat(2,1fr)}
  .thicket-hedge__set{grid-template-columns:2fr 1fr 1fr}
  .thicket-onward{grid-auto-flow:column;justify-content:start;gap:2rem}
}
`,
};

/* SPINDLE — the twentieth and last structure: the only page with no
 * colour on it, and the only one with a hanging indent.
 *
 * TWO PROPERTIES, BOTH MEASURED BEFORE THEY WERE CHOSEN. By the
 * twentieth layout "something different" is not a judgement anybody can
 * make by looking, so neither of these was picked and then justified.
 *
 *   the hang   text-indent appears in NO other stylesheet in the set,
 *              counted on 21 November. Here every heading, every tag and
 *              every list item pulls its first line back to the true
 *              left margin while the reading stays indented, so the left
 *              edge of the page is ragged in a way that repeats.
 *
 *   the grey   ALL NINETEEN OTHERS HAVE A CHROMATIC ACCENT. The most
 *              saturated colour in each root, on the same count: Anvil
 *              96%, Beacon 95%, Ledger 94%, Cascade 92% ... and the
 *              least coloured of the nineteen is Quarry's olive at 40%.
 *              This one is 0%. Ink, three greys and white.
 *
 *     THE TWO ARE ONE DECISION. Take the colour away and the only
 *     things left to mark a heading out are weight, size and POSITION.
 *     The hang is what does the marking, which is why a monochrome
 *     page with an ordinary flush-left column would just look like a
 *     page whose stylesheet failed to load.
 *
 * ⚠ AND THE GREY IS AN ACCESSIBILITY COMMITMENT, NOT A STYLE. With no
 * hue anywhere, nothing on this page is able to signal by colour — so
 * every signal has to be carried by something else, and the two that
 * normally are not:
 *
 *   links         ALWAYS UNDERLINED, in the body and in the footer. A
 *                 blue link on a white page is recognisable without the
 *                 underline; a black one on a white page is a word.
 *   current page  a rule under it AND the full ink weight, not a tint.
 *
 * That is WCAG 1.4.1 — use of colour — which every other layout in this
 * set satisfies by having a colour to use. This one has to satisfy it by
 * not needing one, and the suite checks it rather than trusting it.
 *
 * ⚠ THE HANG HAS TO SURVIVE A LONG WORD. text-indent pulls the first
 * line left by the same amount the column is padded right, so a heading
 * is flush with the page edge and its second line is indented. If the
 * padding and the indent ever stop matching, every heading on the site
 * either overhangs into the gutter or stops hanging at all.
 *
 *     ONE CUSTOM PROPERTY, USED TWICE, NEGATED ONCE. Not two numbers
 *     that happen to agree.
 *
 * AND THE PAGE IS PURE WHITE, which no other structure's is — the
 * lightest of the nineteen is Pennant at #fcfcfd. It is also the only
 * ground in the set with zero chroma, so it takes nothing from Ember,
 * whose sand is the one page with real colour in it.
 *
 * AND THE CLASS VOCABULARY IS A SPINNING WHEEL'S: distaff, treadle,
 * draft, skein, ply, slub, twist, spool, bobbin, roving, flyer.
 *
 * NO BACKTICKS IN ANY COMMENT INSIDE THIS TEMPLATE LITERAL. One ends the
 * string early; eight times in this project now.
 */
const SPINDLE = {
  key: 'spindle',
  label: 'Spindle',
  prefix: 'spindle-',
  css: `:root{
  --sp-page:#ffffff; --sp-ink:#121212; --sp-soft:#565656;
  --sp-rule:#a8a8a8; --sp-deep:#1a1a1a; --sp-deep-ink:#ffffff;
  --sp-deep-soft:#b4b4b4; --sp-panel:#f2f2f2;
  --sp-side:clamp(1.1rem,5vw,2.2rem);
  --sp-gap:clamp(1.7rem,4vw,2.6rem);
  --sp-spool:60rem;
  /* THE HANG. One number: the column is padded by it and every hanging
     first line is pulled back by exactly the same amount. Two numbers
     that agree today is two numbers that disagree later. */
  --sp-hang:clamp(1rem,3vw,1.9rem);
  --sp-face:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
}
*{box-sizing:border-box}
body{margin:0;background:var(--sp-page);color:var(--sp-ink);
  font:16.5px/1.66 var(--sp-face);-webkit-font-smoothing:antialiased}
h1,h2,h3{margin:0;line-height:1.16;letter-spacing:-.015em}
h1{font-size:clamp(1.8rem,4.6vw,2.7rem);font-weight:800;overflow-wrap:break-word}
h2{font-size:clamp(1.08rem,2.2vw,1.36rem);font-weight:750}
h3{font-size:.98rem;font-weight:750}
p{margin:0 0 .9rem}
/* ⚠ ALWAYS UNDERLINED, AND THIS IS THE RULE THE WHOLE PALETTE DEPENDS
   ON. There is no hue on this page, so an un-underlined link is a word
   in the same ink as the sentence around it. Every other structure can
   drop the underline because it has a colour to fall back on. */
a{color:var(--sp-ink);text-decoration:underline;text-underline-offset:2px}
img{max-width:100%;display:block}
.spindle-skip{position:absolute;left:-9999px}
.spindle-skip:focus{left:1rem;top:1rem;background:var(--sp-deep);
  color:var(--sp-deep-ink);padding:.6rem 1rem;z-index:99}

.spindle-spool{max-width:var(--sp-spool);margin:0 auto;padding:0 var(--sp-side)}

/* --- the hang itself -------------------------------------------------- */
/* THE COLUMN IS PADDED AND THE HANGING LINES ARE PULLED BACK. Both from
   --sp-hang, so they cannot drift apart. */
.spindle-column{padding-left:var(--sp-hang)}
.spindle-hang{text-indent:calc(var(--sp-hang) * -1)}

/* --- the distaff: the header ------------------------------------------ */
.spindle-distaff{background:var(--sp-deep);color:var(--sp-deep-ink)}
.spindle-distaff a{color:var(--sp-deep-ink);text-decoration:none}
/* ⚠ padding-top AND padding-bottom. This element also carries
   .spindle-spool, which sets the page gutter, and a padding shorthand
   here would reset it to zero — see the note in the cross-structure
   suite, where ten of the eighteen had exactly that bug. */
.spindle-distaff__line{display:flex;align-items:center;justify-content:space-between;
  gap:1rem;padding-top:.85rem;padding-bottom:.85rem}
.spindle-flyer{display:inline-flex;align-items:center;min-width:0;font-weight:800}
.spindle-flyer img{max-height:40px;width:auto}
.spindle-crank{font-weight:750;white-space:nowrap;text-align:right;line-height:1.25}
.spindle-crank span{display:block;font-size:.66rem;font-weight:600;color:var(--sp-deep-soft);
  text-transform:uppercase;letter-spacing:.12em}
.spindle-treadle{border-top:1px solid #3a3a3a}
.spindle-treadle ul{display:flex;flex-wrap:wrap;gap:0 1.1rem;margin:0;
  padding:.5rem 0;list-style:none;font-size:.89rem}
.spindle-treadle a{color:var(--sp-deep-soft);display:inline-block;padding:.18rem 0}
/* ⚠ FULL INK AND A RULE, NOT A TINT. On a page with no hue, "the current
   one is a slightly brighter grey" is the whole of WCAG 1.4.1 failing
   quietly: a reader who cannot tell two greys apart has no second cue. */
.spindle-treadle a[aria-current=page]{color:var(--sp-deep-ink);font-weight:750;
  box-shadow:inset 0 -2px 0 var(--sp-deep-ink)}

/* --- a draft: one section --------------------------------------------- */
.spindle-draft{padding:var(--sp-gap) 0 0}
.spindle-draft h1{margin:0 0 .85rem}
.spindle-draft h2{margin:0 0 .75rem}
.spindle-twist{display:block;font-size:.68rem;font-weight:800;
  text-transform:uppercase;letter-spacing:.16em;color:var(--sp-soft);margin:0 0 .35rem}
.spindle-lede{font-size:1.05rem;color:var(--sp-soft);margin:0 0 1.1rem}
.spindle-aside{color:var(--sp-soft);margin:0 0 1rem}
.spindle-part{margin:1.5rem 0 .45rem}
.spindle-draft--deep{background:var(--sp-panel);padding-bottom:var(--sp-gap);
  margin-top:var(--sp-gap)}

/* --- the skein: the photograph ---------------------------------------- */
.spindle-skein{margin:0 0 1.2rem}
.spindle-skein img{width:100%;height:clamp(200px,26vw,330px);object-fit:cover}
.spindle-skein figcaption{margin-top:.4rem;font-size:.82rem;color:var(--sp-soft)}

/* --- the ply: the services -------------------------------------------- */
/* EACH ONE HANGS TOO, which is what makes the list look like the rest of
   the page rather than like a grid somebody dropped into it. */
.spindle-ply{list-style:none;margin:0;padding:0;display:grid;gap:1.1rem}
.spindle-slub{border-top:1px solid var(--sp-rule);padding-top:.7rem}
.spindle-slub h3{margin:0}
.spindle-slub p{margin:.25rem 0 0;font-size:.89rem;color:var(--sp-soft)}
/* THE CONTACT PAGE'S "HAVE THIS READY" LIST. It is the one list on the
   site not built by ply(), so it is the one that keeps its browser
   bullets and its browser indent and fights the hang. */
.spindle-ready{list-style:none;margin:0 0 1rem;padding:0;display:grid;gap:.3rem}

/* --- the hours, the map, the form, the foot --------------------------- */
.spindle-hours{width:100%;max-width:30rem;border-collapse:collapse;font-size:.92rem}
.spindle-hours th,.spindle-hours td{padding:.34rem 0;text-align:left;
  border-bottom:1px solid var(--sp-rule)}
.spindle-hours td{text-align:right;font-variant-numeric:tabular-nums}
.spindle-hours th{font-weight:750}
.spindle-hours__note{margin:.7rem 0 0;color:var(--sp-soft);font-size:.85rem;max-width:30rem}
.spindle-map{border:1px solid var(--sp-rule);width:100%;
  height:clamp(200px,30vw,280px);display:block}
.spindle-post{font-style:normal;margin:0 0 .9rem;line-height:1.55}
.spindle-form{max-width:32rem}
.spindle-form label{display:block;font-weight:750;font-size:.85rem;margin:.7rem 0 .25rem}
.spindle-form input,.spindle-form textarea{width:100%;padding:.56rem .65rem;
  border:1px solid var(--sp-ink);background:var(--sp-page);color:var(--sp-ink);font:inherit}
/* ⚠ A THICKER RING, NOT A COLOURED ONE. Every other structure rings a
   focused field in its accent; this page has none, so the ring has to be
   visible by weight and offset alone. */
.spindle-form input:focus,.spindle-form textarea:focus{outline:3px solid var(--sp-ink);
  outline-offset:2px}
.spindle-form textarea{min-height:7.5rem;resize:vertical}
.spindle-form button{margin-top:1rem;padding:.66rem 1.6rem;border:0;
  background:var(--sp-deep);color:var(--sp-deep-ink);font:inherit;font-weight:800;
  cursor:pointer}
.spindle-bobbin{background:var(--sp-deep);color:var(--sp-deep-ink);
  margin-top:var(--sp-gap);padding:var(--sp-gap) 0 1.3rem}
.spindle-bobbin a{color:var(--sp-deep-ink)}
.spindle-bobbin__set{display:grid;gap:1.3rem}
.spindle-bobbin h3{font-size:.68rem;text-transform:uppercase;letter-spacing:.15em;
  color:var(--sp-deep-soft);margin:0 0 .45rem}
.spindle-bobbin ul{list-style:none;margin:0;padding:0;display:grid;gap:.28rem;
  font-size:.92rem}
.spindle-marks{display:flex;gap:.7rem;margin:.85rem 0 0}
.spindle-marks svg{width:19px;height:19px;fill:var(--sp-deep-soft)}
.spindle-marks a:hover svg{fill:var(--sp-deep-ink)}
.spindle-bobbin__fine{margin-top:1.3rem;padding-top:.9rem;
  border-top:1px solid #3a3a3a;color:var(--sp-deep-soft);font-size:.83rem}
.spindle-onward{list-style:none;margin:0;padding:0;display:grid;gap:.45rem}
.spindle-onward a{font-weight:750}

/* --- the roving: the divider ------------------------------------------ */
/* ⚠ RULES AND SPACE, BECAUSE THERE IS NO COLOUR TO FILL IT WITH. Nine of
   the nineteen set their strapline in a band of their accent. The one
   structure with no accent cannot, so this is a line of full-weight ink
   between two rules. */
.spindle-roving{margin:var(--sp-gap) 0 0;padding:1.1rem 0;
  border-top:3px solid var(--sp-ink);border-bottom:1px solid var(--sp-rule);
  font-weight:750}
.spindle-roving p{margin:0}

@media (min-width:780px){
  .spindle-ply{grid-template-columns:repeat(2,1fr);gap:1.1rem 2.4rem}
  .spindle-bobbin__set{grid-template-columns:2fr 1fr 1fr}
  .spindle-onward{grid-auto-flow:column;justify-content:start;gap:2rem}
}
`,
};

const STRUCTURES = {
  [LEDGER.key]: LEDGER, [BEACON.key]: BEACON,
  [ANVIL.key]: ANVIL, [QUARRY.key]: QUARRY,
  [HARBOR.key]: HARBOR, [ATLAS.key]: ATLAS,
  [ORCHARD.key]: ORCHARD, [FORGE.key]: FORGE,
  [LANTERN.key]: LANTERN, [MERIDIAN.key]: MERIDIAN,
  [KILN.key]: KILN, [PENNANT.key]: PENNANT,
  [CASCADE.key]: CASCADE, [COMPASS.key]: COMPASS,
  [LATTICE.key]: LATTICE, [TIDELINE.key]: TIDELINE,
  [GRANARY.key]: GRANARY, [EMBER.key]: EMBER,
  [THICKET.key]: THICKET, [SPINDLE.key]: SPINDLE,
};

const DEFAULT_STRUCTURE = LEDGER.key;

/**
 * The structure for a site, never undefined.
 *
 * FALLS BACK RATHER THAN THROWS, and that is the opposite of what
 * normalizeSiteMode() does with a bad mode — on purpose. An unknown MODE
 * must not quietly build a different product; an unknown STRUCTURE is a
 * cosmetic choice, and refusing to build a paid-for site over a typo in a
 * layout name would be the worse failure.
 */
function structureFor(key) {
  return STRUCTURES[String(key || '').trim().toLowerCase()] || STRUCTURES[DEFAULT_STRUCTURE];
}

/**
 * Where the stylesheet is written.
 *
 * ONE CONSTANT NOW, AND IT USED TO BE TWO. CSS_HREF held '/assets/site.css'
 * — the same file with a leading slash — and chrome.js linked to that, which
 * is how every page in the site came to carry an absolute stylesheet href
 * that only resolves at a domain root.
 *
 * The href is no longer a constant at all, because it is not one: it depends
 * on how deep the page doing the linking sits. assetTo(CSS_PATH, depth) in
 * shape.js builds it, and the comment on linkTo() there records what the
 * absolute version cost.
 */
const CSS_PATH = 'assets/site.css';

/**
 * The 42x42 icon in the browser tab.
 *
 * THIS MODE HAD NONE AT ALL UNTIL 19 NOVEMBER, and the omission was
 * deliberate at both ends: document() emitted no <link rel="icon">, so
 * placeLogo() did not write the file, "because a favicon would be a file
 * nothing references". Each half was correct given the other, and together
 * they were a tab with a blank page icon on every site this mode built.
 *
 *     TWO HALVES THAT EACH CITE THE OTHER AS THE REASON ARE NOT
 *     A DECISION. THEY ARE A DECISION NOBODY EVER MADE.
 *
 * Edwin, 19 November, looking at a live site: *"I dont see any favicon"*.
 *
 * A CONSTANT RATHER THAN A FIELD ON THE SOURCE, which is what the logo is.
 * The logo can be an upload, so its filename varies and the source has to
 * carry it. This one is always drawn by faviconSvg() — the trade mark where
 * there is one, the business's initials where there is not — so the name
 * never varies and seven chrome.js files can name it without being told.
 */
const FAVICON_PATH = 'assets/favicon.png';

module.exports = {
  LEDGER,
  BEACON,
  /* ANVIL AND QUARRY ARE NOT EXPORTED BY NAME and neither was ANVIL before
   * them. Nothing outside this file wants one structure object; the suites
   * reach them through STRUCTURES, which is the list that cannot go stale. */
  STRUCTURES,
  DEFAULT_STRUCTURE,
  structureFor,
  CSS_PATH,
  FAVICON_PATH,
};
