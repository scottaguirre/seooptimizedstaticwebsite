# Working notes

Read this before changing anything. A new session starts with no memory of the
last one, so what is written down here is all there is.

## HOW TO ANSWER EDWIN — bullet points, every time

Edwin asked for this repeatedly across weeks — *"please clear bullet points"*,
*"explain this clear bullet points"*, *"Answer in clear, simple bullet points,
always"* — and on 25 October asked for it to be WRITTEN DOWN so he would stop
having to ask. It was never written down before that. That is the failure being
fixed here: a preference repeated out loud five times and recorded nowhere.

**The rule:**

- **Answer in bullet points.** Not paragraphs that happen to contain a list.
  The default shape of an answer to Edwin is bullets.
- **One idea per bullet.** If a bullet needs a semicolon to hold two thoughts,
  it is two bullets.
- **Bold the thing being claimed**, so the answer can be skimmed and the
  skim is still correct.
- **Short headings between groups** when an answer covers more than one
  subject, so he can find the part he cares about without reading the rest.
- **Prose is the exception, not the default.** It is allowed only for a
  one-line answer, a direct yes/no, or owning a mistake in a sentence.
- **This applies to explanations, diagnoses, options, status reports and
  architecture answers** — i.e. almost everything. It is not only for lists.

**And the thing not to do:** do not write four paragraphs and then append a
bulleted summary. That is still four paragraphs he did not ask for.

## DO NOT TOUCH — hand-written CSS

Edwin styled these by hand on 10 September 2026. They are deliberate aesthetic
choices, not generated output, and nothing in an automated change should
rewrite, reformat or "tidy" them:

    src/css/themes/style2.css
    src/css/themes/style3.css
    src/css/themes/style4.css
    src/css/themes/style5.css
    src/css/themes/style6.css

`src/css/themes/style.css` was last changed earlier and is not part of that
batch, but treat it the same way unless asked otherwise.

## Hand-styled app pages — SAY WHEN YOU CHANGE HOW THEY LOOK

**This was a DO NOT TOUCH rule until 24 September 2026. Edwin lifted it:**
*"the do not touch was a while back, now we can forget about that but let me
know when it's needed."*

So the rule is no longer "ask before touching presentation". It is: **change
what the work needs, and say plainly in the reply that you changed how a page
looks, and what.** The reason for the original rule still stands — these are
deliberate aesthetic choices, not generated output — so the cost of a silent
restyle is that Edwin finds it on screen rather than in a sentence.

Still true, and still worth keeping to:

- Don't reformat or "tidy" markup and CSS that the change did not require.
- Prefer a new stylesheet for a new control over rules pasted into a page's
  `<style>` block — `/logo-shape-picker.css` and `/business-type-picker.css`
  are that pattern.
- Take colours from classes the page already loads rather than inventing
  them, unless the job is a colour.

Edwin also restyled the app's own pages by hand: login, dashboard, blog sites
and others. Those pages have no stylesheet of their own — the markup and its
styling are written INLINE in the route files and the view templates, so the
CSS and the logic sit in the same file:

    src/views/login.html
    src/views/signup.html
    src/views/form.html

    routes/authRoute.js        login, signup, dashboard
    routes/blogSitesRoute.js
    routes/billingRoute.js
    routes/adminRoute.js
    routes/jobRoute.js
    routes/passwordRoute.js
    routes/downloadZipRoute.js
    routes/exportWpThemeRoute.js
    routes/formRoute.js

Which means a change to how one of them looks lives in the same file as the
logic, and is easy to make by accident while editing something else. That is
the reason for the reporting rule above: not that these files are off limits,
but that a change to them is invisible until somebody loads the page.

`utils/renderAuthPage.js` fills `{{CSRF}}`, `{{ALERT}}` and `{{EMAIL}}` into the
view files. Its alert markup is presentation too.

**What changed on these pages on 24 September**, while the old rule was still
in force and each was asked for by name:

- `login.html`, `signup.html` and the `page()` shell in `passwordRoute.js`
  gained a viewport meta tag and `/js/passwordToggle.js`, which builds a
  show/hide button beside every password field.
- `form.html` gained `/business-type-picker.css` and
  `/js/businessTypePicker.js`, and wizard step 1 stopped being a `<select>`.

Neither touched a class, colour, spacing, `<style>` block or inline style, and
both build their controls at runtime — so with JavaScript off those pages are
byte for byte what they were.

## THE COST REPORT DOES NOT MEASURE THE SITE GENERATOR — found 27 October 2026

`cost-report.js` counts exactly one kind of model call:

    const MODEL_EVENTS = new Set(['services.suggested']);

**That is the service-name suggester and nothing else.** Not the page bodies,
not About Us, not the metadata, not the reviews, not the FAQ, not the location
pages. A whole site generation shows up as zero.

**AND THE DATA COULD NOT BE COUNTED EVEN IF THE EVENTS WERE LISTED**, because
every generator prints its usage to stdout rather than through the logger:

    console.log("generatePagesContent usage:", response.usage);
    console.log("generateAboutuscontent usage:", response.usage);
    console.log("generateMetaData usage:", response.usage);
    console.log("generateReview usage:", response.usage);

That goes to pm2's log, not `logs/app.log`, and it is a pretty-printed object
rather than a JSON line with `event`, `inputTokens` and `outputTokens` — so
the parser would skip it anyway.

**WHAT THIS COST, ON 27 OCTOBER.** Asked what a site costs, I answered twice
from the report — "$0.01 a call, about 25 cents a site" — before noticing the
report excludes the thing being measured. Both answers were withdrawn. The
real figure came from `pm2 logs webgen --nostream | grep -A 8 'usage: {'` and
is in the Local Website Options entry above.

    A REPORT THAT OMITS WHAT YOU ARE MEASURING IS WORSE THAN NO REPORT.
    IT ANSWERS.

The file's own header already admits one undercount — keyword seeds not
logging their tokens — which is what made the omission read as complete.

**THE FIX, WHEN SOMEBODY TOUCHES IT:** have the generators log through `log`
with token fields, then add their event names to `MODEL_EVENTS`.
`generateFaqAnswers.js` already reaches for `log.external('openai', …)` on
failure; it just does not log usage on success.

**ALSO UNMEASURED:** the People Also Ask fetch. `fetchPeopleAlsoAsk.js` runs a
DataForSEO task during a lead-site build, and no PAA event appears in
`VENDOR_EVENTS` either. At $0.09 a task that is more than half the model cost
of an entire site, counted nowhere.

## Deploying

    ./deploy.sh --dry-run     # always first: rsync uses --delete
    ./deploy.sh

Target is `ubuntu@15.204.123.104:/home/ubuntu/app`, pm2 app name `webgen`.
Excludes live in `.rsync-exclude`.

If it says `permission denied: ./deploy.sh`, the executable bit is gone —
writing the file from a session creates it fresh with default permissions.
`chmod +x deploy.sh` restores it. **After editing this file from a session,
say so**, or the next deploy stops on a confusing error that has nothing to do
with the change.

**A new dependency has to be installed here before `./deploy.sh` will run.**
The script runs the test suites first and `set -e` stops it on the first
failure — and a package that is in `package.json` but not in `node_modules`
fails a suite exactly like a broken test does. On 22 September that ate a whole
deploy: `all-the-cities` was declared but not installed, `test-nearby-places.js`
threw *Cannot find module*, the rsync never ran, and the server went on serving
the previous build with no error to explain the missing feature. `deploy.sh`
now checks the declared dependencies before the tests and says which to install;
the fix is always `npm install --legacy-peer-deps`.

**Do not add `--omit=dev` to the install step.** It looks obviously right for a
production server and is wrong for this one: `utils/runProductionBuild.js` runs
webpack at request time to build each customer's site, so webpack, babel-loader,
css-loader, postcss and purgecss are runtime dependencies here despite living in
`devDependencies`. Pruning them put the app into a restart loop on 10 September.

## Tests

    node test-business-shape.js    # business shapes, prompts, case study, wizard parity
    node test-business-type-picker.js  # wizard step 1: search, numbers, keyboard
    node test-page-meta.js         # a GENERATED SITE's <title> and description; no php
    node test-page-titles.js      # the APP's own tab titles and the one APP_NAME
    node test-location-pages.js    # which location pages are allowed; needs no php
    node test-phone.js             # the phone format check, both sides; needs no php
    node test-app-header.js        # the logged-in header and its two copies; needs no php
    node test-auth-pages.js        # log in / sign up / reset: viewport, password eye
    node test-cost-report.js       # the spend report; needs no log file of its own
    node test-suggest-services.js  # suggested service pages + the budget; needs no php
    node test-wizard-steps.js      # the wizard's steps and the draft; needs no php
    node test-nearby-places.js     # suggested location pages, from real geography
    node test-keyword-volumes.js   # the lookup endpoint, the cache, the 402; no network
    node test-keyword-research.js  # the research page and all three of its modes
    node test-keyword-seeds.js     # the model-written seed terms and their cache
    node test-keyword-intent.js    # buyer intent, the CPC veto, cluster collapse
    node test-keyword-pairs.js     # trade x town, and the practitioner noun
    node test-keyword-budget.js    # the daily cap on paid lookups
    node test-wp-canonical.js      # runs the exported theme as real PHP; skips without php
    node test-wp-single.js         # single.php incl. the featured image; skips without php
    node test-ie-pause.js          # campaign pause/resume as real PHP; skips without php
    node test-wp-screenshot.js     # the theme screenshot and its binary-safe copy
    node test-ie-video.js          # the campaign video and where it lands; skips without php
    node test-ie-topics.js         # the campaign form's topic/video readers; skips without php
    node test-blog-plan.js
    node test-anchor-pool.js       # what each anchor bucket may contain, and the mix; 22
    node test-home-anchors.js      # the generated SITE's home-page anchors; needs no php
    node test-blog-states.js
    node test-email-from.js        # the From header, incl. RFC 5322 quoting
    node test-email-html.js        # the HTML email body, its escaping, and the brand it carries; 27
    node test-blog-report.js       # /blog-report, its two tabs, row numbers, dates and CSV; 103
    node test-removal-time.js      # the removal time a site reports, and its bounds; needs nothing
    node test-business-refresh.js  # the business a site reports, and what may overwrite what; 9
    node test-post-quality.js      # length, the three wrappers, and where they sit
    node test-campaign-reconcile.js # markMissingRemoved: the grace window and the site scope
    node test-blog-sites-delete.js # removing a revoked licence; revoked + no campaigns only
    node test-licence-binding.js   # one licence one site; the URL check and old-plugin safety
    node test-ping-health.js       # why a site is not being reached, in words you can forward to its host; 21
    node test-theme-header.js      # the WordPress theme header: who built it, and no placeholder links; 10
    node test-brand-name.js        # where the product's name may be typed out, and nowhere else; 7
    node test-dashboard-card.js    # the dashboard card while a build is still running; 15
    node test-hero-layouts.js      # which hero each design ships, incl. the WordPress branch; 21
    node test-nap-bar.js           # the Design 7 name/address/phone bar and fullAddress(); 22
    node test-placeholder-guard.js # the build refuses to ship a page with {{BRACES}} left in it; 19

    php wp-plugin/test-deleted-posts.php  # deleted/live slot reconciliation, 34 cases
    php wp-plugin/test-topic-merge.php    # the Suggest topics button adds, it does not replace
    php wp-plugin/test-admin-tabs.php     # RENDERS class-ie-admin.php: folds, filter, dialogs, refused plans, CSV upload, start date, watch window, outbound poll, blocked-host notice, image option, 188
    php wp-plugin/test-orphan-links.php   # placeholder repair, ring close, pause guards, SEO titles, removal queue, 70
    php wp-plugin/test-writing-progress.php # "4 of 11 written": stored every poll, cleared on stop and on pause, 17
    php wp-plugin/test-business-source.php # when a site may answer for its own blank fields, 11
    php wp-plugin/test-host-blocked.php   # when the card may say the host is blocking us, and the five ways it must not, 15
    php wp-plugin/test-blog-image.php     # one picture above the title: fetched once, described per post, never fatal, 40

177 assertions in all; last run green on 30 September under PHP 8.4.

`test-admin-tabs.php` is the only harness that can actually render
`class-ie-admin.php`. It had drifted to 6 passing / 23 failing while sitting
outside `deploy.sh`. **Do not rework the Campaigns screen without it.**

The PHP suites run in `deploy.sh` behind a `command -v php` check, and when
php is absent it says **"SKIPPED, not passed"** — a check that did not happen
must never read as one that did. `test-deleted-posts.php` spent its whole life
outside that loop because the loop runs `node "$suite"`, so it ran on the days
somebody remembered.

    node test-blog-api.js          # needs NOTHING — no database, no network
    node test-blog-scheduler.js    # runs; only its findWork section needs MONGO_URI

An earlier version of this file said both of those "need `MONGO_URI` and
otherwise exit without running". **That was wrong**, and it kept them from
being run for weeks. `test-blog-api.js` touches no database at all — the
signature scheme and the claim logic are pure functions. `test-blog-scheduler.js`
runs everything except `findWork`, and prints a line saying so.

**If you do set `MONGO_URI` for `findWork`, point it at a scratch database, not
at Atlas.** Those tests `BlogCampaign.create()` and `deleteMany()` real
documents. The cleanup is scoped to a random site id and looks careful, but a
crash mid-run leaves rows behind — in the live collection, if that is what you
pointed it at.

    node test-blog-batch.js        # the whole-campaign batch writer; NEEDS A DATABASE; 16
    node test-blog-routes.js       # the four plugin endpoints over signed HTTP; NEEDS A DATABASE; 20

**These two now run in `deploy.sh`, and the script starts MongoDB itself.**
They are the only coverage of charging a customer per post — charged once,
never twice, not charged for a post that failed, and the balance stopping the
batch where it stands. Both skip silently without `MONGO_URI`, which is why
they are NOT in the main loop: dropped in there they would exit 0 having run
nothing, and the deploy would go green on 36 tests that never executed. That
looks like coverage, which is worse than having none.

If MongoDB cannot be reached the deploy **refuses**. The deliberate way past it
is `SKIP_DB_TESTS=1 ./deploy.sh`, and it is meant to be ugly to type.

**MongoDB on Edwin's Mac, as of 25 October 2026.** Installed already:
`mongodb-community@6.0`, `mongodb-database-tools`, `mongosh`, with the server at
`/usr/local/bin/mongod`.

`brew services start mongodb-community@6.0` **does not work** — it fails with
*"has not implemented #plist, #service or provided a locatable service file"*,
because the service file comes from the `mongodb/brew` tap and that tap is no
longer on the machine. Do not try to fix the tap. Start it directly:

    mkdir -p ~/mongo-scratch
    mongod --dbpath ~/mongo-scratch --port 27017 --fork --logpath ~/mongo-scratch/mongod.log
    mongosh --eval 'db.version()'          # 6.0.20

    mongosh --eval 'db.getSiblingDB("admin").shutdownServer()'   # to stop it

`--fork` backgrounds it, so one terminal is enough; it survives closing the
window and dies on reboot. `deploy.sh` runs this same command itself when the
port is not answering.

**Run them by hand against a scratch database, never `.env`'s:**

    MONGO_URI="mongodb://127.0.0.1:27017/tc-scratch" node test-blog-batch.js
    MONGO_URI="mongodb://127.0.0.1:27017/tc-scratch" node test-blog-routes.js

`deploy.sh` uses `tc-deploy-scratch`, a name that exists for that script alone.

**The PHP suites cannot run on Edwin's Mac.** It is on macOS 12, which
Homebrew no longer ships bottles for, so `brew install php` tries to compile
from source. Do not suggest it again.

They run on the VPS instead, which has `php-cli` 8.3.6 installed as of
12 September:

    ssh ubuntu@15.204.123.104 'cd ~/app && node test-wp-canonical.js && node test-wp-single.js'

All 40 assertions passed there on 12 September. Note this runs *after* a
deploy, so it reports rather than gates — `deploy.sh` still skips both suites
locally. Do not wire the remote run into `deploy.sh` without solving that:
turning a gate into a report quietly loses the property the script was built
for.

## Where things are

| What | Where |
|---|---|
| Business types, shapes, capabilities | `utils/businessShape.js` — the single registry |
| Home page build | `utils/buildAboutUsPage.js` + `src/aboutUsTemplate.html` |
| Service page prompts | `utils/createPagesPrompt.js` — rotating topic pool |
| Login / signup markup | `src/views/login.html`, `signup.html` |
| Login route | `routes/authRoute.js:96` |
| Dashboard route | `routes/authRoute.js:245` |
| Exported WordPress theme | `utils/wpThemeBuilder/generators/` |

`utils/renderAuthPage.js` caches the view files at first read, so edits to
`login.html` need a server restart before they show.

## Adding a business type — the four places

Done twice in two days (Eye Doctor, 30 September; Moving Company, 1 October)
and it was the same four edits both times. The tests catch three of them; the
fourth is the one that matters.

**Before touching code**, the two assets must exist, named by the IMAGE FOLDER
slug, not the label:

    src/predefined-images/<slug>/     aboutUs + page1..page10,
                                      each with hero/ section2/ section4/
    utils/altText/<slug>.js           an array of exactly 11 sets
                                      (1 About + 10 rotation)

Then:

| # | File | Edit |
|---|---|---|
| 1 | `utils/businessShape.js` | the registry entry — label, shape, category, title, entity, aliases |
| 2 | `public/js/generateDinamycForm.js` | `BUSINESS_TYPE_LABELS` — same position as the registry |
| 3 | `public/js/generateDinamycForm.js` | `BUSINESS_TYPE_SHAPES` — same shape as the registry |
| 4 | `utils/createPagesPrompt.js` | `TRADE_VOCAB[<category>]` — parts, symptoms, work |

**NUMBER 4 IS THE ONE THAT BITES.** It is keyed on the CATEGORY, not the
label, and nothing crashes without it: `createPagesPrompt` falls back to
`DEFAULT_VOCAB` and writes every page out of "materials, components,
fittings". The symptom is a live site that reads like a template.
`no dropdown type falls through to the generic vocabulary` turns that into a
blocked deploy, which is the only reason it gets noticed.

**Things that are decided, not typed:**

- **shape** sets everything downstream. `home` gets the price table, the trust
  badges and the trades location FAQ (arrival windows, access, parking,
  permits). `medical` and `professional` get none of those, for the
  licensing-board reasons in CAPABILITIES.
- **label** feeds `entityFor`, so it has to survive "a local ___". "Moving
  Company" works; "Movers" gives "a local movers". Put the plural in aliases.
- **aliases MOVE, they are not copied.** Whichever entry registers a key first
  wins the exact match, so a key owned by two entries makes the answer depend
  on array order. Eye Doctor took `optometrist` and `ophthalmologist` off the
  Health Practice catch-all rather than duplicating them.
- **a type with no photo folder builds a complete site with no pictures.**
  `copyPageImage` warns and skips; `buildAltText` warns and returns `{}`.
  Neither throws.

**Then run `node test-business-shape.js`** — it checks the wizard's two lists
match the registry in order, that every type finds both its photo folder and
its alt file on disk, and the vocabulary gate. All four edits are covered.

## Verified working on 10 September 2026

A live build confirmed all of these against real model output, so treat them as
settled rather than re-testing:

- service pages get different section topics from each other (the rotating pool
  in `createPagesPrompt.js`)
- the home page heading reads "<Trade> Services We Offer" with the six service
  cards under it
- uploaded logos keep a file extension and render
- interlink fallback sentences no longer nest a `<p>` inside a paragraph
- Lemon Law hero and section images resolve (they were 404s before the
  `imageFolderFor` fix)
- the case study names a real local landmark — a San Antonio build produced
  "a home a few minutes from the Alamo"

## Verified working on 11 September 2026

- transactional mail sends from `hello@fastwebsitegenerator.com` and arrives
- the sender reads "Fast Website Generator", not "hello"
- the HTML body renders — card, navy button, copyable fallback link

## Verified working on 12 September 2026

Theme re-exported and reinstalled on roofingamerica.xyz, which carried both of
these to a live site for the first time:

- a Featured Image set in wp-admin renders on the post, between the title and
  the body
- archive canonicals — `/category/uncategorized/` now declares itself
  canonical, where every archive previously declared nothing. That was the
  "Duplicate without user-selected canonical" report.

Both PHP suites also ran green on the VPS against PHP 8.3 — 27 + 13.

## PLANNED — a simpler static website, published to GitHub Pages

**AGREED WITH EDWIN ON 26 OCTOBER 2026, from his own spec. This is an
ADDITION, not a replacement.** His words when the question was put: *"is not
replacement is an addition."*

### What it is

A complete small website — not a one-page sample — generated the way the
blogs are: plain HTML files written straight to a `path -> contents` map and
committed to a repository. **No webpack.** Published to **GitHub Pages only,
for now**, on the client's own GitHub account.

**THE MODE IS CALLED "Local Website Options", AND THE ENUM VALUE IS
`'localoptions'`.** Named by Edwin, 27 October 2026.

### ⚠️ FIRST, THE COLLISION — `siteMode: 'sample'` ALREADY EXISTS

`models/Job.js` carries `siteMode` with three values, and one of them is a
one-page site:

    enum: ['lead', 'rankfast', 'sample']
    //  'sample'  a one-page design sample

This new mode is a FOURTH value. `models/Job.js` warns, from experience:

> *"Whatever `normalizeSiteMode()` accepts, this must accept. They are two
> halves of one list."*

`rankfast` was added to the wizard, to `utils/pricing.js` and to
`normalizeSiteMode()` but **not** to that enum, and every Rank Fast build
failed at `Job.create()` — **after the credit check had already passed**. So
the four places move together or not at all:

    models/Job.js          the enum
    normalizeSiteMode()    whatever accepts it
    utils/pricing.js       PRICING + quote() + affordableExtraPages()
    the wizard             whether it is offered

### The 11 pages

| Page | Hero image | In the ring |
|---|---|---|
| Home | yes | yes |
| Service pages x6 | yes, one each | yes |
| Contact | yes | yes, closes it |
| `privacy-policy.html` | no | no |
| `terms-of-use.html` | no | no |
| `accessibility.html` | no | no |

**Eight hero images per site, one per page.** The three legal pages have none.

### The interlink ring — Edwin's design

The **header menu lists every page**. The **in-body links follow a ring**:

    Home        -> service 1, service 2, service 3
    Service 1   -> home + service 2
    Service 2   -> home + service 3
    Service 3   -> home + service 4
    Service 4   -> home + service 5
    Service 5   -> home + service 6
    Service 6   -> home + contact
    Contact     -> home          (ring closed)

**SERVICES 1-3 GET TWO IN-BODY LINKS, 4-6 GET ONE.** One from home and one
from the chain, against one from the chain alone. That is a decision, not an
accident: **which services land in positions 1-3 matters**, and they should be
chosen rather than taken in whatever order `suggestServices` returned.

### Who provides what

**The customer provides:** logo (a file upload), business name, business type,
street address, phone number, social profiles, hours of operation.

**The app provides:** the 6 service pages, the contact page, the 3 legal
pages, the map, the nav, the ring, the schema.

### The contact form is MARKUP ONLY, and that is deliberate

Edwin, twice, when pressed: *"don't worry about processing the contact form.
Just add it even if it doesn't work. They can add a third party service."* And
then: *"Just do the markup and leave it alone."*

A static site on GitHub Pages has no server to receive a submission. The form
renders; nothing handles it. The client wires up Formspree or similar if they
want it to work. **Do not re-propose an endpoint for it.**

### What already exists and must be REUSED, not rewritten

This is most of the feature. Nearly everything in the spec is already built:

| Need | Already in the app |
|---|---|
| Map | `utils/googleMap.js` — a plain Google embed, **no API key**: `maps?q=<address>&z=15&output=embed` |
| Lat/long for schema | `utils/getCoordinatesFromAddress.js` — OpenStreetMap Nominatim, free |
| Hours of operation | `utils/formatDaysAndHoursForDisplay.js` — per day, and **loaded by Node AND the browser from one file** so the form's preview and the published page cannot word a day differently |
| Social icons | `utils/buildSocialLinks.js` — Facebook, Instagram, Twitter/X, Pinterest, YouTube, LinkedIn, and it renders **only** the platforms with a URL |
| Legal pages | `buildPrivacyPolicyPage.js`, `buildTermsOfUsePage.js`, `buildAccessibilityPage.js`; slugs in `utils/legalLinks.js` |
| Service names | `utils/suggestServices.js`, `utils/serviceNames.js`, `utils/buildServiceCards.js` |
| Schema | `utils/buildSchema.js` |
| Logo upload | `utils/jobUploads.js`, `utils/uploadExtension.js` |
| Nav | `utils/buildNavMenu.js` |
| The address/phone/hours form validation | `validateGlobalFields` in `utils/helpers.js` |

**THE LEGAL PAGES ARE ALREADY TEMPLATES, NOT MODEL-WRITTEN, AND THEY STAY
THAT WAY.** A privacy policy is a legal document; a model inventing one is a
liability the CLIENT carries. The map is the one thing on these sites that
genuinely needs disclosing — a Google embed sets cookies and sends visitor
data to Google — so the template should say so and stay narrow enough to be
true.

### The architecture: copy `utils/blog/render/`, not the webpack path

`utils/blog/render/publishBlog.js` states the shape: *"Everything under
`render/` is pure and knows nothing of Mongo or Cloudflare."*

- Pure render modules returning a **flat `files` map: relative path (no
  leading slash) -> `string | Buffer`**
- One seam file that touches the database and the host
- `renderSite()` separable from the deploy, so a dry run costs nothing
- `writeSite()` already accepts a `Buffer`, so **the logo and the hero images
  need no new machinery**
- The stylesheet **hand-written as a JS constant**, like
  `utils/blog/render/theme.js` — *"NO DISK READ ANY MORE. The stylesheet is a
  constant."*

**PICK A NEW CLASS PREFIX.** `theme.js` uses `cloudflare-` precisely so a rule
written there cannot reach a WordPress page, and `test-blog-render.js` asserts
that file carries no `.ie-` selector. A third page type adding CSS needs its
own prefix or it breaks that test.

### The HOME page — SEVEN sections, approved 27 October 2026

Edwin's original spec had six. A seventh was added at his request after
seeing the mockup — *"we should add something that says we are a local
[business type] company located in [city, st]. and a few more lines"* — and
his verdict on the result was *"this is perfect."*

1. **Header** — logo, short nav, the phone number as a button, always visible
2. **Hero** — ONE image band, with the headline in a card overlapping its
   bottom edge. Deliberately not the split hero the main generator uses
3. **Name, address, phone** — three columns between hairline rules
4. **Who we are, where we are** — THE SEVENTH. An H2 carrying the trade and
   the city (*"A local air conditioning company in Chicago, IL"*) with three
   paragraphs beside it: where, what, and how the business works. **The
   heading is templated from business type and city; only the paragraphs come
   from the model** — this is `generateAboutuscontent`, 1.3 cents on the
   measured build
5. **Services we offer** — a numbered two-column LIST, not a card grid.
   01-06 in ring order, and the first three are the ones home links to
6. **Map and hours** — side by side. `googleMap.js` embed, no API key;
   hours worded by `formatDaysAndHoursForDisplay.js`
7. **Footer** — address, social icons, services, company links including the
   three legal pages

**THE MOCKUP IS ON DISK** at `Claude outputs/local-website-options-home.html`
— one self-contained file, no build step, CSS prefixed `lwo-`. It is
STRUCTURE #1 of the four. The hero there is a labelled gradient placeholder,
not a photo.

**What makes it read as a different product** — serif headlines against the
main generator's sans, warm off-white against dark navy, teal and burnt
orange against navy and green, a list where the other has cards, and a
sentence-case headline where the other has an uppercase block.

### WHERE IT GOT TO — 27 October 2026, stopped for the day

**THREE THINGS EXIST ON DISK, in `Claude outputs/`:**

    local-website-options-home.html     structure 1, LEDGER   (prefix ledger-)
    local-website-options-home-2.html   structure 2, BEACON   (prefix beacon-)
    local-website-options-build.py      the renderer in miniature
    leander-plumbing.zip                a complete 11-page site, built by it

**`build.py` IS THE USEFUL ONE.** It is shaped exactly like
`utils/blog/render/`: pure functions in, a `{path: contents}` map out, no
Mongo and no host. It builds all eleven pages, the ring, the rotation, the
sitemap, robots, a 404, `LocalBusiness` and `Service` JSON-LD, and copies the
hero images in as bytes. **Porting it to Node is transcription, not design.**

**EVERY STRUCTURE GETS ITS OWN PREFIX AND ITS OWN ELEMENTS.** Edwin, on seeing
the second one reuse the first one's class names: *"use different structure
and names for classes."* Ledger's `<dl>` is Beacon's `<ul>`; Ledger's `<table>`
of hours is Beacon's `<dl>`. Four layouts sharing a namespace is four
stylesheets that cannot sit in one repository, and it is the collision
`cloudflare-` and `ie-` exist to prevent.

#### Two rules I got wrong, and both are written down because I got them wrong

**THE HOME PAGE SHOWS SIX AND LINKS THREE.** Not three. Not six.

    first draft   six rows, all six linked          wrong
    second draft  three rows, three linked          wrong
    third         six rows, first three linked      right

The second draft is the instructive one: the function computed
`SERVICES[:3]`, never used it, and then enumerated all six. **The variable
proving the rule was known sat one line above the loop that broke it.** The
other three rows render without an anchor and muted — a row that looks
clickable and is not is worse than one that plainly is not.

What is capped is links in the BODY, which is what shapes the ring. The nav
and the footer are navigation and carry all six.

**THE HERO ROTATION WAS NEVER BROKEN, AND THE IMAGES ARE.** Reported twice as
"not rotating". Read out of the built HTML it is exactly `index % 4`:

    home hero-1 · service 1-4 hero-2,3,4,1 · service 5,6 hero-2,3 · contact hero-4

Cropping the four pictures the way the page crops them and stacking them
showed the real fault: **hero-2, hero-3 and hero-4 are the same photograph
with different plumbing.** Same man, same navy shirt and cap, same crouch,
same profile, same red-handled wrench, same bright bathroom. Only hero-1
differs — the only one outdoors, standing, with the van.

    FOUR IMAGES THAT ARE VARIATIONS OF ONE SHOT GIVE YOU ONE IMAGE.
    A ROTATION YOU CANNOT SEE IS NOT A ROTATION.

**What each trade's four should be**, for the rotation to do anything: one
establishing shot (hero-1 already is), one with no person at all — a finished
bathroom, a new unit, pipework — one close detail of hands or a fitting, and
one at a different angle or distance. Four near-identical shots also mean
every plumbing site looks like every other plumbing site, which is the
footprint problem being fought everywhere else in this app.

#### What it takes to make this a feature — seven pieces

1. **The mode exists.** `models/Job.js` enum, `normalizeSiteMode()`,
   `utils/pricing.js` (a `LOCAL_OPTIONS` constant, a branch in `quote()`,
   `affordableExtraPages` returning 0), and the wizard — **one commit**
2. **The form takes a street address.** Only `location`, a town string,
   exists today; `validateGlobalFields` in `helpers.js` needs the field. Logo
   upload is wiring (`jobUploads.js`); hours and social already exist
3. **The renderer** — `utils/localOptions/render/`, transcribed from
   `build.py`. `heroes.js` must **warn and skip an empty trade folder** the
   way `copyPageImage` already does: only `plumbing` has pictures
4. **The prose** — a NEW prompt, not `createPagesPrompt.js`, with angle and
   shape rotation. One call per service page, metadata folded into the same
   JSON. `qualityCheck.js` is pure and should work as-is on a shorter band
5. **The GitHub deploy path** — the App, `credsFor` learning *which host*,
   `deployToGitHub` beside `deployBlog`
6. **Tests** — `test-local-options.js` and a case in `test-page-meta.js`,
   both in `deploy.sh`
7. **Order:** 1, then 3 (output to look at immediately), then 2, 4, 5, 6

**SIZING, HONESTLY:** 1, 2, 3 and 6 are a few days. **4 and 5 are each about
the size of the Cloudflare pool work**, which took four days and found four
dropped-credential bugs.

### Four HTML structures, ONE set of sections

**All four render the same seven sections above.** They vary the LAYOUT —
image left or right, full-bleed hero or boxed, cards or stacked, sidebar or
none.

If the structures carried different section sets you would need four prompts
and four content shapes, and the quality checker would have four things to
understand instead of one.

### The service page sections — RATIFIED 27 October 2026

Asked for a recommendation on 26 October, approved unchanged on 27 October.
**Six sections, and they are now the contract the prompt in work package 4 is
written against.** Six, not five and not seven: the shape is fixed so that one
prompt, one quality band and four layouts all describe the same page.

1. **Hero** — one image, `<service> in <town>` as the H1, one line of what you
   do, and a **tap-to-call button above the fold**
2. **The problem in their words** — the symptoms somebody actually types. This
   is what matches the search
3. **What the job involves** — what is checked, what is replaced, how long it
   takes. Numbers, not adjectives
4. **What affects the cost** — NOT a price. The factors: age, access, a seized
   shutoff, whether sign-off is needed. **The highest-value section on a local
   service page, and almost nobody writes it**
5. **Hours, service area, and the phone number again** — the second call to
   action, after they have read enough to decide
6. **Where to go next** — the ring, written as a sentence rather than a bare
   nav list

Sections 3 and 4 are where the page earns the **density floor** the quality
checker already enforces (concrete markers per hundred words).

**DELIBERATELY LEFT OUT, each for a reason:**

- **Reviews.** Edwin declined fabricated ones, and a new client has none real
- **A pricing table.** Section 4 replaces it, and a wrong number on a client's
  site is theirs to explain
- **An FAQ block.** The machinery exists (`buildFaqSection.js`,
  `generateFaqAnswers.js`) so it is cheap — and it is the single most
  recognisable "this was generated" signal on the web right now

### Hero images — a SECOND set, and Edwin is supplying it

- **One image per page**, hero only. No `section2`/`section4` slots
- **A folder per business type**, the same convention as
  `src/predefined-images/<slug>/` today
- **They must not be the images the main generator already uses.** Two sites
  for the same trade on two products sharing a hero photo is the most visible
  possible fingerprint

### The prose: a NEW prompt and its own voice rotation

Edwin's goal, in his words: *"these sites look and sound different from the
ones we already generate."*

- **Templated prose is out.** A fixed template filled with typed data makes
  every site read word-for-word the same, which is a worse footprint than what
  exists now
- **Reusing `createPagesPrompt.js` is also out** — it would sound exactly like
  the current sites, which defeats the purpose
- **So: a new prompt, with the rotation trick from the blogs.** `angles.js`
  gives seven ways to write, `shapes.js` three lengths, coprime so 35 pairings
  come up before anything repeats. Same idea here
- **The facts stay templated** — address, phone, hours, map, social, services.
  A model must never invent an address or a closing time

### What it costs to run — MEASURED 27 October 2026, not estimated

**A LEAD SITE OF THE SAME SHAPE COSTS 16.5 CENTS.** Read off pm2's log for the
`chicago-air-conditioning.gomanzo.com` build, priced at $2.00/M input and
$12.00/M output. Eighteen calls, 9,332 in, 12,219 out:

    generatePagesContent     6   6,043 in   7,626 out   $0.1036
    generateFAQAnswers       1     271      2,392       $0.0292
    generateAboutuscontent   1     963        953       $0.0134
    generateContactContent   1     333        561       $0.0074
    generateReview           6     360        226       $0.0034
    generateSampleReviews    1     380        205       $0.0032
    generateCaseStudy        1     818        129       $0.0032
    buildServiceCards        1     164        127       $0.0019
                            18   9,332     12,219       $0.1653

**THIS MODE WOULD COST ABOUT 13 CENTS.** Six page bodies (~$0.104), one
`suggestServices` call (~$0.01), home (~$0.013), contact (~$0.007). What it
drops — the FAQ, the reviews, the case study, the service cards — **comes to
four cents between them.**

**AND IT USES NO DataForSEO.** No FAQ means no People Also Ask fetch; there is
no pricing table and no keyword research in the flow. The six service names
come from `suggestServices`, one model call. Edwin, 27 October, when the
subject drifted onto keyword costs: *"will these new site use dataforseo?"* —
no, and do not design any in.

**SO THERE IS NO COST ARGUMENT FOR A LOWER PRICE.** Four cents separates the
two products. The price is a positioning decision beside the $8 lead site and
nothing else; a lead site already returns about **48x** its model cost.

**ONE THIRD OF THE BILL IS THE MODEL THINKING.** 4,541 of those 12,219 output
tokens are `reasoning_tokens` — 37% of output, $0.054 of the $0.165, billed at
the full output rate and never reaching the page. Two calls hold most of it:
one service page spent 1,337, and `generateFAQAnswers` spent 1,413 of its
2,392. **That is the cheapest saving available anywhere in this app**, and it
is a prompt problem rather than an architecture one.

**REVIEWS ARE FREE.** Six `generateReview` calls cost a third of a cent
between them. Dropping them saves nothing — they are dropped because
fabricated reviews are not wanted, which is a different reason.

### DECIDED 27 October 2026 — the same price as the generator, and DERIVED

**Edwin:** *"let’s leave it as the same price as the one built with the
generator."* Then, asked whether to freeze the number or compute it:
*"derive it."*

    LEAD_BASE 200  +  6 x SERVICE_PAGE 100  =  800 credits  =  $8.00

**NOT A FLAT `LOCAL_OPTIONS: 800`.** A frozen constant records today’s answer
to the rule. It does not record the rule. The rule is PARITY WITH THE LEAD
SITE, so the number has to be computed from the same two constants the lead
site is priced from:

    LOCAL_OPTIONS_PAGES: 6     // home and contact are not charged per page;
                               // they are what LEAD_BASE already covers

    total = PRICING.LEAD_BASE
          + PRICING.LOCAL_OPTIONS_PAGES * PRICING.SERVICE_PAGE

Reprice the generator and this mode moves with it, which is what "the same
price" means. Freeze it and the two diverge silently the first time
`SERVICE_PAGE` changes — and **nothing would fail**, because 800 is still a
perfectly valid number. That is the whole argument: a wrong price does not
throw.

**THE MARGIN IS WHAT IS BEING CHOSEN, AND IT WAS CHOSEN KNOWINGLY.** 13 cents
against 16.5 for the same page count, at the same $8. The four cents is a
positioning decision, not a cost one — the measurement is directly above.

**TWO PLACES IN `quote()`, NOT ONE.** The branch is the obvious half:

- `quote()` gets a third early return for `siteMode === localoptions`,
  shaped like the `sample` branch — one line, a flat total, no per-page rows
- **`affordableExtraPages()` must return 0 for `localoptions`**, exactly as it
  already does for `sample`. The page count is FIXED, so there are no extra
  boxes to pre-tick. Miss this and the suggestion list offers pages the mode
  cannot generate, against credits the customer has already committed

### IT IS BUILT, AND IT RAN — 28 October 2026

Everything above this line was a plan. On 28 October the mode was wired into
the app end to end and Edwin generated a real eleven-page plumbing site from
the wizard: six services named by the model, four photographs, hours, map,
LocalBusiness schema, sitemap, robots, 404.

Nothing below is theory. All of it is on his Mac; **none of it is on the
live server** as of that evening.

#### The wizard is FIVE steps in this mode, not eight

    1  What are we building      4  Global Information
    2  Business Type             5  Review & Generate
    3  Logo

`hiddenSteps()` in `public/js/generateDinamycForm.js` lists the three that
are skipped, and `stepNumber()` counts them so the headings read 1-2-3-4-5
rather than 1-2-3-5-8. Each one was removed because it asked a question whose
answer this mode throws away:

- **Design.** `utils/runLocalOptions.js` passes `structure: 'ledger'` as a
  literal. **Beacon was dropped on 28 October** — Edwin: *"i don't even know
  what it is and if it's not related to rankings or seo then just forget
  it."* It was a second visual layout, nothing to do with ranking. So this
  step is gone permanently, not until Beacon ships.
- **Service Pages.** The model names the six. Edwin: *"the service pages
  option should not be there as the model will suggest"*.
- **Location Pages.** The service area comes from `utils/nearbyPlaces.js`.
  Edwin: *"also no location pages option"*.

#### The address is FOUR BOXES in this mode

Street / City / State / ZIP, replacing the single free-text Address box AND
Main Location. `render/schema.js` emits a PostalAddress with a field for
each, and a node with the town inside `streetAddress` is read wrong rather
than ignored.

**Splitting the free-text box on commas was the alternative and it fails
silently** — a suite number, a missing ZIP or a state written out in full all
produce a plausible, wrong `addressRegion` that nobody sees until it is
indexed. `utils/localOptions/address.js` composes `address` and `location`
from the parts in the route, BEFORE `validateGlobalFields()`, so nothing
downstream needs to know which form was shown.

The boxes that are not used are **not rendered**, not hidden. A hidden input
carrying `required` fails `checkValidity()` and blocks Next on a box nobody
can see.

#### Eight controls removed from this mode's form

Map CID, the About-page contact form, the price-range table, trust badges,
the Near Me box, owner name, the intro video, and the Design step. Four of
them describe an About page this mode does not build; the Map CID feeds a
schema it builds itself from the four address boxes.

**A ticked box that changes nothing is worse than no box** — it reads as a
promise the eleven pages do not keep.

**The social links STAYED, and that is the opposite case.** They had somewhere
to go and were not getting there: `render/chrome.js`'s footer reads
`business.social` and nothing passed it. That was a wiring gap, fixed in
`socialFrom()`, not a control to delete. The renderer also only held three
marks — facebook, instagram, youtube — so Twitter, Pinterest and LinkedIn
were dropped silently. It holds all six now.

#### The service area is a GAZETTEER, never a model call

`utils/nearbyPlaces.js` — GeoNames cities1000 and trigonometry. No tokens, no
network, no rate limit, and the same four towns every time for the same
address, which is also what keeps a rebuild byte-identical.

    Leander, TX      ->  Leander, Cedar Park, Jonestown, Liberty Hill
    Round Rock, TX   ->  Round Rock, Brushy Creek, Windemere, Wells Branch
    Nowhereville, ZZ ->  Nowhereville          (falls back, never empty)

That file's own header is the argument, and Edwin's screenshot of a Dallas
location page on a Round Rock site — 190 miles — is the evidence. **Four
towns including the business's own**, because four is what both prose runs
were measured on.

#### The build folder is wiped AFTER generation, not before

`resetUserDirs()` used to run before the model calls. That was defensible
only while the six service names came off the form, because the count was
checked first. With the names coming from `suggestServices`, the suggester
can return short, three minutes of writing can time out, and a hero folder
can be missing — **every one of those after the customer's existing site was
already gone, in a mode with no resume.**

The wipe now happens between generating and writing, once all nineteen files
are in hand. It cost splitting `placeLogo` into a name step (before
generation, for the `<img src>`) and a copy step (after the wipe, or the wipe
deletes the logo that was just put there).

#### EVERY PATH IS RELATIVE — and this was a production bug, not a preview one

    index.html                 ./      contact/      assets/site.css
    drain-cleaning/index.html  ../     ../contact/   ../assets/site.css
    404.html                   /       /contact/     /assets/site.css

Every href and src used to be absolute. That is correct only at a domain
root, and wrong in three places: opened from the filesystem, served under the
app's own `/dist/user_<id>/` preview, and **on GitHub Pages, where a project
site lives at `/<repo>/`** — the destination `models/Job.js` names for this
mode.

Edwin met it three times in one afternoon as an unstyled page with a broken
hero and **a logo that worked** — the logo being the one path that happened
to be written relative. That asymmetry is the tell.

- `urlFor(slug)` — where a page LIVES, absolute. Still used, and only for the
  canonical, the sitemap and the LocalBusiness image. Those are full URLs by
  definition; a relative canonical names a different page from every
  directory it appears in.
- `linkTo(slug, depth)` / `assetTo(file, depth)` — how to GET there from the
  page being written.
- **`depth: null` means absolute, and 404.html is the one page that passes
  it.** The server returns it for whatever URL was missing, so `../` would
  climb from a directory nobody chose.

**The last absolute href left after the conversion was inside `homeRows()`**
— the three linked service rows on the home page. Invisible in a diff. Found
by listing every path in every rendered page, which is now a test.

#### The words are stored, so a template fix is free

`_src/localoptions.json` holds **`renderSite()`'s own argument object** —
not a summary, the same object — so a re-render is `renderSite(stored)` and
nothing can quietly go missing.

**NOT `content.json`.** `utils/contentModel.js` owns that filename: it is the
WordPress exporter's format, read by the theme builder and
`checkStructureParity()`. A second shape at the same path would be a file
that lies about what it describes.

    node tools/rerender-local-options.js <build dir> --check
    node tools/rerender-local-options.js <build dir>

`--check` says which files a template change would alter and writes nothing.
Verified on Edwin's real site: **0 files would change, 15 identical**.

The images and logo are never touched — `renderSite` returns pages,
stylesheet, sitemap, robots and 404, not photographs.

**Why it exists:** the relative-paths fix cost a full rebuild — seven model
calls, three minutes and 800 credits — to change an href. It should have cost
nothing.

### THE EIGHT BUGS OF 28 OCTOBER, AND WHAT EACH ONE TEACHES

Written out because the two patterns at the end of this list appeared twice
each in one day.

**1. A blog campaign blocked every website build.** The guard in
`generateRoute.js` asked for any queued or running job on the account, with
no `kind` filter. A fifteen-article campaign is one job for as long as it
takes to write fifteen posts. The 409 carries a redirect that
`public/js/spinner.js` follows WITHOUT showing the message — so Edwin was
sent to a progress page and watched a bar fill to 15 of 15 for a site build
that was never created. The articles arrived; the website did not exist.

> The rule is not "one job at a time", it is **one job that touches
> `dist/user_<id>`**. `DIST_KINDS = ['site', 'build']`; a campaign writes to
> Mongo and Cloudflare and never opens that folder.

**2. The dashboard claimed a website was building during a campaign.** Same
omission, opposite symptom, found the same afternoon from the other end. The
`lastSiteJob` lookup three lines below it had always filtered `kind: 'site'`,
which is what made this one's absence worth looking for.

**3. "At least one service page" lived in THREE places.** The pages step's
Next, the route, and the form's submit handler. Removing the step and fixing
the route left the third, which refused with a message about a step that is
not in that wizard — and then called `go(STEP.PAGES)`, a step `go()` skips,
so it bounced to Global Information with nothing on screen to fix.

> **Fixing two of three was worse than fixing none**: the two that were right
> made the third look like a different bug.
>
> The fix is the invariant, not the mode: **a guard must not send somebody to
> a step that does not exist.** `hasPagesStep` / `hasLocationsStep` ask
> `hiddenSteps()`, so a fifth mode skipping a step needs no edit here.

**4. `state.addLocations` defaults to TRUE.** One guard behind the last,
waiting. With no locations step to turn it off, the submit handler read
"locations are switched on and there are none".

**5. ABSENT is not EMPTY.** The route's exception for this mode tested
`!Object.keys(pages).length`, assuming an empty object would arrive. Nothing
posts one — the wizard names its rows `pages[0][filename]`, so with no rows
Express never creates the key and `req.body.pages` is `undefined`.
`validateEachPageInputs` refuses `undefined` with the **same message** and
was the next wall. Normalised once to `{}` rather than guarded at each use.

**6. `checkCredits` could never reach `quote()`'s own branch.** It read
`options.siteMode === 'sample' ? 'sample' : 'lead'` — the exact flattening
`generateRoute.js` carries a long comment about having removed from itself.
The totals agree at exactly six services, which is why nothing looked wrong,
and part company everywhere else: the Add-page gate was pricing a seventh
page for a site whose eleven are fixed.

> **A price that is right by coincidence is still wrong.** It would have
> stopped coinciding the first time `SERVICE_PAGE` moved.

**7. `strong { color: white }` reached inside a Bootstrap alert.** The page
stylesheet in `src/views/form.html` carries a list of bare element selectors
with no scoping. `.alert-warning` sets dark amber on the alert BOX and lets
the text inherit; **a rule matching a child by name beats inheritance from
the parent whatever the specificity**. So the headline of "This replaces your
current website" rendered white on pale amber — 1.11:1, measured — while the
rest of the same sentence was dark at 7.21:1.

> Fixed with `.alert strong, … { color: inherit }` — `inherit` rather than a
> colour, so each variant keeps its own.

**8. `suggestServices` returns an object, not an array.** `generate.js` used
the resolved value as the list. `Array.from()` on an object with no length
and no iterator is `[]`, **silently** — so the build failed with "expected 6
services, got 0" about a call that had worked and cost real tokens.

### THE TWO PATTERNS — both appeared twice on 28 October

**A WRAPPER IS NOT ITS PAYLOAD.** Bug 8 was the FOURTH time in this codebase.
`parseModelJson` returns `{ ok, data }` and was read as the data in
`suggestServices` itself, in `tools/try-local-options-page.js`, and in
`askModel` — which sits **forty lines above** the code that then made it
again, under a comment calling it *"a shape that invites one"*.

> Check the shape at the point it arrives. `if (!suggested ||
> !Array.isArray(suggested.services)) throw` costs four lines and names the
> real problem instead of describing a symptom six functions later.

**A STUB IS A CLAIM ABOUT A CONTRACT, AND NOTHING CHECKS THE CLAIM.**

- Bug 8 passed 21 tests because **the suite's stub returned a bare array** —
  the fake was written from the same misreading as the code, so the two
  agreed with each other and not with the real function. Fixed by calling the
  real `suggestServices` with `{ stub: true }`, which returns the genuine
  shape with no API call.
- The same day, the chrome suite's path assertions were rewritten to compute
  expected hrefs **from `linkTo()` itself**. Mutating `linkTo` back to
  absolute left that suite passing. The render suite caught it because those
  assertions are **literals** — `href="../assets/site.css"`.
- And `fakeGenerate()` in the wiring suite omitted `source`, failing a test
  against correct code.

> **Where a stub can be replaced by the real function, replace it.** Where it
> cannot, assert at least one literal, so the test and the code cannot move
> together.

### What this mode costs, measured three times

    six service pages   $0.1607   $0.1641
    the whole site      $0.1863   (seven calls; the home page is one)

**The margin claim that used to be in `utils/pricing.js` was wrong** — "about
13 cents against the lead site's 16.5" was built by subtracting one estimate
from another. The two products cost very nearly the same to generate. The
price (800, parity with the lead site) was never argued from the margin and
does not move.

> **A subtraction is not a measurement.**

### The word band is ADVISORY, and it has moved three times

    550-750   the original guess, before anything was written
    650-850   after twelve pages came in at 616-892
    780-1000  after six more came in at 785-995

Run 3 against 650-850 had four pages over, mean 879 — the same overshoot as
run 2 against 550-750, mean 813. **The band did not constrain the output; the
output followed the band upward.** The 28 October plumbing build measured
1004-1163, over again.

> A number stated as a whole-page total is spent wherever the model likes.
> **The only untried fix is per-section counts**, which leave no total to
> reallocate. Until then the runner's LONG flag means "longer than this trade
> has produced before", not "wrong".

### The section headings are identical on all six service pages

    What people call about        What to have ready when you call
    What the visit involves       Hours of operation
    What affects the cost

Hardcoded in `prompt.js`; only the opening section has `heading: null`. The
prose underneath IS per-service — four pages checked on 28 October shared no
sentences and ran 1004-1163 words — but skimming them reads as one template.

**Ratified 27 October and still open.** Three ways out, none taken: let the
model write the headings, rotate a set per stance, or vary which sections
appear. Edwin has not chosen.


### Still open — as of the evening of 28 October 2026

- **Package 5: the GitHub deploy path.** The only thing between this mode and
  being sellable. Nothing uploads a finished build anywhere yet — the site
  sits in `dist/user_<id>/` and is viewed by serving that folder. The
  one-account-per-client design is written up in the entry below this one.
- **The business-type list offers trades this mode has no photographs for.**
  `src/predefined-images/local-website-options/` has seven: concrete-contractor,
  electrician, painter, paving, plumbing, roofing, tree-service. Edwin picked
  Appliance Repair on the first real build and got an eleven-page site with
  four broken `<img>` tags — `heroFiles()` warns and skips, which is right for
  a library and wrong for a wizard that offered the choice. Either restrict the
  list in this mode or add the folders.
- **The section headings repeat on all six service pages.** See above; three
  options, none chosen.
- **The word band.** See above; only per-section counts would hold it.
- **`utils/getCoordinatesFromAddress.js`** sends Nominatim a placeholder
  User-Agent: `'StaticSiteGenerator/1.0 (your@email.com)'`. Nominatim's usage
  policy wants a real identifying string, and that one also carries a retired
  brand name. Worth fixing whoever touches it next
- **An overnight day breaks `openingHours`.** `render/schema.js`'s
  `parseHours()` reads "5:00 PM – 1:00 AM" as a backwards range and returns
  null, so that day is absent from the schema. The page itself is right.
  "Open 24 hours" is a phrase, not a range, so it drops every day — the
  correct schema for that is `openingHoursSpecification`, which is not emitted.
- **No favicon.** `render/chrome.js`'s `document()` emits no
  `<link rel="icon">`, so generating one would be a file nothing references.
  The uploaded logo IS used, in the header.
- **No WordPress export for this mode.** No `content.json` is written and no
  parity check runs — both describe the generator's structure, which this mode
  shares none of. It is built to be deployed as static files.

### The GitHub side — see the entry below this one

The deploy path, the one-account-per-client design, the wildcard CNAME and the
four shared GitHub IPs are written up separately.

## PLANNED — hosting on GitHub Pages, one account per client

**RESEARCHED WITH EDWIN ON 25-26 OCTOBER 2026.** This is the deploy path the
entry above needs. It is a SECOND host alongside Cloudflare, never a
replacement: *"I would like to do this in addition to cloudflare not to
replace it."*

### The shape: the CLIENT owns the account

Edwin, correcting an earlier assumption of mine: *"these won't be my accounts.
We will be using each client's account and I want them separate because the
blogs will be my clients and I don't want other clients using another client
account to create blogs."*

**The reasoning is sound and it is the same reasoning as the Cloudflare pool.**
One client's credentials cannot reach another client's sites, so a leaked
token or a bug in our code is contained to one client.

**AND IT IS THE ONLY SHAPE THAT WORKS, because of GitHub's own terms:**

> *"One person or legal entity may maintain no more than one free Account."*

Plus one "machine account" for automation. So twenty accounts owned by Edwin
is not an option the way twenty Cloudflare accounts is. Twenty accounts owned
by twenty different clients is exactly what the terms contemplate.

**USE A GITHUB APP, NOT COLLECTED TOKENS.** A GitHub App is installed by the
client with one click and issues its own credentials; we never hold a personal
access token belonging to a client. The alternative — asking a plumber to
generate and paste a PAT — is both a worse security posture and a harder
conversation than anything we ask of a customer today.

### What GitHub gives, and what it does not

| | Free | Pro, $4/month |
|---|---|---|
| Sites | **unlimited** — one repo each, no project cap | unlimited |
| Repo visibility for Pages | **public only** | public or private |
| Deploys | effectively unlimited (Actions is free for public repos) | ~3,000/mo for private; unlimited for public |
| Bandwidth | **100 GB/month soft, PER ACCOUNT, shared by all its sites** | the same |
| Published site size | 1 GB each | the same |

**THE $4 BUYS EXACTLY ONE THING: a private source repo.** Every capacity
number is identical. The Pages limits page shows no plan tiering at all.

**NO PROJECT CAP IS THE REAL WIN OVER CLOUDFLARE.** Cloudflare's 100
projects-per-account is the entire reason the account pool exists, and
**paying Cloudflare does not lift it** — the paid plan still says 100. GitHub
has no equivalent limit.

**100 GB/month is roughly a million page views** across everything on one
account, for a text page of about 75 KB. Nowhere near a concern now; it is the
number that moves as the blogs grow, and it is the one thing GitHub meters
that Cloudflare does not.

### THE IP QUESTION, ANSWERED: 30 accounts, 4 addresses

Edwin asked whether separate accounts mean separate servers. **They do not.**
GitHub documents four IPv4 addresses for every Pages site in the world:

    185.199.108.153   185.199.109.153   185.199.110.153   185.199.111.153

- 30 clients, 30 accounts, 30 domains — the same four
- The only per-account difference is the CNAME target, `<client>.github.io`
- **This is LESS varied than Cloudflare**, whose anycast range is shared with
  a large share of the internet. GitHub's four are published in their own docs
  and are instantly identifiable as GitHub Pages

**DO NOT BUILD THIS EXPECTING IP SEPARATION.** No free or shared static host
offers it; that needs a VPS per site. And shared IPs are not the signal that
matters — identical templates, identical linking shape, identical publishing
rhythm, sites linking to each other, and shared nameservers are. `style2`-
`style6`, `angles.js` and `shapes.js` already attack the ones that do.

**What this plan DOES improve is nameservers.** Today twenty domains sit on
three Cloudflare accounts using Cloudflare's nameservers. Under this plan each
domain stays at its own registrar with its own. That is real diversification,
and worth more than the IP question.

### THE ACTUAL REASON TO BUILD IT: the domain can live anywhere

On Cloudflare the DNS zone **must** be on the same account as the Pages
project — that constraint is what the whole pool design bends around, and it
is what makes Cloudflare write the DNS record itself.

**On GitHub, hosting and DNS are completely separate.** The client's domain can
stay at GoDaddy, Namecheap, anywhere. One CNAME record is all it needs.

So this is not about capacity or cost. **It is about reach: it lets Edwin take
clients whose domains he does not control** — the separate set of clients with
domains at unrelated registrars that he has asked about more than once.

### The manual steps, and there are only two

**Once per client:** the client clicks **Install** on the GitHub App page.
That is the only thing a client ever does.

**Once per domain:** one DNS record, wherever that domain's DNS lives.

    *.acmehvac.com    CNAME    acmehvac.github.io

**USE THE WILDCARD.** With `*`, every blog or site ever built on that domain
resolves with no further DNS work — `hvac.acmehvac.com`,
`plumbing.acmehvac.com`, all of them. Without it, it is one CNAME per site,
added by hand, for ever. The only side effect is that an unused subdomain
resolves to GitHub and shows a 404 instead of nothing.

**Once per domain, on our side:** add the domain and the account on
`/admin/blog-domains`, the same screen the Cloudflare pool uses.

**Everything else is the app:** create the repo, turn on Pages, set the custom
domain, commit the site, re-commit on every publish, enable HTTPS once the
certificate issues, delete the repo when the site is removed.

### What is different from Cloudflare, and worth knowing before building

- **The client can see the repo, and delete it.** On Cloudflare they never see
  anything. Here their site is a folder in their own account
- **Deploys are git commits**, not a direct upload. Files go through the GitHub
  API; one commit per publish carries the whole site
- **One manual DNS step per domain** — unless the domain happens to be on our
  Cloudflare, in which case our own code writes it, as it does today
- **The duplicate-address question is UNRESOLVED.** A Pages site is also
  reachable at `<client>.github.io/<repo>/`. GitHub is believed to redirect
  that to the custom domain, but **this was not confirmed** — and a second
  address serving the same pages is exactly the problem the Cloudflare Bulk
  Redirect work exists to fix. **Check it before relying on it.**
- **Actions minutes are free on PUBLIC repos only.** A private repo on Pro has
  a 3,000-minute monthly budget, which is thousands of deploys but is not
  unlimited

### Rejected, with reasons — do not re-propose

- **Netlify.** Allowed commercially, but the free tier is 300 credits/month
  hard-capped, a production deploy costs 15, so **20 deploys per month per
  account** — and bandwidth comes out of the same pot. A 20-article campaign
  at one post per day is exactly 20 deploys: the entire month's allowance with
  nothing left for visitors. One site per account does not rescue it. And
  their own agreement says *"Netlify may shut down Free Usage Tier website
  projects without notice for any reason or no reason"*, which is not a clause
  to put a client's site behind
- **Vercel Hobby.** Explicitly non-commercial, and their definition of
  commercial names *"receiving payment to create, update, or host the site"*
- **Render.** Their docs say not to use free services for production, and the
  Hobby workspace allows 2 custom domains

## PLANNED — blogs published to Cloudflare Pages

**Revised 16 October 2026. This supersedes the 1 October plan**, which is gone
from this file rather than kept below it: two of its premises had quietly
stopped being true and a stale plan read as a current one. What changed is
listed under *What the 1 October plan got wrong* below.

**Still NOT STARTED.** No code exists — there is no `utils/blog/cloudflare/`
and no `utils/blog/render/`.

### There are now TWO products here, and they are not the same job

**A. Edwin's own 20 blogs.** Free hosting, generated and scheduled by this
app, pushed as static HTML. His Cloudflare account, his domains. This is the
1 October plan, unchanged.

**B. Customers' own blogs.** NEW, asked for on 16 October. A customer enters
their own Cloudflare credentials, connects their own domain, creates blogs,
writes articles with Three Comets and pushes them to their own Cloudflare
account.

B is not a bigger A. It adds two things A does not have: **somebody else's
credentials in our database**, and a **storage rule that cannot be "keep
everything for ever"** once the blogs are not ours. Build A first. B is a
second pass with its own design, not a flag on the first.

### What the 1 October plan got wrong

**1. "This is the change that puts articles in our database" — already done.**
The plan's biggest data change was `BlogCampaign` slots gaining a body field.
`models/BlogPost.js` arrived on 5 October for write-ahead campaigns and
already stores the prose: `title`, `metaDescription`, `slug`, `sections[]`
(heading + `paragraphs[]`), `words`, `quality`, `targets`, `pending`, one
document per slot with a unique `{campaign, slotIndex}` index. The renderer
would read documents that exist today. Nothing to migrate.

**2. "Mongo is the only copy while the schedule runs" — wrong by three
months.** Said in conversation, corrected by reading
`wp-plugin/interlink-engine/includes/class-ie-publisher.php`. The plugin
collects, inserts each post with `wp_insert_post` as **`future`** with a real
date, and only *then* sends `/api/blog/complete`. So the full article text is
a row in `wp_posts` within hours of being written. A future-dated post is
**stored but not visible** — it returns 404 to the public until its date
arrives, which is why the placeholder spans stay. "Not published" was read as
"not saved". Those are different things.

**3. The customer-facing version was an open question. It is now a
requirement.** See B above.

### The facts that make it work — unchanged, and still checked

| | |
|---|---|
| Projects per Cloudflare account | **100** (soft cap, raisable by support) — 20 blogs = 20 projects |
| Files per deployment | **20,000**, counting images |
| Max file size | 25 MiB |
| Builds/month | 500 — **Git-connected only.** Direct Upload is exempt |
| Bandwidth | unlimited |

**Direct Upload not counting against the build quota is still the whole
design.** Cloudflare staff: *"currently they don't count towards any quota…
in the future, there will likely be a separate 'deployments' quota."* Deploy
**once per blog per scheduler run**, batching whatever came due.

### Domains — verified 15 October against Cloudflare's docs

- **Apex domain** (`example.com`): the domain must be a Cloudflare zone on the
  account holding the Pages project, and its **nameservers must point at
  Cloudflare**. A CNAME at the registrar does not work for an apex. Cloudflare
  creates the record itself once the nameservers resolve.
- **Subdomain** (`blog.example.com`): external DNS is fine. One `CNAME` to
  `<project>.pages.dev` — but **add the custom domain in the Pages dashboard
  FIRST**. A hand-made CNAME without that step serves a 522.
- **Therefore, for product B**: a customer on a subdomain keeps their existing
  DNS and their email untouched. A customer who wants the apex has to move
  nameservers, which moves their MX records too. That is a support
  conversation, not a form field, and the flow has to say so before they
  start.

### Storage — the question that drove this revision

Edwin, 16 October: *"is there any way that instead of saving the articles in
our mongodb can we just keep the basic such as article ID, h1, title, meta
description and then if the user wants to update or add an article we just
fetch the current articles from cloudflare?"*

**THE PREMISE WAS MEASURED ON 17 OCTOBER AND IT DID NOT SURVIVE.**
`scripts/measure-db.js`, run against the live Atlas:

| | |
|---|---|
| Whole database | **12.5 MB of 512 MB — 2.4%** |
| An article | **7.7 KB**, not the 12 KB assumed |
| 604 articles | 4.6 MB, under 1% of the tier |
| Room for | about **68,000** articles, not 40,000 |
| Largest collection | `keywordcaches`, 17 MB of document data from 109 rows — and it carries a 30-day TTL index, so it is bounded by a month of lookups rather than by uptime |
| `Job.payload` | 482 bytes each, 56 KB in total across every job ever run |

So **nothing needs to move out of Mongo to save space**, and nothing in this
plan may be justified that way again. In particular:

- The index-only retention for product B is **withdrawn**. Mongo keeps the
  prose for every target.
- `Job.payload` clearing, shipped 17 October, reclaims 56 KB. It was still
  right — Edwin's reason was *"a form for a site that no longer exists"*, not
  space — but it was never a storage measure and should not be recorded as
  one.
- The fifteen-day WordPress deletion frees at most 4.6 MB at today's volume.
  Also right, also not urgent.

**`/_data/blog.json` survives the revision with a different job.** It is now a
BACKUP, written and never read back — see below. The answer to Edwin's
original question is kept because the reasoning still matters:

Yes — but **not by reading the published HTML back**, and that distinction is
the whole answer.

**The Cloudflare Pages API cannot hand the file back.** Read on 15 October:
the API offers `GET /deployments`, `POST /deployments`,
`DELETE /deployments/{id}` and project details. **There is no endpoint that
lists the files in a deployment, and none that returns a file's contents.** So
the only Cloudflare-side read is an ordinary HTTPS request to the public page.

**And parsing that HTML back is a mistake this codebase already made and
fixed.** From the top of `utils/wpThemeBuilder/buildFromModel.js`:

> *The old path (index.js) regex-parsed the HTML back into structure, which
> lost every field name and produced admin labels like "Block 3 -> Heading 2
> #1". This path reads the semantic model the generator already produced.*

Same operation, same outcome. **Do not scrape our own output.**

**So: deploy the structured source alongside the HTML.** The same answer as
`content.json` for websites — the fix that already exists for this exact
problem, applied to blogs.

    /my-post/index.html     the page a reader sees
    /_data/blog.json        every article as structured data

**ONE BUNDLED FILE, NOT ONE PER ARTICLE, and the reason is the interlinks.**
Post 7's anchor points at post 8. Adding or editing one post changes the ring,
so a re-render needs *all* of them. One `blog.json` is one fetch; one file per
article is a hundred fetches for a hundred-post blog.

**What Mongo keeps: everything.** This is the part the 17 October measurement
changed. The original answer was "the index only, and the prose lives on
Cloudflare" — which was a storage trade, and there is no storage problem to
trade against.

So the direction reverses. Mongo stays the source of truth, and
`/_data/blog.json` is written alongside the pages **and never read back**:

- no fetch, no merge, no staleness, no "is the file older than the database"
- a deploy is always a fresh render from Mongo
- the copy on Cloudflare exists for the day Mongo does not

That is the one risk the measurement did **not** remove. A WordPress article
exists twice — here and in `wp_posts` — which is what makes the fifteen-day
deletion safe. **A Cloudflare article exists once.** Cloudflare stores a
rendered page, not an article, and the Pages API cannot hand a deployed file
back. Shipping the structured source next to the HTML is the only thing that
makes a static blog rebuildable from itself.

**The caveat, which is real but small.** `/_data/blog.json` is publicly
readable. The article text is public anyway; what it also exposes is the link
plan and the money anchors — the SEO strategy, to anyone who guesses the path.
Either accept that, or serve it through a Pages Function behind a token. The
second is more work and buys obscurity, not security.

### Retention — one rule per target, decided 16 October

| `BlogSite.target` | Whose it is | What Mongo keeps |
|---|---|---|
| `wordpress` | customer's WP install | **delete the article on verified `/complete`** |
| `cloudflare` (A) | Edwin's 20 | everything, for ever — Mongo is the only source |
| `cloudflare` (B) | customer's account | everything — same as A. *Was* index-only; withdrawn 17 October when the storage premise was measured away |

**The WordPress deletion comes first, before any of this.** Agreed with Edwin
on 16 October, and his reasoning is on the record: a customer who trashes
their own post is not this app's problem, and moving a *customer* to Cloudflare
static hosting is a different product rather than a migration path, so neither
is a reason to keep a second copy of an article that is already in `wp_posts`.

**`/complete` is the correct trigger, not `/published`.** The row is in
`wp_posts` at `/complete`; publishing only flips its status weeks later.
Waiting would keep a redundant copy for a quarter and buy nothing.

**ONE GUARD IS NOT OPTIONAL.** `routes/blogApiRoute.js` records

    wpPostId: Number(item.wpPostId) || undefined,
    url: String(item.url || ''),

so **a confirmation with no post id and no URL still marks the slot
`scheduled` and returns `ok: true`.** That is harmless while Mongo keeps the
article and destructive the moment deletion hangs off it: a plugin bug, a
half-failed insert or a modified plugin would delete the only copy we hold on
a claim with nothing behind it. So:

- keep recording the slot exactly as it does now, id or no id — nothing changes
- **delete only when the confirmation carries a positive integer `wpPostId`
  AND a non-empty `url`**
- no id or no URL: slot still confirmed, article still kept

Not a customer-responsibility question. A "do not destroy your only copy on an
unverified claim from a remote machine" question.

### Customer credentials (product B) — the riskiest thing this app would hold

- A Cloudflare API token can reach far past Pages — DNS, zones, Workers —
  depending on scope. **A database leak would become access to customers'
  DNS.** That is a worse liability than holding their articles, which is what
  this change is meant to avoid holding.
- Minimum bar:
  - require a token scoped to **Cloudflare Pages only**, with click-by-click
    instructions — left to themselves most people will create a full-access
    token (verify the exact permission name in Cloudflare's UI when building
    this; it was not checked)
  - encrypt at rest with a key in `.env`, never in Mongo
  - never log it, never return it, show the last 4 only
  - a visible Disconnect that deletes it
- **Plan for revocation.** They can revoke at any time. Their blog stays live;
  our pushes start failing. That needs a status the operator can see — the
  shape `pingHealth`/`healthBadge` already gives `/blog-sites` for WordPress
  licences.
- Token storage is a **different posture from licence keys**, which are never
  stored (SHA-256 and last 4 only). A token has to be usable, so it is stored
  reversibly. Say so out loud in the code.

### Files

**New**

    utils/blog/cloudflare/deploy.js     Direct Upload: hash, ask what is
                                        missing, send only that. The ONLY
                                        file that talks to Cloudflare.
    utils/blog/cloudflare/token.js      Encrypt/decrypt the API token.
    utils/blog/render/renderBlog.js     blog + posts -> { path: contents }.
                                        A MAP, not files on disk, so every
                                        page is testable in memory. Emits
                                        _data/blog.json as one of its paths.
    utils/blog/render/blogJson.js       BUILT 17 OCTOBER, ahead of the rest.
                                        Pure: documents in, the backup
                                        payload out. Names every field it
                                        publishes rather than spreading a
                                        document, because BlogSite carries
                                        `secret` and this file is served at a
                                        public URL. Deterministic and
                                        timestamp-free, so an unchanged blog
                                        produces a byte-identical file and
                                        Direct Upload's hashing can skip it.
    utils/blog/render/postPage.js       one article -> HTML
    utils/blog/render/indexPage.js      home page and pagination
    utils/blog/render/feeds.js          sitemap.xml, rss.xml, robots.txt
    utils/blog/render/interlinks.js     which posts link to which, baked at
                                        render time — replaces repair_links()
    utils/blog/staticTarget.js          what a static target can and cannot
                                        do. Sibling of siteUrlGuard.js.
    utils/blog/retention.js             one function: may this article be
                                        deleted, and why not. Read by the
                                        /complete route and by nothing else.

    test-blog-render.js
    test-blog-json.js                   DONE — 18 assertions, 18 mutations,
                                        no survivors.
    test-cloudflare-deploy.js
    test-static-target.js
    test-blog-retention.js

**Changed**

    models/BlogSite.js          target: 'wordpress'|'cloudflare', project,
                                domain, encrypted token, token status
    models/BlogPost.js          nothing. It already holds the prose.
    utils/blogScheduler.js      enqueue one publish job PER BLOG, not per post
    routes/blogApiRoute.js      /complete deletes the article when retention
                                says it may — behind the wpPostId+url guard
    server.js                   jobRunner.registerGenerator('publish', …)
    routes/blogSitesRoute.js    add/edit a Cloudflare blog; token status
    routes/blogReportRoute.js   columns that cannot apply to a static target
    utils/blog/reportFilters.js same
    deploy.sh                   the four new suites
    .env                        CF_ACCOUNT_ID, CF_API_TOKEN,
                                TOKEN_ENCRYPTION_KEY

### Report semantics for a static target — RULED 17 October 2026

Step 2 of the build order below. Two of the three questions are now answered
by Edwin; the third is still open and is marked as such.

**1. What `scheduled` and `published` mean. DECIDED, Edwin's words:**

> *scheduled = the article is written, it has a date, and we haven't put it
> on the site yet.*
> *published = we put it on the site, the upload worked, and its date has
> arrived.*

Why it had to be decided rather than inherited: on WordPress the PLUGIN does
the waiting. It inserts the post with a future date, WordPress hides it until
that date, flips it live, and the plugin tells us. A static site has no
hidden state — a file is deployed or it is not — so there is nobody to do the
waiting and nobody to report back.

What that means in code:

- Nothing is reported back to us. We set `published` because WE deployed it;
  there is no equivalent of `/api/blog/published` for a static target.
- `published` needs BOTH conditions. A successful deploy alone is not enough
  — an article can be in a deploy before its date if a later article in the
  same run forced a push. Date alone is not enough either, because the upload
  can fail.
- **Deploy on the due date, do not deploy everything at once.** The rejected
  alternative was pushing all twelve immediately and hiding the future ones
  with JavaScript. Google would see twelve pages on day one, which is the
  opposite of posting weekly, and a page hidden by script is still a page
  that was crawled.

**2. Where the report lives. DECIDED — a SEPARATE screen, not the existing
one with conditional columns.** Edwin, 17 October: *"can we have a different
screen/report for cloudflare?"*

- `blogReportRoute.js` is 59 KB and `reportFilters.js` another 13 KB, all of
  it built on WordPress facts. A `target` branch through both risks the
  product that earns money today for one that has no customers yet.
- Three concepts cannot occur on a static target at all, because every deploy
  is a fresh render of what we hold: `deletedAt` (a post trashed in
  wp-admin), `removedAt` (the campaign gone from the site), and `wpPostId`.
  On a separate screen they are simply absent, which is the point — *a value
  that cannot be true is worse than no value*, and a dash reads as "no"
  rather than "not a thing here".
- A static report can show what the WordPress one cannot: which deploy an
  article went out in, the live URL, when the blog was last pushed.
- **The shared part gets ONE function, not a copy.** Campaign name, topic,
  target phrase, publish date and slot status mean the same thing on both
  screens. Those come from a shared builder, the way createCampaign and
  approveCampaign are shared. Everything else is per-screen.
- **Start on the blog's own page** (`/static-blogs/:id`), which already lists
  campaigns — expand a campaign to its articles. A separate
  `/static-blog-report` across all blogs is worth building at twenty blogs,
  not at one, and by then it will be clear from use which columns matter.

**3. Deletion. DECIDED 17 October — Mongo keeps the prose for Cloudflare
targets. The fifteen-day deletion stays WordPress-only.**

**First, a correction to how this file put it before.** It said "the
Cloudflare Pages API cannot read a file back", which is true and was being
read as "the file cannot be got back". Those are not the same claim, and
Edwin caught the difference: *"can we just send the json file along with the
blogs to cloudflare and then if we need to rebuild it we use the json
file?"*

He is right about the mechanism, and a future session should not re-derive
the wrong version:

- The **API** has no endpoint listing a deployment's files or returning
  their contents (checked 15 October). That part stands.
- But `_data/blog.json` sits at a public URL on the blog itself, so **an
  ordinary HTTPS GET fetches it back.** It holds every article's title,
  meta, slug, headings and paragraphs, plus `targets` — so a full rebuild,
  interlinks included, is genuinely possible from it.
- And this is NOT the thing the plan rejected. Rejected was scraping the
  published **HTML**. Reading back a structured file we authored ourselves
  is a different act with none of the same failure modes.

**So why keep the prose in Mongo anyway.** Not because the restore is
impossible. Because deleting buys nothing and costs something:

- **It buys nothing measurable.** The reason to delete was space, and the
  measurement killed that premise: 2.4% of the tier, room for about 68,000
  articles.
- **It costs a dependency.** Today Mongo is the original and Cloudflare the
  copy. Deleting inverts that and makes Cloudflare the only copy — one
  suspended account, one lapsed domain, one deleted project.
- **An untested restore is not a backup.** Delete on the strength of it and
  the first run of the restore path is the day it is actually needed.
- **It makes staleness real.** Written-and-never-read means "what if the
  file is older than the database" cannot happen. Make it the source and
  every edit becomes fetch, merge, re-render, with that question live.

**What to build because of this, and it is not nothing:**

- Keep shipping `_data/blog.json` on every deploy. Already built and tested.
- **Write the restore script, and run it once for real** — a blog's JSON
  fetched from its public URL into a SCRATCH database, rebuilt, compared.
  A backup nobody has restored from is a belief, not a backup.
- Re-run `scripts/measure-db.js` before ever revisiting this. The decision
  turns on a number, and the number is the thing that changed last time.

### Build order — revised

0. **Measure first.** ✅ **DONE 17 October** — `scripts/measure-db.js`, and
   the numbers are in *Storage* above. The headline: 2.4% of the tier used,
   and the estimate the plan rested on was wrong in the comfortable
   direction. The script is read-only and never prints the connection string;
   re-run it before any future decision that turns on size.
1. **The WordPress deletion**, with `retention.js` and the `wpPostId`+`url`
   guard. Smallest change, immediate benefit, no Cloudflare involved. Needs
   `target` on `BlogSite`, which product A needs anyway.
2. **`staticTarget.js` and the report semantics**, on paper. Everything the
   blog report says today assumes WordPress — posts trashed on the site, the
   removal-timestamp queue, "published but the campaign was removed". **On a
   static target none of it can happen**, because every deploy is a fresh
   render. Ship without deciding this and the report grows a column reading
   "Deleted" on a site where deletion is impossible. *A value that cannot be
   true is worse than no value.*
3. **One hardcoded blog of Edwin's**: renderer + deploy, end to end, including
   `_data/blog.json`.
4. The `target` discriminator through the report.
5. Edwin's other 19.
6. **Product B as its own design pass** — customer credentials, the apex/DNS
   support flow, index-only retention, revocation status.

**Step 0 before step 1**, and step 1 before everything: the deletion is the
only part with a measurable payoff today, and it is the only part whose cost
is a guard rather than a subsystem.

### Why it lives in THIS app, not a separate one — unchanged

Edwin asked whether to build it separately so a mistake could not damage what
works. Right instinct, wrong tool:

- A separate app needs the same database, so `BlogCampaign` and `BlogSite`
  would be **duplicated schemas writing to one database**. Mongoose will not
  stop the second app writing documents the first cannot read.
- `deploy.sh` runs the suites plus `check-boot.js` and refuses to ship. It
  stopped a broken build twice on 30 September.
- **The isolation that is actually wanted is at the JOB level** — a `publish`
  job that throws is one failed job, and site generation, blog writing and the
  scheduler carry on.

Extract later if the blog product gets its own customers or infrastructure.
*Extract once the seams are known.*

### Open

- The exact Cloudflare token permission to require for Pages-only access. Not
  verified; check it in Cloudflare's own UI when building product B.
- Whether `/_data/blog.json` stays public or goes behind a Pages Function. It
  carries `targets` — the link plan — so the SEO strategy is readable by
  anyone who finds the path. `blogJson.js` includes it deliberately: a backup
  that restores the prose and loses the interlinking is half a backup.
  Edwin's call if that trade changes.
- A brand-new Cloudflare account has a lower project cap for the first 48
  hours.
- Images. They are files, and they go to Cloudflare where storage and
  bandwidth are free — never into Mongo. How they are named and deduplicated
  across deploys is undecided.

### Asked for, and deliberately AFTER this — the plugin taking an external target page

**Edwin, 17 October 2026:** *"I will eventually want the plugin to accept
external url just like what we are doing with the cloudflare blogs but not
now. Let's focus on the cloudflare first."*

Not an open question. It is decided, and it is sequenced behind the
Cloudflare work. Do not start it, and do not fold it into a Cloudflare commit
as "while we are here".

**What it means.** Today wp-admin builds the target page from a picker over
the site's own posts and pages — `get_permalink( $page )` in
`class-ie-admin.php` — so the URL is always absolute and always on that site.
The posts link inward: blog → the customer's own money page, one domain. The
Cloudflare screen is a free text box, so a blog there can already feed a page
on any domain.

Eventually the plugin should do the same: a WordPress blog whose posts point
at a page somewhere else.

**More of it is already done than is obvious.**

- Nothing on the server ever required the target page to be on the calling
  site. `createCampaign` checks the url and keyword are present; `linkPlan.js`
  uses `target.url` verbatim as `slot.money.url`. There is no origin check to
  remove, because there never was one.
- The scheme check added on 17 October lives in `createCampaign`, so both
  callers already have it: http/https only, decided by the URL parser.

**So the work is almost entirely in the plugin**, and it is a UI job. The page
picker needs a "somewhere else" option with a text field beside it, and the
server's refusal wording has to reach the screen.

**The one real question, unanswered.** Whether an outbound money link to
another domain should carry `rel="nofollow"`. On WordPress the plugin writes
the href as it inserts the post; on Cloudflare our renderer will. Same
question in two places, and it is Edwin's SEO call rather than a technical
one. Ask before building either.

## A domain moved between Cloudflare accounts BY HAND — 27 October 2026

`journalsres.com`. Not an app deploy. A domain that was live on one Cloudflare
account, removed from it, and rebuilt on another — every step the app never
has to take.

**WHAT THE APP DOES IS LESS THAN IT LOOKS.** `pointDomainAtProject()` is five
calls: `ensureProject` and `deployBlog` through wrangler, `attachDomain`
through the REST API, `redirectPagesDev` into an account-level Bulk Redirect
list, then `findZone` + `ensureDnsRecord` for one proxied CNAME. **It assumes
the zone is ALREADY in the account and ALREADY active.** It never adds a site
and never touches nameservers, because during a normal deploy nobody ever
needs it to.

**THE MANUAL PATH HAS FOUR STEPS WITH NO EQUIVALENT IN THE CODE:**

1. **Add site**, which makes Cloudflare SCAN the old DNS and import what it
   finds
2. **Throw the import away.** It is garbage whenever the domain was previously
   proxied
3. **Remove the zone from the old account first** — and the custom domain from
   the old Pages project. A hostname still claimed elsewhere blocks the new
   claim
4. **Change the nameservers at the registrar.** The new account issues a
   DIFFERENT pair; the old pair is dead the moment the old zone is removed

**THE IMPORT SCAN COPIES THE PROXY, NOT THE ORIGIN.** journalsres.com arrived
with four `www` records — `104.21.41.200`, `172.67.192.74` and two
`2606:4700:30xx::` addresses. Those are **Cloudflare's own anycast IPs**. The
scanner saw the old account's proxy and wrote it down as if it were a server.
Cloudflare flags each one with an orange triangle; activating on them gives
**Error 1000, "DNS points to prohibited IP"**, and the site goes dark.

    A DNS SCAN OF A PROXIED DOMAIN RETURNS THE PROXY.
    THERE IS NO ORIGIN IN IT TO FIND.

**AN EMPTY RECORD LIST IS THE RIGHT STARTING POINT**, not a problem to fix.
Delete every imported record, activate the zone with nothing in it, and let
Pages write the records itself when the custom domain is attached. Anything
added by hand first only gets in the way.

### `ensureDnsRecord()` HAS AN APEX BLIND SPOT

`ensureDnsRecord({ name: domain })` writes **one** CNAME, for the blog's
`siteUrl`. **Every blog so far is a SUBDOMAIN** — `chicago-air-conditioning.gomanzo.com` —
and on a subdomain `www` has no meaning. Point a generated blog at an **apex**
domain and:

- `www.<domain>` has no DNS record at all, so it is a dead hostname that
  visitors will type anyway
- nothing creates a `www` → apex redirect rule
- `attachDomain` is never called for `www` either, so there is no certificate
  for it

Doing journalsres.com by hand needed **both**: a second custom domain, and a
zone Redirect Rule. The app has neither, and nothing in it notices.

**Not a bug today. A trap the first time a client brings an apex domain.**

### THREE ADDRESSES SERVE ONE PAGE, and the canonical names only one

apex, `www`, `project.pages.dev` — plus `<hash>.project.pages.dev`, the
deployment address, which serves the same bytes. The app fixes the pages.dev
pair with the account-level Bulk Redirect. It has never had to fix `www`.

**THE BULK REDIRECT TOGGLES ALL DEFAULT TO THE WRONG VALUE** — this is already
written down in `redirects.js` and it is written down again because it is the
same list a human has to tick by hand in the dashboard:

    subpath_matching       OFF by default → only the home page redirects
    preserve_query_string  OFF by default → every ?utm_source= is dropped
    include_subdomains     OFF by default → the hash address stays live
    status_code            301, never 302 — a 302 tells Google to keep
                           indexing the copy

The check that proves subpath matching took is a request for a **path**, not
for the root. `/some/path` must land on `/some/path`. A redirect to the
homepage looks like success in a browser and is a silent failure.

### THE BEACON I REMOVED WAS NEVER BEING INJECTED — 27 October

Edwin pasted the **served** HTML and asked whether it had a canonical. It did.
It also carried a `static.cloudflareinsights.com/beacon.min.js` tag, and I
said that Cloudflare Pages injects that at the edge, that leaving it in the
source would double-count every visit, and I removed it.

`curl -s https://journalsres.com | grep -c cloudflareinsights` returned **0**,
where I had told him to expect **1**. Web Analytics is not enabled on that
project. Nothing injects anything. The tag was real content in his file, and
removing it removed his analytics entirely.

    A PREDICTION IS WHAT MAKES A MISTAKE VISIBLE.
    "EXPECT 1" IS WHY 0 WAS A FINDING AND NOT A SHRUG.

**AND THE THING NOT TO DO ABOUT IT.** The old tag's token belonged to the
account he had just left. Pasting it back would report his traffic to an
abandoned account — correct-looking, completely inert, the same shape as the
Bulk Redirect written with the server's credentials. Enable Web Analytics on
the project and let Cloudflare issue its own token; never restore a token
that outlived its account.

## THE PROSE, MEASURED — 28 October 2026, six pages actually written

**`node tools/try-local-options-page.js --all`.** Six service pages for the
Leander fixture, through `utils/localOptions/prompt.js`. The first time
anything in this mode produced words rather than assertions.

**THE PREMISE HELD.** Edwin, 26 October: *"What I'm looking is these sites
look and sound different from the ones we already generate."* They do, and
it is not a close call — the pages read as a plumber describing his own work
rather than as a page written about a keyword.

    first person plural throughout      "We start at the tank, supply pipes,
                                         shutoff valve, drain valve"
    concrete nouns, unprompted          anode rod, dip tube, trap arm,
                                         Orangeburg pipe, closet bolts,
                                         flange height, 12-inch rough-in
    trade numbers, no invented prices   30 to 60 minutes · 120°F · 3 to 5
                                         years · 40 to 80 psi · 3 or 4 inches
    the cost section carried NO figure  on all six, which was the rule most
                                         likely to break and did not

**THE STANCE ROTATION WORKS, AND IT IS THE THING THAT WOULD HAVE FAILED
SILENTLY.** Six pages sharing one shape is six pages at risk of sharing one
opening. The first six words of each:

    noticed                A popping sound from the utility...
    two-jobs               A sink that drains slowly after...
    timing                 A pinhole in a copper pipe...
    what-it-costs-to-wait  A plunger is usually the right...
    who-calls              People usually call when the toilet...
    the-house              In older homes around Leander, Cedar...

Six different entries, no repeats. On the blog this is what `crossCheck`'s
`dupOpenings` exists to catch; here there is no such machinery, which is why
the runner prints them.

### THREE DEFECTS, AND THE FIRST ONE IS THE PROMPT'S FAULT

**1. ONE SENTENCE APPEARS ON ALL SIX PAGES.**

> *"...are different faults with different bills, even though they sound
> alike from the next room."*

It is on every page, nearly verbatim. **Because the prompt told it to be.**
The brief for section 2 reads: *"Then one sentence saying that they are
different faults with different bills even though they sound alike from the
next room."*

    A PROMPT THAT DICTATES A SENTENCE GETS THAT SENTENCE, SIX TIMES.
    THE INSTRUCTION WAS OBEYED EXACTLY. THAT IS THE BUG.

It reads as a house style on one page and as a template on six. The fix is to
describe the JOB — *"close by saying these are different faults with
different costs, in your own words"* — and never hand it a phrase. The same
error is available anywhere a brief quotes the output it wants.

**2. "HOURS, AND THE AREA WE COVER" IS THE SAME BLOCK SIX TIMES.** Same
hours, same four towns, same street, same number, differing only in which
symptom the final sentence names. Six pages of a small site carrying one
duplicated paragraph is the footprint problem this app fights everywhere
else — and the page ALREADY HAS AN HOURS TABLE and a NAP strip, which is why
the brief says "written as a sentence rather than a list".

Decide before package 4 ships: either cut the section and let the table
carry it, or give it a per-service job — *what you need ready before you
call about THIS* — so it earns its place.

**3. THE SPELLING DRIFTED BRITISH.** "odour", "discoloured", "ageing", "grey
water" — on a Texas address, against an instruction that says to match it.
The instruction is one line among twenty and it lost. Either make it an
explicit "US spelling" flag derived from the country, or check it after the
fact; "match the address given" asks the model to infer a rule it will
sometimes get wrong.

**AND A FOURTH, SMALLER:** two of six overshot the 550–750 band (754, 803).
Not worth a rule yet — but `qualityCheck.js` should see this band when
package 4 lands.

### THE COST, AND IT CORRECTS A NUMBER THIS MODE WAS PRICED ON

    6 pages   $0.1607 total   $0.0268 each

**THE 13 CENTS IN THE ENTRY ABOVE IS WRONG.** That figure was built by
subtraction — the main generator's measured 16.5 cents, minus the FAQ, the
reviews, the case study and the service cards, which came to four cents
between them. It assumed the six service pages cost what the main
generator's six cost. They do not: **this prompt reasons harder.**

    reasoning tokens, per page:  1536 · 512 · 512 · 1536 · 1341 · 470
    output tokens, per page:     2548 · 1664 · 1489 · 2639 · 2350 · 1630

Between 29% and 60% of output is reasoning, and it varies by a factor of
three across six calls of the same prompt. **16 cents for the service pages
alone**, before the home page, the contact page and `suggestServices`.

    A SUBTRACTION IS NOT A MEASUREMENT.
    THE FIRST TWO COST ANSWERS THIS PROJECT PRODUCED WERE ALSO ARITHMETIC
    ON NUMBERS FROM SOMEWHERE ELSE, AND BOTH WERE WITHDRAWN.

**WHAT THIS DOES AND DOES NOT CHANGE.**

- **The price is unaffected.** 800 credits, derived from the lead site.
  Parity was a positioning decision, not a cost-plus one — Edwin: *"let's
  leave it as the same price as the one built with the generator."*
- **The margin claim IS affected.** "13 cents against 16.5 for the same page
  count" is written into `utils/pricing.js`, into the DECIDED entry above,
  and into the runbook. On this evidence the two modes cost about the same,
  and this one may cost more. **Nobody should repeat the 13-cent figure.**
- **It is still a 30x return** on model cost at $8.00, which is what actually
  matters.

**AND ONE SAMPLE OF SIX IS NOT A MEASUREMENT EITHER.** It is one trade, one
business, one fixture, one afternoon. The honest statement is a range
measured once, not a cost. Re-run it on another trade before writing a
number into anything.

### THE BUG IN THE TOOL, WHICH COST 3.5 CENTS TO FIND

The first run printed `undefined` for every field, `0 words`, and the verdict
`SHORT` — about a page the model had written correctly and the script had
thrown away.

**`parseModelJson()` RETURNS `{ ok, data, repaired, error }`, NOT THE
OBJECT.** Its return value was used as the page. The contract was inferred
from the function's name instead of read, which is the one rule this file
asks for by name: *read the code before describing what it does.*

The tool now reads `parsed.data`, checks that the five expected keys are
present, and **prints the model's own words** when either fails. A row of
`undefined` is visible; a tool that silently reports a good page as empty is
not.

### THE SECOND RUN — 28 October, after the three fixes

Same command, same fixture, after the repeated sentence, the spelling and
the duplicated hours section were all changed. **All three fixes landed, and
the run surfaced two things that were invisible in the first one.**

**THE DICTATED SENTENCE IS GONE.** Six different closings for section 2,
none of them the phrase the old brief supplied:

    "Each source leaves water in roughly the same place, but the repair is
     not the same."
    "...may look similar from the room, but the pipe involved, access needed,
     and corrective work can be entirely different."
    "The same water mark can have very different causes, repair steps, and
     material needs."

**BUT THE SHAPE SURVIVED THE SENTENCE.** All six still close section 2 with
a *these-look-alike-but-differ* construction, because the brief still asks
for exactly that point. Six wordings is better than one sentence six times;
it is not six different ideas.

    REMOVING A DICTATED PHRASE REMOVES THE PHRASE.
    THE BRIEF STILL DICTATES THE MOVE.

Not worth another pass yet — the duplication is no longer visible to a
reader — but it is the ceiling on what rewording a brief can achieve.

**THE SPELLING HELD.** "labor", "odor", "discoloration" throughout. No
"odour", no "ageing", no "grey". Stating the dialect beat asking the model
to infer it from an address.

**THE NEW SECTION IS GENUINELY PER-SERVICE**, which is what it was for:

    water heater   model and serial on the data plate, side of the tank or
                   behind a front panel on a tankless unit
    drain          which room and fixture, where the cleanout is, whether
                   water is standing now
    leak           whether the meter moves with everything off; a photo of
                   the wet area
    toilet         the number inside the tank near the back wall or under
                   the lid
    sewer          where the cleanout is, an ejector pump's model number,
                   and DO NOT remove a damaged cap or open a sewer access
    repiping       the construction date, and a pressure regulator's model
                   number if there is one

Nothing in that table transfers to another page. That is the test it passes
and the old hours section failed.

### THE TWO NEW FINDINGS

**1. THE DUPLICATION MOVED. IT DID NOT LEAVE.**

The hours section is gone, and all six openings now end with a near-identical
hours clause:

    "...during our Monday through Saturday hours"
    "...call us during business hours"
    "We are available Monday through Saturday"
    "...during scheduled Monday-through-Saturday appointments"
    "Call us during our Monday through Saturday hours"
    "...during our Monday through Saturday schedule"

**Because the opening brief says to "end by saying plainly that this business
does this work and roughly how soon".** Given no dedicated hours section, the
model put the hours there instead.

    CUT A SECTION THAT REPEATS AND THE REPETITION FINDS ANOTHER SECTION.
    IT IS THE BRIEF THAT REPEATS, NOT THE SECTION.

The fix is in the opening brief, not in a new rule about hours: it should ask
for what makes THIS service urgent or routine, and leave scheduling to the
table and the footer. **The same correction applies to the closing call to
action**, which has started converging on *"Call (512) 555-0164 rather than
waiting if…"* across three of the six.

**2. THE LENGTH BLEW THE BAND.** Four of six are over 750 words, one by 19%:

    892 · 792 · 865 · 734 · 857 · 739     band 550-750

The previous run had two over. The new section added roughly 150 words and
nothing was taken out to pay for it. Either widen the band to 600-900 and
mean it, or say in the brief that the new section is three or four sentences.
**Do not leave a band in the prompt that the output ignores** — an unenforced
number teaches whoever reads it next that the numbers here are decorative.

### THE COST, SECOND SAMPLE — IT AGREES

    run 1   $0.1607 total   $0.0268 each
    run 2   $0.1641 total   $0.0273 each

Two independent runs within 2% of each other. **Sixteen cents for the six
service pages** is now a measurement rather than one sample, on this trade.
The 13-cent figure built by subtraction is wrong by about a quarter, and the
correction above stands.

Reasoning tokens still swing hard — 463 to 1522 across six calls of one
prompt — so the per-page figure is a range, not a number.

## RUNBOOK — moving a domain to a new Cloudflare account and serving one page

**WRITTEN 27 October 2026, AFTER DOING IT THREE TIMES IN ONE AFTERNOON:**
journalsres.com, uclatv.com, xmlguild.org. Every gotcha below cost time on at
least one of them. The narrative of the first one is the entry above; this is
the list to work from.

### The nine steps

1. **Remove the zone from the OLD account first** — Overview → Advanced
   Actions → Remove Site. Also remove the hostname from the old Pages
   project's Custom domains. A hostname still claimed elsewhere blocks the new
   claim.
2. **Add the site to the new account.** Cloudflare scans the old DNS and
   imports what it finds.
3. **Delete almost everything it imported** — see the next section for the one
   record to keep.
4. **Continue to activation** with an empty record list, then set the two
   nameservers at the registrar (Custom DNS, replace both, remove extra rows).
   Wait for **Active**. "Invalid nameservers" before this is normal, not an
   error — it means Cloudflare looked and found a different pair.
5. **Create the Pages project** and deploy the page (see the deploy section —
   the dashboard uploader is not reliable).
6. **Custom domains → add the apex, then `www`.** Cloudflare writes the DNS
   records itself. Do not add them by hand first; they only get in the way.
7. **Redirect Rule** in the zone: `www` → apex.
8. **Bulk Redirect** at the account level: `<project>.pages.dev` → apex.
9. **Verify with the block at the end of this runbook.** Not in a browser.

### Step 3, in detail — what the import actually contains

**THE SCAN COPIES THE PROXY, NOT THE ORIGIN.** If the domain was proxied on
the old account, the imported A/AAAA records are **Cloudflare's own anycast
IPs** — `104.21.x`, `172.67.x`, `2606:4700:30xx::`. Activating on them gives
**Error 1000, "DNS points to prohibited IP"**, and the site goes dark.

**OTHER THINGS THAT ARRIVE AND MEAN NOTHING:**

    192.0.2.0              RFC 5737 documentation space — a deliberate black
                           hole, used as a dummy origin so a redirect rule can
                           proxy in front of nothing  (uclatv.com)
    15.197.148.33          an AWS Global Accelerator pair used by registrars
    3.33.130.190           for domain forwarding / parking  (xmlguild.org)
    CNAME _domainconnect   registrar auto-config leftover, and it should never
                           have been proxied
    TXT _acme-challenge    dead SSL validation tokens from the old host

**THE ONE RECORD TO KEEP: `TXT` containing `google-site-verification=`.**
That is the Search Console property. Delete it and the property unverifies —
silently. uclatv.com had one; the other two did not. **Check every time.**

**AN EMPTY RECORD LIST IS THE CORRECT STARTING STATE**, not a problem to fix.

**RULES DO NOT MIGRATE WITH A ZONE.** Redirect Rules, WAF rules, page rules —
all per-zone configuration on the old account, all gone. If the old setup had
a `www` redirect, recreate it at step 7. A dummy `192.0.2.0` origin in the
import is the tell that it did.

### Step 7 — the Redirect Rule, and the default that breaks it

The dashboard offers a **"Redirect from WWW to root"** template. Use it. Done
by hand, in the wildcard form:

    Request URL    https://www.<domain>/*
    Target URL     https://<domain>/${1}
    Status         301
    Preserve query string   ticked

**`${1}` IS THE WHOLE THING.** It is the capture from the `*`. Leave it out
and every path on `www` collapses onto the home page — which looks like
success in a browser, because the home page loads.

**AN OLDER DASHBOARD SHOWS Static/Dynamic INSTEAD OF WILDCARDS.** There the
equivalent is Type `Dynamic`, expression
`concat("https://<domain>", http.request.uri.path)`. `Static` is the default
and has the same collapse-to-home-page failure.

**WHETHER `www` NEEDS TO BE A CUSTOM DOMAIN AT ALL DEPENDS ON STEP 3.**
Redirect Rules run at the edge *before* anything reaches Pages, and Universal
SSL already covers `www` as a first-level subdomain. So:

- deleted the imported `www` record → `www` has nothing to resolve to, and
  attaching it as a custom domain is what creates the record. **Required.**
- left an imported `www` record in place → it already resolves and the rule
  already fires. Attaching it is **redundant but harmless**.

Do it anyway, so all the domains are configured identically. Consistency is
worth more than one spare moving part when the next one is done from memory.

### Step 8 — the Bulk Redirect, and its four wrong defaults

Account level, not the zone: **Bulk Redirects** → create a list → add one
item → then a **Bulk Redirect Rule** referencing the list. *The list alone
does nothing.* A second domain can reuse an existing list; its rule picks the
new item up automatically.

    Source URL             <project>.pages.dev     (no https://, no slash)
    Target URL             https://<domain>/
    status_code            301   — a 302 tells Google to keep indexing the copy
    subpath_matching       OFF by default → only the home page redirects
    preserve_path_suffix   needs subpath matching on to do anything
    preserve_query_string  OFF by default → every ?utm_source= is dropped
    include_subdomains     OFF by default → <hash>.<project>.pages.dev stays live

**THE PROJECT'S pages.dev NAME IS NOT ALWAYS THE PROJECT NAME.** `journals`
came out as `journals-ctt.pages.dev` because the plain name was taken
globally. Read it off Deployments → the **Domains:** line. Getting it wrong
produces a rule that matches nothing and never fires.

### Deploying the page — the dashboard uploader, and wrangler

**THE DASHBOARD UPLOADER FAILED THREE TIMES IN A ROW** with a bare "Failed to
upload" and `0/1 files uploaded`, on a 23 KB file, across a folder and a zip.
Do not spend time on it. Two facts, both learned the hard way:

- **Pages accepts a FOLDER or a ZIP, never a bare file.** The banner says so.
  A folder's *contents* become the site root, so a wrapper folder's name does
  not matter — `index/index.html` publishes to `/`, which is correct. (I said
  otherwise first, and was wrong.)
- A zip must have `index.html` at its **top level**. Build it from inside the
  folder: `cd <folder> && zip -r ../site.zip . -x ".*" "__MACOSX/*"`, then
  confirm with `unzip -l`. Zipping the folder from outside nests it.

**USE WRANGLER INSTEAD:**

    npx wrangler@latest pages deploy <folder> --project-name=<project> --branch=main

`--branch=main` makes it a **Production** deployment rather than a preview.

**`wrangler login` IS OAUTH THROUGH `localhost:8976`, AND IT IS FLAKY.** It
failed twice — once `ERR_CONNECTION_REFUSED` on the callback, once "Timed out
waiting for authorization code" — then worked on the third attempt. The
browser saying "Authorization granted" does not mean wrangler received the
code: check with `npx wrangler@latest whoami`.

**THE macOS 12.6 WARNING IS IRRELEVANT TO DEPLOYS.** It is about `workerd`,
the local Workers runtime used by `wrangler dev`. `pages deploy` only uploads
files.

### ONE ACCOUNT PER CLIENT MEANS WRANGLER IS WRONG BY DEFAULT

**`wrangler login` authenticates ONE account per machine.** With a Cloudflare
account per client, a deploy aimed at another client's project fails with
*project not found* — or, worse, finds a same-named project on the account it
is actually logged into.

**SO USE A TOKEN PER ACCOUNT. An environment token OVERRIDES the stored OAuth
login**, so there is no logout/login cycle:

    export CLOUDFLARE_API_TOKEN=<token>        # Account · Cloudflare Pages · Edit
    export CLOUDFLARE_ACCOUNT_ID=<account id>  # zone Overview, right sidebar
    npx wrangler@latest pages deploy <folder> --project-name=<project> --branch=main

`export` lives in that terminal only. One permission, scoped to one account,
instead of the thirty the OAuth grant asks for.

**THIS IS THE SAME SHAPE AS THE 23 OCTOBER BUG.** `redirectPagesDev` wrote
every pool blog's redirect into the server's own account because `creds` was
optional — the write SUCCEEDED, against somewhere the traffic never passes.
**A credential that defaults does not complain when you forget it; it acts on
somewhere else.** By hand the exposure is identical.

### ONE FOLDER PER SITE, AND THE REASON

**`~/Desktop/index/index.html` was reused for all three domains**, each one
overwriting the last. Consequences, both real:

- `xmlguild.org` went live serving a page branded **South Bay Home
  Inspections**, whose canonical named `southbayhomeinspections.com`. The
  infrastructure was perfect and pointed at the wrong page.
- The uclatv source was overwritten and had to be recovered with
  `curl -s https://uclatv.com > index.html`.

    ~/Desktop/sites/<domain>/index.html

A folder per site also makes the deploy line name the site twice — once as the
folder, once as `--project-name` — so a mismatch is visible in the command
being typed.

### CHECK THE CANONICAL BEFORE EVERY DEPLOY

**TWO OF THE THREE PAGES HAD A WRONG CANONICAL**, and neither was detectable
in a browser:

    southbayhomeinspections.com    the wrong file entirely
    example.com/plumbing-cost-...  a placeholder nobody replaced

A canonical naming another domain says *"do not index this URL, index that
one instead."* The page serves 200, looks perfect, and is invisible.

    grep -o 'https://[^"]*' index.html | sort -u

Every URL in `canonical`, `og:url`, `og:site_name`, the Twitter tags, the
JSON-LD `url` / `mainEntityOfPage.@id` / `publisher.name`, and any visible
footer link must name the domain being deployed to.

### DO NOT PUT THE CLOUDFLARE ANALYTICS BEACON IN THE SOURCE FILE

Cloudflare injects `static.cloudflareinsights.com/beacon.min.js` at the edge
**when Web Analytics is enabled on the project** — and not otherwise. Copying
a *served* page back into a source file captures that injected tag, and then
the page carries two.

- **uclatv.com served two identical beacons**, both from the file.
- **journalsres.com: I removed its beacon asserting Cloudflare would re-inject
  it. The count came back 0.** Web Analytics was off; the tag was real content
  and removing it removed the analytics.

Enable Web Analytics in project Settings and let Cloudflare inject its own.
**Never paste an old beacon tag back** — its token belongs to whichever
account issued it, and after a migration that is the account being left.

### THE VERIFICATION BLOCK — run it, do not open a browser

    for d in <domain> <domain> <domain>; do
      echo "=== $d ==="
      printf "apex:      "; curl -s -o /dev/null -w "%{http_code}\n" "https://$d"
      printf "www:       "; curl -s -o /dev/null -w "%{http_code} -> %{redirect_url}\n" "https://www.$d"
      printf "www/path:  "; curl -s -o /dev/null -w "%{http_code} -> %{redirect_url}\n" "https://www.$d/some/path"
      printf "canonical: "; curl -s "https://$d" | grep -o '<link rel="canonical"[^>]*>'
      printf "title:     "; curl -s "https://$d" | grep -o '<title>.*</title>'
      printf "beacons:   "; curl -s "https://$d" | grep -c cloudflareinsights
      echo
    done

    for p in <project>.pages.dev <project>.pages.dev; do
      printf "%-24s " "$p:"
      curl -s -o /dev/null -w "%{http_code} -> %{redirect_url}\n" "https://$p"
    done

    dig +short TXT <domain> | grep google     # only if it had a Search Console TXT

**PASSING:** apex 200 · www 301 to the apex · **`www/some/path` → `/some/path`,
path preserved** · canonical naming its own domain · pages.dev 301 · beacons 0
or 1, never 2.

**THE PATH ROW IS THE ONE THAT MATTERS.** A redirect to the home page returns
301 and loads a page, so a browser cannot tell it from a correct one. Only the
`redirect_url` shows the difference.

## Generated websites are stored in ONE place, and it is not backed up

Found on 16 October while answering "are we saving the content of every page?".
**Not part of the Cloudflare plan**; recorded here because it is a decision
nobody has made.

**Where a customer's generated website lives:** `dist/user_<userId>/` on the
VPS disk. The `.html` files, and `dist/user_<userId>/_src/content.json` —
every page's headings, paragraphs, images, meta and schema.

**Nothing about the generated prose is in Mongo.** The `Job.payload` holds
what the customer *typed* in the wizard. Not what the model *wrote*.

**Three facts, all read rather than assumed:**

1. **Every regeneration wipes the previous site.** `runGeneration.js` step 2
   calls `resetUserDirs()`, which is `fs.rmSync(distDir, {recursive: true})`.
   One site per user.
2. **No backup.** `dist/` and `builds/` are both in `.rsync-exclude`. They
   exist on one disk and nowhere else, and a deploy never touches them.
3. **The expiry sweeper has never run.** `utils/cleanupScheduler.js` deletes
   `dist/user_*`, `builds/work/user_*` and the zips older than
   `BUILD_TTL_HOURS` (default 24). **`startCleanupScheduler()` is exported and
   nothing imports it** — the only other mention in the tree is a comment in
   `routes/downloadZipRoute.js`. So no site was ever silently deleted, and
   `dist/` has been growing since launch with nothing sweeping it.

**Why it matters past disk.** `content.json` is the only input to the
WordPress export: `buildFromModel.js` throws *"No content.json found.
Regenerate the site before exporting to WordPress."* Once a dist folder is
gone, that customer's Download ZIP and Convert to WordPress are both dead
until they regenerate — and regenerating spends credits again.

**Undecided, and left undecided deliberately:**

- whether the sweeper gets wired up with a longer TTL, or deleted so nobody
  turns it on by accident
- whether `content.json` is persisted into Mongo so a site survives a
  regeneration and a disk loss

**Check before deciding:** `df -h` and
`du -sh ~/app/dist ~/app/builds` on the VPS.

## PLANNED — pillar campaigns (a campaign with no target page)

**NOT STARTED.** Designed with Edwin on 2 October, after I proposed the wrong
shape twice and he corrected it. Every file and line number below was read, not
recalled.

### The design, and why it is his and not mine

For his own 20 content blogs there is no money page to point at — there is no
business, no service, nothing to sell. The articles have to point at each
other.

**My first proposal: the pillar is slot 0 of the campaign, and it links DOWN to
its ten children.** He rejected it, correctly. A pillar that lists its children
has to be **rewritten** every time a later campaign adds more, because the link
list lives inside `post_content` as frozen HTML. That is surgery on text, every
campaign, forever.

**His design, which has none of that problem:**

- **Campaign 1 — the pillars.** Four or five posts, **no target page**. They
  ring-link to one another: 1 → 2 → 3 → 4 → back to 1. That is the existing
  ring, unchanged.
- **Campaigns 2, 3, 4… — the silos.** Ordinary campaigns exactly as today, each
  pointing at one of those pillars as its target page.
- A checkbox at creation: *these posts are pillars (no target page)*.

**PILLARS LINK SIDEWAYS; CHILDREN LINK UP. NOTHING EVER LINKS DOWN.** That one
sentence is the whole reason his version is cheaper: every link is written once,
at the moment its post is written, and is correct forever. There is no growing
list, so there is nothing to maintain, so there is no rewrite step to get wrong.

### What a pillar campaign actually is, mechanically

Each post today gets three links: `prev`, `next`, and `money`. **A pillar
campaign is a campaign that omits `money` and keeps the other two.** That is
the entire feature. The ring in `linkPlan.js` is built from neighbouring slots
and never consults `targetPage` — the money link is a separate, parallel thing
hanging off the same slot.

`linkPhrase` is already the anchor text for ring links (`referTo()`,
`linkPlan.js:72-75`, prefers it over the topic), already chosen at planning
time, already stored per slot. **Pillar-to-pillar anchors need no new code** —
only `linkPhrase` values written for topic relationships ("fixing leash
problems") rather than service ones ("emergency drain cleaning in Austin"), and
that is prompt wording.

### Every place that assumes a target page exists

**`models/BlogCampaign.js:207-208`** — `targetPage.url` and `targetPage.keyword`
are `required: true`. Conditional on the new flag. Add
`isPillar: { type: Boolean, default: false }`.

**`routes/blogApiRoute.js:229`** — `/api/blog/plan` returns 400 without a URL
and keyword. **`:247`** — the `priorCampaigns` lookup keys on
`'targetPage.url'`; meaningless for a pillar campaign, skip it. **`:295-300`** —
`BlogCampaign.create()` writes the `targetPage` sub-document unconditionally.

**`utils/blog/campaignPlan.js:40-41`** — throws without url and keyword.
**`:43`** — calls `buildAnchorPool()`, which itself **throws** at
`anchorPool.js:144` when `targetPage.keyword` is missing. A pillar campaign must
not call it at all: there are no money anchors to balance. **`:101-103`** —
`moneyAnchor: s.money.anchor` reads a sub-object the planner will no longer
produce. **`:122`** — `suggestedName` is built from the keyword.

**`utils/blog/planCampaign.js:76`** — throws without `targetPage.url`.
**`:110`** — builds `money: { url: targetPage.url }` into every slot.

**`utils/blog/linkPlan.js`** — lines 99, 123, 154, 171, 174-179 all read
`campaign.targetPage.*`. Omit `slot.money` and `targets.money`; `ctx.targetPage`
needs a shape that does not pretend.

**`utils/blog/writePost.js:134` — THE ONE THAT ACTUALLY CRASHES.** The money
instruction is pushed **unconditionally**, unlike `prev` and `next` directly
below it which are both behind `if`. With no `slot.money` this is
`TypeError: Cannot read properties of undefined (reading 'anchor')` — not a bad
post, a dead generation. **`:265`** — `stubPost()` has the same unguarded read,
and also interpolates `ctx.business.town`, which is empty on a blog.

**`wp-plugin/.../class-ie-settings.php::target_pages()`** — queries
`post_type => 'page'` only, so a pillar published as a Post never appears in the
Target Page dropdown and campaign 2 could not select it. Widen it to include
posts carrying the pillar flag. The publisher must write that flag as post meta
at publish time.

### What does NOT need changing, and the correction that matters

**`utils/blog/qualityCheck.js` is already right.** I told Edwin the checker
would reject every pillar post because it verifies `{{money}}<anchor>{{/money}}`
verbatim. **It does not.** Both sites are already guarded — `if (slot.money &&
…)` at `:165` and `if (slot.money && slot.money.anchor)` at `:224`. The
placement warning at `:203` is behind `spread.placed.money &&`. Nothing to do.

**The writer is unguarded and the checker is guarded, which is backwards from
what I assumed.** I assumed the checker was the fragile half because its comment
says "verbatim", and the comment in `linkPlan.js:22` repeats the claim. **A
comment describing a strictness is not the same as the code being strict** —
and the file that said nothing about the subject was the one that would have
crashed. This is the second time this session that reading the comment instead
of the condition pointed me at the wrong file.

### The gap nothing would catch

**A one-post pillar campaign would publish an article with zero outbound
links, and pass every check clean.** `ringNeighbours()` returns
`{ prev: null, next: null }` for `n < 2` (`linkPlan.js:40-41`), the money link
is now absent by design, and all three link assertions in `qualityCheck.js` are
conditional — so there is nothing left to assert and the post passes.

So pillar campaigns need a **floor of two posts**, refused at `/api/blog/plan`
beside the existing 52-post ceiling. **Every link assertion being conditional is
correct per link and wrong in aggregate: nothing anywhere asks whether the post
has any links at all.** Worth considering a `no-links` failure in
`qualityCheck` independent of which links were expected.

### Order

1. The flag and the model, with the conditional requirement.
2. `writePost.js` — guard both unconditional reads. This is the crash.
3. `campaignPlan.js` / `planCampaign.js` — skip the anchor pool, omit `money`.
4. `linkPlan.js` — omit `slot.money` and `targets.money`.
5. The two-post floor, and the `no-links` check.
6. The plugin: the pillar flag as post meta, and `target_pages()` widened.

**Pillars as Posts, not Pages.** Edwin's call, and it is right: `post_type =>
'post'` is hardcoded in four places in `class-ie-publisher.php` (534, 799, 949,
1854), and a pillar is content rather than a template. Pages would have bought
tidiness — excluded from the feed, no byline, a cleaner permalink — and cost
four hardcoded lines plus the publisher's test surface. The tidiness is a
permalink setting and a little CSS on each blog instead.

### Open

- Whether the pillar ring should be a ring at all, with four pillars on four
  different subjects. A ring is standard silo practice for top-level hubs and
  costs nothing, since it is the machinery already there. Worth looking at once
  four real pillars exist.
- ~~The pillar prompt itself~~ — **done, 3 October, deployed.** See below.

### The blog voice — 3 October, deployed

`SYSTEM_BLOG` in `writePost.js`, chosen by `systemFor(ctx)` on `ctx.isPillar`,
which `buildLinkPlan` sets from `campaign.isPillar` three lines from where it
sets `ctx.targetPage`. **Not inferred from `targetPage === null`**: "there is
no money page" and "there is no business behind this" coincide today and are
different claims, and the day they stop, every post gets the wrong voice with
nothing to say so. `test-pillar-campaign.js` 31 → 38; a mutation that switched
the hook to the null check is caught.

**A SECOND PROMPT, NOT AN EDIT TO THE FIRST.** The trade prompt is tuned and
every customer's posts come out of it. "You are a tradesperson, unless you are
not" is not an instruction, and softening the one that works to cover a second
case makes it worse at the job it already does.

**What the trade lines did to a blog article**, which is why this was not
cosmetic:

| In the output | The line that caused it |
|---|---|
| "in fifteen years on the job", "every client who walks through the door" | *You are a working tradesperson writing for your own customers* |
| "right now", "in the next five minutes" | *Someone with a problem, right now, at home ... Not a student* |
| "in our area", "around here the parks are busy" | *A paragraph that would still be true for a different trade in a different town should not exist* |

The locality rule is the interesting one: it is correct for a Leander plumber
and **backwards** for a content blog, where a good paragraph SHOULD be true in
every town. Left in, it tells the model to delete its best work or fake a
region.

**The forbidden-claims list is LONGER than the trade one, not shorter.**
Removing the business removed what was keeping the model honest. `SYSTEM_BLOG`
explicitly bans experience of its own ("no clients, no customers, no years in
the field ... there is no 'we' and there is no 'I'"), inventing a place, laws,
statistics, and endorsing a product.

**Checked rather than assumed: `qualityCheck` needed nothing.** The specificity
scorer counts `weeks|days|hours|minutes|feet|inches|years` plus any bare
number, so "two weeks of ten-minute sessions" and "six feet of lead" clear the
bar unaided. The `RISKY` list warns on "permit" and "regulation" — a
**warning**, not a failure, so dog licensing costs no retries.

**Two of my own tests were wrong and the prompt was right.** One matched a
sentence that wraps across a line in the template literal. The other banned the
word "customers" — which is in the prompt *to forbid* customers. **A check that
cannot tell an assertion from its negation would have forced the rule out of
the prompt to keep itself green.**

**A mutation that reports SURVIVED because it never applied is not a result.**
One of the six died on a shell quoting error, printed SURVIVED, and was
re-run properly with an `assert` on the anchor. 6 of 6 caught.

### BUILT AND WORKING — 2 October (plugin 0.16.0)

Both halves shipped and a pillar campaign plans end to end. Server: `isPillar`
on the campaign, conditional `targetPage`, the money link omitted through
`planCampaign` / `campaignPlan` / `linkPlan` / `writePost` /
`blogGenerator.renderPayload`, a two-post floor. Plugin: the checkbox,
`target_pages()` widened to published pillar POSTS, `_ie_is_pillar` stamped at
insert. Tests: `test-pillar-campaign.js` 36, `wp-plugin/test-pillar-plugin.php`
12, `test-admin-tabs.php` 66 → 71. Both in `deploy.sh`.

**Three unguarded reads of the money page, not one.** `writePost.buildPrompt`,
`writePost.stubPost` and `blogGenerator.renderPayload` all pushed or spread
`slot.money` while the `prev` and `next` beside them sat behind an `if`. The
third is the worst placed: it throws AFTER the post is written and the credits
are taken. **`qualityCheck` was already guarded** — I predicted out loud that
it would reject every pillar post, and it would not have. `linkPlan.js`'s
comment says the checker verifies the anchor "verbatim", which made the strict
file look like the fragile one. **A comment describing a strictness is not the
same as the code being strict**, and the files that said nothing on the subject
were the ones that would have crashed.

**A syntax check proves the syntax is valid for the interpreter running it.**
The plan payload first used `...( $is_pillar ? array() : array( 'targetPage' =>
… ) )`. String-keyed array unpacking is **PHP 8.1**; the plugin header says
`Requires PHP: 7.4` and it runs on customers' hosting, where it is a PARSE
error — the whole file, not one function. Every site on an older PHP would
have gone white on upgrade. `php -l` passed it, because this machine runs 8.4.
`test-pillar-plugin.php` now scans every plugin file for 8.x constructs and is
tied to the declared floor, so raising the header fails that test.

**Only the half of the page that had been parsed existed.** The toggle script
sat between the first table and everything below it, and an inline script runs
as the parser reaches it — so `querySelectorAll` found the three `<tr>` rows
above and never saw the Suggest button below. The rows hid, the checkbox looked
wired up, the button sat there as if its class had been forgotten, and nothing
errored. Edwin found it on the real screen; no test here could, because none
rendered the form. Now deferred to `DOMContentLoaded`, and
`test-admin-tabs.php` asserts the ordering invariant.

**The ordering test passed against the bug it was written for.** It searched
for the words `DOMContentLoaded` and `readyState` anywhere on the page, and
deleting the fix left both — in the COMMENT explaining the fix. **Third time a
check in this project has read prose as code.** It now strips comments before
searching and looks for the CALL, not the word. The sibling assertion counted
`ie-needs-target` occurrences with a `>= 5` threshold, and the script's own
selector was one of the matches, so stripping the class off the button left
exactly 5. Both found by mutation testing and by nothing else.

### The first pillar as the site's home page — 3 October, plugin 0.18.0, SHIPPED

**BUILT AND INSTALLED.** Everything below was the design agreed with Edwin
before building, kept because the build did not contradict it — with one
exception, recorded at the end of the section. **It is not pending work.** A
session reading the old "NEXT / Not started" heading would have rebuilt it.

**What it does.** A pillar campaign of N topics. Slot 0 is created as a PAGE and
set as the site's front page; slots 1..N-1 stay Posts. Publish all makes the
lot live together. All N are pillars — later silo campaigns can point at any of
them, including the home page.

**Why.** On a brand-new blog with nothing on it, the front page would otherwise
be the post archive. Edwin wants a stable page at the root that he controls and
links out from, without building anything by hand.

**THE RING DOES NOT CHANGE.** `ringNeighbours()` works on slot indexes and has
never known what post type a slot became. Slot 0 keeps both neighbours: slot 1
links back to it, slot N-1 closes the ring forward to it. **Two inbound links,
exactly as today** — I said "nineteen" twice in conversation, which was wrong
and made the risk sound far bigger than it is.

**The work, after reading the code rather than guessing:**

1. `class-ie-publisher.php:534` — `'post_type'` conditional at creation.
2. **Three queries widened to `array( 'post', 'page' )`** — lines 818, 968 and
   1873. **Unconditionally, with no branching**, because every one of them is
   already bounded by `meta_key => '_ie_campaign'` and so can only ever reach
   content this plugin created. No half-a-rename risk.

   My first estimate called these "deleted-post detection, reconciliation and
   pause/resume". **Wrong.** They are: finding siblings to activate placeholder
   links in (818), `repair_links()` (968), and publishing posts WP-Cron missed
   (1873). The first is the one that matters — without it the home page's
   forward ring link stays a dead `<span>` for ever.
3. After slot 0 publishes: `show_on_front` → `'page'`, `page_on_front` → its
   id, **and only then read the permalink.**
4. A checkbox on the pillar campaign form. Not a convention — claiming the
   front page is not something to infer.
5. NO `page_for_posts`. Edwin's decision: the post index stays unreachable.

**THE ONE SUBTLE FAILURE, and the test that earns its keep.** A page that is
`page_on_front` has `get_permalink()` of the SITE ROOT, and WordPress 301s its
own slug to `/`. The plugin records `publishedUrl` at creation — before the
option is set — so in the wrong order it stores `/first-topic/`, and the two
ring links into the home page hit a redirect. Not broken; wrong, and silently.
The blog report would also list a URL the page does not have, which is the kind
of small wrongness this project has already decided it cares about.

Assert the recorded URL is the site root, and mutate the ordering to prove the
assertion catches it.

**Estimate: half a day.** Note this estimate moved from "a day" to "half a day"
once the three queries were actually read — the first number was guesswork
dressed as analysis. Half a day was about right.

**THE ONE THING THE DESIGN GOT WRONG, found mid-build.** Point 3 above says to
set `show_on_front` after slot 0 publishes, and the first implementation set it
**at insert** instead. On a scheduled pillar campaign slot 0 is a `future`
post for weeks, so the site root would have pointed at a page that returns 404
to the public for as long as the schedule ran. Moved into `on_transition`,
where it fires the moment the page actually goes live. `claim_front_page()`
also **refuses** when `show_on_front` is already `'page'` with a different
`page_on_front` — a customer's existing home page is not ours to take.

**`home_page` survived a mutation because every fixture set it by hand.**
Deleting the default from `read_form()`'s ordinary branch changed nothing: all
the tests of the behaviour supplied the field themselves. **A FIELD IS NOT
COVERED BY TESTS OF THE BEHAVIOUR IT DRIVES IF THOSE TESTS SUPPLY THE FIELD.**
Now there is a test that reads the form with the box unticked and asserts the
key is `false` rather than absent.

### Numbered options in the target-page dropdown — 5 October, plugin 0.24.0

**INSTALLED AND CONFIRMED ON SCREEN, 5 October.** Edwin opened a campaign form
and the options are numbered. Plugin only.

Asked for on 4 October and specified by Edwin himself after three readings
were put to him:

> *"Number the options — '1. Home loans · 2. Refinancing' — so you can refer
> to a page by number instead of a long title."*

Presentation only. Not a count of campaigns per page, not a separate list
screen — both were offered and neither is what he meant.

#### THE NUMBER IS ADDED WHERE IT IS SEEN AND NEVER STORED

The same trap the " — pillar" marker has documented since 2 October, and now
two things obey one rule. `read_form()` keeps the selected page's title; it
becomes the campaign's label and travels to the server as `targetPage.title`,
which `writePost` drops into *"It becomes a link to the X page"*. A numbered
title means every post in the silo refers to **"the 2. Refinancing page"**.

So the number and the marker are both composed in the `<option>` text in
`class-ie-admin.php` and nowhere else. `target_pages()` returns the real title
and keeps returning it.

#### A POSITION, NOT AN IDENTITY — raised and accepted, do not re-raise

`target_pages()` orders pages by `menu_order title` and appends pillars by
date, so publishing a page or adding a pillar shifts everything after it.
Edwin was told and answered *"fine with this: The number is a position in the
list, not an identity."* Settled. Do not build stability it was never meant to
have, and do not write a number into a campaign record or into any message
someone might act on later.

#### Tests

`IE_Settings::target_pages()` in `test-admin-tabs.php` now serves from
`$GLOBALS['ie_target_pages']`. **The single hard-coded row it returned before
could not express ordering at all**, and ordering is the entire feature.

**6 mutations, 6 caught.** Including numbering by post id instead of position
— which on a site whose first page happens to be post 1 would read "1. Home
Loans" and look perfectly correct — the counter never incrementing, starting
at zero, losing the pillar marker, and **storing the number with the title**,
which is the one that would reach the published prose.

`test-admin-tabs.php` 93 → **97**.

### ~~FOR TOMORROW~~ CLOSED 16 November 2026 — the sidebar's shape, and GitHub's missing row

**ASKED FOR 15 November.** Edwin: *"the options to build websites or blogs
are a little disorganized. What would be the best way to have options for
regular websites (the main generator), github sites, cloudflare sites and
blogs… a better and more intuitive user experience"*. Deferred the same day:
*"We can do it tomorrow."*

**THE DIAGNOSIS, FROM READING ALL SEVEN ROWS.** `appSidebar()` in
`utils/appHeader.js` names things on THREE axes at once:

    by what it makes    Build a Website, Build WP blogs
    by where it hosts   Build Cloudflare Blogs, Build Cloudflare Websites
    by activity         Blog Report, Dashboard

So "Build a Website" and "Build Cloudflare Websites" read as the same thing
and are not, and the difference is not the one the labels state.

**GITHUB IS THE HOST THAT APPEARS NOWHERE.** Cloudflare has two named rows,
WordPress one, GitHub none. Its builder is a MODE inside the main wizard —
`localoptions`, captioned "Local Website Options", which names neither the
host nor the publishing — and its manager, `/my-sites`, is not in the sidebar
at all. It is a header dropdown item (`utils/appHeader.js`, the `/my-sites`
line). Two separate pieces of insider knowledge for one product.

    THE TOOL NOBODY CAN FIND IS THE TOOL NOBODY USES. This file already
    says that twice, about /blog-sites and about the blog report. This is
    the same failure a third time, and worse, because the thing hidden is
    not a screen but a whole host.

**AND `/` CONCEALS FOUR PRODUCTS WHILE EVERY OTHER ROW GETS ONE.** Rank Fast,
Rank GBPs, One-Page Design and Local Website Options differ from each other
about as much as Cloudflare Sites differs from WP Blogs.

**BUILD AND MANAGE ARE PAIRED INCONSISTENTLY.** `/cloudflare-sites` is both
the builder and the list ("Your websites", around line 547 of
`routes/cloudflareSitesRoute.js`). GitHub's two halves are in two places.

**THE SHAPE EDWIN CHOSE** — its own row, and the mode hidden there:

    BUILD WEBSITES
      Websites              /                 Rank Fast, Rank GBPs, One-Page
      GitHub Websites       /github-sites     what "Local Website Options" is
      Cloudflare Websites   /cloudflare-sites

    BUILD BLOGS
      WordPress Blogs       /blog-sites
      Cloudflare Blogs      /static-blogs

    MANAGE
      My Websites           /my-sites         out of the header dropdown
      Blog Report           /blog-report
      Dashboard             /dashboard

    TOOLS
      Keyword Research      /keyword-research

**NO URL MOVES.** `/blog-sites` and `/static-blogs` are bookmarked, linked
from the plugin's setup text and written in Edwin's own notes — the rule is
already stated beside TOOL_WP_BLOGS in `utils/pageTitle.js`. Labels and
grouping change; paths do not. One route is added.

**TWO PASSES, AND THE SPLIT IS THE POINT.**

*Pass one — labels and grouping.* `utils/appHeader.js` and
`utils/pageTitle.js` only. No routes, no wizard state. Reversible, and you
can tell by looking whether the grouping reads right. Do this FIRST so that
if the grouping is wrong it is found before a route is built on top of it.

*Pass two — the route and the mode move.* `/github-sites` serving the wizard
locked to `localoptions`, and the option removed from the main wizard's
cards.

**WHY PASS TWO IS THE RISKY HALF, IN DETAIL.** `localoptions` is not a card.
It is a value that drives, in `public/js/generateDinamycForm.js` and beyond:

  - the extra steps — `[STEP.DESIGN, STEP.PAGES, STEP.LOCATIONS]`, around
    line 564
  - the Domain control: a `/api/site-domains` SELECT instead of a text box,
    because the row carries the GitHub account
  - a fixed eleven pages, six services enforced
  - a price of its own in `utils/pricing.js` — an early return, because the
    page set is fixed and what is posted must not change what is charged

        I WROTE "A FLAT 800" HERE FIRST, having lifted it from the
        SITE_MODES comment in the wizard, which says *"charges a flat 800
        whatever is posted"*. `utils/pricing.js` says the opposite in
        capitals: *"NOT A FLAT `LOCAL_OPTIONS: 800`. The rule is PARITY
        WITH THE LEAD SITE."* It is DERIVED — `LEAD_BASE 200 + 6 x
        SERVICE_PAGE 100` — so repricing the generator moves it too.

        A COMMENT QUOTING ANOTHER FILE IS A COPY, AND COPIES GO STALE.
        Checked against pricing.js before this note was saved, which is
        the only reason it says the right thing now.

  - **AND EVERY EXISTING DRAFT AND JOB HOLDS THE STRING.** The wizard
    restores with `state.siteMode = draft.siteMode || state.siteMode`
    (around line 366), so a half-finished localoptions draft must still work
    after the option disappears from the list it was chosen from. That is
    the test to write before the change, not after.

Keeping the two passes apart means that when something breaks there is no
question which change did it.

**WHAT SHIPPED, 16 November.** Both passes, in that order, and the split
earned its keep: the grouping was right first time and pass two broke the
wizard twice.

*Pass one.* `utils/appHeader.js` rows carry a `group` string and the
renderer builds its order from the rows themselves, so adding a row cannot
leave a heading behind. `/my-sites` left the header dropdown.
`utils/pageTitle.js` gained `TOOL_GH_SITES`, and TOOL_WP_BLOGS /
TOOL_CF_BLOGS / TOOL_CF_SITES / TOOL_MY_SITES were reworded to name the host
rather than the verb. `test-app-header.js` 72, including an assertion on the
whole group map. **Tools sits ABOVE Manage**, which looks wrong against the
list above and is deliberate: it keeps Keyword Research immediately before
Blog Report, which a 23 October request asked for.

*Pass two.* `routes/formRoute.js` serves ONE wizard through two routes —
`renderWizard()` returning a handler — and the lock travels in a
`site-mode` meta tag, read once into `LOCKED_MODE`. No URL moved.

**AND IT BROKE TWICE, BOTH FOUND BY EDWIN PRESSING THE BUTTON.**

*One: a temporal dead zone took the whole file down.* `LOCKED_MODE` was
declared about a hundred lines BELOW `state`, which initialises
`siteMode: LOCKED_MODE || 'rankfast'`. A `const` read before its declaration
**throws** — hoisting makes it visible, not usable:

    Cannot access 'LOCKED_MODE' before initialization

The IIFE died on load. The header and the sidebar are server-rendered, so
the page looked entirely normal with a blank space where the wizard goes.
Edwin: *"something is wrong. I press build website and githhub websites and
no wizard appears"*.

    A SUITE THAT ONLY EVER RUNS PIECES OF A FILE CANNOT TELL YOU THE FILE
    RUNS. 104 tests passed, because every one of them lifts one function
    out with `new Function`.

Fixed by moving the declarations above `state`, and `test-wizard-steps.js`
gained `evaluateWizard()` — the whole file run in `vm` against a dozen DOM
stubs, no jsdom. Three tests that fail on exactly this bug.

*Two: hiding the options is not skipping the step.* `modesOnOffer()`
returning `[]` stopped the CARDS being drawn and nothing stopped the STEP.
`/github-sites` opened on "1. What are we building?", nothing beneath it,
and a Next button. Fixed in `hiddenSteps()`, which already existed for this
— `go()` steps past anything in it and `stepNumber()` renumbers what is
left, so there is no gap.

**ONE DELIBERATE SURVIVING MUTANT.** Deleting `group` from a sidebar row
that already sits beneath its own heading renders **byte-identical HTML** —
1789 bytes, same sha256. An equivalent mutant, recorded rather than chased.

### ~~FOR TOMORROW~~ CLOSED 16 November 2026 — Cloudflare's two-step shuffle

**ASKED FOR 16 November**, immediately after the sidebar shipped. Edwin:
*"so the clouldflare websites on the sidebar shows a button in the wizard
that takes you to the main generator wizard. So basically we could duplicate
the wizard from the generator and make appears when the users press the
cloudflare websites button on the sidebar right or am i wrong?"* — then,
after the discussion below, *"have you fixed the clouldflare 2 steps? that
what i need"*.

**WHAT IT WAS.** Putting a generated website on a Cloudflare subdomain took
two visits:

    1.  `/`                   build it. Land back on the build page.
    2.  `/cloudflare-sites`   fill a second form that publishes
                              "whatever was built last".

`dist/user_<id>` is ONE folder per user, wiped by the next build, so step 2
depended on step 1 having been the last thing you did. Build two sites and
publish once and you publish the wrong one — with no way to tell from the
screen, because the page said "the website you have just generated".

    THE SECOND STEP WAS NOT A STEP. It was the first step's output,
    re-entered by hand.

**WHY NOT A DUPLICATED WIZARD, which is what Edwin asked about.** A copy
inherits nothing: every fix needs making twice and the two differ within a
week. The sidebar work had just demonstrated the opposite — one wizard,
two doors — so Cloudflare got a third door rather than a second wizard.

**THE DISTINCTION THE WHOLE CHANGE RESTS ON.**

    localoptions   a MODE.        Builds its own eleven pages and
                                  publishes itself to GitHub.
    cloudflare     a DESTINATION. Publishes whatever was built, any mode.

A mode decides WHAT gets built; a destination decides WHERE it lands. They
are two parameters, not one — `renderWizard({ mode, target, row })` — so
`/cloudflare-sites/new` locks no mode, hides no step, and leaves all the
cards on step 1 exactly as `/` has them. Cloudflare could never have been a
fifth card without lying about what it is.

**THE PARTS.**

  - `routes/formRoute.js` — `renderWizard({ mode, target, row })`. The
    destination travels in a `site-target` meta tag, like the mode and for
    the same reason (static cached file, per-request value). `row` is passed
    in rather than derived from the mode, because this door belongs to the
    `/cloudflare-sites` row and locks no mode.
  - `public/js/generateDinamycForm.js` — `SITE_TARGETS` / `LOCKED_TARGET`,
    **declared above `state`**, which is the TDZ lesson from the day before
    applied before it could bite again. `renderCloudflareFields()` draws
    Name / Subdomain / Domain on the REVIEW step, because none of it is a
    choice about what gets built: it is the address, and an address is the
    last thing you need. `injectSiteTarget(form)` puts the destination into
    the POST, called from BOTH injection passes.
  - `utils/cloudflareSites/wanted.js` (NEW) — `siteTargetOf(body)` and
    `wantedAddress(body)`, reading **either body shape**. See below.
  - `routes/cloudflareSitesRoute.js` — `checkWant()` extracted out of
    `createAndPublish()`; the list page gained a "Build a website" button
    pointing at `/cloudflare-sites/new` and its lead no longer assumes you
    have already been to the generator.
  - `routes/generateRoute.js` — calls `checkWant()` **before `Job.create`**.
  - `utils/jobGenerator.js` — calls `createAndPublish()` when a build
    finishes with that destination.
  - `routes/jobRoute.js` — `publishDestination(job)`, so the amber box stops
    naming GitHub for a Cloudflare failure, and the done button becomes the
    live link.

**THE TWO BODY SHAPES, AND WHY THEY GOT A FILE.** The wizard submits
multipart; multer expands bracket notation through `append-field`, so fields
land as `body.global.cloudflare.prefix`. A urlencoded post leaves them flat
as `body['global[cloudflare][prefix]']`. `routes/generateRoute.js` already
carries the scar — its site-mode read is
`req.body.global?.siteMode ?? req.body['global[siteMode]']`, and the note
above it says handling only the first shape is what refused a whole mode's
builds. THREE places now need the destination, so three copies of a
two-shape read would be three chances to write one of them single-shape.

    A MISSED DESTINATION DOES NOT THROW. The build succeeds, goes
    nowhere, and says nothing.

**A CHECK THAT ONLY RUNS AFTER THE BILL IS NOT A CHECK.** The address is
typed last and used last, after a build that costs credits. Every refusal in
`checkWant()` — a dot in the subdomain, a hostname taken yesterday, a domain
switched off this morning — would have arrived after the money was gone. So
the generator runs it before it queues, and the publish runs it again
afterwards (minutes pass during a build; that is what the `raced` code is
for). ONE function, called twice. `checkWant()` deliberately holds only the
CHEAP checks: Cloudflare's live project count is a third-party network call,
and "is there a build on disk" is false before the build that is about to
happen. Both stay in `createAndPublish()`.

**THE ROW IS WRITTEN BEFORE THE DEPLOY IS ATTEMPTED**, which is the
recoverability Edwin asked for — *"the build has to be parked somewhere you
can press 'try publishing again'"*. It was already true and already tested
(A FAILED FIRST PUBLISH KEEPS THE ROW, WITH A WAY OUT): deleting the row on
a failed publish would be tidier and wrong, because `deployBlog` may already
have created the Pages project and throwing away the only record of it
leaves an orphan nothing in the app can reach.

**THE ONE COLLISION BETWEEN THE TWO AXES.** `localoptions` pushes its own
pages to GitHub and reports back in `published` — and `utils/jobGenerator.js`
returns on that report BEFORE it looks at the destination. So a localoptions
build carrying a Cloudflare address would go to GitHub, drop the address and
say nothing. It cannot be CHOSEN on that page (`modesOnOffer()` filters it
out of the open wizard), so the only way in is a resumed draft — and
`applyDraft()` now refuses one, the same way it already refused a Rank Fast
draft on `/github-sites`. A half-applied draft is worse than no draft; going
back to `/` resumes it intact.

**TESTS.** `test-wizard-steps.js` 110 → **122**, `test-cloudflare-sites.js`
79 → **95**. Sixteen mutants, all killed, including: the route dropping the
`site-target` tag (every unit test still passes — they hand `LOCKED_TARGET`
in directly); only one of the two injection passes carrying it; the flat body
shape going unread; and `checkWant` running after `Job.create` instead of
before, which is asserted by POSITION and not by presence.

**AND THE HARNESS HAD A HOLE WORTH RECORDING.** `test()` in
`test-cloudflare-sites.js` is `async` and `await`s its function, so a
**trailing non-awaited `test(...)` never prints**: the tally and
`process.exit` run before the microtask flushes. Three new tests at the end
of the file silently did not run, and the tally looked right. Fixed by
awaiting them — and `THE PUBLISH PATH IS WIRED TO IT` had been in that
position before them, passing only because something awaited later happened
to flush it.

    A SUITE THAT CAN SILENTLY SKIP ITS LAST TEST HAS NO LAST TEST.

**STILL TWO SCREENS FOR ONE CASE, ON PURPOSE.** The old publish-the-last-
build form stays on `/cloudflare-sites`, demoted under "Publish the build
you already have", because a build made on `/` or `/github-sites` is still
publishable and `Publish again` on each row needs it.

**AND THE PAGES WERE BUILT FOR THE WRONG ADDRESS — CLOSED 17 November.**

This was written up here as "not done, worth knowing" and Edwin asked what
it meant the same day, so it was fixed the same day.

**THE BUG.** Step 4 asks for a DOMAIN from the pool (`acmesites.com`); the
review step asks for a SUBDOMAIN (`hvac`); the site publishes to
`hvac.acmesites.com`. But `utils/canonicalUrl.js` and
`utils/buildSitemap.js` both build from `global.domain`, so every page
shipped saying

    <link rel="canonical" href="https://acmesites.com/contact.html">

from a page served at `hvac.acmesites.com`.

    A CANONICAL IS AN INSTRUCTION — *index THIS address, not the one you
    are on* — AND THAT ADDRESS IS A DIFFERENT SITE, OR NOTHING AT ALL.

Worst case the subdomain's pages are dropped from the index in favour of an
address that does not serve them.

**WHY IT HAD NOT BEEN NOTICED.** The sitemap agreed with the canonical. Both
were wrong and CONSISTENT, which is the only state canonicalUrl.js's own
header does not warn about — it warns about them disagreeing. Two wrong
claims that match look like one right one.

**NOT A REGRESSION FROM THE TWO-STEP VERSION**, and that is why it survived:
the generator never knew the subdomain, because it was typed on a different
screen afterwards. The fix is only possible now both arrive in one submit.

**THE FIX.** `setGlobalDomain(body, hostname)` in
`utils/cloudflareSites/wanted.js`, called from `routes/generateRoute.js`
after `checkWant()` succeeds:

    setGlobalDomain(req.body, ready.domain);   // 'hvac.acmesites.com'

**THE BODY IS REWRITTEN RATHER THAN AN ARGUMENT THREADED THROUGH.**
`global.domain` reaches the canonical of seven page builders, the sitemap
and the htaccess redirects. The one thing they all agree on is that the
address comes from that field, so the narrow change is to make the field
right — not to add a second source of truth and seven places that have to
choose between them. And because the payload IS the body, a rebuild months
later gets the hostname too.

**THE POSITION IS THE WHOLE THING, AND IT IS ASSERTED BY POSITION.**

    validateGlobalFields   ... requires `domain` present.      Still true.
    checkWant              ... proves the POSTED domain is in the pool.
    setGlobalDomain        ... overwrites it with the hostname.
    Job.create             ... stores the body as the payload.

Rewrite before `checkWant` and it is handed a hostname to look up, so it
refuses every submission. Rewrite after `Job.create` and the build never
sees it. `test-cloudflare-sites.js` asserts `check < rewrite < queue` by
index, having stripped the comments first.

**`global[cloudflare][domain]` IS LEFT ALONE**, which is not an oversight:
the publish resolves the hostname from `prefix` + the POOL domain, so
overwriting that one as well would publish to `hvac.hvac.acmesites.com`.

**NEITHER SHAPE GROWS A SECOND SPELLING.** A flat body does not sprout a
`global` object and an expanded one does not sprout a bracketed key — either
leaves TWO spellings of the domain in the payload for the next reader to
choose between, which is the duplicate-hidden-input bug that once sent
style5 builds to `style.css`, one layer down.

**THE TEST USES THE REAL `canonicalTag`**, not a regex over the source, and
asserts the WRONG value first — otherwise a change to canonicalUrl.js could
make the bug unreproducible and the test would still pass while proving
nothing.

`test-cloudflare-sites.js` 95 → **98**. Twenty mutants over the whole
two-step feature, all killed.

**AND THE ROW OPENED THE WRONG PAGE — CORRECTED 17 November, same day.**

Edwin deployed, pressed **Cloudflare Websites** in the sidebar, and got the
list: *"The cloudflare website button takes me to the same old screen that
was before"*. Everything on that screen WAS new — the button, the lead, the
grouping. The row just went somewhere else than he expected.

**THE ACTUAL DEFECT.** Under one heading, two products wired opposite ways:

    BUILD WEBSITES
      GitHub Websites      /github-sites       -> a WIZARD
      Cloudflare Websites  /cloudflare-sites   -> a LIST      <-- wrong

    MANAGE
      My Websites          /my-sites           -> GitHub's list
                                               (Cloudflare had none)

So GitHub had a build row and a manage row; Cloudflare had one row doing
both jobs, filed under the wrong heading.

    A HEADING IS A PROMISE EVERY ROW BENEATH IT HAS TO KEEP, AND THE ROW
    THAT BREAKS IT IS INVISIBLE FROM ANY ONE ROW.

**WHAT CHANGED.** Four lines and two labels:

    BUILD WEBSITES
      Cloudflare Websites     /cloudflare-sites/new    the wizard
    MANAGE
      My GitHub Websites      /my-sites
      My Cloudflare Websites  /cloudflare-sites        the list

`routes/formRoute.js` passes `row: '/cloudflare-sites/new'` so the build row
is the one that lights up, and the list page is titled **My Cloudflare
Websites** to match the row that leads to it. `TOOL_MY_SITES` was renamed
from "My Websites": it always meant GitHub only, which was survivable until
a second list stood next to it and made it read as the whole of which the
other was a part — the same mistake as "Build a Website" beside "Build
Cloudflare Websites", which is what started this whole thread.

**A NEW TEST STATES THE RULE, NOT THE ARRANGEMENT.** The group map in
`test-app-header.js` is a change-detector by design, and somebody repeating
this mistake would simply rewrite it. So EVERY BUILD ROW OPENS A WIZARD AND
EVERY LIST HAS A MANAGE ROW asserts the pairing itself: no list URL under
"Build websites", every list URL under "Manage".

**AND A MUTANT CAUGHT A TEST READING THE FURNITURE.** Two tests asserted
`href="/cloudflare-sites/new"` appeared on the list page, to prove its
*Build a website* button was there. The moment the SIDEBAR pointed at that
same URL — and `send()` renders the sidebar into every page in that suite —
a mutant sending the button to `/` survived.

    A TEST THAT NAMES A BUTTON AND MATCHES A URL PASSES ON ANY LINK
    ANYWHERE ON THE PAGE, INCLUDING THE FURNITURE AROUND IT.

Both now match `<a href="…" class="btn…"`, which the sidebar's
`app-sidebar-link` cannot satisfy. This is the second time in two days that
widening what a page contains made an existing assertion stop meaning what
its name says — the first was the badges test matching my own comment.

`test-app-header.js` 72 → **73**. Twenty-three mutants over the feature, all
killed.

**THE ADDRESS CARD'S HEADING WAS INVISIBLE — 17 November.** Edwin: *"This
font should be white"*. "Where it goes" rendered near-black on navy while
the labels beside it were white. `form.html` whitens headings BY ELEMENT
NAME (`h3, h4, label, p, …`); the heading is `<h4 class="h5">`, and
Bootstrap's `h5, .h5` sets `color: var(--bs-heading-color)`, which resolves
to `inherit`. A CLASS selector outranks an ELEMENT one, so the page's rule
lost and the heading inherited `.card`'s near-black `--bs-body-color`.

    A STYLESHEET THAT COLOURS BY TAG NAME IS ONE BOOTSTRAP CLASS AWAY
    FROM NOT APPLYING, AND NOTHING ANYWHERE SAYS SO.

`text-white` went on the CARD, not the heading — the same fix, for the same
reason, as the build card on `/cloudflare-sites`, which is the second time
and why it is now asserted. The test RUNS `renderCloudflareFields` against
stubs rather than grepping, and checks the heading is still inside the card
so a card with no heading cannot pass it.

### ~~FOR TOMORROW~~ CLOSED 17 November 2026 — three things Edwin asked for in one breath

**1. EVERY DOOR NOW SAYS WHAT IT IS BUILDING.**

*"Please add a heading to the wizard showing the user if they are Building a
Website, Building a Cloudflare Website, building a Github Website."*

The page had **no heading at all**. Three routes, all opening on "1. What
are we building?", and the only thing on screen that differed was which
sidebar row was lit.

    THE LIT ROW IS WHERE YOU CAME FROM. A HEADING IS WHERE YOU ARE, AND
    ONLY ONE OF THOSE SURVIVES A BOOKMARK OR A RELOAD.

`{{WIZARD_TITLE}}` in `src/views/form.html`, filled by `renderWizard()` from
a `heading` and a `blurb` passed per route — server-rendered, so it is right
in the HTML as it arrives rather than a frame later. Build a website / Build
a GitHub website / Build a Cloudflare website. The blurb carries what a
heading cannot: *what happens when it finishes*, which is the actual
difference between the three doors and was said nowhere before the review
step — on `/github-sites`, not even then.

**BLOGS ARE NOT THIS WIZARD**, which Edwin's question assumed. `/blog-sites`
and `/static-blogs` are separate screens with their own headings.

**AND THE SUITE'S COPY OF THE SUBSTITUTION LIST WENT STALE AGAIN.**
`renderFormPage()` in `test-app-header.js` repeats formRoute's `.replace`
chain, and its sibling test's comment already recorded this happening when
`{{SIDEBAR}}` was added. It happened on the very next placeholder. The copy
is kept — the helper renders a page the real route cannot, one with no
request behind it — and the test that checks the page against the ROUTE is
what makes the staleness loud rather than silent.

**2. A SECOND GENERATE WHILE THE FIRST IS STILL BUILDING.**

*"How do we fix the problem of a user creating a site and while the site is
being built he fills out the generator form again and presses generate for a
second site?"*

**IT WAS ALREADY PREVENTED.** `routes/generateRoute.js` refuses with a 409
when a queued or running job of theirs touches the build folder. Two builds
cannot overlap. What was broken was everything after the refusal:

  - `spinner.js` followed `data.redirect` **without showing the message**.
    Pressing Generate teleported them to a progress page for a DIFFERENT
    website, already part way through. generateRoute.js's own comment
    records Edwin hitting exactly this and watching a bar fill for a build
    he had not started.
  - The review step called `clearDraft()` **before** firing the submit. So
    by the time they landed there, the answers they had just typed were
    gone from the screen AND from sessionStorage.

        A REFUSAL THAT NAVIGATES INSTEAD OF SPEAKING IS INDISTINGUISHABLE
        FROM A SUCCESS THAT WENT WRONG — and this one took the draft with
        it.

**THE FIX IS WHO OWNS THE CLEARING.** The wizard fires the submit and never
sees the response, so it cannot know whether the build was accepted. It now
exposes `window.ieClearDraft` — beside the `window.ieSaveDraft` that already
existed for the credits modal — and `spinner.js` calls it inside the success
branch only. The 409 shows the message with a *Watch the build that is
running* link, so leaving the page is the customer's decision and the form
stays where it is.

**ASSERTED BY POSITION, NOT PRESENCE.** A clear anywhere in that handler is
"we cleared the draft"; only one inside the success branch is "we cleared it
because the build exists". And the handler must contain exactly ONE
`window.location.href = data.redirect` — a second one anywhere is the old
behaviour back.

**3. THE REPUBLISH FORM IS FOLDED AWAY ONCE THE BUILD IS LIVE.**

*"I built a website using the new flow and it's live. Now what is the
purpose of this?"*

It had one until the wizard learned to publish. The build folder used to
hold something nobody had published, because that form was the only way to
publish at all. Now the common case is the build that just went live through
`/cloudflare-sites/new` — and the form sat open, prefilled with its name,
offering to put the SAME PAGES at a SECOND address. Free, instant, and
duplicate content competing with itself.

    A FORM THAT WAS THE ONLY WAY THROUGH BECOMES A TRAP THE DAY A BETTER
    WAY THROUGH EXISTS, AND IT DOES NOT CHANGE TO SAY SO.

**FOLDED, NOT REMOVED**, because it is still the only FREE route in two real
cases: a build made on `/` or `/github-sites` that you then want on
Cloudflare, and a publish refused BEFORE a row existed — a hostname taken
during the build (`raced`), or a Cloudflare account with no room (`full`).
Both leave paid-for pages on disk and nothing to press. Rebuilding through
the wizard would charge again.

    A FAILED publish AFTER the row exists is a different path: the draft
    row carries its own Publish button. That one was already right.

**TIMESTAMPS, BECAUSE NOTHING TIES A ROW TO A BUILD.** `CloudflareSite` has
no "built from" field, and adding one would be a migration for a question
two dates already answer: `publishNow()` always reads the CURRENT dist
folder, so a site published AFTER this build was generated was published
FROM it. There is no way to publish an older build — the folder only ever
holds one.

**`<details>`, NOT JAVASCRIPT.** A native disclosure needs no script, works
before the page finishes loading, and keeps this page's promise that nothing
on it has an inline handler (`test-inline-handlers.js`). The summary names
the address the build is already serving from, so the one fact that makes
the form a mistake is the first thing read.

**ONE COPY OF THE FORM MARKUP**, lifted into `publishForm` and used by both
states. Writing it twice is how the two versions start disagreeing about
which fields exist.

**4. THE FINISHED SCREEN NAMES THE ADDRESS.**

A Cloudflare build ends on a hostname nobody has seen — typed on the review
step, several minutes and a whole build earlier — and `/jobs/:id` said only
"Your website is ready" over a button. The one fact wanted at that moment,
WHERE IS IT, was a click away or a trip to the list.

    THE OLD TWO-STEP FLOW DID NOT HAVE THIS PROBLEM, because the address
    had been typed on the previous screen. SHORTENING THE ERRAND IS WHAT
    MOVED IT OUT OF SIGHT — the cost of the fix, paid two screens away
    from where it was made.

`finishedLine(job)` returns `{ url, host, credits }` and the DOM beside it
is built by hand from those, never from a string, so a hostname cannot be
parsed as HTML. The line now reads *Live at leander-chiropractor.1-1o.com ·
400 credits were used.*

**A PURE FUNCTION BECAUSE OF WHERE IT LIVES.** This page is a template
literal inside a route, so the only way a test can reach a decision in it is
to lift it out and run it — the trick `test-build-progress.js` already used
for the detail line. Returning pieces rather than markup is what makes that
possible.

**https ONLY, AND IT IS BELT.** The value comes from our own database by way
of jobGenerator. Checked anyway: it ends in an href, and one line here
covers a class of bug that would be somebody else's mistake three files
away.

**AND A BACKTICK IN A COMMENT TOOK THE WHOLE PAGE DOWN.** The first draft of
that function's note quoted a URL scheme in backticks. Everything in that
script is inside a template literal, so the backtick ENDED THE PAGE and
`node --check` failed sixty lines higher, on the line that interpolates the
job id.

    THE SAME FAMILY AS form.html's RULE ABOUT NEVER NAMING A PLACEHOLDER
    IN A COMMENT: in a file that is also a string, a comment is not inert.

**5. THE VERB MOVED ONTO THE ROWS, AND A CLICKED ROW SAYS SO.**

*"I noticed we are not using ajax, right? … there is nothing telling the
user that request has been sent. Also all the options on the sidebar should
add the word Build."*

**THE LABELS.** Edwin asked for "Build" on every build row. The groups were
`Build websites` and `Build blogs` — the 16 November regrouping had put the
verb in the HEADING precisely so it was not repeated down the column, so
doing both would read *"Build websites → Build Cloudflare Websites"*. The
headings became **WEBSITES** and **BLOGS** and the verb moved down.

    A VERB BELONGS WHERE THE CLICK IS. A heading is a filing label; the
    row is the thing you do.

**THE FIRST ROW READS "Click to Build Websites"**, named by Edwin later the
same day. The other four are "Build <host> Websites"; this is the open
generator and the row that is also the page's primary action.

**AND THE TEST HAD TO STOP BEING ABOUT WORD ORDER.** It asserted every build
label matched `/^Build /`, which this breaks. The property was never "starts
with Build" — it is "says what pressing it does", so it is `/\bBuild\b/`
now, with the Manage and Tools rows asserted NOT to contain it. An anchored
test would have failed on a wording change rather than on a wrong one.

**AND IT PROVED NAV LABELS AND PAGE TITLES ARE DIFFERENT THINGS.**
`TOOL_CF_BLOGS` titles `/static-blogs` — a LIST of blogs — and
`TOOL_WP_BLOGS` also labels a button on the blog report and a card on the
dashboard. Renaming those to carry "Build" would have titled a list page
"Build Cloudflare Blogs". So five `NAV_*` constants were added beside them,
and `utils/appHeader.js` stopped importing four `TOOL_*` names it no longer
uses.

    A NAVIGATION LABEL AND A PAGE TITLE ANSWER DIFFERENT QUESTIONS —
    "what will this do" against "where am I" — AND ONE STRING CANNOT DO
    BOTH ONCE EITHER OF THEM GROWS A VERB.

**THE FEEDBACK, AND IT IS NOT AJAX.** Every screen here is a full page load.
The browser does report one — in the tab, at the top of a window nobody is
looking at while their eyes are on the row they just clicked. Inside the app
nothing changed, so a slow response was indistinguishable from a click that
missed.

    THE PROBLEM IS NOT THE NAVIGATION. IT IS THAT THE PAGE SAYS NOTHING
    WHILE IT HAPPENS.

Ajax navigation would mean every screen rendering as a fragment, a client
router, and a second way for every page to be wrong — to buy exactly this.
`public/js/sidebarBusy.js` is a dozen lines: the clicked row's icon becomes
a spinner and the row dims.

**NOTHING CLEARS IT, AND THAT IS THE TRICK.** The document is replaced when
the new page arrives, which takes the spinner with it. A timeout would be a
guess about how long a page takes, and clearing early is worse than never
showing it. **The one exception is the back button**: a browser restores a
page from the back/forward cache frozen as it was — the same snapshot
behaviour `routes/jobRoute.js` disables caching for — so `pageshow` with
`persisted` is the only reset.

**AND A SPINNER OVER THE WHOLE SCREEN ON TOP OF IT** — Edwin, same day. The
row answers "did my click register"; the curtain answers "the app is working
and is not ready for you yet", which a single dimmed line in a column does
not carry on a slow load.

**NO DELAY AND NO TEXT, BOTH HIS CALL.** The obvious refinement is to arm it
and show it only after ~300ms, so a fast page never flashes one up; he said
not to bother. A plain navigation also has nothing to report beyond "wait",
which is what a spinner already means — the wizard's own overlay says
"Generating your website" because there IS something happening that takes a
name. It sits at z-index 9998, UNDER that one, so a generating build is
never covered by a navigation curtain.

**AND MY OWN COMMENT BROKE A SUITE THREE PRODUCTS AWAY.** The note beside
the overlay's CSS used the word "lost"; `test-static-blogs.js` asserts a
clean article save reports nothing missing by scanning the whole page for
that word, and the comment is IN that page.

    A <style> BLOCK GOES TO THE BROWSER AS WRITTEN, so a comment in
    appHeader.js's stylesheet is in the HTML of every page the header
    renders — unlike a comment in a .js file, which is served once and
    cached.

        A COMMENT IN A SHIPPED STYLESHEET IS PAGE CONTENT, and every
        assertion anybody makes about a whole page can read it.

That is the fifth time in two days that prose has decided a test: the badges
test, two sidebar mutants, the busy-row mutants, and this — the first one
where the comment broke a passing test rather than propping up a failing
mutant.

**AND TWO MORE MUTANTS CAUGHT THE SAME SHAPE OF WEAK ASSERTION.**
`script.match(/showOverlay\(\)/)` is satisfied by the line
`function showOverlay() {`, so deleting the CALL left it passing over a
feature that never fired.

    A FUNCTION THAT EXISTS AND IS NEVER CALLED PASSES EVERY TEST THAT
    LOOKS FOR ITS NAME.

Both are now asserted inside the handler that has to make the call.

**WHAT IS NOT MARKED:** the row you are already on (a reload is not a
journey, and a spinner there reads as "something is wrong with this page");
and any click that leaves this page alone — cmd, ctrl, shift, alt, middle
click, another origin, a download. Those open a new tab, so a marked row
would spin for ever on a page that never navigated.

**AND THREE MUTANTS SURVIVED BY FINDING MY OWN PROSE.** The first draft of
these tests searched the rendered CSS, the script tags and the script file
for a word. Deleting the `<script>` tag outright still passed — because the
HTML comment above it NAMES THE FILE. Same for `pageshow`, named in the
script's own header.

    A TEST THAT SEARCHES A FILE FOR A WORD FINDS THE SENTENCE EXPLAINING
    THE CODE AS HAPPILY AS THE CODE.

Fourth time in this project: the badges test, two sidebar mutants, and this.
All three assertions now run through `withoutComments` / `codeOnly`.

**AND THE TEMPORAL DEAD ZONE, AGAIN, IN THE SUITE.** `test-app-header.js`
runs each test as it reads the file, and the new `NAV_*` import sat three
hundred lines BELOW the first test that used one. A `const` read before its
declaration throws. The wizard lost its whole IIFE to this on 16 November;
here it cost one test, which is the cheap version of the same lesson. The
import moved to the top of the file.

**6. AND THE NEW HEADING WAS INVISIBLE, FOR THE REASON I HAD JUST WRITTEN
DOWN.** Edwin: *"the headings should be white color"*.

    "Where it goes"             <h4 class="h5">    16 November
    "Build a Cloudflare..."     <h1 class="h3">    17 November

The same defect, one day apart, the second one written by me AFTER noting
the first. `src/views/form.html` colours headings BY ELEMENT NAME. Bootstrap
5.3 sets `h1..h6, .h1..h6 { color: var(--bs-heading-color) }`, that token
resolves to `inherit`, and a CLASS selector outranks an ELEMENT one — so the
page's rule lost and the heading inherited `.card`'s near-black.

    COLOURING BY TAG NAME IS ONE BOOTSTRAP CLASS AWAY FROM NOT APPLYING,
    AND NOTHING ANYWHERE SAYS SO.

**THE FIRST FIX WAS LOCAL AND THE SECOND IS NOT.** `text-white` on the
address card fixed one heading; `h1` and `h2` were not even in form.html's
list, because nothing on the page used them until this heading existed. The
classes are now named beside the tags, and the `.alert` exception beside it
gained the same pairs so an alert still keeps its own variant colour.

**THE TEST ASSERTS THE PAIRING, NOT THE LIST.** It reads every
`color: white` selector out of the page's own `<style>`, finds every heading
in the rendered HTML that carries a Bootstrap heading class, and requires
the class to be one the stylesheet names. So it fails on the next
`<h2 class="h4">` somebody writes, rather than on an edit to a list of
selectors — and it refuses to pass vacuously if no such heading exists.

**TESTS.** `test-wizard-steps.js` 123 → **131**, `test-cloudflare-sites.js`
98 → **101**, `test-build-progress.js` 28 → **32**, `test-app-header.js`
73 → **78**. Forty-seven mutants over the whole two-step feature, all killed — including one that gives every door the same
heading, one that clears the draft whatever the server said, one that makes
the 409 navigate again, and one that folds the form away for everybody who
has ever published anything.

### CLOSED 17 November 2026 — editing a Rank Fast build before it is exported

**ASKED FOR 17 November.** Edwin: *"in Rank Fast mode if I want to change
something in the content before exporting to wordpress or static sites with
webpack at the moment I don't have the option to update the content … say I
press preview I check the site and I want to make a change I want to have an
option for that"*, and in the same message *"I also need a way to add the
verification for google search console"*.

**THE ONLY CONTROL OVER THE WORDS WAS AN EXPENSIVE RE-ROLL.** Generating
again meant a fresh set of model calls, a fresh bill, and a DIFFERENT site —
the generator does not write the same sentences twice.

**ALMOST NONE OF IT WAS NEW, WHICH IS WHY IT TOOK AN EVENING AND NOT A WEEK.**
Every build already writes both halves of what an edit needs — `_src/content.json`
(the words) and `_src/build.json` (what the wizard was asked for) — and
`runGeneration({ body: recipe.body, reuse: model })` already re-renders from
stored words. The Cloudflare edit screen has used that path since 8 November.

    AND A RE-RENDER CHARGES NOTHING. runGeneration.js, line 267:
    `const charged = reuse ? 0 : credit.totalCost`. That fact is what makes
    an edit screen worth building rather than a cheaper-looking "generate
    it again".

**THE PARTS.** `routes/editSiteRoute.js` (GET draws the boxes, POST applies
and queues), `utils/editSiteJob.js` (the `siteedit` job), `utils/editForm.js`
(the boxes, extracted — see below), `utils/buildDir.js`, an **Edit words**
button beside Preview on the dashboard card, and `siteedit` added to the Job
enum, the runner and the progress page's copy table.

**THE FORM LEFT THE CLOUDFLARE ROUTE.** Ninety lines of markup that turn a
content model into controls. Copying them into a second route is ninety
lines that agree today and diverge the first time one is fixed — and what
the two screens share is not "a form", it is the rule for which block gets a
heading box and where the ticked list sits among the paragraphs. That rule
was already one function (`editableText.collect`); now the rendering is too.

**THE TAG DOES NOT NEED A REBUILD**, and that is the whole reason it is a
separate path. A verification element is a line in the <head>; it has nothing
to do with a sentence. Saving it alone writes it straight into the built
pages and answers at once. Only changed WORDS cost a re-render.

**STRIP THEN INSERT, FOR SET, CHANGE AND CLEAR ALIKE.** The build folder is
written into and read back, so unlike the Cloudflare file map it cannot
assume its pages are clean. Without the strip, changing a token would leave
BOTH — which Search Console reads as a property verified by somebody else's
code. The Cloudflare path now strips too: a folder that has been through
this screen already carries a tag when it is published.

**AND THE REBUILD HAS TO PUT IT BACK.** runGeneration writes every page from
scratch, so the token lives in `_src/verification.json` and the job
re-injects it. Without that the property would verify, then quietly stop,
days later, the next time Google re-checked — a failure with no moment you
could point at.

**SIX OF MY OWN TESTS WERE LYING.** They set `editSite.distDirFor = () => tmp`
— which replaces the EXPORT while the route goes on calling its own
module-local copy. So they arranged a temporary build folder and then
asserted against the real `dist/`.

    A FUNCTION CALLED THROUGH ITS MODULE OBJECT CAN BE REPLACED. ONE
    CALLED BY ITS BARE NAME CANNOT, AND NOTHING SAYS SO AT THE CALL SITE.

`utils/buildDir.js` exists because of that, and earns its keep anyway: three
files needed the path and each had its own `path.join` walking a different
number of directories up.

`test-edit-site.js` **19**, ten mutants, all killed.

### CLOSED 17 November 2026 — the progress page shipped broken JavaScript

**EDWIN: *"i tried to build a githun site and it got stuck and never even
started"*.** It had not. Every job on the server read `completed`, including
his — created 04:37:31, finished 04:41:24. The site was built and waiting on
his dashboard the whole time.

**THE PAGE NEVER ASKED.** `routes/jobRoute.js` is one enormous template
literal, and the night before I had added `finishedLine()` inside it with a
regular expression anchored on the scheme — a backslash before each slash.
Correct JavaScript. In a template literal a backslash is an ESCAPE, so each
pair collapsed and the browser received a short regex followed by what it
read as a line comment.

    A SYNTAX ERROR IS REFUSED WHOLE. Not the line — the script. So
    nothing on that page ran: no polling, no progress, no finish. The bar
    sat at nought per cent under the word "Starting..." while the build
    ran, finished and published behind it.

**IN A FILE THAT IS ALSO A STRING, THE SOURCE AND THE OUTPUT ARE NOT THE
SAME TEXT — AND `node --check` ONLY EVER READS THE FIRST ONE.**

**THE SECOND TIME IN FOUR DAYS, IN THE SAME FILE.** A backtick in a comment
had taken it down the same way on the 17th; I wrote the lesson up, and then
put a regex into the same string. That one at least failed at startup. This
one shipped, and the symptom pointed at the job runner — which was healthy.

**AND MY FIRST FIX REPEATED IT.** The comment explaining the bug quoted the
broken regex in backticks. `node --check` caught that one.

**WHY NOTHING ELSE CAUGHT IT.** `test-build-progress.js` lifts
`finishedLine` out of the source with `new Function` and runs it — so it
tested the function AS WRITTEN and never AS EMITTED.

**THE FIX IS TWO THINGS.** `indexOf` and `slice` instead of a regex, so the
function carries no escapes at all and cannot differ between the file and
the page; and two tests that RENDER the page, pull out the inline script and
compile it with `new vm.Script`, plus a third that refuses any backslash
inside the page literal — the quieter half of the same bug is an escape that
still parses and matches something else.

**AND THE RUNNER DID NOT AWAIT.** `test()` in that suite calls `fn()` and
returns. Hand it an async function and the promise comes straight back, the
try/catch sees nothing, and it prints `ok`. **Both new tests passed
unconditionally** — including the one whose entire job was to catch this.
The Cloudflare suite lost its last test to the same hole the day before,
from the other end.

    A RUNNER THAT DOES NOT AWAIT TURNS EVERY ASYNC TEST INTO A TEST THAT
    CANNOT FAIL.

Fixed with a second `asyncTest` helper and a deferred queue, rather than by
making `test()` async — which would need every one of forty synchronous
calls awaited, and one missed would be this bug again.

`test-build-progress.js` 32 → **35**, and the bug put back fails two of
them.

### ON THE LIST — the heartbeat proves the process, not the work

**NOTICED 17 November**, while hunting a build that looked stuck. It was not
the cause — every job on the server read `completed` — but the hunt turned
this up and Edwin asked for it to be written down.

**WHAT A HEARTBEAT IS HERE.** `utils/jobRunner.js` `runJob()` starts a bare
`setInterval` that stamps `heartbeatAt` every 15 seconds, and
`requeueStaleJobs()` puts back any `running` job whose stamp is older than
90. That recovers a job whose PROCESS died — a restart, a crash, an OOM —
which is what it was built for and what it does well.

    THE TIMER IS INDEPENDENT OF THE WORK. A generation wedged on a call
    that never returns keeps stamping, so it never looks stale, is never
    requeued, and holds its slot in generationLimiter the whole time.
    Every job queued behind it waits.

That is the shape of the failure: not a crash, but a job that is alive by
every measure the app takes and is doing nothing.

**IT IS BOUNDED TODAY, AND ONLY BY A DEFAULT.** `utils/openaiClient.js`
builds the client with the api key and nothing else — no `timeout`, no
`maxRetries` — so the SDK's own defaults apply: ten minutes a call, two
retries. A wedged call therefore DOES eventually fail, and the job fails
with it. The ceiling is roughly half an hour of a held slot, not for ever.

    A BOUND NOBODY CHOSE IS A BOUND NOBODY IS KEEPING. It is one
    `timeout: 0` away from unbounded, and the file gives no sign that
    anything depends on the default.

**WHAT WOULD ACTUALLY FIX IT**, roughly in order of how much they are worth:

  - **Set the timeout explicitly** in `openaiClient.js`, so the bound is a
    decision with a reason beside it rather than an inherited default. One
    line, and it closes the unbounded case outright.
  - **Stamp the heartbeat from the WORK, not from a timer.** The runner
    already receives `onProgress` from every generator; a heartbeat written
    there means the stamp proves a page was finished, not that a process is
    running. Jobs that report nothing for 90 seconds are then genuinely
    stuck — though note runGeneration's long single-page calls would need a
    sensible floor, or every big page would look stale.
  - **A wall-clock ceiling per job**, independent of both. The crudest and
    the only one that catches a hang nobody predicted.

**DO NOT START WITH THE SECOND ONE.** It changes what "stale" means for
every kind of job at once — site, blog, build, cfedit, siteedit — and the
blog campaigns are the ones that legitimately go quietest for longest.

### FOR TOMORROW — automated Cloudflare websites, five NEW layouts

**ANSWERED IN FULL on the evening of 17 November.** Edwin, across four
messages:

  - *"the concept would be similar to the sites for github but 5 sites with
    different html structure"*
  - *"these automated site have to have the same amount of pages as the
    github sites"* — ELEVEN pages, the Local Website Options page set.
  - *"It would be self-publishing mode."*
  - *"I want these 5 new layouts to be different from all layouts including
    github layouts"* — they share NOTHING with ledger, beacon or anvil.
  - *"new images for the new 5 layouts"* — their own photographs too.

**THE GOOD NEWS: THE ARCHITECTURE IS ALREADY BUILT.** A "design" here is a
PACKAGE, from Edwin's own 30 October instruction: *"I want a different html
structure, diferent css and different classes and prefix and css IDs,
Different prompts. Keep the same sections."* Three exist — ledger, beacon,
anvil — and two files hold the seam:

    designs.js     what a human picks           (label, structure, imageSet)
    structures.js  what the renderer is handed  (pages, prompt, stylesheet)

The renderer never sees a design id and the wizard never sees a structure
key. Adding a layout is adding a row to each, not changing either.

**THE COST, MEASURED RATHER THAN GUESSED.** The three existing layouts:

    render/<name>/pages.js      ~430 lines
    render/<name>/chrome.js     ~450
    prompt-<name>.js            ~375
    a block in theme.js         ~270
    ----------------------------------
    one layout                ~1,500 lines

**Five of them is roughly 7,500 lines**, and none of it is boilerplate: the
markup, the class prefixes, the ids, the stylesheet and the voice all differ
by definition.

**THE PHOTOGRAPHS ARE SMALLER THAN THEY LOOK.** A set is four heroes and an
`alt.json`:

    set-1/  hero-1.webp .. hero-4.webp  +  alt.json

`alt.json` carries `cover` and one sentence per hero. HERO_COUNT is 4 and
the rotation is `index % HERO_COUNT`, so eleven pages cycle through four
pictures. Every trade folder under `local-website-options/` currently holds
set-1, set-2 and set-3 — one per existing design, bound 1:1 in designs.js.

    FIVE NEW DESIGNS MEANS set-4 .. set-8 — five sets of four pictures per
    trade, Edwin's call on 17 November. Ten trade folders exist today, so
    that is FIFTY SETS / TWO HUNDRED PHOTOGRAPHS, each needing a line in
    an alt.json.

That is the long pole, and it is Edwin's work rather than this file's. It
also lands on top of image work already outstanding — see the known-gaps
list for the seventeen offered trades with no local-options pictures at all,
and the separate note about `painter/` being half full of fences.

**THE ORDER, AND IT MATTERS MORE THAN USUAL.**

*Pass one — the MODE, on the three layouts that already exist.* This is the
risky half and it has nothing to do with markup: a SECOND SELF-PUBLISHER.
`utils/jobGenerator.js` returns on a `published` report BEFORE it reads
`siteTarget`, so today a self-publishing mode carrying a Cloudflare address
would go to GitHub and drop the address silently. Two shapes to choose
between — see the earlier note in this entry's predecessor — and the second
is almost certainly right, because it is the only one where `checkWant()`
still runs before the credits are spent. Also `applyDraft()`'s refusal has
to become a rule rather than a block, or it will refuse this new mode on its
own page.

*Pass two — the five layouts, one at a time.* Purely additive: a folder, a
prompt, a theme block and two rows. None of them can break pass one.

    DOING BOTH AT ONCE MEANS DEBUGGING A NEW PUBLISH PATH AND NEW MARKUP
    TOGETHER, WITH NO WAY TO TELL WHICH BROKE. The sidebar work two days
    ago split for the same reason and the split earned its keep twice.

**DONE THE SAME NIGHT — EACH DOOR OFFERS ONLY ITS OWN DESIGNS.** Edwin:
*"can we just show each group of designs mapped out to either
github/cloudflare so the user never has to worry about mixing them up?"*

Built ahead of the layouts, while it was a no-op: the dropdown still reads
Designs 1-3 on /github-sites and the screen is unchanged.

  - Every row in `designs.js` carries a `mode`, and `designsFor(mode)`
    returns that mode's rows — an unknown or empty mode gets `[]`, never
    everything.
  - `routes/formRoute.js` filters ON THE SERVER and hands the result to the
    page in a `site-designs` meta tag, beside the mode and the target it
    already injects. The browser on /github-sites is never told the other
    designs exist.
  - The wizard renders whatever it was handed, and draws NO dropdown for an
    empty list — which is the state the Cloudflare mode is in until its
    first layout exists.

**WHY NOT A WARNING.** `structureFor()` falls back rather than throwing, and
its own note explains why: refusing to build a paid-for site over a typo in
a layout name is the worse failure. So picking a Cloudflare layout on the
GitHub wizard would not fail — it would quietly build Ledger, and the only
sign would be that the site looked like the last one.

    A WRONG CHOICE THAT STILL BUILDS SOMETHING IS WORSE THAN ONE THAT
    REFUSES. The fix is not to warn about it; it is not to offer it.

**AND THE OPTIONS WERE HAND-TYPED UNTIL TONIGHT** — three `<option>`
elements in the wizard's markup that had to be kept in step with designs.js
by hand, in another file, in another language. Adding a layout meant
remembering both. Now **adding a row to designs.js is the whole job.**

**TWO MUTANTS SURVIVED THE FIRST ATTEMPT, FOR A REASON WORTH KEEPING.**
Every design belongs to `localoptions` today, so `return DESIGNS` — no
filtering at all — produces the same answer as the real filter for the only
mode that has any. Both passed every test that went through the served page.

    WHILE ONE MODE OWNS EVERYTHING, "FILTERED" AND "NOT FILTERED" ARE THE
    SAME OUTPUT. The behaviour that distinguishes them is what happens to
    every OTHER mode, and that has to be asked directly.

So `designsFor` is now asserted on its own: an unknown mode, an empty one
and a mode with no designs all get `[]`. That is the test that will still be
true the day design 4 arrives.

`test-wizard-steps.js` 131 → **134**, five mutants, all killed.

### CLOUDFLARE LOCAL AUTOMATION — the fourth door, and three bugs of mine

**17 November.** Edwin asked what was missing to build a Quarry site in the
product. The answer was that the eleven-page builder always published to
GitHub and the Cloudflare destination only worked for the other builder.
Both ends fixed, a door built, and then three things I got wrong.

**THE DOOR.** `/local-automation`, sidebar row **Cloudflare Local
Automation** — Edwin's name, kept over his own earlier *"all the options on
the sidebar should add the word Build"* when the two were shown to clash.
Same builder as /github-sites, Cloudflare destination, Designs 4-8. The
finished sites list in **My Cloudflare Websites** with the rest.

**THE TWO FAILURES THAT MADE IT IMPOSSIBLE.** Neither threw, neither failed
a test.

  - `runLocalOptions` took the GitHub installation off the ACCOUNT when the
    domain pool had not supplied one. An account that ever installed the app
    carries that id for ever, so a Cloudflare-bound site was pushed to
    GitHub because of a choice made weeks earlier. *A fallback is only a
    fallback while there is one destination.*
  - `jobGenerator` returned on the builder's `published` report before it
    read the destination, and runLocalOptions always reports that — `null`
    included. The Cloudflare step below was unreachable. *A function that
    checks where it has been before it checks where it is going only ever
    works for one destination.*

**AND THREE I SHIPPED.**

**1. Two destinations on one page.** Locking `localoptions` turned on the
GitHub domain picker in step 3, so the form asked for a GitHub pool domain
AND a Cloudflare address. Edwin saw the two dropdowns. The invisible half
was worse: `sitePlace()` reads `domainId` first, so the site would have
published to the Cloudflare address while every canonical, og:url, the
sitemap and the CNAME named the GitHub host.

    A CONTROL THAT APPEARS BECAUSE OF A FLAG SET FOR ANOTHER REASON IS A
    CONTROL NOBODY DECIDED TO SHOW.

The rule lived in four places and all four now agree: the markup, the
wizard's required-field list, `validateGlobalFields()` and `sitePlace()`.

**2. Design 4 built Design 1.** Edwin: *"but this is a copy of design 1. i
thoght design 4 was different"*. The route offered Design 4 by asking
`designsFor(CF_MODE)`; the build resolved it with
`buildOptionsFor(design, siteMode)`, and that door's siteMode is
`localoptions`, where the row does not live. The mode guard refused it, the
default came back, `structureFor()` fell back to Ledger.

    ONE DECISION ASKED WITH TWO DIFFERENT KEYS. Every piece behaved exactly
    as written — the guard refused, the fallback fell back, nothing threw —
    and the customer got Design 1.

`designsKeyFor({ siteMode, siteTarget })` in designs.js is now the only
place that answers it, and both ends call it. It returns the mode unchanged
for the three older doors.

**WHAT I SHOULD HAVE SEEN.** I spent the morning writing that a wrong design
"still builds something" rather than failing, then shipped exactly that —
because I checked the two keys were SEPARATE and never checked they MATCHED.
And I changed a destination without re-reading what locking a mode drags
along with it.

**3. A deleted hostname stays reserved for ever — PARKED, NOT FIXED.**
Edwin: *"i deleted the previus site and now it wont let me use it withe same
business name"*. Deleting marks the row `removed` and keeps it, on purpose;
the clash check ignored the status. He chose to free the name when the
delete was CLEAN — the teardown already computes whether the domain was
detached, the DNS record removed and the project deleted, and wrote them to
a log line and nowhere else.

    A LOG IS WHAT HAPPENED. A FIELD IS WHAT IS STILL TRUE.

**DONE the same day, after Edwin asked the question that found the dead
end:** *"but what happened if the clouldflare deletion failed. What options
does the user have?"*

Three, and only one was any good. The delete page already said what was left
behind, and running the delete again really did retry it — but the list
hides removed sites, so the only way back to that page was a URL nobody
kept. The other two options were the Cloudflare dashboard, and giving up.

    A RETRY NOTHING LINKS TO IS NOT A RETRY. And a failed teardown now
    keeps the address reserved, which is right — and would be a trap
    without a visible way to finish the job and free it.

**WHAT SHIPPED**

  - `released: { domain, dns, project, at }` on CloudflareSite, all
    defaulting false.
  - `removeFromCloudflare()` — the teardown extracted out of the delete
    handler, writing those three from the same expressions the log line
    uses. *A retry that is a second copy of the thing it retries is two
    teardowns that will disagree within a month.*
  - `checkWant()` excludes a row whose three flags are all true — IN THE
    QUERY, because findOne returns one row and a hostname can have two.
  - `POST /cloudflare-sites/:id/finish-removing`, and a **Deleted, but not
    finished** table on the list with a **Finish removing** button. Keyed
    to the same three flags, so a row appearing there means exactly "this
    address is still reserved".
  - No typed confirmation on the retry: that box stops a live site being
    destroyed by a misclick, and this one is already deleted.

**WHAT STAYS RESERVED, ON PURPOSE:** a delete where the box was unticked, a
teardown that half-failed, and every row stored before the field existed —
all-false by default. Those are freed by pressing Finish removing, which
settles the question instead of assuming.

**THE TEST STUB WAS THE REAL RISK.** `CloudflareSite.findOne` ignored `$nor`
and `find` ignored `status`. Left alone, the new tests would have been
measuring the stub: *a stub that ignores part of a query is not a simpler
database, it is a different one, answering a question nobody asked.*

`test-cloudflare-sites.js` 101 → **108**, seven mutants, all killed.

**Suites:** `test-local-automation.js` (new, registered in deploy.sh) 25,
test-wizard-steps 135, test-app-header 79, test-local-options-quarry 85.
Twenty-one mutants across the day's changes, all killed.

### Three websites from one submission — 18 November

**Edwin:** *"i would like to be able to fill out the information for at
least the 3 sites we have available and the build starts and after one is
deployed the app starts the second build and so on? is this possible?"*

**MOST OF IT ALREADY EXISTED.** `models/Job.js` is a durable queue,
`jobRunner` claims atomically every two seconds, and an Interlink Engine
campaign is already ONE `kind:'blog'` job that writes fifteen posts. The
batch is that shape with sites in place of posts.

**ONE JOB, NOT THREE, AND THE REASON IS NOT TIDINESS.** Every Local Website
Options build calls `resetUserDirs()`, which wipes and refills
`dist/user_<id>` — one folder per user — and `generationLimiter` allows
three jobs at once.

    THREE QUEUED SITE JOBS FOR ONE USER WOULD RUN TOGETHER, AND SITE TWO
    WOULD WIPE SITE ONE'S FOLDER HALF WAY THROUGH. NOTHING WOULD THROW.

So `generateRoute.js`'s refusal of a second build is correct and stays, and
`'sitebatch'` joined `DIST_KINDS` beside it.

**IT CALLS `generateForJob()` PER SITE** rather than rebuilding the hundred
lines of decisions that function makes about builders, destinations and
publish outcomes. *A site in a batch is not a different kind of site; it is
the same build with something else waiting behind it.*

**NEW:** `utils/batchGenerator.js`, `routes/generateBatchRoute.js`,
`test-site-batch.js` (**25 passed**, 25 mutants, all killed).

  - **the resume reuses `completedPages` and `skippedPages`** — done, and
    not-done-with-a-reason — so a killed process does not rebuild a site
    that is already live, and the report survives the restart. No schema
    change: the runner already persists both.
  - **the inner build's page counters never become the batch's.** It
    reports eleven pages, the batch reports three sites; forwarded straight
    through the bar jumps to 7 of 11 and back, and a page slug lands in the
    list the resume reads.
  - **carry on past a failure**, Edwin's choice: sites one and three deploy,
    site two is reported. The job still **completes** when every site
    failed — `failed` means the batch could not run, and a failed job shows
    an error page instead of the report.
  - **two sites in one batch may not ask for the same address.**
    `checkWant()` cannot catch it: neither is taken yet, and the second
    would publish over the first.
  - **no uploaded logo in a batch.** Uploads are keyed by job id and cleaned
    up by job id, so three sites in one job share one folder and the first
    site's cleanup takes the third site's file. The wordmark is what these
    sites use anyway.

**THE WIZARD HOOK IS A SECOND SUBMIT LISTENER, REGISTERED AFTER THE FIRST.**
Listeners run in registration order, so by the time it runs every hidden
mirror is injected and `new FormData(form)` is exactly the body that was
about to be posted. *The only moment the form is complete is the moment
before it is sent.* A guard that refuses the submit calls
`stopImmediatePropagation()`, so a site that failed validation is never
added — without the hook knowing any of the rules.

**⚠ AND THE RELOAD CAME BACK AS A REFUSED SUBMIT.** Edwin hit it on the
first try. "Add another site" saves the draft and reloads, which landed in
the ordinary draft-restore path — written for a submit that FAILED:

    "Your details were kept ... We have brought you back to the logo step,
    because choosing the file again is the one thing we cannot do for you."

Three things wrong, and one of them was the whole feature: it reads like
something went wrong; it is about a FILE FIELD, and a batch cannot contain
an uploaded logo at all; and **nothing said the first site had been saved**
— the queued list only renders on the review step, and the restore drops
you on the logo step, three steps away.

    A BUTTON WHOSE ONLY VISIBLE EFFECT IS A WARNING ABOUT SOMETHING ELSE
    HAS NOT TOLD THE PERSON ANYTHING.

Now the reload leaves a one-shot note: the page lands on the **main form**
(the first thing that differs between sites), says what was saved and how
many are waiting, and offers "Start this one blank instead" — because
keeping the details is right for three layouts of one business and wrong
for three different ones. The batch is a separate key so the blank button
empties the form without touching the sites already put by.

**⚠ AND THEN EVERY BATCH WAS REFUSED, WITH A MESSAGE THAT SAID NOTHING.**
Edwin queued three and got "The batch could not be queued." Three faults in
one press:

  - **the body arrives FLAT.** A normal submission is multipart and Express
    expands `global[city]` into `body.global.city`. A batch entry is
    captured with FormData and posted as JSON, and JSON.parse expands
    nothing — the key stays the literal `global[city]`. `vetOne` read
    `body.global`, found nothing, and refused over an address that was
    filled in. *The same submission arrives in two shapes, and half this
    codebase already knows it* — `siteTargetOf()` and `wantedAddress()`
    read both, which is why the checks before the address passed and the
    failure landed three checks downstream of its cause.
  - **the first expander only went two levels deep**, so it dropped
    `global[hours][monday][open]` — every opening time the wizard posts.
    *A parser that handles the depths you thought of drops the ones you did
    not, quietly.* It now takes any depth, and removes the flat keys so one
    decision is not readable under two names.
  - **the 100 KB default.** The global `express.json()` names no limit, and
    ten submissions in one `sites` array is a different size of thing. A
    body over the limit throws before any handler runs, so Express renders
    HTML and the route's own messages never get a chance. Mounted a 4 MB
    parser for that path ABOVE the global one — a limit set on the route
    itself is dead code, because by then the body has been read.

**AND THEN A 403, WHICH THE BETTER MESSAGE NAMED.** The improved client
reported "The server refused the batch with a 403 and did not say why" —
and that was enough to find it in one step. `middleware/csrf.js` guards
every unsafe method and reads the token from `req.body._csrf`, the
`x-csrf-token` header or the query. An ordinary wizard submit carries the
hidden field the page renders; a `fetch` carries nothing unless told to.

    EVERY POST IN THIS APP NEEDS THE TOKEN. A NEW ENDPOINT IS NOT AN
    EXCEPTION TO THAT, IT IS JUST A PLACE THAT HAS NOT BEEN TOLD YET.

Read off the same meta tag `spinner.js` reads — and `Accept:
application/json` added too, because `rejectCsrf()` only replies in JSON
when the request asked for it; otherwise it renders a PAGE, which is why
the refusal arrived as HTML and "Your session expired. Please refresh the
page and try again." never reached the screen.

**AND THE CLIENT HID ALL OF IT.** `res.json().catch(() => ({}))` turns an
HTML error page into an empty object, so `data.error` was undefined and the
alert fell through to the same sentence the route says on a 500. *A
catch-all message that matches a real one makes the real one unreadable.*
It now reports the status when a reply cannot be read, and refuses to treat
a 200 it could not parse as an acceptance — clearing the batch on one would
throw away every site typed.

**AND `escapeAttr` DOES NOT EXIST IN THAT FILE.** It is a server helper; the
notice would have thrown a ReferenceError the moment it rendered. Caught by
running the real function in a browser rather than by reading it.

**⚠ THE FLAG HAD TO CLEAR ITSELF ON A TIMER.** A refused submit never
reaches the hook, so `pendingBatch` would stay armed and the NEXT submit —
possibly an ordinary Generate — would be swallowed into the batch. *A
one-shot flag that is only cleared on the happy path is a flag that is still
set when it matters.* Checked in a real browser, not only in the source.

**A MUTANT FOUND THE ORDERING TEST LYING.** It asserted the hook sits after
the main handler and never that it listens for `submit` at all — so a hook
renamed to an event nothing fires was in the right place, never ran, and
passed. *Being after the right listener is not the same as being a listener
for the right event.*

**`deploy.sh` WAS EDITED**: `chmod +x deploy.sh && ./deploy.sh`.

### Every site got the same six services — 17 November

**Edwin, looking at two finished sites:** *"the problem i see now is that all
websites get the same services."*

**NOTHING WAS BROKEN.** There is no services step in this wizard — he
removed it on 28 October, *"the service pages option should not be there as
the model will suggest"* — so `generate.js` calls `suggestServices()` with
the trade and the town and nothing else, and that prompt says:

    ORDER THEM BY HOW COMMONLY THIS KIND OF BUSINESS IS ACTUALLY HIRED
    FOR THEM. The first is the one they are called about most.

**Asking for the six most common plumbing jobs has one right answer.** Two
plumbers differ by name, address and town; none of those changes what a
plumber sells.

    THE INPUT DID NOT VARY, SO THE OUTPUT COULD NOT.
    THE FIX IS NOT A BETTER PROMPT. IT IS A WIDER LIST AND A CHOICE.

**`utils/localOptions/chooseServices.js` (new).** Ask for **eighteen**, keep
the top **one**, choose the other five by hashing the **business name** —
the same trick `pickSet()` already uses to decide which folder of
photographs a site gets. Same business rebuilt → same six; two businesses →
different sixes.

**⚠ IT SHIPPED AT TWELVE-AND-TWO FIRST, AND EDWIN COULD NOT SEE IT.** On
the first site built after the change: *"i thought you fixed the same 6
services always repeating."* Measured across ten business names,
twelve-and-two left **3.4 of 6 shared** between any two sites and **2.8 in
the same position** — more than half the list, the first two identical by
design, and the start of the list is where the eye goes.

    A CHANGE THAT CANNOT BE SEEN IS NOT A CHANGE.
    I PICKED THE SAFE NUMBERS AND SHIPPED SOMETHING INVISIBLE.

Eighteen-and-one gives **2.4 shared, 1.6 in the same position**. Every test
in the suite passed against the timid setting, because they all asked
whether the lists *differ* and none asked **by how much**. There is now one
that measures it and fails on twelve-and-two.

  - **the anchor is what stops this being randomisation.** A plumber whose
    site leads on "Hose Bib Replacement" has a worse site, not a different
    one.
  - **`HOME_BODY_LINKS` is two and only ONE is anchored**, so the second
    linked home-page row is a chosen service. It is safe for a reason that
    is easy to break: the chosen five **keep their order**, so row two is
    the EARLIEST of them in the suggested list, not a free draw. Across 320
    names it lands at position 3 on median, 7 at the 90th percentile, 11 at
    worst. Anything that stops preserving the order turns row two into a
    coin toss and has to revisit `ANCHORS`; the suite says so.
  - **the name is hashed with the SERVICE, not with its position.** A
    rebuild asks the model again and can get the same eighteen in a
    different order; hashing the position would deal a different six for no
    visible reason. A service that was chosen stays chosen while it is on
    the list.
  - **the order out is the order in** — anchors first, the rest keeping
    their places, so the list still runs most-common-first for the ring and
    for the 01–06 numbering.
  - **it sits INSIDE the `if (!names)` block.** A customer who supplied
    their own six gets theirs. *A choice among suggestions is not a choice
    among instructions.*

**THE COMMENT THAT SAID THE OPPOSITE WAS KEPT.** The top-up loop explains
why the first call asks for exactly six — *"asking for nine up front... a
plumbing site could come back with a different six than it does today."*
That reasoning was right for what was known then, so it stands with a note
above it rather than being quietly rewritten.

**AND IT MAKES THE TOP-UP RARER, NOT COMMONER.** A narrow practice whose
first answer was padded now has eighteen names for `cleanServices()` to cut
down rather than six.

**TWO MUTANTS FOUND TWO TESTS THAT WERE LYING.**

  - Moving the chooser OUT of the `if (!names)` block — so it narrows the
    customer's own list too — changed nothing when exactly six were
    supplied, because six or fewer come back untouched. *A guard that only
    runs on longer lists cannot be tested with a short one.* The test now
    supplies eight.
  - Shrinking `SERVICE_POOL` back to twelve survived everything, because
    `chooseServices()` narrows whatever list it is handed and the constant
    only decides what `generate.js` ASKS THE MODEL FOR — nothing connected
    the number to the result. *A constant that no test reads the effect of
    is a constant anybody can tune back to wrong.* The spread test now
    draws from `POOL.slice(0, SERVICE_POOL)`.

`test-local-options-services.js` — **17 passed**, 21 mutants, all killed.
Registered in `deploy.sh`. This changes the GitHub sites too, not only the
Cloudflare ones: they share `runLocalOptions.js`.

### "WHERE IT GOES" MOVED FROM STEP 4 TO STEP 3

**18 November.** Edwin: *"instead of the domain option/form appearing in
step 4 i would like to have the select domain option like we have in github.
i think it is in step 3."* He was right about where GitHub asks: its Domain
dropdown sits inside **Global Information**, among the phone and the
address. The Cloudflare door asked for its own address at the very end.

The Name, Subdomain and Domain boxes now render on the main form.
`renderReviewStep()` shows them as a **read-only card** with an edit link
back to step 3 — a step that collects something the review never mentions is
a step the customer cannot check, and the address is the one fact on that
page that cannot be fixed after the build.

**THE MOVE WAS ONE LINE, AND ITS POSITION IS THE WHOLE BEHAVIOUR.**
`container` is inside `#websiteForm`, so a card appended **before**
`snapshotFormValues(form)` runs is picked up with everything else and
`injectHiddenSnapshot()` replays it at submit. The three fields travel on
their own and nothing else had to learn about them — the batch included,
because the batch hook reads `new FormData(form)` after those mirrors exist.
Appended after the footer they would sit below the Continue button;
appended after the snapshot is read they would be empty in it. A test
asserts the line's position against both.

**FOUR THINGS CAME WITH IT, AND THREE WERE BUGS THE MOVE CREATED.**

  - **`required` in the markup does nothing on this step.** Continue is a
    plain button; the form is not natively submitted until the review step.
    The three names are now in the step's own required list, with labels —
    a required field with no label falls back to "all required fields",
    which points at nothing on a step with twenty boxes.
  - **the domain list preselected whichever row came first.** A `<select>`
    with no valueless first option reports its first real value, so the
    customer was handed a domain without looking at the box. On the review
    step that was a row they could read; here it is one field among twenty.
    It now opens on **"Choose a domain…"**, exactly as the GitHub picker
    always has — which is what Edwin was asking for. *A default nobody
    chose is not a default.*
  - **the prefill read a snapshot that does not exist yet.** On the review
    step the business name was already typed and sitting in
    `state.mainFormSnapshot`. On this step it is being typed three inches up
    the page. The name and the subdomain now **follow the business name as
    it is typed** and stop the moment either box is edited.
  - **and "has a value" is not "was chosen".** ⚠ This is the one that would
    have hurt. "Add another site" reloads with the previous site's draft
    restored, so both boxes arrive full — of the LAST site's address. Read
    as chosen, they refuse to follow the new business name, and **the one
    field that must differ between two sites is the one field that would
    not**. `generateBatchRoute.js` refuses two sites at one address, so it
    would have been caught — at the very end, as a rejected batch, after
    everything else had been typed in again. A box still holding exactly
    what it would have derived is not owned and keeps following.

**DRIVEN IN A REAL BROWSER BEFORE ANY OF IT WAS BELIEVED.**
`scratchpad/wizflow.js` serves `form.html` with the two meta tags
/local-automation sets, inlines the page's own scripts and a vendored
Bootstrap, and walks the wizard: type → logo → step 3 → refuse without a
domain → step 4 → submit. Fourteen checks, including that the live boxes are
**gone** by the review step, so anything the POST carries came from the
hidden snapshot. The source-reading tests in the suite guard the structure;
the browser run is what proved the behaviour.

Ten mutants against the new assertions, all dead. `test-wizard-steps.js`
lifts `renderCloudflareFields` and runs it against stubs — its stub parent
had no `querySelector`, which is how that test announced the function's
reach had changed.

### TWENTY LAYOUTS — 20 and 21 November

**Edwin, 20 November:** *"I want 13 more"*, and why: *"when google sees the
html it wont look like they all are a copy of each other."* Layouts 8 to 20
were built over two days. The Cloudflare door now lists **1 to 20**, one
photo set each.

    1  ledger    bands                  11  kiln      brickwork bond
    2  beacon    bands                  12  pennant   masthead + two columns
    3  anvil     bands, DARK PAGE       13  cascade   overlapping stair
    4  quarry    bands                  14  compass   sideways labels in a gutter
    5  harbor    fixed rail             15  lattice   gapless drawn grid
    6  atlas     full left column       16  tideline  bottom-aligned on a rule
    7  orchard   zigzag                 17  granary   symmetrical, four measures
    8  forge     the band IS the unit   18  ember     text wraps a float; no fills
    9  lantern   panels over a photo    19  thicket   PORTRAIT photo, named areas
    10 meridian  narrow centred column  20  spindle   hanging indent, NO COLOUR

**EACH ONE OWNS A MECHANISM NOBODY ELSE HAS**, and from about layout
fifteen that stopped being a thing anybody could judge by looking.
Nineteen and twenty were both chosen by **rendering the whole set and
counting**:

    aspect of every hero, at 1180px   widest 3.93:1, narrowest 1.50:1
                                      -> nothing is portrait   -> thicket
    grid-template-areas               in 0 of 19 stylesheets   -> thicket
    text-indent                       in 0 of 19 stylesheets   -> spindle
    most saturated colour in :root    anvil 96% ... quarry 40%
                                      -> nothing is grey       -> spindle

Do this before designing number twenty-one. It takes one script and it is
the only way left to tell.

#### ⚠ THE FAULT THAT TOOK THE DARK OFF EMBER — 21 November

Ember was built as "the only dark page", with a comment in `theme.js`
saying so. **It was not. Anvil has been a dark SITE since layout 3** —
ground `#11151c`, ink `#e7ecf3`, amber accent, raised panels — and it is
live.

    A SECOND MECHANISM THAT ANOTHER LAYOUT ALREADY OWNS IS NOT A SECOND
    MECHANISM. IT IS A RESEMBLANCE.

Two near-black pages out of twenty is the one pairing a visitor spots
without looking for it: the trade, the town and the photographs all differ
between sites and dark does not. Ember was repalletted to a **warm sand**,
`#eee0cc` — the darkest ground of the twenty and the only one with real
chroma — and given a second property nothing else had: **it fills nothing**.
Two filled rules in the whole stylesheet, both controls (the skip link on
focus, the Send button). Everything else is hairlines on one ground. Atlas
is next leanest at five fills; Anvil fills twenty.

**AND A REPALETTE IS WHERE CONTRAST DIES QUIETLY.** Ember's wordmark row
still read `ink: '#ece6e1'` — cream letters, now on a cream page, 1.1:1,
and nothing throws. `test-local-options-ember.js` asserts the ratio, not
the hex.

#### ⚠ TEN OF EIGHTEEN HEADERS TOUCHED BOTH EDGES OF A PHONE

Found at 390px on 21 November, in **anvil, beacon, cascade, compass, ember,
granary, kiln, lattice, pennant, tideline** — the business name hard against
the left edge, the number hard against the right. Every one of the eighteen
per-structure suites was green.

The cause is identical in all ten. The header bar carries **two** classes:

    .ember-hold{padding:0 var(--em-side)}     the page gutter
    .ember-grate__line{padding:.8rem 0}       <- gutter gone

A padding SHORTHAND in the second rule resets the horizontal padding to
zero. Nothing overflows, nothing throws, and **it renders perfectly at the
width a desktop screenshot is taken at**, because above the hold's
max-width the whitespace comes from the centring instead. It is only wrong
on a phone, which is the width the rule exists for. The eight that were
right were right by accident of naming.

**Fixed with `padding-top` / `padding-bottom` in all ten**, and guarded in
`test-local-options-openings.js`, which finds each structure's gutter class
by its DECLARATION (`padding:0 var(...)`) rather than by a list of names,
then refuses any padding shorthand on a class that shares an element with
it — single-value shorthands included, since `padding:.8rem` overwrites the
gutter just as surely.

#### `test-local-options-openings.js` — the only suite that sees the set

Twenty passing per-structure suites still let five layouts converge on one
first screen, because **"the same as the others" is not a property one page
has**. This suite walks `structureKeys()` — never a pinned list — renders
every home and service page, and fingerprints the opening by SHAPE with the
vocabulary removed: a tag-stack scanner that records `title[ancestors]`,
`photo[ancestors]` and `menu` in the order they appear.

    ⚠ A TEST THAT COMPARES EACH STRUCTURE'S OWN CLASS NAMES CANNOT FAIL.
    The first version stripped only the prefix and compared
    swell>shallows>mark against loft>floor>section. True, useless, and
    it passed a mutant that made two layouts identical.

All twenty openings are distinct. The suite also holds the gutter guard
above. **Add to it rather than to a structure suite whenever the claim is
about the SET.**

#### What a new layout costs

`render/<name>/chrome.js`, `render/<name>/pages.js`, `prompt-<name>.js`, a
CSS block in `theme.js`, and registration in **five** places —
`render/structures.js`, `designs.js`, `utils/wordmarkLogo.js`,
`industries.js` (the lemon-law briefs AND its about-heading) and
`deploy.sh`. Plus its own suite, plus the pinned lists in the anvil, atlas,
beacon, harbor, orchard and quarry suites, which name every structure and
every design id.

**EVERY VOICE DIFFERS ON FOUR AXES AND ALL FOUR ARE ASSERTED:** the word
budget (all twenty maxima distinct, 580 to 1120), the three home-page
briefs (sixty of them, no two alike), the About-heading SHAPE, and the
contact form's field ids.

**The twenty heading shapes**, which is the table to check before writing
the twenty-first:

    ledger    states what the business is
    beacon    names trade and town; forbids We, Your, About
    anvil     MUST contain a verb describing work being done
    quarry    MUST NOT contain a verb; five words or fewer
    harbor    MUST address the reader, using the word your
    atlas     MUST BEGIN with the name of the town
    orchard   MUST SPEAK AS THE BUSINESS — we or us
    forge     MUST NAME A POINT IN TIME within the job
    lantern   MUST NAME A PLACE in a building or on a property
    meridian  MUST NAME TWO THINGS
    kiln      MUST NAME A MATERIAL, and exactly one
    pennant   MUST READ AS A HEADLINE — no articles, a situation
    cascade   MUST BE TWO CLAUSES JOINED BY A COMMA
    compass   MUST BE A QUESTION
    lattice   MUST BEGIN WITH A PREPOSITION
    tideline  MUST END WITH THE NAME OF THE TOWN
    granary   MUST CONTAIN A NUMBER WRITTEN AS A WORD
    ember     MUST BE IN THE PASSIVE VOICE
    thicket   MUST CONTAIN A COLON, a group then what sorts it
    spindle   MUST BEGIN WITH AN -ING WORD naming the work

Several are **mirrors on purpose and the fences are written into the
briefs**: anvil/ember (active verb against passive), atlas/tideline (town
first against town last), cascade/thicket (comma against colon), and
lattice/spindle, which are exclusive by construction because a heading
cannot begin with two parts of speech.

#### Lessons from these thirteen that are not about layout

- **A comment describing behaviour the code does not have is the most
  expensive kind of wrong** — it stops the next person checking. Hit three
  times: Cascade's `nth-child` note, Compass's stretch note, Tideline's
  flex note.
- **`nth-child` counts every sibling; `nth-of-type` counts only its own
  kind.** Cascade's `<div>` dividers were stealing treads from its
  `<section>` steps.
- **An explicit height turns `align-self: stretch` off.** Stretch applies
  only while the cross size is auto. Compass's gutter rule rendered 49px
  tall beside a 283px card.
- **An auto margin on the cross axis also cancels stretch.** `margin:0
  auto` on a flex child sizes it to its content. Tideline's four sections
  had four different left edges. Fix: `width:100%`.
- **A float displaces line boxes, not block boxes.** Measuring
  `p.getBoundingClientRect().left` to prove a wrap proves nothing — it
  always equals the container. Use a `Range` on the first text node.
- **A float taller than the text beside it is not a wrap.** Ember's first
  version: 578px of photograph beside 210px of writing. `float:left` was
  true the whole time. Cap the height.
- **A selector is a substring of every selector that ends with it.** Suite
  helpers that find a rule must anchor at a line start.
- **A prefix can be a substring of another structure's variable.** Forge's
  `--fg-ember-ink` contains `ember-`, which made four suites report a leak
  that was not there. Match `class="..."` or `.prefix`, never a bare
  `includes()`.
- **`rindex("  },\n];")` finds the last one in the FILE, not the end of the
  array.** It truncated `designs.js`, taking `designFor()` and the exports
  with it.
- **A backtick in a comment inside a template literal ends the string.**
  Eight times in this project. Every theme block says so at its head.

### THE CLOUDFLARE DOOR NOW OFFERS ALL SEVEN LAYOUTS

**SUPERSEDED 20-21 NOVEMBER — IT NOW OFFERS TWENTY.** See the entry
above. Kept because the mechanism it describes, a row carrying a LIST of
doors rather than one, is what all twenty still use.

**18 November.** Edwin, before adding a photo set for Orchard: *"how about
if we use the same images and html structure of the sites generated with
github, that way cloudflare sites will have 7 html structure and 7 set of
images?"* And then, on what that allows: *"If we do the 7 cloudflare sites
structures and images probably I wont use the github option to build
sites... right now I dont want you to delete the github options but dont
worry about cloudflare duplicating a site from github."*

So **Ledger, Beacon and Anvil are offered at both doors**. The Cloudflare
list runs **1 to 7** — Ledger/set-1, Beacon/set-2, Anvil/set-3, Quarry/set-4,
Harbor/set-5, Atlas/set-6, Orchard/set-7 — and the GitHub list is the same
three rows it always was. Nothing was deleted.

**A ROW CARRIES A LIST OF DOORS, NOT ONE.** `mode: 'localoptions'` became
`modes: ['localoptions', CF_MODE]`, `designFor()` tests membership instead
of equality and `designsFor()` filters on it. About ten lines.

**ONE ROW, NOT A COPY OF IT.** The alternative was a second Ledger row under
a new id for the Cloudflare door. That writes the structure-and-set pairing
in two places, which is the exact failure the header of `designs.js` is
about: the copies drift and a site gets the other one's photographs with
nothing failing. A test asserts the shared rows are the **same object** at
both doors.

**⚠ THE EQUALITY TEST WOULD HAVE FAILED SILENTLY.** `found.mode !==
want_mode` against a row carrying an ARRAY is never equal, so every shared
design would have been refused at both doors and every build would have
fallen back to Ledger — the same silent fallback that made Design 4 build
Design 1 on 17 November. It is named in the code at the line that fixes it.

**SIX SUITES HELD THE OLD RULE AND ALL SIX FIRED**, which is what they were
for: quarry, atlas, harbor, anvil, wizard-steps and local-automation. The
rule they were written to protect was never *"the two lists are disjoint"* —
it was *"nothing is offered where it cannot be built"*. That half is intact
and still tested: a Cloudflare-only layout on the GitHub door is still
refused. `test-local-automation.js` went from asserting no overlap to
asserting overlap in **one direction only**.

**AND ONE OF THEM WAS PROVING NOTHING.** `test-wizard-steps.js` built its
expected list with `DESIGNS.filter(d => d.mode === 'localoptions')` — which,
after the change, matched **nothing**, and then compared an empty list
against an empty list and passed. It now asserts the list is non-empty
first. *A test that compares two things it computed the same wrong way is
green and worthless.*

**set-7 ARRIVED THE SAME MORNING.** Four plumbing photographs; `alt.json`
written from the images themselves — an outdoor shut-off, a toilet auger, a
tankless heater, a drain camera on the lawn — with `cover: 1`. Plumbing now
has **seven complete sets**. Orchard's set-7 test reported itself out of
date the day after it was written, which is three for three (set-5, set-6,
set-7 all did it) and is why it is written that way.

**TWO MUTANTS SURVIVED AND BOTH WERE THE TEST'S FAULT.** Both are the same
shape as Atlas's pair, and both are now fixed in Atlas's suite too.

  - **`/^(?:image|photo|picture) of/i` does not catch "A photo of…"**. Alt
    text almost always starts with an article, so the one phrasing anybody
    would actually write walked past the guard. Now `^(?:an?\s+)?…`.
  - **the cover was read back through `coverFor()`, which CLAMPS.** A
    `"cover": 9` in alt.json silently resolves to 1, so asserting the
    resolved cover is in range can never fail. The test now reads the raw
    `alt.json` and also checks the resolved cover equals the stated one.
    *A folder that names a cover nobody honours is a folder whose author
    believes a different photograph is going into the search result.*

**AND A MUTATION RUN THAT PROVED NOTHING.** A doc comment was closed twice,
`designs.js` was a syntax error, and eleven mutants all reported "dead" —
every suite failed for a reason that had nothing to do with any test. The
mutation scripts now **refuse to start** unless the file parses and the
baseline suite is green. *A mutant is only dead if it was alive first.*

**NOT A SECOND DROPDOWN.** The layout and the photo set are still chosen
together under one name. See the header of `designs.js` for why.

**NEXT:** Forge, the last of the five. It will need a `set-8`.

### ORCHARD — the fourth of the five

**18 November.** Edwin: *"now create the other html layout/css design.
Continue from where you left off."* He chose **"Alternating rows"**.

**ORCHARD** — cards that lean. Every section is a card in a full-width row,
and the rows alternate: first left of centre, then right, then left. On the
phone they stack dead centre and the page looks like any other; the lean
arrives at **900px**, because an offset needs somewhere to offset into and a
card squeezed to 86% of a 360px screen is not a design, it is a margin
somebody forgot to remove. Green and white, generous radius, the warmest of
the seven. `MAIN_ID='story'`, ids `story/grove/nearby`, prefix `.orchard-`
/ `--oc-`. `test-local-options-orchard.js` **63 passed**, 51 mutants, all
killed.

**THE ZIGZAG IS A COUNTER, NOT A SELECTOR.** `:nth-child(odd)` cannot do
this: the rows are not siblings in one list — the hero, the prose sections,
the services, the hours and the map are emitted by different functions on
different pages. So `pages.js` has

    function leaning() { let n = 0; return () => (n++ % 2 ? 'right' : 'left'); }

and **every page builder calls `const side = leaning();` of its own**. One
counter per page, passed into `prose()` so the prose shares the same
rhythm. Every page therefore starts on the left and alternates without a
gap, whatever mix of sections it happens to hold — which the suite checks
on all five page kinds, not just the home page.

**THE SEVENTH VOICE IS SPOKEN.** `prompt-orchard.js` runs 560–690 words
with a **banned-word list** (utilise, leverage, ensure, facilitate,
comprehensive, seamless, cutting-edge, state-of-the-art, bespoke, robust,
holistic), a title that **must be a question**, and a meta description that
**must answer it**. The About heading has to contain "we" or "us" and may
not open with "We are". Dividers name a thing carried in the van or a thing
taken away. *Seven briefs that rhyme are one brief* — the voices are
checked against each other pairwise, not assumed to differ.

**THE FOOTER LOST FOUR RULES TO ONE SELECTOR, AND ONLY A SCREENSHOT SAW
IT.** `.orchard-foot p{margin:0 0 .5rem}` is specificity **(0,1,1)**. The
five modifiers under it — the name, the address, the links, the social
marks, the base line — are single classes at **(0,1,0)**. Every one of them
lost. The address sat left of centre and three `margin-top`s were silently
zeroed. All five are now qualified with `.orchard-foot ` so they outrank the
element rule, three mutants die on it, and a test measures the centring.
*An element selector plus a class beats a class on its own, and nothing
warns you.*

**THE HOURS WERE RAGGED, AND THE COMMENT ABOVE THEM WAS WRONG.** The chips
were sized "so two fit side by side on a 360px phone". Measured in a
browser: a chip holding `7:00 AM – 6:00 PM` wants about **166px** and the
list has **287**. Two never fitted. What Edwin got was five days alone and
then **Saturday paired with Sunday** — because "Closed" is short, not
because anyone chose it. Two only pair if the time drops to **12px**, and
the time is the thing somebody opened the page to read. So below 620 every
chip takes `flex:1 1 100%` and the column is a decision; at 620 the chips
are let go with `flex:0 1 auto` and wrap as pills, three or four to a row.
*A comment that states a measurement is a claim, and this one had never
been checked.*

**AND THE SERVER WAS SERVING YESTERDAY'S CSS.** Four rounds of measurement
said the new rule had no effect. It had none *in the browser*: a stale
`http.server` already held port 4632 and my own never bound, because the
error went to `/dev/null`. The disk file and the served file differed by
exactly the bytes I had just added. *If a measurement disagrees with the
source, check that you are measuring the source.* `curl | md5sum` against
the file on disk, before believing anything a screenshot says.

**`deploy.sh` WAS EDITED** (`test-local-options-orchard.js` added to
`NODE_SUITES`), so the executable bit is gone: `chmod +x deploy.sh &&
./deploy.sh`.

**`set-7` HAS NO PHOTOGRAPHS FOR ANY TRADE** — same as `set-6`.
`available()` falls back to the automatic pick and the suite pins it, so
the test reports the day Edwin fills one.

**NEXT:** Forge, the last of the five.

### HARBOR and ATLAS — the second and third of the five

**17 November.** Edwin, after deploying Harbor: *"it worked. Now could you
work on the next html layout/design?"* He chose **"Headings in the margin"**.

**HARBOR** — a navy rail fixed down the left at 960px carrying the name, the
phone, the hours, the address and all six services, so the number never
scrolls away. `test-local-options-harbor.js` **63**. Live, with plumbing's
`set-5`.

**ATLAS** — a reference page. Every section's heading sits in the **left
margin beside its own prose**, so the page can be read down one edge.
Services are a real `<table>`, numbered. Hours are one line of type with
consecutive identical days folded into runs. The divider sets its sentence
in the margin with **no rule at all**. Body in a serif, margin labels in a
small tracked sans — the inverse of Ledger. `MAIN_ID='text'`, ids
`text/list/place`, prefix `.atlas-` / `--at-`, form `mn/mp/me/mm`.
`test-local-options-atlas.js` **76**, 74 mutants, all killed.

**THE STRUCTURE IS MARKUP, NOT CSS, AND THAT IS WHY IT IS TESTABLE.** No
stylesheet can lift an `<h2>` out of the flow and set it beside the
paragraphs that follow it, so `leaf()` emits a label cell and a body cell
and `prose()` returns **one leaf per section** instead of headings over
text. The phone gets the label above its block, as everywhere else; the
grid arrives at 900px.

**FOUR THINGS THE TESTS DID NOT FIND, AND A MEASUREMENT DID.**

  - **the bar had no side gutter on any page.** `.atlas-head__top` carries
    `.atlas-wrap` as well, and the wrap is what gives the page its gutter —
    but `padding:1.05rem 0 .9rem` is a SHORTHAND, it set all four sides, and
    it comes later in the file. The logo sat flush against the left edge of
    a phone and the number flush against the right, while the menu one line
    below was correctly indented. *A shorthand does not set the properties
    you wrote. It sets all of them, and the ones you left out go back to
    zero.*
  - **the hours wrapped into a staircase.** The `·` was a `::before` on each
    run, so it lived inside the span that followed it and wrapped with it —
    four lines on a phone, each one further in than the last. Now an
    `::after` on every run but the last: *a leading separator is part of
    what follows it.*
  - **the separator was invisible** on the contact page at `--at-line`, the
    hairline colour. A separator nobody can see is four times of day run
    together. Now `--at-soft`.
  - **one paragraph had a measure of its own** — `.atlas-said` at 48ch
    inside a 41rem column — so the sentence introducing the services wrapped
    visibly shorter than the prose above it and the table below it, and read
    as a mistake. Removed; the leaf body already caps the measure.

**AND A COLLISION THE OTHER SUITES COULD NOT SEE.** Quarry's `WHERE_ID` was
`'visit'`, which is the id sitting in **Ledger's** `pages.js`. Quarry's and
Harbor's suites compare the three constants each structure EXPORTS — and
Ledger exports none; its ids are string literals in its markup. *A
uniqueness check that reads what the structures declare cannot see the
structure that declares nothing.* Atlas's suite reads the ids out of the
rendered HTML of all six sites instead, found exactly one collision in the
set, and Quarry's moved to `'yard'` (Ledger's is older and has sites on it;
nothing links to either fragment).

**TWO MUTANTS SURVIVED, AND BOTH WERE THE TEST'S FAULT.**

  - `css.slice(0, css.indexOf('@media'))` is **not** "the rules that apply
    at every width". Atlas has two media queries, so a rule written between
    them is unconditional and invisible to that. A mutant put the margin
    grid exactly there — a two-column page on a 360px screen — and the suite
    passed. There is now a `baseRules()` that cuts every `@media` block out.
  - matching `font-size:16px` anywhere in a declaration block proves
    nothing: a mutant APPENDED `font-size:14px` and the match still found
    the 16px. *A declaration that is present is not a declaration that
    applies.* The test now reads every `font-size` in the rule and checks
    the last.

**`set-6` HAS NO PHOTOGRAPHS FOR ANY TRADE.** `available()` falls back to
the automatic pick, which the suite pins — and the test says out loud what
would make it wrong, so it reports the day Edwin fills one rather than
quietly describing a world that has changed.

**`deploy.sh` WAS EDITED** (`test-local-options-atlas.js` added to
`NODE_SUITES`), so the executable bit is gone: `chmod +x deploy.sh &&
./deploy.sh`.

**NEXT:** Orchard, then Forge.

### QUARRY — the first of the five, built and dormant

**17 November.** Edwin: *"build the 5 new layouts"*, then *"start with this
one: Quarry"*. One at a time, each complete — chrome, pages, stylesheet,
prompt, registrations and a suite — the way Anvil is built. Five at once
would have been 7,500 lines nobody could verify.

`test-local-options-quarry.js` — **83 passed**, 20 mutants, all killed.
Every other suite still green except the three that fail here only because
my copy of the repo is partial.

**WHAT MAKES IT A FOURTH DESIGN RATHER THAN A RECOLOUR**

  - **the order** — the H1 comes BEFORE the photograph. All three others put
    a picture at or above it. This is the inversion the whole structure is
    built on, and the suite asserts it BY POSITION: a refactor that moved
    the picture back up would still render, still pass every shared test,
    and quietly make this Anvil in a light palette.
  - **the index** — a sticky column of service names beside the blurbs. The
    other three are three answers to *how should six services be listed*;
    this is a different question.
  - **mobile first** — the first of the four written with `min-width`
    queries. The other three are one wide layout with `max-width` rules
    subtracting from it, so each DESCRIBES the phone as an exception.
  - **the hours** — the week split where people split it, weekdays against
    the weekend, beside the prose rather than under it.
  - **the voice** — the symptom first. Every page opens on what the reader
    can see, hear or smell before the work is named. Title leads with the
    PROBLEM (Ledger name, Beacon work, Anvil place); the description names
    no service at all.
  - **square, stone and moss** — no radius variable, 2px ink rules, labels
    in 11px uppercase.

**A HOLE THE DESIGN-MAPPING WORK LEFT OPEN, FOUND WHILE REGISTERING IT.**
The mapping above filters the DROPDOWN, on the server, which is protection
against a confused customer. It is not protection against a posted field.

    FILTERING A DROPDOWN IS NOT VALIDATING A FIELD.
    THE LIST THE FORM DREW IS NOT THE LIST THE SERVER WAS SENT.

`design=4` typed into the request built a Quarry site in `localoptions` mode
with a photo set that does not exist. `runLocalOptions.js` would not have
refused it — its own guard is about the siteMode, which was perfectly valid
— and `structureFor()` falls back rather than throwing, so nothing
downstream would have complained either. `designFor(id, mode)` and
`buildOptionsFor(id, mode)` now take the mode; the two calls that decide
what gets BUILT pass it, and the logo preview deliberately does not (it
colours a picture, and nothing is built from its answer).

**THE REGISTRY GUARDS ALL FIRED, WHICH IS WHY THEY ARE THERE.** Registering
a fourth structure broke, by design, four assertions in three other suites
and one list in `industries.js` — `structureKeys()` written out rather than
counted, the design-id list, `STRUCTURE_INK`, and the lemon-law profile's
per-voice briefs. Each one forced a decision instead of letting a half-added
layout ship.

**AND ONE OF THEM WAS SUBTLY WRONG.** `test-wordmark-logo.js` asserted every
structure draws on `#ffffff`. Quarry has no plate — its bar is `--qy-raise`,
`#f6f5f1` — so the rule was never "white", it was "a light surface the
letters actually land on". That is Anvil's old bug with the error running
the other way, and quieter: near-white letters on a white card are obviously
wrong, ink mixed for white on `#f6f5f1` is merely slightly off.

**THREE THINGS THE TESTS COULD NOT HAVE FOUND, AND A SCREENSHOT DID.**

  - **the caption.** The seam was captioned with the owner's own sub-line —
    so the same sentence appeared under the H1 and again two inches below
    it, and on a service page the blurb did the same. *A caption that
    restates the line above it is not a caption.* Removed.
  - **the hours split.** A viewport rule cannot tell a full-width box from a
    22rem aside, so at 1440px the service page split a narrow box into two
    columns and every row wrapped three ways. Now a **container query** at
    30rem: *the box is not the page.* A browser without container queries
    gets the single column, which is the phone layout and is correct.
  - **an empty `<p>`** where the contact page has no sub-line.

**AND A COLLISION NOTHING WOULD HAVE FAILED ON.** Quarry's `MAIN_ID` was
`'content'` — Beacon's — for an hour. The skip link and its `<main>` are
both inside one page, so the duplicate lives in two sites that never meet.
*Two layouts sharing an id still work. They just cannot be told apart by a
fragment in a URL, by a scraper, or by a test.* Now `'read'`.

**STILL TRUE OF IT TODAY: NOTHING OFFERS IT.** Design 4 is tagged to
`CF_MODE` — a plain string in `designs.js`, deliberately NOT added to
`seoPresets.MODES`, because `normalizeSiteMode()` would then let it through
pricing, contentModel and jobGenerator, none of which have a branch for it.
*A mode that exists in the table and nowhere else is not a half-finished
mode; it is a job that builds the wrong product.* There is a test in the
Quarry suite whose only job is to be DELETED by whoever makes the mode real.

**`set-4` HAS NO PHOTOGRAPHS.** Edwin is filling set-4 to set-8, four each
plus `alt.json`, per trade. `heroSet()` falls back, so a Quarry site built
today would borrow set-1 — correct for a layout nothing can select, wrong
the moment one can. The mode tag is what stands between those two.

**`deploy.sh` WAS EDITED** (the suite was added to `NODE_SUITES`), so the
executable bit is gone: `chmod +x deploy.sh && ./deploy.sh`.

**NEXT:** Harbor, then Atlas, Orchard, Forge — same shape, one at a time.

### FOR TOMORROW — automated Cloudflare websites, five of them, different shapes

**ASKED FOR 17 November**, at the end of the day the Cloudflare two-step
closed. Edwin, verbatim:

    *"For tomorrow we will work on the prompts and creating another option
    on the sidebar for automated cloudflare websites; the concept would be
    similar to the sites for github but 5 sites with different html
    structure"*

**ANSWERED THE SAME EVENING, AND BOTH ANSWERS MATTER.** Edwin: *"these
automated site have to have the same amount of pages as the github sites. It
would be self-publishing mode."*

So, settled:

  - **ELEVEN PAGES**, the Local Website Options page set — home, six
    services, contact and three legal. Not five pages. The "5" is five
    HTML STRUCTURES to choose between, the way `styleKey` picks one of nine
    themes; it is not a count of pages or of sites.
  - **A SELF-PUBLISHING MODE**, like `localoptions`. Not an ordinary build
    with the Cloudflare destination attached.

**AND THAT SECOND ANSWER IS THE EXPENSIVE ONE.** It is the branch the note
below warns about, chosen deliberately — so the collision has to be designed
rather than avoided.

**WHAT IS ALREADY DECIDED AND CONSTRAINS IT.**

`localoptions` is a **MODE** — it builds its own eleven pages and publishes
ITSELF to GitHub. `cloudflare` is a **DESTINATION** — it publishes whatever
was built, of any mode. The note on Cloudflare's two-step shuffle above sets
this out in full, and the whole of 16–17 November rests on it.

"Automated Cloudflare websites" is asking for a mode AND a destination at
once, and **that combination is currently REFUSED on purpose.**
`utils/jobGenerator.js` returns on a `published` report BEFORE it looks at
`siteTarget`, so a self-publishing mode carrying a Cloudflare address would
go to GitHub and drop the address silently. `applyDraft()` in the wizard
refuses the one path that could reach it.

    SO THE FIRST TECHNICAL QUESTION IS NOT ABOUT TEMPLATES. It is whether
    the new mode publishes ITSELF (like localoptions, a second
    self-publisher) or is an ordinary build with the Cloudflare
    DESTINATION attached (like /cloudflare-sites/new, which already
    works).

**THE ANSWER IS "IT PUBLISHES ITSELF", SO THE WORK IS IN `jobGenerator`.**
Today that function returns on a `published` report before it reads
`siteTarget`. A second self-publisher makes that early return a bug rather
than a shortcut, so it has to learn WHICH host a mode publishes to instead
of assuming there is only one. Two shapes to weigh:

  - the mode carries its own publisher and `jobGenerator` dispatches on the
    mode, which keeps the branch flat but puts a Cloudflare deploy inside
    `utils/` beside `runLocalOptions`;
  - or the mode declares a destination and the existing `createAndPublish`
    is reused, which keeps ONE Cloudflare publish path — the thing the whole
    of 17 November was spent earning — and makes `published` a report about
    a destination rather than about GitHub.

**THE SECOND IS ALMOST CERTAINLY RIGHT**, because it is the only one where
`checkWant()` still runs before the credits are spent. Decide it before
writing any template.

And `applyDraft`'s refusal has to become a RULE rather than a block: it
currently refuses any `LOCKED_AWAY` mode on a page with a destination, which
would refuse this new mode on its own page.

**THE PAGE SET IS ELEVEN, SO THE PRICE IS ALREADY DERIVED.**
`utils/pricing.js` prices Local Website Options as parity with the lead site
— `LEAD_BASE 200 + 6 x SERVICE_PAGE 100` — explicitly NOT a flat 800. A
second eleven-page mode either shares that derivation or states why it does
not, and the comment in pricing.js is the one to read first. It has already
caught one note in this file quoting the wrong number.

**THE ROW ITSELF IS THE EASY PART** and the shape is already set by
yesterday: a BUILD row under WEBSITES carrying the verb, a route serving
`renderWizard({ ... })`, and — if it keeps its own list — a MANAGE row
beside My Cloudflare Websites. `utils/appHeader.js` and the five `NAV_*`
names in `utils/pageTitle.js` are the only two files that touch.

**AND THE PROMPTS ARE THE OTHER HALF OF THE SAME SENTENCE**, which is
probably not a coincidence: five different HTML structures want five
different kinds of copy — and with the page count now fixed at eleven, the
copy is the only thing left that can differ between them beyond layout. See the entry directly below — it has been open
since 14 November and its first instruction is to ask Edwin what he dislikes
about what the generator writes now, rather than to start rewriting.

### FOR TOMORROW — the home page prompts for Rank Fast

**ASKED FOR 14 November**, at the end of the day the nav dropdown was fixed
across all eight designs. Edwin: *"For tomorrow I want to update the prompts
for the home page content for Rank Fast mode."*

**NOT STARTED, AND NOT SCOPED.** Nothing was investigated — which prompt
file, which sections of the home page, or what is wrong with the current
output. Start by asking him what he does not like about what it writes now,
because "update the prompts" could mean the headline, the four body
sections, the service card lines, or all of it.

**ONE THING TO CHECK FIRST.** There is an older entry in this file — PROMPT
AND QUALITY-RULE WORK, 4 October — that says plainly: *"do not build the
rules-prompt yet. I will have a whole day to go over prompts again. Add it
to the list."* Find out whether this is that day, or a smaller change. The
evidence gathered then is still in that section and should not be
re-gathered.

### ~~FOR TOMORROW~~ CLOSED 14 November 2026 — the SERVICES dropdown runs off the screen

**DONE ACROSS ALL NINE DESIGNS.** `buildNavMenu.js` was never touched — the
markup was right and every fix was CSS.

**THIS PARAGRAPH SAID "style8.css only … 8 tests" FOR A DAY AFTER IT STOPPED
BEING TRUE.** It was written the hour the first fix landed, and then Edwin
asked for style7, style6, style5, style4, style3, style2 and style one at a
time, and style9 and the rebuilt style5 followed. Lower down this same entry
already said "all eight: 32 tests", so the entry contradicted itself — and
the stale half was the half at the top, where anyone would stop reading.

    A CLOSING NOTE WRITTEN WHILE THE WORK IS STILL MOVING DATES FASTER
    THAN THE WORK DOES.

As of 15 November: `test-nav-dropdown.js` is **39 tests** over nine designs,
in NODE_SUITES, every fix with a mutant proving the test bites. It keys on
three per-design lists rather than treating the designs alike —

    CAPPED               all nine: the menu is capped and scrolls at 992+
    MARGIN_SCOPED        style, style4, style5, style7, style8, style9
    LIGHT_HEADER         style8: dark items, so the panel must not be dark
    DARK_BAR_LIGHT_PANEL style5, style9: white items, so it must not be white

— because the designs differ and a list that pretends otherwise either fails
on the innocent or guards nobody. The last two exist because the SAME bug
arrived twice from opposite sides: style8 turned its header white and its
items went dark onto a dark panel; style9 turned its header back to blue and
its items went white onto the white panel style8 had left behind.

1. **The items were invisible, and had been live for a day.** style8's header
   went white on 13 November, so `.nav-link` went dark — and buildNavMenu
   writes dropdown entries as `class="dropdown-item nav-link"`, so they took
   the dark colour while their panel stayed `var(--navy)`. Measured
   background `rgb(10, 31, 82)`, measured text `rgb(10, 31, 82)`. The panel
   is white now, which also fixes the phone, where the collapsed menu had
   become white the same day.

2. **Every item overflowed its panel by 21px.** `.nav-link` takes
   `margin: 0 22px` at 992px and up — the air between ABOUT US and SERVICES
   along the bar — and dropdown entries took 44px of it inside a 250px item.
   Zeroed inside the menu.

3. **The list ran off the bottom**, which is what this note was about:
   `max-height: calc(100vh - 90px); overflow-y: auto` **inside the 992px
   block only**. Below it the menu is `position: static` in the collapsed
   panel, so the page scrolls and a cap there would be worse than the
   problem. Verified by measuring all three widths.

**THE OPTION NOT TAKEN.** Two columns and "cap the list + View all" are still
the alternatives if MAX_SERVICES ever rises much past 20. The cap is
viewport-relative so it keeps working; it just gets a longer scroll.

**style7 HAD THE SAME TWO, AND HAD THEM FIRST.** Edwin spotted it the same
day. style8 is a copy of style7, so bugs 2 and 3 were inherited rather than
introduced — only bug 1 was new. Both fixed in `style7.css` as well, and the
suite now runs those two checks against both designs. The colour check does
NOT run on style7: its header is transparent over a photograph, its links are
white and its panel is navy, which is correct and must not be "made
consistent".

**style6 TOO — Edwin asked for it on 14 November**, which is the "unless
asked otherwise" the DO NOT TOUCH note allows for. It needed ONE of the two,
not both: `max-height: calc(100vh - 70px); overflow-y: auto`, inside its
single 992px block. Its items measured **0px** of overflow, because
`.navbar-nav li a` gives them 10px a side rather than 22px — so the margin
rule style7 and style8 needed was NOT added there.

**70px, not 90px.** style6's header is 70px with its menu starting at y=44;
style7 and style8 are 90px starting at 65. Copying their number would have
left this one 21px lower than intended. The subtrahend is measured per
design, and the suite checks the shape of the value (`vh`) rather than a
shared constant.

**Nothing else in style6.css was touched** — no colours, no spacing, no
layout. The only visible change is that a menu of more than ~12 services now
stops at the bottom of the window and scrolls instead of running past it.

**style5 TOO — asked for on 14 November.** Cap only, `calc(100vh - 72px)`;
its items measured 0px of overflow and its blue-on-white entries (#0a65fc on
#fff) measure 4.91:1, so neither of the other two fixes applied. Nothing else
in `style5.css` changed — verified by removing the inserted block and
reproducing the original byte-for-byte.

**THE SUBTRAHEND IS DIFFERENT IN ALL THREE SO FAR:** 72 for style5, 70 for
style6, 90 for style7 and style8. Each is `menuTop + 25` measured on that
design's own header. Do not copy one into the next.

**style4 TOO — asked for on 14 November.** It needed BOTH fixes, unlike
style5 and style6: cap at `calc(100vh - 80px)`, and the margin zeroing,
because its items overflowed by 9px.

**THE OBVIOUS SUSPECT WAS THE WRONG ONE, AND I PUT THE FIX IN THE WRONG
BLOCK FIRST.** `.dropdown .dropdown-menu li a` in the **1250px** block pins
the anchor to `width: 200px`, which looks like the cause of a 200px anchor
overflowing a 200px item — so the fix went there. Measuring across the
breakpoints showed the overflow is **9px at 1024, 1100, 1249, 1250 and 1435
alike**: the anchor is 158px below 1250 and 200px above it, and the 10px
margin overflows either way. The fix belongs in the **992** block; in the
1250 block it would have left 1024-1249 still clipped. The suite caught the
misplacement, and there is now a mutant for exactly it.

**style3 TOO — asked for on 14 November, and it was the worst of the eight.**
1338px of menu with 593px below the fold at 1435x800; nearly half the list
was unreachable. Cap only, `calc(100vh - 80px)` — its items measured 0px of
overflow and their margin is already 0, so neither of the other two fixes
applied. Additions only, 33 lines, nothing removed.

**80px here AND in style4, which is a coincidence rather than a shared
constant.** Both menus happen to start at y=55. style5 is 72, style6 70,
style7 and style8 90. The rule is `menuTop + 25`, measured per design.

**style2 TOO — asked for on 14 November, AND IT WAS NEARLY MISSED.**

The sweep that found the other designs opened each menu by adding
Bootstrap's `.show` class. style2 ignores it: `.dropdown .dropdown-menu` is
`display: none` and only `.dropdown:hover` reveals it. The probe therefore
measured a 0px menu, and the table here recorded *"its menu does not open
this way at all"* — which was true, and read as **not affected**.

    A MEASUREMENT THAT CANNOT SEE A THING IS NOT EVIDENCE THE THING IS FINE.

A real hover shows **1104px tall, 357px below the fold** at 1435x800 and
457px at 1280x700. Cap only, `calc(100vh - 78px)`, placed on the
`.dropdown:hover` rule rather than the base one — that is where the menu
becomes `position: absolute` and starts floating. Below 992px the base rule
leaves it `position: relative` on hover, in flow, where the page scrolls.
Additions only, 33 lines.

### ALL EIGHT DESIGNS ARE DONE — 14 November

`style.css` was the last, and needed both fixes: cap at
`calc(100vh - 80px)`, and the margin zeroing, because its items overflowed
by 14px. Additions only, 50 lines.

**THE WHOLE SET, FOR WHOEVER TOUCHES THIS NEXT.**

The cap's subtrahend is `menuTop + 25`, measured on each design's own
header. It is NOT a shared constant and must not be tidied into one:

| design | cap | menu was | below the fold | also needed the margin fix |
|---|---|---|---|---|
| style  | 100vh - 80 |  861px | 116px | yes, 14px over |
| style2 | 100vh - 78 | 1104px | 357px | no |
| style3 | 100vh - 80 | 1338px | **593px** | no |
| style4 | 100vh - 80 | 1024px | 279px | yes, 9px over |
| style5 | 100vh - 72 | 1144px | 391px | no |
| style6 | 100vh - 70 | 1144px | 388px | no |
| style7 | 100vh - 90 |  926px | 192px | yes, 21px over |
| style8 | 100vh - 90 |  926px | 192px | yes, 21px over |

**THE MARGIN BUG IS ONE BUG WITH THREE NUMBERS.** `.nav-link` gets a side
margin for the horizontal bar; buildNavMenu writes dropdown entries as
`dropdown-item nav-link`, so a vertical list with no room for it takes it
anyway. The overflow is always one pixel less than the margin, because the
panel shrink-wraps the item and only the right-hand margin escapes:

    style   15px a side  ->  14px over
    style4  10px a side  ->   9px over
    style7  22px a side  ->  21px over
    style8  22px a side  ->  21px over

**WHAT WAS CHECKED AND LEFT ALONE.** Only style8 had the invisible-items
bug. style2-style6's colours, style7's navy panel and style5's blue entries
(4.91:1) were all measured and are fine. No colours were changed in any
design but style8.

`test-nav-dropdown.js` covers all nine: 39 tests, and every fix has a
mutant proving the test bites.

Same cause, same fix, and each needs its OWN subtrahend measured — do not
copy 70px or 90px. **THIS SAID "NOT DONE, AND DELIBERATELY SO" AND IS NOW
DONE.** The reasoning was sound: `style2.css`–`style5.css` are on the DO NOT
TOUCH list above and `style.css` is treated the same way, so it was Edwin's
call. He made it, one design at a time, on 14 November — style7, then
style6, style5, style4, style3, style2 and style — and every change was
reported plainly as it was made.

**THE SUBTRAHENDS, READ OUT OF THE NINE STYLESHEETS ON 15 NOVEMBER** — not
recalled, because the first version of this table was written from memory
and had four of the nine wrong:

    style  80   style2 78   style3 80   style4 80   style5 90
    style6 70   style7 90   style8 90   style9 90

Each is `calc(100vh - Npx)` and each N is that design's own `menuTop + 25`,
measured in a real render. None was copied from another.

**style5 IS 90 BECAUSE style5 IS style9.** Its stylesheet was replaced with
a copy on 15 November; the 80 it had belonged to the design that used to be
there. A number in a note does not follow a file that gets overwritten.

**WHAT WAS CHECKED AND IS FINE:** none of the six has the invisible-text
bug. A first pass read `getComputedStyle(menu).backgroundColor` and reported
style6 as white-on-white; walking up to the actually-painted surface showed
`rgb(18, 35, 48)` behind white text. The alarm was the measurement, not the
stylesheet.

The original note follows, kept for the history and NOT as a live item.

---

**ORIGINAL ENTRY — the SERVICES dropdown runs off the screen (CLOSED, see
above).** Its heading used to be a live `### FOR TOMORROW`, which is how it
came to be read as outstanding work on 15 November, a day after it was
finished. A closed item that keeps an open item's heading is a closed item
nobody can tell is closed.

**ASKED FOR TWICE AND WRITTEN DOWN LATE.** Edwin raised it on 7 November
(*"reminde me tomorrow that we need to work on the nav dropdown"*, then
*"What i meant is to add it to the list of things to do tomorrow"*) and again
on 13 November. Until now it lived only in session summaries — the exact
failure the Design 6 note below describes.

**What it is.** The SERVICES menu in the generated sites' header opens as a
single `<ul class="dropdown-menu">` with one `<li>` per service page. With
enough services the list is taller than the viewport and the bottom entries
are unreachable — they are below the fold with nothing to scroll.

**How many it can be.** `MAX_SERVICES = 20` in `utils/suggestServices.js`, so
twenty is the realistic worst case, not a hypothetical one. LOCATIONS is built
the same way a few lines further down and has the same exposure.

**Where it lives.** `utils/buildNavMenu.js`, the `pagesArr.length > 1` branch
around line 70. That file builds the nav for ALL EIGHT designs and
`sectionRendererPhp.js` mirrors it for the WordPress export — so a markup
change has to work everywhere or not happen there at all.

**NOTHING CAPS IT TODAY, AND THAT WAS CHECKED RATHER THAN ASSUMED.** All eight
theme stylesheets carry 9–13 rules mentioning `.dropdown-menu`; none of them
sets `max-height`. (style7 and style8 do contain `max-height`, but on the logo
and the hero media, not the menu.)

**The three options, still Edwin's call — do not pick one for him:**

- **`max-height` + `overflow-y: auto`.** One rule per theme, or one shared
  rule. Keeps every service reachable. A scrollbar inside a nav menu is the
  cost.
- **Two columns above some width.** Uses the horizontal room a wide header
  already has. More CSS, and it needs a sensible one-column fallback.
- **Cap the list and add a "View all services" link.** The only option that
  changes `buildNavMenu.js` and therefore the PHP export too.

**The first is the smallest change and the only one that touches no
JavaScript.** It is also the only one that cannot drop a service from the
menu, which matters because those pages are the point of the build.

### ~~FOR TOMORROW~~ CLOSED 15 November 2026 — Design 6's trust tick

**DONE.** Edwin asked for it on 15 November — *"do this: Design 6's trust
tick"* — and `--trust-bg` in `src/css/themes/style6.css` went from `#ee5519`
to `#d6440c`. White on it measures 4.48:1, up from 3.53:1; both figures below
were re-measured against the live file before the edit and both were right.
The old value is kept in the comment beside the new one.

**IT WAS A TASTE CALL AND IT CLOSED AS ONE.** Nothing was failing — see
below. The entry stayed open for forty-one days because the change was his to
make, not because anything was broken.

---

The original entry, kept:


**WRITTEN DOWN 5 OCTOBER, having lived only in conversation until now.** It
had been carried from session to session in summaries and was never in this
file, which is how a thing quietly disappears.

**What it is.** The About page's trust list — "Licensed, insured and bonded" —
renders each point as a white tick in a coloured circle. Most themes use
green; `style6.css` overrides `--trust-bg` to the theme's own orange
`#ee5519`. White on that is **3.53:1**, against 5.07:1 for the green and
6.33:1 for style4's red.

**IT IS NOT AN ACCESSIBILITY FAILURE, AND I DESCRIBED IT AS ONE FOR DAYS.**
The CSS says so itself, three lines below the colour, and I had repeated
"fails AA" without re-reading it:

> *"The tick is a 2px glyph and not text, so no WCAG rule is broken — but it
> is thinner than elsewhere."*

Contrast rules cover text and meaningful graphics. A decorative tick beside a
label that already states the fact is neither. Nothing fails. It simply looks
**lighter on Design 6 than on the other themes**, most visibly over a
photograph.

**The change, if Edwin wants it:** `--trust-bg: #d6440c` in
`src/css/themes/style6.css` — the same orange a shade deeper, 4.48:1. One
line.

**ASK BEFORE TOUCHING IT.** `style6.css` is on the hand-styled list: Edwin
styled these by hand on 10 September and they are deliberate aesthetic
choices. He lifted the hard do-not-touch rule on 24 September to "change what
the work needs, and say plainly that you changed how a page looks" — which is
permission to edit and report, not permission to restyle on a hunch. This is a
hunch about taste, so it is his call.

**ALSO STILL UNWRITTEN: the geo-relevant interlink idea.** Discussed across
several sessions, never captured anywhere, and the only remaining item in this
project that exists purely in conversation. Capture it before it is lost.

### PROMPT AND QUALITY-RULE WORK — Edwin's own day, 4 October

**DO NOT BUILD ANY OF THIS WITHOUT HIM.** His words: *"do not build the
rules-prompt yet. I will have a whole day to go over prompts again. Add it to
the list."* Everything below was found by reading the production log and two
live pages on 4 October. It is evidence for that day, not a work queue.

**1. `howto-title` and `guide-title` are trade-site rules applied to blogs.**
Their stated reasons are *"teaches the reader not to call"* and *"competes
with the service page"*. **A pillar blog has no service page and nobody to
call.** `howto-title` failed posts on 3 and 4 October. For a hub article whose
whole job is answering a question, a how-to title may be the right title.
Likely fix: skip both when `isPillar`.

**2. `guide-title`'s regex has a hole.** `/\b(ultimate|complete|definitive)
guide\b/i` needs the two words adjacent. The live title **"What Information Do
You Need for a Loan Application? A Complete Preparation Guide"** has one word
between them and sails through — and it is exactly the shape the rule exists
to catch. Separate from #1: the hole is real on the trade sites where the rule
does apply.

**3. NOTHING CHECKS HOW LONG A TITLE IS.** That live title is **81
characters**; Google shows about 55–60, so it displays cut mid-word. The
description has a 155-character warning and the title has no rule at all —
**and this is the precise harm 0.19.0 was built to prevent.** The note for
that release says the domain "eats characters off the end of a headline
written to fit". Nothing ever made sure the headline fits.

**4. "whether you" is the model obeying its instructions.** Six occurrences in
the log, the most common failure there is. `SYSTEM_BLOG` forbids it as an
OPENING; `qualityCheck` matches it ANYWHERE. The model does not open with it,
uses it mid-paragraph, and is failed for following the rule it was given.
**The instruction and the check disagree about scope.** One has to move.

**5. AND THAT IS A SYMPTOM.** The prompt's forbidden-phrase list and
`qualityCheck`'s `FILLER` array are **two hand-maintained lists in two files
that must agree, and do not.** The prompt is missing at least: *in the world
of · in this fast-paced · look no further · all in all · latest advances ·
take it to the next level · elevate your · research has shown · call us
today*. Every one is a phrase a post is failed for and the writer was never
told to avoid. The fix that ends the class is to build the prompt's list from
`FILLER` — one source of truth.

**6. THE TARGET PAGE'S QUALIFIER — FIXED 5 OCTOBER, AND THE FINDING WAS
OVERSTATED.** Found on a real campaign: target page
`small-business-loans-for-women`, keyword **"small business loans for
women"**, twelve topics back and **not one mentioned women**.

**EDWIN PUSHED BACK AND HE WAS LARGELY RIGHT.** His argument: silo posts exist
to build topical relevance and pass authority to the pillar; the pillar
already targets the keyword; link equity is identical whether a post says
"women" or not; and those twelve topics — cash flow, term loan vs line of
credit, APR, collateral, underwriting — *are* the topical neighbourhood of
business lending. The rule was also doing its job: chasing the page's own
search is cannibalisation, which is what it exists to stop.

So this was a reasonable behaviour described as a defect. **The one argument
that survived:** the pillar's advantage is the NARROW term. A cluster that
never touches the niche builds authority for the head term, where it probably
cannot win, instead of the niche, where it can. And there was no way to get
even one audience-specific topic, because the word was excluded outright.

**THE FIX, AND IT IS THE RULE NOT THE FORM.** Edwin approved changing the
wording rather than adding a second field — no new box to fill in, nothing new
to store or send. Rule (b) now bans the keyword itself and rewordings of the
same search, says plainly that the audience or qualifier is NOT banned, and
shows both sides:

    banned  "small business loans for women"
    banned  "business loans for female owners"   (reworded)
    fine    "women owned business certification requirements"
    fine    "sba programs for women owned businesses"

Plus a line stopping the opposite failure: *"Most topics will not need the
qualifier at all. The point is that it is available, not that it is
required."* Twelve posts all chasing the audience phrase would compete with
each other and with the page.

**IT MAKES AUDIENCE TOPICS POSSIBLE, NOT GUARANTEED.** The model picks the
mix. A guaranteed split would need a number passed through — not built, and
nobody knows which split performs better anyway.

**NEW SUITE: `test-suggest-prompt.js`, 8 tests, in `deploy.sh`.**
`suggestTopics.js` had **no tests of any kind** — `buildPrompt` and `ANGLES`
were exported and nothing imported them. Every rule in the file that decides
what a whole campaign is about was a sentence nobody checked.

**7 mutations, 6 caught first time.** The survivor: deleting the keyword from
*"the page the business wants to rank for X"* left the suite green, because
the banned-query rule quotes the same words below it. **A keyword that reaches
the model only as a prohibition tells it what to avoid and never what to
support.** Now asserted in its own sentence.

**AND THE FIFTH PROSE-AS-CODE INSTANCE, IN THE SAME HOUR.** A test asserts the
old wording is absent from the prompt. The comment explaining the removal
quoted the old wording, so the test failed on the explanation. The comment was
reworded rather than the test weakened, and it now says why it does not quote
itself.

**7. `suggestTopics.js` HAS NO BLOG VARIANT AT ALL.** Checked: no `isPillar`,
no second prompt, nothing. `writePost` got `SYSTEM_BLOG` on 3 October and
topic suggestion never did, so every campaign still gets:

    Propose N blog topics for a local trade business.

    BUSINESS
      Name: … Trade: … Town: … Services: …

…and a rule saying the town "belongs in at most two titles" — an instruction
to USE the location, not avoid it. On a lending blog with no premises that
produced **"Central Texas Heat Can Turn Utility Bills Into a Cash-Flow Gap"**.

**THE SAME ROOT CAUSE AS 1 AND 2, IN A THIRD PLACE.** Prompts and checks built
for trade sites, applied to content blogs. Worth fixing as one decision rather
than three patches.

**FIXED 5 OCTOBER — see "There was no blog mode".** It was fixed as one
decision, as this paragraph asked. What remains of this finding is items 1 and
2 above, which are quality RULES rather than prompts.

**8. "AT LEAST FOUR OF SIX ANGLES" PERMITS 6 / 3 / 2 / 1.** Raised by Edwin on
5 October, from the first blog-mode campaign he ran — twelve topics for
`small business loans for women` on hilltophomeloans.net, with blog mode live.

His question was *"why do the topics look far from the keyword?"*, and the
answer is that distance is the design: a post chasing the page's own search
cannibalises the page it exists to feed. Lexically far, semantically close —
every one of the twelve was about business borrowing. **That part is working.**

The real weakness is the SHAPE of the spread. Counted by angle:

| angle | topics |
|---|---|
| a symptom they can see right now | 6 |
| a decision they are stuck on | 3 |
| a well-meant mistake | 2 |
| what actually happens | 1 |
| where the money goes | 0 |

Six of twelve were one construction: *a cost appeared — vehicle, equipment,
hiring, build-out, franchise fees, supplier deposit — and you need money.*
Each is a fine post. Twelve of them across a year read as a template.

**THE RULE PASSED.** Four of six angles were used, which is all it asks. A
minimum count says nothing about balance, and the model satisfies it in the
cheapest way available — repeat the easiest angle, touch three others once.

Likely fix: a cap as well as a floor. *No more than a third of the topics may
use the same angle.* That is one sentence in the prompt and one assertion over
the returned set in `checkTopicSet()` — which already counts repeated opening
words and repeated phrases, so it is the right home for it.

**NOT BUILT. It is a judgement call about how hard to constrain the model**,
and over-constraining produces worse topics than a lopsided spread does.
Edwin's day.

**Two things the checker caught on that same campaign, correctly, before a
credit was spent:** a 0.60 query overlap between "business loan for vehicle
repair" and "business loan for equipment repair", and three titles beginning
with "A". The first would have **refused the plan**, not merely warned —
`queryConflicts()` uses the same comparison at the same threshold, and
`/api/blog/plan` returns 400 on any conflict. Worth knowing that the topic
screen's amber warnings are not all advisory.

**What is NOT a problem, measured rather than assumed:**

- **Vagueness is solved.** Densities were 0.37–0.95 and failing through late
  September; since `SYSTEM_BLOG` shipped on 3 October they read 1.81, 6.84,
  9.81. Leave it alone.
- **The rewrite machinery has never once fired.** No `blog.post.rewriting`
  line exists in the whole log. `links-crowded`, `short`, `money-link`,
  `next-link` and `prev-link` have never failed in production. Link placement
  and post length are solid.

### Watched a campaign reach `active` — 4 October, CLOSED

**The oldest open item in this file, and it had been working the whole time.**
`log.info` goes to pino, and in production pino writes to `logs/app.log` —
**not to stdout**, so none of it appears in `pm2 logs`. I sent Edwin to watch
pm2, where the only blog lines are the `console.log` usage dumps. **The events
this app carefully logs are invisible in the place an operator naturally
looks**, and a batch that had died would have looked exactly the same: nothing.

    grep blog.batch /home/ubuntu/app/logs/app.log | tail -5

Five batches, **42 posts, 0 failed**, 75 credits each, back to 2 October —
including one of 23. `stoppedForCredits: false` every time. The status write
sits immediately above that log line, so the line appearing means `active` was
set.

**Also confirmed live on hilltophomeloans.net, a Kadence site:**

- `wp-sitemap.xml` **4 entries → 2**. `IE_Hygiene` ran, and `owns_whole_site()`
  answered correctly with the setting untouched on Automatic
- **`/author/<username>/` redirects to the home page**
- Home page `<title>` is the pillar's own headline, no domain; description
  present. Same on a post. **0.19.0 confirmed on both a page and a post, on a
  theme that knows nothing about the plugin**

Edwin had already deleted "Hello world!" and "Sample Page" by hand some time
ago, so the ownership check was never tested against them on this site.

**The ring links are real anchors.** Edwin clicked every one of them and each
went where it should. Placeholder activation works end to end: a `{{next}}`
token written weeks before its target existed becomes an `<a>` the moment that
post publishes.

**So every one of the six checks passed, on a Kadence site.** Sitemap trimmed,
author archive redirected, title and description on both a page and a post,
ring links live, and slugs cut at a word boundary. **Nothing in this stack is
unobserved any more.**

### The slug fix dropped a word it did not need to — 4 October, same day it shipped

**Found by reading a slug this morning's fix had just produced on the live
site.** Not by a test, and the test written this morning passes on it.

    title   Benefits of Paying Off a Loan Early—and When It May Not Make Financial Sense
    clean   …-may-not-make-financial-sense     (76)
    cut@70  …-may-not-make-financial           (70, and clean[70] is '-')
    got     …-may-not-make                     (60)

"financial" **fitted exactly**. The character after the cut was the separator,
so nothing was broken — and the trim ran anyway and deleted it. The code could
not tell *"the cut landed mid-word"* from *"the cut landed on the join"*. One
character of lookahead settles it.

**WHY THE MORNING'S TEST MISSED IT, and this is the keeper.** That test asserts
the slug is a MAXIMAL prefix: put the next word back and it must overflow.
This slug satisfied that and was still wrong. **"Could a word be added?" and
"was a word removed that did not need removing?" are not the same question**,
and a maximality test only asks the first.

Two mutations caught: removing the check, and `charAt(SLUG_MAX - 1)`.
`test-blog-plan.js` 30 → **31**.

### A backtick killed every theme, and the fix did not land — 4 October

Two faults an hour apart, both mine, and the second is the more useful one.

#### ONE BACKTICK, AND THE WHOLE GENERATOR WAS DEAD

Every file in `utils/wpThemeBuilder/generators/` is **one enormous JavaScript
template literal**. A comment added to `functionsPhp.js` wrote `` `noindex` ``
and `` `users` `` in backticks, the way one writes Markdown. Each backtick
**closed the string**, and the PHP after it became JavaScript:

    SyntaxError: Unexpected identifier 'noindex'

Not the feature — **the file**, and with it every theme the app can export.
Caught by `deploy.sh`, which refused to push. The gate did its job.

**HOW IT GOT PAST A GREEN SUITE, which is the part worth keeping.**
`test-pillar-plugin.php` asserted the new filter existed by reading
`functionsPhp.js` with `file_get_contents` and searching for a string. **A
STRING SEARCH FINDS TEXT IN A FILE THAT CANNOT BE PARSED.** It passes on
gibberish containing the right words. Fifth time this project has had a check
that reads source as text and believes it has verified behaviour.

`test-wp-canonical.js` *does* `require()` the module and *did* catch it — on
the machine running `deploy.sh` and nowhere else. It pulls in `./buildSitemap`
and a chain of others, so anywhere one of them is missing it dies first and
reports a module-not-found that reads like a setup problem rather than a
defect. **The coverage existed and could not be run where the edit was made.**

New `test-generators-parse.js`: `require()`s every file in `generators/` and
`wpHelpers/` and **nothing else**, so it runs anywhere node does, in about a
second. First in `deploy.sh`'s list. Deliberately excludes `buildFromModel.js`
and the other orchestrators — their dependency chains are the exact fault it
exists to remove. Proved by mutation twice: the original backtick, and a fresh
one dropped into `pageTemplatesPhp.js`.

**A FILE VERIFIED BY READING IT AS TEXT HAS NOT BEEN VERIFIED.**
`node --check` takes a second and answers the only question that matters first.

#### THE SECOND CHECK I WROTE WAS WRONG, AND IT FAILED ON CORRECT CODE

It flagged any backtick on a line starting with `*`. True of a docblock
**inside** the literal, false of one **outside** it — and these files all have
ordinary JavaScript docblocks above the literal where a backtick is fine. It
failed immediately on `pageTemplatesPhp.js:164`, which quotes
`post-thumbnails` in a comment and parses perfectly.

**A TEST THAT FAILS ON CORRECT CODE IS WORSE THAN NO TEST.** The next person
makes it pass, and the only way to pass that one was to delete a backtick from
a comment that was never wrong. Deleted, with a note in the file saying why
and not to re-add it.

And it was the same mistake as the bug: **I wrote the rule against the six
generator files in my working copy and it passed. The real machine has
sixteen, and one of them is the counter-example. ASSERTING OVER FILES YOU
CANNOT SEE IS GUESSING.**

#### A COMMIT THAT REPORTS SUCCESS IS NOT PROOF THE BYTES LANDED

The fix was written, tested, committed — and the tool reported it written
while **the old file was still on the Mac**. Edwin ran `deploy.sh` twice more
against code that had already been fixed here, and asked "what's going on?"
while I was explaining a fix he did not have.

Reading it back settled it in one call: 5,258 bytes on disk against 5,618
staged. Re-committed, re-read, identical, green.

**The galling part: the batch of six files after the power cut WAS verified
this way — every one pulled back and compared byte-for-byte. The single-file
follow-up was not, because it was small.** The verification was treated as
ceremony for a big delivery rather than as the thing that answers the
question.

**So: after committing anything that is about to be run, stage it back and
`cmp` it.** It costs one call. The alternative is debugging a file that does
not exist on the machine reporting the error.

### Editing the title and description, and taking precedence — 4 October, plugin 0.21.0

**INSTALLED AND CONFIRMED LIVE, 4 October.** Edwin opened a published post,
edited the title in the new box, saved, and the change appeared on the live
page. Plugin only; no server change.

**WHAT IS STILL ONLY COVERED BY TESTS: the precedence half.** Edwin runs no
SEO plugin, so the four vendor filters have never fired on a real site. The
hook names were read from the vendors' documentation and are asserted by a
test, but nothing has yet proved that Yoast or Rank Math actually calls them
in a live install. **The first customer with Yoast is the first real run of
that path** — worth checking deliberately rather than discovering.

#### THE GAP: THEY COULD NOT BE EDITED AT ALL

The plugin has written a title and description onto every post since 0.12.0
and 0.19.0 finally put them on the page. Three ways to change them existed and
**none of them covered the sites Edwin is actually building:**

- generated theme — its own metabox. Not Kadence.
- Yoast or Rank Math — their box, which the publisher pre-filled. Not a site
  without an SEO plugin.
- Custom Fields — **no.** `_ie_meta_title` begins with an underscore, so
  WordPress treats it as protected meta and hides it from that panel.

So on every blog he is building, the text went on the page and stayed there.
It mattered within the hour: a live title came in at **81 characters**, Google
shows about 60, and there was no way to shorten it.

#### FEED THE OTHER PLUGIN, DO NOT RACE IT

Edwin's requirement: ours wins on the posts this plugin wrote, and nothing
else changes. The naive version prints our tags alongside Yoast's, which gives
the page **two `<title>` tags and two descriptions**, with the winner decided
by plugin activation order — a bug that surfaces months later when somebody
reorders their plugins.

`IE_SEO` now returns our value through the plugins' **own output filters**, so
the page still has exactly one of each tag, rendered by whatever is installed,
containing our text. No priority war, nothing to suppress.

    wpseo_title · wpseo_metadesc                              (Yoast)
    rank_math/frontend/title · rank_math/frontend/description  (Rank Math)

**ALL FOUR READ FROM THE VENDORS' DOCUMENTATION, NOT FROM MEMORY**, and a test
asserts the spellings. **A misspelled filter name does not error — it never
fires**, the feature ships doing nothing, and every direct-call test still
passes because none of them goes through WordPress.

**SEOPress and AIOSEO were not fed in 0.21.0** — their filter names were
unverified, and an unverified hook name is a feature that silently does
nothing. **Closed in 0.23.0, below.**

### A VERIFICATION COMMAND IS CODE TOO — 5 October

Cost two round trips with Edwin and a deploy cycle, and nothing was ever wrong.

Checking whether the slug boundary fix had reached the server, I gave him:

    grep -c "charAt( SLUG_MAX )" /home/ubuntu/app/utils/blog/planCampaign.js

It answered **0**, and 0 was taken as "the fix is not there". The file says:

    if ('-' === clean.charAt(SLUG_MAX)) {

**The pattern was written in PHP spacing for a JavaScript file.** Two spaces
that do not exist. Nearly every file read that day was PHP, and the habit came
along to a `.js` file without being noticed.

**A GREP THAT MATCHES NOTHING AND A THING THAT IS NOT THERE PRODUCE THE SAME
OUTPUT.** `0` is not evidence of absence; it is evidence that the pattern did
not match, and those are only the same claim when the pattern is right.

#### THE DEPLOY OUTPUT HAD ALREADY ANSWERED IT

    building file list ... done
    ./
    CLAUDE.md
    package-lock.json

rsync sent **two files**. `planCampaign.js` was not among them *because the
server's copy was already identical* — which is the proof the fix had shipped.
I read a file's absence from the transfer list as the file being missing, when
it meant the opposite.

**Evidence that contradicts a check is worth more than the check.** Having
written the check, I went looking for reasons it might be right — the rsync
excludes, a failed commit — rather than asking first whether the check itself
was sound.

#### HOW TO NOT DO IT AGAIN

- **Grep for the shortest distinctive token**, not a formatted expression.
  `grep -n charAt` would have answered correctly the first time and is shorter
  to type.
- **Match the language's spacing**, or avoid spacing entirely. PHP here writes
  `foo( $bar )`; JavaScript writes `foo(bar)`. A pattern carried between them
  silently fails.
- **A check that returns a negative deserves one confirming run** by a
  different route before anything is concluded from it. Behaviour is the best
  route: calling `slugify()` on the known title took one line and settled it.

### All four SEO plugins now fed — 5 October, plugin 0.23.0

**INSTALLED 5 October. Plugin only.** Never exercised on a live site and it
cannot be from here: it only does anything when SEOPress or AIOSEO is active,
and Edwin runs no SEO plugin at all. **All four vendor paths — Yoast, Rank
Math, SEOPress, AIOSEO — are covered by tests and by nothing else.** The first
customer with one of them installed is the first real run.

Names read from the vendors' own documentation, not recalled:

    seopress_titles_title · seopress_titles_desc      SEOPress, since 2.7.1
    aioseo_title · aioseo_description                 AIOSEO, one argument each

Four `add_filter` calls onto the same two methods Yoast and Rank Math already
use. Nothing else changed — the ownership check, the empty-value fallback and
the stand-down from printing are all untouched.

**AND IT KILLS AN OLDER OPEN QUESTION BY MAKING IT IRRELEVANT.** The note had
said AIOSEO needed investigating because version 4 moved its data out of post
meta into a table of its own, so `update_post_meta` could not reach it. True —
and it stopped mattering the moment 0.21.0 fed filters instead of writing
fields. **The value is handed over as the plugin is about to print it, so
where it keeps its own copy is not our business.** The investigation was never
needed; the design change removed it.

#### A STALE COMMENT CORRECTED WHILE PASSING

`another_seo_plugin()`'s docblock still said *"IE_Publisher writes to their
meta keys at publish time, so standing down does not mean losing the title."*
**0.21.0 removed those writes.** Leaving that sentence would have been worse
than silence: the next reader would have believed a mechanism that no longer
exists. It now says what is true — stand down from PRINTING, not from winning,
because the vendor filters carry our value instead.

#### THE MUTATION THAT FOUND A DESCRIPTION IN THE TITLE TAG

Wiring `aioseo_title` to `filter_description` **survived every check**. Eight
hooks, all spelled correctly, all present — and one of them answering the
wrong question, which would put the meta description inside the `<title>` tag
on every post on an AIOSEO site.

The test had asserted the names were present and that there were eight of
them. **PRESENCE IS NOT PAIRING.** It now extracts every registration and
asserts the whole hook-to-method map as one value, so a mis-wiring fails on
the row it broke.

**7 mutations, 6 caught first time; the survivor turned into the map test and
now caught.** `test-pillar-plugin.php` 60 → **62**.

#### AND SO THE PUBLISHER STOPPED WRITING THEIR KEYS — A REVERSAL FROM THIS MORNING

0.19.0 wrote our title into Yoast's and Rank Math's fields precisely because
`IE_SEO` stood down and rendered nothing there. **That reasoning died the
moment ours took precedence.** A copy in their box is now a second field the
owner can edit to no effect at all, and **a box that looks like it works and
does not is worse than no box.**

The test that asserted those four keys were written now asserts they are not.
It strips comments first, which matters more than usual here: the comment
replacing those lines names the keys while explaining why they are gone.

**Posts published by 0.19.0 and 0.20.0 keep those rows.** Not deleted on
upgrade — removing somebody's stored data to tidy up is the worse trade. On
such a post Yoast's box shows a value that no longer renders.

#### THE BOX

`IE_Metabox`, on posts and pages carrying `_ie_campaign` and nowhere else.
Title and description, each with a live character count against 60 and 155 —
**the cheapest possible version of the check that was missing when an
81-character title went live, placed in front of the person who can fix it.**
Over the guide colours red; it is a warning, not a limit.

- Writes `_ie_meta_*` **and** the theme-prefixed pair, because a generated
  theme renders from the prefixed one — writing only ours would mean editing
  the box on a generated site changed nothing on the page.
- **An emptied field is DELETED, not stored as `''`.** `IE_SEO` reads `''` as
  "leave the theme's default alone"; stored as an empty string the post would
  render a blank `<title>`. *An empty value is a claim that the value exists.*
- Four refusals before any write: autosave, nonce, capability, ownership. The
  ownership check is **not** redundant with `register()` — a form can be
  submitted against any post id, and the box not being drawn is not the same
  as the write being refused.
- The counter script waits for `DOMContentLoaded`. The elements above it
  happen to be parsed already; relying on that is how 3 October's bug gets
  written a second time.

#### 13 MUTATIONS, 12 CAUGHT FIRST TIME — AND THE SURVIVOR WAS A MASKED CHECK

Deleting the autosave guard changed nothing, because the test supplied
`$_POST = array()` — so the **nonce** check refused the write and the test
went green without the guard it was named after.

**A CHECK MASKED BY THE CHECK ABOVE IT IS NOT BEING TESTED AT ALL.** The test
now supplies a valid nonce and empty fields, which is the only shape where
only the autosave guard stands between an autosave and both values being
erased while the owner types the body. Re-mutated: caught.

`test-pillar-plugin.php` 47 → **60**.

### The archives WordPress invents — 4 October, plugin 0.20.0 + the theme

**NOT YET INSTALLED OR DEPLOYED.** Written and tested; the plugin ZIP needs
rebuilding and `functionsPhp.js` needs a server deploy.

**WHO CAUSED THIS: nobody here.** Since WordPress 5.5 every installation
publishes `/wp-sitemap.xml` with four sections — posts, pages, taxonomies,
users — on every theme and with no plugins at all. The `users` section
publishes `/author/<slug>/`, and on a fresh install that slug is the **login
name of an account that can edit the site**.

Found when Edwin opened his own sitemap on 4 October.

**AND THE GENERATED THEME HAD HALF-FIXED IT FOR MONTHS WITHOUT ANYONE
NOTICING.** `functionsPhp.js` has noindexed author, date and attachment
archives since September — its own comment says *"it publishes the login name
of an account that can edit the site"*, the same conclusion reached again from
scratch today — and it never touched the sitemap. So every generated site has
been telling Google **crawl this URL** in `wp-sitemap.xml` and **do not index
this URL** on the page. Contradictory, and **`noindex` never addressed the
real problem anyway: the sitemap is a public file anyone can open and read.**

#### THE RULE, AND THE TWO THAT WERE WRONG BEFORE IT

Edwin's requirement: touch the sites this system built, never somebody's own.
Two rules were proposed and both were wrong.

- **"the first pillar claimed the home page"** — my suggestion. **TOO NARROW.**
  A pillar campaign that leaves the post archive as the front page is just as
  much a blog built from nothing, and it would have been skipped. Edwin found
  this by describing the case.
- **"a pillar campaign exists"** — Edwin's. **TOO BROAD.** Nothing stops a
  customer running a pillar campaign on a business site they already have, and
  it would then noindex category pages they rank for. Edwin found this one too,
  by asking what would happen to that customer's sitemap — after I had already
  agreed to build it.

**BOTH WERE PROXIES FOR A QUESTION THAT CAN BE ASKED DIRECTLY:**

> Is there anything published on this site that this plugin did not write?

Every post and page the publisher creates carries `_ie_campaign`, so one query
with `NOT EXISTS` and a limit of one answers it. No flag to keep in sync with
reality, no guessing, and it is right in all four cases — empty blog with a
home-page pillar, empty blog with the archive as front page, a customer's site
running a pillar campaign, and a customer's site running an ordinary silo.

**A fresh WordPress's "Hello world!" and "Sample Page" count as somebody
else's, deliberately.** Special-casing them means matching titles or ids that
differ by WordPress version and by language, and getting that wrong means
editing a stranger's sitemap. The plugin stays out until they are deleted —
the first thing anyone does setting up a blog — and the setting covers the
rest. **ERRING TOWARDS DOING NOTHING IS THE POINT:** a site that should have
been tidied and was not has an author archive in its sitemap; a site that
should not have been and was has lost pages it ranked for, and the owner has
no idea why.

#### What it does when it is on

- `users` and `taxonomies` leave `wp-sitemap.xml`
- author, category, tag, date and custom taxonomy archives get
  `noindex, follow` — **follow**, because the links on them point at real
  articles and that crawl path is worth keeping
- `/author/<slug>/` 301s to the home page. **Noindex alone leaves the URL
  answering, and the URL is the problem** — it confirms a username to anyone
  who types it whether or not Google shows the page
- categories are noindexed but **not** redirected: an owner may link one from a
  menu, and noindex keeps it out of search while leaving it usable

**THE BLOG ARCHIVE AND THE FRONT PAGE ARE NEVER TOUCHED.** On a pillar campaign
that did not claim the home page, the post index IS the front page.

#### A SETTING WITH THREE STATES, WHICH IS WHY IT IS A SELECT

`'' | 'on' | 'off'`. **A checkbox cannot say "I have not decided"** — unticked
and never-visited look identical — so the automatic rule could never tell "the
owner turned this off" from "the owner has not been here yet". An empty value
is the absence of a decision; `on` and `off` are decisions, and neither is
overruled by what the site looks like. Anything unrecognised falls back to
automatic, not to whichever branch a stray string happens to reach.

The screen also prints **what the plugin has actually decided**, not just the
preference — otherwise the owner can read the setting and still have no way to
find out what it produced on their site.

#### The theme change is separate and smaller

`functionsPhp.js` drops **`users` only**. The rule it follows: *the sitemap
must not advertise a page this theme tells Google to ignore.* The theme does
not noindex categories, so listing taxonomies is consistent. Nothing about the
theme change depends on the plugin being installed.

#### Tests and mutations

`test-pillar-plugin.php` 28 → **47**. The `get_posts` stub now honours
`meta_query` with `NOT EXISTS` and `posts_per_page` — **eighth instance of a
stub that could not express the failure it was meant to detect**: ignoring
`meta_query` would have made every site look like somebody else's, every test
would have passed, and the feature would never have run once.

`wp_safe_redirect` now **throws** in this suite, as it already does in
`test-admin-tabs.php`. Control does not come back in production either.

**19 mutations run, 17 caught.** Including: the ownership check removed and
inverted, drafts counted as published, pages dropped from the query, the wrong
meta key, the sitemap filter emptying every section, `noindex, follow` becoming
`nofollow`, the redirect firing on categories, `on` and `off` each losing to
the automatic rule, a junk setting treated as `on`, the memo never cleared, and
both theme mutations.

#### The two survivors, and the one that earns its keep anyway

`is_front_page() || is_home()` at the top of `noindex()` **guards nothing
reachable**. WordPress serves the site root as either the posts index or a
static page, so none of `is_author()`, `is_category()`, `is_tag()`,
`is_date()` or `is_tax()` can be true there — the archive list alone already
declines. Deleting the guard changes no behaviour and survives, correctly.

**It stays, and this was measured rather than argued.** The tempting future
edit is to add `is_home()` to the archive list — *"the blog archive is a thin
archive too"* — and on a blog whose archive is the front page that one line is
the worst bug this plugin could ship. Run that edit **with** the guard: 47
pass. Run it **without**: `THE FRONT PAGE IS NEVER NOINDEXED` fails. The guard
turns a fatal edit into a harmless one, and the test proves it.

Second survivor, same shape: the comment above it now says it guards nothing
reachable, rather than implying a defence it does not provide. **Second time
today** — the slug fix had the identical pattern with `lastDash > 0`.

### The title tag and the meta description on any theme — 4 October, plugin 0.19.0, SHIPPED

**The 30 September note below already contained the gap, and nobody read it as
one.** It says the title is written to `<prefix>_page_title` so the generated
theme's filter can find it — which is true, and which also says in passing that
on any other theme nothing finds it at all. It was a fact about the fix, not
written down as a defect, so it sat there for four days. Edwin found it from
live HTML on a Kadence site:

    a post   <title>What Information Do You Need … — hilltophomeloans.net</title>
    the home <title>hilltophomeloans.net</title>
    neither  no <meta name="description"> at all

**IE_Publisher had always WRITTEN the SEO meta. Nothing in the plugin ever PUT
IT ON THE PAGE.** The generated themes do that themselves — they filter
`pre_get_document_title` and print the description in their own `wp_head` — so
on a generated site everything worked and the gap was invisible. Everywhere
else the meta sat in the database, unread, while WordPress's default took over.

New file: `includes/class-ie-seo.php`.

- `pre_get_document_title` at priority 20, returning `_ie_meta_title`
  **verbatim with no site-name suffix.** That is the point: the suffix is
  already shown under the search result and here it eats characters off a
  headline written to fit.
- `wp_head` at priority 1 printing `<meta name="description">` from
  `_ie_meta_description`.
- **Every entry point checks `_ie_campaign` first.** A customer's own pages,
  posts, archives and home page are left exactly as their theme renders them.
- **`get_queried_object_id()`, not `get_the_ID()`.** On a static front page
  `in_the_loop` has not started when `pre_get_document_title` runs, so
  `get_the_ID()` answers false — and the front page was the worse of the two
  bugs, since WordPress titles it with the SITE NAME and the article's own
  headline appeared nowhere.
- **Empty means leave it alone.** Returning `''` would give a blank `<title>`
  rather than WordPress's imperfect-but-present default. **An empty value is a
  claim that the value exists.**
- **It cannot fight a generated theme.** That theme's filter reads the same
  meta key and returns the same string, so whichever runs last the answer is
  identical. No detection, no priority war.
- **It stands down for Yoast, Rank Math, SEOPress and AIOSEO** — checked by
  CONSTANT (`WPSEO_VERSION` and friends), not by plugin file path. A renamed
  folder, a premium build or a must-use install moves the path; the constant
  does not. And `defined()` is only true once that plugin has loaded, which is
  the question being asked.

`IE_Publisher` also now writes `_yoast_wpseo_title` / `rank_math_title` and
`_yoast_wpseo_metadesc` / `rank_math_description` beside the existing keys, so
standing down does not mean discarding the hand-written title — it arrives
through the other plugin, in the field the owner can edit. **Four unread rows
when nobody has those plugins, which beats detecting at publish time, because
the owner may install one next week and the posts are already written.**

**RETROACTIVE, and that is worth knowing before anyone offers to re-publish
anything.** The filters read the meta at page-render time, and those rows
already exist on every post ever published. Upload the ZIP and the live pages
change. No re-publishing, no credits.

`test-pillar-plugin.php` 20 → 28, with `ie_render_title()` / `ie_render_head()`
helpers and stubs for `is_singular()` / `get_queried_object_id()`. **8 of 8
mutations caught**, including dropping the ownership check, firing on archives,
reading `get_the_ID()` instead of the queried object, and the publisher no
longer writing the Yoast key.

### A slug cut mid-word, and a mutation harness that lied — 4 October, server

**Found by reading a live pillar post, which is the thing this file has been
saying should happen since 2 October.** Edwin pasted the body of the home page
and the one link in it pointed at:

    /what-information-do-you-need-for-a-loan-application-a-complete-prepara/

"preparation" became "prepara". `slugify()` in `planCampaign.js` ended with
`.slice(0, 70)` — a hard character cut, no word boundary. That slug is
**exactly 70 characters**, so it was that line and nothing else.

Now: under the limit, returned untouched; over it, cut at 70 and backed up to
the last dash. **Future campaigns only** — a published URL is read back from
WordPress, never rebuilt from the plan, so nothing existing moves and no
redirects are needed.

**`planCampaign.slugify` HAD NO TEST OF ANY KIND.** The two `slugify` hits in
the suite belong to `utils/slugify.js`, a different function with a different
body. `test-blog-plan.js` 25 → **30**, and four of the five new tests cover
behaviour the docblock had been *describing* since September — the apostrophe
rule included, which is the fault the comment was written to stop and which
nothing had ever checked.

#### A HARNESS THAT MISREPORTS IS WORSE THAN NO HARNESS

The first mutation run printed **"all 8 caught"**, with the identical count
`10 passed, 20 failed` for every one of them. A change of `70` to `71` cannot
fail twenty tests. Re-run with the output captured properly: **three
survived.**

This is the third harness fault in this project's mutation testing — a shell
quoting error, a `replace(…,1)` that landed 2,100 lines away, and now a
reporting bug — but it is the first that produced a **FALSE ALL-CAUGHT**, and
that is the dangerous direction. A false SURVIVED sends you looking for a gap
that is not there and you find nothing. **A false ALL-CAUGHT closes the
question.** The rule already in this file — assert the anchor matches exactly
once — does not cover this: the anchors were fine and the mutations applied.
What was wrong was the reading of the result.

**So: an identical failure count across unrelated mutations is itself the
signal.** Different changes to different lines do not break the same number of
tests.

#### THE REAL GAP THE HONEST RUN FOUND

`lastIndexOf('-')` → `indexOf('-')` **survived.** It cuts at the FIRST dash, so
the whole slug becomes `what`. And `what` is under 70 characters, ends in no
separator, is not `prepara`, and is a whole word from the title — it satisfied
every assertion in the test.

**A RULE THAT ONLY FORBIDS CUTTING BADLY IS HAPPY WITH CUTTING ALMOST
EVERYTHING.** The missing property was maximality, and it is now asserted
directly: put the next word back and the result must exceed 70.

#### Two mutants that survive on purpose

- `return clean` → `return clean.slice(0, SLUG_MAX)` inside the
  under-the-limit branch. Slicing a string shorter than 70 to 70 returns the
  same string. A no-op, and my own mutation was badly chosen — it was meant to
  restore the old behaviour and instead restated the new one. The real
  pre-fix code *is* caught: replacing the whole body with
  `return clean.slice(0, SLUG_MAX)` fails the word-boundary test.
- `lastDash > 0` → `lastDash >= 0`. Position 0 cannot hold a dash, because
  leading separators are stripped four lines above. **The guard protects
  nothing reachable**, and the comment now says so rather than claiming a
  defence it does not provide — otherwise the next reader writes a test for a
  case that cannot happen. It stays because it costs nothing and would become
  the silent failure if the leading-dash strip were ever removed.

**6 of 8 caught, plus the true pre-fix mutation. 2 equivalent mutants, both
written down.**

### A missing description was never retried — 4 October, server

**Found by reading `REWRITE_WORTHY` to answer a question of Edwin's about an
empty site. Not by a test, and the test that existed went green over it.**

`checkPost` raises `no-meta` when a post comes back with no meta description
and `no-title` when it has no headline. **Neither was in `REWRITE_WORTHY`**, so
neither triggered a re-write: the post broke out of the loop, shipped with the
failure logged, and went live with no `<meta name="description">` at all.

Nothing had decided that. The set was written around the link and length
faults and these two were never weighed. They belong by the rule the set's own
comment states — `title` and `metaDescription` are both named in the JSON shape
the prompt demands, so a post missing one is **the model dropping a key**, which
is exactly "a different roll of the dice away from being right". That is not
the same as `guide-title` or `howto-title`, which stay out: those are the model
answering the question badly and it will answer the same way again.

**Invisible until 0.19.0, and then indistinguishable from the bug 0.19.0
fixes.** Before that release nothing put descriptions on the page, so a post
without one looked like every other post. Afterwards it looks exactly like the
Kadence symptom Edwin photographed.

#### THE RULE MOVED TO `qualityCheck.js`, AND THE MOVE IS THE FIX

`REWRITE_WORTHY` and `worthRewriting()` lived in `blogGenerator.js`, two files
from the `fail()` calls that raise the codes they name. **A code renamed in one
file and not the other leaves a set member that can never match, and nothing
fails when it happens** — the post just ships unretried, which is the state
this change exists to end. They are now defined beside the codes.

**And the rule could not be unit tested where it was.** `blogGenerator.js`
requires `models/User.js`, which requires Mongoose, so a test cannot load it.
`qualityCheck.js` requires nothing at all.

#### FOURTH TIME A CHECK IN THIS PROJECT HAS READ PROSE AS CODE

The only test on the retry rule was:

    assert.ok(generator.includes(`'${code}'`))                 // retried
    assert.ok(!generator.includes(`'${code}'`))                // not retried

A whole-file text search that **cannot tell a member of the set from a word in
a comment.** Two consequences, and both happened:

- **It passed over this gap.** `'no-meta'` was absent from the file in exactly
  the way the test wanted every excluded code to be absent. Nothing in the
  check distinguished *deliberately excluded* from *never considered*.
- **It was one edit from going red for no reason.** The comment now names
  `'guide-title'` as an example of an exclusion — which the negative assertion
  would have read as the code being in the set.

`worthRewriting` is exported now and the tests call it. `test-post-quality.js`
14 → **19**.

#### THE MUTATION THAT SURVIVED EVERYTHING ELSE

Replacing `!worthRewriting(quality)` with `false` in the loop's break
condition **turns the retry off completely** — and eighteen of the nineteen
tests still passed. Every one of them asked what the rule *answers*; not one
asked whether anything *calls* it. **A CONDITION CAN BE WRITTEN CORRECTLY AND
REACHED NEVER** — which this very file's note on the `blogGenerator` exports
already said, about a different function.

The nineteenth test asserts, against comment-stripped source, that
`worthRewriting(` appears **after** `for (let attempt = 1` and that a `break`
follows it. Three further mutations — deleting the call, calling it and
discarding the result, and breaking the loop header — are all caught.

**12 mutations run, 12 caught.** Including: dropping either code, misspelling
`no-meta` as `no_meta`, deciding on failure text instead of codes, returning a
constant, demoting the missing-description failure to a warning, and adding
`guide-title` to the retried set.

Deployed 4 October. **Server only — no plugin change.**

#### Open — the two SEO plugins with no keys written

**SEOPress and AIOSEO are a hole, found while answering a question of Edwin's
on 4 October rather than by a test.** `IE_SEO` stands down for both, and the
publisher writes **no keys** for either — so on a site running one of them the
title and description sit in `_ie_meta_*`, nothing renders them, and that
plugin falls back to "Post Title — Site Name" with no description. **That is
the exact bug this release fixed for Kadence, surviving on those two plugins.**

- SEOPress looks like two more post-meta keys beside the Yoast ones.
- **AIOSEO needs checking before anything is written.** I believe version 4
  moved its data out of post meta into its own database table, which would
  make `update_post_meta` unable to reach it — but that is recalled, not read,
  and nothing should be built on it until it is verified.

Edwin's answer when this was raised: not yet — see the note below on target
pages, which he asked to defer in the same breath.

#### A target page chosen by pasting its URL — plugin 0.22.0, INSTALLED

Asked for and deferred earlier the same day; built that evening when Edwin
came back to it, and uploaded the same night.

**INSTALLED BUT NOT YET EXERCISED.** The ZIP is up; nobody has pasted a URL
into the box on a real site. Everything below is covered by tests and by
nothing else. The cheapest confirmation is one campaign form: paste the URL of
a published post that is NOT in the dropdown and check it is accepted, then
paste a deliberate typo and check it is refused with a message rather than
quietly planning against whatever the dropdown held.

**THE LIMITATION.** `IE_Settings::target_pages()` offers every published PAGE
plus every published post carrying `_ie_is_pillar`, and only this plugin ever
stamps that. An owner whose hub is a post they wrote by hand has nothing to
select, and the campaign cannot be aimed at the one page on the site that
matters.

**RESOLVED TO A POST ID, NOT STORED AS TEXT — and that is the whole design.**
The sketch in the deferred note had the typed string stored as
`targetPage.url` with the owner asked for a keyword and a title beside it:
three new fields, a second shape for everything downstream, and no way to
notice a typo. `url_to_postid()` asks the question properly. What comes back
is an ordinary post id, so the title and keyword come from the post itself and
**nothing downstream learns there was a second way in.**

It also refuses, for free, everything the deferred note worried about:

- another site's URL — resolves to nothing, so there is no home-URL
  comparison to write and none to get wrong
- a mistyped slug — resolves to nothing
- an archive, a category, a search page — not permalinks

Plus two refusals of its own: **not a post or page** (url_to_postid resolves
attachments and custom types too) and **not published** — the same rule
`target_pages()` follows, because a draft's URL 404s to the public and a silo
aimed at one spends a quarter linking to nothing.

The front page is special-cased: `url_to_postid()` answers 0 for the site root
because the root is a setting rather than a permalink, and on a blog built by
this plugin the front page is a pillar — the likeliest thing anyone pastes.

**Two things that only show up on the second step, both fixed before shipping:**

- The rejected URL travels back with the error. Without it the box is empty on
  the page telling the owner their URL was wrong — they are asked to fix
  something they can no longer see. The draft transient cannot help: it is
  written only once the form has been accepted, which is exactly what did not
  happen.
- The resolved URL is kept in the stored form. **A URL-chosen page is by
  definition not in the dropdown**, so after "Review topics" nothing would be
  selected and the box would be empty — and the next submit would fall through
  to the dropdown, find nothing, and refuse a campaign already set up
  correctly. The feature would have broken on its second step, not its first.

##### THE MUTATION THAT FOUND A SILENT WRONG TARGET

Removing the early return after a failed resolve **survived**. Every test had
posted a bad URL with no dropdown value, so the fall-through still ended in
null and they all passed.

The gap only shows when both are present — **which is the ordinary case,
because the dropdown always posts whatever it is showing.** A mistyped URL
would then stop being an error: the code falls through, finds the dropdown's
page, and plans a whole campaign aimed somewhere the owner did not choose. No
message, no sign, and nothing re-checks a link after it is written.

A second survivor, the post-type check, was untestable because the stub only
modelled posts and pages. **8 mutations, 6 caught, both survivors turned into
tests and now caught.**

`test-admin-tabs.php` 82 → **93**.

##### Two harness notes worth keeping

- **`has()` takes its arguments the other way round in `test-admin-tabs.php`**
  — `has( $haystack, $needle )` there, `has( $needle, $haystack )` in
  `test-pillar-plugin.php`. Three tests were written the wrong way first.
- The `url_to_postid` stub answers 0 for anything that is not a permalink on
  the fixture site, deliberately. A stub that resolved anything with a number
  in it would make the off-site refusal untestable and leave the suite green
  on a feature that accepted other people's URLs.

### Publish all — 3 October, plugin 0.17.0, shipped

`handle_publish_all` loops the campaign's `scheduled` slots calling
`IE_Publisher::publish_now`. The guess in the note this replaces was right: it
was a loop and a confirm, not a new mechanism.

**PILLAR CAMPAIGNS ONLY — Edwin's call, and the reason is worth keeping.** On a
silo campaign the schedule IS the product: twelve posts over three months is
what the customer planned and paid for, and dating them all today cannot be
undone, because **a post does not go back onto a schedule**. A pillar campaign
has no plan to destroy — every post in it is meant to be live at once, which is
the only reason the button is wanted.

The refusal is in the HANDLER as well as in the hidden link. That URL is
reachable by hand and from a stale browser tab, and what it does is
irreversible. A mutation removing the handler-side check is caught.

The count is computed before the control is drawn, so a campaign with nothing
waiting never offers the button, and the label says "Publish all 4 pillars
now". A deleted post is **skipped and said out loud** — the slot keeps its id,
`wp_update_post()` answers 0 rather than a WP_Error, and without the check the
owner is told five went live when two do not exist.

**THE FIRST HANDLER THIS PROJECT HAS EVER INVOKED FROM A TEST.**
`IE_Admin::redirect()` ends in `exit`, so calling one would have ended the run
at the first redirect and reported everything before it as the result. The
`wp_safe_redirect` stub now THROWS: control does not come back in production
either, so throwing is the faithful shape, and a stub that merely recorded the
URL would let the test exercise code past an `exit` that production can never
reach. `ie_run_handler()` catches it and returns the parsed query arguments.

**A shared process is not a shared request.** `IE_Campaigns::post_missing()`
caches live post ids in a static — correct in WordPress, where one request is
one page load, and wrong across tests, which share a process. A test reported
one post skipped against a fixture where every post existed, because an earlier
test had filled the cache. `forget_post_cache()` already existed for this and
nothing was calling it; the tests now go through `ie_posts_exist()`.

### A mutation that never applied is not a result — second instance

`str.replace(old, new, 1)` takes the FIRST match. A mutation aimed at
`handle_publish_all`'s `post_missing()` check landed on an identical line 2,100
lines earlier and reported SURVIVED for a change that was never made to the
code under test. Yesterday the same false SURVIVED came from a shell quoting
error. **The mutation script now asserts the anchor matches exactly once**, and
promptly refused a later anchor on those grounds.

**The accident found a real gap, in code that predates all of this.** The line
it hit by mistake was `campaign_headline()`'s deleted-post counter — and the
whole suite passed with it short-circuited. A campaign with three deleted posts
would have read *"3 of 3 scheduled, 3 live, publishing on schedule"*. The
existing deleted-post tests check the ROW and the per-row link; none checked the
summary, which is the line people read first and the one a customer would quote
back when disputing a bill. Now covered, and the mutation is caught.
`test-admin-tabs.php` 71 → 81.

## Outstanding

### ~~BUG~~ CLOSED 20 November 2026 — a deleted site kept its hostname for ever

**THE FAILURE.** Seven sites in one batch, six live. The seventh:

    "event":"jobs.cloudflarePublish","ok":false,"code":"raced","siteId":""

`raced` means a duplicate-key error, which `createAndPublish()` reads as two
requests colliding. **Nothing collided.** A batch builds one site at a time,
and the row that refused it had been torn down cleanly forty-five minutes
earlier:

    6afe9db0ecc9acc86cbbfd46  removed
    released {"domain":true,"dns":true,"project":true,"at":"…T01:16:18Z"}

**THE CAUSE: ONE RULE, TWO ENFORCERS, ONE OF THEM TAUGHT.** On 17 November
`checkWant()` learned that a fully released row does not reserve its name —
`$nor: [RELEASED]`. `unique: true` on `siteUrl` learned nothing, because an
index cannot be told that some rows do not count:

    checkWant  →  "free"              (the row is excluded)
    create()   →  E11000 duplicate    (the index sees every row)

The build had already run. **The credits were already spent.**

    THE FILE ALREADY SAID SO. createAndPublish(), nine lines above the
    create: "The unique index on siteUrl means that claim cannot be given
    back without deleting the row." One half of the file knew; the other
    half was fixed without it.

**WHY ONLY ONE OF SEVEN FAILED, which is the part that nearly hid it.** Six
of tonight's businesses landed on a DIFFERENT pool domain than last time —
the CSV paired them in a new order. Only `pt-air-conditioning-austin` +
`2-r2.com` repeated an address exactly. The other six deleted addresses were
just as stuck; nothing had asked for them yet.

    A BUG THAT NEEDS A COINCIDENCE TO SHOW ITSELF IS NOT A RARE BUG. IT IS
    A BUG WITH A QUIET PERIOD.

**THE FIX — `utils/cloudflareSites/releasedHostname.js`.** When a teardown
releases all three, the row HANDS THE NAME BACK: `siteUrl` becomes
`released:<id>` — a value with a colon in it, which no hostname can contain
— and the address moves to a new `releasedUrl` field. The index then has
nothing to hold. Called from `removeFromCloudflare()`, in the same two lines
that decide the name is free.

**NOT A DELETE**, because the row is the only record the site existed. **NOT
A PARTIAL INDEX**, which was the alternative: expressing "unique unless
three booleans are all true" is awkward, and rebuilding a live unique index
opens a window where two rows can take one hostname.

**THREE SCREENS PRINT A REMOVED ROW'S ADDRESS AFTER THE TEARDOWN** — the
delete result, the finish-removing result, the republish refusal. All three
now read `hostnameOf()`, or they would show a customer a database id.

**AND A ONE-OFF SWEEP IN `server.js`**, for the rows deleted before this
shipped. On Edwin's data: `freed: 8, failed: 0`. It runs on every boot and
the second run finds nothing — the query cannot match a row it has freed.
A sweep rather than a script somebody has to remember, for the reason
`cleanupScheduler.js` carries: a job nobody runs and a job with nothing to
do look identical from outside.

**TESTS:** `test-released-hostname.js`, 18, with 10/10 mutants killed. The
two that matter: a freed row must no longer MATCH A HOSTNAME QUERY (not
"the field is set" — that is the test agreeing with itself), and two rows
that held the same address must end up different, or the duplicate-key
error just moves one column to the left.

**STILL OPEN:** `models/BlogSite.js` has the same plain unique `siteUrl`.
See the NEXT section below.

### ~~NEXT~~ CLOSED 20 November 2026 — seven sites from one CSV

**Edwin, 19 November:** *"is there a way that instead of filling each form
we can upload a csv file with the 7 business name, addresses, phone
numbers, make it default that they all will be 24 hours and the first site
will get the first domain assigned, the second site will get the second
domain assigned and so on"*, then the scope on the 20th: *"these sites is
just for cloudflare sites, that means there are not 'near me' button, no
legal ticks, not trust badges… The logo, 24 hours are default. The city,
trade should be a column in the csv… Each websites is just for one city"*.

**`/batch-sites`, A SIDEBAR ROW, AND NO FORM BEHIND IT.** Seven columns:
trade, city and state, zip, business name, address, phone, email. The screen
takes the file, validates every row, shows what it will build, and the
button queues one job that builds them back to back.

**EVERY BAD ROW IS REPORTED, NOT THE FIRST ONE.** Somebody who pasted a
spreadsheet wants to fix the file once; a parser that stops at the first
fault makes that seven round trips. And a batch with ANY bad row is not
built.

**THE ROW THIS VALIDATES AGAINST.** Only three trades have photographs for
this mode. A build for any other one DOES NOT FAIL — it logs
`localOptions.heroesMissing … found: 0` and publishes a site with four
missing heroes, after the credits are spent. So the trade column is checked
against what is on disk, before anything is queued.

**A DOWNLOADABLE TEMPLATE**, Edwin's ask: *"is there a template in the
screen so the user can download it and just fill it up?"* — served with a
BOM, because Excel reads a plain UTF-8 CSV as Latin-1. `String.trim()`
treats U+FEFF as whitespace, so the parser needs no special case for it.

**WHAT IT SHIPPED WITH, WRONG, AND WAS FIXED THE SAME NIGHT:**

- **The entry carried no destination.** `siteMode: localoptions` was set and
  `siteTarget` was not — and CLOUDFLARE IS A DESTINATION, NOT A MODE, so
  `vetOne()` passed the mode check and failed the next line with *"Site 1 is
  not addressed to Cloudflare."* It also lacked
  `global[cloudflare][name]`, which `checkWant()` refuses without.
- **The preview table drew white.** Removing `table-dark` to meet the theme
  left a plain Bootstrap `table`; the Row and Layout cells were
  `text-white-50`, so they were white on white. REMOVING THE WRONG THING IS
  NOT THE SAME AS USING THE RIGHT ONE — `appHeader.js` already had
  `.table-navy` and `.rownum` for exactly this.

**FIRST REAL RUN:** 7 queued, 6 live, 5,600 credits. The seventh is the
hostname bug above.

### ~~SMALL~~ CLOSED 20 November 2026 — "open 24 hours" and "outside these hours"

**Edwin had ticked 24 hours and the pages still carried a note about calling
outside opening hours.** Both statements were generated and neither knew
about the other.

**THE TEST IS THE DATA, NOT THE TICKBOX.** `alwaysOpen(rows)` in
`render/common.js` asks whether every row reads `Open 24 hours`, and the
three structures with that note — quarry, anvil, beacon — drop it when it
does. Reading the form field instead would have been a fourth place that
has to agree with `hoursFrom()`.

**`ALL_DAY` IS A FORMAT, NOT A CONSTANT.** It is written into stored
opening-hours rows, so changing its value does not change what old rows
say. The test asserts the LITERAL `'Open 24 hours'`, deliberately — a test
importing the constant at both ends passes however it is edited.

### ~~SMALL~~ CLOSED 20 November 2026 — favicons on Local Website Options sites

**Edwin:** *"This is the logo of the one i just updated… but I dont see any
favicon"*. There was none: the mode's seven `chrome.js` head blocks linked
a stylesheet and nothing else.

**DRAWN FROM THE SAME WORDMARK SOURCE**, resized to 42×42 with sharp, in
`runLocalOptions.writeFavicon()`.

**CALLED BEFORE `placeLogo`'s EARLY RETURN, AND THAT IS THE WHOLE BUG.**
`placeLogo` returns early for a generated wordmark — nothing to upload — so
a favicon written after it never ran for exactly the sites this mode builds.

**IT NEVER FAILS A BUILD.** A favicon that cannot be drawn is logged and
skipped; eleven paid-for pages are not lost over an icon.

**PROVEN ACROSS ALL SEVEN STRUCTURES** by the batch of 20 November, which
built one site on each layout.

### "NEAR ME" NOW REACHES THE TITLE AND THE META — 19 November

**Edwin:** *"I clicked the near me term but the meta description and the seo
title are not showing the term"*, then, when told it never had: *"if I press
the tick for the term near me it should add it to the meta description and at
the end of the seo title like so | Plumber near me"*.

**IT WAS NOT A REGRESSION, AND THAT IS WORTH RECORDING.** He was sure Rank
Fast used to do it. `useNearMe` had exactly four readers — the About-page
prompt, the About-page builder, the People Also Ask keyword in
`runGeneration.js`, and `contentModel.js` — and none of them was the meta.
What the term DID reach was the image filenames
(`…-plumber-near-me-in-leander-tx-section2Img1.webp`) and **every alt
attribute on the page**, which is visible in the source and is almost
certainly the memory. `reuseModel.js` aliases `nearMe: 'section5'`; the term
has always meant the About page's fifth section.

    A TERM THE PAGE IS OPTIMISED FOR AND THE TITLE DOES NOT SAY IS A TERM
    THE SEARCH RESULT DOES NOT CARRY.

**ONE DEFINITION, IN `seoPresets.js`.** `nearMeTermFor(globalValues)` is new
and `buildAboutUsPage.js` now calls it instead of composing its own string.
Both index presets append ` | <Term>` to the title and `<Term>.` to the
description. The noun comes from `businessShape.js`'s `titleFor()` — the form
posts "Plumbing" and the search is for a **Plumber** — so the term in the
title is the same term in the filenames and the alt text, which is the whole
reason it moved.

**THE TERM GOES BEFORE THE PHONE IN THE TITLE.** It was appended on the end
for a few hours and Edwin moved it: *"the term near me goes first and then
the phone number ... | plumber near me | call 789900088"*.

    THE ORDER OF A TITLE IS THE ORDER THINGS GET CUT IN. A title is
    truncated from the right at about sixty characters, so whatever sits
    last is what the search result drops. The phone loses least by being
    dropped — it is on every other page and in the schema.

    rankfast   Quality Plumbing in Leander, TX | Plumber near me | Call (512) 894-6167
    lead       Contact Quality Plumbing in Leander, TX | Plumber near me - Call (512) 894-6167

Each preset keeps its own punctuation before the phone — a pipe on Rank Fast,
a dash on Rank GBPs — because that is what those titles already used.

**THE DESCRIPTION IS COMPOSED WITHOUT THE TERM AND TAKES IT AT THE END**, or
it reads "…| Plumber near me - Call (512) 894-6167 to get a free quote" — the
term inside a sentence. Moving it in the title would have done that here too,
so the description is built from a `plain` string that never has it.

**TWO THINGS THE TESTS CAUGHT, AND ONE WAS A TEST BEING WRONG.**

  - **`Local Business near me`.** `titleFor()` falls back to "Local Business"
    for an unrecognised type — right for a heading, and a search term nobody
    has ever typed. A replayed payload from before the business-type field
    existed is the way in, and the title would have shipped reading almost
    plausibly. The type is now checked BEFORE `titleFor()`, not after.
  - **A boolean `true` must tick the box, and my first test said it must
    not.** The form posts the string, so asserting "string only" looked like
    tightening — but `contentModel.js` STORES `useNearMe` as a boolean, so a
    site rebuilt from its stored model comes back with `true`. That test
    would have quietly dropped the term from every edited site.
    `String(x) === 'true'` is the one check that takes both, and three files
    already rely on it. Now pinned, with the reason.

**⚠ AND I ALMOST OVERWROTE A 16KB SUITE.** `test-page-meta.js` already
exists — 34 tests, since 20 September — and my copy of the repo does not have
it. I wrote a new file of that name, and only noticed because `deploy.sh`
already listed it and my edit produced a DUPLICATE line.

    MY COPY OF THIS REPO IS PARTIAL, AND "THE FILE IS NOT HERE" IS NOT
    EVIDENCE THAT IT DOES NOT EXIST. Before creating any file, list the
    directory ON THE MAC.

Nothing was committed; the new tests were merged into the real suite instead,
which also caught that its `serviceMeta(name, globalValues)` takes the name
FIRST — my version had the arguments the other way round and would have
passed while testing nothing.

`test-page-meta.js` — **43 passed**, 7 mutants, all killed. Full sweep clean.

**NOT TOUCHED: the service, location and contact pages.** The box says "near
me", singular, and the home page is the page that competes for it. Stamping
one phrase on all eleven is how a site reads as written for a search engine.

**NOT OFFERED ON LOCAL WEBSITE OPTIONS**, unchanged: that generator renders
eleven pages from its own prompt files and the string "near me" appears
nowhere in it. The box is not rendered there at all — a ticked box that
changes nothing is worse than no box.

**⚠ LENGTH.** With the term, a Rank Fast title is 71 characters and a Rank
GBPs one is 79; Google truncates around 60. The term is at the END, as asked,
so it is the part that gets cut in the result. Dropping the phone from the
title would buy ~20 characters — not done, because Edwin asked for the phone
there and has not been shown this trade-off.



### THE LOGO CARRIES THE TRADE'S MARK — 18 November

**Edwin, having had twenty-three marks drawn:** *"wire the logo plumbing"*,
then *"fix the favicon"* on being told the logo would carry a wrench and the
browser tab would carry "AD".

**THE FORMAT DID NOT CHANGE, AND THAT WAS THE QUESTION HE ASKED FIRST.** The
logo still ships as `assets/<prefix>-logo.png`. `wordmarkSvg()` has always
built an SVG and sharp has always rasterised it — the SVG is the source, the
PNG is the delivery, and the marks are simply more paths in the source.
Shipping SVG instead would mean teaching the `<img>`, the JSON-LD `image`,
the favicon `<link>`, the WordPress exporter's `logo_width` and the site
store about a second kind of logo, for no gain: `SCALE = 2` already means a
250×100 logo is a 500×200 PNG, and search and social want raster anyway.

**WHERE THE MARK SITS IS DECIDED BY THE SHAPE.** Beside the name on the wide
250×100 box; above it on the 120×120 square and the 150×100 rect, where a
name beside a mark would have about 60px of width. `MARK_LAYOUT` holds the
two arrangements as FRACTIONS of the box, so they survive SCALE and any box
size added later.

**⚠ THE MARK WAS 0.78 OF THE HEIGHT FIRST AND IT COST THE NAME A LINE.**
That left the letters 279 of 500 units and set "Hill Country Roofing" on
three lines in small type beside a large wrench.

    THE NAME IS THE LOGO. THE MARK IS THE ADJECTIVE. Whatever is left
    after the mark has had its share is what the business is called,
    which is the wrong way round to allocate a box.

At 0.66 with tighter gaps the letters get 313 units and the same name sets
on two.

**THE FALLBACK IS THE WHOLE SAFETY OF THE CHANGE.** Every wordmark drawn
before today was drawn with no trade, and three kinds of caller still pass
none: a business type with no mark, a replayed job payload written before
the field existed, and a preview URL without the parameter. All three
produce the logo byte for byte as before — `markPlacement()` returns null
and nothing moves. A test asserts the bytes, not a resemblance: a single
changed attribute would mean every existing site redraws differently on its
next rebuild.

**THE FAVICON TAKES THE MARK TOO, and initials remain the fallback.** Two
different marks for one business, eighteen pixels apart, is the kind of
thing nobody reports and everybody notices. The mark is drawn at 0.74 of the
tile against the letters' 0.62: two capitals need air to read as letters, a
single silhouette does not.

**THE MARKS MOVED OUT OF `tools/`.** They were written at
`tools/trade-marks/`, which is in `.rsync-exclude` — right while they were
only being looked at, and a build that works on the Mac and throws on the
VPS the moment `wordmarkLogo.js` imports them. At require time, so every
job, not only the ones drawing a logo. They now live at
`utils/localOptions/tradeMarks.js`; `tools/trade-marks/` keeps the preview
and export scripts and the notes on how each mark was arrived at. A test
reads `.rsync-exclude` and the import path together.

**THE INK CANNOT DISAGREE.** The mark sits inside the group that carries the
colour, so it takes whatever `THEME_INK` or `STRUCTURE_INK` chose for the
letters — and it is inside the style7 halo as well, or it would be the one
piece of the logo that vanishes over a bright sky. A test asserts the whole
SVG carries exactly ONE fill colour.

**ONE MUTANT SURVIVED AND IT TOOK PIXELS TO KILL IT.** Fitting the letters
to the whole box instead of to what is left of it — `box` for `textBox`, one
argument — passed every structural assertion: the mark was placed, the
offset was written, the colours were right. The letters simply ran off the
right-hand edge.

    A LAYOUT ASSERTED IN NUMBERS IS A LAYOUT NOBODY HAS LOOKED AT.

The existing `inkMap()` edge test now runs a second time with a mark, and a
third test reads both placements out of the SVG and checks the strip between
them is empty.

**AND A REGEX THAT MATCHED THE WRONG GROUP.** `<g transform="translate(` is
how both groups start; only the letters' ends there, because the mark's
carries a scale. Without the closing `)">` the test read the mark's own x,
measured 96% of the box for the letters, and passed while proving nothing.

`test-wordmark-logo.js` — **115 passed**, 12 mutants, all killed. Full sweep
clean.

**STILL THE INITIALS FOR ANY TRADE WITHOUT A MARK**, which is none of the
twenty-five today and will be the twenty-sixth the day one is added. The
suite reports it.



### ~~SMALL~~ CLOSED 19 November 2026 — the Cloudflare domain dropdown names the registrar

**Edwin, 18 November**, right after "Where it goes" moved onto step 3:
*"those domains should also show the registrar."*

The GitHub picker has done this since 14 November and the reasoning is
already written down beside it in `renderMainForm()`: the label is NOT
shown, because it repeats the domain and reads as "7-y.xyz — 7-y.xyz"; the
REGISTRAR is a different fact and cannot repeat it. A row with no registrar
set shows the domain alone.

    const describe = (row) =>
      row.registrar ? row.domain + ' — ' + row.registrar : row.domain;

**THE CLOUDFLARE LIST DOES NOT, because it is a different list.**
`renderCloudflareFields()` fetches `/api/cloudflare-domains`, which is
`siteDomains()` — the websites pool, not the blog pool — and maps
`d.domain` to both the value and the text. **The value must stay the bare
domain**: unlike the GitHub picker, which posts a row id, this one posts
the hostname itself and the server matches it against the pool. So only the
OPTION TEXT changes.

**THE ENDPOINT ALREADY SENDS IT — checked, 18 November.** `authRoute.js`
selects `domain label registrar` and maps all three into the response, so
this is a CLIENT-ONLY change: three lines in `renderCloudflareFields()`,
plus a test, plus the note that the VALUE must not change with the text.

**SHIPPED 19 November.** One line of real change in
`renderCloudflareFields()` — the label became
`` `${d.domain} — ${d.registrar}` `` and the value stayed
`escapeHtml(d.domain)`. Six tests added, `test-wizard-steps.js` at **141
passed**, four mutants, all killed.

**THE TESTS RUN THE CODE RATHER THAN READING IT, and the reason is a trap
worth keeping.** Both pickers open on the identical string
`'<option value="">Choose a domain…'`, and the GitHub one is written first
in the file — so **every `indexOf()` in the five older registrar tests
lands on the GitHub picker**. The Cloudflare block could have been deleted
outright and all five would still have passed. The new ones anchor on
`fetch('/api/cloudflare-domains'`, lift the real `.map()` out with
`new Function`, and assert on its output.

    TWO CALL SITES THAT OPEN ON THE SAME STRING ARE ONE CALL SITE
    AS FAR AS indexOf() IS CONCERNED.

**NOTHING SHOWS UNTIL THE ROWS ARE FILLED IN.** The registrar is per-row
free text on `/admin/blog-domains` (the "Registrar ›" disclosure, which
renders for EVERY row because the listing at line 218 is an unfiltered
`Domain.find()`). The `cf-site-domains` batch form still has no registrar
box and deliberately does not need one — one label cannot describe a batch.

### ~~NEXT~~ CLOSED 19 November 2026 — Local Website Options sites could never be edited

**Edwin, 19 November, looking at the seven live sites:** *"these 7 sites
have no way to update the content, no edit button."*

**NOT THE BATCH, AND NOT A RACE.** The first theory was that seven builds
back to back had lost a race against `resetUserDirs()`, which wipes the one
`dist/user_<id>` every build shares. Reading the code killed that in one
line. `siteStore.capture()` read `_src/content.json`, and
`runLocalOptions.js` says at the top of itself:

>   contentModel     **no content.json is written**, and therefore
>   checkStructureParity  no parity check runs

It writes `_src/localoptions.json` instead, deliberately, because
`utils/contentModel.js` owns the other filename and a different shape at the
same path would be a file that lies about what it describes.

**SO EVERY LOCAL WEBSITE OPTIONS SITE EVER BUILT WAS UNEDITABLE** — on the
Cloudflare door AND the GitHub one, from the day the edit screen shipped.
Seven went live before anybody noticed, and nothing anywhere said why: the
capture failed, the publish succeeded and reported success, the row got
`editable: false`, and the list screen simply drew no button.

    A FUNCTION THAT HANDLES ONE OF TWO FORMATS AND REPORTS
    "NO CONTENT" FOR THE OTHER IS NOT MISSING A FEATURE.
    IT IS WRONG ABOUT WHAT IT WAS GIVEN.

**WHAT PROVED IT WAS THE MODE AND NOT THE BATCH.** Rows 11 and 12, built
individually on 17 November, had no button either; rows 13–15 did. Fetching
`the-plano-plumber.my-sites.net` settled it — an FAQ section, customer
reviews, a **PLUMBER NEAR ME** H2, seven service pages and a
`rankFastIndexMeta`-shaped title. A Rank Fast site. The dividing line is the
BUILDER, not how many were built at once.

**THE FOUR PIECES, AND WHY IT WAS NOT A ONE-LINER**

1. **`siteStore.capture()`** falls back to `_src/localoptions.json`, and
   `isLocalOptions(model)` is the ONE reading of that question — three
   callers ask it. It asks the DATA: `sourceOf()` stamps
   `mode: 'localoptions'` into the file, so the stored words say what they
   are. A column on the row would have been a second place for the same
   fact, wrong for every site captured before it existed.
2. **`utils/cloudflareSites/localOptionsText.js`**, a second reader
   returning the same slot shape, so the form is the same form.
3. **`rebuildJob.js`** branches to `renderSite(stored)` — no model calls,
   no credits, seconds instead of the minutes `runGeneration` costs for
   reviews.
4. **`renderSections(model, esc, collect)`** takes the reader as an
   argument, defaulting to `editableText.collect`, so no Rank Fast caller
   changed.

**NO RECIPE IS REQUIRED OF THIS MODE, AND THAT IS THE SUBTLE PART.** For a
generator build, model AND recipe or it is not editable — the words and the
decisions, and a re-render from one without the other builds a site from
half an answer. A Local Website Options source is BOTH HALVES: generate.js
stores "the same object, not a copy of its interesting parts", so
`renderSite(stored)` IS the re-render. An absent recipe means "published
before build.json existed" in one format and "correct" in the other.

**SEO TITLE AND META ARE EDITABLE HERE AND NOT ON RANK FAST** — Edwin asked
on the same day. `rankFastIndexMeta()` BUILDS those from the business name
and the phone, so an edit there would be overwritten by the next render. In
this mode they are model-written and stored, so an edit sticks. They are a
property of the PAGE rather than of a section, which is the one shape the
form did not already have.

**THREE TRAPS, EACH FOUND BY RUNNING SOMETHING RATHER THAN READING IT**

**`now` COMES BACK FROM JSON AS A STRING.** `sourceOf()` converts the Date
on the way to disk, correctly — JSON has no date type. `contextFor()` then
does `site.now || new Date()`, so the string sails past the fallback and the
footer's `now.getFullYear()` throws. Every save would have failed.

    THE FALLBACK ONLY CATCHES A MISSING VALUE. A PRESENT ONE OF
    THE WRONG TYPE SAILS PAST IT AND THROWS LATER, IN ANOTHER
    FILE, ON A LINE THAT LOOKS FINE.

`sourceForRender()` revives it rather than using `new Date()`: renderSite is
deliberately deterministic, and today's date would change the footer year
and the sitemap lastmod on every save — a diff on every page for a one-line
edit.

**THE FORM NAMED THE BOXES ITSELF.** `renderSections()` computed every
paragraph name as `fieldName(pageSlug, sectionKey, i)`, which is right for
the other reader, whose paragraphs are always a contiguous array. A
localoptions block can be ONE STRING FROM A NAMED KEY — a divider line, the
services lede, a meta description. The description box would have posted as
`p::index::seo::0`, `apply()` would have rejected a name it never offered,
and the screen would have said "nothing changed" to somebody who had just
rewritten every title on the site.

    NEITHER SIDE THROWS. ONE INVENTS A NAME AND THE OTHER
    POLITELY IGNORES IT.

**THE RETURN SHAPE WAS A NEAR MISS.** `editableText.apply` returns `model`
and ARRAYS of field names. The new one returned `source` and NUMBERS.
`applied.changed.length` on a number is `0`, with no error anywhere — a save
that worked, reported as a save that did nothing.

    A NEAR-MISS SHAPE IS WORSE THAN A DIFFERENT ONE.
    IT FAILS QUIETLY AND IN THE RIGHT-LOOKING DIRECTION.

**ESCAPING RUNS THE OPPOSITE WAY FROM editableText.js, AND THIS IS THE RULE
A LATER EDIT IS MOST LIKELY TO BREAK.** Every renderer in
`utils/localOptions/render/` escapes on the way OUT — `esc(title)`,
`richText(p)` which escapes before it linkifies — so the stored words are
RAW. The other reader stores escaped text and decodes it for the box,
because the generator's templates write their values out raw. Copying that
pair into this file would escape an already-raw string once per save until
the published page showed `I&#39;m` to visitors. There is a test that does
nothing else, and a second one that asserts on the RENDERED OUTPUT rather
than on the renderer's source.

**TESTS: `test-local-options-text.js` (28), `test-site-store.js` 17 → 25.**
Seventeen mutants killed across the three files; **three of them found real
test gaps**:

- the bounds check exists twice — service sections and the home `about`
  array — and only the first had a test. *Two branches that do the same job
  need two tests.*
- `readRecipe()` returns null when there is no build.json, so "do not call
  it" and "call it and get null" were the same assertion on an empty folder.
  The case that tells them apart is a STALE `_src/build.json` left in the
  shared user folder by an earlier Rank Fast build — adopting it would store
  another site's decisions against this one.
- the fixture was stamped with the day it was written, so replacing the
  stored date with `new Date()` produced an identical sitemap. *A fixture
  dated today agrees with both answers.*

**WHAT IT DOES NOT DO.** The seven live sites stay uneditable until each is
republished once — nothing was captured for them, and a re-render from
nothing would generate a different site and charge for it. The business
details, the images and every H1 stay out, for the reason the other reader
already gives: the H1 is computed by `homeHeading(business)` and a box for
it would accept an edit and lose it on the next render.

**`deploy.sh` GAINED `test-local-options-text.js` AND WAS EDITED FROM A
SESSION — the executable bit needs restoring.**

**PROVEN ON A LIVE SITE, 19 November.** Deployed, republished
`cold-air-conditioning-austin.u-sites.com`, which captured its words and
grew an Edit words button. Edwin then used it to delete the Orchard double
question mark, and the live page came back:

    <title>Need AC help in Austin, TX | Cold Air Conditioning Austin</title>

Capture, reader, form, apply, re-render, deploy — the whole chain, on a real
site, with no model call and no credits. **The first content fault fixed by
typing rather than by rebuilding.**

### ~~SMALL~~ CLOSED 19 November 2026 — "Publish again" deployed whichever site was built last

**FOUND WHILE ADVISING EDWIN TO PRESS IT SEVEN TIMES.** With seven sites
live and no Edit button on any of them, the obvious repair was "Publish
again" on each row. It would have published the WRONG SITE to six of them.

    publishNow() reads buildDirFor(userId).
    dist/user_<id> is ONE FOLDER PER USER.
    THE ROW DECIDES WHERE. THE FOLDER DECIDES WHAT.

Nothing had ever compared the two. The result would have been a complete,
well-formed, correctly-certificated website about the wrong business,
reported as a successful publish — the fault `routes/formRoute.js` records
about the old two-screen flow ("the second step was not a step. It was the
first step's output, re-entered by hand"), still living in this one button.

**THE CHECK READS THE CANONICAL OUT OF index.html.** Both builders write it
from the site's own domain — `chrome.js` here, `utils/canonicalUrl.js` for
the generator — so `siteFiles.whoseBuild()` reads WHAT IS ABOUT TO BE
UPLOADED rather than a manifest beside it. A manifest can be right about a
folder whose pages are wrong; the pages cannot be wrong about themselves.
It also needs no knowledge of which builder made the folder, which is what
keeps it correct for the eighth one.

**A BUILD WITH NO CANONICAL IS LET THROUGH.** `canonicalTag()` returns ''
when there is no usable domain, deliberately — an empty canonical tells a
crawler to canonicalise the page to nothing. So a build without one cannot
be judged, and every build made before this check existed is one of them.

    A CHECK THAT CANNOT SEE THE ANSWER HAS NOT FOUND A MISMATCH.

**A MUTANT FOUND A GUARD THAT WOULD HAVE BLOCKED CORRECT PUBLISHES.**
Dropping the lowercasing in `hostOf()` changed nothing, because every host
in the tests was already lower case. But `new URL().host` lowercases for
free while the stored `siteUrl` is whatever was saved, so one capital letter
would have made every republish of that site look like somebody else's
build.

    A COMPARISON BETWEEN A NORMALISED VALUE AND AN UNNORMALISED
    ONE IS NOT A COMPARISON. IT IS A TEST OF WHERE THE DATA
    HAPPENED TO COME FROM.

**CONFIRMED LIVE.** Row 1 matched and published; row 2 refused by name.
`test-cloudflare-sites.js` 108 → 113, five mutants, all killed.

**STILL OPEN FROM IT: the refusal tells sites 2–7 to open an Edit words
screen they do not have.** Their words were never captured, so the advice is
circular. The message should branch on `whyNotEditable(site)` and say what
is actually true of a site with nothing stored.

### SMALL — the dashboard build card undercounts this mode by nine

**"Your latest build — 2 pages", for an eleven-page site.** `getCurrentSite()`
counts `.html` files ONE LEVEL DEEP:

    fs.readdirSync(distDir).filter(f => f.endsWith('.html'))

Local Website Options writes its pages into subfolders —
`air-conditioner-repair/index.html` — so the top level holds `index.html`
and `404.html`. Two. The deploy itself walks recursively, which is why all
eleven pages go up; only the card is wrong.

**SAME ROOT AS THE EDIT BUG, ONE SCREEN OVER.** It also reads
`_src/content.json` for the business name and date, which this mode does not
write, so the card shows no name and falls back to a file mtime. A third
place that assumes one builder.

### NEXT — thirteen more layouts, and a door that builds thirteen trades in one city

**Edwin, 20 November:** *"I need 13 more html structure different from the
one we currently have… another button on the sidebar that says Build 13
local websites. These will have the same csv uploading capability as the one
with the 7 sites but each site will be of a different trade but all in the
same city."* And, on whether the thirteen may reuse the seven: *"I want
these 13 to be different from the 7 we already have."*

**WHAT "DIFFERENT" HAS TO MEAN HERE.** Thirteen stylesheets that are only
recoloured would read as the same site thirteen times, which is the one
outcome the whole exercise exists to avoid. So the ground the seven already
stand on is written out first, and nothing below may stand on it:

    Ledger    serif, hairline rules, services as a numbered list
    Beacon    cards, a fact strip under the masthead, services as tiles
    Anvil     dark, the headline OVER the photograph, a stacked ladder
    Quarry    stone and moss, square corners, headline ABOVE the
              photograph, services as a sticky index
    Harbor    a fixed rail down the side carrying phone, hours, services
    Atlas     every heading in the left margin beside its own text,
              services as a numbered table
    Orchard   soft green cards leaning left and right, a numbered grid,
              hours as chips

**TAKEN, AND THEREFORE FORBIDDEN BELOW:** headline above or over the
photograph, a fixed side rail, headings in the margin, alternating offsets,
hairline rules as the rhythm, cards, tiles, ladder, sticky index, numbered
table, numbered grid.

---

**THE THIRTEEN.** Each row names the ONE STRUCTURAL FACT that makes it
itself — not its colour. Colour is the last decision and the cheapest; if a
row's distinguishing feature can be removed by a palette change, the row is
wrong and should be rewritten before a line of CSS is typed.

     8  Forge      full-bleed colour bands edge to edge, one per section;
                   services as a wide strip of numbered steps
     9  Lantern    a full-bleed photograph with the text in overlapping
                   panels stepping down over it; services as thin bars
    10  Meridian   one narrow centred column inside wide empty margins;
                   services as a centred index with dot leaders
    11  Kiln       an offset brick bond — rows of equal blocks, each row
                   half a block out of step with the one above
    12  Pennant    a poster: an oversized display masthead over a narrow
                   two-column body; services as a strip of angled tabs
    13  Cascade    a staircase — every section indents further than the one
                   above it, down the whole page
    14  Compass    a home page that opens as a 2×2 of equal quadrants;
                   inner pages keep the cross rule
    15  Lattice    a masonry mosaic of uneven cells, services woven in as
                   cells of the same grid
    16  Tideline   wide, short horizontal bands; services as a single
                   horizontal run
    17  Granary    the whole page inside a bordered frame with a wide outer
                   margin and corner rules, like a certificate
    18  Ember      an action bar anchored to the BOTTOM of the screen
                   carrying the phone; services as a stacked accordion
    19  Thicket    blocks that overlap at their corners rather than stacking
    20  Spindle    a tabbed hub: the services sit behind a row of tabs on
                   the home page, the rest is one tall column

**FORGE KEEPS SLOT 8.** It was named on 3 November as "the last of the five"
and never given a look — the note above is the first one it has had.

**NO JAVASCRIPT.** These are static pages on Cloudflare Pages. Ember's
accordion and Spindle's tabs are `<details>` and CSS, not scripts — and if
either cannot be done that way, the row is rewritten, not the product.

**THEY DO NOT NEED THIRTEEN NEW PHOTOGRAPH SETS**, which is worth saying
because it looks like they do. A design NAMES a set; `available()` in
generate.js already falls back to the automatic pick when the chosen trade
has no such folder, and has since 30 October. A trade with one set builds
all twenty layouts today.

---

**THE DOOR, AND WHY IT IS NOT THE SEVEN-SITE SCREEN WITH A BIGGER NUMBER.**

    SEVEN-SITE BATCH    one trade, seven businesses, seven cities or one
    THIRTEEN-SITE       thirteen trades, ONE city

So the CSV is a different shape: the city is constant and belongs ONCE, not
in thirteen rows that must agree; and the trade is what varies, so the
trade column is what every row is checked against.

**WHAT IS ALREADY DONE** (20 November): `MAX_SITES` and `MAX_ROWS` both
raised from 10 to 13, together, with the test that pins them to each other
rather than to a literal.

**WHAT IS NOT:** the screen, the sidebar row, and all thirteen layouts.

**BUILD ORDER, AND THE REASON FOR IT.** The screen first, then the layouts
a few at a time. The screen is usable the day it ships — the sites simply
share layouts until the new ones land — and it is what proves the CSV shape
is right. Thirteen rows of thirteen trades is a different thing to fill in
from seven rows of one, and finding that out AFTER building thirteen
stylesheets is the expensive order.

**ONLY THREE TRADES HAVE PHOTOGRAPHS TODAY** — air-conditioning, plumbing,
lemon-law. Edwin is adding the rest; a folder joins the draw the moment it
holds four images and an `alt.json`, with no code change and no deploy. Until
then the screen refuses those rows, which is correct: a build with no
photographs does not fail, it ships four empty bands and charges 800
credits.

### ~~NEXT~~ CLOSED 20 November 2026 — blogs do NOT hold their hostnames the same way

**ASKED AND ANSWERED THE SAME NIGHT**, out of the batch that lost site 4.
The question was whether `BlogSite` repeats the website bug: a deleted row
keeping its hostname because a unique index could not be told that released
rows do not count.

**IT DOES NOT, AND SOMEBODY ALREADY SOLVED IT THE OTHER WAY.**

- `BlogSite.siteUrl` is **not** plain-unique — it is `index: true` only.
- The unique index is COMPOUND AND PARTIAL: `{ user: 1, siteUrl: 1 }`, named
  `user_siteUrl_unique`, with
  `partialFilterExpression: { siteUrl: { $gt: '' }, status: { $in:
  ['active','suspended'] } }`.
- So a **revoked** row is outside the index and reserves nothing — which is
  the websites fix arrived at from the other direction, and the comment
  beside it explains why: revoking a licence is how an owner frees a domain
  for a new key, and a plain unique index would have made that remedy
  impossible. It was found by the index REFUSING TO BUILD against live data
  (a duplicate on hilltophomeloans.net).
- A **Cloudflare blog delete is a hard delete** —
  `routes/staticBlogsRoute.js:3220`, `BlogSite.deleteOne` — with its posts
  and campaigns. No row survives, so no row can hold a name.

    THE TWO PRODUCTS SOLVED ONE PROBLEM IN TWO WAYS, AND BOTH ARE
    DEFENSIBLE. The website side keeps the row and frees the name;
    the blogs side drops the row entirely.

**DO NOT "UNIFY" THEM.** `releasedHostname.js` has nothing to do here: there
is no BlogSite row to free. A migration of the blogs index to match the
websites one would buy nothing and risks a window where two blogs can take
one domain.

### SMALL — a blog whose Cloudflare teardown FAILED is still hard-deleted

**THE MIRROR OF THE WEBSITE BUG, FOUND WHILE ANSWERING THE SECTION ABOVE.**
`routes/staticBlogsRoute.js` tears down at Cloudflare and then deletes the
row **whatever the teardown returned** — including the `released = { skipped:
true }` path, where the credentials could not be read and NOTHING was
touched up there.

So the app lets go of a hostname while a Pages project, a custom domain and
a DNS record may still be serving it. `models/CloudflareSite.js` describes
precisely this and is the reason websites keep the row:

> 'removed' RATHER THAN A DELETE … A hard delete frees the subdomain for
> somebody else while Cloudflare may still hold the project and the DNS
> record, and the next publish on that name would collide with a leftover
> nobody can see.

**AND THERE IS NO RETRY.** With the row gone there is nothing for a "Finish
removing" button to act on — the remedy the websites screen gained on 17
November cannot exist here.

**NOT URGENT, AND SAY WHY.** The delete page already prints each of the
three outcomes WITH CLOUDFLARE'S OWN REASON, so the owner is told at the
moment it happens and can clear it in the dashboard. The failure is loud;
it is the recovery that is missing.

**IF IT IS EVER BUILT**, the cost is the awkward part: `BlogSite.status` is
`active | suspended | revoked` with no 'removed', the partial index would
need to exclude the new state, and the delete takes `BlogPost` and
`BlogCampaign` with it — so a row kept for a retry is a row whose children
are already gone.

### ~~WORTH DOING FIRST~~ CLOSED 20 November 2026 — a removal that could never finish

**THE SYMPTOM.** Edwin pressed "Finish removing" on
`the-san-antonio-plumber.1-1o.com` four times and reported *"I pressed it
again"* — the same two sentences each time:

    The custom domain could not be taken off the project.
    The Pages project could not be deleted.

**THE CAUSE.** He had deleted that Pages project by hand in the Cloudflare
dashboard. `detachDomain()` and `deleteProject()` both answered "not there"
and BOTH REPORTED A FAILURE, so the row kept its hostname for ever behind a
retry that could never win.

    removeDnsRecord() HAS SAID THE RIGHT THING SINCE IT WAS WRITTEN:
    "A MISSING RECORD IS A SUCCESS. Somebody may have cleaned up by
    hand … Either way there is nothing to do and nothing to report as
    broken." THE OTHER TWO NEVER LEARNED IT.

**THREE FIXES, AND THE THIRD WAS NOT THE ONE BEING LOOKED FOR.**

**1. The reason travels.** `troubleWith()` wrote all three sentences from
booleans and dropped Cloudflare's explanation, which was sitting in the
result. It now prints it, truncated to 200 characters — and the
`cfSites.projectDeleted` log line carries it too, which is the half that
cost an hour: the log recorded the booleans as well.
`staticBlogsRoute.js` has printed `no — <reason>` for these same three
calls since it was written.

**2. Already gone counts as removed.**

- `detachDomain()` reads the **404**, not the wording. `cfApi()` now carries
  `status` out on a failure, additively, like `info`. 400, 401, 403, 429,
  500 and 502 all stay failures.
- `deleteProject()` has no status — wrangler exits non-zero either way — so
  it matches wrangler's own sentence, the same bargain `deployBlog()` makes
  for `projectMissing`. IF WRANGLER REWORDS IT THIS FALLS BACK TO REPORTING
  A FAILURE, which is the safe direction. The unsafe one is a pattern loose
  enough to read a permissions error as a success and free a hostname while
  the site is still serving.

**3. ⚠ The two screens had been disagreeing, and both screenshots show it.**
The result page said nothing was wrong with DNS. The list said the DNS
record was still at Cloudflare. `removeDnsRecord()` returns `{ ok: true,
removed: false }` when there is no record to remove — a success — and
`site.released.dns` was reading `removed`. So a clean teardown with nothing
to clean recorded its DNS as UNRELEASED and reserved the hostname for ever.

    "DID WE REMOVE IT" AND "IS IT GONE" ARE DIFFERENT QUESTIONS, AND
    THEY READ ALIKE. A RESERVATION IS OWED THE SECOND ONE.

The log line keeps `dnsRemoved` — it answers the first question, correctly,
and the old comment demanding the two be computed from one expression has
been replaced with the reason they are now deliberately different. **An
existing test was pinning the buggy expression** and had to be rewritten;
its new comment carries the account.

**TESTS:** `test-cloudflare-deploy.js` 106, `test-cloudflare-sites.js` 116,
9/9 mutants killed — including the two dangerous directions, ANY failure
read as "gone" and a permissions error read as "gone".

**CONFIRMED LIVE** the same night: Edwin deployed, pressed once, *"it
worked"*.

### NEXT — verify the first seven-site batch

**Edwin, 19 November:** *"it worked. 7 websites published"* — the first
batch through the Cloudflare door, and the first real build of ANY kind
since the trade marks went into the logo on 17 November.

**THE POINT OF THIS ITEM IS THAT 115 UNIT TESTS ARE NOT A BUILD.**
`test-wordmark-logo.js` proves the SVG is well-formed and the mark is
placed; it has never proved that a published page serves it. Four checks,
and he has the URLs:

1. **The logo** — does each site carry its trade mark beside the name, at
   `MARK_LAYOUT.beside` on wide and `.above` on square? A trade with no
   mark falls back to initials SILENTLY, which is correct behaviour and
   indistinguishable from the wiring being broken.
2. **The favicon** — `faviconSvg()` draws the mark at 0.74 of the tile and
   falls back to initials the same way. Same ambiguity.
3. **"near me"** — the title should read
   `… | Plumber near me | Call (512) …` and the term should also be in the
   meta description. Shipped 18 November, never seen on a live page.
4. **Seven layouts, seven image sets** — did all seven rows actually get
   DIFFERENT structures and different `set-N` folders, or did any collide?
   This is the whole of Way A and it has never been observed at seven.

**AND THE FIFTH, WHICH IS REALLY THE PROMPTS ITEM BELOW.** Seven sites,
same trade, same city, different business names. If the copy reads
near-identical across all seven, that is the confusing-prompts item with a
much better reproduction than the three sites it was raised on.

### NEXT — show the domain order on the batch screen

**Edwin, 20 November:** *"The next update we need to add a dropdown showing
in the screen the domain names."*

**IT PICKS NOTHING, AND THAT IS THE WHOLE SPECIFICATION.** His choice when
asked: a list of the pool's domains in the order rows will take them, so a
CSV can be ORDERED TO MATCH before it is uploaded. Not a starting point,
not a set of tickboxes — the pairing stays positional and automatic.

    A CONTROL THAT SELECTS NOTHING IS A LABEL. CALLING IT A
    DROPDOWN DESCRIBES THE SHAPE, NOT THE JOB.

**WHY IT IS WORTH ANYTHING AT ALL.** The preview table already shows the
full address per row — but only AFTER the file is uploaded, by which point
the order is decided. The thing somebody needs before writing the file is
which business will land on which domain, and today the only way to know is
to upload, read the table and re-order the spreadsheet.

**THE ORDER IS `{ domain: 1 }`, THE SAME SORT `/api/cloudflare-domains`
USES.** poolFor() in routes/csvBatchRoute.js already returns it; this is the
same list, drawn. It MUST NOT re-sort — test-csv-batch-route.js asserts the
route hands back what the query ordered, because the wizard's own dropdown
shows the same list and "the first domain" has to mean one thing.

**ONE THING TO DECIDE WHEN IT IS BUILT:** whether a domain already carrying
a published site is marked. The pairing does not skip them — checkWant()
refuses a taken hostname at enqueue time, which is correct but arrives as a
row-by-row refusal after the file is written.

### NEXT — build seven sites from one CSV instead of seven forms

**Edwin, 19 November:** *"is there a way that instead of filling each form
we can upload a csv file with the 7 business name, addresses, phone
numbers, make it default that they all will be 24 hours and the first site
will get the first domain assigned, the second site will get the second
domain assigned and so on"*

**DECIDED WITH HIM, 19 November:**

- **Positional domain pairing, WITH a preview table before anything
  builds.** Row 1 → first domain, row 2 → second, as he asked.
- **Row N gets layout N**, through the seven Cloudflare designs, each with
  its own image set. This is what Way A was built for.
- 24-hour opening times as the default for every row.

**THE CSV CARRIES ONLY WHAT VARIES** — business name, address, phone. Trade,
city and anything else shared is taken ONCE from the form above the upload.
The subdomain prefix is derived from the business name, exactly as step 3
derives it now.

**SEQUENTIAL. NEVER PARALLEL.** `resetUserDirs()` wipes `dist/user_<id>`,
which is ONE FOLDER PER USER, and `runLocalOptions.js` deliberately calls it
BETWEEN generating and writing so a failure leaves the previous site
standing. Seven builds at once would wipe each other's folder mid-write.

    ONE BATCH JOB, NOT SEVEN JOBS.

**IT IS A BACKGROUND JOB, NOT A REQUEST HE WAITS ON.** The note in
`runLocalOptions.js` puts the writing alone at ~170 seconds; seven rows is
twenty to twenty-five minutes. It needs a progress table and a per-row
result, because row 4 failing leaves rows 1–3 LIVE and rows 5–7 never
started — and the natural instinct, re-running the whole CSV, would rebuild
three sites that were already fine.

**WHY THE PREVIEW TABLE IS NOT OPTIONAL.** `/api/cloudflare-domains` sorts
`{ domain: 1 }`, so the pairing is alphabetical. Add a domain, or disable
one, and EVERY ROW SHIFTS — row 3 lands on a domain meant for row 4, the
build succeeds, and nothing on any screen says it went to the wrong place.

    POSITIONAL PAIRING IS A PROMISE ABOUT A LIST THAT NOBODY
    PROMISED TO KEEP IN ORDER.

The table resolves row → domain → prefix → layout and makes him confirm it
before the first build starts. He chose this over bare positional and over
a `domain` column in the CSV.

**A PARSER ALREADY EXISTS TO BORROW:** `utils/blog/csvTopics.js`.

### NEXT — the Cloudflare prompts: the copy reads as confusing

**Edwin, 18 November, with the first three batch sites live:** *"we only need
to work on the prompts because the text is confusing but no now."*

**NOT SCOPED YET, AND NOT STARTED.** What is known: three sites are live
through the batch, built by Quarry, Harbor and Atlas, and the WORDS on them
read badly enough to be the next thing worth fixing. Which pages, which
sections and whether it is one voice or all six is the first question to
ask him — the six voices differ on purpose, so "the text is confusing"
could be one brief, one structure, or the shared rules in `prompt.js` that
all of them inherit.

**START BY READING THE LIVE PAGES, NOT THE PROMPTS.** The prompts are what
was asked for; the pages are what came back, and the gap between them is
the actual fault. Ask him which of the three sites reads worst.

### ~~NEXT~~ CLOSED 23 October 2026 — blogs on a pool of domains, across several Cloudflare accounts

**SHIPPED. The plan below is kept as the record of why it is shaped this way;
it is no longer work to do.** Everything in "Order of work" landed between
22 and 23 October: `scrub()` takes its secrets as an argument, `cfApi()` and
`childEnv()` take credentials, `credsFor(blog)` is the one place that decides
which account a blog belongs to, tokens are stored encrypted under
`CF_TOKEN_KEY`, the `CloudflareAccount` model and `/admin/blog-domains` exist,
and the create form is a prefix plus a dropdown of the pool's domains. The app
also provisions its own Bulk Redirect list and rule. Verified end to end on a
brand-new account (Gomanzo / `us-law-firms.gomanzo.com`).

**NOTHING IS OPEN FROM IT.** The two items left in "Open, and his call"
below — per-account project-name uniqueness, and asking Cloudflare directly
about the account count — were both dropped by Edwin on 25 October. See
*Deliberately dropped*. Read that subsection as history, not as a to-do list.

Agreed with Edwin on 21 October, for 22 October. This is "product B" from
the earlier backlog, and the shape he settled on.

**WHAT HE WANTS A CUSTOMER TO SEE.** A text box and a dropdown:

    [ hvac ] . [ clientdomain.com ▾ ]     Create

That is the whole interaction. No Cloudflare credentials, no CNAME to
paste, no registrar. He manages the DNS for all 20 domains, so when the
zone is on the same Cloudflare account as the Pages project, **Cloudflare
writes the DNS record itself** and the customer does nothing at all.

**WHY SUBDOMAINS ONLY, AND IT IS NOT A PREFERENCE.** Cloudflare Pages will
attach a SUBDOMAIN whose zone is anywhere — the owner adds a CNAME to
`<project>.pages.dev` at their own provider. An APEX domain must be a zone
on the same account, with its nameservers pointed at Cloudflare. Offering
apex means taking over a client's nameservers; decide once that we do not.

**WHY TWENTY ACCOUNTS.** Cloudflare caps **100 Pages projects per account**
and the docs say it is not routinely increased. One blog is one project.
Edwin wants the headroom up front rather than a migration at 80.

  - He is well under 100 today — 20 clients at a few blogs each is ~60.
    This is bought headroom, not a present constraint.
  - **ASK CLOUDFLARE FIRST.** Agencies do run multiple accounts, but
    opening twenty specifically to get past a per-account limit is worth a
    direct question rather than an assumption, and they have a
    partner/tenant arrangement built for exactly this shape. Not verified;
    do not build around twenty logins before he has asked.

**THE ACCOUNT IS CHOSEN BY THE DOMAIN, NEVER ROUND-ROBIN.** The Pages
project must sit on the same account as the zone or the automatic DNS
stops and we are writing CNAMEs across accounts by hand — which is the one
thing this design exists to avoid. So:

    Domain { domain, cloudflareAccountId, tokenRef, label, enabled }

and every blog on that domain lands on that account, for ever.

#### The real work: credentials stop being global

The dropdown is an afternoon. THIS is the job, and it touches the path
that publishes live sites.

`process.env.CF_ACCOUNT_ID` and `CF_API_TOKEN` are read in **eight places**
across two files:

    utils/blog/cloudflare/deploy.js    childEnv()   x2
                                       scrub()      x2
                                       cfApi()      x2
                                       two /accounts/ path builders
    utils/blog/cloudflare/redirects.js the account() path builder

Each becomes a parameter. The seam already exists and is better than it
looks: `deployBlog({ blog, ... })` ALREADY takes the blog, so the
credentials can be resolved once from `blog` at the top and passed down.

Exports that need the extra argument: `cfApi`, `childEnv`, `scrub`,
`findZone`, `listZones`, `ensureProject`, `attachDomain`, `detachDomain`,
`ensureDnsRecord`, `removeDnsRecord`, `pointDomainAtProject`,
`releaseDomain`, `deleteProject`, and `redirects.js`'s account path.

Only two files call in from outside — `render/publishBlog.js` and
`routes/staticBlogsRoute.js` — so the blast radius is small.

**`scrub()` IS THE SECURITY-CRITICAL ONE AND IT IS EASY TO MISS.** It
redacts secrets out of anything that might be logged or thrown, and it
does it by reading the env. Hand it per-account credentials and the
instant it is still reading `process.env` it redacts the WRONG token —
so a live token reaches a log file in cleartext, silently, in exactly the
failure path where output gets dumped. Do this one first, test it first,
and assert on a token that is NOT the env one.

#### Order of work

1. **`scrub()` takes its secrets as an argument.** Alone, with its own
   tests, before anything else moves. Assert that a token passed in is
   redacted and that one left in the env is not mistaken for it.
2. **`cfApi()` takes credentials.** Everything else goes through it.
3. **`childEnv()` takes them.** This is what wrangler runs with.
4. The remaining helpers, one at a time, each still green.
5. **A `credsFor(blog)` resolver** — the only place that decides which
   account a blog belongs to, and the only place that reads a token store.
6. **`Domain` model + the dropdown**, which is the easy end.

**LEGACY FIRST, AS WITH `shape` AND `angle`.** Every existing blog has no
account id. `credsFor()` must return the env credentials for those, to the
letter, and there must be a test saying so before step 1 lands. Edwin has
live blogs on the current account; they must keep deploying unchanged.

#### What leads

`test-cloudflare-deploy.js` — 67 tests, and it already sets and restores
`process.env.CF_*` around its cases (lines ~116 and ~297), including one
that deletes them to prove the no-credentials path. That env-juggling is
what has to become argument-passing, and those tests are the spec for it.

`test-static-blogs.js` (198) covers the create flow the dropdown replaces.

#### Open, and his call

  - **Where the twenty tokens live.** One `.env` with twenty names does
    not scale and is twenty secrets in one file. Earlier note stands: a
    Cloudflare token for this product must be stored REVERSIBLY (encrypted
    at rest), unlike licence keys which are hashed.
  - **Project name uniqueness** is per account, not global. Two clients
    can now both have `hvac-blog` on different accounts. Check
    `projectNameFor()` does not assume otherwise.
  - **`CF_REDIRECT_LIST`** names a list inside an account. Twenty accounts
    means twenty lists, or the redirect feature is per-account too.
  - **The content risk moves to the client's domain.** A blog at
    `blog.clientdomain.com` is part of that business's site for ranking.
    That is the upside, and it is also why the angle/shape work shipped
    first.

### CLOSED 25 October 2026 — two suites that had never run, and seven weeks of rot

`test-blog-batch.js` and `test-blog-routes.js` were written on **3 September
2026**. They were first executed on **25 October**. Thirty-six tests, seven
weeks, and the only coverage anywhere of charging a customer per post.

**WHY THEY NEVER RAN.** Both open with

    if (!process.env.MONGO_URI) { console.log('…set MONGO_URI…'); process.exit(0); }

and neither was in `deploy.sh`. So nothing ran them, nothing complained, and
nobody chose that. They needed a real database on purpose — the header of
`test-blog-batch.js` says why, and it is right: *"everything here turns on
conditional updates — charge once, claim once, stop cleanly — and a mock of
Mongo would only prove that the mock agrees with itself."*

**WHAT SEVEN WEEKS DID TO THEM.** Three separate drifts, none of them in the
code under test:

1. **Two days of life.** `models/User.js` renamed `password` to `passwordHash`
   on **5 September**, 48 hours after the fixtures were written. Every test in
   both files died inside its own `seed()` from then on — all 16 reporting the
   identical message, which is what a fixture failure looks like.
2. **The quality gate learned to retry.** The stub returned sixty words of flat
   prose with no keyword and no numbers. `checkPost()` failed it as `short`,
   `keyword-meta`, `keyword-heading` and `keyword-body`, all four of which are
   in `REWRITE_WORTHY`, so `blogGenerator` did exactly its job and asked the
   model a SECOND time for every post. The three tests that count model calls
   read 4 instead of 2, 6 instead of 4, 2 instead of 1.
3. **Six words is the whole opening key.** `crossCheck()` reduces an opening to
   `first[0].toLowerCase().split(' ').slice(0, 6).join(' ')`. The replacement
   stub opened every post with *"A tank that has run for N years…"* — varied by
   a digit in the SEVENTH word. Four openings that looked different to the eye
   were one opening, and `varied posts produce a clean report` said so.

**THE FIX WAS THE FIXTURE, NOT THE EXPECTED NUMBERS, AND THAT WAS THE WHOLE
DECISION.** Changing `2` to `4` would have gone green in one edit and thrown
away the only assertion standing between a customer and being charged twice —
and it would have broken again the next time the quality bands moved. The stub
now writes ~980 words that pass the gate clean: keyword in the title, the meta
and one heading, exactly once in the body, every anchor verbatim in its own
paragraph, money link in section 0, fourteen concrete markers per hundred
words, and an opening whose FIRST six words differ per slot.

**WHAT THE 36 TESTS THEN SAID: nothing was wrong with the application.**
Charged once per post. A requeued job writes nothing and charges nothing. Out
of credits at 2 of 5 — stopped, two paid posts still publishable, 10 credits
left, slots 3-5 untouched. A failed post not charged for, its neighbours'
dangling placeholders repaired. A transient failure retried and charged once.
`/write` refusing with 402 and leaving the campaign a draft. A second `/write`
reporting the batch instead of starting a second one. Another site refused a
campaign id. A duplicate confirmation not overwriting the real post id.

**THE GATE THEY GOT.** `deploy.sh` starts MongoDB itself and **refuses to
deploy** if it cannot — not a warning, because a warning seen fifty times is
not a warning. `SKIP_DB_TESTS=1` is the way past and is deliberately ugly.
Four paths were tested before it shipped: no database (refuses, exit 1),
`SKIP_DB_TESTS=1` (skips, says SKIPPED not passed), database up (runs both with
the scratch URI), a suite failing (refuses, prints the exact command to repeat
it).

### THE LESSON OF 25 OCTOBER — a test nobody runs is a test that rots

    A SUITE OUTSIDE THE GATE IS NOT COVERAGE YOU HAVE NOT MEASURED YET.
    IT IS COVERAGE THAT IS DECAYING, AT THE SPEED THE CODE CHANGES.

Two days. That is how long `test-blog-batch.js` matched the schema it was
written against. Nothing announced it, because nothing ran it — and the file
sat there for seven weeks reading exactly like insurance.

This is the fourth shape of the same flaw in this file:

- `test-deleted-posts.php` outside the loop because the loop runs `node`
- `test-admin-tabs.php` at 6 passing / 23 failing, unnoticed
- the two Cloudflare suites, written and never gated
- these two, which needed a database and so were quietly exempted

**AND THE SECOND HALF, WHICH IS WORSE:** a suite that SKIPS when its
prerequisite is missing must never be dropped into a gate as-is. `exit(0)` on a
missing `MONGO_URI` plus a green deploy is a lie told confidently. Either the
gate supplies the prerequisite — which is what `deploy.sh` now does — or it
refuses. There is no third option that is honest.

### CLOSED 24 October 2026 — the front-page picker became a list you can read

Asked for as *"number the dropdown articles"*, and it could not stop there.
Edwin, a message later: *"besides number them I want the article be linked
to the actual article so I can click it and check them."*

**WHICH ENDS THE `<select>`.** Options are plain text. They cannot hold a
link, cannot be numbered without putting digits in the label, and cannot be
read without being opened. Choosing a front page from thirty titles you
cannot click is choosing blind.

It is a folded table now: **#**, the **title as a link**, and a **Make front
page** button per row. Folded because thirty rows above "Plan a campaign" is
the crowding the Articles screen was moved out to fix.

**WHAT THE CODE GETS RIGHT THAT IS EASY TO GET WRONG**

- **Only live articles are linked.** One written and scheduled has no page
  yet; a link to it 404s, which reads as a broken blog rather than as an
  article waiting for its day.
- **A blog never deployed links to nothing.** Articles can be written,
  scheduled and long past their date while the site still does not exist.
- **"Live" uses `isLive()` — the renderer's own rule**, so the picker and
  the published site cannot disagree about what is on the internet.
- **The current front page wears a badge, not a button.** A control offering
  to make the front page the front page is a control that does nothing,
  sitting in the one row somebody is looking for.

**THE NUMBERING CLASH, ANSWERED IN WORDS.** The Articles screen numbers its
rows too, over EVERY article on the blog; these count only the pillar ones.
On a blog of 171 with a 30-post pillar, "7." means two different articles on
two screens one click apart. The note under the table says so out loud —
the third of the three options written up the day before, chosen because the
numbers mean different things and should therefore LOOK different rather
than quietly collide.

### CLOSED 24 October 2026 — the page now says what is actually at `/`

Three states looked identical on the screen and are not identical on the
internet:

- nothing chosen, so the OLDEST live article is serving
- chosen and live, so that one is serving
- **chosen but NOT LIVE YET**, so something else is serving until its day

The third is the one that matters. *"Front page: Article 20"* was a true
statement about the setting and a false one about the site, and nothing on
the page said which it was.

`servingArticle()` works the oldest live slot out from the campaigns already
loaded — free, they come with their slots — then fetches exactly one post by
campaign and slot. **It degrades honestly:** if that post is not there the
page names nothing rather than guessing, because naming the WRONG article is
worse than naming none. It is a confident answer to "what is my front page"
that happens to be false.

### CLOSED 24 October 2026 — my own feature linked to a 404

**Edwin clicked article 1 in the new list and got "That page is not here" —
on his own front page.**

The front-page article is served at the domain and DELIBERATELY NOT at its
own slug: two addresses for one article is one article competing with
itself. So `/how-ai-legal-research.../` does not exist.

The loader decided "is this the root?" with `blog.homeSlug === post.slug`,
which is only right when something has been CHOSEN. With nothing chosen the
oldest live article is the root — and every article got a slug link,
including the one answering for the domain.

**That is the state every new blog starts in**, and every test had set
`homeSlug` to avoid it.

The root is now worked out properly: the chosen article if it is live, else
whatever is standing in. Nothing was wrong on any published site — the fix
is to the admin page, so deploying it corrected every blog at once with no
republishing.

### CLOSED 24 October 2026 — the folds now look pressable

Edwin: *"Could you make the word show and change buttons without removing
the arrows. I want the user to understand they can press the buttons."*

A `<summary>` is grey text with a four-pixel triangle. It IS a control and
it does not look like one.

The verb wears an outlined button; the triangle stays. **Both halves
matter** — the button says "press me", the triangle says "this opens
downwards rather than going somewhere".

**THE SPAN IS NOT A REAL `<button>`, DELIBERATELY.** The `<summary>` is
already the control: focusable, operable with Enter, announced as a
disclosure. A button inside it is a second control nested in the first, and
a keyboard user would tab onto something that does nothing on its own.

**AND THERE IS A TEST THAT FAILS IF THE TRIANGLE EVER GOES.** Every CSS
recipe for styling a summary opens with `list-style: none` or by hiding the
WebKit marker, because the triangle is in the way of a tidy button. It is
not in the way, and removing it was the one thing the request ruled out.

### THE LESSON OF 23–24 OCTOBER — a fixture too thin to tell right from wrong

**Three times in two days, a test passed because its fixture could not
express the difference it claimed to check.**

- **One live article where two were needed.** *"A live article is a link to
  the live article"* had a single live article — which is always the root,
  and the root is served at the domain rather than at its slug. The fixture
  could never show a slug link at all. It passed only because the code was
  ALSO wrong, linking the root to its slug. Fixing the code broke the test.
- **Three campaigns where six were needed.** *"The folds say they can be
  pressed"* looped over every `<summary>` believing it checked both. The
  campaigns table only folds above five, so there was one. Removing the
  campaigns button survived it untouched.
- **One summary where two existed**, which is the same failure stated from
  the other side.

Plus two more in the same window: a guard made invisible by its own
`try/catch`, and `if (room.ok)` → `if (true)` passing because a failed check
has no count and the arithmetic reads that as "plenty of room".

    A GREEN TEST PROVES THE FIXTURE AND THE CODE AGREE.
    IT DOES NOT PROVE THE FIXTURE COULD HAVE DISAGREED.

Mutation is what finds these, and every one of them was found that way —
never by reading the test, always by breaking the code and watching nothing
happen. **When a mutant survives, suspect the fixture before the assertion.**

### CLOSED 23 October 2026 — the app sets up its own Bulk Redirects

**THE MANUAL STEP THAT SCALED WITH THE CLIENT LIST, AND IT IS GONE.**

Every Cloudflare account in the pool needs its own `blog_pages_dev` redirect
list AND its own rule. Both are account-scoped; neither can be shared. That
was ten accounts, ten trips to the dashboard, and one chance each to forget.

**FORGETTING IS SILENT.** A blog whose account has no list still deploys and
still works — it just also answers on pages.dev, which is the duplicate the
list exists to remove. Nothing on any screen says so. Edwin found it twice,
on two different accounts, by clicking a pages.dev address and noticing.

`ensureRedirectList()` and `ensureRedirectRule()` in `redirects.js`, reached
from `redirectPagesDev()` on the first publish. Proven end to end on a brand
new account the same day: project created, domain attached, DNS written,
list and rule created, redirect live, and the Cloudflare dashboard never
opened.

**THE DECISION THAT MATTERS MOST: IT ADDS ONE RULE, IT NEVER PUTS.**

Cloudflare's PUT on a ruleset REPLACES every rule in it. Building that body
from what we happened to read deletes every other redirect rule on the
account the moment the read is incomplete — and these are CLIENTS' accounts.
`POST /rulesets/{id}/rules` adds one and leaves the rest alone. There is a
test whose only job is to make a future PUT impossible to introduce quietly.

**THREE THINGS IT REFUSES TO DO**

- **Create a list when the account could not be read.** A revoked token and
  a missing list both come back `ok: false`. `findRedirectList` now returns
  `noList` for a genuine miss, and only that creates — same shape as
  `findZone`'s `noZone`, same reason: *a failure to ask is not an answer*.
- **Report success when the list was made and the rule was not.** A list
  with no rule does nothing. An account set up entirely by this code would
  otherwise be set up wrong, silently, in exactly the way this change exists
  to end.
- **Add a second rule** to a ruleset already pointing at the list.

**WHAT IT DOES NOT HEAL:** a list made by hand with no rule. That was the
state Edwin had on Alvaro Ciceron. The app only adds a rule beside a list it
created itself, so the state cannot recur — but an existing one is not
repaired.

**AN EQUIVALENT MUTANT, DELETED RATHER THAN DOCUMENTED.** `ensureRedirectList`
opened with `if (found.ok) return found;` — the happy path, spelled out.
Removing it changed nothing any test could see, because `!found.noList` is
already true for a list that WAS found. A line no test can observe is a line
somebody will one day "fix" in the wrong direction, so it went, with a
comment saying why.

Suite: `test-redirects` 27 → 37. Eight mutants, seven killed, one equivalent.

**Cloudflare is hinting at the end of Pages.** The first publish on the new
account failed once with code 8000000 and wrangler said *"Workers are the
recommended way to deploy all new projects."* The retry worked and the
failure was transient — but if new Pages projects are ever restricted, the
whole pool design needs rethinking. Worth watching rather than acting on.

### CLOSED 23 October 2026 — test-brand-name.js caught me typing the brand

**A guard earning its keep, on a deploy that correctly refused to ship.**

The Bulk Redirect code above wrote "Three Comets" by hand three times — the
list description, the rule description, the ruleset name. `./deploy.sh`
stopped, named the file and the count, and nothing reached the server.

They are labels on CLOUDFLARE's side, sitting in a client's dashboard saying
what created them. That is still the brand, and this app has been renamed
twice — each time leaving strings in files nobody thought to search. Which
is precisely why `APP_NAME` lives in a module that takes no dependencies: so
code that only wants a name only has to take one.

`redirects.js` imports `APP_NAME` now. The labels follow a rename instead of
being left behind on ten accounts nobody will ever look at again.

### CLOSED 23 October 2026 — the front page comes from a pillar campaign

Edwin: *"I want only pillar articles to be eligible to be the front page."*
It is how he already worked — the pillar campaign is the first thing he
builds on a blog and the front page is set from it. The picker was the only
part of the app that did not know.

**IT CLOSED THE UNBOUNDED DROPDOWN AS A SIDE EFFECT.** 171 `<option>`
elements on the plumbing blog became about thirty, and the control stops
growing with the blog: pillar campaigns grow it now, and there are one or
two of those. The page also stops pulling every article out of Mongo to
draw a `<select>`.

**WHICH FORCED THE ARTICLE COUNT TO MOVE IN THE SAME COMMIT**, exactly as
the comment above `blogPageSpec()` had been warning since the Articles
screen shipped. The button was `articles.length`, honest only because the
page loaded every article FOR THE DROPDOWN. Narrowing the list without
moving the count would have made it read "30 articles" on a blog holding
171 — a plausible number in exactly the right place, one click from an
Articles screen saying otherwise. It comes from `countDocuments()` now.

**THE GUARD THAT NEARLY WENT WITH IT.** `${articles.length ? ...}` did not
wrap the picker. It wrapped Publish, Timezone, Articles and Google Search
Console — it meant "has this blog written anything". Narrowing `articles`
would have hidden all of that from any blog without a pillar campaign.
It reads `articleCount` now, with a comment saying why.

**FOUR EXISTING TESTS NEEDED NEW FIXTURES.** They used a bare blog with no
campaigns, which can no longer have a front page chosen at all. Their
assertions were right; their fixture had stopped describing a real blog.

No grandfathering branch was written: every front page Edwin has was already
a pillar article, and a branch for a case that does not exist is the
"untested foresight" this file already has a scar from. A stored non-pillar
slug would still RENDER — `homeOf()` does not care — it simply would not be
offered in the picker.

Suite: `test-static-blogs` 233 → 239. Six mutants, six killed.

### CLOSED 23 October 2026 — the pages.dev redirect went to the wrong account

**The FOURTH instance of the same wiring gap, in one week.**

Edwin clicked a blog's `.pages.dev` address and it did not redirect to the
custom domain. Both call sites in `deploy.js`:

    774:  const pagesDev = await sendRedirect({ project, domain, fetchImpl });
    902:  const pagesDev = await dropRedirect({ project, domain, fetchImpl });

`redirectPagesDev` and `releasePagesDev` both ACCEPT `creds`. Neither call
passed one, so every pool blog's redirect was written into the SERVER'S Bulk
Redirect list. Not wrong — **inert**. The lists are account-scoped and a
`.pages.dev` hostname is served by the account its Pages project lives on,
so a perfectly valid entry sat somewhere the traffic never passes.

**Nothing complained, by design.** `redirectPagesDev` never fails a deploy
("a blog with no redirect is a working blog with a duplicate-content
problem"), and the write SUCCEEDS — against the wrong account.

The release half is worse: removing from the wrong list removes nothing and
reports success, so **a deleted blog's redirect survives its own deletion**,
pointing at a domain that no longer serves anything.

Confirmed from Edwin's dashboard: the southbayhomeinspections blog's entry
was sitting in the scottaguirre170283 list.

**WHY THE TEST THAT EXISTED FOR THIS DID NOT CATCH IT**

`test-cloudflare-deploy.js` already had a test named *"pointDomainAtProject
CARRIES THEM THROUGH EVERY STEP IT TAKES"*, written to prove credentials
reach every step. It passed throughout.

It stubbed the redirect step with `async () => ({ ok: true })` — **a stub
that ignores its arguments and records nothing**. Stubbing was right; the
module is required lazily to break a cycle and a test should not reach
through a module cache. Stubbing and then never asking what the stub was
handed is what made a test named for every step a test of two steps in three.

    A STUB THAT RECORDS NOTHING CANNOT FAIL. It can only make the test pass.

The stub now records. Four tests, six mutants, six killed. A sweep of
`deploy.js` found fifteen helpers taking `creds` and zero call sites
missing it.

### CLOSED 23 October 2026 — the 302 that was not there

**A measurement lesson, and the mistake was mine.**

I fetched two redirect URLs with my own fetch tool, got `302 Found` both
times, and reasoned from it: Google shows the SOURCE for a 302, therefore
the duplicate stays indexed, therefore the whole `blog_pages_dev` mechanism
does not do its job. I ranked Edwin's options around it and told him the
configured 301 was being ignored.

Edwin ran `curl -s -o /dev/null -D -` against three of them. **All 301**,
correct `location:` headers, path preserved.

My tool was misreporting the status. The "preserve query string is being
ignored" observation came from the same reading and is equally void.

    ONE READING FROM MY OWN TOOLING IS NOT A MEASUREMENT.

Especially not when the conclusion is "a thing we just built does not
work". The user has `curl` and a browser — the actual clients, talking to
the actual server. Ask for a second instrument BEFORE building an argument,
not after being contradicted by one.

The `creds` bug above was real, and it is worth noticing why: it was
confirmed by an entry visible in Edwin's Cloudflare dashboard, not by
anything my fetch tool said.

### CLOSED 22 October 2026 — the zone check was asking the WRONG ACCOUNT

**The first thing Edwin hit the first time he used the pool, and the third
wiring gap of the same session.**

He added a second Cloudflare account for `site-book.net`, added the domain
against it, created
`cutting-edge-plumbing-techniques.site-book.net` — and the screen told him
**"No domain in your Cloudflare account matches"**.

The blog was perfect. The CHECK was wrong:

    const zone = await findZone({ domain });      // no creds
    const owned = await listZones();              // no creds

`findZone` and `listZones` both take an optional `creds`. Neither got one,
so `cfApi` fell back to the environment and asked the OLD explr-home.com
account whether it owned `site-book.net`. Of course it did not.

**THE SHAPE, AGAIN: an optional credentials argument does not complain when
you forget it. It answers about somewhere else.** Both halves were correct
— the helpers had been taught about per-account credentials, the blog was
bound to the right account one line earlier — and nothing wired them
together. Same as `angle` reaching the UI on neither product; same as
`creds` missing from `findRedirectList`.

**A false warning here is worse than no warning.** It fires at the one
moment the screen exists to make somebody doubt their domain, it would have
fired on EVERY blog created on EVERY pool domain, and the lesson it teaches
is "that alarm is always wrong, click past it" — which is precisely the
alarm being disabled by habit instead of by decision.

**The fix**, in the create handler:

- `credsFor(blog)` resolved into a `try/catch` — **the blog already exists
  by this point**, so letting that throw escape would turn a created blog
  into a 500 page
- `findZone({ domain, creds })` and `listZones({ creds })`
- an unresolvable credential SKIPS the check rather than warning, which is
  the rule the comment above it already stated: *a failure to ask is not a
  failure to match*

**Four tests, and the first one is the only shape that could have caught
it:** it asserts on `zones.findCalls[0].creds` — WHAT WENT OVER THE WIRE —
because the return value is identical whether the right account was asked
or the wrong one. Six mutants, six killed, including re-introducing the bug.

Checked every other caller of `findZone`/`listZones` across `routes/` and
`utils/`: there are none. This was the only one.

### CLOSED 25 October 2026 — the zone check moved to the screen where the mistake is made

Edwin, reading the note left on the entry above: *"Move the zone check from
the customer's create form to `/admin/blog-domains`, at the moment a domain is
added to the pool. It's an admin mistake, caught on an admin screen, instead
of firing on every create forever."*

**WHAT IT WAS DOING.** From 19 October, `POST /static-blogs` created the blog
and then asked Cloudflare whether the domain was a zone on the blog's account.
It earned that place: Edwin had typed `all-bout-hvac-explr-home.com` meaning
`all-about-hvac.explr-home.com`, a campaign was approved, three articles were
written and charged for, and the first thing to notice was the publish screen.

**WHY IT STOPPED BELONGING THERE.** The input it guarded is gone. Since
22 October the customer types a PREFIX and picks the domain from the pool, and
the app supplies the dot — so the only mistake left is an admin adding a pool
domain against an account that does not hold its zone. One row per domain,
written once, being re-checked after every blog any customer ever creates.

**AND IT REFUSES NOW, WHERE IT WARNED BEFORE.** That is the part worth
reading. On the create form a refusal would have been wrong: a blog on a
domain Cloudflare does not host is a legitimate thing to want — the owner
points the DNS himself and everything else works. A POOL domain is not that.
The pool exists BECAUSE the zone is on the same account as the Pages project,
which is the thing that makes Cloudflare write the DNS record itself. A pool
row where that is untrue turns the automatic half of this product off,
silently, for every blog ever created on it.

**THE CASE THAT IS NOT COLLAPSED.** `findZone` answers ok:false both for
"this account does not hold it" and for "this token cannot read zones", and
only the first carries `noZone`. Only the first refuses. The second stores the
domain and says the check could not be made, with the reason and a nudge at
`Zone:Read` — refusing on a permissions problem would block a correct domain
on the strength of a check that never ran, and storing it silently would teach
nobody anything. The same page appears when `credsForAccountId` throws for a
disabled account or a token that will not decrypt.

**`credsForAccountId(id)` IS NEW, and it is a split rather than an addition.**
The admin screen holds the `CloudflareAccount` it is about and has no blog to
ask on behalf of. The alternative was passing `{ cloudflareAccount: id }` as a
pretend blog, which reads like a trick and invites somebody to pass a real
blog's id into the wrong argument. Every refusal inside it is `credsFor()`'s
refusal, unchanged, and `undefined` for "no account named" stays in
`credsFor()` where it belongs.

**SIX TESTS MOVED** from `test-static-blogs.js` to `test-blog-domains.js`,
including the one that asserts the check asks the account the DOMAIN is on
rather than the environment's — the bug that cost Edwin an evening on
`site-book.net`. The `findZone` stub went with them: **a stub for a function
the route no longer calls can never fail, it can only make a test pass**, and
this file had already been caught by exactly that once.

**RUN, NOT JUST SYNTAX-CHECKED, AND IT MATTERED.** The staged `node_modules`
made it possible to run the suites in the session for the first time:
`test-blog-domains.js` 42, `test-static-blogs.js` 249, `test-cloudflare-accounts.js`
33, all green. The FIRST run failed one test with `TypeError: log.warn is not a
function` — `utils/logger.js` has `error`, `security`, `generation`,
`external`, `info` and `debug`, and no generic `warn`. A syntax check could
not have seen it, and neither could I: I wrote it from habit.

### ~~QUEUED~~ CLOSED 25 October 2026 — the "did you mean" suggestion is gone

**DELETED, and it was not dead code — that is worth saying because I told
Edwin it was.** `suggestZoneFix()` was still called on every mismatched
domain and its answer still rendered. What was dead was the only path that
could reach a non-empty answer.

What went: the function and its export from `deploy.js`; the import, the
`listZones()` call, the log field and the "Did you mean …?" branch in
`staticBlogsRoute.js`; four tests in `test-cloudflare-deploy.js`; the
`listZones` stub and two tests in `test-static-blogs.js`.

What stayed: **the warning**, still tested, still naming the hostname that
could not be found. And **the test that the zone check asks the blog's own
account** — the one that caught the false warning on `site-book.net`.

`listZones()` survives in `deploy.js` with its two tests and no caller in the
app, with a comment saying so in plain words. Delete it with its tests if it
is still unused next time somebody reads it.

**THE BETTER IDEA FROM THIS ENTRY SHIPPED THE SAME DAY** — see the next
entry. The check moved to `/admin/blog-domains`.

`suggestZoneFix()` in `utils/blog/cloudflare/deploy.js`, and the branch in
`staticBlogsRoute.js` that rendered it, existed for one incident: Edwin typed
`all-bout-hvac-explr-home.com` meaning `all-about-hvac.explr-home.com` —
one dot became a hyphen, and the app found out only at publish time, after
a campaign was approved and three articles were written and charged for.

**THAT TYPO CAN NO LONGER BE MADE.** The domain comes from a dropdown. What
a customer types is the prefix, and a mistyped prefix is still a perfectly
valid hostname under a zone we own, so the lookup finds it.

**The zone check itself STAYS**, and since 22 October it asks the right
account (above). It catches a real admin mistake: a domain added to the
pool against an account whose zone list does not include it.

**What should still go** is the Levenshtein-style suggestion and its
wording — "Did you mean …?" — which can only ever suggest the domain the
customer already picked from a list. It is now at least drawn from the
correct account's zones, so it is harmless rather than actively
misleading; it is still code nobody can explain.

**Better still:** move the zone check to the admin screen, at the moment a
domain is ADDED to the pool. It is an admin mistake, caught on an admin
screen, instead of on every customer's create form for the rest of time.
`test-static-blogs.js` has the coverage to move with it.

### CLOSED 22 October 2026 — the admin form stored whatever you gave it

**Two failures, one screen, both found by Edwin using it for the first
time.**

**One: the page was reachable only by typing the URL.** `/admin/blog-domains`
shipped with nothing linking to it from anywhere. Edwin found it because he
was told the address. That is the exact failure `appSidebar()`'s own comment
warns about — *a tool that is not linked from somewhere a customer looks is
a tool nobody uses* — committed again a month later by the person who had
just read the warning.

Fixed with a **Blog domains** item in the Admin dropdown, which lives in
`public/js/currentUserInfo.js` inside the block already gated on `isAdmin`.
`test-app-header.js` now RUNS that script for each role against a fake
`/api/me` rather than scanning its source — because whether a link sits
inside the `isAdmin` block is behaviour, and a regex over the source cannot
tell a link inside that block from one just above it. The customer test is
the half that matters: moving the `<li>` one line up still satisfies "an
admin can see it" while handing every customer a door that answers 403.

**Two: the form accepted anything.** Edwin opened it and his browser, reading
"text field followed by password field" as a login, autofilled his EMAIL
ADDRESS into the account ID and a SAVED PASSWORD into the token. The handler
had no shape check and no verification: it would have sealed that password,
stored it, redirected, and shown a tidy new row. **The first sign of trouble
would have been a deploy failing weeks later with a raw Cloudflare error
naming neither the form nor the row** — the same shape as the per-field
credential fallback caught in `cfApi()`: the wrong value stored
successfully, discovered a long way from where it was entered.

Four changes:

- **`verifyAccount()`** in `utils/blog/cloudflare/accounts.js`. The
  credentials are used ONCE, before anything is written. It proves the
  account ID is real, the token authenticates, and the token works ON THAT
  ACCOUNT — which is the dangerous case, because a valid token for a
  DIFFERENT account authenticates perfectly and would publish a client's
  blog into somebody else's account. **It does NOT prove the token can
  write**; Cloudflare offers Pages as Read or Edit and a read-only token
  passes this and fails at the first deploy. The form says so rather than
  implying a guarantee it cannot make.
- **`cfApi` now returns `info`** (Cloudflare's `result_info`), which is what
  makes a trustworthy count possible. Additive and undefined on endpoints
  that do not page.
- **A loose shape check**, `looksLikeAccountId()`. It rejects an `@`, a
  space, a dot or a slash and nothing else. **Deliberately loose: Cloudflare
  does not publish the account ID format**, and a strict 32-hex regex built
  on a guess would one day refuse a real ID with no way around it — locking
  out an admin who has no other route in. The cheap guard answers the
  obvious mistakes instantly; Cloudflare settles the rest.
- **`autocomplete="new-password"`, not `"off"`.** The field WAS `off` and
  Chrome filled it anyway — browsers deliberately ignore `off` on password
  fields because sites used it to defeat password managers. `new-password`
  is the one value that is honoured. The account ID field is closed too,
  because a browser fills the PAIR.

Plus `public/js/passwordToggle.js` on the page, which finds every password
field and adds a show/hide eye: an API token is forty characters of noise
that sometimes has to be typed by hand off another screen, and without a
way to read it back the only way to find a typo is to submit and be refused.

**The refusal is scrubbed again at the route**, even though `cfApi` already
scrubs its own errors. Not because `cfApi` forgot — because THAT is the line
that turns the value into HTML, and a page whose safety depends on a
function three modules away continuing to behave is a page one refactor from
rendering a live Cloudflare token.

### ~~QUEUED~~ CLOSED 23 October 2026 — the project count, and the 101st blog

**Both halves done.** Edwin's Aguirre Negro account read `0 / 100` with a
blog already published on it: the count was taken when the account was
added and nothing ever looked again.

    A NUMBER THAT IS RIGHT ON DAY ONE AND SILENTLY WRONG AFTERWARDS IS
    WORSE THAN NO NUMBER. It is read as current, and the nearlyFull warning
    hanging off it can never fire.

**The refresh** — `recountAccount()` in `accounts.js`, plus a button on
`/admin/blog-domains`. It opens the sealed token, counts, and stores the
number with `projectsCountedAt`. The screen shows the age beside every
count — *checked just now*, *checked 3 days ago*, **never checked** — and
that last one is said out loud rather than left blank, because an empty
space beside a number reads as "just checked": the same lie by omission.

**It reports instead of throwing, unlike `credsFor`,** and the difference is
the question each answers. `credsFor` is asked *where does THIS BLOG deploy
to* — one right answer, so an unreadable account must stop the deploy.
`recountAccount` is asked *how full is each of these ten* — one unreadable
row is no reason to abandon the other nine.

**A failed count writes NOTHING, not even the timestamp.** Stamping
`projectsCountedAt` on a failure makes a stale number look freshly checked:
the same lie, told more convincingly than before.

**The refusal** — in the create handler, `staticBlogsRoute.js`. Cloudflare
caps Pages projects at 100 and one blog is one project. Before this the app
did not know: the customer pressed Create and CLOUDFLARE refused, in the
form of a wrangler stack trace, in front of the one person who could do
nothing about it.

**Asked LIVE, not read off the row.** The stored count is a snapshot for the
admin screen and can be weeks old; a refusal built on a stale number refuses
people who have room. One request, one account, at the only moment where
being wrong has a price. The count it fetches is then written down — creating
a blog is the moment that number changes, so the admin screen self-heals
between manual refreshes, for free.

**And a check that cannot run lets the customer through.** A revoked token,
an outage, a rate limit all come back `ok:false`; refusing on that basis
turns a transient Cloudflare problem into "you cannot create a blog" for
somebody who has done nothing wrong and can see nothing to fix. Same rule as
the zone check: *a failure to ask is not an answer.*

**TWO MUTANTS SURVIVED, AND BOTH ARE WORTH REMEMBERING.**

**One: the guard that was invisible because its own catch swallowed the
evidence.** Changing `if (room.ok)` to `if (true)` passed every test. A
failed check has no `projects`, the capacity arithmetic reads that as 0
used, decides there is room, and lets the customer through — the right
outcome for entirely the wrong reason. It also writes `projects: undefined`,
clobbering a good count, and the `try/catch` around that write — there so
bookkeeping never costs a customer their blog — hid the throw. The missing
assertion was **a failed check writes nothing**.

**Two: the same mutually-covering hole as `credsFor`, written again next
door.** Removing `recountAccount`'s "no token stored" guard changed nothing:
without it `open('')` throws, the catch produces a failure naming the
account, and both paths rejected identically. They mean opposite things —
*"has no API token stored"* means fix that one row; *"could not be read"*
means `CF_TOKEN_KEY` changed and EVERY account needs re-entering. `credsFor`
had this hole, it was found this way, and its comment says so. Pinning the
rejection is not enough; **pin the message**.

Suites: `test-cloudflare-accounts` 25 → 33, `test-blog-domains` 26 → 36,
`test-static-blogs` 224 → 233.

### ~~QUEUED~~ CLOSED 21 October 2026 — fold the campaigns table

**Done.** `<details>` in the `planned` block of `blogPageSpec()`, open at
`FOLD_ABOVE = 5` or fewer. Everything below is the reasoning, kept because
the "why a fold and not a second screen" argument applies to the next table
somebody wants to move.

Edwin, 21 October, right after the Articles list moved out: *"I was
thinking that this could be a toggler to show the table campaigns but we
can do it later."*

The same problem one table along. The Articles list was the urgent one —
171 rows — but a worked blog accumulates campaigns too, and they sit
between the timezone form and the front-page picker.

**A fold, not a second screen, and the difference is the point.** Articles
earned their own page because the list is a destination: you go there to
edit one. Campaigns are read in place — you glance at them, then use the
form below. Moving them would put the campaign list and the "Plan a
campaign" form on different screens, which is worse than the crowding.

**Where it goes:** the `planned` block in `blogPageSpec()`,
`routes/staticBlogsRoute.js`. A `<details>` element is the whole of it —
no JavaScript, and it survives the CSP that blocks inline handlers (see
the inline-handler entry below; that is exactly the trap this avoids).

**Open when there is something to see, shut when it is long.** Probably
open at five or fewer. A control that hides a blog's only campaign is
worse than no control.

### ~~QUEUED~~ CLOSED 24 October 2026 — the front-page dropdown is still unbounded

**CLOSED by deleting the `<select>` altogether** — see *CLOSED 24 October
2026 — the front-page picker became a list you can read*. Options cannot hold
a link, so numbering them was not enough: it is a folded table of pillar
articles now, numbered, each title a link to the live page, with a **Make
front page** button per row and a badge on the one already serving.

Found 21 October, while moving the Articles list onto its own screen.

The blog page's `<select>` for "Which article is the front page?" lists
**every** article the blog has. On Edwin's plumbing blog that is 171
`<option>` elements, and it grows forever — the same fault the Articles
table had, in the control standing next to where that table used to be.

It surfaced as a FAILING TEST against correct code: an assertion that
"Article 60" no longer appears on the blog page failed, because the
dropdown still names all 171 even with the table gone.

**Not urgent.** A long `<select>` is ugly and slow to scroll; it is not
broken, and the query behind it already selects `title slug` only.

**Two things move together when it is fixed:**

- the control itself — a search/typeahead, or a "choose from the Articles
  screen" link that posts the chosen id back
- `blogPageSpec()`'s article count. The button reading "171 articles" is
  driven by `articles.length`, which is honest only because this page
  loads every article FOR the dropdown. Cap the dropdown and that number
  silently becomes "how many the dropdown offers" while still reading as
  "how many exist". The comment above `blogPageSpec` says so; the fix is
  to take the count from `countDocuments()` in the same commit.

### ~~QUEUED~~ CLOSED 21 October 2026 — rename the two blog items

**Done.** The labels live in `utils/pageTitle.js` as `TOOL_WP_BLOGS` and
`TOOL_CF_BLOGS` — one source of truth, imported by `appHeader.js` and by
every page that names either tool, so the next rename is two constants
rather than twenty strings. That was the actual work; the rename itself was
the easy half.

Asked for by Edwin on 20 October, explicitly **not now**. He sent a
screenshot of the TOOLS nav and wanted two labels changed:

    Blog Automation   ->   Build WP blogs
    Static Blogs      ->   Build Cloudflare Blogs

**Why it is worth doing.** Neither current label says what the thing builds.
"Static Blogs" in particular is an implementation detail — the blogs are
static because Cloudflare Pages serves files, which is true and tells a
customer nothing. The pair also gives no hint that they are two halves of
one choice: WordPress, or Cloudflare.

**Where the labels live.** `utils/appHeader.js` is the only place the SIDEBAR
reads from:

    :344   { href: '/blog-sites',   icon: 'bi-journal-text', label: 'Blog Automation' },
    :353   { href: '/static-blogs', icon: 'bi-cloud',        label: 'Static Blogs' },

**IT IS NOT A TWO-LINE CHANGE, and that is the whole reason it is written
down rather than done in passing.** Twenty occurrences across the app,
five test files among them:

- `routes/blogSitesRoute.js:269,272` — the page title and its `<h1>`. A
  sidebar item that says one thing and a heading that says another is worse
  than either name alone.
- `routes/authRoute.js:346` — the dashboard card
- `routes/blogReportRoute.js:837` — a button back
- `routes/exportWpThemeRoute.js:298` — "Set up Blog Automation"
- `routes/pluginDownloadRoute.js:72` — "Back to Blog Automation"
- `scripts/restore-blog.js:143` — printed advice naming the Static Blogs
  screen
- tests: `test-blog-pages.js`, `test-blog-sites-delete.js`,
  `test-keyword-research.js`, `test-plugin-download.js`,
  `test-static-blogs.js`

`test-plugin-download.js` asserts the dashboard links to Blog Automation,
and `test-app-header.js` is the suite that owns the sidebar. **Do the tests
first**: this is a rename, so every failure should be a string the rename
was meant to reach, and a suite that stays green through it was asserting
on the href rather than the label.

**Leave the URLs alone.** `/blog-sites` and `/static-blogs` are bookmarked,
linked from the plugin's setup text, and in Edwin's own notes. A label is
cheap to change; a path is not. Same rule as the plugin folder.

### ~~FOR TOMORROW~~ CLOSED 20 October 2026 — the plugin's CSV hang

**Fixed, shipped in plugin 0.53.0, and confirmed by Edwin on a live site.**

What he reported: a CSV of topics uploaded in wp-admin, the spreadsheet had
only TWO columns, and the plugin got stuck. His guess was that it expected
three.

**The guess was wrong, and so was the shape of the bug.** The parser was
already tolerant of a short row — `isset()` on cells 1 and 2, so a missing
third cell becomes `''`. The column count was never the problem. It was two
separate faults that looked like one:

1. **A UTF-8 BOM before the opening quote of the first field.** In PHP a BOM
   in front of `"` means `fgetcsv()` does not see the field as quoted, so
   commas INSIDE that first cell split it into extra columns. Edwin's titles
   contain commas, so his first row shattered. Fixed in
   `class-ie-admin.php` by reading and discarding three bytes before parsing:

       if ( "\xEF\xBB\xBF" !== fread( $handle, 3 ) ) {
           rewind( $handle );
       }

2. **The spinner latched.** After the POST the buttons stayed disabled, which
   is what "stuck" actually looked like on screen. Fixed with a `pageshow`
   listener that resets `busy = false` and re-enables them — `pageshow`
   rather than `load`, because the back/forward cache restores the page
   without firing `load`.

**What settled it was the real file.** Edwin sent the actual CSV; reasoning
about the code had pointed at the wrong half twice. That is the lesson worth
keeping from this entry.

**Confirmed working** 20 October: he uploaded a two-column file in wp-admin
and the topics table filled correctly, with comma-bearing titles intact and
the third column empty. An empty `linkPhrase` is not a gap — `referTo()` in
`utils/blog/linkPlan.js` falls back to the keyword.

**Do not "fix" the parser's column handling.** It was never broken, and the
tolerant `isset()` lines above are the correct behaviour.

### ~~ALSO OPEN~~ CLOSED 20 October 2026 — the branded anchor bucket

**Fixed, deployed, and both of the open questions answered by Edwin.**

The fault, as found: `buildAnchorPool()` in `utils/blog/anchorPool.js` had a
`local ? ... : ...` branch for `semantic` and for `descriptive` — both split
after shipping service-business language onto informational blogs — but
**`branded` had no such branch**. On an `explr-home.com` blog it produced:

    All About Plumbing
    All About Plumbing's plumbing jobsite injuries
    the team at All About Plumbing

There is no team and nobody is hiring anyone. 10% of a campaign's links are
branded and `the team at …` is second in the list, so it appeared from about
15 posts up — well inside Edwin's 25-post campaigns.

**His answers, which this entry was waiting on:**

- A blog should **not** use its own name as anchor text at all. These are
  general blogs, not local businesses, so there is no brand to link on.
- The 10% goes to **`semantic`**, not `descriptive`.

**What shipped:**

- `GENERAL_MIX` in `utils/blog/anchors.js` — `branded: 0`, and its share
  folded into `semantic`:

      semantic: DEFAULT_MIX.semantic + DEFAULT_MIX.branded,

- The branded bucket in `anchorPool.js` gated on `local`, and the chosen mix
  returned alongside the pool so the planner cannot silently disagree with it
- **Edwin's own idea, shipped with it:** four semantic templates that extend
  the exact match rather than inventing a phrase — `what to know about`,
  `the basics of`, `a guide to`, `an overview of`. His words: *"just add a
  word or a couple of words at the end or at the beginning of the exact
  anchor match."*
- `test-anchor-pool.js` is at 35 tests covering this

**Still a product decision, not a bug:** campaigns planned BEFORE this fix
still carry `the team at All About Plumbing` in their stored slots. Anchors
are chosen at planning time and read back at generation time on purpose, so
nothing re-derives them. Replanning those campaigns is the only way to clear
them, and Edwin has not asked for it.

**Cleared on 29 September** — the blog report headline, filtering the blog
report, fifty campaigns in the plugin, longer posts with spread-out links, and
`test-admin-tabs.php` (52 passing, in `deploy.sh`). All five are written up in
the 29 September entries below; do not re-add them here.

**Cleared on 30 September** — **#27 DMARC**. `_dmarc.threecomets.com` now
reads `v=DMARC1; p=none; rua=mailto:hello@threecomets.com`, added at the DNS
host by Edwin. It had been `p=none` with no `rua=`: a valid record that told
receivers to do nothing and sent the reports nowhere, so it monitored into a
void. With `rua=` the providers send daily aggregate XML — who is sending as
the domain, and whether SPF and DKIM pass — which is both the early warning
for spoofing and the prerequisite for ever moving to `p=quarantine` safely.
Confirm with `dig +short TXT _dmarc.threecomets.com`.

**Still open**

*~~Resend's DKIM~~ — **closed, 30 September. It is there and Verified.**

    TXT   resend._domainkey   p=MIGfMA0GCSqG…l7BMC1wIDAQAB   Verified

SPF is two CNAMEs, `rsend` and `send`, both pointing at `forge.rmta.net`, both
verified. Sending is on; receiving is off.

**THE OLD NOTE SAID NXDOMAIN AT `resend._domainkey`, AND THAT IS THE RIGHT
NAME.** So the earlier finding was not a wrong lookup — it was a lookup run
too early. Resend's own timeline: domain added **23 Sep 21:59**, DNS verified
**24 Sep 00:37**. The check fell in that window, or just before propagation.

Two things were got wrong here, and the second is the instructive one:

1. A negative DNS answer was written down as a defect. **NXDOMAIN is a
   snapshot, not a verdict** — records get added minutes later, and nothing
   goes back to re-check a note.
2. When the dashboard showed Verified, the first explanation offered was
   "the selector name must have been a guess" — a tidy story that fitted the
   new evidence and was **contradicted by the old note, which named the
   selector correctly all along.** Reading the original note would have cost
   nothing. **A neat explanation that requires not re-reading your own
   evidence is a guess wearing a better suit.**

**Next up — Edwin asked for these on 29 September, for the following day**

*Show him a worked example of mutation testing.* He asked for this last thing
before bed, about the check described in "A flat numbered list" below: break
the code on purpose, watch the test fail, put it back. Walk it through on one
small concrete case he can follow end to end — the by_money_page URL-vs-title
swap is the natural one, since it is his own screen and the diff is two words.
The point to land: a test that stays green when you break the thing it tests
is not a test, and running it once against a deliberate break is the only way
to know which kind you have.


*~~Watch one new campaign reach `active`.~~* — **CLOSED 6 October. The fix
works.**

Edwin exported the CSV for a five-post campaign written that day and every row
read `campaign_status: active`, with `campaign_approved_date` populated. The
campaign had written and scheduled its posts and published none of them, which
is exactly the state that used to be recorded as `draft`.

**It took eight days to check because the screen could not answer it.** The
report's Campaign status filter folds `draft`, `writing` and `active` into one
bucket labelled "In progress" — a reasonable choice for a customer asking
"what is still going?", and it happens to hide the one word that settled this.
Only the CSV carries the raw value. **When a fix can only be confirmed by a
field no screen displays, say which file to open, not which page to look at.**

The old note is kept below, because the reasoning about why the earlier
evidence proved nothing is worth more than the conclusion.

---

*Watch one new campaign reach `active`.* **The generator fix has never been
observed doing the thing it fixes.**

The 29 September fix made `blogGenerator.js` re-read the campaign before
deciding its status, so a campaign that wrote posts ends at `active` instead
of being reset to `draft`. It was confirmed by the report reading
"2 campaigns · 12 posts · 12 confirmed live", both **Completed** — but that
came from `settleFinished()` promoting them at the end. **No campaign has
ever been seen sitting at `active`.**

Every campaign in the 30 September export still reads `campaign_status:
draft`, including campaign 8, which is live and publishing. That one was
created 09-28, a day before the fix deployed, so it is expected — and it
cannot self-correct, because `applyReportedStatuses()` treats `draft` as
PROTECTED and refuses to let a site overwrite it (the guard that stops a site
clobbering a campaign mid-write). It will go straight to `completed` when its
last post publishes.

So: plan one small campaign — two posts is enough — and check the CSV's
`campaign_status`. **`active` means the fix works. `draft` means it does
not**, and the evidence gathered so far cannot tell the two apart.

**Raised 29 September, not yet ruled on by Edwin**

*~~"TK Water Damage Restoration" as a branded anchor~~ — **closed, not a
bug.** The branded bucket is built from `business.name`, which the SITE sends
(`IE_Settings::business()` → `<theme>_global_settings.business_name`, falling
back to the site title), read at PLAN time and baked into `slot.moneyAnchor`.
emergencyplumberaustin.net was TK Water Damage Restoration when those four
campaigns were planned and is "Emergency Plumber Austin" now — its money-page
list no longer even contains Water Cleanup or Mold Mitigation. The anchors
were true when they were written.

**Followed up 30 September, and the real fault was one layer down** — see
"The business nobody ever updated" below. Frozen-at-plan-time was the third
link in a chain whose first two nobody had looked at.

**Keyword volumes in the wizard — next up, 23 September**

Edwin's idea: before the form, the customer enters a city and a business
category and sees real search volumes and CPCs, so the service pages they
choose are the ones people actually search for. Today he does this by hand in
Google Keyword Planner with an ad campaign running, which is why his numbers
are exact rather than bucketed.

*The gate.* `KeywordPlanIdeaService` is **Restricted Functionality** in the
Google Ads API. **Basic access cannot call it.** It needs **Standard access**
with "Researching keywords and recommendations" as the approved permissible
use — a manual audit, about 10 business days, and because external users would
use the tool they will ask for a demo sign-in. A running ad campaign grants
none of this; the developer token needs a manager (MCC) account.

*The way round it.* DataForSEO's **Keywords Data → Google Ads** endpoints
(`search_volume`, "Keywords for Keywords") are a passthrough — their own help
centre says the source is Google Ads, i.e. the same Keyword Planner data. They
hold the token and the Standard access. $0.06 standard queue / $0.09 live per
task, up to 1,000 keywords per task. Two lookups per customer is 18 cents
against a site selling for 200+ credits.

**Their Labs endpoints are a different product** — "DataForSEO's own keyword
database", their estimates, cheaper and not Google's numbers. When anyone says
DataForSEO is less accurate than the Planner, this is almost always what they
are comparing. Do not use Labs for this feature.

*The open question — **ANSWERED, 23 September. DataForSEO returns Google's
numbers unchanged.*** It calls Google with THEIR accounts, not Edwin's, so
whether the precision survived was an empirical question no documentation
answered. Two runs of `tools/keyword-compare.js` against Edwin's own Keyword
Planner exports settled it:

| town | comparable | exact | above the floor | bids to the cent |
|---|---|---|---|---|
| Cedar Park, TX | 780 | **780** | 6 of 6 | 10 of 10 |
| Austin, TX | 993 | **993** | 63 of 63 | 111 of 111 |

Not one disagreement in 1,773 keywords, at volumes from 10 to 2,900 a month,
with every top-of-page bid matching to the cent. No bucketing: 0 of 27 answers
over 100 landed on a round bucket value. **Build the feature on DataForSEO**,
and apply for Google Standard access in parallel so a paid feature is not one
vendor outage from dead.

*The trap that cost an evening: the export does not carry its own location.*
A Cedar Park CSV was first compared against Leander. Every head term
disagreed, every bid disagreed, and both sides were right about different
towns — it looked exactly like a data-quality problem and was not. The
comparison tool's verdict now names the location as the first suspect. For the
feature itself this cannot happen, because the customer picks the location and
it is an input rather than a thing to remember.

*First task, before any code — **written, 22 September**: `tools/keyword-compare.js`.*
It reads a Keyword Planner CSV export, sends the same keywords to DataForSEO's
`keywords_data/google_ads/search_volume/live` at the same location and date
range, and prints the two columns with the delta and a verdict. One task, nine
cents, up to 1000 keywords.

    node tools/keyword-compare.js planner.csv --location "Leander,Texas,United States"
    node tools/keyword-compare.js planner.csv --dry-run    # spends nothing
    node tools/keyword-compare.js --self-test              # 10 parser tests

`DATAFORSEO_LOGIN` / `DATAFORSEO_PASSWORD` come from the environment and are
never written to a file in this repo. `tools/` is in `.rsync-exclude`: it is a
bench tool, not part of the app, and has no business on the server. Its tests
are inline behind `--self-test` for the same reason — `deploy.sh`'s suite list
is for the app.

**Google's export is UTF-16 LE, tab-separated, with a title line above the
header.** A spreadsheet hides all three, so a parser written from what the
spreadsheet shows fails on the real file. That is handled; do not "simplify" it.

*Design notes from the discussion, so they are not re-derived:*

- **The reporting floor is the real design constraint, and it is worse than it
  looks.** Measured, not guessed: **774 of 780** keywords in Cedar Park and
  **930 of 993** in *Austin* sit at or under 40 searches a month. Even a city
  of a million leaves only 63 keywords with usable signal. Below the floor
  Google rounds to tens, so a 10 and a 0 say the same thing — nothing. A
  pre-wizard screen that prints those numbers tells a contractor his site is
  pointless. Query the METRO for ordering and show the city number beside it —
  "Water heater repair — 390/mo in Austin, 10 in Cedar Park" — and widen
  automatically, saying so, when a city comes back empty.
- **~~Filter the brand names.~~ TRIED, MEASURED, DELETED — see the brand
  filter section below.** The observation was real: a third of Austin's
  above-floor keywords are competitors — goettl, fergusons, roto rooter,
  reliance, rogers, wilson's, pecks, crows — and nobody wants a page called
  "Goettl Plumbing". What was wrong was the conclusion that a filter could
  tell them from materials. Three rewrites later the measurement said 92% of
  what it removed was removed by the buyer-intent pass anyway, and the other
  8% was real work. The generic terms it was meant to protect — plumber 2,900
  · water heater replacement 390 · plumbing repair 210 — survive without it.
- **Two placements, one module.** A standalone keyword screen is what Edwin
  asked for, but the higher-value placement is inside step 6: put the volume
  next to each suggested service and sort by it. The customer then does no
  keyword research at all — they read the list already in front of them, in the
  order that matters. Build `utils/keywordVolumes.js` once and wire both.
- **Apply for Google Standard access regardless**, not only as a fallback. A
  paid feature should not sit one vendor outage from dead. DataForSEO is what
  it ships on; Google's API is what it moves to.

*What it costs, and what it charges — **decided 23 September**.*

A lookup costs **$0.09** per task, live mode, up to 1,000 keywords. The
metro-plus-city design is two tasks, so **$0.18** a lookup — about 20 credits
at what credits sell for ($0.010 / $0.009 / $0.008 by pack).

**Free inside the wizard. Charged on the standalone research screen.**

The wizard placement is free for the same reason `/api/suggest-services` is,
and the comment there says it: *someone deciding how big a site to buy should
not be charged to find out*. This one is stronger still — it is what convinces
a customer to buy MORE service pages, at 100 credits each. One extra page is
$0.80–1.00 against an $0.18 lookup, so the feature pays for itself if one
customer in four adds a single page. Putting a toll in front of that taxes the
upsell, and makes the customer hesitate exactly where he should not.

The standalone screen is where someone could use it as a free keyword tool
without ever building a site, so that one charges — **25 credits**, which
covers the cost without reading as a tollbooth next to 100 credits a page.

*Three things do the work that charging would not:*

- **The cache, which is the real lever.** Key is *(keyword set, location,
  month)* and its cardinality is low by nature: the inputs are a trade and a
  town, not a person. Every plumber in Austin gets one answer. Volumes move
  monthly at most, so a 30-day TTL is honest rather than stale. Follow
  `models/PaaCache.js` — same problem, same shape, Mongo TTL index, no cron.
- **A rate limit**, like `suggestServicesLimiter` (15/hour, keyed by user).
  Cache hits must NOT count against it. Worst case uncached is $2.70 per user
  per hour; with the cache it will not come near.
- **Log the cost per call**, the way `services.suggested` logs tokens, so "what
  is this costing me?" has a number in a month rather than a guess.

*Built 23 September:* `models/KeywordCache.js`, `utils/keywordVolumes.js`,
`routes/keywordVolumesRoute.js` (`POST /api/keyword-volumes`, behind
`requireAuth`), `keywordVolumesLimiter` in `middleware/rateLimits.js`, and
`test-keyword-volumes.js` — 55 tests, every one of them mutation-checked.

**The limiter is deliberately BEHIND a cache peek**, in `spendOnlyOnMisses`.
A limiter runs before the handler, so by the time `volumesForArea` could
report `cached: true` the slot is already spent. The gate peeks both towns
first and, on a full hit, calls `next()` without the limiter seeing the
request. A peek that THROWS falls through to the limiter, not past it: a slot
spent on a call that might have been free is recoverable, a free-for-all while
Mongo is down is not.

**Server needs two env vars** — Edwin sets them himself, like the Stripe keys:
`DATAFORSEO_LOGIN` and `DATAFORSEO_PASSWORD`, from `app.dataforseo.com/api-access`.
`KEYWORD_VOLUMES_RATE_LIMIT` (default 15/hour) and
`KEYWORD_VOLUMES_TIMEOUT_MS` (default 30s) are optional.

**Towns are spelled Google's way or not at all.** DataForSEO matches
`location_name` against Google's own geo targets, where the state is written
out: `Cedar Park,Texas,United States`. `Cedar Park,TX,United States` matches
nothing and comes back an error, so `toLocationName` converts the wizard's
"City, ST" and REFUSES rather than guessing when it cannot — guessing would
spend $0.09 to be told no.

*Built 23 September — the standalone page, NOT the wizard.*

Edwin's call, and the right one: `/keyword-research`, reached from a tools
column on the left of `/`. Three inputs — **City, ST · Industry · Minimum
searches** — and a table of the top 20 terms: **term · searches/month · CPC**.

- `utils/appHeader.js` gained `appSidebar()` / `appSidebarAssets()`. It lives
  beside the header for the header's own reason: **a nav in two files is a nav
  where one copy falls behind.** It fills the empty column next to the wizard
  card and stacks above the content under 992px.
- `routes/keywordResearchRoute.js` — the page and `POST /api/keyword-ideas`.
- `utils/keywordVolumes.js` gained `keywordIdeasFor()` against
  `keywords_for_keywords`. **A different endpoint from the volumes one:**
  search_volume answers "how often is this searched" and needs a list;
  this answers "what else do people search around this" and needs a seed.
  The research page's customer has a trade and a town, never a list.
- `test-keyword-research.js` — 30 tests, mutation-checked.

**The cache key is NAMESPACED (`kind: 'volumes' | 'ideas'`).** "plumbing" as a
volume lookup and "plumbing" as an ideas lookup are different questions with
the same words, same town, same month — without the namespace they shared an
entry and served each other's answers. There are two tests: one that `cacheKey`
*can* tell them apart, and one that `keywordIdeasFor` actually asks it to.
Mutation testing showed the first passed with the bug in place.

**The WHOLE set is cached, the minimum filters after.** Caching the filtered
twenty would charge $0.09 again every time somebody lowered the minimum on
keywords already bought.

**An empty table means three different things** — the minimum is too high, the
town has nothing, the lookup failed — and they are indistinguishable to look
at. So the endpoint returns `total` and `aboveMinimum` alongside the rows, and
the page says which one happened. Most of `public/js/keywordResearch.js` is
that distinction.

**THE BRAND FILTER IS GONE FROM THE RESEARCH PAGE, DELETED 23 SEPTEMBER.**
Do not add it back. It was rewritten three times and measured four, and the
measurements are the reason it went:

| what was measured | on Austin "deck builder" |
|---|---|
| rows it hid | 2,474 of 4,671 — 53% |
| of those, rows the intent pass would have removed anyway | 2,277 — 92% |
| rows it uniquely removed | 197 |
| competitor names in a 25-row sample of those 197 | **0** |

That 197 held `deck installer austin`, `fix rotted wood deck`, `replacing
porch decking`, `screened in porch renovation` — and three queries about
lawnmower decks. Its entire contribution was deleting the best keywords on the
customer's list.

**The rule cannot work, and that is measured too, not argued.** It asked "once
the trade's words and the town are gone, is a leftover word rare?" — a surname
and a material are both a word next to a trade. The corpus-frequency version
was instrumented to print each blamed word's count, and brands ran 1→40
mentions against real describing words 1→44, interleaved the whole way:

    screen porch extension   [extension×2]    real service
    deckscapes stain         [deckscapes×2]   real brand
    floating deck builders   [floating×7]     real service
    sikkens deck stain       [sikkens×15]     real brand, COMMONER

No threshold exists between them. Tuning the number could not have helped.

**Why deleting it is safe:** a brand query is a PRODUCT query — "benjamin
moore deck stain" carries no action word, no hire word, no town, and a bid a
fraction of the real terms'. The buyer-intent pass takes it on its own
evidence, which is what "92% duplicated" means.

**What still calls `looksLikeBrand`:** `volumesForArea`, where the keywords
are a list somebody already chose and the answer is a FLAG on the row rather
than the row being hidden. A wrong flag on a list of twenty is visible and
harmless; a wrong hide in a list of thousands is neither. Its `SERVICE_WORDS`
fixture nouns — the "toilet plumber" fix — still earn their place there.

**The corpus-frequency machinery went with it:** `vocabularyFloor`,
`wordCounts`, and the diagnostics `brandsHidden`, `brandSample`,
`answeredCount`, `brandsIntentWouldKeep`. The log line is back to
`removedByWords`, `removedByPrice`, `collapsed`.

**"Show everything" is gone too, 23 September.** The checkbox turned the
buyer-intent filter off. Edwin asked what it was for and there was no answer:
unticked, a customer got a baseball keyword, ten spellings of "tankless water
heater" and a page of people reading rather than hiring. The route no longer
reads `req.body.showAll` either — an option removed from the page but still
live in the body is worse than one never removed, because nothing on screen
offers it and nothing exercises it.

**UNPRICED ROWS ARE CLUSTERED NOW, and that was a small-town bug.**
`collapseClusters` began `if (row.cpc == null) { out.push(row); continue; }` —
no price, no de-duplication — because volume alone is a weak key. What that
missed is that in a small town almost NOTHING has a price. Leander, Texas,
"plumbing": ten of the thirty rows shown were one keyword —

    garbage disposal repair · fix garbage disposal · sink disposal repair
    garburator repair · sink disposal fix · dish disposal repair
    fix garburator · fix waste disposal · garbage disposal unit repair
    repair waste disposal unit

all 40 a month, all unpriced. The only two rows on that table that DID
collapse were the only two with a CPC. So the de-duplicator was switched off
in exactly the towns that need it.

Unpriced rows now bucket on volume and cluster under a **stricter** rule than
priced ones, in two ways:

- **Only naming words count.** `distinctiveWords()` strikes out the verbs and
  modifiers — repair, fix, near me, emergency, cost — which half the answer
  carries and which therefore prove nothing. Fixture nouns STAY IN: "disposal"
  and "heater" are exactly what identify a keyword.
- **Intersection, not union.** Every member shares a word with every member.
  Union is what makes a priced cluster work — identical CPC to the cent is
  nearly the whole argument — and without a price it would chain
  sink-faucet → faucet-cartridge → cartridge-valve into one row.

**A word in more than a fifth of the answer cannot be the evidence**
(`GENERIC_SHARE`). "water" is in the heater rows, the softener rows, the line
rows and the pressure rows; matching on it merged a softener with a heater —
two appliances, two pages, one row. This is a judgement, and this file has
been wrong about numbers like it: what makes it safer than the brand threshold
that failed is that frequency genuinely answers "is this word everywhere",
and being wrong only groups rows that were already identical in volume, with
"+N wordings" showing it on the page rather than hiding it.

The question is about the WHOLE answer, so it is switched off when
`collapseClusters` is not given a corpus larger than the rows themselves —
counted against ten rows, "disposal" is in eight and looks ubiquitous.

Result on Leander: ten rows became `garbage disposal repair +7 wordings` and
`garburator repair +1 wording`, with eight real keywords in the space.

**"Google never returns a town in the term" is TOO STRONG, and I said it
several times.** Cedar Park and Austin supported it; Leander did not —
`leander plumbing` came back at 320/month from category mode. Rare, not
impossible. Pairs mode is still worth having because you cannot rely on it.

**`practitionerForms` assumed every trade is named after the WORK, and half
are named after the WORKER.** `plumbing → plumber` was the model, so
"deck builder" came back as **"deck builderer"**, "plumber" as "plumberer" and
"lemon law attorney" as "lemon law attorneyer" — while the form Edwin actually
asked about, `deck builders austin`, was never asked about at all. Plumbing,
roofing and landscaping hid it for weeks: all three are named after the work,
so the rule happened to be right for every trade it was written against.

It now branches on the shape of the word — `-ing` strips and makes the person;
an agent ending (`er, or, ist, ian, eer, man, smith, wright, ney`) takes the
word and its plural; an already-plural word takes its singular and itself;
anything else keeps the old `-er` guess. The singular comes first because
`pairsFor` qualifies `forms[0]`.

`practitionerForms('lemon law')` still returns `['lemon lawer', 'lemon
lawers']` and a test still asserts it. That is the module's standing
argument — DO NOT GUESS WHICH FORM IS RIGHT, ASK ABOUT BOTH AND LET GOOGLE
ANSWER — and a wrong form costs one slot in a task with a thousand and shows
as a dash. `physical therapyer` and `hvacer` are live for the same reason.

**`metroFor()` in `utils/nearbyPlaces.js`** finds the city whose volumes
describe a town's market — largest place within 75 miles clearing 250,000. **A
town big enough is its own metro, and that check must come first:** without it
"largest place within reach" sent AUSTIN to San Antonio, 74 miles away. It is
used by `/api/keyword-volumes`, not by the research page, which asks about the
town the customer typed.

**The Build a Website button moved from the header to the sidebar, 23
September.** It was blue and beside the logo from 21 September, and the
reasoning for that is still in `appHeader.js` — it is the customer's own verb,
it is the END that Buy Credits is a means to, and it must be a BUTTON because
it shipped as a plain link for an hour and read as a phrase. None of that
changed. What changed is that a tools column now sits on the same screen, so
the same action was offered twice; Edwin spotted it within a minute. It kept
its colour (`var(--bs-primary)`, via `.app-sidebar-cta`).

*That cost was paid the same night:* every signed-in page now renders the
column — `/dashboard`, `/buy-credits`, `/blog-sites`, `/admin`, `/jobs/:id`
alongside `/` and `/keyword-research`.

**The column is positioned by ONE CSS rule, not by each page's grid.** It
started inside the two pages' Bootstrap rows, and the wizard's
`justify-content-center` put its tools 250px right of the research page's —
one nav in two places is two navs as far as the eye is concerned. Now every
page drops `{{SIDEBAR}}` (or `${appSidebar(path)}`) immediately after the
header, OUTSIDE its own container, and the stylesheet does the rest.

*Why `position: absolute` and not fixed or sticky:* fixed needs a hard-coded
top offset matching the header's height — a number that goes stale and leaves
a gap once the page scrolls. Sticky needs every page's content wrapped in a
flex parent, which is five hand-edited layouts built as strings. Absolute with
no top offset keeps the vertical position the element would have had anyway,
directly under the header, and `body:has(.app-sidebar-shell)` holds the
content clear. No magic numbers, and it works on any page regardless of that
page's own layout.

**If you add a signed-in page, give it the column.** `withAppHeader()` fills
`{{SIDEBAR}}` for free; routes that interpolate the header directly need
`${appSidebar('/your-path')}` after it and `${appSidebarAssets()}` beside
`${appHeaderAssets()}`. There is a test listing every such page.

## Deliberately dropped — do not re-propose

**The furnace photographs in `air-conditioning/set-1` and `set-2`.** Dropped
20 November 2026: *"forget about the furnace in sets 1 and 2."*

Raised because `set-1` image 3 and `set-2` images 1 and 2 show furnaces, and
the trade is named `air-conditioning` — so a site for a cooling-only business
carries heating photographs. The question put to Edwin was whether the trade
means AC-only or HVAC. **He closed it rather than answering, which settles
it: the images stay as they are.** Do not raise the AC-vs-HVAC distinction
again, and do not quietly swap the files — seven sites are live on these
sets and a changed photograph is a changed page.

**Matching "Click to" across all five build rows.** Dropped 17 November
2026: *"forget about this one."*

The sidebar's build rows read *Click to Build Websites*, *Build GitHub
Websites*, *Build Cloudflare Websites*, *Build WordPress Blogs*, *Build
Cloudflare Blogs* — Edwin named the first one himself, hours after asking
for "Build" on all of them. I offered to make the other four match.

**Dropped, and it was never a defect.** The property the sidebar has to hold
is that a build row says what pressing it does, and all five do; symmetry of
phrasing is taste, and it is his. `test-app-header.js` asserts the rule
(`/\bBuild\b/` on every row under WEBSITES and BLOGS, and NOT on the Manage
and Tools rows) rather than the wording, which is precisely so this stays a
preference and not a test failure. The one test that does pin the exact five
strings is there to make a silent change visible, not to make them uniform.

---

**Per-account project-name uniqueness.** Dropped 25 October 2026: *"forget
about this."*

Cloudflare Pages project names are unique per ACCOUNT, not globally, so two
clients on two different accounts can both hold `hvac-blog`. The proposal was
a check at creation time.

**Dropped, and the shape of the risk is why it is fine.** `credsFor(blog)`
resolves the account from the blog's own domain, and a project is only ever
created in, read from or deleted on that one account. Two same-named projects
on two accounts never meet. The name is not a key anywhere in this app; the
blog's `_id` and its domain are. A uniqueness check would be guarding against
a collision that has no code path to collide in.

---

**Asking Cloudflare directly about the number of accounts.** Dropped
25 October 2026: *"forget about this."*

The original note, from 21 October, said that opening many accounts
specifically to get past the 100-projects-per-account cap was worth a direct
question rather than an assumption, and that there is a partner/tenant
arrangement built for this shape.

**Dropped.** Cloudflare has already answered the question that matters:
**under 50 accounts is fine.** Edwin is nowhere near that — three accounts
today, twenty domains planned. Do not raise the partner/tenant route again
until the account count is actually approaching fifty.

---

**Pluralising the owner's typed keyword.** Ruled on 6 October: *"no to this."*

His pillar keyword "business loan for minorities" produced
"understanding business loan for minorities" — a singular count noun with no
article, and all six semantic anchors come out slightly off. Measured: with
"business loans for minorities" every one is clean, plural verb agreement
included. `anchorPool.js` already has `pluralise()`, `headNoun()` and
`takesPluralVerb()`, so the change would have been small.

**Declined, and the reason is sound: the keyword box is the owner's.** They
typed it, and sometimes the singular IS the search phrase. Overriding a field
whose entire purpose is "say what you actually want" to fix grammar in a
generated anchor is the wrong trade — it makes the box lie about what it does,
which is the same failure the 0.31.0 work was about in the other direction.

The fix stays where it belongs: type it plural if you want plural anchors.

---

**A cannibalisation check between topics in a set.** Ruled on 6 October:
*"no to these."*

`qualityCheck.js` `checkTopicSet()` warns on phrases repeated across TITLES and
on each query's shape, but never compares the `targetQuery` values to each
other. Edwin planned a set with two topics aiming at "business loan denied bank
statements" and "business loan bank statements" and dropped one by eye.

**Declined.** The topics table is right there on the screen before anything is
spent, the person planning the campaign is the one who knows whether two
queries really compete, and a warning that fires on legitimate near-neighbours
is noise on the one screen that must not be noisy.

---

**No check stops a campaign being pointed at the blog page.** Ruled on
30 September: *"forget about it."*

The Target Page dropdown lists every page, the blog index included. A campaign
aimed there writes posts that all link back to a list of posts, which books
nobody. The description under the dropdown used to say "Pick the page that
books jobs, not a blog page"; it was shortened to "Every post will link to it."
on 30 September at Edwin's request, so nothing warns any more and nothing in
code refuses. The cost lands after the credits are spent.

Proposed twice — once when the sentence was cut, once in the next-steps list —
and declined both times. **Do not raise it a third time.** It matters for a
customer using the plugin on their own site, not for Edwin, who would never
pick it; if the plugin goes to customers who are not him, it comes back into
scope on its own.

**`test-reviews-section.js` stays as a zero-byte file in `deploy.sh`'s suite
list.** Ruled on 30 September: *"forget about this."*

It is an empty file. `node` runs it, it exits 0, and the loop counts a pass —
so the gate reports coverage that does not exist, and `utils/generateSampleReviews.js`
has none at all. That is the file whose top-level `await` produced the 502 the
same day. The argument for filling it or removing it from the list is written
up in "The 502, and the check that would have caught it"; it was made, it was
heard, and the answer was no.

**What makes dropping it defensible now:** `check-boot.js` closes the hole
that actually mattered. A file that cannot load is caught by the boot check
whether or not any suite covers it. What stays uncovered is the section's
*behaviour* — and that is content Edwin has not settled yet, so a test would
be pinning a decision rather than protecting one.

**Do not re-raise it.** If the reviews section is reworked, the test comes back
into scope on its own; until then it is a known empty entry, recorded here so
nobody rediscovers it and reports it as a finding.

**Twelve rows of roofingamerica.xyz's report name the wrong site, and that
is HISTORICAL DAMAGE, not a bug.** Ruled on 30 September: *"if there is no
bug then leave it."*

In the 30 September export, posts 1–12 read:

```
post_url      https://hilltophomeloans.net/?p=101
site          roofingamerica.xyz          ← the record, not the post
```

Two WordPress installs shared one licence key, so they shared one `BlogSite`
record, and activation does `site.siteUrl = reportedUrl` — the record's URL
flipped to whichever site last activated. Those twelve posts really were
published to hilltophomeloans.net; the SITE column reports the record, and
the record now says roofingamerica.xyz.

**Cannot recur.** The licence binding was fixed in 0.7.0 — a second site now
gets a clear refusal rather than silently taking the key. Nothing will
correct the twelve, and nothing should try: the post URL on each row is the
truth and is right there beside it.

**DO NOT INVESTIGATE THIS AGAIN.** It has the shape of a live bug and is not
one. Same for the two lesser oddities in that export: `campaign_status` reads
`draft` on all 36 rows (residue of the generator bug, on campaigns removed on
09-28 that nothing will ever update again), and rows 1–12 published BEFORE
their planned date (the catch-up publishing posts whose schedule had already
passed — which is what it is for).

**A guard against bare URLs in blog prose.** Proposed twice and dropped twice,
the second time explicitly: *"let's not do this."* The concern was real enough
to state — nothing forbids the model writing `https://…` in prose, and
WordPress auto-links it, so a post could gain a link nobody planned. It has
not happened, the posts are read before they matter, and the cost is a prompt
rule plus a `qualityCheck` failure that would re-roll posts over a
hypothetical. **Do not raise it again unless a real post turns up carrying
one** — at which point it stops being a guess and the argument is different.

**Volumes beside each suggested service inside the wizard.** Designed, argued
for, and dropped on 23 September at Edwin's instruction: *"I dont want to touch
the form."* The wizard step was already crowded enough that its badges read as
buttons. The standalone page answers the same question without adding anything
to a form somebody is halfway through.

**~~Add tokens to the picture before tightening any limit~~ ANSWERED, 24
September: NO DAILY CAP. Do not build one.**

The token logging on `services.suggested` ran for three days and the numbers
settle it. Fourteen calls carried token counts:

| | per call |
|---|---|
| input | 309 tokens (285 first press, ~400 on a re-press with an exclude list) |
| output | 703 tokens (189 to 1,560) |
| total | 1,012 tokens |

At `gpt-5.6-terra` rates — $2.00 in, $12.00 out per million — that is
**$0.0091 a call. Nine tenths of one cent.** The whole logged window, 19 calls
across two and a half days, cost about **17 cents**.

**Why no cap, stated as the trade rather than as a shrug:**

- A daily-budget module is what the keyword lookups needed because those cost
  $0.09 a call and drain a THIRD PARTY'S PREPAID BALANCE that then stops
  answering for everyone. This costs a tenth of that and arrives on a bill.
- `suggestServicesLimiter` already exists: **15 an hour per user**, env
  `SUGGEST_SERVICES_RATE_LIMIT`.
- Every one of the 19 calls came from a single userId — Edwin's own testing.
  There is no customer usage pattern to cap yet, so any number chosen now
  would be the guess this note was written to avoid.

**The one number worth knowing, because it is higher than it looks.** Fifteen
an hour sustained is 360 calls a day — **$3.28 a day for one determined
user**, which is MORE than the keyword feature's capped ceiling of $1.80. If
that ever needs closing, the cheap move is lowering
`SUGGEST_SERVICES_RATE_LIMIT`, which is an env var and no deploy — not a
second budget module.

**`cost-report.js` is how this question gets answered next time, 24
September.** `node cost-report.js --days 30` against `logs/app.log`, on the
server. It reads the WHOLE window rather than `tail -50` — which is what the
first answer came from, and fifty lines is an hour on a busy day and a week on
a quiet one.

It prints model calls with their tokens and cost, DataForSEO calls split into
paid and cache hits, and **the busiest single user-day**, which is there
because the total hides the thing the decision actually turns on: $4 across
forty customers is "do not charge", and $4 where one account is $3.50 of it is
not.

Two things it says out loud rather than papering over: a call logged before
the token instrumentation counts as $0 and is reported as an UNDERCOUNT, and
the seed-term model call inside `keywords.pairs` / `keywords.ideas` logs no
tokens at all, so the model figure is short by that much. **Fixing the second
means logging `usage` in `utils/keywordSeeds` the way the suggester does.**

The prices carry the date they were checked and the report prints it —
gpt-5.6-terra was cut from $2.50/$15.00 to $2.00/$12.00 on 30 July 2026, and a
hardcoded price with no date is a number nobody knows whether to trust.

**The figures live in `logs/app.log` and nowhere else.** No rotation is
configured, so the file only grows — but a truncation or a tidy-up takes the
spending history with it. If these numbers ever start mattering, they belong
in a collection.

**A separate thing the log showed, not yet chased.** Fencing drops most of
what the model returns: `count 8 / dropped 12`, `count 7 / dropped 13`,
`count 4 / dropped 16` out of twenty. Plumbing, Concrete, Appliance Repair,
Dentist and Chiropractor mostly drop nought or one. Some of that is the
exclude list on a re-press, but not all of it. Either the Fencing vocabulary
is thin or the drop rules are too keen on it. A customer whose trade is
fencing gets four to nine suggestions where a plumber gets nineteen.

**The hypothesis, untested:** plumbing services differ by APPLIANCE AND
ACTION — "Drain Cleaning", "Water Heater Repair", "Sewer Line Replacement".
Fencing services differ by MATERIAL — "Wood Fence Installation", "Vinyl Fence
Installation", "Chain Link Fence Installation". To `similarServices` those
read as one service said four ways, which is exactly what it exists to catch.
For a plumber that rule is right; for a fencing contractor it may be deleting
his actual product range, because the material IS what he sells.

**Why it cannot be confirmed from the log.** `cleanServices` attaches a `why`
to every drop — eight different reasons — and the route logs only
`dropped.length`. Same shape as the brand filter: a count that cannot say what
it did. **Cheapest way to settle it is a tally of the reasons on the log line**
(`{"too similar": 11, "duplicate": 3}`) and one Fencing suggestion. That is
the move that worked for the brand sample.

**The rename to Three Comets — MOSTLY DONE, 24 September 2026**

**The app now lives at https://threecomets.com.** This section said "when
threecomets.com goes live" until the early hours of the 24th, when it did.

What was done, in the order it had to happen:

1. **Resend** — threecomets.com added and verified: DKIM TXT
   (`resend._domainkey`), and `rsend` / `send` CNAMEs. Verified in about 40
   minutes at TTL 300.
2. **DNS at Hostinger** — `A @` and `A www` to `15.204.123.104`.
3. **nginx** — `/etc/nginx/sites-available/threecomets`, symlinked into
   `sites-enabled`. Copied from the old site's file, which is where
   `proxy_read_timeout 300s`, `proxy_connect_timeout 75s` and
   `client_max_body_size 10M` come from. **That last one is the logo upload
   limit** — a new server block written from scratch would have omitted it
   and uploads would have started failing at a size nobody tests.
4. **certbot** — `sudo certbot --nginx -d threecomets.com -d
   www.threecomets.com`. Expires 2026-12-23, renews on its own.
5. **`.env` on the server** — `BASE_URL=https://threecomets.com`, then
   `EMAIL_FROM=hello@threecomets.com` and `EMAIL_FROM_NAME=Three Comets`.
   `pm2 restart webgen`.

**THE ORDER MATTERED, and both halves could have broken things:** the cert had
to exist before `BASE_URL` moved, or every emailed link would have landed on a
certificate warning; and Resend had to be verified before `EMAIL_FROM` moved,
or verification and password-reset mail would have bounced and locked people
out with no way back.

`pm2 restart` is enough to pick up an `.env` change — `server.js` line 3 is
`require('dotenv').config()`, so it reads the file at startup. pm2's
"Use --update-env" warning is about pm2's own saved environment, which is not
where these live.

**THE LOOSE ENDS — all closed by 24 September.**

- ~~**The Stripe webhook still points at fastwebsitegenerator.com.**~~ Done
  24 September, and the whole live-mode switch with it. See *Stripe went live*
  below.
- ~~**www does not redirect to the apex.**~~ Done. One `if ($host =
  www.threecomets.com)` block in the :443 server, verified with
  `curl -sI https://www.threecomets.com` → `Location: https://threecomets.com/`.
- ~~**fastwebsitegenerator.com is still live**~~ Done — switched off the way
  Edwin chose, and "off" turned out to need three separate things, not one.
  Deleting the nginx site is **not** enough: requests still land on nginx's
  default server. The A record had to go from Hostinger's DNS (and the `www`
  record there was a **CNAME**, not an A — easy to delete one and leave the
  other), and `certbot delete` had to run, or renewal would have failed daily
  forever against a domain that no longer resolves.
- ~~**`hello@threecomets.com` receives nothing.**~~ **THIS WAS WRONG, and it
  was wrong for three sessions.** It receives fine: there is a real Hostinger
  mailbox behind it, `dig +short MX threecomets.com` returns
  `mx1/mx2.hostinger.com`, and a test message sent from Edwin's Gmail on
  24 September arrived in Hostinger webmail.

  The claim came from reasoning rather than from looking — Resend's *Enable
  Receiving* is off, so I concluded nothing could receive. Resend's receiving
  has nothing to do with it; the domain's MX records point at Hostinger, and
  Hostinger delivers. **One test email would have settled it at any point.**
  Send the email before writing down what the mail does.

  **Forwarding to Gmail is on**, set up the same evening: hPanel → Emails →
  threecomets.com → Forwarders, `hello@threecomets.com` → Edwin's Gmail, with
  **Save copies of forwarded emails LEFT ON**. That toggle is the one to know
  about — turned off, Hostinger deletes each message after forwarding and Gmail
  becomes the only copy. Confirmed by a second test email arriving in Gmail,
  not by the success page.

  So `hello@` has two inboxes: the Hostinger mailbox holds everything, and
  Gmail gets a copy.

  **Gmail also sends AS `hello@threecomets.com`** — set up the same evening
  through *Send mail as*, so a reply to a customer leaves as the business
  address rather than Edwin's personal Gmail. Settings: `smtp.hostinger.com`,
  port **465**, **SSL**, username the full address (not just `hello`), and the
  **mailbox** password rather than the Hostinger account login. Those come from
  hPanel → Emails → Manage → *Connect Apps & Devices*; the IMAP and POP3
  columns on that page are not needed.

  **"Treat as an alias" is TICKED, and I told Edwin to untick it — wrong.**
  Google's rule is one question: does mail to this address arrive in this Gmail
  inbox? The forwarder means yes, so it is an alias in Gmail's sense, whatever
  Hostinger calls it (there, `hello@` is a real mailbox, not an alias — two
  different vocabularies, and only Gmail's matters for that checkbox). Unticked
  Gmail would treat it as a different person and CC Edwin back to himself on
  Reply All. **I reasoned about threading instead of reading the doc, an hour
  after writing down that exact lesson two bullets up.**
- ~~Page `<title>`s~~ Done — and it became `utils/pageTitle.js` rather than
  fourteen edits, so the *next* rename is one constant. See the Tests section
  for `test-page-titles.js`.
- ~~Any remaining "SEO Site Generator" strings~~ Done; `test-page-titles.js`
  fails if one comes back.

**Blocking the medical types**

- `utils/altText/dentist.js`, `doctor.js`, `chiropractor.js`,
  `physical-therapy.js` — 11 sets each. The image folders exist; without these
  every image on those sites ships with `alt=""`. Edwin is adding the images
  and alt text on 11 September.

**WordPress**

- Install plugin 0.3.2 on roofingamerica.xyz and review the four Campaigns
  tabs. (The *theme* re-export was done on 12 September — see above.)
- Search Console: hit **Validate Fix** on "Duplicate without user-selected
  canonical" now that the archives declare one. Google recrawls on its own
  schedule, so a flat count a week later means nothing either way.
- Any *other* site running an exported theme still has the old `single.php`
  and the old archive behaviour. The fixes travel inside the theme ZIP, so
  every site needs its own re-export and reinstall.

**Law firm**

- General law-firm photographs and a rewritten `utils/altText/law-firm.js` (the
  current one is lemon-car copy, from when "Law Firm" meant lemon law), then
  flip `listed` back on for Law Firm in `businessShape.js`.

**Email — migrated to the production domain on 11 September 2026**

Transactional mail (verification, password reset) goes through Resend and now
sends from `hello@fastwebsitegenerator.com`. It used to send from
`noreply@hilltophomeloans.net`, a test domain whose sends landed in spam.

Done:

- DNS is managed at **Hostinger** (`athena.dns-parking.com` /
  `apollo.dns-parking.com`). The domain had no MX, TXT or DMARC at all before
  this.
- Four records added and confirmed with `dig`:

      TXT    resend._domainkey   p=MIGfMA0GCSqG…H2eTein/wIDAQAB   (DKIM)
      CNAME  rsend               rsend.forge.rmta.net.
      CNAME  send                send.forge.rmta.net.
      TXT    _dmarc              "v=DMARC1; p=none;"

  Resend uses CNAMEs to `forge.rmta.net` rather than an SPF TXT on the root,
  so there is no `v=spf1` record to look for. `p=none` is monitor-only.
- `EMAIL_FROM=hello@fastwebsitegenerator.com` set on the server, with `.env.bak`
  taken first, then `pm2 restart webgen`. A plain restart is enough —
  `server.js:3` calls `require('dotenv').config()`, so the file is re-read.
- Live test through `/forgot-password`: Resend's dashboard showed **Delivered**.
- `hilltophomeloans.net` removed from Resend, and its three stale mail records
  (the DKIM TXT, the `send` MX to `feedback-smtp.us-east-1.amazonses.com` and
  the `send` SPF TXT) deleted from its Hostinger zone.
- **Sender display name.** Gmail showed the sender as "hello" — the local part
  of `hello@fastwebsitegenerator.com`, on its own. `fromAddress()` in
  `utils/sendEmail.js` now composes `Name <address>`, defaulting to
  `Fast Website Generator` and overridable with `EMAIL_FROM_NAME`. Covered by
  `test-email-from.js`, including RFC 5322 quoting and CRLF stripping.
- **HTML bodies.** `utils/emailLayout.js` builds the HTML half of both
  messages — a card, a heading, one button, the same link repeated as copyable
  text, and a hidden preheader. The plain text half is unchanged and still
  sent; **when the wording of one changes, change both.** Email HTML is not
  web HTML: tables not flex, inline styles not `<style>`, padding on the `<td>`
  and never on the `<a>` (Outlook renders with Word, which ignores it), and
  nothing loaded from the network. `test-email-html.js` enforces all of that.

Still open:
- `hello@fastwebsitegenerator.com` is send-only. Nothing receives replies yet;
  set up forwarding to a real inbox when that matters. Do **not** enable
  Resend's "Receiving" for this — it is webhook delivery to an endpoint, not a
  mailbox.
- Tighten DMARC to `p=quarantine` once volume is steady, and add
  `rua=mailto:…` if the reports are wanted.

Worth knowing:

- `EMAIL_FROM` must be on a domain verified in Resend or the send is rejected
  outright.
- `noreply@` is more spam-prone than `hello@` or `support@`.
- A brand-new sending domain has no reputation. Spam placement is expected at
  first and improves with consistent volume — do not treat the first few as a
  configuration failure.
- Resend's "Delivered" means the receiving server accepted the message. It does
  not distinguish inbox from spam folder. Check the actual inbox too.
- Resend's dashboard shows per-message status, which distinguishes "rejected at
  the gateway" from "delivered but filtered". Check there before changing
  anything.

**Article video — built 13 September, plugin 0.3.6, NOT yet tested on a site**

Two fields, and the relationship between them is the feature:

- **"Video to include (optional)"** on the campaign form — the fallback, used
  by any article without one of its own.
- **A "Video" column in the Topics table** — one per article, overriding the
  campaign's.

An empty slot value means "nothing chosen here", not "no video wanted". There
is no way in the UI to say the second thing, and adding one would mean a
checkbox beside every row to express something nobody has asked for.

**Slot videos are matched to slots by TOPIC TEXT, never by row number.** The
rows belong to this form; the slots come back from the server. Index matching
would look correct and be wrong the first time the server drops or reorders a
topic — every video landing on its neighbour's article, silently. There are two
tests for this, one of which feeds the slots back in reverse order.

Neither field is sent to the server. A video has nothing to do with planning or
writing.

Load-bearing decisions, all covered by `test-ie-video.js` (26 cases):

- **Core's `[embed]` shortcode, never a raw `<iframe>`.** `[embed]` belongs to
  WordPress, not to us, so it keeps working after the plugin is deleted — the
  same rule that makes `post_content` finished HTML instead of our shortcodes.
  It also gets core's responsive wrapper, provider allow-list and automatic
  `loading="lazy"` for free, and is not the kind of markup security plugins
  strip.
- **Before the second `<h2>`.** A section boundary, so it never splits a
  paragraph; past the opening, so the post still starts with prose. Fewer than
  two headings and it appends rather than guessing a midpoint.
- **Blank lines around the shortcode.** `autoembed` and `wpautop` both work on
  block boundaries; glued to a `</p>` it never becomes a player.
- **The scheme is re-checked at insert time**, not just by the form.
  `esc_url_raw` ran once, months ago, on a value that has been sitting in an
  option ever since — and options get edited by other plugins, WP-CLI and hand.
- **Idempotent.** `run_campaign()` is meant to be safe to press repeatedly.

Known limitations, both deliberate:

- An embed does **not** produce a video rich result in Google. That needs
  `VideoObject` schema with a thumbnail, duration and upload date, none of
  which a bare URL provides. Its own piece of work, not a bug.
- **Both fields are creation-time only.** A campaign that already exists cannot
  be given a video, because there is no edit screen for a campaign. For posts
  that already exist the answer is simpler than a feature: open the post and
  paste the URL on its own line — core oEmbed has always turned that into a
  player, with no plugin involved.

**"Review these topics" — 13 September, same release**

The Video column went into the topics table, and the topics table only ever
appeared after pressing *Suggest topics*. So anyone who typed their own topics
never saw it, and `handle_suggest()` discards the textarea anyway — it asks the
server for fresh topics. The column was unreachable for that whole path.

It was worse than the video: a typed topic also never got its **search query**
or **link phrase**, because those only exist as table columns. Typed topics
reached the server bare.

The new button parses the textarea into the same table without calling the
server — free, instant, and it routes both paths through `collect_topics()` so
they cannot drift apart again. With rows already on screen it reads "Save these
edits" and keeps what is there, videos included.

`test-ie-topics.js` (15 cases) reaches the private readers by reflection and
covers both input shapes, the tick handling, and the URL scheme check — which
is the last place a `javascript:` URL can be stopped before it is stored in a
WordPress option.

Still open: never run on a real site. Install 0.3.6, create a campaign with a
campaign-level video and a different one on a single topic, write the posts,
and confirm each article got the right one.

**Anchor phrases — 19 September, server-side**

A live post read *"a **plumber near mes** can test the flow…"*. `pluralise()`
appends an s to the last word of a phrase, which is right only when the last
word is the head noun. Three classes of keyword broke it:

    plumber near me      → plumber near mes       (preposition)
    plumber in Leander   → plumber in Leanders    (preposition)
    emergency plumbing   → emergency plumbings    (gerund / mass noun)

It now returns the phrase UNCHANGED for any of those, and every caller passes
the result through `unique()`, so an unchanged value disappears instead of
becoming a second broken anchor.

Chasing that turned up two more, both live:

- **"residential plumbing services services"** — the `${keyword} services`
  template fired on a keyword already ending in it.
- **A search-query keyword breaks every suffix template.** "plumber near me"
  produced "plumber near me services", "booking plumber near me", "plumber
  near me near Leander". A `suffixable` flag now gates the templates that
  append; the ones that prefix ("local plumber near me") still run.

`test-anchor-pool.js` reads the actual phrases. The suites that existed
checked the SHAPE of the pool — four buckets, non-empty, no reuse — and never
looked at a single string, which is why all three shipped.

**If a keyword is really a search query rather than a service name, say so.**
"plumber near me" is a poor target for this field: "near me" is a modifier
Google supplies, not part of the service. The guards stop the output being
embarrassing; they do not make it a good choice.

### A comment nobody can check is a comment that goes stale

`anchorPool.js`'s header described exact as "only 15%" and semantic as "50%"
for weeks after the code moved to **30 / 40 / 20 / 10**. `bucketCounts()`'s
docblock in `anchors.js` carried a THIRD set again (15/50/25/10). Nothing
failed, because prose is not executed.

**The fix was not to correct the numbers.** A number duplicated in prose is a
number that will drift, so the header no longer states the shares at all — it
names `DEFAULT_MIX` as where they live. There is nothing left to go stale.

The one example that still has to carry numbers is `bucketCounts()`'s, and it
is now **pinned by a test**: `DEFAULT_MIX` must be 30/40/20/10 and
`bucketCounts(9)` must be 3/3/2/1. Change the mix and the test fails naming
the comment that needs rewriting.

**The example is nine, not four, and that is the point.** At 4, 7 and 12 plain
rounding happens to total correctly; at 9 it hands out ten slots for a
nine-post campaign. The old comment's example was one of the cases where the
bug does not bite — an example chosen from those argues for the wrong thing.
Checked by running `bucketCounts(9)` rather than by hand, which is how the
previous version got it wrong.

## A site shipped with {{ADDRESS_FULL}} across its hero — 4 November 2026

A generated site was served with

    Address: {{ADDRESS_FULL}}

in the hero's name/address/phone bar, where the street address goes. The
build reported success. Every suite was green. It was found by looking at the
page.

**The cause is structural and will come back wearing something else.**
`utils/runGeneration.js` reads `src/template.html` from disk INSIDE the build
function, so every build picks up the current template. The builders
themselves are `require()`d once, when the server starts. A server that was
already running therefore pairs a NEW template with an OLD builder, and a
placeholder the builder has never heard of travels straight through to the
page.

    A PLACEHOLDER THAT REACHES THE PAGE IS NOT AN ERROR. IT IS A STRING THAT
    RENDERS. Nothing throws. Nothing logs. The only check is somebody's eyes.

`npm run dev` is plain `node server.js` — no nodemon, no watch — so nothing
restarts on its own. **After changing anything in `utils/`, restart before
generating.** Changing a template alone needs no restart, which is exactly
what makes the pairing possible.

**The guard: `utils/checkPlaceholders.js`.** After the site is written it is
read back and scanned for anything still wearing `{{BRACES}}`. It is called
from `runGeneration.js` immediately before `chargeCredits()` and it THROWS —
deliberately unlike the structure-parity check three lines above it, which
warns. The difference is what the customer gets: a parity drift means two
internal representations disagree while the page is still right; an unfilled
placeholder means the page itself is wrong, in public. Nobody should be
billed for that.

**What it scans, and why it is that narrow.** `.html` and `.css` only, with
comments blanked first. Both rules came from scanning a real build rather
than from reasoning:

- `assets/logo.png` and `assets/hero-1.webp` contain the bytes `{{` by
  coincidence. Binary files are not read.
- `css/index.css` contains `{{LOGO_WIDTH}}` and `{{LOGO_HEIGHT}}` inside a
  COMMENT in `style7.css`, explaining what the template writes. Documentation
  quoting a placeholder is not a placeholder.

Comments are BLANKED, not deleted, so reported line numbers still match the
file on disk. Only `{{UPPER_CASE}}` counts — every placeholder this app
writes has that shape, and matching any `{{...}}` would fail builds over a
customer's pasted content.

`node test-placeholder-guard.js` — 19 assertions, nine mutations all caught,
including "warn instead of throwing" and "move the check after the charge".

## The first-word check, and the exemption that was not working — 7 October 2026 (server)

Two warnings on one banner, over twelve topics:

    3 titles begin with "a"        — vary the construction
    3 titles begin with "business" — vary the construction

Three faults in six lines, and **every one of them was already solved ten lines
below** by the phrase check in the same function:

- **"a" is an article.** "A Voided Business Check…" is English, not a
  construction. The opening article says nothing about the shape of a headline.
- **"business" is the subject**, which every post in a silo shares on purpose.
  Third place that exemption was needed in one day.
- **The bar was a fixed `n > 2`.** The phrase check has always been
  proportional, so on twelve topics it needed seven repeats and this one needed
  three. Three of twelve is a quarter; three of four is monotony.

`subject`, `isSubject` and `limit` now sit above both checks and both read
them. The real signal is the **first content word**: "A Voided Business Check"
opens on "voided", "Business Credit Report Errors" opens on the subject and is
exempt, and what is left is a model reaching for the same verb to start six
headlines.

### The exemption was a substring test and had been quietly broken

**Found by a mutation that would not die, and it is the more serious bug.**
`isSubject` was `subject.includes(phrase)`. Against a keyword of "business loan
with bankruptcy record", the single letter **"a" counted as the subject**,
because it sits inside "bankruptcy". Four headlines opening on "A" were exempt,
and the article fix appeared to work while doing nothing at all on that
fixture.

It swallowed the check for any word short enough to live inside a longer one —
"heat" in "heater", "us" in "business", "an" in "loan". Whole-word matching
now, with a test using "heat" against "water heater repair", which is a word
somebody would really write.

### Three fixtures sat exactly ON the threshold they were meant to cross

In one sitting:

- The article fixture had three "A" titles out of six. The bar at six topics is
  three, `n > limit` is false, and it passed with the fix removed.
- Replacing one with "An" did not help — the raw count of "a" was still three.
- The proportional-bar fixture padded with nine copies of "Separate heading",
  and went red because **the padding was itself a template**.

A fixture sitting on a threshold cannot test what the threshold is applied to.

Five mutations, all caught once those were fixed. `test-post-quality.js`
37 → 42.

## "Generated 2 minutes ago", about a site that was half written — 14 October 2026

Edwin submitted a sixty-page build, closed the tab, came back to the dashboard
and read:

    Your current website
    22 pages · generated 2 minutes ago   [Preview] [Download] [Convert]

Preview gave him `Cannot GET /dist/user_6a85…/`. **His first question was
whether closing the tab had crashed the server.**

Nothing was broken. `getCurrentSite()` counts the `.html` files on disk and
twenty-two existed — but `index.html` is written near the END of a build, by
`buildAboutUsPage.js`, and `express.static` has nothing to serve for a
directory without one.

**The count was honest and the verb was not.** "Generated 2 minutes ago"
describes a finished thing. A file count cannot tell finished from half way;
the job queue can. So the STATE now comes from the job and the count stays
underneath it as detail.

The card has three states, and the middle one is new. A build in flight gets
one link — to the progress page that actually knows how far along it is — and
**the three buttons are absent, not disabled.** A greyed-out button invites a
click and explains nothing.

**The rule lives in `utils/dashboardSite.js`, not in the template.** A
template literal inside a route handler cannot be called by a test without
stubbing Express, a session, Mongo and the CSRF field — and what cannot be
tested directly ends up guarded by a source grep, which this project has now
been bitten by four times.

**`ACTIVE` is exported and the dashboard query uses it.** Two separate lists
of "statuses that mean in flight" would disagree the first time one was added:
the card would describe a build the query never found, or the query would find
one the card calls finished.

**And the back button.** Edwin pressed Back on the progress page and saw "40%
— Writing location pages", the figure from the moment he left, on a build that
had moved on. Browsers keep a frozen snapshot — markup AND paused JavaScript —
so the polling does not save it: the timers are frozen too, and the page never
resumes to correct itself. `Cache-Control: no-store` is what disables that
cache, and a progress page is the one kind where a stale number is worse than
a slow one.

**Two mutations named real gaps.** Reading "is there a job" rather than "is
there a RUNNING job" would have left the card saying "still generating" for
ever after the first successful build. And deleting the branch that SELECTS
the building card passed the first draft, because the card was still defined
above and the source slice still found its markup — a card nothing renders is
dead code that reads as a feature.

**Also confirmed while reading:** a second generation for the same user is
already refused. `generateRoute.js` checks the job collection for `queued` or
`running` and answers 409 with a link to the job in flight. Two builds writing
into one `dist/user_…` would have corrupted both.

`test-dashboard-card.js`, 15 cases, **seven mutations, all caught.**

## One picture, above the title — 13 October 2026 (plugin 0.44.0)

Edwin asked for an image option "like the YouTube Video option", placed "above
the title of the article". Those two halves of the sentence are in conflict
and the second one wins.

**The video is a `[embed]` shortcode in post_content, and nothing in
post_content can sit above a title** — WordPress renders the content below it,
in every theme there is. The only thing that appears above the title is the
FEATURED IMAGE, and even that is the theme's decision. So this could not copy
the video, and the whole difference in difficulty is that a featured image is
an attachment id rather than a URL: the address has to be downloaded into the
customer's media library before it can be used at all.

**Three consequences, each a way to get it wrong.**

**One download per URL.** Twenty-two articles sharing a picture must not put
twenty-two copies in a media library, nor pull the same bytes twenty-two times
through a shared host. The attachment id is kept against a normalised hash of
the address. The cache also checks the attachment is STILL THERE — a customer
who tidies their library otherwise leaves every post in the campaign with a
broken thumbnail, silently, because nothing errors. A dead id is forgotten, so
the next post fetches a fresh copy instead of the cache poisoning itself
permanently over one deletion.

**A shared attachment has one alt text**, because in WordPress alt text belongs
to the library item and not to the post using it. Twenty-two articles on
twenty-two subjects describing their picture identically is the opposite of
what alt text is for, on a product sold for search visibility. So each post
stores its own and a filter swaps it in. Edwin chose this knowing the trade:
exact while the plugin is installed, and if it is ever removed the images and
posts stay and the alt quietly falls back to the shared one. It gets less
good; nothing breaks.

**The alt text is the MAIN KEYWORD, not the headline** — Edwin's correction,
and he was right. A headline is written to be clicked ("Seven Signs Your Roof
Is About To Fail") and describes the article rather than the picture. The main
keyword is the plain phrase the post is about. The headline is the fallback
when that column is blank.

**A failed download is not a failed post.** The article is written and charged
for before any of this runs. Every failure returns 0 and the post publishes
without a picture.

**Four mutations survived first drafts, and each named a real gap:**

- Deleting the ownership check passed, because the only fixture using someone
  else's attachment had it somewhere that was not the thumbnail — a different
  guard caught it. The real case is ordinary: the customer swaps our article's
  featured image for a photo of their own. Without the check we would describe
  THEIR photograph with OUR keyword, to a screen reader, as though it were
  true.
- Deleting the `usable()` guard passed, because the fixture made the download
  fail anyway — so "refused before trying" and "tried and failed" looked
  identical, and only one of them is the behaviour that matters. A PDF must
  never be REQUESTED.
- The temp-file cleanup could not be tested at all until the `download_url`
  stub actually wrote a file. A stub returning a path to nothing cannot
  exercise a branch guarded by `file_exists()`, and the test would have passed
  against code that never cleans up — on shared hosting, that is the account's
  whole disk quota over a month of nightly failures.
- `collect_topic_videos()` was generalised rather than copied. Two identical
  twenty-line bodies kept in step for ever is the pattern this project paid
  for three times in two days with its own name.

**And `test-pillar-plugin.php` went red the moment the publisher was wired** —
"Class IE_Image not found" on every case driving `insert_post()`. That is the
suite working: it exercises the real publisher, so a new dependency of the
publisher is a new dependency of the suite.

`test-blog-image.php` 40 cases, `test-admin-tabs.php` 183 → **188**,
`test-pillar-plugin.php` 62 → **67**. **Twenty-five mutations, all caught.**

## A list of where the name may be typed — 13 October 2026
**It refused a deploy within the hour, over a file that is not the app.**
Edwin ran `./deploy.sh --dry-run` and got five brand strings in
`Claude outputs/email-preview-reset.html` — mockups from an old session, in a
folder `.rsync-exclude` has blocked from deploys for months.

**I built a whole-tree scanner and validated it against a partial tree.** This
container holds a staged subset of the repo; two other suites had already
failed here today on files that were never copied over, so the limitation was
in front of me and I shipped anyway.

The fix is not a longer skip list. **The honest definition of "the app" is
"what gets deployed", and that already exists** in `.rsync-exclude` —
maintained carefully, because getting it wrong takes production down. The
walker reads it now and understands its three shapes: a directory
(`node_modules/`), a bare name (`.env`), and a glob (`*.zip`). A scratch
folder cannot break a deploy, and a new one needs no edit here.

Reproduced the failure locally first — `Claude outputs/` and `tools/` recreated
with brand strings in them — rather than trusting that the fix worked on a tree
that does not have the problem.

Two more cases, and three more mutations including today's bug verbatim.
`test-brand-name.js` 5 → **7**.

**The lesson, which is not about brands.** A guard that fails on things the
product does not ship is not protecting the product; it is training its owner
to ignore it.



After the second instance in two days, the question was whether there was a
third. A sweep of every code file, comments stripped, for all four brands this
product has traded under plus both domains.

**There was.** `scripts/check-email-health.js` — the nightly alert — had
`[Three Comets]` in its subject and `threecomets.com` in its body. It reads
`APP_NAME` now, and the host comes from `baseUrl()`.

`utils/sendEmail.js` held a second copy as `DEFAULT_FROM_NAME`, beside a
comment calling it "the brand's last line". Two last lines are one too many;
it reads `APP_NAME`.

**Ten occurrences survive, each with a reason:**

- `utils/pageTitle.js` — the source of truth itself.
- `src/views/*.html` ×4 — static files served to a browser, which cannot
  import a constant. `test-page-titles.js` already asserts each `<title>`
  MATCHES `APP_NAME`, so they are checked rather than wired, which is the most
  that is available.
- `utils/sendEmail.js` `DEFAULT_FROM_ADDRESS` — an email address is a DNS
  fact, not a display string. Renaming the product does not move the mailbox,
  and a From address built from a display name breaks the moment the name has
  a space in it.
- The WordPress plugin ×4 — a second codebase in another language that cannot
  `require()` a JavaScript constant, and whose occurrences are translatable
  strings where WordPress convention keeps a brand literal so the extractor
  can see it. Out of scope, deliberately.

`test-brand-name.js` is **an allow-list, not a search**. Every legitimate
holder is named with its reason AND its exact count — allowing a file without
bounding it means the next five copies land somewhere already permitted and
nothing notices. The list is itself checked: every entry must point at a file
that exists and carry a reason, and the walker must still be finding the app,
because a bad skip rule would make every case pass by examining nothing.

5 cases, **five mutations, all caught** — including an extra copy inside an
already-allowed file, and a walker that stops seeing `utils/`.

## The same bug, three files over — 13 October 2026
**And it stopped a deploy an hour later.** `test-page-titles.js` already had a
guard — *"THE PRODUCT NAME IS NOT REPEATED IN THE ROUTE FILES"* — reading each
route's source for the literal brand. The comment added above, whose entire
subject is that the Author field named an out-of-date brand, necessarily
contains the current one. The test fired, named the route as hard-coding the
name, and `deploy.sh` refused to ship.

The code was right; the test could not tell an explanation from an offence.
**Fourth place in this project to learn that a source-reading test must strip
comments first** — these files quote old names, bad outputs and the exact
strings they warn about, because that is what a useful comment does. It reads
`code()` now, not `read()`.

One more thing fell out of it: that same test asserted
`!/alt="Three Comets"/.test(...)` — the product name, typed into the test that
polices typing the product name. It uses `APP_NAME` now too.



The theme header shipped inside every exported WordPress theme said:

    Author: Static Website Generator
    Author URI: https://example.com/
    Theme URI: https://example.com/

A brand two renames out of date, and a dead placeholder link under it, in the
panel a customer opens to find out who built their site — beside the Three
Comets tile replaced an hour earlier.

**Three files hard-coded that author string** — `exportWpThemeRoute.js`, the
builder, and the generator — none aware of the others, while `pageTitle.js`
held `APP_NAME` and asked, in its own comment, for exactly this not to happen.
That is the SECOND instance in two days: `emailLayout.js` did the same with
the same constant and reached customers' inboxes for weeks. A single source of
truth that callers may ignore is not one.

The URI lines are **omitted rather than filled**. A generated theme has no
homepage of its own, so Theme URI has no honest value and WordPress is happy
without the line; an empty `Author URI:` is no better than `example.com`,
because WordPress renders it as an empty link. `authorUri` now comes from
`baseUrl(req)`.

**Two mutations survived the first draft, and both taught the same lesson.**
Putting the old brand back in the ROUTE passed everything, and so did putting
`example.com` back there — because every case tested `generateStyleCss()`
directly, and **the route overrides its defaults**. The generator's default
was never reached in production at all. *Testing the function the caller
bypasses is testing the wrong thing.* The source check now covers all three
files for old brands and for placeholder links.

`test-theme-header.js`, 10 cases, **nine mutations, all caught**.

## The one place the name lived, and the one file that ignored it — 13 October 2026

Edwin sent the new Three Comets logo to replace the theme screenshot, and
while finding where that file lived I told him the old name was also still in
`utils/pageTitle.js`, `utils/sendEmail.js` and `utils/emailLayout.js`.

He pushed back: *"are you sure about the emails because I've been sending
emails and it's not showing that. could you double check?"*

**He was right and I was wrong, from a grep I never followed up by opening a
file.** Two of the three hits were COMMENTS recording the rename I was
claiming had not happened:

- `pageTitle.js` — `APP_NAME = 'Three Comets'`, with a comment naming the two
  previous brands
- `sendEmail.js` — `DEFAULT_FROM_NAME = 'Three Comets'`, same shape

**The third was real.** `emailLayout.js` hard-coded `Fast Website Generator`
twice — the wordmark above the content and the copyright line below it. The
sender name in the inbox was already correct, which is why he had never seen
it: the two stale strings sit exactly where nobody reading a password reset
looks.

`pageTitle.js` says, in its own comment, that renaming the product *"should be
one edit, not a grep"*. One file ignored that and the whole guarantee was
worth nothing. It reads `APP_NAME` now.

**The suite passed throughout.** 22 cases on links, escaping and Outlook
quirks, and not one asked what the email CALLED the product. Four new cases:
the name is present, no previous name survives in either MIME part, and the
wiring itself is asserted — because two hard-coded `'Three Comets'` strings
would satisfy the first two and be the same bug waiting for the next rename.

**Found by mutation, and worth keeping.** Deleting the header wordmark
survived the first draft: the footer still carried the name, so
`html.includes(APP_NAME)` passed. The two do different jobs — the header says
who sent this before the recipient reads a word, and an email that has lost it
looks like phishing, which is the worst thing a password reset can look like.
The assertion counts occurrences now.

`test-email-html.js` 22 → **27**. **Four mutations, all caught.**

**Also today:** the WordPress theme's `screenshot.png` is the Three Comets
mark, 1200×900. The first attempt had a visible seam, because the canvas was
built in the OLD screenshot's navy and the new logo's own navy is three points
different; rebuilt against the logo's background. And the comment above that
copy described a *"wireframe of the layout, carrying no text"* — it had been a
logo with a product name across the middle for months. A comment nobody checks
against the file it describes is worse than none.

**Still unchanged, and raised with Edwin:** the theme's Author field is
`Static Website Generator`, in `routes/exportWpThemeRoute.js` and the defaults
in `buildFromModel.js` and `generators/styleCss.js`. It is what a customer
reads under Appearance → Themes, beside the new logo.

## The site works out for itself that nobody is calling — 12 October 2026 (plugin 0.43.0)

The operator view answers Edwin's question. It does not answer his customer's,
because the customer is standing somewhere else: the symptom appears in
**wp-admin**, on a campaign card stuck at "0 of 22", and the explanation lived
on a different website they would have to think to log into. In practice they
do not. They email, or they leave.

**The site can work it out alone.** It knows when it was last rung, because it
is the thing being rung. `IE_Reach` records every inbound `/run` and `/ping`,
and the card says so when posts are waiting and the doorbell has been silent.
No server involvement, no extra request.

**The rule is five conditions, and the reason is that one would be a liar.**
"Nobody has rung in thirty minutes" is true of a new install, a finished
campaign, a paused one, an unapproved plan — and, most dangerously, **of every
site in the world on the morning it upgrades**, because the stamps the rule
reads do not exist until this version creates them. Ship the naive version and
every customer is told their host is broken by a plugin update. A warning
nobody trusts is worse than none: the one time it is real they ignore that too.

So the clock runs from whichever is later, the last real ring or the moment the
site first noticed it was waiting. On upgrade day the second is "now" — silence
for thirty minutes, then speech, which by then is honest.

**`EXPECTING_OPTION` is not a duplicate of the ring stamp.** It is what lets a
site that has NEVER been reachable speak at all. Edwin's has not had one
successful ping in its life; a rule requiring a previous ring could never fire
for exactly the sites that need it.

**Outside the `$watching` block, deliberately.** The spinner gives up after
`watch_window()`. A batch stranded by a firewall does not — those posts sat
written and paid for for hours with the card showing nothing whatsoever, which
is precisely when this has something to say.

**No IP address in the ticket text.** The plugin does not know the server's
address and must not pretend to: a hard-coded one goes stale the day the server
moves, and a stale IP in a support ticket is worse than none — the host
whitelists it, nothing improves, and everyone concludes the software is at
fault. The path is the durable part. It goes in a `<textarea>`, because the
whole point is that it gets pasted into somebody else's support form and a
tooltip cannot be pasted.

**Found by mutation, and it is the sharpest line in the change.** Deleting
`IE_Reach::note_expecting()` from `poll_now()` broke nothing any existing case
could see — fixtures that warn set both stamps by hand, and fixtures that stay
quiet stay quiet either way. That one line is both the upgrade-day guard and
the only reason a never-reachable site has a clock at all. It has its own test
now.

**And one guard is honestly belt-and-braces.** The zero check in `unreachable()`
cannot be reached from the card, because `poll_now()` always stamps first. The
comment says so, rather than letting the next reader think it is load-bearing.

`test-host-blocked.php` 15 cases, `test-admin-tabs.php` 177 → **183**.
**Ten mutations, all caught.**

## The field that lies, and the screen that was never built — 12 October 2026

Edwin, once the outbound poll was working: *"if an user experience the same
problem and reaches out to me, how am i going to be able to diagnose the
problem?"*

The honest answer was: he couldn't. Diagnosing his own site that morning took
an SSH session, a `grep` over `~/app/logs/app.log`, a `dig` and a `curl`. That
is fine for the person who wrote the server and impossible for a customer.

**Every fact needed was already in the database and displayed nowhere.**
`BlogSite` has carried `lastPingAt`, `pingFailures` and `lastPingError` for
weeks. `whatItSaid()` had been capturing the refusing site's own reply body
since 11 October — which is why `Just a moment...` was sitting in
`lastPingError`, in full, the whole time. Nothing rendered any of it.

**`pingFailures` cannot be the signal, and that is the finding.**
`requireSite.js` resets it to 0 on every authenticated inbound request —
deliberately, and the comment there says why: a site that is talking to us is
reachable, so the scheduler should not give up on it because our outbound
pings are blocked. The consequence is that on any site in use the counter is a
**sawtooth**. Edwin's log shows it climbing 1, 2, 3 and dropping back to 1 all
morning, because every *Check now* press reset it. It never approached
`MAX_PING_FAILURES`, the server never gave up, and no `givingUp` line was ever
logged. **A health screen keyed on that counter would have called a blocked
site healthy** — worse than no screen, because somebody would trust it.

`lastPingError` is the honest field: cleared by the scheduler on success,
written on failure, untouched by `requireSite`. Non-empty means *the last ping
attempt failed*, however many times the plugin has phoned in since.

`lastPingAt` is not honest either, for a different reason — it is stamped
*before* the request goes out so a hanging ping cannot be re-sent. A screen
printing it as "last contacted" shows a timestamp from a minute ago for a site
that has refused every ping for a week. **`lastPingOkAt` is new**, written only
by the success branch.

`utils/blog/pingHealth.js` turns the stored reason into a state, a sentence,
and the specific thing to ask the host for. The causes are not invented — each
one cost a day of this project:

- **403 + `Just a moment`** → a bot challenge. Ask the host to allow the server
  through; it can be absent from cPanel and from DNS, because the host runs it.
- **401/403/406 + `mod_security`** → a firewall rule. Whitelist by path, and
  give them the timestamp, which is why the row prints a time and not a date.
- **`ie_bad_signature`** → *not* a key problem. The action names the subfolder
  case, because that is what it actually was: pings going to the root of a
  shared host where another WordPress answered with a different secret.
- **5xx** → try Settings → Permalinks → Save first. That is what fixed it.
- Anything else is **admitted, not guessed at**. Sending somebody to their host
  about the wrong thing costs a round trip and their patience.

Rendered on `/blog-sites` as a new **Our pings** column, beside — not merged
with — the licence status. They are different questions: one is whether we will
*accept* a site, the other whether we can *reach* it, and the morning went on a
site whose licence was perfectly active.

**A self-inflicted break worth recording.** Removing the helpers from the route
after moving them into `pingHealth.js`, I cut from one docblock to
`router.get(` and took `setupSteps()` and the download button with them.
`node --check` passed, because a missing function is a runtime error. Caught by
grepping for `setupSteps` afterwards, and fixed by re-staging the file from
Edwin's Mac and reapplying five precise edits instead of one blind deletion.
**A syntax check is not a reference check.**

The two rendering helpers live beside the rule they render rather than in the
route — not tidiness. Inside a route handler they could not be called by a test
without stubbing Express, a session, two models and the CSRF field, so the only
guard left would be a source grep, and source searches have missed seven real
bugs here. As plain functions they are tested directly: escaping, the colspan,
the absence of a row for a healthy site.

`test-ping-health.js`, **21 cases, 14 mutations, all caught.**

## The doorbell nobody would answer — 12 October 2026 (plugin 0.42.0)

Edwin: *"the counter is not working."* The card said **0 of 22** through a
whole batch. Pressing **Check now** once moved it to **9 of 22**, which ruled
out the server in one click: the count was real, the server was reporting it,
and nothing was asking for it.

**The count was only ever refreshed by an INBOUND request.** The server rings
`/wp-json/interlink-engine/v1/run` every two minutes while a batch runs; the
plugin polls, stores `writing_done`, and the card draws it. The fifteen-second
reload redraws stored values and asks nobody anything — a comment in
`class-ie-admin.php` said so plainly, and reasoned that browser-timer polling
"costs a request per open tab per tick to tell the owner something they will
know anyway in under two minutes." That reasoning was correct and rested on
one assumption: that the ping arrives.

The log:

    external.wordpress.pingFailed  hilltophomeloans.net
    HTTP 403: Just a moment... *{box-sizing:border-box…

**A Cloudflare challenge page.** Not one successful ping in twenty entries.
And the ping is not only the counter — *collection rides on it too*, so the
posts were written, charged for, and stranded on the server.

Then the part that settles the design question. `dig` returned HostGator's own
nameservers and `66.235.200.171`, an address in **Newfold Digital's** range,
not Cloudflare's — yet `server: cloudflare` and a `cf-ray` came back. There is
**no Cloudflare app in his cPanel**. The host runs Cloudflare in front of its
own shared hosting; the customer has no switch, and the only fix is a support
ticket. That is the second host-level block in a week — mod_security returning
500 on roofingamerica.xyz was the first.

**So the direction was the bug.** Inbound access to a customer's WordPress is
a thing hosts sell products to prevent. Outbound is unremarkable: it is what
Check now already does, and Check now worked through both blocks.

`IE_Admin::poll_now()` runs at the top of `render_campaigns()`, before
`IE_Campaigns::all()`, and calls `run_campaign( $id )` for one campaign with
work. Rate-limited to one request per ten seconds by a transient — shorter
than the reload so an unattended page polls every time, long enough that three
tabs are not three requests.

Three decisions worth keeping:

- **Before the read, not after.** Polling after `all()` would store numbers
  this render cannot see, leaving every figure one reload behind. That is the
  original complaint, reintroduced at the last line. There is a test, and it
  is the only thing that can tell the two orderings apart: the stub mutates
  the stored campaign, and the test reads the rendered HTML for the new count.
- **Never `$may_start`.** A page load is not consent. Tabs get restored and
  pages get refreshed; `run_campaign( $id, true )` is the one call allowed to
  spend money and it belongs to a button with a price on it.
- **No watch window.** `watch_window()` answers *how long should the spinner
  keep reloading*. The poll answers *is there anything to fetch*. Edwin's
  posts had been stranded for hours with `writing_since` long cleared —
  precisely the case a window would refuse, and precisely the one that needs
  collecting.

**The call exposed a latent warning.** `campaigns_with_work()` read
`$campaign['status']` and `$slot['status']` unguarded. Reached only from the
REST ping and the hourly cron, a missing key went to a log nobody reads; on
every admin page load it would have printed *Undefined array key* across the
top of the owner's wp-admin. The fixtures found it within a minute of the call
being added.

**And an eleventh stub narrower than the thing it stood for.** One global
served every transient in `test-admin-tabs.php`. Survivable with one
transient; not with two — a test setting up a topic draft would have told the
screen it had just polled. Keyed now, and thirteen tests that read the draft
as `get_transient( 'x' )` say `ie_draft()` instead. The stub also records the
expiry it cannot honour, because `set_transient( $k, $v, 0 )` means *forever*
in WordPress: a gate written that way closes on a site's first page load and
never reopens, which is indistinguishable from the feature not existing.

Ten new cases, **nine mutations, all caught**. `test-admin-tabs.php`
167 → **177**.

Still outstanding, and said plainly to Edwin: this works **while the page is
open**. A closed tab on a blocked site still needs either the ping or WP-Cron,
and WP-Cron does not fire on a site with no visitors. The standing
recommendation is a real cron job in cPanel hitting `wp-cron.php`.

## The card promised a trickle — 12 October 2026 (plugin 0.41.0)

    Writing your posts. They arrive on their own — you can leave this page.

True, and not the whole truth. **Nothing is handed over mid-batch**: the final
quality pass compares the posts against each other and cannot run until there
is a whole batch to compare. So the line promised a trickle and delivered
nothing until the end.

Edwin reported it as a fault **three times in two days** — twice while the
batch was running perfectly. Three reports about one sentence is the sentence's
fault, not the reader's.

Now: *"They all arrive together once the last one is finished."*

### The alternative, and why it was not taken

Opening the gate — handing over `ready` slots as they are written — was costed
on 10 October and the cost is small: `crossCheck()` only writes a report, and
the one real loss (`repairAroundFailures` stripping links to a slot that
failed) renders as plain prose and self-heals within the hour. Offered twice.
Edwin chose the sentence both times, and **the sentence was wrong either way**.

### A test over a sentence

Usually noise. Not here — the sentence was the bug. Pinned on the CLAIM, not
the wording: that the posts arrive together, and that the old half-promise is
gone. Rephrasing stays free; implying a trickle again does not.

`test-admin-tabs.php` 166 → 167, both mutations caught.

### Also, twice today: a save that reported success and did not happen

`blogScheduler.js` and `test-ping-detail.js` — the whole subfolder fix — never
reached Edwin's Mac. The write returned `written` and the bridge dropped
immediately after. He deployed, the fix was not in it, and he asked **"Why was
not this update deployed?"** — a fair question with an embarrassing answer.

`CLAUDE.md` was lost the same way earlier the same evening and found by
accident, which should have prompted a check of the rest of that batch. It did
not.

**A commit that reports success is not evidence the file is on disk.** After a
commit that matters, stage the file again and read it back. The same mistake
cost a second edit minutes later: staging a file with unsaved changes in the
container overwrites them.

Edwin also had to ask twice for the deployed state to be CHECKED rather than
assumed — `grep -c pingTarget` on the server answered in one line both times.

## A deploy could strand a batch, and the spinner lied about it — 12 October 2026 (plugin 0.40.0)

Edwin: *"There are 11 still planned but not written and the spinner already
stopped."* Then, before deploying: *"if I deployed now while writing the
articles will it stop?"*

Both turned out to be real, and the second is the serious one. **He was also
right to make me check whether the subfolder fix was deployed rather than
assume it — I had asserted it twice.** `grep -c pingTarget` on the server
answered in one line.

### The spinner was lying

`$watching` was capped at a flat **ten minutes**, written when a big campaign
was twelve posts. The server writes a post about every twenty-five seconds, so
a thirty-post batch runs thirteen minutes and a thirty-nine-post one
seventeen — the cap expired with a third still to write, the card went quiet,
and "the spinner stopped" read as "the batch stopped". The log showed posts
still being written minutes afterwards.

`watch_window()` now scales: **90 seconds a post, floored at ten minutes and
capped at an hour.** Ninety is about three times what writing one costs, and
the margin is the point — being generous costs a page that reloads a few times
too often; being tight costs the owner believing a paid-for campaign has died.
The ceiling is what the cap is actually FOR: a job that dies in its first
minute must not leave a tab reloading for an hour and a half.

### The serious one: a deploy could strand a batch

`requeueStaleJobs()` finds jobs marked `running` whose heartbeat has gone
quiet and puts them back on the queue. Resuming is safe — `completedPages`
means a resumed job skips what it already wrote and charged for.

**It ran only at startup, which is the one moment it cannot help.**

1. A deploy restarts the process mid-batch.
2. At startup the sweep runs — but the job's heartbeat is seconds old, so it is
   not stale and is not touched.
3. Nothing looked again. The sweep was not on the polling loop.
4. The job stayed `running` with nobody running it, the campaign stayed
   `writing`, and the card kept spinning over a batch that had died.

Until the NEXT restart, whenever that happened to be — by which time the
heartbeat was finally old enough to qualify. **The recovery existed and could
not reach itself.** Deploying during his 30-post batch would have stranded 23
written posts and 7 never written.

The sweep now runs on the loop too, throttled to every 30 seconds — a job must
go 90 seconds without a heartbeat to qualify at all, so checking every two
would be an `updateMany` for a condition that cannot have changed. It runs
**before** `claimNextJob()`, so a job rescued on one pass is picked up on the
same pass rather than waiting another poll.

`tick()` is exported for this: the thing worth testing is WHEN the sweep runs,
and once it is inside `setInterval` a test can only watch the clock and hope.

`test-job-requeue.js` 7 new, `test-admin-tabs.php` 161 → 166, 10 mutations all
caught.

## When the first post goes out — 11 October 2026 (plugin 0.39.0)

Edwin: *"right now it is just the frequency but not an option to decide when
should the first post start and then the frequency will follow the starting
date."*

**The server has accepted this since schedule.js was written.** `publishDates()`
takes a `startAt`, and `campaignPlan.js` passes `schedule.startAt` straight
through. Nothing ever sent one, so every campaign ever planned started from the
moment it was approved. This is a form field and a payload key — not a
scheduling change, which is why the tests sit at the boundaries rather than in
the middle, where there was nothing new to get wrong.

### Noon, not midnight

The instant is built as **12:00 in the site's own timezone**, and that is the
detail the feature stands on. The server reads it back as a calendar date in
that zone (`zonedDateParts`). Midnight local sits within an hour of the date
boundary, so any disagreement about the zone — a site reporting one and storing
another, or a clock change that very night — moves the entire campaign by a
day. Noon is twelve hours from either edge.

Sent through `wp_timezone()` so it carries a real offset, rather than a bare
`Y-m-d` the server would have to guess at.

### A past date is refused, and that is not fussiness

`publishDates()` does shift a run forward when its first slot has gone by — but
by **one cadence gap at a time, giving up after eight**. A date three months
back at a fortnightly cadence still lands in the past, and posts in the past
are *overdue*: the missed-schedule sweep publishes them, several inside the
same minute. A quarter of content appearing in one afternoon is the clearest
sign of an automated blog there is, which is the thing this product exists to
avoid.

Checked **before** `enrich()` (an API call) and `write()` (real credits), and
through `keep_draft()` so the refusal does not delete the date it is objecting
to. Today is allowed — if the hour has gone, publishDates moves it on by one
gap, which is what every campaign has always done.

The comparison uses `wp_date()`, not `date()`: it has to happen in the site's
timezone, or a site in Austin loses a day to a UTC server every evening.

### Parsing

`Y-m-d` matched, then `checkdate()`. `strtotime()` would read "next tuesday"
and "0000-00-00" and 31 February, and a campaign schedule is not the place to
discover what it decided. Anything malformed falls back to the old behaviour —
start now — rather than refusing. The `min` on the input is a browser courtesy
and nothing more.

`test-admin-tabs.php` 151 → 161, 11 mutations all caught.

One of those was worth the trouble twice. The first version of "the box moved
below the cadence" only renamed a label, so it passed and looked like a gap in
the test. Rewritten to actually swap the two table rows, it bit. **A mutation
that does not do what its name says is a false alarm, not a finding.**

## WordPress is not always at the root — 11 October 2026

Edwin's staging site is `hyi.xlr.temporary.site/website_3ef45ace`. Its posts
never arrived on their own; the count on the card sat at "0 of 39" until he
pressed Check now, which worked every time.

`pingSite()` built the request from **`safe.url.origin`** — scheme, host and
port and nothing else. So the knock went to the ROOT of that shared preview
host, where some other WordPress answered, with a different secret:

    HTTP 401: {"code":"ie_bad_signature","message":"Signature did not match."}

Which reads as a broken secret and is nothing of the kind.

**Not a staging-only problem.** `example.com/blog` is an ordinary way to run a
marketing blog under a main site, and every one of those installs has been
silently uncollectable since the scheduler was written — posts written, charged
for, and arriving only if the owner finds the Check now button. Nothing on any
screen would ever have said why.

**Only the inbound direction breaks.** The plugin's own calls carry its full
address, so planning, writing, charging and Check now all work. It is the one
place where WE build the url.

### The asymmetry that makes the fix safe

The request gains the subfolder. **The signature does not.**

The plugin verifies against `'/wp-json/' . $request->get_route()`, and
WordPress reports a route without the subfolder — `/interlink/v1/run` whether
the install is at the root or ten directories down. So the signed string stays
the bare route. Signing the prefixed url instead would fix Edwin's site and
break every site that works today, with the same "Signature did not match"
that sent us looking at secrets in the first place.

Trailing slashes are stripped: `/blog//wp-json/…` is a 404 on some servers and
a **redirect** on others, and pingSite refuses redirects, correctly, as an SSRF
risk — so it would fail in a way that reads as an attack.

### How it was found

`lastPingError` carried the site's actual reply, which it had done for about
six hours. Before this morning the record would have read `HTTP 401` and
nothing else, and 401 on a scheduler ping looks exactly like a secret problem —
which is where an evening would have gone.

`pingTarget()` is exported only so a test can call it: the whole fault was one
string concatenation, and reaching it through `pingSite()` needs working DNS.

`test-ping-detail.js` 14 → 20, 5 mutations all caught. Server only.

## Topics from a CSV — 11 October 2026 (plugin 0.38.0)

Edwin, with a forty-row file attached: *"could you create a feature to upload
this file so i don't have to enter all the topics and keywords, etc manually
one by one?"* Three columns, no header: the topic, its main keyword, and how
other posts will link to it — the three the table already holds.

A hundred and twenty boxes, typed one at a time, into a form that until the
same morning threw the lot away if the plan was refused.

**It REPLACES the table**, which is the opposite of the suggest button and was
asked for explicitly. A file is the whole campaign, not a contribution to one:
appending a corrected version leaves you holding both, interleaved, with the
duplicates silently dropped and no sign which copy survived. What makes that
safe is that nothing is charged and nothing is written — "Start over" and a
second upload are each one press away.

**Not behind `.ie-needs-target`**, unlike the suggest button beside it.
Suggesting needs a page to suggest FROM; a file needs nothing. So this is also
the only way a pillar campaign — which cannot use the suggest button at all —
gets filled in without typing.

### What the parsing has to survive

- **Quoted fields with commas.** Six of Edwin's forty rows are this shape. A
  split on commas cuts every one in half and turns the back of a headline into
  somebody's main keyword. There is a test whose only job is to stop someone
  replacing `fgetcsv` with `explode`.
- **A UTF-8 BOM.** Excel writes it, nothing displays it, and left in place the
  first post of the campaign gets a title and a slug subtly unlike every other
  one.
- **The trailing newline**, which `fgetcsv` hands back as a row.
- **Short rows**, and silently — see below.
- **Duplicate topics**, dropped and counted. Planning would otherwise give the
  pair near-identical slugs and then refuse the campaign for chasing the same
  search, which is a confusing way to learn you pasted twice.
- All five arguments to `fgetcsv`: PHP 8.4 deprecates relying on the default
  escape character, and a deprecation printed into a redirect is a white screen.

### Bounded in three directions

`CSV_MAX_BYTES` before the file is opened, `CSV_MAX_ROWS` while it is read,
`MAX_TOPICS` on what is kept. **MAX_TOPICS alone is not a bound** — it limits
what is KEPT, and by the time it applies a 500 MB file named .csv has already
been read into a shared host's memory.

### What could not be tested, and what was done about it

`is_uploaded_file()` returns false for every file that did not arrive over HTTP
POST, so `handle_upload_topics()` cannot be driven end to end. Rather than
assert the whole thing by reading source, the four refusals that carry a
sentence were split into `csv_upload_problem()`, which takes a `$_FILES` entry
and returns a string. That check itself stays in the handler and is read from
source — and the test says plainly that this is what that assertion is worth.

### The mutation that got through

Deleting the `isset()` guards on columns 2 and 3. Nothing about the RESULT
changes — PHP hands back null, `''` comes out the other end — so every obvious
assertion still passed while each short row emitted "Undefined array key" and,
on 8.1+, "Passing null to trim()". On a site with `display_errors` on, that
output lands before the redirect header and the admin screen goes white. The
test now installs an error handler and fails on any notice at all.

`test-admin-tabs.php` 136 → 151, 13 mutations all caught. Verified against
Edwin's real file: 40 rows, 0 skipped, every quoted field intact.

## A refused plan deleted the work it asked you to fix — 11 October 2026 (plugin 0.37.0)

Edwin planned a pillar campaign, typed a main keyword and a link phrase into
every row, pressed **Plan this campaign**, and got:

    That did not work. Two or more topics are chasing the same search as each other.

Both columns came back **empty**, and nothing said which two topics. The screen
asked him to fix something it had just deleted, and would not say where.

Two faults, and each was a thing being thrown away.

### 1. The form was not kept

The draft transient is written when topics are SUGGESTED and was written
nowhere else. So every refusal between there and a planned campaign restored
the form **as the suggest button had left it** — and Main keyword and "How
other posts will link to this post" are precisely the columns the owner fills
in afterwards, by hand, one row at a time.

`keep_draft()` now runs on every failure path in `handle_create_campaign()`,
reading the FORM rather than the stored draft, the same way the suggest button
does. The worst of those paths is the one that says *"Fill in the Main keyword
column for: …"* — it emptied that column on its way to saying so.

### 2. The server had already said which topics

`/api/blog/plan` answers a refusal with `conflicts: [{kind, a, b, detail}]`.
The note above `conflictMessage()` in planCampaign.js says plainly that "the
full list travels alongside and the plugin renders it". **The plugin dropped
the array** and showed only the one-line message — the same shape as the
writing progress earlier the same day: the server sending, the plugin
discarding.

- `a` and `b` are slot ids `topic-N`, **one-based** indexes into the topics this
  side sent, so they map back to the owner's own words. Off by one names the
  neighbour of the row at fault, which is worse than naming none.
- The queries are appended from THIS side's copy rather than parsed out of the
  server's `detail`: naming topics says where to look, naming keywords says
  what to edit.
- An unknown kind falls back to the server's sentence, or a newer server plus
  an older plugin is a blank panel under a red error.
- Its own `notice-error` panel, above the warnings: a warning means the plan
  would go ahead, and these are the reasons it did not.

### Why it was never caught

`class IE_Api {}` — an empty stub in test-admin-tabs.php. Any handler that
talks to the server would have fatalled, so `handle_create_campaign()` was
untestable there and untested. **The untestable handler was the one with the
bug in it.** The stub now has `plan()` and `enrich()` driven by globals.

`test-admin-tabs.php` 126 → 136, 10 mutations all caught.

## The move guard had never run — 11 October 2026

Found while adding a second guard beside it. One line, in
`/api/blog/activate`:

    if (movingFrom && site.lastSeenAt && !body.moveSite) {

**`body` was never declared in that handler.** The request is `req.body`. So
the moment the first two conditions held — which is exactly when the guard
matters — that line threw a ReferenceError, the handler's catch turned it into
`"Activation failed. Please try again."`, and the customer was left with a
sentence that says nothing and a tick-box that does nothing.

**It was tested.** `test-licence-binding.js` asserted `/body\.moveSite/`
against the route's source. The phrase was there. **The phrase was the bug.**

Reading a line is not running it — and a guard that throws cannot be told apart
from one that refuses, because the request fails either way. Trying it by hand
would have shown a refusal. The only thing that could have caught this was
calling the rule.

**This is very likely how roofingamerica.xyz ended up with two licence keys**:
Edwin tried to reuse a key, got "Activation failed. Please try again.", ticked
the box, got it again, and made a second key instead.

### The second guard, which is what was actually asked for

`refuseMove()` looks from the KEY's side — "where is this key registered?".
Nothing looked from the DOMAIN's side, so two separate keys could both be
activated against one WordPress and neither would notice. The symptom is not an
error: it is a stale record holding the domain's previous business, and a
scheduler politely pinging it with a secret that matches nothing.

`refuseOccupiedDomain()` refuses a second non-revoked record on the same url.

- **Revoked records do not block.** Revoking is one click, it pauses campaigns
  rather than destroying them, and it is the escape hatch — so the refusal has
  somewhere to send people instead of being a dead end. It is also the answer
  to "I lost my key and want to start fresh".
- **Two messages.** Same account: name the fix, because the owner can carry it
  out. Different account: say nothing specific. This endpoint is reachable by
  anyone holding any valid licence key, and confirming "yes, that domain is
  registered here" would make it a way to ask which customer owns which site.
- A record is never its own occupant, or every reinstall would be locked out.

### Why they are in utils/blog/activationGuards.js

Plain functions over plain values, so a test can **call** them. An undeclared
name is then a red line rather than a sentence a customer cannot act on. The
source checks that remain assert only what a unit test cannot see: that the
route still calls both, before the secret is minted — after that the other
install is already dead.

One of the eleven mutations got through at first: replacing the occupant lookup
with `false ? await BlogSite.findOne(...)` left the query present, never run,
and handed the guard `undefined`, which it approves. The assertion now pins the
condition, not just the call.

`test-licence-binding.js` 12 → 20, 11 mutations all caught. Server only — the
plugin already sends `moveSite`, and this is the first day that flag has ever
been read.

## A rebuilt site inherited the last business that used its licence — 11 October 2026 (plugin 0.36.0)

Edwin, on a roofing blog: *"why some of the generated topics mentioned Austin,
TX?"* Twice, because the first answer — "it comes from your theme's Location
field" — was true and not the whole story.

The server's record for roofingamerica.xyz said:

    {"name":"roofingamerica.xyz","type":"Plumbing","location":"Austin, TX"}

A roofing site, stored as an Austin plumber. **Ninety-five articles had been
written against it.** The topic prompt is handed the town and allows it in at
most two titles per batch, so it leaked as "Austin storm debris", "Austin
wind", "Central Texas heat" — visible, plausible, and wrong.

### How it got there

`readBusiness()` ignored any field that arrived blank. That guard is old and
right: a settings page caught half-loaded would otherwise wipe a name the
customer typed months ago.

**It had no opposite.** A blank meant "I am not telling you". Nothing could say
"I am telling you: there is nothing here". So a value could be CHANGED and
never REMOVED.

Edwin wiped the site and its database, rebuilt it as a roofing company, and
reconnected with the same licence key. His theme settings were empty, the
plugin reported blanks, and `mergeBusiness()` kept what the record held from
the domain's previous life. Nothing on any screen said so.

The file's own header had already named this site as the worked example of
stale business data, one generation earlier. The fix then — update the business
on every call, not only at activation — fixed *changing* it and left *clearing*
it impossible.

### The fix

`businessFields`: the list of fields a site is ANSWERING FOR. A blank in that
list is deliberate and clears the stored value; a blank outside it behaves
exactly as before, so every existing test passed untouched.

**The dangerous half is when the plugin sends the list, not what is in it.**
`IE_Settings::business_is_known()` answers one question — is there a source at
all? A stored business with a name, or a theme settings row that exists. If
there is, the blanks inside it are this site's own answer. If the theme is gone
and the options row with it, the plugin has learned nothing and says nothing,
which is the case the original guard was written for.

- It is **not** "are the fields filled in". A settings page saved with the
  location box empty is a site that HAS no location, and saying so is the point.
- `business()` and `business_is_known()` are a pair doing the same two lookups
  in the same order; nothing in PHP makes them agree, so a test asserts they
  never disagree, using the name fallback as the tell.
- All four fields or none — `business()` reads them from one source, so a
  partial claim would mean the pair had come apart.
- An unknown key is dropped silently by both sides, so an old plugin against a
  new server, and a new plugin against an old one, both behave as they did.

### Also found, not fixed

**Two site records for one domain.** Two separate licence keys, both activated
against roofingamerica.xyz. The move guard asks "is this KEY registered to
another domain?" and nobody asks "does this DOMAIN already have a key?". The
scheduler pings both; the abandoned one's secret no longer matches, so its
pings fail and count against the site. Offered and not taken up yet.

`test-business-refresh.js` 9 → 17, `wp-plugin/test-business-source.php` 11 new,
10 mutations all caught.

## The dashboard stopped filling in — 10 October 2026 (plugin 0.35.0)

Edwin: *"a few versions ago the plugin retrieve the articles from the server
and updated the admin dashboard with the already written articles. So the
plugin every few minutes or seconds was pulling the articles, now it waits
until all the articles are written to pull them."*

**His memory was right, and it is not a regression.** Posts used to be written
one per publication day, so collecting and progress were the same event. They
are now written as one batch at approval. Two independent gates hold collection
until the batch ends, either sufficient on its own:

    routes/blogApiRoute.js:706          posts: [] for the whole batch while 'writing'
    class-ie-publisher.php:544          returns before it reaches IE_Api::collect()

The per-slot machinery for incremental hand-over already exists on both sides —
`markSlotReady`, `uncollectedSlots()`, and a `slotIndex` argument the plugin
never sends. Only the campaign-level flag is in the way.

### What it would actually cost to open the gate

Worth writing down, because the comments overstate it. `crossCheck()` sounds
like the blocker and is not: it **writes a report and logs it**, rewrites
nothing, and is rendered nowhere. The one real cost is
`repairAroundFailures()`, which strips internal links pointing at slots that
failed — a post handed over before a later slot fails arrives holding a link to
a post that never gets written. That link renders as ordinary prose, and the
plugin's hourly deleted-post sweep unwraps it. **And nothing publishes sooner
either way**: posts are inserted future-dated.

So the honest answer is "very little", and it was still not done, because the
thing Edwin actually lost was the *sight* of progress, not the posts.

### What was done instead

The progress was never missing. `/api/blog/collect` answers a writing campaign
with `done` and `total`, `run_campaign()` received both on every poll, returned
them, and the caller logged and dropped them. They are stored now, and the card
says **"4 of 11 written."** beside the spinner.

- `writing_done` / `writing_total` are written on **every** poll. The obvious
  place is beside `writing_since`, inside its `! $was_writing` guard — and then
  the card reads "0 of 11" from the first post to the last, which is worse than
  no count because it looks stalled.
- `writing_since` must still be stamped **once**. It caps how long the page
  reloads itself; re-stamped every poll, a job that dies silently leaves a tab
  spinning overnight. The two fields genuinely need different rules.
- Both are cleared when writing stops, and again in `pause()` — which clears
  the spinner early on purpose. "3 of 11 written" beside a paused campaign is a
  promise that the other eight are coming. The 825-credit incident is the price
  of the screen and the batch disagreeing.
- `IE_Campaigns::writing_progress()` is the only thing that rules on whether a
  fraction is fit to print. `total 0` and `done > total` are both reachable from
  a version skew, and "7 of 4" beside a charge costs more trust than the bare
  spinner it replaced.

**The number steps, it does not tick.** The page reloads every 15s, but the
figure behind it refreshes only when the server pings the site — every 2
minutes while a batch runs. Polling from a browser timer would cost a request
per open tab to say something the owner learns anyway within two minutes.

### Collection after writing, which was also worth checking

All posts do arrive, in fives: `MAX_INSERTS_PER_RUN = 5`, one campaign per
ping, and `blogScheduler` marks a campaign with `ready` slots **urgent**, so
the gap is 2 minutes rather than 10. Eleven posts is three pings, four to six
minutes, and a post is re-offered until WordPress confirms it. Collection is
free; only writing charges.

`test-writing-progress.php`, 17 assertions, 9 mutations all caught. It drives
`run_campaign()` against a stubbed `IE_Api` rather than reading source where it
can, and strips comments with `token_get_all()` where it cannot — these files
quote both the field names and the bad outputs verbatim.

## The card named a post nobody could find — 7 October 2026 (plugin 0.34.0)

Edwin: *"I want the card to show the h1 name of the article."*

The campaign card printed `$slot['topic']` — what the owner ticked at planning
time — not the headline the model wrote hours or days later. From his own
campaign:

    topic     Conditional Approval Can Still Leave a Business Loan Unfunded
    headline  Conditional Approval for a Business Loan: What the Meaning Is
              Before Funding

So the card named a post that does not exist on the site, and the link beside
it opened something with a different title.

**The headline IS the H1.** `IE_Publisher` writes `post_title` from
`written.title`, the theme renders that as the H1, and `IE_SEO` writes the
`<title>` tag from the same value — one string wearing three hats, which is why
asking for "the H1" and asking for the post title are the same request today.
`headline()` reads `post_title`, which is the H1 of the two the day a title-tag
template arrives and they part company.

**Falls back to the topic, and that is not belt-and-braces**: every slot is on
screen before it is written, when there is no post and no headline to read.

### The column is renamed with its contents

"Topic" would have been right for an unwritten row and wrong for every written
one. **"Coming up", one screen above, already called the same column "Post"** —
and this file's own comment, forty lines from the change, records what two
names for one thing cost the last time ("waiting to collect" against "not
written yet").

### Two survivors, and both were tests being wrong rather than code

- **Reverting "Coming up" alone survived.** Every test rendered the campaign
  card and none rendered the schedule table. Two tables on one screen naming
  the same post, a fix applied to one of them — the most expensive recurring
  shape in this project, now with a test.
- **Then the new test survived it too.** It searched the whole document, and
  the campaign cards below render the SAME slot and were already fixed, so the
  headline was on the page whatever "Coming up" printed. **A page-wide
  assertion cannot test a section when something else on the page says the
  same thing.** Now scoped to the slice between `>Coming up<` and its
  `</table>`.

Four mutations, all caught once those two were fixed. `test-admin-tabs.php`
121 → 126.

## Two stopword lists, two different bugs — 7 October 2026 (server)

Both found by reading the production log of the first campaign written under
the keyword rule. **The rule itself worked**: 4 of 11 posts were refused and
rewritten, and 2 of those passed on the second attempt. These are the two
places where it refused something it should not have.

### `vs` was a word the keyword rule demanded

    keyword  "business bankruptcy vs personal bankruptcy"
    heading  "Personal and Business Bankruptcies Leave Different Lending
              Records"

That heading names both sides of the comparison and failed on **"vs" alone** —
after a retry that could not fix it either, so the post shipped with the fault.
A comparison whose two sides are both present IS the comparison; the literal
token is a typographic choice between vs, versus, and, and a colon.

**It does not weaken the check**: drop one SIDE and it still fails. "Personal
Bankruptcy Explained" is still missing "business", and there is a test saying
so beside the one that allows the heading.

**Not the same case as without / no / not**, which stay out of the list because
they INVERT the meaning — "loans with credit check" is the opposite page from
"loans without". Dropping "vs" from a heading that names both sides changes
nothing.

### `vs` was already in the OTHER list and had never once fired

`planCampaign.js` lists `vs` as a stopword and has done for months. It stemmed
before filtering, and the stemmer runs on glue too, so:

    vs -> v      was -> wa      this -> thi      does -> doe

**Four dead entries.** None of those stems is in the list, so the words
survived and were counted as content words — "thi" and "wa" shared between two
queries inflated every overlap score a little, and the deliberate `vs` entry
could never match anything.

A list entry that cannot fire is the shape this project keeps paying for: the
cancel flag read after the request, the intent fallback behind a `||` whose
left side was never empty, the `hasBusiness` guard defeated by a fallback in
another file. **Found only because the same word was being fixed next door.**

Filtered on BOTH sides now, not just moved: stemming can also PRODUCE a
stopword ("its" is not listed, "it" is), and a single filter in either position
misses one of the two cases.

### `after` and `before` — a knowing trade, not a bug fix

The published UCC post failed twice, retry included, on:

    meta description is missing: after

    keyword  "ucc lien after bankruptcy"
    meta     "A bankruptcy discharge can clear personal liability while a UCC
              lien filing remains tied to business collateral."

That sentence says the thing — the "after" is in "discharge … remains" rather
than in a preposition. Demanding the token costs a retry and, when the retry
also declines, ships a post marked failed for a sentence that is right. Edwin's
call, 7 October: drop it.

**What it costs, and it is real.** A title reading "UCC Liens BEFORE
Bankruptcy" now satisfies a keyword of "ucc lien after bankruptcy". There is a
PASSING TEST stating exactly that, so the loss is recorded rather than
discovered in six months.

**Why this is acceptable and `without` still is not.** This function asks
whether an element contains the words of a keyword the writer was handed in the
same prompt, beside the topic. A model told to write about UCC liens surviving
a discharge does not write "before" by accident. "loans with credit check"
against "loans WITHOUT credit check" is a claim inverted into the opposite
offer, and that is a slip a model makes while trying to sound positive.

**Both words, not just the one asked for.** Edwin asked for "after". Listing it
alone survived every assertion in the suite — not one existing test used a
keyword containing "before" — and it would have left the pair inconsistent: a
keyword saying "before" demanding its preposition while one saying "after" did
not. Caught by a mutation, not by reading.

The same post also failed `vague: 0.62 concrete markers per 100 words` against
a floor of 1.0 — a real content signal, readable for the first time now that
"whether you" is no longer failing nine posts in ten. With `after` dropped, the
live post passes the keyword rule outright: all four places, one body mention.

That post also failed `vague: 0.62 concrete markers per 100 words` against a
floor of 1.0 — a real content signal, readable for the first time now that
"whether you" is no longer failing nine posts in ten.

## The silo's own subject was proof of duplication — 7 October 2026 (server)

A twelve-post campaign refused outright on Edwin's screen:

    duplicate: "business loan proof of ownership" vs
               "business loan ownership change" (overlap 0.60)

Shared tokens: **business, loan, ownership.** Three of five, exactly the
threshold. **Two of those three are the silo's own subject** — every post
feeding a "business loan with bankruptcy record" pillar says "business loan",
by construction and on purpose. Strip the subject and the real overlap is
"ownership" alone, 1 of 3, which is two different posts about ownership and
correctly fine.

So the metric read the one thing these posts are REQUIRED to have in common as
proof they were the same post. The longer the pillar keyword, the more of the
score it supplies, and a large silo becomes hard to plan at all.

**Third place this exact insight has been needed in one day** — the title-
template exemption, the article that broke it, and now the duplicate score.
Every post in a water heater campaign says "water heater".

`distinctive()` strips the target keyword's tokens from both sides before
scoring, and **falls back to the full sets when stripping empties one**: a
query that is nothing but the subject would otherwise reduce to `{}`, and
`overlap()` answers 0 for an empty set — two near-identical queries comparing
as unrelated, the worst answer for the worst pair.

### The refusal named the wrong thing

The route said *"Some topics would compete with the target page"* for all three
kinds `queryConflicts` raises, and only `cannibalises` is about the target page.
Edwin hit it on a pair of **his own topics** overlapping each other, read that
sentence and went to look at the pillar — exactly where it sent him, and the
wrong place. The yellow panel above it already said "duplicate:", so the screen
disagreed with itself.

`conflictMessage()` now lives in `planCampaign.js`, beside the kinds it
describes, because a sentence per kind written at the route is a second copy of
a decision made there. Ranked, not concatenated: cannibalisation wins the one
sentence on offer when both are present.

### Eight mutations, seven caught after a fix, one documented

- **The survivor that mattered: stripping only ONE side.** Every earlier test
  stayed green — the asymmetric score is LOWER, so the pair that should pass
  still passed, and the genuine twin was caught by `isSubset` rather than by
  its score. **Under-reporting duplicates is the quiet direction** and nothing
  pointed at it. The new fixture needs the score itself: four distinctive
  tokens each, three shared, neither set containing the other, so `isSubset`
  cannot rescue it.
- **Documented as equivalent:** deleting `if (!subject.size) return tokens`.
  With an empty subject the filter removes nothing and `out` is a copy of
  `tokens`; callers only read membership and size. It stays because a pillar
  campaign has no money page, so that is the common path.

## One phrase was failing nine posts in ten — 7 October 2026 (server)

Found in the production log while chasing a credit question that turned out to
be nothing. The last ten recorded quality failures, nine of them identical:

    "failures":["filler: whether you"]

`whether you` is one entry in `FILLER`, added to catch the marketing frame —
*"Whether you're a homeowner or a renter, we've got you covered."* The rule for
that list, in its own comment, is **"a phrase that carries no information — you
can delete it and the sentence loses nothing."** The frame passes that test.
This does not:

> "The discharge date is what lenders check, **whether you** filed Chapter 7 or
> Chapter 13."

Delete the phrase and the sentence breaks. Same eleven characters, opposite
verdicts, and a substring match cannot tell them apart.

**What it cost.** `filler` is deliberately outside `REWRITE_WORTHY`, so every
one of those posts shipped with a red verdict and no retry — nothing overspent,
and the verdict quietly stopped meaning anything. The FILLER list's own comment
warns that noise is how a check gets ignored. This was that, in progress, and it
was invisible from the screen.

**The position is the signal, not the words.** The frame opens a paragraph; the
legitimate use sits inside a sentence. `OPENERS_ONLY` holds the two entries that
move; the other forty stay as they are, because "when it comes to" and "in
today's world" are filler wherever they land. A test pins the SIZE of that set,
so a later edit dropping a third phrase in has to come and say so.

Two details that look like oversights and are not:

- **No word boundary after the phrase.** "Whether **your** business is new or
  established" is the same frame as "whether you are", and a `\b` would let
  every one of them through — a fix narrowing further than it was asked to.
  There is a test for it, and the mutation is caught.
- **A sentence end counts as an opening, not just a paragraph.** The frame
  usually lands on the second sentence of a paragraph, so a check reading only
  the first characters of the text would miss nearly all of it.

**`as a homeowner` is in the set and Edwin did not ask for it.** Same bug: "As a
homeowner, you should know…" is the frame, "your rights as a homeowner are
limited" is a sentence. Leaving a known false positive in place because nobody
has hit it yet is how this one reached nine in ten. Said plainly in the code and
to him.

Six mutations, all caught.

### The credit question it came out of

600 credits for what looked like four posts. The ledger — `blog.post.written`
carries `creditsCharged` and `creditsRemaining` on every charge — showed **75 a
post, stepping down evenly, eight posts**: a four-post campaign at 22:43 that
was not in the conversation. No billing fault.

**I had told Edwin ~375 a post, twice, and shaped his decisions with it.**
`blogPricing.js` says 75. The 375 came from dividing one balance drop by two
posts and never checking it against the source — arithmetic on a single data
point, presented as a figure. It was wrong in the expensive direction, so it
cost him nothing but caution; the method was the problem either way.

## An article broke the subject exemption — 7 October 2026 (server)

Edwin, reading the warning banner on the campaign form:

    "a business" appears in 7 of 12 titles — it reads as a template

against a target keyword of `business loan with bankruptcy record`. The flagged
phrase is **the subject with the word "a" stuck to the front.** The exemption in
`checkTopicSet` is a raw substring match, and that keyword does not contain the
string "a business" — while "business loan" on its own was exempt the whole
time. That is what makes it a bug rather than a judgement call.

Reproduced against the old code before changing anything: same sentence, same
7 of 12.

**Only the outer articles come off, and only a / an / the.** Stripping leading
PREPOSITIONS as well was the obvious generalisation and it would have broken
the case this check exists for: a model told the business is in Leander appends
"in Leander" to every headline, and a keyword of "water heater repair" does not
contain "leander" either — so that warning would have gone quiet alongside the
real fix. "for a business" and "of the loan" stay flagged, and those are
templates.

### checkTopicSet had no tests at all

Not one, in any file — and it is the function whose warnings sit at the top of
the campaign form, the only quality signal an owner reads **before spending
anything**. It now has five, including the live case and the Leander regression
that the narrow rule is narrow to protect.

Five mutations, four caught. **The survivor is documented rather than patched**:
removing the `!!bare` guard needs a repeated n-gram made entirely of articles
("the a") in half of one campaign's titles to bite. The fixture would be a
sentence no model has produced. The guard stays because it costs one `&&`, and
because the day a one-word phrase is counted it becomes reachable in silence.

## The URL recorded the headline nobody published — 7 October 2026 (server)

Found by reading Edwin's live posts an hour after the keyword rule shipped.

    topic  Conditional Approval Can Still Leave a Business Loan Unfunded
    title  Conditional Approval for a Business Loan: What the Meaning Is
           Before Funding
    url    /conditional-approval-can-still-leave-a-business-loan-unfunded/

Two headlines for one post. The slug is cut at **plan** time from the topic
the owner ticks; the title is written at **write** time, by the model, hours or
days later, and nothing reconciled them. The URL is the part a reader sees
before clicking and the only part that cannot be changed afterwards, and it was
recording the sentence that never went live. Its neighbour was worse — the slug
dropped "business loan" entirely, so the post's own keyword was absent from its
own address.

`renderPayload` now sends `slugify(post.title)`, falling back to the plan slug
for a title that slugifies to nothing (an empty `post_name` makes WordPress
invent one from the post id).

**The blocker I expected was not there.** A post links forward to siblings that
do not exist yet, so a plan-time slug looks load-bearing. `linkPlan.js` already
builds every URL from **the one WordPress assigned** — because WordPress
appends `-2` to a slug already in use — so nothing downstream ever trusted the
requested one. Checked before changing anything.

### The fixture that could not fail

My first version of the test passed `buildLinkPlan`'s slot. **That object has
no `slug` at all** — it is reshaped down to ten fields for the writer. So
`assert.notStrictEqual(payload.slug, slot.slug)` compared against `undefined`
and could never have gone red, and the fallback test reported the fixture as
broken, which is how it was found.

`writeOneSlot({ campaign, slot })` receives the **stored** slot, which is the
one carrying the plan-time slug — and that is why the live URLs were
topic-shaped rather than empty. A test fixture that does not match what
production passes proves nothing about production; third time this week.

## Leaving the intent empty is now the right answer — 7 October 2026 (server)

Edwin: *"what would be a way for the user to know what to input? If I copy the
main keyword there what would it happen?"*

He was looking at a free-text box labelled "Or say it in your own words" under
a dropdown of repair/replace/diagnose options, on a lending blog, with nothing
on screen telling him what a blog owner should type.

**What it cost before this was fixed.** I gave him an example sentence —
`understand how fixed and variable loan terms differ before choosing one` —
carried over from a different pillar we had discussed. He pasted it against a
pillar about qualifying for a loan after bankruptcy and suggested topics, and
got eleven topics about rate structures. The intent is the strongest line in
the topic prompt:

> THE READER MUST END UP WANTING THIS … **This is the hard constraint.**

So the model obeyed it, against the wrong subject. **An example is an
instruction when it is the only thing on screen that looks like one.**

### The fallback read the title; it now reads the keyword

    read more about ${targetPage.title} on this site

On his pillar that rendered as *"read more about How to Qualify for a Business
Loan After Bankruptcy on this site"* — fourteen words of headline doing the work
of one instruction. The **keyword** is the same page in a searcher's words, and
it is the one field on that form the owner cannot leave vague; the help text
under it reads *"No post will be allowed to compete with this term"*.

Reading it there is what makes **leaving the box empty correct on a blog**
rather than merely tolerated, and lets the dropdown go back to being a
refinement for trades. Falls back to the title for a target page stored before
the keyword box existed.

### The blog sentence is an action — Edwin chose option A

The first version of the fallback still said `read more about ${keyword} on
this site`, and **reading more is not a want.** The topic prompt calls that line
"the hard constraint" and asks that every reader finish each post CLOSER to it;
nobody is moved toward reading more, so there was nothing to steer against and
the clause beside it did the steering instead — *"something a person with that
problem would plausibly search, WITHOUT being the same subject as that page"*.
That clause exists to push topics away from the pillar, and with no
counterweight it pushed them all the way out.

**Measured, not argued.** Eleven suggested topics for a pillar on "business
loan with bankruptcy record" came back with three mentioning bankruptcy at all;
the rest — NSF fees, chargebacks, switching bank accounts — would have suited
any lending pillar on the site. It is now:

    understand ${keyword} well enough to decide what to do next

**The counterweight has its own limit**, and the wording respects it. Tighten
this far enough and topics start competing with the pillar, which is the one
failure the whole silo design exists to prevent. "decide what to do next" is
deliberately about the READER'S decision rather than about the subject: it
pulls toward the pillar's problem without naming the pillar's own ground.

### An absence assertion decays in the direction of passing

Two tests asserted `doesNotMatch(prompt, /read more about/)` to prove a typed
intent is not overridden by the fallback. **Changing the fallback's wording left
both looking for a string nothing emits any more** — so they would have gone on
passing while the fallback fired straight over the owner's own words.

A presence assertion goes red when the thing it names is renamed. An absence
assertion goes quiet. Both now name the current sentence, and the reason is
written beside them.

### Two copies became one, and the excuse for two was wrong

`suggestTopics.js` and `enrichTopic.js` each wrote the fallback out. The pair
had **already drifted** — enrich carried only the local branch for months, so a
blog with a blank intent was told its readers must end up wanting to use a
service that does not exist, and nothing could see it because the plugin's
dropdown never submitted an empty value.

On 6 October the branch was copied across and the comment justified two copies
by saying the two prompts word the sentence differently. **The wrappers differ
and the sentence did not**: enrich says "The reader should end up wanting to: X"
where suggestTopics prints X under a heading, but X was identical in both,
character for character. The duplicated part was exactly the part that had
already drifted. One `readerIntent()` in `siteKind.js` now; the wrappers stay.

The test for this asks `readerIntent` what the sentence is and requires **both
prompts to contain that string**, rather than comparing the two lines — my
first version compared whole lines, went red on the wrappers, and would have
been a test demanding the two prompts be the same prompt.

### Both fixtures were lying

- `PAGE` held `title: 'Fixed vs Variable Loan Terms'` beside
  `keyword: 'fixed vs variable loan terms'` — identical but for capitals. Every
  assertion passed whichever field was read. **A fixture whose two fields carry
  one value cannot test which field is used.** Replaced with Edwin's real
  pillar and its real keyword, which share only "business loan".
- Nine mutations, eight caught. **The survivor was the `isLocal` override**
  being ignored — because not one test passed an `isLocal` that DISAGREED with
  the business beside it. A parameter whose whole purpose is to disagree cannot
  be tested by callers who agree with it. Both directions are now asserted, and
  the truthiness variant (`isLocal ||`, which reads a missing value as `false`
  and puts every plumber on the blog sentence) is caught too.

### Five tests had been silently skipping

`test-pillar-campaign.js` guards its `renderPayload` block behind a mongoose
require and **says so out loud** when it skips. It had been skipping in my
container for weeks: 50 passing, 5 never run, including the only coverage of
the function this change touches. Installing mongoose took twenty-four seconds.
The announcement is why this was noticeable at all — a quiet skip would have
let the slug tests look green without ever executing.

## The keyword in four places — 6–7 October 2026 (server)

Edwin, in his words: *"The keyword must be contained in title tag, meta
description, h1 and h2. I'm saying included not that in hast to be exactly that
phrase. You can include the main keyword in the body only once."*

**Scope, by his correction.** Only the blog side — `writePost.js` and
`qualityCheck.js`. `createPagesPrompt.js` is not touched: *"the site generator
is already done in terms of title tags, h1, h2, body content?"* It is.

### One file holds the rule

`utils/blog/keywordCoverage.js`. Two things have to agree about it — the prompt
that ASKS the writer for the keyword and the check that REFUSES a post without
it — and a prompt whose rule differs by one word from the check enforcing it is
the failure this project has hit more than any other. Eight SEO filter names
with one wired wrong. trade/town against type/location. A ring rule right for
every size but two.

So `writePost.js` builds its instruction by calling `contentWords()`, and
`qualityCheck.js` verifies with `keywordCoverage()`. The word list in the prompt
is generated by the function that measures it. There is no second opinion to
drift.

### Included, not verbatim

Every CONTENT word of the keyword must appear in the element, in any order, in
any inflection. "mortgage interest rate change notice" is satisfied by *"What
Your Mortgage Interest Rate Change Notice Must Tell You"* and not by *"What the
letter actually means"*.

Demanding the exact phrase four times produces copy that reads like 2012, and
**a checker that rejects good writing gets switched off**. That is the whole
reason for the looseness, and the reason for each concession in it:

- **Stopwords are dropped.** Nobody searches for "the", and demanding "for"
  would fail "Business Loans **to** Women" on a point of grammar.
- **`without`, `no` and `not` are NOT stopwords.** They invert the meaning:
  treat "without" as glue and "loans with credit check" satisfies "loans
  WITHOUT credit check", which is the opposite page.
- **Twelve irregular plurals are listed** (women/woman, lives/life, …) because
  the suffix rules cannot reach them, and "How a **Woman**-Owned Business Gets
  a Loan Approved" covers "business loans for **women**" by any honest reading.

### Exactly once in the body, not at most once

Both readings of *"only once"* were open. Edwin closed it on 7 October: **"a
post that never mentions it in the body fails and gets rewritten."** Zero
mentions is a failure, not a clean post that stayed under a ceiling.

`bodyMin` is a parameter, so the other reading is still reachable without
editing the rule for every post.

### The three bugs found building it

**A single stem cannot match both halves of English.** The first design reduced
each word to one stem. `notices` → `notic` while `notice` → `notice`, so a
heading saying "notices" would not satisfy a keyword saying "notice" — the
exact inflection the rule promises to allow. Same crack through every silent-e
verb: `changing`/`change`, `approved`/`approve`. The cause is that English
drops the e before *-ing* and *-ed* and keeps it before *-s*, so no single
truncation lands both on the same string. **`forms()` now returns a SET of
candidates and two words match when their sets intersect.** Caught by the first
smoke test.

**`phraseCount` returned 0 for a body plainly using the keyword**, whenever the
keyword contained a stopword. The window was sized by content words: "business
loans for women" has three content words but occupies four, and a prose mention
adds articles of its own — "a business loan for a woman" is six. A three-word
window could never see all three at once, so the body limit was silently
unenforceable for every keyword containing a preposition. Window is now
`words(keyword).length + 2`.

**A mandatory anchor can contain the post's own keyword**, which would have made
the rule unsatisfiable. `writePost` demands up to three link phrases VERBATIM
and `anchorPool` builds them out of the target page's words, so a silo campaign
aiming at "fixed vs variable loan terms" can be handed two mandatory phrases
each carrying the keyword — and then told to use it once. **A failure no
rewrite can fix, and `qualityCheck` retries on failures**, so that is one
wasted model call turned into three. `stripAnchors()` removes the link phrases,
text and wrappers both, before the body is counted. It is also the honest
reading: the mention Edwin asked for is the writer's own sentence, and link
text is chosen by `anchorPool`, not by the model.

### Two traps in the wiring, either of which fails compliant posts

**The body is the paragraphs only — never `textOf()`.** `textOf` joins headings
and paragraphs into one string, and the rule REQUIRES the keyword in a heading.
Count that text as body and every obedient post comes back *"appears 2 times in
the body, limit is 1"* — failed for complying. The two halves of one rule pull
in opposite directions on the same string, so the split is spelled out at the
call site instead of reusing the helper.

**No `targetQuery`, no check.** `buildPrompt` omits the whole keyword block for
a slot without one, so such a post was never told any of this. Refusing it
would punish it for a question nobody put to it, and would fail every campaign
planned before 0.31.0.

### The codes live with the rule

`keywordCoverage` returns `codes` alongside `failures`, and `checkPost`
forwards the pair verbatim. A code invented at the call site would be a second
copy of a decision made in the rule file — the exact shape `REWRITE_WORTHY` was
moved out of `blogGenerator.js` to end.

All four are in `REWRITE_WORTHY`, because the prompt now NAMES the words and
the places, so a post arriving without them ignored a specific instruction —
the same shape as dropping the `metaDescription` key, not the same shape as
filler or vagueness, which a retry reproduces at twice the cost.

`test-post-quality.js` already had a test asserting every retried code is one
`checkPost` can emit. **It went red on the first run after the wiring**, because
it scanned only `qualityCheck.js` for `fail('<code>'` literals and the keyword
codes are raised in `keywordCoverage.js`. It now reads both files. That test
earned its place.

### Covered by

`test-keyword-coverage.js` (26) proves the rule; `test-post-quality.js` (26)
proves only the WIRING — that `checkPost` runs it, on the right strings, for
the right posts, and that a failure reaches the retry. The rule was finished
and tested a full day before anything called it, and **a file nothing calls is
a file that cannot be wrong.**

Thirteen mutations, all caught. The last one was added after the first twelve:
swapping two code names leaves both spellings in the source, so the vocabulary
scan still passes and only the PAIRING is wrong. A behavioural test now checks
each code against its own message.

## A ring of two linked one way twice — 6 October 2026 (server)

Edwin planned two pillars and found the second one linking back to the first
**twice**. Both anchors, one destination, both inside the same article.

`ringNeighbours()` in `utils/blog/linkPlan.js`:

    const prev = index > 0 ? slots[index - 1] : null;
    const next = index < n - 1 ? slots[index + 1] : slots[0];

At n = 2, post 1 is the last post, so `next` closes the ring back to slot 0 —
which is also the post immediately behind it. `prev` and `next` resolve to the
same slot.

### A rule that is right everywhere except at its smallest case

The ring is **correct for n >= 3**. Post 2 of three links back to post 1 and
forward to post 0, and those are different posts. Only at exactly two does "the
one behind me" collapse into "the one I close the ring to".

Every fixture in `test-pillar-campaign.js` had three or four slots, so every
test written against the rule passed. **A rule whose only broken case is its
smallest one survives review and fails in use** — and it fails on the
cheapest campaign anyone can plan, which is the one a new customer tries first.

So the pair is spelt out rather than derived: post 0 forward to post 1, post 1
back to post 0. One link each.

### The direction is not arbitrary

`prev` is expected to be published already; `next` is allowed to be a
placeholder, swapped in when its target publishes. Post 0 is written first,
when its partner does not exist, so it takes the FORWARD link. Give post 0 the
backward link instead and it points at nothing — which is mutation 2 below, and
it is caught.

### Five mutations, four caught, and the fifth is honest

Deleting the pair case (2 tests) · swapping its directions (2) · letting it
fire at n = 3 (1, caught by the existing byte-for-byte ordinary-post case) ·
leaving post 1 with both links (2).

**`if (n < 2) return { prev: null, next: null }` survived, and no test should
be written for it.** With the guard gone, a single-slot campaign gets
`next = slots[0]`, which is itself — and `buildSlot()` already refuses that with
`next.index !== self.index`. Nothing observable changes. It is a true equivalent
mutant, kept as defence in depth, and inventing an assertion to kill it would be
testing the implementation rather than the behaviour.

### The absent-key pattern caught my own test first

My assertions read `assert.strictEqual(slot.nextAnchor, null)` and got
`undefined`. The keys are **assigned only when the link exists**, the same rule
`slot.money` follows — `writePost()` and `qualityCheck()` both ask
`if (slot.nextAnchor)`, and an absent key is what makes that guard mean
something. The cases now assert `'nextAnchor' in slot === false`.

`test-pillar-campaign.js` 44 → 50. **Server-side, so it needs a deploy, not a
plugin upload.** Campaigns already planned keep their stored anchors; the ring
is computed at generation time, so only posts written after the deploy change.

## Two columns named for what they hold — 6 October 2026 (plugin 0.33.0)

**Also in 0.33.0: the keyword help text stopped defining its own label.**

It read *"What someone types to find that page. No post will be allowed to
compete with it. Leave the town and state out…"* — the first sentence is a
definition of the word "keyword", sitting under a label that already says
Keyword. **A help text that explains its own label teaches nothing** and costs
a line of attention on the busiest screen in the plugin.

Now: *"No post will be allowed to compete with this term. If this is a local
business leave the town and state out — those are added back automatically."*

What is left is the two facts the label cannot carry: the term is PROTECTED
from the posts, and the town is re-added downstream.

**"If this is a local business" is new, and it is the same bug as the
descriptive anchors.** The town instruction is nonsense on a content blog;
Edwin reads it on a loans site every time he plans a campaign. Blog mode fixed
trade-machinery-on-a-content-site in the anchor pool and the topic angles, and
it is still sitting in the help text. The sentence now says who it is for.

Three mutations, all caught: the old sentence returning · the protection rule
dropped · the local-business qualifier dropped.

**And the intent dropdown's help text, for the same reason.** It opened *"Most
trades sell one of two nearby things — repair or replacement, diagnosing a
problem or fixing it"* and then explained the MECHANISM to an owner who only
needs to know whether to touch the setting. On a lending blog that opening
clause is about somebody else's business, and the options under it are a trade
list, so the honest answer there is "leave it alone".

Now: *"For local business sites — it stops half your posts recommending the
thing you do not sell. On a general blog, leave the first option."*

**Three places in one screen now carry the same scar**: the anchor bucket, the
town-in-titles rule, and two help texts. The first two were fixed by asking
`siteKind.js` what kind of site it is. These two are fixed by telling the
owner — cheaper, and it does not need the detection to be right.

### The dropdown always submitted something, so neither fallback had ever run

**The one that matters.** `suggestTopics.js` has carried this since blog mode
shipped:

    const intent = targetPage.intent
      || (local ? `use the business's ${title} service`
                : `read more about ${title} on this site`);

A `<select>` always submits something, and the first option carried the
sentence `get in touch about this service`. So `targetPage.intent` was **never
empty**, the `||` could never reach its right-hand side, and the blog branch
was unreachable code that read as a feature.

**Every campaign on a content blog has been told its readers must end up
wanting to "get in touch about this service"** — on a site with no service and
no phone number. The prompt calls that line *the hard constraint* and rejects
topics against it, so it has been steering every topic set Edwin generated on
hilltophomeloans.net.

The fix is the first option's VALUE becoming `''`. One character of real
change, and both fallbacks wake up.

**Same family as the cancel flag that could not be sent and the keyword that
could not travel: correct code behind a condition that could not be true.**
The third this week.

### And enrichTopic.js had never been given the branch at all

    const intent = targetPage.intent || `use the business's ${title} service`;

Trade-only. `suggestTopics.js` grew the non-local branch when blog mode
shipped; this file did not, and nobody noticed **because neither fallback could
run**. A dead `||` hid a missing branch behind it. Reached on a silo campaign
with typed topics, which is exactly how Edwin plans them.

Two functions answering one question, one of them corrected — the shape this
project keeps hitting.

### The mutation that survived: a test that only exercises its own branch

Removing `targetPage.intent ||` from enrich makes the fallback fire **over the
owner's typed words**, and all three new enrich cases still passed — every one
of them left the intent blank, which is the state the fallback is for. A case
asserting the typed intent wins was needed before the branching itself was
protected.

Four mutations: first option carrying a sentence again · enrich reverting to
trade-only · enrich branching the wrong way round · the fallback overriding a
typed intent. `test-admin-tabs.php` 119 → 120, `test-suggest-prompt.js` 8 → 13.

**A fixture that cannot occur in production proves nothing about production.**
My first enrich fixture was a bare `{ name }` and died on
`business.services.join()` — the FIXTURE was wrong, not the code, and
`context.js` says so in a comment naming that exact crash. The cases build
their context through `buildContext()` now. Same lesson `seed_campaign()`
taught in `test-ie-pause.js` three days earlier.

**The options themselves are still a trade list** — repair / replace / diagnose
/ hire a professional. A blog list would be subscribe · contact an advisor ·
read the related guide · compare their options. Raised with Edwin, not built.

Three more mutations, all caught: the trade-first sentence returning · the "who
it is for" opener dropped · the blog instruction dropped.
`test-admin-tabs.php` 117 → 119.


Edwin's call. The topics table on the campaign form:

- *"Search it should win"* → **"Main keyword of this post"**
- *"How other posts refer to it"* → **"How other posts will link to this post"**

**The first was named for its PURPOSE and left the owner to deduce the noun.**
The thing in that box is a keyword — the same word on the Target Page field two
screens away, and the word every SEO tool anybody has ever opened uses. Two
names for one concept teaches somebody that a form holds more ideas than it
really does. Edwin asked the question that proves it: *"Isn't the box 'Search it
should win' the same as the main keyword for that pillar post?"* It was, and the
label had not told him.

**The second read as a description rather than an instruction.** "Will link to
this post" says what the value becomes: the blue text in somebody else's
sentence.

### A rename is not done until the sentences that NAME the column agree

Four other places used the old wording, and two of them were user-facing
instructions pointing AT the column:

- the placeholder on the pillar topics box — *"the Search query column is yours
  to fill in"*
- the refusal when a pillar campaign is planned with a keyword missing —
  *"Fill in the Search query column for: …"*

Left alone, that refusal would send the owner to a column name that no longer
exists on the screen. **An instruction naming nothing is worse than the vague
label it replaced.** Both renamed, plus the comments in `class-ie-admin.php`,
`class-ie-settings.php` and two test files that quoted the old string — the
project already has a finding about comments decaying into claims that are no
longer true.

### The old names are asserted ABSENT, not just the new ones present

Nothing asserted the old labels either, which is why the test was worth writing
rather than just making the edit. A presence-only check passes a rename that
adds a column and forgets to remove one — mutation 3 below does exactly that,
and only `hasnt()` catches it.

The second case reads `class-ie-admin.php` as source, because the refusal only
appears on a redirect after a failed plan and the placeholder only when the
pillar box is ticked. Rendering cannot reach either.

Four mutations, all caught: each label reverted (1 test each) · the old name
added back alongside the new one (1) · the refusal still naming the old column
(1). `test-admin-tabs.php` 115 → 117.

## Tick or untick every topic — 6 October 2026 (plugin 0.32.0)

Edwin's request, after doing it by hand. Suggest topics returns up to twelve
rows and the usual editing move is "none of these except three": twelve clicks
to clear before three to choose. A header checkbox makes it two.

**It is a control, not a field.** No `name` attribute, so it never reaches
`$_POST` and `read_topics()` never sees it. The row boxes stay the only record
of what was chosen — a header box that posted a value would be a second opinion
about the same fact, and its value is not an answer about any topic.

**Indeterminate when the rows disagree**, rather than guessing a side. A
half-ticked list showing a ticked header invites one click that silently
unticks everything the owner just kept. The rows report upward as well as
down.

**Scoped to its own table**, from the header box's `closest('table')` rather
than a document query. The campaign form carries other checkboxes — the pillar
box, the home-page box — and a selector loose enough to reach them turns
"untick every topic" into "untick everything on the screen".

### What a test can actually assert here

The behaviour is in a browser script, so these cases guard the CONTRACT the
script depends on: the box exists, it posts nothing, and the row boxes are
inside the `tbody` it reads. A layout change that moved them would break the
feature in the browser and nowhere else.

The "posts nothing" case extracts the whole `<input>` tag and asserts no
`name=` in it, rather than grepping the page for a string — the page is full of
inputs and a looser search would pass whatever happened to be nearby.

Three mutations, all caught: box removed (2 tests) · box given a name (1) · box
moved into the tbody (1). `test-admin-tabs.php` 112 → 115.

## The answer that could not travel — 6 October 2026 (plugin 0.31.0)

A pillar campaign asks "Search it should win" for every topic and **refuses to
plan without it**. That answer is stored on the campaign slot and used to write
the post. Then the post publishes, and `insert_post()` stamps exactly one thing
on it: `PILLAR_META = '1'`.

The keyword went in the bin. So when a later campaign aimed at that pillar
needed its keyword, nothing could answer, and `read_keyword()` derived one from
the post TITLE. A pillar's title is a headline:

    Can You Apply for a Loan in the US Without Being a Citizen?
      → "can you apply for a loan in the us without being a citizen?"  (13 words)

Run through `buildAnchorPool()`, that produced live anchor text reading
`understanding can you apply for a loan in the us without being a citizen?` and
`Hilltop Home Loans's can you apply for a loan in the us without being a
citizen?` — question mark and all.

**The owner had already answered the question.** It just had no way to travel
from the campaign that knew it to the campaign that needed it.

### Edwin found this, by asking about his own screen

He asked: *"Isn't the box 'Search it should win' the same as the main keyword
for that pillar post?"* It is. I had spent the previous hour describing a
missing feature — a keyword field to be added — that **already existed**, twice
over, because I was arguing from memory instead of reading the code.

Corrected twice in one evening, both times by him looking at the thing. The
rule that follows is not subtle: **read the code before describing what it
does, especially when the description is confident.**

### Stamping the flag without the keyword is the whole bug

`PILLAR_META` says "a later campaign may aim at this post" and withholds the
one fact that campaign needs. The two facts are only ever true together, so
they are now stamped in the **same block, under the same condition** — two
separate `if`s with the same test is how one later acquires a guard the other
does not.

`KEYWORD_META = '_ie_target_query'` lives on `IE_Settings` for the reason
`PILLAR_META` does: the publisher writes it, the admin screen reads it, and a
key spelled out in two files gets renamed in one of them.

### Written only when there is something to write

An empty row is worse than no row. The reader has to tell *"this pillar has no
keyword"* from *"this pillar was published before the field existed"* — and it
is the second that must keep falling back to the title. Every pillar already
live on every site carries no keyword meta. Dropping the fallback would leave
each of them with **no** keyword rather than a bad one.

**Third time in two days** that backward compatibility has been the deciding
constraint — after `batch_started` in the approval gate and `writing_since`
before it. A new field never arrives on a clean site.

### Three readers, one order of preference

`read_keyword()` now asks: what was typed on this form → what the pillar was
planned to win → derived from the title. And the dropdown's `data-keyword`
asks the same question in the same order, which is not decoration: **a box
showing one value while the server stores another is worse than a bad default**,
because agreeing with a bad default at least does what it looks like it will do.

The title fallback is still *correct* for an ordinary service page.
`keyword_from_title()` strips the brand after a `|`, the town and the state:
"Water Heater Repair | Acme Plumbing" → "water heater repair". Measured on
Edwin's real data, service pages give 3-word keywords and article titles give
9 to 15. The guessing was never wrong in general — only for articles, and
articles are exactly what pillars are.

### Two mutations survived the first run, and they were the same mistake

Both were inside `read_keyword()`: ignore the stored keyword, and drop the
title fallback. My tests covered `stored_keyword()` and the dropdown — **the
box, not the handler.** I had written a comment about the screen and the server
needing to agree, and then tested only the screen.

`read_keyword()` is private, so the cases drive it through reflection. Testing
something that resembles the function is not testing the function.

Eight mutations, all caught after that: no stamp (2) · no empty guard (2) ·
stamp for non-pillars (1) · ignore the stored keyword (1) · drop the title
fallback (1) · dropdown still offers the headline (2) · `stored_keyword()`
reads a different key (4) · `KEYWORD_META` renamed on `IE_Settings` only (2).

### The publisher cases drive insert_post() for real

The existing `PILLAR_META` test is a **source grep**, and a source grep cannot
tell a line that runs from a line inside an `if` that is never true. The new
cases invoke `insert_post()` through reflection and assert on the meta it left
behind. Two WordPress stubs were missing and the suite said so loudly —
`get_date_from_gmt()` and `get_gmt_from_date()`.

`test-pillar-plugin.php` 62 → 67 · `test-admin-tabs.php` 105 → 112.

### The stub's constants are a copy, so a test checks the copy

`test-admin-tabs.php` stubs `IE_Settings`, so its `PILLAR_META` and
`KEYWORD_META` are duplicates of the real declarations. A stub omitting a
constant fatals, which is loud and fine. A stub **inventing its own spelling**
would let every test pass while the publisher wrote one key and the screen read
another — silent on a real site. One case reads `class-ie-settings.php` and
asserts the strings match. A source test, because a spelling is the one thing
only the source can confirm.

## Nothing asked who was paying — 6 October 2026 (plugin 0.30.0)

**VERIFIED IN PRODUCTION, 6 October.** Edwin left a 3-post campaign planned and
unapproved overnight with the balance recorded at 5,875. Nine hours and roughly
ten sweep runs later it read 5,875 and the campaign was still unwritten. Before
the guard that is 225 credits charged for work nobody approved.

**The balance not moving IS the result.** There was nothing else to look at:
the report's status filter folds `draft`, `writing` and `active` into "In
progress", so the screen could not have shown the difference. A test whose only
honest readout is a number on an unrelated page is still a test — but say so
when designing it, rather than promising a screen that will show it.

`IE_Campaigns::campaigns_with_work()` returned any campaign with status
`active` and a `pending` slot. **A campaign is `active` from the moment it is
created** — the second planning finishes, before approval — and every slot is
`pending` because nothing is written. So a freshly planned campaign matched
both tests perfectly and sat at the top of the hourly cron's list.
`run_campaign()` took it and posted to `/api/blog/write`, which creates a job
and charges per post.

**The server cannot refuse on our behalf.** `BlogCampaign` has no
`approvedAt` field and `/api/blog/write` rejects only `cancelled`, because
from the server's side *calling that endpoint is the approval*. Approval
exists in exactly one place in this system, and it is in WordPress. Anything
reaching the server without checking it has already spent the money.

### Edwin asked whether we had already done this, and the answer came from running it

He was right to ask — the same question caught a false failure report two
days earlier. What settled it was not re-reading the code:

- Sizes of all five relevant files on his Mac matched my copies byte for
  byte, so staleness was ruled out rather than assumed.
- CLAUDE.md's only mentions of it were the ones written the day before,
  describing it as unfixed.
- Then a throwaway probe seeded a campaign exactly as it exists the instant
  planning ends and called the sweep's own code path. `picked_up_by_sweep:
  true`, one `write` call, `cancel: false`.

**The probe is the part worth copying.** Reading the source said the hole was
there; running it proved it, in a form that could be re-run after the fix and
printed `sweep_calls: 0, owner_calls: 1`. Ten minutes, and no argument left
to have.

### It was not one line, and the first design would have broken approval

I told Edwin one line in `run_campaign()`. Then:

**`handle_run_now()` IS `run_campaign()`.** Both the priced "Write all N
posts" button and the free "Check now" go through it. A flat approval check
there would have made approving a campaign impossible — the entire product —
and the mutation proving it is #8 below. So the question is not "is this
approved" but **"is this caller allowed to spend money"**, which is a
parameter: `run_campaign( $id, $may_start = false )`.

**`false` by default, deliberately.** A caller added later has to ask for
permission to spend, rather than inheriting it. Exactly one call site passes
`true`: `handle_run_now()`, which is the owner, on their own screen, behind a
nonce and a confirm dialog that states the cost.

### TWO WITNESSES, AND THE SECOND IS THE WHOLE DESIGN

Testing `batch_started` alone is wrong, and the failure is expensive.
`batch_started` is stamped **from the server's reply**. If the approving call
times out, the server may well be writing — and this site would be left
unapproved, with the sweep refusing to poll or collect for ever: a campaign
paid for whose posts never arrive.

So `approved_at` is stamped by `run_campaign()` **before the request goes
out**, because approval is something the *owner* did and this site should
record its own owner's decision rather than infer it from an answer.

This is the same confusion that forced `writing_since` into existence a day
earlier: **one field standing for both "the owner agreed" and "the server
confirmed" can answer neither question reliably.** Second time that exact
split has been needed in two days.

`batch_started` is still read, and that is not belt-and-braces — **every
campaign in flight across the fleet right now has `batch_started` and no
`approved_at`**, because the field did not exist when they were approved.
Testing `approved_at` alone would have stranded all of them, mid-flight, on
the next sweep.

### A 402 is an answer; a timeout is not

A credits refusal **clears `approved_at`**. Left stamped, the sweep keeps
trying — and the moment the owner tops up for something unrelated, a campaign
they never got to start writes itself an hour later. They pressed the button
once, were told no, and get to press it again themselves.

Only `approved_at` is cleared. A part-written campaign that hits 402 on a gap
fill keeps `batch_started` and stays approved: its money was committed long
ago. Telling the two apart needs `WP_Error::get_error_data()`, which is why
`IE_Api::post()` carries the whole decoded body on an error.

### THE GUARD GOES AFTER THE PAUSED BRANCH, AND THE ASYMMETRY IS THE POINT

`run_campaign()`'s paused branch sends a cancel. The approval gate sits
**after** it, so a cancel is never blocked by a bookkeeping field. If the gate
ever wrongly judged a campaign unapproved, blocking its cancel would mean
writing and charging for a batch the owner had stopped — the 825-credit
failure again. Blocking a *start* costs an hour's delay. **Only one of those
two mistakes is recoverable, so the cancel goes first.**

### The second guard, which is not about money at all

Gating `run_campaign()` alone would have traded one bug for another.
`run_catch_up()` deliberately does **one campaign per run** and takes
`$pending[0]`. A campaign that is listed and then refused downstream eats the
whole sweep in silence — so a single never-approved draft would sit at the
head of the queue for ever and **every real campaign behind it would stop
being collected.**

So `campaigns_with_work()` is approval-aware too. That is not a new policy:
read its name and its own docblock — posts still to **collect from the
server**. An unapproved campaign has nothing to collect, because nothing was
ever written for it. Listing it was always wrong; what made it dangerous was
`run_campaign()` treating the list as an instruction to start.

**Two guards, two different failures, and they must agree about what
"approved" means.** Mutation 12 — the queue reading `batch_started` only —
survived the first run, and the case it needed is the lost-reply one again:
the gate would let the sweep act, but the queue would never hand it over, so
nothing arrives until the owner finds "Check now". The resume bug, one layer
further in.

### The stub that hid the worst mutation

`test-admin-tabs.php` declared `IE_Publisher::run_campaign( $id )`. PHP lets
a user-defined function be called with extra arguments and **silently drops
them**, so it accepted `run_campaign( $id, true )` without a word — and the
mutation deleting that `true`, which breaks approval for every customer,
survived all 104 tests. The stub records its arguments now.

**Third time this exact trap has cost something here**, after the pause
cancel and the orphan-links stub. A stub's signature is part of the contract;
a stub more forgiving than the real class is how bugs reach production.

The opposite also showed up and behaved well: the pause suite's `WP_Error`
had no `get_error_data()`, so the new code died with "Call to undefined
method" rather than passing quietly. **A stub less capable than the real
class fails loudly. That is the safe direction to be wrong in.**

### Thirteen mutations, all caught

Gate deleted (4 tests) · gate reads `batch_started` only (1) · gate reads
`approved_at` only (6) · `approved_at` stamped after the request instead of
before (2) · `$may_start` defaults to `true` (3) · the 402 no longer clears
the approval (1) · gate moved above the paused branch (1) · the approve
button stops passing `true` (1, admin suite) · the button passes `false` (1)
· queue guard deleted (1) · queue reads `approved_at` only (3) · queue reads
`batch_started` only (1) · `&&` becomes `||` (3). Counts differ in every
case; two needed a new test before they were caught.

`test-ie-pause.js` 33 → 43 · `test-admin-tabs.php` 104 → 105. The fixture
`seed_campaign()` gained `batch_started`, because a campaign with written,
scheduled posts has necessarily been approved and the old fixture described a
state no customer can be in.

## Resume never told the server — 6 October 2026 (plugin 0.29.0)

`handle_resume_campaign()` called `IE_Publisher::resume()` and redirected.
`resume()` moved the held posts back onto the schedule, set the status to
active, logged a line, and returned. **It never contacted the server.**

So the posts a paused batch had not written yet waited for the next server
ping or the hourly cron, `writing_since` stayed empty, and the campaign card
showed nothing at all: no spinner, no progress, no sign that Resume had done
anything beyond changing a word on the screen. Edwin resumed a campaign with
three posts left, saw a dead page, pressed "Check now" — and that is what
started the writing.

"Check now" is described on its own button as a fallback for the automatic
collection. It should never be the only thing that works.

### The shape of the bug: a pair where only one half grew

Pause stopped being WordPress-only earlier the same day (0.26.0). It now
sends its cancel immediately and lets `run_campaign()` re-send it on every
sweep — one fast attempt plus a slow reliable one.

Resume was left as the local half of a pair whose other half had just grown
a second half. Nothing in the twenty-two tests then in `test-ie-pause.js`
could have caught it, and none of them is wrong: every one asks what resume
does to WORDPRESS — the post statuses, the held dates, the schedule screens
— and the entire failure was that resume said nothing to anybody else. The
same sentence was written about pause the same day. **When one side of a
symmetric pair learns to talk to the server, the other side is a bug until
proven otherwise.**

### Why the poll goes through `run_campaign()` and not `IE_Api::write()`

Because the answer has to be recorded as well as asked for. `run_campaign()`
is what stamps `writing_since` from the server's reply, and `writing_since`
is what the spinner watches. Calling the API directly would start the batch
and still leave the screen silent — the same dead page with one more request
behind it. The mutation that swaps one for the other is caught by a
`writing_since` assertion, not by a call-count one.

### THE GUARD IS THE APPROVAL, AND I PLANNED THE WRONG ONE

I told Edwin the guard should be "is there anything left to write". Both
halves of that were wrong, and the second half was dangerous.

**Collecting is work too.** A campaign whose posts are all written and
waiting on the server has nothing left to WRITE and everything left to
FETCH. Gating on pending slots would skip the poll there and reproduce the
same stall in a smaller window. `run_campaign()` documents itself as safe to
call repeatedly at any stage, so there is no stage worth excluding.

**The question that matters is one neither of us asked: has this campaign
been approved?** `pause()` refuses a finished campaign and checks nothing
else — it has no approval guard — so a campaign that was planned and never
approved can be paused and resumed like any other. `run_campaign()` on an
active campaign with pending slots posts to `/api/blog/write`, which starts
a job and charges per post. An unguarded poll here would have turned Resume
into "write all of this now", at 75 credits a post, on a campaign whose own
card is still showing the price as a question.

So the guard is `! empty( $campaign['batch_started'] )` — the record of
approval, and the same test `IE_Admin::bucket()` uses to decide which tab a
campaign belongs on and whether to put a price on its button. One fact, two
readers, which is the rule the 0.25.0 work was about.

### Found while reading for this: the sweep has the same hole, unguarded

`IE_Campaigns::campaigns_with_work()` returns any campaign with status
`active` and a pending slot. A campaign is `active` from the moment it is
created, **before approval** — that is why `IE_Admin::bucket()` tests
`batch_started` rather than status to populate the Drafts tab.
`run_campaign()` then calls `IE_Api::write()` with no approval check of its
own.

So the hourly catch-up cron can, in principle, pick a never-approved
campaign off that list and have it written and charged. Not observed in
production and not fixed here: the fix is a one-line guard in
`run_campaign()`, but it changes when every site in the fleet starts
writing, and that is not a change to fold into a resume build. **Edwin's
call — ask before building it.**

**FIXED IN 0.30.0, and the guard in `resume()` above is gone with it — see
"Nothing asked who was paying" below. It was not one line, and the estimate
was wrong in a way worth keeping on the record:** `run_campaign()` is also
what the approve button calls, so a flat approval check there would have
stopped anyone approving a campaign at all.

### Six mutations, all caught

Deleting the poll (4 tests). Dropping the approval guard (1). Returning the
poll's `WP_Error` from `resume()` (1). Swapping `run_campaign()` for
`IE_Api::write()` (1). Moving the poll above `set_status('active')`, which
makes it send a cancel instead of a poll (2). Moving it above the
not-paused early return (3). Counts differ in every case.

`test-ie-pause.js` 27 → 33. The six new cases all set `batch_started`
through an `APPROVED` fixture; `seed_campaign()` deliberately does not, so
every pre-existing resume test is unapproved and does not poll — which is
also what keeps `test-orphan-links.php`, which exercises resume, at 70/70.

## Four follow-ons from one live run — 6 October 2026 (plugin 0.28.0)

Everything here was found by Edwin using the pause fix on a real campaign.
None of it would have come out of a test suite, and three of the four are
consequences of the new capability rather than bugs that predated it.

### 1. A resumed batch never showed a spinner

`$watching` was keyed off `batch_started` — stamped ONCE, at approval,
deliberately, because it is also the record that the money was committed. A
campaign approved at 22:12, paused, and resumed an hour later was already past
the ten-minute window, so the spinner could never appear. Three posts were
written and charged and the page showed nothing.

**The spinner was timing rather than knowing.** It asked "was this approved
recently?" when the question it wanted was "is the server writing?" — and the
plugin receives that answer on every poll and was throwing it away.

So: `writing_since`, set when the server first answers `writing`, cleared the
moment it stops and again in `pause()` so a resume cannot inherit a stale one.
`batch_started` goes back to meaning only what `$approved` and `is_finished()`
use it for.

> **THE FIXTURE IS THE TEST.** Approval old, writing new — the shape no
> earlier test had. A version still reading `batch_started` passes every other
> test in that file and fails this one.

### 2. "Arriving" on a paused campaign

Four rows said "Arriving" for a campaign that was stopped; three of the four
posts were written and paid for. **The same word for posts that exist and are
paid for and posts that do not exist at all.**

The plugin cannot tell those apart — it learns a post exists only when it
collects one, and a paused campaign collects nothing. So the card says "Held",
which is the fact this screen actually knows, and the blog report says
"Written, waiting", which is the fact that one can see.

### 3. `pluralise()` did not know about past participles

**"loan terms explaineds"** shipped as live anchor text.

```
"loan terms explained"    -> "loan terms explaineds"
"mortgage rates compared" -> "compareds"
```

The guard directly above already excluded `-ing`, because a gerund is not a
countable noun. **`-ed` is the same fact about a different suffix**, and nobody
had met it because until pillar campaigns every keyword was a service name. A
pillar's keyword comes from its post TITLE, and titles end in words that
service names never do.

Exceptions named rather than inferred: bed, shed, weed, feed, seed, deed,
reed, creed, speed, breed.

### 4. MY OWN TEMPLATE, MISSING A GUARD THAT SITS FOUR LINES AWAY

**"loan terms explained explained"**, from the blog branch I added on
5 October. The local branch has had this guard for weeks, with a comment
explaining it:

```js
( suffixable && ! /(service|services)$/i.test(keyword) ) ? `${keyword} services` : null,
```

> **A RULE LEARNED ON ONE BRANCH OF AN if/else DOES NOT CROSS TO THE OTHER ON
> ITS OWN.** I wrote the second branch a day after reading the first and did
> not carry the lesson over. Worth remembering next time a function grows a
> parallel path: the new branch starts with none of the scar tissue.

Also dropped: `how ${keyword} actually work(s)` when the keyword ends in `-ed`
or `-ing`. It is the only template with a verb in it, a verb must agree with a
noun, and "how loan terms explained actually works" agrees with a participle.
No verb form rescues it, so it steps aside and the prefix wrappers carry the
bucket — they go in FRONT of the keyword and cannot be tripped by its ending.

### STILL OPEN, AND IT IS THE REAL ONE

**A pillar campaign's keyword is a post title, not a search phrase.** The
plugin derives it with `strtolower( get_the_title() )`, so "Loan Terms
Explained" is a headline, and every anchor template in `anchorPool.js` assumes
a noun phrase naming a thing. "water heater repair" wraps cleanly; "loan terms
explained" does not wrap at all.

Three of the four fixes above are patches on that one fact. The next one will
be too. **Edwin's call, not built.**

### Mutation: 7 run, 6 caught

The survivor: pause no longer clearing `writing_since`. The card hides the
spinner while paused anyway, so nothing was visible until Resume — at which
point a stale timestamp claims it is writing before the first poll has
happened. **A spinner wrong in the other direction is the same bug wearing the
other hat.** Tested, re-run, caught.

## The screen could not tell you the cancel had worked — 6 October 2026 (plugin 0.27.0)

The pause fix shipped and worked on the first live run: 1 of 4 written, 75
credits instead of 300, `stoppedForPause: true` in the log 16 seconds after
the button was pressed.

**Edwin could not tell.** The campaign card kept a spinner and the words
"Writing your posts". He pressed the write button again; the admin refused it,
because a paused campaign cannot be written, and the spinner carried on
through that too. He reported it as the fix not working.

### Three screens, each wrong in its own way

| What it showed | What was true |
|---|---|
| spinner: "Writing your posts" | nothing was running |
| heading: "publishing on schedule" | the campaign was paused |
| all four posts: "Planned" | one was written and charged 75 credits |

**1. `$watching` never consulted `$paused`** — which is computed two lines
above it, for the buttons. So the spinner ran for ten minutes after approval
whatever happened in between. **It made two opposite outcomes identical on
screen: "stopped as you asked" and "ignoring you".**

**2. The headline chain had no branch for paused.** It handled deleted,
cancelled and finished, then fell through to the present tense. The source
beside it already argued that *"a campaign that has nothing left to publish is
not publishing on schedule"* — paused is that same sentence, and the rule
written for one case had stayed written for one case.

**3. `stateOf()` had no word for `ready`,** so a written post fell through to
`planned` — the state of a post that does not exist and has cost nothing. The
two are opposites on the only question the report is asked.

> **A NEW CAPABILITY TURNS A RARE STATE INTO A COMMON ONE.** `ready` was a
> state posts passed through in seconds, so nothing needed a word for it.
> Making batches stoppable turned it into a state posts SIT in — and three
> screens had been quietly rounding it off for months. The report's own footer
> already argued the principle: a deleted post stays listed "because the
> credits were spent and that record has to survive".

### The fix

- `$watching` gains `&& ! $paused`
- A `paused` branch in the headline chain, after `is_finished` — a campaign
  with everything live is finished whether or not somebody paused it on the way
- A `written` state: its own pill ("Written, waiting"), its own filter option,
  and a headline count shown only when it is non-zero

### Mutation: 9 run, 8 caught, and the survivor was MY TEST

Removing the `written` entry from the `PILLS` map survived. `slotPill` falls
back to `PILLS.planned` for an unknown state — right for a page that must not
crash, and exactly what makes a missing entry invisible.

My test asserted `html.includes('Written, waiting')`. **The filter dropdown
contains that same phrase**, so the page still "included" it while every row
rendered as Planned — the original bug, passing its own test.

> **A STRING THAT APPEARS TWICE ON A PAGE CANNOT TELL YOU WHICH OF THE TWO IS
> RIGHT.** Now matched on the pill element:
> `/<span class="pill[^>]*>Written, waiting<\/span>/`. Re-run, caught.

### And a command of mine that lied

I asked for `tail -40 ~/app/logs/app.log | grep …`, which searches only the
last forty lines and silently misses anything newer that other traffic pushed
past. Grep first, then tail. **Seventh time a search in this project has
returned a confident wrong answer** — and the first where the search was a
shell command I typed in chat rather than code in the repo.

## Pause could not stop a batch — 6 October 2026 (plugin 0.26.0)

Edwin approved eleven articles, pressed **Pause campaign** a few seconds
later, and watched the spinner carry on. All eleven were written and **825
credits** were charged. The confirm dialog he had just agreed to said *"nothing
new is written"*.

### Three faults, and none of them looked wrong alone

**1. The message promised something pause could not do.** It was accurate
about the publishing schedule and false about the only thing moving fast
enough to matter.

**2. Pause never reached the server in time.** `IE_Publisher::pause()` was
WordPress-only: local status, scheduled posts held back as drafts. There was
no `IE_API::pause()`. The server learned the status on the **hourly
reconciliation** — long after a batch that takes minutes had finished.

**3. The write loop could not be stopped.** `blogGenerator.js` had no cancel
check of any kind, so the message would have changed nothing even if it had
arrived.

### The loop already knew how to stop

```js
if (outcome.outOfCredits) { stoppedForCredits = true; …; break; }
```

The cancel check sits in exactly that position. The pattern, the logging and
the partial-charge accounting all existed; what was missing was a second
reason to use them.

### The transport, and the design I got wrong first

The first version read the local record inside `IE_API::write()` and set the
flag whenever the campaign was paused, so every caller would get it without
having to remember.

**It could never have fired.** `run_campaign()` returns early for any campaign
that is not `active`, so the one state that needs to send a cancel is the one
state that never reaches that method. **A hidden condition that cannot be
true is worse than no condition, because it reads as covered.**

What shipped instead is an explicit parameter and two senders:

- `pause()` sends it **once, immediately** — that is what makes it fast.
- `run_campaign()` re-sends it **on every sweep while the campaign stays
  paused** — that is what makes it reliable.

Neither alone is enough. Four facts have already been lost in this plugin to
one-shot calls with nothing behind them, and a lost cancel is the most
expensive of them: the failure mode is writing and charging for everything the
owner just said to stop.

### Between posts is the only honest place to stop

A model call in flight is paid for the moment it is sent, so abandoning one
spends the credits and keeps nothing. Pause means "no more after this one",
and the dialog now says so:

> If posts are being written right now, the one in progress finishes and is
> charged — the rest are stopped.

One more article is the honest worst case. Promising zero and delivering
eleven is what the old wording did.

### Measured

| | before | after |
|---|---|---|
| posts written after Pause | 11 of 11 | 1 (the one in flight) |
| credits charged | 825 | 75 |
| campaign status afterwards | active | paused |
| unwritten slots | — | `pending`, resumable |

### THE MUTATION THAT SURVIVED, AND WHAT IT TAUGHT

Nine mutations, **eight caught**. The survivor: deleting the two lines that
put the flag **into the request body**. Every caller still passed `true`, the
server still read `cancel`, and the value never travelled between them.

Nothing could have caught it. `test-ie-pause.js` replaces the whole `IE_Api`
class with a stub — right for asking what the publisher *does*, and it leaves
everything between the caller and the wire unexamined. `self::post()` is a
static call resolved against `IE_Api` itself, so no stub and no subclass can
intercept it: the only options were a real HTTP request or replacing the class.

**The fix was to make the untestable thing testable, not to grep for the
line.** `write()` was split: `write_body()` builds the array, `write()` posts
it, and the new `wp-plugin/test-api-body.php` runs `write_body()` for real.
Re-run, that mutation and five more are caught.

> **PRESENCE IS NOT PAIRING — fourth instance**, and the pattern is now
> unmistakable. Eight SEO filter names, all correct, one wired to the wrong
> method. The business payload: `trade`/`town` sent, `type`/`location` stored.
> Now a flag passed in, accepted, and dropped before the request. **Every one
> was two correct endpoints disagreeing in the gap between them, and in every
> case the gap had no test because neither side owned it.**

### Four things the harnesses caught in my own work

- **A stub that returned `true` where the real `chargeCredits` returns the
  remaining balance.** The writer assigned it to `user.credits`,
  `Number(true)` is 1, and the second post reported "out of credits" on an
  account with 100,000. Every assertion about how many posts a batch writes
  would have been measuring that instead of the cancel.
- **A stub declared `write($id)` accepting `write($id, array(), true)`.** PHP
  drops extra arguments to a user-defined function silently. Both pause stubs
  now carry the real signature.
- **`test-orphan-links.php` broke on the new dependency**, which is the stub
  doing its job: a new call in the code under test *should* break every
  harness modelling the old world.
- **A JavaScript arrow function pasted into a PHP file.** `php -l` caught it
  in one second. The habit of linting before running is worth more than it
  looks when two languages are open at once.

### New suites

- `test-batch-cancel.js`, 10 assertions. **The first test blogGenerator.js has
  ever had** — it requires Mongoose, which is why. The module-stubbing harness
  from `test-campaign-reconcile.js` works on it.
- `wp-plugin/test-api-body.php`, 7 assertions, for what reaches the wire.
- `test-ie-pause.js` 20 → 26. **Twenty of the twenty-six could not have caught
  this and are not wrong**: every one asks what pause does to WordPress, and
  the whole failure was that pause said nothing to anybody else.

## There was no blog mode — 5 October 2026

Edwin asked the question that found this: *"if an empty site gets an external
theme installed and our plugin is used to create the pillars, more likely it
won't be a local business site… it could be about plumbing in general, a
business loan, climate change. Will this affect what we are building?"*

Yes. **The engine was written for a local trade business and nothing in it
ever asked whether it was looking at one.**

### The four symptoms, all measured by running the code

**1. The writer was told the business had a trade, then shown nothing.**

Production prompt for a site with no trade:

```
BUSINESS
  Name:     Climate Desk
  Trade:    trade
  Town:
  Services: carbon offset programs
```

`Trade:    trade` — the literal word. `buildContext` substituted `'trade'` and
`'the business'` for missing values so prompts would never read "undefined".
**An invented value is harder to spot than a missing one, because it looks
like data.**

**2. The topic prompt demanded an impossible angle.** One of six angles is
"Something true of this town specifically", and the prompt requires topics
spread across at least four of the six. An angle that cannot be answered gets
answered anyway — which is where "Central Texas Heat Can Turn Utility Bills
Into a Cash-Flow Gap" came from on a lending blog.

**3. Anchors described a visit.** All ten descriptive phrases — "what happens
on the visit", "have someone look at it", "see how the job is done" — on every
campaign, every industry. Plus `local ${keyword}`, which was never even gated
on a town: **"local carbon offset programs"**.

**4. A prepositional keyword emptied the semantic bucket.** "small business
loans for women" cannot take a suffix, which killed 14 of 17 templates. Three
phrases for the five the mix wanted, so anchors repeated.

### The guard that was already there, and why it never fired

`writePost.js` had this, with a comment that states the rule exactly:

```js
/* AN EMPTY VALUE IS A CLAIM THAT THE VALUE EXISTS. */
const hasBusiness = !!(business.name || business.trade || business.town);
```

**`name` is never empty.** `IE_Settings::business()` falls back to the
WordPress site title. So the condition is always true, and the guard caught
only the pillar case — where no business object is passed at all — and missed
every content blog, which is the case its own comment describes.

> **A GUARD WHOSE CONDITION INCLUDES A FIELD THAT IS NEVER EMPTY IS NOT A
> GUARD.** It was defeated by a fallback added in a different file, months
> later, by someone solving an unrelated problem. Neither change was wrong on
> its own.

### The fix: one decision, five readers

`utils/blog/siteKind.js` — `isLocalBusiness()`. **A trade or a town. Not the
name**, for the reason above.

Five behaviours read it: the writer's business block, the topic prompt's
business block, the angle list, the descriptive anchors, the semantic anchors.
Each could have asked "is there a town?" in one line at its own call site —
**which is exactly how the business-payload bug two entries down got in.** The
symptom here would have been blander and therefore worse: not a crash, just
topics quietly going generic on sites that should have had the local angle.

So `test-site-kind.js` (26 assertions) is mostly about **agreement**. The
interesting failure is not "the blog got a town angle", it is "four files
disagreed about what kind of site this is".

Also new: `businessBlock.js`, because writePost and suggestTopics each held a
character-identical copy of the template and therefore a character-identical
copy of the bug.

### What it deliberately does NOT decide

**Whether the subject involves a "job".** The angle "what actually happens
during the job" assumes somebody turns up — wrong on a climate blog, right on
a general plumbing blog, and **both have no town**. Nothing available can tell
those apart, so it stays for both. A town angle with no town is mechanically
impossible; that is a different kind of claim from a guess about subject
matter, and only the mechanical one is made automatically.

Asserted, so the next person meets the decision rather than the result:
`assert.deepStrictEqual(flagged, ['local'])`.

### Measured result, 11 posts, "small business loans for women"

| | before | after |
|---|---|---|
| semantic phrases | 3 | 5 |
| shortfall warnings | 1 | 0 |
| repeated anchors | 4 | 2 (the exact bucket, by design) |
| anchors claiming a visit | 2 | 0 |

A local plumber's output is byte-identical to before. That is asserted from
both sides: `test-site-kind.js` checks the blog loses the local machinery,
`test-suggest-prompt.js` checks a lender **with** a town keeps it — because
removing the angle from everyone would read as a success in the first file
while quietly costing every real local business its best angle.

### Three things the tests caught in my own work

- **A comment that contradicted its code, in the direction this project
  normally gets wrong in reverse.** I wrote that the spread requirement is
  "kept as a proportion", then wrote `usable.length - 1` — 4 of 5, which is
  the four-fifths the same paragraph argues against. Caught because the test
  asserted the *number*, not the formula.
- **A test that failed on correct code.** My first anchor rule banned the word
  "work" outright and rejected "how carbon offset programs actually work",
  which is correct English about how a thing functions. Narrowed to the
  service sense, and backed by an exact check — no phrase from
  `LOCAL_DESCRIPTIVE` may appear in a blog's pool — that no wording rule can
  get wrong.
- **Verb agreement with the wrong noun.** `how small business loans for women
  actually works`. The head noun is "loans"; "women" is a modifier after a
  preposition. `pluralise()` already knew this rule for a different question,
  so `headNoun()` is now named and shared rather than re-derived.

### Mutation

19 mutations, 19 caught, counts all different. Including both polarities of
the decision, the original name-counts-too bug, each vocabulary being
forgotten, the placeholders returning, and each of the five readers deciding
for itself.

One mutation reported CRASH rather than a verdict — a perl escape broke the
file instead of changing its behaviour. **A mutation that does not run is not
a surviving mutation, and it is not a caught one either.** Re-run through
Python with a proper AST-free splice, it was caught.

## The fix that only ever applied to one field out of four — 5 October 2026 (plugin 0.25.0)

Read the entry below this one first. That bug was fixed on 30 September by
sending the business with every plan and every hourly sweep. **The fix worked
for `name` and silently did nothing for the other three fields, for five
weeks**, and the entry below — written by me — describes it as fixed.

### What Edwin saw

A campaign feeding a page for **"small business loans for women"** on
hilltophomeloans.net shipped with these anchors:

| Post | Anchor |
|---|---|
| Business Loan or Credit Card… | **Junk Removal Leander** |
| Why Bank Statements… | **Leander** small business loans for women |
| APR and Interest Rate… | how the job is usually handled |
| Receivables Are Growing… | what the work involves |

### Two separate causes, and only one of them is a bug

**1. A deleted theme was still describing the site.** Edwin imported a
generated theme into that site months ago for testing, then deleted every page
and post and installed Kadence. `wp_options` kept the row:

```
local_business_theme_global_settings
  business_name  "Junk Removal Leander"
  business_type  "Junk Removal"
  location       "Leander, TX"
```

Deleting content does not touch options. Switching themes does not touch
options. Deleting the theme's *files* does not either — WordPress only runs an
uninstall routine if the theme wrote one, and these do not.

And `IE_Settings::theme_prefixes()` tries `local_business_theme_`
**unconditionally**, on every site, whatever theme is active. It is the
historic fallback for sites exported before the slug was configurable. On a
site that once held a generated theme, it is a ghost.

*That is a data problem on one site, and arguably correct behaviour.*

**2. Three of the four fields could never be corrected.** This is the bug.

`IE_Settings::business()` answers in WordPress's vocabulary — `trade`, `town`
— because that is what the generated themes call those fields. The server's
`readBusiness()` keeps a `LIMITS` map of the only four fields it stores:

```
name · type · location · phone
```

It does not rename anything on arrival. **A key it does not recognise is not
an error, is not logged, and does not appear anywhere. It is dropped.**

The translation between the two vocabularies was written **once, inline,
inside `IE_API::activate()`**. The two senders added on 30 September —
`plan()` and the `campaigns_present()` sweep — passed `business()` straight
through. So:

- `name` and `phone` happened to match, and updated normally.
- `trade` and `town` were discarded by every call except activation.
- The server's `type` and `location` were **frozen at whatever the site
  reported the day its licence was pasted in**, permanently.

### Why five weeks of green suites never saw it

`test-business-shape.js` proves `readBusiness()` stores exactly its four
fields. The plugin's suites prove `business()` returns exactly its four
fields. **Both are right. Neither has ever met the other.** The mismatch lived
in the gap between two passing suites.

> **PRESENCE IS NOT PAIRING — second instance.** The first was the eight SEO
> filters: every name present, correctly spelled, one wired to the wrong
> method. Here: every field name correct, in two different vocabularies. A
> word spelled correctly in both files can still be spelled correctly in two
> *different* files.

And the thing that hid it best: **activation set a plausible business**, so
the server's copy was never empty. It was two-thirds stale, which looks
exactly like a customer who has not changed their details.

> **A "FIXED" NOTE IS A CLAIM, AND CLAIMS DECAY.** The comment above `plan()`
> describes this fix at length and quotes roofingamerica.xyz's "…in Leander"
> as the symptom it cures. The same anchor turned up on a different site five
> weeks later. When a comment says a bug is fixed, the next person stops
> looking — so the comment has to be as exact as the code. Both comments now
> say which field the old fix reached.

### The fix

One translation, `IE_Settings::business_payload()`, returning the server's
four names. All three senders call it. `class-ie-api.php` — the file that
talks to the server — **may no longer call `business()` at all**; the admin
screens still do, deliberately, because `town` never leaves WordPress.

`wp-plugin/test-business-keys.php`, 11 assertions, in `deploy.sh`. It **reads
the server's `LIMITS` out of `businessShape.js`** rather than listing the
fields again — a list typed into the test would be a third vocabulary and a
third place to drift, which is the bug itself.

13 mutations, 13 caught, counts all different. Two notes on the harness:

- **A first run reported every mutation with a blank count** — the same shape
  as the false ALL-CAUGHT of 4 October. Blank counts and identical counts are
  the same signal. Re-run with the counts printed.
- **My pass/fail detector was `grep -q FAIL`**, which matched test *names*
  containing the word and reported four clean PHP suites as FAILED. Use the
  exit code; these suites all set one.

### Reading code as text, instance seven

The call-site check needed to prove `class-ie-api.php` never calls
`business()`. A grep cannot: the file now explains this bug at length and
names the banned call repeatedly in prose, so a grep reports the explanation
as the offence and **fails on correct code** — the exact way my backtick rule
died on 4 October.

So it uses `token_get_all()`. Comments arrive as single tokens and cannot be
mistaken for calls. The extractor is itself tested against a fixture whose
answer is written down, because *both* call-site assertions pass if the
extractor simply finds nothing.

One mutation "survived" and was inert: removing the `T_STRING` type check does
not turn the tokeniser into a grep, because a comment is one token whose text
is the whole comment. The protection comes from tokenising at all, not from
the type check. **Replacing the tokeniser with a regex is the mutation that
matters, and the fixture catches it.**

### Still open

- The descriptive anchor bucket in `anchorPool.js` is ten hardcoded trade
  phrases — "what the work involves", "how the job is usually handled" — used
  on every campaign whatever the industry. Nonsense on a lender.
- A keyword containing a preposition sets `suffixable = false` and collapses
  the semantic bucket from ~18 candidates to 4. "small business loans for
  women" needed 5 and got 4, so one anchor repeated. The planner reported it
  in `anchorWarnings`; worth checking the UI actually shows it.

Both are the same root cause as findings 1, 2, 6 and 7: **trade-site machinery
running on a content blog.** Not built — Edwin's call.

## The business nobody ever updated — 30 September 2026 (plugin 0.14.0)

**Fixed for `name` only. See the entry above.**

Edwin's report, row 27: a **published** post on a **running** campaign,
linking with the anchor **"TK Water Damage Restoration"**. Other rows read
"plumber near me **in Leander**". The site's Theme Settings say Emergency
Plumber Austin, in Austin, TX.

**The first diagnosis was wrong, and it was mine.** I said the anchor freezes
at plan time and offered to re-derive it at write time — *"a small change with
a test"*. Then I looked:

```
$ grep -rn "site.business = " routes/ utils/
routes/blogApiRoute.js:181:      site.business = {     ← licence activation
```

**One write, in the activation handler. One read, in the planner.** Nothing in
between, ever. So the server's idea of a customer's business name is frozen at
the moment the licence was pasted in — which is *older* than plan time, not
newer. Re-deriving at write time would have re-derived from the same stale
value and changed nothing. **I would have shipped a fix that looked right and
did nothing**, and the tests would have passed, because they would have
tested the thing I believed rather than the thing that was broken.

**Say the size after reading the code, not before.** "Small change with a
test" was a guess dressed as an estimate, and the guess was wrong by two
links of a three-link chain.

### What shipped

The plugin sends `business` **on the plan call** — the one moment the value
is used, since `planForCampaign()` builds the branded phrases and freezes
them into the slots — and **on the hourly sweep**, so a rename reaches the
server within the hour instead of waiting for the next campaign.

Server-side, `utils/blog/businessShape.js` holds the rules, split out because
three endpoints now write the same four fields and three copies of a
truncation is three places to forget one.

**The dangerous direction is erasure, not staleness.** Plugins before 0.14.0
send no business on the sweep, and they sweep every hour. If "nothing sent"
read as "an empty business", every one of those would wipe the stored name
and leave the planner with nothing to build a branded anchor from. So:

- nothing sent, or a non-object → `null`, and the caller does not write
- a field present but blank → dropped, not stored (a half-filled settings
  page must not erase a name entered elsewhere)
- **merged, never replaced** — a plugin reporting a name and a town cannot
  drop a phone number an older version stored
- unchanged report → no write at all, which is the common case: the same
  name reported every hour for months
- overlong values are **cut, not refused** — refusing the whole report would
  take the rest of a legitimate one with it

The sweep's refresh sits **above** the "no campaigns" early return, because a
site that has just been renamed and planned nothing yet is exactly the site
that takes that return every run.

`blog.business.updated` logs `at: 'plan' | 'sweep'`.

**Not done, deliberately:** campaigns already planned keep their anchors.
Re-deriving mid-campaign needs the phrase re-checked for reuse against the
campaign's other slots and persisted so the report and the post cannot
disagree — a bigger piece of work for a rarer case. Edwin chose the smaller
half knowing that.

Three mutations, three caught: returning an empty shape instead of null,
dropping the trim, and replacing instead of merging. `test-business-refresh.js`
is new, 9 assertions, in `deploy.sh`.

## The removal date was the day we found out — 30 September 2026 (plugin 0.13.0)

Edwin, on six campaigns all reading `removed 09-28-2026`: *"I'm pretty sure I
removed these campaigns and posts a while back."*

He was right. **`removedAt` recorded when Three Comets found out, not when he
pressed Remove**, and on this account those were eight days apart.

### How it was established, and the step that nearly got skipped

The log said:

```
ssh ubuntu@15.204.123.104 "grep -h 'blog.removed\|blog.auth' .../app.log | tail -40"
```

**Not one `blog.removed` line. Ever.** But absence of evidence only counts if
the evidence would have been there — so `utils/logger.js` was read first:
`app.log` is written at `info` level and `blog.removed.ok` is an `info` event,
so it would be in that file. The output also spans 3 → 28 September, so
rotation had not eaten the period.

*Then* the conclusion was safe: no removal was ever reported. Every date on
the account came from `markMissingRemoved()` — the sweep noticing a campaign
had vanished and stamping "now" on the whole batch in one `updateMany`. That
is why six campaigns shared a date to the day.

The `badSignature` lines said why it was late: that site was refused on 20,
21, 22, 23, 24 and 28 September — the one-licence-two-sites bug. Nothing it
said was heard.

**The general rule: before concluding from a missing log line, check the line
would have been written.** A level filter, a rotated file or a different
destination all produce the same silence as "it never happened".

### Two faults, and only fixing one would have fixed nothing

1. **The plugin sent no timestamp.** `IE_Api::removed()` posted `campaignId`
   alone, so the server could only use its own clock. It sends `removedAt`
   now, ISO 8601 UTC, taken at the moment of the press.

2. **A failed report was gone for good.** `remove_campaign()` deletes the
   local record immediately after reporting, and the report is deliberately
   unfailable — a customer must be able to clear a campaign off their screen
   whether or not the server is reachable. So a report that did not get
   through had nothing left to be rebuilt from, and the only trace was the
   campaign's absence, noticed at whatever later date. **This is the half
   that mattered**: fixing only (1) leaves an eight-day outage recording
   discovery exactly as before.

   `PENDING_REMOVALS` is a durable option holding `{id, at}` and nothing
   else, so it needs no record to retry from. `flush_removed_reports()` runs
   from the hourly sweep, **above** `run_catch_up()`'s early return — a site
   with no pending work is precisely the site that just removed its last
   campaign. Rows are dropped only on success, capped at 100, and
   deduplicated keeping the FIRST time (remove, reinstall, remove again: the
   second press describes nothing — the same rule `markRemoved()` applies
   server-side).

### The reported time is bounded, not believed

`utils/blog/removalTime.js`, split out of the route for the reason
`reportFilters.js` was: **every branch in it is a rejection**, and a guard
reachable only through a signed HTTP request against a database is one
somebody checks once and never again.

It arrives from a WordPress whose clock is not ours, on a machine the
customer administers, running a plugin anybody can edit. So: unparseable →
server clock; more than **five minutes** in the future → server clock; before
the campaign existed → server clock. Rejection is silent and the report still
succeeds, because nobody should be unable to clear a campaign off their own
screen over a wrong clock. `blog.removed.ok` logs `clock: 'site' | 'server'`,
so a run of `server` says sites have stopped sending the time — the same
silence, made visible.

The skew test asserts **both sides** of the five minutes. A test that only
checks the far side passes just as happily against a guard that refuses
everything, and a fallback firing on every removal would make the feature
quietly do nothing.

### And the stub could not see any of it

`IE_Api::removed()` in `test-orphan-links.php` took **one argument and always
succeeded** — so "the time is sent" was unaskable, and the retry queue, whose
entire purpose is what happens when that call fails, could not be reached by
any test at all. Ninth instance. `IE_Settings::is_connected()` was hard-coded
`true` for the same reason.

Four mutations run, four caught: not queueing a failed report, retrying with
`now` instead of the stored time, and dropping either bound in the parser.

Suites: 8 / 70 / 64 / 34 / 9. `test-removal-time.js` is new and in
`deploy.sh`.

## The plugin was pointing at a domain that no longer exists — 0.15.0, 1 October 2026

Edwin, reading the Connection screen: *"Why is it still saying
fastwebsitegenerator instead of threecomets.com?"*

Because `IE_Settings::server_url()` still defaulted to
`https://fastwebsitegenerator.com` — the service's first name — and **that
domain was switched off for real on 24 September**: nginx site deleted, A and
CNAME records removed from Hostinger, certificate deleted. It resolves
nowhere.

**So this was not a stale label. Any install still on the default was talking
to a host that does not exist**, and nothing on screen says so: requests fail,
the plugin logs it, and the owner sees a blog that simply never publishes. It
was found by a human reading a settings page, not by an alert.

**TWO HALVES, AND THE SECOND IS THE ONE THAT REACHES REAL SITES.**

Changing the default fixes new installs only. `self::get()` returns the STORED
value whenever there is one, and the Connection screen writes to that same
key — so an install that had ever saved the old address would keep it forever.
Same shape as `site.business` on 30 September: written once, never refreshed.

**NOT `register_activation_hook()`, and that is the whole point.** Updating a
plugin by uploading a ZIP over a live one does not reliably fire the
activation hook — the site is already active and stays active. A migration
parked there runs for new installs and **silently skips every existing one**,
which is exactly the population it was written for.

So: a version check on `plugins_loaded`, comparing `ie_version` against
`IE_VERSION`, doing the work when they differ and writing the version down.
`plugins_loaded` rather than `admin_init` because a site nobody opens in
wp-admin still needs it — the failure being fixed is a site that publishes
nothing while its owner is not looking.

**Also translated on READ**, not just migrated on upgrade. Belt and braces,
and justified: it covers the window before the migration fires and a migration
that failed for any reason, and the failure it guards against is total and
silent.

**A MAP OF MOVED HOSTS, not one comparison.** `moved_hosts()` returns
`old host => current`, so the next rename is a line rather than an edit to two
functions. Covers `www.` and `http://` forms.

**A staging URL is left alone** — `localhost:3000`, `staging.threecomets.com`.
The field stays overridable because a staging server is the only way to
exercise a plugin change without spending real credits, and a migration that
rewrote every address would take that away silently during an upgrade.

`wp-plugin/test-server-url.php` is new (7 tests, in `deploy.sh`). Four
mutations, four caught. One of its own tests failed first: it compared
`strpos()` of the migration call against `strpos()` of
`register_activation_hook` — and tripped over that phrase appearing in the
COMMENT explaining why the hook is not used. Fixed to slice the
`plugins_loaded` block out and look inside it. *A test that reads prose as
code fails for its own reasons.*

Verified on a real site: after the upgrade the Server field reads
`https://threecomets.com` without anyone typing it.

Suites: 66 / 70 / 34 / 9 / 7. `pluginPackage.js` builds the downloadable ZIP
from source, so `./deploy.sh` also makes 0.15.0 what customers get.

## Eye Doctor, and the badge toggle — 30 September 2026

**Eye Doctor is a dropdown type now, and the assets were already here.**
`src/predefined-images/eye-doctor/` and `utils/altText/eye-doctor.js` both
existed and nothing named either: `optometrist`, `optometry` and
`ophthalmologist` were aliases on the unlisted **Health Practice** catch-all,
whose folder is `slugify('Health Practice')` = `health-practice`, which does
not exist. So an eye doctor resolved to the right SHAPE and then built with no
photographs at all.

**The orphan test found it on its first day.** `eye-doctor` had been listed in
`KNOWN_ORPHANS` an hour earlier with the note *"I do not know why"* — and
writing that down is what got it looked at. **An unexplained orphan is a
question, not a tolerance.** The set is kept, empty, so the next one surfaces
the same way.

The three aliases MOVED rather than being copied: whichever entry registers a
key first wins the exact match, so two owners make the answer depend on array
order.

**The deploy then failed, correctly**, on `no dropdown type falls through to
the generic vocabulary`. `TRADE_VOCAB` is keyed by CATEGORY, and `'eye care'`
had no entry. Nothing crashes without one — `createPagesPrompt` falls back to
`DEFAULT_VOCAB` and every page gets written out of "materials, components,
fittings". The test turns a dull website into a blocked deploy.

---

**The badge toggle: "same functionality as the price table".**

One checkbox, ticked by default, home services only. I raised that the two
images make claims — *award winning*, *licensed and insured* — about a
business nobody has verified, and that this codebase already treats
claim-bearing content as opt-IN (`TRUST_CLAIMS_BY_SHAPE`: "anything NOT ticked
here is never offered to the model"). **Edwin: *"We will work only with
businesses that meet this criteria."*** Raised once, answered, dropped — and
the form copy that hinted at doubt came out with it. Do not re-litigate.

**THE PART WORTH KEEPING: I nearly wrote the coercion a third time.**

This morning's entry records `runGeneration` and `buildAboutUsPage` disagreeing
about `null` for the price table. Adding badges meant a third copy, and a
fourth in `copyBadgeImages`. Instead:

    utils/sectionToggle.js  keptOn(value)   ← one definition, four callers

And the test got BETTER, not just shorter. It used to lift two expressions out
of source with a regex and evaluate them in a `vm` sandbox — fragile, and it
broke once when the code was reformatted. Now it requires the real function and
runs the table against it, plus a second test asserting every caller still
imports it. **A shared definition is testable in a way two copies never were.**

Same on the wizard: one `includedSummary(field)` feeding both review rows.

**Three tests failed for their own reasons and were fixed, not worked around:**
`ABSENT READS AS INCLUDED` pinned the body of `pricingSummary`, which is now a
one-line delegate; the first badge-existence test demanded an alt-text file for
five types that have none; and `mutate-badges.sh` died on `declare -A`, a bash
4 feature — **macOS ships bash 3.2 from 2007**, frozen when bash went GPLv3.

Eleven mutations, eleven caught: four on the wizard, seven on the server. The
last two break `keptOn()` itself, which moves all four callers at once — the
point of one definition, and also its risk.

Suites: 114 / 44 / 29. `utils/sectionToggle.js` is new; `check-boot.js` reads
199 files.

## law-firm → lemon-law, and half a rename — 30 September 2026

Edwin: *"the current business type for lawyer says lawyer, could you change it
to say Lemon Law?"* I could not find anywhere that displayed "lawyer" and
**asked instead of guessing** — the answer was the photo folder,
`src/predefined-images/law-firm`. The name was wrong: its contents are
lemon-car imagery, and `businessShape.js` said so in a comment already.

**THE RENAME HAD TWO LANDING PLACES, and I found one.**

    src/predefined-images/<folder>/   the photographs      ← I checked this
    utils/altText/<folder>.js         their descriptions   ← I did not

I even wrote a test for it — *"THE PHOTO FOLDER EVERY TYPE NAMES ACTUALLY
EXISTS ON DISK"* — and it passed, because it checked the half I had just been
looking at. The deploy then failed with `⚠️ No image descriptions found for
business type: Lemon Law`, because `altText/law-firm.js` had not moved.

> **Half a rename passes half a test.** Before writing a test for a rename,
> grep for every lookup keyed by the old name — `imageFolderFor` had two
> consumers and the second was two lines away.

**NEITHER MISS THROWS**, which is what makes the class dangerous.
`copyPageImage` warns and skips; `buildAltText` warns and returns `{}`. The
first real sign is a finished site with no photographs, or one where every
image ships `alt=""` — and both warnings scroll past in a build log.

**THE SECOND MISTAKE, caught before it shipped.** The widened test demanded an
alt-text file for every type, and five do not have one: `painter`,
`swimming-pool-contractor`, `doctor`, `web-design`, `coding`. Those sites
already ship every image with `alt=""`. A real defect, and NOT today's — a
test failing on it would have blocked every deploy until somebody wrote five
files under pressure. Simulated against Edwin's actual disk before committing,
which is how it was caught rather than by another failed deploy.

So the gaps are an explicit `ALT_TEXT_GAPS` list that only ever shrinks, and
filling one *fails the test* until the line is removed. Anything outside the
list must have its file — which is what catches a folder renamed without its
descriptions.

**`eye-doctor` is an orphan and I do not know why.** An alt-text file and a
photo folder that no business type resolves to; "Optometrist" appears in a
comment as something that used to fall through to generic. Recorded in
`KNOWN_ORPHANS` rather than deleted — assets somebody made are not mine to bin
on a guess, and listing it means the NEXT orphan fails instead of hiding
behind it.

**`Law Firm` now names its folder explicitly.** It used to find `law-firm` by
accident, through `slugify('Law Firm')`. After the rename that accident stops
working, and a WordPress site typed as "law office", "lawyer" or "attorney"
would have built complete and with no photographs at all. `imageFolder:
'lemon-law'` is written down, and the test pins the alias path too.

Edwin renamed both by hand — the bridge writes files, not directories, and
cannot delete. Also removed "Costs the same either way." from the checkbox
blurb.

## Turning the price table off — 30 September 2026

Edwin knew the One-Page Design mode has no pricing table and asked whether
Rank Fast and Rank GBPs could turn theirs off. **They could not.** Nothing
anywhere read a preference; `capabilities(businessType).pricingTable` in
`utils/businessShape.js` was the only thing deciding, and it is about the
*shape* of the business, not what anyone wanted.

**I called it "a small change" before reading enough, and it was six files.**
Corrected out loud before starting. Same fault as the anchor-fix sizing on
29 September: *say the size after reading the code.*

**THE CHECKBOX CAN ONLY SUBTRACT, and that is the whole design.**

    caps.pricingTable && wantsPricing

The shape rule first, the preference second. Medical and legal shapes are not
a preference — a published price table for a physician has insurance-billing
and state-disclosure implications, and for an attorney fee advertising is
governed by bar rules in most states — so ticking a box must not be able to
grant one. The wizard therefore **hides** the checkbox for those shapes rather
than showing it unticked: an unticked box says *you could turn this on*.

**Three gates, three different jobs.** Worth keeping straight, because the
duplication looks redundant and is not:

    runGeneration.js    whether to PAY for it      (a model call)
    buildAboutUsPage.js whether to RENDER it       (must not be bypassable)
    the wizard          whether to OFFER the choice

Gating only the render would leave every medical build paying for rows that
are dropped three hundred lines later.

**ABSENT MEANS ON.** An unchecked checkbox sends nothing, so "unticked" and
"this caller has never heard of the field" are indistinguishable in the body
— and the second covers the WordPress plugin, a cached wizard and any saved
draft. Reading a missing value as "off" would have silently stripped the table
from builds nobody asked to change.

**THE BUG THE TRUTH TABLE FOUND.** I wrote the two server gates by hand, in
different files, then ran both against the same ten inputs before trusting
them. They disagreed on exactly one: `null`. `runGeneration` tested
`=== undefined` and read it as OFF while the render gate read it as ON — a
table generated, paid for, and then not displayed. Loosened to `== null`.

The lesson generalises past this feature. **Two hand-written coercions of the
same value will differ somewhere, and the place they differ is never the case
you thought about.** The table is now a test that extracts both expressions
from source and evaluates them, rather than a scratch script I ran once.

**The wizard needs its own copy of the shape list** — it cannot call into Node
to decide whether to show the box. `SHAPES_WITH_PRICING` is that copy, and
`test-business-shape.js` fails if it stops matching `CAPABILITIES`, the same
way it already guards `BUSINESS_TYPE_SHAPES`. The direction that matters is a
shape in the wizard's list but not the server's: that shows a customer a
control the server will overrule.

**Turning it off does not change the price.** `utils/pricing.js` charges a
flat base plus per-page; About-page sections are not itemised. The form says
so, because a customer unticking a box to save credits and saving none would
be a worse surprise than the table.

Ten mutations, ten caught — four on the wizard, six on the server via a
throwaway `mutate-pricing.sh` (backs up, breaks one gate, runs the suite,
restores under an EXIT trap, checksums). The six patterns were verified
against the real sources before it ran, because a mutation that fails to match
reports "caught" while changing nothing.

Suites: 109 / 40 / 29 / 104.

## The 502, and the check that would have caught it — 30 September 2026

A deploy shipped with **all thirty-nine suites green** and took the site down.
nginx answered 502 to everything; pm2 had restarted `webgen` **122 times**.

The cause was in `utils/generateSampleReviews.js`, at module top level:

    const response = await withRetry(() => getOpenAI().responses.create(...));
    const EXAMPLE_NAMES = JSON.parse(response.output_text);

A top-level `await` makes Node treat the file as an ES module. `require()` of
an ESM graph with top-level await is illegal, so `utils/buildAboutUsPage.js`
threw `ERR_REQUIRE_ASYNC_MODULE` and the app died before it finished loading.

It was uncommitted work of Edwin's that happened to ride along on the rsync.
It would also have called OpenAI on **every one of those 122 boots**.

**THE TESTS CHECK THE PARTS. NOTHING CHECKED THAT THE ENGINE TURNS OVER.**

That is the lesson, and it is not about this bug. Thirty-nine suites, every one
green, while the app could not start — because each suite loads the two or
three files it is about and **not one of them loads the app**. A file that
breaks on load is invisible to the entire suite. No amount of adding tests in
that style would ever have caught it.

`node --check` was tried first and is NOT enough: it reported the broken file
as fine. It parses one file in isolation, and the failure only exists when one
module requires another.

**`check-boot.js` (new).** Loads every `.js` under `utils/`, `routes/`,
`models/` and `middleware/`, one at a time, and reports the ones that throw.
In `deploy.sh` after the suites — so a real test failure is still reported
first — and before the rsync, so a build that cannot load never reaches the
server.

**It does NOT `require('./server.js')`, deliberately.** server.js does its work
at module top level: `mongoose.connect()` at line 87, `app.listen()` at 414,
`jobRunner.start()` at 420. Requiring it from a laptop would connect to the
live Atlas database and start the job runner polling for real work — it could
begin generating a customer's site from a machine that was only meant to be
running a check. **A deploy check that can do real work is not a check.**
server.js gets `node --check` for syntax; everything it requires is loaded
properly, so a broken dependency is still caught.

Loading the modules also catches strictly MORE than booting would, because it
reaches files only certain routes require.

**Proved by running it against the broken build** rather than assumed: it named
**nine** files, not one — the whole chain hanging off the bad file, from
`generateSampleReviews` up through `buildAboutUsPage`, `runGeneration` and
`generateRoute`. Clean run: 198 files. *A check nobody has watched fail is not
known to work.*

**`test-reviews-section.js` IS ZERO BYTES**, and it is in `deploy.sh`'s suite
list. `node` runs it, it exits 0, the loop reads a pass. **An empty file in a
gate is worse than no entry at all** — the list looks like coverage and is not.
Same shape as the stub faults logged all week. **Raised, and DROPPED the same
day — see "Deliberately dropped". Do not re-propose.** The boot check covers
the part that took the site down; what is left uncovered is behaviour Edwin
has not decided on.

**Also outstanding, and not a bug:** `DISCLAIMER` and `SECTION_NOTE` in
generateSampleReviews.js are both `''` in the committed code, so the sample
reviews section renders "What Customers Are Saying" with four five-star reviews
and nothing marking them as examples — only the names `Example Customer A–D`
do that. The stashed work replaces exactly those names with realistic ones
("Use realistic U.S. customer names"). That combination is fabricated
testimonials presented as genuine, which I will not wire up, and the file's own
header says why: the FTC's Consumer Reviews and Testimonials Rule puts the
liability on the BUSINESS displaying them — Edwin's customers, not Edwin.
Raised, and he chose to fix the crash and decide the content question later.

## I overwrote two files with stale copies — 30 September 2026

**The worst thing done to this codebase all week, and it was mine.**

Working on the button spacing, I edited `public/js/generateDinamycForm.js` and
`src/views/form.html` from copies that had been staged into the container
EARLIER IN THE SESSION, not re-read at the moment of editing. Those copies
predated the business-type picker. Committing them deleted the picker's wiring
from both files. `test-wizard-steps.js` went the same way: my copy had 28
tests, Edwin's had 32, and my three additions arrived on top of a file missing
four of his.

Nothing in my own process caught it. **`test-business-type-picker.js` caught
it, on Edwin's machine, at deploy time.** `deploy.sh` runs the suites and
refuses to ship when one fails, so the damage never reached the server.

**THE REASONING FAULT, stated plainly.** Every commit this session ended with:
re-stage the file, compare md5, confirm they match. That felt like
verification and it was not.

> **A checksum after a write proves delivery. It says nothing about whether
> what you sent was built on the current file.** Both halves have to be
> checked, and I was only ever checking the second one.

The container's `/mnt/user-data/uploads/` copy is a SNAPSHOT, not a mount. It
does not track the disk. A file staged at the start of a session and edited an
hour later is edited as it was an hour ago, and every later verification step
compares my output against my own output.

**THE RULE, now standing:**

1. **Re-stage every file immediately before editing it.** Not once per
   session, not once per task — once per edit.
2. A staged copy older than the current turn is to be treated as unknown.
3. Read the file back after staging and confirm something recent is present
   before starting work, when there is any reason to think the file has moved
   on.

**What made recovery cheap, and what nearly didn't.** The repo is on git and
Edwin had committed as `6efbb15` shortly before. `git status --porcelain`
showed only five modified files, which bounded the damage in one command, and
`git checkout --` restored all three. Had he not committed, the picker wiring
would have existed nowhere but the server's previous build.

**`git diff --stat` is what found the second victim.** After restoring the two
obvious files I nearly stopped. Asking for the stat on the other two showed
`CLAUDE.md` at +40/−0 — safely additive — and `test-wizard-steps.js` at
+51/−35. **Thirty-five deleted lines in a file I had only added to is the
signature of a stale base**, and it is worth checking for by reflex after any
mistake of this kind: the first file you notice is rarely the only one.

**What was NOT damaged, and how that was established:** `blogReportRoute.js`,
`test-blog-report.js` and every `wp-plugin/` file were absent from
`git status`, meaning they matched the commit. The CSV rename and the 0.14.1
labels were built on fresh copies and are intact.

## One CSS rule flattening every step's buttons — 30 September 2026

Edwin sent two screenshots — the Design step and the Review step — with Back
and Generate sitting flush against the card above them, and said *"I think this
is in dynamicform file."*

**It was not.** One line in `src/views/form.html`:

    .card .mt-4 { margin-top: 0px !important; }

`renderNav()` gives its button row `mt-4`, and the whole wizard lives inside
`.card`. So the gap was being deleted, and `!important` meant the markup could
not ask for it back.

**The fact that settled it:** every element inside that card wearing `mt-4` was
one of the four Back/Next rows. Nothing else on the page used the class. So a
rule that reads like general housekeeping had, in practice, exactly one effect
— and it was the bug. Grepping for the class before touching the rule is what
made removing it safe rather than a guess; had anything else worn `mt-4`, the
fix would have had to be additive instead.

**Why not just raise the number.** `mt-4` means "this element wants spacing".
A page-level `!important` answering "no" for every element that asks cannot be
argued with from the element, so the next person adds an inline style, and the
one after that adds `!important` to that. The nav now asks by name
(`.wizard-nav`, 2rem) and the blanket override is gone.

**The step numbers were already right** — Design renders "4." and Review "8."
because `stepNumber()` returns `index + 1` over an eight-entry array. Checked
before changing anything, since Edwin's message mentioned step 8 and it would
have been easy to "fix" a number that was already correct. Pinned with a test
anyway, including one that fails if any heading types its own number: that is
how "1. Global Information" stayed wrong after a step went in front of it.

Four mutations, four caught: the override restored, the new margin rule
deleted, one footer left on `mt-4`, and the steps array reordered.

`test-wizard-steps.js` 32 → 35, and it now reads `form.html` as well as the
wizard source. Server-side files only — `./deploy.sh`, no plugin upload.

## The campaign form's two labels — 0.14.1, 30 September 2026

Same day, same fault, other end of the app. Having just renamed two CSV
columns, Edwin looked at the new-campaign form and asked what **"Its search
term"** referred to.

    Page to rank     →  Target Page
    Its search term  →  Main Keyword of Target Page

    "Every post will link to it. Pick the page that books jobs,
     not a blog page."      →  "Every post will link to it."

**"Its" was the worse of the two.** A pronoun pointing at the dropdown above
it — a dropdown that scrolls off the screen. An antecedent that can leave the
viewport is not an antecedent. This is the same defect as `anchor_text`: a name
that works only while you can see what surrounds it.

**What the shortened description cost, recorded because it is a real loss.**
"Pick the page that books jobs, not a blog page" was the ONLY guard anywhere
against a campaign aimed at a blog index. The dropdown does not filter them;
the warnings block above the form fills from the server's plan response, which
arrives after the credits are spent. Raised with the specific failure, twice —
once in chat, once as a comment beside the line. Edwin's form, Edwin's call. A
`page_for_posts` check at plan time is the thing that would actually replace
it, and it is not written.

**The form had never been rendered by a test.** Which is exactly how it kept
both names. The first test to render it died on a fatal — `selected( $cond )`,
valid WordPress, one argument — because the stub in `test-admin-tabs.php`
declared `$b` as required when WordPress declares it `= true`. **Tenth instance
of a stub that could not express what it stood for**, and the first with the
twist that the stub was NARROWER than the real thing rather than emptier: it
did not hide a fault, it invented one, and it read like a bug in the plugin.
*A stub's signature is part of the stub.*

The second new test pins `data-keyword` on each option — the cleaned term that
fills the keyword box without a round trip. A label edit that disturbed it
would stay invisible until a customer got "quality plumbing Leander in Leander"
as live anchor text, because `anchorPool.js` adds the town back.

Four mutations, four caught: each label reverted, the pronoun reintroduced in a
different wording (`Its keyword`), and `data-keyword` renamed.

Suites: 66 / 70 / 34 / 9. Labels only — no server deploy, plugin upload only.

## Two column names that told the reader nothing — 30 September 2026

Edwin, looking at his own CSV export: *"What is the difference between keyword
and anchor text?"* He had been using this report for weeks.

The two columns are `slot.moneyAnchor` — the clickable words of the link out
to the money page — and `slot.targetQuery`, the search the post itself was
written to answer. Different jobs entirely, and deliberately never the same
phrase: a post aiming at the same query as the page it links to competes with
the page it is supposed to feed.

**The defect was not only vagueness. `anchor_text` was AMBIGUOUS.** A post
carries several anchors — one to the money page, and one for every link to a
sibling post in the campaign (`slot.linkPhrase`, frozen at planning time so
post 3 can link to post 5 before post 5 exists). A column called `anchor_text`
claims all of them and holds one. No amount of documentation fixes a name that
is wrong; the name had to carry the destination.

**Where the defect was, and where it wasn't.** On the report page the anchor
sits *inside* the "Links to" column, directly beneath the money page name — its
neighbours say what it is. Lifted into a spreadsheet, the same value becomes a
lone header read with nothing around it. Worth stating plainly before
proposing anything, because half of what looked broken was already solved and
changing it would have been churn.

    anchor_text  →  anchor_text_to_money_page
    keyword      →  this_post_main_topic

Screen labels changed to match word for word — "Anchor text to money page:" and
a **Main topic** header — so nobody checking a spreadsheet row against the
screen has to translate between two names for one value.

**The hyphen.** Edwin's first choice was `this_post_main-topic`. In Excel that
is a harmless string; in pandas, SQL or Sheets `QUERY()` it parses as
`this_post_main` MINUS `topic`. A header that reads correctly and cannot be
referenced is worse than an ugly one, and it would have been the only
hyphenated name among twenty. Flagged with the concrete failure rather than a
style objection, and he changed it. *Raise a naming objection only when you can
name what breaks.*

**A rename is an interface change.** Nothing had ever asserted the CSV header —
which is how `anchor_text` and `keyword` got there in the first place: names
that read fine to whoever wrote the code and told a customer nothing. A rename
lands as a broken formula in somebody else's spreadsheet, days later, with
nothing to trace it to. `THE CSV COLUMN NAMES ARE PINNED` now asserts the two
new names, the absence of the two old ones, and that **every** header matches
`^[a-z][a-z0-9_]*$` — so the next hyphen fails here rather than in a client's
file.

That test failed on its first run, on `credits`, and it was right to: the file
is written CRLF for Excel on Windows, so the last name on the line carried a
`\r`. Fault in the test, not the header — but the same blind spot would have
hidden a real trailing-whitespace bug.

Six mutations run, six caught: each of the two CSV names reverted, the hyphen
put back, the screen label reverted, the screen header reverted, and a hyphen
introduced into an unrelated column (`site-status`) to prove the shape rule
catches names the pinned list does not mention.

Suites: 104 / 8 / 9 / 22. `test-blog-report.js` `DECLARED` raised to 104.

## A filter that its own page contradicted — 30 September 2026

Edwin set **Campaign status = In progress** and got eight rows. Seven of them
the page itself labelled **"Was in progress"**, in red, in the very next
column. One was actually in progress.

`campaignStatusOf()` is blind to `removedAt` — deliberately — so a status
option meant *"its status WAS this"*, not *"it is this now"*. Every campaign
he had removed on 28 September was still mid-run when it went, so every one
of them matched.

**The original reasoning was sound and still produced the wrong screen.**
Removal is stored as a date so "completed, then deleted" and "cancelled
halfway, then deleted" stay tellable apart, and so Campaign status
**Completed** + Post state **Campaign removed** composes into a question no
merged dropdown could ask. All true. **It required the reader to know to
compose them, and the product's own author read it the other way.**

So a status option now means *"and it still exists"*. Removed campaigns are
found with the **Removed** option already sitting in the same dropdown, where
the STATUS column goes on saying what each one WAS.

**What survived:** the row still carries `campaignStatus`, and the page still
renders "Was completed" / "Was cancelled". The distinction removal-as-a-date
exists to preserve is intact — it is reached by picking Removed and reading
the column, rather than by a filter whose label says the opposite.

**What it cost:** Completed no longer finds campaigns that finished and were
then removed. That was the composition the old design was protecting, and it
is now two steps instead of one.

The drill-through is unaffected. `queryString({ view: 'posts', campaignId })`
is built from those two keys alone, so clicking a campaign shows all of its
posts whatever the status filter was — you have already chosen the campaign,
and filtering it further by its own status could only remove rows for no
reason.

**The lesson is about evidence, not design.** Seven of eight rows
contradicting the filter that produced them is not a composable interface, it
is a sentence nobody reads as intended — and the page was already printing
the contradiction in red. **When the screen argues with itself, the screen is
the bug report.**

Two mutations, both caught: reverting to the past-tense match fails the new
assertion, and making Removed return nothing fails four.
103 assertions, green, and green under `TZ=America/Chicago`.

### A date under "Published" for a post that never published

Edwin's own CSV export, beside the screen it came from:

```
published_date  = ""            screen:  PUBLISHED   09-16-2026
planned_date    = 2026-09-16
post_state      = scheduled
```

Eight rows like that, under two removed campaigns, directly beneath a headline
reading **"0 confirmed live"**. The cell fell back to `publishAt` when
`publishedAt` was empty, with nothing to mark the difference.

**The CSV was honest the whole time** — `published_date` and `planned_date`
are separate columns there. Only the screen conflated them, which is the
argument for the export carrying the raw fields rather than a copy of what
the page renders.

Same fault as the plugin's *"6 of 6 scheduled, 1 live"* on a campaign whose
posts had all been deleted: **a value that cannot be true is worse than no
value**, and the STATE pill beside it was already saying the opposite.

The fix: a published post shows its date plainly, an unpublished one shows
`due 09-16-2026` in dimmer italic, and the heading is **Date** rather than
Published — the column holds two different facts and should not claim
otherwise. One column, because a second would be empty on every row.

**A third case followed, from Edwin.** A post that DID publish and whose
campaign was removed afterwards shows a real date beside a pill reading
"Campaign removed" — two facts that look contradictory until you know the
order. The pill has one word to work with, so the row now says
*"published, but the campaign was removed"* under the date. Only when both
are true: a row already reading "due" never published, and a note there
would explain something that did not happen.

`.note` resets `white-space` because it sits inside `.date`, which is
`nowrap` so a date cannot break mid-date. Without the reset the note inherits
it and drags the column to the width of the whole sentence.

**"Deleted from site" is now just "Deleted"**, Edwin's call. The pill on the
row already said "Deleted" while the Post state dropdown said "Deleted from
site" — one state under two names on one screen, which leaves a reader
wondering whether they are two different things. The pill has no room for the
longer phrase, so the dropdown gave up the extra words. The headline count
follows.

A test now asserts the two strings are **equal**, rather than that either one
has a particular value: reverting the dropdown fails it, and so does renaming
the pill. Checking only one is how they came to differ.

**The accuracy question that was NOT settled.** Edwin first suggested "Sent
to Trash". The detection cannot support it — `post_missing()` flags a post
that is not in `publish, future, draft, pending, private`, which is equally
true of a trashed post, a permanently deleted one, and a row WordPress no
longer has. "Sent to Trash" would send somebody to look in a Trash folder for
a post that is not there, and **a label that misdirects is worse than one
that is merely blunt.** "Deleted" claims only that it is gone, which is all
that is known.

**And the anchor phrase is now labelled** `Anchor text: "what the work
involves"`. Quotation marks alone do not name the thing — a grey quoted
fragment under a page name reads as a subtitle or a tagline, and that it is
the clickable words carrying the link is the one fact somebody auditing this
page came for.

**THE FIX PASSED ALL 94 EXISTING TESTS WITHOUT CHANGING ONE.** That is the
finding worth keeping: nothing had ever asserted that cell, so there was no
failure to notice and no test to update. A suite growing to 94 assertions
around a column nobody checked is exactly how a bug sits in plain sight on
the first screen a customer opens.

Two mutations, both caught — restoring the silent fallback, and printing the
bare date *alongside* the marker (which an assertion looking only for "due"
would have passed). 98 assertions, green, and green under
`TZ=America/Chicago`.

### Dates on screen are mm-dd-yyyy; everywhere else they are not

Edwin asked for `09-23-2026` in place of `2026-09-23`. The obvious change —
reformat `day()` — would have broken the date filter without a word.

`day()` has three kinds of caller and only one is text somebody reads:

- **`<input type="date">`'s value.** The HTML spec requires `yyyy-mm-dd`, and
  a browser handed anything else does not complain: **the box renders empty.**
  Filter to a date range and the filter bar looks like it forgot, while the
  table stays filtered.
- **the `from=` / `to=` query string**, which `readFilters()` parses with
  `/^(\d{4})-(\d{2})-(\d{2})$/`.
- **the CSV and its filename.** ISO sorts correctly as plain text and is the
  one spelling a spreadsheet cannot read as the wrong day — `09-10` is the
  9th of October to most of the world and the 10th of September here, and the
  file gives no clue which was meant.

So `shownDay()` is a separate function, built **on top of** `day()` — it
reorders the parts and does no date arithmetic of its own, which is where a
second implementation would drift. Five display sites use it; the machine
callers are untouched.

Mutation: reformatting `day()` itself fails five tests, two of them written
specifically for this — the date boxes and the CSV. Without those two it would
have failed only on cosmetic assertions and looked like a test-fixture problem
rather than a broken filter.

Also `.date { white-space: nowrap; }` — the column had been squeezing
`09-29-2026` across two lines mid-date.

94 assertions, green, and green again under `TZ=America/Chicago`.

## The domain on the end of every title — 30 September 2026 (plugin 0.12.0)

Edwin, from a browser inspector on a live post:

    <title>Cloudy Glasses and White Faucet Scale Usually Mean Hard Water — roofingamerica.xyz</title>

**The generated theme has a `pre_get_document_title` filter** in
`functionsPhp.js` that returns `<prefix>_page_title` when the post has it, and
falls through to WordPress's default otherwise. The theme sets that meta on its
own pages at activation. **`insert_post()` in the plugin set the description
and never the title**, so the filter fell through on every post this plugin
has ever published and WordPress's `"Post Title - Site Name"` took over.

The domain is dead weight in a search result — it is already shown underneath
the title — and it eats characters off the end of a headline written to fit.

**Fixed in the plugin, not the theme, and that was the point.** The filter is
already in every installed theme; it just had nothing to read. Writing the
meta fixes sites whose theme is already on disk, with no re-export. Written to
both `_ie_meta_title` and `<prefix>_page_title`, the same two-key pattern the
description uses, so it survives a change of theme.

**The backfill lives in `repair_links()`.** A post already on the site keeps
the meta it was given, which was none, so without this the fix only ever helps
future posts — and every existing one stays a live search result with the
domain on it. That pass already walks every post carrying `_ie_campaign`, is
already capped at 200, and is already advertised as safe to run more than
once. Three guards on it:

- never overwrites a title somebody wrote by hand
- skipped entirely when `active_theme_prefix()` is empty, or it would write a
  meta key called `_page_title` that no theme reads
- **above** the campaign-record check, because a removed campaign's posts are
  still in search results and their titles are still wrong

And: `campaign_report_due()`'s lesson again, in the admin. The "Nothing to
repair" early-exit tested only the two link counters, so a run that fixed
forty titles and no links announced it had done nothing. **A gate in front of
a message has to count everything the message is allowed to mention.**

### Two stubs that could not see the feature at all

`test-orphan-links.php` **had no `post_title` on its fake posts**, so
`$post->post_title` was an undefined property, cast to `''`, and the backfill
skipped every post. Tests written against it would have passed on a feature
that never ran once.

**And `update_post_meta()` returned `true` and kept nothing.** Everything
written through it vanished, so "the title is set" and "a hand-written title
is never overwritten" were both unaskable. Making it a real store immediately
exposed a missing `delete_post_meta()` — code that `resume()` had been walking
into for weeks without any test reaching it.

Seventh and eighth instances of *a stub that cannot express the failure cannot
detect it*. The tell is the same every time: **a test that passes the moment
you write it, on a feature you have not finished.**

Four mutations run, four caught. 64 / 34 / 9 / 62 — **169**, green.

## A number is a name — 30 September 2026

Edwin wanted the blog report's rows numbered, the way the plugin's campaign
rows now are. The interesting part is not the column; it is what makes the
number worth printing.

**A ROW COUNTER, AND NOTHING MORE — and it shipped as something cleverer
first.**

The first version numbered every row the user owns before filtering, so a row
kept its number whatever was hidden and a filtered report read 2, 6, 17. The
reasoning was that a number should be a NAME: quote "row 17" to somebody and
they find the same row. It is a real property. **Nobody asked for it.**

Edwin: *"the numbering I needed was just for the rows, not which campaign was
first or second."* What he wanted is what a numbered list ordinarily does —
count the lines in front of you, 1..n, starting at 1. The gaps were the tell,
and I should have read them as one.

So `rowsFor()` sorts, **filters, and then numbers**. The consequence, written
down so nobody 'fixes' it later: **the same post has a different number under
a different filter.** That is correct. The number describes a position in a
list, not a post. The campaigns tab counts its own rows from its own order,
since it sorts removed-first and cannot borrow the post list's numbering.

Numbered in `rowsFor()` rather than in the template, so the page and the CSV
cannot disagree about which row is row seven.

The general fault is worth more than the fix: **a request came in one sentence
and I built the more interesting version of it.** Stable identifiers are a
better feature than row counters for some purposes, and none of those purposes
were his. The test even encoded my version, so it passed — a test written from
the same misreading defends the misreading.

**An Approved column came with it**, next to Removed so a campaign's whole
life reads left to right in one place. It earns its cell because **several of
this account's campaigns share a name** — "quality plumbing leander" at rows 1
and 5, "Unclogging Sewer Line Services" at 9 and 10 — and the date is what
tells them apart at a glance.

**THREE DATES, ROUTINELY WEEKS APART, AND ONLY ONE IS THE ANSWER.** It shipped
as Created first, and Edwin said plainly what he wanted: *"I want the date of
the campaign being approved."* He was right, and the first version was wrong:

| field | what it means |
|---|---|
| `createdAt` | the plan was drawn up. A draft — nothing written, nothing charged, and it may never be approved |
| `batch.startedAt` | somebody **approved** it: writing enqueued, status `writing`, credits going |
| `slot.publishedAt` | a post went out — a fortnightly campaign approved on the 3rd puts nothing up until the 17th |

The screen shows approval. The CSV keeps `campaign_created_date` **and**
`campaign_approved_date`, because a campaign that sat unapproved for three
weeks is a fact about the customer that only the two together can tell. A
dash means not approved yet, which is a real answer rather than missing data.

The fixture gives all three dates different values on purpose. A version
showing the planning date or the publication date would also "show a date",
and both would be wrong — asserting that *a* date appears would pass for
every one of them.

### The fixture that could not tell two implementations apart — again

`CAMPAIGN NUMBERS FOLLOW THE CAMPAIGNS TAB` passed a mutation that numbered
campaigns by first appearance among the posts. With no removed campaigns the
two orderings **agree**, so the fixture had nothing to say — the identical
fault as the money-page fixture whose pages had distinct titles AND distinct
urls.

A removed campaign separates them: the tab puts removed first whatever the
dates, the post list does not care. So a campaign that is removed but whose
newest post is not the newest overall comes out **first** on the tab and
**third** among the posts. `AND THE TWO ORDERS ARE NOT THE SAME ORDER` is that
fixture, and both mutations now fail against it.

**Mutations run, all caught:** numbering BEFORE the filter (the old
behaviour), dropping the number on the campaign line, and putting the created
date, the publication date or a plain "some date" in the Approved column.
92 assertions, green.

## A flat numbered list — 29 September 2026 (plugin 0.11.1)

Edwin, on seeing the fold for the first time: *"I want to remove the heading,
i feel is extra as each field has the name of the campaign and it takes up
space."*

He was describing this, three times over on one screen:

    Toilet Replacement Services — 1 campaign
      ▸ Toilet Replacement Services — 4 of 4 scheduled, 4 live, finished

**Campaigns are almost always named after the page they feed**, so the
money-page heading repeated the row under it. At fifty campaigns that is fifty
headings and fifty rows — a hundred lines to say fifty things, on the screen
whose entire purpose was to stop that.

**The heading went; the grouping stayed.** `by_money_page()` now orders rather
than titles: campaigns feeding one page still come out adjacent, which was the
half worth having. The page is named on the row itself — *"· feeds Slab Leak
Detection"* — **only when it differs from the campaign's own name**, compared
trimmed and case-folded, so nothing is lost and nothing is said twice.

**Rows are numbered 1..N straight through**, his request: a number is
something you can say out loud. That only holds while it is stable, which is
why the numbering counts across groups instead of restarting, why **filtering
does not renumber** (filter to three rows and they still read 7, 19, 31 — a
name that changes when you type in a box is not a name), and why he chose no
pagination: a number that depends on which page you are on is not a reference.

`.ie-row-num` is right-aligned in a fixed `2.2em` with `tabular-nums`, so 9 and
10 put their last digit in the same column and the names below them do not step
right at every tenth row.

### Losing the headings cost the tests their assertion

Two suites counted `<h2 class="ie-group-heading">` to prove the grouping
worked. With the headings gone there is nothing left to count, and "the rows
are all there" does not distinguish grouped from unordered.

**They assert the ORDER now.** `many_running(4, 2)` with both pages retitled
"Emergency Plumber" comes out `0, 2, 1, 3` when keyed by URL and `0, 1, 2, 3`
when keyed by title — so the two implementations produce different output and
the test can tell them apart. Verified by mutation: keying `by_money_page()` on
the title fails exactly that test, and removing the grouping outright fails
five.

That is the general repair for this. **When the thing you were counting
disappears, do not reach for a weaker count — find what the change is actually
supposed to produce and assert that.**

64 / 34 / 9 / 57 — **164**, green.

## The fold went on the wrong tab — 29 September 2026 (plugin 0.11.0)

The fifty-campaign rework (#32) was built into `render_running_tab()` and
nowhere else. Edwin never saw it, and said so: *"I thought you were fixing the
long list of cards (50 campaigns) UI"*.

He was right, and his screen was the proof:

- **In progress: 1 campaign.** `GROUP_FROM` is 4, so the fold never switches
  on. He would have had to run four campaigns at once to see it.
- **Completed: 6 campaigns**, rendered as six full open cards — the exact wall
  of identical boxes the rework existed to kill.

**In progress empties itself as campaigns finish. Completed only ever grows.**
So the fold landed on the tab that never reaches fifty, and the tab that
certainly will was left paging through full cards ten at a time. Backwards,
and easy to miss because each tab's code reads sensibly on its own.

`render_folded_groups()` is now shared by both tabs, and `GROUP_FROM` is the
single threshold: under four, open cards; at four or more, one-line rows
grouped by money page with a filter box.

**The pager went with the cards.** It existed because "62 finished campaigns"
as 62 full cards is unusable — true, and the answer is to stop drawing 62 full
cards, not to show ten of them at a time. As folded rows they fit on a screen
you can scan, and the filter box beats remembering which page it was on. An
old `?paged=3` bookmark now shows everything, which is the right failure; a
test asserts that rather than leaving it to chance.

**"Coming up" was being drawn twice.** An unconditional `render_upcoming()`
followed by `if ( count( $running ) > 1 ) render_upcoming()`, inside a branch
that only runs at four or more campaigns — so the entire schedule table
printed twice on the one screen the fold was built for. Nothing caught it: the
suite asserted the section was *present*. **"It is there" and "it is there
once" are different assertions**, and only the second one catches a
duplicate. The new test was checked against the old code and fails on it.

61 / 34 / 9 / 57 — **161**, green.

## Pause on a finished campaign — 29 September 2026 (plugin 0.10.1)

Edwin's Completed tab, six campaigns, four of four live on every one of them.
Each card offered **"Pause campaign"**, and each heading said **"publishing on
schedule"**.

The heading was only wrong. The button was worse:

1. It set the campaign's status to `paused`.
2. It held nothing back, because there was nothing to hold.
3. It announced *"Campaign paused. 0 scheduled posts were held as drafts."*
4. The next sweep reported `paused` to Three Comets — which **accepts a site's
   word on paused** (`applyReportedStatuses`) — so a campaign that had
   genuinely finished weeks earlier was recorded as paused in the blog report.

**A no-op button that corrupts a record is the worst kind.** Nothing appears
to happen, so nobody goes looking, and the damage is in a different system
from the button.

**The cause, in one sentence: `bucket()` knew the campaign had finished and
the card did not.** The test lived in `bucket()` alone — count the unpublished
slots, plus "cancelled counts as finished" — so `render_campaign_card()` had
no idea which tab it was being rendered on.

`IE_Campaigns::is_finished()` is now the one place that decides, and
`bucket()`, `campaign_headline()` and the card's buttons all read it.

**The second copy nobody had noticed.** The card's `<h2>` built the identical
sentence inline from its own counting loop, while the fold summary called
`campaign_headline()` — and the comment above the `<h2>` claimed both came
from that function. They agreed only by luck, and parted company the instant
`campaign_headline()` learned the word "finished": folded campaigns said it,
open ones (which is what the Completed tab renders) went on saying
"publishing on schedule". The heading calls the function now.

**Hiding a button is not refusing an action.** A stale tab still holds the URL
and the nonce, so `IE_Publisher::pause()` and `::resume()` return
`WP_Error('ie_campaign_finished')` for a finished campaign. Resume matters as
much as pause: resuming a **cancelled** campaign would set it back to `active`
with slots naming posts that were binned — off the Completed tab, onto the
running tab for ever, reporting itself active to the server.

Remove is deliberately still offered. It is the one action that still means
something once a campaign is over, and a guard that took it too would leave no
way to clear the record.

### Two harness faults this turned up

**`IE_Campaigns`'s live-post cache leaked between tests.** `$live_post_ids` is
a static, filled on first use and correct for the rest of a request — but a
suite is one process. A fixture introducing post ids the previous test never
mentioned had every one of them reported deleted, so a campaign with four live
posts rendered *"1 of 4 scheduled, 1 live, 3 posts deleted"* and the failure
read exactly like a bug in the code under test. Tests were calling
`forget_post_cache()` by hand, which works right up to the first one that
forgets. `render()` calls it now: **one render is one request.**

**`test-orphan-links.php`'s `WP_Error` stub threw the message away** and
returned the literal string `'error'` for every failure. Two different guards
in the same function are indistinguishable to a stub like that — the sixth
instance of *a stub that cannot express the failure cannot detect it*.

Suites: deleted-posts 34, topic-merge 9, admin-tabs 60, orphan-links 57 —
**160**, all green under PHP 8.4.

## Every campaign was a draft — 29 September 2026

The day's centrepiece, and the shape of it is worth more than the fix.

**The symptom.** Campaign status = Completed on the blog report returned
nothing. Ever. On an account with twelve posts, all twelve live, both
campaigns finished weeks ago.

**The chain, from the bottom.**

`settleFinished()` only promotes a campaign whose status is `active`.
Nothing was ever `active`. Not one row. Because `utils/blogGenerator.js`, at
the end of a successful plan — *after charging the customer* — did this:

```js
// what it was
const anythingLive = (campaign.slots || []).some(s => s.status === 'ready' || …);
```

`campaign` is the document loaded at the top of the function, before any slot
was written. `markSlotReady()` is a **static `findOneAndUpdate` on the
collection** — it updates Mongo and does not touch that in-memory object. So
`anythingLive` read a list of `pending` slots, came back false, and every
campaign in the system was set back to `draft` the moment it was paid for.

The fix is three lines and re-reads the document:

```js
const fresh = await BlogCampaign.findById(campaign._id).select('slots').lean();
const anythingLive = ((fresh && fresh.slots) || []).some(
  s => s.status === 'ready' || s.status === 'scheduled' || s.status === 'published');
```

**A stale in-memory document is not a cache. It is a different answer to the
same question.** If a static writes to the collection, nothing you were
holding before that write knows about it.

**Why one fix was not enough.** The completion check inside
`/api/blog/published` carried the *same* `=== 'active'` condition, so it had
never fired either. Widening `settleFinished()` to
`{ $in: ['active', 'writing', 'draft'] }` fixed both — but only for campaigns
that would be swept in future. The twelve posts already live needed a third
fix (below), and it took all three before the report said
"2 campaigns · 12 posts · 12 confirmed live".

**How it was actually found.** Not by reading code. Two guesses were wrong
before Edwin supplied the server log — `{"statuses":0,"finished":0}` — and the
CSV export, which had `campaign_status: draft` on **every single row**. That
column is what turned a hunt into a diagnosis. The same lesson as the licence
bug the day before: *ask for the data before theorising twice.*

### A gate that guards a payload must be computed from that payload

`campaign_report_due()` in `class-ie-campaigns.php` decided whether the sweep
had anything new to say by comparing a fingerprint of campaign **ids** against
the one last sent. But the payload had grown to carry `{id, status}` pairs.
So a campaign that changed from active to paused produced an identical
fingerprint, the gate said "nothing new", and the pause never reached Three
Comets. Nothing logged, nothing failed.

The fingerprint now builds `'id:status'` strings — unique, sorted — so it is
derived from exactly the bytes it is gating. Shipped as plugin **0.9.2**.

**Whenever a "has anything changed?" check sits in front of a send, check that
it is hashing the thing being sent, not an older, smaller version of it.**

### A truth you can derive from your own data should never wait on someone else's news

Even with the gate fixed, the twelve already-published posts stayed
`draft` — correctly, because the plugin had nothing new to report and the
sweep stayed quiet. The settle only ever ran on the back of an inbound call.

But "every slot in this campaign is published, therefore the campaign is
completed" is a statement about rows Three Comets already owns. It needs
nobody's permission. So the report page now read-repairs on load:

```js
await BlogCampaign.settleFinishedForUser(req.user._id);
```

before `rowsFor()`. Opening the report fixes the report.

**Events need sweeps behind them — this is now the fifth instance** (deleted
posts, removed campaigns, `/api/blog/published`, pause/cancel status, and the
settle). The pattern is settled enough to assume: any state that arrives by
notification needs a second path that derives it.

## Remove means remove — 29 September 2026

Edwin's call, and it changed the feature: *"removing a campaign should remove
even the articles belonging to the campaign that got published. The user will
have to start over."*

Before this, Remove deleted the campaign record and left the posts standing —
which is why the report had to invent a whole vocabulary for "posts whose
campaign is gone". Now `remove_campaign()` trashes the lot, and the order is
load-bearing:

    trash the posts
      → flush_deleted_reports()      (tell the server while the records exist)
        → IE_Api::removed()
          → IE_Campaigns::delete()   (only now destroy the local record)

Reverse any two of those and the server is told about a campaign whose posts
it cannot name, or is never told at all.

**The confirmation is two dialogs, not a checkbox.** Edwin rejected the
opt-in ("also move 4 published articles to Trash") for a specific reason: a
box the user does not tick leaves the articles behind, which is the outcome
the redesign existed to remove. So:

1. *Remove "Water Softener Installation"? This moves 4 published articles and
   8 drafts to Trash. You can restore them from Trash for 30 days.*
2. *Are you sure you want to send 4 published articles and 8 drafts to Trash?*

`onclick="return confirm('…') && confirm('…')"`. Two suites assert there are
**two**, and that the singular reads properly.

Also his: **"paused", not "stopped"**, everywhere in the UI. And a campaign
that is paused and then has its drafts deleted is closed out as
**`cancelled`**, not `completed` — `abandon_remaining()` sets that and clears
`paused_at`, so the report can say *Was cancelled* rather than pretending the
run finished.

`applyReportedStatuses()` accepts `active`, `paused`, `cancelled` from a site.
It will **not** accept `completed` — that is Three Comets' conclusion to draw,
from slots it can count, not a site's claim.

### Removal is a DATE, not a status

`removedAt`, never `status: 'removed'`. This is the reason "completed, then
deleted from WordPress in October" and "cancelled halfway, then deleted in
October" stay tellable apart. `campaignStatusOf()` is therefore deliberately
**blind to `removedAt`**, and the Removed option in the filter is handled as a
separate clause in `keep()`.

The cost is one odd-looking branch. The payoff is that Campaign status
"Completed" + Post state "Campaign removed" composes into a question no single
merged dropdown could ask. Do not "tidy" this by folding removal into the
status list.

### The dead placeholder, and why it never showed up

A post published in March cannot link to one publishing in June, so it carries
`<span data-il-link="slot-3">phrase</span>` and `IE_Links::activate()` swaps it
for an `<a href>` when slot 3 goes live. **If slot 3 never goes live, that span
renders as ordinary prose.** No broken link, no 404, nothing in any log. The
only symptom is a link you were paying for that does not exist.

`on_transition()` used to `return` when the campaign record was missing, so a
removed campaign's later publish orphaned every placeholder pointing at it.
Now it falls back to a `_ie_campaign` meta query (`MAX_ORPHAN_SIBLINGS = 100`).
`repair_links()` (`MAX_REPAIR_POSTS = 200`) is the catch-up pass for posts
already stranded.

**Repair ran clean on Edwin's seven removed campaigns, and that was correct,
not a failure.** All seven were removed on 28 September, after their posts had
published between 3 and 20 September — every swap had already happened. A
"Nothing to repair" result is only meaningful once you can say why.

## The blog report grew a second tab — 29 September 2026

`routes/blogReportRoute.js`, ~83 tests, plus `utils/blog/reportFilters.js` for
the pure parts.

- **Two tabs**, `campaigns` (default) and `posts`, riding in the URL so a
  bookmark opens where it was sent from.
- **Campaigns are grouped by `row.campaignId`, not name+site.** Three of
  Edwin's campaigns share a name on one site — re-planning a money page does
  it — and grouping by name showed "4 removed" beside "6 removed campaigns"
  on the same line. One id, one row, one source for the count.
- **A post state asked from the campaigns tab switches to the posts tab.**
  Choosing "Deleted from site" and pressing Filter used to change the numbers
  in a table of campaigns and nothing else, which looks exactly like a button
  that did nothing. Nobody picks a post state wanting a list of campaigns.
- **Campaign status filter**: Any / In progress / Paused / Completed /
  Cancelled / Removed.
- **Check posts** button per campaign row, linking by `campaignId`.
- LIVE column shows `—`, not `0`, for a removed campaign. *Unknown is not
  zero* — "0" beside "12 posts" is a worse lie than the caution it was
  guarding.

**The empty state twice ate the page.** `if (!rows.length)` served the
brand-new-account message for *any* zero-row result, so a filter matching
nothing removed the filter bar that set it — leaving no way back except the
browser's Back button. Split on `anyFilter(f)`. Then the tabs were added and
it happened again, because they were inside the same branch. **An empty result
and an empty account are different pages.**

Related, same shape: **dropdowns built from the filtered rows** emptied
themselves at exactly the moment they were needed. They are built from all
campaigns and sites now.

**"Links to" was blank on every row this report had ever produced.**
`pageName()` read `targetPage.title` — which is not in the schema. It reads
`title || keyword || ''` now. A field name that is never checked against the
model is a silent blank, not an error.

## Fifty campaigns in the plugin — 29 September 2026

`class-ie-admin.php`, `const GROUP_FROM = 4;`

Below four campaigns, nothing changes — open cards, as before. At or above,
`by_money_page()` groups them **by URL, not title** (two money pages can share
a title), each campaign folds into
`<details class="ie-campaign-fold" data-ie-search="…">`, and
`render_campaign_filter()` adds a client-side box that hides non-matching rows
*and* the group headings that empty out. "Coming up" is untouched — it does
not grow with campaign count.

`test-admin-tabs.php` was brought back from the dead first (it had drifted to
6 passing / 23 failing) because it is the only harness that can actually
RENDER this file. Reworking a screen with no net under it was the thing to
avoid.

## Four test-harness lessons, all paid for on one day — 29 September 2026

**1. A stub that cannot express the failure cannot detect it.** Six times:
`get_posts` ignoring `post_status`; `updateOne` requiring `site`; no `$in`
match on status; `removedAt` dropped in the `_id.$in` branch;
`campaigns_present` `strval`-ing an array into the string `"Array"`;
`settleFinishedForUser` missing from the model stub entirely. Every one of
these made a test pass while the real thing was broken. **When a test passes
first time on a bug you have not fixed yet, suspect the stub.**

**2. Counting a string that appears in more than one place.** Four times:
the card counter counted labels (which then also appeared in the dialog, so it
reported double); `ie-campaign-fold` appears in the JS as well as the markup;
`text-danger` is on the removal date as well as the status; campaign labels
appear in dropdowns as well as rows. Anchor the count on something that
appears exactly once per thing — `action=ie_delete_campaign`, for instance.

**3. "The two counts agree" is not an assertion.** Both can be wrong
together, and were.

**4. PHP 8 `TypeError` is an `Error`, not an `Exception`.** The harness caught
`Exception`, so one crashing test killed the whole run and printed no summary
at all — which on a fast scroll reads exactly like a pass. Catch `Throwable`.

## Small things worth not rediscovering — 29 September 2026

**`esc_js()` does not escape `<` or `>`.** A campaign label containing a
`<script>` tag reached an `onclick` intact. `wp_strip_all_tags()` before
`esc_js()`.

**Contrast is computed, not eyeballed.** Edwin: *"Is this the actual
outline-success color or did you add a different color? It looks like disabled
color."* Bootstrap's `#198754` on the app's `#082d5b` is **3.02:1** — it
genuinely is too dark, and the eye was right. `.btn-outline-success` is
overridden in `utils/appHeader.js` to `#5ddc95`, which every logged-in page
inherits.

**Anchor mixes, because these get confused.** Two different systems:

| | mix |
|---|---|
| Blog campaigns (`utils/blog/anchors.js`) | exact 30 / semantic 40 / descriptive 20 / **branded 10** |
| Site generator (`utils/homeAnchorPool.js`) | exact 40 / semantic 40 / descriptive 20, **naked 0%** |

The naked URL Edwin found on emergencyplumberaustin.net is **old output, not
a live bug**. The rule it came from was deliberate and is documented in the
code it replaced: *1–2 pages → every page uses the naked URL; 3–10 → the first
uses the business name, the rest naked; 11+ → the first two.*
`buildRankFastLinks.js` was rewritten on **19 September**; anything generated
before that keeps its naked URLs, because static HTML does not fix itself.

**Plugin 0.10.0 is live.** All four PHP suites pass in a PHP 8.4 container:
`test-deleted-posts.php` 34, `test-topic-merge.php` 9, `test-admin-tabs.php`
52, `test-orphan-links.php` 52 — 147 in all.

## One licence, two sites — 27–28 September 2026

The most expensive bug in this system so far, and it had been running for
eight days before anyone looked at a log.

**What it did.** A licence key was pasted into a second WordPress. Activation
mints a fresh secret on every call, so the second site worked immediately and
the first one died — every request refused, for ever, with `Not authorised`
and nothing else. The first site did not fail loudly. It failed invisibly:
twelve "this post went live" callbacks rejected, the server's record quietly
drifting from the site's, and a blog report claiming **26 published posts for
a site carrying 12**.

**How it was found.** Not by reasoning. By this:

```
ssh ubuntu@15.204.123.104 "grep -h 'blog.auth' /home/ubuntu/app/logs/app.log | tail -20"
```

`log.security` goes through pino to `logs/app.log`, **not** to pm2's stdout.
`pm2 logs | grep blog.auth` returns nothing and looks like "no failures".

One `badSignature` per day, on the exact days posts published, on
`/api/blog/published`. That is the whole diagnosis, and it was sitting there
the entire time.

**Do not grep for `reason`.** The OpenAI usage logs contain
`reasoning_tokens`, which drowns the signal. Ask for `blog.auth` instead.

### The order of checks in requireSite is evidence

Worth knowing, because it settled a question nothing else could:

1. headers present → 2. site id shape → 3. timestamp → 4. clock skew →
5. site exists → 6. **status is active** → 7. lockout → 8. **signature** →
9. **site URL matches**

A `site-revoked` refusal happens at step 6 and never reaches step 8. So a
`badSignature` in the log **proves the site is active**. That is how the
hilltophomeloans/roofingamerica muddle was untangled: the failing site id had
to be the active row, whatever the label said.

### siteUrl described a guard that did not exist

`models/BlogSite.js` had said, since the day it was written:

> Compared on every subsequent request: a signature valid for site A must not
> authorise work against site B, even with the same licence key.

`middleware/requireSite.js` never compared it. A comment describing a
protection that does not exist is worse than no comment, because everybody who
reads it stops looking.

**`siteUrl` was written ONCE, at activation** (`routes/blogApiRoute.js`), and
never checked again. So the row's label is a snapshot of whichever install
activated last — which is why a row full of plumbing campaigns from
roofingamerica.xyz was titled hilltophomeloans.net.

### Cloning is the easy way to hit this

You do not have to type the key. The site id and signing secret live in
`wp_options`, so **duplicating a WordPress carries them**. Staging copies,
backup restores onto a new domain, "let me clone this site as a template" —
all of them silently produce two installs sharing one identity, and the one
that activates last wins.

### The fix, in plugin 0.7.0

- `X-IL-Site-Url` on every request. The server compares it to the registered
  domain and refuses a mismatch with **409**, naming the other site.
- **Checked AFTER the signature.** That message is information; only a caller
  already holding the secret may have it. Before the signature, it would be a
  way to ask which domain any site id belongs to.
- **A missing header is not a mismatch.** Plugins older than 0.7.0 send none,
  and refusing them would break every existing customer on upgrade day. A fix
  that is worse than the bug is not a fix.
- Activation refuses to move a licence off a live site without an explicit
  `moveSite` flag — the "this licence is moving from another site" tick box.
  The refusal names the site that would be disconnected, so the box is never
  the first anyone hears of it.
- `Not authorised` is replaced, **in the plugin**, with what to do about it.
  The server stays vague on purpose; the plugin knows it is connected and is
  not a stranger.

### Four refusals were writing no log line at all

`site-revoked`, `missing-headers`, `bad-site-id` and `bad-timestamp` logged
nothing. The single likeliest support call — "my licence was revoked and
nothing works" — left no trace anywhere.

The logging now lives inside `deny()` itself, once, rather than at each call
site where it can be and repeatedly was forgotten.

**Reconnecting does NOT orphan campaigns.** I got this wrong and said the
opposite first. `findByLicenceKey()` returns the **existing** row and replaces
only the secret; `site._id` never changes, so every campaign stays attached.
Re-pasting the key is safe, and it also rewrites `siteUrl` from what the
plugin reports, which fixes a wrong label at the same time.

## Events need sweeps behind them — 27–28 September 2026

The pattern that came up three times in one session, each time as a separate
bug with the same shape.

**An event fires once and nothing retries it. One lost call is permanent.**

| The event | What was lost | The sweep that fixes it |
|---|---|---|
| a post is deleted | nothing was ever sent | reconcile which slots are missing |
| a campaign is removed | only since 0.4.4 | reconcile which campaigns the site has |
| `/api/blog/published` | one bad week = 12 posts stuck "scheduled" | reconcile which slots are live |

### A reconciliation is not a retry

The call says **"these and only these"**, not "here is one more". That shape
is what lets a post restored from the trash lose its Deleted mark. An
events-only design makes deletion a one-way door: trash a post by accident,
restore it thirty seconds later, and the billing record carries the mark for
ever.

A record that can only ever get worse is not a record of anything.

### An empty list is the one message that can destroy a record

A plugin whose options have been lost — partial restore, botched migration,
fresh install on an old domain — reports **zero campaigns**, which is
indistinguishable from a site that has genuinely removed every one.

The second case is already covered, because each of those removals fires its
own callback as it happens. **So the ambiguous message is the one to
swallow.** `campaign_report_due()` returns `null` rather than an empty array
to say "nothing to report", and the route refuses an empty list as well.

### The other guards worth keeping

- **A 30-minute grace window** on `markMissingRemoved`. A campaign is created
  on the server during `/plan` and stored by the plugin when it reads the
  response; in between it exists on one side only. A sweep landing in that
  window would mark a campaign removed on the day it was born.
- **A slot cannot be both live and missing.** If the post is gone, "it
  published" is stale news about something that no longer exists.
- **The date comes from what the server already knows** (`scheduledFor`, then
  `publishAt`), never from the plugin. A WordPress site reports local time in
  its own timezone; our own stored value cannot be wrong by a timezone.
- **Report only when the set CHANGES.** Otherwise a site with one deleted post
  makes an HTTP call every hour for the rest of its life about news the server
  already has.
- **Mark as sent only on success.** One unreachable minute must not become
  permanent silence about a post that really is gone.

### One call per request, not one per post

The delete hooks fire once per post. Bulk-deleting twelve posts fired twelve
separate HTTP calls, back to back, each with a twenty-second timeout, while
the owner's browser waited on all of them. Bulk delete is exactly how someone
clears out a campaign's posts — the common case, not the unlucky one.

The hooks now only note which campaigns are affected; one reconciliation per
campaign goes out at `shutdown`.

**Shutdown also makes the answer honest.** `before_delete_post` fires BEFORE
WordPress does the work — the row is still in the database, and at
`wp_trash_post` the status has not changed yet. Asking "is this post missing?"
there gets "no" about a post that is about to vanish. By shutdown the deed is
done and the site can simply be asked.

### WP-Cron does not reach a finished site

The sweep rides on WP-Cron, which fires on page loads, not on a clock. The
server pings sites with work in flight, and those pings run it for free — but
`findWork()` only returns campaigns that are `writing`/`active` with ready or
overdue slots. **A site whose campaigns have all finished is never pinged.**

That is precisely the site where deletions happen: posts get tidied up months
after a campaign ends. Hence the **Check for deleted posts** button.

## Source greps have now missed four real bugs — 28 September 2026

> **The count is out of date; this is the ledger, so leave the entry as
> written and read it with the later ones.** 4 October added two more: a
> string-searching PHP test that passed on the backtick bug `php -l` caught
> at once, and `grep -c "charAt( SLUG_MAX )"` — PHP spacing against a
> JavaScript file, returning a 0 that was indistinguishable from absent.
> 5 October added a seventh, in the other direction: a grep for
> `IE_Settings::business()` matches the comments explaining why it was
> removed. **The fix is `token_get_all()`, not a cleverer pattern.**

Add this one to the pile, because it is the worst of the four:

```php
test( 'A TRASHED POST COUNTS AS GONE', function () {
    ok( strpos( $source, "'trash'" ) !== false, ... );
} );
```

The docblock above `post_missing()` said **"TRASHED COUNTS AS GONE"**. The code
asked WordPress for trashed posts, found them, and called them alive. And the
test named after the rule asserted that the string `'trash'` **appeared in the
source** — which is the broken behaviour.

**It passed for weeks by confirming the exact bug its own name forbids.**

The stub could not model post statuses, so behaviour could not be asked about,
so somebody grepped instead. The stub now honours `post_status`, and the test
asks the question directly.

**The running total: four bugs have passed source-grep tests in this codebase.**
`php -l`, `node --check` and real-data tests caught all four.

### And a test can break in the other direction

`test-page-titles.js` has a rule that route files must never spell out the
product name — one constant, not fourteen copies. Its comment says why: *"a
route that spells the name out passes every other test in this file and
quietly survives the next rename."*

During a rename, I typed `"Three Comets Blog Generator"` straight into
`routes/blogSitesRoute.js` and the deploy refused. The test was right and I was
wrong. The plugin's display name is now read from its own `Plugin Name:`
header, the way the version already was.

### Mutation testing found three things this session

- A mutation that **silently failed to apply** (a perl regex that did not
  match tabs) looked exactly like a passing test. Now every mutation asserts
  its anchor was found before rewriting. **An unproven test is worse than no
  test.**
- A stub that compared `query.user` unconditionally meant removing the
  ownership guard made the stub match nothing and fail the *wrong* tests. A
  field the query does not mention must not be filtered on — that is how Mongo
  behaves, and the only way a stub can detect a guard being removed.
- Three mutations passed before one failed, on the "older plugins still work"
  case, because it is guarded twice. Both guards had to go before the test
  noticed.

## The plugin, 0.4.2 → 0.8.0 — 27–28 September 2026

| | |
|---|---|
| 0.4.2 | "Waiting for you" → "Campaigns needing approval" |
| 0.4.3 | notices a deleted post, greys the row, stops the false Overdue alarm |
| 0.4.4 | tells the server when a campaign is removed |
| 0.4.5 | no "Publish early" on a deleted row — link **and** handler |
| 0.5.0 | reports deleted posts to the server at all |
| 0.5.1 | one call per request; the Check for deleted posts button |
| 0.6.0 | reports which campaigns the site still has |
| 0.7.0 | one licence, one site — enforced |
| 0.7.1 | reports which posts are live |
| 0.7.2 | renamed to Three Comets Blog Generator |
| 0.7.3 | sidebar says "Three Comets" |
| 0.8.0 | the topic button adds instead of replacing |

### wp_update_post returns 0, not a WP_Error

For a missing post id it answers `0`. So `is_wp_error()` waves it through and
the handler **reports success** for a post that does not exist. 0.4.3 fixed the
state pill and left the action column alone, so six dead rows each kept a
working "Publish early".

### get_edit_post_link returns null for a missing post

`esc_url( null )` is `''`, so the row renders `<a href="">`, which reloads the
same page. Somebody clicking it learns nothing at all — worse than it plainly
not being clickable.

### "Overdue" is the WP-Cron alarm

A deleted post raising it sends people after a scheduler that is working
perfectly. Deleted must be checked **before** the stored status in every
branch, because the stored status is exactly what stops being true.

### What renaming a plugin may and may not touch

Display name, menu label, download filename: free.

**Never rename:**

- **the folder** — WordPress identifies a plugin by its directory. Rename
  `interlink-engine/` and the next upload installs a SECOND plugin beside the
  first: old one active, new one deactivated, no error anywhere. On a
  customer's site that reads as nothing happening.
- **`ie_campaigns` / `ie_settings`** — that is every campaign on the site.
- **the menu slug** — `page=interlink-engine` is in bookmarks and in the
  plugin's own redirects.
- **the text domain** — every `__()` names it.

A display name is cheap. An identifier is not, and the two are only ever
confused once.

### "Suggest different topics" replaced what was on screen

The word "different" was accurate and nobody read it that way. The obvious
move when you want twelve posts is to press it twice, and pressing it twice
left you with six — so the only route to a year of posts was to type all
fifty-two by hand, which is the work the button exists to avoid.

It now **adds**, asks for **12** (the server's ceiling in
`routes/blogTopicsRoute.js`; it was only ever asking for 6), reads topics from
the **form** so edits survive, refuses duplicates case-insensitively, and stops
at **52**. When it caps it keeps the EARLIER topics — those are the ones that
may already have been edited.

`IE_Admin::merge_topics()` is deliberately pure so
`wp-plugin/test-topic-merge.php` can test it without WordPress. The handler
around it needs nonces, transients and redirects, and the harness that could
render those has been broken for weeks.

## The blog report — 27–28 September 2026

`/blog-report` and `/blog-report.csv`, one row per slot across every site.

- **The page and the CSV share `rowsFor()`**, and a test enforces it. A report
  and its export disagreeing is the kind of thing nobody notices until a
  customer quotes one at you. **Any filtering must go inside `rowsFor()`.**
- **CSV injection guard:** a field starting with `= + - @` executes as a
  formula in Excel. These fields come from a customer's WordPress.
- **`EXCEL_BOM` is written as an escape, not the character.** A raw U+FEFF
  inside a string literal is invisible, and any editor or paste could drop it
  with nothing visible in the diff.
- **`deletedAt` is a DATE, not a status.** `status` is the record of what the
  slot DID — written, charged for, published — and all of that stays true
  after the post is deleted. "Published then deleted" and "never published"
  must never collapse into one value: the first was paid for and the second
  was not.
- **Deleted is checked before the stored status** in `slotPill()`, for the same
  reason as in the plugin.
- **The column-count test strips comments first.** It counts commas in source
  text, and prose is full of them — a comment inside the array failed a
  correct change, and could as easily have hidden a real mismatch.

**Still wrong, and known:** the headline counts posts under removed campaigns
as published. On roofingamerica that is 26 of 48 for a site carrying 12. The
split — `12 published · 36 under removed campaigns · 0 scheduled` — is
outstanding.

## Reading the answer back — 28 September 2026

`device_commit_files` returned `"written"` for a change to
`routes/blogReportRoute.js`. The change was not there. Something on the Mac
re-saved the file afterwards — most likely an editor writing a stale buffer.

**The receipt is not the outcome.** Stage the file again and grep it. It costs
one call and it is the difference between "I changed it" and "it is changed".

## Three wrong diagnoses before the data — 27 September 2026

The plugin was showing six overdue posts. In order, I claimed: WP-Cron had
stopped; the licence had been revoked; then finally the truth — **the posts had
been deleted**, which was Edwin's own first guess.

What settled it was not more reasoning. It was:

- Posts → All Posts: **12 items, all Published**, no drafts, no trash
- the campaign screens claiming **19**
- none of the overdue titles existing
- Water Softener's posts, scheduled 13–17 Sep, all published **19 Sep 02:06** —
  five in one minute, which is `publish_missed()` catching up, which means
  **WP-Cron works**

Campaign records live in `wp_options`, separate from the posts, and nothing
watched whether the post still existed.

**When a screen and a database disagree, stop theorising and go and count
something.**

## Server patched and rebooted — 24 September 2026

Twelve days of "needs a quiet moment" turned out to be twenty minutes. Write
down the recipe so the next one is not another twelve days.

**Look before touching.** The single question that matters is whether the app
comes back on its own:

```
ssh ubuntu@15.204.123.104 'apt list --upgradable 2>/dev/null | wc -l; \
  systemctl is-enabled pm2-ubuntu; systemctl is-enabled nginx; \
  systemctl is-enabled mongod 2>&1'
```

`pm2-ubuntu` must say **enabled** — that is the systemd unit that resurrects
pm2 after a reboot. Without it the box comes back and the site stays down
until somebody SSHes in. `mongod` says `not-found`, which is the right answer:
the database is Atlas, so a reboot cannot touch the data.

**The upgrade, with the flags that matter over SSH:**

```
ssh ubuntu@15.204.123.104 'sudo DEBIAN_FRONTEND=noninteractive apt-get update && \
  sudo DEBIAN_FRONTEND=noninteractive apt-get upgrade -y -o Dpkg::Options::="--force-confold"'
```

`keyboard-configuration` and `console-setup` throw a full-screen purple
config dialog when they feel like it, which on a remote box is a good way to
hang the session with the package system half-configured.
`DEBIAN_FRONTEND=noninteractive` suppresses it and `--force-confold` keeps the
existing config files instead of asking.

**Reading the output.** Two lines look alarming and are not:

- *"The following upgrades have been deferred due to phasing: apparmor
  libapparmor1"* — Ubuntu's staged rollout, not a failure. They arrive on
  their own in a few days.
- *"User sessions running outdated binaries: PM2 v7.0.3"* — the Node upgrade.
  The running process holds the old binary in memory until it restarts, which
  is what the reboot is for.

**Then reboot, wait a minute, and check all four things:**

```
curl -s -o /dev/null -w "site: %{http_code}\n" https://threecomets.com && \
  ssh ubuntu@15.204.123.104 'uname -r; node -v; pm2 list'
curl -s -o /dev/null -w "login: %{http_code}\n" https://threecomets.com/login
```

Verified on the night: kernel `6.8.0-142-generic`, node `v22.23.3`, webgen
online with **restart count 0** — a resurrect rather than a crash loop, which
is the difference the count tells you — root `302` to the login page, and
`/login` itself `200`. **Check `/login` and not just `/`.** A root that
redirects proves nginx is up; it does not prove the app is rendering anything.

31 packages, none of them nginx, no kernel package in the list (the pending
kernel had been installed earlier and was only waiting on the boot). Two
orphans, `libfwupd2` and `libgusb2`, are still there for `apt autoremove`
whenever somebody cares.

## Stripe went live — 24 September 2026

**The app takes real money.** Verified end to end: a $10.00 starter pack bought
with Edwin's own card, credited automatically, then refunded.

```
{"event":"billing.webhook.credited","userId":"6a85…","packId":"starter",
 "credits":1000,"amountCents":1000,"creditsAfter":9400,
 "stripeSessionId":"cs_live_…"}
```

**`cs_live_` is the proof, and it is the only proof worth trusting.** A test
and a live purchase look identical on screen — same Thank You page, same
balance going up. The session ID prefix is what separates them.

*The two variables, and only two.* `STRIPE_SECRET_KEY` and
`STRIPE_WEBHOOK_SECRET`. **Edwin sets both on the server himself; a live secret
key is never pasted into a session, committed, or written to a local file.**
`pm2 restart webgen` picks them up — `server.js` line 3 is
`require('dotenv').config()`.

**THE TRAP IS THE SECOND VARIABLE.** `STRIPE_WEBHOOK_SECRET` belongs to one
specific endpoint, and live mode has its own endpoint list — the test endpoint
does not carry over. Copy the test signing secret into live and checkout
succeeds while every webhook fails signature verification: Stripe shows the
payment as fine, the customer is charged, and credits are never granted,
quietly. `grep -c 'sk_test_' .env` returning `0` is the cheap check.

*Where things are in the dashboard now.* Stripe renamed two things and both
cost time:

- **Test mode is now "Sandboxes"**, in the account switcher at the top left —
  not a toggle at the top right.
- **Webhooks are now "event destinations"**, under Workbench → Webhooks. The
  creation flow offers **Select all**, which selects 260 events. Do not. This
  app acts on exactly one, `checkout.session.completed`, and ignores the rest;
  260 means hundreds of deliveries the server throws away, and Stripe can
  disable an endpoint that keeps erroring on things it does not handle.

Live endpoint: `https://threecomets.com/api/stripe-webhook`, one event,
destination `we_1UJJr3ApitC70jDG0RM8zQAx`.

*Two things that are NOT a problem, so nobody goes looking.*
`utils/creditPacks.js` passes inline `price_data` rather than stored price IDs,
so there are no test-mode products to recreate in live; and there is no
publishable key anywhere, because billing is a Checkout redirect and never
touches Stripe.js on the client.

**Checking the endpoint without spending money:**

```
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://threecomets.com/api/stripe-webhook
```

`400` is the right answer — the app rejecting an unsigned request, which proves
the route exists *and* that signature checking is on. `404` means the path is
wrong. This leaves a `billing.webhook.badSignature` line in the log, which is
expected and not an incident.

**`grep` over SSH buffers, and it looks exactly like a dead feature.**

```
ssh ubuntu@… 'tail -f logs/app.log | grep billing.webhook'   # prints nothing
ssh ubuntu@… 'tail -f logs/app.log | grep --line-buffered billing.webhook'
```

Without `--line-buffered`, grep holds its output because it is not writing to a
terminal. During the live test this printed nothing at all while the webhook
was in fact succeeding. When a live tail is silent, read the file directly
before concluding anything:

```
grep billing.webhook /home/ubuntu/app/logs/app.log | tail -20
```

## White text on light cards — 24 September

Both found by Edwin creating a fresh account and looking at it. Neither could
be seen from the admin account, which is the point.

**The blog card's small print was white on a light card.** `routes/authRoute.js`
— `class="text-white-50 small"` inside a `bg-secondary-subtle` card, so
"Works on any WordPress site..." rendered white on near-white. Now
`text-muted`, matching the site card's subtitle.

**IT ONLY RENDERS FOR SOMEBODY WITH NO WORDPRESS SITES.** The admin account has
sites connected, so that paragraph never appeared for it and the fault was
invisible to the only person who ever looked. A whole class of bug lives in
the branches a developer's own account never takes.

**The dashboard's loading curtain was pale with white text on it.** `#overlay`
— the full-screen layer behind "Building your WordPress theme... please wait",
shown by the two download buttons on a site card. It read
`background: rgba(228, 219, 219, 0.8)` with `color: #fff` and a
`.text-light` spinner: everything on it was invisible, so the page looked
frozen for the minute a build takes. Now `rgba(8, 45, 91, 0.9)` — the page's
own navy at 90%, so it reads as the app dimming itself.

**Not to be confused with the wizard's overlay**, `#loading-overlay` built in
`public/js/spinner.js`, which has always been `rgba(0,0,0,0.75)` and was never
the problem. Two overlays, two files, one of them fine.

**A comment that contradicted its own code** sat four lines below the first
fix: "text-white is required" above a line saying `text-dark`. Corrected. The
reason is the mirror image of what it claimed — the card is light on a navy
`<body class="text-white">`, so without an explicit colour the contents
inherit white and vanish.

**A COMMIT THAT REPORTED SUCCESS AND DID NOT HAPPEN.** The overlay fix was
written to Edwin's Mac, the write returned `written` with nothing rejected,
and the file on disk was unchanged — so the deploy that followed carried the
first fix and not the second. It was caught by grepping the SERVER, which
returned 0, and then the Mac, which returned 0 as well. Writing a file is not
evidence that the file changed: check the size or grep the content back,
especially when writing the same file twice in a row.

## The password eye and the phone — 24 September

Found by looking at one screenshot of the log-in page.

**`login.html` and `signup.html` had no viewport meta tag.** Every other page
in the app has one. Without it a phone lays the page out at about 980px and
scales it down, so the form arrives too small to read and has to be
pinch-zoomed before it can be typed into. **Bootstrap's responsive grid does
nothing whatever until that tag is present** — the `col-md-4` on those forms
was decorative. That one tag is the whole of "is this page responsive".

**`public/js/passwordToggle.js` builds the show/hide button rather than the
markup carrying it.** There are six password fields across four pages: log in,
sign up, and the two spellings of the reset form, each with "New password" and
"Confirm new password". Hand-written markup would be the same input-group six
times and a seventh field next year silently without one. The script finds
them instead: a page gets the behaviour by loading the script, a field gets it
by existing. Three `<script>` tags — the two views and the reset shell, which
also covers "check your email" and "link expired" (it does nothing when there
is no password field).

**`type="button"`. NOT OPTIONAL.** A `<button>` inside a `<form>` with no type
attribute defaults to SUBMIT — the eye would have posted the login form on the
first click, before the password was finished. It would have looked like the
site logging you out.

**No JavaScript means an ordinary password field, not a dead control.** The
markup is untouched, so the form submits exactly as before and the button is
the only thing that does not appear. Nobody is locked out of their account
because a script failed to load.

**The caret goes back where it was.** Changing an input's type sends it to the
end in every browser. Somebody who typed eight characters, spotted a typo in
the third and pressed the eye should not then have to find their place again.

**Inline SVG, no icon font.** These pages load Bootstrap's CSS and nothing
else. One glyph is not worth a second network round trip on the page somebody
is trying to log in from.

**`test-auth-pages.js` RUNS the script instead of only reading it.** The first
twelve tests are regexes over source, which is the kind this file has been
burned by — one asserted the word "total" appeared in a function and passed
happily after the total was deleted from the output. So eight more run the
real script against a hand-written DOM stub: click the button, check the type
flipped, check the caret came back, load the script twice and check there is
still one eye. **No jsdom** — a dependency behind a deploy is the failure
`deploy.sh` opens with a warning about. 20 tests, 13 mutations caught.

## Suggested location pages — 22 September

The other half of the suggestion work. Same panel, same budget-driven
pre-ticking, **completely different engine.**

### It asks no model, and that is the whole point

A model asked for the towns near Leander answers confidently and wrongly:
places a hundred miles off, places in the next state, places that do not
exist. The errors are the dangerous kind — plausible names nobody thinks to
check, that become pages for a service area the business does not cover.
Edwin's own screenshot made the case: a location page for Dallas on a site for
a Round Rock business, 190 miles.

So `utils/nearbyPlaces.js` reads a gazetteer and does trigonometry. No tokens,
no rate limit, no network, same answer every time.

**The data is `all-the-cities`** — the GeoNames cities1000 export, every
populated place with 1,000+ people, with coordinates, population and state.
16,677 US places after filtering. **The package is MIT; the DATA is GeoNames
under CC BY 4.0 and wants attribution.**

That credit is **under the suggestion panel on step 7**, appearing with the
first list. Not a footer: a line where the data is used is seen by whoever is
looking at the towns, and a footer credit is the version that satisfies the
licence without satisfying the point of it. It stays hidden until a list
exists, because crediting a dataset on a screen that has not used it is noise.

It goes on the app, NOT on the generated sites. Those come out with a few town
names in them, and a place name is a fact rather than somebody's dataset — the
dataset is what the wizard uses.

### What is and is not a town

Feature codes PPL, PPLA, PPLA2, PPLA3, PPLC. Left out: **PPLX, which is a
district inside a city.** A page for a district of Austin is a different play
from one for a suburb, and mixing them makes the choice harder rather than
richer. The test fixture for this is Bel Air, MD, whose nearest populated
place is *North Bel Air* — with the filter gone it becomes suggestion number
one, a location page for part of the town the home page already covers.

**No population floor beyond the dataset's own 1,000.** Small nearby towns are
often the best targets — low competition, real searches. What makes a place a
bad target is nobody searching for it, which population only roughly predicts.
So the list shows **distance and population on every row** and lets the
customer judge; that call is theirs.

### Ordered by distance, not by size

The nearest town is the one the business most plausibly serves. Sorting by
population would put the big city first and the actual neighbours below the
fold.

`DEFAULT_RADIUS_MILES = 60`, which only ever bites in the country: a suburban
business fills its twenty long before reaching it, and Alpine, Texas has three
towns inside it — which is the honest answer, not a reason to pad the list.

### Pressing again is free, so there is no two-press cap

The service suggester caps at two because each press is a model call. This one
is a sort. The page sends back every town it has already **shown**, so the
next press returns the next nearest ones.

**`shown` and `existing` are different lists and must stay that way.** Rows on
the form (`existing`) are excluded AND counted against the balance, because
each is 100 credits committed. Towns merely displayed (`shown`) are excluded
from the results only — an unticked box has bought nothing.

### The rows belong to another file

`locationPages.js` owns `addLocationInput()` and the delete button, and it
listens on `document`. So the panel tags its rows and listens in the **CAPTURE
phase** — the same trick the location credit gate uses, and for the same
reason: to run before a handler in a file this one does not own, while the row
still exists to be read.

Turning the toggle off empties the list, so that handler unticks everything
too.

### Four things mutation testing found here

- **The Austin–Dallas distance test proved nothing.** Flat trigonometry on
  radians gets a north-south pair right to within a few miles. The cos(lat)
  term only shows up east-west: Seattle to Spokane is 228 miles and comes out
  at 338 without it. The fixture is that pair now.
- **Three guards in `findPlace` were dead.** Stripping full stops, checking
  the state code was two characters, checking it was non-empty — the catch-all
  regex and the state filter already did all of it. Removed rather than
  documented.
- **A test slice found the wrong handler.** Two `button.addEventListener`
  click handlers exist now; the service suite's assertions were reading the
  locations one. They are scoped to their function.
- **`affordableLocationPages` is untestable until the prices diverge.**
  SERVICE_PAGE and LOCATION_PAGE are both 100, so swapping one for the other
  changes no answer. Documented in place rather than papered over.

## The draft after a trip to buy credits — 21 September

Someone runs out of credits mid-form, buys more, and comes back. Two gaps,
both there since the draft was built, both found while checking that the step
split had not broken it.

### It landed them on step 1

The draft saved the answers but not the step, so they clicked Next through
everything to get back.

**It cannot simply return them to where they were, because THE LOGO CANNOT BE
RESTORED.** Browsers do not let JavaScript set a file input's value. Dropping
somebody back on the service pages would mean a refusal at submit for a field
three steps behind them, with no hint of which one.

So `draftResumeStep()` returns the LOGO step, or wherever they were if that is
earlier — everything before it is already filled in, the logo is the one thing
that has to be done again, and it is the last point from which the rest of the
wizard still makes sense. Six clicks becomes three. The restore notice says so
plainly, because landing on a screen asking for a file you thought you had
chosen otherwise reads as the form having lost it.

**`Math.min(was, STEP.LOGO)` is the whole upper bound.** An `was >= steps.length`
check was there too; mutation testing showed it changed no outcome, because the
floor already caps anything past the logo step. Removed rather than documented.

**Start Over still goes to step 1.** It shares the job of choosing a step and
must not follow this to the logo: starting over means starting over.

### The suggestion lists were not saved

`suggestionBatches` was not in the draft, so the ticked services came back as
rows with no tick boxes above them — the orphaned-row problem the Delete button
had, reached by a different route — and the two presses were silently handed
back. Saved now, with `suggestionsFor` beside it: without that, the lists are
cleared on arrival because the business type they were for looks like it
changed.

## Locations are their own step — 21 September

Service pages and locations shared step 6. With the suggestion panel above the
rows it read as a wall, so locations became **step 7**.

**The step numbers do NOT differ by site mode.** An earlier note in this file
said they did; that was wrong. `stepNumber()` is `step + 1`, `go()` skips
nothing, and all three modes walk the same list — which is why the split was
mostly mechanical.

### The rule the whole split rests on

**Every path out of a step writes that step's values into `state`, in both
directions.** `savePages()` and `saveLocations()` exist for that and are called
from Back as well as from Next.

It matters because `currentPageNames()` and `currentLocationNames()` read the
DOM first and fall back to `state`. While both lists shared a screen the
fallback was a safety net. Now that only one is ever on screen, **it is the
only source the other has** — and three things depend on it: the credit quote,
the service-suggestion call, and the draft saved on the way to buy credits.

`savePages()` returns early when the rows are not on screen. Without that it
would read an empty NodeList and write it to `state.pages`, erasing the work in
exactly the situation it exists to protect.

### The parts that had to travel, not just the markup

- **The location credit gate.** It intercepts `#addLocationBtn` in the CAPTURE
  phase because the real handler lives in `locationPages.js`. Left behind it
  would never fire and locations could be added past the balance in silence.
- **The submit-time guards.** A duplicate city or an empty list used to call
  `go(STEP.PAGES)`; they now go to `STEP.LOCATIONS`. Otherwise someone lands on
  the service pages reading a complaint about a city they cannot see.
- **The review card's locations row** and **Back from review**, both repointed.
- **The hidden-mirror block**, which moved with the submit handler. Each list is
  mirrored only when its inputs are NOT in the DOM — after the split that is
  always, so what used to be the exception is now the normal path.

## Suggested service pages — 21 September

**The problem was the typing, not the ideas.** A Rank Fast site wants twenty-odd
service pages and every one of them used to be a row somebody filled in by
hand. Most people stopped at five. The site they paid for came out smaller
than it should have been.

Pressing **Suggest services for me** on step 3 calls `/api/suggest-services`,
which asks the model for twenty names ordered by how commonly the trade is
actually hired for them, and returns them as tick boxes above the rows.
Ticking one calls the existing `addPageRow`, so nothing downstream changed.

**Twenty, and no more.** Past that a model stops naming services and starts
restating the ones it has already given. A longer list is a worse list.

### How many boxes come back ticked

`affordableServicePages()` in `utils/pricing.js`, from the SERVER's copy of the
balance. Edwin's worked example: 300 credits ticks exactly one box — 200 for
the website, 100 for the page.

It is **not** `(credits - 200) / 100`. The website base is owed once, rows
already on the form are already spoken for, and a location page costs the same
as a service page out of the same balance. It lives in `pricing.js` with
`quote()` for the reason that file exists at all: two places computing a price
are two prices, and they only have to disagree once.

**The balance is never read from the request body.** A client-supplied number
would let anyone tick twenty boxes from the console and arrive at `/generate`
owing credits they do not have. There is a test for this.

### What Edwin asked for, in his words

> "I want the list to show even if the user don't have the budget but if the
> user tick a checkbox or manually type service in the input to add services it
> should let the user know he doesn't have enough credit."

So the full list is always shown and every box is tickable. Ticking one past
the budget runs the same gate `+ Add page` runs — the credits modal, the saved
draft, the trip to buy credits and back. Nobody is told what they cannot have
before they have seen it.

### The list is filtered before anyone sees it

Every name becomes a page somebody PAYS 100 credits for, with a URL, a title
and an `<h1>`. `cleanServices()` drops:

- **the business's own category.** "Plumbing Services" on a plumber's site
  competes with the home page for its own term — the cannibalisation this app
  exists to avoid, and a model offers it constantly. An exact-match ban list
  does NOT work here: the first version banned "Quality Service" and let
  "Quality Workmanship" straight through. The rule is subtractive instead —
  strip the empty words and see whether a job is left.
- **names that become the same FILE**, via the form's own `slugCollisions`.
- **names that merely mean the same thing**, via the form's own
  `similarServices`. Reused rather than reimplemented, so the suggestion list
  cannot contain a pair the very next screen would warn about.
- **anything already on the form.** The rows the customer has typed ride
  through both checks alongside the suggestions and are sliced off at the end,
  so a suggestion is never offered back to them and never displaces their own
  typing. They are also named in the prompt, which is cheaper than asking for
  extra and throwing the repeats away.

### The tick box and the row are one thing

Edwin, the day it shipped: unticking removes the row, but pressing **Delete**
on a suggested row left its box ticked over a row that no longer existed — and
there was no way back, because ticking an already-ticked box fires no event.

He offered two fixes: disable Delete on suggested rows, or tie the two
together. **Tied together.** Disabling Delete takes away a control that works,
in the one place everybody looks for it, and it traps anyone who EDITS a
suggested row — rename "Drain Cleaning" to "Drain Cleaning and Jetting" and the
only way to remove it is a box whose label no longer matches.

**They are linked by an id, not by the text in the field.** Each row carries
`data-suggested="<key>"` and each box `data-key="<key>"`, where the key is the
name lowercased and reduced to `[a-z0-9-]`. Matching on the text was the first
version and it breaks the moment somebody edits a row. It is also why the key
is normalised: it goes straight into an attribute selector.

A suggestion the customer has already typed **adopts their row** rather than
adding a second one, so from that point it behaves like any other pair.

### Two lists, and no third — 21 September

Pressing Suggest a second time used to REPLACE the panel, so the rows from the
first batch were left with no box above them: ticked services the customer
could no longer untick. Edwin found it the same day. A second batch is now
**appended below the first**, under "A few more:".

**Two batches, then the button stops.** Forty names is more than any business
has; past that somebody is browsing rather than building, and each press is a
model call that costs money and produces nothing. The rest get typed in, which
is what the form was always for.

**This cap is in the browser, so it is an interface decision, not a spending
control.** Anyone who can press the button can call the endpoint directly and
ignore it. The thing that binds is `suggestServicesLimiter`.

**Changing the business type gives the two presses back** and takes away the
rows those suggestions created, keeping anything typed by hand. Plumbing
services are wrong for an HVAC company and so are the rows they made.
`dropSuggestedRows` works off the STORED BATCHES, not off the rows' own tags:
this step is rebuilt from scratch every time it is shown, so the rows come back
from `state.pages` carrying no tag at all.

### A box is ticked because its row exists

Not because of the budget. The budget decides which rows get CREATED, once,
when a batch first arrives; after that the form is the truth.

That is one rule instead of two, and it fixes a bug the two-rule version had:
stepping away from the step and back re-ran "tick the first N", which put back
every row the customer had deliberately unticked. Only a `fresh` batch creates
rows — a restored one just reads the form.

### Why the hourly limit stayed at 15

It was going to drop to 6. With the two-press cap a site costs 2 calls, so 6 an
hour is three sites — and an agency building five in an afternoon would have
been told "too many requests". That is the best customer there is.

The cost difference between 6 and 15 is pennies; the cost of blocking a paying
customer mid-batch is not. **Asymmetric, so the number errs high.** A daily cap
is the right shape if one is ever needed, because it catches a script without
punishing a busy Tuesday — deferred until the logging below says whether any of
this matters.

### The rate-limit message never reached anyone

`express-rate-limit` sends a string message as plain text. The wizard reads the
reply with `res.json()`, which then throws, so it fell back to its own wording
and a rate-limited customer was told "Could not come up with service ideas just
now" — a broken feature rather than "you have used this a lot today".

`retryJson()` wraps the same sentence in `{ error }`. **Only the suggest
limiter uses it.** The blog ones still send text: the WordPress plugin already
handles what they send, and changing that belongs in a pass where the plugin
can be tested alongside.

### What a suggestion costs, measured rather than guessed

`suggestServices()` returns `usage` alongside the list and the route logs
`inputTokens` / `outputTokens` / `totalTokens`. The endpoint is not billed, so
this is the only record of what it costs to run — and the only honest basis for
deciding whether the limits above need tightening.

It is optional on purpose: a stubbed or injected client need not provide it,
and a missing usage block must never fail a call that otherwise worked.

### Two bugs mutation testing found here

**`parseModelJson` returns `{ok, data}`, not the data.** The code read
`parsed.services` off the wrapper, so every reply — valid or not — fell through
to the error branch. The test that should have caught it asserted a rejection
and got one, for the wrong reason. **A rejection test needs a companion
asserting the non-error path exists.**

**"Leave any word carrying a capital alone"** was meant for AC and HVAC. It
also meant a model returning `DRAIN CLEANING` put DRAIN CLEANING on the page.
Length is what separates an abbreviation from shouting; four letters is where
the two groups separate in this domain.

### Three mutations that survive on purpose

Recorded so nobody hunts them again:

- seeding the duplicate check with the form's rows — the slug check catches an
  exact repeat a few lines later with the same reason attached
- title-casing the exclusions before comparing — every comparison downstream
  is already case- and whitespace-insensitive
- the label passed to `parseModelJson` — it only names the file in a warning

The first two are deliberate belt-and-braces and are commented as such.

## Which pages get the header — 21 September

**Every signed-in page, and only those.** The header shows a credit balance
and a Logout button, so on a page reached WITHOUT a session
`currentUserInfo.js` calls `/api/me`, gets a 401 and renders **"Not logged
in"** into the chrome — worse than no header.

    HAS IT     formRoute          the generator
               authRoute          /dashboard
               jobRoute           /jobs/:id and its 404
               billingRoute       /buy-credits, /credits/success, /credits/cancelled
               adminRoute         /admin
               blogSitesRoute     /blog-sites
               exportWpThemeRoute /download-wp-theme
               pluginDownloadRoute  the "Download failed" page

    MUST NOT   passwordRoute      forgot / reset / resend-verification
               downloadZipRoute   no guard on the route
               renderAuthPage     login / signup
               authRoute /verify  reached from an email link, no session

`/verify` is the subtle one: it lives in authRoute.js next to /dashboard,
which DOES have the header, so a file-level check cannot tell them apart.

**TWO WAYS TO RENDER IT, and both are legitimate.**

Pages built inline call the three functions directly, because `res` is in
scope. Pages built through a `page({ title, body })` helper cannot —
`page()` never receives `res`, and the logout form needs
`res.locals.csrfField`. billingRoute, blogSitesRoute and exportWpThemeRoute
have twenty `page()` call sites between them, so instead:

    page()  writes  {{HEADER_ASSETS}} {{HEADER}} {{HEADER_SCRIPTS}}
    send()  calls   withAppHeader(spec.html, res)

One line changed per route file instead of twenty, and the token comes from
the one function that has it. Same placeholder names as form.html on purpose.

**A page that writes the placeholders but whose send() does not fill them
ships the literal text "{{HEADER}}" to the customer.** `test-app-header.js`
checks both halves are present together.

**Still duplicated, and worth doing next:** billingRoute, blogSitesRoute and
exportWpThemeRoute each carry their own near-identical `page()` and an
IDENTICAL `send()`. They differ only in the container width and in
exportWpThemeRoute's `<body>` lacking `text-white`. Extracting one shared
shell is the same move that was made for the header, and that `text-white`
difference is the one thing to resolve first.

## The header's navigation — 21 September

    [ THREE COMETS ]  Build a Website        [Credits] [Buy Credits] [person icon]
                                                                          |
                                                        scottaguirre@yahoo.com
                                                        ------------------
                                                        My Dashboard
                                                        Buy Credits
                                                        ------------------
                                                        Logout

**Left is navigation, right is account and actions.** Two changes made that
split possible, both Edwin's suggestions and both better than what was
proposed to him.

**"Build a Website", NOT "Generator" and NOT "Website Builder".** Generator is
the internal name for the tool. "Website Builder" is a NOUN that names a tool,
so on a button it reads as a label — and it is the category name, which Wix
and Squarespace also answer to. A button takes a VERB: it says what happens
when you press it. "Build" is also the first word of the logo's own strapline,
so the brand's verb and the app's primary action are the same word.

**A BUTTON, on the LEFT.** It shipped as a plain text link for about an hour,
reasoned as "a second button would compete with the yellow Buy Credits one".
Wrong thing to optimise: Edwin looked at it and said it read as a phrase
rather than something clickable. **An affordance nobody recognises is worth
nothing however tidy the hierarchy — discoverability first.**

**Buy Credits is an OUTLINE button because of that.** It was `btn-warning`,
filled yellow, the loudest thing in the header — hierarchy backwards, since
buying credits is a means and building a website is the end. It lives in
`public/js/currentUserInfo.js`, not appHeader.js, so the two buttons are in
different files and `test-app-header.js` is the only place the pair is
compared.

**The dashboard's bottom button row is GONE.** Go to Generator / Buy Credits /
Logout are all in the header now, on every page rather than only that one. The
row was kept at first on the reasoning that a body CTA does a different job
from a nav link — true while it WAS a link, false once it became a button.
The dashboard keeps its real actions (Preview, Download, Convert, Manage
sites). **Do not add a navigation row back there.**

**The signed-in email moved into the profile menu.** It is identity, not
navigation, and it was occupying the slot navigation belongs in. Behind the
profile icon is where every app puts the account address. It was also the
widest element in the header, so the header no longer overflows on a phone —
which retired a caveat raised earlier about the logo's width.

**`id="user-info"` is unchanged and must stay unchanged.**
`public/js/currentUserInfo.js` fills it from `/api/me` and does not care where
the element sits, so moving it needed no JavaScript at all. Renaming the id
would silently leave it empty: the script returns early when the id is
missing, with no error anywhere. `test-app-header.js` reads the script's
`getElementById` calls and asserts the header provides every id it asks for.

## The logo and the wordmark link — 21 September

The header's top-left was inert `<strong>SEO Site Generator</strong>`. It is
now the Three Comets logo, wrapped in `<a href="/">`.

**The link is the important half.** The name in the top-left going home is the
one navigation convention every visitor already knows, and it was not a link
at all. It also closed a real dead end: from the build progress page, starting
a second site was finish → dashboard → Go to Generator. Three clicks for the
action you most want someone to take right after one succeeds — and nothing
was added to the header to fix it.

**Do the link before the logo, not after.** The `<a>` wraps whatever is inside
it, so swapping text for an image later is one line *inside* a link that
already works. The other order touches the same markup twice.

**THE HEADER USES A CROP, NOT THE FULL LOCKUP.**

    public/img/three-comets-logo.png         452x162  the full artwork
    public/img/three-comets-logo-header.png  452x127  strapline cropped off
    shown at                                 178x50

The artwork has two clean bands — y=4-122 is the comets and the name, y=131-149
is "BUILD - OPTIMIZE - RANK FAST". In a header that strapline is texture (no
one reads a positioning line in app chrome) and it was eating a third of the
height. Cropping it gives the NAME that height instead:

    full logo @ 50px tall  ->  name renders 37px,  header 82px
    cropped   @ 50px tall  ->  name renders 47px,  header 82px
    full logo @ 63px tall  ->  name renders 46px,  header 95px

So the crop produces a bigger name than growing the header by 13px does.
Ordinary brand practice: full lockup for the site and the deck, compact
version for UI. The full file stays in public/img for everything else.

**Sharpness headroom is now 2.54x** (452px file shown at 178px). Above the 2x
retina needs, but the cropped version is wider per unit of height, so it burns
headroom faster — about 56px tall is the practical ceiling for this PNG. Past
that, re-export bigger or go SVG rather than scaling it up.

**width and height are set explicitly** so the header does not jump while the
image loads — which only helps if they match the file. `test-app-header.js`
reads the PNG's real dimensions out of its header bytes and fails on a
distorted ratio or an upscale, so replacing the logo with a different shape is
caught rather than shipped.

**Every size here was chosen by RENDERING it on the navy at true pixel size,
not by guessing.** Do the same before changing it — the numbers alone do not
tell you whether the strapline survives or the header reads as bloated.

**Send the renders to Edwin.** Viewing an image in the workspace shows it to
Claude, not to him. Three previews were referenced as "the render above"
before he pointed out he could not see any of them. Use SendUserFile.

**The alt text is the brand name, not "logo".** The header has no text name any
more, so the alt is all a screen reader gets.

**Three names for one product, and this fixes one of them.** The header said
"SEO Site Generator", the emails say "Fast Website Generator", the domain is
now threecomets.com. The header is done; `EMAIL_FROM_NAME` and the page titles
are not.

## The logged-in header — 21 September

The app had THREE navigation patterns, one per page:

    /            (form.html)  a real <header> with credits and a profile menu
    /dashboard                no header; three buttons at the BOTTOM of the page
    /jobs/:id                 nothing — an <h1> and one CTA when done

`utils/appHeader.js` gives /dashboard and /jobs/:id (including its 404) the
same header the generator has. **Nothing was added or removed** — same three
menu items, same dynamic credits badge, same admin menu, all still filled by
`/js/currentUserInfo.js` from `/api/me`.

**The progress page mattered most.** It is shown immediately after a build
charges 500 credits and it was the one page that never showed the balance —
and it was a dead end, no way to reach the dashboard, buy credits or log out.
Worth knowing: leaving that page does NOT cancel anything. The build runs in
the server-side job queue, so the usual "strip the chrome so they don't wander
off" argument does not apply here.

**THREE EXPORTS, and forgetting one leaves a broken header:**

    appHeaderAssets()   bootstrap-icons + the 3 CSS rules
    appHeader(csrf)     the markup
    appHeaderScripts()  bootstrap.bundle + currentUserInfo.js

No page loaded the icon font, the Bootstrap JS bundle or the credits script on
its own, so pasted markup alone renders an invisible control opening a dead
menu with no credits in it. Bootstrap's own CSS is deliberately NOT
re-included; every page already has it.

**Three CSS rules, and the third is the one that gets missed.** Besides
`.header-background` and `.padding-right-header` there is a bare `header {}`
rule carrying the border and drop shadow. While it lived only in form.html the
generator's header had them and the other two did not.

**ONE COPY, FOR THE WHOLE APP — 21 September.** `src/views/form.html` holds
three placeholders and no header of its own:

    {{HEADER_ASSETS}}   in <head>
    {{HEADER}}          first thing in <body>
    {{HEADER_SCRIPTS}}  first of the script tags, so bootstrap still loads
                        before the page's own deferred scripts

`routes/formRoute.js` fills them beside the existing `{{CSRF}}` replace.
**Order matters: {{HEADER}} is filled BEFORE {{CSRF}}** — `appHeader()` puts
the token into the logout form itself, so the reverse order leaves the logout
button posting without one.

**NEVER WRITE A PLACEHOLDER NAME IN A COMMENT.** The substitution is a global
regex, so a mention inside a comment is filled in too. A comment in form.html
explaining where the CSS had gone said `{{HEADER_ASSETS}}` and injected a
second copy of the whole header stylesheet into the middle of the `<style>`
block. `test-app-header.js` asserts no comment names a placeholder.

**COMMENTS THAT QUOTE THEIR OWN MARKUP ARE THE RECURRING TRAP HERE — it has
now cost five surviving mutations across three sittings.** The comments in
`appHeader.js` and `formRoute.js` explain decisions by quoting the thing they
describe: one literally reads `KEEP id="user-info"`, another writes
`appHeader()` and `{{HEADER}}` in prose. A plain `includes()` then matches the
explanation and passes while the code is gone.

Two helpers exist for this and every assertion must use one:

    headerMarkup()        appHeader() with comments stripped — for anything
                          asserting a piece of MARKUP exists
    jsWithoutComments()   for anything grepping a .js source file

The comments are worth keeping; the tests just must not read them.

**A default parameter fires only for `undefined`.** `appHeader(null)`
interpolated the literal string "null" into the logout form. Both call sites
write `res.locals.csrfField || ''` so it could not happen today, but the guard
is `csrfField == null ? '' : String(csrfField)` now.

## The location-page description — 21 September

It was `description: title` — 42 characters of a ~155 budget, on a page whose
whole job is to rank for a town with no service page of its own. Now:

    title        Emergency Plumber Round Rock in Austin, TX
    description  Plumbing services in Austin, TX — water heater repair, drain
                 cleaning and slab leak repair. Call (512) 894-6167.

**The title leads with the NAME and the description leads with the SERVICE**,
on purpose. They are two lines of one search result, so a brand-led
description spends its opening words on something the searcher has already
read. This way the trade and the town appear twice across the two lines.

**No business name in the description**, for the same reason `serviceMeta`
leaves it out: on these sites the name carries the primary keyword, so
repeating it everywhere aims every page at the home page's term.

`locationMeta(locationDisplay, globalValues, pages)` takes a third argument.
`pages` was ALREADY a parameter of `buildLocationPages` — it is there for the
Services dropdown — so this cost one argument at one call site.

**Degrades by service count**, which is not hypothetical: One-Page Design
sites have no service pages at all.

    3+  … in Austin, TX — a, b and c. Call …
    2   … in Austin, TX — a and b. Call …
    1   … in Austin, TX — a. Call …
    0   … in Austin, TX. Call …          (the dash clause disappears)

**What it does NOT fix:** every location page still says the same thing with a
different town, because the business offers the same services everywhere. That
is expected of location pages. What changed is a description that said nothing.

**The call-site mutation survived at first**, and this is the second time in
two days: `test-page-meta.js` tests `locationMeta` directly, so dropping
`pages` at the call site left every test green while the feature became a
no-op on every real site. Identical to `anchorType` being dropped in
`normaliseTargets`. **When a change adds an argument, one test must read the
CALLER**, not just the function. Both suites now do.

Contact is the last page still reusing its title as its description.

## The phone number is now format-checked — 21 September

**`type="tel"` VALIDATES NOTHING.** Unlike `type="email"`, a browser accepts
any string in a tel input. `phone` was already in `requiredGlobalFields`, so
a blank one was rejected at three layers — and that made the gap invisible,
because the field *looked* validated. These generated complete sites and
charged 500 credits:

    phone "x"         title: Acme Plumbing in Austin, TX | Call x
    phone "call me"   title: Acme Plumbing in Austin, TX | Call call me
                      link:  tel:+1

`isDialablePhone()` in helpers.js: ten digits, or eleven starting with 1, with
all punctuation ignored. **Not an international validator** — this product
sells US local-SEO sites, `formatPhoneForHref()` hard-codes +1 and the state
list is US-only. If that changes, this changes with it.

The rule is DUPLICATED as `isPhoneLike()` in `public/js/generateDinamycForm.js`
because that file is served to the browser and helpers.js is not. The server
is the authority; the client copy only saves a round-trip. `test-phone.js`
reads the form script and asserts the two agree, because a duplicate that
drifts is worse than no duplicate.

**A shadowed `fields` array, found while adding that check.** The business-hours
block in `validateGlobalFields` declared its own `const fields = []`, shadowing
the outer one, so its early return sent back ONLY the hours problems and
silently discarded everything collected before it. A customer with a missing
business name AND a bad closing time was told about the closing time, fixed it,
resubmitted, and only then learned about the name. Renamed to `hourFields`,
merged into the outer array before returning.

**A false alarm I raised and had to retract.** I reported that
`formatPhoneForHref()` produced `tel:tel:+1…` in generated sites. It does not.
The templates write `href="{{PHONE_RAW}}"` with no prefix of their own and the
function returns the complete href. The doubling came from my own test snippet.
The name is the trap — it returns an href, not a formatted phone — and
`phoneHref()` would be the honest name if it is ever worth five call sites.

## A location page for the site's own town is blocked — 21 September

`validateAndNormalizeLocationPages(rawList, toggleValue, mainLocation)` now
takes a third argument and rejects an entry matching the site's own location.

**Why it became worth blocking.** That page always duplicated the home page on
content. The Rank Fast title change of 20 September made the duplication
visible to Google, because the location title became an exact PREFIX of the
home title:

    home      Emergency Plumber Round Rock in Round Rock, TX | Call (512) 894-6167
    location  Emergency Plumber Round Rock in Round Rock, TX

Two pages, near-identical titles and content, no canonical saying which wins —
which is the "Duplicate without user-selected canonical" report, self-inflicted.
The existing dedupe compared entries against EACH OTHER and never against the
site's own town, so a customer typing their own town got the page.

**BOTH call sites pass `global.location`** — `routes/generateRoute.js` and
`utils/runGeneration.js`. The route is the one that reports the problem;
runGeneration only destructures `locations`, so it silently DROPS the page.
If only runGeneration had the argument, a customer would sail through the form
and lose a page with no explanation anywhere. `test-location-pages.js` greps
both files for the argument.

**The state is compared only when both sides have one.** "Round Rock" and
"Round Rock, TX" are the same place typed two ways, and the main-location field
does not force "City, ST". Austin TX and Austin MN stay different towns.

**Three mutations in a row missed their target here**, which is worth
remembering: `parsePlace()` returns null at `if (!text) return null;`, *before*
the `return city ? ... : null` line that looks like the empty-input guard. A
mutation must change the line that actually implements the behaviour. The
"no main location disables the check" test cannot be killed by any SINGLE
mutation — three independent guards protect that path — and only fails when
all three are removed at once. That is over-determination, not a vacuous test,
but do not claim single-mutation coverage for it.

## Page titles — 20 September

**The Rank Fast home title now names the town twice, on purpose:**

    Emergency Plumber Round Rock in Round Rock, TX | Call (512) 894-6167

It used to detect the city inside the business name and append the state
alone, to avoid "Emergency Plumber Round Rock, Round Rock, TX". **The fault
there was the comma, not the repetition** — with a comma it is a three-item
list, with "in" it is a sentence. And the repetition earns its place: a Rank
Fast name is a SERVICE phrase that happens to contain a town, so "in Round
Rock, TX" is the first part of the title that says where the business is
rather than what it is called. `test-page-meta.js` asserts the town appears
twice, because otherwise it looks like a bug and gets "fixed" back.

Only Rank Fast moved. One-Page Design is `Object.assign({}, LEAD, ...)` and
shares the Rank GBPs format, so there is no third copy to drift.

**Nothing asserted on a page title before this date.** The formats were
centralised into `utils/pageMeta.js` precisely because four copies had drifted
apart — but centralising them stopped the drift between files, not the drift
inside the one file. `test-page-meta.js` covers all five page types.

**An attribute injection, found by writing that suite:**

    <meta name="description" content="... to get plumbing" onload=alert(1) x=" services.">

`serviceNoun()` and `businessNoun()` used `String(businessType)` where every
other field — name, location, phone — goes through `clean()`, which strips
`" < >`. Their unmatched branch returns the business type verbatim, and the
static builder substitutes it raw:

    .replace(/{{META_DESCRIPTION}}/g, () => (meta.description))

**The exported WordPress theme was never affected** — `functionsPhp.js` wraps
it in `esc_attr( wp_strip_all_tags() )`. Only the static HTML path was
unescaped, so `clean()` was the whole defence and one input skipped it.

`businessNoun()` feeds PROSE rather than meta, so the meta invariants in that
suite never reach it — a mutation reverting its `clean()` survived until a
test aimed at it directly was added. **When two functions share a fix, they
need two tests.**

## The generated site's home-page anchors — 20 September

**Two different anchor systems now exist. They are not the same and must not
be merged.**

| | the PLUGIN's articles | the generated SITE |
|---|---|---|
| money page | a service page | the HOME page |
| its keyword | a service phrase | the BUSINESS NAME |
| mix | `DEFAULT_MIX` 30/40/20/10 | `HOME_MIX` 40/40/20 |
| pool | `utils/blog/anchorPool.js` | `utils/homeAnchorPool.js` |

**Why there is no `branded` bucket on the site side.** Rank Fast exists for
businesses named after their keyword — "Emergency Plumber Round Rock" is the
brand AND the target term. `branded` earns its place in the blog pool by being
a DIFFERENT vocabulary from the keyword; here it is the same vocabulary, so it
has no separate job and its 10% is folded into `exact`. That is why exact
reads 40 on one side and 30 on the other. `test-home-anchors.js` asserts
`DEFAULT_MIX` is still 30/40/20/10, so a site change leaking into the plugin
fails the suite.

**Naked URLs are 0%.** They were the Rank Fast default for every page after
the first one or two, chosen by `businessNameAnchorCount()`. That function is
kept and exported — the rule is worth reading and `test-business-shape.js`
asserts on it — but nothing calls it.

**You cannot feed a business name to the service pool.** This was tried first
and every line below is real output, not a hypothetical:

    Emergency Plumber Round Rocks                 pluralised the town
    Emergency Plumber Round Rock in Round Rock    town twice
    Round Rock Emergency Plumber Round Rock       town twice
    Emergency Plumber Round Rock's Emergency Plumber Round Rock

`pluralise()` guards a trailing modifier by looking for a preposition; a name
ending in a place name has none, so the guard never fires. And every town
template fires blind because the town is already inside the keyword.

**The fix is to DECOMPOSE the name.** `serviceCore()` strips the town back out
— "Emergency Plumber Round Rock" → core `"emergency plumber"` + `"Round Rock"`
— and the templates build from the two separately. It returns
`{ core, decomposed }`, and **`decomposed` is the half that matters**: false
means the town was not in the name ("Bob's Plumbing"), the Rank Fast premise
does not hold, and the core must NOT be treated as a service phrase. Decorate
one anyway and you get "local bob's plumbing".

**Two more template bugs, same family as `plumber near mes`:**

- **Person vs job nouns.** "experienced water heater repair", "roof
  replacements serving Austin", "trusted drain cleanings". Those templates
  only work when the core is an agent noun. `isAgentNoun()` gates them on
  the -er/-or/-ist/-ian/-man/-smith/-wright endings.
- **A descriptive phrase has to survive its sentence.** They always land in
  the appended line, because they contain no keyword and are never in the
  copy already. "who we are and what we do" reads fine alone and gives "You
  can also who we are and what we do." **Test the sentence, not the phrase.**

**`normaliseTargets()` rebuilds entries field by field, deliberately.** So
every field the injector reads must be listed there. `anchorType` was added
and dropped there at first, which made the entire plan a no-op while every
other part of it looked correctly wired up.

**My own test harness reported green without asserting anything.** The
synchronous `try { fn() } catch` that every other suite here uses does not
catch an async test: `fn()` returns a Promise, which rejects rather than
throws. Four tests passed while checking nothing. **Mutation testing is what
found it** — two mutations that should have been impossible to miss survived,
and both were covered only by async tests. `test-home-anchors.js` awaits.

All 12 mutations against this feature are caught. One survived at first
through **fixture masking**: "Bob's Plumbing" ends in -ing, so `pluralise()`
declines on the gerund rule and the guard being tested was never what saved
it. The fixture is now "Ace Roofer", which pluralises cleanly.

**The intent field is a DROPDOWN now — 19 September, plugin 0.3.9**

It has been rewritten three times. First it asked "What the reader should end
up wanting". Then it became a sentence stem to finish, with three worked
examples. Both versions were answered with the page's keyword — by Edwin, who
commissioned the field and had had it explained to him twice. When the person
who owns the product fills a field in wrong three times, the field is wrong.

There were only ever about five real answers, so asking anyone to compose one
was the mistake. It is now a `<select>` whose **option values are complete
sentences**, so everything downstream still receives one prose string and never
learns there was a list. `read_intent()` prefers the free-text box underneath
when it has anything in it, and ignores whitespace — a stray space must not
silently wipe the choice.

**If you add an option, make it a sentence that finishes "After reading, the
visitor should…"** — lower case, more than one word. `test-ie-topics.js` reads
the option array out of the source and fails on anything shaped like a keyword.

**Topics table column widths — 19 September, plugin 0.3.8**

The Topic column had collapsed to about forty pixels and showed "Wh". Cause:
WordPress's `regular-text` class is a **fixed 25em**. Three fixed columns and
one flexible one means the flexible one absorbs every shortfall — and Topic,
the longest value in the row, was the flexible one. Adding the Video column
took another 25em from it.

The table now sets percentage widths on the header cells and `width:100%` on
each input, with no fixed-width classes. **If you add a fifth column, adjust
the percentages — do not reach for `regular-text`.**

**Theme screenshot — added 12 September**

Exported themes used to show the grey placeholder tile in Appearance → Themes,
because WordPress looks for `screenshot.png` beside `style.css` and the builder
never wrote one.

`utils/wpThemeBuilder/assets/screenshot.png` — 1200×900, the Fast Website
Generator logo on its own navy, padded rather than cropped (the logo is
1200×630, an Open Graph ratio, so cropping it to 4:3 would cut the sides).
`buildFromModel.js` copies it into every theme root, guarded by `fileExists` so
a missing image can never fail an export.

Two things to keep in mind if this is ever changed:

- **Use `copyFile()`, never `writeFile()`.** `writeFile` is utf8-only. A PNG
  through it still appears, with a plausible size, and is no longer an image.
  `copyFile` was added to `wpHelpers/fileHelpers.js` for exactly this.
- One fixed image for every customer means **the Fast Website Generator logo
  appears in the customer's own Appearance → Themes**, next to Twenty
  Twenty-Four. Edwin chose that knowingly on 12 September. If a site is ever
  sold as wholly the customer's own, this is the one place the vendor name
  shows up uninvited.

`test-wp-screenshot.js` checks the PNG signature, the IHDR dimensions and that
the copied bytes are byte-identical — the last one specifically catches the
utf8 corruption above.

**Campaign pause — built 12 September, plugin 0.3.3, NOT yet tested on a site**

"Stop publishing" / "Resume campaign" on each campaign card.

The thing to keep hold of: **a campaign status alone does not stop anything the
owner can see.** A post at `post_status = 'future'` is published by WordPress
core on its date, and core has never heard of this plugin. So `IE_Publisher::
pause()` has two halves — the status, which stops new posts being collected and
written, and holding each scheduled post as a draft, which stops the ones
already in the site. Remove either half and the feature does nothing useful.

`resume()` moves every remaining date **forward by however long the campaign
sat still**, rather than restoring the original dates. A three-week pause would
otherwise end with three weeks of backdated posts appearing at once — the
pattern that reads as automated, on a product sold for not reading as
automated.

Details that are load-bearing and all covered by `test-ie-pause.js` (20 cases):

- Only posts carrying `_ie_held_until` are released. Without that marker there
  is no way to tell a post *we* held from one the owner drafted by hand while
  the campaign was stopped, and resume would undo their decision.
- Published posts are never touched. Pause does not take live content down.
- The same `_ie_campaign` refusal `activate_for_slot()` makes — a stale slot
  record pointing at the customer's own page must never be edited.
- A post already overdue at the moment of the pause is **published** on resume,
  not written back as `future` with a past date. That is the classic
  missed-schedule post: WordPress accepts it and then never publishes it.
- `resume()` sets the campaign active BEFORE moving posts, because publishing
  one fires `on_transition()`, which reads and writes the same campaign option.
  Holding a copy in memory across that would overwrite the slot it just marked
  published.
- `upcoming()` and `collisions()` now ask `'active' !== status` instead of
  naming `'cancelled'`. They named one dead status, so a paused campaign's
  drafts would have shown as overdue — the alarm that means WP-Cron has died.

Still open: this has never run on a real site. Install 0.3.3 on
roofingamerica.xyz, stop a campaign, confirm the scheduled posts become drafts,
resume, confirm the dates moved.

The other half of the conversation — a softer "the customer stopped paying"
stop that leaves already-scheduled posts to publish — was deliberately left
undecided. Do not build it without asking.

**Blog hero image — raised 11 September, done on 12 September**

It needed no custom post type. See "Deliberately dropped" for why the CPT was
abandoned.

The goal was "at least one main image so it doesn't look like plain text".
Everything for that already existed: `functions.php` declares
`post-thumbnails` support and registers four hero sizes, the blog card grid
renders a thumbnail, and the `BlogPosting` schema publishes it as `image`.
Only `single.php` left it out, so a Featured Image showed on the listing and
vanished when you opened the post.

`generateSinglePhp()` in `pageTemplatesPhp.js` now renders it, after the `<h1>`
and before `the_content()`. Notes, all of them load-bearing and all covered by
`test-wp-single.js`:

- `loading="eager"` and `fetchpriority="high"`. WordPress lazy-loads
  thumbnails by default, and this is the LCP element on a post page.
- The theme's own `<prefix>-hero-desktop` size, not `full` — `full` ships the
  customer's original upload, often several megabytes.
- No `alt` is passed, so `the_post_thumbnail()` uses the attachment's own.
  Forcing the post title in would make every hero announce the heading printed
  directly above it.

**Nothing was needed on the plugin side.** WordPress's Featured Image panel is
already in the editor on these sites and is already one image per post. The
customer sets it there.

Still to do: this only reaches a live site on a theme re-export and reinstall,
exactly like the archive canonical fix — see the WordPress section above.

**Cleanup**

- ~~`brew install php`~~ — done differently on 12 September; the two PHP suites
  run on the VPS. See the Tests section.
- ~~`MONGO_URI` for the blog suites~~ — mostly a non-issue; see the Tests
  section. Only `findWork` needs a database, and it must be a scratch one.
- ~~The server has 25 pending package updates and a kernel upgrade waiting on a
  reboot.~~ **Done 24 September.** 31 packages upgraded, rebooted onto kernel
  `6.8.0-142-generic`. Recorded below, because the next one should be the same
  twenty minutes rather than another twelve days of putting it off.
- ~~`test-blog-api.js` and `test-blog-scheduler.js` need `MONGO_URI` set. They
  exit without running, so they have never told anyone anything.~~ **Not true**
  — corrected 13 September. One needs no database at all and the other only
  skips a single section. See the Tests section. Neither is in `deploy.sh`,
  though, which is the thing actually worth fixing.

The dead files (`buildInterlinkMap.js`, `buildservicesNavMenu .js`,
`wpThemeBuilderBackUp.js`, `wpThemeBuilderOriginal.js`) and the stale PAA
comment in `generateFaqAnswers.js` were removed on 10 September.

## Deliberately dropped — do not re-propose

These were raised, considered and set aside. Do not bring them up again unless
Edwin does.

- **Excluding Design Sample from the service suggester.** Edwin, 21 September:
  "forget about this". The suggester has no mode check, so it appears in all
  three modes; in a sample it returns a list with nothing ticked and a note
  saying the credits are spoken for, and spends a model call doing it. He
  knows, and decided it is not worth the code.
- **The fabricated 5-star review** in the LocalBusiness JSON-LD
  (`utils/generateReview.js`). Edwin knows; he will say when.
- **Wiring `utils/blog/qualityCheck.js` into service pages.** Its `checkPost()`
  is blog-specific — it fails anything under 550 words, rejects "how to" titles
  and requires blog interlink tokens — so it would fail every service page for
  reasons unrelated to quality.
- **A custom post type for generated blogs.** Raised 11 September, dropped on
  the 12th. The goal turned out to be "the posts look like plain text", which
  a featured image solves without moving anything. A CPT would have cost:
  permalinks changing on already-indexed posts, the posts leaving the main
  blog loop and the customer's blog page emptying, feeds and category/tag
  archives needing explicit opt-in, and existing rows not migrating
  themselves. None of that buys anything the product wants. If it is ever
  raised again, note that generated posts already carry `_ie_campaign` post
  meta (`class-ie-publisher.php:336`) — telling them apart in wp-admin is an
  admin column and a filter, not a new post type.
- **Per-service FAQ sections.** Considered for making service pages distinct;
  rejected because adding the same section to every service page makes them
  more alike, not less. The topic rotation was built instead.
