// /public/js/generateDinamycForm.js
(function () {

  // CSS Design options
  const THEMES = [
    { key: 'style',  label: 'Design 1', preview: '/previews/style.png'  },
    { key: 'style2', label: 'Design 2', preview: '/previews/style2.png' },
    { key: 'style3', label: 'Design 3', preview: '/previews/style3.png' },
    { key: 'style4', label: 'Design 4', preview: '/previews/style4.png' },
    { key: 'style5', label: 'Design 5', preview: '/previews/style5.png' },
    { key: 'style6', label: 'Design 6', preview: '/previews/style6.png' },
    { key: 'style7', label: 'Design 7', preview: '/previews/style7.png' },
    { key: 'style8', label: 'Design 8', preview: '/previews/style8.png' },
    { key: 'style9', label: 'Design 9', preview: '/previews/style9.png' }
    // ADDING ONE IS THREE FILES, NOT ONE. A key here offers the tile; the key
    // also has to exist in HERO_LAYOUT in utils/stripUnusedHero.js, which
    // decides what that tile actually renders, and in THEME_INK in
    // utils/wordmarkLogo.js, which decides what colour a generated logo is
    // drawn in. When any of them disagree nothing throws — a missing
    // HERO_LAYOUT entry ships two heroes and two <h1>s, looking like the
    // stylesheet failed to load, and a missing THEME_INK entry draws the
    // logo in the fallback dark on a header that may well be dark too.
    // test-hero-layouts.js and test-wordmark-logo.js compare the lists.
  ];

  
  // -----------------------------
  // Small helpers
  // -----------------------------
  const el = (tag, attrs = {}, html = '') => {
    const node = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === 'class') node.className = v;
      else if (k === 'style') node.setAttribute('style', v);
      else if (k.startsWith('data-')) node.setAttribute(k, v);
      else node[k] = v;
    });
    if (html) node.innerHTML = html;
    return node;
  };

  // Dismissible alert (no auto-dismiss)
  function showAlert(container, msg) {
    container.querySelectorAll('.js-inline-alert').forEach(n => n.remove());
    const box = document.createElement('div');
    box.className = 'alert alert-danger js-inline-alert';
    box.setAttribute('role', 'alert');
    box.style.marginBottom = '1rem';
    box.style.display = 'flex';
    box.style.alignItems = 'center';
    box.style.justifyContent = 'space-between';

    const msgSpan = document.createElement('span');
    msgSpan.textContent = msg;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'btn-close';
    closeBtn.setAttribute('aria-label', 'Close');
    closeBtn.addEventListener('click', () => box.remove());

    box.append(msgSpan, closeBtn);
    container.prepend(box);
  }


  
  // Create hidden inputs for each entry in a { name: value } map
  // Fields owned by wizard state rather than by the main form.
  //
  // snapshotFormValues() captures every input in the form, including hidden
  // mirrors injected on a previous pass. Re-injecting those alongside the
  // authoritative value produced two inputs with the same name — and the
  // stale one could win, which is how picking style5 generated style.css.
  const STATE_OWNED_FIELDS = [
    'global[styleKey]',
    'global[logoType]',
    'global[logoSource]',
    'global[businessType]',
    'global[siteMode]',
    /* WHERE THE BUILD GOES. Read off the page's meta tag, never off the
     * form, so a snapshot taken on an earlier pass cannot re-inject a stale
     * destination — the same failure that sent style5 builds to style.css. */
    'global[siteTarget]',
  ];

  function injectHiddenSnapshot(form, snapshot, cssClass = 'js-hidden-mainform', filterFn) {
    // wipe any previous mirrors
    form.querySelectorAll('.' + cssClass).forEach(n => n.remove());

    const wrap = document.createElement('div');
    wrap.className = cssClass;
    wrap.style.display = 'none';

    Object.entries(snapshot || {}).forEach(([name, val]) => {
      if (filterFn && !filterFn(name, val)) return;

      // For checkboxes we stored true/false. Send "true" when checked, "" when not.
      const v = typeof val === 'boolean' ? (val ? 'true' : '') : (val ?? '');
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = v;
      wrap.appendChild(input);
    });

    form.appendChild(wrap);
  }



  // Snapshot / restore non-file inputs in the main form
  // Hidden mirrors are copies of the main form injected before submit. They
  // stay in the DOM, and because they are appended AFTER the visible fields,
  // walking every input let a stale mirror overwrite a value the user had
  // just changed — which is why editing the business name or the 24-hour
  // toggle appeared to have no effect on the review step.
  function isMirror(el) {
    return !!el.closest('.js-hidden-mainform, .js-hidden-mirror')
        || el.classList.contains('js-hidden-mirror');
  }

  function snapshotFormValues(root) {
    const data = {};
    root.querySelectorAll('input, select, textarea').forEach((el) => {
      if (!el.name) return;
      if (el.type === 'file') return;
      if (isMirror(el)) return;   // never let a stale copy win
      if (el.type === 'checkbox') data[el.name] = el.checked;
      else if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; }
      else data[el.name] = el.value;
    });
    return data;
  }
  function restoreFormValues(root, data) {
    if (!data) return;
    root.querySelectorAll('input, select, textarea').forEach((el) => {
      if (!el.name) return;
      if (!(el.name in data)) return;
      if (el.type === 'file') return;
      if (isMirror(el)) return;   // mirrors are rebuilt on submit, not restored
      if (el.type === 'checkbox') el.checked = !!data[el.name];
      else if (el.type === 'radio') el.checked = (el.value === data[el.name]);
      else el.value = data[el.name];
    });
  }

  // -----------------------------
  // State
  // -----------------------------
  // Named so inserting a step never means renumbering call sites by hand.
  // Mirrors utils/pricing.js. The server is authoritative — it is what
  // actually takes the credits — but the review step has to show the same
  // number, so any change here needs the same change there.
  // PRICES COME FROM THE SERVER. There is no copy of the price table here.
  //
  // There used to be one, mirroring utils/pricing.js, with a comment saying
  // "any change here needs the same change there". That arrangement is what
  // produced the 400-against-600 bug: two places computing a price are two
  // prices, and they only have to disagree once for a customer to be quoted
  // a number the server will not charge.
  //
  // /api/check-credits already returns the authoritative total and the
  // balance, so everything that shows or gates on a price asks it.

  const credits = {
    total: null,       // what this site costs, per the server
    available: null,   // the customer's balance
    loaded: false,
  };

  // A stale response landing after a newer one would show the wrong total, so
  // each request carries a sequence number and only the newest is applied.
  let quoteSeq = 0;

  /**
   * The service pages as /api/check-credits expects them.
   *
   * Read from the DOM when the pages step is on screen, because state.pages
   * is only synced when the step is left — a row typed thirty seconds ago is
   * in the DOM and not yet in state. Falls back to state everywhere else.
   */
  function currentPageNames() {
    const inputs = document.querySelectorAll('#pagesList .page-row input[type="text"]');
    if (inputs.length) {
      return [...inputs].map(i => i.value.trim()).filter(Boolean);
    }
    return (state.pages || []).filter(Boolean);
  }

  /**
   * The location pages, same rule as above and for the same reason.
   *
   * Reading state.locations here was a bug: it is only written when the step
   * is LEFT, so a location added a moment ago was invisible to the quote —
   * and a location page costs exactly as much as a service page. Someone
   * could add locations past their balance and see no warning at all.
   */
  function currentLocationNames() {
    if (!state.addLocations) return [];

    const inputs = document.querySelectorAll(
      '#locationsList input[name="global[locationPages][]"]:not([type="hidden"])'
    );
    if (inputs.length) {
      return [...inputs].map(i => i.value.trim()).filter(Boolean);
    }
    return (state.locations || []).filter(Boolean);
  }

  /**
   * Ask the server what this site costs.
   *
   * @param {number} extraPages  price as if this many more pages existed,
   *                             which is how the Add page button knows
   *                             whether the next one is affordable.
   * @returns {Promise<{totalCost:number, available:number, affordable:boolean}>}
   */
  async function fetchQuote({ extraPages = 0, extraLocations = 0 } = {}) {
    const names = currentPageNames();

    const pages = {};
    names.forEach((name, i) => { pages[`pages[${i}][filename]`] = name; });

    // Named rather than blank: checkCredits counts keys, and a blank value
    // would be indistinguishable from a row the customer has not filled in.
    for (let n = 0; n < extraPages; n++) {
      pages[`pages[${names.length + n}][filename]`] = `page-${names.length + n + 1}`;
    }

    const csrf = document
      .querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

    const res = await fetch('/api/check-credits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify({
        pages,
        siteMode: state.siteMode,
        locationPages: currentLocationNames().length + extraLocations,
      }),
    });

    if (!res.ok) throw new Error('Could not price this site');

    const data = await res.json();

    // Affordability is computed here rather than read from data.ok, because
    // checkCredits also returns ok:false when there are no service pages yet
    // — which is a different thing from "cannot afford it", and would make an
    // empty form look like a money problem.
    return {
      totalCost: Number(data.totalCost) || 0,
      available: Number(data.available) || 0,
      affordable: (Number(data.available) || 0) >= (Number(data.totalCost) || 0),
    };
  }

  /** Refresh the cached figures. Never throws; a blip leaves the last good value. */
  async function refreshCredits(opts = {}) {
    const seq = ++quoteSeq;
    try {
      const q = await fetchQuote(opts);
      if (seq !== quoteSeq) return null;   // superseded
      credits.total = q.totalCost;
      credits.available = q.available;
      credits.loaded = true;
      return q;
    } catch (_) {
      return null;
    }
  }

  /** The total, or a placeholder while the first request is in flight. */
  function creditsLabel() {
    return credits.loaded ? credits.total.toLocaleString() : '…';
  }

  /**
   * The "not enough credits" modal.
   *
   * Delegates to the one spinner.js publishes, so the sentence a customer
   * reads is written once. A local copy here is how this file ended up with
   * its own price table.
   */
  /* ------------------------------------------------------------------
   * The draft
   * ------------------------------------------------------------------
   * Pressing "Buy Credits" navigates away, and coming back used to mean an
   * empty form — every field retyped to reach the same wall.
   *
   * Saved to sessionStorage rather than the server: it is a half-finished
   * form, not data anyone owns, and it should disappear when the tab does.
   * It survives the round trip through Stripe because sessionStorage is per
   * tab, not per page.
   *
   * THE LOGO CANNOT BE SAVED. Browsers do not allow JavaScript to set a file
   * input's value — a page that could would be a page that can steal files.
   * So the restore notice says so plainly, rather than letting someone submit
   * and be told a logo is required.
   * ---------------------------------------------------------------- */

  const DRAFT_KEY = 'wizardDraft.v1';

  function saveDraft() {
    try {
      // Everything except the File and its blob URL, which do not survive a
      // navigation in any form.
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
        savedAt: Date.now(),
        siteMode: state.siteMode,
        styleKey: state.styleKey,
        businessType: state.businessType,
        logoType: state.logoType,
        logoSource: state.logoSource,
        logoShapeTouched: state.logoShapeTouched,
        mainFormSnapshot: state.mainFormSnapshot,
        pages: currentPageNames(),
        addLocations: state.addLocations,
        locations: currentLocationNames(),

        // The suggestion lists, so the ticked services come back with their
        // TICK BOXES. Without them the rows returned and the boxes did not —
        // the same orphaned-row problem the Delete button had, reached by a
        // different route, and the two presses were silently given back.
        suggestionBatches: state.suggestionBatches,
        suggestionsFor: state.suggestionsFor,
        townBatches: state.townBatches,

        // Where they were. See draftResumeStep() for why this is not where
        // they are sent back to.
        step: current,
      }));
    } catch (_) {
      // Private browsing, or storage full. Losing a draft is a nuisance;
      // throwing here would break the form.
    }
  }

  function loadDraft() {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return null;

      const draft = JSON.parse(raw);

      // An hour. Long enough to buy credits and come back, short enough that
      // yesterday's abandoned attempt does not reappear as a surprise.
      if (!draft || Date.now() - (draft.savedAt || 0) > 60 * 60 * 1000) {
        sessionStorage.removeItem(DRAFT_KEY);
        return null;
      }

      return draft;
    } catch (_) {
      return null;
    }
  }

  function clearDraft() {
    try { sessionStorage.removeItem(DRAFT_KEY); } catch (_) {}
  }

  /* ----------------------------------------------------------------- batch
   *
   * SEVERAL WEBSITES FROM ONE VISIT — Edwin, 18 November: *"fill out the
   * information for at least the 3 sites we have available and the build
   * starts and after one is deployed the app starts the second build."*
   *
   * WHAT IS STORED IS THE POSTED BODY, NOT A SECOND FORMAT.
   *
   * Each entry is the exact set of fields this form would have submitted,
   * captured with FormData AFTER the submit handler has injected every
   * hidden mirror — which is the only moment the form is complete. The
   * server hands each entry straight to the single-site builder, so one
   * shaped any other way would be a second format to keep in step with the
   * first.
   *
   *     THE BATCH IS NOT A NEW KIND OF SUBMISSION.
   *     IT IS THE SAME SUBMISSION, SEVERAL TIMES, HELD UNTIL THE END.
   *
   * sessionStorage, LIKE THE DRAFT, AND FOR THE SAME REASON: two filled-in
   * sites are twenty minutes of somebody's evening, and "Add another site"
   * reloads the page. Held in memory they would not survive the reload that
   * is part of the flow, let alone an accidental one.
   *
   * KEYED SEPARATELY FROM THE DRAFT, because they answer different
   * questions: the draft is what you were in the middle of, the batch is
   * what you have already finished. Clearing one must not clear the other. */
  const BATCH_KEY = 'wizardBatch.v1';

  /* THE SAME CAP THE SERVER ENFORCES, named here so the wizard can refuse
   * before somebody fills in the fourteenth site rather than after. The
   * server is the one that decides — see MAX_SITES in
   * routes/generateBatchRoute.js — and a hand-crafted POST is still refused
   * there.
   *
   * RAISED TO THIRTEEN ON 20 NOVEMBER with the server's, for the
   * thirteen-trade door. THERE ARE THREE COPIES OF THIS NUMBER — here,
   * MAX_SITES in the route, and MAX_ROWS in utils/localOptions/csvBatch.js
   * — and I raised the other two and forgot this one. test-site-batch.js
   * pins this literal to MAX_SITES and failed on the sweep, which is the
   * only reason the wizard is not still refusing an eleventh site on a
   * server that accepts thirteen.
   *
   *     A NUMBER COPIED INTO THREE FILES IS A NUMBER THAT WILL BE
   *     CHANGED IN TWO. The tests that pin them to each other are
   *     load-bearing; do not relax one into a literal. */
  const MAX_BATCH = 13;

  /**
   * Which batch button started the submit that is happening right now.
   *
   * '' for every ordinary build, so nothing in any other wizard changes.
   *
   * CLEARED ON THE NEXT TICK AS WELL AS BY THE LISTENER, and that matters:
   * a guard in the main submit handler can refuse the submit before the
   * batch listener is ever reached — a duplicate service, a missing
   * location. The flag would then still be set, and the NEXT submit, which
   * could be an ordinary Generate, would be swallowed into the batch.
   *
   *     A ONE-SHOT FLAG THAT IS ONLY CLEARED ON THE HAPPY PATH
   *     IS A FLAG THAT IS STILL SET WHEN IT MATTERS.
   */
  let pendingBatch = '';

  function armBatch(action) {
    pendingBatch = action;
    setTimeout(() => { pendingBatch = ''; }, 0);
  }

  function batchList() {
    try {
      const raw = sessionStorage.getItem(BATCH_KEY);
      const list = raw ? JSON.parse(raw) : [];

      return Array.isArray(list) ? list : [];
    } catch (_) {
      return [];
    }
  }

  function batchSave(list) {
    try { sessionStorage.setItem(BATCH_KEY, JSON.stringify(list)); } catch (_) {}
  }

  function batchClear() {
    try { sessionStorage.removeItem(BATCH_KEY); } catch (_) {}
  }

  /**
   * The address a stored entry asks for, for the list on the review step.
   *
   * READ BACK OUT OF THE ENTRY rather than remembered beside it. The entry
   * is the truth about what will be built; a label stored alongside is a
   * second copy that can disagree with it.
   */
  function batchAddressOf(entry) {
    const prefix = String((entry || {})['global[cloudflare][prefix]'] || '').trim();
    const domain = String((entry || {})['global[cloudflare][domain]'] || '').trim();

    return [prefix, domain].filter(Boolean).join('.') || 'this website';
  }

  /* ⚠ THE RELOAD HAS TO SAY IT WAS OURS, AND THE FIRST VERSION DID NOT.
   *
   * "Add another site" saves the draft and reloads, which lands in the
   * ordinary draft-restore path — written for a submit that was REFUSED.
   * Edwin pressed the button and got:
   *
   *     "Your details were kept. ... We have brought you back to the logo
   *     step, because choosing the file again is the one thing we cannot do
   *     for you."
   *
   * Three things wrong with that, and one of them is the whole feature:
   *
   *   - it reads like something went wrong. Nothing did; he had just
   *     finished a site.
   *   - it is about a FILE FIELD. A batch uses the generated wordmark —
   *     this path refuses an upload — so there is no file to choose again
   *     and no reason to be on the logo step.
   *   - NOTHING SAID THE FIRST SITE HAD BEEN SAVED. The list of queued
   *     addresses only renders on the review step, and the restore drops
   *     you on the logo step, so the one piece of feedback that the button
   *     had worked was three steps away.
   *
   *     A BUTTON WHOSE ONLY VISIBLE EFFECT IS A WARNING ABOUT SOMETHING
   *     ELSE HAS NOT TOLD THE PERSON ANYTHING.
   *
   * So the reload leaves a note for the page that comes back. */
  const BATCH_ADDED_KEY = 'wizardBatch.added';

  function batchMarkAdded(address) {
    try { sessionStorage.setItem(BATCH_ADDED_KEY, String(address || '')); } catch (_) {}
  }

  /** The address just added, once — reading it clears it. */
  function batchTakeAdded() {
    try {
      const v = sessionStorage.getItem(BATCH_ADDED_KEY);

      sessionStorage.removeItem(BATCH_ADDED_KEY);

      return v;
    } catch (_) {
      return null;
    }
  }

  // Published so spinner.js can save before it shows the credits modal. That
  // modal appears on TWO paths — the Add page gate here, and a rejected
  // submit over there — and only one of them lives in this file.
  window.ieSaveDraft = saveDraft;

  /* And the matching clear, for the same reason in the other direction.
   * ONLY spinner.js KNOWS THE BUILD WAS ACCEPTED: this file fires the
   * submit and never sees the response, so clearing the draft here would
   * mean clearing it on refusals too — see the note in the review step's
   * Generate button. */
  window.ieClearDraft = clearDraft;

  function applyDraft(draft) {
    /* A DRAFT FROM ANOTHER MODE IS NOT RESTORED ON A LOCKED PAGE.
     *
     * The draft is one key in sessionStorage shared by every entry point.
     * Arriving at /github-sites with a half-finished Rank Fast draft, the
     * old line below would have taken its words and its pages and left the
     * mode locked to localoptions — a site with eleven fixed pages built
     * out of a nine-page draft, which no branch in this file is written
     * for and nothing would have reported.
     *
     *     A HALF-APPLIED DRAFT IS WORSE THAN NO DRAFT. The words are still
     *     in sessionStorage; going back to / resumes them intact.
     *
     * The matching case — a localoptions draft resumed on / — is handled
     * the other way, in modesOnOffer(): the mode is kept and its card is
     * shown even though / no longer offers it, because there the draft is
     * the only thing that decided anything. */
    if (LOCKED_MODE && draft.siteMode && draft.siteMode !== LOCKED_MODE) return;

    /* AND A DRAFT WHOSE MODE PUBLISHES ITSELF IS NOT RESTORED ONTO A PAGE
     * THAT PUBLISHES SOMEWHERE ELSE.
     *
     * The one collision between the two axes. /cloudflare-sites/new locks a
     * DESTINATION and no mode, so all four cards stay on offer — except
     * that Local Website Options is not one of the four: modesOnOffer()
     * filters it out of the open wizard already, and the only way it can
     * reach state here is through a resumed draft.
     *
     * WHY IT COULD NOT BE ALLOWED THROUGH. That mode used to push its own
     * eleven pages to GitHub whatever the destination said, because
     * utils/jobGenerator.js returned on its `published` report BEFORE it
     * looked at the target. The build went to GitHub, the Cloudflare
     * address typed on the review step was dropped, and nothing anywhere
     * said so.
     *
     *     THE SILENT WRONG DESTINATION IS THE FAILURE WORTH REFUSING.
     *     Going back to / resumes the draft intact, exactly as above.
     *
     * ⚠ AND IT IS A RULE NOW, NOT A BLOCK — 17 November. Both halves of
     * that failure are fixed: runLocalOptions no longer falls back to the
     * account's GitHub installation when the target is Cloudflare, and
     * jobGenerator reads the destination first. What is left is a question
     * about THIS PAGE rather than about that mode.
     *
     * The refusal applies to a door that locks a DESTINATION AND NO MODE —
     * /cloudflare-sites/new — where a self-publishing mode could only
     * arrive by resumed draft and nobody chose it here. A door that locks
     * BOTH, which is /local-automation, has chosen it on purpose and is the
     * whole reason the pairing exists.
     *
     *     A GUARD AGAINST A COMBINATION NOBODY ASKED FOR MUST NOT REFUSE
     *     THE COMBINATION SOMEBODY BUILT A DOOR FOR.
     *
     * LOCKED_MODE is already checked above, so by this line the draft's
     * mode and the page's agree; all this adds is that the page named one. */
    if (LOCKED_TARGET && !LOCKED_MODE && LOCKED_AWAY.has(draft.siteMode)) return;

    state.siteMode = LOCKED_MODE || draft.siteMode || state.siteMode;
    state.styleKey = draft.styleKey || state.styleKey;
    state.businessType = draft.businessType || '';
    state.logoType = draft.logoType || state.logoType;
    // A draft saved before wordmarks existed has no logoSource and meant
    // 'upload', which is what the || falls through to.
    state.logoSource = draft.logoSource === 'wordmark' ? 'wordmark' : 'upload';
    state.logoShapeTouched = !!draft.logoShapeTouched;
    state.mainFormSnapshot = draft.mainFormSnapshot || null;
    state.pages = Array.isArray(draft.pages) ? draft.pages : [];
    state.addLocations = draft.addLocations !== false;
    state.locations = Array.isArray(draft.locations) ? draft.locations : [];
    state.suggestionBatches = Array.isArray(draft.suggestionBatches) ? draft.suggestionBatches : [];
    state.suggestionsFor = String(draft.suggestionsFor || '');
    state.townBatches = Array.isArray(draft.townBatches) ? draft.townBatches : [];
  }

  /**
   * Where a restored draft picks up.
   *
   * NOT where they left off, and the reason is the logo: browsers do not let
   * JavaScript set a file input's value, so it is the one answer a draft
   * cannot carry. Dropping somebody straight back on the service pages would
   * mean a refusal at submit for a field three steps behind them, with no
   * hint of which one.
   *
   * So: the logo step, or wherever they were if that is earlier. Everything
   * before it is already filled in, the logo is the one thing that has to be
   * done again, and it is the last point from which the rest of the wizard
   * still makes sense. Six clicks back becomes three.
   */
  function draftResumeStep(draft) {
    // `draft && draft.step` was the first version, and a null draft became
    // Number(null) === 0 — step one. Harmless today because the caller only
    // asks when there IS a draft, but it made the one case with no answer
    // give a different answer from every other case with no answer.
    const was = draft ? Number(draft.step) : NaN;

    if (!Number.isInteger(was) || was < 0) return STEP.LOGO;

    // No upper bound is needed: the floor below caps anything past the logo
    // step at the logo step, so a step number from the far end of the wizard
    // — or from an edited sessionStorage — lands in the same place as one
    // that is merely late. An `was >= steps.length` check here was dead code
    // and mutation testing said so.
    return Math.min(was, STEP.LOGO);
  }

  /** Tells the customer what came back, and what did not. */
  function showDraftNotice() {
    const host = document.getElementById('dynamicFormContainer');
    if (!host) return;

    // Colours are set INLINE, not left to Bootstrap's alert classes.
    //
    // The page paints text white to sit on its dark background, and that rule
    // reaches inside the alert — so <strong> came out white on a pale panel
    // and was nearly unreadable. An inline style is the one thing a stylesheet
    // cannot override, which is what this needs.
    const note = el('div', {
      class: 'alert alert-dismissible fade show',
      role: 'alert',
      style: 'background:#d1e7dd;border:1px solid #a3cfbb;color:#0a3622;',
    });
    note.innerHTML = `
      <strong style="color:#0a3622;">Your details were kept.</strong>
      <span style="color:#0a3622;">
        Everything you entered is still here, including your service pages and
        any suggestions you ticked. We have brought you back to the logo step,
        because choosing the file again is the one thing we cannot do for you —
        browsers do not let a page refill a file field.
      </span>
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    host.parentNode.insertBefore(note, host);
  }

  /**
   * What comes back after "Add another site" — the one the person pressed.
   *
   * IT SAYS WHAT WAS SAVED, WHAT IS NEXT, AND HOW MANY SO FAR. The draft
   * notice above answers "why am I not where I left off"; this answers "did
   * that work", which is a different question and the only one being asked
   * here.
   *
   * AND IT OFFERS A BLANK FORM, because keeping the details is right for
   * three layouts of one business and wrong for three different ones. The
   * batch lives under its own key, so clearing the draft empties the wizard
   * without touching the sites already put by.
   */
  function showBatchAddedNotice(address, list) {
    const host = document.getElementById('dynamicFormContainer');

    if (!host) return;

    /* Colours inline, for the reason showDraftNotice() records: the page
     * paints text white for its dark background and that rule reaches
     * inside a Bootstrap alert. */
    const note = el('div', {
      class: 'alert alert-dismissible fade show',
      role: 'alert',
      style: 'background:#cfe2ff;border:1px solid #9ec5fe;color:#052c65;',
    });

    const names = list.map(batchAddressOf).join(', ');
    const n = list.length;

    note.innerHTML = `
      <strong style="color:#052c65;">Saved — ${escapeHtml(address)} is ready to build.</strong>
      <span style="color:#052c65;">
        ${n} website${1 === n ? '' : 's'} waiting so far (${escapeHtml(names)}).
        Fill in the next one and press <strong style="color:#052c65;">Add another site</strong>
        again, or go to the last step and build them all.
        <br>
        Your previous answers are still here so you only need to change what
        differs — the business, the design and the address.
        <button type="button" id="batchBlank"
          class="btn btn-sm btn-outline-dark" style="margin-top:.5rem;">
          Start this one blank instead
        </button>
      </span>
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;

    host.parentNode.insertBefore(note, host);

    const blank = note.querySelector('#batchBlank');

    if (blank) {
      blank.addEventListener('click', () => {
        /* THE DRAFT ONLY. The batch is a separate key for exactly this: the
         * sites already finished must survive emptying the form. */
        clearDraft();
        window.location.reload();
      });
    }
  }

  function showCreditsModal(quote) {
    // The draft is saved inside the modal itself, so every path that shows it
    // saves — not just this one.
    if (typeof window.ieShowCreditsModal === 'function') {
      window.ieShowCreditsModal(quote);
      return;
    }
    // spinner.js failed to load, so nothing else will save the draft.
    saveDraft();
    window.alert(
      `This website needs ${quote.totalCost} credits and you have ${quote.available}.`
    );
  }

  const STEP = {
    MODE:      0,
    TYPE:      1,
    LOGO:      2,
    DESIGN:    3,
    MAIN:      4,
    PAGES:     5,
    LOCATIONS: 6,
    REVIEW:    7,
  };

  /**
   * The visible number for a step, e.g. "3. Design & Theme".
   *
   * Derived from STEP rather than typed into each heading, so inserting a
   * step renumbers everything automatically. The main form already read
   * "1. Global Information" — a hardcoded 1 that was wrong the moment the
   * site-mode step went in front of it.
   */
  /**
   * Full-size preview over a dark backdrop.
   *
   * The old Preview button opened the raw image in a new tab, which lost the
   * user's place in the wizard and looked broken on mobile. This keeps them
   * where they are.
   *
   * Built and destroyed on demand rather than left in the DOM: the wizard
   * repaints its container constantly, and a persistent overlay would be
   * wiped out by the next step render.
   */
  function openLightbox(src, label) {
    const existing = document.getElementById('designLightbox');
    if (existing) existing.remove();

    const box = document.createElement('div');
    box.id = 'designLightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', `${label} preview`);
    box.style.cssText = `
      position:fixed; inset:0; z-index:20000;
      background:rgba(0,0,0,.88);
      display:flex; flex-direction:column;
      align-items:center; justify-content:center;
      padding:24px; cursor:zoom-out;
    `;

    box.innerHTML = `
      <p class="text-white mb-2">${label}</p>
      <img src="${src}" alt="${label} preview"
           style="max-width:min(1100px, 95vw); max-height:82vh; object-fit:contain;
                  border-radius:8px; box-shadow:0 10px 40px rgba(0,0,0,.6);">
      <p class="text-white-50 small mt-3 mb-0">Click anywhere, or press Escape, to close</p>
    `;

    const close = () => {
      box.remove();
      document.removeEventListener('keydown', onKey);
      // Restore scrolling — without this the page stays locked after closing.
      document.body.style.overflow = '';
    };

    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };

    box.addEventListener('click', close);
    document.addEventListener('keydown', onKey);

    // Stop the page behind scrolling while the overlay is open.
    document.body.style.overflow = 'hidden';
    document.body.appendChild(box);
  }

  /**
   * Steps this mode does not have.
   *
   * THREE OF THE EIGHT, AND NONE OF THEM BECAUSE THE SCREEN WAS UNTIDY. Each
   * one asked a question whose answer this mode does not use:
   *
   *   DESIGN      One structure. utils/runLocalOptions.js passes
   *               `structure: 'ledger'` as a literal, so whichever of style1
   *               to style6 was picked was stored on the job and thrown away.
   *               Beacon exists only as markup in the mock-up; when it is
   *               real this step comes back here offering those two rather
   *               than the generator's six.
   *
   *   PAGES       The model names the six services. Edwin, 28 October: "the
   *               service pages option should not be there as the model will
   *               suggest". utils/suggestServices.js is one cheap call and
   *               the count is fixed at six either way, so the step was six
   *               boxes the customer had to fill to be told what their own
   *               trade does.
   *
   *   LOCATIONS   The service area comes from utils/nearbyPlaces.js — a
   *               gazetteer and some trigonometry, no tokens and no network.
   *               That file's own header argues why: a model asked for the
   *               towns near Leander answers confidently and wrongly, and
   *               Edwin's screenshot of a Dallas page on a Round Rock site
   *               is the evidence. The towns are not pages in this mode, so
   *               there was nothing for the customer to choose.
   *
   * A LIST RATHER THAN THREE `if`s, because the two things that have to
   * agree about it — what go() will render and how the headings are
   * numbered — are in different places, and the second is easy to forget.
   */
  function hiddenSteps() {
    const hidden = isLocalOptions() ? [STEP.DESIGN, STEP.PAGES, STEP.LOCATIONS] : [];

    /* AND STEP 1 ITSELF, ON A PAGE THAT HAS ALREADY ANSWERED IT.
     *
     * /github-sites locks the mode, so modesOnOffer() returns nothing — and
     * the first version of this change stopped there. The step still
     * RENDERED: a heading reading "1. What are we building?", no cards at
     * all, and a Next button. The customer's first act was to answer an
     * empty question.
     *
     *     HIDING THE OPTIONS IS NOT SKIPPING THE STEP. One leaves a page
     *     with nothing on it, which looks like a page that failed to load.
     *
     * Putting it here rather than teaching go() about LOCKED_MODE is what
     * the note above this function argues for, and it buys the numbering
     * too: stepNumber() subtracts the hidden steps below, so the business
     * type step is "1." on /github-sites and "2." on /. */
    if (LOCKED_MODE) hidden.push(STEP.MODE);

    return hidden;
  }

  /**
   * The visible number for a step, e.g. "4. Global Information".
   *
   * `step + 1` WAS ENOUGH UNTIL A MODE STARTED SKIPPING ONE. With the Design
   * step gone, that returned 5 for the main form and the customer walked
   * 1, 2, 3, 5, 6, 7, 8 — a gap exactly where the step they were never shown
   * would have been, which reads as a step that failed to load.
   *
   * Counting the hidden steps BELOW this one renumbers everything from the
   * one place, which is what the old comment on this function promised:
   * inserting or removing a step must not mean editing eight headings.
   */
  function stepNumber(step) {
    return step + 1 - hiddenSteps().filter(hidden => hidden < step).length;
  }

  /* ---- DECLARED HERE, ABOVE `state`, AND THAT POSITION IS A BUG FIX ----
   *
   * These three sat just above SITE_MODES, a hundred lines BELOW `state`.
   * `state` initialises siteMode to `LOCKED_MODE || 'rankfast'`, and a
   * `const` read before its declaration is a ReferenceError, not undefined:
   *
   *     Cannot access 'LOCKED_MODE' before initialization
   *
   * The whole IIFE threw on load. The header and the sidebar are rendered
   * by the server, so the page looked completely normal with an empty space
   * where the wizard goes — which is how Edwin found it, by pressing a
   * button and getting nothing.
   *
   *     HOISTING MAKES A `const` VISIBLE, NOT USABLE. The tests did not
   *     catch this because they lift individual functions out with
   *     `new Function` and never run the file as a file. test-wizard-steps
   *     now loads it in a real browser for exactly this reason.
   */
  /* The legal values, named once. LOCKED_MODE checks against this rather
   * than against SITE_MODES because that list is built below it, and a
   * list used for display should not also be the gate on what is legal —
   * hiding a mode from the cards must not make it unacceptable. */
  const SITE_MODE_VALUES = new Set(['rankfast', 'localoptions', 'sample', 'lead']);

  /* MODES THAT HAVE A SIDEBAR ROW OF THEIR OWN, and are therefore not
   * offered as a card on `/`. One product, one place to start it. */
  const LOCKED_AWAY = new Set(['localoptions']);

  /**
   * The mode this PAGE is for, if it is for one.
   *
   * /github-sites serves this same wizard with
   * <meta name="site-mode" content="localoptions">, so the sidebar can
   * offer "GitHub Websites" as its own row instead of hiding a whole host
   * inside a card on step 1. Empty string on `/`, which chooses nothing.
   *
   * A META TAG, LIKE THE CSRF TOKEN ABOVE IT, and for the same reason: this
   * file is static and cached, the value is per-request, and the server
   * already renders this page rather than sending the file. A query string
   * would work until somebody bookmarked the page without it.
   *
   * READ ONCE. The document does not change under us, and a function that
   * re-read it would invite callers to imagine the lock can be lifted.
   */
  /* WHERE THIS PAGE PUBLISHES, if it publishes anywhere.
   *
   * A SECOND AXIS, NOT A FIFTH MODE, and the distinction is the whole
   * design. A mode is WHAT gets built — Rank Fast, the fixed eleven-page
   * local site. A target is WHERE it lands. Cloudflare takes any mode, so
   * it could never have been a card on step 1 without lying about what it
   * is.
   *
   *     localoptions  a MODE.        Builds its own eleven pages and
   *                                  publishes itself to GitHub.
   *     cloudflare    a DESTINATION. Publishes whatever was built.
   *
   * Empty on `/` and on /github-sites: the first publishes nowhere, the
   * second publishes itself. */
  const SITE_TARGETS = new Set(['cloudflare']);

  const LOCKED_TARGET = (() => {
    const tag = document.querySelector('meta[name="site-target"]');
    const v = tag ? String(tag.content || '').trim() : '';

    return SITE_TARGETS.has(v) ? v : '';
  })();

  /**
   * Put the destination into the form, so the POST carries it.
   *
   * ONE FUNCTION, CALLED FROM BOTH INJECTION POINTS. The two existing
   * passes — the early one on the main-form step, and the one in the submit
   * handler — each repeat eight lines per field, and `global[styleKey]` has
   * already been fixed in one of them and not the other once. A field whose
   * value comes from a meta tag rather than from `state` has nothing to
   * differ about between the two passes, so there is no reason for it to be
   * written twice.
   *
   * REMOVES BEFORE IT ADDS, like every field beside it: the early pass runs
   * again every time the user walks back to step 4, and two inputs of the
   * same name post both values.
   *
   * NOTHING AT ALL WHEN THERE IS NO DESTINATION, rather than an empty
   * string. generateRoute.js puts the whole body in the job payload, and
   * `siteTarget: ''` sitting in every job's payload forever is a field that
   * reads as meaningful and is not.
   */
  function injectSiteTarget(form) {
    form.querySelectorAll('input[name="global[siteTarget]"]').forEach(n => n.remove());

    if (!LOCKED_TARGET) return;

    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'global[siteTarget]';
    input.classList.add('js-hidden-mirror');
    input.value = LOCKED_TARGET;
    form.appendChild(input);
  }

  /* THE DESIGNS THIS DOOR OFFERS, chosen by the server.
   *
   * Edwin, 17 November: *"can we just show each group of designs mapped out
   * to either github/cloudflare so the user never has to worry about mixing
   * them up?"* — so the filtering happens in routes/formRoute.js, where
   * utils/localOptions/designs.js lives, and this file renders whatever it
   * was handed. A design belonging to another mode is not hidden here; it
   * never arrives.
   *
   * THE OPTIONS WERE TYPED OUT IN THE MARKUP UNTIL TODAY — three <option>
   * elements that had to be kept in step with designs.js by hand, in a
   * different file, in a different language. Adding a fourth meant
   * remembering both. Now adding a row to designs.js is the whole job.
   *
   * AN EMPTY LIST DRAWS NO DROPDOWN, which is the honest answer for a mode
   * with no layouts yet rather than a control with nothing in it.
   *
   * ABOVE `state`, like every other const read at module scope. A `const`
   * read before its declaration throws, and this file lost its entire IIFE
   * to exactly that on 16 November. */
  const OFFERED_DESIGNS = (() => {
    const tag = document.querySelector('meta[name="site-designs"]');
    if (!tag) return [];

    try {
      const parsed = JSON.parse(tag.content || '[]');

      /* SHAPE-CHECKED, NOT TRUSTED. It arrives as markup. A row without an
       * id would render an option that posts nothing and silently builds
       * the default. */
      return Array.isArray(parsed)
        ? parsed.filter(d => d && d.id && d.label)
        : [];
    } catch (_) {
      return [];
    }
  })();

  const LOCKED_MODE = (() => {
    const tag = document.querySelector('meta[name="site-mode"]');
    const v = tag ? String(tag.content || '').trim() : '';

    /* AGAINST THE LIST, NOT TRUSTED AS TYPED. The value arrives in markup
     * and a typo would set state.siteMode to something no branch in this
     * file tests for — every isLocalOptions() returns false and the wizard
     * runs as a fourth mode that does not exist. */
    return SITE_MODE_VALUES.has(v) ? v : '';
  })();


  const state = {
   // 'rankfast' = Rank Fast, the new formats. 'lead' = Rank GBPs, the full
    // optimised site as it has always been built. 'sample' = a one-page
    // design sample for showing a prospective client, with no service,
    // location or legal pages and no pricing or FAQ section.
    // 'localoptions' = Local Website Options: a fixed eleven pages — home,
    // six services, contact and three legal — written by utils/localOptions/
    // rather than by runGeneration, with its own stylesheet and its own
    // structured address.

    /* THE PAGE'S MODE WHEN IT HAS ONE, otherwise the default. See
       LOCKED_MODE — /github-sites arrives here already decided. */
    siteMode: LOCKED_MODE || 'rankfast',
    styleKey: 'style',
    businessType: '',
    logoType: 'square',     // 'square' | 'rect' | 'wide'

    // 'upload' — the customer has a logo file.
    // 'wordmark' — they have none, and the server draws their business name
    // instead. Nothing is uploaded in that case, so all three "must have a
    // logo" gates (this step's Next, the locations step, the submit handler)
    // read this before they refuse.
    logoSource: 'upload',

    // Whether the customer has picked a shape themselves. Switching to a
    // wordmark moves the default to Wide, because a long business name in a
    // square box renders tiny — but only while the shape is still OURS to
    // choose. Overriding a deliberate choice is a bug, not a convenience.
    logoShapeTouched: false,

    logoFile: null,
    logoPreviewURL: '',
    mainFormSnapshot: null, // snapshot of main form fields

    // Final step data
    pages: [],            // service pages strings 
    addLocations: true,   // toggle default ON
    locations: [],        // array of strings

    // The replies from /api/suggest-services, newest last, so stepping back
    // to this step shows the same lists instead of paying for another model
    // call. Capped at MAX_SUGGESTION_BATCHES.
    suggestionBatches: [],

    // Which business type those batches were asked for. When it changes they
    // are thrown away, because a plumber's services are wrong for a dentist.
    suggestionsFor: '',

    // The replies from /api/suggest-locations, newest last. Kept for the same
    // reason as the service lists: re-fetching on the way back to this step
    // would lose which towns they had unticked. There is no "which business
    // type" twin, because the towns depend on the LOCATION, and changing that
    // means going back to the main form.
    townBatches: []
  };

  // DOM refs
  let container, form, hiddenLogoInput;

  // -----------------------------
  // Shared nav renderer
  // -----------------------------
  function renderNav(container, { showBack = false, nextText = 'Next', backText = 'Back', onBack, onNext } = {}) {
    /* `wizard-nav` RATHER THAN `mt-4`, and the reason is in form.html.
     *
     * That page carried `.card .mt-4 { margin-top: 0 !important }`, which
     * stripped the gap above these buttons on every step and could not be
     * overridden from here. The class is now the wizard's own, so the
     * spacing belongs to the nav instead of to a utility class anything
     * might reach for. */
    const nav = el('div', { class: 'd-flex gap-2 wizard-nav justify-content-between flex-wrap' });
    const back = el('button', {
      type: 'button',
      id: 'backBtn',
      class: 'btn',
      style: `background:#148ec6;color:#fff;min-width:150px;font-size:18px;display:${showBack ? 'inline-block' : 'none'}`
    }, backText);
    const next = el('button', {
      type: 'button',
      id: 'nextBtn',
      class: 'btn btn-success ms-auto',
      style: 'min-width:150px;font-size:18px;'
    }, nextText);
    nav.append(back, next);
    container.appendChild(nav);

    if (onBack) back.addEventListener('click', onBack);
    if (onNext) next.addEventListener('click', onNext);
    return { back, next };
  }

  // -----------------------------
  // Step 0: What are we building?
  // -----------------------------
  /**
   * The site modes, in display order.
   *
   * A list rather than hardcoded markup: two more are planned, and adding
   * one should mean adding an entry here, not editing the template and
   * renumbering the labels by hand.
   *
   * ONE OF THE TWO ARRIVED ON 28 OCTOBER AND THAT IS ALL IT TOOK HERE —
   * renderSiteModeStep() reads this list and nothing else knows how many
   * entries it has.
   */

  const SITE_MODES = [
    {
      value: 'rankfast',
      title: 'Rank Fast',
      description: 'Built fully SEO-optimized to rank fast and generate leads without a GBP',
    },
    {
      /* SECOND, NOT LAST, AND THAT IS THE ONLY THING THE POSITION DOES.
       * This list is display order; nothing reads the index. It sits above
       * Rank GBPs because Rank GBPs is the oldest mode, not the one most
       * reached for.
       *
       * A FIXED ELEVEN PAGES, enforced rather than mentioned: the services
       * step accepts exactly six in this mode, and utils/pricing.js charges
       * a flat 800 whatever is posted — so a seventh row would be a page the
       * customer paid for and the renderer never writes. */
      value: 'localoptions',
      title: 'Local Website Options',
      description: 'A fixed 11-page site for one local business — six services, hours, map and schema',
    },
    {
      value: 'sample',
      title: 'One-Page Design',
      description: 'Built to pitch clients a new web design',
    },
    {
      // 'lead' is the ORIGINAL full-site mode, relabelled. The value stays
      // exactly as it is: every existing Job record and content.json holds
      // it, and renaming it would mean migrating all of them for a wizard
      // caption. utils/seoPresets.js keys the old formats off this value.
      value: 'lead',
      title: 'Rank GBPs',
      description: 'Optimised to rank an existing Google Business Profile',
    },
  ];

  /**
   * Is this the fixed eleven-page local site?
   *
   * A FUNCTION, NOT A CONSTANT. Three steps read it while rendering, and the
   * mode can change up to the moment Next is pressed on step 1 — a value
   * captured once would be whatever was selected when this file loaded.
   *
   * Compared against the string rather than against SITE_MODES[1].value: the
   * list is display order and resorting it must not change behaviour.
   */
  function isLocalOptions() {
    return state.siteMode === 'localoptions';
  }

  /**
   * Does this page ask for a domain in step 3 at all?
   *
   * THREE ANSWERS SINCE 17 NOVEMBER, WHERE THERE WERE TWO.
   *
   *   typed     the open wizard and /cloudflare-sites/new  -> global[domain]
   *   picked    /github-sites                              -> global[domainId]
   *   neither   /local-automation
   *
   * WHY THE NEW ONE ASKS NOTHING THERE. Cloudflare Local Automation locks
   * the Local Website Options mode AND a Cloudflare destination, and the
   * address it publishes to is chosen in "Where it goes" at the end — a
   * name, a subdomain and a domain from the WEBSITES pool.
   *
   * THE BUG THIS FIXES WAS VISIBLE AND THE WORSE HALF WAS NOT. Locking that
   * mode turned on the GitHub picker, so the page asked for two different
   * destinations: a GitHub pool domain in step 3 and a Cloudflare address at
   * the end. Edwin saw the two dropdowns. What he could not see is that
   * sitePlace() reads domainId FIRST, so the site would have published to
   * Cloudflare carrying canonicals, og:url, the sitemap and a CNAME naming
   * the GitHub host instead.
   *
   *     TWO QUESTIONS ABOUT ONE THING GET TWO ANSWERS, AND THE CODE PICKS
   *     ONE OF THEM WITHOUT SAYING WHICH.
   *
   * THE SERVER AGREES, in two more places: validateGlobalFields() requires
   * neither field for this pairing, and sitePlace() ignores domainId when
   * the destination is Cloudflare. Three copies of one rule, which is what
   * the note in validateGlobalFields is about.
   */
  function picksPoolDomain() {
    return isLocalOptions() && 'cloudflare' !== LOCKED_TARGET;
  }

  /** Does step 3 render a domain control of any kind? */
  function asksForDomain() {
    return !(isLocalOptions() && 'cloudflare' === LOCKED_TARGET);
  }

  /**
   * Does the APP publish this build to Cloudflare itself?
   *
   * A FUNCTION RATHER THAN THE CONSTANT, for the same reason the two above
   * it are. The main form is a template literal that test-wizard-steps.js
   * evaluates on its own, passing a stub for every helper it names — so a
   * bare LOCKED_TARGET inside that template throws "LOCKED_TARGET is not
   * defined" and takes five tests with it. It did, on 10 December.
   *
   * THE ONLY CALLER IS THE .html DEFAULT, and it is about the destination
   * the app is CERTAIN of. A downloaded build could go anywhere, which is
   * why that box is unticked everywhere else.
   */
  function publishesToCloudflare() {
    return 'cloudflare' === LOCKED_TARGET;
  }

  /**
   * Keep the text of the domain the customer picked.
   *
   * THE SNAPSHOT HOLDS AN ID AND THE REVIEW CARD NEEDS A DOMAIN. The picker's
   * value is the pool row's id — correct to submit, meaningless to read — and
   * the readable form is the text of the selected <option>.
   *
   * CALLED WHEN LEAVING THE STEP, NOT WHEN RENDERING THE REVIEW, because by
   * then this step's DOM has been replaced and there is no option left to
   * read. A review card that showed "— not set —" for a domain the customer
   * had chosen is what prompted this; it said the same thing the server then
   * said, and neither named the field.
   */
  function rememberPickedDomain(scope) {
    const picker = scope && scope.querySelector('[name="global[domainId]"]');

    if (!picker) return;

    const chosen = picker.options[picker.selectedIndex];

    state.pickedDomainText = (picker.value && chosen)
      ? chosen.textContent.trim()
      : '';
  }

  /* THERE WAS A FIXED_SERVICE_COUNT HERE, AND IT IS GONE ON PURPOSE.
   *
   * For a few hours on 28 October this file knew that Local Website Options
   * takes exactly six services: the pages step opened with six rows, hid its
   * Add and Delete buttons, and refused to continue with a blank one. A
   * mirror of LOCAL_OPTIONS_SERVICE_PAGES, with a test comparing the two
   * copies.
   *
   * Then the step itself went, because the model names the services. All of
   * that became code no customer could reach — and the duplicated constant
   * went with it, which is the better outcome: the only place that now needs
   * to know the number is the server, where seoPresets.js declares it once
   * and utils/runLocalOptions.js and utils/pricing.js both read it.
   *
   * A BROWSER COPY OF A SERVER CONSTANT IS A LIABILITY WHEN NOTHING NEEDS
   * IT. If the step ever comes back, the number comes back with it — from a
   * fresh look at seoPresets, not from whatever this file remembered. */


  // ---------------------------------------------------------------------
  // Business types, and the trust claims each kind of business may make.
  //
  // MIRRORS utils/businessShape.js. It has to live here as well because the
  // form is a real multipart POST carrying an uploaded logo, so the wizard
  // cannot ask the server what to render without either a second round trip
  // or losing the file input.
  //
  // Two copies is where drift lives, so test-business-shape.js reads these
  // three constants back OUT of this file and asserts they match the registry
  // exactly. Add a business type on the server and this fails until it is
  // added here too.
  // ---------------------------------------------------------------------

  var BUSINESS_TYPE_LABELS = [
    "Plumbing",
    "Fencing",
    "Painter",
    "Paving",
    "Swimming Pool Contractor",
    "Junk Removal",
    "Moving Company",
    "Appliance Repair",
    "Water Damage Restoration",
    "Tree Removal",
    "Electrician",
    "Concrete Contractor",
    "French Drain Installation",
    "Roofing",
    "HVAC",
    "Air Conditioning",
    "Landscaping",
    "Dentist",
    "Doctor",
    "Chiropractor",
    "Physical Therapy",
    "Eye Doctor",
    // Law Firm sits BEFORE Lemon Law, because the server's registry has it
    // there and test-business-shape.js compares the two arrays in order, not
    // as sets — a correct label in the wrong slot fails the same as a missing
    // one. It was unlisted until 11 December for want of photographs of its
    // own; src/predefined-images/lawyer/ is those photographs.
    "Law Firm",
    "Lemon Law",
    "Web Design",
    "Coding",
    "Recording Studio"
  ];

  var BUSINESS_TYPE_SHAPES = {
    "Plumbing": "home",
    "Fencing": "home",
    "Painter": "home",
    "Paving": "home",
    "Swimming Pool Contractor": "home",
    "Junk Removal": "home",
    "Moving Company": "home",
    "Appliance Repair": "home",
    "Water Damage Restoration": "home",
    "Tree Removal": "home",
    "Electrician": "home",
    "Concrete Contractor": "home",
    "French Drain Installation": "home",
    "Roofing": "home",
    "HVAC": "home",
    "Air Conditioning": "home",
    "Landscaping": "home",
    "Dentist": "medical",
    "Doctor": "medical",
    "Chiropractor": "medical",
    "Physical Therapy": "medical",
    "Eye Doctor": "medical",
    "Law Firm": "professional",
    "Lemon Law": "professional",
    "Web Design": "project",
    "Coding": "project",
    // A studio is booked for a job that finishes, like the two above it —
    // see the note beside the entry in utils/businessShape.js.
    "Recording Studio": "project"
  };

  // Claim-bearing trust points, by shape. Anything NOT ticked here is never
  // offered to the model, so an unticked claim cannot appear on the page.
  // "Open 24 hours" is deliberately absent: it is already driven by the Open
  // 24 Hours toggle further down this same step.
  //
  // The pre-ticked entries at the top of each shape used to live in an
  // `always` list on the server and were added to every page whether or not
  // the owner had seen them — which is how a practice that ticked two boxes
  // got six points. They are ordinary boxes now. Mirrors TRUST_POINTS in
  // utils/businessShape.js; test-business-shape.js fails if the two drift.
  var TRUST_CLAIMS_BY_SHAPE = {
    "home": [
      {"id": "flexScheduling", "label": "flexible scheduling", "default": true},
      {"id": "cards", "label": "Visa, Mastercard and most major cards accepted", "default": true},
      {"id": "licensed", "label": "licensed, insured and bonded", "default": true},
      {"id": "accredited", "label": "accredited by local authorities", "default": true},
      {"id": "fiveStar", "label": "5-star rated by local customers", "default": true},
      {"id": "sameDay", "label": "same-day service available", "default": true},
      {"id": "estimates", "label": "free onsite estimates", "default": true},
      {"id": "warranty", "label": "workmanship warranty", "default": true},
      {"id": "upfront", "label": "upfront pricing, no hidden fees", "default": true},
      {"id": "familyOwned", "label": "family owned and operated", "default": true}
    ],
    "medical": [
      {"id": "newPatients", "label": "new patients welcome", "default": true},
      {"id": "treatmentPlans", "label": "clear treatment plans before you begin", "default": true},
      {"id": "flexAppointments", "label": "flexible appointment times", "default": true},
      {"id": "questions", "label": "questions answered before you decide", "default": true},
      {"id": "insurance", "label": "most insurance plans accepted", "default": false},
      {"id": "evenings", "label": "evening and Saturday appointments", "default": false},
      {"id": "sameWeek", "label": "same-week appointments available", "default": false},
      {"id": "emergency", "label": "emergency appointments available", "default": false},
      {"id": "financing", "label": "payment plans and financing available", "default": false},
      {"id": "parking", "label": "free parking and step-free access", "default": false},
      {"id": "licensed", "label": "licensed and state-registered", "default": false},
      {"id": "family", "label": "family and children's care welcome", "default": false},
      {"id": "cards", "label": "Visa, Mastercard and most major cards accepted", "default": false}
    ],
    "professional": [
      {"id": "confidential", "label": "confidential case review", "default": true},
      {"id": "feeAgreements", "label": "clear fee agreements in writing", "default": true},
      {"id": "directAccess", "label": "direct access to your attorney", "default": true},
      {"id": "plainLanguage", "label": "your options explained in plain language", "default": true},
      {"id": "freeConsult", "label": "free initial consultation", "default": false},
      {"id": "licensed", "label": "licensed to practice in this state", "default": false},
      {"id": "evenings", "label": "evening and weekend consultations", "default": false},
      {"id": "plans", "label": "payment plans available", "default": false},
      {"id": "spanish", "label": "se habla espa\u00f1ol", "default": false},
      {"id": "contingency", "label": "no fee unless we recover", "default": false, "note": "Most states require a costs disclaimer alongside this claim. Check your bar rules before enabling it."}
    ],
    "project": [
      {"id": "milestones", "label": "clear milestones and delivery dates", "default": true},
      {"id": "youOwnIt", "label": "you own your code, content and domains", "default": true},
      {"id": "directBuilder", "label": "work directly with the person building it", "default": true},
      {"id": "plainUpdates", "label": "plain-English updates, no jargon", "default": true},
      {"id": "freeDiscovery", "label": "free discovery call", "default": false},
      {"id": "fixedPrice", "label": "fixed-price proposals, no hourly surprises", "default": false},
      {"id": "accessible", "label": "mobile-first, accessible builds", "default": false},
      {"id": "support", "label": "ongoing support and maintenance available", "default": false},
      {"id": "noContract", "label": "no long-term contracts", "default": false},
      {"id": "cards", "label": "Visa, Mastercard and most major cards accepted", "default": false}
    ],
    "generic": [
      {"id": "clearPricing", "label": "clear pricing agreed in advance", "default": true},
      {"id": "locallyOwned", "label": "locally owned and operated", "default": true},
      {"id": "flexAppointments", "label": "flexible appointment times", "default": true},
      {"id": "questions", "label": "questions answered before you commit", "default": true},
      {"id": "freeConsult", "label": "free initial consultation", "default": false},
      {"id": "cards", "label": "Visa, Mastercard and most major cards accepted", "default": false},
      {"id": "evenings", "label": "evening and weekend availability", "default": false}
    ]
  };

  function shapeForType(label) {
    return BUSINESS_TYPE_SHAPES[label] || 'generic';
  }

  /**
   * The shapes that are ALLOWED a price range table.
   *
   * Mirrors CAPABILITIES in utils/businessShape.js, where the rule actually
   * lives. The server is the authority — this copy only decides whether to
   * SHOW the checkbox, and test-business-shape.js fails if the two lists
   * disagree, the same way it already guards BUSINESS_TYPE_SHAPES.
   *
   * medical and professional are absent on purpose and are not a preference:
   * a published price table for a physician has insurance-billing and
   * state-disclosure implications, and for an attorney fee advertising is
   * governed by bar rules in most states. The checkbox is hidden for them
   * rather than shown unticked, because an unticked box says "you could turn
   * this on" and they cannot.
   */
  var SHAPES_WITH_PRICING = ['home', 'project'];

  function canHavePricingTable(label) {
    return SHAPES_WITH_PRICING.indexOf(shapeForType(label)) !== -1;
  }

  /**
   * The shapes that are ALLOWED the hero trust badges.
   *
   * Mirrors CAPABILITIES.badges in utils/businessShape.js, and checked against
   * it by test-business-shape.js — same arrangement as SHAPES_WITH_PRICING
   * above, for the same reason: the wizard cannot call into Node to ask.
   *
   * HOME SERVICES ONLY, and this one is narrower than pricing. The two images
   * assert "award winning" and "licensed and insured" about a business nobody
   * on this platform has verified. On a plumber's site that is ordinary
   * marketing; on a dental practice or a law firm an unverified credential
   * claim is a licensing-board matter, and the board writes to the business
   * owner rather than to us.
   */
  var SHAPES_WITH_BADGES = ['home'];

  function canHaveBadges(label) {
    return SHAPES_WITH_BADGES.indexOf(shapeForType(label)) !== -1;
  }

  /**
   * The shapes that are ALLOWED a case study.
   *
   * Mirrors SHAPES_WITH_CASE_STUDY in utils/generateCaseStudy.js, the same
   * way the two lists above mirror CAPABILITIES — the wizard cannot call
   * into Node to ask, and test-business-shape.js checks the pair agree.
   *
   * NOT medical, NOT legal, NOT generic. A case study on a practice or a
   * firm is a treatment-outcome or past-results claim, which is a
   * licensing-board matter rather than marketing. The server refuses them
   * whatever arrives; hiding the box is so nobody is offered a choice that
   * is not theirs to make.
   */
  var SHAPES_WITH_CASE_STUDY = ['home', 'project'];

  function canHaveCaseStudy(label) {
    return SHAPES_WITH_CASE_STUDY.indexOf(shapeForType(label)) !== -1;
  }

  /**
   * Draw the trust claim checkboxes for the chosen business type and keep the
   * hidden global[trustClaims] field in step with them.
   *
   * On a first visit the shape's defaults decide what is ticked — every
   * historical claim for home services, nothing for anyone else. On a return
   * visit the hidden field wins, so an owner who deliberately unticked
   * something does not find it ticked again.
   */
  function renderTrustClaims(container, form) {
    const list   = container.querySelector('#trustClaimsList');
    const hidden = container.querySelector('#trustClaims');
    if (!list || !hidden) return;

    const shape  = shapeForType(state.businessType);
    const claims = TRUST_CLAIMS_BY_SHAPE[shape] || TRUST_CLAIMS_BY_SHAPE.generic;

    // '' means "never posted" — a first visit. An explicit list means the
    // owner has been here, and an EMPTY explicit list is a real answer
    // (nothing is true of us) rather than a missing one, which is why the
    // sentinel below is '-' and not ''.
    const posted = String(hidden.value || '');
    const seen   = posted !== '';
    const ticked = new Set(
      posted === '-' ? [] : posted.split(',').map(s => s.trim()).filter(Boolean)
    );

    list.innerHTML = claims.map((claim, i) => {
      const on = seen ? ticked.has(claim.id) : claim.default;
      return `
          <div class="col-12 col-md-6">
            <div class="form-check">
              <input class="form-check-input js-trust-claim" type="checkbox"
                     id="trustClaim-${i}" data-claim-id="${claim.id}" ${on ? 'checked' : ''}>
              <label class="form-check-label" for="trustClaim-${i}">
                ${claim.label}
              </label>
              ${/* ⚠ text-warning, NOT text-warning-emphasis — 8 December.
                    Bootstrap 5.3's *-emphasis colours are DARKENED variants,
                    built to carry on a white card. This page is #082d5b, so
                    the costs-disclaimer warning rendered as dark brown on
                    dark navy and Edwin could not read it.

                        A COLOUR NAMED "emphasis" DE-EMPHASISED IT, because
                        the name describes what it does on the background
                        Bootstrap assumed, not on ours.

                    Plain .text-warning is #ffc107 — about 8:1 on this navy,
                    and already what this file uses for "— not set —" further
                    down. The same colour for the same job. */''}${claim.note ? `<div class="form-text text-warning">${claim.note}</div>` : ''}
            </div>
          </div>`;
    }).join('');

    const sync = () => {
      const on = Array.from(list.querySelectorAll('.js-trust-claim'))
        .filter(box => box.checked)
        .map(box => box.getAttribute('data-claim-id'));

      // '-' rather than '': see above. An empty string would read as "the
      // owner has not answered yet" and silently restore the defaults.
      hidden.value = on.length ? on.join(',') : '-';
    };

    list.addEventListener('change', sync);
    sync();
  }

  /**
   * The mode cards this page shows.
   *
   * ON A LOCKED PAGE, NONE — the row in the sidebar made the choice, and
   * offering it again on step 1 would mean "GitHub Websites" led to a
   * screen asking which kind of website, which is the confusion this whole
   * change was meant to remove.
   *
   * ON `/`, EVERYTHING EXCEPT THE LOCKED-AWAY ONES, so a product lives in
   * exactly one place. localoptions left the cards the day /github-sites
   * got its own row.
   *
   * PLUS WHATEVER YOU ALREADY ARE. A draft saved before that row existed
   * holds siteMode 'localoptions', and / no longer offers it — so without
   * this the wizard would restore the draft, run every localoptions branch,
   * and show four cards with none of them selected. The person would be
   * building an eleven-page GitHub site on a screen insisting they had not
   * chosen one.
   *
   *     A VALUE REMOVED FROM A PICKER IS STILL IN EVERY DRAFT AND EVERY
   *     JOB ROW THAT HOLDS IT. Hiding the option must not make the state
   *     unrepresentable.
   */
  function modesOnOffer() {
    if (LOCKED_MODE) return [];

    const shown = SITE_MODES.filter(m => !LOCKED_AWAY.has(m.value));

    if (!shown.some(m => m.value === state.siteMode)) {
      const mine = SITE_MODES.find(m => m.value === state.siteMode);
      if (mine) shown.push(mine);
    }

    return shown;
  }

  function renderSiteModeStep() {
    container.innerHTML = '';

    const card = el('div', { class: 'card p-4' });

    const options = modesOnOffer().map((mode, i) => {
      const selected = state.siteMode === mode.value;

      return `
        <div class="col-12">
          <label class="mode-card d-flex gap-3 p-4 rounded border w-100 mb-0
                        ${selected ? ' border-3 border-warning' : 'border-secondary'}"
                 for="siteMode-${mode.value}" style="cursor:pointer;">

            <div class="form-check mb-0">
              <input class="form-check-input" type="radio"
                     name="global[siteMode]" id="siteMode-${mode.value}"
                     value="${mode.value}" ${selected ? 'checked' : ''}>
            </div>

            <div>
              <h4 class="m-0"> ${mode.title}</h4>
              <p class="mb-0 mt-1 text-white-50">${mode.description}</p>
            </div>
          </label>
        </div>`;
    }).join('');

    card.innerHTML = `
      <h4 class="mb-3">${stepNumber(STEP.MODE)}. What are we building?</h4>

      <div class="row g-3">${options}
      </div>
    `;
    container.appendChild(card);

    // Listen to the radios, not the cards. The whole card is a <label>, so
    // clicking anywhere on it already checks the radio — handling the click
    // as well would fire twice and fight the browser's own behaviour.
    card.querySelectorAll('input[name="global[siteMode]"]').forEach(input => {
      input.addEventListener('change', () => {
        if (!input.checked) return;
        state.siteMode = input.value;
        renderSiteModeStep();   // repaint so the border follows the selection
      });
    });

    renderNav(container, {
      showBack: false,
      nextText: 'Next',
      onNext: () => go(STEP.TYPE),
    });
  }

  // -----------------------------
  // Step 1: Business Type
  // -----------------------------
  function renderBusinessTypeStep() {
    container.innerHTML = '';

    const card = el('div', { class: 'card shadow-sm' });
    card.innerHTML = `
      <div class="card-body">
        <h3 class="card-title mb-2">${stepNumber(STEP.TYPE)}. Choose your Business Type</h3>
        <div class="row g-3">
          <div class="col-12" id="businessTypeMount"></div>
        </div>
      </div>
    `;
    container.appendChild(card);

    /* A SEARCHABLE LIST, NOT A <select>, SINCE 24 September.
     *
     * The dropdown was fine at 23 types and will not be at sixty. A search
     * box over a <select> cannot be built reliably — hiding <option>
     * elements works in some browsers and is silently ignored in others —
     * so the control is a text input and a list. See
     * public/js/businessTypePicker.js for the rest of the reasoning.
     *
     * The picker is a separate file because this one is 139KB and cannot be
     * loaded outside a browser, which means nothing in it can be tested
     * directly. The picker can, and is. */
    const picker = createBusinessTypePicker({
      labels: BUSINESS_TYPE_LABELS,
      value: state.businessType,
    });

    card.querySelector('#businessTypeMount').appendChild(picker.el);

    renderNav(container, {
      // Back to the mode step: this is no longer the first screen, so the
      // user needs a way to change their mind about what they are building.
      showBack: true,
      backText: 'Back',
      onBack: () => go(STEP.MODE),
      nextText: 'Next',
      onNext: () => {
        // picker.value() is the CHOSEN type, never the typed text. Somebody
        // who typed "plumbin" and pressed Next has chosen nothing, and
        // letting that through would build a site with none of their trade's
        // pages on it.
        const val = picker.value();
        if (!val) {
          picker.markInvalid();
          picker.focus();
          showAlert(container, 'Please choose a business type from the list.');
          return;
        }
        state.businessType = val;
        go(STEP.LOGO);
      }
    });

    picker.focus();
  }

  // -----------------------------
  // Step 1: Logo
  // -----------------------------
  function renderLogoStep() {
    container.innerHTML = '';

    const header = el('div', { class: 'd-flex align-items-center justify-content-between mb-3' });
    header.innerHTML = `
      <h4 class="m-0"><legend class="form-label mb-2">${stepNumber(STEP.LOGO)}. Your logo</legend></h4>
      <span class="badge ${BADGE_CLASS}">Business Type: ${escapeHtml(state.businessType)}</span>
    `;
    container.appendChild(header);

    const wrap = el('div', { class: 'mb-2' });
    wrap.innerHTML = `
      <fieldset class="mb-3">
        <div class="d-flex gap-3 mb-3">
          <div class="form-check">
            <input class="form-check-input" type="radio" name="logoTypeStep" id="logoTypeSquare" value="square" ${state.logoType==='square'?'checked':''}>
            <label class="form-check-label" for="logoTypeSquare"><span class="logo-shape-box" style="width:36px;height:36px;" aria-hidden="true"></span>Square (recommended 250×250 px)</label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="logoTypeStep" id="logoTypeRect" value="rect" ${state.logoType==='rect'?'checked':''}>
            <label class="form-check-label" for="logoTypeRect"><span class="logo-shape-box" style="width:47px;height:36px;" aria-hidden="true"></span>Rectangular (recommended 260×200 px)</label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" name="logoTypeStep" id="logoTypeWide" value="wide" ${state.logoType==='wide'?'checked':''}>
            <label class="form-check-label" for="logoTypeWide"><span class="logo-shape-box" style="width:90px;height:36px;" aria-hidden="true"></span>Wide (recommended 500×200 px)</label>
          </div>
        </div>

        <div id="logoSquareWrap" class="mb-3">
          <input type="file" id="logoSquare" class="form-control" accept="image/*">
          <div class="form-text" id="logoSquareHint"></div>
        </div>

        <div id="logoRectWrap" class="mb-3">
          <input type="file" id="logoRect" class="form-control" accept="image/*">
          <div class="form-text" id="logoRectHint"></div>
        </div>

        <div id="logoWideWrap" class="mb-3">
          <input type="file" id="logoWide" class="form-control" accept="image/*">
          <div class="form-text" id="logoWideHint"></div>
        </div>

        <!-- The alternative to uploading, UNDER the file box rather than in
             front of it. An earlier version put two cards above the shape
             radios and made the whole step about a question most customers
             do not have: they came here with a logo. This is one line that
             the people without one will find, and everyone else reads past.

             ONE LINE, AND NOTHING UNDER IT. There was a paragraph explaining
             the typeface, the colour, the shape and where the preview would
             appear. The option says what it does; the review step shows the
             result before any money is spent. -->
        <div class="form-check mb-3">
          <input class="form-check-input" type="radio" name="logoSourceStep"
                 id="logoSourceWordmark" value="wordmark" ${state.logoSource==='wordmark'?'checked':''}>
          <label class="form-check-label" for="logoSourceWordmark">
            Let the app create a logo for you from your business name
          </label>
        </div>

        <div id="logoPreview" class="mt-3" style="display:none;">
          <div class="form-text mb-1"><strong></strong> <span id="logoFileName"></span></div>
          <img id="logoImgPreview" alt="Logo preview" style="max-height:120px; max-width:260px; display:block;">
        </div>
      </fieldset>
    `;
    container.appendChild(wrap);

    const radios = container.querySelectorAll('input[name="logoTypeStep"]');
    radios.forEach(r => r.addEventListener('change', () => {
      // A `change` event only fires for a real interaction — setting .checked
      // from script does not raise one — so reaching here IS the customer
      // choosing a shape, and the wordmark default must stop overriding it.
      state.logoShapeTouched = true;
      applyLogoTypeForStep(container, r.value);
    }));

    container.querySelectorAll('input[name="logoSourceStep"]').forEach(r => {
      r.addEventListener('change', () => applyLogoSource(r.value));
    });

    // Wrapper + file input for each logo shape, so adding a shape means
    // adding one entry rather than another branch.
    const LOGO_SHAPES = {
      square: { wrap: '#logoSquareWrap', input: '#logoSquare' },
      rect:   { wrap: '#logoRectWrap',   input: '#logoRect'   },
      wide:   { wrap: '#logoWideWrap',   input: '#logoWide'   },
    };

    function applyLogoTypeForStep(container, type) {
      if (!LOGO_SHAPES[type]) type = 'square';
      state.logoType = type;

      /* THE FILE BOX STAYS, EVEN WHEN THE NAME IS BEING DRAWN.
       *
       * It was hidden for one version, and that made the step a trap: the
       * wordmark option is a SINGLE radio, which cannot be clicked off, and
       * choosing a file is the only thing that turns it back off — so hiding
       * the file box removed the only way out of the option. Tick it by
       * mistake with no logo to hand and the step could not be undone
       * without reloading the page and losing the form.
       *
       * Left visible it costs nothing: the hint under the radio already says
       * no file is needed, and picking one is a clear enough statement of
       * "actually, I do have a logo" to switch back on. */
      Object.entries(LOGO_SHAPES).forEach(([shape, sel]) => {
        const wrap = container.querySelector(sel.wrap);
        if (wrap) wrap.style.display = shape === type ? '' : 'none';
        container.querySelector(sel.input)?.classList.remove('is-invalid');
      });
    }

    /**
     * Switch between uploading a file and drawing the name.
     *
     * The file the customer may already have picked is KEPT in state rather
     * than cleared, so flipping to the wordmark and back does not make them
     * find it again. It simply stops being read: the submit handler mirrors
     * state.logoFile into the upload field only on the 'upload' branch, so
     * nothing is posted that contradicts the choice.
     */
    function applyLogoSource(value) {
      const drawing = String(value) === 'wordmark';
      state.logoSource = drawing ? 'wordmark' : 'upload';

      // The radio is SET here as well as read from, because this is called
      // programmatically too — by the file inputs above, which turn it off.
      const sourceRadio = container.querySelector('#logoSourceWordmark');
      if (sourceRadio) sourceRadio.checked = drawing;

      // Wide, because a business name of any length in a square box has to
      // shrink to fit. Only while the shape is still ours to choose.
      if (drawing && !state.logoShapeTouched) {
        state.logoType = 'wide';
        const wideRadio = container.querySelector('#logoTypeWide');
        if (wideRadio) wideRadio.checked = true;
      }

      const preview = container.querySelector('#logoPreview');
      if (preview && drawing) preview.style.display = 'none';
      if (preview && !drawing && state.logoFile && state.logoPreviewURL) {
        preview.style.display = 'block';
      }

      applyLogoTypeForStep(container, state.logoType);
    }

    applyLogoSource(state.logoSource);

    const squareInput = container.querySelector('#logoSquare');
    const rectInput   = container.querySelector('#logoRect');
    const wideInput   = container.querySelector('#logoWide');
    const squareHint  = container.querySelector('#logoSquareHint');
    const rectHint    = container.querySelector('#logoRectHint');
    const wideHint    = container.querySelector('#logoWideHint');
    const previewWrap = container.querySelector('#logoPreview');
    const previewImg  = container.querySelector('#logoImgPreview');
    const previewName = container.querySelector('#logoFileName');

    /* CHOOSING A FILE IS HOW YOU GO BACK.
     *
     * There is one radio, not a pair, so nothing else can unselect it — a
     * radio cannot be clicked off. Picking a file is the only other thing
     * this step accepts, and it says plainly "I have a logo", so it turns
     * the option off and restores the upload branch.
     *
     * A listener of its own rather than three lines added to the three
     * change handlers below: those are about which SHAPE was chosen, and a
     * fourth copy of this in each of them is three places to forget. */
    [squareInput, rectInput, wideInput].forEach(input => {
      input?.addEventListener('change', (e) => {
        if (!e.target.files?.[0]) return;
        applyLogoSource('upload');
      });
    });

    // restore chosen file if returning to this step
    if (state.logoFile) {
      const isSquare = state.logoType === 'square';
      const target = isSquare ? squareInput : rectInput;
      if (target) {
        const dt = new DataTransfer();
        dt.items.add(state.logoFile);
        target.files = dt.files;
      }
      if (state.logoPreviewURL) {
        previewWrap.style.display = 'block';
        previewImg.src = state.logoPreviewURL;
        previewName.textContent = state.logoFile.name || '(selected)';
      }
    }

    squareInput?.addEventListener('change', e => {
      const f = e.target.files?.[0];
      if (f) {
        state.logoType = 'square';
        state.logoFile = f;
        if (state.logoPreviewURL) URL.revokeObjectURL(state.logoPreviewURL);
        state.logoPreviewURL = URL.createObjectURL(f);
        previewWrap.style.display = 'block';
        previewImg.src = state.logoPreviewURL;
        previewName.textContent = f.name || '(selected)';
        // advisoryImageNote(f, 250, 250, squareHint);
        squareInput.classList.remove('is-invalid');
        rectInput?.classList.remove('is-invalid');
      } else { squareHint && (squareHint.textContent = ''); }
    });
    rectInput?.addEventListener('change', e => {
      const f = e.target.files?.[0];
      if (f) {
        state.logoType = 'rect';
        state.logoFile = f;
        if (state.logoPreviewURL) URL.revokeObjectURL(state.logoPreviewURL);
        state.logoPreviewURL = URL.createObjectURL(f);
        previewWrap.style.display = 'block';
        previewImg.src = state.logoPreviewURL;
        previewName.textContent = f.name || '(selected)';
        //advisoryImageNote(f, 260, 200, rectHint);
        rectInput.classList.remove('is-invalid');
        squareInput?.classList.remove('is-invalid');
      } else { rectHint && (rectHint.textContent = ''); }
    });

        wideInput?.addEventListener('change', e => {
      const f = e.target.files?.[0];
      if (f) {
        state.logoType = 'wide';
        state.logoFile = f;
        if (state.logoPreviewURL) URL.revokeObjectURL(state.logoPreviewURL);
        state.logoPreviewURL = URL.createObjectURL(f);
        previewWrap.style.display = 'block';
        previewImg.src = state.logoPreviewURL;
        previewName.textContent = f.name || '(selected)';
        //advisoryImageNote(f, 260, 200, wideHint);
        rectInput.classList.remove('is-invalid');
        squareInput?.classList.remove('is-invalid');
      } else { wideHint && (wideHint.textContent = ''); }
    });

    renderNav(container, {
      showBack: true,
      nextText: 'Continue',
      onBack: () => go(STEP.TYPE),
      onNext: () => {
        // Nothing to validate when the server draws it: there is no file, and
        // the business name this needs is two steps away.
        if (state.logoSource === 'wordmark') {
          go(STEP.DESIGN);
          return;
        }

        const activeEl = state.logoType === 'square' ? squareInput
                       : state.logoType === 'wide'   ? wideInput
                       : rectInput;
        const file = activeEl?.files?.[0];
        if (!file) {
          activeEl?.classList.add('is-invalid');
          activeEl?.focus();
          showAlert(container, 'Please choose a logo to continue.');
          return;
        }
        state.logoFile = file;
        go(STEP.DESIGN);
      }
    });
  }

  // -----------------------------
  // Step 2: Main Form Theme/Design
  // THEMES already carries a human label ("Design 1"); use it rather than
  // showing the internal filename.
  function logoShapeLabel(key) {
    return ({ square: 'Square', rect: 'Rectangular', wide: 'Wide' })[key] || key || '';
  }

  function themeLabel(key) {
    const theme = THEMES.find(t => t.key === key);
    return theme ? theme.label : key;
  }

  // -----------------------------
  // Duplicate detection
  // -----------------------------
  // Two entries collide when they produce the same FILENAME, so that is what
  // gets compared. Lowercasing and collapsing whitespace — which is what this
  // used to do — asks a different and weaker question: slugify also strips
  // commas and punctuation, so "Drain Cleaning" and "Drain, Cleaning" are two
  // different strings that write to one file, and the second silently
  // overwrites the first. The comment here already claimed slug behaviour;
  // now the code does it.
  //
  // MUST MATCH utils/slugify.js. test-service-names.js reads this function out
  // of this file and runs it against the server's, so the two cannot drift
  // apart unnoticed.
  function normaliseForCompare(value) {
    return String(value || '')
      .toLowerCase()
      .trim()
      .replace(/,/g, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9\-]/g, '')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function findDuplicates(inputs) {
    const seen = new Map();      // normalised -> first input seen
    const dupes = [];            // inputs that repeat an earlier value
    const labels = new Set();

    inputs.forEach(input => {
      const key = normaliseForCompare(input.value);
      if (!key) return;
      if (seen.has(key)) {
        dupes.push(input);
        labels.add(input.value.trim());
        if (!seen.get(key).classList.contains('is-invalid')) {
          dupes.push(seen.get(key));   // highlight the original too
        }
      } else {
        seen.set(key, input);
      }
    });

    return { dupes, labels: [...labels] };
  }

  // -----------------------------
  // Services that are different pages, but arguably the same page
  // -----------------------------
  //
  // A collision above is refused: two names, one file, work destroyed. This is
  // softer. "Water Heater Repair" and "Water Heater Repairs" are two files and
  // two charges, and they compete with each other in search — Google folds
  // near-identical pages together and shows one — so the second is money spent
  // on a page that cannot rank.
  //
  // It only WARNS, because "Water Heater Repair" and "Tankless Water Heater
  // Repair" score as similar and are a perfectly reasonable pair to want. The
  // customer knows their trade; this does not.
  //
  // MIRRORS utils/blog/planCampaign.js — the same comparison the blog engine
  // uses to stop two posts chasing one search. Here rather than on the server
  // because the form is a real multipart POST carrying an uploaded logo: a
  // server-side "are you sure?" would mean sending the file, refusing it, and
  // asking for it again, and browsers cannot refill a file input.
  //
  // test-service-names.js reads these two functions out of this file and runs
  // them against the server's, so a change to one that is not made to the
  // other fails a test rather than quietly disagreeing.
  var COMPARE_STOPWORDS = [
    'a', 'an', 'the', 'my', 'your', 'our', 'is', 'are', 'was', 'be', 'to', 'for',
    'of', 'in', 'on', 'at', 'and', 'or', 'do', 'does', 'did', 'why', 'how',
    'what', 'when', 'where', 'should', 'it', 'that', 'this', 'with', 'from',
    'you', 'i', 'me', 'can', 'will', 'get', 'got', 'so', 'if', 'vs'
  ];

  function compareTokens(value) {
    var stop = {};
    COMPARE_STOPWORDS.forEach(function (w) { stop[w] = true; });

    var seen = {};
    String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .map(function (w) { return w.replace(/(ies)$/, 'y').replace(/(es|s)$/, ''); })
      .forEach(function (w) { if (w && !stop[w]) { seen[w] = true; } });

    return Object.keys(seen);
  }

  // Jaccard overlap, plus subset containment — "Leak Detection" inside
  // "Slab Leak Detection" is the common shape and does not always clear 0.6.
  function findSimilarPairs(values, threshold) {
    var limit = typeof threshold === 'number' ? threshold : 0.6;
    var pairs = [];

    var tokenised = values.map(function (v) { return { value: v, tokens: compareTokens(v) }; })
                          .filter(function (t) { return t.tokens.length; });

    for (var i = 0; i < tokenised.length; i++) {
      for (var j = i + 1; j < tokenised.length; j++) {
        var a = tokenised[i].tokens;
        var b = tokenised[j].tokens;

        var shared = a.filter(function (t) { return b.indexOf(t) !== -1; }).length;
        var union = a.concat(b.filter(function (t) { return a.indexOf(t) === -1; })).length;
        var score = union ? shared / union : 0;

        var subset = (shared === a.length) || (shared === b.length);

        if (subset || score >= limit) {
          pairs.push([tokenised[i].value, tokenised[j].value]);
        }
      }
    }

    return pairs;
  }

  // -----------------------------
  // Context badges
  // -----------------------------
  // Shown on every step after the main form so the user can see what they are
  // building without going back. Values come from the step-3 snapshot, since
  // the main form fields are not in the DOM on later steps.
  function snapshotValue(key) {
    const snap = state.mainFormSnapshot;
    if (!snap) return '';
    const v = snap[`global[${key}]`];
    return (v === undefined || v === null) ? '' : String(v).trim();
  }

  /**
   * One of the three "Where it goes" boxes, out of the main form snapshot.
   *
   * ITS OWN READER BECAUSE THE KEY IS NESTED. snapshotValue() builds
   * `global[x]`, and these are `global[cloudflare][x]` — passing
   * "cloudflare][name" to it would work and would be a trick nobody should
   * have to read twice.
   */
  function cloudflareValue(key) {
    const snap = state.mainFormSnapshot;

    if (!snap) return '';

    const v = snap[`global[cloudflare][${key}]`];

    return (undefined === v || null === v) ? '' : String(v).trim();
  }

  /**
   * The hostname those boxes add up to, or '' if either half is missing.
   *
   * HALF AN ADDRESS IS NOT AN ADDRESS. "acme." or ".9-x.org" on the review
   * step reads as a value the wizard mangled; an empty row reads as one
   * that has not been filled in, which is what has happened.
   */
  function cloudflareHost() {
    const prefix = cloudflareValue('prefix');
    const domain = cloudflareValue('domain');

    return (prefix && domain) ? `${prefix}.${domain}` : '';
  }

  /**
   * ONE COLOUR FOR ALL OF THEM, deliberately.
   *
   * They used to be four: light, blue, green, cyan. Four colours is four
   * claims that these things differ in kind, and they do not — they are one
   * sentence about the site being built, broken into chips. On the location
   * step, where the header buttons, the delete button and three footer
   * buttons are already competing, a row of coloured chips reads as six more
   * things to press. Nothing here is pressable.
   *
   * White on the dark form, black text: the badges stay legible and stop
   * pulling attention away from the controls that do something.
   */
  const BADGE_CLASS = 'text-bg-light text-dark';

  function contextBadges(extra = []) {
    const businessName = snapshotValue('businessName');
    const location     = snapshotValue('location');

    // Deliberately just these four. Logo filename and domain added noise
    // without helping anyone decide what to type next; the review step
    // shows the full picture.
    const labels = [];
    if (businessName) labels.push(`Business: ${businessName}`);
    if (state.businessType) labels.push(`Type: ${state.businessType}`);
    if (location) labels.push(`Location: ${location}`);

    /* THE THEME BADGE ONLY WHERE A THEME WAS CHOSEN.
     *
     * These badges exist to remind somebody of decisions they have already
     * made. "Design 1" in a mode that skips the Design step is not a
     * reminder — it reports a choice nobody was offered, for a value
     * utils/runLocalOptions.js discards in favour of 'ledger'. It was on
     * Edwin's screen above a form that had never asked a design question. */
    if (!hiddenSteps().includes(STEP.DESIGN)) {
      labels.push(themeLabel(state.styleKey));
    }

    extra.forEach(text => labels.push(text));

    return labels
      .map(text => `<span class="badge ${BADGE_CLASS}">${escapeHtml(text)}</span>`)
      .join('');
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  // -----------------------------
  function renderMainForm() {
    container.innerHTML = '';

    const header = el('div', { class: 'd-flex align-items-center justify-content-between mb-3' });
    header.innerHTML = `
      <h4 class="m-0">${stepNumber(STEP.MAIN)}. Global Information</h4>
      <div class="d-flex flex-wrap gap-2">${contextBadges()}</div>
    `;
    container.appendChild(header);

    const block = el('div');
    block.innerHTML = `
      <input type="hidden" name="global[businessType]" value="${state.businessType}">

      <div class="mb-4">
        <!-- Business Name-->
        <div class="mb-3">
          <label class="form-label">Business Name</label>
          <input type="text" name="global[businessName]" class="form-control" required />
        </div>


        <!-- Domain.

             TYPED IN EVERY MODE BUT THIS ONE — 29 October. Local Website
             Options publishes the site itself, to a GitHub account that is
             already set up with a domain pointed at it, so asking the
             customer to type one would be asking them to name somewhere the
             app cannot put anything.

             A SELECT, FILLED AFTER THE FORM IS DRAWN. The list comes from
             /api/site-domains, so this renders at once with a placeholder
             and is filled a moment later. Making the whole step wait on a
             request to draw one dropdown is worse than the dropdown
             arriving late.

             THE OPTION VALUE IS THE ROW ID, NOT THE DOMAIN. The id is what
             the build looks up, and the row is what carries the GitHub
             account that domain belongs to. A domain string would have to
             be matched back to a row, which is a second place for the two
             to disagree.

             AND NO BACKTICKS IN HERE. This block is inside a template
             literal and one in a comment ends the string early, which has
             cost a syntax error in this file three times. -->
        ${!asksForDomain() ? '' : (picksPoolDomain() ? `
        <div class="mb-3">
          <label class="form-label" for="siteDomain">Domain</label>
          <select name="global[domainId]" id="siteDomain" class="form-select" required>
            <option value="">Loading the domains…</option>
          </select>
          <div class="form-text">
            The site is published here on its own once it is built. Its
            address will be this domain followed by the business name.
          </div>
        </div>
        ` : `
        <div class="mb-3">
          <label class="form-label">Domain</label>
          <input type="text" name="global[domain]" class="form-control" placeholder="example.com" required />
        </div>
        `)}

        <!-- Which design.

             WHY IT IS A CHOICE AND NOT A CALCULATION. The build can pick a
             set from the business name, and that keeps a rebuilt site's
             pictures stable. It cannot promise two DIFFERENT businesses get
             different ones: with two sets, two sites have an even chance of
             landing on the same set, which is the thing sets were added to
             prevent. Edwin, 30 October: "how the user will be able to pick
             what set?"

             ONE DROPDOWN, BECAUSE THERE IS ONE DECISION. A design carries
             the layout, the stylesheet, the class prefix and ids, the voice
             the model writes in, AND the four photographs. It started as a
             photographs-only picker and Edwin asked the right question of
             it: "if I choose Design 2, will it use a different html
             structure and different services?" It did not. It does now.

             NO THUMBNAILS, AND NUMBERS RATHER THAN NAMES. The person
             building a second site for a client does not need to study four
             photographs or learn that the layouts are called Ledger, Beacon
             and Anvil; they need to say "not the same as the last one".

             CHOOSE FOR ME IS THE DEFAULT, because most trades have one set
             of pictures and most builds do not care.

             THE SAME LIST FOR EVERY TRADE, and the photographs are not the
             same — only plumbing has more than one set today, and set-3 is
             not filled in yet. generate.js drops a photo set the chosen
             trade does not have and falls back to the automatic pick,
             rather than publishing a site with four empty bands.

             SO DESIGN 3 IS OFFERED BEFORE ITS PHOTOGRAPHS EXIST, and that is
             deliberate rather than an oversight: the LAYOUT always applies,
             and Anvil is a dark page with a stacked ladder whether its
             pictures are its own or borrowed from set-1. The day set-3 has
             four images AND an alt.json, it starts being used with no change
             here — completeSets() is what decides, and it requires both.

             AND NO BACKTICKS IN HERE. -->
        ${OFFERED_DESIGNS.length ? `
        <div class="mb-3">
          <label class="form-label" for="design">Design</label>
          <select name="global[design]" id="design" class="form-select">
            <option value="">Choose for me</option>
            ${OFFERED_DESIGNS.map(d =>
              `<option value="${escapeHtml(d.id)}">${escapeHtml(d.label)}</option>`).join('')}
          </select>
          <div class="form-text">
            Each design has its own layout, its own photographs and its own
            way of writing. Pick a different one when you are building a
            second site in the same trade, so the two do not look alike.
          </div>
        </div>
        ` : ''}

        <!-- Search Console.

             OPTIONAL, AND USUALLY FILLED IN LATER. Google hands the tag
             over when a property is created, and a client creates the
             property once their site exists — so most builds leave this
             empty and the tag is added afterwards without a rebuild.

             EACH SITE IS ITS OWN PROPERTY. A site at acme.com/their-name/
             is a URL-prefix property belonging to that business. A DNS
             record would verify the whole domain, which holds other
             people's sites.

             A TEXTAREA, BECAUSE WHAT IS ON THE CLIPBOARD IS A WHOLE TAG and
             it may have wrapped across lines on the way. The server pulls
             the token out of it.

             AND NO BACKTICKS IN HERE. -->
        ${isLocalOptions() ? `
        <div class="mb-3">
          <label class="form-label" for="searchConsole">
            Google Search Console <span class="text-white-50">— optional</span>
          </label>
          <textarea name="global[searchConsole]" id="searchConsole" class="form-control"
                    rows="2" spellcheck="false"
                    placeholder='&lt;meta name="google-site-verification" content="..." /&gt;'></textarea>
          <div class="form-text">
            Paste the whole tag Google gives you. Leave it blank if you do not
            have it yet — it can be added after the site is live without
            rebuilding anything.
          </div>
        </div>
        ` : ''}

        <!-- The address.
             ONE FREE-TEXT BOX FOR THREE MODES, FOUR TYPED BOXES FOR THE
             FOURTH, and they are alternatives rather than both.

             Local Website Options needs street, city, state and ZIP APART:
             its schema emits a PostalAddress with a field for each, and a
             node with the town inside streetAddress is read wrong rather
             than not at all. Splitting the free-text box on commas was the
             other option and it fails silently — a suite number, a missing
             ZIP or a state written out in full all produce a plausible,
             wrong addressRegion that nobody sees until it is indexed.

             SO THE BOXES THAT ARE NOT USED ARE NOT RENDERED, rather than
             hidden. A hidden input carrying the required attribute fails
             checkValidity() below and blocks Next on a box nobody can see.
             routes/generateRoute.js composes address and location out of the
             four parts before anything else reads them, so nothing
             downstream needs to know which form was shown.

             AND NO BACKTICKS IN HERE. This whole block is a template
             literal; one backtick in a comment ends the string early. It
             cost a syntax error to find out. -->
        ${isLocalOptions() ? `
        <div class="mb-3">
          <label class="form-label">Street address</label>
          <input type="text" name="global[street]" class="form-control"
                 placeholder="1204 Ranch Road 2243, Suite 120" required />
        </div>

        <div class="row g-3 mb-3">
          <div class="col-sm-7">
            <label class="form-label">City</label>
            <input type="text" name="global[city]" class="form-control"
                   placeholder="Leander" required />
          </div>
          <div class="col-sm-2">
            <label class="form-label">State</label>
            <input type="text" name="global[state]" class="form-control text-uppercase"
                   placeholder="TX" maxlength="2" required />
          </div>
          <div class="col-sm-3">
            <label class="form-label">ZIP code</label>
            <input type="text" name="global[zip]" class="form-control"
                   placeholder="78641" inputmode="numeric" required />
          </div>
        </div>

        <div class="form-text mb-3">
          This is the address on the contact page, in the footer of every
          page, in the map and in the LocalBusiness schema. The city and
          state also stand in for Main Location, so there is no separate box
          for it in this mode.
        </div>
        ` : `
        <div class="mb-3">
          <label class="form-label">Address</label>
          <input type="text" name="global[address]" class="form-control" required />
        </div>
        `}

        <!-- Owner / founder name. A design sample is not a real business
             page, so an invented owner would be noise. And Local Website
             Options has no About page for a founder to appear on: the name
             was collected, stored on the job, and never read by anything
             utils/runLocalOptions.js passes to the renderer. -->
        ${isLocalOptions() ? '' : `
        <div class="mb-3" ${state.siteMode === 'sample' ? 'style="display:none;"' : ''}>
          <div class="form-check">
            <input class="form-check-input" type="checkbox" id="includeOwner" name="global[includeOwner]">
            <label class="form-check-label" for="includeOwner">
              Include an owner or founder name on the About page
            </label>
          </div>

          <div id="ownerNameWrap" class="mt-2" style="display:none;">
            <input type="text" name="global[ownerName]" class="form-control"
                   placeholder="e.g. Marcus Delgado">
            <div class="form-text">
              Leave blank and we'll create a name that suits the area.
            </div>
          </div>
        </div>
        `}

        <!-- Main Location.
             NOT SHOWN for Local Website Options: the City and State boxes
             above already say where the business is, and asking the same
             question twice is how the two answers come back different. The
             route composes location as "City, ST" from them. -->
        ${isLocalOptions() ? '' : `
        <div class="mb-3">
          <label class="form-label">Main Location</label>
          <input type="text" name="global[location]" class="form-control" required />
        </div>
        `}


        <!-- Phone -->
        <!--
          type="tel" validates NOTHING. Unlike type="email", a browser accepts
          any string in a tel input, so "call me" satisfied the required
          attribute and
          generated a whole site with that text in every title, every meta
          description and every click-to-call link.

          The placeholder shows the expected shape. The actual check is
          isPhoneLike() in the step validator below, backed by
          isDialablePhone() on the server, which is the one that counts.
        -->
        <div class="mb-3">
          <label class="form-label">Phone</label>
          <input type="tel" name="global[phone]" class="form-control"
                 placeholder="(512) 894-6167" required />
        </div>


        <!-- Email-->
        <div class="mb-3">
          <label class="form-label">Email</label>
          <input type="email" name="global[email]" class="form-control" required />
        </div>


        <!-- FIVE CONTROLS THAT THE ELEVEN-PAGE SITE HAS NOWHERE TO PUT.
             Edwin, 28 October, naming four of them; the trust badges went
             with them for the same reason.

             Four of the five describe the ABOUT PAGE, and Local Website
             Options has no About page: its eleven are home, six services,
             contact and three legal. The fifth, the Map CID, feeds the
             LocalBusiness schema that runGeneration builds — this mode
             builds its own in render/schema.js, out of the four address
             boxes, and never looks at a CID.

             A TICKED BOX THAT CHANGES NOTHING IS WORSE THAN NO BOX. It
             reads as a promise the finished site does not keep, and the
             customer only finds out by looking for a price table that was
             never going to be there.

             UNRENDERED FOR THIS MODE, display:none FOR A DESIGN SAMPLE, and
             the difference is deliberate rather than untidy: the sample
             rules predate this and changing them would change a live
             product. None of these carry the required attribute, so either
             would work here; not rendering is what makes it visible in the
             markup that the control does not exist in this mode.

             (No backticks in this comment. It sits inside a template
             literal, and one backtick ends the string early — which is the
             second time today.) -->
        ${isLocalOptions() ? '' : `
         <!-- Google Map CID. Feeds the LocalBusiness schema, so it has no
              purpose in a design sample. -->
        <div class="mb-3 mt-3" ${state.siteMode === 'sample' ? 'style="display:none;"' : ''}>
          <label class="form-label" for="googleMapCid">Google Map CID</label>
        <input type="text"
                id="googleMapCid"
                name="global[googleMapCid]"
                class="form-control"
                placeholder="e.g. 12345678901234567890" />
        <div class="form-text">
          Optional. Paste the Google Business CID if you have it.
        </div>
        </div>

        <hr>

        <div class="form-check mt-2">
          <input class="form-check-input" type="checkbox" id="showAboutForm" name="global[showAboutForm]" checked>
          <label class="form-check-label" for="showAboutForm">
            Include contact form on About page
          </label>
        </div>
        `}

        <!-- The price range table.
             HIDDEN ENTIRELY for shapes that cannot have one — a dentist or an
             attorney is not shown an unticked box, because an unticked box
             says "you could turn this on" and they cannot. See
             SHAPES_WITH_PRICING above and CAPABILITIES in businessShape.js,
             which is the authority: the server refuses those shapes whatever
             arrives from here.

             The mode test is FIRST, so a plumber building a Local Website
             Options site is treated the same as a dentist building any site:
             the box is not there to tick. -->
        ${!isLocalOptions() && canHavePricingTable(state.businessType) ? `
        <!-- The rule is INSIDE the conditional, with the field it belongs to.
             Outside it, a dentist's form would show two <hr> lines with
             nothing between them. -->
        <hr>

        <div class="form-check mt-2">
          <input class="form-check-input" type="checkbox" id="showPricingTable" name="global[showPricingTable]" checked>
          <label class="form-check-label" for="showPricingTable">
            Include price range table on About page
          </label>
          <div class="form-text">
            Typical ranges for the area, shown as estimates.
          </div>
        </div>
        ` : ''}

        <!-- The hero trust badges. HIDDEN for every shape but home — see
             SHAPES_WITH_BADGES above for why that list is narrower than the
             pricing one. The description names the two images so the choice
             is not made blind. -->
        ${!isLocalOptions() && canHaveBadges(state.businessType) ? `
        <hr>

        <div class="form-check mt-2">
          <input class="form-check-input" type="checkbox" id="showBadges" name="global[showBadges]" checked>
          <label class="form-check-label" for="showBadges">
            Include trust badges on About page
          </label>
          <div class="form-text">
            Two images beside the heading: &ldquo;Award winning&rdquo; and &ldquo;Licensed and insured&rdquo;.
          </div>
        </div>
        ` : ''}

        <!-- The four EXAMPLE reviews on the About page.
             WHY IT EXISTS — Edwin, 3 November. He built a Rank Fast site, took
             it to WordPress, and wanted the reviews gone. There was no box to
             untick: the section was generated on every build, and the only way
             out was the database. A section nobody can decline is one the
             customer deletes afterwards, every time.

             NO SHAPE GATE, and that is the difference from the two boxes
             above. Those are hidden where capabilities(businessType) forbids
             them — a dentist cannot claim "licensed and insured" and is not
             shown the option. There is no capabilities().reviews, so there is
             nothing to hide this behind, and inventing a shape rule here would
             be a product decision smuggled in as a checkbox. Every shape that
             gets an About page gets the box.

             SHOWN FOR DESIGN SAMPLES TOO, unlike pricing and badges. Those are
             skipped on a sample because they are claims; this section exists to
             be LOOKED at, so a sample keeps it by default — see the comment
             beside generateSampleReviews in utils/runGeneration.js. Default is
             not refusal, though: an unticked box is an instruction, and it is
             honoured in every mode.

             NOT IN LOCAL WEBSITE OPTIONS. That mode has no About page and
             never calls generateSampleReviews. -->
        ${isLocalOptions() ? '' : `
        <hr>

        <div class="form-check mt-2">
          <input class="form-check-input" type="checkbox" id="showReviews" name="global[showReviews]" checked>
          <label class="form-check-label" for="showReviews">
            Include example reviews on About page
          </label>
          <div class="form-text">
            Four placeholder reviews, each opening &ldquo;This is an example review&rdquo;.
            Replace them with real ones before publishing, or untick this.
          </div>
        </div>
        `}

        <!-- The FAQ. WHY IT EXISTS — Edwin, 8 December: *"there are not way
             to update or empty the FAQ fields"*.
             He was looking for it on the EDIT screen. The FAQ answers were
             never editable there, and the fix is not an edit box: emptying a
             box is refused everywhere in that screen, because the templates
             fill fixed slots. What was missing was an off switch, which
             pricing, badges and reviews have each had for weeks.

             NO SHAPE GATE. Every kind of business gets an FAQ, so there is
             nothing to hide it behind.

             HIDDEN ON A DESIGN SAMPLE, because runGeneration skips the FAQ
             on one — a box that cannot change the outcome is worse than no
             box. Same reason the Near Me box below is hidden there. -->
        ${isLocalOptions() || state.siteMode === 'sample' ? '' : `
        <hr>

        <div class="form-check mt-2">
          <input class="form-check-input" type="checkbox" id="showFaq" name="global[showFaq]" checked>
          <label class="form-check-label" for="showFaq">
            Include the FAQ on About page
          </label>
          <div class="form-text">
            Six questions taken from what people actually search, with written
            answers. Unticking also skips the lookup they come from.
          </div>
        </div>
        `}

        <!-- The case study. The other half of the same 8 December report.
             This one IS editable and an edit DOES persist; what does not is
             emptying it, for the reason above. -->
        ${isLocalOptions() || state.siteMode === 'sample' || !canHaveCaseStudy(state.businessType) ? '' : `
        <hr>

        <div class="form-check mt-2">
          <input class="form-check-input" type="checkbox" id="showCaseStudy" name="global[showCaseStudy]" checked>
          <label class="form-check-label" for="showCaseStudy">
            Include a case study on About page
          </label>
          <div class="form-text">
            One paragraph describing a representative job. It is written, not
            taken from a real customer.
          </div>
        </div>
        `}

        <!-- ⚠ HOW THE URLs ARE WRITTEN — 9 December, and it is the second
             half of the Cloudflare indexing fix.

             The first half decided this from global[siteTarget], which only
             the app's own Cloudflare door sets. Edwin: *"I'm building this
             site with Rank Fast mode and then uploading it to cloudflare —
             you said the sitemap fix only runs on cloudflare sites right?"*
             Right, and that is why the fix had never once fired: he takes
             the built files and uploads them himself, so the app is never
             told where they land and the flag was false on every site.

             The app cannot observe a destination it is not given, so this
             asks.

             UNTICKED BY DEFAULT, EDWIN'S CALL, 9 December. It shipped
             ticked that morning, on the argument that of the two defaults
             the ticked one fails visibly — a 404 on the first click —
             while the unticked one recreates an indexing fault nobody sees
             for weeks. He asked for it the other way round the same day.

             IT IS HIS CALL AND THE ARGUMENT STILL STANDS, so the risk is
             written down rather than argued again: a Cloudflare build with
             this box forgotten looks perfect and indexes one page. The
             review step is what catches it — "Page URLs: With .html" is on
             the last screen before Generate, which is the only place that
             mistake is visible before it reaches Search Console.

             ⚠ AND THIS COMMENT IS ONE COMMENT, 10 December. It was three,
             briefly, because two edits each closed it and opened a new one
             in the middle — which left the last two paragraphs outside any
             comment at all. They rendered on the form, in grey text under
             the checkbox, trailing a bare close marker. Edwin saw it on the
             step he was filling in.

                 AN HTML COMMENT IS NOT A BLOCK YOU CAN EDIT THE MIDDLE OF
                 WITHOUT COUNTING THE DELIMITERS.

             AND NOT A CHARACTER YOU CAN QUOTE IN ONE EITHER. The first fix
             spelled the close marker out, in quotes, to explain the bug —
             and a comment ends at the FIRST close marker, so the sentence
             describing the leak created the same leak one line lower. The
             test below caught it; I did not.

             test-wizard-steps.js now fails on an unbalanced comment marker
             anywhere in this form.

             NOTE FOR WHOEVER CHANGES THIS AGAIN: the default lives in ONE
             place, the "checked" attribute below. The server reads absent as
             "the extension stays" (see dropHtmlWanted in utils/pageHref.js),
             and that is NOT the same question — absent there means the
             submission did not come from this wizard at all. Adding or
             removing that attribute does not touch it.

             AND NO BACKTICKS IN THIS COMMENT. It sits inside a template
             literal, so a backtick here ends the string and the whole file
             stops parsing — which is exactly how this note was first
             written, and node --check caught it.

             ⚠ TICKED ON THE APP'S OWN CLOUDFLARE DOOR — 10 December, and
             this was a bug for about a day.

             Unticking it by default was right for a build the customer
             downloads: nobody knows where those files are going. It was
             WRONG for /cloudflare-sites/new, where the app publishes to
             Cloudflare itself and knows the destination for certain.

             The two halves conspired. dropHtmlWanted() lets a PRESENT
             field outrank the destination — deliberately, so the review
             step cannot promise one thing and build another — and
             injectHiddenSnapshot sends this field on every submit, empty
             when unticked. So on the one door where the answer is not in
             doubt, an untouched form said "keep .html" and was obeyed.

                 A DEFAULT THAT IS RIGHT FOR ONE DOOR IS NOT RIGHT FOR
                 EVERY DOOR. The destination the app already knows is what
                 decides the default; the customer still decides the value.

             Edwin was part-way through building an apex site on this door
             when it was found.

             NOT ON A DESIGN SAMPLE. One page, written as index.html and
             linked as the bare root, which no host redirects — the box
             could not change the outcome, and the FAQ box two blocks up is
             hidden for the same reason.

             NOT IN LOCAL WEBSITE OPTIONS, which already writes directory
             URLs (/slug/ from slug/index.html). Those work everywhere and
             were never affected by any of this. -->
        ${isLocalOptions() || state.siteMode === 'sample' ? '' : `
        <hr>

        <div class="form-check mt-2">
          <input class="form-check-input" type="checkbox" id="dropHtmlExtension"
                 name="global[dropHtmlExtension]"
                 ${publishesToCloudflare() ? 'checked' : ''}>
          <label class="form-check-label" for="dropHtmlExtension">
            Write page URLs without <code>.html</code>
          </label>
          <div class="form-text">
            <strong>Tick this if the site is going to Cloudflare Pages</strong>
            (or Netlify or Vercel). Those hosts serve <code>/services</code> and
            redirect <code>/services.html</code> to it &mdash; so leaving the extension
            on points your sitemap and every link at a redirect, and the pages do not
            get indexed. Leave it unticked for plain static hosting, for the WordPress
            export, or to open the downloaded files straight from a folder.
          </div>
        </div>
        `}

        ${isLocalOptions() ? '' : `
        <hr>

        <!-- Near Me. Hidden for design samples, and unchecked so the
             near-me section is not generated at all. -->
        <div class="form-check" ${state.siteMode === 'sample' ? 'style="display:none;"' : ''}>
          <input class="form-check-input" type="checkbox" id="useNearMe" name="global[useNearMe]" value="true"
                 ${state.siteMode === 'sample' ? '' : 'checked'}>
          <label class="form-check-label" for="useNearMe">
            Check to optimize About Us page with "Near Me" term
          </label>
        </div>
        `}

        <hr>

        <!-- What this business can claim.
             Everything here is a statement of FACT about the business, so the
             owner ticks what is true rather than the generator asserting it.
             Home services arrive pre-ticked, which is what the page said
             before this existed; every other kind of business starts empty.
             Nothing unticked is ever offered to the model.

             NOT IN LOCAL WEBSITE OPTIONS, and its own description says why:
             "These appear on the About page". That mode has no About page,
             and trustClaims is read by nothing it runs — not
             utils/runLocalOptions.js, not the prompt, not the renderer, not
             the schema. Ten ticked boxes that change nothing, which is the
             worst kind: they read as a promise the eleven pages do not keep.

             (No backticks in here. This block is a template literal and one
             backtick ends the string early — the third time today, in the
             file whose own comment forty lines up says exactly that.)

             The ninth control cut from this form on 28 October, for the same
             reason as the other eight. -->
        ${isLocalOptions() ? '' : `
        <div class="mb-3" id="trustClaimsBlock">
          <label class="form-label">What can this business claim?</label>
          <div class="form-text mb-2">
            Only tick what is actually true. These appear on the About page as
            statements of fact, and anything left unticked is never written.
          </div>
          <input type="hidden" id="trustClaims" name="global[trustClaims]" value="">
          <div class="row g-2" id="trustClaimsList"></div>
        </div>

        <hr>
        `}


        <!-- Business Hours-->
        <div class="mb-3">
          <label class="form-label">Business Hours</label>
          <div class="form-check form-switch">
            <input class="form-check-input" type="checkbox" id="is24Hours" name="global[is24Hours]">
            <label class="form-check-label" for="is24Hours">Open 24 Hours</label>
          </div>
        </div>

        <div id="hoursContainer">
          ${['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(day => `
            <div class="row mb-2 align-items-center">
              <div class="col-sm-2"><strong>${day}</strong></div>
              <div class="col-sm-3">
                <input type="time" class="form-control"
                  name="global[hours][${day.toLowerCase()}][open]"
                  data-open-for="${day.toLowerCase()}">
              </div>
              <div class="col-sm-3">
                <input type="time" class="form-control"
                  name="global[hours][${day.toLowerCase()}][close]"
                  data-close-for="${day.toLowerCase()}">
              </div>
              <div class="col-sm-4">
                <div class="form-check">
                  <input class="form-check-input day-closed" type="checkbox"
                    id="closed-${day.toLowerCase()}"
                    name="global[hours][${day.toLowerCase()}][closed]"
                    value="true"
                    data-day="${day.toLowerCase()}">
                  <label class="form-check-label" for="closed-${day.toLowerCase()}">Closed</label>
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <hr>

        <!-- Social Profiles-->
        <label class="form-label">Social Profiles</label>
        ${['facebookUrl','twitterUrl','linkedinUrl','youtubeUrl','instagramUrl','pinterestUrl'].map(field => `
          <div class="mb-3">
            <label class="form-label">${field.replace('Url','').replace(/([A-Z])/g,' $1')} URL</label>
            <input type="url" name="global[${field}]" class="form-control" />
          </div>
        `).join('')}

        <!-- The intro video.
             NOT SHOWN for Local Website Options. Its own form text says the
             video appears "on the About / Home page", and none of that
             mode's eleven pages embeds one — not the home page it writes,
             and there is no About page at all. Asking for a URL and
             embedding it nowhere is the same defect as the price-range box.

             THE SOCIAL PROFILES ABOVE STAY, and are the opposite case: the
             footer of all eleven pages renders them, through
             socialFrom() in utils/runLocalOptions.js. They were being
             dropped on the way, which was a wiring gap rather than a
             control with nowhere to go. -->
        ${isLocalOptions() ? '' : `
        <hr>

        <div class="mb-3">
          <label for="youtubeVideoUrl" class="form-label">
            Provide a YouTube video URL (optional)
          </label>
          <input
            type="url"
            class="form-control"
            id="youtubeVideoUrl"
            name="global[youtubeVideoUrl]"
            placeholder="https://www.youtube.com/watch?v=XXXXXXXXXXX"
          >
          <div class="form-text">
            Paste a full YouTube link. This video will show on the About / Home page.
          </div>
        </div>
        `}



      </div>
    `;
    container.appendChild(block);

    /* WHERE IT GOES, ASKED WITH EVERYTHING ELSE ABOUT THE SITE — 18
     * November, at Edwin's request. /github-sites asks for its domain here,
     * among the phone and the address, and this door asked for its own at
     * the very end instead.
     *
     * BEFORE restoreFormValues() AND BEFORE THE SNAPSHOT IS TAKEN, which is
     * the whole reason this line sits exactly here. `container` is inside
     * `#websiteForm`, so snapshotFormValues(form) picks these three up with
     * the rest and injectHiddenSnapshot() replays them at submit — the
     * fields travel on their own and nothing else had to learn about them.
     * Appended after the footer instead, they would be below the Continue
     * button; appended after the snapshot is read, they would be empty in
     * it.
     *
     * THE VALUES ARE NOT TRUSTED. The server checks the subdomain's shape,
     * that the domain is in the website pool and enabled, that the hostname
     * is free across both products, and that the account has room — see
     * createAndPublish() in routes/cloudflareSitesRoute.js. This is a
     * convenience, not a gate. */
    if ('cloudflare' === LOCKED_TARGET) renderCloudflareFields(container);

    // Footer: Back/Next (Next validates)
    const footer = el('div', { class: 'd-flex gap-2 wizard-nav' });
    const backBtn = el('button', { type: 'button', class: 'btn', style: 'background:#148ec6;color:#fff;min-width:150px;font-size:18px;' }, 'Back');
    const resetBtn = el('button', { type: 'button', class: 'btn btn-warning', style: 'min-width:150px;font-size:18px;margin-left:20px' }, 'Start Over');

    const nextBtn = el('button', { type: 'button', class: 'btn btn-success ms-auto', style: 'min-width:150px;font-size:18px;' }, 'Continue');
    footer.append(backBtn, resetBtn, nextBtn);
    container.appendChild(footer);
    resetBtn.addEventListener('click', startOver);

    // Drop any mirrors left over from a previous pass through the wizard.
    // They are rebuilt from state when the user moves forward again.
    form.querySelectorAll('.js-hidden-mainform, .js-hidden-mirror').forEach(n => n.remove());

    // Restore any previously typed main-form values
    restoreFormValues(form, state.mainFormSnapshot);

    /* AND THE APEX TICK IS A CHECKBOX, SO RESTORING IT CHANGES NOTHING ELSE.
     * restoreFormValues sets `checked` directly, which fires no `change`, so
     * the Subdomain box beside it would come back live under a ticked box.
     * No-ops on every mode but the Cloudflare one, where the card is not
     * rendered at all. */
    syncApexTick(container);

    // Hours hookup (from hoursOfOperation.js)
    if (window.attachHours) window.attachHours();

    // Trust claims. Built from the business type chosen back on the type step,
    // so a dentist is never shown "workmanship warranty" — it is not in their
    // shape's list at all.
    //
    // Rendered AFTER restoreFormValues, because the boxes do not exist until
    // this runs and the snapshot carries only the hidden field. The hidden
    // field is the single source of truth for what gets posted: a checkbox
    // array arrives nested through one body parser and flat through another,
    // and this route already carries a `body.global?.x ?? body['global[x]']`
    // dance because of exactly that.
    renderTrustClaims(container, form);

    // Owner name field: only shown when the box is ticked. Runs after
    // restoreFormValues so a previously ticked box reopens with its value.
    const ownerToggle = container.querySelector('#includeOwner');
    const ownerWrap   = container.querySelector('#ownerNameWrap');

    if (ownerToggle && ownerWrap) {
      const syncOwner = () => {
        ownerWrap.style.display = ownerToggle.checked ? '' : 'none';
      };
      syncOwner();
      ownerToggle.addEventListener('change', syncOwner);
    }

    /* THE DOMAIN LIST, FETCHED AFTER THE STEP IS DRAWN.
     *
     * AFTER restoreFormValues, and that ordering matters: the options do not
     * exist until this resolves, and a <select> cannot hold a value for an
     * option it has not got yet. So the snapshot's choice is reapplied below
     * once they are in, rather than being restored with everything else and
     * silently dropped.
     *
     * A FAILURE LEAVES THE STEP USABLE AND SAYS SO. The alternative is a
     * dropdown stuck on "Loading the domains…" for ever, which reads as a
     * hung page rather than as a request that failed. */
    if (isLocalOptions()) {
      const picker = container.querySelector('#siteDomain');

      if (picker) {
        const chosen = (state.mainFormSnapshot || {})['global[domainId]'] || '';

        fetch('/api/site-domains', { headers: { Accept: 'application/json' } })
          .then(res => (res.ok ? res.json() : Promise.reject(new Error('HTTP ' + res.status))))
          .then((data) => {
            const rows = (data && data.domains) || [];

            if (!rows.length) {
              picker.innerHTML = '<option value="">No domains are set up yet</option>';
              return;
            }

            /* THE DOMAIN, AND THE REGISTRAR — AND STILL NOT THE LABEL.
             *
             * Edwin, 29 October: "why are we showing the domain name + the
             * label. I should be only the domain name." The label exists
             * for the admin table, where a column of bare domains is hard
             * to scan against a list of clients; here it was noise, and
             * when somebody typed the domain into both boxes it read
             * "7-y.xyz — 7-y.xyz". It is still not shown, and `row.label`
             * is still deliberately unused below.
             *
             * Edwin, 14 November: "it should reflect the registrar". That
             * is a different fact — not what this domain is CALLED, but
             * where it is REGISTERED — and it cannot repeat the domain,
             * which is what made the label redundant. A row with no
             * registrar set still shows the domain alone.
             *
             * THE DOMAIN IS STILL THE THING THEY ARE CHOOSING. It is what
             * appears in the address of every page they are about to pay
             * for, so it stays first and the registrar trails it. */
            const describe = (row) =>
              row.registrar ? row.domain + ' — ' + row.registrar : row.domain;

            picker.innerHTML = '<option value="">Choose a domain…</option>'
              + rows.map(row =>
                '<option value="' + row.id + '">' + describe(row) + '</option>').join('');

            if (chosen) picker.value = chosen;
          })
          .catch(() => {
            picker.innerHTML =
              '<option value="">Could not load the domains — reload the page</option>';
          });
      }
    }

    // Remove red outline when user fixes input (text/time/checkbox)
    container.addEventListener('input', (ev) => {
      if (ev.target.classList?.contains('is-invalid')) ev.target.classList.remove('is-invalid');
    });
    container.addEventListener('change', (ev) => {
      if (ev.target.classList?.contains('is-invalid')) ev.target.classList.remove('is-invalid');
    });

    backBtn.addEventListener('click', () => {
      state.mainFormSnapshot = snapshotFormValues(form);
      rememberPickedDomain(container);
      go(STEP.DESIGN);
    });

    nextBtn.addEventListener('click', () => {
      // Validate required text/email/tel fields
      /* THE ADDRESS BOXES DIFFER BY MODE, so the list that validates them
       * has to as well. Listing a field that was never rendered is harmless
       * — the map below returns null and the loop skips it — but listing the
       * wrong ones means a mode whose address is never checked at all. */
      const requiredFields = [
        'global[businessName]',

        /* THE DOMAIN IS A DIFFERENT FIELD IN THIS MODE, and listing the
         * wrong one means it is never checked: the map below returns null
         * for a field that was not rendered and the loop skips it, so a
         * customer could reach the end with no domain picked and the build
         * would fail three minutes later, after paying for the writing.
         *
         * AND ON ONE DOOR IT IS NEITHER FIELD — see asksForDomain(). A list
         * that named a box this page does not render would be skipped
         * silently by that same loop, which is the quiet half of the bug it
         * was written for. */
        ...(asksForDomain()
          ? [picksPoolDomain() ? 'global[domainId]' : 'global[domain]']
          : []),

        /* AND ON THE CLOUDFLARE DOOR IT IS THREE BOXES, NOT ONE — 18
         * November, when "Where it goes" moved onto this step. Leaving them
         * off this list is the same silent hole the comment above describes
         * and one step worse: `required` on the markup does nothing here,
         * because Continue is a plain button and the form is never natively
         * submitted until the review step. The customer would walk to the
         * end and be refused there, having answered everything. */
        /* AND THE SUBDOMAIN DROPS OFF THE LIST WHEN THE APEX IS TICKED — 3
         * December. The box is disabled and empty by then, and this check
         * refuses an empty value whatever `checkValidity()` says about a
         * disabled control, so leaving it listed would make the tick
         * un-usable: Continue would refuse the step and point at a box the
         * customer has deliberately switched off.
         *
         * READ HERE, NOT AT RENDER. This list is rebuilt on every press. */
        ...('cloudflare' === LOCKED_TARGET
          ? ['global[cloudflare][name]',
            ...(apexTicked(container) ? [] : ['global[cloudflare][prefix]']),
            'global[cloudflare][domain]']
          : []),

        ...(isLocalOptions()
          ? ['global[street]', 'global[city]', 'global[state]', 'global[zip]']
          : ['global[address]', 'global[location]']),
        'global[phone]',
        'global[email]'
      ];
      const inputs = requiredFields.map(name => container.querySelector(`[name="${name}"]`));

      /**
       * Ten digits, or eleven starting with 1 — the same rule as
       * isDialablePhone() in utils/helpers.js.
       *
       * Deliberately duplicated rather than shared: this file is served to the
       * browser and helpers.js is not, and a build step to share one function
       * is not worth it for four lines. The SERVER is the authority; this only
       * saves the customer a round-trip. If the rule changes, change both —
       * test-phone.js asserts they agree by reading this file.
       */
      const isPhoneLike = (value) => {
        const digits = String(value || '').replace(/\D/g, '');
        return digits.length === 10 || (digits.length === 11 && digits.startsWith('1'));
      };

      /* THE STATE AND ZIP RULES, MIRRORED FROM THE SERVER.
       *
       * utils/localOptions/address.js is the authority; these two save the
       * customer a round-trip, exactly as isPhoneLike() above does, and the
       * comment on that one applies word for word. The state list is NOT
       * mirrored — fifty-one entries in this file would be a fourth copy of
       * it — so a two-letter code that is not a real state is caught by the
       * server and reported on this box by name. */
      const isZipLike = (value) => /^\d{5}(-\d{4})?$/.test(String(value || '').trim());
      const isStateLike = (value) => /^[A-Za-z]{2}$/.test(String(value || '').trim());

      let firstInvalid = null;
      let phoneBadFormat = false;

      /* KEYED BY FIELD, NOT A SINGLE STRING. A plain variable holds whatever
       * failed LAST, which with a bad state AND a bad ZIP is the wrong
       * message pointed at the wrong box. The lookup below asks for the
       * message belonging to the box being focused. */
      const badFormat = {};

      inputs.forEach(input => {
        if (!input) return;
        const val = String(input.value || '').trim();
        const field = input.getAttribute('name');
        let ok = input.checkValidity() && val !== '';

        // type="tel" accepts any string, so checkValidity() passes "call me".
        if (ok && field === 'global[phone]' && !isPhoneLike(val)) {
          ok = false;
          phoneBadFormat = true;
        }

        /* SAME REASON, DIFFERENT BOXES: a filled box that is the wrong shape
         * needs its own message, because "Please fill out ZIP code" about a
         * box with 7864 in it reads as a bug in the form. */
        if (ok && field === 'global[state]' && !isStateLike(val)) {
          ok = false;
          badFormat[field] = 'Use the two-letter state code, e.g. TX.';
        }

        if (ok && field === 'global[zip]' && !isZipLike(val)) {
          ok = false;
          badFormat[field] = 'Enter a 5-digit ZIP code, e.g. 78641.';
        }

        if (!ok) {
          if (!firstInvalid) firstInvalid = input;
          input.classList.add('is-invalid');
        } else {
          input.classList.remove('is-invalid');
        }
      });

      // A filled-but-malformed phone needs its own message: "Please fill out
      // Phone" is wrong and confusing when the box visibly has something in it.
      if (phoneBadFormat && firstInvalid?.getAttribute('name') === 'global[phone]') {
        firstInvalid.focus();
        showAlert(container, 'Enter a 10-digit phone number, e.g. (512) 894-6167.');
        return;
      }

      if (firstInvalid) {
        firstInvalid.focus();
        const name = firstInvalid.getAttribute('name');

        /* A FILLED BOX OF THE WRONG SHAPE GETS THE SHAPE'S MESSAGE, and only
         * then does it fall back to "Please fill out X". Checked before the
         * labels, because the labels have an answer for every field and
         * would always win. */
        if (badFormat[name]) {
          showAlert(container, badFormat[name]);
          return;
        }

        const labels = {
          'global[businessName]': 'Business Name',
          'global[domain]': 'Domain',
          'global[domainId]': 'Domain',
          'global[address]': 'Address',
          'global[location]': 'Main Location',
          'global[street]': 'Street address',
          'global[city]': 'City',
          'global[state]': 'State',
          'global[zip]': 'ZIP code',
          'global[phone]': 'Phone',
          'global[email]': 'Email',

          /* THE THREE THAT ARRIVED WITH "WHERE IT GOES". A field in the
           * required list with no label here falls back to "all required
           * fields", which points at nothing on a step with twenty boxes. */
          'global[cloudflare][name]': 'Name',
          'global[cloudflare][prefix]': 'Subdomain',
          'global[cloudflare][domain]': 'Domain',
        };
        showAlert(container, `Please fill out ${labels[name] || 'all required fields'}.`);
        return;
      }

      // ===== Business Hours validation =====
      const is24 = container.querySelector('#is24Hours')?.checked;
      if (!is24) {
        const days = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];
        let hoursValid = true;
        let firstInvalidHoursControl = null;
        const sameTimeDays = [];

        for (const day of days) {
          const openEl  = container.querySelector(`[name="global[hours][${day}][open]"]`);
          const closeEl = container.querySelector(`[name="global[hours][${day}][close]"]`);
          const closedEl = container.querySelector(`#closed-${day}`);

          const isClosed = !!closedEl?.checked;
          const openVal = (openEl?.value || '').trim();
          const closeVal = (closeEl?.value || '').trim();

          // Rule: for EACH day, either mark Closed OR provide BOTH open & close
          // times. A closing time EARLIER than the opening one is fine — a bar
          // open 5pm to 1am closes the next morning, and refusing that was a
          // bug that produced no website and named no day. The one impossible
          // pair is two identical times, which the server refuses too;
          // "Open 24 Hours" is the switch for round-the-clock.
          if (!isClosed) {
            const sameTime = !!openVal && !!closeVal && openVal === closeVal;
            if (sameTime) sameTimeDays.push(day);
            if (!openVal || !closeVal || sameTime) {
              hoursValid = false;
              openEl?.classList.add('is-invalid');
              closeEl?.classList.add('is-invalid');
              if (!firstInvalidHoursControl) firstInvalidHoursControl = openEl || closeEl;
            } else {
              openEl?.classList.remove('is-invalid');
              closeEl?.classList.remove('is-invalid');
            }
          } else {
            openEl?.classList.remove('is-invalid');
            closeEl?.classList.remove('is-invalid');
          }
        }

        if (!hoursValid) {
          firstInvalidHoursControl?.focus();
          showAlert(container, sameTimeDays.length
            ? 'Business Hours: '
              + sameTimeDays.map(d => d[0].toUpperCase() + d.slice(1)).join(', ')
              + ' opens and closes at the same time. For round-the-clock, use the '
              + '"Open 24 Hours" switch.'
            : 'Please complete Business Hours: for each day, either enter BOTH Open & Close times or check "Closed". Or turn on "Open 24 Hours".');
          return;
        }
      }

      // All good — snapshot and move on
      state.mainFormSnapshot = snapshotFormValues(form);

      /* THE DOMAIN'S TEXT, KEPT BEFORE THIS STEP IS TORN DOWN.
       *
       * The snapshot holds the picker's VALUE, which is a row id — not a
       * thing a customer can check on the review card. The text is on the
       * selected <option>, and by the time Review renders, this step's DOM
       * has been replaced and there is no option left to read. */
      rememberPickedDomain(container);

      go(STEP.PAGES);
    });
  }



  // -----------------------------
  // Step 6 : Service Pages
  // -----------------------------
  //
  // Locations used to live on this step too. They were split out on
  // 21 September: with the suggestion panel above the rows, one step was
  // carrying a list somebody fills twenty times and a second list somebody
  // fills twenty times, and it read as a wall.
  //
  // THE RULE THAT MAKES THE SPLIT SAFE: each step writes its values into
  // `state` on the way out, in BOTH directions. currentPageNames() and
  // currentLocationNames() read the DOM first and fall back to `state`, and
  // once only one of the two lists is on screen that fallback is the only
  // source the other has. The credit quote, the suggestion call and the
  // saved draft all depend on it.
  function renderPagesStep() {
    container.innerHTML = '';

    const header = el('div', { class: 'mb-3' });
    header.innerHTML = `
      <h4 class="mb-2">${stepNumber(STEP.PAGES)}. Service Pages</h4>
      <div class="d-flex flex-wrap gap-2">${contextBadges()}</div>
    `;
    container.appendChild(header);

    // ===== SERVICE PAGES =====
    const svcWrap = el('div', { class: 'mb-4' });

    // The suggestion panel sits ABOVE the rows, because it is what most
    // people will use to fill them — twenty-five services typed by hand is
    // why most sites here end up with five.
    const suggestWrap = el('div', { id: 'suggestBlock', class: 'mb-3' });
    svcWrap.appendChild(suggestWrap);

    const pagesList = el('div', { id: 'pagesList' });
    svcWrap.appendChild(pagesList);

    const addPageBtn = el('button', { type: 'button', class: 'btn btn-success me-2' }, '+ Add page');
    const svcHint = el('div', { class: 'form-text mt-2' }, 'At least one service page is required.');
    svcWrap.append(addPageBtn, svcHint);
    const hr = el('hr');
    svcWrap.append(hr);

    const addRow = (val='') => addPageRow(pagesList, val);

    if (state.pages.length) state.pages.forEach(p => addRow(p)); else addRow('');

    mountSuggestPanel(suggestWrap, pagesList);

    svcWrap.addEventListener('click', (e) => {
      if (e.target && e.target.classList.contains('btn-remove-page')) {
        e.preventDefault(); e.stopPropagation();

        const row = e.target.closest('.page-row');

        // A row that came from a ticked box takes the tick with it.
        //
        // Without this the box stays ticked over a row that is gone, and the
        // customer cannot get it back: ticking an already-ticked box fires
        // nothing, so they have to untick and re-tick to work out what
        // happened. The box and the row are two views of one thing and both
        // controls have to say the same thing about it.
        untickSuggestionFor(row);

        row?.remove();
        reindexPageRows(pagesList);
        refreshCredits();
      }
    });
    // THE GATE.
    //
    // Without it, someone with 150 credits can enter ten pages and only find
    // out at the review step — after all the typing. Blocking the click is
    // legitimate in a way that interrupting someone mid-keystroke is not:
    // this fires on a deliberate action, and the action is one that cannot
    // succeed.
    //
    // The price comes from the server, priced as if the new page already
    // existed, so the gate and the review total can never disagree.
    addPageBtn.addEventListener('click', async () => {
      addPageBtn.disabled = true;
      const label = addPageBtn.textContent;
      addPageBtn.textContent = 'Checking…';

      try {
        const q = await fetchQuote({ extraPages: 1 });

        credits.total = q.totalCost;
        credits.available = q.available;
        credits.loaded = true;

        if (!q.affordable) {
          showCreditsModal(q);
          return;
        }
      } catch (_) {
        // A failed check must NOT block the customer. The server checks again
        // before any work is done, so the cost of being wrong here is a
        // rejection later; the cost of blocking is someone unable to use the
        // form because a request blipped.
      } finally {
        addPageBtn.disabled = false;
        addPageBtn.textContent = label;
      }

      addRow('');
    });
    svcWrap.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target?.closest('#pagesList')) e.preventDefault();
    });
    container.appendChild(svcWrap);

    const footer = el('div', { class: 'd-flex gap-2 wizard-nav' });
    const backBtn = el('button', { type: 'button', class: 'btn', style: 'background:#148ec6;color:#fff;min-width:150px;font-size:18px;' }, 'Back');
    const resetBtn = el('button', { type: 'button', class: 'btn btn-warning', style: 'min-width:150px;font-size:18px;margin-left:20px;' }, 'Start Over');
    const nextBtn = el('button', { type: 'button', class: 'btn btn-success ms-auto btn-submit', style: 'min-width:180px;font-size:18px;' }, 'Next →');
    footer.append(backBtn, resetBtn, nextBtn);
    container.appendChild(footer);

    resetBtn.addEventListener('click', startOver);

    backBtn.addEventListener('click', () => {
      savePages();
      go(STEP.MAIN);
    });

    nextBtn.addEventListener('click', () => {
      const pi = container.querySelectorAll('#pagesList input[type="text"]');
      const pagesVals = [...pi].map(i => i.value.trim()).filter(Boolean);

      // Duplicate service pages would overwrite each other's HTML file
      const pageDupes = findDuplicates([...pi]);
      if (pageDupes.dupes.length) {
        [...pi].forEach(i => i.classList.remove('is-invalid'));
        pageDupes.dupes.forEach(i => i.classList.add('is-invalid'));
        pageDupes.dupes[0]?.focus();
        showAlert(container, `Duplicate service page: ${pageDupes.labels.join(', ')}. Each page needs a different name.`);
        return false;
      }

      if (pagesVals.length === 0) {
        pi[0]?.classList.add('is-invalid');
        pi[0]?.focus();
        showAlert(container, 'Please add at least one service page.');
        return;
      }

      state.pages = pagesVals;
      go(STEP.LOCATIONS);
    });

    container.addEventListener('input', (ev) => {
      if (ev.target.classList?.contains('is-invalid')) ev.target.classList.remove('is-invalid');
    }, { once: true });
  }

  /** The service rows, into state. Called on every way out of that step. */
  function savePages() {
    const pi = container.querySelectorAll('#pagesList input[type="text"]');
    if (!pi.length) return;   // not on screen; state already holds the truth
    state.pages = [...pi].map(i => i.value.trim()).filter(Boolean);
  }

  /** The locations and the toggle, into state. Same rule. */
  function saveLocations(toggle) {
    if (!toggle) return;
    const li = container.querySelectorAll('#locationsList input[name="global[locationPages][]"]');
    state.addLocations = !!toggle.checked;
    state.locations = state.addLocations
      ? [...li].map(i => i.value.trim()).filter(Boolean)
      : [];
  }


  // -----------------------------
  // Step 7 : Location Pages
  // -----------------------------
  function renderLocationsStep() {
    container.innerHTML = '';

    /* THIS STEP WAS RELABELLED "Service Area" FOR Local Website Options FOR
     * ABOUT AN HOUR ON 28 OCTOBER, and then that mode stopped reaching it at
     * all — hiddenSteps() lists it. The towns come from
     * utils/nearbyPlaces.js now, which is free, offline and does not need
     * asking. So this step is back to being only what it always was. */
    const header = el('div', { class: 'mb-3' });
    header.innerHTML = `
      <h4 class="mb-2">${stepNumber(STEP.LOCATIONS)}. Location Pages</h4>
      <div class="d-flex flex-wrap gap-2">${contextBadges()}</div>
    `;
    container.appendChild(header);

    const locToggleWrap = el('div', { class: 'form-check form-switch mb-3' });
    locToggleWrap.innerHTML = `
      <input class="form-check-input" type="checkbox"
       id="addLocations"
       name="global[addLocations]"
       value="true"
       ${state.addLocations ? 'checked' : ''}>

      <label class="form-check-label" for="addLocations" style="font-size:18px;">Add location pages</label>
    `;
    container.appendChild(locToggleWrap);

    const locBlock = el('div', { id: 'locationsBlock', class: ' p-3 mb-3' });

    // The suggestion panel goes INSIDE locationsBlock, above the rows, so the
    // toggle hides it along with everything else it governs.
    const locSuggestWrap = el('div', { id: 'locSuggestBlock', class: 'mb-3' });

    const locList  = el('div', { id: 'locationsList', class: 'mb-2' });
    const addLocBtn = el('button', { type: 'button', class: 'btn btn-sm btn-success', id: 'addLocationBtn' }, '+ Add another location');
    const locHint = el('div', { class: 'form-text mt-2' }, 'Format: City, ST (e.g., Austin, TX). When toggle is ON, at least one location is required.');
    locBlock.append(locSuggestWrap, locList, addLocBtn, locHint);
    container.appendChild(locBlock);

    const locToggle = locToggleWrap.querySelector('#addLocations');
    const ensureVisible = () => locBlock.style.display = locToggle.checked ? 'block' : 'none';
    locToggle.addEventListener('change', ensureVisible);

    // THE LOCATION GATE.
    //
    // A location page costs the same as a service page, so it needs the same
    // guard — an earlier version gated only "Add page", which meant someone
    // could add locations past their balance and hear nothing until the
    // review step.
    //
    // Intercepted in the CAPTURE phase because this button's real handler
    // lives in locationPages.js, which this file does not own. Capture runs
    // first, so stopping here prevents that handler from firing; when the
    // check passes we call its published helper ourselves. Editing the other
    // file would work too, and would leave the gate somewhere nobody looks
    // when they wonder why a page was refused.
    /** The row this button adds, however the other file spells it. */
    const appendLocationRow = () => {
      if (window.addLocationInput) {
        window.addLocationInput();
      } else {
        locList.appendChild(el('input', {
          type: 'text', class: 'form-control mb-2', name: 'global[locationPages][]',
        }));
      }
    };

    addLocBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopImmediatePropagation();

      addLocBtn.disabled = true;
      const label = addLocBtn.textContent;
      addLocBtn.textContent = 'Checking…';

      let allowed = true;

      try {
        const q = await fetchQuote({ extraLocations: 1 });

        credits.total = q.totalCost;
        credits.available = q.available;
        credits.loaded = true;

        allowed = q.affordable;
        if (!allowed) showCreditsModal(q);
      } catch (_) {
        // Same rule as the page gate: a failed check must not block the
        // customer. The server checks again before any work is done.
      } finally {
        addLocBtn.disabled = false;
        addLocBtn.textContent = label;
      }

      if (!allowed) return;

      appendLocationRow();
    }, true);   // capture

    const seedLocations = () => {
      locList.innerHTML = '';
      if (state.locations.length) {
        state.locations.forEach(loc => {
          if (window.addLocationInput) {
            window.addLocationInput(loc); // if helper accepts a value
          } else {
            const input = el('input', { type:'text', class:'form-control mb-2', name:'global[locationPages][]', value: loc });
            locList.appendChild(input);
          }
        });
      } else {
        if (window.addLocationInput) window.addLocationInput();
        else locList.appendChild(el('input', { type:'text', class:'form-control mb-2', name:'global[locationPages][]' }));
      }
    };
    ensureVisible(); seedLocations();

    mountLocationSuggestPanel(locSuggestWrap, locList, locToggle);

    const footer = el('div', { class: 'd-flex gap-2 wizard-nav' });
    const backBtn = el('button', { type: 'button', class: 'btn', style: 'background:#148ec6;color:#fff;min-width:150px;font-size:18px;' }, 'Back');
    const resetBtn = el('button', { type: 'button', class: 'btn btn-warning', style: 'min-width:150px;font-size:18px;margin-left:20px;' }, 'Start Over');
    const nextBtn = el('button', { type: 'button', class: 'btn btn-success ms-auto btn-submit', style: 'min-width:180px;font-size:18px;' }, 'Review →');
    footer.append(backBtn, resetBtn, nextBtn);
    container.appendChild(footer);

    resetBtn.addEventListener('click', startOver);

    backBtn.addEventListener('click', () => {
      saveLocations(locToggle);
      go(STEP.PAGES);
    });

    nextBtn.addEventListener('click', () => {
      const addLoc = !!locToggle.checked;
      const li = container.querySelectorAll('#locationsList input[name="global[locationPages][]"]');
      const locVals = addLoc ? [...li].map(i => i.value.trim()).filter(Boolean) : [];

      // Duplicate cities would produce two location pages with one filename
      if (addLoc) {
        const locDupes = findDuplicates([...li]);
        if (locDupes.dupes.length) {
          [...li].forEach(i => i.classList.remove('is-invalid'));
          locDupes.dupes.forEach(i => i.classList.add('is-invalid'));
          locDupes.dupes[0]?.focus();
          showAlert(container, `Duplicate location: ${locDupes.labels.join(', ')}. Each location needs a different city.`);
          return false;
        }
      }

      if (addLoc && locVals.length === 0) {
        li[0]?.classList.add('is-invalid');
        li[0]?.focus();
        showAlert(container, 'Please add at least one location, or turn off “Add location pages”.');
        return;
      }

      state.addLocations = addLoc;
      state.locations = locVals;

      // The service pages were written to state when that step was left, so
      // there is nothing to read out of the DOM for them here.

      // ensure logo mirrored to backend field name="global[logo]"
      //
      // A WORDMARK HAS NO FILE AND MUST NOT BE SENT ONE. The upload field is
      // emptied rather than left alone, because the customer may have picked
      // a file and then changed their mind — and runGeneration prefers an
      // uploaded logo over drawing one, so a stale file would quietly win
      // over the choice they actually made.
      if (state.logoSource === 'wordmark') {
        hiddenLogoInput.files = new DataTransfer().files;
      } else {
        if (!state.logoFile) {
          showAlert(container, 'Please choose a logo to continue.');
          go(STEP.LOGO);
          return;
        }
        const dt2 = new DataTransfer();
        dt2.items.add(state.logoFile);
        hiddenLogoInput.files = dt2.files;
      }

      // ===== inject hidden inputs for pages/locations (your existing code) =====
      // Clean any old mirrors (defense)
      // Rebuild hidden mirrors every submit (clean first)
      form.querySelectorAll('.js-hidden-mirror, .js-hidden-mainform').forEach(n => n.remove());

      // Only inject pages if page inputs are NOT currently in the DOM (prevents duplicates)
      const hasPageInputsInDom = !!form.querySelector('#pagesList input[name^="pages["]');
      if (!hasPageInputsInDom) {
        const hiddenPagesWrap = el('div', { class: 'js-hidden-mirror', style: 'display:none;' });
        state.pages.forEach((p, idx) => {
          hiddenPagesWrap.appendChild(el('input', { type:'hidden', name:`pages[${idx}][filename]`, value:p }));
        });
        form.appendChild(hiddenPagesWrap);
      }

      // Only inject locations if they are NOT currently in the DOM (prevents duplicates)
      const hasLocationInputsInDom = !!form.querySelector('#locationsList input[name="global[locationPages][]"]');
      if (!hasLocationInputsInDom) {
        const hiddenLocWrap = el('div', { class: 'js-hidden-mirror', style: 'display:none;' });
        hiddenLocWrap.appendChild(el('input', {
          type:'hidden', name:'global[addLocations]', value: state.addLocations ? 'true' : ''
        }));
        if (state.addLocations) {
          state.locations.forEach(loc => {
            hiddenLocWrap.appendChild(el('input', { type:'hidden', name:'global[locationPages][]', value: loc }));
          });
        }
        form.appendChild(hiddenLocWrap);
      }

      // Inject hidden inputs for the ENTIRE main form (includes hours!), but
      // if 24h is ON, drop per-day hour keys to avoid backend confusion.
      const is24 =
        state.mainFormSnapshot?.['global[is24Hours]'] === true ||
        state.mainFormSnapshot?.['global[is24Hours]'] === 'true';

      injectHiddenSnapshot(
        form,
        state.mainFormSnapshot,
        'js-hidden-mainform',
        (name) => {
          if (STATE_OWNED_FIELDS.includes(name)) return false;
          if (is24 && name.startsWith('global[hours][')) return false;
          return true;
        }
      );



      // === Inject logoType hidden field ===
      let logoTypeHidden = form.querySelector('input[name="global[logoType]"]');
      if (!logoTypeHidden) {
        logoTypeHidden = document.createElement('input');
        logoTypeHidden.type = 'hidden';
        logoTypeHidden.name = 'global[logoType]';
        logoTypeHidden.classList.add('js-hidden-mirror', 'js-hidden-logo-shape'); // so startOver() cleans it
        form.appendChild(logoTypeHidden);
      }

      logoTypeHidden.value = state.logoType; // "square" | "rect" | "wide"

      // === Inject logoSource hidden field ===
      // Travels with logoType because the server needs both to know what to
      // draw and how big: see the wordmark branch in utils/runGeneration.js.
      form.querySelectorAll('input[name="global[logoSource]"]').forEach(n => n.remove());
      const logoSourceEarly = document.createElement('input');
      logoSourceEarly.type = 'hidden';
      logoSourceEarly.name = 'global[logoSource]';
      logoSourceEarly.classList.add('js-hidden-mirror', 'js-hidden-logo-shape');
      logoSourceEarly.value = state.logoSource; // "upload" | "wordmark"
      form.appendChild(logoSourceEarly);

      // === Inject styleKey here too ===
      // The submit handler also sets this, but injecting it now means the
      // review step reflects exactly what will be posted.
      form.querySelectorAll('input[name="global[styleKey]"]').forEach(n => n.remove());
      // Site mode: lead generation or design sample. Decides what the server
      // builds, so it travels with the other state-owned fields.
      form.querySelectorAll('input[name="global[siteMode]"]').forEach(n => n.remove());
      const siteModeEarly = document.createElement('input');
      siteModeEarly.type = 'hidden';
      siteModeEarly.name = 'global[siteMode]';
      siteModeEarly.classList.add('js-hidden-mirror');
      siteModeEarly.value = state.siteMode;
      form.appendChild(siteModeEarly);

      injectSiteTarget(form);

      // Business type too, so the review step reflects what will be posted
      form.querySelectorAll('input[name="global[businessType]"]').forEach(n => n.remove());
      const businessTypeEarly = document.createElement('input');
      businessTypeEarly.type = 'hidden';
      businessTypeEarly.name = 'global[businessType]';
      businessTypeEarly.classList.add('js-hidden-mirror');
      businessTypeEarly.value = state.businessType;
      form.appendChild(businessTypeEarly);

      const styleKeyEarly = document.createElement('input');
      styleKeyEarly.type = 'hidden';
      styleKeyEarly.name = 'global[styleKey]';
      styleKeyEarly.classList.add('js-hidden-mirror');
      styleKeyEarly.value = state.styleKey;
      form.appendChild(styleKeyEarly);



      // 🔎 DEBUG: inspect exactly what will be sent
      const dbg = new FormData(form);
      for (const [k, v] of dbg.entries()) {
        console.log(k, v instanceof File ? `(File: ${v.name})` : v);
      }



      // Hidden fields are now in place. Show the review step rather than
      // submitting straight away — generating costs credits, so this is the
      // last chance to catch a typo.
      go(STEP.REVIEW);
    });

    container.addEventListener('input', (ev) => {
      if (ev.target.classList?.contains('is-invalid')) ev.target.classList.remove('is-invalid');
    }, { once: true });
  }


  // Step 4: Design and Theme Selection

  function renderDesignStep() {
    container.innerHTML = '';

    // No badge row here: the review step already summarises everything.
    const h = el('h3', {}, `${stepNumber(STEP.DESIGN)}. Design & Theme`);
    const desc = el('p', {}, 'Pick a design. You can preview each one.');
    container.append(h, desc);
  
    const list = el('div', { class: 'row g-3' });

    THEMES.forEach(({ key, label, preview }) => {
      const col = el('div', { class: 'col-md-6 col-lg-4' });
      col.innerHTML = `
        <div class="border rounded p-3 h-100 ${state.styleKey === key ? 'border-success border-3' : 'border-secondary'}"
             style="background:#0b3f7a33;">

          <!-- Clicking the thumbnail opens it full size rather than
               navigating away to the raw image file, which lost the user's
               place in the wizard. -->
          <img src="${preview}" alt="${label} preview" loading="lazy"
               class="img-fluid rounded mb-3 js-design-thumb"
               data-preview="${preview}" data-label="${label}"
               style="cursor:zoom-in; width:100%; aspect-ratio:16/10; object-fit:cover; object-position:top;">

          <div class="form-check">
            <input class="form-check-input" type="radio" name="global[styleKey]"
                   id="theme-${key}" value="${key}"
                   ${state.styleKey === key ? 'checked' : ''} required>
            <label class="form-check-label" for="theme-${key}">${label}</label>
          </div>
        </div>
      `;
      list.appendChild(col);
    });
    container.appendChild(list);

    // Clicking anywhere on a card selects that design — a 3px border is a
    // small target, and the thumbnail is the obvious thing to click.
    list.querySelectorAll('.border.rounded').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.classList.contains('js-design-thumb')) return;  // that opens the lightbox
        const input = card.querySelector('input[type="radio"]');
        if (input && !input.checked) {
          input.checked = true;
          input.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    });

    // Update state and repaint so the green border follows the selection.
    // Without this, styleKey is only read when Next is pressed, so the
    // highlight would stay on whichever design was chosen last time.
    list.querySelectorAll('input[name="global[styleKey]"]').forEach(input => {
      input.addEventListener('change', () => {
        if (!input.checked) return;
        state.styleKey = input.value;
        renderDesignStep();
      });
    });

    list.querySelectorAll('.js-design-thumb').forEach(img => {
      img.addEventListener('click', (e) => {
        e.stopPropagation();
        openLightbox(img.dataset.preview, img.dataset.label);
      });
    });
  
    const nav = renderNav(container, {
      showBack: true,
      backText: 'Back',
      nextText: 'Next',
      onBack: () => { go(STEP.LOGO); },
      onNext: () => {
        // update state from currently checked radio
        const picked = container.querySelector('input[name="global[styleKey]"]:checked');
        state.styleKey = picked ? picked.value : state.styleKey;
        go(STEP.MAIN); // go to Main Form step
      }
    });
  }

  


  // -----------------------------
  // Pages section helpers (reused)
  // -----------------------------
  function reindexPageRows(container) {
    const rows = container.querySelectorAll('.page-row');
    rows.forEach((row, idx) => {
      const input = row.querySelector('input[type="text"]');
      if (input) input.name = `pages[${idx}][filename]`;
      const lab = row.querySelector('.page-label');
      if (lab) lab.textContent = `Page ${idx + 1}`;
    });
  }
  function addPageRow(container, initialValue = '', opts = {}) {
    const row = el('div', { class: 'row g-2 align-items-end page-row mb-2' });
    row.innerHTML = `
      <div class="col-8">
        <label class="form-label page-label">Pages</label>
        <input type="text" class="form-control" placeholder="service page" required />
      </div>
      <div class="col-4">
        <button type="button" class="btn btn-danger w-100 btn-remove-page">Delete</button>
      </div>
    `;
    container.appendChild(row);
    if (initialValue) row.querySelector('input').value = initialValue;
    reindexPageRows(container);

    // Focus is right when the customer pressed "Add page" and is about to
    // type. It is wrong when eight rows arrive at once from the suggestion
    // list: each one would yank the page down to the newest field while they
    // are still reading the list they just ticked.
    if (opts.focus !== false) row.querySelector('input')?.focus();

    return row;
  }

  /* ------------------------------------------------------------------
   * Suggested service pages
   * ------------------------------------------------------------------
   * A Rank Fast site wants twenty-odd service pages and, until this, every
   * one of them was a row somebody typed. Most people stopped at five —
   * not because five is what their business does, but because the form was
   * long. The site they paid for came out smaller than it should have been.
   *
   * WHY THE TICKED ONES ARE ADDED WITHOUT A CREDIT CHECK
   *
   * Because the server already did it. /api/suggest-services returns how
   * many boxes the balance covers and ticks exactly that many; re-checking
   * each one here would be the same arithmetic done twice, and the second
   * copy is how a quote and a charge drift apart.
   *
   * Every box BELOW that line is still tickable, and ticking one goes
   * through the same gate "Add page" does — the modal, the saved draft, the
   * trip to buy credits. Somebody who wants a ninth page can have it; they
   * are just told the price before they have typed it out.
   * ---------------------------------------------------------------- */

  function pageRowInputs(pagesList) {
    return [...pagesList.querySelectorAll('.page-row input[type="text"]')];
  }

  /**
   * What a tick box and its row share.
   *
   * NOT the text in the field. Matching on that was the first version and it
   * breaks the moment somebody edits a row: rename "Drain Cleaning" to
   * "Drain Cleaning and Jetting" and unticking the box stops finding the row
   * it created. An id survives editing; the words in the field do not.
   */
  function suggestionKey(name) {
    return String(name || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
  }

  function rowForSuggestion(pagesList, key) {
    return key ? pagesList.querySelector(`.page-row[data-suggested="${key}"]`) : null;
  }

  function boxForSuggestion(key) {
    return key ? document.querySelector(`.js-suggested[data-key="${key}"]`) : null;
  }

  /** Clear the tick over a row that is about to be deleted. */
  function untickSuggestionFor(row) {
    const box = boxForSuggestion(row && row.dataset && row.dataset.suggested);
    if (box) box.checked = false;
  }

  /** Fill the blank row if there is one, rather than leaving it stranded. */
  function addOrFillPageRow(pagesList, name, key) {
    const blank = pageRowInputs(pagesList).find(input => !input.value.trim());
    const row = blank
      ? blank.closest('.page-row')
      : addPageRow(pagesList, '', { focus: false });

    const input = row.querySelector('input[type="text"]');
    if (input) input.value = name;
    if (key) row.dataset.suggested = key;

    return row;
  }

  function removePageRow(pagesList, key) {
    const row = rowForSuggestion(pagesList, key);

    if (!row) return;   // they deleted it themselves

    // The form requires at least one service page, so the last row is
    // emptied rather than removed — deleting it would leave the step with no
    // input at all and the customer with nothing to type into.
    if (pageRowInputs(pagesList).length === 1) {
      const input = row.querySelector('input[type="text"]');
      if (input) input.value = '';
      delete row.dataset.suggested;
      return;
    }

    row.remove();
    reindexPageRows(pagesList);
  }

  async function fetchSuggestions() {
    const csrf = document
      .querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

    const res = await fetch('/api/suggest-services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify({
        businessType: state.businessType,
        location: (state.mainFormSnapshot || {})['global[location]'] || '',
        siteMode: state.siteMode,
        // Locations and the rows already typed both change what the balance
        // covers, so the server needs them to tick the right number.
        locationPages: currentLocationNames().length,
        existing: currentPageNames(),
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.error || 'Could not suggest services just now.');
    }
    return data;
  }

  /** The line under the list explaining why some boxes are ticked. */
  function budgetNote(checked, total) {
    if (checked >= total && total > 0) {
      return 'Your credits cover all of these. Untick anything you do not want.';
    }
    if (checked === 0) {
      return 'None are ticked because your credits are already spoken for. '
           + 'Tick any you want and we will help you top up.';
    }
    return `The first ${checked} are ticked — that is what your credits cover. `
         + 'Tick more and we will help you top up.';
  }

  /**
   * How many times the suggestion list may be asked for, per business type.
   *
   * Two batches is forty names, which is more than any business has. Past
   * that somebody is browsing rather than building, and each press is a model
   * call that costs money and produces nothing. The remaining services get
   * typed in, which is what the form was always for.
   *
   * This lives in the browser, so it is a decision about the interface and
   * NOT a spending control. The one that binds is suggestServicesLimiter on
   * the server: anyone who can press the button can also call the endpoint
   * directly and ignore this number entirely.
   */
  const MAX_SUGGESTION_BATCHES = 2;

  /** Every suggestion across every batch, as ids. */
  function suggestedKeys(batches) {
    return new Set(
      (batches || []).flatMap(batch =>
        (Array.isArray(batch.services) ? batch.services : []).map(suggestionKey))
    );
  }

  /**
   * Take away the rows that came from a suggestion, keeping what they typed.
   *
   * Used when the business type changes: a list of plumbing services is
   * wrong for an HVAC company, and so are the rows it created. Anything
   * typed by hand stays, because nothing about it has become wrong.
   *
   * It works off the stored batches rather than off the rows' own tags,
   * because this step is rebuilt from scratch every time it is shown — the
   * rows come back from state.pages carrying no tag at all.
   */
  function dropSuggestedRows(pagesList, batches) {
    const keys = suggestedKeys(batches);

    pageRowInputs(pagesList).forEach(input => {
      if (!keys.has(suggestionKey(input.value))) return;

      if (pageRowInputs(pagesList).length === 1) {
        input.value = '';
        delete input.closest('.page-row').dataset.suggested;
        return;
      }
      input.closest('.page-row')?.remove();
    });

    reindexPageRows(pagesList);
  }

  /**
   * One batch of suggestions, as its own block.
   *
   * APPENDED, never replacing what is already on screen. The first version
   * replaced the panel, so pressing the button a second time left the rows
   * from the first batch with no box above them — ticked services the
   * customer could no longer untick. Edwin found that within a day.
   *
   * @param {boolean} fresh  true when this batch has just come back from the
   *   server, false when the step is being rebuilt from what was stored.
   *   Only a fresh batch creates rows; re-rendering one must not resurrect a
   *   row the customer has since unticked.
   */
  function renderBatch(panel, pagesList, data, batchNumber, fresh) {
    const services = Array.isArray(data.services) ? data.services : [];
    const block = el('div', { class: 'mb-2 js-suggest-batch' });
    panel.appendChild(block);

    if (!services.length) {
      block.innerHTML =
        '<div class="form-text">No suggestions came back. Add your services below.</div>';
      return;
    }

    const checked = Math.max(0, Math.min(Number(data.checked) || 0, services.length));

    // Rows first, ticks second. A box is ticked when its service has a row —
    // one rule for both cases, rather than one rule for a fresh batch and
    // another for a restored one.
    if (fresh) {
      services.slice(0, checked).forEach(name => {
        const key = suggestionKey(name);
        const already = pageRowInputs(pagesList)
          .some(input => suggestionKey(input.value) === key);

        if (!already) addOrFillPageRow(pagesList, name, key);
      });
    }

    const items = services.map((name, i) => {
      const key = suggestionKey(name);

      // A service the customer has already typed adopts THEIR row rather
      // than adding a second one, and the row is tagged so the box can
      // control it from here on.
      const mine = pageRowInputs(pagesList)
        .find(input => suggestionKey(input.value) === key);

      if (mine) mine.closest('.page-row').dataset.suggested = key;

      return { name, key, id: `suggest-${batchNumber}-${i}`, onForm: !!mine };
    });

    block.innerHTML = `
      ${batchNumber > 0 ? '<div class="form-text mt-2 mb-1">A few more:</div>' : ''}
      <div class="row row-cols-1 row-cols-md-2 g-2 mb-2">
        ${items.map(({ name, key, id, onForm }) => `
          <div class="col">
            <div class="form-check">
              <input class="form-check-input js-suggested" type="checkbox"
                     id="${id}" value="${escapeHtml(name)}"
                     data-key="${escapeHtml(key)}"
                     ${onForm ? 'checked' : ''}>
              <label class="form-check-label" for="${id}">${escapeHtml(name)}</label>
            </div>
          </div>`).join('')}
      </div>
      ${fresh
        ? `<div class="form-text">${escapeHtml(budgetNote(checked, services.length))}</div>`
        : ''}
    `;

    block.querySelectorAll('.js-suggested').forEach(box => {
      box.addEventListener('change', async () => {
        const name = box.value;
        const key = box.dataset.key;

        if (!box.checked) {
          removePageRow(pagesList, key);
          refreshCredits();
          return;
        }

        // The same gate "Add page" runs, for the same reason.
        box.disabled = true;
        try {
          const q = await fetchQuote({ extraPages: 1 });
          credits.total = q.totalCost;
          credits.available = q.available;
          credits.loaded = true;

          if (!q.affordable) {
            box.checked = false;
            showCreditsModal(q);
            return;
          }
        } catch (_) {
          // A blip must not block the customer; the server checks again
          // before any work is done.
        } finally {
          box.disabled = false;
        }

        addOrFillPageRow(pagesList, name, key);
      });
    });
  }

  /* ------------------------------------------------------------------
   * Suggested location pages
   * ------------------------------------------------------------------
   * The same idea as the service panel and deliberately NOT the same code,
   * because the thing behind it is different in kind.
   *
   * Services come from a model, so each press costs money, the answer varies,
   * and the presses are capped at two. Towns come from a gazetteer, so a
   * press costs a sort: there is no cap, and pressing again gives the NEXT
   * nearest towns because the page tells the server what it has already
   * shown.
   *
   * THE ROWS BELONG TO ANOTHER FILE. locationPages.js owns
   * addLocationInput() and the delete button, and it listens on `document`.
   * So this tags the rows it creates and listens in the CAPTURE phase — the
   * same trick the location credit gate uses, and for the same reason: to run
   * before a handler in a file this one does not own.
   * ---------------------------------------------------------------- */

  /** Rows on the locations list, as elements. */
  function locationRows(locList) {
    return [...locList.querySelectorAll('input[name="global[locationPages][]"]')];
  }

  function rowForTown(locList, key) {
    return key ? locList.querySelector(`.row[data-suggested="${key}"]`) : null;
  }

  function addLocationRow(locList, display, key) {
    // Fill a blank row rather than stranding it — the toggle leaves one
    // behind every time it is switched on.
    const blank = locationRows(locList).find(input => !input.value.trim());

    if (blank) {
      blank.value = display;
      blank.closest('.row').dataset.suggested = key;
      return;
    }

    if (window.addLocationInput) window.addLocationInput(display);
    else locList.appendChild(el('input', {
      type: 'text', class: 'form-control mb-2', name: 'global[locationPages][]', value: display,
    }));

    const added = locList.lastElementChild;
    if (added && added.dataset) added.dataset.suggested = key;
  }

  function removeLocationRow(locList, key) {
    const row = rowForTown(locList, key);
    if (!row) return;   // they deleted or renamed it themselves

    // Unlike the service pages, an empty locations list is allowed — the
    // toggle is what decides whether any are required — so the last row can
    // go rather than being emptied.
    row.remove();

    /* AND THE ROWS BELOW IT TAKE NEW NUMBERS.
     *
     * Unticking a suggested town removes a row from the MIDDLE of the list,
     * and this path does not go through the Delete button, so
     * locationPages.js — which owns the row markup and the numbering —
     * never hears about it. Without this call the list reads "Location 1,
     * Location 3, Location 4", which looks like a row has gone missing
     * rather than like one was removed on purpose.
     *
     * Called through the window guard because the numbering belongs to that
     * file: if it ever fails to load there are no labels to renumber, and no
     * Delete buttons either. */
    if (window.renumberLocationRows) window.renumberLocationRows();
  }

  async function fetchNearbyTowns(locList, shown) {
    const csrf = document
      .querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

    const res = await fetch('/api/suggest-locations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify({
        location: (state.mainFormSnapshot || {})['global[location]'] || '',
        siteMode: state.siteMode,
        // Service pages are spoken for too — they come out of the same
        // balance, and by this step they are in state, not on screen.
        servicePages: (state.pages || []).filter(Boolean).length,
        existing: locationRows(locList).map(i => i.value.trim()).filter(Boolean),
        shown,
      }),
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.error || 'Could not work out the towns near you just now.');
    }
    return data;
  }

  /** The line under the list. */
  function townsNote(data, batchCount) {
    const { places = [], checked = 0, withinRadius = 0, radiusMiles = 0 } = data;

    const found = batchCount > 1
      ? `${places.length} more within ${radiusMiles} miles.`
      : `${places.length} of ${withinRadius} towns within ${radiusMiles} miles, nearest first.`;

    if (checked >= places.length && places.length) {
      return `${found} Your credits cover all of them — untick any you do not serve.`;
    }
    if (checked === 0) {
      return `${found} None are ticked because your credits are already spoken for.`;
    }
    return `${found} The nearest ${checked} are ticked — that is what your credits cover.`;
  }

  function renderTownBatch(panel, locList, data, batchNumber, batchCount) {
    const places = Array.isArray(data.places) ? data.places : [];
    const block = el('div', { class: 'mb-2 js-town-batch' });
    panel.appendChild(block);

    if (!places.length) {
      block.innerHTML = `<div class="form-text">No more towns within ${
        escapeHtml(String(data.radiusMiles || ''))} miles. Add any others below.</div>`;
      return;
    }

    const checked = Math.max(0, Math.min(Number(data.checked) || 0, places.length));

    // Rows first, ticks second — one rule, the same as the service panel: a
    // box is ticked when its town has a row.
    places.slice(0, checked).forEach(place => {
      const key = suggestionKey(place.display);
      const already = locationRows(locList)
        .some(input => suggestionKey(input.value) === key);

      if (!already) addLocationRow(locList, place.display, key);
    });

    const items = places.map((place, i) => {
      const key = suggestionKey(place.display);
      const mine = locationRows(locList)
        .find(input => suggestionKey(input.value) === key);

      if (mine) mine.closest('.row').dataset.suggested = key;

      return { place, key, id: `town-${batchNumber}-${i}`, onForm: !!mine };
    });

    block.innerHTML = `
      ${batchNumber > 0 ? '<div class="form-text mt-2 mb-1">Further out:</div>' : ''}
      <div class="row row-cols-1 row-cols-md-2 g-2 mb-2">
        ${items.map(({ place, key, id, onForm }) => `
          <div class="col">
            <div class="form-check">
              <input class="form-check-input js-suggested-town" type="checkbox"
                     id="${id}" value="${escapeHtml(place.display)}"
                     data-key="${escapeHtml(key)}"
                     ${onForm ? 'checked' : ''}>
              <label class="form-check-label" for="${id}">
                ${escapeHtml(place.display)}
                <span class="text-white-50 small">
                  &nbsp;${place.miles} mi · ${Number(place.population).toLocaleString()} people
                </span>
              </label>
            </div>
          </div>`).join('')}
      </div>
      <div class="form-text">${escapeHtml(townsNote(data, batchCount))}</div>
    `;

    block.querySelectorAll('.js-suggested-town').forEach(box => {
      box.addEventListener('change', async () => {
        const display = box.value;
        const key = box.dataset.key;

        if (!box.checked) {
          removeLocationRow(locList, key);
          refreshCredits();
          return;
        }

        // The same gate "+ Add another location" runs.
        box.disabled = true;
        try {
          const q = await fetchQuote({ extraLocations: 1 });
          credits.total = q.totalCost;
          credits.available = q.available;
          credits.loaded = true;

          if (!q.affordable) {
            box.checked = false;
            showCreditsModal(q);
            return;
          }
        } catch (_) {
          // A blip must not block the customer; the server checks again
          // before any work is done.
        } finally {
          box.disabled = false;
        }

        addLocationRow(locList, display, key);
      });
    });
  }

  function mountLocationSuggestPanel(wrap, locList, locToggle) {
    const button = el('button',
      { type: 'button', class: 'btn btn-primary btn-sm' },
      'Suggest nearby towns');

    const intro = el('div', { class: 'form-text mb-2' },
      'We can list the real towns around you, nearest first, with how far away '
      + 'and how many people live there.');

    const panel = el('div', { class: 'mt-3' });
    const note = el('div', { class: 'form-text mt-2' });

    // The gazetteer's credit. GeoNames publishes under CC BY 4.0, which asks
    // for attribution, and this is where the data is used — a line here is
    // seen by whoever is looking at the towns, which a footer credit is not.
    //
    // It appears once the first list does. Crediting a dataset on a screen
    // that has not used it yet is noise.
    const credit = el('div', { class: 'form-text mt-2 text-white-50', style: 'display:none;' });
    credit.innerHTML = 'Place data from '
      + '<a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer" '
      + 'class="text-white-50">GeoNames</a>, CC BY 4.0.';

    wrap.append(intro, button, panel, note, credit);

    const showCredit = () => { credit.style.display = 'block'; };

    /** Every town already on screen, so the next press returns different ones. */
    const shownTowns = () =>
      [...panel.querySelectorAll('.js-suggested-town')].map(box => box.value);

    // DELETING A ROW CLEARS ITS BOX.
    //
    // Capture phase, because the delete button's real handler is the
    // document-level one in locationPages.js. Capture runs first, so the row
    // is still in the DOM and still carries the id that finds the box.
    locList.addEventListener('click', (e) => {
      if (!e.target.classList?.contains('remove-location')) return;

      const key = e.target.closest('.row')?.dataset?.suggested;
      const box = key && panel.querySelector(`.js-suggested-town[data-key="${key}"]`);
      if (box) box.checked = false;

      refreshCredits();
    }, true);

    // Turning the toggle OFF empties the list — locationPages.js does that —
    // so every tick is now over a row that no longer exists.
    locToggle.addEventListener('change', () => {
      if (locToggle.checked) return;
      panel.querySelectorAll('.js-suggested-town').forEach(box => { box.checked = false; });
    });

    // Suggestions survive stepping back and forth. They cost nothing to
    // fetch again, but re-fetching would lose which ones they had unticked.
    (state.townBatches || []).forEach((batch, i) =>
      renderTownBatch(panel, locList, batch, i, state.townBatches.length));

    if ((state.townBatches || []).length) showCredit();

    button.addEventListener('click', async () => {
      const home = (state.mainFormSnapshot || {})['global[location]'] || '';
      if (!home) {
        note.textContent = 'Fill in the business location first and we can suggest nearby towns.';
        return;
      }

      button.disabled = true;
      button.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2"></span>Looking…';
      note.textContent = '';

      try {
        const data = await fetchNearbyTowns(locList, shownTowns());

        state.townBatches = (state.townBatches || []).concat([data]);
        renderTownBatch(panel, locList, data, state.townBatches.length - 1, state.townBatches.length);
        showCredit();

        button.textContent = 'Suggest towns further out';
      } catch (err) {
        note.textContent = err.message;
        button.textContent = 'Suggest nearby towns';
      } finally {
        button.disabled = false;
      }
    });
  }


  function mountSuggestPanel(wrap, pagesList) {
    const button = el('button',
      { type: 'button', class: 'btn btn-primary btn-sm' },
      'Suggest services for me');

    const intro = el('div', { class: 'form-text mb-2' },
      'Not sure what to list? We can suggest the services this kind of business '
      + 'is usually hired for, most common first.');

    const panel = el('div', { class: 'mt-3' });
    const note = el('div', { class: 'form-text mt-2' });

    wrap.append(intro, button, panel, note);

    // A different business now. Plumbing services are wrong for an HVAC
    // company, so the old list goes and the two presses come back.
    if (state.suggestionsFor && state.suggestionsFor !== state.businessType) {
      dropSuggestedRows(pagesList, state.suggestionBatches);
      state.suggestionBatches = [];
      state.suggestionsFor = '';
    }

    function syncButton() {
      const used = (state.suggestionBatches || []).length;

      if (used >= MAX_SUGGESTION_BATCHES) {
        button.disabled = true;
        button.textContent = 'No more suggestions';
        note.textContent =
          'That is everything we would suggest for this kind of business. '
          + 'Add any others with "+ Add page" below.';
        return;
      }

      button.disabled = false;
      button.textContent = used ? 'Suggest a few more' : 'Suggest services for me';
      note.textContent = '';
    }

    // Suggestions survive stepping back and forth, because this step is
    // rebuilt from scratch each time it is shown and re-asking would mean
    // another model call for a list the customer has already seen.
    (state.suggestionBatches || []).forEach((batch, i) =>
      renderBatch(panel, pagesList, batch, i, false));

    syncButton();

    button.addEventListener('click', async () => {
      if (!state.businessType) {
        note.textContent = 'Choose a business type first and we can suggest services.';
        return;
      }
      if ((state.suggestionBatches || []).length >= MAX_SUGGESTION_BATCHES) return;

      button.disabled = true;
      button.innerHTML =
        '<span class="spinner-border spinner-border-sm me-2"></span>Thinking…';
      note.textContent = '';

      try {
        const data = await fetchSuggestions();

        state.suggestionBatches = (state.suggestionBatches || []).concat([data]);
        state.suggestionsFor = state.businessType;

        renderBatch(panel, pagesList, data, state.suggestionBatches.length - 1, true);
      } catch (err) {
        note.textContent = err.message;
      } finally {
        syncButton();
      }
    });
  }

  // -----------------------------
  // Stepper driver
  // -----------------------------

  // -----------------------------
  // Step 6: Review before generating
  // -----------------------------
  // Generation costs credits and takes a minute, so this is the last chance
  // to catch a typo. Every group links back to the step that owns it.
  const DAYS = ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'];

  function reviewRow(label, value, opts = {}) {
    const shown = (value === undefined || value === null || String(value).trim() === '')
      ? '<span class="text-warning">— not set —</span>'
      : escapeHtml(String(value));

    // A card's Edit button goes to one step, but a card can hold fields from
    // several. Business Type is chosen on step 1 while the rest of the
    // Business card comes from step 3, so that row carries its own link.
    // Kept for rows whose owning step differs from their card's.
    const editLink = (opts.editStep === undefined)
      ? ''
      : ` <button type="button" class="btn btn-link btn-sm p-0 ms-2 align-baseline js-review-edit text-white"
                 data-step="${opts.editStep}">change</button>`;

    return `
      <div class="d-flex justify-content-between gap-3 py-1"
           style="border-bottom:1px solid rgba(255,255,255,.35);">
        <span class="flex-shrink-0" style="color:rgba(255,255,255,.85);">${escapeHtml(label)}</span>
        <span class="text-white text-end${opts.strong ? ' fw-bold' : ''}"
              style="min-width:0;overflow-wrap:anywhere;word-break:break-word;">${shown}${editLink}</span>
      </div>`;
  }

  // Card colours. Kept as constants so they can be changed in one place
  // rather than hunting through the markup.
  // #17801a rather than a brighter green: white body text on it clears
  // WCAG AA (5.07:1), where #1a8a1a came in just under at 4.47:1.
  const CARD_BG = '#378239';       // green card background
  const CARD_BORDER = '#2a6b2c';   // slightly darker edge
  const EDIT_BG = '#082d5b';       // Edit button, matching the site header

  function reviewCard(title, bodyHtml, editStep) {
    return `
      <div class="col-12">
        <div class="rounded p-3 h-100 text-white"
             style="background:${CARD_BG};border:2px solid ${CARD_BORDER};">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h5 class="m-0">${escapeHtml(title)}</h5>
            <button type="button" class="btn btn-sm js-review-edit text-white"
                    data-step="${editStep}"
                    style="background:${EDIT_BG};border:1px solid rgba(255,255,255,.35);">Edit</button>
          </div>
          ${bodyHtml}
        </div>
      </div>`;
  }

  // The owner row reads differently in three cases: not included, included
  // with a name, included and left to the AI.
  function ownerSummary() {
    const snap = state.mainFormSnapshot || {};
    const include = snap['global[includeOwner]'];
    const on = include === true || include === 'true' || include === 'on' || include === '1';

    if (!on) return 'Not included';

    const name = snapshotValue('ownerName');
    return name || 'We\'ll create one';
  }

  /**
   * What the review step says about the price range table.
   *
   * ABSENT READS AS INCLUDED, matching the server. The box ships ticked, and
   * a snapshot taken before this field existed — a draft restored from
   * sessionStorage, say — has no entry for it. runGeneration treats a missing
   * value as "on", so this screen has to agree, or the review would promise
   * one thing and the build deliver another.
   */
  /* ONE HELPER, TWO CALLERS. The price table and the badges answer the same
   * question — was an opt-out checkbox left ticked — and two copies of this
   * would drift the moment one of them learned about a new truthy value. */
  function includedSummary(field) {
    const snap = state.mainFormSnapshot || {};
    const raw = snap[`global[${field}]`];

    if (raw === undefined || raw === null) return 'Included';

    return (raw === true || raw === 'true' || raw === 'on' || raw === '1')
      ? 'Included'
      : 'Not included';
  }

  function pricingSummary() {
    return includedSummary('showPricingTable');
  }

  function badgesSummary() {
    return includedSummary('showBadges');
  }

  /* THE THIRD CALLER, and it reads through the same helper for the same
   * reason: absent has to mean Included here because keptOn() means it on the
   * server, and a review step that disagreed with the build would be the one
   * screen that promises what is coming getting it wrong. */
  function reviewsSummary() {
    return includedSummary('showReviews');
  }

  /* The fourth and fifth, added 8 December with their boxes. Through the
   * same helper, for the reason stated above it. */
  function faqSummary() {
    return includedSummary('showFaq');
  }

  function caseStudySummary() {
    return includedSummary('showCaseStudy');
  }

  /* The sixth, and the one row here that does NOT go through
   * includedSummary(): "Included" says nothing about the shape of a URL.
   *
   * IT ALSO READS ABSENT THE OTHER WAY ROUND from every row above it, and
   * the reason is that the server does. dropHtmlWanted() treats a missing
   * field as "the extension stays" — because absent means the submission did
   * not come from this wizard at all — so a draft restored from before this
   * box existed has to report `.html`, which is what such a build would get,
   * and not what the ticked box in front of the customer suggests. */
  function urlStyleSummary() {
    const snap = state.mainFormSnapshot || {};
    const raw = snap['global[dropHtmlExtension]'];

    return (raw === true || raw === 'true' || raw === 'on' || raw === '1')
      ? 'Without .html'
      : 'With .html';
  }

  function hoursSummary() {
    const is24 = String(snapshotValue('is24Hours')).toLowerCase();
    if (is24 === 'true' || is24 === 'on' || is24 === '1') {
      return reviewRow('Hours', 'Open 24 hours');
    }

    const snap = state.mainFormSnapshot || {};
    const rows = DAYS.map(day => {
      const closed = snap[`global[hours][${day}][closed]`];
      const isClosed = closed === true || closed === 'true' || closed === 'on' || closed === '1';
      if (isClosed) return reviewRow(day[0].toUpperCase() + day.slice(1), 'Closed');
      const open  = snap[`global[hours][${day}][open]`]  || '';
      const close = snap[`global[hours][${day}][close]`] || '';
      return reviewRow(day[0].toUpperCase() + day.slice(1), open && close ? `${open} – ${close}` : '');
    });
    return rows.join('');
  }

  function socialSummary() {
    const socials = [
      ['Facebook','facebookUrl'], ['Instagram','instagramUrl'], ['Twitter/X','twitterUrl'],
      ['LinkedIn','linkedinUrl'], ['YouTube','youtubeUrl'], ['Pinterest','pinterestUrl'],
    ];
    const set = socials.filter(([, key]) => snapshotValue(key));
    if (!set.length) {
      return '<p class="text-white-50 m-0">No social links added.</p>';
    }
    return set.map(([label, key]) => reviewRow(label, snapshotValue(key))).join('');
  }

  function listSummary(items, emptyText) {
    if (!items.length) return `<p class="text-white-50 m-0">${escapeHtml(emptyText)}</p>`;
    return '<ol class="mb-0 ps-3 text-white">' +
      items.map(i => `<li>${escapeHtml(i)}</li>`).join('') +
      '</ol>';
  }

  /* ------------------------------------------------------------------
   * "This replaces your current website"
   * ------------------------------------------------------------------
   * THE FASTEST WAY TO LOSE A SITE, and until now the app said nothing.
   *
   * runGeneration step 2 calls resetUserDirs(), which is an rmSync of
   * dist/user_<id>. There is ONE folder per user, not one per site. So a
   * customer who generates three sites in a day does not keep three for 48
   * hours — the second build deletes the first the moment it starts, and the
   * third deletes the second. No warning, no undo, and they are mid-wizard
   * so they are not looking at the dashboard.
   *
   * ON THE REVIEW STEP AND NOWHERE ELSE. It is the last screen before an
   * irreversible action and already the place the credit cost is shown — the
   * same moment, the same kind of fact. A warning on step one is noise they
   * will have forgotten by step eight.
   *
   * FETCHED HERE RATHER THAN AT BOOT, deliberately: a wizard left open for
   * two days would otherwise warn about a site the sweeper has since
   * removed. Asked at the moment it matters, the answer is true.
   *
   * NOT A CONFIRM DIALOG. One would fire on every generation including the
   * first, and people click through those without reading. Pressing Generate
   * on this screen IS the confirmation; this is the fact they need before
   * pressing it — with the download link, because a warning you cannot act
   * on only makes people hesitate.
   * ---------------------------------------------------------------- */
  async function warnIfReplacing(host) {
    let site = null;

    try {
      const res = await fetch('/api/me', { headers: { Accept: 'application/json' } });
      if (!res.ok) return;

      site = (await res.json()).currentSite;
    } catch (_) {
      /* Same rule as the credit check: a failed lookup must not block the
       * customer. Worst case they lose a site they could have downloaded —
       * which is exactly today's behaviour, so this cannot be worse. */
      return;
    }

    if (!site) return;

    const named = site.businessName
      ? escapeHtml(site.businessName)
      : 'Your current website';

    const pages = Number(site.pageCount) || 0;

    /* ONE BUTTON, AND IT GOES TO THE DASHBOARD.
     *
     * The first version linked straight to /download-zip. Two things wrong
     * with that, and the second is the one that matters:
     *
     *   1. That route serves a ZIP already on disk and answers with a 404
     *      HTML PAGE when there is not one — so for anyone who had never
     *      pressed Download HTML Site it would have thrown them out of the
     *      wizard and lost the whole form.
     *
     *   2. IT ASSUMED THEY WANTED THE STATIC ZIP. Edwin: "what if the user
     *      wants to convert it to WordPress instead?" The dashboard carries
     *      both buttons — Download HTML Site and Convert to WordPress — and
     *      only the customer knows which one they are about to lose. A
     *      branch here that picks for them is a guess dressed as a
     *      convenience.
     *
     * So the warning states the fact and hands them the place where both
     * choices live. No branch on hasStaticZip, no second code path, and
     * nothing here has to stay in step with what the dashboard offers.
     *
     * NEW TAB, and the text says so. The form they have spent ten minutes
     * filling in has to still be here when they come back, and they need to
     * believe that before they will click. */
    const warning = el('div', { class: 'alert alert-warning mt-3 mb-0', id: 'replaceWarning' });
    warning.innerHTML = `
      <strong>This replaces your current website.</strong>
      ${named} — ${pages} page${1 === pages ? '' : 's'}, generated
      ${escapeHtml(String(site.generatedAgo || 'earlier'))} — is deleted the
      moment this build starts.
      Download it or convert it to WordPress first if you want to keep it.
      <div class="mt-2">
        <a href="/dashboard" target="_blank" rel="noopener"
           class="btn btn-sm btn-outline-dark">Open my dashboard</a>
        <span class="small ms-2">Opens in a new tab — this form stays as it is.</span>
      </div>
    `;

    host.appendChild(warning);
  }

  /**
   * The wordmark as the site will actually ship it.
   *
   * SERVER-RENDERED ON PURPOSE. Drawing it here in a canvas with a web font
   * would be faster and would show the customer a picture the build does not
   * produce — different font file, different hinting, different idea of where
   * the baseline sits. /logo-preview runs the generator itself, so what is
   * approved here is what gets built.
   *
   * This is also the first step at which the preview is POSSIBLE: the logo
   * step comes before the business details, so until now there has been no
   * name to draw.
   *
   * No cache-buster. The name, the shape and the theme are all in the query
   * string, so changing any of them changes the URL and the browser fetches
   * again by itself.
   */
  function wordmarkPreviewHtml() {
    const name = snapshotValue('businessName');

    if (!name) {
      return '<div class="form-text mt-2">Add the business name and this will show your logo.</div>';
    }

    /* WHICH ONE OF THESE COLOURS IT DEPENDS ON THE MODE.
     *
     * Local Website Options has no Design & Theme step, so state.styleKey
     * there is a value nobody chose and the build discards. Its colour comes
     * from the STRUCTURE behind the Design dropdown, and the endpoint
     * resolves that through the same designs.js call the build makes — an
     * empty value included, which both sides read as Ledger.
     *
     * Sending the theme anyway would be worse than useless: it would look
     * like an answer. */
    const q = new URLSearchParams(isLocalOptions()
      ? { name, shape: state.logoType, design: snapshotValue('design') }
      : { name, shape: state.logoType, theme: state.styleKey });

    // The header colour is painted into the PNG by the endpoint, so there is
    // no background here — a white one would hide a white wordmark, which is
    // the exact failure the backdrop exists to prevent.
    return `<img src="/logo-preview?${q.toString()}" alt="Logo preview" class="mt-3"
                 style="max-height:80px;max-width:200px;padding:0;border-radius:6px;">`;
  }

  /**
   * Name, subdomain and domain, for a build that publishes itself.
   *
   * THE DOMAIN LIST ARRIVES AFTER THE STEP IS DRAWN, like the one in the
   * main form: making a step wait on a request to fill one dropdown is
   * worse than the dropdown arriving a moment later. /api/cloudflare-domains
   * is the websites-only list — siteDomains(), not the blog pool, which is
   * a distinction utils/domainPool.js exists to keep.
   *
   * PREFILLED FROM WHAT WAS ALREADY TYPED. The business name is a name and
   * a slug of it is a reasonable subdomain, so the common case is to read
   * them and carry on. Both stay editable; neither is forced.
   *
   * ⚠ IT MOVED FROM THE REVIEW STEP TO THE MAIN FORM — 18 November. Edwin:
   * *"instead of the domain option/form appearing in step 4 i would like to
   * have the select domain option like we have in github. i think it is in
   * step 3"* — and /github-sites does ask for its domain in the middle of
   * Global Information, beside the phone and the address.
   *
   * THE PREFILL HAD TO CHANGE WITH IT, and that is the whole of the work.
   * On the review step the business name was already typed and sitting in
   * `state.mainFormSnapshot`, so reading it was enough. On THIS step the
   * name is being typed into a box three inches up the page and the
   * snapshot does not exist yet — the first visit would have prefilled from
   * an empty string and left the subdomain blank.
   *
   *     A PREFILL THAT READS A SNAPSHOT TAKEN WHEN THE STEP IS LEFT
   *     CANNOT RUN WHILE THE STEP IS STILL BEING FILLED IN.
   *
   * So the name and the subdomain FOLLOW the business name as it is typed,
   * and stop the moment either box is touched. Nothing is forced: an
   * edited subdomain is never overwritten, and a returning customer's
   * restoreFormValues() counts as touched too, or the trip back from the
   * review step would wipe what they had chosen.
   */
  /**
   * Whether "Where it goes" is asking for the domain itself.
   *
   * READ OFF THE BOX AT THE MOMENT IT IS ASKED, never cached. The step is
   * torn down and rebuilt every time the customer walks back to it, so a
   * captured reference is a reference to a card that is no longer on the
   * page — and the answer would be the one from two passes ago.
   */
  function apexTicked(root) {
    const box = root && root.querySelector('#cfApex');

    return Boolean(box && box.checked);
  }

  /**
   * Put the Subdomain box into the state the tick implies.
   *
   * DISABLED RATHER THAN HIDDEN. The word stays visible and comes back when
   * the box is unticked, so a customer who ticks it to see what it does has
   * not lost what they typed — and a disabled control is the standard way a
   * page says "this does not apply right now".
   *
   * CALLED AGAIN AFTER restoreFormValues(). That function sets `checked`
   * straight on the element, which fires no `change` event, so a returning
   * customer's ticked box would be restored with the Subdomain box still
   * live beside it — the one state this function exists to make impossible.
   */
  function syncApexTick(root) {
    const box = root && root.querySelector('#cfApex');
    const prefixBox = root && root.querySelector('#cfPrefix');

    if (!box || !prefixBox) return;

    prefixBox.disabled = box.checked;
    prefixBox.style.opacity = box.checked ? '0.5' : '';

    /* A BOX THAT NO LONGER APPLIES CANNOT STAY RED. Continue marks the
     * field invalid, the customer ticks the apex box instead of filling it
     * in, and the red border would sit there describing a rule that has
     * stopped applying. */
    if (box.checked) prefixBox.classList.remove('is-invalid');
  }

  function renderCloudflareFields(parent) {
    const slug = (v) => String(v || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 63);

    const typedName = (state.mainFormSnapshot
      && state.mainFormSnapshot['global[businessName]']) || '';

    /* text-white IS ON THE CARD, NOT ON THE HEADING, and the heading is why
     * it is here at all.
     *
     * "Where it goes" rendered near-black on navy — unreadable — while the
     * labels beside it were white. form.html whitens `h4` by element name,
     * and this heading is `<h4 class="h5">`: Bootstrap's `h5, .h5` rule sets
     * `color: var(--bs-heading-color)`, which resolves to `inherit`, and a
     * CLASS selector outranks an element one. So the page's rule lost and
     * the heading inherited `.card`'s own near-black `--bs-body-color`.
     *
     *     A STYLESHEET THAT COLOURS BY TAG NAME IS ONE BOOTSTRAP CLASS
     *     AWAY FROM NOT APPLYING, AND NOTHING SAYS SO.
     *
     * Setting it on the CARD fixes the heading AND anything added inside it
     * later, which setting it on the heading would not — the same fix, with
     * the same reasoning, as the build card on /cloudflare-sites. The grey
     * paragraph and footnote keep their own `text-white-50`. */
    const card = el('div', { class: 'card p-4 mt-4 text-white' });

    card.innerHTML = `
      <h4 class="h5 mb-1">Where it goes</h4>
      <p class="text-white-50 small mb-3">
        This website is published as soon as it is built.
      </p>

      <div class="row g-3">
        <div class="col-md-4">
          <label class="form-label" for="cfName">Name</label>
          <input class="form-control" id="cfName" name="global[cloudflare][name]"
                 maxlength="200" required value="${escapeHtml(typedName)}">
        </div>

        <div class="col-md-4">
          <label class="form-label" for="cfPrefix">Subdomain</label>
          <input class="form-control" id="cfPrefix" name="global[cloudflare][prefix]"
                 maxlength="63" value="${escapeHtml(slug(typedName))}">
          <div class="form-check mt-1">
            <input class="form-check-input" type="checkbox" id="cfApex"
                   name="global[cloudflare][apex]" value="1">
            <label class="form-check-label text-white-50 small" for="cfApex">
              Put it on the domain itself
            </label>
          </div>
        </div>

        <div class="col-md-4">
          <label class="form-label" for="cfDomain">Domain</label>
          <select class="form-select" id="cfDomain" name="global[cloudflare][domain]" required>
            <option value="">Loading the domains…</option>
          </select>
        </div>
      </div>

      <div class="form-text text-white-50 mt-2">
        One word in front of the domain — letters, numbers and hyphens.
        Tick the box to use the domain on its own, with no word in front
        — one site per domain can have that, and the subdomains carry on
        beside it.
      </div>
    `;

    parent.appendChild(card);

    const select = card.querySelector('#cfDomain');
    const nameBox = card.querySelector('#cfName');
    const prefixBox = card.querySelector('#cfPrefix');

    /* THE APEX TICK — 3 December.
     *
     * Four pool domains were serving a registrar's parking page on the
     * domain itself while real sites sat on subdomains beneath them. The
     * publish screen learned to put a site on the apex; this is the same
     * option on the door that builds and publishes in one go, because two
     * doors with two different answers about where a site can live is the
     * thing utils/cloudflareSites/wanted.js exists to prevent.
     *
     * `required` CAME OFF THE SUBDOMAIN BOX, and the Continue check below
     * drops it from its list while the tick is on. Both halves are needed:
     * the markup attribute does nothing here — Continue is a plain button
     * and the form is never natively submitted until the review step — but
     * leaving it on would be a lie the next reader believes. */
    const apexBox = card.querySelector('#cfApex');

    apexBox.addEventListener('change', () => syncApexTick(card));
    syncApexTick(card);

    /* THE NAME AND THE SUBDOMAIN FOLLOW THE BUSINESS NAME UNTIL THEY ARE
     * TOUCHED. `input` fires on typing and on paste but not on a value set
     * from script, so restoreFormValues() further down the step does not
     * trip this — a returning customer's own subdomain is restored and then
     * left alone, which is the behaviour the old step had by accident and
     * this one has on purpose. */
    const businessBox = parent.querySelector('[name="global[businessName]"]');

    if (businessBox) {
      /* ⚠ "HAS A VALUE" IS NOT "WAS CHOSEN", AND THE BATCH IS WHERE THAT
       * BITES. "Add another site" reloads with the previous site's draft
       * restored, so both boxes arrive full — of the LAST site's address.
       * Read as chosen, they would then refuse to follow the new business
       * name, and the customer would type "Dallas Drain Pros" over a
       * subdomain still reading austin-drain-pros. The one field that must
       * differ between two sites would be the one field that would not.
       *
       * generateBatchRoute.js refuses two sites at one address, so it would
       * have been caught — at the end, as a rejected batch, after every
       * other field had been filled in again.
       *
       *     A VALUE THIS CODE DERIVED IS STILL THIS CODE'S TO CHANGE.
       *     ONLY A VALUE SOMEBODY TYPED IS THEIRS.
       *
       * So a box still holding exactly what it would have derived is not
       * owned, and keeps following; anything else is left alone. */
      const derivedName = (state.mainFormSnapshot
        && state.mainFormSnapshot['global[businessName]']) || '';

      let ownName = Boolean(nameBox.value) && nameBox.value !== derivedName;
      let ownPrefix = Boolean(prefixBox.value) && prefixBox.value !== slug(derivedName);

      nameBox.addEventListener('input', () => { ownName = true; });
      prefixBox.addEventListener('input', () => { ownPrefix = true; });

      businessBox.addEventListener('input', () => {
        if (!ownName) nameBox.value = businessBox.value;
        if (!ownPrefix) prefixBox.value = slug(businessBox.value);
      });
    }

    /* THE CHOSEN DOMAIN IS REAPPLIED AFTER THE OPTIONS ARRIVE, for the
     * reason the picker in the main form carries the same dance: a <select>
     * cannot hold a value for an option it has not got yet, so
     * restoreFormValues() runs against an empty list and drops it silently.
     *
     * READ AT THIS MOMENT RATHER THAN CAPTURED ABOVE, because the step may
     * have been left and come back to while the request was in flight. */
    fetch('/api/cloudflare-domains', { credentials: 'same-origin' })
      .then(r => r.json())
      .then(({ domains }) => {
        if (!Array.isArray(domains) || !domains.length) {
          select.innerHTML = '<option value="">No domains are set up yet</option>';

          return;
        }

        /* AND IT OPENS ON "CHOOSE A DOMAIN…", LIKE THE GITHUB ONE.
         *
         * Without a valueless first option a <select> shows its first real
         * row and reports that value, so the customer was handed whichever
         * domain the pool happened to list first and never had to look at
         * the box. On the review step, where this used to live, the damage
         * was limited to a row they could read. Here it is one of twenty
         * fields on a long step, and the address is the one thing on this
         * page that cannot be fixed after the build.
         *
         *     A DEFAULT NOBODY CHOSE IS NOT A DEFAULT. IT IS A GUESS
         *     WEARING A CUSTOMER'S ANSWER.
         *
         * It also makes `required` mean something: an untouched box is now
         * empty, so the step refuses to continue and says which field. */
        /* THE REGISTRAR IS IN THE LABEL AND NEVER IN THE VALUE.
         *
         * Edwin, 19 November: "i want to show the registrar in the dropdown
         * in step 3". The GitHub picker has printed `domain — registrar`
         * since 14 November and this one did not, which is the whole of
         * what he is asking for.
         *
         * BUT THE TWO PICKERS DO NOT POST THE SAME THING, and that is the
         * trap waiting here. The GitHub picker's value is a ROW ID, so its
         * label is free to say anything. This one posts the DOMAIN ITSELF —
         * `global[cloudflare][domain]` is read straight back as a hostname —
         * so the moment the registrar reaches the value, every build on a
         * row with a registrar set tries to publish to
         *
         *     quality-plumbing.1b-0.com — GoDaddy
         *
         * which is not a hostname. It would fail at the zone lookup with a
         * message about a domain nobody typed.
         *
         *     A LABEL IS FOR READING. A VALUE IS FOR SENDING.
         *     THE REGISTRAR IS NEVER PART OF THE ADDRESS.
         *
         * Hence two separate escapeHtml() calls over two separate strings,
         * rather than one `describe(d)` used for both. The same reason
         * `chosen` below still compares against the bare domain. */
        /* AND NUMBERED — Edwin, 4 December. Thirteen domains, and the job
         * is one apex site on each; a list you have to count is a list you
         * lose your place in.
         *
         * THE NUMBER GOES WHERE THE REGISTRAR GOES — in the label, never in
         * the value, for the reason spelled out above. `1. 1b-0.com` is not
         * a hostname either.
         *
         * NOT ESCAPED, because it is a number this code produced, not text
         * anybody typed. escapeHtml() is for the two values that came out
         * of the database. */
        select.innerHTML = '<option value="">Choose a domain…</option>'
          + domains
            .map((d, i) => {
              const label = d.registrar ? `${d.domain} — ${d.registrar}` : d.domain;

              return `<option value="${escapeHtml(d.domain)}">${i + 1}. ${escapeHtml(label)}</option>`;
            })
            .join('');

        const chosen = (state.mainFormSnapshot || {})['global[cloudflare][domain]'] || '';

        if (chosen) select.value = chosen;
      })
      .catch(() => {
        /* A LIST THAT DID NOT ARRIVE IS NOT AN EMPTY LIST. Saying so beats
         * an empty dropdown, which reads as "there are none". */
        select.innerHTML = '<option value="">The domains could not be loaded</option>';
      });
  }

  function renderReviewStep() {
    container.innerHTML = '';

    const pages = state.pages || [];
    const locations = state.addLocations ? (state.locations || []) : [];

    const header = el('div', { class: 'mb-3' });
    header.innerHTML = `
      <h3 class="mb-2">${stepNumber(STEP.REVIEW)}. Review &amp; Generate</h3>
      <p class="text-white-50 mb-1">
        Check everything below before generating.
      </p>
      <p class="text-white-50 mb-0" id="reviewCredits">
        This will use <strong>${creditsLabel()}</strong> credits.
      </p>
    `;
    container.appendChild(header);

    /* Arrives a moment after the step renders, like the credit total above
     * it, and appends to the header so it sits between "this will use N
     * credits" and the review cards — the two facts worth having before
     * pressing Generate, together. */
    warnIfReplacing(header);

    const grid = el('div', { class: 'row g-3' });

    // Cards follow the wizard's own order, so reviewing walks back through
    // the same sequence the user just completed:
    //   0 business type -> 1 logo -> 2 design -> 3 details -> 4 pages
    grid.innerHTML = [
      reviewCard('What we are building', [
        reviewRow('Type',
          // From SITE_MODES, so renaming an option updates the review too.
          (SITE_MODES.find(m => m.value === state.siteMode) || {}).title || state.siteMode,
          { strong: true, editStep: STEP.MODE }),
      ].join(''), STEP.MODE),

      reviewCard('Business Type', [
        reviewRow('Category', state.businessType, { strong: true }),
      ].join(''), STEP.TYPE),

      reviewCard('Logo', (state.logoSource === 'wordmark'
        ? [
            reviewRow('Source', 'Drawn from your business name'),
            reviewRow('Shape', logoShapeLabel(state.logoType)),
          ].join('') + wordmarkPreviewHtml()
        : [
            reviewRow('Shape', logoShapeLabel(state.logoType)),
            reviewRow('File', state.logoFile ? (state.logoFile.name || 'selected') : ''),
          ].join('') + (state.logoPreviewURL
            ? `<img src="${state.logoPreviewURL}" alt="Logo preview" class="mt-3"
                   style="max-height:80px;max-width:200px;background:#fff;padding:6px;border-radius:6px;">`
            : '')
      ), STEP.LOGO),

      /* NO DESIGN CARD WHERE THERE WAS NO DESIGN STEP. The card carries an
       * edit link to STEP.DESIGN; go() would step straight past it, so the
       * link would silently do nothing — and the row would report a theme
       * this mode never applies. */
      ...(isLocalOptions() ? [] : [reviewCard('Design', [
        reviewRow('Selected', themeLabel(state.styleKey), { strong: true }),
      ].join(''), STEP.DESIGN)]),

      reviewCard('Business Details', [
        reviewRow('Name', snapshotValue('businessName'), { strong: true }),

        /* THE DOMAIN IS A DIFFERENT FIELD IN THIS MODE, and reading the old
         * one here showed "— not set —" on a form where it had been chosen
         * — a review card saying a required thing is missing, on a build
         * that was about to be refused for the same reason one layer down.
         *
         * THE PICKER STORES AN ID, SO THE ID IS NOT WHAT TO SHOW. A row
         * reading "68f3a1c4b2..." tells the customer nothing; the domain
         * they picked is the thing they are checking. The option's text is
         * the domain, so it is read back off the select. */
        reviewRow('Domain', isLocalOptions()
          ? (state.pickedDomainText || '')
          : snapshotValue('domain')),
        /* THE ADDRESS, AS THE MODE ASKED FOR IT.
         *
         * Reading snapshotValue('address') in this mode shows a blank row:
         * that box is not rendered, so nothing snapshots it, and the route
         * composes the value after this screen is gone. A review step that
         * reports "Address: " about an address the customer typed is worse
         * than no row, because it reads as having lost it. */
        ...(isLocalOptions()
          ? [
              reviewRow('Street', snapshotValue('street')),
              reviewRow('City', [snapshotValue('city'), snapshotValue('state')]
                .filter(Boolean).join(', ')),
              reviewRow('ZIP', snapshotValue('zip')),
            ]
          : [
              reviewRow('Location', snapshotValue('location')),
              reviewRow('Address', snapshotValue('address')),
            ]),
        ...(isLocalOptions() || state.siteMode === 'sample'
          ? []
          : [reviewRow('Owner name', ownerSummary())]),
        /* A SECTION THAT WILL NOT BE BUILT HAS TO BE ON THE REVIEW STEP.
         * This is the only screen that claims to say what is about to be
         * generated; a choice absent from it is one the customer discovers by
         * looking at the finished site. Shown only where a table is possible
         * at all — for a dentist there is no decision to report. */
        /* AND NOT WHERE THERE IS NO DECISION TO REPORT. The rule above is
         * about a choice the customer MADE and the site will not honour.
         * These two are not on the Local Website Options form at all, so a
         * row saying "Price range table: included" would be the review step
         * inventing a choice nobody was offered — which is the same defect
         * pointing the other way. */
        ...(isLocalOptions() || state.siteMode === 'sample' || !canHavePricingTable(state.businessType)
          ? []
          : [reviewRow('Price range table', pricingSummary())]),
        ...(isLocalOptions() || state.siteMode === 'sample' || !canHaveBadges(state.businessType)
          ? []
          : [reviewRow('Trust badges', badgesSummary())]),
        /* ONE CONDITION, NOT THREE. The two rows above carry a mode test and a
         * shape test because their boxes are hidden in those cases, and a row
         * about a box nobody saw reports a choice nobody made. This box is on
         * the form for every mode but Local Website Options and for every
         * shape, so the row follows it exactly — including on a design sample,
         * where the section IS built and the choice is therefore real. */
        ...(isLocalOptions()
          ? []
          : [reviewRow('Example reviews', reviewsSummary())]),

        /* THE ROW FOLLOWS THE BOX, exactly as the three above it do: shown
         * where the choice was offered and omitted where it was not, so the
         * review step never reports a decision nobody was asked to make. */
        ...(isLocalOptions() || state.siteMode === 'sample'
          ? []
          : [reviewRow('FAQ', faqSummary())]),

        ...(isLocalOptions() || state.siteMode === 'sample' || !canHaveCaseStudy(state.businessType)
          ? []
          : [reviewRow('Case study', caseStudySummary())]),

        /* AND THIS ONE IS NOT A SECTION. Every row above reports whether
         * something gets built; this reports how the whole site addresses
         * itself, and it is on the review step precisely because it is the
         * choice with no symptom. A missing price table is obvious on the
         * finished site. URLs pointing at a redirect look perfect and cost
         * the site its indexing, so the one screen that says what is about
         * to be generated has to say this too. */
        ...(isLocalOptions() || state.siteMode === 'sample'
          ? []
          : [reviewRow('Page URLs', urlStyleSummary())]),
      ].join(''), STEP.MAIN),

      /* WHERE IT GOES, SHOWN BUT NO LONGER ASKED HERE — 18 November.
       *
       * The three boxes moved to the main form at Edwin's request, and a
       * step that collects something the review never mentions is a step
       * the customer cannot check. The address is also the one fact on this
       * page that cannot be fixed afterwards: a site published to the wrong
       * hostname is a site rebuilt.
       *
       * THE HOSTNAME IS SHOWN AS ONE LINE as well as in parts, because that
       * is the thing they are about to own and neither half reads as an
       * address on its own. */
      ...('cloudflare' !== LOCKED_TARGET ? [] : [reviewCard('Where it goes', [
        reviewRow('Address', cloudflareHost() || '', { strong: true }),
        reviewRow('Name', cloudflareValue('name')),
      ].join(''), STEP.MAIN)]),

      reviewCard('Contact', [
        reviewRow('Phone', snapshotValue('phone')),
        reviewRow('Email', snapshotValue('email')),

        /* The Map CID box is not on the form in this mode, so nothing
         * snapshots it and the row would always read "Map CID: " — a blank
         * that looks like a value the wizard lost rather than a question it
         * never asked. */
        ...(isLocalOptions() ? [] : [
          reviewRow('Map CID', snapshotValue('googleMapCid')),
          reviewRow('Intro video', snapshotValue('youtubeVideoUrl')),
        ]),
      ].join(''), STEP.MAIN),

      reviewCard('Hours', hoursSummary(), STEP.MAIN),

      reviewCard('Social links', socialSummary(), STEP.MAIN),

      // Pages last: they are what the credit cost is based on, so they sit
      // closest to the Generate button.
      //
      // AND IN THIS MODE THEY ARE NOT A LIST, THEY ARE A STATEMENT.
      //
      // Neither step exists here: the model names the six services and
      // utils/nearbyPlaces.js names the towns. So there is nothing for a
      // list to show and no step for an edit button to jump to — the cards
      // below carry editStep, and an edit link to a step go() skips is a
      // button that does nothing.
      //
      // IT IS STILL ON THE REVIEW STEP, THOUGH, and that is the point. This
      // screen is the only one that says what is about to be built. Leaving
      // the page count off it because the customer did not choose it is how
      // somebody presses Generate expecting the site they are used to.
      ...(isLocalOptions()
        ? [reviewCard('Pages', `
            <p class="mb-2">Eleven pages: a home page, six service pages, a
            contact page and three legal pages.</p>
            <p class="mb-0 text-white-50 small">The six services are chosen
            for this trade, and the service area is taken from the towns near
            the address above. Neither needs a step of its own.</p>
          `)]
        : [
            reviewCard(`Service pages (${pages.length})`,
              listSummary(pages, 'No service pages added.'), STEP.PAGES),

            reviewCard(`Location pages (${locations.length})`,
              listSummary(locations, state.addLocations ? 'No locations added.' : 'Location pages are turned off.'), STEP.LOCATIONS),
          ]),
    ].join('');
    container.appendChild(grid);

    // Edit buttons jump back to the owning step
    grid.querySelectorAll('.js-review-edit').forEach(btn => {
      btn.addEventListener('click', () => go(Number(btn.dataset.step)));
    });

    /* WHERE IT GOES USED TO BE RENDERED HERE, AND IS NOW ON THE MAIN FORM.
     *
     * The three fields were put at the end on 17 November on the argument
     * that an address is the last thing you need. Edwin asked for them
     * where /github-sites asks for its domain instead — in the middle of
     * Global Information — on 18 November, and that is where they are.
     * renderCloudflareFields() carries the note.
     *
     * THE REVIEW STEP STILL SHOWS THEM, as a card above, read out of the
     * snapshot with an edit link back to the step that asks. A step that
     * collects something the review never mentions is a step the customer
     * cannot check. */

    /* SEVERAL WEBSITES IN ONE GO — 18 November, and ONLY on the Cloudflare
     * door. That mode builds a fixed eleven-page site with no uploaded logo
     * and no service rows, which is what makes a batch possible at all; the
     * other wizards carry files and page rows that cannot share one job.
     *
     * RENDERED HERE, AT THE END, because this is the step that knows the
     * address — and an address is the one thing each site in a batch must
     * have of its own. */
    const queued = 'cloudflare' === LOCKED_TARGET ? batchList() : [];

    if (queued.length) {
      const strip = el('div', {
        class: 'alert alert-info d-flex flex-wrap align-items-center gap-2',
        style: 'margin-bottom:1rem;',
      });

      strip.appendChild(el('strong', {},
        `${queued.length} website${1 === queued.length ? '' : 's'} ready to build:`));

      queued.forEach((entry) => {
        strip.appendChild(el('span', { class: 'badge bg-secondary' }, batchAddressOf(entry)));
      });

      const drop = el('button', {
        type: 'button',
        class: 'btn btn-sm btn-link ms-auto text-danger',
      }, 'Start over');

      /* CONFIRMED, BECAUSE IT THROWS AWAY TYPING. Two filled-in sites are
       * twenty minutes, and this button sits next to the one that builds
       * them. */
      drop.addEventListener('click', () => {
        if (!window.confirm(`Remove all ${queued.length} and start the batch again?`)) return;

        batchClear();
        go(STEP.REVIEW);
      });

      strip.appendChild(drop);
      container.appendChild(strip);
    }

    /* THE LABEL COUNTS THE ONE ON SCREEN AS WELL AS THE ONES PUT BY.
     *
     * The site being filled in right now is not in the list yet — it goes in
     * when the button is pressed. A button reading "Build all 2" beside a
     * strip saying 2 and a form holding a third would be off by one at the
     * moment somebody is deciding whether to press it. */
    const generateLabel = (n) => (queued.length
      ? `Build all ${queued.length + 1} websites`
      : `Generate ${state.siteMode === 'sample' ? 'Sample' : 'Website'} (${n} credits)`);

    renderNav(container, {
      showBack: true,
      backText: 'Back',
      nextText: generateLabel(creditsLabel()),
      onBack: () => go(STEP.LOCATIONS),
      onNext: () => {
        /* THE DRAFT IS NOT CLEARED HERE ANY MORE — 17 November.
         *
         * It used to be, on the reasoning that a submitted form has nothing
         * to come back to. That is true of a submit that SUCCEEDS. This one
         * can be refused, and the three ways it is refused are exactly the
         * ways somebody most needs their answers back:
         *
         *   409  a build of theirs is already running
         *   402  not enough credits
         *   400  something the server validates and the wizard does not
         *
         * On a 409 spinner.js navigates to the running build's progress
         * page — so the page holding the only copy of those answers is
         * gone, and the draft that would have restored them was wiped a
         * moment before the request was even sent.
         *
         *     A DRAFT CLEARED BEFORE THE SUBMIT LANDS IS A DRAFT CLEARED
         *     ON THE ONE PATH WHERE IT WAS STILL NEEDED.
         *
         * spinner.js clears it on success instead — it is the only code
         * that knows the build was accepted — through the same
         * window.ieSaveDraft-style hook, window.ieClearDraft. */

        /* WITH SITES PUT BY, THIS BUTTON SENDS THE BATCH INSTEAD.
         *
         * Armed BEFORE the submit is fired, because the listener that reads
         * it runs during the dispatch below. With nothing put by the flag
         * stays empty and this is the ordinary single build it has always
         * been — which is what keeps the other three wizards untouched. */
        if (queued.length) armBatch('build');

        if (typeof form.requestSubmit === 'function') {
          form.requestSubmit();
        } else {
          form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        }
      }
    });

    /* AND THE BUTTON THAT PUTS THIS ONE BY AND STARTS THE NEXT.
     *
     * Added to the nav AFTER renderNav so the existing two keep their
     * places: Back on the left, the build button on the right, and this
     * between them. renderNav is used by every step in the wizard and is not
     * the place for a button only one of them has.
     *
     * AN UPLOADED LOGO IS REFUSED HERE AS WELL AS AT THE SERVER, because
     * the server's refusal arrives after somebody has filled in three sites.
     * Uploads are keyed by job id and a batch is one job, so the first
     * site's cleanup would take the third site's file. */
    if ('cloudflare' === LOCKED_TARGET) {
      const nav = container.querySelector('.wizard-nav');
      const addBtn = el('button', {
        type: 'button',
        id: 'addSiteBtn',
        /* WHITE, AND THE COLOURS ARE INLINE RATHER THAN A BOOTSTRAP CLASS.
         *
         * btn-outline-primary paints itself #0d6efd, which is blue on a
         * navy page — Edwin's screenshot — and it sets `color` on the
         * button itself, so the page's own white-text rule cannot reach it.
         * An inline style is the one thing that wins.
         *
         * The Back button two lines up does the same thing for the same
         * reason. */
        class: 'btn',
        style: 'min-width:170px;font-size:17px;background:transparent;'
          + 'color:#fff;border:1px solid #fff;',
      }, '+ Add another site');

      /* HOVER IN JS, BECAUSE AN INLINE STYLE HAS NO :hover. Two listeners
       * rather than a stylesheet rule: this button exists on one step of
       * one wizard, and a global rule for it would outlive the button. */
      addBtn.addEventListener('mouseenter', () => {
        addBtn.style.background = '#fff';
        addBtn.style.color = '#0b2545';
      });

      addBtn.addEventListener('mouseleave', () => {
        addBtn.style.background = 'transparent';
        addBtn.style.color = '#fff';
      });

      addBtn.addEventListener('click', () => {
        if ('upload' === state.logoSource) {
          showAlert(container,
            'A batch uses the generated wordmark. Choose that on the logo step, '
            + 'or build this website on its own.');

          return;
        }

        if (batchList().length + 1 >= MAX_BATCH) {
          showAlert(container,
            `A batch can hold ${MAX_BATCH} websites. Build these and start another.`);

          return;
        }

        armBatch('add');

        if (typeof form.requestSubmit === 'function') {
          form.requestSubmit();
        } else {
          form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        }
      });

      /* BEFORE the build button, so the eye reaches "add another" first on
       * the way to a button that spends money. */
      if (nav) nav.insertBefore(addBtn, nav.querySelector('#nextBtn'));
    }

    // The total is fetched rather than computed, so it arrives a moment after
    // the step renders. Both places that show it are updated together — the
    // paragraph and the button — because a button reading one number while
    // the text above reads another is the confusion this whole change exists
    // to remove.
    refreshCredits().then((q) => {
      if (!q) return;   // a blip: leave the placeholder rather than guess

      const line = document.getElementById('reviewCredits');
      if (line) {
        /* THE WHOLE BATCH IS PRICED, NOT THE SITE ON SCREEN. quote() prices
         * this mode flat, so N sites is N times one — and somebody about to
         * press a button that spends three sites' worth of credits should be
         * reading three sites' worth of number. */
        const each = q.totalCost;
        const sites = queued.length + 1;
        const due = queued.length ? each * sites : each;

        line.innerHTML = queued.length
          ? `This will use <strong>${due.toLocaleString()}</strong> credits `
            + `for ${sites} websites.`
          : `This will use <strong>${due.toLocaleString()}</strong> credits.`;

        if (due > (q.available || 0)) {
          line.innerHTML +=
            ` <span class="text-warning">You have ${(q.available || 0).toLocaleString()}.</span>`;
        }
      }

      const btn = container.querySelector('#nextBtn');
      if (btn) btn.textContent = generateLabel(q.totalCost.toLocaleString());
    });
  }

  const steps = [
    renderSiteModeStep,      // 0  lead generation or design sample
    renderBusinessTypeStep,  // 1
    renderLogoStep,          // 2
    renderDesignStep,        // 3
    renderMainForm,          // 4
    renderPagesStep,         // 5  service pages, and the suggestion list
    renderLocationsStep,     // 6  location pages
    renderReviewStep         // 7
  ];
  let current = 0;
  function go(index) {
    if (index < 0 || index >= steps.length) return;

    /* A STEP THIS MODE DOES NOT HAVE IS STEPPED PAST, NOT RENDERED.
     *
     * Handled here rather than at the call sites, and that is the whole
     * point: `go(STEP.DESIGN)` appears in the logo step's Next and the main
     * form's Back, and will appear again the next time somebody links to a
     * step. Teaching each of them which modes skip which step is how one of
     * them gets missed.
     *
     * THE DIRECTION COMES FROM WHERE WE ARE. Arriving at a hidden step from
     * below means going forward, so it steps up; from above, it steps down.
     * Without that, Back out of the main form would land on the main form
     * again and the Back button would look broken. */
    if (hiddenSteps().includes(index)) {
      return go(index >= current ? index + 1 : index - 1);
    }

    current = index;
    steps[current]();
  }


  // Start Over (cleaner)
  // Reset everything and go back to the first step
  function startOver() {
  // 1) Remove any hidden mirrors that could leak stale values on submit
  //    (you create .js-hidden-mirror and .js-hidden-mainform before submitting)
  try {
    form?.querySelectorAll('.js-hidden-mirror, .js-hidden-mainform').forEach(n => n.remove());
  } catch {}

  // 2) Clear validation UI + inline alerts + top alert
  try {
    document.getElementById('formAlert')?.classList.add('d-none');
    container?.querySelectorAll('.is-invalid').forEach(n => n.classList.remove('is-invalid'));
    container?.querySelectorAll('.js-inline-alert')?.forEach(n => n.remove());
  } catch {}

  // 3) Reset the <form> fields that might currently exist in the DOM
  //    (this also clears text inputs like pages/locations if they’re visible)
  try { form?.reset(); } catch {}

  // 4) Reset logo state & UI (both visible inputs and the hidden file sent to backend)
  try {
    if (state.logoPreviewURL) {
      try { URL.revokeObjectURL(state.logoPreviewURL); } catch {}
    }
    state.logoPreviewURL = '';
    state.logoFile = null;
    state.logoType = 'square';
    state.logoSource = 'upload';
    state.logoShapeTouched = false;

    // Clear visible file inputs if they’re present in the current step
    const square = container?.querySelector('#logoSquare');
    const rect   = container?.querySelector('#logoRect');
    const wide   = container?.querySelector('#logoWide');
    if (square) square.value = '';
    if (rect)   rect.value   = '';
    if (wide)   wide.value   = '';

    // Hide/reset the preview UI if it exists
    const previewWrap = container?.querySelector('#logoPreview');
    const previewImg  = container?.querySelector('#logoImgPreview');
    const previewName = container?.querySelector('#logoFileName');
    if (previewWrap) previewWrap.style.display = 'none';
    if (previewImg)  previewImg.src = '';
    if (previewName) previewName.textContent = '';
    
    // Clear the hidden file input used at submit time
    if (hiddenLogoInput) hiddenLogoInput.value = '';
  } catch {}

  // 5) Reset wizard “brain” (your in-memory state)
  state.siteMode          = 'rankfast';
  state.businessType      = '';
  state.mainFormSnapshot  = null;  // wipes hours, near-me, CID, etc.
  state.pages             = [];
  state.locations         = [];
  state.addLocations      = true;
  state.styleKey = 'style';
  // A new site is a new business; last one's services must not carry over.
  state.suggestionBatches = [];
  state.suggestionsFor    = '';
  state.townBatches       = [];


  // 6) Jump back to the first step (Business Type)
  go(STEP.MODE);
}


  // -----------------------------
  // Bootstrap
  // -----------------------------
  document.addEventListener('DOMContentLoaded', () => {
    container = document.getElementById('dynamicFormContainer');
    form = document.getElementById('websiteForm');
    if (!container || !form) return;

    // A draft left behind by a trip to /buy-credits. Applied before the first
    // step renders, so the wizard comes up populated rather than flashing
    // empty and then filling in.
    const draft = loadDraft();
    let resumeAt = STEP.MODE;

    /* READ BEFORE THE DRAFT IS APPLIED, and it clears itself as it is read:
     * this is a one-shot note from the reload that "Add another site" just
     * did, and a second refresh must come back as an ordinary restore. */
    const justAdded = batchTakeAdded();

    if (draft) {
      applyDraft(draft);

      /* A BATCH ADD LANDS ON THE DETAILS, NOT ON THE LOGO STEP.
       *
       * draftResumeStep() sends every restore to the logo, because a
       * browser will not let a page refill a file input — see the note on
       * that function. A batch cannot contain an uploaded logo at all, so
       * there is no file to choose again, and the logo step is three steps
       * away from the two fields that actually differ between sites: the
       * business and the address.
       *
       *     THE RIGHT PLACE TO COME BACK TO IS THE FIRST THING
       *     YOU HAVE TO CHANGE. */
      resumeAt = justAdded ? STEP.MAIN : draftResumeStep(draft);

      clearDraft();

      if (justAdded) showBatchAddedNotice(justAdded, batchList());
      else showDraftNotice();
    }

    // single hidden logo input (backend expects this exact name)
    hiddenLogoInput = document.createElement('input');
    hiddenLogoInput.type = 'file';
    hiddenLogoInput.id = 'hiddenLogo';
    hiddenLogoInput.name = 'global[logo]';
    hiddenLogoInput.style.display = 'none';
    form.appendChild(hiddenLogoInput);

    // Defensive guard if someone submits outside the final step
    form.addEventListener('submit', (e) => {
      // Guard: must have a logo — unless the server is drawing one, in which
      // case there is nothing to guard and nothing the customer could fix by
      // being sent back to this step.
      if (state.logoSource !== 'wordmark' && !state.logoFile) {
        e.preventDefault();
        e.stopImmediatePropagation(); // stop spinner.js submitting anyway
        go(STEP.LOGO);
        const activeEl = state.logoType === 'square' ? container.querySelector('#logoSquare')
                       : state.logoType === 'wide'   ? container.querySelector('#logoWide')
                       : container.querySelector('#logoRect');
        activeEl?.classList.add('is-invalid');
        activeEl?.focus();
        showAlert(container, 'Please choose a logo to continue.');
        return;
      }
    
      // ---- DOM-FIRST VALUES (avoid stale state) ----
      //
      // On the review step the pages/locations inputs are no longer rendered —
      // container was cleared — so only the injected hidden mirrors remain.
      // Reading just the visible inputs made this guard think there were zero
      // service pages and refuse to submit.
      const readValues = (visibleSelector, hiddenSelector, fallback) => {
        const visible = [...form.querySelectorAll(visibleSelector)]
          .map(i => i.value.trim()).filter(Boolean);
        if (visible.length) return visible;

        const hidden = [...form.querySelectorAll(hiddenSelector)]
          .map(i => i.value.trim()).filter(Boolean);
        if (hidden.length) return hidden;

        return (fallback || []).map(v => String(v).trim()).filter(Boolean);
      };

      const pageInputsDom = form.querySelectorAll(
        '#pagesList input[name^="pages"][name$="[filename]"]:not([type="hidden"])'
      );
      const pagesVals = readValues(
        '#pagesList input[name^="pages"][name$="[filename]"]:not([type="hidden"])',
        'input[type="hidden"][name^="pages"][name$="[filename]"]',
        state.pages
      );

      /* A GUARD MUST NOT SEND SOMEBODY TO A STEP THAT DOES NOT EXIST.
       *
       * Each guard below refuses the submit and calls go(STEP.PAGES) or
       * go(STEP.LOCATIONS) so the customer can fix what is wrong. In a mode
       * that skips those steps, go() steps straight past the target and
       * lands them somewhere else — so the alert names a screen they have
       * never seen, over a form that looks complete, with nothing on it to
       * correct.
       *
       * That is a dead end, not a cosmetic problem. Edwin hit it on the
       * first real build of Local Website Options: "Please add at least one
       * service page", bounced back to Global Information, with the
       * locations twin waiting behind it.
       *
       * ASKED OF hiddenSteps() RATHER THAN OF THE MODE. `!isLocalOptions()`
       * in four places is four places to update when a fifth mode skips a
       * step. This says the thing that is actually true: a guard applies
       * when the step it points at can be reached. */
      const hasPagesStep = !hiddenSteps().includes(STEP.PAGES);
      const hasLocationsStep = !hiddenSteps().includes(STEP.LOCATIONS);

      const hasLocToggle = !!form.querySelector('#addLocations');

      /* FALSE WHERE THERE IS NO LOCATIONS STEP, whatever `state` remembers.
       * state.addLocations defaults to TRUE — the toggle ships on — so
       * without this, a mode with no locations step reads as "locations are
       * switched on and there are none", which is the guard below firing
       * over a question nobody was asked. */
      const addLoc = !hasLocationsStep
        ? false
        : (hasLocToggle ? form.querySelector('#addLocations').checked : !!state.addLocations);

      const locInputsDom = form.querySelectorAll(
        '#locationsList input[name="global[locationPages][]"]:not([type="hidden"])'
      );
      const locVals = addLoc
        ? readValues(
            '#locationsList input[name="global[locationPages][]"]:not([type="hidden"])',
            'input[type="hidden"][name="global[locationPages][]"]',
            state.locations
          )
        : [];
    
      /* Guard: must have ≥1 service page.
       *
       * NOT IN A MODE THAT HAS NO SERVICE-PAGES STEP, and this guard is the
       * one that caught Edwin's first real build of Local Website Options.
       *
       * The rule "at least one service page" lived in THREE places: the
       * pages step's own Next button, routes/generateRoute.js, and here, in
       * the form's submit handler. Removing the step and fixing the server
       * left this one, so Generate on the review step refused with "Please
       * add at least one service page" — about a step that is not in that
       * wizard.
       *
       * AND THEN IT MADE ITSELF INVISIBLE. `go(STEP.PAGES)` sends them to a
       * step hiddenSteps() skips, so go() stepped past it and landed back on
       * Global Information. The alert named a screen the customer had never
       * seen, over a form that looked complete.
       *
       * ONE RULE, THREE COPIES, AND TWO OF THEM FIXED IS WORSE THAN NONE:
       * the two that were right made the third look like a different bug.
       *
       * The duplicate and similar-pair checks below need no such guard —
       * they compare rows against each other, and with no rows there is
       * nothing to compare. */
      if (hasPagesStep && pagesVals.length === 0) {
        e.preventDefault();
        e.stopImmediatePropagation(); // stop spinner.js submitting anyway
        go(STEP.PAGES);
        // highlight first page input if it's on screen
        pageInputsDom[0]?.classList.add('is-invalid');
        pageInputsDom[0]?.focus();
        showAlert(container, 'Please add at least one service page.');
        return;
      }

      // Guard: no duplicate service pages or locations. Two entries that
      // slugify the same would write to one file and overwrite each other.
      const submitPageDupes = findDuplicates([...pageInputsDom]);
      if (submitPageDupes.dupes.length) {
        e.preventDefault();
        e.stopImmediatePropagation(); // stop spinner.js submitting anyway
        go(STEP.PAGES);
        [...pageInputsDom].forEach(i => i.classList.remove('is-invalid'));
        submitPageDupes.dupes.forEach(i => i.classList.add('is-invalid'));
        submitPageDupes.dupes[0]?.focus();
        showAlert(container, `Duplicate service page: ${submitPageDupes.labels.join(', ')}. Each page needs a different name.`);
        return;
      }

      // Guard: services that are not the same page but read as the same
      // service. Asked once — a second refusal on a decision already made
      // would be the form arguing with someone who has understood it.
      if (!state.confirmedSimilarServices) {
        const similar = findSimilarPairs(pagesVals);

        if (similar.length) {
          e.preventDefault();
          e.stopImmediatePropagation(); // stop spinner.js submitting anyway

          const first = similar[0];
          const more = similar.length > 1
            ? `\n\n(and ${similar.length - 1} other similar ${similar.length - 1 === 1 ? 'pair' : 'pairs'})`
            : '';

          const proceed = window.confirm(
            `"${first[0]}" and "${first[1]}" look like the same service.${more}\n\n`
            + `Two pages about one thing compete with each other in search, so usually only `
            + `one of them ranks — and you would be paying for both.\n\n`
            + `Generate anyway?`
          );

          if (!proceed) {
            go(STEP.PAGES);
            return;
          }

          // Remembered, so the resubmit below is not stopped by this guard
          // again. Reset by the same code that resets the rest of the wizard.
          state.confirmedSimilarServices = true;
          form.requestSubmit ? form.requestSubmit() : form.submit();
          return;
        }
      }

      if (addLoc) {
        const submitLocDupes = findDuplicates([...locInputsDom]);
        if (submitLocDupes.dupes.length) {
          e.preventDefault();
          e.stopImmediatePropagation(); // stop spinner.js submitting anyway
          // STEP.LOCATIONS, not STEP.PAGES: since the split these live on
          // their own screen, and sending someone to the service pages to
          // fix a duplicate city shows them nothing to fix.
          go(STEP.LOCATIONS);
          [...locInputsDom].forEach(i => i.classList.remove('is-invalid'));
          submitLocDupes.dupes.forEach(i => i.classList.add('is-invalid'));
          submitLocDupes.dupes[0]?.focus();
          showAlert(container, `Duplicate location: ${submitLocDupes.labels.join(', ')}. Each location needs a different city.`);
          return;
        }
      }
    
      // Guard: if locations are ON, must have ≥1 location
      if (addLoc && locVals.length === 0) {
        e.preventDefault();
        e.stopImmediatePropagation(); // stop spinner.js submitting anyway
        go(STEP.LOCATIONS);
        // highlight first location input if it's on screen
        locInputsDom[0]?.classList.add('is-invalid');
        locInputsDom[0]?.focus();
        showAlert(container, 'Please add at least one location, or turn off “Add location pages”.');
        return;
      }
    
      // Keep state in sync (useful if submit came from Enter key)
      state.pages = pagesVals;
      state.addLocations = addLoc;
      state.locations = locVals;
    
      /* Mirror logo into the hidden input the backend expects.
       *
       * THE FOURTH PLACE THAT HAD TO LEARN ABOUT THE WORDMARK, and the one
       * that was missed. The three "must have a logo" GATES were taught to
       * let a wordmark past; this is not a gate, it is the line that runs
       * afterwards, and `dt.items.add(null)` throws:
       *
       *     TypeError: Failed to execute 'add' on 'DataTransferItemList':
       *     parameter 1 is not of type 'File'.
       *
       * NOTHING CAUGHT IT AND NOTHING LOOKED LIKE IT. A listener that throws
       * does not stop the listeners registered after it, so spinner.js ran
       * exactly as usual — over a form that had just lost every hidden field
       * this handler had not reached yet: siteMode, styleKey, businessType,
       * logoType, logoSource and the whole main-form snapshot.
       *
       * So the credit pre-check read no siteMode, defaulted to 'lead', found
       * no service pages, and priced the site at the 200-credit base fee with
       * nothing on top. checkCredits answers ok:false for a lead site with no
       * pages — which spinner.js shows as "Not Enough Credits".
       *
       *     This website needs 200 credits and you have 13100.
       *
       * A money error, on the review step, for a customer with sixty times
       * the credits — and not one word of it was about money. */
      if (state.logoSource === 'wordmark') {
        hiddenLogoInput.files = new DataTransfer().files;
      } else {
        const dt = new DataTransfer();
        dt.items.add(state.logoFile);
        hiddenLogoInput.files = dt.files;
      }
    
      // Ensure we have the latest snapshot of the Main Form (includes hours)
      if (!state.mainFormSnapshot) {
        state.mainFormSnapshot = snapshotFormValues(form);
      }
    
      // Clean previous mirrors
      form.querySelectorAll('.js-hidden-mirror, .js-hidden-mainform').forEach(n => n.remove());


      // === Inject logoType hidden field (safety for Enter/other submits) ===
       
      // Same treatment as styleKey: one authoritative value, no stale mirrors
      form.querySelectorAll('input[name="global[logoType]"]').forEach(n => n.remove());
      const logoTypeHidden = document.createElement('input');
      logoTypeHidden.type = 'hidden';
      logoTypeHidden.name = 'global[logoType]';
      logoTypeHidden.classList.add('js-hidden-mirror', 'js-hidden-logo-shape');
      logoTypeHidden.value = state.logoType; // "square" | "rect" | "wide"
      form.appendChild(logoTypeHidden);

      // === Inject logoSource hidden field (safety for Enter/other submits) ===
      form.querySelectorAll('input[name="global[logoSource]"]').forEach(n => n.remove());
      const logoSourceHidden = document.createElement('input');
      logoSourceHidden.type = 'hidden';
      logoSourceHidden.name = 'global[logoSource]';
      logoSourceHidden.classList.add('js-hidden-mirror', 'js-hidden-logo-shape');
      logoSourceHidden.value = state.logoSource; // "upload" | "wordmark"
      form.appendChild(logoSourceHidden);



      // === Inject styleKey hidden field (ensures backend gets the chosen theme) ===
      form.querySelectorAll('input[name="global[siteMode]"]').forEach(n => n.remove());
      const siteModeHidden = document.createElement('input');
      siteModeHidden.type = 'hidden';
      siteModeHidden.name = 'global[siteMode]';
      siteModeHidden.classList.add('js-hidden-mirror');
      siteModeHidden.value = state.siteMode;
      form.appendChild(siteModeHidden);

      injectSiteTarget(form);

      // Business type is chosen on step 1 but rendered as a hidden input
      // inside the main form, so the step-3 snapshot captures it. Going back
      // to change it left the snapshot holding the OLD value, which then
      // re-injected itself at submit — the review card showed the new type
      // while the generated site used the old one.
      form.querySelectorAll('input[name="global[businessType]"]').forEach(n => n.remove());
      const businessTypeHidden = document.createElement('input');
      businessTypeHidden.type = 'hidden';
      businessTypeHidden.name = 'global[businessType]';
      businessTypeHidden.classList.add('js-hidden-mirror');
      businessTypeHidden.value = state.businessType;
      form.appendChild(businessTypeHidden);

      // Remove every existing styleKey input (design-step radios or a stale
      // mirror) so exactly one value is submitted.
      form.querySelectorAll('input[name="global[styleKey]"]').forEach(n => n.remove());
      const styleKeyHidden = document.createElement('input');
      styleKeyHidden.type = 'hidden';
      styleKeyHidden.name = 'global[styleKey]';
      styleKeyHidden.classList.add('js-hidden-mirror');
      styleKeyHidden.value = state.styleKey;
      form.appendChild(styleKeyHidden);




    
      // ⬇️ Only inject HIDDEN PAGES if the visible page inputs are NOT present
      const hasPageInputsInDom = !!form.querySelector('#pagesList input[name^="pages"][name$="[filename]"]');
      if (!hasPageInputsInDom) {
        const hiddenPagesWrap = el('div', { class: 'js-hidden-mirror', style: 'display:none;' });
        state.pages.forEach((p, idx) => {
          hiddenPagesWrap.appendChild(el('input', { type:'hidden', name:`pages[${idx}][filename]`, value:p }));
        });
        form.appendChild(hiddenPagesWrap);
      }
    
      // ⬇️ Only inject HIDDEN LOCATIONS if the visible location inputs are NOT present
      const hasLocationInputsInDom = !!form.querySelector('#locationsList input[name="global[locationPages][]"]');
      if (!hasLocationInputsInDom) {
        const hiddenLocWrap = el('div', { class: 'js-hidden-mirror', style: 'display:none;' });
        hiddenLocWrap.appendChild(el('input', {
          type:'hidden', name:'global[addLocations]', value: state.addLocations ? 'true' : ''
        }));
        if (state.addLocations) {
          state.locations.forEach(loc => {
            hiddenLocWrap.appendChild(el('input', { type:'hidden', name:'global[locationPages][]', value: loc }));
          });
        }
        form.appendChild(hiddenLocWrap);
      }
    
      // Inject hidden inputs for the ENTIRE main form (includes hours!)
      // If 24h is ON, drop per-day hour keys.
      const is24 =
        state.mainFormSnapshot?.['global[is24Hours]'] === true ||
        state.mainFormSnapshot?.['global[is24Hours]'] === 'true';
    
      injectHiddenSnapshot(
        form,
        state.mainFormSnapshot,
        'js-hidden-mainform',
        (name) => {
          if (STATE_OWNED_FIELDS.includes(name)) return false;
          if (is24 && name.startsWith('global[hours][')) return false;
          return true;
        }
      );
    });

    /* ------------------------------------------------------- the batch hook
     *
     * REGISTERED AFTER THE HANDLER ABOVE, DELIBERATELY, AND THAT IS THE
     * WHOLE TRICK.
     *
     * Listeners on one element run in the order they were added. By the time
     * this one runs, the handler above has finished every guard — duplicate
     * services, missing locations, the logo — and injected every hidden
     * mirror, so `new FormData(form)` is EXACTLY the body that was about to
     * be posted. Capturing any earlier would capture a form that is missing
     * half its fields.
     *
     *     THE ONLY MOMENT THE FORM IS COMPLETE IS THE MOMENT BEFORE
     *     IT IS SENT.
     *
     * AND A GUARD THAT REFUSED THE SUBMIT STOPS THIS TOO. Those paths call
     * stopImmediatePropagation(), which prevents listeners registered after
     * them — so a site that failed validation is never added to the batch,
     * without this needing to know any of the rules.
     *
     * IT DOES NOTHING AT ALL ON A NORMAL BUILD. `pendingBatch` is only set
     * by the two buttons the Cloudflare review step adds, so every other
     * wizard in the app submits exactly as it did before. */
    form.addEventListener('submit', (e) => {
      const action = pendingBatch;

      pendingBatch = '';

      if (!action) return;

      e.preventDefault();
      e.stopImmediatePropagation();   // stop spinner.js posting this one

      /* FormData, FLATTENED TO STRINGS. A batch carries no uploaded logo —
       * uploads are keyed by job id and three sites share one job, so the
       * first site's cleanup would take the third site's file. The server
       * refuses `logoSource: upload` for the same reason and says so; this
       * drops any File rather than stringifying it into nonsense. */
      const entry = {};

      for (const [k, v] of new FormData(form).entries()) {
        if ('string' === typeof v) entry[k] = v;
      }

      const list = batchList();

      list.push(entry);
      batchSave(list);

      if ('add' === action) {
        /* THE DRAFT IS SAVED AND THE PAGE RELOADS, which is what makes the
         * next site start from this one rather than from nothing. Three
         * layouts of one business differ by a design and a subdomain; a
         * blank form would make somebody type the address, the hours and
         * the six towns again for each of them. */
        saveDraft();
        batchMarkAdded(batchAddressOf(entry));
        window.location.reload();

        return;
      }

      /* 'build' — send the lot. */
      const btn = document.getElementById('nextBtn');

      if (btn) {
        btn.disabled = true;
        btn.textContent = `Queueing ${list.length} websites…`;
      }

      /* ⚠ THE CSRF TOKEN, WITHOUT WHICH THIS IS A 403 AND AN HTML PAGE.
       *
       * middleware/csrf.js guards every unsafe method and reads the token
       * from `req.body._csrf`, the `x-csrf-token` header or the query — in
       * that order. An ordinary wizard submit carries the hidden `_csrf`
       * field the page renders; a fetch carries nothing unless it is told
       * to, so the first version of this was refused before it reached the
       * route at all.
       *
       *     EVERY POST IN THIS APP NEEDS THE TOKEN. A NEW ENDPOINT IS NOT
       *     AN EXCEPTION TO THAT, IT IS JUST A PLACE THAT HAS NOT BEEN
       *     TOLD YET.
       *
       * Read the same way spinner.js reads it — off the meta tag
       * routes/formRoute.js puts on the page — rather than inventing a
       * second route for the same value.
       *
       * AND Accept: application/json, WHICH IS THE OTHER HALF OF WHY THIS
       * SAID NOTHING. rejectCsrf() only replies in JSON when the request
       * asked for JSON; without this header it renders an error PAGE, so
       * the refusal arrived as HTML and the one sentence that explains it
       * — "Your session expired. Please refresh the page and try again." —
       * never reached the person. */
      const csrf = document
        .querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

      fetch('/api/generate-batch', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'X-CSRF-Token': csrf,
        },
        body: JSON.stringify({ sites: list }),
      })
        .then(async (res) => {
          /* ⚠ A REPLY THAT IS NOT JSON USED TO VANISH INTO THE FALLBACK.
           *
           * `res.json().catch(() => ({}))` turns an HTML error page into an
           * empty object, so `data.error` is undefined and the alert shows
           * the generic sentence below — which is also what the route says
           * on a 500. Edwin saw "The batch could not be queued." and there
           * was no way to tell which of the two had happened.
           *
           *     A CATCH-ALL MESSAGE THAT MATCHES A REAL ONE MAKES THE REAL
           *     ONE UNREADABLE.
           *
           * Express renders HTML for anything that never reaches a handler
           * — a body over the parser's limit, a route that is not mounted,
           * an error thrown before the route — so those are exactly the
           * cases worth telling apart, and exactly the ones that said
           * nothing. The status goes in the message. */
          const raw = await res.text();

          let data = {};

          try { data = JSON.parse(raw); } catch (_) { data = null; }

          if (!res.ok) {
            if (!data) {
              if (btn) {
                btn.disabled = false;
                btn.textContent = `Build all ${list.length} websites`;
              }

              showAlert(container,
                `The server refused the batch with a ${res.status} and did not say why. `
                + 'Your websites are still here — try again, and if it keeps happening '
                + 'send this number on.');

              return;
            }
            /* THE BATCH IS KEPT ON A REFUSAL. Every way this is refused —
             * a taken address, not enough credits, a build already running
             * — is a way somebody most needs the three sites they typed
             * still to be there. The draft note on the review step records
             * the same lesson for a single build. */
            if (btn) {
              btn.disabled = false;
              btn.textContent = `Build all ${list.length} websites`;
            }

            showAlert(container, data.error || 'The batch could not be queued.');

            if (data.redirect) window.location.href = data.redirect;

            return;
          }

          /* ACCEPTED: the sites are on a job now, so the only copies that
           * matter are there. Clearing both is what stops a second visit
           * queueing them all over again.
           *
           * A 200 THAT IS NOT JSON IS NOT AN ACCEPTANCE. Clearing the batch
           * on one would throw away every site the person typed on the word
           * of a reply nobody could read. */
          if (!data || !data.ok) {
            if (btn) {
              btn.disabled = false;
              btn.textContent = `Build all ${list.length} websites`;
            }

            showAlert(container, (data && data.error)
              || 'The server replied but did not confirm the batch. Nothing was queued.');

            return;
          }

          batchClear();
          clearDraft();
          window.location.href = data.redirect || '/dashboard';
        })
        .catch(() => {
          if (btn) {
            btn.disabled = false;
            btn.textContent = `Build all ${list.length} websites`;
          }

          showAlert(container, 'The batch could not be queued. Check your connection and try again.');
        });
    });

    go(resumeAt);
  });
})();