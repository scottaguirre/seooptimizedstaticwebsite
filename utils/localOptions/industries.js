// utils/localOptions/industries.js
//
// What kind of business this is, in the words the prompts need.
//
// WHY — Edwin added photographs for `lemon-law` on 31 October, which is the
// first thing Local Website Options has ever been pointed at that is not a
// trade. Until then the assumption was invisible because it was always true.
//
// WHAT WOULD HAVE SHIPPED WITHOUT THIS. A lemon-law site built today would
// have been told, in its own system prompt, that it is "a small local trade
// business"; asked for "what is checked, what is measured, what is replaced";
// asked to name "a shutoff that has seized" among the things that move the
// price; and, on Design 3, asked what a finished job looks like "before the
// van leaves". None of it would have failed. All of it would have been wrong,
// on a law firm's own website.
//
//     AN ASSUMPTION THAT HAS ALWAYS BEEN TRUE IS NOT A DECISION ANYBODY
//     REMEMBERS MAKING. IT IS FOUND THE DAY IT STOPS BEING TRUE.
//
// WHAT A PROFILE IS, AND WHAT IT IS NOT
//
//   is       vocabulary. The words a prompt uses for the work, the visit,
//            the things that move the price, and what to have ready.
//   is       the extra rules a field needs that a trade does not — a law
//            firm may not promise an outcome, and nothing in the shared
//            rules says so, because nothing had to.
//   is NOT   the shape. The five sections, their order, their keys and
//            which of them carry a heading are the ratified shape and are
//            the same for everybody. generate.js counts them.
//   is NOT   a second prompt file. prompt.js keeps every rule it has ever
//            been taught; this only supplies the nouns it uses.
//
// THE TRADE PROFILE IS THE STRINGS THAT WERE ALREADY THERE, MOVED. Byte for
// byte — there is a test that holds them to it. Every site built before today
// re-renders identically, which is the only way a change this wide is safe.
//
// HOW A SITE GETS ITS PROFILE: from `business.trade`, which already reaches
// both prompts and is already the name of the image folder. Nothing new is
// threaded through generate.js or the wizard.
//
//   node test-local-options-industry.js

'use strict';

/**
 * A trade: the plumber, the roofer, the electrician.
 *
 * THESE STRINGS ARE NOT NEW. Each one is lifted unchanged out of prompt.js,
 * where it was written over four measured runs — see the comments there for
 * what each one cost. Moving them here must not reword a single one, and the
 * suite compares them against prompt.js's own copies.
 */
const TRADE = {
  key: 'trade',

  /* No match list. It is the default, and a trade nobody has written a
   * profile for is a trade, which is the right guess six times out of
   * seven. */
  match: [],

  pagesLine: 'You write service pages for small local trade businesses.',
  homeLine: 'You write the front page for a small local trade business.',

  nouns: 'a part, a fixture, a room, a tool, a measurement',
  headingNouns: 'a part, a fixture, a material, a tool, a room, a place',
  homeNouns: 'a room, a fixture, a part, a tool, a measurement',
  notConcrete: '"Needs", "solutions", "services" and "communities" are not '
    + 'concrete nouns.',

  dontTeach: 'a front page that teaches water heaters is competing with the '
    + 'page that should rank for them',

  /* NO EXTRA RULES. Everything a trade needs is already in the shared
   * block, which is where it was written. */
  bans: [],

  stances: {},
  sections: {},

  /* EMPTY MEANS "THE VOICE'S OWN", for both of these. A trade is what every
   * voice was written for, so there is nothing to re-aim. */
  homeJobs: {},
  aboutHeading: {},
};

/**
 * A lemon-law practice.
 *
 * NOT A TRADE, AND THE DIFFERENCES ARE NOT COSMETIC. A plumber is asked what
 * is checked, measured and replaced; a firm is asked what is in the file and
 * what is done with it. A plumber's cost section names a seized shutoff; a
 * firm's names the things that decide whether there is a claim at all.
 *
 * THE BANS ARE THE PART THAT MATTERS MOST, and they are the reason this
 * profile is worth more than a find-and-replace. The shared rules forbid
 * inventing a figure, a guarantee or a review — written for a trade, where
 * that covers it. On a law firm's page the dangerous sentences are different
 * ones: a promised outcome, a stated fee, a limitation period given as a
 * number, a statement of what the reader's rights are.
 *
 *     THE NO-INVENTED-FIGURES RULE DOES NOT CATCH "WE WILL GET YOU A
 *     BUYBACK". IT IS NOT A FIGURE. IT IS WORSE THAN ONE.
 *
 * A DEADLINE IS NEVER GIVEN AS A NUMBER. Limitation and presentment periods
 * differ by state and change; a page that prints one is wrong somewhere and
 * will be wrong everywhere eventually. The pages may say a deadline exists —
 * that is true and useful — and must not say what it is.
 *
 * AND NOTHING HERE TELLS THE READER WHAT THE LAW GIVES THEM. The page
 * describes what the firm does. That is a line a trade never has to think
 * about and a firm cannot be allowed to cross by accident.
 */
const LEMON_LAW = {
  key: 'lemon-law',

  match: ['lemon-law', 'lemon law', 'lemonlaw'],

  pagesLine: 'You write practice-area pages for a lemon law firm.',
  homeLine: 'You write the front page for a lemon law firm.',

  nouns: 'a document, a repair order, a part of the vehicle, a date, a stage '
    + 'of the process',
  headingNouns: 'a document, a repair order, a part of the vehicle, a stage '
    + 'of the process, a place',
  homeNouns: 'a document, a repair order, a part of the vehicle, a date, a '
    + 'stage of the process',
  notConcrete: '"Rights", "justice", "representation", "solutions", "needs" '
    + 'and "communities" are not concrete nouns.',

  dontTeach: 'a front page that walks through the whole statute is competing '
    + 'with the page that should rank for it',

  /* THE RULES A TRADE NEVER NEEDED. Stated in the RULES block, where the
   * model reads rules — see the spelling line in prompt.js for what a buried
   * instruction is worth. */
  bans: [
    '- NEVER promise or predict an outcome. No buyback, no replacement, no '
    + 'refund, no settlement, no sum, no "we will win", no "you are entitled '
    + 'to". You may say what the firm does and what usually happens in '
    + 'general; you may not say what will happen for this reader.',
    '- NEVER state a fee, a percentage, an hourly rate, a retainer, or that '
    + 'anything is free or costs nothing. Not even to say the manufacturer '
    + 'pays: that varies and it is a claim about money.',
    '- NEVER give a deadline as a number of days, months or years. Time '
    + 'limits differ by state and change. Saying a deadline exists and that '
    + 'it is worth ringing early is correct; printing one is not.',
    '- Do not state what the law entitles the reader to. Describe what the '
    + 'firm does and what it looks at. The page is not advice and must not '
    + 'read as advice to a particular person.',
    '- Do not name a manufacturer, a model, a dealership or a past case.',
    '- Do not call the reader a client. They have not instructed anybody.',
  ],

  /* HOW A PAGE ENTERS. The six stances are the same six — their ids are
   * fixed and a rebuild has to assign the same one to the same page — with
   * briefs that describe a vehicle and a file rather than a house and a
   * fitting. */
  stances: {
    noticed:
      'Open on what the owner has actually noticed — the warning light, the '
      + 'noise, the stall, the number of times it has been back. Name it in '
      + 'the first sentence, before any explanation, and before naming the '
      + 'practice area.',

    'two-jobs':
      'Open by separating two situations that get called the same thing and '
      + 'are not the same matter. Say what tells them apart from the '
      + 'driveway, then say that you look at both.',

    timing:
      'Open on when this turns from an annoyance into something with a '
      + 'deadline. Be concrete about what gets harder to prove as time '
      + 'passes — not about how long anybody has.',

    'what-it-costs-to-wait':
      'Open on the thing owners try first, why it is reasonable, and why it '
      + 'usually stops working. Do not be smug about it — going back to the '
      + 'dealer is the sensible first move, it just has a limit.',

    'who-calls':
      'Open on who actually calls about this and what they say when they '
      + 'do. Use the words they use, not the legal words, then translate.',

    'the-house':
      'Open on the kind of vehicle or the kind of purchase where this comes '
      + 'up most, and why. Place it in the area you serve rather than '
      + 'anywhere.',
  },

  /* THE FIVE SECTIONS, BY KEY. Only `job` and `headingJob` may be replaced:
   * the keys, the order and which of the five carries a heading are the
   * ratified shape, and generate.js validates against it. */
  sections: {
    opening: {
      job:
        'No heading. Two or three paragraphs that enter the page in the way '
        + 'the stance above describes, then close by saying whether this is '
        + 'something that can wait or something worth looking at now, AND '
        + 'WHY FOR THIS PARTICULAR SITUATION. Do NOT mention office hours or '
        + 'days of the week — the page shows them elsewhere — and do NOT '
        + 'give a time limit as a number.',
    },

    problem: {
      headingJob:
        'ONE OR TWO OF THE SYMPTOMS THEMSELVES, in the words an owner would '
        + 'use on the phone — the warning light, the noise, the thing that '
        + 'stopped working, the number of trips back. Not the legal category '
        + 'they belong to.',
      job:
        'The complaints somebody actually types or says on the phone. Three '
        + 'or four of them, concrete and distinguishable. Close the section '
        + 'by making the point — IN YOUR OWN WORDS, not a phrase supplied '
        + 'here — that these are separate situations with separate answers '
        + 'even though they sound alike from the driveway. THIS IS THE '
        + 'SECTION THAT MATCHES THE SEARCH, and it does it by using the '
        + 'owner’s words.',
    },

    process: {
      headingJob:
        'what this section is: what happens when somebody brings this to '
        + 'you. Name the thing the firm actually calls it — a case review, a '
        + 'file review, a records request, a demand — rather than "the '
        + 'process".',
      job:
        'What is read, what is gathered, what is checked against what, and '
        + 'in what order. Name the documents: the purchase or lease '
        + 'agreement, the repair orders, the dates in and out of the shop, '
        + 'the correspondence with the dealer. Say what is usually settled '
        + 'at the first conversation and what needs the paperwork in front '
        + 'of you. Do not say how long any of it takes.',
    },

    cost: {
      headingJob:
        'THE TWO OR THREE THINGS THEMSELVES that decide how strong a matter '
        + 'like this is — how many repair attempts there were, how long the '
        + 'vehicle was off the road, whether the fault is written down, '
        + 'whether it was bought or leased, whether it is still under '
        + 'warranty. NAME THEM. A heading that says the section is about '
        + 'what matters, in whatever words, has named nothing. No figure, no '
        + 'currency symbol, no fee, and never "free" or "no win no fee".',
      job:
        'NOT A PRICE AND NOT A PREDICTION. The factors that decide whether '
        + 'there is something here and how strong it is: the number of '
        + 'attempts, the days out of service, whether each visit was written '
        + 'up, whether the fault was reported while the warranty was '
        + 'running, whether it was bought or leased, who has the records. '
        + 'THIS IS THE HIGHEST-VALUE SECTION ON A PAGE LIKE THIS AND ALMOST '
        + 'NOBODY WRITES IT. Be specific enough that a reader can tell '
        + 'whether it is worth the phone call — and never tell them what '
        + 'they would get.',
    },

    ready: {
      headingJob:
        'THE PARTICULAR DOCUMENTS OR DETAILS THEMSELVES that should be in '
        + 'front of the owner when they ring about THIS — the repair orders, '
        + 'the purchase or lease agreement, the VIN, the dates, the mileage '
        + 'at each visit. NAME ONE OR TWO OF THEM. Do not name the act of '
        + 'being ready, and do not use the words "details" or "information".',
      job:
        'What the owner can find or check BEFORE calling about THIS, so the '
        + 'first conversation is useful. Specific to this page and useless '
        + 'on any other: which documents, where they usually are, what is '
        + 'written on them, which dates matter. Three or four things, as '
        + 'prose rather than a list, and KEEP THE WHOLE SECTION TO FIVE OR '
        + 'SIX SENTENCES. Close with the phone number and the particular '
        + 'thing that gets harder if this one waits — not a general urging '
        + 'to call, and not a deadline.',
    },
  },

  /* THE HOME PAGE'S THREE PARAGRAPHS, PER VOICE.
   *
   * WHY PER VOICE AND NOT ONE SET. The three subjects belong to the LAYOUT —
   * that is the whole reason they were moved into the voices on 30 October,
   * after Ledger and Beacon produced the same three paragraphs in the same
   * order. An industry that replaced all three with one set would undo it
   * and give every lemon-law site the same home page whichever design was
   * picked.
   *
   * THE ANGLES ARE THE VOICE'S, THE NOUNS ARE THE INDUSTRY'S. Each one below
   * is the same angle its voice uses for a trade, pointed at a file and a
   * vehicle instead of a house and a fitting.
   *
   * A VOICE WITH NO ENTRY HERE KEEPS ITS OWN. That is wrong for this
   * industry rather than merely untidy, so the suite fails when a registered
   * structure is missing — adding a fourth layout forces the question. */
  homeJobs: {
    ledger: [
      /* RE-AIMED 28 NOVEMBER WITH LEDGER'S OWN, for the same two reasons.
       *
       * It read "Where the firm works out of and which parts of the state
       * it hears from." The first paragraph now opens with the name, the
       * street and the number, so this asked for the fact the sentence in
       * front of it had just given — and it was the paragraph with nothing
       * concrete in it even before that.
       *
       * THE RANGE, IN THIS TRADE'S TERMS AND UNDER THIS TRADE'S BANS. A
       * span of matters is one short step from ranking them by what they
       * are worth, which is the thing lemon law may never do, so the bans
       * are stated here rather than left to the profile's general ones. */
      'The range of the matters this firm looks at: the most ordinary one '
      + 'it sees and the most involved, so an owner can see where theirs '
      + 'falls. Name both concretely — what the vehicle does, what the '
      + 'file holds. Do not give a figure, a count of repair attempts, a '
      + 'number of days or any sum. Do not say what either is worth, do '
      + 'not say one is stronger or more likely to succeed than the other, '
      + 'and never say a situation is too small to look at.',

      'The kinds of vehicle trouble you look at, as a list inside a '
      + 'sentence, and one line on what you do not take on.',

      'How a first call goes — what gets looked at before anybody talks '
      + 'about what happens next. Be concrete about the documents, and '
      + 'promise nothing.',
    ],

    beacon: [
      'The problems that make somebody ring a firm like this in the first '
      + 'place. Name them concretely — what the vehicle does, where it does '
      + 'it, and how many times it has been back. Do not explain what the '
      + 'law provides.',

      'A typical matter, described as it usually goes rather than as a '
      + 'list: what the owner has usually already tried, what the file '
      + 'usually holds, and what is done with it. IN THE GENERAL — never as '
      + 'a particular case, a named client, a named manufacturer or a result '
      + 'you obtained. Name the areas covered once, in the last sentence, '
      + 'without making them the subject.',

      'Another repair attempt, or something more. Take ONE situation and '
      + 'say what would tip it one way and what would tip it the other. One '
      + 'example, followed through — not several named in a row. End on the '
      + 'fact that the owner is told which before anything is started, and '
      + 'do not say what the outcome would be.',
    ],

    anvil: [
      'What happens when somebody rings. What they are asked, what can '
      + 'usually be worked out on the phone, and what needs the paperwork in '
      + 'front of you. Write it in the order it happens. Do not promise a '
      + 'callback time, a deadline or an outcome.',

      'The kinds of vehicle and the kinds of purchase this comes up with — '
      + 'new and used, bought and leased, driven for work and driven for the '
      + 'school run — and what that changes about the file. IN THE GENERAL: '
      + 'never a particular owner, a named manufacturer or a matter that '
      + 'took place. Name the areas covered once, in the last sentence, '
      + 'without making them the subject.',

      'What the end of a matter looks like from the owner’s side — what '
      + 'they are told, what they are handed back, and what they decide. Do '
      + 'not promise a buyback, a replacement, a refund, a settlement or any '
      + 'sum, and do not say any outcome is guaranteed or likely.',
    ],

    /* QUARRY, AND IT IS THE RISKIEST OF THE FOUR TO RE-AIM.
     *
     * Its three trade angles are what goes wrong round here, what leaving it
     * does, and how to tell urgent from not. The first two re-point onto a
     * file without much trouble. The third does not: on a plumbing site
     * "this can wait until Monday" is useful, and on a law firm's it is
     * advice about a limitation period, given by a static page, to somebody
     * whose state and purchase date it does not know.
     *
     *     A PARAGRAPH THAT TELLS SOMEBODY THEIR CLAIM CAN WAIT IS NOT A
     *     DULL PARAGRAPH. IT IS THE ONE SENTENCE ON THE SITE THAT COULD
     *     COST THE READER THE THING THEY CAME FOR.
     *
     * So the third angle is kept — it is what makes this voice Quarry — and
     * turned around: what makes a first call MORE useful, with saying that
     * anything can wait, and naming any deadline, refused outright. */
    quarry: [
      'What tends to go wrong with vehicles bought and leased around here, '
      + 'and what the ordinary pattern looks like — the same fault coming '
      + 'back, the same part replaced twice, time off the road. IN THE '
      + 'GENERAL: never a particular owner, a named manufacturer, a model or '
      + 'a matter that took place. Do not state a count of repair attempts, a '
      + 'number of days or any other figure. Name the areas covered once, in '
      + 'the last sentence, without making them the subject.',

      'What tends to happen when an owner keeps taking it back and does '
      + 'nothing else — what gets harder to show later, and what goes '
      + 'missing from a file over time. Plain and unexcited. Do not name a '
      + 'deadline, a time limit, a cut-off, a number of days or a sum, do not '
      + 'predict an outcome, and do not tell the reader to stop having the '
      + 'vehicle repaired.',

      'What makes a first call useful — what is worth having to hand, and '
      + 'why being asked early is easier for everybody than being asked '
      + 'late. End on the fact that we would rather be asked than not. Do '
      + 'NOT say that any situation can wait, do not state or imply a time '
      + 'limit or a deadline, do not promise a callback time, and do not say '
      + 'what the outcome would be.',
    ],

    /* HARBOR, AND THE THIRD ONE IS THE REASON IT RE-AIMS WELL.
     *
     * Its trade angles are who we work for, how the week runs, and what we
     * do not take on. A law firm has a sharper version of all three: the
     * kinds of client, how a matter moves rather than how a day does, and
     * the work that goes to somebody else.
     *
     * THE THIRD IS THE ONE WORTH HAVING AND THE ONE MOST LIKELY TO GO
     * WRONG. A firm saying what it does not take on is one sentence away
     * from saying who does it badly, and the trade version already refuses
     * that. Here it refuses it twice, because the subject is other
     * lawyers. */
    harbor: [
      'The kinds of owner this firm hears from \u2014 people who bought, people '
      + 'who leased, people still making payments, small businesses with a '
      + 'vehicle or two \u2014 and what differs about each. IN THE GENERAL: '
      + 'never a particular client, a named manufacturer or a matter that '
      + 'took place. Do not say which kind there is most of and do not give '
      + 'a proportion.',

      'How a matter is handled over time rather than in one conversation \u2014 '
      + 'what happens first, what waits on paperwork, what the owner is '
      + 'asked for along the way. Do not promise a response time, a '
      + 'callback window or a deadline, do not say how long a matter takes, '
      + 'and do not say what the outcome would be.',

      'What this firm does NOT take on, and where somebody should look '
      + 'instead \u2014 the matters that belong to another kind of lawyer or '
      + 'another state. A short run of named things is allowed here and '
      + 'nowhere else on the page. End on being willing to say so on the '
      + 'first call rather than later. Do not criticise any other firm or '
      + 'lawyer, do not say anyone does anything badly, do not name a bar '
      + 'association or a licence, and do not claim any result.',
    ],

    /* ATLAS, AND THE THIRD ONE IS THE BEST PARAGRAPH ON ANY OF THESE SIX
     * HOME PAGES.
     *
     * Its trade angles are what the words mean, how the year runs, and what
     * to check before ringing. All three re-aim, and the third one re-aims
     * into something a lemon-law site should have had from the start: an
     * owner who gathers their repair orders before the first call has a
     * better call, and nothing on a trade site is that directly useful.
     *
     * THE FIRST IS THE ONE THAT HAD TO BE FENCED HARDEST, and the fence is
     * not the one the trade version needs. On a plumbing site, explaining a
     * word is translation. Here the words themselves are the law's — a
     * buyback, a repair attempt, a cure — and saying what one MEANS is one
     * clause away from saying what the law REQUIRES, which is advice, given
     * by a static page, to somebody whose state and purchase date it does
     * not know.
     *
     *     A GLOSSARY ON A LAW FIRM'S WEBSITE IS NOT A GLOSSARY
     *     ONCE IT STARTS NAMING THRESHOLDS.
     *
     * So it says what a term refers to and refuses every number, every
     * deadline and every judgement about whether anything qualifies.
     *
     * AND THE SECOND DROPS THE WEATHER, obviously. The trade version is
     * about what a year does to the work, read off the town; a firm's year
     * is not shaped that way, so it becomes the points in an ownership
     * where owners tend to start asking — which is a shape of time rather
     * than a schedule, and is not Harbor's "how a matter moves". The guard
     * is the same one Quarry's third angle needed: when people DO call,
     * never when they must. */
    atlas: [
      'The words an owner meets when this comes up, and what each of them '
      + 'refers to in plain language. TRANSLATION ONLY: say what a term '
      + 'means and nothing else. Do not say what the law requires or allows, '
      + 'do not state any number of repair attempts, days, miles or months, '
      + 'do not name a deadline, a time limit or a cut-off, and do not say '
      + 'whether any situation would or would not qualify. Name no statute '
      + 'and no court.',

      'The points in owning a vehicle at which people tend to start asking '
      + 'about this — after a fault keeps coming back, when a lease is '
      + 'drawing to an end, when a vehicle has spent a stretch at the shop. '
      + 'When owners DO ask, never when they must: do not name a deadline, '
      + 'a time limit, a cut-off, a mileage or a number of days, and do not '
      + 'say that anything can wait. Do not predict an outcome.',

      'What an owner can usefully gather or write down before ringing '
      + 'anybody — the paperwork that already exists, the dates, what the '
      + 'shop wrote on each visit, what the vehicle was bought or leased '
      + 'under. End on what is worth having to hand when the call is made. '
      + 'Do not tell anybody to stop having the vehicle repaired, to sign or '
      + 'refuse to sign anything, or to contact a dealer or manufacturer in '
      + 'any particular way. Do not say what any document proves, and do not '
      + 'say what the outcome would be.',
    ],

    /* ORCHARD, AND ALL THREE RE-AIM ALMOST WITHOUT CHANGING.
     *
     * Its trade angles are what it is like while the work happens, why two
     * jobs that sound the same differ, and how to tell it was done
     * properly. A legal matter has a version of each: what the months feel
     * like, why two files that sound identical go different ways, and what
     * a client should be seeing from whoever is handling it.
     *
     * THE SECOND IS THE ONE THAT CHANGES MOST. On a trade site "why two
     * jobs differ" is about access and what is behind the wall, and the
     * fence is against quoting a price. Here it is about the FACTS of a
     * file, and the fence is against predicting an outcome — which is a
     * worse thing to get wrong than a price.
     *
     *     A PARAGRAPH EXPLAINING WHY FILES DIFFER IS ONE SENTENCE FROM
     *     TELLING SOMEBODY THEIRS IS A GOOD ONE.
     *
     * AND THE THIRD CARRIES A FLOOR THE TRADE VERSION DOES NOT NEED. "How
     * to tell it was done properly" on a plumbing site is about a tidy
     * finish; on a law firm's it is one step from telling a reader how to
     * judge their current lawyer, which is both a claim about somebody
     * else and advice nobody here can give. */
    orchard: [
      /* REWRITTEN 28 NOVEMBER, from a built Cleveland page reading
       *
       *     You may wait, send repair orders, and hear little between
       *     updates.
       *
       * THE BRIEF CAME BACK AS A LIST. Its three clauses \u2014 how much is
       * waiting, what they are asked to do, how often they hear anything \u2014
       * returned as three items in that order. The dictation lesson again:
       * a brief that names three things gets three things named back.
       *
       * AND THE "YOU" LANDED ON THE FIRM. This paragraph now opens with
       * the name, the street and the number, so the sentence after it is
       * read as a description of working with THIS FIRM \u2014 you will wait,
       * you will do the paperwork, and they will tell you little. On the
       * firm's own front page. The brief meant the manufacturer, and the
       * months before anybody is instructed.
       *
       *     A PARAGRAPH ABOUT THE READER'S SITUATION, PLACED AFTER A
       *     SENTENCE ABOUT THE BUSINESS, IS READ AS BEING ABOUT THE
       *     BUSINESS UNLESS IT SAYS OTHERWISE.
       *
       * So: the owner named as the subject in the opening words, no
       * second-person address anywhere in this one, and continuous prose
       * rather than stages. "Honest rather than reassuring" is kept \u2014 it
       * is what makes the paragraph worth reading \u2014 but it is honest ABOUT
       * THE CLAIM, which is what it was always meant to be about. */
      'What the months of a matter like this are like for the owner \u2014 the '
      + 'waiting, the paperwork that keeps being asked for, the long gaps '
      + 'with nothing said. NAME THE OWNER AS THE SUBJECT IN THE OPENING '
      + 'WORDS, and write it as one continuous description rather than a '
      + 'list of stages. DO NOT ADDRESS THE READER AS YOU ANYWHERE IN THIS '
      + 'PARAGRAPH: the sentence before it is about this firm, and a second '
      + 'person after it is read as what working with this firm is like, '
      + 'which is not what this paragraph is about. It describes the claim '
      + 'and the manufacturer, not the service. Honest rather than '
      + 'reassuring. Do not say how long a matter takes, do not promise a '
      + 'response time or a callback window, and do not predict an outcome. '
      + 'Name the areas covered once, in the last sentence, without making '
      + 'them the subject.',

      'Why two situations that sound identical on the phone turn out to be '
      + 'different matters \u2014 what was bought and how, what was written '
      + 'down at the time, what the paperwork actually says. Explain what '
      + 'changes the picture, never what it is worth: no sum, no range, no '
      + 'fee, and no saying that one kind of situation is stronger or '
      + 'weaker than another. Do not predict, estimate or hint at any '
      + 'outcome, and do not say whether anything would qualify.',

      'What an owner should be seeing from whoever is handling something '
      + 'like this \u2014 being told what happens next, having their questions '
      + 'answered, knowing what is being asked of them. Written as what to '
      + 'look for, not as what this firm does: do not claim this firm '
      + 'always does any of it, do not say it is better than anyone else, '
      + 'do not criticise any other firm or lawyer, and do not mention a '
      + 'guarantee, a result or a fee arrangement.',
    ],

    /* FORGE — 20 November, the eighth voice, whose rule is ORDER.
     *
     * THE THREE ARE THE TRADE SET'S THREE, TURNED TO A FILE. Forge's
     * trade briefs are the wait before a visit, the order the work is
     * done in, and the decisions a customer has to make. A matter has all
     * three and none of them looks the same: the wait is weeks rather
     * than hours, the order is paperwork rather than pipework, and the
     * decisions are the owner\u2019s to make rather than a tradesman\u2019s to
     * explain.
     *
     * AND THE FENCES ARE THE LEMON-LAW ONES, NOT THE TRADE ONES. On a
     * trade site the fence is against quoting a price; here it is against
     * PREDICTING AN OUTCOME, which is a worse thing to get wrong \u2014 a
     * sentence about what usually happens next is one word from a
     * sentence about what will happen to the reader. */
    forge: [
      'What happens between first making contact and anything formal '
      + 'beginning, in order \u2014 what is worth gathering, what is worth '
      + 'writing down, what is worth keeping hold of. Do not say how long '
      + 'any of it takes, do not promise a response time or a callback '
      + 'window, and do not predict an outcome. Name the areas covered '
      + 'once, in the last sentence, without making them the subject.',

      'The order a matter like this is looked at in and why it is that '
      + 'order \u2014 what gets read before anything is said, what gets '
      + 'checked before anything is sent, what is left until last. '
      + 'Explain why taking it in a different order creates work later. '
      + 'Do not give a sum, a range, a fee or a timescale, do not predict '
      + 'or hint at any outcome, and do not say whether anything would '
      + 'qualify.',

      'The decisions an owner has to make and the point each one arrives '
      + 'at \u2014 what can be settled in a first conversation, what has to '
      + 'wait until somebody has read the paperwork, and what only '
      + 'becomes a question once something is under way. Written as what '
      + 'the reader will be asked, not as what this firm advises: do not '
      + 'recommend any course over another, do not criticise any other '
      + 'firm or lawyer, and do not mention a guarantee, a result or a '
      + 'fee arrangement.',
    ],

    /* LANTERN — 20 November, the ninth voice, whose rule is PLACE.
     *
     * THE HARDEST OF THE NINE TO TURN TO A FILE, and worth saying why
     * rather than quietly writing something vaguer. A trade's places are
     * rooms: under a sink, in a loft, at a meter. A matter has no rooms.
     *
     *     A VOICE ABOUT PLACE, APPLIED TO A TRADE WITH NO PLACES, IS
     *     A VOICE THAT QUIETLY BECOMES NO VOICE AT ALL.
     *
     * So the places here are the ones a lemon-law matter really does have:
     * WHERE THE VEHICLE WAS BOUGHT, where it has been repaired, where the
     * paperwork lives. They are locations a reader can picture and point
     * at, which is the property that makes this voice itself.
     *
     * AND THE FENCES ARE THE LEMON-LAW ONES: no outcome, no sum, no
     * saying whether anything would qualify. */
    lantern: [
      'Where the paperwork for something like this usually turns out to '
      + 'be — the dealership, the service department, the finance company, '
      + 'a folder in a drawer, an email account — and why each of those '
      + 'holds a different part of the story. Do not say what any of it '
      + 'will show, do not predict an outcome, and do not give a sum. Name '
      + 'the areas covered once, in the last sentence, without making them '
      + 'the subject.',

      'The places a vehicle has been that matter later — where it was '
      + 'bought, where it has been taken each time, who looked at it and '
      + 'where that was written down. Explain why the same fault seen in '
      + 'two different places is not the same record. Do not say whether '
      + 'any of it would qualify, do not predict or hint at an outcome, '
      + 'and do not give a sum, a range or a fee.',

      'What an owner can find without leaving the house, and where to look '
      + '— the glovebox, the finance agreement, a service portal, text '
      + 'messages with a service adviser. Written as what tends to exist '
      + 'and where, not as instructions: do not give the reader a '
      + 'checklist, do not tell them to contact anybody, do not promise '
      + 'what will be found, and do not mention a guarantee, a result or a '
      + 'fee arrangement.',
    ],

    /* MERIDIAN — 20 November, the tenth voice, whose rule is CONTRAST.
     *
     * A VOICE BUILT ON COMPARISON IS ONE SENTENCE FROM DISPARAGEMENT ON
     * ANY SITE, and on a law firm's it is one sentence from something
     * worse: a comparison between two matters reads as a prediction about
     * the reader's.
     *
     *     ON A TRADE SITE THE FENCE IS "DO NOT SAY WHICH IS BETTER".
     *     HERE IT IS ALSO "DO NOT SAY WHICH IS STRONGER", WHICH IS THE
     *     SAME SENTENCE ABOUT SOMEBODY'S CASE.
     *
     * So all three contrast SITUATIONS and never outcomes: what this area
     * of law is confused with, a new car against a used one, a fault that
     * comes back against one that does not. */
    meridian: [
      'Which other kinds of legal problem this area is most often confused '
      + 'with, and where the line actually falls \u2014 what belongs here, '
      + 'what belongs elsewhere, and why a situation can look like one and '
      + 'turn out to be the other. Do not say this area or this firm is '
      + 'better or more suitable than any other, do not criticise any other '
      + 'firm or lawyer, do not predict an outcome, and do not say whether '
      + 'anything would qualify. Name the areas covered once, in the last '
      + 'sentence, without making them the subject.',

      'How the picture differs between a vehicle bought new and one bought '
      + 'used \u2014 what paperwork each one tends to come with, who has '
      + 'worked on it before, what is usually written down and what is not. '
      + 'Do not say either is a stronger position, do not predict or hint '
      + 'at an outcome, do not give a sum or a timescale, and do not say '
      + 'whether anything would qualify.',

      'What separates a fault that keeps coming back from one that was '
      + 'dealt with \u2014 how many times it was looked at, whether the '
      + 'same thing was done each time, what was recorded. Written as the '
      + 'difference between the two situations, not as advice: do not say '
      + 'which situation is better, do not tell the reader what theirs is, '
      + 'do not predict an outcome, and do not mention a guarantee, a '
      + 'result or a fee arrangement.',
    ],

    /* KILN — 20 November, the eleventh voice, whose rule is MATERIAL.
     *
     * THE HARDEST TRANSLATION OF THE FOUR SO FAR, and worth saying so. A
     * trade's materials are copper and plaster. A matter has none: its
     * substance is PAPER AND DATA — what is printed, what is signed, what
     * a diagnostic tool recorded, what an app logged.
     *
     *     A VOICE ABOUT WHAT THINGS ARE MADE OF, APPLIED TO A TRADE
     *     WITH NO MATTER, QUIETLY BECOMES NO VOICE AT ALL.
     *
     * So these three are about the physical and digital objects a matter
     * is actually made of — which a reader can hold, open or look up,
     * and which is the property that makes this voice itself. */
    kiln: [
      'What a matter like this is physically made of — the printed order, '
      + 'the signed agreement, the repair invoices, the readings a '
      + 'diagnostic tool stores, the messages in an app. Say what each kind '
      + 'of record is and where it comes from. Do not say what any of it '
      + 'will show, do not predict an outcome, and do not give a sum. Name '
      + 'the areas covered once, in the last sentence, without making them '
      + 'the subject.',

      'How these records behave over time — which are kept and for how '
      + 'long by whom, which are written once and never changed, which '
      + 'exist only until somebody deletes an account. Do not say which '
      + 'kind of record is stronger or more useful, do not say how long '
      + 'anything must be kept, do not predict or hint at an outcome, and '
      + 'do not say whether anything would qualify.',

      'What a matter brings into an owner\u2019s life and takes out of it in '
      + 'practical terms — forms, appointments, phone calls, a vehicle '
      + 'being somewhere else for a while. Written as what is generally '
      + 'involved, not as what this firm does: do not claim this firm '
      + 'handles any of it better than anyone else, do not criticise any '
      + 'other firm or lawyer, do not mention a guarantee, a result or a '
      + 'fee arrangement, and do not say how long anything takes.',
    ],

    /* PENNANT — 20 November, the twelfth voice, whose rule is REPORTED:
     * the page is written from outside the business, the way somebody
     * covering the field would, and the words we, us and our are banned
     * on it.
     *
     * THE EASIEST OF THE FIVE TO TRANSLATE AND THE MOST USEFUL HERE. A
     * law firm's About section written from the outside is the one
     * register that cannot accidentally become a promise — and a promise
     * is the single thing this profile exists to keep off a lemon-law
     * page.
     *
     *     THE VOICE THAT MAY NOT SAY "WE" CANNOT SAY "WE WIN".
     *
     * BUT ITS FIRST BRIEF HAD TO CHANGE SHAPE. The trade version asks
     * when in the YEAR the work gets busy and drives it off weather and
     * season. A matter has no season: what it has is a POSITION IN THE
     * LIFE OF A VEHICLE — inside a warranty, after a number of visits, at
     * the end of a lease. The same property, on a different clock.
     *
     * AND THAT BRIEF IS ONE SENTENCE AWAY FROM A DEADLINE, which is legal
     * advice with a number in it. Forbidden by name below. */
    pennant: [
      'Where these matters tend to sit in the life of a vehicle — how far '
      + 'into ownership or a lease they usually come up, and what tends to '
      + 'have happened by then. Written as an account of the field, not as '
      + 'advice: do not state any time limit or deadline, do not say when '
      + 'somebody should act, do not say how many repair attempts matter, '
      + 'do not predict or hint at an outcome, and do not mention a '
      + 'guarantee, a result or a fee arrangement. Name the areas covered '
      + 'once, in the last sentence, without making them the subject.',

      'Which other people and organisations typically end up involved in a '
      + 'matter like this, and at what point — a dealership service '
      + 'department, a manufacturer’s representative, an independent '
      + 'mechanic, a finance company. Say who is told and who keeps the '
      + 'records. Do not say any of them is on anybody’s side, do not '
      + 'criticise any of them, do not recommend anybody, do not say what '
      + 'any of them will do, and do not predict or hint at an outcome.',

      'What has changed in this field over the last couple of decades — '
      + 'how vehicles record their own faults, how service visits are '
      + 'logged, what an owner can now look up for themselves. Written as '
      + 'an account of the field: do not mention this firm at all in this '
      + 'paragraph, do not claim anything about its experience or '
      + 'resources, do not say owners are better or worse off than they '
      + 'were, do not predict or hint at an outcome, and do not mention a '
      + 'guarantee, a result or a fee arrangement.',
    ],

    /* CASCADE — 20 November, the thirteenth voice, whose rule is
     * SEQUENCE: each paragraph follows from the one before, and the page
     * is a chain rather than a list.
     *
     * THE HARDEST FENCE OF THE SIX, AND IT IS WORTH NAMING. A chain of
     * consequences, on a lemon-law site, is one link away from predicting
     * an outcome — "this leads to that, which leads to your refund" is
     * exactly the shape this voice produces if nothing stops it, and it
     * is the single thing this profile exists to keep off the page.
     *
     *     A VOICE ABOUT WHAT FOLLOWS FROM WHAT, POINTED AT A LEGAL
     *     MATTER, WILL FOLLOW IT ALL THE WAY TO THE VERDICT UNLESS
     *     TOLD WHERE TO STOP.
     *
     * So all three briefs below chain only through things that are
     * RECORDED — a visit, a form, a letter, a log — and every one of
     * them stops short of saying what any of it means or where it ends. */
    cascade: [
      'How one visit to a workshop tends to lead to the next in a matter '
      + 'like this — what gets written down at each one, and what that '
      + 'makes possible later. Written as an account of how the paperwork '
      + 'accumulates, not of where it leads: do not predict or hint at an '
      + 'outcome, do not say how many visits matter, do not state any '
      + 'time limit or deadline, do not say whether anything would '
      + 'qualify, and do not mention a sum, a guarantee or a fee '
      + 'arrangement. Name the areas covered once, in the last sentence, '
      + 'without making them the subject.',

      'What one record turns up that points at another — an invoice '
      + 'naming a part, a log entry naming a fault code, a letter naming '
      + 'a date — and how one is found by reading the other. Do not say '
      + 'what any of it proves, do not say this firm finds things others '
      + 'miss, do not criticise any other firm, lawyer, dealership or '
      + 'manufacturer, do not predict or hint at an outcome, and do not '
      + 'mention a sum or a fee arrangement.',

      'What generally happens after a matter like this is concluded, in '
      + 'practical terms only — what paperwork an owner is left holding, '
      + 'what stops arriving in the post, what a vehicle\u2019s own record '
      + 'now contains. Do not say how any matter concludes, do not '
      + 'describe any result, do not say what an owner receives, do not '
      + 'say anybody is satisfied or relieved, and do not mention a sum, '
      + 'a guarantee or a fee arrangement.',
    ],

    /* COMPASS — 20 November, the fourteenth voice, whose rule is
     * BOUNDED: every claim is given its edge, and each section names one
     * thing the work does not cover.
     *
     * THE BEST FIT OF THE SEVEN SO FAR, AND IT IS WORTH SAYING WHY. Every
     * other voice has had to be fenced away from promising an outcome.
     * This one is MADE of limits: a page whose rule is to say where the
     * work stops cannot easily drift into saying where it ends up.
     *
     *     THE VOICE THAT NAMES WHAT IT DOES NOT COVER IS ALREADY
     *     POINTED AWAY FROM THE VERDICT.
     *
     * THE ONE NEW RISK IS THE OPPOSITE ONE: a limit stated about a legal
     * matter reads as advice about whether somebody has a case. So all
     * three briefs below bound the FIRM\u2019S WORK — which matters it
     * takes, how far it travels, what it hands on — and never the
     * matter itself. */
    compass: [
      'Where this firm\u2019s work begins and ends in a matter like this — '
      + 'which stages it handles, and what sits outside that with a '
      + 'dealership, a manufacturer or an owner. Written as a description '
      + 'of the work, not of anybody\u2019s position: do not say whether any '
      + 'matter would qualify, do not predict or hint at an outcome, do '
      + 'not say what any manufacturer or dealership will do, and do not '
      + 'mention a sum, a guarantee or a fee arrangement. Name the areas '
      + 'covered once, in the last sentence, without making them the '
      + 'subject.',

      'How far the firm works from its own offices and what decides that — '
      + 'where a vehicle is, where it was bought, where an owner lives. Do '
      + 'not say the firm covers everywhere or any distance, do not '
      + 'promise to act in a place that was not listed, do not state a '
      + 'mileage or a travelling charge, and do not say how quickly '
      + 'anything happens.',

      'What falls outside this kind of matter and belongs to a different '
      + 'kind of lawyer or a different process altogether. Written as '
      + 'where this work ends, not as what anybody else is like: do not '
      + 'criticise or praise any other firm or lawyer, do not recommend '
      + 'anybody by name, do not say this firm could take it on if it '
      + 'wanted to, do not predict or hint at an outcome, and do not '
      + 'mention a sum or a fee arrangement.',
    ],

    /* LATTICE — 20 November, the fifteenth voice, whose rule is WOVEN:
     * no general statement may stand on its own, and every paragraph has
     * to name a specific thing.
     *
     * ⚠ THE HARDEST TRANSLATION SINCE KILN, AND FOR THE SAME REASON. A
     * trade's particulars are a compression fitting and a cupboard
     * floor. A legal matter has no such objects — and the obvious
     * substitutes, the ones a model reaches for first, are exactly the
     * particulars this profile forbids: a named client, a sum awarded,
     * a case that went a certain way.
     *
     *     A VOICE THAT DEMANDS PARTICULARS, POINTED AT A LAW FIRM,
     *     WILL INVENT A CLIENT BY THE SECOND PARAGRAPH UNLESS THE
     *     PARTICULARS IT IS ALLOWED ARE NAMED FOR IT.
     *
     * So all three briefs below name the class of particular up front —
     * documents, forms, places, objects in a vehicle — and every one of
     * them forbids the invented client and the named result by name. */
    lattice: [
      'What a matter like this is made of as physical things — the window '
      + 'sticker, the printed order, the service invoice, the dashboard '
      + 'warning, the letter in the post. Name real documents and real '
      + 'objects, but write it as prose rather than a list: no more than '
      + 'four or five named in the whole paragraph. Never invent a '
      + 'client, a name, a vehicle, a date, a sum or a past matter. Do '
      + 'not predict or hint at an outcome, do not say whether anything '
      + 'would qualify, and do not mention a guarantee or a fee '
      + 'arrangement. Name the areas covered once, in the last sentence, '
      + 'without making them the subject.',

      'What an owner actually does, in physical terms, while a matter '
      + 'like this is going on — the folder that fills up, the '
      + 'photographs taken on a phone, the appointment that has to be '
      + 'kept, the car left somewhere. Written as what is involved, not '
      + 'as what anybody receives: never invent a client or a past '
      + 'matter, do not predict or hint at an outcome, do not say how '
      + 'long anything takes, and do not mention a sum, a guarantee or a '
      + 'fee arrangement.',

      'Where the paperwork in a matter like this physically comes from — '
      + 'which office, which department, which system prints it, who '
      + 'holds the original. Written as where things come from, not as '
      + 'what they show: never invent a client, a name or a past matter, '
      + 'do not say what any record proves, do not criticise or praise '
      + 'any dealership, manufacturer, firm or lawyer, do not predict or '
      + 'hint at an outcome, and do not mention a sum or a fee '
      + 'arrangement.',
    ],

    /* TIDELINE — 20 November, the sixteenth voice, whose rule is
     * THRESHOLDS: the point at which one answer becomes another.
     *
     * ⚠ THE MOST DANGEROUS AXIS IN THE SET WHEN POINTED AT A LAW FIRM,
     * and the fence has to be absolute rather than careful. A page about
     * where one answer becomes another, written about a legal matter,
     * IS the question "do I have a case" with better manners.
     *
     *     ON A TRADE SITE A THRESHOLD IS A JUDGEMENT ABOUT A BOILER.
     *     HERE IT WOULD BE A JUDGEMENT ABOUT SOMEBODY'S POSITION,
     *     MADE BY A WEB PAGE, ABOUT A MATTER NOBODY HAS READ.
     *
     * So every threshold below is about the FIRM'S OWN PROCESS — when a
     * call becomes a file, when a letter becomes a longer piece of work,
     * what gets gathered first — and never about the merits of
     * anything. Every one of them forbids the deadline and the
     * qualification by name. */
    tideline: [
      'At what point a conversation with this firm becomes a matter it '
      + 'opens a file on, in administrative terms only \u2014 what is taken '
      + 'down, what is checked, what is confirmed back. Do not say '
      + 'whether any matter would qualify, do not state any time limit or '
      + 'deadline, do not predict or hint at an outcome, do not say what '
      + 'any manufacturer or dealership will do, and do not mention a sum, '
      + 'a guarantee or a fee arrangement. Name the areas covered once, in '
      + 'the last sentence, without making them the subject.',

      'What tends to decide whether something is handled with a letter or '
      + 'turns into a longer piece of work \u2014 how much there is to read, '
      + 'how many people have to be written to, how far apart the records '
      + 'are. Written as a description of the work, never of anybody\u2019s '
      + 'position: do not say whether any matter would qualify, do not '
      + 'predict or hint at an outcome, do not say how long anything '
      + 'takes, and do not mention a sum or a fee arrangement.',

      'What this firm looks for first when a matter is new and what can '
      + 'follow later \u2014 purely as an order of work, not as a race. Do '
      + 'not state any time limit or deadline, do not say anything is '
      + 'urgent or that waiting costs anything, do not use the words '
      + 'urgent, emergency or immediately, do not predict or hint at an '
      + 'outcome, and do not mention a sum, a guarantee or a fee '
      + 'arrangement.',
    ],

    /* GRANARY — 20 November, the seventeenth voice, whose rule is
     * PROPORTION: how a job divides up, given in words rather than
     * figures.
     *
     * ⚠ THE DIVISION THAT WORKS ON A TRADE SITE IS THE ONE THAT MUST
     * NOT BE DRAWN HERE. "Which part of the job the money goes on" is
     * the most useful of the three trade briefs and, pointed at a legal
     * matter, it is a fee discussion — which this profile has forbidden
     * since the day it was written.
     *
     *     A VOICE ABOUT SHARES, ON A LAW FIRM'S SITE, DIVIDES EITHER
     *     THE MONEY OR THE ODDS. BOTH ARE OFF LIMITS.
     *
     * So all three below divide the WORK, in hours nobody counts: what
     * most of the reading is, what most of the waiting is, what most of
     * the writing is. Not one of them divides a result or a fee. */
    granary: [
      'Which part of a matter like this is most of the reading \u2014 the '
      + 'service history, the correspondence, the manufacturer\u2019s own '
      + 'documents. Give the shares in words rather than numbers: do not '
      + 'state any number of pages, hours or days, do not predict or hint '
      + 'at an outcome, do not say whether anything would qualify, and do '
      + 'not mention a sum, a guarantee or a fee arrangement. Name the '
      + 'areas covered once, in the last sentence, without making them the '
      + 'subject.',

      'Which part of a matter like this is mostly waiting, and what is '
      + 'being waited for \u2014 a record to arrive, a reply to come back, a '
      + 'date to be offered. Written as a description of the work, not as '
      + 'a complaint about anybody: do not criticise any dealership, '
      + 'manufacturer, firm or court, do not say how long anything takes, '
      + 'do not predict or hint at an outcome, and do not mention a sum or '
      + 'a fee arrangement.',

      'Which part of the work is the writing, and what most of it is \u2014 '
      + 'letters, schedules, summaries of what the records show. Give the '
      + 'shares in words rather than numbers: do not say what any of it '
      + 'will achieve, do not predict or hint at an outcome, do not say '
      + 'whether anything would qualify, and do not mention a sum, a '
      + 'guarantee or a fee arrangement.',
    ],

    /* EMBER — 20 November, the eighteenth voice, whose rule is HONEST
     * UNCERTAINTY: name the unknown, say what would settle it, say what
     * is true anyway.
     *
     * ⚠ THE ONE VOICE WHOSE AXIS IS SAFER HERE THAN ON A TRADE SITE,
     * which is the opposite of every other translation in this file. A
     * law firm genuinely cannot know how a matter will go, and saying
     * so is not a hedge — it is the only accurate thing available.
     *
     *     EVERY OTHER VOICE HAS HAD TO BE FENCED AWAY FROM PREDICTING
     *     AN OUTCOME. THIS ONE IS BUILT OUT OF NOT PREDICTING ONE.
     *
     * THE RISK IS THE OPPOSITE ONE: a page of nothing but "it depends"
     * tells a reader less than a confident page would and feels more
     * virtuous doing it. So all three briefs name a SPECIFIC unknown and
     * require the part that is known regardless. */
    ember: [
      'What cannot be known about a matter like this until the records '
      + 'have been read, and what is known before that \u2014 name the '
      + 'specific thing that is open, say what would settle it, and say '
      + 'what holds true whatever it turns out to be. Never write that '
      + 'every case is different and stop there. Do not predict or hint '
      + 'at an outcome, do not say whether anything would qualify, do '
      + 'not state any time limit or deadline, and do not mention a sum, '
      + 'a guarantee or a fee arrangement. Name the areas covered once, '
      + 'in the last sentence, without making them the subject.',

      'Two matters that look the same from the outside and turn out to '
      + 'involve different work \u2014 not two things an owner confuses, but '
      + 'two that genuinely cannot be told apart until the paperwork has '
      + 'been read. Say what finally distinguishes them as WORK, never '
      + 'as merits: do not say which is stronger, which is more common, '
      + 'or which anybody would rather have, do not predict or hint at '
      + 'an outcome, and do not mention a sum or a fee arrangement.',

      'Something that is often assumed about this kind of matter and '
      + 'turns out not to hold \u2014 an expectation about the process, the '
      + 'paperwork or who does what. Written as a fact about how the '
      + 'work goes, not as a claim about this firm: do not say this firm '
      + 'knows better or is more thorough than anybody else, do not '
      + 'criticise any other firm, lawyer, dealership or manufacturer, '
      + 'do not predict or hint at an outcome, and do not mention a sum, '
      + 'a guarantee or a fee arrangement.',
    ],

    /* THICKET — 21 November, the nineteenth voice, whose rule is
     * SORTING: name three or more kinds and say what puts a matter in
     * one rather than another.
     *
     * ⚠ THE AXIS NEEDS THE HEAVIEST FENCE IT HAS HAD ON THIS
     * PROFILE. Sorting matters into kinds, on a law firm's site, is one
     * short step from sorting them into the ones worth bringing and the
     * ones that are not — which is an opinion on a stranger's case,
     * given before anybody has read a document.
     *
     *     A TAXONOMY OF MATTERS IS A TRIAGE UNLESS IT IS TOLD NOT TO
     *     BE.
     *
     * So every brief below sorts by the WORK, never by the prospects,
     * and says so in its own words rather than relying on the shared
     * no-outcome rule to cover it. */
    thicket: [
      'One phrase owners use that actually covers three or more '
      + 'different kinds of work for a firm, and what puts a given '
      + 'matter in one of them rather than another. Sort them by the '
      + 'WORK INVOLVED only — what has to be gathered, read or filed '
      + '— never by how strong, how likely or how worthwhile a matter '
      + 'is. Do not predict or hint at an outcome, do not say whether '
      + 'anything would qualify, do not rank them by cost, and do not '
      + 'mention a sum, a guarantee or a fee arrangement. Name the '
      + 'areas covered once, in the last sentence, without making them '
      + 'the subject.',

      'The order things get established in on a matter like this — '
      + 'what is confirmed first because the paperwork is quickest to '
      + 'read, and what is left until later because it has to be '
      + 'requested from somebody else. This is about the order of the '
      + 'WORK: do not write about matters the firm does not take on, do '
      + 'not say what any step would show, do not state any time limit '
      + 'or deadline, do not estimate how long anything takes, and do '
      + 'not mention a sum or a fee arrangement.',

      'Two or more things owners ask about under different names that '
      + 'turn out to be the same piece of work, and one that sounds '
      + 'like a single matter and is really two. Say what makes them '
      + 'the same or separate as work. Do not say anyone is using the '
      + 'wrong word, do not criticise any other firm, lawyer, '
      + 'dealership or manufacturer, do not predict or hint at an '
      + 'outcome, and do not mention a sum, a guarantee or a fee '
      + 'arrangement.',
    ],

    /* SPINDLE — 21 November, the twentieth and last voice, whose rule
     * is INVARIANCE: what is done the same way on every matter of this
     * kind.
     *
     * ⚠ ON A TRADE SITE THE ROUTINE IS THE SELLING POINT. On this
     * profile it is nearly the opposite: a firm describing what it
     * always does is one step from describing what always HAPPENS, and
     * the second is a prediction about a stranger's matter.
     *
     *     "WE ALWAYS DO X" IS A ROUTINE. "X ALWAYS SHOWS Y" IS A
     *     FORECAST WEARING A ROUTINE'S CLOTHES.
     *
     * So every brief below is about the firm's own steps and is told,
     * in its own words, not to say what any step reveals or leads to.
     * The shared no-outcome rule is not relied on. */
    spindle: [
      'What is asked for or gathered at the start of every matter of '
      + 'this kind whatever the matter turns out to involve, and what '
      + 'each of those documents or details is for. Describe the step, '
      + 'never what it would show: do not say what any document '
      + 'proves, do not predict or hint at an outcome, do not say '
      + 'whether anything would qualify, do not state any time limit '
      + 'or deadline, and do not mention a sum, a guarantee or a fee '
      + 'arrangement. Name the areas covered once, in the last '
      + 'sentence, without making them the subject.',

      'One check that is made on every matter of this kind even when it '
      + 'is plainly not needed, and the reason it is still made. It '
      + 'must be something that recurs across matters, not a stage '
      + 'within one. Do not say this firm is more thorough than anybody '
      + 'else, do not criticise any other firm, lawyer, dealership or '
      + 'manufacturer, do not describe what happens if it is skipped, '
      + 'do not predict or hint at an outcome, and do not mention a '
      + 'sum, a guarantee or a fee arrangement.',

      'What is always done before a matter of this kind is closed on '
      + 'the firm\u2019s side \u2014 what is confirmed in writing, what is '
      + 'returned, what the owner is told. Name the specific steps '
      + 'rather than saying the matter is wrapped up properly. Do not '
      + 'describe any result, do not predict or hint at an outcome, do '
      + 'not promise how long anything takes, and do not mention a sum, '
      + 'a guarantee or a fee arrangement.',
    ],
  },

  /* THE ABOUT HEADING, ALSO PER VOICE, AND FOR THE SAME REASON AS THE THREE
   * PARAGRAPHS.
   *
   * A SINGLE STRING HERE WOULD HAVE BEEN THE EASY VERSION AND WOULD HAVE
   * FLATTENED THE FIVE LAYOUTS INTO ONE. Beacon's heading rule and Anvil's
   * differ on purpose — one demands the trade and the town, the other a verb
   * and the town — and a lemon-law site would have lost that difference
   * while gaining nothing.
   *
   * EACH ONE BELOW IS ITS OWN VOICE'S RULE, RE-AIMED. Ledger's is the
   * exception: its shared version dictates the sentence it wants — "a
   * heading that says you are a local <trade> company in <city, state>" —
   * and gets it back with capitals. That is a known fault recorded in
   * prompt.js and this is not the place to fix it in general, but a firm is
   * not a "<trade> company", so Ledger's had to be rewritten here anyway and
   * is written as a property rather than a sentence.
   *
   * AND ALL FIVE CARRY THE SAME FLOOR: no claim about results. A heading is
   * the one line a skimmer reads, which makes it the worst place on the page
   * for a promise. */
  aboutHeading: {
    ledger: 'a heading for this section. It MUST say what kind of law this '
      + 'firm practises and MUST name the town and state. It MUST NOT begin '
      + 'with We, Your, Our or About, must not be the business name on its '
      + 'own, and must not claim anything about an outcome',

    beacon: 'a heading for this section. It MUST name the kind of law '
      + 'practised and the town. It MUST NOT begin with the words We, Your '
      + 'or About, must not be the business name on its own, and must not '
      + 'claim anything about an outcome',

    anvil: 'a heading for this section. It MUST contain a verb describing '
      + 'what the firm does, and it MUST name the town. It MUST NOT begin '
      + 'with We, Your, Our or About, must not be the business name on its '
      + 'own, and must not claim anything about an outcome',

    /* QUARRY'S IS THE EXACT OPPOSITE OF ANVIL'S, which is the point: Anvil's
     * heading must contain a verb and this one must not. Told anything
     * vaguer the four layouts produce the same heading with the nouns
     * shuffled, which is what happened to Ledger and Beacon on 30 October. */
    quarry: 'a heading for this section. It MUST name the town and it MUST '
      + 'be five words or fewer. It MUST NOT contain a verb, so it is a '
      + 'phrase rather than a statement. It MUST NOT begin with We, Your, '
      + 'Our or About, must not be the business name on its own, and must '
      + 'not claim anything about an outcome',

    /* HARBOR REQUIRES THE WORD BEACON AND ANVIL FORBID. Those two ban
     * "Your"; this one demands it, because a heading addressed to the
     * reader is the fifth available shape and suits a voice whose whole
     * rule is to answer rather than announce. */
    harbor: 'a heading for this section. It MUST address the reader '
      + 'directly, using the word your, and it MUST name the town. It MUST '
      + 'NOT begin with We, Our or About, must not be the business name on '
      + 'its own, must not be a question, and must not claim anything about '
      + 'an outcome',

    /* ATLAS FIXES THE FIRST WORD, WHICH IS THE ONE SLOT THE OTHER FIVE
     * LEAVE OPEN. Quarry's forbids a verb, Anvil's demands one, Harbor's
     * demands the word "your"; none of them says where the place goes.
     * Atlas's About heading is set in tracked capitals, ranged right, in a
     * margin beside its own text, and a label in that position beginning
     * with the town reads as an index entry — which is what the layout is. */
    atlas: 'a heading for this section. It MUST BEGIN with the name of the '
      + 'town, and it MUST also name the kind of law practised. It MUST NOT '
      + 'begin with We, Our, About, You or Your, must not be the business '
      + 'name on its own, must not be a question, and must not claim '
      + 'anything about an outcome',

    /* ORCHARD DEMANDS THE FIRST PERSON, WHICH THREE OF THE OTHERS FORBID.
     * Beacon, Anvil and Atlas all ban "We"; Harbor demands "your". This is
     * the one position left, and it is the only one that suits a voice
     * whose rule is to sound like the person answering the phone — a
     * heading in the third person over three paragraphs of "we" is two
     * people talking. Ledger's known-bad output is banned by name. */
    orchard: 'a heading for this section. It MUST speak as the firm, using '
      + 'the word we or us, and it MUST name the town. It MUST NOT begin '
      + 'with the words We are, must not be the words About us, must not be '
      + 'the business name on its own, must not be a question, and must not '
      + 'claim anything about an outcome',

    /* FORGE NAMES A POINT IN TIME, which is the one position none of the
     * seven above takes. Three legislate the pronoun, two the presence of
     * a verb, one the first word, one the identity of the speaker.
     *
     * AND THE DICTATION IS BANNED BY NAME, as everywhere else in this
     * table: the obvious bad output is the brief with capitals. */
    forge: 'a heading for this section. It MUST name a point in time '
      + 'within a matter \u2014 before, while, after, or the moment '
      + 'something happens \u2014 and it MUST name the town. It MUST NOT '
      + 'begin with the words Before we or When we, must not contain the '
      + 'words we or us at all, must not be the business name on its own, '
      + 'must not be a question, and must not claim anything about an '
      + 'outcome',

    /* LANTERN NAMES A PLACE, AND ON A LEMON-LAW SITE THE PLACES ARE NOT
     * ROOMS. A dealership, a service department, a glovebox, a finance
     * file: somewhere a reader can picture. It is the pair with Forge's
     * when, which is why it has to forbid a time. */
    lantern: 'a heading for this section. It MUST name a place connected '
      + 'to buying or servicing a vehicle \u2014 a forecourt, a service '
      + 'department, a finance office, a glovebox \u2014 and it MUST name '
      + 'the town. It MUST NOT begin with the words In, At, Under or '
      + 'Behind, must not be the business name on its own, must not be a '
      + 'question, must not name a time or a moment, and must not claim '
      + 'anything about an outcome',

    /* MERIDIAN NAMES TWO THINGS, because a contrast needs two. The floor
     * this version adds to the trade one: neither of the two may be
     * called the stronger, which on a law firm's site is a claim about
     * somebody's case rather than a preference about a job. */
    meridian: 'a heading for this section. It MUST name TWO different '
      + 'things this firm deals with, and it MUST name the town. It MUST '
      + 'NOT be two bare nouns joined by and with nothing else in it, must '
      + 'not contain the words we or us, must not be the business name on '
      + 'its own, must not be a question, must not say that either of the '
      + 'two is better or stronger than the other, and must not claim '
      + 'anything about an outcome',

    /* KILN NAMES ONE MATERIAL, and on a lemon-law site the materials are
     * records rather than metals — a printed order, a signed agreement,
     * a service invoice. Exactly one, which is what keeps it clear of
     * Meridian's two. */
    kiln: 'a heading for this section. It MUST name exactly one kind of '
      + 'record or document — an order, an agreement, an invoice, a report '
      + '— and it MUST name the town. It MUST NOT name two, must not '
      + 'contain the words we or us, must not be the business name on its '
      + 'own, must not be a question, must not say the record is good, bad '
      + 'or strong, and must not claim anything about an outcome',

    /* PENNANT IS A HEADLINE, and the floor this profile adds to it is the
     * one every row here adds: nothing about an outcome. That matters
     * more in headline style than in any of the eleven other shapes,
     * because dropping the articles is exactly what turns a sentence into
     * a verdict — three words in the present tense with no "a" in front
     * of them reads as a finding rather than as a topic.
     *
     *     THE SHAPE THAT MAKES A HEADING SOUND LIKE NEWS IS THE SHAPE
     *     THAT MAKES A CLAIM SOUND LIKE A FACT.
     *
     * So this row keeps the trade version's grammar and spends its extra
     * sentence entirely on what the headline may not assert. */
    pennant: 'a heading for this section, written in newspaper headline '
      + 'style. It MUST state a situation rather than name a topic, MUST '
      + 'name the town, MUST use the present tense, and MUST NOT contain '
      + 'the words a, an or the. It MUST NOT be a list of practice areas '
      + 'with the articles removed, must not contain the words we or us, '
      + 'must not be the business name on its own, must not be a question, '
      + 'and must not claim or hint at anything about an outcome, a '
      + 'result, a sum of money or what any manufacturer or dealership '
      + 'will do',

    /* CASCADE IS TWO CLAUSES, AND ON THIS PROFILE THE SECOND ONE IS THE
     * DANGER. A heading whose whole shape is "this, then that" will
     * finish the sentence with an outcome unless the outcome is
     * forbidden by name — which is what the long tail of this brief is
     * doing, and why it is longer than the trade version.
     *
     * BOTH CLAUSES MUST BE THINGS THAT HAPPEN, NOT THINGS THAT RESULT.
     * That is the line, and it is the only one that holds. */
    cascade: 'a heading for this section, written as TWO CLAUSES JOINED '
      + 'BY A COMMA, where the second follows from the first. Each clause '
      + 'MUST have a verb in it, and it MUST name the town. Both clauses '
      + 'must describe something that happens or is done, never something '
      + 'that is won, recovered, awarded or decided. It MUST NOT be two '
      + 'nouns joined by a comma with nothing happening between them, '
      + 'must not be joined by and, or, but or so, must not contain the '
      + 'words we or us, must not be the business name on its own, must '
      + 'not be a question, and must not claim or hint at anything about '
      + 'an outcome, a result or a sum of money',

    /* ⚠ COMPASS IS THE ONLY HEADING IN THE SET THAT MUST BE A QUESTION,
     * and on a law firm's site that is the shape most likely to go
     * wrong. "Do I have a case?" is a question a customer really asks
     * and the one thing this page may not answer, so the brief forbids
     * the whole family by name rather than trusting the general floor.
     *
     *     THE SHAPE THAT INVITES THE READER IN IS THE SHAPE THAT
     *     INVITES THE ANSWER THEY WANT.
     *
     * A question about the WORK is fine. A question about their
     * POSITION is not, and nothing else distinguishes the two. */
    compass: 'a heading for this section, written as A DIRECT QUESTION '
      + 'ending in a question mark \u2014 a question about how this firm '
      + 'works or what it handles, never about the reader\u2019s own '
      + 'position. It MUST name the town. It MUST NOT ask whether the '
      + 'reader has a case, is entitled to anything, qualifies, can '
      + 'claim, should sue or will receive anything. It must not be a '
      + 'question whose answer is obviously yes, must not ask whether the '
      + 'reader is looking for, needs, wants or is searching for '
      + 'anything, must not contain the words we or us, must not be the '
      + 'business name with a question mark after it, must not be longer '
      + 'than twelve words, and must not claim or hint at anything about '
      + 'an outcome, a result or a sum of money',

    /* LATTICE BEGINS WITH A PREPOSITION, and on this profile the thing
     * following it has to be a document or a place rather than a stage
     * of a case. "After the third repair attempt" begins with a
     * preposition and states a legal threshold, which is the one thing
     * a heading here may not do.
     *
     *     THE GRAMMAR DRAGS IN A PARTICULAR. THIS ROW DECIDES WHICH
     *     PARTICULARS ARE ALLOWED TO BE DRAGGED. */
    lattice: 'a heading for this section that MUST BEGIN WITH A '
      + 'PREPOSITION \u2014 a word like under, behind, between, after, '
      + 'without, along or past \u2014 followed by a document, an object or '
      + 'a place, never by a stage of a case or a number of anything. It '
      + 'MUST name the town, but the town MUST NOT be the first thing '
      + 'after the preposition. It MUST NOT begin with in or at, must '
      + 'not contain the words we or us, must not be the business name '
      + 'on its own, must not be a question, must not be longer than ten '
      + 'words, must not state any threshold, deadline or number of '
      + 'repair attempts, and must not claim or hint at anything about '
      + 'an outcome, a result or a sum of money',

    /* ⚠ TIDELINE ENDS WITH THE TOWN, which is Atlas's rule mirrored,
     * and on this profile the danger is the words immediately BEFORE
     * it. "When a repair becomes a refund in Chicago" obeys the shape
     * perfectly and is a promise. So the long tail of this brief is
     * spent entirely on what may not be the thing arriving at the
     * town. */
    tideline: 'a heading for this section that MUST END WITH THE NAME OF '
      + 'THE TOWN, with no word after it of any kind, not even a state, '
      + 'an abbreviation or a full stop. It MUST be at least four words '
      + 'long. It MUST NOT begin with the town, must not contain the '
      + 'words we or us, must not be the business name with a place '
      + 'after it, must not be a question, must not be longer than ten '
      + 'words, must not name a refund, a buyback, a replacement, a '
      + 'settlement or a sum of money, must not state any threshold, '
      + 'deadline or number of repair attempts, and must not claim or '
      + 'hint at anything about an outcome',

    /* ⚠ GRANARY NEEDS A NUMBER, AND ON THIS PROFILE ALMOST EVERY
     * NUMBER IS FORBIDDEN. Years in practice, cases won, clients
     * helped, repair attempts, days remaining — all of them fit the
     * shape and none of them may appear. What is left is counting the
     * WORK: kinds of record, stages of a process, places a document
     * comes from.
     *
     *     THE SHAPE ASKS FOR A COUNT. THIS ROW DECIDES WHAT MAY BE
     *     COUNTED, AND THE LIST IS SHORT. */
    granary: 'a heading for this section that MUST CONTAIN A NUMBER '
      + 'WRITTEN AS A WORD \u2014 two, three, four, half, both \u2014 and the '
      + 'number MUST count kinds of record, stages of the work, or '
      + 'places a document comes from. It MUST name the town. It MUST '
      + 'NOT use a digit. The number MUST NOT count years, clients, '
      + 'matters, results, staff, repair attempts, days, deadlines or '
      + 'sums of money. It must not contain the words we or us, must '
      + 'not be the business name on its own, must not be a question, '
      + 'must not be longer than nine words, and must not claim or hint '
      + 'at anything about an outcome, a result or a sum of money',

    /* EMBER IS PASSIVE, which on this profile removes the commonest
     * way a heading goes wrong here: the passive has no actor, so it
     * cannot say what the firm will do or what anybody will get. The
     * fence left to add is the thing being done — it has to be a piece
     * of work, never a result. */
    ember: 'a heading for this section that MUST BE IN THE PASSIVE VOICE '
      + '\u2014 something being done, read, gathered or checked, with no '
      + 'person doing it named. It MUST name the town. The thing being '
      + 'done MUST be a piece of work, never a refund, a buyback, a '
      + 'replacement, a settlement or a sum of money. It MUST NOT '
      + 'contain the words we or us, must not be the business name on '
      + 'its own, must not be a question, must not use the word by, '
      + 'must not be longer than ten words, and must not claim or hint '
      + 'at anything about an outcome',

    /* THICKET IS A COLON, a group before it and what sorts the group
     * after it. The fence here is the same one its briefs carry: the
     * half after the colon must sort by work, because a heading that
     * sorts by prospects is a verdict in nine words. */
    thicket: 'a heading for this section that MUST CONTAIN A COLON, '
      + 'with a kind of matter or a group of them named before it and '
      + 'what separates or sorts that group named after it. It MUST '
      + 'name the town on one side of the colon or the other. What '
      + 'sorts them MUST be a difference in the WORK — what has to be '
      + 'read, gathered or filed — never how strong, how likely or how '
      + 'valuable a matter is. Both halves must be able to stand on '
      + 'their own. It MUST NOT be a question, must not be two full '
      + 'sentences, must not use a comma to join two clauses, must not '
      + 'be the business name on its own, must not be longer than '
      + 'eleven words, and must not claim or hint at anything about an '
      + 'outcome',

    /* SPINDLE BEGINS WITH AN -ING WORD, which on this profile is a
     * useful accident: a gerund naming the FIRM'S work cannot easily
     * become a claim about a result, because the subject of the
     * sentence is the doing and not the getting. The fence to add is
     * the obvious one — the -ing word must be a piece of work, not a
     * winning or a recovering. */
    spindle: 'a heading for this section that MUST BEGIN WITH AN -ING '
      + 'WORD naming the work itself, as the very first word. That word '
      + 'MUST describe something the firm does — reading, gathering, '
      + 'filing, checking and the like — and MUST NOT be winning, '
      + 'recovering, claiming, suing or any other word naming a result. '
      + 'It MUST name the town. It MUST NOT begin with a preposition, '
      + 'must not be a question, must not contain the words we or us, '
      + 'must not be the business name on its own, must not be longer '
      + 'than ten words, and must not claim or hint at anything about '
      + 'an outcome',
  },
};

const PROFILES = [TRADE, LEMON_LAW];

/** `  Lemon Law  ` -> `lemon law`. The same normalising tradeDir() does. */
function normalise(trade) {
  return String(trade == null ? '' : trade).trim().toLowerCase();
}

/**
 * The profile for a trade string, never undefined.
 *
 * FALLS BACK RATHER THAN THROWS, like structureFor(). An industry nobody has
 * written a profile for is a trade, which is right six times out of seven and
 * is in any case the behaviour every site had before this file existed.
 * Refusing to build a paid-for site over an unrecognised trade name would be
 * the worse failure by a wide margin.
 */
function industryFor(trade) {
  const want = normalise(trade);

  if (!want) return TRADE;

  return PROFILES.find(p => p.match.includes(want)) || TRADE;
}

/**
 * The six stances, with this industry's briefs where it has them.
 *
 * THE IDS ARE INVARIANT AND THE ORDER IS INVARIANT. stanceFor() is a modulo
 * over this list and the id is stored on every built page, so a profile that
 * added, dropped or reordered one would re-point the stance of every page of
 * every site on the next rebuild.
 */
function stancesFor(stances, industry) {
  const over = (industry && industry.stances) || {};

  return stances.map(s => (over[s.id] ? { ...s, brief: over[s.id] } : s));
}

/**
 * The five sections, with this industry's briefs where it has them.
 *
 * ONLY `job` AND `headingJob` MOVE. The key, the position and whether a
 * section carries a heading at all are the ratified shape — generate.js
 * counts the sections it gets back and uses `headingJob` as the flag for
 * which positions must carry one. A profile that turned a headingJob null
 * would quietly change what the validator accepts.
 */
function sectionsFor(sections, industry) {
  const over = (industry && industry.sections) || {};

  return sections.map(s => {
    const mine = over[s.key];

    if (!mine) return s;

    return {
      ...s,
      job: mine.job || s.job,
      /* NULL STAYS NULL. The opening has no heading and may not grow one. */
      headingJob: s.headingJob ? (mine.headingJob || s.headingJob) : null,
    };
  });
}

module.exports = {
  TRADE,
  LEMON_LAW,
  PROFILES,
  industryFor,
  stancesFor,
  sectionsFor,
  normalise,
};
