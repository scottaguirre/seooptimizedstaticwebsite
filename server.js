// === Required Modules and Setup ===
const fs = require('fs');
require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const distDir = path.join(__dirname, 'dist');



// === Route Imports ===
const formRoute = require('./routes/formRoute');
const authRoute = require('./routes/authRoute');
const adminRoute = require('./routes/adminRoute');
const blogDomainsRoute = require('./routes/blogDomainsRoute');
const mySitesRoute = require('./routes/mySitesRoute');
const creditsRoute = require('./routes/creditsRoute');
const logoPreviewRoute = require('./routes/logoPreviewRoute');
const suggestServicesRoute = require('./routes/suggestServicesRoute');
const suggestLocationsRoute = require('./routes/suggestLocationsRoute');
const keywordVolumesRoute = require('./routes/keywordVolumesRoute');
const keywordResearchRoute = require('./routes/keywordResearchRoute');
const requireAuth = require('./middleware/requireAuth');
const { requireOwnDist } = require('./middleware/requireOwnDist');
const { securityHeaders } = require('./middleware/securityHeaders');
const { log } = require('./utils/logger');
const probeLog = require('./utils/probeLog');
const { requestId } = require('./middleware/requestId');
const { csrfToken, csrfProtect } = require('./middleware/csrf');
const mongoSanitize = require('express-mongo-sanitize');
const {
  authLimiter,
  emailLimiter,
  generateLimiter,
  generalLimiter,
} = require('./middleware/rateLimits');
const generateRoute = require('./routes/generateRoute');
const generateBatchRoute = require('./routes/generateBatchRoute');
const legalRoute = require('./routes/legalRoute');
const productionRoute = require('./routes/productionRoute');
const downloadZipRoute = require('./routes/downloadZipRoute');
const exportWpThemeRoute = require('./routes/exportWpThemeRoute');

// Blog automation.
//
// Three routers, and the split matters:
//
//   blogApiRoute + blogTopicsRoute  called by the WordPress plugin. No session,
//                                   no CSRF token, no browser — authenticated
//                                   by an HMAC signature instead. Mounted
//                                   BELOW, before the requireAuth block.
//
//   blogSitesRoute                  a normal admin page for the logged-in
//                                   customer. Mounted WITH requireAuth.
const blogApiRoute = require('./routes/blogApiRoute');
const blogTopicsRoute = require('./routes/blogTopicsRoute');
const blogSitesRoute = require('./routes/blogSitesRoute');
const staticBlogsRoute = require('./routes/staticBlogsRoute');

/* /cloudflare-sites — a generated WEBSITE on a Cloudflare subdomain, as
 * against staticBlogsRoute's blogs. Edwin, 5 November, on why it is a third
 * screen rather than a change to either of the two working ones: "I want to
 * keep github as we have it right now. I don't want to replace it, and I
 * dont want to replace what we have with the blog cloudflares either." */
const cloudflareSitesRoute = require('./routes/cloudflareSitesRoute');
const csvBatchRoute = require('./routes/csvBatchRoute');
const leadScoutRoute = require('./routes/leadScoutRoute');

// Every post ever published, across every site, with the page it links to —
// and a CSV of it. Read-only, and built from the campaign records rather than
// from anything the plugin has to keep, so a campaign removed in WordPress
// still appears here. See the header of that file.
const blogReportRoute = require('./routes/blogReportRoute');

// Where the customer gets the plugin. Zipped from wp-plugin/ on demand, so
// the download is always the version in this repository.
const pluginDownloadRoute = require('./routes/pluginDownloadRoute');




// Connecting to Mongo
//
// NO OPTIONS OBJECT, and do not add one back with useNewUrlParser /
// useUnifiedTopology. Both were removed on 20 September.
//
// They have done NOTHING since driver 4.0.0 — we are on mongoose 8 — and the
// driver warned about them on every single boot:
//
//     [MONGODB DRIVER] Warning: useNewUrlParser is a deprecated option:
//     useNewUrlParser has no effect ... and will be removed in the next
//     major version
//
// "Removed" there means passing them will THROW, not warn. So this was a
// future crash sitting behind two lines that already did nothing, and six
// warning lines per restart making the error log harder to read — which is
// the more immediate cost, because a noisy log is one you stop reading.
//
// Every tutorial written before 2022 includes them. That is why they are here,
// and why this comment is longer than the change.
mongoose.connect(process.env.MONGO_URI).then(() => {
    console.log('✅ Connected to MongoDB');
}).catch((err) => {
    console.error('❌ MongoDB connection error:', err);
});
  


const app = express();
const PORT = 3000;



// ===== STATIC FILES =====
//
// The hours formatter is SERVED, not copied. public/js/hoursOfOperation.js
// shows each day back to the person filling the form, and it has to word that
// line exactly as the generated page will — a second copy under public/ would
// drift the first time one of them was edited, and a preview that disagrees
// with the published site is worse than no preview. The module detects which
// of module.exports / window it has and attaches itself accordingly.
app.get('/js/hoursFormat.js', (req, res) => {
  res.type('application/javascript');
  res.sendFile(path.join(__dirname, 'utils', 'formatDaysAndHoursForDisplay.js'));
});

app.use(express.static('public'));


// ===== BODY PARSERS =====
// The Stripe webhook needs the RAW body: Stripe signs the exact bytes, and
// once express.json() has parsed them the signature can never be verified —
// every webhook would fail and nobody who paid would get their credits.
//
// Only the body parsing goes here. The billing ROUTER is mounted further
// down, after the session middleware, because its other routes use
// requireAuth and req.session does not exist yet at this point.
app.use('/api/stripe-webhook', express.raw({ type: 'application/json' }));

/* THE EDIT SCREEN POSTS THE WHOLE SITE, AND 100 KB IS NOT THE WHOLE SITE.
 *
 * express.urlencoded() defaults to a 100 KB body and 1000 fields. Nobody
 * chose those; they came with the library. Edwin's 38-page site posts about
 * 150 KB from /cloudflare-sites/:id/edit, so every save was answered with
 *
 *     PayloadTooLargeError: request entity too large
 *
 * — thrown HERE, before the requestId middleware further down has run. That
 * is why the error page read "(Reference: undefined)": the request never got
 * an id. On this app an undefined reference means the body parser refused
 * the request, and nothing else does.
 *
 * MEASURED, NOT GUESSED, off a real content.json: about 4 KB of form per
 * page of site.
 *
 *      38 pages  0.15 MB         500 pages  2 MB
 *     100 pages  0.4  MB        1000 pages  4 MB
 *
 * 8 MB therefore clears a thousand-page site with room over. parameterLimit
 * is raised for the same reason — roughly seven fields per page, so a
 * 1000-page site posts about 7000 of them and the default 1000 would refuse
 * it just as flatly, with the same unhelpful page.
 *
 * SCOPED TO ONE PREFIX, AND THAT IS THE POINT. A body limit is also a cap on
 * how much memory a stranger can make this server hold. Raised globally, the
 * login and signup pages — the ones reachable without an account — would each
 * accept eighty times more junk per request. Everything under
 * /cloudflare-sites sits behind requireAuth, so the wider limit is only ever
 * reachable by somebody already signed in.
 *
 * IT MUST BE MOUNTED BEFORE THE GLOBAL PARSER BELOW. body-parser skips a
 * request whose body another parser has already read (`req._body`), so this
 * one wins for its prefix and the global one still handles everything else.
 * Swap the two lines and this does nothing whatever, silently.
 *
 * NOT THE BUILD FORM, AND AN EARLIER NOTE HERE SAID OTHERWISE.
 *
 * logs/error.log carries two PayloadTooLargeErrors from 20 September on
 * `POST /`, thrown by the JSON parser. That is not the generator: the wizard
 * posts multipart/form-data to `/generate`, where multer handles it under
 * limits of its own (see routes/generateRoute.js — 200 fields, 100 KB a
 * field, 4 files, 5 MB a file). Nothing in this app posts JSON to `/`, so
 * those two were almost certainly a scanner, which is the traffic the 100 KB
 * default on the public paths exists to blunt.
 *
 * THE BUILD FORM'S OWN CEILING IS A FIELD COUNT, NOT A BYTE COUNT. The
 * wizard posts one field per service row and one per town, so a submission
 * is refused at about 190 rows — roughly a 200-page site — with multer's
 * LIMIT_FIELD_COUNT, caught further down this file and answered as "Too many
 * files or fields in that request." A different wall, a different door, and
 * raising this limit does nothing for it. */
app.use('/cloudflare-sites', express.urlencoded({
  extended: true,
  limit: '8mb',
  parameterLimit: 50000,
}));

/* A BATCH IS SEVERAL WHOLE SUBMISSIONS IN ONE BODY — 18 November.
 *
 * The global express.json() below names no limit, so it takes the default:
 * 100 KB. One wizard submission fits easily; ten of them in a `sites` array
 * is a different size of thing, and the failure is not a message anybody can
 * act on — body-parser throws PayloadTooLargeError, Express renders its own
 * HTML error page, and the browser's `res.json()` then fails too. The person
 * sees whatever the client says when it cannot read a reply.
 *
 *     A LIMIT THAT IS HIT PRODUCES A PAGE, NOT A JSON ERROR,
 *     SO THE ROUTE'S OWN MESSAGES NEVER GET A CHANCE TO RUN.
 *
 * MOUNTED HERE, ABOVE THE GLOBAL PARSER, BECAUSE THE FIRST ONE WINS. A
 * limit set on the route itself is dead code: by the time the router is
 * reached the body has already been read and the error already thrown. Same
 * shape as the /cloudflare-sites rule above it, and for the same reason. */
app.use('/api/generate-batch', express.json({ limit: '4mb' }));

app.use(express.urlencoded({ extended: true }));

// The Interlink Engine plugin signs the EXACT BYTES of its request body, so
// the raw buffer has to be kept for those paths. A re-serialised object does
// not reproduce it — key order and whitespace both differ — and every
// signature would fail with no useful error.
//
// Same problem as the Stripe webhook above, different solution: Stripe needs
// the raw body INSTEAD of a parsed one, this needs it AS WELL AS.
app.use(express.json({
  verify: (req, res, buf) => {
    if (req.path.startsWith('/api/blog/')) {
      req.rawBody = buf;
    }
  },
}));


// ===== Express Session Middleware
// A predictable session secret means anyone can forge a session cookie and
// log in as any user. Failing to boot is far better than running insecurely
// because an environment variable was forgotten.
if (process.env.NODE_ENV === 'production' && !process.env.SESSION_SECRET) {
  console.error('FATAL: SESSION_SECRET is not set. Refusing to start in production.');
  process.exit(1);
}

// Same trade, different variable. Without BASE_URL, every verification and
// password-reset email links to http://localhost:3000 — so no new customer
// can ever finish signing up, and nothing reports it, because the mail sends
// perfectly well and the link is perfectly well-formed.
require('./utils/baseUrl').requireBaseUrlInProduction();

// Behind Hostinger, nginx or any proxy, req.ip is the proxy without this —
// so every visitor would share one rate-limit bucket, and `secure` cookies
// would never be sent.
app.set('trust proxy', 1);

// Before anything that might log, so every entry can be correlated.
app.use(requestId);

app.use(session({
    secret: process.env.SESSION_SECRET || 'dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: process.env.MONGO_URI
}),
    cookie: {
        maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
        httpOnly: true,                  // JavaScript cannot read it
        // HTTPS only in production. Left off in development so the cookie
        // still works over plain http on localhost.
        secure: process.env.NODE_ENV === 'production',
        // Blocks the cookie on cross-site POSTs, which stops the most common
        // form of CSRF. 'lax' rather than 'strict' so following a link into
        // the app keeps the user logged in.
        sameSite: 'lax'
    }
}));


// ===== SECURITY HEADERS =====
//
// Moved to middleware/securityHeaders.js, and not for tidiness: while the
// policy lived here as an options object, the only way to know what the
// browser was actually told was to read it and reason about helmet's
// defaults. That is exactly what went wrong on 19 October — see the note at
// the top of that file, and test-inline-handlers.js, which now produces the
// real header and asserts it.
app.use(securityHeaders());


// /dist holds every user's generated site. Without a guard, anyone who knew
// a user id could read another customer's work before it was published.
//
// MUST come after app.use(session(...)): mounted earlier, req.session is
// undefined and the guard rejects everyone, including the owner.
app.use('/dist', requireOwnDist, express.static(distDir));


// Strip Mongo operators from anything the user sends. The individual routes
// already cast their inputs, but this catches any field added later that
// someone forgets to cast — defence in depth rather than the only defence.
app.use(mongoSanitize({
  replaceWith: '_',

  /* WHAT `key` ACTUALLY IS, because the old message got this wrong.
   *
   * It read "request field: ${key}" and printed `query`, which looks like a
   * field NAMED query — and that is how it was read, for an hour, by me. It
   * is not. The package's middleware() loops over the four CONTAINERS it
   * sanitises:
   *
   *     ['body', 'params', 'headers', 'query'].forEach(...)
   *
   * and passes the container's name. So `query` meant "something in the query
   * string", and the offending field name is never passed to this callback at
   * all. A LOG LINE THAT NAMES THE WRONG THING IS WORSE THAN ONE THAT NAMES
   * NOTHING: it sends you looking where the fault is not.
   *
   * WHAT IS RECOVERABLE. By the time this runs the keys have been rewritten —
   * with replaceWith: '_', a probe's `$ne` is now `_ne` — so listing the
   * container's keys shows the shape of what arrived without needing the
   * original. `_ne` in a query string is unmistakably a scanner; a dotted key
   * from our own front end would be equally unmistakable. That distinction is
   * the only question this warning exists to answer.
   *
   * KEY NAMES ONLY, AND req.path RATHER THAN req.originalUrl. originalUrl
   * carries the query string's VALUES, and this line lands in a pm2 log that
   * gets pasted into chats while debugging. The names answer the question;
   * the values only add something to leak.
   *
   * WHAT IT CATCHES. The test is /^\$|\./ — a key starting with $ OR
   * containing a dot anywhere. The second will fire innocently one day, which
   * is precisely why the route has to be in here. */
  onSanitize: ({ req, key }) => {
    /* KEY PATHS, NOT TOP-LEVEL KEYS, and the difference is the whole point.
     *
     * The first version of this listed Object.keys(req[key]) and printed
     * `query` for the probe `?query[$ne]=…` — because the operator sits one
     * level DOWN, inside req.query.query. It named the container, then named
     * the container's only child, and said nothing about the fault. The same
     * mistake as the message it replaced, one level deeper.
     *
     * Bounded on purpose: depth 3 and 12 paths. An attacker controls the
     * shape of this object, and an unbounded walk over it is a log line they
     * get to decide the length of. */
    const paths = (() => {
      const out = [];
      (function walk(node, prefix, depth) {
        if (out.length >= 12 || depth > 3 || !node || typeof node !== 'object') return;
        for (const k of Object.keys(node)) {
          if (out.length >= 12) { out.push('…'); return; }
          const here = prefix ? `${prefix}.${k}` : k;
          const child = node[k];
          if (child && typeof child === 'object') walk(child, here, depth + 1);
          else out.push(here);
        }
      })(req && req[key], '', 1);
      return out.length ? out.join(', ') : '(none)';
    })();

    /* Defensive about `req` even though the installed version passes it. If a
     * later version stops, this must degrade to a vaguer line rather than
     * throw inside middleware — which would turn a blocked probe into a 500,
     * making the guard itself the outage. */
    const where = (req && req.method) ? `${req.method} ${req.path}` : 'unknown route';
    const who = (req && req.ip) ? req.ip : 'unknown ip';

    /* NOT console.warn, AND NOT ONE LINE PER REQUEST. Both were wrong, and
     * fixing either alone fixes nothing.
     *
     * console.warn writes to STDERR, which pm2 files under
     * webgen-error.log. On 16 October the last thirty lines of that file were
     * twenty `/index.php` probes and two real faults — a page-content JSON
     * parse failure and a ValueSERP timeout — buried among them. A blocked
     * scanner probe is not an application error.
     *
     * And one line per request is the wrong rate for traffic nobody
     * controls. probeLog keeps the FIRST of each shape, at once and in full,
     * and counts the rest into an hourly summary. The first one answers the
     * only question this logging exists for — a scanner, or our own front end
     * sending a dotted key — and the two hundredth answers it again.
     *
     * log.security rather than log.info: these are blocked probes, and the
     * `security: true` flag is what groups them with failed logins and
     * rate-limit trips. It is warn level, so it lands in app.log and leaves
     * error.log for errors. */
    for (const { event, context } of probeLog.note({ where, who, keys: paths })) {
      log.security(event, { container: key, ...context });
    }
  },
}));


// ===== RATE LIMITS =====
// Auth is limited by IP (no user yet); generation by user, so an office
// behind a single IP is not throttled collectively.
app.use(generalLimiter);
app.use(['/login', '/signup'], authLimiter);
app.use(['/verify', '/resend-verification', '/forgot-password', '/reset-password'], emailLimiter);
app.use(['/generate'], generateLimiter);


// ===== CSRF =====
//
// After the session middleware, because the token lives in the session.
// Before every route, so nothing is left unguarded by accident.
//
// The Stripe webhook is exempt: it is a server-to-server POST with no
// session, authenticated by its signature instead.
app.use(csrfToken);
app.use(csrfProtect);


// Password reset and resend verification.
// The emailLimiter above already covers these paths — it was added for
// routes that did not exist yet.
const passwordRoute = require('./routes/passwordRoute');
app.use('/', passwordRoute);


// Job progress: /jobs/:id and /api/jobs/:id
const jobRoute = require('./routes/jobRoute');
app.use('/', jobRoute);


// Billing: /buy-credits, /api/checkout, /api/stripe-webhook.
// After the session middleware — requireAuth needs req.session.
const billingRoute = require('./routes/billingRoute');
app.use('/', billingRoute);


// Blog automation, called by the plugin on a customer's WordPress.
//
// Above requireAuth deliberately: these requests carry no session cookie and
// would be redirected to /login by it. They are authenticated by requireSite,
// which verifies an HMAC signature over the method, path and body — a stronger
// check than a session, and the reason '/api/blog/' is listed in the CSRF
// exemptions alongside the Stripe webhook.
app.use('/', blogApiRoute);      // /api/blog/activate|plan|write|collect|complete|published
app.use('/', blogTopicsRoute);   // /api/blog/suggest|enrich


// ===== AUTH UNPROTECTED ROUTES FIRST =====

/* ⚠ MUST STAY ABOVE THE requireAuth BLOCK.
 *
 * `app.use('/', requireAuth, route)` runs requireAuth for every path under
 * '/', not just that router's paths, and it redirects anyone without a
 * session to /login. Moved below, these pages stop being public — and
 * Google cannot read a privacy policy it is redirected away from, which is
 * what blocks the OAuth app from leaving Testing. */
app.use('/', legalRoute);        // /privacy-policy, /terms — public, no session

app.use('/', authRoute);
// login, signup, logout
// these must come before requireAuth middleware
  

// ===== PROTECTED ROUTES (requireAuth) =====
app.use('/', requireAuth, creditsRoute);      // /api/check-credits
app.use('/', requireAuth, logoPreviewRoute);  // /logo-preview — the wordmark, drawn before it is paid for
app.use('/', requireAuth, suggestServicesRoute); // /api/suggest-services
app.use('/', requireAuth, suggestLocationsRoute); // /api/suggest-locations
app.use('/', requireAuth, keywordVolumesRoute);   // /api/keyword-volumes
app.use('/', requireAuth, keywordResearchRoute); // /keyword-research, /api/keyword-ideas
app.use('/', requireAuth, adminRoute);        // /admin section

/* THE CLOUDFLARE POOL, behind requireAuth here and requireAdmin on every
 * route of its own. Two guards rather than one because this screen holds
 * live API tokens for ten customers' Cloudflare accounts, and requireAuth
 * alone is something every signed-up customer has. */
app.use('/', requireAuth, blogDomainsRoute);

/* /my-sites — a customer's own published sites, and the only place one can
 * be edited. Every query inside it is scoped to the signed-in user, so
 * requireAuth here is the outer door and ownedSite() is the inner one. */
app.use('/', requireAuth, mySitesRoute);

app.use('/', requireAuth, formRoute);         // /
app.use('/', requireAuth, generateRoute);     // /generate
/* Several websites from one submission — 18 November. Its own router rather
 * than a flag through generateRoute's four-hundred-line handler; see the
 * note at the top of the file. */
app.use('/api', requireAuth, generateBatchRoute); // /api/generate-batch
app.use('/', requireAuth, productionRoute);   // /production
app.use('/', requireAuth, downloadZipRoute);
app.use('/', requireAuth, exportWpThemeRoute);
app.use('/', requireAuth, blogSitesRoute);    // /blog-sites — licence keys
app.use('/', requireAuth, staticBlogsRoute);  // /static-blogs — Cloudflare blogs, planned here rather than in wp-admin
app.use('/', requireAuth, csvBatchRoute);     // /batch-sites — a CSV of businesses -> one batch job
app.use('/', requireAuth, cloudflareSitesRoute); // /cloudflare-sites — generated websites on a Cloudflare subdomain
app.use('/', requireAuth, require('./routes/editSiteRoute')); // /edit-site — change the current build's words
app.use('/', requireAuth, leadScoutRoute);    // /lead-scout — find businesses whose websites look dated
app.use('/', requireAuth, blogReportRoute);   // /blog-report(.csv) — every post, every site
app.use('/', requireAuth, pluginDownloadRoute); // /plugin/download — the WP plugin




// ===== ERROR HANDLING =====
//
// Must come after the routes. Two jobs: turn upload rejections into a message
// the user can act on, and make sure nothing else leaks a stack trace to the
// browser — stack traces disclose file paths, dependency versions and code
// structure, all useful to an attacker.
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // Multer rejections: the user picked a file that is too large or the wrong
  // type, and telling them exactly that is helpful, not a disclosure.
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: 'That image is too large. Please upload a file under 5 MB.',
      fields: [],
    });
  }

  if (err && (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_FIELD_COUNT')) {
    return res.status(413).json({ error: 'Too many files or fields in that request.', fields: [] });
  }

  if (err && /Unsupported file (type|extension)/.test(err.message || '')) {
    return res.status(400).json({ error: err.message, fields: [] });
  }

  // Everything else: record the detail, tell the user nothing useful to
  // attack. The request id is shown to the user so a support conversation can
  // start from "what was the reference?" rather than a guessed timestamp.
  log.error('request.unhandled', err, {
    requestId: req.id,
    method: req.method,
    path: req.path,
    userId: req.session?.userId,
  });

  const wantsJson = req.accepts(['html', 'json']) === 'json'
                 || req.xhr
                 || (req.headers['content-type'] || '').includes('multipart/form-data');

  if (wantsJson) {
    return res.status(500).json({
      error: 'Something went wrong. Please try again.',
      reference: req.id,
      fields: [],
    });
  }

  res.status(500).send(
    `Something went wrong. Please try again. (Reference: ${req.id})`
  );
});


// The background job runner.
//
// Started after the routes so nothing picks up a job before the app is ready
// to report on it. Registering the generator here rather than inside the
// runner keeps that module free of any dependency on site building.
const jobRunner = require('./utils/jobRunner');
const { generateForJob } = require('./utils/jobGenerator');
const { writeCampaign } = require('./utils/blogGenerator');
const { buildForJob } = require('./utils/buildGenerator');

// One runner, two kinds of work. The kind is stored on the Job, and
// claimNextJob only claims kinds this process has a generator for — which
// matters during a rolling deploy, when an older instance would otherwise
// claim a blog job it cannot run and leave it stuck.
jobRunner.registerGenerator('site', generateForJob);
// 'blog' is one job per CAMPAIGN now, not one per post — every post is written
// when the campaign is approved. The kind name is unchanged so a job queued by
// an older instance during a deploy is still claimable.
jobRunner.registerGenerator('blog', writeCampaign);
jobRunner.registerGenerator('build', buildForJob);

/* The edit screen's re-render. It was done inside the save handler until
 * nginx started answering every save with a 504 at sixty seconds, on builds
 * that take more than ten minutes and were finishing perfectly well behind
 * the closed connection. See utils/cloudflareSites/rebuildJob.js.
 *
 * Required here rather than at the top of this file: it reaches runGeneration
 * lazily, and keeping the require beside the registration is what makes a
 * kind registered-but-unimplemented impossible to miss. */
jobRunner.registerGenerator('cfedit', require('./utils/cloudflareSites/rebuildJob').rebuildForJob);

/* The Rank Fast edit screen's re-render — 17 November. Same shape as the one
 * above and a different errand at both ends: it reads a FOLDER rather than a
 * row, and finishes by putting the Search Console tag back rather than by
 * deploying. See utils/editSiteJob.js. */
jobRunner.registerGenerator('siteedit', require('./utils/editSiteJob').rebuildForJob);

/* Several websites from one submission, built one after another — 18
 * November, Edwin: *"after one is deployed the app starts the second build
 * and so on"*.
 *
 * ONE JOB AND NOT THREE, because every Local Website Options build wipes and
 * refills dist/user_<id> and generationLimiter would run three of them at
 * once. It calls generateForJob() per site rather than rebuilding the
 * hundred lines of decisions that function makes. See
 * utils/batchGenerator.js. */
jobRunner.registerGenerator('sitebatch', require('./utils/batchGenerator').generateForBatch);

/* One Lead Scout search: a city and a trade in, a LeadRun and its Leads out.
 *
 * NOT IN DIST_KINDS, unlike every kind above it. This one owns no build
 * folder — it writes screenshots into leads/<runId>/ and rows into Mongo —
 * so it may run alongside a site build without either wiping the other.
 *
 * It needs a browser. The VPS got one on 6 December; without it the run
 * still completes and says, loudly, that nothing could be graded. */
jobRunner.registerGenerator('leadscout', require('./utils/leadScout/scoutJob').scoutForJob);

// Wakes each customer's WordPress when a post is due. The schedule lives here
// rather than in WP-Cron because WP-Cron fires on a visit, and a brand new
// blog has no visitors — which is the entire reason someone is buying posts.
const blogScheduler = require('./utils/blogScheduler');

/* Deletes a customer's generated site 48 hours after its last write.
 *
 * REQUIRED HERE BECAUSE IT WAS NOT, FOR SIX MONTHS. The module has exported
 * startCleanupScheduler() since it was written and nothing ever called it, so
 * it never ran once — and nothing said so, because a sweeper that deletes
 * nothing looks exactly like a sweeper with nothing to delete. The line below
 * is the whole of the bug that was.
 *
 * Expiring a build costs the customer their Download ZIP, their Convert to
 * WordPress and their preview; the module header explains the trade and who
 * chose it. */
const { startCleanupScheduler } = require('./utils/cleanupScheduler');

/* HOSTNAMES STILL HELD BY SITES THAT ARE ALREADY GONE — 20 November.
 *
 * From this deploy a clean delete hands its address back as it happens.
 * Rows deleted BEFORE it do not, and each one refuses the next build that
 * asks for its name — in the middle of a batch, after the credits are
 * spent, under the code `raced`. One pass clears the backlog.
 *
 * A SWEEP RATHER THAN A SCRIPT SOMEBODY HAS TO REMEMBER. The second run
 * finds nothing: the query cannot match a row the first run freed. */
const releasedHostname = require('./utils/cloudflareSites/releasedHostname');
const CloudflareSite = require('./models/CloudflareSite');

app.listen(PORT, () => {
  console.log(`🚀 Server listening on http://localhost:${PORT}`);

  // Only after Mongo is connected — both query it immediately, and requeueing
  // stale jobs on a dead connection would just log errors.
  const startWorkers = () => {
    jobRunner.start();
    blogScheduler.start();

    /* With the others, not before them. The sweep reads the filesystem and
     * needs no database — but starting it here keeps every background worker
     * in one list, which is the thing that would have made its absence
     * visible. */
    startCleanupScheduler();

    /* AND THE ONE-OFF PASS, NOT AWAITED. Nothing on the request path waits
     * for it: a site being built right now is not asking for a name a
     * deleted row holds, or it would already have been refused. Logged
     * either way, because a sweep with nothing to do and a sweep that never
     * ran look identical from outside — the lesson the comment above this
     * block was written after. */
    releasedHostname.sweep(CloudflareSite, { log })
      .then(out => log.info('cfSites.freeHostname.swept', out))
      .catch(err => log.error('cfSites.freeHostname.swept', err, {}));
  };

  mongoose.connection.once('open', startWorkers);
  if (mongoose.connection.readyState === 1) startWorkers();

  log.info('server.started', { port: PORT, env: process.env.NODE_ENV || 'development' });
});

// A rejected promise nobody caught would otherwise vanish silently and, in
// newer Node versions, can terminate the process.
process.on('unhandledRejection', (reason) => {
  log.error('process.unhandledRejection', reason);
});

process.on('uncaughtException', (err) => {
  log.error('process.uncaughtException', err);
});