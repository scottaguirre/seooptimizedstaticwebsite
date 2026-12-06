// utils/appHeader.js
//
// The logged-in header: business name, credits, profile menu.
//
// WHY THIS EXISTS
//
// The app had THREE different navigation patterns, one per page:
//
//   /            (form.html)   a real <header> with credits and a profile menu
//   /dashboard                 no header; three buttons at the BOTTOM of the page
//   /jobs/:id                  nothing at all — an <h1> and one CTA when done
//
// So a customer had to relearn where the controls were on every screen, and
// the page they sit on longest — the build progress page — was a dead end with
// no way to reach the dashboard, buy credits or log out.
//
// The progress page mattered most: it is the page shown immediately after a
// build charges 500 credits, and it was the one page that never showed the
// balance.
//
// WHY THIS IS A COPY OF form.html's HEADER RATHER THAN ITS SOURCE
//
// The generator form was explicitly out of scope, so form.html keeps its own
// copy of this markup and this module serves /dashboard and /jobs/:id. That is
// duplication, and duplication drifts — an item added to one menu and not the
// other is exactly the kind of thing nobody notices for months.
//
// test-app-header.js reads BOTH this file and form.html and asserts they offer
// the same links and the same actions. It does not compare markup character by
// character, because classes and whitespace are allowed to differ; it compares
// what the header DOES.
//
// When form.html is eventually switched over, delete its <header> block and
// call appHeader() instead. The drift test then has nothing to compare and
// should be replaced with a plain "form.html has no inline header" assertion.
//
// NOTHING HERE IS NEW. Every link, label and id is reproduced from form.html
// unchanged — same profile menu, same three items, same dynamic credits badge.

// The product's name. It lives in its own module so a SIGNED-OUT page can
// brand its tab without importing the logged-in header — see pageTitle.js.
const {
  APP_NAME, TOOL_BLOG_REPORT, TOOL_MY_SITES, TOOL_MY_CF_SITES,
  /* THE FOUR BUILD-ROW TOOL_ NAMES LEFT THIS IMPORT ON 17 November, when
   * the rows took the verb. They still title their own pages — a LIST of
   * Cloudflare blogs is not "Build Cloudflare Blogs" — they just no longer
   * label anything in this file. */
  /* THE ROWS THAT MAKE SOMETHING SAY SO. Separate from the TOOL_ names
   * because a navigation label and a page title answer different questions
   * — see the note beside these in utils/pageTitle.js. */
  NAV_BUILD_SITE, NAV_GH_SITES, NAV_CF_SITES, NAV_WP_BLOGS, NAV_CF_BLOGS,
  NAV_CF_LOCAL, NAV_CF_BATCH, NAV_LEAD_SCOUT,
} = require('./pageTitle');

/**
 * Stylesheets and CSS the header needs, for the <head>.
 *
 * Bootstrap's own CSS is NOT included: both pages that use this already load
 * it, and loading it twice is a wasted request.
 *
 * bootstrap-icons IS included, because neither page loads it and the profile
 * menu is an icon — without this the header renders an invisible control that
 * still opens a menu when clicked.
 *
 * The two rules are lifted from form.html's inline <style>. Without them the
 * header falls back to Bootstrap's `bg-dark`, which is nearly black, while the
 * generator's header is the navy the rest of the app uses. Same markup, two
 * different-looking headers, which would defeat the point.
 */
function appHeaderAssets() {
  return `
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.1/font/bootstrap-icons.css">
  <style>
    /* All three rules moved here from form.html's inline <style>.
       The bare "header" element rule was the easy one to miss: it gives the
       header its border and drop shadow, and while it lived only in form.html
       the generator's header had them and the other two did not. */
    header {
      border-bottom: 2px #171717 solid;
      box-shadow: 1px 8px 5px #171717;
    }
    .header-background { background: #082d5b !important; }
    .padding-right-header { padding-right: 50px !important; }

    /* BOOTSTRAP'S GREEN IS A LIGHT-BACKGROUND GREEN, and these pages are navy.
     *
     * btn-outline-success paints #198754 — a dark, saturated green chosen to
     * sit on white. On #082d5b it barely separates from the page and reads as
     * a DISABLED button: the first thing anyone asked about it was whether it
     * was greyed out. A control that looks unavailable is worse than a plain
     * one, because the reader does not even try it.
     *
     * Bootstrap 5.3 builds buttons from CSS variables, so this re-points the
     * colour without touching the class anywhere it is used. The lighter
     * green is roughly Bootstrap's own dark-mode success emphasis, brightened
     * enough to carry on a background this dark; the hover still fills solid,
     * so the button behaves exactly as it always did.
     *
     * Here rather than in a route file because every logged-in page draws
     * this header — fixing it in one route would have left the same washed-out
     * green on every other page that ever uses the class. */
    .btn-outline-success {
      --bs-btn-color: #5ddc95;
      --bs-btn-border-color: #5ddc95;
      --bs-btn-hover-color: #06281a;
      --bs-btn-hover-bg: #5ddc95;
      --bs-btn-hover-border-color: #5ddc95;
      --bs-btn-active-color: #06281a;
      --bs-btn-active-bg: #46c47e;
      --bs-btn-active-border-color: #46c47e;
      --bs-btn-disabled-color: rgba(93,220,149,.45);
      --bs-btn-disabled-border-color: rgba(93,220,149,.45);
      --bs-btn-focus-shadow-rgb: 93,220,149;
    }

    /* A TABLE ON THE NAVY, NAMED ONCE.
     *
     * The blog report carries these exact declarations in its own <style>,
     * under a comment saying they were "lifted from the keyword research
     * table so the two read as one app". Two copies, and Static Blogs was
     * about to make a third — at which point the three drift and the app
     * stops reading as one thing, which is the only reason any of them
     * exist.
     *
     * WHY NOT table-dark. Bootstrap's is #212529, a near-black chosen for
     * a white page. On #082d5b it is a black box sitting ON the navy rather
     * than part of it. Transparent lets the page show through and the rows
     * separate by a wash of white instead.
     *
     * A CLASS, NOT A RULE ON table. /blog-sites draws its sites table
     * inside bg-light text-dark — a white card, on purpose. Styling every
     * table from here would paint that one white on white and delete the
     * page, with nothing in the screen being worked on to show it. Opting
     * in is the whole design. */
    .table-navy {
      --bs-table-bg: transparent;
      --bs-table-color: #fff;
      --bs-table-striped-bg: rgba(255,255,255,.07);
      --bs-table-striped-color: #fff;
      --bs-table-hover-bg: rgba(255,255,255,.13);
      --bs-table-hover-color: #fff;
      --bs-table-border-color: rgba(255,255,255,.12);
      color: #fff;
    }

    /* Uppercase, dimmer and never wrapped: a heading labels its column, it
       does not compete with the data under it. */
    .table-navy thead th {
      border-bottom: 2px solid rgba(255,255,255,.35) !important;
      font-size: .8rem;
      letter-spacing: .03em;
      text-transform: uppercase;
      color: rgba(255,255,255,.7);
      white-space: nowrap;
    }

    /* THE ROW NUMBER. Right-aligned and tabular so 9 and 10 put their last
       digit in the same column — a ragged number column drags the eye down
       the wrong edge of the table. Muted, because it labels the row rather
       than saying anything about it, and narrow so it takes width from
       nothing that matters. */
    .table-navy .rownum {
      text-align: right;
      font-variant-numeric: tabular-nums;
      color: rgba(255,255,255,.45);
      width: 1%;
      white-space: nowrap;
      padding-right: .75rem;
    }

    /* A COLUMN WHOSE CONTENT IS ONE UNBROKEN WORD — 31 October, after the
       GitHub column on /admin/blog-domains was pushed off the right of the
       screen with its button cut in half.

       THE CAUSE WAS NOT TOO MANY COLUMNS. It was the Account column
       holding things like "vickishomecarellc.com-aguirreseconds@gmail.com"
       and "Aguirre_Negro:https://southbayhomeinspections.com" — strings
       with no space anywhere in them, which a browser will not break. One
       cell then sets a minimum width nothing else can argue with, and
       every column to its right is pushed out of the viewport.

       NOTE FOR WHOEVER EDITS THIS BLOCK NEXT: it lives inside a JavaScript
       template literal, so a backtick here ends the string and breaks the
       app at require() time. It did, on the first attempt at this comment.

           A TABLE DOES NOT OVERFLOW BECAUSE IT HAS TOO MANY COLUMNS.
           IT OVERFLOWS BECAUSE ONE CELL REFUSES TO GET NARROWER.

       "anywhere" rather than "break-all": it breaks a long word only when
       there is no other option, so an account name that DOES contain
       spaces still wraps at them and stays readable. The ch cap stops the
       column taking more than its share on a wide window. */
    .table-navy .col-tight {
      max-width: 26ch;
      overflow-wrap: anywhere;
    }

    /* The opposite instruction, for a cell holding a control: it gets
       whatever width its content needs and never wraps, because a button
       split across two lines reads as broken. width:1% is the CSS idiom
       for "as narrow as your content allows". */
    .table-navy .col-actions {
      width: 1%;
      white-space: nowrap;
    }
  </style>`;
}

/**
 * Scripts the header needs, for just before </body>.
 *
 *   bootstrap.bundle  the profile dropdown does not open without it
 *   currentUserInfo   fills #user-info and #user-actions from /api/me
 *
 * currentUserInfo.js is what makes the credits badge, the Buy Credits button
 * and the Admin menu appear. It is the SAME script the generator uses, so the
 * header shows exactly the same things in exactly the same states — including
 * the admin-only menu, which appears for admins here as it does there.
 *
 * It returns silently when #user-info or #user-actions are missing, so it is
 * safe on any page that includes it without the header.
 */
function appHeaderScripts() {
  return `
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
  <script src="/js/currentUserInfo.js" defer></script>
  <!-- "Are you sure?" on any form carrying data-confirm. Loaded for every
       page rather than per route, because the prompts it replaces were
       onsubmit attributes that the CSP blocks outright — and a guard kept
       in three separate templates is a guard that goes missing from one of
       them. See public/js/confirmSubmit.js. -->
  <script src="/js/confirmSubmit.js" defer></script>
  <!-- The sidebar row you clicked looks clicked until the next page arrives.
       Every screen here is a full page load and nothing on it changed while
       one was in flight, so a slow response looked like a click that missed.
       Loaded beside the others rather than per route, for the reason given
       just above: a behaviour kept in three templates goes missing from one.
       See public/js/sidebarBusy.js. -->
  <script src="/js/sidebarBusy.js" defer></script>`;
}

/**
 * The header itself.
 *
 * @param {string} [csrfField]  the hidden CSRF input, as res.locals.csrfField.
 *        The logout form POSTs, so without it the POST is rejected and Logout
 *        silently does nothing. Defaults to '' rather than throwing, matching
 *        how the dashboard already writes `${res.locals.csrfField || ''}`.
 */
function appHeader(csrfField = '') {
  // NOT the default parameter alone. `= ''` fires only for undefined, so
  // appHeader(null) interpolated the literal string "null" into the logout
  // form. Both call sites write `res.locals.csrfField || ''` and never pass
  // null today, but a third one will, and a stray "null" in a form is the kind
  // of thing that ships.
  const token = csrfField == null ? '' : String(csrfField);

  return `
  <header class="d-flex justify-content-between align-items-center p-3 bg-dark text-white header-background padding-right-header">
    <div class="d-flex align-items-center">
      <!-- The wordmark is a LINK, and links to "/" — which is the generator.
           The name in the top-left going home is the one navigation
           convention every visitor already knows, and before this it was
           inert <strong> text that did nothing when clicked.

           It also closed a real gap: from the build progress page, starting a
           second site was finish -> dashboard -> Go to Generator. Three clicks
           for the action you most want someone to take right after one
           succeeds. Nothing was added to the header to fix it.

           A HEADER-ONLY CROP OF THE LOGO, not the full lockup.

           three-comets-logo.png is 452x162 and includes the
           "BUILD - OPTIMIZE - RANK FAST" strapline as a separate strip below
           the name (the artwork has two clean bands: y=4-122 is the comets
           and the name, y=131-149 is the strapline).

           In a header that strapline is texture — nobody reads a positioning
           line in app chrome — but it was eating a third of the height. So
           the header uses a crop to 452x127 with the strapline removed,
           and the NAME gets that height instead:

               full logo   @ 50px tall  ->  name renders 37px
               cropped     @ 50px tall  ->  name renders 47px

           Same 82px header, a 27% bigger name. It also beats growing the full
           logo to 63px, which gave a 46px name and a 95px header.

           This is the ordinary brand practice: a full lockup for the site and
           the deck, a compact version for UI. The full file stays in
           public/img for everything else.

           width and height are explicit so the header does not jump while the
           image loads. They must match the FILE, which is 452x127 here. -->
      <a href="/" class="d-inline-flex align-items-center text-decoration-none">
        <img src="/img/three-comets-logo-header.png"
             alt="${APP_NAME}"
             width="178" height="50">
      </a>

      <!-- THE PRIMARY ACTION, named in the customer's words.
           "Build a Website", not "Generator" — generator is our internal name
           for the tool; a customer is thinking about the outcome. It also
           matches the logo's own strapline, BUILD - OPTIMIZE - RANK FAST, so
           the brand's verb and the app's main action are the same word.

           A BUTTON. It shipped as a plain text link for about an hour, on the
           reasoning that a second button would compete with the yellow Buy
           Credits one. That was the wrong thing to optimise: Edwin looked at
           it and said it read as a phrase rather than something clickable, and
           an affordance nobody recognises is worth nothing however tidy the
           hierarchy. Discoverability first.

           ON THE LEFT, beside the logo, because it is navigation as much as
           an action — this is where people look for "take me to the thing".

           "Build a Website", NOT "Website Builder". A button takes a VERB: it
           says what happens when you press it. "Website Builder" is a noun
           that names a tool, so on a button it reads as a label. It is also
           the category name — Wix and Squarespace are website builders — so
           it describes the software rather than what the customer gets.

           The logo links here too, by convention. This is the visible version
           of the same destination. -->
      <!-- THE BUILD BUTTON MOVED TO THE SIDEBAR on 23 September. It was here,
           blue and beside the logo, until the tools column existed — and then
           "Build a Website" appeared twice on the same screen, which Edwin
           spotted immediately. One action, one place.

           It kept its colour. appSidebar() renders it as the same solid blue
           button, because the reasoning behind that colour did not change:
           building a website is the end, buying credits is the means, and the
           hierarchy has to say so.

           THE COST, recorded rather than hidden: pages WITHOUT a sidebar —
           /dashboard, /buy-credits, /blog-sites, /admin — now reach the
           wizard only through the logo, and "the wordmark links home" is a
           real convention but an invisible one. The fix is to give those
           pages the sidebar too, not to put the button back. -->
    </div>

    <div class="d-flex align-items-center gap-3">

      <!-- Actions area (Buy credits + Admin menu) -->
      <div id="user-actions"></div>

      <!-- Profile Icon + Dropdown -->
      <div class="dropdown">
        <i class="bi bi-person-circle fs-4 dropdown-toggle"
           role="button"
           id="profileMenuButton"
           data-bs-toggle="dropdown"
           aria-expanded="false"
           style="cursor: pointer;">
        </i>

        <ul class="dropdown-menu dropdown-menu-end dropdown-menu-dark" aria-labelledby="profileMenuButton">

          <!-- WHO AM I SIGNED IN AS. Moved here from the left of the header
               on 21 September.

               It is identity, not navigation, and it was sitting in the slot
               where navigation belongs — which is why there was no room for
               "Build a Website". Behind the profile icon is where every app
               puts the account address and where people look for it.

               It was also the widest thing in the header, so the header no
               longer overflows on a narrow screen.

               KEEP id="user-info". public/js/currentUserInfo.js fills it from
               /api/me and does not care where it sits, so moving the element
               needed no JavaScript change at all. Renaming the id would
               silently empty it — the script returns early when the id is
               missing, with no error anywhere. -->
          <li>
            <span id="user-info" class="dropdown-item-text small text-white-50"></span>
          </li>
          <li><hr class="dropdown-divider"></li>

          <li><a class="dropdown-item" href="/dashboard">My Dashboard</a></li>

          <!-- MY SITES LEFT THIS MENU ON 16 NOVEMBER and is a sidebar row
               now — see TOOL_MY_SITES in utils/pageTitle.js.

               It was put here on 30 October because the route had been
               mounted since the editor was built with nothing linking to
               it, and a dropdown under an avatar was better than nothing.
               It is not better than the tools column, and Edwin's call was
               that it should not be in both: every other tool lives in
               exactly one place, and two entry points is two things to
               keep in step for one screen. -->

          <li><a class="dropdown-item" href="/buy-credits">Buy Credits</a></li>
          <li><hr class="dropdown-divider"></li>
          <li>
            <form action="/logout" method="POST" class="px-3">
              ${token}
              <button class="btn btn-danger btn-sm w-100">Logout</button>
            </form>
          </li>
        </ul>
      </div>

    </div>
  </header>`;
}

/**
 * Fill {{HEADER_ASSETS}}, {{HEADER}} and {{HEADER_SCRIPTS}} in a page's HTML.
 *
 * WHY THIS EXISTS RATHER THAN CALLING THE THREE FUNCTIONS AT EACH PAGE
 *
 * billingRoute, blogSitesRoute and exportWpThemeRoute each build their pages
 * through a `page({ title, body })` helper and then `send(res, spec)`. Between
 * them that is TWENTY call sites — but `page()` never receives `res`, so the
 * CSRF token the logout form needs is not in scope there.
 *
 * `send()` is: it already takes `res`. So `page()` writes the placeholders and
 * `send()` fills them, which is one line changed per route file instead of
 * twenty, and the token comes from the one place that has it.
 *
 * Same placeholder names as src/views/form.html, on purpose — one pattern for
 * "this page has the app header", whether the page is a file or a template
 * literal.
 *
 * NOTE: no {{CSRF}} hazard here. These files interpolate
 * `${res.locals.csrfField}` directly into their own forms rather than using a
 * placeholder, so there is no second substitution pass to order this against.
 *
 * @param {string} html  a page containing the placeholders
 * @param {object} res   Express response, for res.locals.csrfField
 */
/**
 * The tools a signed-in customer can reach, as a left-hand column.
 *
 * WHY THIS LIVES HERE, BESIDE THE HEADER
 *
 * For the reason the header does: the moment a nav exists in two files, one
 * of them falls behind. A tool added to the sidebar has to appear on every
 * page that has a sidebar, and the only way to guarantee that is for there to
 * be one sidebar.
 *
 * WHY A SIDEBAR AT ALL
 *
 * Blog Automation spent weeks with no entry point anywhere in the app — it
 * was reachable only by typing /blog-sites, which means for every customer
 * who had not been told about it, the feature did not exist. The dashboard
 * card fixed that one. This fixes the general case: a tool that is not linked
 * from somewhere a customer looks is a tool nobody uses.
 *
 * It sits in the empty column beside the wizard card, which was dead space.
 * On a phone it drops above the content rather than squeezing it.
 *
 * @param {string} current  the path of the page being rendered, so its own
 *   entry is marked rather than offered as somewhere to go.
 */
function appSidebar(current = '') {
  const here = String(current || '').split('?')[0].replace(/\/+$/, '') || '/';

  /* GROUPED SINCE 16 NOVEMBER, and the grouping is the point rather than
   * decoration. Edwin: *"the options to build websites or blogs are a
   * little disorganized… a better and more intuitive user experience"*.
   *
   * WHAT WAS WRONG WAS NOT THE ORDER. The seven rows named themselves on
   * three different axes at once —
   *
   *     by what it makes    Build a Website, Build WP blogs
   *     by where it hosts   Build Cloudflare Blogs, Build Cloudflare Websites
   *     by activity         Blog Report, Dashboard
   *
   * — so "Build a Website" and "Build Cloudflare Websites" read as the same
   * thing and are not, and the difference is not the one the labels state.
   *
   *     A LIST THAT ANSWERS A DIFFERENT QUESTION ON EVERY LINE IS NOT A
   *     LIST, IT IS SEVEN LISTS OF ONE.
   *
   * Now every row under a heading answers the same question, the verb is
   * said once in the heading instead of five times down the column, and
   * making is separated from looking at what was made.
   *
   * `group` IS A STRING, NOT AN INDEX, so reordering this array cannot
   * silently reassign a row to another heading — the same reason
   * isLocalOptions() in the wizard compares against a value rather than
   * against SITE_MODES[1]. */
  const tools = [
    // `cta` marks the primary action, which wears the solid blue the header
    // used to. It is the END the other tools are means to.
    { group: 'Websites', href: '/', icon: 'bi-magic', label: NAV_BUILD_SITE, cta: true },

    /* CLOUDFLARE AND GITHUB SIT UNDER THE SAME HEADING AS THE GENERATOR
     * because all three make a website; what differs is where it lands.
     * That is the axis the heading declares, so the rows are free to name
     * only the host. */
    /* THE GITHUB ROWS ARE GONE FROM THE SIDEBAR — 28 November, Edwin:
     * "I would like to use those domains with cloudflare and not show the
     * github option in the sidebar."
     *
     * HIDDEN, NOT DELETED, AND THE DIFFERENCE IS THE POINT. The routes,
     * utils/github/ and its suites all still work: /github-sites and
     * /my-sites answer if you type them. What has gone is the way in.
     *
     * WHY NOT DELETE: setupDomain.js creates the root repository, turns
     * Pages on, sets the custom domain and ticks Enforce HTTPS, and it
     * exists because doing those by hand took 7-y.xyz down on 29 October.
     * Domains are still served by GitHub today. Deleting the code while
     * live sites depend on it leaves no way to fix one.
     *
     * TO PUT THEM BACK: restore these two rows. Nothing else changed.
     *
     *   { group: 'Websites', href: '/github-sites', icon: 'bi-github', label: NAV_GH_SITES },
     *   { group: 'Manage',   href: '/my-sites',     icon: 'bi-folder2-open', label: TOOL_MY_SITES },
     */
    /* THE BUILD ROW POINTS AT THE WIZARD, NOT AT THE LIST — 17 November.
     *
     * It pointed at `/cloudflare-sites` for a day, and `/cloudflare-sites`
     * is the LIST. So this row opened a table of published websites while
     * the row directly above it opened a wizard, under a heading that says
     * "Build websites". Edwin pressed it expecting the wizard:
     *
     *     *"The cloudflare website button takes me to the same old screen
     *     that was before"*
     *
     *     A HEADING IS A PROMISE EVERY ROW BENEATH IT HAS TO KEEP.
     *
     * The list did not disappear; it moved to MANAGE, where GitHub's list
     * already was. Both products now read the same way down the sidebar. */
    { group: 'Websites', href: '/cloudflare-sites/new', icon: 'bi-globe', label: NAV_CF_SITES },

    /* CLOUDFLARE LOCAL AUTOMATION CAME OFF THE SIDEBAR ON 4 DECEMBER —
     * Edwin: "Remove the option from the sidebar (do not delete the actual
     * code): Cloudflare Local Automation."
     *
     * HIDDEN, NOT DELETED, exactly like the two GitHub rows above it.
     * /local-automation still serves the wizard with both meta tags and its
     * own layout list; test-local-automation.js still proves all of it. The
     * only thing gone is the way in from the column.
     *
     * WHAT IT WAS, so the row can be judged rather than just restored:
     *
     *   Build GitHub Websites        eleven pages -> GitHub Pages
     *   Cloudflare Local Automation  eleven pages -> Cloudflare
     *   Build Cloudflare Websites    a template site -> Cloudflare
     *
     * It was the PAIR of the GitHub row, not a second version of the row
     * below it — the two Cloudflare rows build different products, which is
     * why this one was never called "Build Cloudflare Websites" as its
     * shape would suggest. Edwin named it on 17 November and kept the name
     * when shown it broke his own "add the word Build" rule.
     *
     * NAV_CF_LOCAL IS STILL IMPORTED AND STILL EXPORTED. The label is what
     * the restore line needs and what test-local-automation.js asserts; a
     * constant removed here would make putting the row back a rewrite
     * rather than a paste. To restore:
     *
     *   { group: 'Websites', href: '/local-automation',
     *     icon: 'bi-stars', label: NAV_CF_LOCAL },
     */

    /* ADDED 20 November, AND ADDED HERE AT THE SAME TIME AS THE ROUTE.
     *
     * This list carries a warning a few rows up about a screen that shipped
     * with nothing linking to it, reachable only by typing its URL — and
     * the edit screen then did it again. A door whose whole purpose is to
     * save somebody seven trips through a form is worth nothing if they
     * cannot find it.
     *
     * BESIDE THE OTHER TWO CLOUDFLARE ROWS, because it builds the same
     * product by a third route: a form once, a form seven times, or a
     * file. */
    { group: 'Websites', href: '/batch-sites', icon: 'bi-filetype-csv', label: NAV_CF_BATCH },


    /* THE SECOND BATCH ROW WENT ON 4 DECEMBER, and this note is what is
     * left of it.
     *
     * There were two: `/batch-sites` ("Build a Batch of 7 Sites") and
     * `/batch-13-sites` ("Build 13 Local Websites"). Edwin asked for one:
     * *"is there a way to replace the 2 options we have now… to just have
     * one option… that does the same thing?"*
     *
     * THEY WERE ALWAYS ONE SCREEN MOUNTED TWICE. The CSV carries a trade
     * and a city per row, so both files were the same parser reading two
     * spreadsheets; the doors differed by a label and a cap. Merging them
     * removed a row, a route, a template and a constant — and no parsing.
     *
     * THE ROUTE IS GONE TOO, unlike the GitHub rows above it, which were
     * hidden and still answer. A second mount of the same screen has
     * nothing to keep working for. To restore it, put back the second
     * entry in DOORS in routes/csvBatchRoute.js and the line that was here:
     *
     *   { group: 'Websites', href: '/batch-13-sites',
     *     icon: 'bi-grid-3x3-gap', label: NAV_CF_BATCH_13 },
     */

    /* ADDED 23 October, on Edwin's instruction, and HERE rather than at the
     * end because the column reads as a sequence: build a site, find the
     * words, build the blogs, read how they are doing.
     *
     * It had one entry point before this — a small green button in the
     * top-right corner of the Build WP blogs page. So the report covering
     * EVERY blog, WordPress and Cloudflare both, was reachable only from one
     * of the two tools it reports on, and only if you read a page action as
     * navigation. From Build Cloudflare Blogs there was no route to it.
     *
     * The milder form of the failure this list's own comment describes:
     * not unreachable, just somewhere nobody looks. */
    { group: 'Blogs', href: '/blog-sites', icon: 'bi-journal-text', label: NAV_WP_BLOGS },

    /* ADDED THE DAY THE SCREEN SHIPPED, and only because Edwin asked where
     * the feature was. The route went live with nothing linking to it —
     * which is exactly the failure described a few lines above this list,
     * committed again by the person who had just read the warning.
     *
     * A tool that is not linked from somewhere a customer looks is a tool
     * nobody uses. */
    { group: 'Blogs', href: '/static-blogs', icon: 'bi-cloud', label: NAV_CF_BLOGS },

    /* ADDED 7 November, IN THE SAME COMMIT AS THE ROUTE — which is the only
     * lesson the line above it has to teach. That one shipped a day late
     * because the screen went live with nothing linking to it, and Edwin
     * had to ask where the feature was.
     *
     * NEXT TO THE BLOGS ONE, because the two are one choice made twice:
     * same Cloudflare accounts, same domain pool, same Pages deploy, and
     * the labels differ in one word. Dropped at the end of the list it
     * would read as a fourth unrelated tool. */
    /* MANAGE — THE ROWS THAT LOOK AT WHAT EXISTS rather than make more.
     *
     * Mixed into one flat list, "Blog Report" sat between two Build rows
     * and read as a third thing to build. Separating the verbs is most of
     * what made the column hard to scan.
     *
     * /my-sites ARRIVES HERE TODAY and leaves the account dropdown in the
     * header, where it had been since 30 October. See TOOL_MY_SITES. */
    /* TOOLS BEFORE MANAGE, AND THAT ORDER SETTLES AN ARGUMENT WITH 23
     * OCTOBER rather than ignoring it.
     *
     * Edwin asked then for Blog Report to sit IMMEDIATELY AFTER Keyword
     * Research, and test-app-header.js asserts the adjacency by index
     * because the position WAS the request: the flat column read as a
     * sequence — build a site, find the words, build the blogs, read how
     * they are doing.
     *
     * Grouping by kind is a different organising principle, and the two
     * can disagree: Keyword Research is a tool and Blog Report is a thing
     * you read, so by kind they belong in different groups.
     *
     *     WHEN A NEW RULE WOULD BREAK AN OLD REQUEST, CHECK WHETHER IT
     *     ACTUALLY HAS TO. Here it does not.
     *
     * Putting Tools above Manage leaves Keyword Research as the last row
     * before Blog Report, so the adjacency survives the regrouping and the
     * old test still passes unchanged. Reordering these two groups is the
     * only thing holding that, which is why it is written down. */
    /* LEAD SCOUT — 6 December. In Tools, and not under Websites, which is
     * the whole of what the grouping is for: every row under Websites
     * builds one, and this one finds the businesses that need one. It sits
     * with Keyword Research because they are the two rows that answer a
     * question instead of producing a site.
     *
     * ABOVE Keyword Research, NOT BELOW IT, and that is load-bearing
     * rather than taste — Blog Report has to stay the row immediately
     * after Keyword Research, which test-app-header.js asserts by order.
     * A row inserted between them breaks a request Edwin made on 23
     * October, and the only visible symptom would be a sidebar that reads
     * slightly wrong. */
    { group: 'Tools', href: '/lead-scout', icon: 'bi-binoculars', label: NAV_LEAD_SCOUT },
    { group: 'Tools', href: '/keyword-research', icon: 'bi-search', label: 'Keyword Research' },

    { group: 'Manage', href: '/blog-report', icon: 'bi-clipboard-data', label: TOOL_BLOG_REPORT },
    /* "My GitHub Websites" REMOVED WITH THE BUILD ROW ABOVE. A list of
     * GitHub websites under Manage, with no way to build one, is a door
     * to half a product. See the note in the Websites group. */
    { group: 'Manage', href: '/cloudflare-sites', icon: 'bi-globe', label: TOOL_MY_CF_SITES },
    { group: 'Manage', href: '/dashboard', icon: 'bi-speedometer2', label: 'Dashboard' },
  ];

  const link = ({ href, icon, label, cta }) => {
    const active = here === href.replace(/\/+$/, '') || (href === '/' && here === '/');

    const classes = ['app-sidebar-link'];
    if (cta) classes.push('app-sidebar-cta');
    if (active) classes.push('app-sidebar-link-active');

    return `
      <a href="${href}"
         class="${classes.join(' ')}"
         ${active ? 'aria-current="page"' : ''}>
        <i class="bi ${icon}" aria-hidden="true"></i>
        <span>${label}</span>
      </a>`;
  };

  /* THE HEADINGS COME FROM THE ROWS, IN THE ORDER THE ROWS APPEAR.
   *
   * Not from a separate list of group names. A second list is a second
   * thing to keep in step, and the failure when it drifts is a heading
   * with nothing under it or a row that silently vanishes — neither of
   * which throws. Here a group exists exactly as long as something is in
   * it, and reordering the array is the only way to reorder the sidebar.
   *
   * A ROW WITH NO `group` STILL RENDERS, ungrouped, at the top. Nothing
   * relies on that today; it means a tool added in a hurry appears rather
   * than disappearing into a heading that does not exist. */
  const order = [];
  const byGroup = new Map();

  for (const tool of tools) {
    const name = tool.group || '';

    if (!byGroup.has(name)) {
      byGroup.set(name, []);
      order.push(name);
    }

    byGroup.get(name).push(tool);
  }

  const items = order.map((name) => {
    const rows = byGroup.get(name).map(link).join('');

    return name
      ? `<div class="app-sidebar-group">${name}</div>${rows}`
      : rows;
  }).join('');

  // Wrapped in a SHELL that the stylesheet positions. Every page includes the
  // sidebar the same way — immediately after the header, outside its own
  // content container — so the column lands in the same place whatever that
  // page's layout is. Putting it inside each page's grid is what made the
  // wizard's tools sit 250px right of the research page's.
  return `
    <div class="app-sidebar-shell">
      <nav class="app-sidebar" aria-label="Tools">
        ${items}
      </nav>
    </div>`;
}

/**
 * The sidebar's styles, for pages that include one.
 *
 * Separate from appHeaderAssets so a page without a sidebar does not carry
 * rules for one. Appended by the page's own route.
 */
function appSidebarAssets() {
  return `
  <style>
    /* The column's width, named once. It is needed in three places now — the
       body's padding, the column itself, and the negative margin that lets
       the header escape that padding — and three copies of 232px is three
       chances to change two of them. */
    :root { --app-sidebar-width: 232px; }

    .app-sidebar {
      display: flex;
      flex-direction: column;
      gap: .25rem;
      /* Roomier at the top, so the list starts clear of the header instead of
         crowding up under its shadow. */
      padding: 1.75rem .75rem 1rem;
    }

    /* KEPT, THOUGH THE SIDEBAR NO LONGER DRAWS ONE. The single "Tools"
       title was replaced by per-group headings on 16 November; the rule
       stays because other pages' stylesheets are appended beside this one
       and a dangling class is cheaper than hunting for the last user. */
    .app-sidebar-title {
      color: rgba(255,255,255,.55);
      font-size: .75rem;
      letter-spacing: .08em;
      text-transform: uppercase;
      padding: 0 .75rem .5rem;
    }

    /* THE GROUP HEADINGS. Same type as the title they replaced, so the
       column did not change voice — what changed is that there are now
       three or four of them instead of one.

       MARGIN-TOP ON ALL BUT THE FIRST, via the sibling selector rather than
       :not(:first-child), because the first group may be preceded by an
       ungrouped row. */
    /* READ AS HEADINGS, NOT AS FOOTNOTES — Edwin, 5 December: "what can we do
       to make a ui separation between the section to build websites and the
       section to build blogs?"

       They were 55% white against rows at 80%, which inverts the hierarchy:
       the label that divides the column was quieter than the things it
       divides. 75% and a heavier weight puts them back on top without making
       them compete with an active row. */
    .app-sidebar-group {
      color: rgba(255,255,255,.75);
      font-size: .7rem;
      font-weight: 600;
      letter-spacing: .09em;
      text-transform: uppercase;
      padding: 0 .75rem .35rem;
    }

    /* AND A HAIRLINE ABOVE EACH ONE.

       A 1px rule divides a column more than any amount of whitespace does,
       and it costs nothing in markup — which is why it was preferred over
       colour-coding the groups, the other option on the table. That one
       needed a class per row and would have been loud in a column this
       narrow.

       ON THE SIBLING SELECTOR, NOT :not(:first-child), for the reason the
       margin already used it: the first group may be preceded by an
       ungrouped row, and a rule above the topmost heading would hang under
       the header with nothing above it to separate.

       .09 ALPHA. At .15 it reads as a table border; below .06 it disappears
       on this navy at any brightness but full. */
    .app-sidebar-link + .app-sidebar-group {
      margin-top: 1.75rem;
      padding-top: 1.1rem;
      border-top: 1px solid rgba(255,255,255,.09);
    }

    .app-sidebar-link {
      display: flex;
      align-items: center;
      gap: .6rem;
      padding: .6rem .75rem;
      border-radius: .5rem;
      color: rgba(255,255,255,.8);
      text-decoration: none;
      font-size: 1rem;
      line-height: 1.2;
    }

    .app-sidebar-link:hover {
      background: rgba(255,255,255,.08);
      color: #fff;
    }

    /* The page you are already on is marked, not offered. */
    .app-sidebar-link-active {
      background: rgba(255,255,255,.14);
      color: #fff;
      font-weight: 600;
    }

    .app-sidebar-link i { font-size: 1.05rem; opacity: .85; }

    /* GOING THERE. Set by public/js/sidebarBusy.js on the row that was
       clicked, and cleared by nothing: the document is replaced when the
       new page arrives, which takes this with it.

       THE ICON IS REPLACED, NOT COVERED. A spinner added beside the icon
       would shift the label; swapping what the existing box draws keeps
       every row exactly where it was, which matters because the thing
       being reported is that the page has NOT moved yet. */
    .app-sidebar-link-busy { opacity: .72; cursor: progress; }

    .app-sidebar-link-busy i::before { content: ""; }

    .app-sidebar-link-busy i {
      display: inline-block;
      width: 1.05rem;
      height: 1.05rem;
      border: 2px solid currentColor;
      border-right-color: transparent;
      border-radius: 50%;
      vertical-align: -.15em;
      animation: app-sidebar-spin .7s linear infinite;
    }

    @keyframes app-sidebar-spin { to { transform: rotate(360deg); } }

    /* THE CURTAIN, while the next page is on its way. Added 17 November on
       top of the busy row: the row answers "did my click register", this
       answers "the app is working and is not ready for you yet", which on a
       slow load is the part a single dimmed line in a column does not
       carry.

       NO DELAY AND NO TEXT — Edwin's call. A plain navigation has nothing
       to report beyond "wait", which is what a spinner already means.

       POINTER-EVENTS ARE NOT DISABLED. The overlay covers the page, so
       clicks land on it rather than on what is underneath — which is the
       point: the page beneath is about to be replaced, so a click there
       would go nowhere.

       AND EVERY WORD OF THIS COMMENT SHIPS. A <style> block goes to the
       browser as written, so these notes are in the HTML of every page the
       header renders — unlike a comment in a .js file, which is served once
       and cached. test-static-blogs.js checks that a clean save reports no
       missing links by scanning the page for one particular word; the first
       draft of this note happened to use it, and failed a suite three
       products away.

           A COMMENT IN A SHIPPED STYLESHEET IS PAGE CONTENT, and every
           assertion anybody makes about a whole page can read it. */
    .app-nav-overlay {
      position: fixed;
      inset: 0;
      z-index: 9998;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(8, 45, 91, .72);
      cursor: wait;
    }

    .app-nav-overlay__spinner {
      width: 3.5rem;
      height: 3.5rem;
      border: .3rem solid rgba(255,255,255,.35);
      border-right-color: #fff;
      border-radius: 50%;
      animation: app-sidebar-spin .7s linear infinite;
    }

    /* Below the wizard's own overlay at 9999, so a build that is generating
       is never covered by a navigation curtain. */

    @media (prefers-reduced-motion: reduce) {
      .app-nav-overlay__spinner { animation: none; }
    }

    /* SOMEBODY WHO HAS ASKED FOR LESS MOTION STILL GETS THE ANSWER, just
       not a spinning one: the ring stops and the row stays dimmed. */
    @media (prefers-reduced-motion: reduce) {
      .app-sidebar-link-busy i { animation: none; }
    }

    /* THE PRIMARY ACTION, in the blue it wore in the header. Bootstrap's own
       --bs-primary, so it stays in step with the rest of the app rather than
       being a hard-coded hex that drifts. */
    .app-sidebar-cta {
      background: var(--bs-primary, #0d6efd);
      color: #fff;
      font-weight: 600;
      margin-bottom: .5rem;
    }

    .app-sidebar-cta:hover {
      background: var(--bs-primary, #0b5ed7);
      filter: brightness(1.08);
      color: #fff;
    }

    .app-sidebar-cta i { opacity: 1; }

    /* Being the current page must not make the button look disabled or grey,
       which the plain active rule would do by overriding its background. */
    .app-sidebar-cta.app-sidebar-link-active {
      background: var(--bs-primary, #0d6efd);
      box-shadow: inset 0 0 0 2px rgba(255,255,255,.55);
    }

    /* FIXED, and the two earlier attempts are worth recording because both
       looked right in the file and wrong on screen.

       ABSOLUTE WITH NO TOP OFFSET was the first. It keeps the element at its
       STATIC position — wherever the {{SIDEBAR}} placeholder happens to sit
       in that page's markup, after whatever precedes it. So the column began
       near the top of step 2 of the wizard and most of the way down step 1,
       and the divider was a floating segment in the middle of the page rather
       than a line down the side of it.

       ADDING bottom:0 AND A POSITIONED BODY fixed the length and not the
       start: the top still came from the markup, so the line ran from an
       arbitrary point to the end of the page.

       Fixed has neither problem — it ignores where the element sits in the
       document — and it is also what the column should do anyway: the tools
       stay put while the page scrolls.

       Its one cost is needing the header's height for the top offset, which
       the comment here previously called a number that goes stale. It is,
       so it is not hard-coded: the script below measures the header and
       writes --app-header-height, and the value in the CSS is only the
       fallback for the moment before that runs.

       Below 992px it stacks above the content in normal flow, because a
       column that narrow is worse than no column. */
    @media (min-width: 992px) {
      body:has(.app-sidebar-shell) {
        padding-left: var(--app-sidebar-width);
      }

      /* THE HEADER SPANS THE PAGE, the column does not push it.

         body's padding-left is what holds the content clear of the column,
         and the header is inside that body, so it was being indented by the
         same 232px — leaving a bite out of the top-left corner where the
         column met it. Pulling it back by the padding and widening it by the
         same amount puts it back across the full width. */
      body:has(.app-sidebar-shell) > header {
        margin-left: calc(var(--app-sidebar-width) * -1);
        width: calc(100% + var(--app-sidebar-width));
      }

      .app-sidebar-shell {
        position: fixed;
        left: 0;

        /* From the bottom edge of the header to the bottom of the window.
           The fallback is the header's height today — 1rem padding, a 50px
           logo, 1rem padding, a 2px border — and it is only ever on screen
           for the instant before the script measures the real one. */
        top: var(--app-header-height, 84px);
        bottom: 0;

        width: var(--app-sidebar-width);
        border-right: 1px solid rgba(255,255,255,.1);

        /* A tools list longer than the window scrolls inside its own column
           rather than being cut off by the fixed height above. */
        overflow-y: auto;
      }
    }
  </style>
  <script>
    /* The header's real height, measured rather than assumed.

       Everything about the header is fluid — the logo swaps, the padding is
       Bootstrap's, a second row could appear at a narrow width — so any
       number written into the CSS is right until somebody edits the header
       and then silently wrong. This reads it and keeps reading it.

       Defensive throughout: the script is in the HEAD, so the header does not
       exist yet on first run, and it ships on pages that may have no header
       at all. Every path returns quietly rather than throwing into a page
       whose only fault is not having a sidebar. */
    (function () {
      function measure() {
        var header = document.querySelector('header');
        if (!header) return;

        var height = Math.round(header.getBoundingClientRect().height);
        if (!height) return;

        document.documentElement.style.setProperty(
          '--app-header-height', height + 'px');
      }

      function watch() {
        measure();

        var header = document.querySelector('header');
        if (!header) return;

        // The header grows when the credits badge loads, and again if the
        // window narrows enough to wrap it. A one-off measurement would be
        // taken before either.
        if (typeof ResizeObserver === 'function') {
          new ResizeObserver(measure).observe(header);
        } else {
          window.addEventListener('resize', measure);
        }
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', watch);
      } else {
        watch();
      }
    })();
  </script>`;
}

function withAppHeader(html, res) {
  const token = (res && res.locals && res.locals.csrfField) || '';

  // The path being rendered, so the sidebar can mark its own entry. Express
  // hangs the request off the response; a page rendered without one simply
  // marks nothing, which is the right failure.
  const here = (res && res.req && res.req.path) || '';

  return String(html == null ? '' : html)
    .replace(/{{HEADER_ASSETS}}/g, appHeaderAssets() + appSidebarAssets())
    .replace(/{{HEADER_SCRIPTS}}/g, appHeaderScripts())
    .replace(/{{HEADER}}/g, appHeader(token))
    .replace(/{{SIDEBAR}}/g, appSidebar(here));
}

module.exports = {
  appHeader,
  appHeaderAssets,
  appHeaderScripts,
  appSidebar,
  appSidebarAssets,
  withAppHeader,
};
