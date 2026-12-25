# Probability and the other Learn decks (writer’s format: ../decks.md)

Item numbers are the ones used across these notes.

28. Learn › Probability (owner's spec, 11-12; the cards are written separately), `js/proba.js` + `js/proba-cards.js` +
    `js/deck-ui.js` (it was proba-ui.js until item 29), route `#learn/proba`.
    - The bank is data (`AT.PROBA_META`, `AT.PROBA_CARDS`; format in the header of `proba-cards.js`). The engine must work
      unchanged when the file is replaced by a few hundred cards: `P.validateCards` (ids unique and `L<1-6>-…`, lecture,
      game, 3 to 5 distinct distractors, true/false answer, finite compute answer, balanced `$` and maths that tex.js draws)
      runs on the real file in `tests/proba.test.js`, so a bad bank fails `npm test`; at runtime `P.bank()` skips invalid
      cards with one `console.warn`. `window.AT_PROBA_FIXTURE` (an array) replaces the bank (e2e); `tests/proba-fixture.js`
      is the 25 sample cards. The order of the file is the order of the course.
    - Games and mastery targets: laws 8 s, statements 12, tool 15, truefalse 8, formulas 10, proof 15, compute 40 (typed
      number: `P.parseNumber` takes 0.375, 0,375, 3/8, −1 / 4, .5, 2e-3, and an unreadable entry is not an attempt;
      tolerance max(0.0005, 0.001 × |answer|) or `card.tol`); `card.target` overrides. Mastered = over the last 3 days with
      any Probability answer (05:00 days), ≥ 2 answers on the card, all right, none hinted or skipped, median ≤ target;
      Learn and Sprint pooled. Settings `settings.proba` { scope 4|6, complements, game, lectures }, read through
      `P.settings` (default scope 4, the midterm; complements off).
    - Saved like Taylor, no schema change: one LEARN round per session, `settings.lesson` 'proba-learn' | 'proba-sprint-60' |
      'proba-sprint-120'; questions `{ op: 'pb', id, game, lecture, correct, wrongAttempts, timeMs, hinted, t, shown,
      answer, given, skipped?, again? }`. Answers to ids no longer in the bank are ignored and stay stored. Export, import,
      merge and sync carry them as ordinary rounds. `G.factKeys` gives [] for `pb`.
    - **Probability rounds are outside the mental-math practice**: `S.isProba(r)` keeps them out of `S.sessionDays` (so the
      trend's session numbers, `factStats`' last-2-days window and day counts do not move), `S.activity` and `S.streak`, and
      `P.summary` hands every section but its own the rounds without them. They are not in `logModes()`, so Stats never lists
      them (a history with only Probability rounds shows "No rounds yet"). `tests/proba.test.js` asserts the Road to 60
      headline, trend, milestones, snapshot, costs, weak facts, activity and the whole report (Probability section aside)
      are identical with and without them; `proba.spec.js` does the same for the Stats overview, mode and day screens.
      Taylor, Finance and Matrices rounds still count as practice days (unchanged).
    - Learn (`P.nextLearn`, `P.relearn`): a due comeback first (a miss or hinted answer, 3 to 5 cards later, once); else half
      the time the next never-answered card in file order; else a seen card that is not mastered, weighted towards low
      accuracy and time since last seen; else a mastered one (about 10% while others are left). Never the same card within 4
      cards (a comeback excepted). A checkpoint every 25 cards (Enter continues, Esc ends). Sprint (`P.nextSprint`): at random,
      not mastered 3 times as likely; +1 / minus the Taylor penalty (`settings.taylor.penalty`), Tab skips.
    - H: the card's `hint`, else half of the wrong choices (rounded down) for 4 or more choices, none on true/false; a hinted
      answer never counts toward mastery. The compute box handles H, Esc and (sprint) Tab itself, since the page's key
      handler leaves inputs alone.
    - Cheat sheet (`P.cheatSheet`, hub button) and the report section `## Probability (midterm prep)` (`P.report`, via
      `rDecks`) are in the formats of the spec; `summary` drops a section that wrote nothing, so no blank gap.
    - tex.js grew for this (existing output byte-identical, checked over every Taylor, Finance and tex-test string): \frac12
      style one-digit arguments, \dfrac \binom \bar \overline, \mathbb \mathcal \mathbf (Unicode letters), \| as ‖,
      more Greek, relations, set symbols, big operators and function names. `tests/tex-proba.test.js` renders the whole
      list. The plain text of \sum_{…} keeps its old "(∑)" brackets and a bare |x| keeps its spaces (Finance uses both), so
      stored text and drawn Finance maths did not change; write \left| x \right| for tight bars. A "+" right before \infty
      after an operator ([0,+\infty]) is a sign. The accepted commands are listed in the header of `proba-cards.js`.
    - Departures from the spec, on the owner's simplicity rule: no shared MCQ core with Taylor (its question code is about
      expansions; the shared parts are small) so Taylor is untouched; attempts live in rounds, not a separate array (no
      schema bump, sync and export work as they are); the Sprint penalty is Taylor's setting, with no control of its own;
      UI strings use commas, not " · " (project rule), only the cheat sheet and report keep the spec's "·"; "Can't read that
      number" has a short hint after it.

29. Learn decks, graphs and exact answers (owner's spec, 11-13), `js/decks.js`, `js/deck-ui.js`, `js/expr.js`, `js/plot.js`,
    `js/decks/*.js`; guide for the deck writer in `docs/decks.md`.
    - **One engine for every deck.** `Decks.api(deck)` is item 28's engine bound to a deck object; `js/proba.js` shrank to an
      adapter that registers Probability with its own names, so nothing stored or shown changed (all item 28 tests and the
      whole Probability e2e spec run unchanged). A deck is `AT.registerDeck({ id, title, section, idPrefix, version, chapters,
      scopes, reference, cards })`; Probability adds `noun` ("Lecture"), `chapterField` ('lecture'), `lessonPrefix`
      ('proba-'), `settingsKey` ('proba'), `reportTitle`, `blurb`, `scopeNote` and lazy `meta`/`cards` (the fixture hook).
      Other decks: field `chapter`, ids `<idPrefix><chapter>-…`, lessons `deck-<id>-learn|sprint-60|sprint-120`, settings in
      `settings.decks[id]` (`decks: null` in the defaults, no schema bump). A bad definition, a repeated id or idPrefix is
      skipped with a console warning; a deck with no valid card is hidden from the menu (its page says so).
    - **Adding a deck = one file `js/decks/<id>.js` (named after the id) + one `<script>` line in index.html** (between
      deck-ui.js and app.js; no build step). `tests/decks.test.js` validates every file in js/decks, and fails if the tag is
      missing or the id shadows a Learn route.
    - **Rounds and isolation.** Every deck's rounds are LEARN rounds with questions `{ op: 'pb', id, game, <chapter field>,
      … }`; `S.isProba` is `/^(proba|deck)-/`, so all of them stay out of sessionDays, activity, streak and every report
      section but their own (`rDecks`: Probability exactly as before, then one `## <title> (Learn deck)` per deck with
      answers). Each deck reads only the rounds of its own lesson prefix. `tests/decks.test.js` and `decks.spec.js` assert the
      Road to 60 headline, trend, milestones, weak facts, overview and report are identical with rounds of three decks present.
    - **Learn menu.** `Decks.sections()` groups visible decks by `section` in registration order (script order): Probability
      first (its own section, as before), then "Analysis" with Series & limits, Trigonometry… The menu loop in `learn-ui.js` and the
      `#learn/<id>` hook replace the hard-coded Probability code. `#learn/<id>/graphs` is the Graph sheet.
    - **Expressions (`expr.js`).** Tokenizer → recursive descent → AST → closure; numbers (0.375, 0,375, .5, 2e-3), + - * / ^
      (right-associative, binds tighter than unary minus), implicit products (2pi, 3sqrt(2), 2(x+1)), constants pi π e,
      functions sqrt exp ln log sin cos tan asin acos atan (arc… too) sinh cosh tanh abs floor with parentheses, variable x
      (plots only). Typed answers (`PB.parseNumber` → `Expr.evalNumber`) reject x, NaN, infinity, domain errors. To keep the
      old parser tests: no implicit product between two numbers ("3 8"), one "/" per chain ("1/2/3"), one sign ("--2"), and a
      digit followed by an "e" that is not an exponent ("2e": write 2*e). Cards: `answer` stays a number, `answerExpr` /
      `answerTex` (compute cards) are what the feedback shows; the validator checks `answerExpr` equals `answer` within the
      tolerance. The typed-answer error mentions exact values only for decks that have `answerExpr` cards.
    - **Plots (`plot.js`).** `plot = { fns: [{ f, dash? }], x, y, xticks, yticks, points, vlines, hlines, caption }`;
      `validatePlot` names every mistake (unknown field, bad expression, window, tick outside the window, TeX in a label);
      `sample` gives polylines clipped to the window in JS (Liang–Barsky on y), broken on NaN/∞ and where neighbours differ
      by more than half the y-range, so tan has separate branches and a constant is one segment; `svg` draws axes (arrowheads,
      through 0 or on the edge), ticks, curves 2 px in currentColor, dashed guides, dots, caption, `<title>`; colours come
      from CSS classes on currentColor, so a graph inverts with its row and follows the theme.
    - **Cards:** `plot` under the prompt, `explainPlot` with the explanation (and in the end screen's missed cards), graph
      choices (`answer` and `distractors` as `{ plot, label? }`, all graphs or all text; a 2-column grid, 1 column under 420 px;
      keys 1–6, H, the right one inverted, the wrong pick bordered). Saved `given`/`answer` are the label or "graph of y = …".
    - **tex.js** gained `arcsin arccos arctan sec csc cot sinh cosh tanh coth arg gcd deg dim ker` (new names only; the
      byte-identical check over every Taylor, Finance and tex-test string still passes).
    - Shipped decks (written by the course coach, replaced as whole files): series (71 cards), trig (59), calculus (55), ode (38);
      223 cards and 21 reference graphs in all, in script order Series, Trigonometry, Calculus, ODE under "Analysis".
    - Test hooks: `window.AT_PROBA_FIXTURE` (Probability cards) and `window.AT_DECK_FIXTURES = { <id>: <deck definition> }`
      (replaces the shipped deck of that id); `tests/decks-fixture.js` is a frozen copy of the two sample decks.
    - Departures from the spec, on the owner's simplicity rule: Probability keeps its names (adapter, not a conversion);
      the shared UI keeps the `proba-…` test ids; the parser rules above; `learn.spec.js` counts deck links from the page
      instead of a fixed number; no automatic discovery of deck files.
